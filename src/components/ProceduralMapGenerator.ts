import {
  BIG_HALL_KINDS,
  RoomKind,
  ShapePolygonPoint,
  STRUCTURE_TEMPLATES,
  StructureTemplate,
} from './StructureTemplates';

// -----------------------------------------------------------------
// CONSTANTS & SINGLE SOURCE OF TRUTH DATA MODEL (RULES 1, 2, 3, 5, 6, 7)
// -----------------------------------------------------------------
export const GRID_SIZE = 100; // 100 x 100 cells; 1 cell = 1 world unit
export const GRID_CELL_COUNT = GRID_SIZE * GRID_SIZE;
export const CORRIDOR_WIDTH = 2;

export const START_X = 40;
export const START_Y = 40;
export const START_HALF = 2; // 5x5 start hub: 38..42

// Cell codes in cells: Uint8Array (0..6)
export const CELL_WALL = 0; // rock (not walkable)
export const CELL_CORRIDOR = 1; // walkable corridor
export const CELL_ROOM = 2; // walkable room floor
export const CELL_START_NODE = 3; // start hub and node pivot
export const CELL_FURNITURE = 4; // blocks walking & light vis, transparent to camera rays
export const CELL_EXIT = 5; // walkable exit portal
export const CELL_PILLAR = 6; // full 1x1 solid cell

// wallBits bitflags (N=1, E=2, S=4, W=8)
export const WALL_N = 1;
export const WALL_E = 2;
export const WALL_S = 4;
export const WALL_W = 8;

// seenBits bitflags (bit 0 = cell seen, bits 1..4 = N/E/S/W wall side seen)
export const SEEN_CELL = 1;
export const SEEN_N = WALL_N << 1; // 2
export const SEEN_E = WALL_E << 1; // 4
export const SEEN_S = WALL_S << 1; // 8
export const SEEN_W = WALL_W << 1; // 16

// Thin walls, collision, visibility, fog & ceiling constants
export const WALL_T = 0.2;
export const HALF_WALL_T = WALL_T * 0.5; // 0.1
export const PLAYER_RADIUS = 0.25;
export const WALL_COLLISION_DIST = PLAYER_RADIUS + HALF_WALL_T; // 0.35

export const EXPAND_NOW = 28;
export const GROW_RADIUS = 40;
export const RAY_RANGE = 16;
export const FOG_START = 10;
export const FOG_FULL = 14;

export const EYE_H = 0.5;
export const CEIL_H = 1.25;
export const RENDER_SCALE = 0.5;

export const LIGHT_R = 9;
export const LIGHT_VIS_SIDE = LIGHT_R * 2 + 1; // 19
export const LIGHT_VIS_WORDS = Math.ceil((LIGHT_VIS_SIDE * LIGHT_VIS_SIDE) / 32); // 12 uint32s

export const PARTITION_LEN_MIN = 3;
export const PARTITION_LEN_MAX = 12;

export type Direction = 'N' | 'S' | 'E' | 'W';

export const DIR_OFFSETS: Record<Direction, { x: number; y: number }> = {
  N: { x: 0, y: -1 },
  S: { x: 0, y: 1 },
  E: { x: 1, y: 0 },
  W: { x: -1, y: 0 },
};

export const DIR_WALL_BIT: Record<Direction, number> = {
  N: WALL_N,
  E: WALL_E,
  S: WALL_S,
  W: WALL_W,
};

export const OPP_WALL_BIT: Record<Direction, number> = {
  N: WALL_S,
  S: WALL_N,
  E: WALL_W,
  W: WALL_E,
};

export const cellIndex = (x: number, y: number): number => y * GRID_SIZE + x;

// -----------------------------------------------------------------
// SEEDED PSEUDO-RANDOM NUMBER GENERATOR (LCG)
// -----------------------------------------------------------------
export class SeededRandom {
  private seed: number;
  constructor(seed: number) {
    this.seed = seed >>> 0;
  }
  next(): number {
    this.seed = (this.seed * 1664525 + 1013904223) % 4294967296;
    return this.seed / 4294967296;
  }
  nextInt(min: number, max: number): number {
    if (max <= min) return min;
    return Math.floor(this.next() * (max - min + 1)) + min;
  }
  nextItem<T>(arr: T[]): T {
    const idx = this.nextInt(0, arr.length - 1);
    return arr[idx];
  }
}

// -----------------------------------------------------------------
// TYPES & INTERFACES
// -----------------------------------------------------------------
export interface GraphNode {
  id: string;
  x: number;
  y: number;
  type: 'start' | 'normal' | 'leaf' | 'structure' | 'exit';
  depth: number;
  structureType?: string;
  roomSize?: { w: number; h: number };
  isExpanded: boolean;
  deadEnd?: boolean;
  sealed?: boolean;
  connectedEdges: string[];
}

export interface GraphEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  direction: Direction;
  length: number;
  cells: { x: number; y: number }[];
  crossesExisting?: boolean;
  crossingCellsCount?: number;
}

export interface RoomItemPlacement {
  x: number;
  y: number;
  char: string;
  color: string;
  name: string;
}

export interface PartitionSegment {
  orientation: 'H' | 'V';
  x: number; // H: start cell x; V: cell x whose W edge (between x-1 and x) holds wall
  y: number; // H: cell y whose N edge (between y-1 and y) holds wall; V: start cell y
  length: number; // 3..12 edges
}

export interface RoomStructure {
  id: string;
  nodeId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  type: string;
  kind: RoomKind;
  title: string;
  description: string;
  footprintCells: { x: number; y: number }[];
  pillarCells: { x: number; y: number }[];
  partitions: PartitionSegment[];
  items: RoomItemPlacement[];
}

export interface GeneratorConfig {
  seed: number;
  maxNodes?: number;
  minCorridorLength?: number;
  maxCorridorLength?: number;
  maxBranchesPerNode?: number;
  hallFrequency?: number;
  pillarSpacingMin?: number;
  pillarSpacingMax?: number;
  templates?: StructureTemplate[];
}

export interface GeneratorTelemetry {
  totalNodes: number;
  totalEdges: number;
  totalRooms: number;
  openHallsCount: number;
  bigFurnishedRoomsCount: number;
  pillarsCount: number;
  partitionsCount: number;
  partitionEdgesCount: number;
  crossingCorridorsCount: number;
  deadEndNodesCount: number;
  sealedNodesCount: number;
  repairedCellsCount: number;
  pocketCellsCount: number;
  pocketSharePct: number;
  exitReachable: boolean;
  allNodesReachable: boolean;
}

export interface GeneratedMapState {
  cells: Uint8Array; // 100 * 100 codes (0..6)
  wallBits: Uint8Array; // 100 * 100 (N=1, E=2, S=4, W=8)
  partitionBits: Uint8Array; // 100 * 100 explicit thin room partition walls (N=1, E=2, S=4, W=8)
  wallSideCounts: Uint8Array; // 100 * 100 popcount(wallBits & 15)
  seenBits: Uint8Array; // 100 * 100 (bit 0 = seen cell, bits 1..4 = seen wall sides)
  cellGrid: number[][]; // 100 x 100 topological phase-1 scratch grid (synced with cells)
  protectedCells: Set<number>; // cell indices protected from obstacles (start 5x5, edges, nodes, exit)
  nodes: Record<string, GraphNode>;
  edges: Record<string, GraphEdge>;
  rooms: Record<string, RoomStructure>;
  frontierLeafIds: string[];
  frontierPlayerCellKey: string;
  exitNodeId: string | null;
  lastPlacedTemplateType: string;
  roomsPlacedCount: number;
  repairedCellsCount: number;
  partitionsCount: number;
  partitionEdgesCount: number;
  pillarsCount: number;
  config: Required<Omit<GeneratorConfig, 'templates'>> & { templates: StructureTemplate[] };
  telemetry: GeneratorTelemetry;
}

export interface RuntimeExpansionResult {
  expandedNodesCount: number;
  newEdges: GraphEdge[];
  newNodes: GraphNode[];
  newRooms: RoomStructure[];
  dirtyCells: { x: number; y: number }[];
  failedReason?: string;
  worldDirty: boolean;
}

export interface DDARayHit {
  hit: boolean;
  t: number;
  dist: number;
  hitX: number;
  hitY: number;
  cellX: number;
  cellY: number;
  wallSide: number; // WALL_N|E|S|W (0 if no wall side / solid interior)
  normalX: number;
  normalY: number;
  cellCode: number;
  u: number;
}

export function createEmptyDDARayHit(): DDARayHit {
  return {
    hit: false,
    t: 0,
    dist: 0,
    hitX: 0,
    hitY: 0,
    cellX: 0,
    cellY: 0,
    wallSide: 0,
    normalX: 0,
    normalY: 0,
    cellCode: 0,
    u: 0,
  };
}

// -----------------------------------------------------------------
// CELL HELPERS & DERIVED WALL BITS
// -----------------------------------------------------------------
export function isStartArea(x: number, y: number): boolean {
  return (
    x >= START_X - START_HALF &&
    x <= START_X + START_HALF &&
    y >= START_Y - START_HALF &&
    y <= START_Y + START_HALF
  );
}

function isProtectedPlayerCell(
  x: number,
  y: number,
  protectedPlayerCell?: { x: number; y: number }
): boolean {
  if (isStartArea(x, y)) return true;
  if (protectedPlayerCell && x === protectedPlayerCell.x && y === protectedPlayerCell.y) {
    return true;
  }
  return false;
}

function isNearPlayerForObstacle(
  x: number,
  y: number,
  playerCell?: { x: number; y: number }
): boolean {
  if (!playerCell) return false;
  return Math.abs(x - playerCell.x) <= 2 && Math.abs(y - playerCell.y) <= 2;
}

export function isWalkableCode(code: number): boolean {
  return (
    code === CELL_CORRIDOR ||
    code === CELL_ROOM ||
    code === CELL_START_NODE ||
    code === CELL_EXIT
  );
}

/**
 * Recomputes wallSideCounts for the whole grid or a cell.
 */
export function updateWallSideCounts(wallBits: Uint8Array, wallSideCounts: Uint8Array): void {
  for (let i = 0; i < GRID_CELL_COUNT; i++) {
    const b = wallBits[i] & 15;
    wallSideCounts[i] =
      (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1) + ((b >> 3) & 1);
  }
}

/**
 * Rule 2: Derived walls:
 * - A walkable cell (1, 2, 3, 5) next to a 0 or 6 cell gets the wall bit on that side.
 * - Furniture (4) NEVER gets wall bits, and walkable cells do NOT get wall bits facing furniture (4).
 * - Rock (0) and pillars (6) never keep stray wallBits.
 * - Existing partition bits between two walkable cells are preserved!
 */
export function refreshDerivedWallBits(
  cells: Uint8Array,
  wallBits: Uint8Array,
  wallSideCounts: Uint8Array,
  partitionBits?: Uint8Array
): void {
  for (let y = 0; y < GRID_SIZE; y++) {
    const rowOff = y * GRID_SIZE;
    for (let x = 0; x < GRID_SIZE; x++) {
      const idx = rowOff + x;
      const code = cells[idx];
      if (!isWalkableCode(code)) {
        // Furniture (4), Wall (0), Pillar (6) never get bits
        wallBits[idx] = 0;
        continue;
      }

      let bits = partitionBits ? partitionBits[idx] : wallBits[idx];

      // North (y - 1)
      if (y === 0) {
        bits |= WALL_N;
      } else {
        const nc = cells[idx - GRID_SIZE];
        if (nc === CELL_WALL || nc === CELL_PILLAR) {
          bits |= WALL_N;
        } else if (nc === CELL_FURNITURE) {
          bits &= ~WALL_N;
        }
      }

      // South (y + 1)
      if (y === GRID_SIZE - 1) {
        bits |= WALL_S;
      } else {
        const nc = cells[idx + GRID_SIZE];
        if (nc === CELL_WALL || nc === CELL_PILLAR) {
          bits |= WALL_S;
        } else if (nc === CELL_FURNITURE) {
          bits &= ~WALL_S;
        }
      }

      // West (x - 1)
      if (x === 0) {
        bits |= WALL_W;
      } else {
        const nc = cells[idx - 1];
        if (nc === CELL_WALL || nc === CELL_PILLAR) {
          bits |= WALL_W;
        } else if (nc === CELL_FURNITURE) {
          bits &= ~WALL_W;
        }
      }

      // East (x + 1)
      if (x === GRID_SIZE - 1) {
        bits |= WALL_E;
      } else {
        const nc = cells[idx + 1];
        if (nc === CELL_WALL || nc === CELL_PILLAR) {
          bits |= WALL_E;
        } else if (nc === CELL_FURNITURE) {
          bits &= ~WALL_E;
        }
      }

      wallBits[idx] = bits;
    }
  }
  updateWallSideCounts(wallBits, wallSideCounts);
}

// -----------------------------------------------------------------
// SEEN INVARIANCE HELPERS (RULE 5)
// -----------------------------------------------------------------
function hasSeenAdjacentFacingWall(
  seenBits: Uint8Array,
  x: number,
  y: number
): boolean {
  if (y > 0 && (seenBits[cellIndex(x, y - 1)] & SEEN_S) !== 0) return true;
  if (y < GRID_SIZE - 1 && (seenBits[cellIndex(x, y + 1)] & SEEN_N) !== 0) return true;
  if (x > 0 && (seenBits[cellIndex(x - 1, y)] & SEEN_E) !== 0) return true;
  if (x < GRID_SIZE - 1 && (seenBits[cellIndex(x + 1, y)] & SEEN_W) !== 0) return true;
  return false;
}

/**
 * Checks whether changing cell (x, y) to newCode could violate any already-seen cell or wall side.
 */
export function canMutateCellWithoutViolatingSeen(
  cells: Uint8Array,
  seenBits: Uint8Array,
  x: number,
  y: number,
  newCode: number
): boolean {
  const idx = cellIndex(x, y);
  const oldCode = cells[idx];
  if (oldCode === newCode) return true;

  // Never change a cell already seen by rays
  if ((seenBits[idx] & SEEN_CELL) !== 0) return false;

  // Opening a wall/pillar into walkable would destroy a seen wall facing it
  const wasSolid = oldCode === CELL_WALL || oldCode === CELL_PILLAR;
  const becomingOpen = isWalkableCode(newCode);
  if (wasSolid && becomingOpen && hasSeenAdjacentFacingWall(seenBits, x, y)) {
    return false;
  }

  // Blocking an open cell into solid/furniture could add/alter wall faces on seen neighbors
  const wasOpen = isWalkableCode(oldCode);
  const becomingSolid = !becomingOpen;
  if (wasOpen && becomingSolid) {
    if (y > 0 && (seenBits[cellIndex(x, y - 1)] & SEEN_CELL) !== 0) return false;
    if (y < GRID_SIZE - 1 && (seenBits[cellIndex(x, y + 1)] & SEEN_CELL) !== 0) return false;
    if (x > 0 && (seenBits[cellIndex(x - 1, y)] & SEEN_CELL) !== 0) return false;
    if (x < GRID_SIZE - 1 && (seenBits[cellIndex(x + 1, y)] & SEEN_CELL) !== 0) return false;
  }

  return true;
}

export function canMutateWallBitWithoutViolatingSeen(
  seenBits: Uint8Array,
  x: number,
  y: number,
  bit: number
): boolean {
  const idx = cellIndex(x, y);
  if ((seenBits[idx] & SEEN_CELL) !== 0) return false;
  if ((seenBits[idx] & (bit << 1)) !== 0) return false;
  return true;
}

// -----------------------------------------------------------------
// AMANATIDES-WOO DDA RAYCASTER WITH THIN WALLS (RULE 3)
// -----------------------------------------------------------------
const SLAB_EPS = 1e-9;

function intersectRayBox(
  ox: number,
  oy: number,
  invDx: number,
  invDy: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  tMinAllowed: number,
  tMaxAllowed: number
): { hit: boolean; t: number; nx: number; ny: number } {
  let t1 = (minX - ox) * invDx;
  let t2 = (maxX - ox) * invDx;
  let tNearX = t1;
  let tFarX = t2;
  let nxNear = -1;
  if (t1 > t2) {
    tNearX = t2;
    tFarX = t1;
    nxNear = 1;
  }

  let t3 = (minY - oy) * invDy;
  let t4 = (maxY - oy) * invDy;
  let tNearY = t3;
  let tFarY = t4;
  let nyNear = -1;
  if (t3 > t4) {
    tNearY = t4;
    tFarY = t3;
    nyNear = 1;
  }

  const tEnter = tNearX > tNearY ? tNearX : tNearY;
  const tExit = tFarX < tFarY ? tFarX : tFarY;

  if (tEnter > tExit || tExit < tMinAllowed || tEnter > tMaxAllowed) {
    return { hit: false, t: 0, nx: 0, ny: 0 };
  }

  const tHit = tEnter >= tMinAllowed ? tEnter : tMinAllowed;
  let nx = 0;
  let ny = 0;
  if (tNearX > tNearY) {
    nx = nxNear;
  } else {
    ny = nyNear;
  }
  return { hit: true, t: tHit, nx, ny };
}

/**
 * Rule 3: traceDDA(from, to, mode: 'ray' | 'light') using Amanatides-Woo grid traversal.
 * - 'ray' stops at a wallBits edge (with WALL_T/2 = 0.1 offset toward viewer) or code 0/6 (4 is transparent).
 * - 'light' also stops at code 4 (furniture).
 * - Optional outHit receives full hit details with zero heap allocation.
 * - Optional seenBits marks passed cells (bit 0) and hit wall sides (bits 1..4).
 */
