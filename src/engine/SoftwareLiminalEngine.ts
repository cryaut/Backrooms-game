import {
  CELL_CORRIDOR,
  CELL_EXIT,
  CELL_FURNITURE,
  CELL_PILLAR,
  CELL_ROOM,
  CELL_START_NODE,
  CELL_WALL,
  CEIL_H,
  DDARayHit,
  EYE_H,
  FOG_FULL,
  FOG_START,
  GRID_CELL_COUNT,
  GRID_SIZE,
  LIGHT_R,
  PLAYER_RADIUS,
  RAY_RANGE,
  RENDER_SCALE,
  SeededRandom,
  cellIndex,
  createEmptyDDARayHit,
  createLightVisBitset,
  isCellInLightVis,
  recomputeLightVis,
  resolveCircleWallCollision,
  traceDDA,
} from '../components/ProceduralMapGenerator';

export interface EngineLightInput {
  id: string;
  x: number;
  y: number;
  type: 'FLUORESCENTE' | 'LÁMPARA' | 'EMERGENCIA' | 'PORTAL' | 'DESENCHUFADO';
  flickerType: 'STABLE' | 'SLOW_BZZZ' | 'SLOW_PULSE' | 'DECAYING' | 'SPARKING' | 'OFF';
  baseIntensity: number;
  intensity: number;
  color: string;
}

export interface EngineItemInput {
  id: string;
  type: 'NOTA' | 'SWITCH' | 'EXIT_PORTAL' | 'DECORATION';
  x: number;
  y: number;
  label?: string;
  name?: string;
  char?: string;
  color?: string;
  collected?: boolean;
  active?: boolean;
}

export interface EngineLightRuntime {
  id: string;
  x: number;
  y: number;
  type: EngineLightInput['type'];
  r: number;
  g: number;
  b: number;
  intensity: number;
  vis: Uint32Array;
  visDirty: boolean;
}

export interface EngineStepParams {
  dt: number;
  elapsed: number;
  isPlaying: boolean;
  keys: Record<string, boolean>;
  cells: Uint8Array;
  wallBits: Uint8Array;
  wallSideCounts: Uint8Array;
  seenBits: Uint8Array;
  items: EngineItemInput[];
  physicalLights: Record<string, EngineLightInput>;
  repairedBreakers: string[];
  isFlashlightOn: boolean;
  flashlightCharge: number;
  paranoiaLevel: number;
  scanlinesActive: boolean;
  enemyState: { active: boolean; gx: number; gy: number };
  peerState: { active: boolean; gx: number; gy: number };
  onFootstep?: () => void;
  onJump?: () => void;
  onLand?: (impact: number) => void;
}

export interface EngineCallbacks {
  onPointerLockChange?: (locked: boolean) => void;
  onContextLost?: () => void;
}

// Rule 7 calibrated lighting & tone mapping constants
export const AMBIENT_LIGHT = 0.03;
export const LIGHT_POWER = 6.5;
export const FLASHLIGHT_POWER = 5.2;
export const EXPOSURE = 0.72;

const TONE_LUT_SCALE = 512;
const TONE_LUT_SIZE = 4096;
const TEX_SIZE = 128;

const POPCOUNT_512 = new Uint8Array(512);
for (let i = 0; i < 512; i++) {
  let c = 0;
  let v = i;
  while (v) {
    c += v & 1;
    v >>>= 1;
  }
  POPCOUNT_512[i] = c;
}

function buildToneMapLUT(): Uint8Array {
  const lut = new Uint8Array(TONE_LUT_SIZE);
  for (let i = 0; i < TONE_LUT_SIZE; i++) {
    const x = i / TONE_LUT_SCALE;
    const mapped = Math.sqrt(Math.max(0, 1 - Math.exp(-x)));
    lut[i] = Math.min(255, Math.round(mapped * 255));
  }
  return lut;
}

const SHARED_TONE_LUT = buildToneMapLUT();

export function toneMapScalar(light: number, albedo: number): number {
  const val = Math.max(0, 1 - Math.exp(-EXPOSURE * light * albedo));
  return Math.sqrt(val);
}

function parseRgbString(colorStr: string): [number, number, number] {
  const s = (colorStr || '').trim();
  if (s.startsWith('#')) {
    if (s.length === 7) {
      const r = parseInt(s.slice(1, 3), 16);
      const g = parseInt(s.slice(3, 5), 16);
      const b = parseInt(s.slice(5, 7), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return [r / 255, g / 255, b / 255];
      }
    } else if (s.length === 4) {
      const r = parseInt(s[1], 16) * 17;
      const g = parseInt(s[2], 16) * 17;
      const b = parseInt(s[3], 16) * 17;
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return [r / 255, g / 255, b / 255];
      }
    }
  }
  const m = s.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (m) {
    return [
      parseInt(m[1], 10) / 255,
      parseInt(m[2], 10) / 255,
      parseInt(m[3], 10) / 255,
    ];
  }
  return [0.95, 0.92, 0.78];
}

const AABB_EDGE_A = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3]);
const AABB_EDGE_B = new Uint8Array([1, 3, 0, 2, 5, 7, 4, 6, 4, 5, 6, 7]);

// Procedural normalized RGB albedo textures (128x128x3 floats in [0..1])
// Strictly NO red baseboard or skirting, and NO vertical edge seam bands!
interface ProceduralTextures {
  wallMain: Float32Array;
  wallPillar: Float32Array;
  wallPartition: Float32Array;
  floor: Float32Array;
  ceiling: Float32Array;
}

function createTexturesForBiome(worldType: 'OFICINAS' | 'POOLROOMS'): ProceduralTextures {
  const S = TEX_SIZE;
  const makeBuf = () => new Float32Array(S * S * 3);
  const wallMain = makeBuf();
  const wallPillar = makeBuf();
  const wallPartition = makeBuf();
  const floor = makeBuf();
  const ceiling = makeBuf();
  const rng = new SeededRandom(worldType === 'OFICINAS' ? 198901 : 370401);

  for (let y = 0; y < S; y++) {
    const v = y / S;
    const ay = v * Math.PI * 2;
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 3;
      const u = x / S;
      const ax = u * Math.PI * 2;
      const grain = (rng.next() - 0.5) * 0.032;
      // Smooth periodic multi-frequency mottling (eliminates chunky 4x4 texel blocks)
      const organic =
        Math.sin(ax * 2 + Math.cos(ay * 2)) * 0.016 +
        Math.cos(ay * 3 - Math.sin(ax * 3)) * 0.012 +
        Math.sin((ax + ay) * 5) * 0.008;

      if (worldType === 'OFICINAS') {
        // Level 0 classic aged yellow wallpaper (fine pinstripe + faint damask motif, NO red baseboard)
        const stripePhase = x & 15;
        const stripe = stripePhase === 0 || stripePhase === 1 ? -0.028 : stripePhase === 8 ? 0.014 : 0.004;
        const dxD = Math.abs((x & 31) - 16);
        const dyD = Math.abs((y & 31) - 16);
        const damask = Math.abs(dxD + dyD - 12) <= 1 ? -0.022 : 0.006;
        const dampFade = v > 0.87 ? -0.055 * ((v - 0.87) / 0.13) : 0; // soft floor-contact aging, NO red line
        const wBase = Math.max(0.22, Math.min(0.88, 0.72 + stripe + damask + organic + grain + dampFade));

        wallMain[i] = wBase * 0.96;
        wallMain[i + 1] = wBase * 0.86;
        wallMain[i + 2] = wBase * 0.44;

        // Pillar: seamless aged Level 0 wallpaper matching walls continuously around corners (NO edge bands)
        const pBase = Math.max(0.22, Math.min(0.88, 0.71 + stripe * 0.7 + damask * 0.8 + organic + grain + dampFade));
        wallPillar[i] = pBase * 0.95;
        wallPillar[i + 1] = pBase * 0.85;
        wallPillar[i + 2] = pBase * 0.44;

        // Partition: seamless Level 0 wallpaper without artificial cell-border seam lines
        const partBase = Math.max(0.22, Math.min(0.88, 0.71 + stripe * 0.85 + damask * 0.85 + organic + grain + dampFade));
        wallPartition[i] = partBase * 0.955;
        wallPartition[i + 1] = partBase * 0.855;
        wallPartition[i + 2] = partBase * 0.44;

        // Damp commercial carpet (fine tufted weave + subtle organic mottling)
        const weave = ((x ^ y) & 1) === 0 ? 0.018 : -0.016;
        const tuft = (((x >> 1) + (y >> 1) * 3) & 3) === 0 ? -0.014 : 0.006;
        const fBase = Math.max(0.18, Math.min(0.8, 0.56 + weave + tuft + organic * 1.2 + grain * 1.25));
        floor[i] = fBase * 0.95;
        floor[i + 1] = fBase * 0.84;
        floor[i + 2] = fBase * 0.46;

        // Acoustic ceiling tile fiber (fine mineral speckling)
        const pit = (x * 5 + y * 11) % 19 === 0 ? -0.045 : 0.012;
        const cBase = Math.max(0.25, Math.min(0.85, 0.68 + pit + organic * 0.5 + grain));
        ceiling[i] = cBase * 0.94;
        ceiling[i + 1] = cBase * 0.88;
        ceiling[i + 2] = cBase * 0.62;
      } else {
        // Poolrooms clean ceramic square tiles (white + pale aqua grout)
        const grout = x % 32 === 0 || y % 32 === 0;
        const wBase = grout ? 0.46 : 0.82 + organic * 0.45 + grain * 0.45;
        wallMain[i] = wBase * 0.86;
        wallMain[i + 1] = wBase * 0.94;
        wallMain[i + 2] = wBase * 0.96;

        const pBase = grout ? 0.45 : 0.81 + organic * 0.4 + grain * 0.45;
        wallPillar[i] = pBase * 0.84;
        wallPillar[i + 1] = pBase * 0.94;
        wallPillar[i + 2] = pBase * 0.97;

        wallPartition[i] = wallMain[i] * 0.96;
        wallPartition[i + 1] = wallMain[i + 1] * 0.98;
        wallPartition[i + 2] = wallMain[i + 2];

        const floorGrout = x % 32 === 0 || y % 32 === 0;
        const ripple = Math.sin(ax * 2) * Math.cos(ay * 2) * 0.025;
        const fBase = floorGrout ? 0.38 : 0.68 + ripple + grain * 0.4;
        floor[i] = fBase * 0.72;
        floor[i + 1] = fBase * 0.92;
        floor[i + 2] = fBase * 0.96;

        const cBase = grout ? 0.42 : 0.76 + grain * 0.4;
        ceiling[i] = cBase * 0.84;
        ceiling[i + 1] = cBase * 0.92;
        ceiling[i + 2] = cBase * 0.95;
      }
    }
  }

  return { wallMain, wallPillar, wallPartition, floor, ceiling };
}

export interface HeadlessBenchmarkResult {
  worldType: 'OFICINAS' | 'POOLROOMS';
  width: number;
  height: number;
  renderWidth: number;
  renderHeight: number;
  medianBeforeMs: number;
  p95BeforeMs: number;
  medianAfterMs: number;
  p95AfterMs: number;
  fixturePoolOut: number;
  darkCornerOut: number;
}

/**
 * Software 2.5D Raycaster + Half-Res Floor/Ceiling Caster (Rules 1..8)
 * - ZERO per-frame allocations inside render()
 * - Shared traceDDA, shared sampleLightAt (walls/floor/ceil/props), shared resolveCircleWallCollision
 */
export class SoftwareLiminalEngine {
  private container: HTMLElement | null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private lowCanvas: HTMLCanvasElement | null = null;
  private lowCtx: CanvasRenderingContext2D | null = null;
  private lowImgData: ImageData | null = null;

  private callbacks: EngineCallbacks;
  private worldType: 'OFICINAS' | 'POOLROOMS' = 'OFICINAS';
  private textures: ProceduralTextures = createTexturesForBiome('OFICINAS');

  // Resolution state
  private viewW = 1280;
  private viewH = 720;
  private rw = 640;
  private rh = 360;
  private pixelBuf = new Uint8ClampedArray(640 * 360 * 4);

  // Player controller state
  private px = 40.5;
  private py = 40.5;
  private angle = 0; // radians (0 = +X East)
  private pitchPx = 0;
  private velY = 0;
  private jumpOffset = 0;
  private bobPhase = 0;
  private bobOffset = 0;
  private stepDistAccum = 0;
  private isGrounded = true;
  private isDraggingLook = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private pointerLocked = false;

  // Map data & lighting runtime state (zero-alloc reused arrays)
  private cells = new Uint8Array(GRID_CELL_COUNT);
  private wallBits = new Uint8Array(GRID_CELL_COUNT);
  private wallSideCounts = new Uint8Array(GRID_CELL_COUNT);
  private seenBits = new Uint8Array(GRID_CELL_COUNT);
  private holeMap = new Uint8Array(GRID_CELL_COUNT);

