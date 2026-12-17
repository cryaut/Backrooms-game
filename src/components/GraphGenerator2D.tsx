import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Network, Sliders, RefreshCw, Eye, EyeOff, Minimize2, Maximize2,
  ShieldCheck, Skull, Compass, Move, Search, Menu, X, Crosshair,
  Database, ArrowLeft, BookOpen, Dices
} from 'lucide-react';
import {
  CELL_EXIT,
  CELL_FURNITURE,
  CELL_PILLAR,
  CELL_ROOM,
  CELL_START_NODE,
  CELL_CORRIDOR,
  CELL_WALL,
  EXPAND_NOW,
  GRID_CELL_COUNT,
  GRID_SIZE,
  GROW_RADIUS,
  PLAYER_RADIUS,
  RAY_RANGE,
  SEEN_CELL,
  SEEN_E,
  SEEN_N,
  SEEN_S,
  SEEN_W,
  START_X,
  START_Y,
  WALL_E,
  WALL_N,
  WALL_S,
  WALL_T,
  WALL_W,
  GeneratedMapState,
  GeneratorTelemetry,
  GraphEdge,
  GraphNode,
  RoomStructure,
  cellIndex,
  generateProceduralMap,
  isWalkableCode,
  resolveCircleWallCollision,
  stepFrontierExpansion,
  traceDDA,
} from './ProceduralMapGenerator';

export type { GraphEdge, GraphNode, RoomStructure };

export interface SysLog {
  time: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'CRITICAL';
  msg: string;
}

interface GraphGenerator2DProps {
  onBackTo3D?: () => void;
  onOpenDocs?: () => void;
  seed?: number;
  onSeedChange?: (seed: number) => void;
}

const STEP_DIST = 0.5;
const SUBSTEPS = 2;

function createRandomSeed(): number {
  return Math.floor(Math.random() * 899999999) + 100000000;
}