export function traceDDA(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  mode: 'ray' | 'light',
  cells: Uint8Array,
  wallBits: Uint8Array,
  outHit?: DDARayHit,
  seenBits?: Uint8Array
): boolean {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const totalDist = Math.hypot(dx, dy);

  if (totalDist < 1e-8) {
    const cx = Math.floor(fromX);
    const cy = Math.floor(fromY);
    if (cx < 0 || cx >= GRID_SIZE || cy < 0 || cy >= GRID_SIZE) {
      if (outHit) {
        outHit.hit = true;
        outHit.t = 0;
        outHit.dist = 0;
        outHit.hitX = fromX;
        outHit.hitY = fromY;
        outHit.cellX = cx;
        outHit.cellY = cy;
        outHit.wallSide = 0;
        outHit.normalX = 0;
        outHit.normalY = 0;
        outHit.cellCode = CELL_WALL;
        outHit.u = 0;
      }
      return true;
    }
    const code = cells[cellIndex(cx, cy)];
    const solid =
      code === CELL_WALL ||
      code === CELL_PILLAR ||
      (mode === 'light' && code === CELL_FURNITURE);
    if (outHit) {
      outHit.hit = solid;
      outHit.t = 0;
      outHit.dist = 0;
      outHit.hitX = fromX;
      outHit.hitY = fromY;
      outHit.cellX = cx;
      outHit.cellY = cy;
      outHit.wallSide = 0;
      outHit.normalX = 0;
      outHit.normalY = 0;
      outHit.cellCode = code;
      outHit.u = 0;
    }
    return solid;
  }

  const rdx = dx / totalDist;
  const rdy = dy / totalDist;
  const invDx = Math.abs(rdx) > SLAB_EPS ? 1 / rdx : 1e30;
  const invDy = Math.abs(rdy) > SLAB_EPS ? 1 / rdy : 1e30;

  let cx = Math.floor(fromX);
  let cy = Math.floor(fromY);

  const stepX = rdx > 0 ? 1 : rdx < 0 ? -1 : 0;
  const stepY = rdy > 0 ? 1 : rdy < 0 ? -1 : 0;

  const tDeltaX = Math.abs(rdx) > SLAB_EPS ? Math.abs(1 / rdx) : 1e30;
  const tDeltaY = Math.abs(rdy) > SLAB_EPS ? Math.abs(1 / rdy) : 1e30;

  let tMaxX =
    rdx > 0
      ? (cx + 1 - fromX) * tDeltaX
      : rdx < 0
        ? (fromX - cx) * tDeltaX
        : 1e30;
  let tMaxY =
    rdy > 0
      ? (cy + 1 - fromY) * tDeltaY
      : rdy < 0
        ? (fromY - cy) * tDeltaY
        : 1e30;

  let tCur = 0;
  let enterNx = 0;
  let enterNy = 0;
  const maxSteps = 256;

  for (let iter = 0; iter < maxSteps && tCur <= totalDist + 1e-7; iter++) {
    if (cx < 0 || cx >= GRID_SIZE || cy < 0 || cy >= GRID_SIZE) {
      const clampedT = Math.min(tCur, totalDist);
      if (outHit) {
        outHit.hit = true;
        outHit.t = clampedT / totalDist;
        outHit.dist = clampedT;
        outHit.hitX = fromX + rdx * clampedT;
        outHit.hitY = fromY + rdy * clampedT;
        outHit.cellX = Math.max(0, Math.min(GRID_SIZE - 1, cx));
        outHit.cellY = Math.max(0, Math.min(GRID_SIZE - 1, cy));
        outHit.wallSide = 0;
        outHit.normalX = enterNx;
        outHit.normalY = enterNy;
        outHit.cellCode = CELL_WALL;
        outHit.u = 0;
      }
      return true;
    }

    const idx = cellIndex(cx, cy);
    const code = cells[idx];
    const tNext = Math.min(tMaxX, tMaxY);
    const tExit = Math.min(totalDist, tNext);

    const isSolidCell =
      code === CELL_WALL ||
      code === CELL_PILLAR ||
      (mode === 'light' && code === CELL_FURNITURE);

    if (isSolidCell) {
      if (seenBits) {
        seenBits[idx] |= SEEN_CELL;
      }
      const hitT = Math.min(tCur, totalDist);
      const hx = fromX + rdx * hitT;
      const hy = fromY + rdy * hitT;
      const hitWallSide =
        enterNx > 0 ? WALL_W : enterNx < 0 ? WALL_E : enterNy > 0 ? WALL_N : enterNy < 0 ? WALL_S : 0;
      if (seenBits && hitWallSide !== 0) {
        seenBits[idx] |= hitWallSide << 1;
      }
      if (outHit) {
        outHit.hit = true;
        outHit.t = hitT / totalDist;
        outHit.dist = hitT;
        outHit.hitX = hx;
        outHit.hitY = hy;
        outHit.cellX = cx;
        outHit.cellY = cy;
        outHit.wallSide = hitWallSide;
        outHit.normalX = enterNx;
        outHit.normalY = enterNy;
        outHit.cellCode = code;
        outHit.u =
          Math.abs(enterNx) > 0.5
            ? hy - Math.floor(hy)
            : hx - Math.floor(hx);
      }
      return true;
    }

    // Mark walkable cell as visited/seen
    if (seenBits) {
      seenBits[idx] |= SEEN_CELL;
    }

    // Check thin-wall half-slabs (WALL_T / 2 = 0.1) and exposed 0.1x0.1 corner fillets inside this cell
    const wb = wallBits[idx];
    const checkNW =
      (wb & (WALL_N | WALL_W)) === 0 &&
      cx > 0 &&
      cy > 0 &&
      (wallBits[idx - 1] & WALL_N) !== 0 &&
      (wallBits[idx - GRID_SIZE] & WALL_W) !== 0;
    const checkNE =
      (wb & (WALL_N | WALL_E)) === 0 &&
      cx + 1 < GRID_SIZE &&
      cy > 0 &&
      (wallBits[idx + 1] & WALL_N) !== 0 &&
      (wallBits[idx - GRID_SIZE] & WALL_E) !== 0;
    const checkSW =
      (wb & (WALL_S | WALL_W)) === 0 &&
      cx > 0 &&
      cy + 1 < GRID_SIZE &&
      (wallBits[idx - 1] & WALL_S) !== 0 &&
      (wallBits[idx + GRID_SIZE] & WALL_W) !== 0;
    const checkSE =
      (wb & (WALL_S | WALL_E)) === 0 &&
      cx + 1 < GRID_SIZE &&
      cy + 1 < GRID_SIZE &&
      (wallBits[idx + 1] & WALL_S) !== 0 &&
      (wallBits[idx + GRID_SIZE] & WALL_E) !== 0;

    if (wb !== 0 || checkNW || checkNE || checkSW || checkSE) {
      let bestT = 1e30;
      let bestSide = 0;
      let bestNx = 0;
      let bestNy = 0;
      let bestCorner = 0; // 1=NW, 2=NE, 3=SW, 4=SE

      const tMinSlab = Math.max(0, tCur - 1e-6);
      const tMaxSlab = Math.min(totalDist, tExit + 1e-6);

      if ((wb & WALL_N) !== 0) {
        const res = intersectRayBox(
          fromX,
          fromY,
          invDx,
          invDy,
          cx,
          cx + 1,
          cy,
          cy + HALF_WALL_T,
          tMinSlab,
          tMaxSlab
        );
        if (res.hit && res.t < bestT) {
          bestT = res.t;
          bestSide = WALL_N;
          bestNx = res.nx;
          bestNy = res.ny;
          bestCorner = 0;
        }
      }
      if ((wb & WALL_S) !== 0) {
        const res = intersectRayBox(
          fromX,
          fromY,
          invDx,
          invDy,
          cx,
          cx + 1,
          cy + 1 - HALF_WALL_T,
          cy + 1,
          tMinSlab,
          tMaxSlab
        );
        if (res.hit && res.t < bestT) {
          bestT = res.t;
          bestSide = WALL_S;
          bestNx = res.nx;
          bestNy = res.ny;
          bestCorner = 0;
        }
      }
      if ((wb & WALL_W) !== 0) {
        const res = intersectRayBox(
          fromX,
          fromY,
          invDx,
          invDy,
          cx,
          cx + HALF_WALL_T,
          cy,
          cy + 1,
          tMinSlab,
          tMaxSlab
        );
        if (res.hit && res.t < bestT) {
          bestT = res.t;
          bestSide = WALL_W;
          bestNx = res.nx;
          bestNy = res.ny;
          bestCorner = 0;
        }
      }
      if ((wb & WALL_E) !== 0) {
        const res = intersectRayBox(
          fromX,
          fromY,
          invDx,
          invDy,
          cx + 1 - HALF_WALL_T,
          cx + 1,
          cy,
          cy + 1,
          tMinSlab,
          tMaxSlab
        );
        if (res.hit && res.t < bestT) {
          bestT = res.t;
          bestSide = WALL_E;
          bestNx = res.nx;
          bestNy = res.ny;
          bestCorner = 0;
        }
      }

      if (checkNW) {
        const res = intersectRayBox(
          fromX,
          fromY,
          invDx,
          invDy,
          cx,
          cx + HALF_WALL_T,
          cy,
          cy + HALF_WALL_T,
          tMinSlab,
          tMaxSlab
        );
        if (res.hit && res.t < bestT) {
          bestT = res.t;
          bestSide = res.nx > 0 ? WALL_W : WALL_N;
          bestNx = res.nx;
          bestNy = res.ny;
          bestCorner = 1;
        }
      }
      if (checkNE) {
        const res = intersectRayBox(
          fromX,
          fromY,
          invDx,
          invDy,
          cx + 1 - HALF_WALL_T,
          cx + 1,
          cy,
          cy + HALF_WALL_T,
          tMinSlab,
          tMaxSlab
        );
        if (res.hit && res.t < bestT) {
          bestT = res.t;
          bestSide = res.nx < 0 ? WALL_E : WALL_N;
          bestNx = res.nx;
          bestNy = res.ny;
          bestCorner = 2;
        }
      }
      if (checkSW) {
        const res = intersectRayBox(
          fromX,
          fromY,
          invDx,
          invDy,
          cx,
          cx + HALF_WALL_T,
          cy + 1 - HALF_WALL_T,
          cy + 1,
          tMinSlab,
          tMaxSlab
        );
        if (res.hit && res.t < bestT) {
          bestT = res.t;
          bestSide = res.nx > 0 ? WALL_W : WALL_S;
          bestNx = res.nx;
          bestNy = res.ny;
          bestCorner = 3;
        }
      }
      if (checkSE) {
        const res = intersectRayBox(
          fromX,
          fromY,
          invDx,
          invDy,
          cx + 1 - HALF_WALL_T,
          cx + 1,
          cy + 1 - HALF_WALL_T,
          cy + 1,
          tMinSlab,
          tMaxSlab
        );
        if (res.hit && res.t < bestT) {
          bestT = res.t;
          bestSide = res.nx < 0 ? WALL_E : WALL_S;
          bestNx = res.nx;
          bestNy = res.ny;
          bestCorner = 4;
        }
      }

      if (bestSide !== 0) {
        if (seenBits) {
          seenBits[idx] |= SEEN_CELL;
          if (bestCorner === 0) {
            seenBits[idx] |= bestSide << 1;
            if (bestSide === WALL_N && cy > 0) seenBits[idx - GRID_SIZE] |= SEEN_S;
            else if (bestSide === WALL_S && cy < GRID_SIZE - 1) seenBits[idx + GRID_SIZE] |= SEEN_N;
            else if (bestSide === WALL_W && cx > 0) seenBits[idx - 1] |= SEEN_E;
            else if (bestSide === WALL_E && cx < GRID_SIZE - 1) seenBits[idx + 1] |= SEEN_W;
          } else if (bestCorner === 1) {
            if (bestNy > 0) seenBits[idx - 1] |= SEEN_N;
            else if (bestNx > 0) seenBits[idx - GRID_SIZE] |= SEEN_W;
          } else if (bestCorner === 2) {
            if (bestNy > 0) seenBits[idx + 1] |= SEEN_N;
            else if (bestNx < 0) seenBits[idx - GRID_SIZE] |= SEEN_E;
          } else if (bestCorner === 3) {
            if (bestNy < 0) seenBits[idx - 1] |= SEEN_S;
            else if (bestNx > 0) seenBits[idx + GRID_SIZE] |= SEEN_W;
          } else if (bestCorner === 4) {
            if (bestNy < 0) seenBits[idx + 1] |= SEEN_S;
            else if (bestNx < 0) seenBits[idx + GRID_SIZE] |= SEEN_E;
          }
        }

        const hx = fromX + rdx * bestT;
        const hy = fromY + rdy * bestT;

        // Report neighbor solid cell code (0 or 6) if facing or cornering a solid cell, else partition walkable code
        let reportedCode = code;
        if (bestCorner === 0) {
          if (bestSide === WALL_N && cy > 0 && (cells[idx - GRID_SIZE] === CELL_WALL || cells[idx - GRID_SIZE] === CELL_PILLAR)) {
            reportedCode = cells[idx - GRID_SIZE];
          } else if (bestSide === WALL_S && cy < GRID_SIZE - 1 && (cells[idx + GRID_SIZE] === CELL_WALL || cells[idx + GRID_SIZE] === CELL_PILLAR)) {
            reportedCode = cells[idx + GRID_SIZE];
          } else if (bestSide === WALL_W && cx > 0 && (cells[idx - 1] === CELL_WALL || cells[idx - 1] === CELL_PILLAR)) {
            reportedCode = cells[idx - 1];
          } else if (bestSide === WALL_E && cx < GRID_SIZE - 1 && (cells[idx + 1] === CELL_WALL || cells[idx + 1] === CELL_PILLAR)) {
            reportedCode = cells[idx + 1];
          }
        } else {
          const diagIdx =
            bestCorner === 1
              ? idx - GRID_SIZE - 1
              : bestCorner === 2
                ? idx - GRID_SIZE + 1
                : bestCorner === 3
                  ? idx + GRID_SIZE - 1
                  : idx + GRID_SIZE + 1;
          const diagCode = cells[diagIdx];
          if (diagCode === CELL_WALL || diagCode === CELL_PILLAR) {
            reportedCode = diagCode;
          }
        }

        if (outHit) {
          outHit.hit = true;
          outHit.t = bestT / totalDist;
          outHit.dist = bestT;
          outHit.hitX = hx;
          outHit.hitY = hy;
          outHit.cellX = cx;
          outHit.cellY = cy;
          outHit.wallSide = bestSide;
          outHit.normalX = bestNx;
          outHit.normalY = bestNy;
          outHit.cellCode = reportedCode;
          outHit.u =
            Math.abs(bestNx) > 0.5
              ? hy - Math.floor(hy)
              : hx - Math.floor(hx);
        }
        return true;
      }
    }

    if (tNext > totalDist) break;

    // Advance DDA to next cell
    if (tMaxX < tMaxY) {
      tCur = tMaxX;
      tMaxX += tDeltaX;
      cx += stepX;
      enterNx = -stepX;
      enterNy = 0;
    } else {
      tCur = tMaxY;
      tMaxY += tDeltaY;
      cy += stepY;
      enterNx = 0;
      enterNy = -stepY;
    }
  }

  if (outHit) {
    outHit.hit = false;
    outHit.t = 1;
    outHit.dist = totalDist;
    outHit.hitX = toX;
    outHit.hitY = toY;
    outHit.cellX = Math.floor(toX);
    outHit.cellY = Math.floor(toY);
    outHit.wallSide = 0;
    outHit.normalX = 0;
    outHit.normalY = 0;
    outHit.cellCode =
      outHit.cellX >= 0 && outHit.cellX < GRID_SIZE && outHit.cellY >= 0 && outHit.cellY < GRID_SIZE
        ? cells[cellIndex(outHit.cellX, outHit.cellY)]
        : CELL_WALL;
    outHit.u = 0;
  }
  return false;
}

// -----------------------------------------------------------------
// SHARED CIRCLE COLLISION WITH THIN WALLS (RULE 3 & RULE 9)
// -----------------------------------------------------------------
function distSqPointToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const wx = px - x1;
  const wy = py - y1;
  const c1 = wx * vx + wy * vy;
  if (c1 <= 0) return wx * wx + wy * wy;
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) {
    const dx = px - x2;
    const dy = py - y2;
    return dx * dx + dy * dy;
  }
  const b = c1 / c2;
  const bx = x1 + b * vx;
  const by = y1 + b * vy;
  const dx = px - bx;
  const dy = py - by;
  return dx * dx + dy * dy;
}