  private lightMap = new Map<string, EngineLightRuntime>();
  private allLights: EngineLightRuntime[] = [];
  private activeLights: EngineLightRuntime[] = new Array(256);
  private activeLightsCount = 0;
  private ceilLightLookup = new Int16Array(GRID_CELL_COUNT);

  // Preallocated column & sprite buffers (sized dynamically only on resize)
  private zBuffer = new Float32Array(640);
  private colTop = new Float32Array(640);
  private colBot = new Float32Array(640);
  private colHitDist = new Float32Array(640);
  private colHitX = new Float32Array(640);
  private colHitY = new Float32Array(640);
  private colHitNx = new Float32Array(640);
  private colHitNy = new Float32Array(640);
  private colHitCode = new Uint8Array(640);
  private colHitU = new Float32Array(640);
  private colWallSide = new Uint8Array(640);

  private ddaScratch: DDARayHit = createEmptyDDARayHit();
  private flashDDAScratch: DDARayHit = createEmptyDDARayHit();
  private lightSampleOut = new Float32Array(3);
  private lightWallFloor = new Float32Array(3);
  private lightWallMid = new Float32Array(3);
  private lightWallCeil = new Float32Array(3);

  // Per-frame cached 3x3 connected-vertex irradiance & AO grids (zero per-frame allocs)
  private renderFrameId = 1;
  private floorLightStamp = new Uint32Array(GRID_CELL_COUNT);
  private floorLightGrid = new Float32Array(GRID_CELL_COUNT * 27); // 3x3 * RGB
  private floorAoGrid = new Float32Array(GRID_CELL_COUNT * 9); // 3x3 smooth vertex AO
  private ceilLightStamp = new Uint32Array(GRID_CELL_COUNT);
  private ceilLightGrid = new Float32Array(GRID_CELL_COUNT * 27); // 3x3 * RGB
  private cellLocalLights: EngineLightRuntime[] = new Array(64);
  private cellLocalLightMasks = new Uint16Array(64);
  private cellLocalLightsCount = 0;
  private vertMaskScratch = new Uint16Array(9);
  private vertInvCountScratch = new Float32Array(9);
  private vertAoScratch = new Float32Array(9);

  // Zero-alloc 3D solid prop ray-box & 2D per-pixel depth buffers
  private propDepthBuf = new Float32Array(640 * 360);
  private propDepthStamp = new Uint32Array(640 * 360);
  private propColorCache = new Map<string, [number, number, number]>();
  private loggedUnknownProps = new Set<string>();
  private propLocalLights: EngineLightRuntime[] = new Array(64);
  private propBoxMinX = new Float32Array(6);
  private propBoxMaxX = new Float32Array(6);
  private propBoxMinY = new Float32Array(6);
  private propBoxMaxY = new Float32Array(6);
  private propBoxMinZ = new Float32Array(6);
  private propBoxMaxZ = new Float32Array(6);
  private propBoxCount = 0;
  private propOuterBounds = new Float32Array(6);
  private cornerFwd = new Float32Array(8);
  private cornerRight = new Float32Array(8);
  private cornerUp = new Float32Array(8);
  private rectOut = new Int32Array(4);
  private colBoxValid = new Uint8Array(6);
  private colBoxEnterXY = new Float32Array(6);
  private colBoxExitXY = new Float32Array(6);
  private colBoxNx = new Float32Array(6);
  private colBoxNy = new Float32Array(6);

  private boundOnMouseMove: ((e: MouseEvent) => void) | null = null;
  private boundOnMouseDown: ((e: MouseEvent) => void) | null = null;
  private boundOnMouseUp: (() => void) | null = null;
  private boundOnPointerLockChange: (() => void) | null = null;

  constructor(container: HTMLElement | null, callbacks: EngineCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.ceilLightLookup.fill(-1);

    if (container && typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(canvas);
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');

      const lowCanvas = document.createElement('canvas');
      this.lowCanvas = lowCanvas;
      this.lowCtx = lowCanvas.getContext('2d');

      this.resize(container.clientWidth || 1280, container.clientHeight || 720);
      this.attachInputListeners();
    } else {
      this.resize(1280, 720);
    }
  }

  private attachInputListeners(): void {
    const canvas = this.canvas;
    if (!canvas) return;

    this.boundOnMouseDown = (e: MouseEvent) => {
      if (!this.pointerLocked) {
        this.isDraggingLook = true;
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
      }
    };

    this.boundOnMouseUp = () => {
      this.isDraggingLook = false;
    };

    this.boundOnMouseMove = (e: MouseEvent) => {
      if (this.pointerLocked) {
        this.angle += e.movementX * 0.0024;
        this.pitchPx = Math.max(-this.rh * 0.28, Math.min(this.rh * 0.28, this.pitchPx - e.movementY * 0.22));
      } else if (this.isDraggingLook) {
        const dx = e.clientX - this.lastDragX;
        const dy = e.clientY - this.lastDragY;
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
        this.angle += dx * 0.0045;
        this.pitchPx = Math.max(-this.rh * 0.28, Math.min(this.rh * 0.28, this.pitchPx - dy * 0.3));
      }
    };

    this.boundOnPointerLockChange = () => {
      const locked = document.pointerLockElement === this.canvas;
      this.pointerLocked = locked;
      if (!locked) this.isDraggingLook = false;
      this.callbacks.onPointerLockChange?.(locked);
    };

    canvas.addEventListener('mousedown', this.boundOnMouseDown);
    window.addEventListener('mouseup', this.boundOnMouseUp);
    window.addEventListener('mousemove', this.boundOnMouseMove);
    document.addEventListener('pointerlockchange', this.boundOnPointerLockChange);
  }

  public requestPointerLock(): void {
    try {
      this.canvas?.requestPointerLock?.();
    } catch {
      // ignore if blocked by iframe/sandbox
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // ignore
    }
  }

  public resize(width: number, height: number): void {
    const w = Math.max(320, Math.floor(width));
    const h = Math.max(180, Math.floor(height));
    const rw = Math.max(160, Math.floor(w * RENDER_SCALE));
    const rh = Math.max(90, Math.floor(h * RENDER_SCALE));

    this.viewW = w;
    this.viewH = h;
    if (this.canvas) {
      this.canvas.width = w;
      this.canvas.height = h;
    }

    if (rw !== this.rw || rh !== this.rh || !this.lowImgData) {
      this.rw = rw;
      this.rh = rh;
      this.zBuffer = new Float32Array(rw);
      this.colTop = new Float32Array(rw);
      this.colBot = new Float32Array(rw);
      this.colHitDist = new Float32Array(rw);
      this.colHitX = new Float32Array(rw);
      this.colHitY = new Float32Array(rw);
      this.colHitNx = new Float32Array(rw);
      this.colHitNy = new Float32Array(rw);
      this.colHitCode = new Uint8Array(rw);
      this.colHitU = new Float32Array(rw);
      this.colWallSide = new Uint8Array(rw);
      this.propDepthBuf = new Float32Array(rw * rh);
      this.propDepthStamp = new Uint32Array(rw * rh);

      if (this.lowCanvas && this.lowCtx) {
        this.lowCanvas.width = rw;
        this.lowCanvas.height = rh;
        this.lowImgData = this.lowCtx.createImageData(rw, rh);
        this.pixelBuf = this.lowImgData.data;
      } else {
        this.pixelBuf = new Uint8ClampedArray(rw * rh * 4);
      }
    }
  }

  public setPlayerGridPosition(gx: number, gy: number, angleRad: number): void {
    this.px = gx;
    this.py = gy;
    this.angle = angleRad;
    this.pitchPx = 0;
    this.velY = 0;
    this.jumpOffset = 0;
    this.isGrounded = true;
  }

  public getPlayerGridPosition(): { gx: number; gy: number; angleRad: number } {
    return { gx: this.px, gy: this.py, angleRad: this.angle };
  }

  public getPixelBuffer(): Uint8ClampedArray {
    return this.pixelBuf;
  }

  public rebuildWorld(opts: {
    worldType: 'OFICINAS' | 'POOLROOMS';
    cells: Uint8Array;
    wallBits: Uint8Array;
    wallSideCounts: Uint8Array;
    seenBits: Uint8Array;
    items: EngineItemInput[];
    physicalLights: Record<string, EngineLightInput>;
  }): void {
    if (this.worldType !== opts.worldType) {
      this.worldType = opts.worldType;
      this.textures = createTexturesForBiome(opts.worldType);
    }
    this.cells = opts.cells;
    this.wallBits = opts.wallBits;
    this.wallSideCounts = opts.wallSideCounts;
    this.seenBits = opts.seenBits;

    this.syncItemsAndLights(opts.items, opts.physicalLights, null);
  }

  /**
   * Incremental sync after runtime leaf expansion (Rule 7):
   * Marks lights within LIGHT_R of any dirty cell as dirty and registers new lights/holes.
   */
  public syncIncrementalChanges(
    dirtyCells: { x: number; y: number }[],
    items: EngineItemInput[],
    physicalLights: Record<string, EngineLightInput>
  ): void {
    this.syncItemsAndLights(items, physicalLights, dirtyCells);
  }

