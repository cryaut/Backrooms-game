import React, { useState, useEffect, useRef } from 'react';
import { 
  Network, Sliders, Activity, Info, RefreshCw, Layers, Map, Eye, EyeOff, Play, Clock, Save, HelpCircle, 
  CornerDownRight, Zap, PlayCircle, Minimize2, Maximize2, Trash2, ShieldCheck, Terminal, Heart, 
  Skull, AlertTriangle, Compass, Footprints, DoorOpen, Binary, Box, Move, Search, AlertCircle
} from 'lucide-react';
import { STRUCTURE_TEMPLATES, StructureTemplate } from './StructureTemplates';

// -----------------------------------------------------------------
// SEEDED PSEUDO-RANDOM NUMBER GENERATOR (LCG)
// -----------------------------------------------------------------
class SeededRandom {
  private seed: number;
  constructor(seed: number) {
    this.seed = seed;
  }
  next(): number {
    this.seed = (this.seed * 1664525 + 1013904223) % 4294967296;
    return this.seed / 4294967296;
  }
  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }
  nextItem<T>(arr: T[]): T {
    const idx = this.nextInt(0, arr.length - 1);
    return arr[idx];
  }
}

// -----------------------------------------------------------------
// TYPES & DEFINITIONS
// -----------------------------------------------------------------
export interface GraphNode {
  id: string;
  x: number; // grid X
  y: number; // grid Y
  type: 'start' | 'normal' | 'leaf' | 'structure' | 'exit';
  depth: number;
  structureType?: string;
  roomSize?: { w: number; h: number };
  isExpanded: boolean;
  connectedEdges: string[]; // Edge IDs
}

export interface GraphEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  direction: 'N' | 'S' | 'E' | 'W';
  length: number;
  cells: { x: number; y: number }[];
}

export interface RoomStructure {
  id: string;
  nodeId: string;
  x: number; // top-left X
  y: number; // top-left Y
  w: number;
  h: number;
  type: string;
  title: string;
  description: string;
  items: { x: number; y: number; char: string; color: string; name: string }[];
}

export interface SysLog {
  time: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'CRITICAL';
  msg: string;
}