export function isCirclePositionBlocked(
  px: number,
  py: number,
  cells: Uint8Array,
  wallBits: Uint8Array,
  radius = PLAYER_RADIUS
): boolean {
  if (
    px - radius < 0 ||
    px + radius >= GRID_SIZE ||
    py - radius < 0 ||
    py + radius >= GRID_SIZE
  ) {
    return true;
  }

  const rWallSq = (radius + HALF_WALL_T) * (radius + HALF_WALL_T) - 1e-6;
  const rSolidSq = radius * radius - 1e-6;

  const minCx = Math.max(0, Math.floor(px - radius - HALF_WALL_T));
  const maxCx = Math.min(GRID_SIZE - 1, Math.floor(px + radius + HALF_WALL_T));
  const minCy = Math.max(0, Math.floor(py - radius - HALF_WALL_T));
  const maxCy = Math.min(GRID_SIZE - 1, Math.floor(py + radius + HALF_WALL_T));

  for (let cy = minCy; cy <= maxCy; cy++) {
    const rowOff = cy * GRID_SIZE;
    for (let cx = minCx; cx <= maxCx; cx++) {
      const idx = rowOff + cx;
      const code = cells[idx];
      if (code === CELL_WALL || code === CELL_FURNITURE || code === CELL_PILLAR) {
        const clampedX = Math.max(cx, Math.min(px, cx + 1));
        const clampedY = Math.max(cy, Math.min(py, cy + 1));
        const dx = px - clampedX;
        const dy = py - clampedY;
        if (dx * dx + dy * dy < rSolidSq) return true;
      }

      const wb = wallBits[idx];
      if (wb !== 0) {
        if (
          (wb & WALL_N) !== 0 &&
          distSqPointToSegment(px, py, cx, cy, cx + 1, cy) < rWallSq
        ) {
          return true;
        }
        if (
          (wb & WALL_S) !== 0 &&
          distSqPointToSegment(px, py, cx, cy + 1, cx + 1, cy + 1) < rWallSq
        ) {
          return true;
        }
        if (
          (wb & WALL_W) !== 0 &&
          distSqPointToSegment(px, py, cx, cy, cx, cy + 1) < rWallSq
        ) {
          return true;
        }
        if (
          (wb & WALL_E) !== 0 &&
          distSqPointToSegment(px, py, cx + 1, cy, cx + 1, cy + 1) < rWallSq
        ) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Shared X-then-Y circle wall-sliding collision resolver (used by 3D and 2D).
 */
export function resolveCircleWallCollision(
  curX: number,
  curY: number,
  targetX: number,
  targetY: number,
  cells: Uint8Array,
  wallBits: Uint8Array,
  radius = PLAYER_RADIUS
): { x: number; y: number; collidedX: boolean; collidedY: boolean } {
  let finalX = curX;
  let finalY = curY;
  let collidedX = false;
  let collidedY = false;

  if (!isCirclePositionBlocked(targetX, finalY, cells, wallBits, radius)) {
    finalX = targetX;
  } else {
    collidedX = true;
  }

  if (!isCirclePositionBlocked(finalX, targetY, cells, wallBits, radius)) {
    finalY = targetY;
  } else {
    collidedY = true;
  }

  return { x: finalX, y: finalY, collidedX, collidedY };
}

// -----------------------------------------------------------------
// LIGHT VISIBILITY BITSET HELPERS (RULES 2 & 7)
// -----------------------------------------------------------------
const _lightDDAScratch = createEmptyDDARayHit();

export function createLightVisBitset(): Uint32Array {
  return new Uint32Array(LIGHT_VIS_WORDS);
}

export function recomputeLightVis(
  lightX: number,
  lightY: number,
  cells: Uint8Array,
  wallBits: Uint8Array,
  outVis: Uint32Array
): void {
  outVis.fill(0);
  const lcX = Math.floor(lightX);
  const lcY = Math.floor(lightY);
  const ox = lcX + 0.5;
  const oy = lcY + 0.5;
  const maxR2 = LIGHT_R * LIGHT_R;

  for (let dy = -LIGHT_R; dy <= LIGHT_R; dy++) {
    const cy = lcY + dy;
    if (cy < 0 || cy >= GRID_SIZE) continue;
    for (let dx = -LIGHT_R; dx <= LIGHT_R; dx++) {
      const cx = lcX + dx;
      if (cx < 0 || cx >= GRID_SIZE) continue;
      if (dx * dx + dy * dy > maxR2) continue;

      const tx = cx + 0.5;
      const ty = cy + 0.5;
      const idx = cellIndex(cx, cy);
      const code = cells[idx];
      if (code === CELL_WALL || code === CELL_PILLAR || code === CELL_FURNITURE) {
        continue;
      }

      const blocked = traceDDA(ox, oy, tx, ty, 'light', cells, wallBits, _lightDDAScratch);
      if (!blocked) {
        const bitIdx = (dy + LIGHT_R) * LIGHT_VIS_SIDE + (dx + LIGHT_R);
        outVis[bitIdx >>> 5] |= 1 << (bitIdx & 31);
      }
    }
  }
}

export function isCellInLightVis(
  lightX: number,
  lightY: number,
  lightVis: Uint32Array,
  cellX: number,
  cellY: number
): boolean {
  const dx = cellX - Math.floor(lightX);
  const dy = cellY - Math.floor(lightY);
  if (dx < -LIGHT_R || dx > LIGHT_R || dy < -LIGHT_R || dy > LIGHT_R) return false;
  const bitIdx = (dy + LIGHT_R) * LIGHT_VIS_SIDE + (dx + LIGHT_R);
  return (lightVis[bitIdx >>> 5] & (1 << (bitIdx & 31))) !== 0;
}

// -----------------------------------------------------------------
// SHAPE RASTERIZATION & PROTECTED SET (100x100)
// -----------------------------------------------------------------
function rotatePoint90(p: ShapePolygonPoint, rotSteps: number): ShapePolygonPoint {
  const steps = ((rotSteps % 4) + 4) % 4;
  let x = p.x;
  let y = p.y;
  for (let i = 0; i < steps; i++) {
    const nx = 1 - y;
    const ny = x;
    x = nx;
    y = ny;
  }
  return { x, y };
}

function pointInPolygon(px: number, py: number, poly: ShapePolygonPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;

    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function rasterizeTemplateFootprint(
  template: StructureTemplate,
  centerX: number,
  centerY: number,
  w: number,
  h: number,
  rotSteps: number
): {
  startX: number;
  startY: number;
  w: number;
  h: number;
  cells: { x: number; y: number }[];
} {
  const startX = centerX - Math.floor(w / 2);
  const startY = centerY - Math.floor(h / 2);
  const cells: { x: number; y: number }[] = [];

  if (template.shape.type === 'rect') {
    for (let y = startY; y < startY + h; y++) {
      for (let x = startX; x < startX + w; x++) {
        cells.push({ x, y });
      }
    }
    return { startX, startY, w, h, cells };
  }

  const rotatedPoly = template.shape.points.map((pt) => rotatePoint90(pt, rotSteps));
  const seen = new Set<string>();
  for (let y = startY; y < startY + h; y++) {
    for (let x = startX; x < startX + w; x++) {
      const nx = (x - startX + 0.5) / w;
      const ny = (y - startY + 0.5) / h;
      if (pointInPolygon(nx, ny, rotatedPoly)) {
        cells.push({ x, y });
        seen.add(`${x},${y}`);
      }
    }
  }

  if (!seen.has(`${centerX},${centerY}`)) {
    cells.push({ x: centerX, y: centerY });
  }

  return { startX, startY, w, h, cells };
}

export function getCorridorBandCells(
  cx: number,
  cy: number,
  dir: Direction
): { x: number; y: number }[] {
  if (CORRIDOR_WIDTH <= 1) return [{ x: cx, y: cy }];
  const isVert = dir === 'N' || dir === 'S';
  const band: { x: number; y: number }[] = [{ x: cx, y: cy }];
  for (let w = 1; w < CORRIDOR_WIDTH; w++) {
    const bx = isVert ? cx + w : cx;
    const by = isVert ? cy : cy + w;
    if (bx >= 0 && bx < GRID_SIZE && by >= 0 && by < GRID_SIZE) {
      band.push({ x: bx, y: by });
    }
  }
  return band;
}

export function computeProtectedCells(
  nodes: Record<string, GraphNode>,
  edges: Record<string, GraphEdge>,
  exitNodeId: string | null
): Set<number> {
  const protectedSet = new Set<number>();

  for (let cy = START_Y - START_HALF; cy <= START_Y + START_HALF; cy++) {
    for (let cx = START_X - START_HALF; cx <= START_X + START_HALF; cx++) {
      protectedSet.add(cellIndex(cx, cy));
    }
  }

  for (const edge of Object.values(edges)) {
    const fromNode = nodes[edge.fromNodeId];
    const toNode = nodes[edge.toNodeId];
    if (fromNode && !fromNode.sealed) {
      protectedSet.add(cellIndex(fromNode.x, fromNode.y));
    }
    if (toNode && !toNode.sealed) {
      protectedSet.add(cellIndex(toNode.x, toNode.y));
    }
    for (const c of edge.cells) {
      for (const bc of getCorridorBandCells(c.x, c.y, edge.direction)) {
        protectedSet.add(cellIndex(bc.x, bc.y));
      }
    }
  }

  if (exitNodeId && nodes[exitNodeId]) {
    const exitNode = nodes[exitNodeId];
    protectedSet.add(cellIndex(exitNode.x, exitNode.y));
  }

  return protectedSet;
}

// -----------------------------------------------------------------
// WALKABLE FLOOD FILL OVER cells + wallBits (RULE 4)
// -----------------------------------------------------------------
const _bfsVisited = new Uint8Array(GRID_CELL_COUNT);
const _bfsQueue = new Int32Array(GRID_CELL_COUNT);

export function computeWalkableReachableMask(
  cells: Uint8Array,
  wallBits: Uint8Array,
  outVisited?: Uint8Array
): Uint8Array {
  const visited = outVisited ?? new Uint8Array(GRID_CELL_COUNT);
  visited.fill(0);

  const startIdx = cellIndex(START_X, START_Y);
  if (!isWalkableCode(cells[startIdx])) return visited;

  let head = 0;
  let tail = 0;
  _bfsQueue[tail++] = startIdx;
  visited[startIdx] = 1;

  while (head < tail) {
    const idx = _bfsQueue[head++];
    const x = idx % GRID_SIZE;
    const y = (idx - x) / GRID_SIZE;
    const wb = wallBits[idx];

    // N
    if (y > 0 && (wb & WALL_N) === 0) {
      const nIdx = idx - GRID_SIZE;
      if (
        visited[nIdx] === 0 &&
        (wallBits[nIdx] & WALL_S) === 0 &&
        isWalkableCode(cells[nIdx])
      ) {
        visited[nIdx] = 1;
        _bfsQueue[tail++] = nIdx;
      }
    }
    // S
    if (y < GRID_SIZE - 1 && (wb & WALL_S) === 0) {
      const nIdx = idx + GRID_SIZE;
      if (
        visited[nIdx] === 0 &&
        (wallBits[nIdx] & WALL_N) === 0 &&
        isWalkableCode(cells[nIdx])
      ) {
        visited[nIdx] = 1;
        _bfsQueue[tail++] = nIdx;
      }
    }
    // W
    if (x > 0 && (wb & WALL_W) === 0) {
      const nIdx = idx - 1;
      if (
        visited[nIdx] === 0 &&
        (wallBits[nIdx] & WALL_E) === 0 &&
        isWalkableCode(cells[nIdx])
      ) {
        visited[nIdx] = 1;
        _bfsQueue[tail++] = nIdx;
      }
    }
    // E
    if (x < GRID_SIZE - 1 && (wb & WALL_E) === 0) {
      const nIdx = idx + 1;
      if (
        visited[nIdx] === 0 &&
        (wallBits[nIdx] & WALL_W) === 0 &&
        isWalkableCode(cells[nIdx])
      ) {
        visited[nIdx] = 1;
        _bfsQueue[tail++] = nIdx;
      }
    }
  }

  return visited;
}

// -----------------------------------------------------------------
// PHASE 1 HELPERS (100x100 GRAPH & STAMP BUILDER)
// -----------------------------------------------------------------
export function computeReachableFromStart(grid: number[][]): Set<string> {
  const reachable = new Set<string>();
  const startVal = grid[START_Y]?.[START_X] ?? 0;
  if (!isWalkableCode(startVal)) return reachable;

  const queue: [number, number][] = [[START_X, START_Y]];
  reachable.add(`${START_X},${START_Y}`);
  let head = 0;

  while (head < queue.length) {
    const [cx, cy] = queue[head++];
    for (const dir of ['N', 'S', 'E', 'W'] as Direction[]) {
      const nx = cx + DIR_OFFSETS[dir].x;
      const ny = cy + DIR_OFFSETS[dir].y;
      if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) continue;
      const key = `${nx},${ny}`;
      if (reachable.has(key)) continue;
      if (isWalkableCode(grid[ny][nx])) {
        reachable.add(key);
        queue.push([nx, ny]);
      }
    }
  }

  return reachable;
}

function findShortBridgeToReachable(
  grid: number[][],
  sourceX: number,
  sourceY: number,
  reachable: Set<string>,
  seenBits?: Uint8Array,
  cells?: Uint8Array,
  maxBridgeSteps = 6
): { x: number; y: number }[] | null {
  interface QueueEntry {
    x: number;
    y: number;
    wallSteps: number;
    parentIdx: number;
  }

  const entries: QueueEntry[] = [{ x: sourceX, y: sourceY, wallSteps: 0, parentIdx: -1 }];
  const bestSteps = new Map<string, number>();
  bestSteps.set(`${sourceX},${sourceY}`, 0);

  let head = 0;
  let targetIdx = -1;

  while (head < entries.length) {
    const curIdx = head++;
    const cur = entries[curIdx];
    const key = `${cur.x},${cur.y}`;

    if (reachable.has(key)) {
      targetIdx = curIdx;
      break;
    }

    if ((bestSteps.get(key) ?? Infinity) < cur.wallSteps) continue;

    for (const dir of ['N', 'S', 'E', 'W'] as Direction[]) {
      const nx = cur.x + DIR_OFFSETS[dir].x;
      const ny = cur.y + DIR_OFFSETS[dir].y;
      if (nx < 3 || nx >= GRID_SIZE - 3 || ny < 3 || ny >= GRID_SIZE - 3) continue;

      const cell = grid[ny][nx];
      if (cell === CELL_FURNITURE || cell === CELL_PILLAR) continue;
      if (isStartArea(nx, ny) && !reachable.has(`${nx},${ny}`)) continue;
      if (
        cell === CELL_WALL &&
        seenBits &&
        cells &&
        !canMutateCellWithoutViolatingSeen(cells, seenBits, nx, ny, CELL_CORRIDOR)
      ) {
        continue;
      }

      const nextSteps = cur.wallSteps + (cell === CELL_WALL ? 1 : 0);
      if (nextSteps > maxBridgeSteps) continue;

      const nKey = `${nx},${ny}`;
      if (nextSteps >= (bestSteps.get(nKey) ?? Infinity)) continue;
      bestSteps.set(nKey, nextSteps);

      if (cell !== CELL_WALL) {
        entries.splice(head, 0, {
          x: nx,
          y: ny,
          wallSteps: nextSteps,
          parentIdx: curIdx,
        });
      } else {
        entries.push({
          x: nx,
          y: ny,
          wallSteps: nextSteps,
          parentIdx: curIdx,
        });
      }
    }
  }

  if (targetIdx === -1) return null;

  const path: { x: number; y: number }[] = [];
  let ptr = targetIdx;
  while (ptr !== -1) {
    const e = entries[ptr];
    if (grid[e.y][e.x] === CELL_WALL && !isStartArea(e.x, e.y)) {
      path.push({ x: e.x, y: e.y });
    }
    ptr = e.parentIdx;
  }
  return path;
}

export function enforceReachabilityAndRepair(
  state: GeneratedMapState,
  protectedPlayerCell?: { x: number; y: number },
  respectSeen = false
): void {
  const cellGrid = state.cellGrid;
  for (let r = START_Y - START_HALF; r <= START_Y + START_HALF; r++) {
    for (let c = START_X - START_HALF; c <= START_X + START_HALF; c++) {
      cellGrid[r][c] = CELL_START_NODE;
    }
  }

  let reachable = computeReachableFromStart(cellGrid);

  const nodesList = Object.values(state.nodes);
  for (const node of nodesList) {
    if (node.sealed) continue;
    const key = `${node.x},${node.y}`;
    if (reachable.has(key)) continue;

    if (!isWalkableCode(cellGrid[node.y][node.x])) {
      if (
        cellGrid[node.y][node.x] !== CELL_FURNITURE &&
        cellGrid[node.y][node.x] !== CELL_PILLAR &&
        cellGrid[node.y][node.x] !== CELL_EXIT &&
        (!respectSeen ||
          canMutateCellWithoutViolatingSeen(
            state.cells,
            state.seenBits,
            node.x,
            node.y,
            CELL_START_NODE
          ))
      ) {
        cellGrid[node.y][node.x] = CELL_START_NODE;
      }
    }

    const bridge = findShortBridgeToReachable(
      cellGrid,
      node.x,
      node.y,
      reachable,
      respectSeen ? state.seenBits : undefined,
      respectSeen ? state.cells : undefined,
      6
    );
    if (bridge && bridge.length > 0) {
      for (const cell of bridge) {
        if (!isStartArea(cell.x, cell.y) && cellGrid[cell.y][cell.x] === CELL_WALL) {
          cellGrid[cell.y][cell.x] = CELL_CORRIDOR;
        }
      }
      reachable = computeReachableFromStart(cellGrid);
    }

    if (!reachable.has(key)) {
      node.sealed = true;
      node.isExpanded = true;
    }
  }

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const code = cellGrid[y][x];
      if (!isWalkableCode(code)) continue;
      if (isProtectedPlayerCell(x, y, protectedPlayerCell)) continue;
      if (respectSeen && (state.seenBits[cellIndex(x, y)] & SEEN_CELL) !== 0) continue;
      if (!reachable.has(`${x},${y}`)) {
        cellGrid[y][x] = CELL_WALL;
      }
    }
  }

  reachable = computeReachableFromStart(cellGrid);
  for (const node of Object.values(state.nodes)) {
    if (!reachable.has(`${node.x},${node.y}`)) {
      node.sealed = true;
      node.isExpanded = true;
    }
  }

  for (const roomId of Object.keys(state.rooms)) {
    const room = state.rooms[roomId];
    const roomNode = state.nodes[room.nodeId];
    if (roomNode?.sealed) {
      for (const c of room.footprintCells) {
        if (
          !isProtectedPlayerCell(c.x, c.y, protectedPlayerCell) &&
          (!respectSeen || (state.seenBits[cellIndex(c.x, c.y)] & SEEN_CELL) === 0) &&
          !reachable.has(`${c.x},${c.y}`)
        ) {
          cellGrid[c.y][c.x] = CELL_WALL;
        }
      }
      delete state.rooms[roomId];
    }
  }
}

// -----------------------------------------------------------------
// CORRIDOR CROSSINGS & NODE SPROUTING (CELL UNITS)
// -----------------------------------------------------------------
export function canPlaceCorridorAndNode(
  grid: number[][],
  nodes: Record<string, GraphNode>,
  fromNodeId: string,
  dir: Direction,
  length: number,
  seenBits?: Uint8Array,
  cells?: Uint8Array,
  partitionBits?: Uint8Array
): boolean {
  const fromNode = nodes[fromNodeId];
  if (!fromNode || fromNode.sealed) return false;

  const fromX = fromNode.x;
  const fromY = fromNode.y;
  const offset = DIR_OFFSETS[dir];
  const isVert = dir === 'N' || dir === 'S';

  let roomRadius = 0;
  if (fromNodeId === 'start') {
    roomRadius = 2;
  } else if (fromNode.roomSize) {
    const size = isVert ? fromNode.roomSize.h : fromNode.roomSize.w;
    roomRadius = Math.floor(size / 2);
  }

  if (length <= roomRadius) return false;

  const nX = fromX + offset.x * length;
  const nY = fromY + offset.y * length;
  if (nX < 3 || nX >= GRID_SIZE - 3 || nY < 3 || nY >= GRID_SIZE - 3) return false;
  if (isStartArea(nX, nY)) return false;
  if (nodes[`node_${nX}_${nY}`]) return false;

  const destCell = grid[nY]?.[nX] ?? CELL_WALL;
  if (
    destCell !== CELL_WALL &&
    destCell !== CELL_CORRIDOR &&
    destCell !== CELL_ROOM
  ) {
    return false;
  }

  if (
    seenBits &&
    cells &&
    !canMutateCellWithoutViolatingSeen(cells, seenBits, nX, nY, CELL_START_NODE)
  ) {
    return false;
  }

  const isInOwnRoom = (tx: number, ty: number): boolean =>
    (fromNodeId === 'start' && Math.abs(tx - fromX) <= 2 && Math.abs(ty - fromY) <= 2) ||
    Boolean(
      fromNode.roomSize &&
        Math.abs(tx - fromX) <= Math.floor(fromNode.roomSize.w / 2) &&
        Math.abs(ty - fromY) <= Math.floor(fromNode.roomSize.h / 2)
    );

  for (let i = 1; i <= length; i++) {
    const cx = fromX + offset.x * i;
    const cy = fromY + offset.y * i;
    const prevCx = fromX + offset.x * (i - 1);
    const prevCy = fromY + offset.y * (i - 1);

    for (let w = 0; w < CORRIDOR_WIDTH; w++) {
      const bx = isVert ? cx + w : cx;
      const by = isVert ? cy : cy + w;
      const prevBx = isVert ? prevCx + w : prevCx;
      const prevBy = isVert ? prevCy : prevCy + w;

      if (bx < 3 || bx >= GRID_SIZE - 3 || by < 3 || by >= GRID_SIZE - 3) return false;

      const currentCell = grid[by]?.[bx] ?? CELL_WALL;

      if (partitionBits) {
        const prevIdx = cellIndex(prevBx, prevBy);
        const curIdx = cellIndex(bx, by);
        if (
          (partitionBits[prevIdx] & DIR_WALL_BIT[dir]) !== 0 ||
          (partitionBits[curIdx] & OPP_WALL_BIT[dir]) !== 0
        ) {
          return false;
        }
        if (w > 0) {
          const adjBx = isVert ? bx - 1 : bx;
          const adjBy = isVert ? by : by - 1;
          const adjIdx = cellIndex(adjBx, adjBy);
          const adjBit = isVert ? WALL_E : WALL_S;
          const curTransBit = isVert ? WALL_W : WALL_N;
          if ((partitionBits[adjIdx] & adjBit) !== 0 || (partitionBits[curIdx] & curTransBit) !== 0) {
            return false;
          }
        }
      }

      if (
        currentCell === CELL_FURNITURE ||
        currentCell === CELL_EXIT ||
        currentCell === CELL_PILLAR
      ) {
        return false;
      }

      if (i <= roomRadius) {
        if (
          seenBits &&
          cells &&
          currentCell === CELL_WALL &&
          !canMutateCellWithoutViolatingSeen(cells, seenBits, bx, by, CELL_CORRIDOR)
        ) {
          return false;
        }
        continue;
      }

      if (fromNodeId !== 'start' && isStartArea(bx, by)) {
        return false;
      }

      if (
        currentCell !== CELL_WALL &&
        currentCell !== CELL_CORRIDOR &&
        currentCell !== CELL_ROOM
      ) {
        return false;
      }

      if (
        seenBits &&
        cells &&
        (i < length || w > 0) &&
        currentCell === CELL_WALL &&
        !canMutateCellWithoutViolatingSeen(cells, seenBits, bx, by, CELL_CORRIDOR)
      ) {
        return false;
      }

      if (currentCell === CELL_WALL) {
        // Check only OUTER orthogonal clearance (skip internal w=0 <-> w=1 neighbors)
        if (w === 0) {
          const ox = isVert ? bx - 1 : bx;
          const oy = isVert ? by : by - 1;
          if (!isInOwnRoom(ox, oy) && grid[oy] && grid[oy][ox] !== CELL_WALL) {
            return false;
          }
        }
        if (w === CORRIDOR_WIDTH - 1) {
          const ox = isVert ? bx + 1 : bx;
          const oy = isVert ? by : by + 1;
          if (!isInOwnRoom(ox, oy) && grid[oy] && grid[oy][ox] !== CELL_WALL) {
            return false;
          }
        }
      }
    }
  }

  return true;
}

function getCorridorLengthBoundsForDir(
  node: GraphNode,
  dir: Direction,
  minLen: number,
  maxLen: number
): { min: number; max: number } {
  const safeMin = Math.min(minLen, maxLen);
  const safeMax = Math.max(minLen, maxLen);
  let dirRoomRadius = 0;
  if (node.id === 'start') {
    dirRoomRadius = 2;
  } else if (node.roomSize) {
    const size = dir === 'N' || dir === 'S' ? node.roomSize.h : node.roomSize.w;
    dirRoomRadius = Math.floor(size / 2);
  }
  const effectiveMin =
    dirRoomRadius >= 3 ? Math.max(safeMin, dirRoomRadius + 3) : safeMin;
  const effectiveMax = Math.max(safeMax, effectiveMin + 4);
  return { min: effectiveMin, max: effectiveMax };
}

function canNodeSproutAny(
  grid: number[][],
  nodes: Record<string, GraphNode>,
  nodeId: string,
  minLen: number,
  maxLen: number,
  seenBits?: Uint8Array,
  cells?: Uint8Array,
  partitionBits?: Uint8Array
): boolean {
  const node = nodes[nodeId];
  if (!node || node.sealed) return false;
  for (const dir of ['N', 'S', 'E', 'W'] as Direction[]) {
    const bounds = getCorridorLengthBoundsForDir(node, dir, minLen, maxLen);
    for (let len = bounds.min; len <= bounds.max; len++) {
      if (canPlaceCorridorAndNode(grid, nodes, nodeId, dir, len, seenBits, cells, partitionBits)) {
        return true;
      }
    }
  }
  return false;
}

function sproutBranchFromNode(
  state: GeneratedMapState,
  fromNodeId: string,
  rng: SeededRandom,
  protectedPlayerCell?: { x: number; y: number },
  respectSeen = false
): string | null {
  const fromNode = state.nodes[fromNodeId];
  if (!fromNode || fromNode.sealed) return null;

  const dirs: Direction[] = ['N', 'S', 'E', 'W'];
  for (let i = dirs.length - 1; i > 0; i--) {
    const j = rng.nextInt(0, i);
    [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
  }

  for (const dir of dirs) {
    const bounds = getCorridorLengthBoundsForDir(
      fromNode,
      dir,
      state.config.minCorridorLength,
      state.config.maxCorridorLength
    );
    const len = rng.nextInt(bounds.min, bounds.max);
    if (
      !canPlaceCorridorAndNode(
        state.cellGrid,
        state.nodes,
        fromNodeId,
        dir,
        len,
        respectSeen ? state.seenBits : undefined,
        respectSeen ? state.cells : undefined,
        respectSeen ? state.partitionBits : undefined
      )
    ) {
      continue;
    }

    const offset = DIR_OFFSETS[dir];
    const corridorCells: { x: number; y: number }[] = [];
    let crossingCellsCount = 0;

    let roomRadiusDir = 0;
    if (fromNodeId === 'start') roomRadiusDir = 2;
    else if (fromNode.roomSize) {
      roomRadiusDir = Math.floor(
        (dir === 'N' || dir === 'S' ? fromNode.roomSize.h : fromNode.roomSize.w) / 2
      );
    }

    for (let i = 1; i <= len; i++) {
      const cx = fromNode.x + offset.x * i;
      const cy = fromNode.y + offset.y * i;
      const existing = state.cellGrid[cy][cx];
      if (i > roomRadiusDir && i < len && (existing === CELL_CORRIDOR || existing === CELL_ROOM)) {
        crossingCellsCount++;
      }
      for (const bc of getCorridorBandCells(cx, cy, dir)) {
        if (state.cellGrid[bc.y][bc.x] === CELL_WALL && !isStartArea(bc.x, bc.y)) {
          state.cellGrid[bc.y][bc.x] = CELL_CORRIDOR;
        }
      }
      corridorCells.push({ x: cx, y: cy });
    }

    const nX = fromNode.x + offset.x * len;
    const nY = fromNode.y + offset.y * len;
    if (!isProtectedPlayerCell(nX, nY, protectedPlayerCell)) {
      state.cellGrid[nY][nX] = CELL_START_NODE;
    }

    const edgeId = `corr_${fromNodeId}_to_${nX}_${nY}`;
    const newNodeId = `node_${nX}_${nY}`;

    const newNode: GraphNode = {
      id: newNodeId,
      x: nX,
      y: nY,
      type: 'leaf',
      depth: fromNode.depth + 1,
      isExpanded: false,
      connectedEdges: [edgeId],
    };

    const newEdge: GraphEdge = {
      id: edgeId,
      fromNodeId,
      toNodeId: newNodeId,
      direction: dir,
      length: len,
      cells: corridorCells,
      crossesExisting: crossingCellsCount > 0,
      crossingCellsCount,
    };

    state.nodes[newNodeId] = newNode;
    state.edges[edgeId] = newEdge;
    fromNode.connectedEdges.push(edgeId);

    if (fromNode.type === 'leaf' && fromNode.connectedEdges.length > 1) {
      fromNode.type = 'normal';
    }

    return newNodeId;
  }

  return null;
}

/**
 * Part 1 Rule 1: Rooms keep a way out.
 * With probability 0.8, sprout one corridor from the room's node so its new child is a growable leaf.
 */
function attachRoomExit(
  state: GeneratedMapState,
  nodeId: string,
  rng: SeededRandom,
  queue?: string[],
  protectedPlayerCell?: { x: number; y: number },
  respectSeen = false
): { node: GraphNode; edge: GraphEdge } | null {
  if (rng.next() >= 0.8) return null;
  const childId = sproutBranchFromNode(state, nodeId, rng, protectedPlayerCell, respectSeen);
  if (!childId) return null;
  if (queue) {
    queue.push(childId);
  }
  const childNode = state.nodes[childId];
  const edgeId = childNode?.connectedEdges[0];
  const childEdge = edgeId ? state.edges[edgeId] : undefined;
  if (!childNode || !childEdge) return null;
  return { node: childNode, edge: childEdge };
}

// -----------------------------------------------------------------
// LEGACY-PARITY CELL STAMPING (PRESERVES EXACT 71/70/24 TOPOLOGY ON SEED 849204214)
// -----------------------------------------------------------------
function canStampFootprint(
  grid: number[][],
  node: GraphNode,
  footprint: { startX: number; startY: number; w: number; h: number; cells: { x: number; y: number }[] },
  seenBits?: Uint8Array,
  cells?: Uint8Array
): boolean {
  const { startX, startY, w, h, cells: fpCells } = footprint;
  if (
    startX < 3 ||
    startX + w - 1 >= GRID_SIZE - 3 ||
    startY < 3 ||
    startY + h - 1 >= GRID_SIZE - 3
  ) {
    return false;
  }

  if (isStartArea(node.x, node.y)) return false;
  const pivotVal = grid[node.y]?.[node.x] ?? CELL_WALL;
  if (
    pivotVal === CELL_FURNITURE ||
    pivotVal === CELL_EXIT ||
    pivotVal === CELL_PILLAR
  ) {
    return false;
  }

  let paintableCount = 0;
  for (const c of fpCells) {
    if (isStartArea(c.x, c.y)) continue;
    const v = grid[c.y]?.[c.x] ?? CELL_WALL;
    if (v === CELL_FURNITURE || v === CELL_EXIT || v === CELL_PILLAR) continue;
    if (
      seenBits &&
      cells &&
      !canMutateCellWithoutViolatingSeen(cells, seenBits, c.x, c.y, CELL_ROOM)
    ) {
      return false;
    }
    paintableCount++;
  }

  return paintableCount >= Math.max(4, Math.floor(fpCells.length * 0.5));
}

function isOrthogonallyAdjacentToCorridorOpening(
  grid: number[][],
  footprintSet: Set<string>,
  edgeCellsSet: Set<string>,
  x: number,
  y: number
): boolean {
  for (const dir of ['N', 'S', 'E', 'W'] as Direction[]) {
    const nx = x + DIR_OFFSETS[dir].x;
    const ny = y + DIR_OFFSETS[dir].y;
    const nVal = grid[ny]?.[nx] ?? CELL_WALL;
    if (nVal === CELL_CORRIDOR) return true;
    if (!footprintSet.has(`${nx},${ny}`) && isWalkableCode(nVal)) return true;
    if (edgeCellsSet.has(`${nx},${ny}`) && !footprintSet.has(`${x},${y}`)) return true;
  }
  return false;
}

function checkCellRoomAndNodesReachable(
  grid: number[][],
  activeNodes: GraphNode[],
  previouslyReachableNodes: Set<string>,
  roomWalkableCells: { x: number; y: number }[],
  placedCellsSet: Set<string>
): boolean {
  const reachable = computeReachableFromStart(grid);

  for (const n of activeNodes) {
    if (n.sealed) continue;
    if (previouslyReachableNodes.has(n.id) && !reachable.has(`${n.x},${n.y}`)) {
      return false;
    }
  }

  for (const c of roomWalkableCells) {
    const key = `${c.x},${c.y}`;
    if (placedCellsSet.has(key)) continue;
    if (isWalkableCode(grid[c.y][c.x]) && !reachable.has(key)) {
      return false;
    }
  }

  return true;
}

function consumeLegacyPillarsOnCellGrid(
  state: GeneratedMapState,
  node: GraphNode,
  template: StructureTemplate,
  footprintCells: { x: number; y: number }[],
  rng: SeededRandom,
  protectedPlayerCell?: { x: number; y: number }
): void {
  if (!template.pillarPattern) return;

  const footprintSet = new Set(footprintCells.map((c) => `${c.x},${c.y}`));
  const outerRingSet = new Set<string>();
  for (const c of footprintCells) {
    let isEdge = false;
    for (let dy = -1; dy <= 1 && !isEdge; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        if (!footprintSet.has(`${c.x + dx},${c.y + dy}`)) {
          isEdge = true;
          break;
        }
      }
    }
    if (isEdge) outerRingSet.add(`${c.x},${c.y}`);
  }

  const sMin = Math.max(3, template.pillarPattern.spacingMin ?? state.config.pillarSpacingMin);
  const sMax = Math.max(sMin, template.pillarPattern.spacingMax ?? state.config.pillarSpacingMax);
  const spacing = rng.nextInt(sMin, sMax);
  const offsetX = rng.nextInt(0, spacing - 1);
  const offsetY = rng.nextInt(0, spacing - 1);
  const density = template.pillarPattern.density ?? 0.85;
  const segLen =
    template.pillarPattern.mode === 'segments'
      ? Math.max(2, template.pillarPattern.segmentLength ?? 2)
      : 1;

  const isEligible = (px: number, py: number): boolean => {
    const key = `${px},${py}`;
    if (!footprintSet.has(key) || outerRingSet.has(key)) return false;
    if (Math.abs(px - node.x) <= 1 && Math.abs(py - node.y) <= 1) return false;
    if (isProtectedPlayerCell(px, py, protectedPlayerCell)) return false;
    if (state.cellGrid[py]?.[px] !== CELL_ROOM) return false;
    return true;
  };

  const clusterByCoord = new Map<string, number>();
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (state.cellGrid[y][x] === CELL_PILLAR) clusterByCoord.set(`${x},${y}`, -1);
    }
  }

  const farEnough = (px: number, py: number): boolean => {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (dx === 0 && dy === 0) continue;
        if (clusterByCoord.has(`${px + dx},${py + dy}`)) return false;
      }
    }
    return true;
  };

  let clusterId = 1;
  const interiorCandidates = footprintCells.filter((c) => {
    const mx = (((c.x - offsetX) % spacing) + spacing) % spacing;
    const my = (((c.y - offsetY) % spacing) + spacing) % spacing;
    return mx === 0 && my === 0 && isEligible(c.x, c.y);
  });

  const activeNodes = Object.values(state.nodes);

  for (const anchor of interiorCandidates) {
    if (rng.next() > density) continue;

    const clusterCells: { x: number; y: number }[] = [];
    if (segLen === 1) {
      clusterCells.push(anchor);
    } else {
      const horiz = rng.next() < 0.5;
      for (let s = 0; s < segLen; s++) {
        clusterCells.push({
          x: anchor.x + (horiz ? s : 0),
          y: anchor.y + (horiz ? 0 : s),
        });
      }
    }

    const validCells = clusterCells.filter((c) => isEligible(c.x, c.y) && farEnough(c.x, c.y));
    if (validCells.length === 0) continue;

    const beforeReachable = computeReachableFromStart(state.cellGrid);
    const prevNodeSet = new Set(
      activeNodes.filter((n) => !n.sealed && beforeReachable.has(`${n.x},${n.y}`)).map((n) => n.id)
    );
    const roomWalkableBefore = footprintCells.filter((fc) =>
      beforeReachable.has(`${fc.x},${fc.y}`)
    );

    const tryApply = (cellsToPlace: { x: number; y: number }[]): boolean => {
      const placedSet = new Set<string>();
      for (const c of cellsToPlace) {
        state.cellGrid[c.y][c.x] = CELL_PILLAR;
        placedSet.add(`${c.x},${c.y}`);
      }
      const ok = checkCellRoomAndNodesReachable(
        state.cellGrid,
        activeNodes,
        prevNodeSet,
        roomWalkableBefore,
        placedSet
      );
      if (!ok) {
        for (const c of cellsToPlace) {
          state.cellGrid[c.y][c.x] = CELL_ROOM;
        }
      }
      return ok;
    };

    if (tryApply(validCells)) {
      for (const c of validCells) clusterByCoord.set(`${c.x},${c.y}`, clusterId);
      clusterId++;
    } else if (validCells.length > 1) {
      if (tryApply([validCells[0]])) {
        clusterByCoord.set(`${validCells[0].x},${validCells[0].y}`, clusterId);
        clusterId++;
      }
    }
  }
}