export default function GraphGenerator2D({ onBackTo3D, onOpenDocs, seed, onSeedChange }: GraphGenerator2DProps) {
  // Seed & Biome
  const [initialSeedValue] = useState<number>(() => seed ?? createRandomSeed());
  const [seedInput, setSeedInput] = useState<string>(() => String(initialSeedValue));
  const [currentSeed, setCurrentSeed] = useState<number>(initialSeedValue);
  const [currentWorldType, setCurrentWorldType] = useState<'OFICINAS' | 'POOLROOMS'>('OFICINAS');

  // Algorithm parameters
  const [minCorridorLength, setMinCorridorLength] = useState<number>(5);
  const [maxCorridorLength, setMaxCorridorLength] = useState<number>(11);
  const [fogRadius, setFogRadius] = useState<number>(10);
  const [maxNodesLimit, setMaxNodesLimit] = useState<number>(70);
  const [maxBranchesPerNode, setMaxBranchesPerNode] = useState<number>(2);
  const [hallFrequency, setHallFrequency] = useState<number>(6);
  const [pillarSpacingMin, setPillarSpacingMin] = useState<number>(3);
  const [pillarSpacingMax, setPillarSpacingMax] = useState<number>(5);

  // Game UI states (Menu, Data Panel, Visual Layers)
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [isDataPanelOpen, setIsDataPanelOpen] = useState<boolean>(true);
  const [isFogOfWarEnabled, setIsFogOfWarEnabled] = useState<boolean>(true);
  const [showNodeLines, setShowNodeLines] = useState<boolean>(true);
  const [showNodeIds, setShowNodeIds] = useState<boolean>(false);
  const [cameraZoom, setCameraZoom] = useState<number>(22);

  // Viewport dimensions & pan offset
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({ w: 960, h: 640 });
  const [viewportOffset, setViewportOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const isDragging = useRef<boolean>(false);
  const dragMoved = useRef<boolean>(false);
  const dragStart = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Explorer continuous world coordinates (100x100 grid, 1 cell = 1 world unit)
  const [playerX, setPlayerX] = useState<number>(START_X + 0.5);
  const [playerY, setPlayerY] = useState<number>(START_Y + 0.5);
  const [distanceWalked, setDistanceWalked] = useState<number>(0);
  const [totalCorridorsGenerated, setTotalCorridorsGenerated] = useState<number>(0);
  const [totalStructuresPlaced, setTotalStructuresPlaced] = useState<number>(0);
  const [telemetry, setTelemetry] = useState<GeneratorTelemetry>({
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
    exitReachable: true,
    allNodesReachable: true,
  });
  const [mapVersion, setMapVersion] = useState<number>(0);
  const [systemLogs, setSystemLogs] = useState<SysLog[]>([]);
  const [gameState, setGameState] = useState<'PLAYING' | 'FALLEN' | 'VICTORY'>('PLAYING');
  const [lastHoleStepped, setLastHoleStepped] = useState<string>('');

  // Inspector state (integer cell coordinates 0..99)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [inspectCoordinates, setInspectCoordinates] = useState<{ x: number; y: number } | null>(null);

  // Shared procedural map state & typed-array refs
  const mapStateRef = useRef<GeneratedMapState | null>(null);
  const cellsRef = useRef<Uint8Array>(new Uint8Array(GRID_CELL_COUNT));
  const wallBitsRef = useRef<Uint8Array>(new Uint8Array(GRID_CELL_COUNT));
  const seenBitsRef = useRef<Uint8Array>(new Uint8Array(GRID_CELL_COUNT));
  const nodesRef = useRef<Record<string, GraphNode>>({});
  const edgesRef = useRef<Record<string, GraphEdge>>({});
  const roomsRef = useRef<Record<string, RoomStructure>>({});

  const getNodes = (): GraphNode[] => Object.values(nodesRef.current) as GraphNode[];
  const getEdges = (): GraphEdge[] => Object.values(edgesRef.current) as GraphEdge[];
  const getRooms = (): RoomStructure[] => Object.values(roomsRef.current) as RoomStructure[];

  const playerDirection = useRef<'N' | 'S' | 'E' | 'W'>('S');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);

  const logMessage = useCallback((msg: string, type: 'INFO' | 'SUCCESS' | 'WARNING' | 'CRITICAL' = 'INFO') => {
    const time = new Date().toLocaleTimeString();
    setSystemLogs((prev) => [{ time, type, msg }, ...prev.slice(0, 29)]);
  }, []);

  const centerCameraOn = useCallback(
    (wx: number, wy: number, zoomOverride?: number, sizeOverride?: { w: number; h: number }) => {
      const z = zoomOverride ?? cameraZoom;
      const sz = sizeOverride ?? canvasSize;
      setViewportOffset({
        x: wx * z - sz.w / 2,
        y: wy * z - sz.h / 2,
      });
    },
    [cameraZoom, canvasSize]
  );

  // Measure fullscreen canvas container dynamically
  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize({ w: Math.floor(rect.width), h: Math.floor(rect.height) });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const syncFromMapState = (state: GeneratedMapState) => {
    mapStateRef.current = state;
    cellsRef.current = state.cells;
    wallBitsRef.current = state.wallBits;
    seenBitsRef.current = state.seenBits;
    nodesRef.current = state.nodes;
    edgesRef.current = state.edges;
    roomsRef.current = state.rooms;
    setTotalCorridorsGenerated(Object.keys(state.edges).length);
    setTotalStructuresPlaced(Object.keys(state.rooms).length);
    setTelemetry(state.telemetry);
  };

  // Cast radial DDA rays matching Rule 3/Rule 5 visibility and mark seenBits
  const updateLuminanceExploration = (px: number, py: number) => {
    const state = mapStateRef.current;
    if (!state) return;
    const radius = Math.min(RAY_RANGE, Math.max(4, fogRadius));
    const numRays = 72;
    for (let i = 0; i < numRays; i++) {
      const ang = (i / numRays) * Math.PI * 2;
      const tx = px + Math.cos(ang) * radius;
      const ty = py + Math.sin(ang) * radius;
      traceDDA(px, py, tx, ty, 'ray', state.cells, state.wallBits, undefined, state.seenBits);
    }
    const cx = Math.floor(px);
    const cy = Math.floor(py);
    if (cx >= 0 && cx < GRID_SIZE && cy >= 0 && cy < GRID_SIZE) {
      state.seenBits[cellIndex(cx, cy)] |= SEEN_CELL;
    }
  };

  // Full procedural map generation via shared pure-TS generator (100x100 single source of truth)
  const handleRegenerateMap = (seedVal?: number) => {
    const seed = seedVal !== undefined ? seedVal : currentSeed;
    setGameState('PLAYING');
    setDistanceWalked(0);
    setLastHoleStepped('');
    setSelectedNodeId(null);
    setInspectCoordinates(null);

    const generated = generateProceduralMap({
      seed,
      maxNodes: maxNodesLimit,
      minCorridorLength,
      maxCorridorLength,
      maxBranchesPerNode,
      hallFrequency,
      pillarSpacingMin,
      pillarSpacingMax: Math.max(pillarSpacingMin, pillarSpacingMax),
    });

    const startPx = START_X + 0.5;
    const startPy = START_Y + 0.5;
    // Run Rule 5 frontier growth before initial rays (parity with 3D)
    const frontierRes = stepFrontierExpansion(generated, startPx, startPy);

    syncFromMapState(generated);
    setPlayerX(startPx);
    setPlayerY(startPy);
    centerCameraOn(startPx, startPy);

    if (generated.exitNodeId && generated.nodes[generated.exitNodeId]) {
      const dest = generated.nodes[generated.exitNodeId];
      logMessage(
        `Portal de salida asignado en (${dest.x}, ${dest.y}) · Profundidad ${dest.depth}`,
        'SUCCESS'
      );
    }

    updateLuminanceExploration(startPx, startPy);
    setMapVersion((v) => v + 1);
    logMessage(
      `Mapa generado (${GRID_SIZE}×${GRID_SIZE}) · Semilla ${seed} · ${generated.telemetry.totalNodes} nodos · ${generated.telemetry.totalRooms} salas (${generated.telemetry.partitionsCount} tabiques, ${generated.telemetry.pillarsCount} pilares)`,
      'SUCCESS'
    );
    if (frontierRes.syncExpanded + frontierRes.backgroundExpanded > 0) {
      logMessage(
        `Frontera inicial: +${frontierRes.syncExpanded + frontierRes.backgroundExpanded} pasajes expandidos`,
        'INFO'
      );
    }
    frontierRes.failedReasons.forEach((reason) => logMessage(reason, 'WARNING'));
  };

  // Continuous circle-vs-thin-wall sliding movement (Rule 3 & Rule 9 exact parity with 3D)
  const handlePlayerMove = (dx: number, dy: number, dir: 'N' | 'S' | 'E' | 'W') => {
    if (gameState !== 'PLAYING' || isMenuOpen) return;

    playerDirection.current = dir;
    const mapState = mapStateRef.current;
    if (!mapState) return;

    let curX = playerX;
    let curY = playerY;
    let blockedHit = false;
    const subDx = (dx * STEP_DIST) / SUBSTEPS;
    const subDy = (dy * STEP_DIST) / SUBSTEPS;

    for (let s = 0; s < SUBSTEPS; s++) {
      const res = resolveCircleWallCollision(
        curX,
        curY,
        curX + subDx,
        curY + subDy,
        mapState.cells,
        mapState.wallBits,
        PLAYER_RADIUS
      );
      if (
        (dx !== 0 && res.collidedX && Math.abs(res.x - curX) < 1e-4) ||
        (dy !== 0 && res.collidedY && Math.abs(res.y - curY) < 1e-4)
      ) {
        blockedHit = true;
      }
      curX = res.x;
      curY = res.y;
    }

    const movedDist = Math.hypot(curX - playerX, curY - playerY);
    if (movedDist < 1e-4) {
      if (blockedHit) {
        const probeX = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(curX + dx * (PLAYER_RADIUS + WALL_T))));
        const probeY = Math.max(0, Math.min(GRID_SIZE - 1, Math.floor(curY + dy * (PLAYER_RADIUS + WALL_T))));
        const probeCode = mapState.cells[cellIndex(probeX, probeY)];
        if (probeCode === CELL_PILLAR) {
          logMessage(`Pilar 1×1 bloquea el paso en (${probeX}, ${probeY})`, 'WARNING');
        } else if (probeCode === CELL_FURNITURE) {
          logMessage(`Mueble bloquea el paso en (${probeX}, ${probeY})`, 'WARNING');
        } else {
          logMessage(`Muro o tabique bloquea el paso en (${curX.toFixed(2)}, ${curY.toFixed(2)})`, 'WARNING');
        }
      }
      return;
    }

    // Rule 5: expand frontier BEFORE casting visibility rays
    const frontierRes = stepFrontierExpansion(mapState, curX, curY);
    if (frontierRes.worldDirty || frontierRes.failedReasons.length > 0) {
      syncFromMapState(mapState);
    }

    setPlayerX(curX);
    setPlayerY(curY);
    setDistanceWalked((prev) => prev + movedDist);

    updateLuminanceExploration(curX, curY);
    centerCameraOn(curX, curY);
    setMapVersion((v) => v + 1);

    if (frontierRes.syncExpanded > 0 || frontierRes.backgroundExpanded > 0) {
      logMessage(
        `Expansión frontera (<= ${EXPAND_NOW}u sync / <= ${GROW_RADIUS}u fondo): +${frontierRes.syncExpanded + frontierRes.backgroundExpanded} pasajes${frontierRes.newRooms.length > 0 ? `, +${frontierRes.newRooms.length} salas` : ''}`,
        'INFO'
      );
    } else if (frontierRes.worldDirty) {
      logMessage(
        `Respaldo de bucle: +${frontierRes.dirtyCells.length} celdas conectadas`,
        'INFO'
      );
    }
    frontierRes.failedReasons.forEach((reason) => {
      logMessage(reason, 'WARNING');
    });

    const cellX = Math.floor(curX);
    const cellY = Math.floor(curY);
    const cellType =
      cellX >= 0 && cellX < GRID_SIZE && cellY >= 0 && cellY < GRID_SIZE
        ? mapState.cells[cellIndex(cellX, cellY)]
        : CELL_WALL;

    if (cellType === CELL_EXIT) {
      setGameState('VICTORY');
      logMessage('Extracción completada: alcanzaste el portal de salida.', 'SUCCESS');
      return;
    }

    let steppedIntoHole = false;
    let fallbackName = '';
    getRooms().forEach((room) => {
      room.items.forEach((it) => {
        const nameLower = (it.name || '').toLowerCase();
        const isHole =
          it.char === '🕳️' ||
          nameLower.includes('agujero') ||
          nameLower.includes('fosa') ||
          nameLower.includes('abismo') ||
          nameLower.includes('vacío') ||
          nameLower.includes('grieta') ||
          nameLower.includes('hundimiento');
        if (isHole) {
          const distToHole = Math.hypot(curX - (it.x + 0.5), curY - (it.y + 0.5));
          if (distToHole < 0.45) {
            steppedIntoHole = true;
            fallbackName = it.name;
          }
        }
      });
    });

    if (steppedIntoHole) {
      setGameState('FALLEN');
      setLastHoleStepped(fallbackName);
      logMessage(`Caída libre detectada en "${fallbackName}".`, 'CRITICAL');
    }
  };

  // Keyboard controls (WASD/Arrows + Esc Menu + Tab Data Panel + Space Center)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsMenuOpen((prev) => !prev);
        return;
      }

      if (document.activeElement?.tagName === 'INPUT') return;

      if (e.key === 'Tab') {
        e.preventDefault();
        setIsDataPanelOpen((prev) => !prev);
        return;
      }

      if (e.key === ' ') {
        e.preventDefault();
        centerCameraOn(playerX, playerY);
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'w' || e.key === 'ArrowUp') handlePlayerMove(0, -1, 'N');
      else if (key === 's' || e.key === 'ArrowDown') handlePlayerMove(0, 1, 'S');
      else if (key === 'a' || e.key === 'ArrowLeft') handlePlayerMove(-1, 0, 'W');
      else if (key === 'd' || e.key === 'ArrowRight') handlePlayerMove(1, 0, 'E');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  // Mouse pan & click inspection
  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    dragMoved.current = false;
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragMoved.current = true;
    }
    setViewportOffset((prev) => ({
      x: prev.x - dx,
      y: prev.y - dy,
    }));
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  const handleWheelZoom = (e: React.WheelEvent) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const delta = e.deltaY < 0 ? 2 : -2;
    const nextZoom = Math.min(48, Math.max(8, cameraZoom + delta));
    if (nextZoom === cameraZoom) return;

    const worldX = (mouseX + viewportOffset.x) / cameraZoom;
    const worldY = (mouseY + viewportOffset.y) / cameraZoom;

    setCameraZoom(nextZoom);
    setViewportOffset({
      x: worldX * nextZoom - mouseX,
      y: worldY * nextZoom - mouseY,
    });
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (dragMoved.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left + viewportOffset.x;
    const clickY = e.clientY - rect.top + viewportOffset.y;

    const cx = Math.floor(clickX / cameraZoom);
    const cy = Math.floor(clickY / cameraZoom);

    if (cx >= 0 && cx < GRID_SIZE && cy >= 0 && cy < GRID_SIZE) {
      setInspectCoordinates({ x: cx, y: cy });

      const matchedNode = getNodes().find((node) => {
        if (node.x === cx && node.y === cy) return true;
        const room = roomsRef.current[`room_${node.id}`];
        if (room?.footprintCells && room.footprintCells.length > 0) {
          return room.footprintCells.some((cell) => cell.x === cx && cell.y === cy);
        }
        if (node.roomSize) {
          const halfW = Math.floor(node.roomSize.w / 2);
          const halfH = Math.floor(node.roomSize.h / 2);
          return (
            cx >= node.x - halfW &&
            cx <= node.x + halfW &&
            cy >= node.y - halfH &&
            cy <= node.y + halfH
          );
        }
        return false;
      });

      setSelectedNodeId(matchedNode ? matchedNode.id : null);
      if (!isDataPanelOpen) {
        setIsDataPanelOpen(true);
      }
    }
  };

  // Fullscreen Viewport Canvas Renderer (100x100 cells + thin dark wallBits lines)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvasSize.w;
    const h = canvasSize.h;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = currentWorldType === 'OFICINAS' ? '#0b0905' : '#030b0e';
    ctx.fillRect(0, 0, w, h);

    const zoom = cameraZoom;
    const scrollX = viewportOffset.x;
    const scrollY = viewportOffset.y;
    const cells = cellsRef.current;
    const wallBits = wallBitsRef.current;
    const seenBits = seenBitsRef.current;

    const toScreen = (wx: number, wy: number) => ({
      x: wx * zoom - scrollX,
      y: wy * zoom - scrollY,
    });

    // Cull to visible viewport cells
    const startCol = Math.max(0, Math.floor(scrollX / zoom) - 1);
    const endCol = Math.min(GRID_SIZE - 1, Math.ceil((scrollX + w) / zoom) + 1);
    const startRow = Math.max(0, Math.floor(scrollY / zoom) - 1);
    const endRow = Math.min(GRID_SIZE - 1, Math.ceil((scrollY + h) / zoom) + 1);

    // Subtle world boundary box
    const worldTopLeft = toScreen(0, 0);
    ctx.strokeStyle = currentWorldType === 'OFICINAS' ? 'rgba(180, 140, 50, 0.14)' : 'rgba(14, 116, 144, 0.20)';
    ctx.lineWidth = 1;
    ctx.strokeRect(worldTopLeft.x, worldTopLeft.y, GRID_SIZE * zoom, GRID_SIZE * zoom);

    // 1. Occupancy tiles (100x100)
    for (let cy = startRow; cy <= endRow; cy++) {
      for (let cx = startCol; cx <= endCol; cx++) {
        const idx = cellIndex(cx, cy);
        const val = cells[idx];
        const explored = !isFogOfWarEnabled || (seenBits[idx] & SEEN_CELL) !== 0;
        if (!explored && val === CELL_WALL) continue;

        const screen = toScreen(cx, cy);

        if (explored) {
          if (val === CELL_CORRIDOR) {
            ctx.fillStyle = currentWorldType === 'OFICINAS' ? '#6b5b32' : '#0e5a70';
            ctx.fillRect(screen.x, screen.y, zoom, zoom);
            ctx.strokeStyle = currentWorldType === 'OFICINAS' ? '#584a27' : '#0b4b5e';
            ctx.strokeRect(screen.x, screen.y, zoom, zoom);
          } else if (val === CELL_START_NODE) {
            ctx.fillStyle = currentWorldType === 'OFICINAS' ? '#8c7842' : '#167a99';
            ctx.fillRect(screen.x, screen.y, zoom, zoom);
            ctx.strokeStyle = currentWorldType === 'OFICINAS' ? '#705f33' : '#12647d';
            ctx.strokeRect(screen.x, screen.y, zoom, zoom);
          } else if (val === CELL_ROOM) {
            ctx.fillStyle = currentWorldType === 'OFICINAS' ? '#7c6a3a' : '#126982';
            ctx.fillRect(screen.x, screen.y, zoom, zoom);
            ctx.strokeStyle = currentWorldType === 'OFICINAS' ? '#66572e' : '#0d5469';
            ctx.strokeRect(screen.x, screen.y, zoom, zoom);
          } else if (val === CELL_FURNITURE) {
            // Furniture blocker (4): distinct block inside floor, blocks walk & light only
            ctx.fillStyle = currentWorldType === 'OFICINAS' ? '#7c6a3a' : '#126982';
            ctx.fillRect(screen.x, screen.y, zoom, zoom);
            ctx.fillStyle = currentWorldType === 'OFICINAS' ? '#3d2e14' : '#083c4d';
            ctx.fillRect(
              screen.x + zoom * 0.16,
              screen.y + zoom * 0.16,
              zoom * 0.68,
              zoom * 0.68
            );
            ctx.strokeStyle = currentWorldType === 'OFICINAS' ? '#a18648' : '#22d3ee';
            ctx.strokeRect(
              screen.x + zoom * 0.16,
              screen.y + zoom * 0.16,
              zoom * 0.68,
              zoom * 0.68
            );
          } else if (val === CELL_PILLAR) {
            // 1x1 solid pillar block (code 6)
            ctx.fillStyle = currentWorldType === 'OFICINAS' ? '#17140d' : '#04161f';
            ctx.fillRect(screen.x, screen.y, zoom, zoom);
            ctx.strokeStyle = currentWorldType === 'OFICINAS' ? '#3f3622' : '#155e75';
            ctx.lineWidth = 1;
            ctx.strokeRect(screen.x + 0.5, screen.y + 0.5, zoom - 1, zoom - 1);
          } else if (val === CELL_EXIT) {
            ctx.fillStyle = '#082f49';
            ctx.fillRect(screen.x, screen.y, zoom, zoom);
            ctx.strokeStyle = '#38bdf8';
            ctx.strokeRect(screen.x, screen.y, zoom, zoom);

            ctx.fillStyle = '#7dd3fc';
            ctx.beginPath();
            ctx.arc(screen.x + zoom / 2, screen.y + zoom / 2, zoom * 0.34, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = 'rgba(7, 7, 9, 0.92)';
          ctx.fillRect(screen.x, screen.y, zoom, zoom);
        }
      }
    }

    // 2. Thin walls & Level 0 partitions (wallBits drawn as crisp thin dark lines, no red line)
    const wallLineW = Math.max(1.8, zoom * WALL_T * 0.72);
    ctx.strokeStyle = currentWorldType === 'OFICINAS' ? '#09090b' : '#020617';
    ctx.lineWidth = wallLineW;
    ctx.lineCap = 'square';
    ctx.beginPath();
    for (let cy = startRow; cy <= endRow; cy++) {
      for (let cx = startCol; cx <= endCol; cx++) {
        const idx = cellIndex(cx, cy);
        const wb = wallBits[idx];
        if (wb === 0) continue;
        if (isFogOfWarEnabled && (seenBits[idx] & SEEN_CELL) === 0) continue;

        const screen = toScreen(cx, cy);
        if ((wb & WALL_N) !== 0) {
          ctx.moveTo(screen.x, screen.y);
          ctx.lineTo(screen.x + zoom, screen.y);
        }
        if ((wb & WALL_S) !== 0) {
          ctx.moveTo(screen.x, screen.y + zoom);
          ctx.lineTo(screen.x + zoom, screen.y + zoom);
        }
        if ((wb & WALL_W) !== 0) {
          ctx.moveTo(screen.x, screen.y);
          ctx.lineTo(screen.x, screen.y + zoom);
        }
        if ((wb & WALL_E) !== 0) {
          ctx.moveTo(screen.x + zoom, screen.y);
          ctx.lineTo(screen.x + zoom, screen.y + zoom);
        }
      }
    }
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.lineCap = 'butt';

    // 3. Special room borders, L-shape polygons, props & holes
    getRooms().forEach((room) => {
      const node = nodesRef.current[room.nodeId];
      const anchorX = node ? node.x : room.x;
      const anchorY = node ? node.y : room.y;
      const isRoomSeen =
        !isFogOfWarEnabled ||
        (seenBits[cellIndex(anchorX, anchorY)] & SEEN_CELL) !== 0 ||
        (seenBits[cellIndex(room.x, room.y)] & SEEN_CELL) !== 0;
      if (!isRoomSeen) return;

      const isLargeHall = room.kind !== 'room';
      ctx.strokeStyle = isLargeHall
        ? currentWorldType === 'OFICINAS'
          ? 'rgba(251, 191, 36, 0.72)'
          : 'rgba(103, 232, 249, 0.72)'
        : currentWorldType === 'OFICINAS'
          ? 'rgba(245, 158, 11, 0.45)'
          : 'rgba(34, 211, 238, 0.45)';
      ctx.lineWidth = isLargeHall ? 1.5 : 1.1;
      ctx.setLineDash([4, 3]);

      if (room.kind === 'l_hall' && room.footprintCells && room.footprintCells.length > 0) {
        const cellSet = new Set(room.footprintCells.map((c) => `${c.x},${c.y}`));
        ctx.beginPath();
        room.footprintCells.forEach((c) => {
          const s = toScreen(c.x, c.y);
          if (!cellSet.has(`${c.x},${c.y - 1}`)) {
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(s.x + zoom, s.y);
          }
          if (!cellSet.has(`${c.x},${c.y + 1}`)) {
            ctx.moveTo(s.x, s.y + zoom);
            ctx.lineTo(s.x + zoom, s.y + zoom);
          }
          if (!cellSet.has(`${c.x - 1},${c.y}`)) {
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(s.x, s.y + zoom);
          }
          if (!cellSet.has(`${c.x + 1},${c.y}`)) {
            ctx.moveTo(s.x + zoom, s.y);
            ctx.lineTo(s.x + zoom, s.y + zoom);
          }
        });
        ctx.stroke();
      } else {
        const screenTopLeft = toScreen(room.x, room.y);
        ctx.strokeRect(screenTopLeft.x, screenTopLeft.y, room.w * zoom, room.h * zoom);
      }

      ctx.setLineDash([]);
      ctx.lineWidth = 1;

      room.items.forEach((it) => {
        const isRevealedItem =
          !isFogOfWarEnabled || (seenBits[cellIndex(it.x, it.y)] & SEEN_CELL) !== 0;
        if (!isRevealedItem) return;

        const pScreen = toScreen(it.x, it.y);
        const nameLower = (it.name || '').toLowerCase();
        const isHole =
          it.char === '🕳️' ||
          nameLower.includes('agujero') ||
          nameLower.includes('fosa') ||
          nameLower.includes('abismo') ||
          nameLower.includes('vacío') ||
          nameLower.includes('grieta') ||
          nameLower.includes('hundimiento');

        if (isHole) {
          ctx.save();
          if (nameLower.includes('grieta')) {
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(pScreen.x + zoom * 0.1, pScreen.y + zoom * 0.5);
            ctx.lineTo(pScreen.x + zoom * 0.4, pScreen.y + zoom * 0.2);
            ctx.lineTo(pScreen.x + zoom * 0.65, pScreen.y + zoom * 0.8);
            ctx.lineTo(pScreen.x + zoom * 0.9, pScreen.y + zoom * 0.5);
            ctx.stroke();
            ctx.restore();
            return;
          }

          if (nameLower.includes('hundimiento')) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
            ctx.strokeRect(pScreen.x + zoom * 0.15, pScreen.y + zoom * 0.15, zoom * 0.7, zoom * 0.7);
            ctx.strokeRect(pScreen.x + zoom * 0.32, pScreen.y + zoom * 0.32, zoom * 0.36, zoom * 0.36);
            ctx.restore();
            return;
          }

          let ringColor = 'rgba(239, 68, 68, 0.75)';
          let relativeRadius = 0.42;
          if (nameLower.includes('abismo') || nameLower.includes('vacío')) {
            ringColor = 'rgba(239, 68, 68, 0.95)';
            relativeRadius = 0.46;
          } else if (nameLower.includes('drenaje')) {
            ringColor = 'rgba(234, 179, 8, 0.85)';
            relativeRadius = 0.28;
          }

          const currentRadius = zoom * relativeRadius;
          const cx = pScreen.x + zoom / 2;
          const cy = pScreen.y + zoom / 2;

          const grad = ctx.createRadialGradient(cx, cy, currentRadius * 0.1, cx, cy, currentRadius);
          grad.addColorStop(0, '#000000');
          grad.addColorStop(0.75, '#09090b');
          grad.addColorStop(1, '#1c1917');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, currentRadius, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = ringColor;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, currentRadius + 1, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#ef4444';
          ctx.font = `bold ${Math.max(8, zoom * 0.42)}px monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', cx, cy);
          ctx.restore();
        } else {
          ctx.fillStyle = it.color || '#e2e8f0';
          ctx.font = `bold ${Math.max(9, zoom * 0.56)}px monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(it.char, pScreen.x + zoom / 2, pScreen.y + zoom / 2);
        }
      });
    });

    // 4. Graph edges layer (100x100)
    if (showNodeLines) {
      getEdges().forEach((edge) => {
        const fromN = nodesRef.current[edge.fromNodeId];
        const toN = nodesRef.current[edge.toNodeId];
        if (!fromN || !toN) return;

        const isEdgeVisible =
          !isFogOfWarEnabled ||
          (seenBits[cellIndex(fromN.x, fromN.y)] & SEEN_CELL) !== 0 ||
          (seenBits[cellIndex(toN.x, toN.y)] & SEEN_CELL) !== 0;
        if (!isEdgeVisible) return;

        const fromS = toScreen(fromN.x, fromN.y);
        const toS = toScreen(toN.x, toN.y);

        ctx.strokeStyle = 'rgba(16, 185, 129, 0.50)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(fromS.x + zoom / 2, fromS.y + zoom / 2);
        ctx.lineTo(toS.x + zoom / 2, toS.y + zoom / 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      });
    }

    // 5. Graph nodes layer (100x100)
    if (showNodeLines || showNodeIds) {
      getNodes().forEach((node) => {
        if (node.sealed) return;
        const isNodeVisible =
          !isFogOfWarEnabled || (seenBits[cellIndex(node.x, node.y)] & SEEN_CELL) !== 0;
        if (!isNodeVisible) return;

        const nScreen = toScreen(node.x, node.y);
        const cx = nScreen.x + zoom / 2;
        const cy = nScreen.y + zoom / 2;

        let radius = zoom * 0.22;
        let fillStyle = '#10b981';

        if (node.type === 'start') {
          fillStyle = '#3b82f6';
          radius = zoom * 0.3;
        } else if (node.type === 'exit') {
          fillStyle = '#38bdf8';
          radius = zoom * 0.32;
        } else if (node.type === 'structure') {
          fillStyle = '#f59e0b';
          radius = zoom * 0.26;
        } else if (node.deadEnd) {
          fillStyle = '#71717a';
          radius = zoom * 0.2;
        } else if (node.type === 'normal') {
          fillStyle = '#a1a1aa';
          radius = zoom * 0.18;
        }

        if (showNodeLines) {
          ctx.fillStyle = fillStyle;
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = node.deadEnd ? '#ef4444' : '#ffffff';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (showNodeIds) {
          ctx.fillStyle = '#e4e4e7';
          ctx.font = '10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(node.id.replace('node_', ''), cx, cy - radius - 5);
        }
      });
    }

    // 6. Inspected cell coordinate reticle
    if (inspectCoordinates) {
      const inspectScreen = toScreen(inspectCoordinates.x, inspectCoordinates.y);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(inspectScreen.x, inspectScreen.y, zoom, zoom);
      ctx.lineWidth = 1;
    }

    // 7. Player circle token (radius = PLAYER_RADIUS = 0.25u) & flashlight beam
    const pScreen = toScreen(playerX, playerY);
    const pX = pScreen.x;
    const pY = pScreen.y;
    const pRadPx = Math.max(4, PLAYER_RADIUS * zoom);

    ctx.save();
    const beamRadius = zoom * 4.8;
    let beamAngleStart = 0;
    let beamAngleEnd = Math.PI * 2;
    if (playerDirection.current === 'N') {
      beamAngleStart = -Math.PI * 0.75;
      beamAngleEnd = -Math.PI * 0.25;
    } else if (playerDirection.current === 'S') {
      beamAngleStart = Math.PI * 0.25;
      beamAngleEnd = Math.PI * 0.75;
    } else if (playerDirection.current === 'E') {
      beamAngleStart = -Math.PI * 0.25;
      beamAngleEnd = Math.PI * 0.25;
    } else if (playerDirection.current === 'W') {
      beamAngleStart = Math.PI * 0.75;
      beamAngleEnd = Math.PI * 1.25;
    }

    ctx.fillStyle = currentWorldType === 'OFICINAS' ? 'rgba(254, 240, 138, 0.14)' : 'rgba(103, 232, 249, 0.14)';
    ctx.beginPath();
    ctx.moveTo(pX, pY);
    ctx.arc(pX, pY, beamRadius, beamAngleStart, beamAngleEnd);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(pX, pY, pRadPx, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pX, pY, pRadPx, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    let ax = pX;
    let ay = pY;
    const arrowOffset = pRadPx * 0.45;
    if (playerDirection.current === 'N') ay -= arrowOffset;
    else if (playerDirection.current === 'S') ay += arrowOffset;
    else if (playerDirection.current === 'E') ax += arrowOffset;
    else if (playerDirection.current === 'W') ax -= arrowOffset;
    ctx.arc(ax, ay, Math.max(2, pRadPx * 0.32), 0, Math.PI * 2);
    ctx.fill();
  }, [
    canvasSize,
    playerX,
    playerY,
    cameraZoom,
    viewportOffset,
    showNodeLines,
    showNodeIds,
    isFogOfWarEnabled,
    inspectCoordinates,
    currentWorldType,
    currentSeed,
    maxNodesLimit,
    maxBranchesPerNode,
    hallFrequency,
    pillarSpacingMin,
    pillarSpacingMax,
    mapVersion,
  ]);

  useEffect(() => {
    if (seed !== undefined && seed !== currentSeed) {
      setSeedInput(String(seed));
      setCurrentSeed(seed);
    }
  }, [seed]);

  // Build map on initial mount or parameter change
  useEffect(() => {
    handleRegenerateMap();
  }, [
    currentSeed,
    maxNodesLimit,
    maxBranchesPerNode,
    hallFrequency,
    pillarSpacingMin,
    pillarSpacingMax,
  ]);

  // Re-center once when canvas first measures a real size
  const initialCentered = useRef(false);
  useEffect(() => {
    if (!initialCentered.current && canvasSize.w > 0 && canvasSize.h > 0) {
      initialCentered.current = true;
      centerCameraOn(playerX, playerY);
    }
  }, [canvasSize, centerCameraOn, playerX, playerY]);

  // Derived telemetry
  const allNodes = getNodes();
  const totalLeafNodes = allNodes.filter((n) => n.type === 'leaf' && !n.sealed).length;

  let detectedHolesCount = 0;
  let detectedPropsCount = 0;
  getRooms().forEach((room) => {
    room.items.forEach((it) => {
      const nLower = (it.name || '').toLowerCase();
      const isHole =
        it.char === '🕳️' ||
        nLower.includes('agujero') ||
        nLower.includes('fosa') ||
        nLower.includes('abismo') ||
        nLower.includes('vacío') ||
        nLower.includes('grieta') ||
        nLower.includes('hundimiento');
      if (isHole) detectedHolesCount++;
      else detectedPropsCount++;
    });
  });

  let minX = GRID_SIZE;
  let maxX = 0;
  let minY = GRID_SIZE;
  let maxY = 0;
  const cells = cellsRef.current;
  for (let r = 0; r < GRID_SIZE; r++) {
    const rowOff = r * GRID_SIZE;
    for (let c = 0; c < GRID_SIZE; c++) {
      if (cells[rowOff + c] !== CELL_WALL) {
        if (c < minX) minX = c;
        if (c > maxX) maxX = c;
        if (r < minY) minY = r;
        if (r > maxY) maxY = r;
      }
    }
  }
  const boundingWidth = maxX >= minX ? maxX - minX + 1 : 0;
  const boundingHeight = maxY >= minY ? maxY - minY + 1 : 0;
  const worldAreaCells = boundingWidth * boundingHeight;

  const handleTeleportToInspection = () => {
    if (!inspectCoordinates) return;
    const mapState = mapStateRef.current;
    if (!mapState) return;
    const val = mapState.cells[cellIndex(inspectCoordinates.x, inspectCoordinates.y)];
    if (!isWalkableCode(val)) {
      logMessage('Teletransporte cancelado: celda sólida u obstruida.', 'WARNING');
      return;
    }
    const tx = inspectCoordinates.x + 0.5;
    const ty = inspectCoordinates.y + 0.5;
    const frontierRes = stepFrontierExpansion(mapState, tx, ty);
    if (frontierRes.worldDirty || frontierRes.failedReasons.length > 0) {
      syncFromMapState(mapState);
    }
    setPlayerX(tx);
    setPlayerY(ty);
    updateLuminanceExploration(tx, ty);
    centerCameraOn(tx, ty);
    setMapVersion((v) => v + 1);
    logMessage(`Explorador movido a (${tx.toFixed(1)}, ${ty.toFixed(1)})`, 'SUCCESS');
    frontierRes.failedReasons.forEach((reason) => logMessage(reason, 'WARNING'));
  };

  const handleApplySeed = () => {
    const parsed = parseInt(seedInput, 10);
    const cleanSeed = isNaN(parsed) ? createRandomSeed() : parsed;
    setSeedInput(String(cleanSeed));
    setCurrentSeed(cleanSeed);
    onSeedChange?.(cleanSeed);
  };

  const handleRandomizeSeed = () => {
    const random = createRandomSeed();
    setSeedInput(random.toString());
    setCurrentSeed(random);
    onSeedChange?.(random);
  };

  const formatWallBits = (wb: number): string => {
    const sides: string[] = [];
    if ((wb & WALL_N) !== 0) sides.push('N');
    if ((wb & WALL_E) !== 0) sides.push('E');
    if ((wb & WALL_S) !== 0) sides.push('S');
    if ((wb & WALL_W) !== 0) sides.push('O');
    return sides.length > 0 ? sides.join('+') : 'Ninguno';
  };

  const formatSeenBits = (sb: number): string => {
    if ((sb & SEEN_CELL) === 0) return 'No vista';
    const sides: string[] = [];
    if ((sb & SEEN_N) !== 0) sides.push('N');
    if ((sb & SEEN_E) !== 0) sides.push('E');
    if ((sb & SEEN_S) !== 0) sides.push('S');
    if ((sb & SEEN_W) !== 0) sides.push('O');
    return sides.length > 0 ? `Vista (${sides.join('+')})` : 'Vista (suelo)';
  };

  return (
    <div className="h-screen w-screen bg-zinc-950 text-zinc-100 flex flex-col overflow-hidden select-none" id="simulador-2d-game">
      {/* TOP GAME BAR */}
      <header className="h-12 shrink-0 border-b border-zinc-800 bg-zinc-900/95 px-4 flex items-center justify-between gap-4 z-20">
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setIsMenuOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-medium text-zinc-100 transition cursor-pointer whitespace-nowrap shrink-0"
            title="Abrir menú del juego (Esc)"
          >
            <Menu className="w-3.5 h-3.5" />
            <span>Menú</span>
          </button>
          <span className="text-sm font-semibold tracking-tight text-zinc-100 whitespace-nowrap shrink-0">
            Echoes of Liminality · Mapa 2D (100×100)
          </span>
        </div>

        <div className="hidden md:flex items-center gap-3">
          <div className="flex items-center bg-zinc-950 rounded-md border border-zinc-800 p-0.5">
            <button
              onClick={() => setCurrentWorldType('OFICINAS')}
              className={`px-3 py-1 text-xs font-medium rounded transition whitespace-nowrap cursor-pointer ${
                currentWorldType === 'OFICINAS'
                  ? 'bg-amber-600/25 text-amber-300 border border-amber-600/40'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              Oficinas
            </button>
            <button
              onClick={() => setCurrentWorldType('POOLROOMS')}
              className={`px-3 py-1 text-xs font-medium rounded transition whitespace-nowrap cursor-pointer ${
                currentWorldType === 'POOLROOMS'
                  ? 'bg-cyan-600/25 text-cyan-300 border border-cyan-600/40'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              Poolrooms
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsFogOfWarEnabled(!isFogOfWarEnabled)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border transition whitespace-nowrap cursor-pointer ${
                isFogOfWarEnabled
                  ? 'bg-zinc-800 border-zinc-600 text-zinc-100'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {isFogOfWarEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>Niebla</span>
            </button>

            <button
              onClick={() => setShowNodeLines(!showNodeLines)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border transition whitespace-nowrap cursor-pointer ${
                showNodeLines
                  ? 'bg-emerald-950/60 border-emerald-700/70 text-emerald-300'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              <span>Grafo</span>
            </button>

            <button
              onClick={() => setShowNodeIds(!showNodeIds)}
              className={`px-2.5 py-1 rounded text-xs font-medium border transition whitespace-nowrap cursor-pointer ${
                showNodeIds
                  ? 'bg-zinc-800 border-zinc-600 text-zinc-100'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              IDs
            </button>
          </div>

          <button
            onClick={handleRandomizeSeed}
            className="flex items-center gap-1.5 px-3 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-zinc-950 text-xs font-semibold transition whitespace-nowrap cursor-pointer"
            title="Generar una nueva semilla procedural aleatoria"
          >
            <Dices className="w-3.5 h-3.5" />
            <span>Nuevo Mapa</span>
          </button>

          <button
            onClick={() => handleRegenerateMap()}
            className="flex items-center gap-1.5 px-3 py-1 rounded bg-amber-600 hover:bg-amber-500 text-zinc-950 text-xs font-semibold transition whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reiniciar</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsDataPanelOpen(!isDataPanelOpen)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border transition whitespace-nowrap cursor-pointer ${
              isDataPanelOpen
                ? 'bg-cyan-950/60 border-cyan-700/70 text-cyan-300'
                : 'bg-zinc-800 border-zinc-700 text-zinc-200 hover:bg-zinc-700'
            }`}
            title="Mostrar u ocultar panel de datos (Tab)"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Datos</span>
          </button>

          {onBackTo3D && (
            <button
              onClick={onBackTo3D}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-medium text-zinc-100 transition whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Modo 3D</span>
            </button>
          )}
        </div>
      </header>

      {/* FULLSCREEN GAME STAGE + COLLAPSIBLE DATA PANEL */}
      <div className="flex-1 flex overflow-hidden relative">
        <div
          ref={canvasContainerRef}
          className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing bg-zinc-950"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheelZoom}
        >
          <canvas
            ref={canvasRef}
            width={canvasSize.w}
            height={canvasSize.h}
            onClick={handleCanvasClick}
            className="block w-full h-full"
          />

          {/* TOP-LEFT FLOATING CAMERA & POSITION HUD */}
          <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-zinc-900/90 backdrop-blur-sm border border-zinc-800 rounded-md p-0.5">
              <button
                onClick={() => setCameraZoom((prev) => Math.max(8, prev - 2))}
                className="p-1.5 text-zinc-300 hover:text-white transition cursor-pointer"
                title="Alejar zoom"
              >
                <Minimize2 className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-xs tabular-nums text-zinc-300 px-2">{cameraZoom}px</span>
              <button
                onClick={() => setCameraZoom((prev) => Math.min(48, prev + 2))}
                className="p-1.5 text-zinc-300 hover:text-white transition cursor-pointer"
                title="Acercar zoom"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={() => centerCameraOn(playerX, playerY)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-zinc-900/90 backdrop-blur-sm border border-zinc-800 hover:border-zinc-700 rounded-md text-xs text-zinc-200 transition cursor-pointer"
              title="Centrar cámara en jugador (Espacio)"
            >
              <Crosshair className="w-3.5 h-3.5 text-amber-400" />
              <span>Centrar</span>
            </button>

            <div className="px-3 py-1.5 bg-zinc-900/90 backdrop-blur-sm border border-zinc-800 rounded-md text-xs font-mono tabular-nums text-zinc-300 flex items-center gap-2">
              <span className="text-amber-400 font-semibold">
                ({playerX.toFixed(2)}, {playerY.toFixed(2)})
              </span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span>{distanceWalked.toFixed(1)} u</span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="text-zinc-400">Semilla {currentSeed}</span>
            </div>
          </div>

          {/* BOTTOM-LEFT D-PAD CONTROLS */}
          <div className="absolute bottom-4 left-4 z-10 bg-zinc-900/90 backdrop-blur-sm border border-zinc-800 p-2.5 rounded-lg shadow-lg">
            <div className="grid grid-cols-3 gap-1.5 w-28">
              <div />
              <button
                onClick={() => handlePlayerMove(0, -1, 'N')}
                className="h-8 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 rounded text-xs font-mono font-bold text-zinc-100 cursor-pointer transition"
              >
                W
              </button>
              <div />
              <button
                onClick={() => handlePlayerMove(-1, 0, 'W')}
                className="h-8 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 rounded text-xs font-mono font-bold text-zinc-100 cursor-pointer transition"
              >
                A
              </button>
              <div className="h-8 flex items-center justify-center bg-zinc-950 rounded border border-zinc-800">
                <Compass className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <button
                onClick={() => handlePlayerMove(1, 0, 'E')}
                className="h-8 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 rounded text-xs font-mono font-bold text-zinc-100 cursor-pointer transition"
              >
                D
              </button>
              <div />
              <button
                onClick={() => handlePlayerMove(0, 1, 'S')}
                className="h-8 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 rounded text-xs font-mono font-bold text-zinc-100 cursor-pointer transition"
              >
                S
              </button>
              <div />
            </div>
            <p className="text-[11px] text-zinc-400 text-center mt-1.5">WASD / Arrastrar / Clic celda</p>
          </div>

          {/* BOTTOM-RIGHT COMPACT MAP LEGEND */}
          <div className="hidden sm:flex absolute bottom-4 right-4 z-10 items-center gap-3 bg-zinc-900/90 backdrop-blur-sm border border-zinc-800 px-3 py-1.5 rounded-md text-[11px] text-zinc-300">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" /> Entrada
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Sala
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-zinc-950 border border-zinc-300 inline-block" /> Tabique
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-zinc-950 border border-zinc-500 inline-block" /> Pilar 1×1
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#3d2e14] border border-[#a18648] inline-block" /> Mueble
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Hoja
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" /> Salida
            </span>
          </div>

          {/* GAME OVER: FALLEN INTO HOLE */}
          {gameState === 'FALLEN' && (
            <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6 z-30">
              <div className="max-w-sm w-full p-6 bg-zinc-900 border border-red-700/60 rounded-xl shadow-2xl text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-red-950/80 border border-red-700/50 flex items-center justify-center mx-auto text-red-400">
                  <Skull className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-red-400">Caída al Vacío</h2>
                  <p className="text-sm text-zinc-300">
                    El explorador cayó dentro de <span className="font-semibold text-white">{lastHoleStepped || 'una fosa profunda'}</span>.
                  </p>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => handleRegenerateMap()}
                    className="flex-1 py-2 px-4 bg-red-600 hover:bg-red-500 text-white rounded-md text-xs font-semibold transition cursor-pointer"
                  >
                    Reintentar
                  </button>
                  <button
                    onClick={handleRandomizeSeed}
                    className="flex-1 py-2 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-md text-xs font-semibold transition cursor-pointer"
                  >
                    Nueva Semilla
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* VICTORY OVERLAY */}
          {gameState === 'VICTORY' && (
            <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6 z-30">
              <div className="max-w-sm w-full p-6 bg-zinc-900 border border-emerald-700/60 rounded-xl shadow-2xl text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-950/80 border border-emerald-700/50 flex items-center justify-center mx-auto text-emerald-400">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-emerald-400">Extracción Completada</h2>
                  <p className="text-sm text-zinc-300">
                    Alcanzaste el portal de salida en la semilla <span className="font-mono text-white">{currentSeed}</span>.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2 py-2 border-y border-zinc-800 text-xs font-mono tabular-nums">
                  <div>
                    <span className="text-zinc-500 block">Radio col.</span>
                    <span className="text-white font-semibold">{PLAYER_RADIUS} u</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Distancia</span>
                    <span className="text-white font-semibold">{distanceWalked.toFixed(1)} u</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Salas</span>
                    <span className="text-white font-semibold">{totalStructuresPlaced}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleRegenerateMap()}
                    className="flex-1 py-2 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-md text-xs font-semibold transition cursor-pointer"
                  >
                    Repetir Semilla
                  </button>
                  <button
                    onClick={handleRandomizeSeed}
                    className="flex-1 py-2 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md text-xs font-semibold transition cursor-pointer"
                  >
                    Nueva Semilla
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* COLLAPSIBLE RIGHT DATA PANEL */}
        {isDataPanelOpen && (
          <aside className="w-80 lg:w-96 shrink-0 border-l border-zinc-800 bg-zinc-900/95 flex flex-col overflow-y-auto divide-y divide-zinc-800/80 z-10">
            {/* 1. Live Algorithm Metrics */}
            <section className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-zinc-200 tracking-wide">Datos del Mapa</h2>
                <button
                  onClick={() => setIsDataPanelOpen(false)}
                  className="text-zinc-400 hover:text-zinc-200 p-1 cursor-pointer"
                  title="Ocultar panel"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs font-mono tabular-nums">
                <div className="flex items-baseline justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-400">Nodos</span>
                  <span className="text-zinc-100 font-semibold">{allNodes.length}</span>
                </div>
                <div className="flex items-baseline justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-400">Pasillos</span>
                  <span className="text-zinc-100 font-semibold">{totalCorridorsGenerated}</span>
                </div>
                <div className="flex items-baseline justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-400">Salas total</span>
                  <span className="text-amber-300 font-semibold">{totalStructuresPlaced}</span>
                </div>
                <div className="flex items-baseline justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-400">Hojas</span>
                  <span className="text-emerald-400 font-semibold">{totalLeafNodes}</span>
                </div>
                <div className="flex items-baseline justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-400">Salas abiertas</span>
                  <span className="text-amber-200 font-semibold">{telemetry.openHallsCount}</span>
                </div>
                <div className="flex items-baseline justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-400">Grandes amuebl.</span>
                  <span className="text-amber-200 font-semibold">{telemetry.bigFurnishedRoomsCount}</span>
                </div>
                <div className="flex items-baseline justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-400">Tabiques (bits)</span>
                  <span className="text-amber-400 font-semibold">
                    {telemetry.partitionsCount} ({telemetry.partitionEdgesCount})
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-400">Pilares 1×1 (6)</span>
                  <span className="text-cyan-300 font-semibold">{telemetry.pillarsCount}</span>
                </div>
                <div className="flex items-baseline justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-400">Cruces pasillo</span>
                  <span className="text-emerald-300 font-semibold">{telemetry.crossingCorridorsCount}</span>
                </div>
                <div className="flex items-baseline justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-400">Celdas reparadas</span>
                  <span className="text-emerald-300 font-semibold">{telemetry.repairedCellsCount}</span>
                </div>
                <div className="flex items-baseline justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-400">Bolsillos</span>
                  <span className={telemetry.pocketCellsCount === 0 ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                    {telemetry.pocketCellsCount} ({telemetry.pocketSharePct.toFixed(1)}%)
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-400">Agujeros</span>
                  <span className="text-red-400 font-semibold">{detectedHolesCount}</span>
                </div>
                <div className="flex items-baseline justify-between border-b border-zinc-800/60 pb-1">
                  <span className="text-zinc-400">Props</span>
                  <span className="text-zinc-100 font-semibold">{detectedPropsCount}</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-zinc-400">Recorrido</span>
                  <span className="text-amber-300 font-semibold">{distanceWalked.toFixed(1)} u</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-zinc-400">Área</span>
                  <span className="text-zinc-100 font-semibold">{worldAreaCells.toLocaleString()} u²</span>
                </div>
              </div>
            </section>

            {/* 2. Seed & Quick Generator Controls */}
            <section className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-zinc-200">Semilla y Parámetros</h2>
                <button
                  onClick={handleRandomizeSeed}
                  className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 transition cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5" />
                  <span>Aleatoria</span>
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleApplySeed();
                  }}
                  aria-label="Semilla del mapa"
                  className="flex-1 bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs font-mono text-zinc-100 focus:outline-none focus:border-cyan-500"
                />
                <button
                  onClick={handleApplySeed}
                  className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded text-xs font-medium text-zinc-100 transition cursor-pointer"
                >
                  Aplicar
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-zinc-400 font-mono tabular-nums">
                  <span>Nodos iniciales</span>
                  <span className="text-zinc-200">{maxNodesLimit}</span>
                </div>
                <input
                  type="range"
                  min="30"
                  max="160"
                  value={maxNodesLimit}
                  onChange={(e) => setMaxNodesLimit(parseInt(e.target.value, 10))}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-zinc-400 font-mono tabular-nums">
                  <span>Ramificación máx.</span>
                  <span className="text-zinc-200">1–{maxBranchesPerNode}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="4"
                  value={maxBranchesPerNode}
                  onChange={(e) => setMaxBranchesPerNode(parseInt(e.target.value, 10))}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-zinc-400 font-mono tabular-nums">
                  <span>Frecuencia gran sala</span>
                  <span className="text-zinc-200">1 cada {hallFrequency}</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="12"
                  value={hallFrequency}
                  onChange={(e) => setHallFrequency(parseInt(e.target.value, 10))}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-zinc-400 font-mono tabular-nums">
                  <span>Separación pilares</span>
                  <span className="text-zinc-200">{pillarSpacingMin}–{pillarSpacingMax} celdas</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="range"
                    min="3"
                    max="6"
                    value={pillarSpacingMin}
                    aria-label="Separación mínima de pilares"
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      setPillarSpacingMin(v);
                      if (v > pillarSpacingMax) setPillarSpacingMax(v);
                    }}
                    className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                  <input
                    type="range"
                    min="3"
                    max="8"
                    value={pillarSpacingMax}
                    aria-label="Separación máxima de pilares"
                    onChange={(e) => {
                      const v = Math.max(pillarSpacingMin, parseInt(e.target.value, 10));
                      setPillarSpacingMax(v);
                    }}
                    className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-zinc-400 block">Pasillo mín.</span>
                  <input
                    type="number"
                    min="3"
                    max="8"
                    value={minCorridorLength}
                    onChange={(e) => setMinCorridorLength(Math.max(3, parseInt(e.target.value, 10) || 3))}
                    className="w-full bg-zinc-950 border border-zinc-800 px-2 py-1 rounded text-zinc-100 font-mono tabular-nums text-center focus:outline-none focus:border-cyan-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-400 block">Pasillo máx.</span>
                  <input
                    type="number"
                    min="9"
                    max="18"
                    value={maxCorridorLength}
                    onChange={(e) => setMaxCorridorLength(Math.max(9, parseInt(e.target.value, 10) || 9))}
                    className="w-full bg-zinc-950 border border-zinc-800 px-2 py-1 rounded text-zinc-100 font-mono tabular-nums text-center focus:outline-none focus:border-cyan-500"
                  />
                </label>
              </div>
            </section>

            {/* 3. Cell / Structure Inspector */}
            <section className="p-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                <Search className="w-3.5 h-3.5 text-amber-400" />
                <span>Inspector de Celda</span>
              </div>

              {inspectCoordinates ? (
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between items-center font-mono tabular-nums text-zinc-400">
                    <span>Coordenada (celda)</span>
                    <span className="text-amber-300 font-semibold">
                      ({inspectCoordinates.x}, {inspectCoordinates.y})
                    </span>
                  </div>

                  {(() => {
                    const idx = cellIndex(inspectCoordinates.x, inspectCoordinates.y);
                    const val = cellsRef.current[idx];
                    const wb = wallBitsRef.current[idx];
                    const sb = seenBitsRef.current[idx];
                    const labels: Record<number, { text: string; cls: string }> = {
                      0: { text: '0 · Roca sólida', cls: 'text-zinc-400' },
                      1: { text: '1 · Pasillo transitable', cls: 'text-cyan-300' },
                      2: { text: '2 · Suelo de sala especial', cls: 'text-amber-300' },
                      3: { text: '3 · Nodo / Zona inicial', cls: 'text-sky-300' },
                      4: { text: '4 · Mueble obstructor', cls: 'text-zinc-200' },
                      5: { text: '5 · Portal de salida', cls: 'text-sky-400 font-semibold' },
                      6: { text: '6 · Pilar 1×1 sólido', cls: 'text-zinc-200 font-semibold' },
                    };
                    const info = labels[val] || labels[0];
                    return (
                      <>
                        <div className="flex justify-between items-center">
                          <span className="text-zinc-400">Tipo</span>
                          <span className={info.cls}>{info.text}</span>
                        </div>
                        <div className="flex justify-between items-center font-mono">
                          <span className="text-zinc-400 font-sans">wallBits</span>
                          <span className="text-zinc-200">{formatWallBits(wb)}</span>
                        </div>
                        <div className="flex justify-between items-center font-mono">
                          <span className="text-zinc-400 font-sans">seenBits</span>
                          <span className="text-zinc-300">{formatSeenBits(sb)}</span>
                        </div>
                      </>
                    );
                  })()}

                  {selectedNodeId && nodesRef.current[selectedNodeId] && (
                    <div className="pt-2 border-t border-zinc-800/70 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Nodo</span>
                        <span className="font-mono text-zinc-200">{nodesRef.current[selectedNodeId].id}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Rol</span>
                        <span className="text-zinc-200 capitalize">
                          {nodesRef.current[selectedNodeId].type}
                          {nodesRef.current[selectedNodeId].deadEnd ? ' (fin de vía)' : ''}
                          {nodesRef.current[selectedNodeId].sealed ? ' (sellado)' : ''}
                        </span>
                      </div>
                      {nodesRef.current[selectedNodeId].roomSize && (
                        <div className="flex justify-between font-mono tabular-nums">
                          <span className="text-zinc-400">Tamaño</span>
                          <span className="text-emerald-400">
                            {nodesRef.current[selectedNodeId].roomSize!.w} × {nodesRef.current[selectedNodeId].roomSize!.h}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {(() => {
                    const cx = inspectCoordinates.x;
                    const cy = inspectCoordinates.y;
                    const matchedRoom = getRooms().find((r) => {
                      if (r.footprintCells && r.footprintCells.length > 0) {
                        return r.footprintCells.some((c) => c.x === cx && c.y === cy);
                      }
                      return cx >= r.x && cx < r.x + r.w && cy >= r.y && cy < r.y + r.h;
                    });
                    if (!matchedRoom) return null;
                    return (
                      <div className="pt-2 border-t border-zinc-800/70 space-y-1.5">
                        <div className="font-semibold text-amber-300">{matchedRoom.title}</div>
                        <div className="text-[11px] font-mono text-zinc-500">
                          {matchedRoom.kind} · {matchedRoom.partitions.length} tabiques · {matchedRoom.pillarCells.length} pilares
                        </div>
                        <p className="text-zinc-400 text-[11px] leading-relaxed">{matchedRoom.description}</p>
                        {matchedRoom.items.length > 0 && (
                          <div className="space-y-1 pt-1 max-h-28 overflow-y-auto">
                            {matchedRoom.items.map((it, idx) => (
                              <div key={idx} className="flex items-center justify-between text-[11px] font-mono">
                                <span className="text-zinc-300 truncate pr-2">{it.name}</span>
                                <span style={{ color: it.color }}>
                                  {it.char} ({it.x},{it.y})
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <button
                    onClick={handleTeleportToInspection}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded text-xs font-medium text-zinc-100 transition cursor-pointer"
                  >
                    <Move className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Teletransportar aquí</span>
                  </button>
                </div>
              ) : (
                <p className="text-xs text-zinc-400">
                  Haz clic en cualquier celda del mapa para inspeccionar su nodo, wallBits y objetos.
                </p>
              )}
            </section>

            {/* 4. Event Log */}
            <section className="p-4 flex-1 flex flex-col min-h-[140px] space-y-2">
              <h2 className="text-xs font-semibold text-zinc-200">Registro del Algoritmo</h2>
              <div className="flex-1 bg-zinc-950 border border-zinc-800/80 rounded p-2 overflow-y-auto max-h-52 font-mono text-[11px] space-y-1.5 tabular-nums select-text">
                {systemLogs.length === 0 ? (
                  <p className="text-zinc-500 text-center py-3">Sin eventos recientes.</p>
                ) : (
                  systemLogs.map((log, idx) => {
                    const colorCls =
                      log.type === 'SUCCESS'
                        ? 'text-emerald-400'
                        : log.type === 'WARNING'
                          ? 'text-amber-400'
                          : log.type === 'CRITICAL'
                            ? 'text-red-400'
                            : 'text-cyan-400';
                    return (
                      <div key={idx} className="border-b border-zinc-900 pb-1 last:border-0">
                        <span className="text-zinc-500 mr-1.5">{log.time}</span>
                        <span className={`${colorCls} font-semibold mr-1.5`}>{log.type}</span>
                        <span className="text-zinc-300">{log.msg}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </aside>
        )}
      </div>

      {/* IN-GAME PAUSE / OPTIONS MENU OVERLAY */}
      {isMenuOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-40">
          <div className="max-w-md w-full bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Menú del Simulador 2D</h2>
              <button
                onClick={() => setIsMenuOpen(false)}
                className="text-zinc-400 hover:text-white p-1 cursor-pointer"
                aria-label="Cerrar menú"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 text-xs">
              <button
                onClick={() => setIsMenuOpen(false)}
                className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold rounded-md transition cursor-pointer"
              >
                Continuar Exploración
              </button>

              <div className="space-y-2">
                <span className="text-zinc-400 font-medium block">Bioma del Nivel</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setCurrentWorldType('OFICINAS')}
                    className={`py-2 px-3 rounded-md border text-center font-medium transition cursor-pointer ${
                      currentWorldType === 'OFICINAS'
                        ? 'bg-amber-600/20 border-amber-500 text-amber-300'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Oficinas (Nivel 0)
                  </button>
                  <button
                    onClick={() => setCurrentWorldType('POOLROOMS')}
                    className={`py-2 px-3 rounded-md border text-center font-medium transition cursor-pointer ${
                      currentWorldType === 'POOLROOMS'
                        ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Poolrooms (Nivel 37)
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-zinc-400 font-medium block">Visualización e Interfaz</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setIsFogOfWarEnabled(!isFogOfWarEnabled)}
                    className={`py-2 px-3 rounded-md border text-left transition cursor-pointer ${
                      isFogOfWarEnabled
                        ? 'bg-zinc-800 border-zinc-600 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    Niebla: {isFogOfWarEnabled ? 'Activa' : 'Oculta'}
                  </button>
                  <button
                    onClick={() => setShowNodeLines(!showNodeLines)}
                    className={`py-2 px-3 rounded-md border text-left transition cursor-pointer ${
                      showNodeLines
                        ? 'bg-zinc-800 border-zinc-600 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    Grafo: {showNodeLines ? 'Visible' : 'Oculto'}
                  </button>
                  <button
                    onClick={() => setShowNodeIds(!showNodeIds)}
                    className={`py-2 px-3 rounded-md border text-left transition cursor-pointer ${
                      showNodeIds
                        ? 'bg-zinc-800 border-zinc-600 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    IDs de Nodo: {showNodeIds ? 'Sí' : 'No'}
                  </button>
                  <button
                    onClick={() => setIsDataPanelOpen(!isDataPanelOpen)}
                    className={`py-2 px-3 rounded-md border text-left transition cursor-pointer ${
                      isDataPanelOpen
                        ? 'bg-zinc-800 border-zinc-600 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    Panel Datos: {isDataPanelOpen ? 'Abierto' : 'Cerrado'}
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-zinc-800">
                <span className="text-zinc-400 font-medium block">
                  Expansión Frontera ({EXPAND_NOW}u sync / {GROW_RADIUS}u fondo) y Niebla
                </span>
                <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
                  <label className="space-y-1">
                    <span className="text-zinc-400 block font-sans">Radio de visión DDA</span>
                    <input
                      type="number"
                      min="4"
                      max={RAY_RANGE}
                      value={fogRadius}
                      onChange={(e) =>
                        setFogRadius(Math.max(4, Math.min(RAY_RANGE, parseInt(e.target.value, 10) || 10)))
                      }
                      className="w-full bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 rounded text-zinc-100"
                    />
                  </label>
                  <div className="space-y-1">
                    <span className="text-zinc-400 block font-sans">Colisión círculo</span>
                    <div className="w-full bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 rounded text-zinc-300">
                      r={PLAYER_RADIUS} · e={WALL_T}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => {
                      handleRegenerateMap();
                      setIsMenuOpen(false);
                    }}
                    className="flex-1 py-2 px-3 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-md font-medium text-zinc-100 transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Regenerar Mapa</span>
                  </button>
                  <button
                    onClick={() => {
                      handleRandomizeSeed();
                      setIsMenuOpen(false);
                    }}
                    className="flex-1 py-2 px-3 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-md font-medium text-cyan-300 transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Semilla Aleatoria</span>
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-800 flex flex-col gap-2">
                {onBackTo3D && (
                  <button
                    onClick={onBackTo3D}
                    className="w-full py-2 px-4 bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-300 rounded-md font-medium transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Volver al Juego 3D</span>
                  </button>
                )}
                {onOpenDocs && (
                  <button
                    onClick={onOpenDocs}
                    className="w-full py-1.5 text-zinc-400 hover:text-zinc-200 transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Ver Documentación de Diseño</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