export default function GraphGenerator2D() {
  // Config & Seed variables
  const [seedInput, setSeedInput] = useState<string>("849204214");
  const [currentSeed, setCurrentSeed] = useState<number>(849204214);
  const [currentWorldType, setCurrentWorldType] = useState<'OFICINAS' | 'POOLROOMS'>('OFICINAS');

  // Algorithm Control Parameters
  const [minCorridorLength, setMinCorridorLength] = useState<number>(5);
  const [maxCorridorLength, setMaxCorridorLength] = useState<number>(11);
  const [expandTriggerDistance, setExpandTriggerDistance] = useState<number>(8);
  const [fogRadius, setFogRadius] = useState<number>(5);
  const [maxNodesLimit, setMaxNodesLimit] = useState<number>(70); // Parity default matching 3D

  // General Developer Overlays & View Options
  const [isFogOfWarEnabled, setIsFogOfWarEnabled] = useState<boolean>(true);
  const [showCoordinates, setShowCoordinates] = useState<boolean>(false);
  const [showNodeLines, setShowNodeLines] = useState<boolean>(true);
  const [showNodeIds, setShowNodeIds] = useState<boolean>(false);
  const [cameraZoom, setCameraZoom] = useState<number>(22); // px per cell
  
  // Custom Viewport Offset (Panable)
  const [viewportOffset, setViewportOffset] = useState<{ x: number, y: number }>({ x: 0, y: 0 });
  const isDragging = useRef<boolean>(false);
  const dragStart = useRef<{ x: number, y: number }>({ x: 0, y: 0 });

  // Game state
  const [playerGridX, setPlayerGridX] = useState<number>(40);
  const [playerGridY, setPlayerGridY] = useState<number>(40);
  const [stepsCount, setStepsCount] = useState<number>(0);
  const [totalCorridorsGenerated, setTotalCorridorsGenerated] = useState<number>(0);
  const [totalStructuresPlaced, setTotalStructuresPlaced] = useState<number>(0);
  const [systemLogs, setSystemLogs] = useState<SysLog[]>([]);
  const [gameState, setGameState] = useState<'PLAYING' | 'FALLEN' | 'VICTORY'>('PLAYING');
  const [lastHoleStepped, setLastHoleStepped] = useState<string>('');

  // Selected Inspect Node/Room Coordinates
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [inspectCoordinates, setInspectCoordinates] = useState<{ x: number, y: number } | null>(null);

  // Live map structures in refs (identical logic with 3D engine)
  const nodesRef = useRef<Record<string, GraphNode>>({});
  const edgesRef = useRef<Record<string, GraphEdge>>({});
  const roomsRef = useRef<Record<string, RoomStructure>>({});
  const lastPlacedTemplateType = useRef<string>('');
  
  // Occupancy map: 0 = wall, 1 = corridor, 2 = special structure floor, 3 = start area, 4 = furniture blocker, 5 = exit portal
  const gridCellsRef = useRef<number[][]>([]);
  const gridExploredRef = useRef<boolean[][]>([]);

  // Typed values accessors for type safety with Object.values across the file
  const getNodes = (): GraphNode[] => Object.values(nodesRef.current) as GraphNode[];
  const getEdges = (): GraphEdge[] => Object.values(edgesRef.current) as GraphEdge[];
  const getRooms = (): RoomStructure[] => Object.values(roomsRef.current) as RoomStructure[];

  const GRID_SIZE = 100;
  const playerDirection = useRef<'N' | 'S' | 'E' | 'W'>('S');

  // Direction Offsets
  const dirOffsets = {
    'N': { x: 0, y: -1 },
    'S': { x: 0, y: 1 },
    'E': { x: 1, y: 0 },
    'W': { x: -1, y: 0 }
  };

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);

  // Helper log generator
  const logMessage = (msg: string, type: 'INFO' | 'SUCCESS' | 'WARNING' | 'CRITICAL' = 'INFO') => {
    const time = new Date().toLocaleTimeString();
    setSystemLogs(prev => [{ time, type, msg }, ...prev.slice(0, 24)]);
  };

  // Setup/clear map layout grid
  const clearMapArrays = () => {
    const grid: number[][] = [];
    const explored: boolean[][] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      grid.push(Array(GRID_SIZE).fill(0));
      explored.push(Array(GRID_SIZE).fill(false));
    }
    gridCellsRef.current = grid;
    gridExploredRef.current = explored;
    
    nodesRef.current = {};
    edgesRef.current = {};
    roomsRef.current = {};
    lastPlacedTemplateType.current = '';
  };

  // Corridor collision analyzer - identical to 3D
  const canPlaceCorridorAndNode = (fromNodeId: string, dir: 'N' | 'S' | 'E' | 'W', length: number): boolean => {
    const fromNode = nodesRef.current[fromNodeId];
    if (!fromNode) return false;

    const fromX = fromNode.x;
    const fromY = fromNode.y;
    const offset = dirOffsets[dir];

    let roomRadius = 0;
    if (fromNodeId === 'start') {
      roomRadius = 2; // start area is 5x5
    } else if (fromNode.roomSize) {
      const dirIsVertical = (dir === 'N' || dir === 'S');
      const size = dirIsVertical ? fromNode.roomSize.h : fromNode.roomSize.w;
      roomRadius = Math.floor(size / 2);
    }

    if (length <= roomRadius) return false;

    for (let i = 1; i <= length; i++) {
      const cx = fromX + offset.x * i;
      const cy = fromY + offset.y * i;

      if (cx < 3 || cx >= 97 || cy < 3 || cy >= 97) return false;
      if (i <= roomRadius) continue;

      if (gridCellsRef.current[cy] && gridCellsRef.current[cy][cx] !== 0) {
        return false;
      }

      const checkOrthogonals = dir === 'N' || dir === 'S' ? ['E', 'W'] : ['N', 'S'];
      for (const orthDir of checkOrthogonals) {
        const orthOffset = dirOffsets[orthDir as 'N' | 'S' | 'E' | 'W'];
        const nx = cx + orthOffset.x;
        const ny = cy + orthOffset.y;
        
        const isNeighborInOwnRoom = (fromNodeId === 'start' && Math.abs(nx - fromX) <= 2 && Math.abs(ny - fromY) <= 2) ||
          (fromNode.roomSize && Math.abs(nx - fromX) <= Math.floor(fromNode.roomSize.w / 2) && Math.abs(ny - fromY) <= Math.floor(fromNode.roomSize.h / 2));
        
        if (isNeighborInOwnRoom) continue;

        if (gridCellsRef.current[ny] && gridCellsRef.current[ny][nx] !== 0) {
          return false;
        }
      }
    }

    return true;
  };

  // Special structures overlap validator - identical to 3D
  const canPlaceRoom = (nodeId: string, w: number, h: number): boolean => {
    const node = nodesRef.current[nodeId];
    if (!node) return false;

    const centerX = node.x;
    const centerY = node.y;
    const halfW = Math.floor(w / 2);
    const halfH = Math.floor(h / 2);
    const startX = centerX - halfW;
    const endX = centerX + halfW;
    const startY = centerY - halfH;
    const endY = centerY + halfH;

    if (startX < 3 || endX >= 97 || startY < 3 || endY >= 97) return false;

    const incomingEdgeCells = new Set<string>();
    node.connectedEdges.forEach((edgeId) => {
      const edge = edgesRef.current[edgeId];
      if (edge) {
        edge.cells.forEach(c => incomingEdgeCells.add(`${c.x},${c.y}`));
      }
    });

    for (let y = startY; y <= endY; y++) {
      for (let x = startX; x <= endX; x++) {
        if (!gridCellsRef.current[y]) return false;
        const currentTile = gridCellsRef.current[y][x];
        if (currentTile !== 0) {
          const isCenter = (x === centerX && y === centerY);
          const isIncomingCorridor = incomingEdgeCells.has(`${x},${y}`);
          if (!isCenter && !isIncomingCorridor) {
            return false;
          }
        }
      }
    }
    return true;
  };

  // Place structured room on a leaf node - identical to 3D
  const placeStructureOnLeafNode = (nodeId: string, rng: SeededRandom): boolean => {
    const node = nodesRef.current[nodeId];
    if (!node || node.type !== 'leaf') return false;

    // Filter templates based on constraints
    const validTemplates = STRUCTURE_TEMPLATES.filter(temp => {
      return temp.allowedNodeTypes.includes('leaf') && temp.type !== lastPlacedTemplateType.current;
    });

    if (validTemplates.length === 0) return false;

    // Shuffle and search matching size/overlap bounds
    const templatesShuffled = [...validTemplates];
    for (let i = templatesShuffled.length - 1; i > 0; i--) {
      const j = rng.nextInt(0, i);
      const temp = templatesShuffled[i];
      templatesShuffled[i] = templatesShuffled[j];
      templatesShuffled[j] = temp;
    }

    let selectedTemplate: StructureTemplate | null = null;
    for (const temp of templatesShuffled) {
      const isSizeWithinBounds = 
        temp.w >= temp.minRoomSize.w && temp.w <= temp.maxRoomSize.w &&
        temp.h >= temp.minRoomSize.h && temp.h <= temp.maxRoomSize.h;
      if (isSizeWithinBounds && canPlaceRoom(nodeId, temp.w, temp.h)) {
        selectedTemplate = temp;
        break;
      }
    }

    if (!selectedTemplate) {
      for (const temp of templatesShuffled) {
        const isSizeWithinBounds = 
          temp.w >= temp.minRoomSize.w && temp.w <= temp.maxRoomSize.w &&
          temp.h >= temp.minRoomSize.h && temp.h <= temp.maxRoomSize.h;
        if (isSizeWithinBounds && canPlaceRoom(nodeId, temp.w, temp.h)) {
          selectedTemplate = temp;
          break;
        }
      }
    }

    if (selectedTemplate) {
      const template = selectedTemplate;
      lastPlacedTemplateType.current = template.type;

      const halfW = Math.floor(template.w / 2);
      const halfH = Math.floor(template.h / 2);
      const startX = node.x - halfW;
      const endX = node.x + halfW;
      const startY = node.y - halfH;
      const endY = node.y + halfH;

      for (let y = startY; y <= endY; y++) {
        for (let x = startX; x <= endX; x++) {
          if (gridCellsRef.current[y]) {
            gridCellsRef.current[y][x] = 2; // Special room floor
          }
        }
      }

      if (gridCellsRef.current[node.y]) {
        gridCellsRef.current[node.y][node.x] = 3; // pivot center code
      }

      const absoluteItems = template.items.map(it => ({
        x: node.x + it.x,
        y: node.y + it.y,
        char: it.char,
        color: it.color,
        name: it.name
      }));

      absoluteItems.forEach(it => {
        if (it.x !== node.x || it.y !== node.y) {
          if (gridCellsRef.current[it.y]) {
            gridCellsRef.current[it.y][it.x] = 4; // Blocker prop item
          }
        }
      });

      const roomInstance = {
        id: `room_${nodeId}`,
        nodeId: nodeId,
        x: startX,
        y: startY,
        w: template.w,
        h: template.h,
        type: template.type,
        title: template.title,
        description: template.desc,
        items: absoluteItems
      };

      roomsRef.current[roomInstance.id] = roomInstance;

      node.type = 'structure';
      node.structureType = template.title;
      node.roomSize = { w: template.w, h: template.h };

      return true;
    }

    return false;
  };

  // Branch sprouters - identical to 3D
  const sproutBranchFromNode = (fromNodeId: string, rng: SeededRandom): string | null => {
    const fromNode = nodesRef.current[fromNodeId];
    if (!fromNode) return null;

    const directions: ('N' | 'S' | 'E' | 'W')[] = ['N', 'S', 'E', 'W'];
    const shuffledDirs = [...directions];
    for (let i = shuffledDirs.length - 1; i > 0; i--) {
      const j = rng.nextInt(0, i);
      const temp = shuffledDirs[i];
      shuffledDirs[i] = shuffledDirs[j];
      shuffledDirs[j] = temp;
    }

    for (const dir of shuffledDirs) {
      const len = rng.nextInt(minCorridorLength, maxCorridorLength);
      if (canPlaceCorridorAndNode(fromNodeId, dir, len)) {
        const offset = dirOffsets[dir];
        const nextX = fromNode.x + offset.x * len;
        const nextY = fromNode.y + offset.y * len;
        const edgeId = `edge_${fromNodeId}_to_${nextX}_${nextY}`;
        const nextNodeId = `node_${nextX}_${nextY}`;

        const corridorCells: { x: number, y: number }[] = [];
        for (let i = 1; i <= len; i++) {
          const cx = fromNode.x + offset.x * i;
          const cy = fromNode.y + offset.y * i;
          if (gridCellsRef.current[cy]) {
            gridCellsRef.current[cy][cx] = 1; // Corridor Floor
          }
          corridorCells.push({ x: cx, y: cy });
        }

        const newNode: GraphNode = {
          id: nextNodeId,
          x: nextX,
          y: nextY,
          type: 'leaf',
          depth: fromNode.depth + 1,
          isExpanded: false,
          connectedEdges: [edgeId]
        };

        const newEdge: GraphEdge = {
          id: edgeId,
          fromNodeId: fromNodeId,
          toNodeId: nextNodeId,
          direction: dir,
          length: len,
          cells: corridorCells
        };

        nodesRef.current[nextNodeId] = newNode;
        edgesRef.current[edgeId] = newEdge;
        fromNode.connectedEdges.push(edgeId);

        return nextNodeId;
      }
    }

    return null;
  };

  // WHOLE PROCEDURAL MAP GENERATOR REBUILD & RESEED
  const handleRegenerateMap = (seedVal?: number) => {
    const seed = seedVal !== undefined ? seedVal : currentSeed;
    setGameState('PLAYING');
    setStepsCount(0);
    setLastHoleStepped('');
    setSelectedNodeId(null);
    setInspectCoordinates(null);
    clearMapArrays();

    const rng = new SeededRandom(seed);
    const startX = 40;
    const startY = 40;
    const startNodeId = 'start';

    // 1. Initialize Start Node structure room floor (5x5 start layout)
    for (let r = startY - 2; r <= startY + 2; r++) {
      for (let c = startX - 2; c <= startX + 2; c++) {
        if (gridCellsRef.current[r]) {
          gridCellsRef.current[r][c] = 3; // start room code
        }
      }
    }

    const startNode: GraphNode = {
      id: startNodeId,
      x: startX,
      y: startY,
      type: 'start',
      depth: 0,
      structureType: 'SALA SÍSMICA DE ENTRADA',
      roomSize: { w: 5, h: 5 },
      isExpanded: true,
      connectedEdges: []
    };
    nodesRef.current[startNodeId] = startNode;

    // Place starting player
    setPlayerGridX(startX);
    setPlayerGridY(startY);

    // 2. Queue-based graph expansion (70 default, identical to 3D)
    const queue: string[] = [startNodeId];
    let spawnedCount = 0;

    while (queue.length > 0 && spawnedCount < maxNodesLimit) {
      const currentNodeId = queue.shift()!;
      if (!nodesRef.current[currentNodeId]) continue;

      const branchesToTry = currentNodeId === 'start' ? rng.nextInt(3, 4) : rng.nextInt(1, 3);
      for (let i = 0; i < branchesToTry; i++) {
        const resultNodeId = sproutBranchFromNode(currentNodeId, rng);
        if (resultNodeId) {
          spawnedCount++;
          queue.push(resultNodeId);

          if (spawnedCount % 5 === 0) {
            placeStructureOnLeafNode(resultNodeId, rng);
          }
        }
      }
    }

    // 3. Populate rest of structures on other leaf nodes
    const leafNodes = getNodes().filter(
      (n) => n.type === 'leaf' && n.id !== 'start'
    );
    leafNodes.forEach((leaf, idx) => {
      if (idx % 2 === 0) {
        placeStructureOnLeafNode(leaf.id, rng);
      }
    });

    // 4. Place Exit Portal inside the furthest structural or leaf node
    const furthestNodes = getNodes().sort((a, b) => b.depth - a.depth);
    const destinationNode = furthestNodes[0];
    if (destinationNode) {
      destinationNode.type = 'exit';
      destinationNode.structureType = 'CÁMARA DE EXTRACCIÓN SÍSMICA FINAL';
      if (gridCellsRef.current[destinationNode.y]) {
        gridCellsRef.current[destinationNode.y][destinationNode.x] = 5; // Exit portal portal code
      }
      logMessage(`Pórtico de extracción instalado en Nodo Extremo: (${destinationNode.x}, ${destinationNode.y})`, 'SUCCESS');
    }

    // Centering camera viewport initially
    setViewportOffset({
      x: (startX * cameraZoom) - 200,
      y: (startY * cameraZoom) - 200
    });

    // Count variables for telemetry
    const corridors = Object.keys(edgesRef.current).length;
    const structures = Object.keys(roomsRef.current).length;
    setTotalCorridorsGenerated(corridors);
    setTotalStructuresPlaced(structures);

    // Initial fog update
    updateLuminanceExploration(startX, startY);

    logMessage(`Generación procedimental finalizada. Semilla: ${seed}. Creados: ${spawnedCount} nodos, ${structures} salas especiales.`, 'SUCCESS');
  };

  // Upward FoW Discovery
  const updateLuminanceExploration = (px: number, py: number) => {
    const size = GRID_SIZE;
    for (let dy = -fogRadius; dy <= fogRadius; dy++) {
      for (let dx = -fogRadius; dx <= fogRadius; dx++) {
        const tx = px + dx;
        const ty = py + dy;
        if (tx >= 0 && tx < size && ty >= 0 && ty < size) {
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist <= fogRadius) {
            if (gridExploredRef.current[ty]) {
              gridExploredRef.current[ty][tx] = true;
            }
          }
        }
      }
    }
  };

  // Keyboard and gamepad step movement with exact hazard detection
  const handlePlayerMove = (dx: number, dy: number, dir: 'N' | 'S' | 'E' | 'W') => {
    if (gameState !== 'PLAYING') return;

    playerDirection.current = dir;
    const targetX = playerGridX + dx;
    const targetY = playerGridY + dy;

    if (targetX < 0 || targetX >= GRID_SIZE || targetY < 0 || targetY >= GRID_SIZE) return;

    // Check spatial blocks
    const cellType = gridCellsRef.current[targetY]?.[targetX] || 0;
    if (cellType === 0) {
      logMessage(`Impacto de colisión de yeso en coordenadas sismológicas (${targetX}, ${targetY})`, 'WARNING');
      return; 
    }

    // Check blocker objects (furniture items blocker) except for starting pivot
    if (cellType === 4) {
      logMessage(`Accesorios obstructores bloquean el paso en cuadrícula (${targetX}, ${targetY})`, 'WARNING');
      return;
    }

    // Apply movement
    setPlayerGridX(targetX);
    setPlayerGridY(targetY);
    setStepsCount(prev => prev + 1);

    // Auto discover new fields
    updateLuminanceExploration(targetX, targetY);

    // Scroll camera viewport slightly with explorer movement automatically
    setViewportOffset(prev => ({
      x: (targetX * cameraZoom) - 200,
      y: (targetY * cameraZoom) - 200
    }));

    // Trigger Victory on Exit cell
    if (cellType === 5) {
      setGameState('VICTORY');
      logMessage("¡EXTRACCIÓN PROCEDURAL EXITOSA! Has alcanzado la cámara de extracción ASINC.", 'SUCCESS');
      return;
    }

    // HOLE PROXIMITY CRITICAL COLLISION ENGINE
    let steppedIntoHole = false;
    let fallbackName = '';
    
    getRooms().forEach(room => {
      room.items.forEach(it => {
        const nameLower = (it.name || '').toLowerCase();
        const isHole = it.char === '🕳️' || nameLower.includes('agujero') || nameLower.includes('fosa') || nameLower.includes('abismo') || nameLower.includes('vacío') || nameLower.includes('grieta') || nameLower.includes('hundimiento');
        if (isHole) {
          const ldx = targetX - it.x;
          const ldy = targetY - it.y;
          const distToHole = Math.sqrt(ldx * ldx + ldy * ldy);
          if (distToHole < 0.38) {
            steppedIntoHole = true;
            fallbackName = it.name;
          }
        }
      });
    });

    if (steppedIntoHole) {
      setGameState('FALLEN');
      setLastHoleStepped(fallbackName);
      logMessage(`Ruptura de Consistencia: Caída libre detectada en "${fallbackName}". Re-enlace sismológico requerido.`, 'CRITICAL');
    }
  };

  // Keybindings listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      
      const key = e.key.toLowerCase();
      if (key === 'w' || e.key === 'ArrowUp') handlePlayerMove(0, -1, 'N');
      else if (key === 's' || e.key === 'ArrowDown') handlePlayerMove(0, 1, 'S');
      else if (key === 'a' || e.key === 'ArrowLeft') handlePlayerMove(-1, 0, 'W');
      else if (key === 'd' || e.key === 'ArrowRight') handlePlayerMove(1, 0, 'E');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playerGridX, playerGridY, gameState]);

  // Click & Drag panning logic
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!canvasRef.current) return;
    isDragging.current = true;
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setViewportOffset(prev => ({
      x: prev.x - dx,
      y: prev.y - dy
    }));
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  // Grid Canvas inspector click
  const handleCanvasClick = (e: React.MouseEvent) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left + viewportOffset.x;
    const clickY = e.clientY - rect.top + viewportOffset.y;
    
    const gx = Math.floor(clickX / cameraZoom);
    const gy = Math.floor(clickY / cameraZoom);

    if (gx >= 0 && gx < GRID_SIZE && gy >= 0 && gy < GRID_SIZE) {
      setInspectCoordinates({ x: gx, y: gy });
      
      // Attempt to find any node placed on this cell
      const matchedNode = getNodes().find(node => {
        // Direct center matching
        if (node.x === gx && node.y === gy) return true;
        // Room boundary matching
        if (node.roomSize) {
          const halfW = Math.floor(node.roomSize.w / 2);
          const halfH = Math.floor(node.roomSize.h / 2);
          return gx >= node.x - halfW && gx <= node.x + halfW &&
                 gy >= node.y - halfH && gy <= node.y + halfH;
        }
        return false;
      });

      if (matchedNode) {
        setSelectedNodeId(matchedNode.id);
      } else {
        setSelectedNodeId(null);
      }
    }
  };

  // Canvas Repaint Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear and match container layout size
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#09090b'; // Cosmic Slate backdrop
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const zoom = cameraZoom;
    const scrollX = viewportOffset.x;
    const scrollY = viewportOffset.y;

    // Helper conversion to local screenspace coordinates
    const toScreen = (gx: number, gy: number) => ({
      x: gx * zoom - scrollX,
      y: gy * zoom - scrollY
    });

    // 1. Draw occupancy cells mapping
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const val = gridCellsRef.current[y]?.[x] || 0;
        const explored = !isFogOfWarEnabled || gridExploredRef.current[y]?.[x];
        if (!explored && val === 0) continue;

        const screen = toScreen(x, y);
        
        // Draw explored tile cells
        if (explored) {
          if (val === 1) { // corridor floor
            ctx.fillStyle = currentWorldType === 'OFICINAS' ? '#18181b' : '#041d24';
            ctx.fillRect(screen.x, screen.y, zoom, zoom);
            ctx.strokeStyle = '#27272a';
            ctx.strokeRect(screen.x, screen.y, zoom, zoom);
          } else if (val === 3) { // start room
            ctx.fillStyle = '#111827';
            ctx.fillRect(screen.x, screen.y, zoom, zoom);
            ctx.strokeStyle = '#374151';
            ctx.strokeRect(screen.x, screen.y, zoom, zoom);
          } else if (val === 2) { // structural room floor
            ctx.fillStyle = currentWorldType === 'OFICINAS' ? '#271c0c' : '#03202e';
            ctx.fillRect(screen.x, screen.y, zoom, zoom);
            ctx.strokeStyle = currentWorldType === 'OFICINAS' ? '#451a03' : '#083344';
            ctx.strokeRect(screen.x, screen.y, zoom, zoom);
          } else if (val === 4) { // blocker furniture props
            ctx.fillStyle = '#3f3f46';
            ctx.fillRect(screen.x, screen.y, zoom, zoom);
            ctx.strokeStyle = '#52525b';
            ctx.strokeRect(screen.x, screen.y, zoom, zoom);
          } else if (val === 5) { // Exit Portal gate
            // Red glowing finish line
            ctx.fillStyle = '#450a0a';
            ctx.fillRect(screen.x, screen.y, zoom, zoom);
            ctx.strokeStyle = '#ef4444';
            ctx.strokeRect(screen.x, screen.y, zoom, zoom);
            
            // Draw internal portal core
            ctx.fillStyle = '#f87171';
            ctx.beginPath();
            ctx.arc(screen.x + zoom / 2, screen.y + zoom / 2, zoom * 0.35, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Fog of war shadows
          ctx.fillStyle = 'rgba(9, 9, 11, 0.9)';
          ctx.fillRect(screen.x, screen.y, zoom, zoom);
        }
      }
    }

    // 2. Draw special rooms boundaries outlines
    getRooms().forEach((room) => {
      const isRoomSeen = !isFogOfWarEnabled || gridExploredRef.current[room.y]?.[room.x];
      if (!isRoomSeen) return;

      const screenTopLeft = toScreen(room.x, room.y);
      ctx.strokeStyle = currentWorldType === 'OFICINAS' ? '#f59e0b' : '#06b6d4';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(screenTopLeft.x, screenTopLeft.y, room.w * zoom, room.h * zoom);
      ctx.setLineDash([]);
      ctx.lineWidth = 1;

      // Draw custom prop items inside rooms
      room.items.forEach(it => {
        const isRevealedItem = !isFogOfWarEnabled || gridExploredRef.current[it.y]?.[it.x];
        if (!isRevealedItem) return;

        const pScreen = toScreen(it.x, it.y);
        const nameLower = (it.name || '').toLowerCase();
        const isHole = it.char === '🕳️' || nameLower.includes('agujero') || nameLower.includes('fosa') || nameLower.includes('abismo') || nameLower.includes('vacío') || nameLower.includes('grieta') || nameLower.includes('hundimiento');

        if (isHole) {
          // ADVANCED 2D RADIAL GRADIENT HOLE RENDERING ENGINE
          ctx.save();
          
          // Categorize and customize based on hole names
          let holeColor1 = '#09090b';
          let holeColor2 = '#000000';
          let ringColor = 'rgba(239, 68, 68, 0.4)'; // Red pulsing danger by default
          let relativeRadius = 0.44;

          if (nameLower.includes('abismo') || nameLower.includes('vacío')) {
            // Large depth abyss
            ringColor = 'rgba(239, 68, 68, 0.8)';
            relativeRadius = 0.49;
          } else if (nameLower.includes('grieta')) {
            // Cracks representation
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(pScreen.x, pScreen.y + zoom / 2);
            ctx.lineTo(pScreen.x + zoom * 0.4, pScreen.y + zoom * 0.2);
            ctx.lineTo(pScreen.x + zoom * 0.6, pScreen.y + zoom * 0.8);
            ctx.lineTo(pScreen.x + zoom, pScreen.y + zoom / 2);
            ctx.stroke();
            ctx.restore();
            return;
          } else if (nameLower.includes('hundimiento')) {
            // Sunken slab contour rings
            ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
            ctx.strokeRect(pScreen.x + zoom * 0.15, pScreen.y + zoom * 0.15, zoom * 0.7, zoom * 0.7);
            ctx.strokeRect(pScreen.x + zoom * 0.3, pScreen.y + zoom * 0.3, zoom * 0.4, zoom * 0.4);
            ctx.restore();
            return;
          } else if (nameLower.includes('drenaje')) {
            // Small mechanical pipe hole
            ringColor = 'rgba(234, 179, 8, 0.6)';
            relativeRadius = 0.25;
          }

          // Build pulsing radial depth shadow
          const pulse = 1 + 0.12 * Math.sin(Date.now() * 0.005);
          const currentRadius = zoom * relativeRadius * pulse;
          const cx = pScreen.x + zoom / 2;
          const cy = pScreen.y + zoom / 2;

          const grad = ctx.createRadialGradient(cx, cy, currentRadius * 0.1, cx, cy, currentRadius);
          grad.addColorStop(0, holeColor2);
          grad.addColorStop(0.7, '#020205');
          grad.addColorStop(1, '#0c0a09');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, currentRadius, 0, Math.PI * 2);
          ctx.fill();

          // External warning hazard ring outline
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, currentRadius + 1.5, 0, Math.PI * 2);
          ctx.stroke();

          // Anchor core symbol indicator
          ctx.fillStyle = '#ef4444';
          ctx.font = `bold ${zoom * 0.45}px monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⚡', cx, cy - 1);

          ctx.restore();
        } else {
          // Standard prop furniture/items drawing
          ctx.fillStyle = it.color || '#e2e8f0';
          ctx.font = `bold ${zoom * 0.6}px monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(it.char, pScreen.x + zoom / 2, pScreen.y + zoom / 2);
        }
      });
    });

    // 3. Draw graph debugger lines layer
    if (showNodeLines) {
      getEdges().forEach((edge) => {
        const fromN = nodesRef.current[edge.fromNodeId];
        const toN = nodesRef.current[edge.toNodeId];
        if (!fromN || !toN) return;

        const isEdgeVisible = !isFogOfWarEnabled || gridExploredRef.current[fromN.y]?.[fromN.x] || gridExploredRef.current[toN.y]?.[toN.x];
        if (!isEdgeVisible) return;

        const fromS = toScreen(fromN.x, fromN.y);
        const toS = toScreen(toN.x, toN.y);

        ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)'; // green trace lines
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fromS.x + zoom / 2, fromS.y + zoom / 2);
        ctx.lineTo(toS.x + zoom / 2, toS.y + zoom / 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      });
    }

    // 4. Draw graph node anchor points
    getNodes().forEach((node) => {
      const isNodeVisible = !isFogOfWarEnabled || gridExploredRef.current[node.y]?.[node.x];
      if (!isNodeVisible) return;

      const nScreen = toScreen(node.x, node.y);
      const cx = nScreen.x + zoom / 2;
      const cy = nScreen.y + zoom / 2;

      let radius = zoom * 0.24;
      let fillStyle = '#10b981'; // standard leaf normal node

      if (node.type === 'start') {
        fillStyle = '#3b82f6'; // blue
        radius = zoom * 0.35;
      } else if (node.type === 'exit') {
        fillStyle = '#ef4444'; // red exit
        radius = zoom * 0.35;
      } else if (node.type === 'structure') {
        fillStyle = '#f59e0b'; // amber structure room pivot
        radius = zoom * 0.28;
      }

      ctx.fillStyle = fillStyle;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      // Border circle for anchor points
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Show node ID tags if checked
      if (showNodeIds) {
        ctx.fillStyle = '#e4e4e7';
        ctx.font = '8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(node.id.replace('node_', ''), cx, cy - radius - 5);
      }
    });

    // 5. Draw interactive click inspection cell
    if (inspectCoordinates) {
      const inspectScreen = toScreen(inspectCoordinates.x, inspectCoordinates.y);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.strokeRect(inspectScreen.x, inspectScreen.y, zoom, zoom);
      ctx.lineWidth = 1;
    }

    // 6. Draw flashlight cone projection
    const pScreen = toScreen(playerGridX, playerGridY);
    const pX = pScreen.x + zoom / 2;
    const pY = pScreen.y + zoom / 2;

    ctx.save();
    const beamRadius = zoom * 4.5;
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

    // Semi transparent yellow cone overlay
    ctx.fillStyle = 'rgba(254, 240, 138, 0.08)';
    ctx.beginPath();
    ctx.moveTo(pX, pY);
    ctx.arc(pX, pY, beamRadius, beamAngleStart, beamAngleEnd);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 7. Draw Player character dot token
    ctx.fillStyle = '#fbbf24'; // beautiful explorer copper
    ctx.beginPath();
    ctx.arc(pX, pY, zoom * 0.38, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pX, pY, zoom * 0.38, 0, Math.PI * 2);
    ctx.stroke();

    // Small arrow pointing in camera direction
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    let ax = pX, ay = pY;
    const arrowOffset = zoom * 0.18;
    if (playerDirection.current === 'N') ay -= arrowOffset;
    else if (playerDirection.current === 'S') ay += arrowOffset;
    else if (playerDirection.current === 'E') ax += arrowOffset;
    else if (playerDirection.current === 'W') ax -= arrowOffset;

    ctx.arc(ax, ay, zoom * 0.12, 0, Math.PI * 2);
    ctx.fill();

  }, [
    playerGridX, playerGridY, cameraZoom, viewportOffset, showNodeLines, 
    showNodeIds, isFogOfWarEnabled, inspectCoordinates, currentWorldType, currentSeed, maxNodesLimit
  ]);

  // Initial build mapping on seed mount
  useEffect(() => {
    handleRegenerateMap();
  }, [currentSeed, maxNodesLimit]);

  // Auto calculated metrics metrics block
  const totalLeafNodes = getNodes().filter(n => n.type === 'leaf').length;
  
  // Calculate total props and holes on map dynamically
  let detectedHolesCount = 0;
  let detectedPropsCount = 0;
  getRooms().forEach(room => {
    room.items.forEach(it => {
      const nLower = (it.name || '').toLowerCase();
      const isHole = it.char === '🕳️' || nLower.includes('agujero') || nLower.includes('fosa') || nLower.includes('abismo') || nLower.includes('vacío') || nLower.includes('grieta') || nLower.includes('hundimiento');
      if (isHole) detectedHolesCount++;
      else detectedPropsCount++;
    });
  });

  // Total grid cells bounding box coverage mapping
  let minX = 100, maxX = 0, minY = 100, maxY = 0;
  let gridExploredCount = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (gridCellsRef.current[r]?.[c] !== 0) {
        if (c < minX) minX = c;
        if (c > maxX) maxX = c;
        if (r < minY) minY = r;
        if (r > maxY) maxY = r;
        gridExploredCount++;
      }
    }
  }
  const boundingWidth = Math.max(0, maxX - minX + 1);
  const boundingHeight = Math.max(0, maxY - minY + 1);
  const worldMeters = boundingWidth * boundingHeight * 16; // 4m x 4m tiles base sismológico

  // Teleport to inspection node
  const handleTeleportToInspection = () => {
    if (!inspectCoordinates) return;
    const val = gridCellsRef.current[inspectCoordinates.y]?.[inspectCoordinates.x] || 0;
    if (val === 0) {
      logMessage("Teletransporte cancelado: zona sólida (yeso estructural)", 'WARNING');
      return;
    }
    setPlayerGridX(inspectCoordinates.x);
    setPlayerGridY(inspectCoordinates.y);
    updateLuminanceExploration(inspectCoordinates.x, inspectCoordinates.y);
    setViewportOffset({
      x: (inspectCoordinates.x * cameraZoom) - 200,
      y: (inspectCoordinates.y * cameraZoom) - 200
    });
    logMessage(`Explorer reubicado sismográficamente en (${inspectCoordinates.x}, ${inspectCoordinates.y})`, 'SUCCESS');
  };

  // Teleport to specific node ID
  const handleTeleportToNodeId = (nid: string) => {
    const node = nodesRef.current[nid];
    if (!node) return;
    setPlayerGridX(node.x);
    setPlayerGridY(node.y);
    updateLuminanceExploration(node.x, node.y);
    setViewportOffset({
      x: (node.x * cameraZoom) - 200,
      y: (node.y * cameraZoom) - 200
    });
    setSelectedNodeId(nid);
    setInspectCoordinates({ x: node.x, y: node.y });
    logMessage(`Explorer reubicado en Nodo Pivot: ${nid} (${node.x}, ${node.y})`, 'SUCCESS');
  };

  // Manual seed trigger
  const handleApplySeed = () => {
    const parsed = parseInt(seedInput, 10);
    const cleanSeed = isNaN(parsed) ? 849204214 : parsed;
    setCurrentSeed(cleanSeed);
  };

  const handleRandomizeSeed = () => {
    const random = Math.floor(Math.random() * 899999999) + 100000000;
    setSeedInput(random.toString());
    setCurrentSeed(random);
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 text-slate-100 font-sans antialiased overflow-hidden select-none" id="sintonizador-viewport">
      {/* HEADER BAR COCKPIT */}
      <header className="flex flex-wrap items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-5 py-3 gap-3 z-10">
        <div className="flex items-center gap-3">
          <div className="bg-cyan-500/10 p-1.5 rounded border border-cyan-500/30">
            <Compass className="w-5 h-5 text-cyan-400 animate-spin" style={{ animationDuration: '6s' }} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-cyan-500 tracking-wider font-semibold">ASINC CORPORATION</span>
              <span className="bg-cyan-900/40 text-[10px] text-cyan-300 px-1.5 py-0.2 rounded border border-cyan-800/60">SIM v3.2</span>
            </div>
            <h1 className="text-sm font-semibold tracking-tight text-white leading-tight">PREPRODUCTION STUDIO: ECHOES OF LIMINALITY</h1>
          </div>
        </div>

        {/* TOP LEVEL SEED INTERACTIVE CONTROLS */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Biome Select */}
          <div className="flex items-center bg-zinc-950 rounded border border-zinc-800 p-1">
            <button 
              onClick={() => setCurrentWorldType('OFICINAS')}
              className={`px-3 py-1 text-xs font-mono rounded transition-all ${currentWorldType === 'OFICINAS' ? 'bg-amber-900/40 text-amber-300 border border-amber-800/60 font-semibold' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              OFICINAS (LEVEL 0)
            </button>
            <button 
              onClick={() => setCurrentWorldType('POOLROOMS')}
              className={`px-3 py-1 text-xs font-mono rounded transition-all ${currentWorldType === 'POOLROOMS' ? 'bg-cyan-900/40 text-cyan-300 border border-cyan-800/60 font-semibold' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              POOLROOMS (LEVEL 37)
            </button>
          </div>

          {/* Seed Input */}
          <div className="flex items-center gap-1.5 bg-zinc-950 px-2.5 py-1 rounded border border-zinc-800">
            <label className="text-[10px] font-mono text-zinc-500">SEMILLA:</label>
            <input 
              type="text" 
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              className="w-24 bg-transparent border-none text-xs font-mono font-semibold text-white focus:outline-none focus:ring-0 text-center"
            />
            <button 
              onClick={handleApplySeed}
              title="Apply manual seed input"
              className="text-zinc-400 hover:text-white transition-colors p-0.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={handleRandomizeSeed}
              title="Randomize seed value"
              className="text-cyan-400 hover:text-cyan-300 transition-colors text-[10px] font-mono px-1 border border-cyan-900 bg-cyan-950/40 rounded"
            >
              RND
            </button>
          </div>

          {/* Map reloader */}
          <button 
            onClick={() => handleRegenerateMap()}
            className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs px-3.5 py-1.5 rounded transition-all shadow-md shadow-cyan-950"
          >
            <RefreshCw className="w-4 h-4" /> RE-ENLAZAR
          </button>
        </div>
      </header>

      {/* CORE WORKSPACE GRID LAYOUT */}
      <div className="flex flex-1 flex-col lg:flex-row overflow-hidden">
        {/* LEFT WORKSPACE: CANVAS MAP GRAPH PLAYGROUND */}
        <div className="flex-1 flex flex-col bg-zinc-950 border-r border-zinc-800 relative min-h-[350px]">
          {/* CAMERA HUD ACCELERATORS */}
          <div className="absolute top-4 left-4 z-10 flex gap-2">
            {/* Zoom Controls */}
            <div className="flex items-center bg-zinc-900/90 rounded border border-zinc-800 p-1">
              <button 
                onClick={() => setCameraZoom(prev => Math.max(10, prev - 4))}
                className="p-1 text-zinc-400 hover:text-white transition"
                title="Zoom Out"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
              <span className="font-mono text-xs text-zinc-400 px-2 select-none">{cameraZoom}px</span>
              <button 
                onClick={() => setCameraZoom(prev => Math.min(48, prev + 4))}
                className="p-1 text-zinc-400 hover:text-white transition"
                title="Zoom In"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>

            {/* Fog switch */}
            <button 
              onClick={() => setIsFogOfWarEnabled(!isFogOfWarEnabled)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono transition border ${isFogOfWarEnabled ? 'bg-indigo-950/50 border-indigo-800/80 text-indigo-300' : 'bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:bg-zinc-800'}`}
              title="Toggle Fog of War (Visión Sismográfica)"
            >
              {isFogOfWarEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />} FoW
            </button>

            {/* Debug Line switches */}
            <button 
              onClick={() => setShowNodeLines(!showNodeLines)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono transition border ${showNodeLines ? 'bg-emerald-950/50 border-emerald-800/80 text-emerald-300' : 'bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:bg-zinc-800'}`}
            >
              <Network className="w-3.5 h-3.5" /> Grafo
            </button>
          </div>

          <div className="absolute top-4 right-4 z-10 flex items-center bg-red-950/20 border border-red-900/50 rounded px-2.5 py-1 gap-1.5 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-red-500"></span>
            <span className="text-[10px] font-mono text-red-400 tracking-wider">TELEMENTAL SENSOR ONLINE</span>
          </div>

          {/* RENDERING CANVAS PORT */}
          <div 
            ref={canvasContainerRef}
            className="flex-1 overflow-hidden relative cursor-grab active:cursor-grabbing bg-zinc-950"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <canvas 
              ref={canvasRef}
              width={GRID_SIZE * cameraZoom}
              height={GRID_SIZE * cameraZoom}
              onClick={handleCanvasClick}
              className="absolute left-0 top-0 block transition-transform duration-75 origin-top-left"
            />

            {/* INNER PLAY GAME CONTROLLER OVERLAYS */}
            {/* CRITICAL RETICULAR DEATH SCREEN IN HOLE */}
            {gameState === 'FALLEN' && (
              <div className="absolute inset-0 bg-black/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center select-none z-20">
                <div className="max-w-md p-6 bg-red-950/30 border border-red-500/40 rounded-lg shadow-2xl shadow-red-950 max-h-min animate-bounce">
                  <div className="bg-red-500/20 p-3 rounded-full border border-red-500/40 w-max mx-auto mb-4 text-red-400">
                    <Skull className="w-8 h-8" />
                  </div>
                  <h3 className="text-base font-mono font-bold tracking-wider text-red-500 mb-2">CRITICAL RETICULAR FAULT</h3>
                  <p className="text-xs text-red-300 mb-1 leading-relaxed">
                    Mapeo interrumpido: Caída libre detectada en vacío gravitacional inestable.
                  </p>
                  <p className="text-xs text-zinc-400 font-mono italic mb-4 bg-zinc-950/80 px-2 py-1.5 rounded border border-zinc-800">
                    Prop-origen: &quot;{lastHoleStepped}&quot;
                  </p>
                  <button 
                    onClick={() => handleRegenerateMap()}
                    className="w-full py-2 bg-red-700 hover:bg-red-600 text-white rounded text-xs font-mono font-semibold transition"
                  >
                    RE-ANCLAJE CUÁNTICO (NUEVO INTENTO)
                  </button>
                </div>
              </div>
            )}

            {/* VICTORY SCREEN EXTRACTION BANNER */}
            {gameState === 'VICTORY' && (
              <div className="absolute inset-0 bg-emerald-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center select-none z-20">
                <div className="max-w-md p-6 bg-zinc-900 border border-emerald-500/40 rounded-lg shadow-2xl shadow-emerald-950 animate-fade-in text-center">
                  <div className="bg-emerald-500/20 p-3 rounded-full border border-emerald-500/40 w-max mx-auto mb-4 text-emerald-400">
                    <ShieldCheck className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-mono font-bold text-emerald-400 mb-1">PREPRODUCTION SOLVED</h3>
                  <p className="text-xs text-slate-300 mb-4 leading-relaxed">
                    Sincronización bidimensional exitosa. El agente sismográfico sordo de ASINC cruzó el portal de extracción.
                  </p>
                  <div className="text-left bg-zinc-950/80 p-3 rounded border border-zinc-800 text-xs font-mono text-zinc-400 space-y-1.5 mb-4">
                    <div className="flex justify-between border-b border-zinc-900 pb-1 text-zinc-300">
                      <span>Resultado:</span> <span className="text-emerald-400 font-semibold">APROBADO</span>
                    </div>
                    <div>• Semilla: {currentSeed}</div>
                    <div>• Pasos caminados: {stepsCount}</div>
                    <div>• Salas visitadas: {totalStructuresPlaced}</div>
                  </div>
                  <button 
                    onClick={() => handleRandomizeSeed()}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-mono font-semibold transition"
                  >
                    NUEVA SEMILLA PROCEDURAL E INTERFAZ
                  </button>
                </div>
              </div>
            )}

            {/* MANUAL DIRECT CONTROL OVERLAY HUD PAD */}
            <div className="absolute bottom-4 left-4 z-10 bg-zinc-900/90 border border-zinc-800 px-3.5 py-3 rounded-md shadow-lg max-w-max">
              <span className="text-[9px] font-mono text-cyan-400 block mb-2 uppercase select-none tracking-wider font-semibold">DIRECCIONES EXPLORACIÓN</span>
              <div className="grid grid-cols-3 gap-2 w-max mx-auto">
                <div></div>
                <button 
                  onClick={() => handlePlayerMove(0, -1, 'N')} 
                  className="bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 p-1 rounded text-center text-xs font-mono font-bold"
                  title="Move North"
                >
                  W
                </button>
                <div></div>
                
                <button 
                  onClick={() => handlePlayerMove(-1, 0, 'W')} 
                  className="bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 p-1 rounded text-center text-xs font-mono font-bold"
                  title="Move West"
                >
                  A
                </button>
                <div className="flex items-center justify-center bg-zinc-950/80 rounded px-2 hover:cursor-pointer" title="Active Coordinate Center">
                  <span className="text-[10px] font-mono text-amber-500 font-bold">{playerGridX},{playerGridY}</span>
                </div>
                <button 
                  onClick={() => handlePlayerMove(1, 0, 'E')} 
                  className="bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 p-1 rounded text-center text-xs font-mono font-bold"
                  title="Move East"
                >
                  D
                </button>

                <div></div>
                <button 
                  onClick={() => handlePlayerMove(0, 1, 'S')} 
                  className="bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 p-1 rounded text-center text-xs font-mono font-bold"
                  title="Move South"
                >
                  S
                </button>
                <div></div>
              </div>
              <span className="text-[9px] text-zinc-500 block text-center mt-2 font-mono">O usa flechas / teclado</span>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE PANEL: TELEMETRY STATS & INSPECTOR DETALLE */}
        <div className="w-full lg:w-96 bg-zinc-950 flex flex-col overflow-y-auto">
          
          {/* A.S.I.N.C TELEMETRY METRIC CONSOLE */}
          <div className="p-4 border-b border-zinc-800 bg-zinc-950">
            <div className="flex items-center justify-between mb-3 text-cyan-400">
              <div className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider">
                <Activity className="w-4 h-4" /> ASINC TELEMETRY METRICS
              </div>
              <span className="text-[10.5px] font-mono text-emerald-500 bg-emerald-950/40 border border-emerald-900/60 px-1.5 py-0.5 rounded">
                AUDITORÍA OK
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono mb-2">
              <div className="p-2.5 bg-zinc-900/60 border border-zinc-800/80 rounded relative overflow-hidden group">
                <div className="absolute right-2 top-2 text-zinc-700 opacity-60">
                  <Network className="w-4 h-4" />
                </div>
                <span className="text-zinc-500 text-[9px] block">CANTIDAD NODOS</span>
                <span className="text-white text-base font-semibold block">{Object.keys(nodesRef.current).length}</span>
              </div>

              <div className="p-2.5 bg-zinc-900/60 border border-zinc-800/80 rounded relative overflow-hidden group">
                <div className="absolute right-2 top-2 text-zinc-700 opacity-60">
                  <Sliders className="w-4 h-4" />
                </div>
                <span className="text-zinc-500 text-[9px] block">PASILLOS (EDGES)</span>
                <span className="text-white text-base font-semibold block">{totalCorridorsGenerated}</span>
              </div>

              <div className="p-2.5 bg-zinc-900/60 border border-zinc-800/80 rounded relative overflow-hidden group">
                <div className="absolute right-2 top-2 text-zinc-700 opacity-60">
                  <DoorOpen className="w-4 h-4" />
                </div>
                <span className="text-zinc-500 text-[9px] block">SALAS ESPECIALES</span>
                <span className="text-white text-base font-semibold block">{totalStructuresPlaced}</span>
              </div>

              <div className="p-2.5 bg-zinc-900/60 border border-zinc-800/80 rounded relative overflow-hidden group">
                <div className="absolute right-2 top-2 text-zinc-700 opacity-60">
                  <Binary className="w-4 h-4" />
                </div>
                <span className="text-zinc-500 text-[9px] block">FRONTERAS (LEAF)</span>
                <span className="text-white text-base font-semibold block text-emerald-400">{totalLeafNodes}</span>
              </div>

              <div className="p-2.5 bg-zinc-900/60 border border-zinc-800/80 rounded relative overflow-hidden group">
                <div className="absolute right-2 top-2 text-zinc-700 opacity-60">
                  <Skull className="w-4 h-4 text-red-500" />
                </div>
                <span className="text-red-400 text-[9px] block">FOSAS (AGUJEROS)</span>
                <span className="text-red-400 text-base font-semibold block font-bold animate-pulse">{detectedHolesCount}</span>
              </div>

              <div className="p-2.5 bg-zinc-900/60 border border-zinc-800/80 rounded relative overflow-hidden group">
                <div className="absolute right-2 top-2 text-zinc-700 opacity-60">
                  <Box className="w-4 h-4" />
                </div>
                <span className="text-zinc-500 text-[9px] block">PROPS DECORACIÓN</span>
                <span className="text-white text-base font-semibold block">{detectedPropsCount}</span>
              </div>

              <div className="p-2.5 bg-zinc-900/60 border border-zinc-800/80 rounded relative overflow-hidden group">
                <div className="absolute right-2 top-2 text-zinc-700 opacity-60">
                  <Footprints className="w-4 h-4 text-amber-500" />
                </div>
                <span className="text-zinc-500 text-[9px] block">DISTANCIA CAMINADA</span>
                <span className="text-amber-400 text-sm font-semibold block">{stepsCount * 4} Metros</span>
              </div>

              <div className="p-2.5 bg-zinc-900/60 border border-zinc-800/80 rounded relative overflow-hidden group">
                <div className="absolute right-2 top-2 text-zinc-700 opacity-60">
                  <Sliders className="w-4 h-4" />
                </div>
                <span className="text-zinc-500 text-[9px] block">TAMAÑO MUNDIAL</span>
                <span className="text-white text-sm font-semibold block leading-tight">{worldMeters.toLocaleString()} m²</span>
              </div>
            </div>

            {/* ADITIONAL DEV PANEL SLIDERS FOR MAP DENSITY */}
            <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-md mt-2 space-y-3">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold font-mono text-zinc-400 uppercase">
                <Sliders className="w-3.5 h-3.5 text-cyan-400" /> FACTORES GENERALES DEL GENERADOR PROCEDURAL
              </div>
              
              <div>
                <div className="flex justify-between items-center text-[10px] font-mono text-zinc-400 mb-1">
                  <span>DENSIDAD MAXIMA GRAFO:</span>
                  <span className="text-cyan-400 font-bold">{maxNodesLimit} nodos</span>
                </div>
                <input 
                  type="range" 
                  min="30" 
                  max="160" 
                  value={maxNodesLimit}
                  onChange={(e) => setMaxNodesLimit(parseInt(e.target.value, 10))}
                  className="w-full h-1 bg-zinc-850 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-[10px] font-mono">
                <div>
                  <div className="text-zinc-500 mb-1">MIN LONG CORREDOR:</div>
                  <input 
                    type="number"
                    min="3"
                    max="8"
                    value={minCorridorLength}
                    onChange={(e) => setMinCorridorLength(Math.max(3, parseInt(e.target.value, 10) || 3))}
                    className="w-full bg-zinc-950 border border-zinc-850 p-1.5 rounded text-white text-xs select-text focus:outline-none focus:border-cyan-500 text-center"
                  />
                </div>
                <div>
                  <div className="text-zinc-500 mb-1">MAX LONG CORREDOR:</div>
                  <input 
                    type="number"
                    min="9"
                    max="18"
                    value={maxCorridorLength}
                    onChange={(e) => setMaxCorridorLength(Math.max(9, parseInt(e.target.value, 10) || 9))}
                    className="w-full bg-zinc-950 border border-zinc-850 p-1.5 rounded text-white text-xs select-text focus:outline-none focus:border-cyan-500 text-center"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* B. INSTANT COORDINATE INSPECTION REPORT & TELEPORTATION */}
          <div className="p-4 border-b border-zinc-800">
            <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-cyan-400 mb-3 uppercase tracking-wider">
              <Search className="w-4 h-4 animate-pulse" /> INSPECTOR COORDENADAS SISMOGRÁFICAS
            </div>

            {inspectCoordinates ? (
              <div className="p-3.5 bg-zinc-900 border border-zinc-800 rounded-md text-xs font-mono space-y-3">
                <div className="flex justify-between items-center text-zinc-400 pb-1.5 border-b border-zinc-800">
                  <span>Coordenada Local:</span>
                  <span className="text-amber-400 font-bold px-1.5 py-0.5 bg-zinc-950 rounded">
                    X: {inspectCoordinates.x} , Y: {inspectCoordinates.y}
                  </span>
                </div>

                {/* Inspect cell occupancy logic */}
                {(() => {
                  const val = gridCellsRef.current[inspectCoordinates.y]?.[inspectCoordinates.x] || 0;
                  let typeLabel = "FALSO TECHO / YESO MACIZO";
                  let styleClass = "text-zinc-500";
                  if (val === 1) { styleClass = "text-cyan-400"; typeLabel = "CORREDOR WALKABLE"; }
                  else if (val === 3) { styleClass = "text-sky-400 font-semibold"; typeLabel = "SALA SÍSMICA DE ENTRADA"; }
                  else if (val === 2) { styleClass = "text-amber-400 font-semibold"; typeLabel = "ESTRUCTURA DE HABITACIÓN"; }
                  else if (val === 4) { styleClass = "text-zinc-300"; typeLabel = "BLOQUE DE MUEBLES (OBSTÁCULO)"; }
                  else if (val === 5) { styleClass = "text-red-400 font-semibold animate-pulse"; typeLabel = "PÓRTICO DE EXTRACCIÓN SISMOGRÁFICA"; }
                  return (
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-500">Tipo Celda:</span>
                      <span className={styleClass}>{typeLabel}</span>
                    </div>
                  );
                })()}

                {/* Inspect if node selection is found */}
                {selectedNodeId && nodesRef.current[selectedNodeId] && (() => {
                  const n = nodesRef.current[selectedNodeId];
                  return (
                    <div className="space-y-1.5 border-t border-zinc-850 pt-2 text-[11px]">
                      <div>
                        <span className="text-zinc-500">ID Nodo:</span> <span className="text-white font-semibold">{n.id}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500">Tipo Grafo:</span> <span className="text-indigo-400 uppercase font-semibold">{n.type}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500">Nombre Lote:</span> <span className="text-zinc-300 font-medium">{n.structureType || 'Pasaje estándar'}</span>
                      </div>
                      {n.roomSize && (
                        <div>
                          <span className="text-zinc-500">Tamaño Sala:</span> <span className="text-emerald-400">{n.roomSize.w} x {n.roomSize.h} celdas</span>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Inspect if room details is found */}
                {(() => {
                  const matchedRoom = getRooms().find(r => {
                    return inspectCoordinates.x >= r.x && inspectCoordinates.x < r.x + r.w &&
                           inspectCoordinates.y >= r.y && inspectCoordinates.y < r.y + r.h;
                  });
                  if (!matchedRoom) return null;

                  const rarityColors = {
                    'COMMON': 'bg-zinc-800 text-zinc-300 border-zinc-700',
                    'UNCOMMON': 'bg-amber-950/40 text-amber-300 border-amber-900/60',
                    'RARE': 'bg-cyan-950/40 text-cyan-300 border-cyan-900/50',
                    'EXCEPTIONAL': 'bg-red-950/40 text-red-300 border-red-900/40 animate-pulse'
                  };

                  return (
                    <div className="border-t border-zinc-850 pt-2.5 text-[11px] space-y-2.5">
                      <div className="flex justify-between items-center">
                        <span className="text-emerald-400 font-semibold font-mono tracking-wide uppercase">HABITACIÓN DETECTADA</span>
                        <span className={`text-[9px] px-1.5 py-0.5 border rounded font-mono font-semibold ${rarityColors[matchedRoom.w >= 6 ? 'EXCEPTIONAL' : matchedRoom.w >= 5 ? 'RARE' : 'COMMON'] || rarityColors['COMMON']}`}>
                          SALA EXPANSÓMETRO
                        </span>
                      </div>
                      <div className="text-white font-bold text-xs">{matchedRoom.title}</div>
                      <p className="text-zinc-400 leading-normal italic text-[10.5px] bg-zinc-950 p-2 border border-zinc-850 rounded">
                        &quot;{matchedRoom.description}&quot;
                      </p>
                      {matchedRoom.items.length > 0 && (
                        <div>
                          <span className="text-zinc-500 block mb-1">Props sismográficos:</span>
                          <div className="bg-zinc-950 border border-zinc-850 p-1.5 rounded space-y-1 max-h-24 overflow-y-auto">
                            {matchedRoom.items.map((it, idx) => (
                              <div key={idx} className="flex items-center justify-between text-[10.5px]">
                                <span className="text-zinc-400">{it.name}</span>
                                <span className="font-mono" style={{ color: it.color }}>{it.char} ({it.x},{it.y})</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Teleport actions */}
                <button 
                  onClick={handleTeleportToInspection}
                  className="w-full flex items-center justify-center gap-1.5 bg-zinc-800 border border-zinc-700 hover:bg-zinc-750 text-white font-mono text-[11px] py-1.5 rounded transition"
                >
                  <Move className="w-3.5 h-3.5 text-cyan-400" /> TELETRANSPORTAR EXPLORADOR
                </button>
              </div>
            ) : (
              <div className="p-4 bg-zinc-900/40 border border-dashed border-zinc-800 rounded-md text-center text-xs text-zinc-500 font-mono">
                Haz click en cualquier celda revelada de la grilla 2D para auditar props, estructuras y teletransporte.
              </div>
            )}
          </div>

          {/* C. LOGS DE EVENTO PROCEDURAL - SYSTEM CONSOLE */}
          <div className="p-4 flex-1 flex flex-col min-h-[160px]">
            <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-zinc-400 mb-2 uppercase tracking-wide">
              <Terminal className="w-3.5 h-3.5 text-cyan-500" /> CONSOLA RETICULAR EN TIEMPO REAL
            </div>
            
            <div className="flex-1 bg-black/90 rounded border border-zinc-850 font-mono text-[10px] p-2.5 overflow-y-auto max-h-[300px] text-zinc-400 space-y-1.5 leading-normal select-text">
              {systemLogs.length === 0 ? (
                <div className="text-zinc-650 italic text-center py-4 text-[9.5px]">
                  Esperando pulsaciones del sismógrafo...
                </div>
              ) : (
                systemLogs.map((log, idx) => {
                  let badgeColor = "text-zinc-500";
                  if (log.type === "SUCCESS") badgeColor = "text-emerald-400";
                  else if (log.type === "WARNING") badgeColor = "text-amber-400";
                  else if (log.type === "CRITICAL") badgeColor = "text-red-500 font-bold animate-pulse";
                  return (
                    <div key={idx} className="border-b border-zinc-950 pb-1.5 select-text">
                      <span className="text-zinc-600 mr-1.5">[{log.time}]</span>
                      <span className={`${badgeColor} font-semibold mr-1.5`}>[{log.type}]</span>
                      <span className="text-slate-200">{log.msg}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