function placeStructureStampInCellPhase(
  state: GeneratedMapState,
  nodeId: string,
  rng: SeededRandom,
  protectedPlayerCell?: { x: number; y: number },
  respectSeen = false
): RoomStructure | null {
  const node = state.nodes[nodeId];
  if (
    !node ||
    node.sealed ||
    node.type === 'start' ||
    node.type === 'exit' ||
    node.type === 'structure'
  ) {
    return null;
  }

  const templates = state.config.templates;
  const hallFrequency = Math.max(1, state.config.hallFrequency);
  const wantBigHall = (state.roomsPlacedCount + 1) % hallFrequency === 0;

  const shuffleList = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = rng.nextInt(0, i);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const usedHallKinds = new Set(
    Object.values(state.rooms)
      .filter((r) => BIG_HALL_KINDS.includes(r.kind))
      .map((r) => r.kind)
  );
  const allBigHalls = templates.filter((t) => BIG_HALL_KINDS.includes(t.kind));
  const freshBigHalls = shuffleList(allBigHalls.filter((t) => !usedHallKinds.has(t.kind)));
  const repeatBigHalls = shuffleList(allBigHalls.filter((t) => usedHallKinds.has(t.kind)));
  const bigHallTemplates = [...freshBigHalls, ...repeatBigHalls];
  const regularTemplates = shuffleList(templates.filter((t) => !BIG_HALL_KINDS.includes(t.kind)));

  const orderedCandidates = wantBigHall
    ? [...bigHallTemplates, ...regularTemplates]
    : [...regularTemplates, ...bigHallTemplates];

  let chosen: {
    template: StructureTemplate;
    w: number;
    h: number;
    footprint: ReturnType<typeof rasterizeTemplateFootprint>;
  } | null = null;

  const tryPick = (respectRepeatAndNodeType: boolean) => {
    for (const temp of orderedCandidates) {
      if (respectRepeatAndNodeType) {
        if (temp.type === state.lastPlacedTemplateType && orderedCandidates.length > 2) {
          continue;
        }
        if (!temp.allowedNodeTypes.includes(node.type as 'leaf' | 'normal')) {
          continue;
        }
      }

      const w = rng.nextInt(temp.minRoomSize.w, temp.maxRoomSize.w);
      const h = rng.nextInt(temp.minRoomSize.h, temp.maxRoomSize.h);
      const rotSteps = temp.shape.type === 'polygon' ? rng.nextInt(0, 3) : 0;
      const footprint = rasterizeTemplateFootprint(temp, node.x, node.y, w, h, rotSteps);

      if (
        canStampFootprint(
          state.cellGrid,
          node,
          footprint,
          respectSeen ? state.seenBits : undefined,
          respectSeen ? state.cells : undefined
        )
      ) {
        chosen = { template: temp, w, h, footprint };
        return;
      }
    }
  };

  tryPick(true);
  if (!chosen) tryPick(false);
  if (!chosen) return null;

  const { template, w, h, footprint } = chosen;
  state.lastPlacedTemplateType = template.type;

  for (const cell of footprint.cells) {
    if (isStartArea(cell.x, cell.y)) continue;
    const cur = state.cellGrid[cell.y]?.[cell.x] ?? CELL_WALL;
    if (cur === CELL_FURNITURE || cur === CELL_EXIT || cur === CELL_PILLAR) continue;
    state.cellGrid[cell.y][cell.x] = CELL_ROOM;
  }

  if (!isStartArea(node.x, node.y)) {
    const pVal = state.cellGrid[node.y][node.x];
    if (pVal !== CELL_FURNITURE && pVal !== CELL_EXIT && pVal !== CELL_PILLAR) {
      state.cellGrid[node.y][node.x] = CELL_START_NODE;
    }
  }

  enforceReachabilityAndRepair(state, protectedPlayerCell, respectSeen);
  if (node.sealed) return null;

  // Preserve exact graph/RNG progression of phase 1; final pillars (6) & thin wallBits partitions
  // are placed cleanly onto cells & wallBits after graph build (with flood-fill shorten/remove).
  consumeLegacyPillarsOnCellGrid(state, node, template, footprint.cells, rng, protectedPlayerCell);

  const footprintSet = new Set(footprint.cells.map((c) => `${c.x},${c.y}`));
  const edgeCellsSet = new Set<string>();
  for (const eid of node.connectedEdges) {
    const e = state.edges[eid];
    if (e) {
      e.cells.forEach((c) => {
        for (const bc of getCorridorBandCells(c.x, c.y, e.direction)) {
          edgeCellsSet.add(`${bc.x},${bc.y}`);
        }
      });
    }
  }

  const candidateItems: RoomItemPlacement[] = [];
  const activeNodes = Object.values(state.nodes);

  for (const it of template.items) {
    const ix = node.x + it.x;
    const iy = node.y + it.y;
    if (ix < 3 || ix >= GRID_SIZE - 3 || iy < 3 || iy >= GRID_SIZE - 3) continue;
    if (!footprintSet.has(`${ix},${iy}`)) continue;
    if (ix === node.x && iy === node.y) continue;
    if (isProtectedPlayerCell(ix, iy, protectedPlayerCell)) continue;
    if (respectSeen && isNearPlayerForObstacle(ix, iy, protectedPlayerCell)) continue;
    if (state.cellGrid[iy]?.[ix] !== CELL_ROOM) continue;
    if (
      respectSeen &&
      !canMutateCellWithoutViolatingSeen(state.cells, state.seenBits, ix, iy, CELL_FURNITURE)
    ) {
      continue;
    }
    if (isOrthogonallyAdjacentToCorridorOpening(state.cellGrid, footprintSet, edgeCellsSet, ix, iy)) {
      continue;
    }

    const beforeReachable = computeReachableFromStart(state.cellGrid);
    const prevNodeSet = new Set(
      activeNodes.filter((n) => !n.sealed && beforeReachable.has(`${n.x},${n.y}`)).map((n) => n.id)
    );
    const roomWalkableBefore = footprint.cells.filter((fc) =>
      beforeReachable.has(`${fc.x},${fc.y}`)
    );

    state.cellGrid[iy][ix] = CELL_FURNITURE;
    const ok = checkCellRoomAndNodesReachable(
      state.cellGrid,
      activeNodes,
      prevNodeSet,
      roomWalkableBefore,
      new Set([`${ix},${iy}`])
    );
    if (!ok) {
      state.cellGrid[iy][ix] = CELL_ROOM;
      continue;
    }

    candidateItems.push({
      x: ix,
      y: iy,
      char: it.char,
      color: it.color,
      name: it.name,
    });
  }

  enforceReachabilityAndRepair(state, protectedPlayerCell, respectSeen);

  const roomInstance: RoomStructure = {
    id: `room_${nodeId}`,
    nodeId,
    x: footprint.startX,
    y: footprint.startY,
    w,
    h,
    type: template.type,
    kind: template.kind,
    title: template.title,
    description: template.desc,
    footprintCells: footprint.cells,
    pillarCells: [],
    partitions: [],
    items: candidateItems,
  };

  state.rooms[roomInstance.id] = roomInstance;
  state.roomsPlacedCount += 1;
  node.type = 'structure';
  node.structureType = template.title;
  node.roomSize = { w, h };

  return roomInstance;
}