  private syncItemsAndLights(
    items: EngineItemInput[],
    physicalLights: Record<string, EngineLightInput>,
    dirtyCells: { x: number; y: number }[] | null
  ): void {
    this.holeMap.fill(0);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.type === 'DECORATION') {
        const nl = (it.name || '').toLowerCase();
        if (
          it.char === '🕳️' ||
          nl.includes('agujero') ||
          nl.includes('fosa') ||
          nl.includes('abismo') ||
          nl.includes('vacío') ||
          nl.includes('hundimiento')
        ) {
          const hx = Math.floor(it.x);
          const hy = Math.floor(it.y);
          if (hx >= 0 && hx < GRID_SIZE && hy >= 0 && hy < GRID_SIZE) {
            this.holeMap[cellIndex(hx, hy)] = 1;
          }
        }
      }
    }

    if (dirtyCells === null) {
      this.lightMap.clear();
      this.allLights.length = 0;
    }

    this.ceilLightLookup.fill(-1);
    const entries = Object.values(physicalLights);
    for (let i = 0; i < entries.length; i++) {
      const l = entries[i];
      let runtime = this.lightMap.get(l.id);
      if (!runtime) {
        const [r, g, b] = parseRgbString(l.color);
        runtime = {
          id: l.id,
          x: l.x,
          y: l.y,
          type: l.type,
          r,
          g,
          b,
          intensity: l.intensity,
          vis: createLightVisBitset(),
          visDirty: true,
        };
        this.lightMap.set(l.id, runtime);
        this.allLights.push(runtime);
      } else {
        runtime.intensity = l.intensity;
      }

      if (l.x >= 0 && l.x < GRID_SIZE && l.y >= 0 && l.y < GRID_SIZE) {
        const lIdx = this.allLights.indexOf(runtime);
        this.ceilLightLookup[cellIndex(l.x, l.y)] = lIdx;
      }
    }

    // Mark dirty lights within LIGHT_R of changed geometry
    if (dirtyCells === null) {
      for (let i = 0; i < this.allLights.length; i++) {
        this.allLights[i].visDirty = true;
      }
    } else if (dirtyCells.length > 0) {
      const rSq = (LIGHT_R + 1.5) * (LIGHT_R + 1.5);
      for (let i = 0; i < this.allLights.length; i++) {
        const l = this.allLights[i];
        if (l.visDirty) continue;
        for (let d = 0; d < dirtyCells.length; d++) {
          const dx = l.x - dirtyCells[d].x;
          const dy = l.y - dirtyCells[d].y;
          if (dx * dx + dy * dy <= rSq) {
            l.visDirty = true;
            break;
          }
        }
      }
    }
  }

  /**
   * Recompute up to maxCount dirty lightVis bitsets per frame (Rule 7: <= 8/frame).
   */
  public updateDirtyLightVis(maxCount = 8): number {
    let updated = 0;
    // Prioritize lights closest to player
    for (let pass = 0; pass < 2 && updated < maxCount; pass++) {
      const maxDistSq = pass === 0 ? 400 : 1e9;
      for (let i = 0; i < this.allLights.length && updated < maxCount; i++) {
        const l = this.allLights[i];
        if (!l.visDirty) continue;
        const dx = l.x + 0.5 - this.px;
        const dy = l.y + 0.5 - this.py;
        if (dx * dx + dy * dy > maxDistSq) continue;
        recomputeLightVis(l.x, l.y, this.cells, this.wallBits, l.vis);
        l.visDirty = false;
        updated++;
      }
    }
    return updated;
  }

  /**
   * Shared physical lighting function for walls, floor, ceiling, fixtures & props (Rules 7 & 8).
   */
  public sampleLightAt(
    wx: number,
    wy: number,
    wz: number,
    nx: number,
    ny: number,
    nz: number,
    applyCornerDarkening: boolean,
    isFlashlightOn: boolean,
    flashlightCharge: number,
    checkFlashOcclusion: boolean,
    outRGB: Float32Array
  ): void {
    const cx = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(wx)));
    const cy = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(wy)));
    const idx = cellIndex(cx, cy);
    const isFurnitureCell = this.cells[idx] === CELL_FURNITURE;
    const wb = isFurnitureCell ? this.wallBits[idx] : 0;

    let lr = AMBIENT_LIGHT;
    let lg = AMBIENT_LIGHT;
    let lb = AMBIENT_LIGHT;

    const rSq = LIGHT_R * LIGHT_R;
    for (let i = 0; i < this.activeLightsCount; i++) {
      const l = this.activeLights[i];
      const vx = l.x + 0.5 - wx;
      const vy = l.y + 0.5 - wy;
      if (vx * vx + vy * vy > rSq) continue;

      let cellVis = isCellInLightVis(l.x, l.y, l.vis, cx, cy);
      if (!cellVis && isFurnitureCell) {
        if (
          (wb & 1) === 0 &&
          cy > 0 &&
          (vy < 0 || ny < 0 || Math.abs(nz) > 0.5) &&
          isCellInLightVis(l.x, l.y, l.vis, cx, cy - 1)
        ) {
          cellVis = true;
        } else if (
          (wb & 2) === 0 &&
          cx + 1 < GRID_SIZE &&
          (vx > 0 || nx > 0 || Math.abs(nz) > 0.5) &&
          isCellInLightVis(l.x, l.y, l.vis, cx + 1, cy)
        ) {
          cellVis = true;
        } else if (
          (wb & 4) === 0 &&
          cy + 1 < GRID_SIZE &&
          (vy > 0 || ny > 0 || Math.abs(nz) > 0.5) &&
          isCellInLightVis(l.x, l.y, l.vis, cx, cy + 1)
        ) {
          cellVis = true;
        } else if (
          (wb & 8) === 0 &&
          cx > 0 &&
          (vx < 0 || nx < 0 || Math.abs(nz) > 0.5) &&
          isCellInLightVis(l.x, l.y, l.vis, cx - 1, cy)
        ) {
          cellVis = true;
        }
      }
      if (!cellVis) continue;

      const vz = CEIL_H - 0.05 - wz;
      const d2 = vx * vx + vy * vy + vz * vz;
      const invD = 1 / Math.sqrt(d2 + 1e-6);
      const cosT = (vx * nx + vy * ny + vz * nz) * invD;
      if (cosT <= 0) continue;

      const att = (l.intensity * LIGHT_POWER * cosT) / (d2 + 0.25);
      lr += att * l.r;
      lg += att * l.g;
      lb += att * l.b;
    }

    // Flashlight cone in front of player (blocked by wallBits/0/6, NO furniture shadows!)
    if (isFlashlightOn && flashlightCharge > 0) {
      const dirX = Math.cos(this.angle);
      const dirY = Math.sin(this.angle);
      const fx = this.px - wx;
      const fy = this.py - wy;
      const fz = EYE_H - wz;
      const d2 = fx * fx + fy * fy + fz * fz;
      if (d2 > 1e-4 && d2 < rSq) {
        const invD = 1 / Math.sqrt(d2);
        // vector from player to surface = (-fx, -fy)
        const coneCos = (-fx * dirX + -fy * dirY) * invD;
        if (coneCos > 0.72) {
          let blocked = false;
          if (checkFlashOcclusion) {
            blocked = traceDDA(
              this.px,
              this.py,
              wx,
              wy,
              'ray',
              this.cells,
              this.wallBits,
              this.flashDDAScratch
            );
          }
          if (!blocked) {
            const spot = Math.min(1, (coneCos - 0.72) / 0.22);
            const cosT = Math.max(0, (fx * nx + fy * ny + fz * nz) * invD);
            const batteryFactor = 0.35 + 0.65 * (flashlightCharge / 100);
            const att = (FLASHLIGHT_POWER * batteryFactor * spot * spot * cosT) / (d2 + 0.25);
            if (this.worldType === 'POOLROOMS') {
              lr += att * 0.85;
              lg += att * 0.96;
              lb += att * 1.0;
            } else {
              lr += att * 1.0;
              lg += att * 0.95;
              lb += att * 0.82;
            }
          }
        }
      }
    }

    if (applyCornerDarkening) {
      const dark = 1 - 0.12 * this.wallSideCounts[idx];
      lr *= dark;
      lg *= dark;
      lb *= dark;
    }

    outRGB[0] = lr;
    outRGB[1] = lg;
    outRGB[2] = lb;
  }

  /**
   * Computes smooth tangent-blended wall lighting at floor, eye, and ceiling heights in one pass (zero vertical cell seams).
   */
  private sampleWallColumnLights(
    hitX: number,
    hitY: number,
    nx: number,
    ny: number,
    isFlashlightOn: boolean,
    flashlightCharge: number
  ): void {
    const sx = hitX + nx * 0.03;
    const sy = hitY + ny * 0.03;
    const cx = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(sx)));
    const cy = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(sy)));
    const idx = cellIndex(cx, cy);
    const cells = this.cells;
    const wb = this.wallBits[idx];
    const wallBits = this.wallBits;

    // Determine fractional position along the wall tangent and connected neighbor cell
    let c2x = cx;
    let c2y = cy;
    let w1 = 1.0;
    let w2 = 0.0;
    if (Math.abs(ny) > 0.5) {
      const fx = sx - cx;
      if (fx < 0.5 && cx > 0 && (wb & 8) === 0 && (wallBits[idx - 1] & 2) === 0) {
        const nc = cells[idx - 1];
        if (nc !== CELL_WALL && nc !== CELL_PILLAR) {
          c2x = cx - 1;
          w2 = 0.5 - fx;
          w1 = 1.0 - w2;
        }
      } else if (fx >= 0.5 && cx + 1 < GRID_SIZE && (wb & 2) === 0 && (wallBits[idx + 1] & 8) === 0) {
        const nc = cells[idx + 1];
        if (nc !== CELL_WALL && nc !== CELL_PILLAR) {
          c2x = cx + 1;
          w2 = fx - 0.5;
          w1 = 1.0 - w2;
        }
      }
    } else {
      const fy = sy - cy;
      if (fy < 0.5 && cy > 0 && (wb & 1) === 0 && (wallBits[idx - GRID_SIZE] & 4) === 0) {
        const nc = cells[idx - GRID_SIZE];
        if (nc !== CELL_WALL && nc !== CELL_PILLAR) {
          c2y = cy - 1;
          w2 = 0.5 - fy;
          w1 = 1.0 - w2;
        }
      } else if (fy >= 0.5 && cy + 1 < GRID_SIZE && (wb & 4) === 0 && (wallBits[idx + GRID_SIZE] & 1) === 0) {
        const nc = cells[idx + GRID_SIZE];
        if (nc !== CELL_WALL && nc !== CELL_PILLAR) {
          c2y = cy + 1;
          w2 = fy - 0.5;
          w1 = 1.0 - w2;
        }
      }
    }

    let r0 = AMBIENT_LIGHT;
    let g0 = AMBIENT_LIGHT;
    let b0 = AMBIENT_LIGHT;
    let r1 = AMBIENT_LIGHT;
    let g1 = AMBIENT_LIGHT;
    let b1 = AMBIENT_LIGHT;
    let r2 = AMBIENT_LIGHT;
    let g2 = AMBIENT_LIGHT;
    let b2 = AMBIENT_LIGHT;

    const z0 = 0.05;
    const z1 = EYE_H;
    const z2 = CEIL_H - 0.05;
    const lightZ = CEIL_H - 0.05;
    const dz0 = lightZ - z0;
    const dz1 = lightZ - z1;
    const dz2 = lightZ - z2;
    const dz0_2 = dz0 * dz0;
    const dz1_2 = dz1 * dz1;
    const dz2_2 = dz2 * dz2;
    const rSq = LIGHT_R * LIGHT_R;
    const hasSecond = w2 > 1e-4;

    for (let i = 0; i < this.activeLightsCount; i++) {
      const l = this.activeLights[i];
      const vis1 = isCellInLightVis(l.x, l.y, l.vis, cx, cy) ? w1 : 0;
      const vis2 = hasSecond && isCellInLightVis(l.x, l.y, l.vis, c2x, c2y) ? w2 : 0;
      const visWeight = vis1 + vis2;
      if (visWeight <= 1e-4) continue;

      const vx = l.x + 0.5 - sx;
      const vy = l.y + 0.5 - sy;
      const horizD2 = vx * vx + vy * vy;
      if (horizD2 > rSq) continue;

      const nDot = vx * nx + vy * ny;
      if (nDot <= 0) continue;

      const d2_0 = horizD2 + dz0_2;
      const d2_1 = horizD2 + dz1_2;
      const d2_2 = horizD2 + dz2_2;
      const attBase = l.intensity * LIGHT_POWER * nDot * visWeight;

      const a0 = attBase / (Math.sqrt(d2_0 + 1e-6) * (d2_0 + 0.25));
      const a1 = attBase / (Math.sqrt(d2_1 + 1e-6) * (d2_1 + 0.25));
      const a2 = attBase / (Math.sqrt(d2_2 + 1e-6) * (d2_2 + 0.25));

      r0 += a0 * l.r;
      g0 += a0 * l.g;
      b0 += a0 * l.b;
      r1 += a1 * l.r;
      g1 += a1 * l.g;
      b1 += a1 * l.b;
      r2 += a2 * l.r;
      g2 += a2 * l.g;
      b2 += a2 * l.b;
    }

    if (isFlashlightOn && flashlightCharge > 0) {
      const dirX = Math.cos(this.angle);
      const dirY = Math.sin(this.angle);
      const fx = this.px - sx;
      const fy = this.py - sy;
      const horizD2 = fx * fx + fy * fy;
      if (horizD2 < rSq) {
        const fz0 = EYE_H - z0;
        const fz1 = 0;
        const fz2 = EYE_H - z2;
        const fDot = fx * nx + fy * ny;
        if (fDot > 0) {
          const isPool = this.worldType === 'POOLROOMS';
          const tr = isPool ? 0.85 : 1.0;
          const tg = isPool ? 0.96 : 0.95;
          const tb = isPool ? 1.0 : 0.82;
          const bf = 0.35 + 0.65 * (flashlightCharge / 100);
          const flashPow = FLASHLIGHT_POWER * bf * fDot;

          // Height 0
          const fd0 = horizD2 + fz0 * fz0;
          if (fd0 > 1e-4 && fd0 < rSq) {
            const invD = 1 / Math.sqrt(fd0);
            const cc = (-fx * dirX - fy * dirY) * invD;
            if (cc > 0.72) {
              const s = Math.min(1, (cc - 0.72) / 0.22);
              const att = (flashPow * s * s * invD) / (fd0 + 0.25);
              r0 += att * tr;
              g0 += att * tg;
              b0 += att * tb;
            }
          }
          // Height 1 (EYE_H)
          const fd1 = horizD2 + fz1 * fz1;
          if (fd1 > 1e-4 && fd1 < rSq) {
            const invD = 1 / Math.sqrt(fd1);
            const cc = (-fx * dirX - fy * dirY) * invD;
            if (cc > 0.72) {
              const s = Math.min(1, (cc - 0.72) / 0.22);
              const att = (flashPow * s * s * invD) / (fd1 + 0.25);
              r1 += att * tr;
              g1 += att * tg;
              b1 += att * tb;
            }
          }
          // Height 2
          const fd2 = horizD2 + fz2 * fz2;
          if (fd2 > 1e-4 && fd2 < rSq) {
            const invD = 1 / Math.sqrt(fd2);
            const cc = (-fx * dirX - fy * dirY) * invD;
            if (cc > 0.72) {
              const s = Math.min(1, (cc - 0.72) / 0.22);
              const att = (flashPow * s * s * invD) / (fd2 + 0.25);
              r2 += att * tr;
              g2 += att * tg;
              b2 += att * tb;
            }
          }
        }
      }
    }

    this.lightWallFloor[0] = r0;
    this.lightWallFloor[1] = g0;
    this.lightWallFloor[2] = b0;
    this.lightWallMid[0] = r1;
    this.lightWallMid[1] = g1;
    this.lightWallMid[2] = b1;
    this.lightWallCeil[0] = r2;
    this.lightWallCeil[1] = g2;
    this.lightWallCeil[2] = b2;
  }

  /**
   * Builds connected-neighbor bitmasks & vertex-local wall contact AO across all 9 vertices of cell (cx, cy).
   * Ensures C0-continuous illumination & AO across shared open edges/corners with zero wall light bleed.
   */
  private prepareConnected3x3Neighborhood(cx: number, cy: number, idx: number): void {
    const cells = this.cells;
    const wallBits = this.wallBits;
    const wb = wallBits[idx];

    const cNW = cx > 0 && cy > 0 ? cells[idx - GRID_SIZE - 1] : CELL_WALL;
    const cN = cy > 0 ? cells[idx - GRID_SIZE] : CELL_WALL;
    const cNE = cx + 1 < GRID_SIZE && cy > 0 ? cells[idx - GRID_SIZE + 1] : CELL_WALL;
    const cW = cx > 0 ? cells[idx - 1] : CELL_WALL;
    const cE = cx + 1 < GRID_SIZE ? cells[idx + 1] : CELL_WALL;
    const cSW = cx > 0 && cy + 1 < GRID_SIZE ? cells[idx + GRID_SIZE - 1] : CELL_WALL;
    const cS = cy + 1 < GRID_SIZE ? cells[idx + GRID_SIZE] : CELL_WALL;
    const cSE = cx + 1 < GRID_SIZE && cy + 1 < GRID_SIZE ? cells[idx + GRID_SIZE + 1] : CELL_WALL;

    const wN = cy > 0 ? wallBits[idx - GRID_SIZE] : 15;
    const wW = cx > 0 ? wallBits[idx - 1] : 15;
    const wE = cx + 1 < GRID_SIZE ? wallBits[idx + 1] : 15;
    const wS = cy + 1 < GRID_SIZE ? wallBits[idx + GRID_SIZE] : 15;

    const openN = (wb & 1) === 0 && cN !== CELL_WALL && cN !== CELL_PILLAR && (wN & 4) === 0;
    const openE = (wb & 2) === 0 && cE !== CELL_WALL && cE !== CELL_PILLAR && (wE & 8) === 0;
    const openS = (wb & 4) === 0 && cS !== CELL_WALL && cS !== CELL_PILLAR && (wS & 1) === 0;
    const openW = (wb & 8) === 0 && cW !== CELL_WALL && cW !== CELL_PILLAR && (wW & 2) === 0;

    // Bits in 3x3 neighborhood: NW=1(0), N=2(1), NE=4(2), W=8(3), C=16(4), E=32(5), SW=64(6), S=128(7), SE=256(8)
    const vm = this.vertMaskScratch;
    const vi = this.vertInvCountScratch;
    const va = this.vertAoScratch;

    // 4: Center (1,1)
    vm[4] = 16;
    vi[4] = 1.0;
    va[4] = 1.0;

    // 1: North midpoint (1,0)
    vm[1] = openN ? 16 | 2 : 16;
    vi[1] = openN ? 0.5 : 1.0;
    va[1] = openN ? 1.0 : 0.88;

    // 3: West midpoint (0,1)
    vm[3] = openW ? 16 | 8 : 16;
    vi[3] = openW ? 0.5 : 1.0;
    va[3] = openW ? 1.0 : 0.88;

    // 5: East midpoint (2,1)
    vm[5] = openE ? 16 | 32 : 16;
    vi[5] = openE ? 0.5 : 1.0;
    va[5] = openE ? 1.0 : 0.88;

    // 7: South midpoint (1,2)
    vm[7] = openS ? 16 | 128 : 16;
    vi[7] = openS ? 0.5 : 1.0;
    va[7] = openS ? 1.0 : 0.88;

    // 0: NW corner (0,0)
    const nwVis =
      cNW !== CELL_WALL &&
      cNW !== CELL_PILLAR &&
      ((openN && (wN & 8) === 0) || (openW && (wW & 1) === 0));
    const m0 = 16 | (openN ? 2 : 0) | (openW ? 8 : 0) | (nwVis ? 1 : 0);
    vm[0] = m0;
    vi[0] = 1 / POPCOUNT_512[m0];
    if (!openN && !openW) va[0] = 0.76;
    else if (
      (wb & (1 | 8)) !== 0 ||
      (openW && (wW & 1) !== 0) ||
      (openN && (wN & 8) !== 0)
    ) {
      va[0] = 0.88;
    } else {
      va[0] = 1.0;
    }

    // 2: NE corner (2,0)
    const neVis =
      cNE !== CELL_WALL &&
      cNE !== CELL_PILLAR &&
      ((openN && (wN & 2) === 0) || (openE && (wE & 1) === 0));
    const m2 = 16 | (openN ? 2 : 0) | (openE ? 32 : 0) | (neVis ? 4 : 0);
    vm[2] = m2;
    vi[2] = 1 / POPCOUNT_512[m2];
    if (!openN && !openE) va[2] = 0.76;
    else if (
      (wb & (1 | 2)) !== 0 ||
      (openE && (wE & 1) !== 0) ||
      (openN && (wN & 2) !== 0)
    ) {
      va[2] = 0.88;
    } else {
      va[2] = 1.0;
    }

    // 6: SW corner (0,2)
    const swVis =
      cSW !== CELL_WALL &&
      cSW !== CELL_PILLAR &&
      ((openS && (wS & 8) === 0) || (openW && (wW & 4) === 0));
    const m6 = 16 | (openS ? 128 : 0) | (openW ? 8 : 0) | (swVis ? 64 : 0);
    vm[6] = m6;
    vi[6] = 1 / POPCOUNT_512[m6];
    if (!openS && !openW) va[6] = 0.76;
    else if (
      (wb & (4 | 8)) !== 0 ||
      (openW && (wW & 4) !== 0) ||
      (openS && (wS & 8) !== 0)
    ) {
      va[6] = 0.88;
    } else {
      va[6] = 1.0;
    }

    // 8: SE corner (2,2)
    const seVis =
      cSE !== CELL_WALL &&
      cSE !== CELL_PILLAR &&
      ((openS && (wS & 2) === 0) || (openE && (wE & 4) === 0));
    const m8 = 16 | (openS ? 128 : 0) | (openE ? 32 : 0) | (seVis ? 256 : 0);
    vm[8] = m8;
    vi[8] = 1 / POPCOUNT_512[m8];
    if (!openS && !openE) va[8] = 0.76;
    else if (
      (wb & (4 | 2)) !== 0 ||
      (openE && (wE & 4) !== 0) ||
      (openS && (wS & 2) !== 0)
    ) {
      va[8] = 0.88;
    } else {
      va[8] = 1.0;
    }

    const anyMask = m0 | m2 | m6 | m8;

    // Collect active lights reaching ANY cell in this cell's connected 3x3 neighborhood
    let localCount = 0;
    const maxRange = LIGHT_R + 1;
    const maxCellR2 = (LIGHT_R + 1.5) * (LIGHT_R + 1.5);
    const midX = cx + 0.5;
    const midY = cy + 0.5;
    for (let i = 0; i < this.activeLightsCount; i++) {
      const l = this.activeLights[i];
      if (Math.abs(l.x - cx) > maxRange || Math.abs(l.y - cy) > maxRange) continue;
      const dx = l.x + 0.5 - midX;
      const dy = l.y + 0.5 - midY;
      if (dx * dx + dy * dy > maxCellR2) continue;

      let lMask = 0;
      if ((anyMask & 1) !== 0 && isCellInLightVis(l.x, l.y, l.vis, cx - 1, cy - 1)) lMask |= 1;
      if ((anyMask & 2) !== 0 && isCellInLightVis(l.x, l.y, l.vis, cx, cy - 1)) lMask |= 2;
      if ((anyMask & 4) !== 0 && isCellInLightVis(l.x, l.y, l.vis, cx + 1, cy - 1)) lMask |= 4;
      if ((anyMask & 8) !== 0 && isCellInLightVis(l.x, l.y, l.vis, cx - 1, cy)) lMask |= 8;
      if ((anyMask & 16) !== 0 && isCellInLightVis(l.x, l.y, l.vis, cx, cy)) lMask |= 16;
      if ((anyMask & 32) !== 0 && isCellInLightVis(l.x, l.y, l.vis, cx + 1, cy)) lMask |= 32;
      if ((anyMask & 64) !== 0 && isCellInLightVis(l.x, l.y, l.vis, cx - 1, cy + 1)) lMask |= 64;
      if ((anyMask & 128) !== 0 && isCellInLightVis(l.x, l.y, l.vis, cx, cy + 1)) lMask |= 128;
      if ((anyMask & 256) !== 0 && isCellInLightVis(l.x, l.y, l.vis, cx + 1, cy + 1)) lMask |= 256;

      if (lMask !== 0 && localCount < this.cellLocalLights.length) {
        this.cellLocalLights[localCount] = l;
        this.cellLocalLightMasks[localCount] = lMask;
        localCount++;
      }
    }
    this.cellLocalLightsCount = localCount;
  }

  private ensureFloorCellLights(cx: number, cy: number, idx: number): void {
    this.floorLightStamp[idx] = this.renderFrameId;
    this.prepareConnected3x3Neighborhood(cx, cy, idx);

    const localCount = this.cellLocalLightsCount;
    const grid = this.floorLightGrid;
    const aoGrid = this.floorAoGrid;
    const base = idx * 27;
    const aoBase = idx * 9;
    const rSq = LIGHT_R * LIGHT_R;
    const vz = CEIL_H - 0.05;
    const vz2 = vz * vz;
    const vm = this.vertMaskScratch;
    const vi = this.vertInvCountScratch;
    const va = this.vertAoScratch;

    for (let gy = 0; gy < 3; gy++) {
      const wy = cy + gy * 0.5;
      for (let gx = 0; gx < 3; gx++) {
        const vIdx = gy * 3 + gx;
        const wx = cx + gx * 0.5;
        const vMask = vm[vIdx];
        const vInv = vi[vIdx];
        const ao = va[vIdx];
        aoGrid[aoBase + vIdx] = ao;

        let lr = AMBIENT_LIGHT;
        let lg = AMBIENT_LIGHT;
        let lb = AMBIENT_LIGHT;

        for (let i = 0; i < localCount; i++) {
          const hits = POPCOUNT_512[this.cellLocalLightMasks[i] & vMask];
          if (hits === 0) continue;

          const l = this.cellLocalLights[i];
          const vx = l.x + 0.5 - wx;
          const vy = l.y + 0.5 - wy;
          const horizD2 = vx * vx + vy * vy;
          if (horizD2 > rSq) continue;
          const d2 = horizD2 + vz2;
          const invD = 1 / Math.sqrt(d2 + 1e-6);
          const cosT = vz * invD;
          const visWeight = hits * vInv;
          const att = ((l.intensity * LIGHT_POWER * cosT) / (d2 + 0.25)) * visWeight;
          lr += att * l.r;
          lg += att * l.g;
          lb += att * l.b;
        }

        const outOff = base + vIdx * 3;
        grid[outOff] = lr * ao;
        grid[outOff + 1] = lg * ao;
        grid[outOff + 2] = lb * ao;
      }
    }
  }

  private ensureCeilCellLights(cx: number, cy: number, idx: number): void {
    this.ceilLightStamp[idx] = this.renderFrameId;
    this.prepareConnected3x3Neighborhood(cx, cy, idx);

    const localCount = this.cellLocalLightsCount;
    const grid = this.ceilLightGrid;
    const base = idx * 27;
    const rSq = LIGHT_R * LIGHT_R;
    const vm = this.vertMaskScratch;
    const vi = this.vertInvCountScratch;
    const va = this.vertAoScratch;

    for (let gy = 0; gy < 3; gy++) {
      const wy = cy + gy * 0.5;
      for (let gx = 0; gx < 3; gx++) {
        const vIdx = gy * 3 + gx;
        const wx = cx + gx * 0.5;
        const vMask = vm[vIdx];
        const vInv = vi[vIdx];
        const ao = va[vIdx];

        let lr = AMBIENT_LIGHT + 0.025;
        let lg = AMBIENT_LIGHT + 0.025;
        let lb = AMBIENT_LIGHT + 0.025;

        for (let i = 0; i < localCount; i++) {
          const hits = POPCOUNT_512[this.cellLocalLightMasks[i] & vMask];
          if (hits === 0) continue;

          const l = this.cellLocalLights[i];
          const vx = l.x + 0.5 - wx;
          const vy = l.y + 0.5 - wy;
          const horizD2 = vx * vx + vy * vy;
          if (horizD2 > rSq) continue;

          // Soft upward indirect room bounce around ON ceiling fixtures (always dimmer than floor)
          const visWeight = hits * vInv;
          const att = ((l.intensity * 1.15) / (horizD2 + 1.6)) * visWeight;
          lr += att * l.r;
          lg += att * l.g;
          lb += att * l.b;
        }

        const outOff = base + vIdx * 3;
        grid[outOff] = lr * ao;
        grid[outOff + 1] = lg * ao;
        grid[outOff + 2] = lb * ao;
      }
    }
  }

  private stepMovement(params: EngineStepParams): void {
    const dt = params.dt;
    const keys = params.keys;

    if (keys['arrowleft']) this.angle -= 2.25 * dt;
    if (keys['arrowright']) this.angle += 2.25 * dt;
    if (keys['arrowup']) this.pitchPx = Math.min(this.rh * 0.28, this.pitchPx + 140 * dt);
    if (keys['arrowdown']) this.pitchPx = Math.max(-this.rh * 0.28, this.pitchPx - 140 * dt);

    let moveF = 0;
    let moveS = 0;
    if (keys['w']) moveF += 1;
    if (keys['s']) moveF -= 1;
    if (keys['a']) moveS -= 1;
    if (keys['d']) moveS += 1;

    const isRunning = Boolean(keys['shift']);
    const speed = isRunning ? 3.45 : 2.15;

    if (moveF !== 0 || moveS !== 0) {
      const len = Math.hypot(moveF, moveS);
      const nf = moveF / len;
      const ns = moveS / len;
      const cosA = Math.cos(this.angle);
      const sinA = Math.sin(this.angle);
      const vx = (cosA * nf - sinA * ns) * speed * dt;
      const vy = (sinA * nf + cosA * ns) * speed * dt;

      const resolved = resolveCircleWallCollision(
        this.px,
        this.py,
        this.px + vx,
        this.py + vy,
        this.cells,
        this.wallBits,
        PLAYER_RADIUS
      );
      const moved = Math.hypot(resolved.x - this.px, resolved.y - this.py);
      this.px = resolved.x;
      this.py = resolved.y;

      this.bobPhase += moved * (isRunning ? 4.8 : 4.1);
      this.bobOffset = Math.sin(this.bobPhase) * (isRunning ? 0.032 : 0.021);
      this.stepDistAccum += moved;
      if (this.stepDistAccum >= 0.72) {
        this.stepDistAccum = 0;
        params.onFootstep?.();
      }
    } else {
      this.bobOffset *= 0.85;
    }

    // Jump & gravity
    if (keys[' '] && this.isGrounded) {
      this.velY = 1.65;
      this.isGrounded = false;
      params.onJump?.();
    }
    if (!this.isGrounded) {
      this.velY -= 5.2 * dt;
      this.jumpOffset += this.velY * dt;
      if (this.jumpOffset <= 0) {
        const impact = Math.abs(this.velY);
        this.jumpOffset = 0;
        this.velY = 0;
        this.isGrounded = true;
        params.onLand?.(impact);
      }
    }
  }

  public step(params: EngineStepParams): void {
    this.cells = params.cells;
    this.wallBits = params.wallBits;
    this.wallSideCounts = params.wallSideCounts;
    this.seenBits = params.seenBits;

    // Update live light intensities ONLY (Rule 7: flicker never re-casts visibility!)
    const lightEntries = params.physicalLights;
    for (let i = 0; i < this.allLights.length; i++) {
      const rt = this.allLights[i];
      const src = lightEntries[rt.id];
      if (src) rt.intensity = src.intensity;
    }

    // Recompute <= 8 dirty lights per frame
    this.updateDirtyLightVis(8);

    if (params.isPlaying) {
      this.stepMovement(params);
    }

    this.renderFrame(params);
  }

  /**
   * Renders full 2.5D perspective frame into pixelBuf (half-res) & blits with smoothing off.
   */
  public renderFrame(params: EngineStepParams): void {
    const W = this.rw;
    const H = this.rh;
    const F = H; // Rule 6: vertical focal length equals height
    const eyeZ = EYE_H + this.bobOffset + this.jumpOffset * 0.42;
    const horizon = H * 0.5 + this.pitchPx + this.bobOffset * H * 0.06;

    const dirX = Math.cos(this.angle);
    const dirY = Math.sin(this.angle);

    this.renderFrameId++;
    if (this.renderFrameId >= 0x7ffffff0) {
      this.floorLightStamp.fill(0);
      this.ceilLightStamp.fill(0);
      this.propDepthStamp.fill(0);
      this.renderFrameId = 1;
    }
    const frameId = this.renderFrameId;

    // Build active nearby ON lights list (no allocation)
    let activeCount = 0;
    const cullR = FOG_FULL + LIGHT_R + 1;
    const cullR2 = cullR * cullR;
    for (let i = 0; i < this.allLights.length; i++) {
      const l = this.allLights[i];
      if (l.intensity <= 0.005) continue;
      if (l.visDirty) {
        recomputeLightVis(l.x, l.y, this.cells, this.wallBits, l.vis);
        l.visDirty = false;
      }
      const dx = l.x + 0.5 - this.px;
      const dy = l.y + 0.5 - this.py;
      if (dx * dx + dy * dy <= cullR2 && activeCount < this.activeLights.length) {
        this.activeLights[activeCount++] = l;
      }
    }
    this.activeLightsCount = activeCount;

    const buf = this.pixelBuf;
    const texWallMain = this.textures.wallMain;
    const texWallPillar = this.textures.wallPillar;
    const texWallPart = this.textures.wallPartition;
    const texFloor = this.textures.floor;
    const texCeil = this.textures.ceiling;
    const isFlashOn = params.isFlashlightOn;
    const flashCharge = params.flashlightCharge;
    const hasFlash = isFlashOn && flashCharge > 0;
    const batteryFactor = hasFlash ? 0.35 + 0.65 * (flashCharge / 100) : 0;
    const flashMul = FLASHLIGHT_POWER * batteryFactor;
    const isPool = this.worldType === 'POOLROOMS';
    const flashTintR = isPool ? 0.85 : 1.0;
    const flashTintG = isPool ? 0.96 : 0.95;
    const flashTintB = isPool ? 1.0 : 0.82;
    const flashR2 = LIGHT_R * LIGHT_R;
    const cells = this.cells;
    const wallBits = this.wallBits;
    const seenBits = this.seenBits;
    const holeMap = this.holeMap;
    const lut = SHARED_TONE_LUT;
    const fStamp = this.floorLightStamp;
    const fGrid = this.floorLightGrid;
    const fAoGrid = this.floorAoGrid;
    const cStamp = this.ceilLightStamp;
    const cGrid = this.ceilLightGrid;

    // 1. Cast horizontal camera rays via traceDDA & compute wall column bounds
    for (let x = 0; x < W; x++) {
      const camX = (x + 0.5 - W * 0.5) / F;
      const rx = dirX - dirY * camX;
      const ry = dirY + dirX * camX;
      const toX = this.px + rx * RAY_RANGE;
      const toY = this.py + ry * RAY_RANGE;

      const hit = traceDDA(
        this.px,
        this.py,
        toX,
        toY,
        'ray',
        cells,
        wallBits,
        this.ddaScratch,
        seenBits
      );

      if (hit) {
        const d = Math.max(0.05, this.ddaScratch.dist / Math.hypot(rx, ry));
        this.zBuffer[x] = d;
        this.colHitDist[x] = d;
        this.colHitX[x] = this.ddaScratch.hitX;
        this.colHitY[x] = this.ddaScratch.hitY;
        this.colHitNx[x] = this.ddaScratch.normalX;
        this.colHitNy[x] = this.ddaScratch.normalY;
        this.colHitCode[x] = this.ddaScratch.cellCode;
        this.colHitU[x] = this.ddaScratch.u;
        this.colWallSide[x] = this.ddaScratch.wallSide;
        this.colTop[x] = horizon - ((CEIL_H - eyeZ) * F) / d;
        this.colBot[x] = horizon + (eyeZ * F) / d;
      } else {
        this.zBuffer[x] = RAY_RANGE;
        this.colHitDist[x] = RAY_RANGE;
        this.colTop[x] = horizon;
        this.colBot[x] = horizon;
      }
    }

    // 2. Floor and ceiling scanline casting at RENDER_SCALE = 0.5 (Rule 6)
    const camLeftX = dirX - dirY * ((0.5 - W * 0.5) / F);
    const camLeftY = dirY + dirX * ((0.5 - W * 0.5) / F);
    const camRightX = dirX - dirY * ((W - 0.5 - W * 0.5) / F);
    const camRightY = dirY + dirX * ((W - 0.5 - W * 0.5) / F);
    const spanX = (camRightX - camLeftX) / Math.max(1, W - 1);
    const spanY = (camRightY - camLeftY) / Math.max(1, W - 1);

    const ceilHeightAboveEye = CEIL_H - eyeZ;
    const horizFloorRow = Math.floor(horizon);

    for (let y = 0; y < H; y++) {
      const isCeiling = y < horizFloorRow;
      const pDistDenom = isCeiling ? horizon - y : y - horizon;
      const rowOffset = y * W * 4;

      if (pDistDenom <= 0.25) {
        for (let x = 0; x < W; x++) {
          const p = rowOffset + x * 4;
          buf[p] = 0;
          buf[p + 1] = 0;
          buf[p + 2] = 0;
          buf[p + 3] = 255;
        }
        continue;
      }

      const rowDist = ((isCeiling ? ceilHeightAboveEye : eyeZ) * F) / pDistDenom;
      if (rowDist >= FOG_FULL) {
        for (let x = 0; x < W; x++) {
          const p = rowOffset + x * 4;
          buf[p] = 0;
          buf[p + 1] = 0;
          buf[p + 2] = 0;
          buf[p + 3] = 255;
        }
        continue;
      }

      const fog =
        rowDist <= FOG_START
          ? 1
          : 1 - (rowDist - FOG_START) / (FOG_FULL - FOG_START);

      const stepX = rowDist * spanX;
      const stepY = rowDist * spanY;
      let wx = this.px + rowDist * camLeftX;
      let wy = this.py + rowDist * camLeftY;
      const fz = isCeiling ? EYE_H - CEIL_H : EYE_H;
      const nz = isCeiling ? -1 : 1;

      for (let x = 0; x < W; x++, wx += stepX, wy += stepY) {
        const p = rowOffset + x * 4;
        // Skip pixels occluded by walls (filled in step 3)
        if (rowDist >= this.zBuffer[x] && (isCeiling ? y >= this.colTop[x] : y <= this.colBot[x])) {
          continue;
        }

        const cx = Math.floor(wx);
        const cy = Math.floor(wy);
        if (cx < 0 || cx >= GRID_SIZE || cy < 0 || cy >= GRID_SIZE) {
          buf[p] = 0;
          buf[p + 1] = 0;
          buf[p + 2] = 0;
          buf[p + 3] = 255;
          continue;
        }

        const fx = wx - cx;
        const fy = wy - cy;
        const idx = cellIndex(cx, cy);

        if (isCeiling) {
          // Flat light panel check at CEIL_H
          const lIdx = this.ceilLightLookup[idx];
          if (
            lIdx >= 0 &&
            fx > 0.24 &&
            fx < 0.76 &&
            fy > 0.34 &&
            fy < 0.66
          ) {
            const lt = this.allLights[lIdx];
            if (lt.intensity > 0.05) {
              const louver = (Math.floor(fx * 16) & 1) === 0 ? 1.0 : 0.84;
              const emit = Math.min(1, (0.68 + 0.32 * lt.intensity) * louver * fog);
              buf[p] = Math.min(255, (lt.r * emit * 255) | 0);
              buf[p + 1] = Math.min(255, (lt.g * emit * 255) | 0);
              buf[p + 2] = Math.min(255, (lt.b * emit * 255) | 0);
              buf[p + 3] = 255;
              continue;
            }
          }

          // Rule 6: perspective whole-world ceiling tile grid lines
          const isGridLine = fx < 0.045 || fy < 0.045 || fx > 0.955 || fy > 0.955;
          const tx = ((fx * TEX_SIZE) | 0) & (TEX_SIZE - 1);
          const ty = ((fy * TEX_SIZE) | 0) & (TEX_SIZE - 1);
          const ti = (ty * TEX_SIZE + tx) * 3;
          let ar = texCeil[ti];
          let ag = texCeil[ti + 1];
          let ab = texCeil[ti + 2];
          if (isGridLine) {
            ar *= 0.45;
            ag *= 0.45;
            ab *= 0.45;
          }

          if (cStamp[idx] !== frameId) {
            this.ensureCeilCellLights(cx, cy, idx);
          }

          const qx = fx < 0.5 ? 0 : 1;
          const qy = fy < 0.5 ? 0 : 1;
          const bx = qx === 0 ? fx * 2 : (fx - 0.5) * 2;
          const by = qy === 0 ? fy * 2 : (fy - 0.5) * 2;
          const ibx = 1 - bx;
          const iby = 1 - by;
          const w00 = ibx * iby;
          const w10 = bx * iby;
          const w01 = ibx * by;
          const w11 = bx * by;
          const cb = idx * 27;
          const c00 = cb + (qy * 3 + qx) * 3;
          const c10 = c00 + 3;
          const c01 = c00 + 9;
          const c11 = c01 + 3;

          let lr = cGrid[c00] * w00 + cGrid[c10] * w10 + cGrid[c01] * w01 + cGrid[c11] * w11;
          let lg = cGrid[c00 + 1] * w00 + cGrid[c10 + 1] * w10 + cGrid[c01 + 1] * w01 + cGrid[c11 + 1] * w11;
          let lb = cGrid[c00 + 2] * w00 + cGrid[c10 + 2] * w10 + cGrid[c01 + 2] * w01 + cGrid[c11 + 2] * w11;

          if (hasFlash) {
            const pfx = this.px - wx;
            const pfy = this.py - wy;
            const d2 = pfx * pfx + pfy * pfy + fz * fz;
            if (d2 > 1e-4 && d2 < flashR2) {
              const invD = 1 / Math.sqrt(d2);
              const coneCos = (-pfx * dirX - pfy * dirY) * invD;
              if (coneCos > 0.72) {
                const spot = Math.min(1, (coneCos - 0.72) / 0.22);
                const cosT = Math.max(0, fz * nz * invD);
                if (cosT > 0) {
                  const att = (flashMul * spot * spot * cosT) / (d2 + 0.25);
                  lr += att * flashTintR;
                  lg += att * flashTintG;
                  lb += att * flashTintB;
                }
              }
            }
          }

          const kr = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lr * ar * TONE_LUT_SCALE) | 0);
          const kg = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lg * ag * TONE_LUT_SCALE) | 0);
          const kb = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lb * ab * TONE_LUT_SCALE) | 0);
          buf[p] = (lut[kr] * fog) | 0;
          buf[p + 1] = (lut[kg] * fog) | 0;
          buf[p + 2] = (lut[kb] * fog) | 0;
          buf[p + 3] = 255;
        } else {
          // Floor (check hole pits first)
          const holeKind = holeMap[idx];
          if (holeKind === 1) {
            const dxH = fx - 0.5;
            const dyH = fy - 0.5;
            const r2H = dxH * dxH + dyH * dyH;
            if (r2H < 0.14) {
              buf[p] = (6 * fog) | 0;
              buf[p + 1] = (5 * fog) | 0;
              buf[p + 2] = (5 * fog) | 0;
              buf[p + 3] = 255;
              continue;
            } else if (r2H < 0.175) {
              buf[p] = (62 * fog) | 0;
              buf[p + 1] = (46 * fog) | 0;
              buf[p + 2] = (28 * fog) | 0;
              buf[p + 3] = 255;
              continue;
            }
          }

          const tx = ((fx * TEX_SIZE) | 0) & (TEX_SIZE - 1);
          const ty = ((fy * TEX_SIZE) | 0) & (TEX_SIZE - 1);
          const ti = (ty * TEX_SIZE + tx) * 3;
          let ar = texFloor[ti];
          let ag = texFloor[ti + 1];
          let ab = texFloor[ti + 2];

          if (isPool && (fx < 0.035 || fy < 0.035)) {
            ar *= 0.65;
            ag *= 0.72;
            ab *= 0.75;
          }

          if (fStamp[idx] !== frameId) {
            this.ensureFloorCellLights(cx, cy, idx);
          }

          // Bilinear interpolation inside cell's 3x3 connected-vertex light & AO cache
          const qx = fx < 0.5 ? 0 : 1;
          const qy = fy < 0.5 ? 0 : 1;
          const bx = qx === 0 ? fx * 2 : (fx - 0.5) * 2;
          const by = qy === 0 ? fy * 2 : (fy - 0.5) * 2;
          const ibx = 1 - bx;
          const iby = 1 - by;
          const w00 = ibx * iby;
          const w10 = bx * iby;
          const w01 = ibx * by;
          const w11 = bx * by;
          const fb = idx * 27;
          const i00 = fb + (qy * 3 + qx) * 3;
          const i10 = i00 + 3;
          const i01 = i00 + 9;
          const i11 = i01 + 3;

          let lr = fGrid[i00] * w00 + fGrid[i10] * w10 + fGrid[i01] * w01 + fGrid[i11] * w11;
          let lg = fGrid[i00 + 1] * w00 + fGrid[i10 + 1] * w10 + fGrid[i01 + 1] * w01 + fGrid[i11 + 1] * w11;
          let lb = fGrid[i00 + 2] * w00 + fGrid[i10 + 2] * w10 + fGrid[i01 + 2] * w01 + fGrid[i11 + 2] * w11;

          if (hasFlash) {
            const pfx = this.px - wx;
            const pfy = this.py - wy;
            const d2 = pfx * pfx + pfy * pfy + fz * fz;
            if (d2 > 1e-4 && d2 < flashR2) {
              const invD = 1 / Math.sqrt(d2);
              const coneCos = (-pfx * dirX - pfy * dirY) * invD;
              if (coneCos > 0.72) {
                const spot = Math.min(1, (coneCos - 0.72) / 0.22);
                const cosT = Math.max(0, fz * nz * invD);
                if (cosT > 0) {
                  const abBase = idx * 9 + (qy * 3 + qx);
                  const smoothAo =
                    fAoGrid[abBase] * w00 +
                    fAoGrid[abBase + 1] * w10 +
                    fAoGrid[abBase + 3] * w01 +
                    fAoGrid[abBase + 4] * w11;
                  const att = ((flashMul * spot * spot * cosT) / (d2 + 0.25)) * smoothAo;
                  lr += att * flashTintR;
                  lg += att * flashTintG;
                  lb += att * flashTintB;
                }
              }
            }
          }

          const kr = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lr * ar * TONE_LUT_SCALE) | 0);
          const kg = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lg * ag * TONE_LUT_SCALE) | 0);
          const kb = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lb * ab * TONE_LUT_SCALE) | 0);
          buf[p] = (lut[kr] * fog) | 0;
          buf[p + 1] = (lut[kg] * fog) | 0;
          buf[p + 2] = (lut[kb] * fog) | 0;
          buf[p + 3] = 255;
        }
      }
    }

    // 3. Textured, 3-height tangent-smoothed shaded wall columns (CEIL_H = 1.25, EYE_H = 0.5)
    for (let x = 0; x < W; x++) {
      const d = this.colHitDist[x];
      if (d >= FOG_FULL) continue;

      const fog =
        d <= FOG_START ? 1 : 1 - (d - FOG_START) / (FOG_FULL - FOG_START);

      const topF = this.colTop[x];
      const botF = this.colBot[x];
      const colSpan = Math.max(1, botF - topF);
      const yStart = Math.max(0, Math.ceil(topF));
      const yEnd = Math.min(H - 1, Math.floor(botF));
      if (yEnd < yStart) continue;

      const hitX = this.colHitX[x];
      const hitY = this.colHitY[x];
      const nx = this.colHitNx[x];
      const ny = this.colHitNy[x];
      const code = this.colHitCode[x];
      const tex =
        code === CELL_PILLAR
          ? texWallPillar
          : code === CELL_ROOM || code === CELL_CORRIDOR || code === CELL_START_NODE
            ? texWallPart
            : texWallMain;

      // Rule 7: Walls shaded with their side normal at 3 heights (floor, eye, ceiling)
      this.sampleWallColumnLights(hitX, hitY, nx, ny, isFlashOn, flashCharge);

      const tx = ((this.colHitU[x] * TEX_SIZE) | 0) & (TEX_SIZE - 1);
      const sideDark = Math.abs(nx) > 0.5 ? 0.94 : 1.0;

      for (let y = yStart; y <= yEnd; y++) {
        const v = Math.max(0, Math.min(0.999, (y - topF) / colSpan)); // 0=ceil, 1=floor
        const ty = (v * TEX_SIZE) | 0;
        const ti = (ty * TEX_SIZE + tx) * 3;
        const ar = tex[ti] * sideDark;
        const ag = tex[ti + 1] * sideDark;
        const ab = tex[ti + 2] * sideDark;

        // Vertical 3-point lighting interpolation (CEIL_H at v=0, EYE_H at v=0.6, floor at v=1.0)
        let lr: number;
        let lg: number;
        let lb: number;
        if (v < 0.6) {
          const t = v / 0.6;
          lr = this.lightWallCeil[0] + (this.lightWallMid[0] - this.lightWallCeil[0]) * t;
          lg = this.lightWallCeil[1] + (this.lightWallMid[1] - this.lightWallCeil[1]) * t;
          lb = this.lightWallCeil[2] + (this.lightWallMid[2] - this.lightWallCeil[2]) * t;
        } else {
          const t = (v - 0.6) / 0.4;
          lr = this.lightWallMid[0] + (this.lightWallFloor[0] - this.lightWallMid[0]) * t;
          lg = this.lightWallMid[1] + (this.lightWallFloor[1] - this.lightWallMid[1]) * t;
          lb = this.lightWallMid[2] + (this.lightWallFloor[2] - this.lightWallMid[2]) * t;
        }

        const p = (y * W + x) * 4;
        const kr = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lr * ar * TONE_LUT_SCALE) | 0);
        const kg = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lg * ag * TONE_LUT_SCALE) | 0);
        const kb = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lb * ab * TONE_LUT_SCALE) | 0);
        buf[p] = (lut[kr] * fog) | 0;
        buf[p + 1] = (lut[kg] * fog) | 0;
        buf[p + 2] = (lut[kb] * fog) | 0;
        buf[p + 3] = 255;
      }
    }

    // 4. Depth-buffered props, notes, switches, exit portal, P2P companion & entity
    // (Using the exact same sampleLightAt, toneMap LUT, and fog!)
    this.renderPropsAndActors(params, F, eyeZ, horizon, dirX, dirY);

    // 5. Post-process: film grain, CRT scanlines, radial helmet vignette
    this.applyPostEffects(params, W, H);

    // 6. Blit half-res ImageData and scale up with smoothing off (Rule 6)
    if (this.lowCtx && this.lowImgData && this.ctx) {
      this.lowCtx.putImageData(this.lowImgData, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
      this.ctx.drawImage(this.lowCanvas!, 0, 0, this.viewW, this.viewH);
    }
  }

  private getCachedColor(colorStr?: string): [number, number, number] {
    const key = colorStr && colorStr.trim() ? colorStr.trim() : '__default__';
    let rgb = this.propColorCache.get(key);
    if (!rgb) {
      rgb = key === '__default__' ? [0.72, 0.68, 0.58] : parseRgbString(key);
      this.propColorCache.set(key, rgb);
    }
    return rgb;
  }

  private resetPropBoxes(): void {
    this.propBoxCount = 0;
    this.propOuterBounds[0] = 1e9;
    this.propOuterBounds[1] = -1e9;
    this.propOuterBounds[2] = 1e9;
    this.propOuterBounds[3] = -1e9;
    this.propOuterBounds[4] = 1e9;
    this.propOuterBounds[5] = -1e9;
  }

  private addPropBox(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number
  ): void {
    const k = this.propBoxCount;
    if (k >= 6) return;
    this.propBoxMinX[k] = minX;
    this.propBoxMaxX[k] = maxX;
    this.propBoxMinY[k] = minY;
    this.propBoxMaxY[k] = maxY;
    this.propBoxMinZ[k] = minZ;
    this.propBoxMaxZ[k] = maxZ;
    this.propBoxCount = k + 1;

    if (minX < this.propOuterBounds[0]) this.propOuterBounds[0] = minX;
    if (maxX > this.propOuterBounds[1]) this.propOuterBounds[1] = maxX;
    if (minY < this.propOuterBounds[2]) this.propOuterBounds[2] = minY;
    if (maxY > this.propOuterBounds[3]) this.propOuterBounds[3] = maxY;
    if (minZ < this.propOuterBounds[4]) this.propOuterBounds[4] = minZ;
    if (maxZ > this.propOuterBounds[5]) this.propOuterBounds[5] = maxZ;
  }

  private buildPropBoxes(it: EngineItemInput): void {
    this.resetPropBoxes();
    const wx = it.x;
    const wy = it.y;
    const ch = it.char || '';
    const nl = (it.name || '').toLowerCase();

    if (
      ch === '〰️' ||
      ch === '📄' ||
      ch === '▲' ||
      ch === '▞' ||
      nl.includes('grieta') ||
      nl.includes('papeles') ||
      nl.includes('escombros') ||
      nl.includes('montículo') ||
      nl.includes('monticulo')
    ) {
      // floor_decal: flat quad on floor, 0.02 high
      this.addPropBox(wx - 0.30, wx + 0.30, wy - 0.30, wy + 0.30, 0, 0.02);
    } else if (ch === '🪑' || nl.includes('silla')) {
      // chair: seat + back + 4 legs
      this.addPropBox(wx - 0.20, wx + 0.20, wy - 0.20, wy + 0.20, 0.40, 0.45);
      this.addPropBox(wx - 0.20, wx + 0.20, wy + 0.15, wy + 0.20, 0.45, 0.85);
      this.addPropBox(wx - 0.19, wx - 0.15, wy - 0.19, wy - 0.15, 0, 0.40);
      this.addPropBox(wx + 0.15, wx + 0.19, wy - 0.19, wy - 0.15, 0, 0.40);
      this.addPropBox(wx - 0.19, wx - 0.15, wy + 0.15, wy + 0.19, 0, 0.40);
      this.addPropBox(wx + 0.15, wx + 0.19, wy + 0.15, wy + 0.19, 0, 0.40);
    } else if (ch === '┳' || nl.includes('mesa') || nl.includes('escritorio')) {
      // table: top 0.70 x 0.70 x 0.05 (z 0.67..0.72) + 4 legs 0.05 x 0.05 (0..0.67)
      this.addPropBox(wx - 0.35, wx + 0.35, wy - 0.35, wy + 0.35, 0.67, 0.72);
      this.addPropBox(wx - 0.35, wx - 0.30, wy - 0.35, wy - 0.30, 0, 0.67);
      this.addPropBox(wx + 0.30, wx + 0.35, wy - 0.35, wy - 0.30, 0, 0.67);
      this.addPropBox(wx - 0.35, wx - 0.30, wy + 0.30, wy + 0.35, 0, 0.67);
      this.addPropBox(wx + 0.30, wx + 0.35, wy + 0.30, wy + 0.35, 0, 0.67);
    } else if (ch === '🚧' || ch === '🛑' || nl.includes('barrera') || nl.includes('valla')) {
      // barrier: 0.80 x 0.25 x 0.60
      this.addPropBox(wx - 0.40, wx + 0.40, wy - 0.125, wy + 0.125, 0, 0.60);
    } else if (ch === '█' || nl.includes('archivador')) {
      // cabinet: 0.45 x 0.45 x 1.20
      this.addPropBox(wx - 0.225, wx + 0.225, wy - 0.225, wy + 0.225, 0, 1.20);
    } else if (ch === '📦' || nl.includes('caja')) {
      // crate: 0.50 x 0.50 x 0.35
      this.addPropBox(wx - 0.25, wx + 0.25, wy - 0.25, wy + 0.25, 0, 0.35);
    } else if (ch === '🚓' || ch === '🚐') {
      // vehicle: 0.90 x 1.40 x 0.70
      this.addPropBox(wx - 0.45, wx + 0.45, wy - 0.70, wy + 0.70, 0, 0.70);
    } else {
      // unknown: 0.40 x 0.40 x 0.40, logs item.name once
      const label = it.name || it.char || 'unknown';
      if (!this.loggedUnknownProps.has(label)) {
        this.loggedUnknownProps.add(label);
        console.warn('[SoftwareLiminalEngine] Prop desconocido:', label);
      }
      this.addPropBox(wx - 0.20, wx + 0.20, wy - 0.20, wy + 0.20, 0, 0.40);
    }
  }

  private projectAABBToScreenRect(
    F: number,
    eyeZ: number,
    horizon: number,
    dirX: number,
    dirY: number
  ): boolean {
    const minX = this.propOuterBounds[0];
    const maxX = this.propOuterBounds[1];
    const minY = this.propOuterBounds[2];
    const maxY = this.propOuterBounds[3];
    const minZ = this.propOuterBounds[4];
    const maxZ = this.propOuterBounds[5];
    const nearFwd = 0.08;
    const W = this.rw;
    const H = this.rh;

    let anyFront = false;
    let anyWithinFog = false;

    for (let c = 0; c < 8; c++) {
      const cx = (c & 1) === 0 ? minX : maxX;
      const cy = (c & 2) === 0 ? minY : maxY;
      const cz = (c & 4) === 0 ? minZ : maxZ;
      const dx = cx - this.px;
      const dy = cy - this.py;
      const fwd = dx * dirX + dy * dirY;
      const right = dx * -dirY + dy * dirX;
      this.cornerFwd[c] = fwd;
      this.cornerRight[c] = right;
      this.cornerUp[c] = cz - eyeZ;
      if (fwd > nearFwd) anyFront = true;
      if (fwd < FOG_FULL) anyWithinFog = true;
    }

    if (!anyFront || !anyWithinFog) return false;

    let minSx = 1e9;
    let maxSx = -1e9;
    let minSy = 1e9;
    let maxSy = -1e9;
    const halfW = W * 0.5;

    for (let e = 0; e < 12; e++) {
      const ia = AABB_EDGE_A[e];
      const ib = AABB_EDGE_B[e];
      let fa = this.cornerFwd[ia];
      let ra = this.cornerRight[ia];
      let ua = this.cornerUp[ia];
      let fb = this.cornerFwd[ib];
      let rb = this.cornerRight[ib];
      let ub = this.cornerUp[ib];

      if (fa < nearFwd && fb < nearFwd) continue;
      if (fa < nearFwd) {
        const t = (nearFwd - fa) / (fb - fa);
        fa = nearFwd;
        ra += (rb - ra) * t;
        ua += (ub - ua) * t;
      } else if (fb < nearFwd) {
        const t = (nearFwd - fb) / (fa - fb);
        fb = nearFwd;
        rb += (ra - rb) * t;
        ub += (ua - ub) * t;
      }

      const sxa = halfW + (ra * F) / fa;
      const sya = horizon - (ua * F) / fa;
      const sxb = halfW + (rb * F) / fb;
      const syb = horizon - (ub * F) / fb;

      if (sxa < minSx) minSx = sxa;
      if (sxa > maxSx) maxSx = sxa;
      if (sya < minSy) minSy = sya;
      if (sya > maxSy) maxSy = sya;

      if (sxb < minSx) minSx = sxb;
      if (sxb > maxSx) maxSx = sxb;
      if (syb < minSy) minSy = syb;
      if (syb > maxSy) maxSy = syb;
    }

    const xMin = Math.max(0, Math.floor(minSx));
    const xMax = Math.min(W - 1, Math.ceil(maxSx));
    const yMin = Math.max(0, Math.floor(minSy));
    const yMax = Math.min(H - 1, Math.ceil(maxSy));
    if (xMax < xMin || yMax < yMin) return false;

    this.rectOut[0] = xMin;
    this.rectOut[1] = xMax;
    this.rectOut[2] = yMin;
    this.rectOut[3] = yMax;
    return true;
  }

  private renderPropSolid3D(
    it: EngineItemInput,
    F: number,
    eyeZ: number,
    horizon: number,
    dirX: number,
    dirY: number,
    params: EngineStepParams
  ): void {
    this.buildPropBoxes(it);
    if (!this.projectAABBToScreenRect(F, eyeZ, horizon, dirX, dirY)) return;

    const xMin = this.rectOut[0];
    const xMax = this.rectOut[1];
    const yMin = this.rectOut[2];
    const yMax = this.rectOut[3];

    const rgb = this.getCachedColor(it.color);
    const baseR = rgb[0];
    const baseG = rgb[1];
    const baseB = rgb[2];

    // Pre-cull active lights to local prop radius so sampleLightAt executes O(localLights) per hit pixel
    const fullLights = this.activeLights;
    const fullCount = this.activeLightsCount;
    let localCount = 0;
    const lightR2 = (LIGHT_R + 1.5) * (LIGHT_R + 1.5);
    for (let i = 0; i < fullCount; i++) {
      const l = fullLights[i];
      const ldx = l.x + 0.5 - it.x;
      const ldy = l.y + 0.5 - it.y;
      if (ldx * ldx + ldy * ldy <= lightR2 && localCount < this.propLocalLights.length) {
        this.propLocalLights[localCount++] = l;
      }
    }

    this.activeLights = this.propLocalLights;
    this.activeLightsCount = localCount;

    const W = this.rw;
    const halfW = W * 0.5;
    const invF = 1 / F;
    const px = this.px;
    const py = this.py;
    const boxCount = this.propBoxCount;
    const bMinXs = this.propBoxMinX;
    const bMaxXs = this.propBoxMaxX;
    const bMinYs = this.propBoxMinY;
    const bMaxYs = this.propBoxMaxY;
    const bMinZs = this.propBoxMinZ;
    const bMaxZs = this.propBoxMaxZ;
    const colValid = this.colBoxValid;
    const colEnter = this.colBoxEnterXY;
    const colExit = this.colBoxExitXY;
    const colNx = this.colBoxNx;
    const colNy = this.colBoxNy;
    const pDepth = this.propDepthBuf;
    const pStamp = this.propDepthStamp;
    const frameId = this.renderFrameId;
    const buf = this.pixelBuf;
    const lut = SHARED_TONE_LUT;
    const lightOut = this.lightSampleOut;
    const isFlashOn = params.isFlashlightOn;
    const flashCharge = params.flashlightCharge;

    for (let x = xMin; x <= xMax; x++) {
      const wallZ = this.zBuffer[x];
      const camX = (x + 0.5 - halfW) * invF;
      const rdx = dirX - dirY * camX;
      const rdy = dirY + dirX * camX;

      let validCount = 0;
      for (let k = 0; k < boxCount; k++) {
        let t0x: number;
        let t1x: number;
        let nxe: number;
        if (Math.abs(rdx) < 1e-9) {
          if (px < bMinXs[k] || px > bMaxXs[k]) {
            colValid[k] = 0;
            continue;
          }
          t0x = -1e9;
          t1x = 1e9;
          nxe = 0;
        } else {
          const inv = 1 / rdx;
          const a = (bMinXs[k] - px) * inv;
          const b = (bMaxXs[k] - px) * inv;
          if (a < b) {
            t0x = a;
            t1x = b;
            nxe = -1;
          } else {
            t0x = b;
            t1x = a;
            nxe = 1;
          }
        }

        let t0y: number;
        let t1y: number;
        let nye: number;
        if (Math.abs(rdy) < 1e-9) {
          if (py < bMinYs[k] || py > bMaxYs[k]) {
            colValid[k] = 0;
            continue;
          }
          t0y = -1e9;
          t1y = 1e9;
          nye = 0;
        } else {
          const inv = 1 / rdy;
          const a = (bMinYs[k] - py) * inv;
          const b = (bMaxYs[k] - py) * inv;
          if (a < b) {
            t0y = a;
            t1y = b;
            nye = -1;
          } else {
            t0y = b;
            t1y = a;
            nye = 1;
          }
        }

        let tEnterXY: number;
        if (t0x > t0y) {
          tEnterXY = t0x;
          colNx[k] = nxe;
          colNy[k] = 0;
        } else {
          tEnterXY = t0y;
          colNx[k] = 0;
          colNy[k] = nye;
        }
        const tExitXY = t1x < t1y ? t1x : t1y;

        if (tEnterXY > tExitXY || tExitXY <= 0.08 || tEnterXY >= wallZ || tEnterXY >= FOG_FULL) {
          colValid[k] = 0;
          continue;
        }

        colValid[k] = 1;
        colEnter[k] = tEnterXY;
        colExit[k] = tExitXY;
        validCount++;
      }

      if (validCount === 0) continue;

      for (let y = yMin; y <= yMax; y++) {
        const pIdx = y * W + x;
        let bestT = pStamp[pIdx] === frameId ? pDepth[pIdx] : wallZ;
        if (bestT > FOG_FULL) bestT = FOG_FULL;

        const rdz = (horizon - (y + 0.5)) * invF;
        let hitSomething = false;
        let bestNx = 0;
        let bestNy = 0;
        let bestNz = 0;

        for (let k = 0; k < boxCount; k++) {
          if (colValid[k] === 0) continue;
          const tEnterXY = colEnter[k];
          if (tEnterXY >= bestT) continue;

          let t0z: number;
          let t1z: number;
          let nze: number;
          if (Math.abs(rdz) < 1e-9) {
            if (eyeZ < bMinZs[k] || eyeZ > bMaxZs[k]) continue;
            t0z = -1e9;
            t1z = 1e9;
            nze = 0;
          } else {
            const inv = 1 / rdz;
            const a = (bMinZs[k] - eyeZ) * inv;
            const b = (bMaxZs[k] - eyeZ) * inv;
            if (a < b) {
              t0z = a;
              t1z = b;
              nze = -1;
            } else {
              t0z = b;
              t1z = a;
              nze = 1;
            }
          }

          const tExit = t1z < colExit[k] ? t1z : colExit[k];
          const tEnter = t0z > tEnterXY ? t0z : tEnterXY;
          if (tEnter > tExit || tEnter <= 0.08 || tEnter >= bestT) continue;

          bestT = tEnter;
          hitSomething = true;
          if (t0z > tEnterXY) {
            bestNx = 0;
            bestNy = 0;
            bestNz = nze;
          } else {
            bestNx = colNx[k];
            bestNy = colNy[k];
            bestNz = 0;
          }
        }

        if (!hitSomething) continue;

        pDepth[pIdx] = bestT;
        pStamp[pIdx] = frameId;

        const hitX = px + bestT * rdx;
        const hitY = py + bestT * rdy;
        const hitZ = eyeZ + bestT * rdz;

        this.sampleLightAt(
          hitX,
          hitY,
          hitZ,
          bestNx,
          bestNy,
          bestNz,
          false,
          isFlashOn,
          flashCharge,
          false,
          lightOut
        );

        const faceShade =
          bestNz > 0.5
            ? 1.08
            : bestNz < -0.5
              ? 0.70
              : Math.abs(bestNy) > 0.5
                ? 0.96
                : 0.88;

        const ar = baseR * faceShade;
        const ag = baseG * faceShade;
        const ab = baseB * faceShade;
        const fog =
          bestT <= FOG_START
            ? 1
            : 1 - (bestT - FOG_START) / (FOG_FULL - FOG_START);

        const p = pIdx * 4;
        const kr = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lightOut[0] * ar * TONE_LUT_SCALE) | 0);
        const kg = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lightOut[1] * ag * TONE_LUT_SCALE) | 0);
        const kb = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lightOut[2] * ab * TONE_LUT_SCALE) | 0);
        buf[p] = (lut[kr] * fog) | 0;
        buf[p + 1] = (lut[kg] * fog) | 0;
        buf[p + 2] = (lut[kb] * fog) | 0;
        buf[p + 3] = 255;
      }
    }

    this.activeLights = fullLights;
    this.activeLightsCount = fullCount;
  }

  private drawLitBillboard(
    wx: number,
    wy: number,
    zBottom: number,
    heightWorld: number,
    widthWorld: number,
    baseR: number,
    baseG: number,
    baseB: number,
    emissive: number,
    shape: 'pillar_entity' | 'portal' | 'note' | 'switch' | 'peer',
    F: number,
    eyeZ: number,
    horizon: number,
    dirX: number,
    dirY: number,
    params: EngineStepParams
  ): void {
    const dx = wx - this.px;
    const dy = wy - this.py;
    const forwardDist = dx * dirX + dy * dirY;
    if (forwardDist <= 0.25 || forwardDist >= FOG_FULL) return;

    const rightDist = dx * -dirY + dy * dirX;
    const W = this.rw;
    const H = this.rh;
    const screenX = W * 0.5 + (rightDist * F) / forwardDist;
    const halfPxW = (widthWorld * 0.5 * F) / forwardDist;
    const xMin = Math.max(0, Math.floor(screenX - halfPxW));
    const xMax = Math.min(W - 1, Math.ceil(screenX + halfPxW));
    if (xMax < xMin) return;

    const yTopF = horizon - ((zBottom + heightWorld - eyeZ) * F) / forwardDist;
    const yBotF = horizon - ((zBottom - eyeZ) * F) / forwardDist;
    const yMin = Math.max(0, Math.ceil(yTopF));
    const yMax = Math.min(H - 1, Math.floor(yBotF));
    if (yMax < yMin) return;

    const fog =
      forwardDist <= FOG_START
        ? 1
        : 1 - (forwardDist - FOG_START) / (FOG_FULL - FOG_START);

    // Sample lighting toward viewer with the exact shared sampleLightAt function (Rule 7)
    const invD = 1 / Math.max(0.1, Math.hypot(dx, dy));
    this.sampleLightAt(
      wx,
      wy,
      zBottom + heightWorld * 0.5,
      -dx * invD,
      -dy * invD,
      0.25,
      false,
      params.isFlashlightOn,
      params.flashlightCharge,
      false,
      this.lightSampleOut
    );

    const lr = this.lightSampleOut[0] + emissive;
    const lg = this.lightSampleOut[1] + emissive;
    const lb = this.lightSampleOut[2] + emissive;
    const buf = this.pixelBuf;
    const lut = SHARED_TONE_LUT;
    const spanX = Math.max(1, halfPxW * 2);
    const spanY = Math.max(1, yBotF - yTopF);
    const pDepth = this.propDepthBuf;
    const pStamp = this.propDepthStamp;
    const frameId = this.renderFrameId;

    for (let x = xMin; x <= xMax; x++) {
      const wallZ = this.zBuffer[x];
      if (forwardDist >= wallZ) continue;
      const u = (x - (screenX - halfPxW)) / spanX; // 0..1

      for (let y = yMin; y <= yMax; y++) {
        const pIdx = y * W + x;
        const prevDepth = pStamp[pIdx] === frameId ? pDepth[pIdx] : wallZ;
        if (forwardDist >= prevDepth) continue;

        const v = (y - yTopF) / spanY; // 0 (top)..1 (bot)
        let ar = baseR;
        let ag = baseG;
        let ab = baseB;

        if (shape === 'portal') {
          const rx = (u - 0.5) * 2;
          const ry = (v - 0.5) * 2;
          const r = Math.hypot(rx, ry);
          if (r > 1.0 || (r < 0.72 && r > 0.52)) continue;
          if (r >= 0.72) {
            ar = 0.22;
            ag = 0.78;
            ab = 1.0;
          } else {
            ar = 0.45;
            ag = 0.9;
            ab = 1.0;
          }
        } else if (shape === 'pillar_entity') {
          // Crooked wire silhouette ("El Observador")
          const inHead = Math.hypot(u - 0.5, (v - 0.16) * 1.3) < 0.18;
          const inLeftLeg = Math.abs(u - (0.34 + Math.sin(v * 7) * 0.06)) < 0.055 && v > 0.22;
          const inRightLeg = Math.abs(u - (0.64 - Math.cos(v * 6) * 0.06)) < 0.05 && v > 0.24;
          const inSpine = Math.abs(u - 0.5) < 0.045 && v > 0.18 && v < 0.85;
          if (!inHead && !inLeftLeg && !inRightLeg && !inSpine) continue;
        } else if (shape === 'note') {
          if (v < 0.25 && (u < 0.2 || u > 0.8)) continue;
          if (v < 0.22) {
            ar = 0.95;
            ag = 0.92;
            ab = 0.82;
          }
        } else if (shape === 'switch') {
          const isLed = u > 0.22 && u < 0.42 && v > 0.22 && v < 0.36;
          if (isLed) {
            ar = emissive > 0.3 ? 0.15 : 0.95;
            ag = emissive > 0.3 ? 0.95 : 0.15;
            ab = 0.2;
          }
        } else if (shape === 'peer') {
          const inHead = Math.hypot(u - 0.5, (v - 0.18) * 1.4) < 0.18;
          const inBody = u > 0.26 && u < 0.74 && v >= 0.26 && v <= 0.95;
          if (!inHead && !inBody) continue;
          if (v < 0.22 && u > 0.38 && u < 0.62) {
            ar = 0.22;
            ag = 0.82;
            ab = 0.96;
          }
        }

        pDepth[pIdx] = forwardDist;
        pStamp[pIdx] = frameId;

        const p = pIdx * 4;
        const kr = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lr * ar * TONE_LUT_SCALE) | 0);
        const kg = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lg * ag * TONE_LUT_SCALE) | 0);
        const kb = Math.min(TONE_LUT_SIZE - 1, (EXPOSURE * lb * ab * TONE_LUT_SCALE) | 0);
        buf[p] = (lut[kr] * fog) | 0;
        buf[p + 1] = (lut[kg] * fog) | 0;
        buf[p + 2] = (lut[kb] * fog) | 0;
        buf[p + 3] = 255;
      }
    }
  }

  private renderPropsAndActors(
    params: EngineStepParams,
    F: number,
    eyeZ: number,
    horizon: number,
    dirX: number,
    dirY: number
  ): void {
    const maxD2 = FOG_FULL * FOG_FULL;
    const items = params.items || [];

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.type === 'NOTA' && it.collected) continue;

      const dx = it.x - this.px;
      const dy = it.y - this.py;
      if (dx * dx + dy * dy > maxD2) continue;

      if (it.type === 'DECORATION') {
        const nl = (it.name || '').toLowerCase();
        if (
          it.char === '🕳️' ||
          nl.includes('agujero') ||
          nl.includes('fosa') ||
          nl.includes('abismo') ||
          nl.includes('vacío') ||
          nl.includes('hundimiento')
        ) {
          continue; // Holes are cast directly in the floor pass
        }

        this.renderPropSolid3D(it, F, eyeZ, horizon, dirX, dirY, params);
      } else if (it.type === 'NOTA') {
        this.drawLitBillboard(
          it.x,
          it.y,
          0,
          0.42,
          0.28,
          0.32,
          0.34,
          0.36,
          0.16,
          'note',
          F,
          eyeZ,
          horizon,
          dirX,
          dirY,
          params
        );
      } else if (it.type === 'SWITCH') {
        const isRepaired = params.repairedBreakers.includes(it.id);
        this.drawLitBillboard(
          it.x,
          it.y,
          0,
          0.62,
          0.34,
          0.36,
          0.38,
          0.4,
          isRepaired ? 0.55 : 0.12,
          'switch',
          F,
          eyeZ,
          horizon,
          dirX,
          dirY,
          params
        );
      } else if (it.type === 'EXIT_PORTAL') {
        this.drawLitBillboard(
          it.x,
          it.y,
          0.08,
          0.88,
          0.72,
          0.25,
          0.82,
          1.0,
          1.1,
          'portal',
          F,
          eyeZ,
          horizon,
          dirX,
          dirY,
          params
        );
      }
    }

    if (params.peerState.active) {
      this.drawLitBillboard(
        params.peerState.gx,
        params.peerState.gy,
        0,
        0.92,
        0.38,
        0.72,
        0.64,
        0.24,
        0.05,
        'peer',
        F,
        eyeZ,
        horizon,
        dirX,
        dirY,
        params
      );
    }

    if (params.enemyState.active) {
      this.drawLitBillboard(
        params.enemyState.gx,
        params.enemyState.gy,
        0,
        1.08,
        0.48,
        0.04,
        0.04,
        0.05,
        0,
        'pillar_entity',
        F,
        eyeZ,
        horizon,
        dirX,
        dirY,
        params
      );
    }
  }

  private applyPostEffects(params: EngineStepParams, W: number, H: number): void {
    const buf = this.pixelBuf;
    const scanlines = params.scanlinesActive;
    const seedOffset = ((params.elapsed * 60) | 0) * 1973;
    const halfW = W * 0.5;
    const halfH = H * 0.5;
    const invHalfW = 1 / halfW;
    const invHalfH = 1 / halfH;

    for (let y = 0; y < H; y++) {
      const scanFactor = scanlines && (y & 1) === 1 ? 0.89 : 1.0;
      const dy = (y - halfH) * invHalfH;
      const dy2 = dy * dy;
      const rowOff = y * W * 4;

      for (let x = 0; x < W; x++) {
        const dx = (x - halfW) * invHalfW;
        const r2 = dx * dx + dy2;
        const vig = Math.max(0.32, 1.0 - r2 * 0.34);
        const h = ((x * 374761393 + y * 668265263 + seedOffset) >>> 24) & 7;
        const grain = h - 3;
        const mul = scanFactor * vig;

        const p = rowOff + x * 4;
        buf[p] = Math.max(0, Math.min(255, (buf[p] * mul + grain) | 0));
        buf[p + 1] = Math.max(0, Math.min(255, (buf[p + 1] * mul + grain) | 0));
        buf[p + 2] = Math.max(0, Math.min(255, (buf[p + 2] * mul + grain) | 0));
      }
    }
  }

  public getLightTuningSample(): { fixturePoolOut: number; darkCornerOut: number } {
    // Directly under an ON fixture (d = CEIL_H - 0.05 = 1.20), albedo = 0.65:
    const poolLight = AMBIENT_LIGHT + (1.0 * LIGHT_POWER * 1.0) / (1.2 * 1.2 + 0.25);
    const fixturePoolOut = toneMapScalar(poolLight, 0.65);
    // Dark corner (no light, 2 adjacent walls -> 1 - 0.24 = 0.76), albedo = 0.55:
    const darkCornerOut = toneMapScalar(AMBIENT_LIGHT * 0.76, 0.55);
    return { fixturePoolOut, darkCornerOut };
  }

  public dispose(): void {
    if (this.boundOnMouseDown && this.canvas) {
      this.canvas.removeEventListener('mousedown', this.boundOnMouseDown);
    }
    if (this.boundOnMouseUp) window.removeEventListener('mouseup', this.boundOnMouseUp);
    if (this.boundOnMouseMove) window.removeEventListener('mousemove', this.boundOnMouseMove);
    if (this.boundOnPointerLockChange) {
      document.removeEventListener('pointerlockchange', this.boundOnPointerLockChange);
    }
    this.exitPointerLock();
    if (this.container) this.container.innerHTML = '';
  }
}