// -----------------------------------------------------------------
// RULE 4: PILLARS (1x1 code 6) & THIN PARTITIONS (wallBits 3..12 EDGES)
// WITH FLOOD-FILL SHORTEN / REMOVE
// -----------------------------------------------------------------
function rasterizeGraphAndStampsToCells(state: GeneratedMapState): void {
  state.cells.fill(CELL_WALL);
  state.wallBits.fill(0);
  state.partitionBits.fill(0);
  state.wallSideCounts.fill(0);

  for (let cy = START_Y - START_HALF; cy <= START_Y + START_HALF; cy++) {
    for (let cx = START_X - START_HALF; cx <= START_X + START_HALF; cx++) {
      state.cells[cellIndex(cx, cy)] = CELL_START_NODE;
    }
  }

  for (const edge of Object.values(state.edges)) {
    for (const c of edge.cells) {
      for (const bc of getCorridorBandCells(c.x, c.y, edge.direction)) {
        if (!isStartArea(bc.x, bc.y)) {
          state.cells[cellIndex(bc.x, bc.y)] = CELL_CORRIDOR;
        }
      }
    }
  }

  for (const room of Object.values(state.rooms)) {
    const node = state.nodes[room.nodeId];
    if (!node || node.sealed) continue;
    for (const c of room.footprintCells) {
      if (!isStartArea(c.x, c.y)) {
        state.cells[cellIndex(c.x, c.y)] = CELL_ROOM;
      }
    }
  }

  for (const node of Object.values(state.nodes)) {
    if (node.sealed) continue;
    const code = node.id === state.exitNodeId ? CELL_EXIT : CELL_START_NODE;
    if (code === CELL_EXIT || !isStartArea(node.x, node.y)) {
      state.cells[cellIndex(node.x, node.y)] = code;
    }
  }

  refreshDerivedWallBits(state.cells, state.wallBits, state.wallSideCounts, state.partitionBits);
}

function syncCellGridFromCells(state: GeneratedMapState): void {
  for (let y = 0; y < GRID_SIZE; y++) {
    const row = state.cellGrid[y];
    const rowOff = y * GRID_SIZE;
    for (let x = 0; x < GRID_SIZE; x++) {
      row[x] = state.cells[rowOff + x];
    }
  }
}

function checkFloodFillPreservesAll(
  cells: Uint8Array,
  wallBits: Uint8Array,
  activeNodes: GraphNode[],
  prevReachableNodes: Set<string>,
  mustStayReachableIndices: number[],
  excludeIndices?: Set<number>
): boolean {
  const visited = computeWalkableReachableMask(cells, wallBits, _bfsVisited);

  for (const n of activeNodes) {
    if (n.sealed) continue;
    if (prevReachableNodes.has(n.id) && visited[cellIndex(n.x, n.y)] === 0) {
      return false;
    }
  }

  for (let i = 0; i < mustStayReachableIndices.length; i++) {
    const idx = mustStayReachableIndices[i];
    if (excludeIndices && excludeIndices.has(idx)) continue;
    if (isWalkableCode(cells[idx]) && visited[idx] === 0) {
      return false;
    }
  }

  return true;
}

function enforceFinalCellsReachability(
  state: GeneratedMapState,
  protectedPlayerCell?: { x: number; y: number },
  dirtyCollector?: Set<number>
): number {
  let repaired = 0;

  // Keep 5x5 start hub intact
  for (let cy = START_Y - START_HALF; cy <= START_Y + START_HALF; cy++) {
    for (let cx = START_X - START_HALF; cx <= START_X + START_HALF; cx++) {
      const idx = cellIndex(cx, cy);
      if (state.cells[idx] !== CELL_START_NODE) {
        state.cells[idx] = CELL_START_NODE;
        dirtyCollector?.add(idx);
      }
    }
  }

  const visited = computeWalkableReachableMask(state.cells, state.wallBits, _bfsVisited);

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const idx = cellIndex(x, y);
      if (!isWalkableCode(state.cells[idx])) continue;
      if (isProtectedPlayerCell(x, y, protectedPlayerCell)) continue;
      if ((state.seenBits[idx] & SEEN_CELL) !== 0) continue;
      if (visited[idx] === 0) {
        state.cells[idx] = CELL_WALL;
        dirtyCollector?.add(idx);
        repaired++;
      }
    }
  }

  if (repaired > 0) {
    refreshDerivedWallBits(state.cells, state.wallBits, state.wallSideCounts, state.partitionBits);
  }
  state.repairedCellsCount += repaired;
  return repaired;
}

function buildHallCellInfo(room: RoomStructure) {
  const hallSet = new Set<number>();
  const outerRingSet = new Set<number>();
  let minX = GRID_SIZE;
  let maxX = -1;
  let minY = GRID_SIZE;
  let maxY = -1;

  for (const c of room.footprintCells) {
    const idx = cellIndex(c.x, c.y);
    hallSet.add(idx);
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
  }

  for (const c of room.footprintCells) {
    let isEdge = false;
    for (let dy = -1; dy <= 1 && !isEdge; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        if (!hallSet.has(cellIndex(c.x + dx, c.y + dy))) {
          isEdge = true;
          break;
        }
      }
    }
    if (isEdge) outerRingSet.add(cellIndex(c.x, c.y));
  }

  const hallIndices = Array.from(hallSet);
  return { hallIndices, hallSet, outerRingSet, minX, maxX, minY, maxY };
}

interface PocketBaseline {
  count: number;
  cellSet: Set<number>;
}

function capturePocketBaseline(state: GeneratedMapState): PocketBaseline {
  const pockets = findWalkablePockets(state);
  const cellSet = new Set<number>();
  for (const pk of pockets) {
    for (const cIdx of pk.cells) cellSet.add(cIdx);
  }
  return { count: pockets.length, cellSet };
}

function createsNewPocket(state: GeneratedMapState, baseline: PocketBaseline): boolean {
  const pocketsAfter = findWalkablePockets(state);
  return (
    pocketsAfter.length > baseline.count ||
    pocketsAfter.some((pk) => pk.cells.some((cIdx) => !baseline.cellSet.has(cIdx)))
  );
}

function placeFurnitureInRoom(
  state: GeneratedMapState,
  room: RoomStructure,
  playerCell?: { x: number; y: number },
  dirtyCollector?: Set<number>
): void {
  const activeNodes = Object.values(state.nodes);
  const { hallIndices, hallSet } = buildHallCellInfo(room);
  const approvedItems: RoomItemPlacement[] = [];

  for (const it of room.items) {
    const ix = it.x;
    const iy = it.y;
    const idx = cellIndex(ix, iy);
    if (!hallSet.has(idx)) continue;
    if (state.protectedCells.has(idx) || isProtectedPlayerCell(ix, iy, playerCell)) continue;
    if (isNearPlayerForObstacle(ix, iy, playerCell)) continue;
    if (state.cells[idx] !== CELL_ROOM) continue;
    if (!canMutateCellWithoutViolatingSeen(state.cells, state.seenBits, ix, iy, CELL_FURNITURE)) {
      continue;
    }

    // Do not block corridor openings
    let touchesCorridorOpening = false;
    for (const dir of ['N', 'S', 'E', 'W'] as Direction[]) {
      const nx = ix + DIR_OFFSETS[dir].x;
      const ny = iy + DIR_OFFSETS[dir].y;
      const nIdx = cellIndex(nx, ny);
      if (!hallSet.has(nIdx) && isWalkableCode(state.cells[nIdx])) {
        touchesCorridorOpening = true;
        break;
      }
    }
    if (touchesCorridorOpening) continue;

    const visitedBefore = computeWalkableReachableMask(state.cells, state.wallBits, _bfsVisited);
    const prevNodes = new Set(
      activeNodes
        .filter((n) => !n.sealed && visitedBefore[cellIndex(n.x, n.y)] === 1)
        .map((n) => n.id)
    );
    const mustStay = hallIndices.filter((hi) => visitedBefore[hi] === 1);
    const pocketBaseline = capturePocketBaseline(state);

    const prevC = state.wallBits[idx];
    const prevN = iy > 0 ? state.wallBits[idx - GRID_SIZE] : 0;
    const prevS = iy < GRID_SIZE - 1 ? state.wallBits[idx + GRID_SIZE] : 0;
    const prevW = ix > 0 ? state.wallBits[idx - 1] : 0;
    const prevE = ix < GRID_SIZE - 1 ? state.wallBits[idx + 1] : 0;

    state.cells[idx] = CELL_FURNITURE;
    state.wallBits[idx] = 0;
    refreshDerivedWallBits(state.cells, state.wallBits, state.wallSideCounts, state.partitionBits);

    let ok = checkFloodFillPreservesAll(
      state.cells,
      state.wallBits,
      activeNodes,
      prevNodes,
      mustStay,
      new Set([idx])
    );
    if (ok && createsNewPocket(state, pocketBaseline)) {
      ok = false;
    }

    if (!ok) {
      state.cells[idx] = CELL_ROOM;
      state.wallBits[idx] = prevC;
      if (iy > 0) state.wallBits[idx - GRID_SIZE] = prevN;
      if (iy < GRID_SIZE - 1) state.wallBits[idx + GRID_SIZE] = prevS;
      if (ix > 0) state.wallBits[idx - 1] = prevW;
      if (ix < GRID_SIZE - 1) state.wallBits[idx + 1] = prevE;
      updateWallSideCounts(state.wallBits, state.wallSideCounts);
      continue;
    }

    dirtyCollector?.add(idx);
    approvedItems.push(it);
  }

  room.items = approvedItems;
}

function placeRule4PillarsAndPartitions(
  state: GeneratedMapState,
  room: RoomStructure,
  rng: SeededRandom,
  playerCell?: { x: number; y: number },
  dirtyCollector?: Set<number>
): void {
  const { hallIndices, hallSet, outerRingSet, minX, maxX, minY, maxY } = buildHallCellInfo(room);
  const activeNodes = Object.values(state.nodes);
  const roomNode = state.nodes[room.nodeId];

  // Collect corridor entrance cells in/adjacent to hall so partitions never seal entrances
  const entranceProtected = new Set<number>(state.protectedCells);
  for (const hi of hallIndices) {
    const x = hi % GRID_SIZE;
    const y = (hi - x) / GRID_SIZE;
    for (const dir of ['N', 'S', 'E', 'W'] as Direction[]) {
      const nx = x + DIR_OFFSETS[dir].x;
      const ny = y + DIR_OFFSETS[dir].y;
      if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) continue;
      const nIdx = cellIndex(nx, ny);
      if (!hallSet.has(nIdx) && isWalkableCode(state.cells[nIdx])) {
        entranceProtected.add(hi);
      }
    }
  }

  // 1. Place 1x1 Pillars (CELL_PILLAR = 6): only inside hall stamps, >= 3 cells apart,
  // never on outer ring, center, or protected cells.
  const allPillarPositions: { x: number; y: number }[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (state.cells[cellIndex(x, y)] === CELL_PILLAR) {
        allPillarPositions.push({ x, y });
      }
    }
  }

  const isValidPillarSpot = (px: number, py: number): boolean => {
    const idx = cellIndex(px, py);
    if (!hallSet.has(idx) || outerRingSet.has(idx)) return false;
    if (roomNode && Math.abs(px - roomNode.x) <= 1 && Math.abs(py - roomNode.y) <= 1) return false;
    if (entranceProtected.has(idx) || isProtectedPlayerCell(px, py, playerCell)) return false;
    if (isNearPlayerForObstacle(px, py, playerCell)) return false;
    if (state.cells[idx] !== CELL_ROOM) return false;
    if (!canMutateCellWithoutViolatingSeen(state.cells, state.seenBits, px, py, CELL_PILLAR)) {
      return false;
    }
    for (const p of allPillarPositions) {
      if (Math.hypot(p.x - px, p.y - py) < 3) return false;
    }
    // Keep >= 1 free cell between a pillar and any existing partition (including overlapping rooms)
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = px + dx;
        const ny = py + dy;
        if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) continue;
        const pb = state.partitionBits[cellIndex(nx, ny)];
        if (pb === 0) continue;
        if (dx === 0 && dy === 0) return false;
        if (dx === 0 && dy === -1 && (pb & (WALL_S | WALL_W | WALL_E)) !== 0) return false;
        if (dx === 0 && dy === 1 && (pb & (WALL_N | WALL_W | WALL_E)) !== 0) return false;
        if (dy === 0 && dx === -1 && (pb & (WALL_E | WALL_N | WALL_S)) !== 0) return false;
        if (dy === 0 && dx === 1 && (pb & (WALL_W | WALL_N | WALL_S)) !== 0) return false;
        if (dx === -1 && dy === -1 && (pb & (WALL_S | WALL_E)) !== 0) return false;
        if (dx === 1 && dy === -1 && (pb & (WALL_S | WALL_W)) !== 0) return false;
        if (dx === -1 && dy === 1 && (pb & (WALL_N | WALL_E)) !== 0) return false;
        if (dx === 1 && dy === 1 && (pb & (WALL_N | WALL_W)) !== 0) return false;
      }
    }
    return true;
  };

  const tryPlacePillar = (px: number, py: number): boolean => {
    if (!isValidPillarSpot(px, py)) return false;
    const idx = cellIndex(px, py);

    const visitedBefore = computeWalkableReachableMask(state.cells, state.wallBits, _bfsVisited);
    const prevNodes = new Set(
      activeNodes
        .filter((n) => !n.sealed && visitedBefore[cellIndex(n.x, n.y)] === 1)
        .map((n) => n.id)
    );
    const mustStay = hallIndices.filter((hi) => visitedBefore[hi] === 1);
    const pocketBaseline = capturePocketBaseline(state);

    const prevC = state.wallBits[idx];
    const prevN = py > 0 ? state.wallBits[idx - GRID_SIZE] : 0;
    const prevS = py < GRID_SIZE - 1 ? state.wallBits[idx + GRID_SIZE] : 0;
    const prevW = px > 0 ? state.wallBits[idx - 1] : 0;
    const prevE = px < GRID_SIZE - 1 ? state.wallBits[idx + 1] : 0;

    state.cells[idx] = CELL_PILLAR;
    state.wallBits[idx] = 0;
    refreshDerivedWallBits(state.cells, state.wallBits, state.wallSideCounts, state.partitionBits);

    let ok = checkFloodFillPreservesAll(
      state.cells,
      state.wallBits,
      activeNodes,
      prevNodes,
      mustStay,
      new Set([idx])
    );
    if (ok && createsNewPocket(state, pocketBaseline)) {
      ok = false;
    }

    if (!ok) {
      state.cells[idx] = CELL_ROOM;
      state.wallBits[idx] = prevC;
      if (py > 0) state.wallBits[idx - GRID_SIZE] = prevN;
      if (py < GRID_SIZE - 1) state.wallBits[idx + GRID_SIZE] = prevS;
      if (px > 0) state.wallBits[idx - 1] = prevW;
      if (px < GRID_SIZE - 1) state.wallBits[idx + 1] = prevE;
      updateWallSideCounts(state.wallBits, state.wallSideCounts);
      return false;
    }

    allPillarPositions.push({ x: px, y: py });
    room.pillarCells.push({ x: px, y: py });
    state.pillarsCount += 1;
    dirtyCollector?.add(idx);
    return true;
  };

  const innerMinX = minX + 1;
  const innerMaxX = maxX - 1;
  const innerMinY = minY + 1;
  const innerMaxY = maxY - 1;

  if (innerMaxX >= innerMinX && innerMaxY >= innerMinY) {
    const pillarSpots: { x: number; y: number }[] = [
      { x: innerMinX + 1, y: innerMinY + 1 },
      { x: innerMaxX - 1, y: innerMinY + 1 },
      { x: innerMinX + 1, y: innerMaxY - 1 },
      { x: innerMaxX - 1, y: innerMaxY - 1 },
    ];
    for (const s of pillarSpots) {
      if (rng.next() < (room.kind === 'pillared_hall' ? 0.85 : 0.6)) {
        tryPlacePillar(s.x, s.y);
      }
    }

    const strideMin = Math.max(3, state.config.pillarSpacingMin);
    const strideMax = Math.max(strideMin, state.config.pillarSpacingMax);
    const stride = rng.nextInt(strideMin, strideMax);
    const gridCandidates: { x: number; y: number }[] = [];
    for (let py = innerMinY; py <= innerMaxY; py += stride) {
      for (let px = innerMinX; px <= innerMaxX; px += stride) {
        gridCandidates.push({ x: px, y: py });
      }
    }
    for (let i = gridCandidates.length - 1; i > 0; i--) {
      const j = rng.nextInt(0, i);
      [gridCandidates[i], gridCandidates[j]] = [gridCandidates[j], gridCandidates[i]];
    }

    const targetPillars =
      room.kind === 'pillared_hall'
        ? rng.nextInt(5, 10)
        : room.kind === 'l_hall'
          ? rng.nextInt(2, 5)
          : rng.nextInt(1, 4);

    let placedCount = 0;
    for (const gc of gridCandidates) {
      if (placedCount >= targetPillars) break;
      if (tryPlacePillar(gc.x, gc.y)) placedCount++;
    }
  }

  // 2. Place straight-line Partitions of 3..12 cell edges setting wallBits on both shared cells.
  // Maintain >= 1 free cell between any two partitions and between any partition and pillar.
  // Guard with flood-fill AND Tarjan pocket detection (findWalkablePockets); shorten down to 3 or discard if a new pocket appears.
  let targetPartitions = 0;
  if (room.kind === 'open_court') targetPartitions = rng.nextInt(5, 7);
  else if (room.kind === 'open_hall') targetPartitions = rng.nextInt(3, 6);
  else if (room.kind === 'pillared_hall') targetPartitions = rng.nextInt(2, 4);
  else if (room.kind === 'furnished_hall') targetPartitions = rng.nextInt(2, 3);
  else if (room.kind === 'l_hall') targetPartitions = rng.nextInt(2, 4);

  interface EdgePair {
    ax: number;
    ay: number;
    aBit: number;
    bx: number;
    by: number;
    bBit: number;
  }

  const hasPartitionBitMask = (cx: number, cy: number, mask: number): boolean => {
    if (cx < 0 || cx >= GRID_SIZE || cy < 0 || cy >= GRID_SIZE) return false;
    return (state.partitionBits[cellIndex(cx, cy)] & mask) !== 0;
  };

  const hasPillarAt = (cx: number, cy: number): boolean => {
    if (cx < 0 || cx >= GRID_SIZE || cy < 0 || cy >= GRID_SIZE) return false;
    return state.cells[cellIndex(cx, cy)] === CELL_PILLAR;
  };

  // Returns true if placing this edge would leave < 1 free cell to a pillar or another partition
  const violatesPartitionSeparation = (ax: number, ay: number, horiz: boolean): boolean => {
    if (horiz) {
      // Edge spans [ax, ax + 1] at horizontal line y = ay (between (ax, ay) and (ax, ay - 1))
      for (let dx = -1; dx <= 1; dx++) {
        if (hasPillarAt(ax + dx, ay) || hasPillarAt(ax + dx, ay - 1)) return true;
      }
      // Check existing partitions touching endpoints (ax, ay) or (ax + 1, ay)
      if (hasPartitionBitMask(ax, ay, WALL_N | WALL_E | WALL_W)) return true;
      if (hasPartitionBitMask(ax, ay - 1, WALL_S | WALL_E | WALL_W)) return true;
      if (hasPartitionBitMask(ax - 1, ay, WALL_N | WALL_E)) return true;
      if (hasPartitionBitMask(ax - 1, ay - 1, WALL_S | WALL_E)) return true;
      if (hasPartitionBitMask(ax + 1, ay, WALL_N | WALL_W)) return true;
      if (hasPartitionBitMask(ax + 1, ay - 1, WALL_S | WALL_W)) return true;
      return false;
    }

    // Vertical edge spans [ay, ay + 1] at vertical line x = ax (between (ax, ay) and (ax - 1, ay))
    for (let dy = -1; dy <= 1; dy++) {
      if (hasPillarAt(ax, ay + dy) || hasPillarAt(ax - 1, ay + dy)) return true;
    }
    // Check existing partitions touching endpoints (ax, ay) or (ax, ay + 1)
    if (hasPartitionBitMask(ax, ay, WALL_W | WALL_N | WALL_S)) return true;
    if (hasPartitionBitMask(ax - 1, ay, WALL_E | WALL_N | WALL_S)) return true;
    if (hasPartitionBitMask(ax, ay - 1, WALL_W | WALL_S)) return true;
    if (hasPartitionBitMask(ax - 1, ay - 1, WALL_E | WALL_S)) return true;
    if (hasPartitionBitMask(ax, ay + 1, WALL_W | WALL_N)) return true;
    if (hasPartitionBitMask(ax - 1, ay + 1, WALL_E | WALL_N)) return true;
    return false;
  };

  for (let p = 0; p < targetPartitions; p++) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const horiz = rng.next() < 0.5;
      const span = horiz ? innerMaxX - innerMinX + 1 : innerMaxY - innerMinY + 1;
      if (span < PARTITION_LEN_MIN) continue;

      const maxLen = Math.min(PARTITION_LEN_MAX, span);
      const len = rng.nextInt(PARTITION_LEN_MIN, maxLen);

      const startX = horiz
        ? rng.nextInt(innerMinX, Math.max(innerMinX, innerMaxX - len + 1))
        : rng.nextInt(innerMinX + 1, Math.max(innerMinX + 1, innerMaxX));
      const startY = horiz
        ? rng.nextInt(innerMinY + 1, Math.max(innerMinY + 1, innerMaxY))
        : rng.nextInt(innerMinY, Math.max(innerMinY, innerMaxY - len + 1));

      // Build candidate sequence of edges (3..len)
      const edgesSeq: EdgePair[] = [];
      for (let i = 0; i < len; i++) {
        const ax = horiz ? startX + i : startX;
        const ay = horiz ? startY : startY + i;
        const aBit = horiz ? WALL_N : WALL_W;
        const bx = horiz ? ax : ax - 1;
        const by = horiz ? ay - 1 : ay;
        const bBit = horiz ? WALL_S : WALL_E;

        const aIdx = cellIndex(ax, ay);
        const bIdx = cellIndex(bx, by);
        if (!hallSet.has(aIdx) || !hallSet.has(bIdx)) break;
        if (!isWalkableCode(state.cells[aIdx]) || !isWalkableCode(state.cells[bIdx])) break;
        if (entranceProtected.has(aIdx) || entranceProtected.has(bIdx)) break;
        if (isNearPlayerForObstacle(ax, ay, playerCell) || isNearPlayerForObstacle(bx, by, playerCell)) {
          break;
        }
        if ((state.wallBits[aIdx] & aBit) !== 0 || (state.wallBits[bIdx] & bBit) !== 0) break;
        if (violatesPartitionSeparation(ax, ay, horiz)) break;
        if (
          !canMutateWallBitWithoutViolatingSeen(state.seenBits, ax, ay, aBit) ||
          !canMutateWallBitWithoutViolatingSeen(state.seenBits, bx, by, bBit)
        ) {
          break;
        }
        edgesSeq.push({ ax, ay, aBit, bx, by, bBit });
      }

      if (edgesSeq.length < PARTITION_LEN_MIN) continue;

      const visitedBefore = computeWalkableReachableMask(state.cells, state.wallBits, _bfsVisited);
      const prevNodes = new Set(
        activeNodes
          .filter((n) => !n.sealed && visitedBefore[cellIndex(n.x, n.y)] === 1)
          .map((n) => n.id)
      );
      const mustStay = hallIndices.filter((hi) => visitedBefore[hi] === 1);

      const pocketBaseline = capturePocketBaseline(state);

      // Try full length; if it disconnects reachability or creates any new pocket, shorten down to PARTITION_LEN_MIN before discarding
      let committedLen = 0;
      for (let tryLen = edgesSeq.length; tryLen >= PARTITION_LEN_MIN; tryLen--) {
        for (let i = 0; i < tryLen; i++) {
          const e = edgesSeq[i];
          state.wallBits[cellIndex(e.ax, e.ay)] |= e.aBit;
          state.wallBits[cellIndex(e.bx, e.by)] |= e.bBit;
        }

        let ok = checkFloodFillPreservesAll(
          state.cells,
          state.wallBits,
          activeNodes,
          prevNodes,
          mustStay
        );

        if (ok && createsNewPocket(state, pocketBaseline)) {
          ok = false;
        }

        if (ok) {
          committedLen = tryLen;
          break;
        }

        // Revert bits before trying shorter length or removing piece
        for (let i = 0; i < tryLen; i++) {
          const e = edgesSeq[i];
          state.wallBits[cellIndex(e.ax, e.ay)] &= ~e.aBit;
          state.wallBits[cellIndex(e.bx, e.by)] &= ~e.bBit;
        }
      }

      if (committedLen >= PARTITION_LEN_MIN) {
        updateWallSideCounts(state.wallBits, state.wallSideCounts);
        for (let i = 0; i < committedLen; i++) {
          const e = edgesSeq[i];
          const aIdx = cellIndex(e.ax, e.ay);
          const bIdx = cellIndex(e.bx, e.by);
          state.partitionBits[aIdx] |= e.aBit;
          state.partitionBits[bIdx] |= e.bBit;
          dirtyCollector?.add(aIdx);
          dirtyCollector?.add(bIdx);
        }
        room.partitions.push({
          orientation: horiz ? 'H' : 'V',
          x: startX,
          y: startY,
          length: committedLen,
        });
        state.partitionsCount += 1;
        state.partitionEdgesCount += committedLen;
        break;
      }
    }
  }

  // 3. Place furniture (code 4)
  placeFurnitureInRoom(state, room, playerCell, dirtyCollector);
}

// -----------------------------------------------------------------
// PART 1: POCKET DETECTION (TARJAN) & LOOP PASS + RUNTIME DIG
// -----------------------------------------------------------------
export interface WalkablePocket {
  cutVertexIdx: number;
  rootChildIdx: number;
  cells: number[];
  cellSet: Set<number>;
}

export interface PocketMetrics {
  walkableCellsCount: number;
  pocketCellsCount: number;
  pocketCount: number;
  pocketSharePct: number;
}

/**
 * Finds all maximal walkable pockets using Tarjan articulation points on the walkable (cells + wallBits) graph.
 * A POCKET is a set of walkable cells cut off from start by a single cell, containing NO frontier leaf and NO exit.
 */
export function findWalkablePockets(state: GeneratedMapState): WalkablePocket[] {
  const startIdx = cellIndex(START_X, START_Y);
  if (!isWalkableCode(state.cells[startIdx])) return [];

  const goalSet = new Set<number>();
  for (const n of Object.values(state.nodes)) {
    if (n.sealed) continue;
    const isFrontierLeaf = n.type === 'leaf' && !n.isExpanded && !n.deadEnd && !n.sealed;
    if (isFrontierLeaf || n.id === state.exitNodeId || n.type === 'exit') {
      goalSet.add(cellIndex(n.x, n.y));
    }
  }
  for (let i = 0; i < GRID_CELL_COUNT; i++) {
    if (state.cells[i] === CELL_EXIT) goalSet.add(i);
  }

  const disc = new Int32Array(GRID_CELL_COUNT);
  const low = new Int32Array(GRID_CELL_COUNT);
  const parent = new Int32Array(GRID_CELL_COUNT).fill(-1);
  const tin = new Int32Array(GRID_CELL_COUNT);
  const tout = new Int32Array(GRID_CELL_COUNT);
  const subHasGoal = new Uint8Array(GRID_CELL_COUNT);
  const dfsOrder: number[] = [];

  const getWalkableNeighbors = (idx: number): number[] => {
    const out: number[] = [];
    const x = idx % GRID_SIZE;
    const y = (idx - x) / GRID_SIZE;
    const wb = state.wallBits[idx];
    if (y > 0 && (wb & WALL_N) === 0) {
      const nIdx = idx - GRID_SIZE;
      if ((state.wallBits[nIdx] & WALL_S) === 0 && isWalkableCode(state.cells[nIdx])) out.push(nIdx);
    }
    if (y < GRID_SIZE - 1 && (wb & WALL_S) === 0) {
      const nIdx = idx + GRID_SIZE;
      if ((state.wallBits[nIdx] & WALL_N) === 0 && isWalkableCode(state.cells[nIdx])) out.push(nIdx);
    }
    if (x > 0 && (wb & WALL_W) === 0) {
      const nIdx = idx - 1;
      if ((state.wallBits[nIdx] & WALL_E) === 0 && isWalkableCode(state.cells[nIdx])) out.push(nIdx);
    }
    if (x < GRID_SIZE - 1 && (wb & WALL_E) === 0) {
      const nIdx = idx + 1;
      if ((state.wallBits[nIdx] & WALL_W) === 0 && isWalkableCode(state.cells[nIdx])) out.push(nIdx);
    }
    return out;
  };

  interface Frame {
    u: number;
    neighbors: number[];
    edgePtr: number;
    pendingChild: number;
  }

  let timer = 0;
  let rootChildren = 0;
  const rawCandidates: { cutVertexIdx: number; rootChildIdx: number; tin: number; tout: number }[] = [];

  disc[startIdx] = low[startIdx] = ++timer;
  tin[startIdx] = dfsOrder.length;
  dfsOrder.push(startIdx);
  subHasGoal[startIdx] = goalSet.has(startIdx) ? 1 : 0;

  const stack: Frame[] = [
    {
      u: startIdx,
      neighbors: getWalkableNeighbors(startIdx),
      edgePtr: 0,
      pendingChild: -1,
    },
  ];

  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    const u = frame.u;

    if (frame.pendingChild !== -1) {
      const v = frame.pendingChild;
      frame.pendingChild = -1;
      low[u] = Math.min(low[u], low[v]);
      subHasGoal[u] |= subHasGoal[v];
      if (low[v] >= disc[u] && subHasGoal[v] === 0) {
        rawCandidates.push({
          cutVertexIdx: u,
          rootChildIdx: v,
          tin: tin[v],
          tout: tout[v],
        });
      }
    }

    if (frame.edgePtr < frame.neighbors.length) {
      const v = frame.neighbors[frame.edgePtr++];
      if (v === parent[u]) continue;
      if (disc[v] === 0) {
        parent[v] = u;
        if (u === startIdx) rootChildren++;
        frame.pendingChild = v;
        disc[v] = low[v] = ++timer;
        tin[v] = dfsOrder.length;
        dfsOrder.push(v);
        subHasGoal[v] = goalSet.has(v) ? 1 : 0;
        stack.push({
          u: v,
          neighbors: getWalkableNeighbors(v),
          edgePtr: 0,
          pendingChild: -1,
        });
      } else {
        low[u] = Math.min(low[u], disc[v]);
      }
    } else {
      tout[u] = dfsOrder.length;
      stack.pop();
    }
  }

  const validCandidates = rawCandidates.filter(
    (c) => c.cutVertexIdx !== startIdx || rootChildren > 1
  );

  // Filter to maximal disjoint Euler intervals (outermost pockets contain nested pockets)
  validCandidates.sort((a, b) => b.tout - b.tin - (a.tout - a.tin));
  const maximal: WalkablePocket[] = [];
  const coveredCellSet = new Set<number>();

  for (const cand of validCandidates) {
    if (coveredCellSet.has(cand.rootChildIdx)) continue;
    const cells = dfsOrder.slice(cand.tin, cand.tout);
    const cellSet = new Set<number>(cells);
    for (const cIdx of cells) coveredCellSet.add(cIdx);
    maximal.push({
      cutVertexIdx: cand.cutVertexIdx,
      rootChildIdx: cand.rootChildIdx,
      cells,
      cellSet,
    });
  }

  return maximal;
}

export function measurePocketMetrics(state: GeneratedMapState): PocketMetrics {
  const visited = computeWalkableReachableMask(state.cells, state.wallBits, _bfsVisited);
  let walkableCellsCount = 0;
  for (let i = 0; i < GRID_CELL_COUNT; i++) {
    if (visited[i] === 1 && isWalkableCode(state.cells[i])) {
      walkableCellsCount++;
    }
  }
  const pockets = findWalkablePockets(state);
  let pocketCellsCount = 0;
  for (const p of pockets) pocketCellsCount += p.cells.length;
  const pocketSharePct =
    walkableCellsCount > 0 ? (pocketCellsCount / walkableCellsCount) * 100 : 0;

  return {
    walkableCellsCount,
    pocketCellsCount,
    pocketCount: pockets.length,
    pocketSharePct,
  };
}

function getStepDirection(fromX: number, fromY: number, toX: number, toY: number): Direction {
  const dx = toX - fromX;
  const dy = toY - fromY;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'E' : 'W';
  }
  return dy >= 0 ? 'S' : 'N';
}

function carveDugPathWithWidth(
  state: GeneratedMapState,
  fullPathIndices: number[],
  respectSeen: boolean,
  dirtyCollector?: Set<number>
): boolean {
  const coreCarve = new Set<number>();
  const partnerCandidates = new Set<number>();

  for (let k = 1; k < fullPathIndices.length - 1; k++) {
    const prevIdx = fullPathIndices[k - 1];
    const curIdx = fullPathIndices[k];
    const nextIdx = fullPathIndices[k + 1];

    const cx = curIdx % GRID_SIZE;
    const cy = (curIdx - cx) / GRID_SIZE;
    const px = prevIdx % GRID_SIZE;
    const py = (prevIdx - px) / GRID_SIZE;
    const nx = nextIdx % GRID_SIZE;
    const ny = (nextIdx - nx) / GRID_SIZE;

    coreCarve.add(curIdx);

    const dir1 = getStepDirection(px, py, cx, cy);
    const dir2 = getStepDirection(cx, cy, nx, ny);

    for (const dir of dir1 === dir2 ? [dir1] : [dir1, dir2]) {
      for (const bc of getCorridorBandCells(cx, cy, dir)) {
        if (bc.x < 3 || bc.x >= GRID_SIZE - 3 || bc.y < 3 || bc.y >= GRID_SIZE - 3) continue;
        if (isStartArea(bc.x, bc.y)) continue;
        const bIdx = cellIndex(bc.x, bc.y);
        if (bIdx === curIdx || coreCarve.has(bIdx)) continue;
        if (state.cells[bIdx] !== CELL_WALL) continue;
        if (state.protectedCells.has(bIdx)) continue;
        if (
          respectSeen &&
          !canMutateCellWithoutViolatingSeen(state.cells, state.seenBits, bc.x, bc.y, CELL_CORRIDOR)
        ) {
          continue;
        }
        partnerCandidates.add(bIdx);
      }
    }
  }

  // Prune any non-core partner cell that would have < 2 walkable neighbors (avoids degree-1 staircase stubs)
  let changed = true;
  while (changed) {
    changed = false;
    for (const pIdx of Array.from(partnerCandidates)) {
      const px = pIdx % GRID_SIZE;
      const py = (pIdx - px) / GRID_SIZE;
      let walkDeg = 0;
      for (const dir of ['N', 'S', 'E', 'W'] as Direction[]) {
        const nx = px + DIR_OFFSETS[dir].x;
        const ny = py + DIR_OFFSETS[dir].y;
        if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) continue;
        const nIdx = cellIndex(nx, ny);
        if (
          coreCarve.has(nIdx) ||
          partnerCandidates.has(nIdx) ||
          isWalkableCode(state.cells[nIdx])
        ) {
          walkDeg++;
        }
      }
      if (walkDeg < 2) {
        partnerCandidates.delete(pIdx);
        changed = true;
      }
    }
  }

  let carvedCount = 0;
  const toCarve = new Set<number>([...coreCarve, ...partnerCandidates]);
  for (const idx of toCarve) {
    if (state.cells[idx] === CELL_WALL) {
      state.cells[idx] = CELL_CORRIDOR;
      state.cellGrid[Math.floor(idx / GRID_SIZE)][idx % GRID_SIZE] = CELL_CORRIDOR;
      state.protectedCells.add(idx);
      dirtyCollector?.add(idx);
      carvedCount++;
    }
  }

  if (carvedCount > 0) {
    refreshDerivedWallBits(state.cells, state.wallBits, state.wallSideCounts, state.partitionBits);
  }
  return carvedCount > 0;
}

function digLoopFromPocket(
  state: GeneratedMapState,
  pocket: WalkablePocket,
  inAnyPocket: Set<number>,
  respectSeen = false,
  dirtyCollector?: Set<number>
): boolean {
  interface BfsEntry {
    idx: number;
    wallSteps: number;
    parentEntry: number;
  }

  const entries: BfsEntry[] = [];
  const buckets: number[][] = [[], [], [], [], [], [], []];
  const bestSteps = new Int8Array(GRID_CELL_COUNT).fill(127);

  for (const pIdx of pocket.cells) {
    bestSteps[pIdx] = 0;
    const eIdx = entries.length;
    entries.push({ idx: pIdx, wallSteps: 0, parentEntry: -1 });
    buckets[0].push(eIdx);
  }

  let targetEntryIdx = -1;

  outer: for (let w = 0; w <= 6; w++) {
    const bucket = buckets[w];
    for (let bPtr = 0; bPtr < bucket.length; bPtr++) {
      const curEntryIdx = bucket[bPtr];
      const cur = entries[curEntryIdx];
      const idx = cur.idx;

      if (cur.wallSteps > bestSteps[idx]) continue;

      if (cur.wallSteps >= 1 && isWalkableCode(state.cells[idx]) && !inAnyPocket.has(idx)) {
        targetEntryIdx = curEntryIdx;
        break outer;
      }

      const x = idx % GRID_SIZE;
      const y = (idx - x) / GRID_SIZE;
      const wb = state.wallBits[idx];

      for (const dir of ['N', 'S', 'E', 'W'] as Direction[]) {
        const nx = x + DIR_OFFSETS[dir].x;
        const ny = y + DIR_OFFSETS[dir].y;
        if (nx < 3 || nx >= GRID_SIZE - 3 || ny < 3 || ny >= GRID_SIZE - 3) continue;

        const nIdx = cellIndex(nx, ny);
        const nCode = state.cells[nIdx];
        if (nCode === CELL_FURNITURE || nCode === CELL_PILLAR) continue;

        if (cur.wallSteps === 0) {
          if (isWalkableCode(nCode)) {
            if (!inAnyPocket.has(nIdx)) continue;
            if ((wb & DIR_WALL_BIT[dir]) !== 0 || (state.wallBits[nIdx] & OPP_WALL_BIT[dir]) !== 0) {
              continue;
            }
            if (bestSteps[nIdx] <= 0) continue;
            bestSteps[nIdx] = 0;
            const eIdx = entries.length;
            entries.push({ idx: nIdx, wallSteps: 0, parentEntry: curEntryIdx });
            buckets[0].push(eIdx);
          } else if (nCode === CELL_WALL) {
            if (isStartArea(nx, ny) || state.protectedCells.has(nIdx)) continue;
            if (
              respectSeen &&
              !canMutateCellWithoutViolatingSeen(state.cells, state.seenBits, nx, ny, CELL_CORRIDOR)
            ) {
              continue;
            }
            if (bestSteps[nIdx] <= 1) continue;
            bestSteps[nIdx] = 1;
            const eIdx = entries.length;
            entries.push({ idx: nIdx, wallSteps: 1, parentEntry: curEntryIdx });
            buckets[1].push(eIdx);
          }
        } else {
          if (isWalkableCode(nCode)) {
            if (inAnyPocket.has(nIdx)) continue;
            if (bestSteps[nIdx] <= cur.wallSteps) continue;
            bestSteps[nIdx] = cur.wallSteps;
            const eIdx = entries.length;
            entries.push({ idx: nIdx, wallSteps: cur.wallSteps, parentEntry: curEntryIdx });
            buckets[cur.wallSteps].push(eIdx);
          } else if (nCode === CELL_WALL && cur.wallSteps < 6) {
            if (isStartArea(nx, ny) || state.protectedCells.has(nIdx)) continue;
            if (
              respectSeen &&
              !canMutateCellWithoutViolatingSeen(state.cells, state.seenBits, nx, ny, CELL_CORRIDOR)
            ) {
              continue;
            }
            const nextW = cur.wallSteps + 1;
            if (bestSteps[nIdx] <= nextW) continue;
            bestSteps[nIdx] = nextW;
            const eIdx = entries.length;
            entries.push({ idx: nIdx, wallSteps: nextW, parentEntry: curEntryIdx });
            buckets[nextW].push(eIdx);
          }
        }
      }
    }
  }

  if (targetEntryIdx === -1) return false;

  const fullPath: number[] = [];
  let ptr = targetEntryIdx;
  while (ptr !== -1) {
    fullPath.push(entries[ptr].idx);
    ptr = entries[ptr].parentEntry;
  }
  fullPath.reverse();

  let startSlice = 0;
  for (let i = 0; i < fullPath.length; i++) {
    if (state.cells[fullPath[i]] === CELL_WALL) {
      startSlice = Math.max(0, i - 1);
      break;
    }
  }
  const tunnelPath = fullPath.slice(startSlice);
  return carveDugPathWithWidth(state, tunnelPath, respectSeen, dirtyCollector);
}

function runLoopPass(
  state: GeneratedMapState,
  rng: SeededRandom,
  maxRounds = 40,
  respectSeen = false
): number {
  let totalDigs = 0;

  for (let round = 0; round < maxRounds; round++) {
    let pockets = findWalkablePockets(state);
    if (pockets.length === 0) break;

    let idx = 0;
    let guard = 0;
    while (idx < pockets.length && guard < 64) {
      guard++;
      const pocket = pockets[idx];
      if (rng.next() < 0.6) {
        const inAnyPocket = new Set<number>();
        for (const p of pockets) {
          for (const cIdx of p.cells) inAnyPocket.add(cIdx);
        }
        const dug = digLoopFromPocket(state, pocket, inAnyPocket, respectSeen);
        if (dug) {
          totalDigs++;
          pockets = findWalkablePockets(state);
          idx = 0;
          continue;
        }
      }
      idx++;
    }
  }

  return totalDigs;
}

/**
 * Part 1 Rule 3: Runtime fallback when a frontier leaf cannot sprout any corridor.
 * Dig through up to 6 code-0 non-protected cells (respecting seenBits) to an existing walkable cell
 * outside the leaf's local <= 7 walk-step neighborhood.
 */
function digLoopFromLeaf(
  state: GeneratedMapState,
  leafNode: GraphNode,
  dirtyCollector?: Set<number>
): boolean {
  const leafIdx = cellIndex(leafNode.x, leafNode.y);
  if (!isWalkableCode(state.cells[leafIdx])) return false;

  const localDist = new Int16Array(GRID_CELL_COUNT).fill(-1);
  const localQ: number[] = [leafIdx];
  localDist[leafIdx] = 0;
  let lHead = 0;

  while (lHead < localQ.length) {
    const u = localQ[lHead++];
    const d = localDist[u];
    if (d >= 7) continue;
    const ux = u % GRID_SIZE;
    const uy = (u - ux) / GRID_SIZE;
    const wb = state.wallBits[u];

    if (uy > 0 && (wb & WALL_N) === 0) {
      const v = u - GRID_SIZE;
      if (localDist[v] === -1 && (state.wallBits[v] & WALL_S) === 0 && isWalkableCode(state.cells[v])) {
        localDist[v] = d + 1;
        localQ.push(v);
      }
    }
    if (uy < GRID_SIZE - 1 && (wb & WALL_S) === 0) {
      const v = u + GRID_SIZE;
      if (localDist[v] === -1 && (state.wallBits[v] & WALL_N) === 0 && isWalkableCode(state.cells[v])) {
        localDist[v] = d + 1;
        localQ.push(v);
      }
    }
    if (ux > 0 && (wb & WALL_W) === 0) {
      const v = u - 1;
      if (localDist[v] === -1 && (state.wallBits[v] & WALL_E) === 0 && isWalkableCode(state.cells[v])) {
        localDist[v] = d + 1;
        localQ.push(v);
      }
    }
    if (ux < GRID_SIZE - 1 && (wb & WALL_E) === 0) {
      const v = u + 1;
      if (localDist[v] === -1 && (state.wallBits[v] & WALL_W) === 0 && isWalkableCode(state.cells[v])) {
        localDist[v] = d + 1;
        localQ.push(v);
      }
    }
  }

  interface BfsEntry {
    idx: number;
    wallSteps: number;
    parentEntry: number;
  }

  const entries: BfsEntry[] = [];
  const buckets: number[][] = [[], [], [], [], [], [], []];
  const bestSteps = new Int8Array(GRID_CELL_COUNT).fill(127);

  for (const lIdx of localQ) {
    if (localDist[lIdx] <= 2) {
      bestSteps[lIdx] = 0;
      const eIdx = entries.length;
      entries.push({ idx: lIdx, wallSteps: 0, parentEntry: -1 });
      buckets[0].push(eIdx);
    }
  }

  let targetEntryIdx = -1;

  outer: for (let w = 0; w <= 6; w++) {
    const bucket = buckets[w];
    for (let bPtr = 0; bPtr < bucket.length; bPtr++) {
      const curEntryIdx = bucket[bPtr];
      const cur = entries[curEntryIdx];
      const idx = cur.idx;

      if (cur.wallSteps > bestSteps[idx]) continue;

      if (cur.wallSteps >= 1 && isWalkableCode(state.cells[idx]) && localDist[idx] === -1) {
        targetEntryIdx = curEntryIdx;
        break outer;
      }

      const x = idx % GRID_SIZE;
      const y = (idx - x) / GRID_SIZE;

      for (const dir of ['N', 'S', 'E', 'W'] as Direction[]) {
        const nx = x + DIR_OFFSETS[dir].x;
        const ny = y + DIR_OFFSETS[dir].y;
        if (nx < 3 || nx >= GRID_SIZE - 3 || ny < 3 || ny >= GRID_SIZE - 3) continue;

        const nIdx = cellIndex(nx, ny);
        const nCode = state.cells[nIdx];
        if (nCode === CELL_FURNITURE || nCode === CELL_PILLAR) continue;

        if (cur.wallSteps === 0) {
          if (nCode === CELL_WALL) {
            if (isStartArea(nx, ny) || state.protectedCells.has(nIdx)) continue;
            if (!canMutateCellWithoutViolatingSeen(state.cells, state.seenBits, nx, ny, CELL_CORRIDOR)) {
              continue;
            }
            if (bestSteps[nIdx] <= 1) continue;
            bestSteps[nIdx] = 1;
            const eIdx = entries.length;
            entries.push({ idx: nIdx, wallSteps: 1, parentEntry: curEntryIdx });
            buckets[1].push(eIdx);
          }
        } else {
          if (isWalkableCode(nCode)) {
            if (localDist[nIdx] !== -1) continue;
            if (bestSteps[nIdx] <= cur.wallSteps) continue;
            bestSteps[nIdx] = cur.wallSteps;
            const eIdx = entries.length;
            entries.push({ idx: nIdx, wallSteps: cur.wallSteps, parentEntry: curEntryIdx });
            buckets[cur.wallSteps].push(eIdx);
          } else if (nCode === CELL_WALL && cur.wallSteps < 6) {
            if (isStartArea(nx, ny) || state.protectedCells.has(nIdx)) continue;
            if (!canMutateCellWithoutViolatingSeen(state.cells, state.seenBits, nx, ny, CELL_CORRIDOR)) {
              continue;
            }
            const nextW = cur.wallSteps + 1;
            if (bestSteps[nIdx] <= nextW) continue;
            bestSteps[nIdx] = nextW;
            const eIdx = entries.length;
            entries.push({ idx: nIdx, wallSteps: nextW, parentEntry: curEntryIdx });
            buckets[nextW].push(eIdx);
          }
        }
      }
    }
  }

  if (targetEntryIdx === -1) return false;

  const fullPath: number[] = [];
  let ptr = targetEntryIdx;
  while (ptr !== -1) {
    fullPath.push(entries[ptr].idx);
    ptr = entries[ptr].parentEntry;
  }
  fullPath.reverse();
  return carveDugPathWithWidth(state, fullPath, true, dirtyCollector);
}

// -----------------------------------------------------------------
// RULE 5: FRONTIER LEAF LIST + SYNC (<= 28) / BACKGROUND (<= 40) EXPANSION
// -----------------------------------------------------------------
export function rebuildFrontierLeaves(
  state: GeneratedMapState,
  playerCellX: number,
  playerCellY: number
): string[] {
  const key = `${playerCellX},${playerCellY}`;
  state.frontierPlayerCellKey = key;

  const list = Object.values(state.nodes)
    .filter((n) => n.type === 'leaf' && !n.isExpanded && !n.sealed && !n.deadEnd)
    .map((n) => ({
      id: n.id,
      dist: Math.hypot(n.x - playerCellX, n.y - playerCellY),
    }))
    .sort((a, b) => a.dist - b.dist)
    .map((entry) => entry.id);

  state.frontierLeafIds = list;
  return list;
}

export interface FrontierStepSummary {
  syncExpanded: number;
  backgroundExpanded: number;
  newEdges: GraphEdge[];
  newNodes: GraphNode[];
  newRooms: RoomStructure[];
  dirtyCells: { x: number; y: number }[];
  failedReasons: string[];
  worldDirty: boolean;
}

/**
 * Maintains the frontier leaf list (rebuilds only when entering a new cell) and:
 * - Synchronously expands all frontier leaves within EXPAND_NOW (28) in a loop until none remain.
 * - Background-expands at most 1 frontier leaf in (28, GROW_RADIUS (40)] per frame.
 * - Marks blocked leaves deadEnd = true only after loop dig fallback also fails, emitting non-silent failedReasons.
 */
export function stepFrontierExpansion(
  state: GeneratedMapState,
  playerX: number,
  playerY: number
): FrontierStepSummary {
  const pcx = Math.floor(playerX);
  const pcy = Math.floor(playerY);
  const cellKey = `${pcx},${pcy}`;

  if (state.frontierPlayerCellKey !== cellKey) {
    rebuildFrontierLeaves(state, pcx, pcy);
  }

  const summary: FrontierStepSummary = {
    syncExpanded: 0,
    backgroundExpanded: 0,
    newEdges: [],
    newNodes: [],
    newRooms: [],
    dirtyCells: [],
    failedReasons: [],
    worldDirty: false,
  };
  const dirtyIdxSet = new Set<number>();

  // 1. Synchronously expand ALL frontier leaves within EXPAND_NOW (28) until none remain
  let guard = 0;
  while (guard < 64) {
    guard++;
    let foundNearId: string | null = null;
    for (const id of state.frontierLeafIds) {
      const n = state.nodes[id];
      if (!n || n.type !== 'leaf' || n.isExpanded || n.sealed || n.deadEnd) continue;
      if (Math.hypot(n.x - playerX, n.y - playerY) <= EXPAND_NOW) {
        foundNearId = id;
        break;
      }
    }
    if (!foundNearId) break;

    const res = expandLeafNodeAtRuntime(state, foundNearId, { x: pcx, y: pcy });
    if (res.expandedNodesCount > 0 || res.worldDirty) {
      summary.syncExpanded += res.expandedNodesCount;
      summary.newEdges.push(...res.newEdges);
      summary.newNodes.push(...res.newNodes);
      summary.newRooms.push(...res.newRooms);
      for (const c of res.dirtyCells) dirtyIdxSet.add(cellIndex(c.x, c.y));
      summary.worldDirty = true;
    }
    if (res.failedReason) {
      summary.failedReasons.push(res.failedReason);
    }
    rebuildFrontierLeaves(state, pcx, pcy);
  }

  // 2. Background-expand at most 1 frontier leaf in (EXPAND_NOW, GROW_RADIUS] per frame
  for (const id of state.frontierLeafIds) {
    const n = state.nodes[id];
    if (!n || n.type !== 'leaf' || n.isExpanded || n.sealed || n.deadEnd) continue;
    const d = Math.hypot(n.x - playerX, n.y - playerY);
    if (d > EXPAND_NOW && d <= GROW_RADIUS) {
      const res = expandLeafNodeAtRuntime(state, id, { x: pcx, y: pcy });
      if (res.expandedNodesCount > 0 || res.worldDirty) {
        summary.backgroundExpanded += res.expandedNodesCount;
        summary.newEdges.push(...res.newEdges);
        summary.newNodes.push(...res.newNodes);
        summary.newRooms.push(...res.newRooms);
        for (const c of res.dirtyCells) dirtyIdxSet.add(cellIndex(c.x, c.y));
        summary.worldDirty = true;
      }
      if (res.failedReason) {
        summary.failedReasons.push(res.failedReason);
      }
      rebuildFrontierLeaves(state, pcx, pcy);
      break;
    }
  }

  summary.dirtyCells = Array.from(dirtyIdxSet).map((idx) => ({
    x: idx % GRID_SIZE,
    y: Math.floor(idx / GRID_SIZE),
  }));
  return summary;
}

// -----------------------------------------------------------------
// PUBLIC INITIAL GENERATION & INCREMENTAL RUNTIME EXPANSION
// -----------------------------------------------------------------
export function generateProceduralMap(config: GeneratorConfig): GeneratedMapState {
  const resolvedConfig = {
    seed: config.seed,
    maxNodes: config.maxNodes ?? 70,
    minCorridorLength: config.minCorridorLength ?? 5,
    maxCorridorLength: config.maxCorridorLength ?? 11,
    maxBranchesPerNode: Math.max(1, config.maxBranchesPerNode ?? 2),
    hallFrequency: Math.max(1, config.hallFrequency ?? 6),
    pillarSpacingMin: Math.max(3, config.pillarSpacingMin ?? 3),
    pillarSpacingMax: Math.max(
      Math.max(3, config.pillarSpacingMin ?? 3),
      config.pillarSpacingMax ?? 5
    ),
    templates: config.templates ?? STRUCTURE_TEMPLATES,
  };

  const cellGrid: number[][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    cellGrid.push(Array(GRID_SIZE).fill(CELL_WALL));
  }

  const state: GeneratedMapState = {
    cells: new Uint8Array(GRID_CELL_COUNT),
    wallBits: new Uint8Array(GRID_CELL_COUNT),
    partitionBits: new Uint8Array(GRID_CELL_COUNT),
    wallSideCounts: new Uint8Array(GRID_CELL_COUNT),
    seenBits: new Uint8Array(GRID_CELL_COUNT),
    cellGrid,
    protectedCells: new Set<number>(),
    nodes: {},
    edges: {},
    rooms: {},
    frontierLeafIds: [],
    frontierPlayerCellKey: '',
    exitNodeId: null,
    lastPlacedTemplateType: '',
    roomsPlacedCount: 0,
    repairedCellsCount: 0,
    partitionsCount: 0,
    partitionEdgesCount: 0,
    pillarsCount: 0,
    config: resolvedConfig,
    telemetry: {
      totalNodes: 0,
      totalEdges: 0,
      totalRooms: 0,
      openHallsCount: 0,
      bigFurnishedRoomsCount: 0,
      pillarsCount: 0,
      partitionsCount: 0,
      partitionEdgesCount: 0,
      crossingCorridorsCount: 0,
      deadEndNodesCount: 0,
      sealedNodesCount: 0,
      repairedCellsCount: 0,
      pocketCellsCount: 0,
      pocketSharePct: 0,
      exitReachable: false,
      allNodesReachable: true,
    },
  };

  for (let r = START_Y - START_HALF; r <= START_Y + START_HALF; r++) {
    for (let c = START_X - START_HALF; c <= START_X + START_HALF; c++) {
      state.cellGrid[r][c] = CELL_START_NODE;
    }
  }

  state.nodes['start'] = {
    id: 'start',
    x: START_X,
    y: START_Y,
    type: 'start',
    depth: 0,
    structureType: 'SALA SÍSMICA DE ENTRADA',
    roomSize: { w: 5, h: 5 },
    isExpanded: true,
    connectedEdges: [],
  };

  // Phase 1: Topological graph & stamps
  const rng = new SeededRandom(resolvedConfig.seed);
  const queue: string[] = ['start'];
  let spawnedCount = 0;

  while (queue.length > 0 && spawnedCount < resolvedConfig.maxNodes) {
    const currentNodeId = queue.shift()!;
    const currentNode = state.nodes[currentNodeId];
    if (!currentNode || currentNode.sealed) continue;

    const branchesToTry =
      currentNodeId === 'start'
        ? rng.nextInt(3, 4)
        : rng.nextInt(1, resolvedConfig.maxBranchesPerNode);

    let localSprouted = 0;
    for (let i = 0; i < branchesToTry; i++) {
      const resultNodeId = sproutBranchFromNode(state, currentNodeId, rng);
      if (resultNodeId) {
        localSprouted++;
        spawnedCount++;
        queue.push(resultNodeId);

        if (spawnedCount % 5 === 0) {
          const room = placeStructureStampInCellPhase(state, resultNodeId, rng);
          if (room) {
            const exitRes = attachRoomExit(state, resultNodeId, rng, queue);
            if (exitRes) spawnedCount++;
          }
        }
      }
    }

    if (
      localSprouted === 0 &&
      currentNode.type === 'leaf' &&
      !canNodeSproutAny(
        state.cellGrid,
        state.nodes,
        currentNodeId,
        resolvedConfig.minCorridorLength,
        resolvedConfig.maxCorridorLength
      )
    ) {
      currentNode.deadEnd = true;
    }
  }

  const leafNodes = Object.values(state.nodes).filter(
    (n) => !n.sealed && n.type === 'leaf' && n.id !== 'start'
  );
  leafNodes.forEach((leaf, idx) => {
    if (idx % 2 === 0) {
      const room = placeStructureStampInCellPhase(state, leaf.id, rng);
      if (room) {
        attachRoomExit(state, leaf.id, rng);
      }
    }
  });

  enforceReachabilityAndRepair(state);

  const reachableAfterStamps = computeReachableFromStart(state.cellGrid);
  const reachableLeaves = Object.values(state.nodes).filter(
    (n) =>
      !n.sealed &&
      n.type === 'leaf' &&
      n.id !== 'start' &&
      reachableAfterStamps.has(`${n.x},${n.y}`)
  );
  const fallbackNodes = Object.values(state.nodes).filter(
    (n) =>
      !n.sealed &&
      n.id !== 'start' &&
      reachableAfterStamps.has(`${n.x},${n.y}`) &&
      state.cellGrid[n.y]?.[n.x] !== CELL_FURNITURE &&
      state.cellGrid[n.y]?.[n.x] !== CELL_PILLAR
  );
  const exitCandidates = reachableLeaves.length > 0 ? reachableLeaves : fallbackNodes;
  exitCandidates.sort((a, b) => b.depth - a.depth);

  const destinationNode = exitCandidates[0];
  if (destinationNode) {
    destinationNode.type = 'exit';
    destinationNode.deadEnd = false;
    destinationNode.structureType = 'PORTAL SÍSMICO DE EXTRACCIÓN';
    state.cellGrid[destinationNode.y][destinationNode.x] = CELL_EXIT;
    state.exitNodeId = destinationNode.id;
  }

  for (const node of Object.values(state.nodes)) {
    if (node.sealed || node.type !== 'leaf') continue;
    if (
      !canNodeSproutAny(
        state.cellGrid,
        state.nodes,
        node.id,
        resolvedConfig.minCorridorLength,
        resolvedConfig.maxCorridorLength
      )
    ) {
      node.deadEnd = true;
    }
  }

  enforceReachabilityAndRepair(state);

  // Phase 2: Rasterize 100x100 typed arrays (cells + derived wallBits) & build protectedCells
  rasterizeGraphAndStampsToCells(state);
  state.protectedCells = computeProtectedCells(state.nodes, state.edges, state.exitNodeId);
  enforceFinalCellsReachability(state);

  // Phase 3: Rule 4 Pillars (6), wallBits Partitions (3..12 edges), and Furniture (4)
  const obstacleRng = new SeededRandom((resolvedConfig.seed ^ 0x9e3779b9) >>> 0);
  for (const room of Object.values(state.rooms)) {
    const node = state.nodes[room.nodeId];
    if (!node || node.sealed) continue;

    if (BIG_HALL_KINDS.includes(room.kind)) {
      placeRule4PillarsAndPartitions(state, room, obstacleRng);
    } else {
      placeFurnitureInRoom(state, room);
    }
  }

  enforceFinalCellsReachability(state);
  rebuildFrontierLeaves(state, START_X, START_Y);

  // Phase 4: Loop pass (up to 40 rounds) to eliminate dead-end pockets via Tarjan articulation points
  const loopRng = new SeededRandom((resolvedConfig.seed ^ 0x517cc1b7) >>> 0);
  runLoopPass(state, loopRng, 40, false);

  enforceFinalCellsReachability(state);
  syncCellGridFromCells(state);
  rebuildFrontierLeaves(state, START_X, START_Y);
  state.telemetry = computeTelemetry(state);
  return state;
}

export function expandLeafNodeAtRuntime(
  state: GeneratedMapState,
  nodeId: string,
  playerCell: { x: number; y: number }
): RuntimeExpansionResult {
  const node = state.nodes[nodeId];
  const empty: RuntimeExpansionResult = {
    expandedNodesCount: 0,
    newEdges: [],
    newNodes: [],
    newRooms: [],
    dirtyCells: [],
    worldDirty: false,
  };
  if (!node || node.type !== 'leaf' || node.isExpanded || node.sealed || node.deadEnd) {
    return empty;
  }

  const expansionRng = new SeededRandom(
    state.config.seed + node.x * 23 + node.y * 59
  );
  const numBranches = expansionRng.nextInt(1, state.config.maxBranchesPerNode);

  const newEdges: GraphEdge[] = [];
  const newNodes: GraphNode[] = [];
  const newRooms: RoomStructure[] = [];
  const dirtyIdxSet = new Set<number>();
  let expandedNodesCount = 0;

  for (let i = 0; i < numBranches; i++) {
    const resNodeId = sproutBranchFromNode(state, node.id, expansionRng, playerCell, true);
    if (resNodeId) {
      expandedNodesCount++;
      const resNode = state.nodes[resNodeId];
      if (resNode) newNodes.push(resNode);
      const edge = Object.values(state.edges).find(
        (e) => e.toNodeId === resNodeId && e.fromNodeId === node.id
      );
      if (edge) newEdges.push(edge);

      if (expansionRng.next() < 0.35) {
        const roomAttached = placeStructureStampInCellPhase(
          state,
          resNodeId,
          expansionRng,
          playerCell,
          true
        );
        if (roomAttached) {
          newRooms.push(roomAttached);
          const exitRes = attachRoomExit(
            state,
            resNodeId,
            expansionRng,
            undefined,
            playerCell,
            true
          );
          if (exitRes) {
            newNodes.push(exitRes.node);
            newEdges.push(exitRes.edge);
            expandedNodesCount++;
          }
        }
      }
    }
  }

  node.isExpanded = true;

  if (expandedNodesCount === 0) {
    // Part 1 Rule 3: Runtime fallback — try digging a <= 6-cell loop before marking deadEnd
    const dugLoop = digLoopFromLeaf(state, node, dirtyIdxSet);
    if (dugLoop) {
      enforceFinalCellsReachability(state, playerCell, dirtyIdxSet);
      syncCellGridFromCells(state);
      state.telemetry = computeTelemetry(state);
      const dirtyCells = Array.from(dirtyIdxSet).map((idx) => ({
        x: idx % GRID_SIZE,
        y: Math.floor(idx / GRID_SIZE),
      }));
      return {
        expandedNodesCount: 0,
        newEdges: [],
        newNodes: [],
        newRooms: [],
        dirtyCells,
        worldDirty: dirtyCells.length > 0,
      };
    }

    if (node.type === 'leaf') {
      node.deadEnd = true;
    }
    state.telemetry = computeTelemetry(state);
    return {
      expandedNodesCount: 0,
      newEdges: [],
      newNodes: [],
      newRooms: [],
      dirtyCells: [],
      failedReason: `Hoja frontera (${node.x}, ${node.y}) bloqueada: sin pasajes ni bucles válidos para expandir.`,
      worldDirty: false,
    };
  }

  // Paint newly grown edges (with CORRIDOR_WIDTH = 2 band), nodes, and rooms into cells (respecting seenBits!)
  for (const edge of newEdges) {
    for (const c of edge.cells) {
      for (const bc of getCorridorBandCells(c.x, c.y, edge.direction)) {
        const idx = cellIndex(bc.x, bc.y);
        state.protectedCells.add(idx);
        if (
          !isStartArea(bc.x, bc.y) &&
          state.cells[idx] === CELL_WALL &&
          canMutateCellWithoutViolatingSeen(state.cells, state.seenBits, bc.x, bc.y, CELL_CORRIDOR)
        ) {
          state.cells[idx] = CELL_CORRIDOR;
          dirtyIdxSet.add(idx);
        }
      }
    }
  }

  for (const nn of newNodes) {
    const idx = cellIndex(nn.x, nn.y);
    state.protectedCells.add(idx);
    if (
      !isStartArea(nn.x, nn.y) &&
      state.cells[idx] !== CELL_FURNITURE &&
      state.cells[idx] !== CELL_PILLAR &&
      state.cells[idx] !== CELL_EXIT &&
      canMutateCellWithoutViolatingSeen(state.cells, state.seenBits, nn.x, nn.y, CELL_START_NODE)
    ) {
      state.cells[idx] = CELL_START_NODE;
      dirtyIdxSet.add(idx);
    }
  }

  for (const nr of newRooms) {
    const rNode = state.nodes[nr.nodeId];
    for (const c of nr.footprintCells) {
      if (isStartArea(c.x, c.y)) continue;
      const idx = cellIndex(c.x, c.y);
      const cur = state.cells[idx];
      if (cur === CELL_EXIT || cur === CELL_FURNITURE || cur === CELL_PILLAR) continue;
      if (
        cur !== CELL_ROOM &&
        canMutateCellWithoutViolatingSeen(state.cells, state.seenBits, c.x, c.y, CELL_ROOM)
      ) {
        state.cells[idx] = CELL_ROOM;
        dirtyIdxSet.add(idx);
      }
    }
    if (rNode && !isStartArea(rNode.x, rNode.y)) {
      const idx = cellIndex(rNode.x, rNode.y);
      state.protectedCells.add(idx);
      if (
        state.cells[idx] !== CELL_FURNITURE &&
        state.cells[idx] !== CELL_PILLAR &&
        state.cells[idx] !== CELL_EXIT &&
        canMutateCellWithoutViolatingSeen(state.cells, state.seenBits, rNode.x, rNode.y, CELL_START_NODE)
      ) {
        state.cells[idx] = CELL_START_NODE;
        dirtyIdxSet.add(idx);
      }
    }
  }

  refreshDerivedWallBits(state.cells, state.wallBits, state.wallSideCounts, state.partitionBits);

  for (const nr of newRooms) {
    const roomObsRng = new SeededRandom(
      (state.config.seed ^ (nr.x * 73856093) ^ (nr.y * 19349663)) >>> 0
    );
    if (BIG_HALL_KINDS.includes(nr.kind)) {
      placeRule4PillarsAndPartitions(state, nr, roomObsRng, playerCell, dirtyIdxSet);
    } else {
      placeFurnitureInRoom(state, nr, playerCell, dirtyIdxSet);
    }
  }

  enforceFinalCellsReachability(state, playerCell, dirtyIdxSet);
  syncCellGridFromCells(state);
  state.telemetry = computeTelemetry(state);

  const dirtyCells = Array.from(dirtyIdxSet).map((idx) => ({
    x: idx % GRID_SIZE,
    y: Math.floor(idx / GRID_SIZE),
  }));

  return {
    expandedNodesCount,
    newEdges,
    newNodes,
    newRooms,
    dirtyCells,
    worldDirty: dirtyCells.length > 0,
  };
}

export function computeTelemetry(state: GeneratedMapState): GeneratorTelemetry {
  const visited = computeWalkableReachableMask(state.cells, state.wallBits, _bfsVisited);
  const nodes = Object.values(state.nodes);
  const edges = Object.values(state.edges);
  const rooms = Object.values(state.rooms);

  let pillarsCount = 0;
  for (let i = 0; i < GRID_CELL_COUNT; i++) {
    if (state.cells[i] === CELL_PILLAR) pillarsCount++;
  }

  const crossingCorridorsCount = edges.filter((e) => e.crossesExisting).length;
  const openHallsCount = rooms.filter(
    (r) =>
      r.kind === 'open_hall' ||
      r.kind === 'pillared_hall' ||
      r.kind === 'open_court' ||
      r.kind === 'l_hall'
  ).length;
  const bigFurnishedRoomsCount = rooms.filter((r) => r.kind === 'furnished_hall').length;
  const deadEndNodesCount = nodes.filter((n) => n.deadEnd).length;
  const sealedNodesCount = nodes.filter((n) => n.sealed).length;
  const activeNodes = nodes.filter((n) => !n.sealed);
  const allNodesReachable = activeNodes.every(
    (n) => visited[cellIndex(n.x, n.y)] === 1
  );
  const exitNode = state.exitNodeId ? state.nodes[state.exitNodeId] : null;
  const exitReachable = exitNode ? visited[cellIndex(exitNode.x, exitNode.y)] === 1 : false;
  const pocketMetrics = measurePocketMetrics(state);

  return {
    totalNodes: nodes.length,
    totalEdges: edges.length,
    totalRooms: rooms.length,
    openHallsCount,
    bigFurnishedRoomsCount,
    pillarsCount,
    partitionsCount: state.partitionsCount,
    partitionEdgesCount: state.partitionEdgesCount,
    crossingCorridorsCount,
    deadEndNodesCount,
    sealedNodesCount,
    repairedCellsCount: state.repairedCellsCount,
    pocketCellsCount: pocketMetrics.pocketCellsCount,
    pocketSharePct: pocketMetrics.pocketSharePct,
    exitReachable,
    allNodesReachable,
  };
}
