import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldAlert, Wifi, RefreshCw, Volume2, Activity, Play, RotateCcw, 
  Settings, Check, Copy, FileCode, Sliders, Monitor, BatteryCharging, 
  HelpCircle, Eye, EyeOff, Radio, BookOpen, AlertTriangle
} from 'lucide-react';

interface FasePrototipadoTresProps {
  onOpenStudio?: () => void;
}

// -------------------------------------------------------------
// DATASETS DE ITEMS INTERACTIVOS ESPECÍFICOS POR BIOMA
// -------------------------------------------------------------
const itemsOficinas = [
  { 
    id: 'off_nota1', 
    type: 'NOTA', 
    x: 9.5, 
    y: 3.5, 
    label: 'PLANO SÍSMICO SEC-01', 
    title: 'REGISTRO DE ADJUDICACIÓN DE FRECUENCIA 1989', 
    category: 'ASINC OFICINAS', 
    collected: false, 
    text: 'VINCULACIÓN DEL TAPIZ MODULAR DE YESO:\n\nHemos estabilizado el suelo modular de yeso bajo una frecuencia sismográfica de 12.9Hz. Los inspectores de campo descubrieron que las mallas de cartón y tapices amarillos mostaza se reorganizan espontáneamente al apagarse las bobinas mecánicas primarias.\n\nADVERTENCIA: Si experimentas distorsiones visuales, localiza los disyuntores de pared (LED verde) e interactúa [E] para restablecer la fase.' 
  },
  { 
    id: 'off_nota2', 
    type: 'NOTA', 
    x: 18.5, 
    y: 9.5, 
    label: 'INFORME DE CONTROL OPERATIVO', 
    title: 'TRAJES ASINC HAZMAT Y BIO-SINTONÍA', 
    category: 'SOPORTE TÉCNICO', 
    collected: false, 
    text: 'MONITOREO DE PARANOIA ELECTROMAGNÉTICA:\n\nLos sensores integrados en el visor del casco miden la alteración sismográfica circundante. A mayor paranoia, mayor ritmo cardíaco (>120 BPM).\n\nPROCEDIMIENTO: No corras intermitentemente (SHIFT). La fricción estática contra la moqueta húmeda altera el traje. Deja reposar la dinamo [R] y permanece calmado en las esquinas.' 
  },
  { 
    id: 'off_nota3', 
    type: 'NOTA', 
    x: 4.5, 
    y: 15.5, 
    label: 'EXPEDICIÓN SECRETA AS-10', 
    title: 'DIARIO DE CAMPO // SOBRE EL ENTE CABLEADO', 
    category: 'INVESTIGACIÓN', 
    collected: false, 
    text: 'COMPORTAMIENTO HISTÓRICO DE "EL OBSERVADOR":\n\nLa anomalía que habita este laberinto de yeso mostaza es ciega, pero responde agudamente al ruido rítmico de pisadas sobre moqueta. Si es divisado directamente con tu linterna fluorescente [F], reaccionará asustándose temporalmente.\n\nCONSEJO: Utiliza la inductancia de la dinamo [R] para generar ráfagas magnéticas de baja frecuencia que empujen sutilmente la criatura fuera de tu pasillo.' 
  },
  { id: 'off_switch1', type: 'SWITCH', x: 13.5, y: 18.5, label: 'DISYUNTOR DE SOPORTE TRANS-01' },
  { id: 'off_switch2', type: 'SWITCH', x: 22.5, y: 2.5, label: 'FUSIBLE MAGNÉTICO COIL-02' }
];

const itemsPoolrooms = [
  { 
    id: 'pool_nota1', 
    type: 'NOTA', 
    x: 9.5, 
    y: 3.5, 
    label: 'EXPEDICIÓN SECTOR 04 // BAÑOS', 
    title: 'BITÁCORA DE COMUNICACIONES HÚMEDAS', 
    category: 'ASINC POOLROOMS', 
    collected: false, 
    text: 'ANÁLISIS DEL LÍQUIDO SUB-SUPERFICIAL:\n\nEl agua estéril que inunda estas cubas de azulejo blanco se mantiene en temperaturas agradables constantes. Carece por completo de algas u organismos vivos. El suelo está saturado pero permite un vadeo profundo.\n\nADVERTENCIA: El eco acústico de la bóveda magnifica las distancias. Cualquier chapoteo (SHIFT) se propaga al instante.' 
  },
  { 
    id: 'pool_nota2', 
    type: 'NOTA', 
    x: 18.5, 
    y: 9.5, 
    label: 'REGISTRO DE REFRACCIÓN CRÍTICA', 
    title: 'INSTRUCTION MANUAL // REFLEXIÓN DE AZULEJOS', 
    category: 'MANTENIMIENTO AS-04', 
    collected: false, 
    text: 'SOBRE EL ESPECTRO MARINO/ACUÁTICO:\n\nEn el Sector 04, la criatura se fusiona con las paredes esmaltadas blancas. Debido a los reflejos infinitos, se desplaza a una velocidad 1.5 veces superior por pasajes anegados de agua.\n\nDEFENSA INTEGRAL: El uso constante de la luz sobre las baldosas le causa un deslumbramiento refractivo. Sintonízalo de frente y retrocederá de inmediato hacia las fosas de filtración.' 
  },
  { 
    id: 'pool_nota3', 
    type: 'NOTA', 
    x: 4.5, 
    y: 15.5, 
    label: 'PROTOCOLO DE DRENAJE R-12', 
    title: 'COMPORTAMIENTO DE BOMBAS HIDRÁULICAS', 
    category: 'INGENIERÍA FLUIDOS', 
    collected: false, 
    text: 'SISTEMA DE FILTRACIÓN DE CLORO INTEGRADO:\n\nSi experimentas interferencia Gamma alta en el casco de buzo, significa que la circulación del agua se ha detenido. Busca los disyuntores de bombeo de acero inoxidable.\n\nSISTEMA: Al reactivar los dos interruptores mecánicos, forzarás el flujo y disiparás de forma inmediata la aberración electromagnética de las albercas.' 
  },
  { id: 'pool_switch1', type: 'SWITCH', x: 13.5, y: 18.5, label: 'DISYUNTOR DE BOMBA RECIRCULADORA 01' },
  { id: 'pool_switch2', type: 'SWITCH', x: 22.5, y: 2.5, label: 'CONTROL DE FILTRACIÓN PRINCIPAL 02' }
];

// -------------------------------------------------------------
// SEEDED PSEUDO-RANDOM NUMBER GENERATOR (LCG)
// -------------------------------------------------------------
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

// -------------------------------------------------------------
// TYPES & GRAPH DEFINITIONS
// -------------------------------------------------------------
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

export interface PhysicalLightFixture {
  id: string;
  x: number;
  y: number;
  type: 'FLUORESCENTE' | 'LÁMPARA' | 'EMERGENCIA' | 'PORTAL' | 'DESENCHUFADO';
  flickerType: 'STABLE' | 'SLOW_BZZZ' | 'SLOW_PULSE' | 'DECAYING' | 'SPARKING' | 'OFF';
  baseIntensity: number;
  intensity: number;
  color: string;
  sparkTimer: number;
  stateTimer: number;
}

// SPECIAL STRUCTURES REGISTRY DECLARATION
export interface StructureTemplate {
  type: string;
  title: string;
  desc: string;
  w: number;
  h: number;
  allowedNodeTypes: ('leaf' | 'normal')[];
  minRoomSize: { w: number; h: number };
  maxRoomSize: { w: number; h: number };
  rarity: 'COMMON' | 'UNCOMMON' | 'RARE' | 'EXCEPTIONAL';
  items: { x: number; y: number; char: string; color: string; name: string }[];
}

const STRUCTURE_TEMPLATES: StructureTemplate[] = [
  {
    type: 'LAB_VACIA',
    title: 'HABITACIÓN VACÍA',
    desc: 'Área estéril de moqueta o baldosa húmeda. El silencio retumba en los oídos.',
    w: 4, h: 4,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 3, h: 3 },
    maxRoomSize: { w: 6, h: 6 },
    rarity: 'COMMON',
    items: []
  },
  {
    type: 'HAB_MESA',
    title: 'HABITACIÓN CON MESA SOLITARIA',
    desc: 'Una mesa solitaria de melamina amarillenta en el centro geométrico de la sala.',
    w: 3, h: 3,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 3, h: 3 },
    maxRoomSize: { w: 5, h: 5 },
    rarity: 'COMMON',
    items: [
      { x: 0, y: 0, char: '┳', color: '#fbbf24', name: 'Mesa Solitaria' }
    ]
  },
  {
    type: 'HAB_MESAS_MULTI',
    title: 'SALA CON VARIAS MESAS',
    desc: 'Distribución modular de escritorios desmantelados y soporte de metal.',
    w: 5, h: 5,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 4, h: 4 },
    maxRoomSize: { w: 7, h: 7 },
    rarity: 'COMMON',
    items: [
      { x: -1, y: -1, char: '┳', color: '#fbbf24', name: 'Mesa Modular Norte' },
      { x: 1, y: 1, char: '┳', color: '#fbbf24', name: 'Mesa Modular Sur' },
      { x: -1, y: 1, char: '🪑', color: '#38bdf8', name: 'Silla de Oficina' },
      { x: 1, y: -1, char: '🪑', color: '#38bdf8', name: 'Silla de Oficina' }
    ]
  },
  {
    type: 'HAB_ARCHIVADORES',
    title: 'HABITACIÓN CON ARCHIVADORES',
    desc: 'Varios archivadores metálicos alineados, repletos de expedientes de observaciones sismológicas en blanco.',
    w: 4, h: 5,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 4, h: 4 },
    maxRoomSize: { w: 6, h: 6 },
    rarity: 'UNCOMMON',
    items: [
      { x: -1, y: -2, char: '█', color: '#71717a', name: 'Archivador Metálico A' },
      { x: 1, y: -2, char: '█', color: '#71717a', name: 'Archivador Metálico B' },
      { x: -1, y: 1, char: '█', color: '#71717a', name: 'Archivador Metálico C' }
    ]
  },
  {
    type: 'HAB_MUEBLES_ROTO',
    title: 'HABITACIÓN CON MUEBLES DAÑADOS',
    desc: 'Mobiliario administrativo fracturado por vibraciones de resonancia profunda.',
    w: 5, h: 4,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 4, h: 4 },
    maxRoomSize: { w: 6, h: 6 },
    rarity: 'UNCOMMON',
    items: [
      { x: 0, y: 0, char: '▞', color: '#f59e0b', name: 'Mesa Quebrada' },
      { x: -1, y: 1, char: '▲', color: '#ef4444', name: 'Páramo de Escombros' }
    ]
  },
  {
    type: 'MUEBLES_TRAP',
    title: 'ALMACÉN DE MUEBLES ATRAPADOS',
    desc: 'Archivadores y escritorios empotrados de cabeza en el yeso del techo.',
    w: 6, h: 6,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 5, h: 5 },
    maxRoomSize: { w: 8, h: 8 },
    rarity: 'RARE',
    items: [
      { x: -2, y: -2, char: '█', color: '#a1a1aa', name: 'Archivador Sepultado en Pared' },
      { x: 2, y: -2, char: '█', color: '#a1a1aa', name: 'Archivador Sepultado en Pared' },
      { x: -1, y: 2, char: '🪑', color: '#60a5fa', name: 'Silla Volcada Suspendida' },
      { x: 1, y: 1, char: '🪑', color: '#60a5fa', name: 'Escritorio Invertido en Techo' }
    ]
  },
  {
    type: 'AGUJEROS',
    title: 'SALA DE AGUJEROS INFINITOS',
    desc: 'Múltiples fosas negras cuadradas en el suelo apuntando directas al vacío.',
    w: 6, h: 6,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 5, h: 5 },
    maxRoomSize: { w: 8, h: 8 },
    rarity: 'EXCEPTIONAL',
    items: [
      { x: -1, y: -1, char: '🕳️', color: '#3f3f46', name: 'Agujero de Drenaje Abisal' },
      { x: 1, y: 1, char: '🕳️', color: '#3f3f46', name: 'Agujero de Drenaje Abisal' },
      { x: -1, y: 1, char: '🕳️', color: '#3f3f46', name: 'Agujero Primario de Ventilación' }
    ]
  },
  {
    type: 'HAB_MANTENIMIENTO',
    title: 'HABITACIÓN DE MANTENIMIENTO',
    desc: 'Filtros industriales y restos de válvulas neumáticas para presurización.',
    w: 5, h: 5,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 4, h: 4 },
    maxRoomSize: { w: 7, h: 7 },
    rarity: 'UNCOMMON',
    items: [
      { x: 0, y: -1, char: '⚙️', color: '#64748b', name: 'Válvula de Aire' },
      { x: 0, y: 1, char: '▒', color: '#475569', name: 'Depósito de Presión' }
    ]
  },
  {
    type: 'CHAMBER_TRANS',
    title: 'CÁMARA DE TRANSICIÓN FRÍA',
    desc: 'Zona de doble compuerta hermética de acero galvanizado con luces verdes de control.',
    w: 3, h: 5,
    allowedNodeTypes: ['leaf', 'normal'],
    minRoomSize: { w: 3, h: 4 },
    maxRoomSize: { w: 5, h: 7 },
    rarity: 'UNCOMMON',
    items: [
      { x: 0, y: -2, char: '▒', color: '#10b981', name: 'Filtro Despresurizador ASINC' },
      { x: 0, y: 2, char: '▒', color: '#10b981', name: 'Compuerta Hidráulica de Mantenimiento' }
    ]
  },
  {
    type: 'HAB_PANELES_ELEC',
    title: 'HABITACIÓN CON PANELES ELÉCTRICOS',
    desc: 'Unidades de control de fusibles con cableado de cobre expuesto.',
    w: 4, h: 4,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 3, h: 3 },
    maxRoomSize: { w: 6, h: 6 },
    rarity: 'COMMON',
    items: [
      { x: -1, y: -1, char: '🎛️', color: '#f59e0b', name: 'Panel Principal de Fusibles' },
      { x: 1, y: 1, char: '⚡', color: '#f59e0b', name: 'Disyuntor Abierto' }
    ]
  },
  {
    type: 'HAB_DESK_S_CHAIR',
    title: 'SALA CON ESCRITORIOS Y SILLAS',
    desc: 'Estaciones de trabajo de oficina vacías, alineadas sistemáticamente en cuadrícula.',
    w: 4, h: 5,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 3, h: 4 },
    maxRoomSize: { w: 6, h: 7 },
    rarity: 'COMMON',
    items: [
      { x: -1, y: -1, char: '┳', color: '#eab308', name: 'Escritorio con Cajones' },
      { x: -1, y: 0, char: '🪑', color: '#a8a29e', name: 'Silla Desgastada' }
    ]
  },
  {
    type: 'SALA_ALMACEN',
    title: 'HABITACIÓN DE ALMACENAMIENTO',
    desc: 'Cajas de cartón mojadas y cajones desorganizados abandonados aprisa.',
    w: 5, h: 5,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 4, h: 4 },
    maxRoomSize: { w: 7, h: 7 },
    rarity: 'COMMON',
    items: [
      { x: -1, y: -1, char: '📦', color: '#b45309', name: 'Caja de Suministros ASINC' },
      { x: 1, y: 1, char: '📦', color: '#b45309', name: 'Caja Sismográfica' }
    ]
  },
  {
    type: 'HAB_OFIC_DISPERSO',
    title: 'SALA CON ELEMENTOS DISPERSOS',
    desc: 'Papeles esparcidos, clips enormes de metal tirados en la moqueta húmeda.',
    w: 5, h: 6,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 4, h: 5 },
    maxRoomSize: { w: 7, h: 8 },
    rarity: 'COMMON',
    items: [
      { x: 0, y: -2, char: '📄', color: '#e2e8f0', name: 'Papeles Administrativos' },
      { x: -1, y: 1, char: '📄', color: '#e2e8f0', name: 'Registro Científico Roto' }
    ]
  },
  {
    type: 'OBSERVACION',
    title: 'SALA DE OBSERVACIÓN ACÚSTICA',
    desc: 'Visor de triple cristal templado facing a los pasajes traseros oscuros.',
    w: 5, h: 7,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 5, h: 5 },
    maxRoomSize: { w: 7, h: 8 },
    rarity: 'RARE',
    items: [
      { x: -1, y: -3, char: '🎛️', color: '#22d3ee', name: 'Osciloscopio Sismográfico' },
      { x: 1, y: -3, char: '📺', color: '#22d3ee', name: 'Monitor Monocromático de Tubo' },
      { x: 0, y: 0, char: '█', color: '#e2e8f0', name: 'Barrera Blindada de Observación' }
    ]
  },
  {
    type: 'HAB_SERVICIO',
    title: 'HABITACIÓN DE SERVICIO',
    desc: 'Casillero de intendencia empotrado con un carro oxidado de mantenimiento.',
    w: 4, h: 4,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 3, h: 3 },
    maxRoomSize: { w: 6, h: 6 },
    rarity: 'COMMON',
    items: [
      { x: 0, y: -1, char: '▒', color: '#a1a1aa', name: 'Carro de Intendencia' }
    ]
  },
  {
    type: 'DESTRUIDA',
    title: 'HABITACIÓN PARCIALMENTE COLAPSADA',
    desc: 'Grave colapso del falso techo. Escombros de yesería cortando esquinas.',
    w: 4, h: 4,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 3, h: 3 },
    maxRoomSize: { w: 5, h: 5 },
    rarity: 'UNCOMMON',
    items: [
      { x: -1, y: -1, char: '▞', color: '#f59e0b', name: 'Montículo de Polvareda y Metal' },
      { x: 1, y: 1, char: '▲', color: '#f59e0b', name: 'Soporte del Techo Fracturado' }
    ]
  },
  {
    type: 'VEHICULO_POLICIA',
    title: 'ÁREA DE DEPOSITADO: COCHE PATRULLA',
    desc: 'Un coche de policía local abandonado de los años 80, con luces parpadeantes rotas, encajonado de forma insólita en las oficinas de yeso sismográfico.',
    w: 6, h: 6,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 5, h: 5 },
    maxRoomSize: { w: 8, h: 8 },
    rarity: 'EXCEPTIONAL',
    items: [
      { x: 0, y: 0, char: '🚓', color: '#3b82f6', name: 'Patrullera Policial Atrapada' },
      { x: -2, y: -1, char: '⚠️', color: '#f59e0b', name: 'Cono de Tránsito Sismográfico' },
      { x: 2, y: 1, char: '⚠️', color: '#f59e0b', name: 'Cono de Tránsito Sismográfico' },
      { x: -1, y: 2, char: '🚧', color: '#ef4444', name: 'Barrera de Precaución ASINC' },
      { x: 1, y: -2, char: '🚧', color: '#ef4444', name: 'Barrera de Precaución ASINC' }
    ]
  },
  {
    type: 'VEHICULO_SERVICIO',
    title: 'HÁNGAR INDUSTRIAL: ASINC SERVICE MOBILE',
    desc: 'Una unidad de diagnóstico móvil de ASINC Corporation con equipamiento sismográfico sordo y herramientas pesadas.',
    w: 6, h: 6,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 5, h: 5 },
    maxRoomSize: { w: 8, h: 8 },
    rarity: 'EXCEPTIONAL',
    items: [
      { x: 0, y: 0, char: '🚐', color: '#e2e8f0', name: 'Unidad de Diagnóstico ASINC' },
      { x: -1, y: -2, char: '📦', color: '#b45309', name: 'Caja de Herramientas Eléctricas' },
      { x: 1, y: 2, char: '▒', color: '#64748b', name: 'Generador Diésel Neumático' },
      { x: 2, y: -1, char: '🚧', color: '#f59e0b', name: 'Barrera Metálica Amarilla' }
    ]
  },
  {
    type: 'ACCESO_BARRERAS',
    title: 'PUESTO DE ACCESO RIGIDIZADO',
    desc: 'Barreras de contención sismográfica y barricadas amarillas instaladas de urgencia para vigilar la distorsión.',
    w: 5, h: 5,
    allowedNodeTypes: ['leaf', 'normal'],
    minRoomSize: { w: 4, h: 4 },
    maxRoomSize: { w: 7, h: 7 },
    rarity: 'RARE',
    items: [
      { x: 0, y: 0, char: '🛑', color: '#ef4444', name: 'Contención de Paso Absoluto' },
      { x: -2, y: 0, char: '🚧', color: '#f59e0b', name: 'Valla de Seguridad Expansible' },
      { x: 2, y: 0, char: '🚧', color: '#f59e0b', name: 'Valla de Seguridad Expansible' },
      { x: 0, y: -1, char: '🎛️', color: '#10b981', name: 'Terminal de Controles de Acceso' }
    ]
  },
  {
    type: 'MANTENIMIENTO_ESPECIAL',
    title: 'CENTRO DE FILTRADO Y PRESURIZACIÓN',
    desc: 'Complejo de bobinas de cobre acopladas, turborreactores de ventilación y filtros neumáticos avanzados.',
    w: 5, h: 5,
    allowedNodeTypes: ['leaf'],
    minRoomSize: { w: 4, h: 4 },
    maxRoomSize: { w: 7, h: 7 },
    rarity: 'RARE',
    items: [
      { x: -1, y: -1, char: '⚙️', color: '#475569', name: 'Compresor Turborreactor' },
      { x: 1, y: 1, char: '⚡', color: '#fbbf24', name: 'Disyuntor Mecánico Principal' },
      { x: -2, y: 1, char: '▒', color: '#64748b', name: 'Cámara Hidrostática Húmeda' },
      { x: 2, y: -1, char: '⚙️', color: '#475569', name: 'Válvula Reguladora de Flujo' }
    ]
  }
];

// -------------------------------------------------------------
// ENRUTADOR/GENERADOR DETERMINISTA DE GEOMETRÍAS POR BIOMA
// -------------------------------------------------------------
const generateWorldGrid = (world: 'OFICINAS' | 'POOLROOMS', seedNum: number): number[][] => {
  const size = 100;
  const grid: number[][] = Array(size).fill(0).map(() => Array(size).fill(world === 'OFICINAS' ? 1 : 4));
  return grid;
};

export default function FasePrototipadoTres({ onOpenStudio }: FasePrototipadoTresProps) {
  // Configuración del juego y menús inmersivos
  const [gameState, setGameState] = useState<'BOOT' | 'PLAYING' | 'CAUGHT' | 'VICTORY' | 'FALLEN'>('BOOT');
  const [currentWorld, setCurrentWorld] = useState<'OFICINAS' | 'POOLROOMS'>('OFICINAS');
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [showDeveloperMeters, setShowDeveloperMeters] = useState<boolean>(false); // Oculto por defecto
  const [copied, setCopied] = useState<boolean>(false);
  
  // Parámetros de Generación Cuántica
  const [inputSeed, setInputSeed] = useState<string>("849204214");
  const [currentSeed, setCurrentSeed] = useState<number>(849204214);
  const [seedRegenerationActive, setSeedRegenerationActive] = useState<boolean>(false);

  // Atributos y equipamiento diegético
  const [flashlightBattery, setFlashlightBattery] = useState<number>(100);
  const [isFlashlightOn, setIsFlashlightOn] = useState<boolean>(true);
  const [isCompSyncActive, setIsCompSyncActive] = useState<boolean>(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState<boolean>(true);

  // Métricas del traje en el HUD
  const [paranoiaLevel, setParanoiaLevel] = useState<number>(8); // %
  const [heartRate, setHeartRate] = useState<number>(68); // BPM
  const [suitFrequency, setSuitFrequency] = useState<string>("B-12.9Hz");
  const [scanlinesActive, setScanlinesActive] = useState<boolean>(true);
  const [helmetVisorFrame, setHelmetVisorFrame] = useState<boolean>(true);
  
  // Mensajes de transmisiones de radio de campo (Lore)
  const [radioTransmission, setRadioTransmission] = useState<string>("SISTEMA DE SOPORTE VITAL INCORPORADO - A.S.I.N.C. MODEL 10");
  const [radioTimer, setRadioTimer] = useState<number>(0);

  // -------------------------------------------------------------
  // SISTEMA INTERACTIVO DIEGÉTICO (Notas científicas y disyuntores)
  // -------------------------------------------------------------
  const [activeNoteText, setActiveNoteText] = useState<{title: string; category: string; content: string} | null>(null);
  const [scoreItemsCollected, setScoreItemsCollected] = useState<number>(0);
  const [activeInteractivePrompt, setActiveInteractivePrompt] = useState<string | null>(null);
  const [activeInteractiveId, setActiveInteractiveId] = useState<string | null>(null);
  const [repairedBreakers, setRepairedBreakers] = useState<string[]>([]);

  // Referencias para el renderizador
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const animationFrameId = useRef<number | null>(null);
  const lastPlacedTemplateType = useRef<string>('');

  // Audios sintéticos mediante Web Audio API
  const audioCtxRef = useRef<AudioContext | null>(null);
  const humOscillator = useRef<OscillatorNode | null>(null);
  const humGain = useRef<GainNode | null>(null);
  const staticGain = useRef<GainNode | null>(null);

  // Datos de control de Teclado
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  // -------------------------------------------------------------
  // NUEVO MAPA PROCEDURAL BASADO EN GRAFOS (100x100)
  // -------------------------------------------------------------
  const mapGrid = useRef<number[][]>(generateWorldGrid('OFICINAS', 849204214));

  // Referencias para la estática de grafos y celdas
  const nodesRef = useRef<Record<string, GraphNode>>({});
  const edgesRef = useRef<Record<string, GraphEdge>>({});
  const roomsRef = useRef<Record<string, RoomStructure>>({});
  const gridCellsRef = useRef<number[][]>([]); // 0=wall, 1=corridor, 2=room, 3=start, 4=blocker, 5=exit
  const gridExploredRef = useRef<boolean[][]>([]);

  // Offsets de direcciones ortogonales sismográficas
  const dirOffsets = {
    N: { x: 0, y: -1 },
    S: { x: 0, y: 1 },
    E: { x: 1, y: 0 },
    W: { x: -1, y: 0 }
  };

  // Variables de posicionamiento del jugador (inicia en el centro sismológico 40.5, 40.5)
  const playerX = useRef<number>(40.5);
  const playerY = useRef<number>(40.5);
  const playerAngle = useRef<number>(0); 
  const flashlightCharge = useRef<number>(100);
  const movementOscillation = useRef<number>(0); // Para Cabeceo (Head bobbing) de cámara
  const movementSway = useRef<number>(0); // Para oscilación horizontal al virar
  const lastFootstepOscillation = useRef<number>(0); // Para temporizar el paso
  
  // Iluminación parpadeante global (Backrooms vibe)
  const ambientLightLevel = useRef<number>(1.0);
  const lightFlickerTimer = useRef<number>(0);

  // Personaje IA: El Espectro ("El Observador Rediseñado y Fotosensible")
  const enemyX = useRef<number>(55.5);
  const enemyY = useRef<number>(55.5);
  const enemyActive = useRef<boolean>(false);
  const enemySpeed = useRef<number>(0.016);
  const enemyOscillation = useRef<number>(0);
  const enemyPushedTimer = useRef<number>(0); // Cuando es iluminado de frente, retrocede

  // Personaje Aliado Red: "Sujeto de Reconocimiento Escolta" (P2P Peer)
  const ghostX = useRef<number>(42.5);
  const ghostY = useRef<number>(41.5);
  const ghostAngle = useRef<number>(Math.PI / 2);

  // Puntos de interés interactivos distribuidos en coordenadas específicas por bioma
  const itemsInteractivos = useRef<any[]>([]);

  // Sistema de iluminación física procedimental real
  const physicalLightsRef = useRef<Record<string, PhysicalLightFixture>>({});
  const activeLightsNearPlayer = useRef<PhysicalLightFixture[]>([]);

  // Scripts Técnicos de Unity 6 (Ocultos bajo Shift+L para ingeniería)
  const fileRegistry: Record<string, { fName: string; desc: string; code: string }> = {
    'ProceduralLiminalSystem.cs': {
      fName: 'ProceduralLiminalSystem.cs',
      desc: "Distribuidor determinista que interpreta mallas con exclusión mutua para rendimiento en Unity 6.",
      code: `using UnityEngine;
using System.Collections.Generic;

public class ProceduralLiminalSystem : MonoBehaviour {
    [SerializeField] private int thresholdSeed = 849204214;
    [SerializeField] private List<GameObject> segmentPrefabs;

    public void GenerateLiminalChunk(Vector3 pivot) {
        Random.InitState(thresholdSeed);
        int index = Random.Range(0, segmentPrefabs.Count);
        GameObject segment = Instantiate(segmentPrefabs[index], pivot, Quaternion.identity);
        segment.transform.parent = this.transform;
    }
}`
    },
    'BiosensorVisualPerception.cs': {
      fName: 'BiosensorVisualPerception.cs',
      desc: "Implementa el sensor asíncrono para la presencia espectral, midiendo aberraciones cromáticas por rayos.",
      code: `using UnityEngine;

public class BiosensorVisualPerception : MonoBehaviour {
    public float sensorRadius = 24.5f;
    public Transform subjectTarget;

    private void UpdateSubjectTracking() {
        float distance = Vector3.Distance(transform.position, subjectTarget.position);
        if (distance < sensorRadius) {
            TriggerVibrationHum(1.0f - (distance / sensorRadius));
        }
    }
}`
    }
  };

  const [selectedFile, setSelectedFile] = useState<string>('ProceduralLiminalSystem.cs');

  // Transmisión de radio aleatoria
  const triggerRadioBroadcast = () => {
    const broadcasts = [
      "TRANS: 'Unidad de Reconocimiento... ¿Sigue ahí? La estática en las alfombras está aumentando...'",
      "ADVERTENCIA: Anomalía sísmica detectada en la consistencia sólida del yeso",
      "SOPORTE: Sensores del traje detectan ritmo de sístole inestable a corta distancia",
      "SOPORTE: Módulo auxiliar P2P sincronizando coordenadas con el segundo operario",
      "TRANS: 'No corras con fuerza... te monitoriza mediante las vibraciones hidráulicas del suelo...'",
      "SISTEMA: Cargador dinamo manual [R] listo para inductancia de bobina",
      "A.S.I.N.C.: Protocolo de trazo cerrado activo. Registra todas las microfichas de campo."
    ];
    const index = Math.floor(Math.random() * broadcasts.length);
    setRadioTransmission(broadcasts[index]);
  };

  // Helper de validación de pasillo
  const canPlaceCorridorAndNode = (
    fromNodeId: string,
    dir: 'N' | 'S' | 'E' | 'W',
    length: number
  ): boolean => {
    const fromNode = nodesRef.current[fromNodeId];
    if (!fromNode) return false;

    const fromX = fromNode.x;
    const fromY = fromNode.y;
    const offset = dirOffsets[dir];

    let roomRadius = 0;
    if (fromNodeId === 'start') {
      roomRadius = 2; // start room is 5x5
    } else if (fromNode.roomSize) {
      const dirIsVertical = (dir === 'N' || dir === 'S');
      const size = dirIsVertical ? fromNode.roomSize.h : fromNode.roomSize.w;
      roomRadius = Math.floor(size / 2);
    }

    if (length <= roomRadius) {
      return false;
    }

    for (let i = 1; i <= length; i++) {
      const cx = fromX + offset.x * i;
      const cy = fromY + offset.y * i;

      if (cx < 3 || cx >= 97 || cy < 3 || cy >= 97) {
        return false;
      }

      if (i <= roomRadius) {
        continue;
      }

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
        
        if (isNeighborInOwnRoom) {
          continue;
        }

        if (gridCellsRef.current[ny] && gridCellsRef.current[ny][nx] !== 0) {
          return false;
        }
      }
    }

    return true;
  };

  // Helper de validación de traslape de salas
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

    if (startX < 3 || endX >= 97 || startY < 3 || endY >= 97) {
      return false;
    }

    const incomingEdgeCells = new Set<string>();
    node.connectedEdges.forEach((edgeId: string) => {
      const edge = edgesRef.current[edgeId];
      if (edge) {
        edge.cells.forEach((c: any) => {
          incomingEdgeCells.add(`${c.x},${c.y}`);
        });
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

  // Helper de creación de bifurcaciones
  const sproutBranchFromNode = (
    fromNodeId: string, 
    rng: SeededRandom, 
    customLength?: number
  ): string | null => {
    const fromNode = nodesRef.current[fromNodeId];
    if (!fromNode) return null;

    const dirs: ('N' | 'S' | 'E' | 'W')[] = ['N', 'S', 'E', 'W'];
    for (let i = dirs.length - 1; i > 0; i--) {
      const j = rng.nextInt(0, i);
      [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
    }

    for (const dir of dirs) {
      const len = customLength || rng.nextInt(5, 11);
      
      if (canPlaceCorridorAndNode(fromNodeId, dir, len)) {
        const offset = dirOffsets[dir];
        const cells: { x: number; y: number }[] = [];
        
        for (let i = 1; i <= len; i++) {
          const cx = fromNode.x + offset.x * i;
          const cy = fromNode.y + offset.y * i;
          if (gridCellsRef.current[cy] && gridCellsRef.current[cy][cx] === 0) {
            gridCellsRef.current[cy][cx] = 1; // Walkable corridor
          }
          cells.push({ x: cx, y: cy });
        }

        const nX = fromNode.x + offset.x * len;
        const nY = fromNode.y + offset.y * len;
        if (gridCellsRef.current[nY]) {
          gridCellsRef.current[nY][nX] = 3; 
        }

        const edgeId = `corr_${fromNodeId}_to_${nX}_${nY}`;
        const newEdge = {
          id: edgeId,
          fromNodeId: fromNodeId,
          toNodeId: `node_${nX}_${nY}`,
          direction: dir,
          length: len,
          cells: cells
        };

        const newNodeId = `node_${nX}_${nY}`;
        const newNode = {
          id: newNodeId,
          x: nX,
          y: nY,
          type: 'leaf' as const,
          depth: fromNode.depth + 1,
          isExpanded: false,
          connectedEdges: [edgeId]
        };

        nodesRef.current[newNodeId] = newNode;
        edgesRef.current[edgeId] = newEdge;
        fromNode.connectedEdges.push(edgeId);

        if (fromNode.type === 'leaf' && fromNode.connectedEdges.length > 1) {
          fromNode.type = 'normal';
        }

        return newNodeId;
      }
    }

    return null;
  };

  // Helper de colocación de estructuras
  const placeStructureOnLeafNode = (nodeId: string, rng: SeededRandom): boolean => {
    const node = nodesRef.current[nodeId];
    if (!node || node.type === 'start' || node.type === 'exit' || node.type === 'structure') {
      return false;
    }

    // Mezclar los templados de manera determinista basados en el generador para probar compatibilidad
    const templatesShuffled = [...STRUCTURE_TEMPLATES];
    for (let i = templatesShuffled.length - 1; i > 0; i--) {
      const j = rng.nextInt(0, i);
      const temp = templatesShuffled[i];
      templatesShuffled[i] = templatesShuffled[j];
      templatesShuffled[j] = temp;
    }

    // Encontrar el primer templado compatible que cumpla rigurosamente con todas las validaciones de Fase 2:
    // - Compatibilidad con el tipo de nodo (allowedNodeTypes).
    // - Tamaños límites de estructura (minRoomSize y maxRoomSize).
    // - Ausencia absoluta de superposición con pasillos y otras salas (canPlaceRoom).
    // - Prevención de semejanza consecutiva repitiendo el mismo tipo (filtro lastPlacedTemplateType).
    let selectedTemplate: StructureTemplate | null = null;
    for (const temp of templatesShuffled) {
      // 1. Evitar repetición inmediata del mismo tipo de estructura si hay variedad para escoger
      if (temp.type === lastPlacedTemplateType.current && templatesShuffled.length > 2) {
        continue;
      }
      
      // 2. Comprobar que el tipo de nodo actual es aceptado por esta estructura
      const isNodeTypeAllowed = temp.allowedNodeTypes.includes(node.type as 'leaf' | 'normal');
      if (!isNodeTypeAllowed) {
        continue;
      }

      // 3. Comprobar límites de tamaño definidos
      const isSizeWithinBounds = 
        temp.w >= temp.minRoomSize.w && temp.w <= temp.maxRoomSize.w &&
        temp.h >= temp.minRoomSize.h && temp.h <= temp.maxRoomSize.h;
      if (!isSizeWithinBounds) {
        continue;
      }

      // 4. Validar colisión física y espacial real en la cuadrícula de celdas
      if (canPlaceRoom(nodeId, temp.w, temp.h)) {
        selectedTemplate = temp;
        break;
      }
    }

    // Si falló por restricción de tipo o repetición, intentamos nuevamente de modo relajado pero sosteniendo dimensiones y colisiones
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
            gridCellsRef.current[y][x] = 2; // Special Structure floor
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
            gridCellsRef.current[it.y][it.x] = 4; // Blocker item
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

  // -------------------------------------------------------------
  // ACCIONES DE GENERACIÓN DE LUCES PROCEDURALES COHERENTES
  // -------------------------------------------------------------
  const generateLightsForEdge = (
    edge: GraphEdge, 
    rng: SeededRandom, 
    worldType: 'OFICINAS' | 'POOLROOMS'
  ) => {
    const isCorridorFunctional = rng.next() < 0.60;
    edge.cells.forEach((cell, cellIdx) => {
      if (cellIdx % 4 === 2) {
        const lightId = `light_edge_${edge.id}_${cellIdx}`;
        let type: 'FLUORESCENTE' | 'LÁMPARA' | 'EMERGENCIA' | 'PORTAL' | 'DESENCHUFADO' = 'FLUORESCENTE';
        let flickerType: 'STABLE' | 'SLOW_BZZZ' | 'SLOW_PULSE' | 'DECAYING' | 'SPARKING' | 'OFF' = 'STABLE';
        let baseIntensity = 1.0;
        let color = worldType === 'POOLROOMS' ? 'rgb(204, 251, 241)' : 'rgb(240, 235, 195)';

        if (rng.next() < 0.50) {
          flickerType = 'OFF';
          baseIntensity = 0.0;
        } else {
          if (isCorridorFunctional) {
            if (rng.next() < 0.05) {
              flickerType = 'SLOW_BZZZ';
            }
          } else {
            const corridorType = rng.nextInt(1, 3);
            if (corridorType === 1) {
              flickerType = 'OFF';
              baseIntensity = 0;
            } else if (corridorType === 2) {
              type = 'DESENCHUFADO';
              flickerType = 'OFF';
              baseIntensity = 0;
            } else {
              const subType = rng.nextInt(1, 4);
              if (subType === 1) {
                flickerType = 'DECAYING';
              } else if (subType === 2) {
                flickerType = 'SPARKING';
                type = 'EMERGENCIA';
                color = 'rgb(239, 68, 68)';
                baseIntensity = 0.8;
              } else if (subType === 3) {
                flickerType = 'SLOW_PULSE';
                baseIntensity = 0.6;
              } else {
                flickerType = 'SLOW_BZZZ';
                baseIntensity = 0.7;
              }
            }
          }

          // REQUERIMIENTO: Reducir un 5% a 15% la intensidad en el 30% de las luces encendidas
          if (baseIntensity > 0 && flickerType !== 'OFF') {
            if (rng.next() < 0.30) {
              const diminution = 0.05 + rng.next() * 0.10; // 5% a 15%
              baseIntensity *= (1 - diminution);
            }
          }
        }

        physicalLightsRef.current[lightId] = {
          id: lightId,
          x: cell.x,
          y: cell.y,
          type,
          flickerType,
          baseIntensity,
          intensity: baseIntensity,
          color,
          sparkTimer: 0,
          stateTimer: rng.next() * 10,
        };
      }
    });
  };

  const generateLightsForNode = (
    node: GraphNode, 
    rng: SeededRandom, 
    worldType: 'OFICINAS' | 'POOLROOMS'
  ) => {
    const lightId = `light_node_${node.id}`;
    if (node.type === 'start') {
      let baseIntensity = 1.1;
      // Tratar la luz del nodo start de la misma forma para su 30% de probabilidad
      if (rng.next() < 0.30) {
        const diminution = 0.05 + rng.next() * 0.10;
        baseIntensity *= (1 - diminution);
      }

      physicalLightsRef.current[lightId] = {
        id: lightId,
        x: node.x,
        y: node.y,
        type: 'FLUORESCENTE',
        flickerType: 'STABLE',
        baseIntensity: baseIntensity,
        intensity: baseIntensity,
        color: worldType === 'POOLROOMS' ? 'rgb(204, 251, 241)' : 'rgb(240, 235, 195)',
        sparkTimer: 0,
        stateTimer: rng.next() * 5,
      };
      return;
    }
    if (node.type === 'exit') {
      physicalLightsRef.current[lightId] = {
        id: lightId,
        x: node.x,
        y: node.y,
        type: 'PORTAL',
        flickerType: 'SLOW_PULSE',
        baseIntensity: 1.5,
        intensity: 1.5,
        color: 'rgb(56, 189, 248)',
        sparkTimer: 0,
        stateTimer: 0,
      };
      return;
    }

    const isNodeFunctional = rng.next() < 0.75;
    let type: 'FLUORESCENTE' | 'LÁMPARA' | 'EMERGENCIA' | 'PORTAL' | 'DESENCHUFADO' = 'FLUORESCENTE';
    let flickerType: 'STABLE' | 'SLOW_BZZZ' | 'SLOW_PULSE' | 'DECAYING' | 'SPARKING' | 'OFF' = 'STABLE';
    let baseIntensity = 1.0;
    let color = worldType === 'POOLROOMS' ? 'rgb(204, 251, 241)' : 'rgb(240, 235, 195)';

    // Al menos 50% de probabilidad de luz apagada al azar en nodos ordinarios
    if (rng.next() < 0.50) {
      flickerType = 'OFF';
      baseIntensity = 0;
    } else {
      if (!isNodeFunctional) {
        const badNodeType = rng.nextInt(1, 3);
        if (badNodeType === 1) {
          flickerType = 'OFF';
          baseIntensity = 0;
        } else if (badNodeType === 2) {
          flickerType = 'SPARKING';
          color = 'rgb(239, 68, 68)';
        } else {
          flickerType = 'DECAYING';
        }
      }

      // REQUERIMIENTO: Reducir un 5% a 15% la intensidad en el 30% de las luces encendidas
      if (baseIntensity > 0 && flickerType !== 'OFF') {
        if (rng.next() < 0.30) {
          const diminution = 0.05 + rng.next() * 0.10; // 5% a 15%
          baseIntensity *= (1 - diminution);
        }
      }
    }

    physicalLightsRef.current[lightId] = {
      id: lightId,
      x: node.x,
      y: node.y,
      type,
      flickerType,
      baseIntensity,
      intensity: baseIntensity,
      color,
      sparkTimer: 0,
      stateTimer: rng.next() * 10,
    };
  };

  const generateLightsForRoom = (
    room: RoomStructure, 
    rng: SeededRandom, 
    worldType: 'OFICINAS' | 'POOLROOMS'
  ) => {
    const lightId = `light_room_${room.id}`;
    const roomCenterX = room.x + Math.floor(room.w / 2);
    const roomCenterY = room.y + Math.floor(room.h / 2);

    const color = worldType === 'POOLROOMS' ? 'rgb(103, 232, 249)' : 'rgb(251, 191, 36)';
    const rType = worldType === 'POOLROOMS' ? 'FLUORESCENTE' : 'LÁMPARA';
    let rFlicker: 'STABLE' | 'SLOW_BZZZ' | 'SLOW_PULSE' | 'DECAYING' | 'SPARKING' | 'OFF' = 'STABLE';
    let baseIntensity = 1.2;
    if (rng.next() < 0.50) {
      rFlicker = 'OFF';
      baseIntensity = 0.0;
    } else {
      rFlicker = rng.next() < 0.88 ? 'STABLE' : 'SLOW_BZZZ';

      // REQUERIMIENTO: Reducir un 5% a 15% la intensidad en el 30% de las luces encendidas
      if (baseIntensity > 0) {
        if (rng.next() < 0.30) {
          const diminution = 0.05 + rng.next() * 0.10; // 5% a 15%
          baseIntensity *= (1 - diminution);
        }
      }
    }

    physicalLightsRef.current[lightId] = {
      id: lightId,
      x: roomCenterX,
      y: roomCenterY,
      type: rType,
      flickerType: rFlicker,
      baseIntensity: baseIntensity,
      intensity: baseIntensity,
      color,
      sparkTimer: 0,
      stateTimer: rng.next() * 10,
    };
  };

  // -------------------------------------------------------------
  // RECONSTRUIR EL MAPA PROCEDURAL SEGÚN LA SEMILLA CUÁNTICA EN BIOMA DETECTADO
  // -------------------------------------------------------------
  const rebuildLiminalLevel = (seedNum: number, targetWorld: 'OFICINAS' | 'POOLROOMS' = currentWorld) => {
    setSeedRegenerationActive(true);
    triggerRadioBroadcast();
    
    // Guardar el bioma en el estado principal
    setCurrentWorld(targetWorld);

    // 1. Inicializar la cuadrícula de 100x100
    const grid: number[][] = [];
    const explored: boolean[][] = [];
    for (let r = 0; r < 100; r++) {
      grid.push(Array(100).fill(0));
      explored.push(Array(100).fill(false));
    }
    gridCellsRef.current = grid;
    gridExploredRef.current = explored;

    nodesRef.current = {};
    edgesRef.current = {};
    roomsRef.current = {};

    // 2. Colocar nodo inicial de control en el punto medio (40, 40)
    const startX = 40;
    const startY = 40;
    const startNodeId = 'start';
    const startNode: GraphNode = {
      id: startNodeId,
      x: startX,
      y: startY,
      type: 'start',
      depth: 0,
      isExpanded: true,
      connectedEdges: []
    };
    nodesRef.current[startNodeId] = startNode;

    // Tallar el espacio inicial protegido de 5x5
    for (let r = startY - 2; r <= startY + 2; r++) {
      for (let c = startX - 2; c <= startX + 2; c++) {
        gridCellsRef.current[r][c] = 3;
      }
    }

    // 3. Extender el grafo procedural determinista de forma masiva
    const rng = new SeededRandom(seedNum);
    const queue: string[] = [startNodeId];
    let spawnedCount = 0;
    const maxNodesToSpawn = 70; // Control de embaldosado coherente

    while (queue.length > 0 && spawnedCount < maxNodesToSpawn) {
      const currentNodeId = queue.shift()!;
      if (!nodesRef.current[currentNodeId]) continue;

      const branchesToTry = currentNodeId === 'start' ? rng.nextInt(3, 4) : rng.nextInt(1, 3);
      for (let i = 0; i < branchesToTry; i++) {
        const resultNodeId = sproutBranchFromNode(currentNodeId, rng);
        if (resultNodeId) {
          spawnedCount++;
          queue.push(resultNodeId);

          // REGLA NUEVA NUEVA: Cada 5 nodos creados por el algoritmo, se coloca una estructura especial inmediatamente para aumentar frecuencia
          if (spawnedCount % 5 === 0) {
            placeStructureOnLeafNode(resultNodeId, rng);
          }
        }
      }
    }

    // 4. Ubicar estructuras especiales en nodos hoja aleatorios adicionales para garantizar rellenado pleno
    const leafNodes = Object.values(nodesRef.current).filter(
      (n: any) => n.type === 'leaf' && n.id !== 'start'
    );
    leafNodes.forEach((leaf: any, idx: number) => {
      if (idx % 2 === 0) { // Mayor frecuencia para evitar el vacío
        placeStructureOnLeafNode(leaf.id, rng);
      }
    });

    // 5. Asignar el Portal de Salida Sismográfico en el nodo más profundo
    const leaves = Object.values(nodesRef.current).filter((n: any) => n.type === 'leaf');
    leaves.sort((a: any, b: any) => b.depth - a.depth);
    const deepestNode = leaves[0] as any;
    if (deepestNode) {
      deepestNode.type = 'exit';
      gridCellsRef.current[deepestNode.y][deepestNode.x] = 5; // Código de Portal de Extracción
    }

    // 6. Traducir el mapa lógico de 100x100 a bloques de Raycasting para renderizado 3D alternante
    const finalMapGrid: number[][] = [];
    for (let r = 0; r < 100; r++) {
      const row: number[] = [];
      for (let c = 0; c < 100; c++) {
        const logicalCell = gridCellsRef.current[r][c];
        if (logicalCell === 1 || logicalCell === 2 || logicalCell === 3 || logicalCell === 5 || logicalCell === 4) {
          row.push(0); // Espacio transitable en Raycasting (Sin muro físico, renders decorators in 3D 2.5D instead)
        } else {
          // Bloque sólido determinista según biomas
          if (targetWorld === 'OFICINAS') {
            const cellVal = (r * c + seedNum) % 17;
            if (cellVal === 2 && (r + c) % 4 === 0) {
              row.push(2); // Yeso Cemento
            } else if (cellVal === 5 && r % 3 === 0) {
              row.push(3); // Yeso Metalizado
            } else {
              row.push(1); // Yeso Directo Amarillo
            }
          } else {
            // POOLROOMS
            const cellVal = (r * c + seedNum) % 13;
            if ((cellVal === 5 || cellVal === 9) && (r + c) % 5 === 0) {
              row.push(5); // Columnas turquesa de azulejo
            } else {
              row.push(4); // Bloques blancos esmaltados
            }
          }
        }
      }
      finalMapGrid.push(row);
    }
    mapGrid.current = finalMapGrid;

    // 7. Instanciar microfichas (notas) y disyuntores mecánicos dentro de las salas especiales ubicadas por los grafos
    const roomsList = Object.values(roomsRef.current);
    const itemsList: any[] = [];
    
    const notesSource = targetWorld === 'OFICINAS' ? [
      {
        id: 'off_nota1',
        type: 'NOTA' as const,
        label: 'A.S.I.N.C. MICRO-REGISTRO 01',
        title: 'ESTUDIO DE TENSIONES MODULARES MURALES',
        category: 'A.S.I.N.C. INGENIERÍA',
        text: 'ANÁLISIS DEL TAPIZ DE YESO AMARILLO:\n\nHemos estabilizado los conductos del Sector de Oficinas mediante impulsos de 12.9Hz. Los topógrafos reportan que al desactivar las subbobinas sismológicas locales, el espacio se fractura re-escribiendo nuevas uniones.\n\nNOTIFICACIÓN: Se recomienda el uso de disyuntores de apoyo para forzar flujo en el casco.'
      },
      {
        id: 'off_nota2',
        type: 'NOTA' as const,
        label: 'PROTOCOLO CLASIFICADO AS-109',
        title: 'TRAJE DE PROTECCIÓN CONTRA PARANOIA SÍSMICA',
        category: 'A.S.I.N.C. SEGURIDAD',
        text: 'BIO-SENSORES DE PARANOIA ELECTROMAGNÉTICA:\n\nEl cristal del casco biosensible mide fluctuaciones por radiofrecuencias de las Backrooms. Pisadas bruscas (SHIFT) excitan la conducción estática.\n\nCONSEJO: Recupera el aliento y descarga el exceso de tensión recargando la dinamo manual [R]. Mantente firme frente a retrocesos de espectro.'
      },
      {
        id: 'off_nota3',
        type: 'NOTA' as const,
        label: 'EXPEDICIÓN SECRETA AS-10',
        title: 'AVISTAMIENTOS HISTÓRICOS DE EL OBSERVADOR',
        category: 'A.S.I.N.C. OPERACIONES',
        text: 'SISTEMAS ACÚSTICOS REVELADOS:\n\nLa entidad detectada es sorda a señales ultrasónicas pero reacciona de inmediato ante rebotes de eco en moqueta húmeda. Si es alumbrado directamente con la linterna fluorescentes de mano [F], sufrirá de deslumbramiento retrocediendo temporalmente.\n\nPROCEDIMIENTO: Úsalo para crear brechas cuando te rodee en pasajes cerrados.'
      }
    ] : [
      {
        id: 'pool_nota1',
        type: 'NOTA' as const,
        label: 'ALBERCA REGISTRO SEC-04',
        title: 'SINTONIZACIÓN ACUÁTICA DE EMBALDOSADO',
        category: 'A.S.I.N.C. HIDROLOGÍA',
        text: 'INFORME DEL FLUIDO ESTÉRIL:\n\nEl agua estancada a temperatura templada carece de bacterias pero posee alta inductancia electromagnética Gamma. El sonido de vadeo profundo (vibraciones por chapoteos) viaja a doble velocidad por los azulejos húmedos.\n\nPROTOCOLO: Mantente en bajo perfil.'
      },
      {
        id: 'pool_nota2',
        type: 'NOTA' as const,
        label: 'ANÁLISIS DE REFRACCIÓN DE BÓVEDA',
        title: 'PROPAGACIÓN DE ONDAS LUMÍNICAS',
        category: 'A.S.I.N.C. FÍSICA',
        text: 'ESPECTROS ACUÁTICOS REFLEJADOS:\n\nBajo arcos turquesa, el Espectro replica su imagen de forma infinita, acelerando su persecución un 50% extra en zonas anegadas.\n\nLUCES AUXILIARES: Deslúmbrale de frente con la bobina lumínica del casco para forzarle a disiparse y huir temporalmente.'
      },
      {
        id: 'pool_nota3',
        type: 'NOTA' as const,
        label: 'SISTEMA DE FILTRADO DRENAJE R-12',
        title: 'MANUAL DE BOMBAS MECÁNICAS',
        category: 'A.S.I.N.C. INFRAESTRUCTURA',
        text: 'FORZADO DE DRENAJE:\n\nSi la estática interrumpe tus pantallas analógicas, significa que las bombas de recirculación de lodo han fallado.\n\nSISTEMA: Restablece ambos disyuntores de pared para presurizar el flujo de fluido y purgar el Sector.'
      }
    ];

    const switchesSource = targetWorld === 'OFICINAS' ? [
      { id: 'off_switch1', type: 'SWITCH' as const, label: 'DISYUNTOR DE PARED SECTOR-C1' },
      { id: 'off_switch2', type: 'SWITCH' as const, label: 'FUSIBLE ELECTROMAGNÉTICO M-02' }
    ] : [
      { id: 'pool_switch1', type: 'SWITCH' as const, label: 'BOMBA MECÁNICA DE DRENAJE 01' },
      { id: 'pool_switch2', type: 'SWITCH' as const, label: 'INTERRUPTOR DE FLUJO PRINCIPAL 02' }
    ];

    let roomPointer = 0;
    
    // Spawn de notas en el centro geométrico de los primeros tres cuartos
    notesSource.forEach((note) => {
      const room: any = roomsList[roomPointer % roomsList.length];
      if (room) {
        itemsList.push({
          ...note,
          x: room.x + Math.floor(room.w / 2) + 0.5,
          y: room.y + Math.floor(room.h / 2) + 0.5,
          collected: false
        });
        roomPointer++;
      }
    });

    // Spawn de disyuntores en el centro de los cuartos subsecuentes
    switchesSource.forEach((sw) => {
      const room: any = roomsList[roomPointer % roomsList.length];
      if (room) {
        itemsList.push({
          ...sw,
          x: room.x + Math.floor(room.w / 2) + 0.5,
          y: room.y + Math.floor(room.h / 2) + 0.5,
          active: false
        });
        roomPointer++;
      }
    });

    // Colocar cartelera diegética animada del portal electromagnético de salida sismológica
    if (deepestNode) {
      itemsList.push({
        id: 'exit_portal',
        type: 'EXIT_PORTAL',
        x: deepestNode.x + 0.5,
        y: deepestNode.y + 0.5,
        label: 'PORTAL SÍSMICO DE EXTRACCIÓN',
        collected: false
      });
    }

    // Spawn de todos los objetos de decoración detallada (mesas, archivadores, etc.) de las salas especiales
    roomsList.forEach((room: any) => {
      if (room.items) {
        room.items.forEach((it: any, itIdx: number) => {
          itemsList.push({
            id: `decor_${room.id}_${itIdx}`,
            type: 'DECORATION',
            x: it.x + 0.5, // centrar en la celda
            y: it.y + 0.5,
            char: it.char,
            color: it.color,
            name: it.name,
            collected: false
          });
        });
      }
    });

    itemsInteractivos.current = itemsList;

    // --- ACCIÓN DE INICIALIZACIÓN DE LUCES FÍSICAS PROCEDURALES DE ALTA COHERENCIA ---
    physicalLightsRef.current = {};
    activeLightsNearPlayer.current = [];

    const lightRng = new SeededRandom(seedNum + 8294);

    // Generar fluorescentes a lo largo de todos los pasajes (bordes de grafos)
    (Object.values(edgesRef.current) as GraphEdge[]).forEach((edge) => {
      generateLightsForEdge(edge, lightRng, targetWorld);
    });

    // Generar luminarias en los nodos de control de las intersecciones
    (Object.values(nodesRef.current) as GraphNode[]).forEach((node) => {
      generateLightsForNode(node, lightRng, targetWorld);
    });

    // Generar lámparas de techo o de mesa dentro de las salas especiales
    (Object.values(roomsRef.current) as RoomStructure[]).forEach((room) => {
      generateLightsForRoom(room, lightRng, targetWorld);
    });

    setScoreItemsCollected(0);
    setRepairedBreakers([]);
    setActiveNoteText(null);

    if (targetWorld === 'OFICINAS') {
      setSuitFrequency("A-12.9Hz");
      setRadioTransmission("SISTEMA DE SOPORTE ASINC // SECTOR 01: OFICINAS PROCEDURALES");
    } else {
      setSuitFrequency("P-40.0Hz");
      setRadioTransmission("CASCO DE SUB-INMERSIÓN // SECTOR 04: ALBERCAS PROCEDURALES [POOLROOMS]");
    }

    // 8. Re-vincular posición del jugador al centro de inducción (40.5, 40.5)
    setTimeout(() => {
      setSeedRegenerationActive(false);
      playerX.current = 40.5;
      playerY.current = 40.5;
      playerAngle.current = 0;
      
      // Spawn del Espectro DESACTIVADO POR COMPLETO SEGÚN SOLICITUD DEL USUARIO PARA EXPLORACIÓN LIBRE Y SANA
      enemyActive.current = false;
      enemyX.current = -999;
      enemyY.current = -999;

      setIsPaused(false);
      setParanoiaLevel(8);
      setHeartRate(68);
    }, 600);
  };

  const handleSeedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSeed = parseInt(inputSeed.replace(/\D/g, '')) || 849204214;
    setCurrentSeed(cleanSeed);
    rebuildLiminalLevel(cleanSeed, currentWorld);
  };

  // -------------------------------------------------------------
  // AUDIO SINTETIZADOR - HUM DE TRASFORMADOR Y PISADAS SINTÉTICAS
  // -------------------------------------------------------------
  const startAudioEngine = () => {
    if (!isAudioEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const osc = ctx.createOscillator();
      
      // Ajustar tipo de onda y frecuencia según el bioma para inmersión máxima
      if (currentWorld === 'POOLROOMS') {
        osc.type = 'sine';
        osc.frequency.value = 40; // Infrasonido de tuberías de cloro y filtros
      } else {
        osc.type = 'sawtooth';
        osc.frequency.value = 55; // Hum clásico de transformador eléctrico
      }

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = currentWorld === 'POOLROOMS' ? 90 : 120;

      const gain = ctx.createGain();
      gain.gain.value = currentWorld === 'POOLROOMS' ? 0.025 : 0.015; 

      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2.0 - 1.0;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const staticGainNode = ctx.createGain();
      // Amplificar la estática húmeda/metálica sutilmente
      staticGainNode.gain.value = currentWorld === 'POOLROOMS' ? 0.005 : 0.003; 

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      whiteNoise.connect(staticGainNode);
      staticGainNode.connect(ctx.destination);

      osc.start();
      whiteNoise.start();

      humOscillator.current = osc;
      humGain.current = gain;
      staticGain.current = staticGainNode;
    } catch (e) {
      console.warn("Falla al iniciar Web Audio API:", e);
    }
  };

  const stopAudioEngine = () => {
    if (humOscillator.current) {
      try { humOscillator.current.stop(); } catch(e){}
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
    }
    audioCtxRef.current = null;
    humOscillator.current = null;
  };

  // Sintetizador dinámico de pies pisando suelos (Moqueta, cemento, agua)
  const playFootstepSound = (sectorType: number) => {
    if (!audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    
    const osc = ctx.createOscillator();
    const bandpass = ctx.createBiquadFilter();
    const gainNode = ctx.createGain();

    bandpass.type = 'bandpass';

    // Priorizar chapoteo acuático si estamos en el bioma de Poolrooms
    const resolvedType = currentWorld === 'POOLROOMS' ? 4 : sectorType;

    if (resolvedType === 4) { // Poolrooms (Chapoteo sutil)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(250, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.18);
      bandpass.frequency.setValueAtTime(400, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.016, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
    } else if (resolvedType === 2) { // Concreto sordo
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(90, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.1);
      bandpass.frequency.setValueAtTime(150, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.038, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.1);
    } else { // Moqueta amortiguadora clásica (Oficinas)
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.12);
      bandpass.frequency.setValueAtTime(280, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.018, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
    }

    osc.connect(bandpass);
    bandpass.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    osc.start();
    try {
      osc.stop(ctx.currentTime + 0.22);
    } catch(e){}
  };

  const playCrankSound = () => {
    if (!audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(380, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.18);
    
    oscGain.gain.setValueAtTime(0.04, ctx.currentTime);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
    
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start();
  };

  const playCaughtSound = () => {
    if (!audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(25, ctx.currentTime + 2.5);
    
    oscGain.gain.setValueAtTime(0.25, ctx.currentTime);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.5);
    
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start();
  };

  // Sonido industrial sónico para disyuntores mecánicos
  const playBreakerSound = () => {
    if (!audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(320, ctx.currentTime + 0.45);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(110, ctx.currentTime);
    osc2.frequency.linearRampToValueAtTime(40, ctx.currentTime + 0.45);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc2.start();
  };

  const handleCrankFlashlight = () => {
    playCrankSound();
    flashlightCharge.current = Math.min(100, flashlightCharge.current + 25);
    setFlashlightBattery(Math.floor(flashlightCharge.current));
    triggerRadioBroadcast();
    
    // El sutil destello de la dinamo altera al Espectro
    if (enemyActive.current) {
      const dxObj = enemyX.current - playerX.current;
      const dyObj = enemyY.current - playerY.current;
      const dist = Math.sqrt(dxObj * dxObj + dyObj * dyObj);
      if (dist < 3.2) {
        enemyPushedTimer.current = 80; // Fuerza al espectro a retroceder
        setRadioTransmission("SISTEMA: DINAMO IMPULSA CAMPO EM - DETECTADO RETROCESO ESPECTRAL");
      }
    }
  };

  // -------------------------------------------------------------
  // ACCIÓN DE INTERACCIÓN FÍSICA CON OBJETOS DEL LABERINTO
  // -------------------------------------------------------------
  const handleInteractAction = () => {
    if (activeInteractiveId && activeInteractivePrompt) {
      const target = itemsInteractivos.current.find(item => item.id === activeInteractiveId);
      if (target) {
        if (target.type === 'NOTA' && !target.collected) {
          // Leer la nota científica
          setActiveNoteText({
            title: target.title || 'REGISTRO DE CAMPO',
            category: (target as any).category || 'ASINC EXPERIMENT',
            content: (target as any).text || ''
          });
          target.collected = true;
          setScoreItemsCollected(prev => prev + 1);
          setRadioTransmission(`SISTEMA: REGISTRO "${target.label}" SINCRONIZADO CON ÉXITO`);
        } else if (target.type === 'SWITCH') {
          // Encender disyuntor de energía
          if (!repairedBreakers.includes(target.id)) {
            target.active = true;
            playBreakerSound();
            setRepairedBreakers(prev => [...prev, target.id]);
            setRadioTransmission(`SISTEMA: REPARADO DISYUNTOR SISMOGRÁFICO "${target.label}"`);
            
            // Fogonazo que asusta severamente al espectro enviándolo más lejos
            if (enemyActive.current) {
              enemyPushedTimer.current = 150;
              enemyX.current += Math.cos(playerAngle.current + Math.PI) * 4;
              enemyY.current += Math.sin(playerAngle.current + Math.PI) * 4;
            }
          }
        } else if (target.type === 'EXIT_PORTAL') {
          setGameState('VICTORY');
          playBreakerSound();
          setRadioTransmission("SISTEMA: ENTRANDO EN SECUENCIA DE EXTRACCIÓN...");
        }
      }
    }
  };

  // -------------------------------------------------------------
  // EVENTOS DE CONTROL DE REDIMENSIONAMIENTO DEL CANVAS
  // -------------------------------------------------------------
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = canvasContainerRef.current;
      if (!canvas || !container) return;
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    const observer = new ResizeObserver(() => {
      handleResize();
    });
    if (canvasContainerRef.current) {
      observer.observe(canvasContainerRef.current);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      observer.disconnect();
    };
  }, [gameState, isPaused]);

  // Teclado, pausas y atajos para ingenieros
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'PLAYING') return;
      const key = e.key.toLowerCase();
      keysPressed.current[key] = true;

      if (key === 'r') {
        if (gameState === 'PLAYING') {
          handleCrankFlashlight();
        }
      }
      if (key === 'f') {
        setIsFlashlightOn(prev => !prev);
      }
      if (key === 'p' || e.key === 'Escape') {
        setIsPaused(prev => !prev);
      }
      if (key === 'e') {
        handleInteractAction();
      }
      if (e.key === 'L' && e.shiftKey) {
        setShowDeveloperMeters(prev => !prev);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current[key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    if (gameState === 'PLAYING') {
      startAudioEngine();
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      stopAudioEngine();
    };
  }, [isAudioEnabled, gameState, activeInteractiveId, activeInteractivePrompt]);

  // Ciclo para radio transmisiones
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const interval = setInterval(() => {
      triggerRadioBroadcast();
    }, 15000); // Cada 15 segundos cambia el mensaje de radio ambientándonos

    return () => clearInterval(interval);
  }, [gameState]);

  // -------------------------------------------------------------
  // MOTOR DE RAYCASTING 2.5D REAL (Fase 2 de Presentación)
  // -------------------------------------------------------------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let totalFrames = 0;
    
    const renderSceneLoop = () => {
      totalFrames++;
      
      // I. FISICA Y MOVIMIENTO DE JUGADOR (Con cabeceo de cámara para realismo)
      if (gameState === 'PLAYING' && !isPaused && !activeNoteText) {
        const isRunning = keysPressed.current['shift'];
        const moveSpeed = isRunning ? 0.044 : 0.024;
        const rotateSpeed = 0.038;

        let nextX = playerX.current;
        let nextY = playerY.current;

        // Rotar cámara e inercia horizontal (Sway)
        if (keysPressed.current['a'] || keysPressed.current['arrowleft']) {
          playerAngle.current -= rotateSpeed;
          movementSway.current = Math.max(-12, movementSway.current - 1.2);
        } else if (keysPressed.current['d'] || keysPressed.current['arrowright']) {
          playerAngle.current += rotateSpeed;
          movementSway.current = Math.min(12, movementSway.current + 1.2);
        } else {
          movementSway.current *= 0.85; // Desvanecimiento inercia
        }

        // Avanzar/Retroceder
        let moved = false;
        if (keysPressed.current['w'] || keysPressed.current['arrowup']) {
          nextX += Math.cos(playerAngle.current) * moveSpeed;
          nextY += Math.sin(playerAngle.current) * moveSpeed;
          moved = true;
        }
        if (keysPressed.current['s'] || keysPressed.current['arrowdown']) {
          nextX -= Math.cos(playerAngle.current) * moveSpeed;
          nextY -= Math.sin(playerAngle.current) * moveSpeed;
          moved = true;
        }

        // Cabeceo de cámara (Head bobbing) al caminar
        if (moved) {
          const stepFrq = isRunning ? 0.26 : 0.14;
          movementOscillation.current += stepFrq;
          
          // Emitir sonido sintetizado de pisada en base a la oscilación vertical
          const currentOscSin = Math.sin(movementOscillation.current);
          if (currentOscSin < -0.9 && lastFootstepOscillation.current >= -0.9) {
            const currentCellX = Math.floor(playerX.current);
            const currentCellY = Math.floor(playerY.current);
            let pSurface = 1;
            if (currentCellY >= 0 && currentCellY < 100 && currentCellX >= 0 && currentCellX < 100) {
              pSurface = (mapGrid.current[currentCellY] && mapGrid.current[currentCellY][currentCellX]) || 1;
            }
            playFootstepSound(pSurface);
          }
          lastFootstepOscillation.current = currentOscSin;
        } else {
          // Desvanecer cabeceo lentamente a ralentizado
          movementOscillation.current = Math.sin(movementOscillation.current) * 0.95;
        }

        // CHECK EXPANSIÓN DINÁMICA DE LA CUADRÍCULA 100x100
        const currentCellX = Math.floor(playerX.current);
        const currentCellY = Math.floor(playerY.current);

        const leavesToExpand = Object.values(nodesRef.current).filter(
          (n: any) => n.type === 'leaf' && !n.isExpanded
        );

        leavesToExpand.forEach((node: any) => {
          const dxNode = node.x - playerX.current;
          const dyNode = node.y - playerY.current;
          const distNode = Math.sqrt(dxNode * dxNode + dyNode * dyNode);
          if (distNode < 12) {
            // sprout branches from this leaf node! Use a deterministic seed derived from coordinate
            const expansionRng = new SeededRandom(currentSeed + node.x * 23 + node.y * 59);
            const numBranches = expansionRng.nextInt(1, 2);
            let expandedCount = 0;
            for (let i = 0; i < numBranches; i++) {
              const resNodeId = sproutBranchFromNode(node.id, expansionRng);
              if (resNodeId) {
                expandedCount++;

                // Generar luces físicas coherentes para el nuevo tramo de pasillo y el nodo sismológico
                const newEdge = (Object.values(edgesRef.current) as GraphEdge[]).find(
                  e => e.toNodeId === resNodeId || e.fromNodeId === resNodeId
                );
                if (newEdge) {
                  generateLightsForEdge(newEdge, expansionRng, currentWorld);
                }
                const newNode = nodesRef.current[resNodeId];
                if (newNode) {
                  generateLightsForNode(newNode, expansionRng, currentWorld);
                }

                if (expansionRng.next() < 0.35) {
                  const roomAttached = placeStructureOnLeafNode(resNodeId, expansionRng);
                  if (roomAttached) {
                    const newRoom = roomsRef.current[`room_${resNodeId}`];
                    if (newRoom) {
                      // Generar luz dentro de la nueva sala especial procedural
                      generateLightsForRoom(newRoom, expansionRng, currentWorld);

                      const noteText = currentWorld === 'OFICINAS' ? {
                        id: `off_procedural_${resNodeId}`,
                        type: 'NOTA' as const,
                        label: `REGISTRO SÍSMICO ${resNodeId.slice(-4)}`,
                        title: 'COMPRESIÓN MODULAR EN TIEMPO REAL',
                        category: 'A.S.I.N.C. PROCEDURAL',
                        text: `ESTADO DE FRAGMENTO EXPANDIDO:\n\nSintonización completada en coordenadas de expansión ${node.x}, ${node.y}. El laberinto aumenta en consistencia sólida.`
                      } : {
                        id: `pool_procedural_${resNodeId}`,
                        type: 'NOTA' as const,
                        label: `ALBERCA EXPANDIDA ${resNodeId.slice(-4)}`,
                        title: 'BITÁCORA SUB-ACUÁTICA DE SOPORTE',
                        category: 'A.S.I.N.C. PROCEDURAL',
                        text: `ESTADO DE AZULEJO ACUMULADO:\n\nFluido de filtración recirculado a la malla sismográfica en ${node.x}, ${node.y}. El Sector amplía sus cubas.`
                      };
                      itemsInteractivos.current.push({
                        ...noteText,
                        x: newRoom.x + Math.floor(newRoom.w / 2) + 0.5,
                        y: newRoom.y + Math.floor(newRoom.h / 2) + 0.5,
                        collected: false
                      });

                      if (newRoom.items) {
                        newRoom.items.forEach((it: any, itIdx: number) => {
                          itemsInteractivos.current.push({
                            id: `decor_${newRoom.id}_${itIdx}`,
                            type: 'DECORATION',
                            x: it.x + 0.5,
                            y: it.y + 0.5,
                            char: it.char,
                            color: it.color,
                            name: it.name,
                            collected: false
                          });
                        });
                      }
                    }
                  }
                }
              }
            }
            node.isExpanded = true;

            // Re-compile 3D raycasting map segments for corridors
            for (let r = 0; r < 100; r++) {
              for (let c = 0; c < 100; c++) {
                const logicalCell = gridCellsRef.current[r][c];
                if (logicalCell === 1 || logicalCell === 2 || logicalCell === 3 || logicalCell === 5 || logicalCell === 4) {
                  mapGrid.current[r][c] = 0; // Transitable en Raycasting (mantiene colisión física real en checkWall)
                }
              }
            }

            if (expandedCount > 0) {
              setRadioTransmission(`DETECCIÓN: ACOPLAMIENTO DE ${expandedCount} NUEVOS PASAJES DE COOPERACIÓN SÍSMICA`);
            }
          }
        });

        // CHECK CONDICIÓN DE EXTRACCIÓN SISMOGRÁFICA DE SALIDA
        if (currentCellY >= 0 && currentCellY < 100 && currentCellX >= 0 && currentCellX < 100) {
          if (gridCellsRef.current[currentCellY] && gridCellsRef.current[currentCellY][currentCellX] === 5) {
            setGameState('VICTORY');
            playBreakerSound();
            setRadioTransmission("SISTEMA: ¡EXTRACCIÓN SISMOGRÁFICA SOBERANA INICIADA!");
          }
        }

        // CONTROL DE CAÍDA AL RETÍCULO/ABISMO (HUECO/DECORATION)
        itemsInteractivos.current.forEach((it) => {
          if (it.type === 'DECORATION' && gameState === 'PLAYING') {
            const nameLower = (it.name || '').toLowerCase();
            const isHole = it.char === '🕳️' || nameLower.includes('agujero') || nameLower.includes('fosa') || nameLower.includes('abismo') || nameLower.includes('vacío');
            if (isHole) {
              const dxDist = playerX.current - it.x;
              const dyDist = playerY.current - it.y;
              const distToHole = Math.sqrt(dxDist * dxDist + dyDist * dyDist);
              if (distToHole < 0.38) { // Cercanía suficiente para caerse del borde
                setGameState('FALLEN');
                setRadioTransmission("ALERTA: DESORGANIZACIÓN GRAVITATORIA. DETECTADA CAÍDA LIBRE AL RETÍCULO.");
                playBreakerSound();
              }
            }
          }
        });

        // Colisión con el mapa base 100x100
        const collisionBuffer = 0.25;
        const map = mapGrid.current;
        
        const checkWall = (x: number, y: number) => {
          const mapX = Math.floor(x);
          const mapY = Math.floor(y);
          if (mapX < 0 || mapX >= 100 || mapY < 0 || mapY >= 100) return true;
          if (!map[mapY]) return true;
          
          // Bloquear colisión física contra adornos de sala (tipo lógico 4 - Blocker item)
          const logicalVal = gridCellsRef.current[mapY] ? gridCellsRef.current[mapY][mapX] : 0;
          if (logicalVal === 4) return true;

          return map[mapY][mapX] > 0;
        };

        if (!checkWall(nextX + (nextX > playerX.current ? collisionBuffer : -collisionBuffer), playerY.current)) {
          playerX.current = nextX;
        }
        if (!checkWall(playerX.current, nextY + (nextY > playerY.current ? collisionBuffer : -collisionBuffer))) {
          playerY.current = nextY;
        }

        // Batería linterna fluorescente
        if (isFlashlightOn && flashlightCharge.current > 0) {
          flashlightCharge.current = Math.max(0, flashlightCharge.current - 0.016);
          if (totalFrames % 15 === 0) {
            setFlashlightBattery(Math.floor(flashlightCharge.current));
          }
        }

        // II. ACTUALIZACIÓN DEL SISTEMA DE COHERENCIA DE ILUMINACIÓN FÍSICA PROCEDIMENTAL DETALLADA
        const pX = playerX.current;
        const pY = playerY.current;
        const lightsList = Object.values(physicalLightsRef.current) as PhysicalLightFixture[];

        let sumNearbyIntensity = 0;
        let countedNearbyLights = 0;
        let anySparkOccurred = false;

        lightsList.forEach((light) => {
          light.stateTimer += 0.016;
          
          switch (light.flickerType) {
            case 'STABLE':
              // Luz uniforme y estable, con ligeras fluctuaciones orgánicas de tensión de red
              light.intensity = light.baseIntensity * (0.98 + Math.sin(totalFrames * 0.22) * 0.02);
              break;
            case 'SLOW_BZZZ':
              // Tubos fluorescentes zumbadores: parpadeo rápido combinado con oscilación lenta
              const isBuzzingNow = Math.sin(totalFrames * 0.6) > 0.85;
              const buzzingState = isBuzzingNow ? 0.35 : 1.0;
              const slowGlowState = 0.82 + Math.sin(totalFrames * 0.015) * 0.15;
              light.intensity = light.baseIntensity * slowGlowState * buzzingState;
              
              if (isBuzzingNow && Math.random() < 0.02 && humGain.current && audioCtxRef.current) {
                humGain.current.gain.setValueAtTime(0.003, audioCtxRef.current.currentTime);
              }
              break;
            case 'SLOW_PULSE':
              // Respiración de portal sismográfico o lámparas térmicas de oficinas
              light.intensity = light.baseIntensity * (0.50 + Math.sin(light.stateTimer * 0.7) * 0.45);
              break;
            case 'DECAYING':
              // Degradación de balastro electromagnético con caídas repentinas de brillo
              const decayVal = Math.sin(light.stateTimer * 1.1) + Math.cos(light.stateTimer * 2.8);
              if (decayVal > 1.35) {
                light.intensity = light.baseIntensity * 0.06;
              } else {
                light.intensity = light.baseIntensity * (0.90 + Math.sin(totalFrames * 0.09) * 0.04);
              }
              break;
            case 'SPARKING':
              // Luminaria averiada que parpadea salvajemente al generar chispazos
              if (light.sparkTimer > 0) {
                light.sparkTimer--;
                light.intensity = light.baseIntensity * (1.1 + Math.random() * 0.7);
                if (Math.random() < 0.25) {
                  anySparkOccurred = true;
                }
              } else {
                light.intensity = light.baseIntensity * 0.03;
                if (Math.random() < 0.0035) {
                  light.sparkTimer = Math.floor(Math.random() * 10) + 5;
                }
              }
              break;
            case 'OFF':
            default:
              light.intensity = 0;
              break;
          }

          // Medir proximidad para alterar sutilmente el volumen del transformador de fondo (Vibe diegética)
          const dx = light.x + 0.5 - pX;
          const dy = light.y + 0.5 - pY;
          const distSq = dx * dx + dy * dy;
          if (distSq < 25) {
            sumNearbyIntensity += light.intensity;
            countedNearbyLights++;
          }
        });

        // Filtrar y recolectar las luces activas cercanas al radio inmediato del jugador (15 celdas)
        activeLightsNearPlayer.current = lightsList.filter((l) => {
          const dx = l.x - pX;
          const dy = l.y - pY;
          return dx * dx + dy * dy < 225;
        });

        // Mantener compatibilidad de nivel ambiental general
        if (countedNearbyLights > 0) {
          ambientLightLevel.current = Math.min(1.0, 0.2 + (sumNearbyIntensity / countedNearbyLights) * 0.8);
        } else {
          ambientLightLevel.current = 0.2;
        }

        // Dinamizar audio sutilmente según la proximidad de parpadeo eléctrico
        if (humGain.current && audioCtxRef.current) {
          const targetVol = anySparkOccurred ? 0.025 : (0.004 + ambientLightLevel.current * 0.010);
          humGain.current.gain.setValueAtTime(targetVol, audioCtxRef.current.currentTime);
        }

        // III. IA "EL OBSERVADOR FOTOSENSIBLE" (Mejorado)
        if (enemyActive.current) {
          const dxToPlayer = playerX.current - enemyX.current;
          const dyToPlayer = playerY.current - enemyY.current;
          const distToPlayer = Math.sqrt(dxToPlayer * dxToPlayer + dyToPlayer * dyToPlayer);

          if (distToPlayer < 0.45) {
            setGameState('CAUGHT');
            playCaughtSound();
          }

          // Verificar si el jugador lo está mirando fijamente e iluminando directo
          let angleToEnemy = Math.atan2(dyToPlayer, dxToPlayer);
          let viewDiff = angleToEnemy - playerAngle.current;
          while (viewDiff < -Math.PI) viewDiff += Math.PI * 2;
          while (viewDiff > Math.PI) viewDiff -= Math.PI * 2;

          const isDirectlyIlluminated = isFlashlightOn && (flashlightCharge.current > 0) && (Math.abs(viewDiff) < Math.PI / 10) && distToPlayer < 6.5;

          if (enemyPushedTimer.current > 0) {
            enemyPushedTimer.current--;
            // Retroceder en sentido contrario
            enemyX.current -= Math.cos(playerAngle.current) * 0.022;
            enemyY.current -= Math.sin(playerAngle.current) * 0.022;
          } else if (isDirectlyIlluminated) {
            // El espectro parpadea con pánico y retrocede
            enemyX.current -= (dxToPlayer / distToPlayer) * 0.012;
            enemyY.current -= (dyToPlayer / distToPlayer) * 0.012;
            
            if (totalFrames % 40 === 0) {
              setRadioTransmission("SISTEMA: DETECTADA INDUCCIÓN FOTÓNICA - ESPECTRO RETROCEDE");
            }
          } else {
            // Perseguir asíncronamente: Si el usuario corre con SHIFT, acelera más
            const speedFactor = isRunning ? 1.7 : 0.95;
            enemyX.current += (dxToPlayer / distToPlayer) * enemySpeed.current * speedFactor;
            enemyY.current += (dyToPlayer / distToPlayer) * enemySpeed.current * speedFactor;
          }
          
          enemyOscillation.current += 0.08;

          // Modulación del susto paranoico sismográfico
          if (totalFrames % 20 === 0) {
            const calculatedParanoia = Math.min(100, Math.max(5, Math.floor((1.2 / distToPlayer) * 85)));
            setParanoiaLevel(calculatedParanoia);
            setHeartRate(62 + Math.floor(calculatedParanoia * 0.95));

            // Estática de video en función de paranoia y cercanía
            if (staticGain.current && audioCtxRef.current) {
              const staticVolume = Math.min(0.09, (calculatedParanoia / 100) * 0.12);
              if (Number.isFinite(staticVolume) && Number.isFinite(audioCtxRef.current.currentTime)) {
                staticGain.current.gain.setValueAtTime(staticVolume, audioCtxRef.current.currentTime);
              }
            }
          }
        }

        // IV. MOVIMIENTO PROCEDURAL FICTICIO DEL JUGADOR MULTIJUGADOR COIL
        if (isCompSyncActive) {
          const targetGhostX = playerX.current + Math.sin(totalFrames * 0.005) * 2.2;
          const targetGhostY = playerY.current + Math.cos(totalFrames * 0.005) * 2.2;
          ghostX.current += (targetGhostX - ghostX.current) * 0.03;
          ghostY.current += (targetGhostY - ghostY.current) * 0.03;
          ghostAngle.current = Math.atan2(playerY.current - ghostY.current, playerX.current - ghostX.current);
        }

        // V. VERIFFICACIÓN DE PUNTOS INTERACTIVOS CERCANOS PARA EL VISOR HÁPTICO
        let closestId: string | null = null;
        let closestPrompt: string | null = null;
        let minDist = 1.35;

        itemsInteractivos.current.forEach(item => {
          if (item.type === 'NOTA' && item.collected) return; // Ya recogido
          if (item.type === 'SWITCH' && repairedBreakers.includes(item.id)) return; // Ya colocado

          const dxItem = item.x - playerX.current;
          const dyItem = item.y - playerY.current;
          const dist = Math.sqrt(dxItem * dxItem + dyItem * dyItem);
          if (dist < minDist) {
            minDist = dist;
            closestId = item.id;
            closestPrompt = item.type === 'NOTA' 
              ? `EXAMINAR ${item.label}` 
              : item.type === 'EXIT_PORTAL'
                ? `INGRESAR AL ${item.label} [Pulsar E]`
                : `ACTIVAR ${item.label}`;
          }
        });

        setActiveInteractiveId(closestId);
        setActiveInteractivePrompt(closestPrompt);
      }

      // -------------------------------------------------------------
      // VI. RENDERIZACIÓN 2.5D CON MULTI-TEXTURA PROCEDURAL Y ILUMINACIÓN
      // -------------------------------------------------------------
      const w = canvas.width;
      const h = canvas.height;

      // Borrado de fondo negro absoluto
      ctx.fillStyle = '#020101'; 
      ctx.fillRect(0, 0, w, h);

      // Dibujar techo y suelo ajustado por bioma para evitar contaminación visual
      if (currentWorld === 'POOLROOMS') {
        // Suelo: Agua animada turquesa cristalina
        const floorGrad = ctx.createLinearGradient(0, h / 2, 0, h);
        floorGrad.addColorStop(0, '#032329'); // Línea de profundidad oscura
        floorGrad.addColorStop(1, '#0c525f'); // Agua clorada reflectora
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, h / 2, w, h / 2);

        // Ondas dinámicas senoidales horizontales para dar tridimensionalidad acuática
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
        ctx.lineWidth = 1.8;
        const waveSinc = totalFrames * 0.04;
        for (let waveY = h / 2; waveY < h; waveY += 15) {
          ctx.beginPath();
          ctx.moveTo(0, waveY + Math.sin(waveY * 0.07 + waveSinc) * 3);
          ctx.lineTo(w, waveY + Math.sin(waveY * 0.07 + waveSinc + Math.PI) * 3);
          ctx.stroke();
        }

        // Techo: Bóveda de hospital blanca estéril con reflejo cian
        const ceilGrad = ctx.createLinearGradient(0, 0, 0, h / 2);
        ceilGrad.addColorStop(0, '#041113');
        ceilGrad.addColorStop(1, '#1b3a40');
        ctx.fillStyle = ceilGrad;
        ctx.fillRect(0, 0, w, h / 2);
      } else {
        // Suelo: Alfombra mugrienta mostaza-ocre de moqueta húmeda
        const floorGrad = ctx.createLinearGradient(0, h / 2, 0, h);
        floorGrad.addColorStop(0, '#4a3d1c'); // Amarillo-ocre sucio oscuro
        floorGrad.addColorStop(1, '#7a672f'); // Amarillo envejecido húmedo
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, h / 2, w, h / 2);

        // Techo: Planchas de yeso acústicas ASINC con rejilla de metal de tubos
        const ceilGrad = ctx.createLinearGradient(0, 0, 0, h / 2);
        ceilGrad.addColorStop(0, '#5c4d23'); // Placas yeso mostaza sucio
        ceilGrad.addColorStop(1, '#947e41'); // Amarillo pálido sucio
        ctx.fillStyle = ceilGrad;
        ctx.fillRect(0, 0, w, h / 2);

        // Rejilla de plafones de techo
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
        ctx.lineWidth = 1;
        for (let lineY = 0; lineY < h / 2; lineY += 22) {
          ctx.beginPath();
          ctx.moveTo(0, lineY);
          ctx.lineTo(w, lineY);
          ctx.stroke();
        }
      }

      const fov = Math.PI / 3; 
      const columns = Math.min(240, Math.floor(w / 4.5)); // Rayos ópticos optimizados
      const halfFov = fov / 2;
      const rayStep = fov / columns;

      const distToEnemyGlobal = Math.sqrt(Math.pow(playerX.current - enemyX.current, 2) + Math.pow(playerY.current - enemyY.current, 2));
      const glitchIntensity = Math.max(0, 1 - (distToEnemyGlobal / 5.2));

      // Guardar buffers de profundidad para renderizar sprites 2.5D detrás/delante de paredes
      const depthBuffer: number[] = new Array(columns);

      for (let i = 0; i < columns; i++) {
        // Rotar levemente el ángulo si hay interferencia espectral
        const rawRayAngle = playerAngle.current - halfFov + i * rayStep;
        const rayAngle = rawRayAngle + (glitchIntensity > 0.25 ? (Math.random() - 0.5) * glitchIntensity * 0.04 : 0);
        
        let distanceToWall = 0;
        let hitWall = false;
        let wallType = 1;

        const cosRay = Math.cos(rayAngle);
        const sinRay = Math.sin(rayAngle);

        while (!hitWall && distanceToWall < 18) {
          distanceToWall += 0.06;
          const checkX = Math.floor(playerX.current + cosRay * distanceToWall);
          const checkY = Math.floor(playerY.current + sinRay * distanceToWall);

          if (checkX < 0 || checkX >= 100 || checkY < 0 || checkY >= 100) {
            hitWall = true;
            distanceToWall = 18;
          } else {
            const gridVal = (mapGrid.current[checkY] && mapGrid.current[checkY][checkX]) || 0;
            if (gridVal > 0) {
              hitWall = true;
              wallType = gridVal;
            }
          }
        }

        const rawDistance = distanceToWall * Math.cos(rayAngle - playerAngle.current);
        const correctedDistance = rawDistance || 0.01;
        depthBuffer[i] = correctedDistance; // Guardar en buffer

        // Cabeceo de cámara (Head bobbing) aplicado en el renderizado asistido
        const verticalBob = Math.sin(movementOscillation.current) * 4;
        const wallHeight = Math.min(h * 0.98, (h / correctedDistance));
        const colWidth = w / columns;
        const colX = i * colWidth;
        const colY = (h - wallHeight) / 2 + verticalBob;

        // Paleta de color base según tipo de sector (Detalle e identidad visual del mundo)
        let rBase = 168;
        let gBase = 152;
        let bBase = 86; // Oficinas yeso de color amarillo envejecido, bien definido y cálido
        
        if (wallType === 2) {
          rBase = 115; gBase = 108; bBase = 85; // Cemento sismológico con pátina de polvo amarillo
        } else if (wallType === 3) {
          rBase = 122; gBase = 105; bBase = 58; // Oficinas húmedas y oscurecidas
        } else if (wallType === 4) {
          rBase = 42;  gBase = 112; bBase = 118; // Poolrooms azulejos cinaes
        } else if (wallType === 5) {
          rBase = 22;  gBase = 138; bBase = 158; // Poolrooms columnas de azulejo turquesa denso
        }

        // Acumulación de luz física proveniente de los focos puntuales visibles reales
        let wallLight = 0;
        const hitX = playerX.current + cosRay * distanceToWall;
        const hitY = playerY.current + sinRay * distanceToWall;

        activeLightsNearPlayer.current.forEach((light) => {
          const dx = light.x + 0.5 - hitX;
          const dy = light.y + 0.5 - hitY;
          const distSq = dx * dx + dy * dy;
          const dist = Math.sqrt(distSq);
          
          if (dist < 8.0) {
            // Atenuación de luz física cuadrática realista
            const falloff = 1.0 / (1.0 + 0.3 * dist + 0.22 * distSq);
            wallLight += light.intensity * falloff;
          }
        });

        // Iluminación focal direccional por la linterna de mano (con disminución de pila)
        const flashlightEff = isFlashlightOn 
          ? Math.max(0.0, (1.25 - (correctedDistance / (9.2 * (flashlightCharge.current / 100))))) 
          : 0.0;
        
        // Luminiscencia pasiva mínima para que el usuario no quede completamente ciego en zonas sin luz
        const passiveGlow = 0.12; // Se incrementa para sostener el fondo mostaza-ocre húmedo visible

        // Sumatoria de iluminación coherente final de la pared
        const totalIntensity = Math.min(1.5, Math.max(0.18, passiveGlow + flashlightEff + wallLight));

        // Textura procedural lineal mediante raycasting (Zócalo, franjas, suciedad)
        let finalR = rBase * totalIntensity;
        let finalG = gBase * totalIntensity;
        let finalB = bBase * totalIntensity;

        // Dibujar pared sólida
        ctx.fillStyle = `rgb(${Math.floor(finalR)}, ${Math.floor(finalG)}, ${Math.floor(finalB)})`;
        ctx.fillRect(colX, colY, colWidth + 1.2, wallHeight);

        // Diseñar marcas sutiles de tiza de ASINC en paredes de oficinas (Sector 1)
        if (wallType === 1 && Math.sin(colX * 0.03 + currentSeed) > 0.88) {
          ctx.fillStyle = `rgba(234, 179, 8, ${0.45 * totalIntensity})`;
          ctx.fillRect(colX, colY + wallHeight * 0.42, colWidth + 1.2, wallHeight * 0.14);
        }

        // Añadir detalle de zócalo base en paredes de oficina (tipo 1 y 3)
        if (wallType === 1 || wallType === 3) {
          ctx.fillStyle = `rgb(${Math.floor(finalR * 0.42)}, ${Math.floor(finalG * 0.32)}, ${Math.floor(finalB * 0.28)})`;
          ctx.fillRect(colX, colY + wallHeight * 0.88, colWidth + 1.2, wallHeight * 0.12);
        }

        // Añadir textura de azulejos en Poolrooms (tipo 4 y 5)
        if (wallType === 4 || wallType === 5) {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.16 * totalIntensity})`;
          // Divisiones horizontales y verticales de losetas esmaltadas
          ctx.fillRect(colX, colY + wallHeight * 0.5, colWidth + 1.2, Math.max(1, wallHeight * 0.025));
          ctx.fillRect(colX, colY + wallHeight * 0.25, colWidth + 1.2, Math.max(1, wallHeight * 0.025));
          ctx.fillRect(colX, colY + wallHeight * 0.75, colWidth + 1.2, Math.max(1, wallHeight * 0.025));
        }

        // --- DIBUJAR SUELO CON REFLEJOS LÍQUIDOS EN LAS POOLROOMS (Sector 4) ---
        const floorYStart = colY + wallHeight;
        if (floorYStart < h) {
          if (currentWorld === 'POOLROOMS') { // Sector Poolrooms: Suelo de agua reflectante incondicional
            const waveReflection = Math.sin(totalFrames * 0.06 + colX * 0.15) * 14;
            const refR = Math.max(12, 18 * totalIntensity + waveReflection * 0.4);
            const refG = Math.max(50, 72 * totalIntensity + waveReflection * 0.7);
            const refB = Math.max(55, 88 * totalIntensity + waveReflection);
            
            ctx.fillStyle = `rgb(${Math.floor(Math.min(255, refR))}, ${Math.floor(Math.min(255, refG))}, ${Math.floor(Math.min(255, refB))})`;
            ctx.fillRect(colX, floorYStart, colWidth + 1.2, h - floorYStart);
          } else {
            // Oficinas: El suelo es una moqueta/alfombra 100% mate e industrial.
            // Para evitar franjas verticales extrañas que simulan reflejos (las cuales se ven incorrectas),
            // dejamos que se muestre el gradiente plano del fondo ("floorGrad") sin sobrescribirlo con columnas.
            // Esto garantiza una textura mate, homogénea y realista (idéntica a la fidelidad del techo).
          }
        }
      }

      // -------------------------------------------------------------
      // VII. RENDER DE INTERACTIVOS 2.5D (Notas y disyuntores mecánicos)
      // -------------------------------------------------------------
      itemsInteractivos.current.forEach(item => {
        if (item.type === 'NOTA' && item.collected) return;
        if (item.type === 'SWITCH' && repairedBreakers.includes(item.id)) return;

        const dx = item.x - playerX.current;
        const dy = item.y - playerY.current;
        let itemAngle = Math.atan2(dy, dx);
        let diffAngle = itemAngle - playerAngle.current;

        while (diffAngle < -Math.PI) diffAngle += Math.PI * 2;
        while (diffAngle > Math.PI) diffAngle -= Math.PI * 2;

        const distanceToItem = Math.sqrt(dx * dx + dy * dy);

        // Dibujar si está dentro del campo de visión y no está ocluido por una pared cercana
        if (Math.abs(diffAngle) < fov / 1.35 && distanceToItem < 12) {
          const colIdx = Math.floor(((diffAngle + halfFov) / fov) * columns);
          if (colIdx >= 0 && colIdx < columns && distanceToItem < depthBuffer[colIdx]) {
            const verticalBob = Math.sin(movementOscillation.current) * 4;
            const size = Math.min(h, h / (distanceToItem || 0.01)) * 0.38;
            const itemScreenX = (w / 2) + Math.tan(diffAngle) * (w / 1.45) - (size / 2);
            const itemScreenY = (h - size) / 2 + verticalBob + (h / (distanceToItem || 0.01)) * 0.28;

            const itemBrightness = Math.max(0.05, 1.1 - distanceToItem / 6) * ambientLightLevel.current;

            if (item.type === 'NOTA') {
              // Dibujar Carpeta Médica Ámbar con etiqueta
              ctx.fillStyle = `rgba(217, 119, 6, ${itemBrightness})`;
              ctx.fillRect(itemScreenX, itemScreenY, size * 1.25, size * 0.85);

              ctx.fillStyle = `rgba(255, 255, 255, ${0.8 * itemBrightness})`;
              ctx.fillRect(itemScreenX + size * 0.15, itemScreenY + size * 0.15, size * 0.15, size * 0.25); // Etiqueta blanca
              
              ctx.lineWidth = 1;
              ctx.strokeStyle = `rgba(180, 83, 9, ${itemBrightness})`;
              ctx.strokeRect(itemScreenX, itemScreenY, size * 1.25, size * 0.85);
            } else if (item.type === 'SWITCH') {
              // Dibujar caja de disyuntor metálica con LED brillante de corriente
              ctx.fillStyle = `rgba(63, 63, 70, ${itemBrightness})`;
              ctx.fillRect(itemScreenX, itemScreenY, size * 0.8, size * 1.1);

              // LED parpadeante verde/rojo
              const pulseLed = (totalFrames % 30 < 15);
              ctx.fillStyle = pulseLed ? `rgba(34, 197, 94, ${itemBrightness * 1.3})` : `rgba(239, 68, 68, ${itemBrightness * 1.3})`;
              ctx.beginPath();
              ctx.arc(itemScreenX + size * 0.4, itemScreenY + size * 0.3, size * 0.1, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = `rgba(251, 191, 36, ${itemBrightness})`;
              ctx.fillRect(itemScreenX + size * 0.35, itemScreenY + size * 0.6, size * 0.1, size * 0.3); // Palanca
            } else if (item.type === 'EXIT_PORTAL') {
              // Dibujar Portal de Luz Azul Fosforescente de Extracción Sismográfica
              ctx.lineWidth = 2.5;
              ctx.strokeStyle = `rgba(56, 189, 248, ${itemBrightness})`;
              ctx.beginPath();
              const radiusPhase = size * 0.5 * (1 + Math.sin(totalFrames * 0.12) * 0.12);
              ctx.arc(itemScreenX + size * 0.4, itemScreenY + size * 0.5, radiusPhase, 0, Math.PI * 2);
              ctx.stroke();

              const gradient = ctx.createRadialGradient(
                itemScreenX + size * 0.4, itemScreenY + size * 0.5, size * 0.08,
                itemScreenX + size * 0.4, itemScreenY + size * 0.5, radiusPhase
              );
              gradient.addColorStop(0, `rgba(255, 255, 255, ${itemBrightness})`);
              gradient.addColorStop(0.4, `rgba(56, 189, 248, ${0.7 * itemBrightness})`);
              gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = gradient;
              ctx.beginPath();
              ctx.arc(itemScreenX + size * 0.4, itemScreenY + size * 0.5, radiusPhase, 0, Math.PI * 2);
              ctx.fill();
            } else if (item.type === 'DECORATION') {
              // DETECTAR ARCHETIPOS DECORATIVOS: SI ES HUECO/AGUJERO O PROBABLE PROP 3D VOLUMÉTRICO
              const nameLower = (item.name || '').toLowerCase();
              const isHole = item.char === '🕳️' || nameLower.includes('agujero') || nameLower.includes('fosa') || nameLower.includes('abismo') || nameLower.includes('vacío');
              
              const itemColor = item.color || '#fbbf24';
              const brightness = itemBrightness * 1.25;

              // Definir función interna de proyección local 3D para este objeto
              const project3D = (lx: number, ly: number, lz: number) => {
                // lx, ly son coordenadas relativas al centro del objeto (item.x, item.y)
                // lz es la altura (vertical). wz = 0.5 es plano de suelo, wz = -0.5 es techo.
                const wx = item.x + lx;
                const wy = item.y + ly;
                
                const dxLocal = wx - playerX.current;
                const dyLocal = wy - playerY.current;
                
                let localAngle = Math.atan2(dyLocal, dxLocal);
                let diff = localAngle - playerAngle.current;
                while (diff < -Math.PI) diff += Math.PI * 2;
                while (diff > Math.PI) diff -= Math.PI * 2;
                
                const d = Math.sqrt(dxLocal * dxLocal + dyLocal * dyLocal);
                const correctedD = d * Math.cos(diff);
                if (correctedD <= 0.05) return null;
                
                const screenX = (w / 2) + Math.tan(diff) * (w / 1.45);
                const screenY = (h / 2) + verticalBob + (lz * (h / correctedD));
                
                return { x: screenX, y: screenY, depth: correctedD };
              };

              if (isHole) {
                // ==========================================
                // ABISMO / AGUJERO RETRO-TRIDIMENSIONAL SÓLIDO
                // ==========================================
                ctx.save();
                
                // 1. Rim exterior del agujero en el piso (wz = 0.5)
                const r0 = project3D(-0.45, -0.45, 0.5);
                const r1 = project3D(0.45, -0.45, 0.5);
                const r2 = project3D(0.45, 0.45, 0.5);
                const r3 = project3D(-0.45, 0.45, 0.5);

                // 2. Fondo de la fosa en el abismo profundo (wz = 2.4)
                const b0 = project3D(-0.32, -0.32, 2.4);
                const b1 = project3D(0.32, -0.32, 2.4);
                const b2 = project3D(0.32, 0.32, 2.4);
                const b3 = project3D(-0.32, 0.32, 2.4);

                if (r0 && r1 && r2 && r3) {
                  // Dibujar contorno del hueco plano sobre el suelo
                  ctx.fillStyle = 'rgba(10, 8, 4, 0.95)';
                  ctx.beginPath();
                  ctx.moveTo(r0.x, r0.y);
                  ctx.lineTo(r1.x, r1.y);
                  ctx.lineTo(r2.x, r2.y);
                  ctx.lineTo(r3.x, r3.y);
                  ctx.closePath();
                  ctx.fill();

                  // Dibujar fondo oscuro abisal
                  if (b0 && b1 && b2 && b3) {
                    ctx.fillStyle = '#050402';
                    ctx.beginPath();
                    ctx.moveTo(b0.x, b0.y);
                    ctx.lineTo(b1.x, b1.y);
                    ctx.lineTo(b2.x, b2.y);
                    ctx.lineTo(b3.x, b3.y);
                    ctx.closePath();
                    ctx.fill();

                    // Rejilla de alerta electromagnética fluorescente en el fondo (da sensación de profundidad extrema)
                    ctx.strokeStyle = `rgba(239, 68, 68, ${brightness * 0.85 * (0.8 + Math.sin(totalFrames * 0.1) * 0.2)})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    // Horizontales
                    ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y);
                    ctx.moveTo(b3.x, b3.y); ctx.lineTo(b2.x, b2.y);
                    ctx.moveTo((b0.x+b3.x)/2, (b0.y+b3.y)/2); ctx.lineTo((b1.x+b2.x)/2, (b1.y+b2.y)/2);
                    // Verticales
                    ctx.moveTo(b0.x, b0.y); ctx.lineTo(b3.x, b3.y);
                    ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y);
                    ctx.moveTo((b0.x+b1.x)/2, (b0.y+b1.y)/2); ctx.lineTo((b3.x+b2.x)/2, (b3.y+b2.y)/2);
                    ctx.stroke();
                  }

                  // Dibujar los 4 taludes/rampas laterales oscuras
                  const drawSlope = (pA: any, pB: any, pBottomB: any, pBottomA: any, mult: number) => {
                    if (!pA || !pB || !pBottomB || !pBottomA) return;
                    const grad = ctx.createLinearGradient((pA.x + pB.x)/2, (pA.y + pB.y)/2, (pBottomB.x + pBottomA.x)/2, (pBottomB.y + pBottomA.y)/2);
                    grad.addColorStop(0, `rgba(45, 35, 15, ${brightness * 0.8 * mult})`);
                    grad.addColorStop(0.3, `rgba(20, 15, 5, ${brightness * mult})`);
                    grad.addColorStop(1, '#050402');
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.moveTo(pA.x, pA.y);
                    ctx.lineTo(pB.x, pB.y);
                    ctx.lineTo(pBottomB.x, pBottomB.y);
                    ctx.lineTo(pBottomA.x, pBottomA.y);
                    ctx.closePath();
                    ctx.fill();
                  };

                  drawSlope(r0, r1, b1, b0, 0.9);  // Talud Norte
                  drawSlope(r1, r2, b2, b1, 0.75); // Talud Este
                  drawSlope(r2, r3, b3, b2, 0.6);  // Talud Sur
                  drawSlope(r3, r0, b0, b3, 0.8);  // Talud Oeste

                  // Borde exterior agrietado y dañado (hologram-style)
                  ctx.strokeStyle = `rgba(180, 140, 50, ${brightness * 0.8})`;
                  ctx.lineWidth = 1.5;
                  ctx.beginPath();
                  ctx.moveTo(r0.x, r0.y);
                  ctx.lineTo(r1.x, r1.y);
                  ctx.lineTo(r2.x, r2.y);
                  ctx.lineTo(r3.x, r3.y);
                  ctx.closePath();
                  ctx.stroke();

                  // Agregar algunas fisuras alrededor
                  ctx.strokeStyle = `rgba(180, 140, 50, ${brightness * 0.4})`;
                  ctx.lineWidth = 1;
                  ctx.beginPath();
                  ctx.moveTo(r0.x, r0.y); ctx.lineTo(r0.x - size*0.15, r0.y - size*0.08);
                  ctx.moveTo(r2.x, r2.y); ctx.lineTo(r2.x + size*0.18, r2.y + size*0.12);
                  ctx.stroke();

                  // Etiqueta industrial de advertencia
                  ctx.fillStyle = `rgba(239, 68, 68, ${brightness * 0.9})`;
                  ctx.font = `950 ${Math.max(6, Math.floor(size * 0.12))}px "JetBrains Mono", monospace`;
                  ctx.textAlign = 'center';
                  ctx.fillText("PELIGRO - VACÍO", (r0.x + r1.x)/2 + size*0.1, Math.min(r0.y, r1.y) - size*0.08);
                }
                ctx.restore();

              } else {
                // ==========================================
                // PROP DE DECORACIÓN VOLUMÉTRICA 3D ROTATIVA
                // ==========================================
                ctx.save();

                // 1. Determinar tamaño, altura y estilo según el caracter e información del item
                let dxSize = 0.5; // ancho eje x
                let dySize = 0.5; // largo eje y
                let zBottom = 0.5; // z = 0.5 es piso
                let zTop = -0.15;  // altura superior

                // Rotación basada establemente en sus coordenadas
                const rotAngle = Math.sin(item.x * 23.41 + item.y * 79.13) * Math.PI;

                if (item.char === '┳') { // Mesas sismográficas
                  dxSize = 0.75;
                  dySize = 0.75;
                  zTop = 0.12; 
                } else if (item.char === '█') { // Archivador alto
                  dxSize = 0.45;
                  dySize = 0.45;
                  zTop = -0.45; 
                } else if (item.char === '🪑') { // Sillas
                  dxSize = 0.42;
                  dySize = 0.42;
                  zTop = 0.15;
                } else if (item.char === '📦') { // Cajas
                  dxSize = 0.48;
                  dySize = 0.48;
                  zTop = 0.05;
                } else if (item.char === '🚐' || item.char === '🚓') { // Vehículos pesados
                  dxSize = 0.95;
                  dySize = 1.35;
                  zTop = -0.35;
                } else if (item.char === '🚧' || item.char === '🛑') { // Barreras de precaución/acceso
                  dxSize = 0.78;
                  dySize = 0.30;
                  zTop = 0.08;
                }

                // Definir los 8 vértices locales
                const localVerts = [
                  // Piso (Z = zBottom)
                  { x: -dxSize/2, y: -dySize/2, z: zBottom }, // 0
                  { x: dxSize/2,  y: -dySize/2, z: zBottom }, // 1
                  { x: dxSize/2,  y: dySize/2,  z: zBottom }, // 2
                  { x: -dxSize/2, y: dySize/2,  z: zBottom }, // 3
                  // Techo/Top (Z = zTop)
                  { x: -dxSize/2, y: -dySize/2, z: zTop },    // 4
                  { x: dxSize/2,  y: -dySize/2, z: zTop },    // 5
                  { x: dxSize/2,  y: dySize/2,  z: zTop },    // 6
                  { x: -dxSize/2, y: dySize/2,  z: zTop }     // 7
                ];

                // Proyectar todos los vértices del modelo local
                const projVerts: any[] = [];
                let skipModel = false;
                for (let i = 0; i < 8; i++) {
                  // Rotar punto local en su plano
                  const rx = localVerts[i].x * Math.cos(rotAngle) - localVerts[i].y * Math.sin(rotAngle);
                  const ry = localVerts[i].x * Math.sin(rotAngle) + localVerts[i].y * Math.cos(rotAngle);
                  
                  const p = project3D(rx, ry, localVerts[i].z);
                  if (!p) {
                    skipModel = true;
                    break;
                  }
                  projVerts.push(p);
                }

                if (!skipModel && projVerts.length === 8) {
                  // Definición de las 6 caras del cuboide
                  const cubeFaces = [
                    { indices: [4, 5, 6, 7], shade: 0.95, label: 'top' },
                    { indices: [0, 1, 5, 4], shade: 0.75, label: 'norte' },
                    { indices: [1, 2, 6, 5], shade: 0.85, label: 'este' },
                    { indices: [2, 3, 7, 6], shade: 0.50, label: 'sur' },
                    { indices: [3, 0, 4, 7], shade: 0.65, label: 'oeste' },
                    { indices: [0, 3, 2, 1], shade: 0.30, label: 'bottom' }
                  ];

                  if (item.char === '┳') {
                    // Mesa interactiva: Dibujar tapa flotante superior y 4 patas delgadas individuales
                    const t = projVerts;
                    ctx.fillStyle = `rgba(180, 130, 40, ${brightness * 0.9})`;
                    ctx.strokeStyle = itemColor;
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(t[4].x, t[4].y);
                    ctx.lineTo(t[5].x, t[5].y);
                    ctx.lineTo(t[6].x, t[6].y);
                    ctx.lineTo(t[7].x, t[7].y);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();

                    // Patas de la mesa
                    ctx.strokeStyle = `rgba(100, 80, 40, ${brightness * 0.95})`;
                    ctx.lineWidth = 2.2;
                    for (let pIdx = 0; pIdx < 4; pIdx++) {
                      ctx.beginPath();
                      ctx.moveTo(t[4 + pIdx].x, t[4 + pIdx].y);
                      ctx.lineTo(t[pIdx].x, t[pIdx].y);
                      ctx.stroke();
                    }

                    ctx.fillStyle = itemColor;
                    ctx.font = `bold ${Math.max(8, Math.floor(size * 0.16))}px "JetBrains Mono", monospace`;
                    ctx.textAlign = 'center';
                    ctx.fillText("MESA", (t[4].x + t[6].x)/2, (t[4].y + t[6].y)/2);

                  } else if (item.char === '🪑') {
                    const t = projVerts;
                    // Asiento
                    ctx.fillStyle = `rgba(56, 189, 248, ${brightness * 0.85})`;
                    ctx.strokeStyle = '#0284c7';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(t[4].x, t[4].y);
                    ctx.lineTo(t[5].x, t[5].y);
                    ctx.lineTo(t[6].x, t[6].y);
                    ctx.lineTo(t[7].x, t[7].y);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();

                    // Patas cortas
                    ctx.strokeStyle = `rgba(100, 116, 139, ${brightness})`;
                    ctx.lineWidth = 1.5;
                    for (let pIdx = 0; pIdx < 4; pIdx++) {
                      ctx.beginPath();
                      ctx.moveTo(t[4 + pIdx].x, t[4 + pIdx].y);
                      ctx.lineTo(t[pIdx].x, t[pIdx].y);
                      ctx.stroke();
                    }

                    // Respaldo
                    const backHeight = size * 0.4;
                    ctx.fillStyle = `rgba(3, 105, 161, ${brightness * 0.72})`;
                    ctx.beginPath();
                    ctx.moveTo(t[7].x, t[7].y);
                    ctx.lineTo(t[4].x, t[4].y);
                    ctx.lineTo(t[4].x, t[4].y - backHeight);
                    ctx.lineTo(t[7].x, t[7].y - backHeight);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();

                  } else {
                    // Cuerpos sólidos multi-cara genéricos (Archivadores, Cajas, Vehículos, etc)
                    const sortedFaces = cubeFaces.map(face => {
                      const depths = face.indices.map(idx => projVerts[idx].depth);
                      const avgD = depths.reduce((sum, d) => sum + d, 0) / 4;
                      return { ...face, avgDepth: avgD };
                    }).sort((fA, fB) => fB.avgDepth - fA.avgDepth);

                    sortedFaces.forEach(face => {
                      if (face.label === 'bottom') return; 

                      ctx.beginPath();
                      ctx.moveTo(projVerts[face.indices[0]].x, projVerts[face.indices[0]].y);
                      for (let k = 1; k < 4; k++) {
                        ctx.lineTo(projVerts[face.indices[k]].x, projVerts[face.indices[k]].y);
                      }
                      ctx.closePath();

                      let fR = 217;
                      let fG = 119;
                      let fB = 6; 

                      if (itemColor.startsWith('#')) {
                        const parsed = parseInt(itemColor.slice(1), 16);
                        fR = (parsed >> 16) & 255;
                        fG = (parsed >> 8) & 255;
                        fB = parsed & 255;
                      }

                      const finalR = Math.min(255, fR * brightness * face.shade);
                      const finalG = Math.min(255, fG * brightness * face.shade);
                      const finalB = Math.min(255, fB * brightness * face.shade);

                      ctx.fillStyle = `rgb(${Math.floor(finalR)}, ${Math.floor(finalG)}, ${Math.floor(finalB)})`;
                      ctx.fill();

                      ctx.strokeStyle = `rgba(${Math.floor(fR)}, ${Math.floor(fG)}, ${Math.floor(fB)}, ${brightness})`;
                      ctx.lineWidth = 1.25;
                      ctx.stroke();

                      // Detalles superficiales
                      if (item.char === '█' && face.label !== 'top') {
                        ctx.strokeStyle = `rgba(${Math.floor(fR*0.5)}, ${Math.floor(fG*0.5)}, ${Math.floor(fB*0.5)}, ${brightness})`;
                        ctx.lineWidth = 1;
                        const pY1 = (projVerts[face.indices[0]].y + projVerts[face.indices[3]].y) * 0.5;
                        const pX1 = (projVerts[face.indices[0]].x + projVerts[face.indices[3]].x) * 0.5;
                        const pY2 = (projVerts[face.indices[1]].y + projVerts[face.indices[2]].y) * 0.5;
                        const pX2 = (projVerts[face.indices[1]].x + projVerts[face.indices[2]].x) * 0.5;
                        ctx.beginPath();
                        ctx.moveTo(pX1, pY1);
                        ctx.lineTo(pX2, pY2);
                        ctx.stroke();
                      }
                    });
                  }

                  // Escribir etiqueta técnica arriba
                  const centerModelX = (projVerts[4].x + projVerts[6].x)/2;
                  const topModelY = Math.min(projVerts[4].y, projVerts[5].y, projVerts[6].y, projVerts[7].y) - 6;
                  ctx.fillStyle = `rgba(251, 191, 36, ${brightness * 0.8})`;
                  ctx.font = `800 ${Math.max(6, Math.floor(size * 0.12))}px "JetBrains Mono", monospace`;
                  ctx.textAlign = 'center';
                  ctx.fillText(item.name ? item.name.toUpperCase() : "EQUIPAMIENTO", centerModelX, topModelY);
                }
                ctx.restore();
              }
            }
          }
        }
      });

      // -------------------------------------------------------------
      // VII-B. RENDER DE LUMINARIAS FÍSICAS DE TECHO PROCEDURALES 2.5D
      // -------------------------------------------------------------
      activeLightsNearPlayer.current.forEach((light) => {
        const dx = light.x + 0.5 - playerX.current;
        const dy = light.y + 0.5 - playerY.current;
        let itemAngle = Math.atan2(dy, dx);
        let diffAngle = itemAngle - playerAngle.current;

        while (diffAngle < -Math.PI) diffAngle += Math.PI * 2;
        while (diffAngle > Math.PI) diffAngle -= Math.PI * 2;

        const distanceToLight = Math.sqrt(dx * dx + dy * dy);

        // Dibujar si está en el campo de visión, no demasiado lejos, y no bloqueado por muros
        if (Math.abs(diffAngle) < fov / 1.1 && distanceToLight < 15) {
          const colIdx = Math.floor(((diffAngle + halfFov) / fov) * columns);
          if (colIdx >= 0 && colIdx < columns && distanceToLight < depthBuffer[colIdx]) {
            const verticalBob = Math.sin(movementOscillation.current) * 4;
            const size = Math.min(h, h / (distanceToLight || 0.01)) * 0.4;
            const itemScreenX = (w / 2) + Math.tan(diffAngle) * (w / 1.45) - (size / 2);
            
            // Alinear al plano superior del techo
            const wallH = h / (distanceToLight || 0.01);
            const yCeiling = (h - wallH) / 2 + verticalBob;
            const itemScreenY = yCeiling;

            const lightIntensity = light.intensity;

            ctx.save();
            if (light.type === 'PORTAL') {
              // Núcleo de extracción sismológica (luz azul)
              ctx.strokeStyle = `rgba(56, 189, 248, ${0.4 + lightIntensity * 0.4})`;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(itemScreenX + size / 2, itemScreenY + size * 0.2, size * 0.4, 0, Math.PI * 2);
              ctx.stroke();

              const glow = ctx.createRadialGradient(
                itemScreenX + size / 2, itemScreenY + size * 0.2, 0,
                itemScreenX + size / 2, itemScreenY + size * 0.2, size * 0.4
              );
              glow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
              glow.addColorStop(0.3, 'rgba(56, 189, 248, 0.65)');
              glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = glow;
              ctx.beginPath();
              ctx.arc(itemScreenX + size / 2, itemScreenY + size * 0.2, size * 0.4, 0, Math.PI * 2);
              ctx.fill();
            } else if (light.type === 'LÁMPARA') {
              // Lámpara cálida de oficina colgada por cable de red
              ctx.fillStyle = '#222225'; // Soporte metálico
              ctx.fillRect(itemScreenX + size * 0.42, itemScreenY, size * 0.16, size * 0.08);

              ctx.strokeStyle = '#18181b'; // Cable tensor sismográfico
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.moveTo(itemScreenX + size * 0.5, itemScreenY + size * 0.08);
              ctx.lineTo(itemScreenX + size * 0.5, itemScreenY + size * 0.28);
              ctx.stroke();

              if (lightIntensity > 0.05) {
                const gr = ctx.createRadialGradient(
                  itemScreenX + size * 0.5, itemScreenY + size * 0.36, 1,
                  itemScreenX + size * 0.5, itemScreenY + size * 0.36, size * 0.22
                );
                gr.addColorStop(0, `rgba(255, 255, 255, ${lightIntensity})`);
                gr.addColorStop(0.45, `rgba(251, 191, 36, ${0.8 * lightIntensity})`);
                gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = gr;
                ctx.beginPath();
                ctx.arc(itemScreenX + size * 0.5, itemScreenY + size * 0.36, size * 0.22, 0, Math.PI * 2);
                ctx.fill();
              } else {
                ctx.fillStyle = '#4c4c4e'; // Bombilla fundida apagada
                ctx.beginPath();
                ctx.arc(itemScreenX + size * 0.5, itemScreenY + size * 0.36, size * 0.07, 0, Math.PI * 2);
                ctx.fill();
              }
            } else if (light.type === 'EMERGENCIA') {
              // Faro de emergencia de batería (Lámpara roja de aviso)
              ctx.fillStyle = '#6f1d1d';
              ctx.fillRect(itemScreenX + size * 0.36, itemScreenY, size * 0.28, size * 0.12);

              if (lightIntensity > 0.05) {
                const gr = ctx.createRadialGradient(
                  itemScreenX + size * 0.5, itemScreenY + size * 0.16, 1,
                  itemScreenX + size * 0.5, itemScreenY + size * 0.16, size * 0.22
                );
                gr.addColorStop(0, '#fecaca');
                gr.addColorStop(0.4, `rgba(239, 68, 68, ${0.85 * lightIntensity})`);
                gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = gr;
                ctx.beginPath();
                ctx.arc(itemScreenX + size * 0.5, itemScreenY + size * 0.16, size * 0.22, 0, Math.PI * 2);
                ctx.fill();
              } else {
                ctx.fillStyle = '#2d1212';
                ctx.beginPath();
                ctx.arc(itemScreenX + size * 0.5, itemScreenY + size * 0.16, size * 0.06, 0, Math.PI * 2);
                ctx.fill();
              }
            } else if (light.type === 'DESENCHUFADO') {
              // Cable vacío colgando suelto (luminaria rota robada o rota)
              ctx.strokeStyle = '#3a3a3d';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(itemScreenX + size * 0.5, itemScreenY);
              ctx.bezierCurveTo(
                itemScreenX + size * 0.44, itemScreenY + size * 0.2,
                itemScreenX + size * 0.54, itemScreenY + size * 0.3,
                itemScreenX + size * 0.48, itemScreenY + size * 0.42
              );
              ctx.stroke();
            } else {
              // 'FLUORESCENTE': Tubo de neón blanco/cian horizontal industrial estándar
              ctx.fillStyle = '#2d2d2f';
              ctx.fillRect(itemScreenX + size * 0.12, itemScreenY, size * 0.76, size * 0.08);

              if (lightIntensity > 0.05) {
                ctx.shadowColor = light.color;
                ctx.shadowBlur = size * 0.2 * lightIntensity;

                const gr = ctx.createLinearGradient(
                  itemScreenX + size * 0.18, 0,
                  itemScreenX + size * 0.82, 0
                );
                gr.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
                gr.addColorStop(0.5, `rgba(255, 255, 255, ${lightIntensity})`);
                gr.addColorStop(1, 'rgba(255, 255, 255, 0.5)');

                ctx.fillStyle = gr;
                ctx.fillRect(itemScreenX + size * 0.18, itemScreenY + size * 0.08, size * 0.64, size * 0.05);
              } else {
                ctx.fillStyle = '#555558';
                ctx.fillRect(itemScreenX + size * 0.18, itemScreenY + size * 0.08, size * 0.64, size * 0.04);
              }
            }
            ctx.restore();
          }
        }
      });

      // -------------------------------------------------------------
      // VIII. RENDER DE ENEMIGOS E ILUMINACIÓN DE ESPÍRITU ESPECTRAL
      // -------------------------------------------------------------
      
      // 1. DIBUJAR AL ESPECTRO (ENTIDAD FASE II: Terrorífico y Variable)
      if (enemyActive.current && gameState === 'PLAYING') {
        const dx = enemyX.current - playerX.current;
        const dy = enemyY.current - playerY.current;
        let enemyAngleToPlayer = Math.atan2(dy, dx);
        let diffAngle = enemyAngleToPlayer - playerAngle.current;

        while (diffAngle < -Math.PI) diffAngle += Math.PI * 2;
        while (diffAngle > Math.PI) diffAngle -= Math.PI * 2;

        const distanceToEnemy = Math.sqrt(dx * dx + dy * dy);

        if (Math.abs(diffAngle) < fov / 1.35 && distanceToEnemy < 14) {
          const colIdx = Math.floor(((diffAngle + halfFov) / fov) * columns);
          if (colIdx >= 0 && colIdx < columns && distanceToEnemy < depthBuffer[colIdx]) {
            const verticalBob = Math.sin(movementOscillation.current) * 4;
            const floatOffset = Math.sin(enemyOscillation.current) * 9; 
            const size = Math.min(h, h / (distanceToEnemy || 0.01)) * 1.15;
            const enemyScreenX = (w / 2) + Math.tan(diffAngle) * (w / 1.45) - (size / 2);
            const enemyScreenY = (h - size) / 2 + verticalBob + floatOffset;

            ctx.shadowBlur = Math.max(2, 35 - distanceToEnemy * 2.2);
            ctx.shadowColor = currentWorld === 'POOLROOMS' ? 'rgba(6, 182, 212, 0.8)' : 'rgba(239, 68, 68, 0.75)';

            const bodyWidth = size * 0.38 * (1.0 + Math.sin(totalFrames * 0.12) * 0.08);
            
            // Cuerpo adaptativo: Sólido sombra en Oficinas vs. Glistening traslúcido cian en Poolrooms
            if (currentWorld === 'POOLROOMS') {
              ctx.fillStyle = `rgba(14, 116, 144, ${Math.max(0.4, 0.85 - distanceToEnemy / 10)})`;
            } else {
              ctx.fillStyle = `rgba(5, 5, 5, ${Math.max(0.65, 1.15 - distanceToEnemy / 9)})`;
            }
            
            ctx.beginPath();
            ctx.ellipse(enemyScreenX + size / 2, enemyScreenY + size * 0.22, bodyWidth * 0.45, size * 0.15, 0, 0, Math.PI * 2);
            ctx.moveTo(enemyScreenX + size / 2 - bodyWidth / 2, enemyScreenY + size * 0.34);
            ctx.lineTo(enemyScreenX + size / 2 + bodyWidth / 2, enemyScreenY + size * 0.34);
            ctx.lineTo(enemyScreenX + size / 2 + bodyWidth * 0.8, enemyScreenY + size * 0.95);
            ctx.lineTo(enemyScreenX + size / 2 - bodyWidth * 0.8, enemyScreenY + size * 0.95);
            ctx.closePath();
            ctx.fill();

            // Filamentos o tentáculos espectrales inferiores ondulándose por el suelo
            if (currentWorld === 'POOLROOMS') {
              ctx.strokeStyle = `rgba(6, 182, 212, ${0.85 - distanceToEnemy / 10})`;
            } else {
              ctx.strokeStyle = `rgba(3, 3, 3, ${1.15 - distanceToEnemy / 10})`;
            }
            ctx.lineWidth = Math.max(1.5, size * 0.025);
            for (let t = 0; t < 5; t++) {
              ctx.beginPath();
              const startLineX = enemyScreenX + size * (0.35 + t * 0.08);
              const startLineY = enemyScreenY + size * 0.8;
              ctx.moveTo(startLineX, startLineY);
              ctx.quadraticCurveTo(
                startLineX + Math.sin(enemyOscillation.current + t) * (size * 0.12),
                startLineY + size * 0.15,
                startLineX + Math.sin(enemyOscillation.current * 1.5 + t) * (size * 0.2),
                startLineY + size * 0.28
              );
              ctx.stroke();
            }

            // DOS OJOS ROJOS BRILLANTES (Oficina) VS. DOS OJOS CIAN DESTRAGADOS (Poolrooms)
            const eyeFlicker = Math.random() > 0.03;
            if (eyeFlicker) {
              if (currentWorld === 'POOLROOMS') {
                ctx.shadowColor = '#06b6d4';
                ctx.fillStyle = '#22d3ee';
              } else {
                ctx.shadowColor = '#dc2626';
                ctx.fillStyle = '#ef4444';
              }
              const eyeRadialSize = Math.max(2.5, size * 0.038);
              ctx.beginPath();
              ctx.arc(enemyScreenX + size * 0.45, enemyScreenY + size * 0.22, eyeRadialSize, 0, Math.PI * 2);
              ctx.arc(enemyScreenX + size * 0.55, enemyScreenY + size * 0.22, eyeRadialSize, 0, Math.PI * 2);
              ctx.fill();
            }
            
            ctx.shadowBlur = 0; // Desactivar sombras
          }
        }
      }

      // 2. DIBUJAR AL SUJETO COMPAÑERO (Explorador Aliado Hazmat Cooperativo)
      if (isCompSyncActive && gameState === 'PLAYING') {
        const dx = ghostX.current - playerX.current;
        const dy = ghostY.current - playerY.current;
        let ghostAngleToPlayer = Math.atan2(dy, dx);
        let diffAngle = ghostAngleToPlayer - playerAngle.current;

        while (diffAngle < -Math.PI) diffAngle += Math.PI * 2;
        while (diffAngle > Math.PI) diffAngle -= Math.PI * 2;

        const distanceToGhost = Math.sqrt(dx * dx + dy * dy);
        
        if (Math.abs(diffAngle) < fov / 1.35 && distanceToGhost < 14) {
          const colIdx = Math.floor(((diffAngle + halfFov) / fov) * columns);
          if (colIdx >= 0 && colIdx < columns && distanceToGhost < depthBuffer[colIdx]) {
            const verticalBob = Math.sin(movementOscillation.current) * 4;
            const size = Math.min(h, h / (distanceToGhost || 0.01)) * 1.0;
            const ghostScreenX = (w / 2) + Math.tan(diffAngle) * (w / 1.45) - (size / 2);
            const ghostScreenY = (h - size) / 2 + verticalBob;

            const shadowVolume = Math.max(0.08, (1.1 - distanceToGhost / 8)) * ambientLightLevel.current;

            // Traje de cooperativo: Naranja brillante de Oficinas vs. Azul cobalto de buceo para las Albercas
            const rSuit = currentWorld === 'POOLROOMS' ? 14 : 217;
            const gSuit = currentWorld === 'POOLROOMS' ? 116 : 119;
            const bSuit = currentWorld === 'POOLROOMS' ? 144 : 6;

            const rBody = currentWorld === 'POOLROOMS' ? 8 : 200;
            const gBody = currentWorld === 'POOLROOMS' ? 145 : 105;
            const bBody = currentWorld === 'POOLROOMS' ? 178 : 4;

            const rBack = currentWorld === 'POOLROOMS' ? 21 : 100;
            const gBack = currentWorld === 'POOLROOMS' ? 94 : 55;
            const bBack = currentWorld === 'POOLROOMS' ? 108 : 2;

            const rVisor = currentWorld === 'POOLROOMS' ? 34 : 15;
            const gVisor = currentWorld === 'POOLROOMS' ? 197 : 23;
            const bVisor = currentWorld === 'POOLROOMS' ? 94 : 42; // Visor cian fosforescente en poolrooms

            ctx.beginPath();
            ctx.fillStyle = `rgb(${rSuit * shadowVolume}, ${gSuit * shadowVolume}, ${bSuit * shadowVolume})`;
            ctx.arc(ghostScreenX + size / 2, ghostScreenY + size * 0.25, size * 0.14, 0, Math.PI * 2);
            ctx.fill();

            // Visor reflectante
            ctx.beginPath();
            ctx.fillStyle = `rgb(${rVisor * shadowVolume}, ${gVisor * shadowVolume}, ${bVisor * shadowVolume})`;
            ctx.ellipse(ghostScreenX + size / 2, ghostScreenY + size * 0.25, size * 0.07, size * 0.04, 0, 0, Math.PI * 2);
            ctx.fill();

            // Traje aislante del cuerpo
            ctx.beginPath();
            ctx.fillStyle = `rgb(${rBody * shadowVolume}, ${gBody * shadowVolume}, ${bBody * shadowVolume})`;
            ctx.moveTo(ghostScreenX + size * 0.35, ghostScreenY + size * 0.36);
            ctx.lineTo(ghostScreenX + size * 0.65, ghostScreenY + size * 0.36);
            ctx.lineTo(ghostScreenX + size * 0.72, ghostScreenY + size * 0.85);
            ctx.lineTo(ghostScreenX + size * 0.28, ghostScreenY + size * 0.85);
            ctx.closePath();
            ctx.fill();

            // Mochila de soporte vital hermética
            ctx.beginPath();
            ctx.fillStyle = `rgb(${rBack * shadowVolume}, ${gBack * shadowVolume}, ${bBack * shadowVolume})`;
            ctx.rect(ghostScreenX + size * 0.31, ghostScreenY + size * 0.42, size * 0.05, size * 0.3);
            ctx.rect(ghostScreenX + size * 0.64, ghostScreenY + size * 0.42, size * 0.05, size * 0.3);
            ctx.fill();

            // Etiqueta del jugador de red
            ctx.fillStyle = 'rgba(6, 182, 212, 0.8)';
            ctx.font = `bold ${Math.max(8, size * 0.12)}px monospace`;
            ctx.textAlign = 'center';
            ctx.fillText(`OPERADOR_ allied`, ghostScreenX + size / 2, ghostScreenY - 10);
          }
        }
      }

      // --- IX. DIBUJAR BRAZO HAZMAT 3D CON SENSOR Y LINTERNA PROCEDIMENTAL ---
      if (gameState === 'PLAYING') {
        const swayOffsetX = movementSway.current * 1.5;
        const bobOffsetY = Math.sin(movementOscillation.current * 2) * 6;

        const handBaseX = w * 0.76 + swayOffsetX;
        const handBaseY = h * 0.88 + bobOffsetY;

        ctx.save();
        
        ctx.shadowBlur = isFlashlightOn ? 25 : 0;
        ctx.shadowColor = 'rgba(251, 191, 36, 0.38)';

        // 1. Dibujar el brazo manga naranja (Traje Hazmat ASINC)
        ctx.fillStyle = '#ea580c'; // Naranja industrial
        ctx.beginPath();
        ctx.moveTo(handBaseX - w * 0.06, h);
        ctx.lineTo(handBaseX + w * 0.15, h);
        ctx.lineTo(handBaseX + w * 0.09, handBaseY + h * 0.06);
        ctx.lineTo(handBaseX - w * 0.02, handBaseY + h * 0.08);
        ctx.closePath();
        ctx.fill();

        // Pliegues y costuras sombreadas de la manga
        ctx.strokeStyle = '#9a3412';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(handBaseX + w * 0.03, h);
        ctx.quadraticCurveTo(handBaseX + w * 0.06, handBaseY + h * 0.09, handBaseX + w * 0.02, handBaseY + h * 0.07);
        ctx.stroke();

        // 2. Puño del guante protector de caucho negro
        ctx.fillStyle = '#18181b'; // Negro
        ctx.beginPath();
        ctx.ellipse(handBaseX + w * 0.02, handBaseY + h * 0.05, w * 0.036, h * 0.025, Math.PI / 10, 0, Math.PI * 2);
        ctx.fill();

        // 3. Sostener dispositivo de mano (Sensor electromagnético y linterna integrada)
        ctx.fillStyle = '#4b5563'; // Gris industrial
        ctx.fillRect(handBaseX - w * 0.025, handBaseY - h * 0.04, w * 0.042, h * 0.08); // Cuerpo del sensor

        // Pantallita sismográfica encendida en el dispositivo
        ctx.fillStyle = '#06b6d4'; // Cyan luminoso
        ctx.fillRect(handBaseX - w * 0.018, handBaseY - h * 0.03, w * 0.028, h * 0.034);

        // Diseñar gráfica de bio-frecuencia en la pantallita
        ctx.strokeStyle = '#0891b2';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(handBaseX - w * 0.016, handBaseY - h * 0.012);
        ctx.lineTo(handBaseX - w * 0.01, handBaseY - h * 0.025);
        ctx.lineTo(handBaseX - w * 0.005, handBaseY - h * 0.005);
        ctx.lineTo(handBaseX + w * 0.005, handBaseY - h * 0.02);
        ctx.stroke();

        // Lente brillante de la linterna de tungsteno
        ctx.fillStyle = isFlashlightOn ? '#fbbf24' : '#1f2937';
        ctx.beginPath();
        ctx.arc(handBaseX + w * 0.02, handBaseY - h * 0.025, w * 0.012, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // X. FILTRO ANALÓGICO VHS, SCANLINES Y ABERRACIÓN LUMÍNICA
      if (scanlinesActive) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.007)';
        for (let s = 0; s < h; s += 4) {
          ctx.fillRect(0, s, w, 1.5);
        }
      }

      // Grano fino aleatorio (Polvo en la lente / CRT de video casero)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.012)';
      for (let g = 0; g < 12; g++) {
        ctx.fillRect(Math.random() * w, Math.random() * h, Math.random() * 80 + 10, 1.2);
      }

      // Parpadeo de estática al acercarse la presencia de terror
      if (glitchIntensity > 0.1) {
        ctx.fillStyle = `rgba(255, 0, 0, ${glitchIntensity * 0.05})`;
        ctx.fillRect(0, 0, w, h);
        
        ctx.fillStyle = `rgba(0, 0, 0, ${glitchIntensity * 0.15})`;
        for (let g = 0; g < 3; g++) {
          ctx.fillRect(0, Math.random() * h, w, Math.random() * 20);
        }
      }

      // Luz paranoica roja en los bordes de la visera del casco
      if (paranoiaLevel > 40) {
        const edgeIntensity = Math.min(0.68, (paranoiaLevel - 40) / 60);
        ctx.strokeStyle = `rgba(220, 38, 38, ${edgeIntensity})`;
        ctx.lineWidth = 14;
        ctx.strokeRect(0, 0, w, h);
      }

      // Retícula circular diegética (HUD de la lente del casco)
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.06)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.min(w * 0.24, h * 0.32), 0, Math.PI * 2);
      ctx.stroke();

      // -------------------------------------------------------------
      // PLANO SISMOGRÁFICO DE NAVEGACIÓN EN TIEMPO REAL (ESTILO RADAR COMPAS DE FORTNITE)
      // -------------------------------------------------------------
      const minimapCanvas = minimapCanvasRef.current;
      if (minimapCanvas && gameState === 'PLAYING' && !isPaused) {
        const mCtx = minimapCanvas.getContext('2d');
        if (mCtx) {
          const w_m = minimapCanvas.width;
          const h_m = minimapCanvas.height;
          mCtx.clearRect(0, 0, w_m, h_m);

          const cx = w_m / 2;
          const cy = h_m / 2;
          const radius = w_m / 2 - 4; // leave 4px for outer border

          // Recortar en círculo para estética Fortnite pura
          mCtx.save();
          mCtx.beginPath();
          mCtx.arc(cx, cy, radius, 0, Math.PI * 2);
          mCtx.clip();

          // Fondo del radar oscuro semi-transparente
          mCtx.fillStyle = 'rgba(10, 10, 12, 0.85)';
          mCtx.fillRect(0, 0, w_m, h_m);

          // Renderizar celdas del laberinto rotando según la vista del jugador
          mCtx.save();
          mCtx.translate(cx, cy);
          // Rotar en sentido opuesto al ángulo del jugador para que su frente mire siempre hacia arriba en el HUD
          mCtx.rotate(-playerAngle.current - Math.PI / 2);

          const cellSize = 10; // Tamaño de cada celda de cuadrícula
          const pX = playerX.current;
          const pY = playerY.current;

          const range = 8; // Rango visible de celdas alrededor
          const minCol = Math.max(0, Math.floor(pX - range));
          const maxCol = Math.min(100, Math.ceil(pX + range));
          const minRow = Math.max(0, Math.floor(pY - range));
          const maxRow = Math.min(100, Math.ceil(pY + range));

          for (let rIdx = minRow; rIdx < maxRow; rIdx++) {
            for (let cIdx = minCol; cIdx < maxCol; cIdx++) {
              const isWall = mapGrid.current[rIdx] && mapGrid.current[rIdx][cIdx] > 0;
              let cellType = 0;
              if (gridCellsRef.current[rIdx]) {
                cellType = gridCellsRef.current[rIdx][cIdx] || 0;
              }

              // Coordenadas relativas al jugador en el radar
              const rx = (cIdx - pX) * cellSize;
              const ry = (rIdx - pY) * cellSize;

              if (isWall) {
                // Pared: Gris oscuro/turquesa según bioma
                mCtx.fillStyle = currentWorld === 'POOLROOMS' ? '#164e63' : '#3f3f46';
                mCtx.fillRect(rx, ry, cellSize - 0.5, cellSize - 0.5);
              } else {
                // Pasillo despejado: Semitransparente
                mCtx.fillStyle = currentWorld === 'POOLROOMS' ? 'rgba(21, 94, 117, 0.2)' : 'rgba(39, 39, 42, 0.35)';
                mCtx.fillRect(rx, ry, cellSize - 0.5, cellSize - 0.5);

                // Zonas o puntos de control diegéticos
                if (cellType === 5) { // Portal de salida final
                  mCtx.fillStyle = '#0ea5e9';
                  mCtx.fillRect(rx, ry, cellSize - 0.5, cellSize - 0.5);
                } else if (cellType === 3) { // Zona de re-vinculación/Inicio
                  mCtx.fillStyle = '#10b981';
                  mCtx.fillRect(rx, ry, cellSize - 0.5, cellSize - 0.5);
                } else if (cellType === 2) { // Sala Sismológica especial
                  mCtx.fillStyle = '#b45309';
                  mCtx.fillRect(rx, ry, cellSize - 0.5, cellSize - 0.5);
                }
              }
            }
          }

          // Dibujar luces físicas activas como pequeños halos relucientes en el radar
          const activeLights = Object.values(physicalLightsRef.current) as PhysicalLightFixture[];
          activeLights.forEach((light) => {
            if (light.intensity > 0.1) {
              const lx = (light.x + 0.5 - pX) * cellSize;
              const ly = (light.y + 0.5 - pY) * cellSize;
              // Dibujar un pequeño punto de luz
              mCtx.fillStyle = light.color;
              mCtx.beginPath();
              mCtx.arc(lx, ly, 2, 0, Math.PI * 2);
              mCtx.fill();
            }
          });

          mCtx.restore(); // Restaurar de la rotación/traslación del mapa

          // Dibujar el marcador del jugador en el centro (flecha que siempre apunta hacia arriba)
          mCtx.fillStyle = '#f59e0b'; // Ámbar de sistema ASINC
          mCtx.shadowColor = '#f59e0b';
          mCtx.shadowBlur = 6;
          mCtx.beginPath();
          mCtx.moveTo(cx, cy - 6);
          mCtx.lineTo(cx - 5, cy + 5);
          mCtx.lineTo(cx + 5, cy + 5);
          mCtx.closePath();
          mCtx.fill();
          mCtx.shadowBlur = 0;

          // Dibujar retículas de rango (anillos de proximidad concéntricos)
          mCtx.strokeStyle = 'rgba(245, 158, 11, 0.18)';
          mCtx.lineWidth = 1;
          mCtx.beginPath();
          mCtx.arc(cx, cy, radius * 0.45, 0, Math.PI * 2);
          mCtx.arc(cx, cy, radius * 0.82, 0, Math.PI * 2);
          mCtx.stroke();

          mCtx.restore(); // Quitar clip del círculo interno

          // Anillo o bisel exterior metálico e industrial
          mCtx.strokeStyle = currentWorld === 'POOLROOMS' ? '#0891b2' : '#f59e0b';
          mCtx.lineWidth = 2.5;
          mCtx.beginPath();
          mCtx.arc(cx, cy, radius, 0, Math.PI * 2);
          mCtx.stroke();

          // Letras de brújula cardinal rotantes en el borde exterior
          mCtx.save();
          mCtx.translate(cx, cy);
          const compassAngle = -playerAngle.current - Math.PI / 2;
          mCtx.fillStyle = '#ffffff';
          mCtx.font = '900 9px monospace';
          mCtx.textAlign = 'center';
          mCtx.textBaseline = 'middle';

          const drawDirections = (label: string, angleOffset: number) => {
            const theta = compassAngle + angleOffset;
            const tx = Math.cos(theta) * (radius - 9);
            const ty = Math.sin(theta) * (radius - 9);
            mCtx.fillText(label, tx, ty);
          };

          drawDirections('N', 0);
          drawDirections('E', Math.PI / 2);
          drawDirections('S', Math.PI);
          drawDirections('W', -Math.PI / 2);
          mCtx.restore();
        }
      }

      animationFrameId.current = requestAnimationFrame(renderSceneLoop);
    };

    if (gameState === 'PLAYING' && !isPaused && !activeNoteText) {
      renderSceneLoop();
    }

    return () => {
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
    };
  }, [gameState, isPaused, isCompSyncActive, isFlashlightOn, paranoiaLevel, scanlinesActive, activeNoteText, repairedBreakers]);

  const handleRestart = () => {
    rebuildLiminalLevel(Number(currentSeed));
    flashlightCharge.current = 100;
    setFlashlightBattery(100);
    setParanoiaLevel(8);
    setHeartRate(68);
    setIsPaused(false);
    setScoreItemsCollected(0);
    setRepairedBreakers([]);
    setActiveNoteText(null);
    setGameState('PLAYING');
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(fileRegistry[selectedFile].code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full h-screen relative bg-black flex flex-col overflow-hidden select-none" id="liminal-vibe-game-viewport" ref={canvasContainerRef}>
      
      {/* 1. LIENZO NÚCLEO: RENDERIZACIÓN 2.5D REAL (Sustituye todo el fondo) */}
      <canvas
        ref={canvasRef}
        onClick={() => {
          if (gameState === 'BOOT') {
            setGameState('PLAYING');
            startAudioEngine();
          }
        }}
        className="absolute inset-0 w-full h-full object-cover cursor-crosshair block bg-zinc-950"
        id="neural-raycast-canvas"
      />

      {/* Visor curvado de vidrio del casco Hazmat */}
      {helmetVisorFrame && gameState === 'PLAYING' && (
        <div className="pointer-events-none absolute inset-0 border-[35px] border-black/80 rounded-[40px] shadow-[inset_0_0_120px_rgba(217,119,6,0.12)]"></div>
      )}
      
      {/* Filtro CRT integral analógico */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.22)_50%)] bg-[size:100%_4px] mix-blend-overlay"></div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,0,0,0)_30%,rgba(0,0,0,0.85)_100%)]"></div>

      {/* 2. HUD DIEGÉTICO E INMERSIVO (Model 10 PDS HUD) */}
      {gameState === 'PLAYING' && (
        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8">
          
          {/* HUD Superior: Telemetría de Superviviencia */}
          <div className="flex justify-between items-start">
            
            {/* Izquierda: Bio-Monitoreo (PDS Biosensor) */}
            <div className="flex flex-col gap-1 bg-black/75 border border-zinc-850 px-4 py-3 rounded backdrop-blur-md pointer-events-auto shadow-2xl max-w-xs transition duration-200">
              <span className="text-[9px] text-amber-500 font-mono font-bold tracking-widest block flex items-center gap-1.5 uppercase">
                <Activity className="h-3.5 w-3.5 text-rose-500 animate-pulse" />
                <span>ASINC MODEL-10 // BIO-STATUS</span>
              </span>
              <div className="flex flex-col gap-1 text-[11px] font-mono text-zinc-300 mt-1">
                <div className="flex justify-between">
                  <span>BIO-RITMO:</span>
                  <span className="text-white font-bold tracking-wide">{heartRate} BPM</span>
                </div>
                <div className="flex justify-between">
                  <span>PARANOIA:</span>
                  <span className="text-rose-400 font-bold">{paranoiaLevel}%</span>
                </div>
                <div className="w-full bg-zinc-950 h-1 border border-zinc-850 rounded mt-1 overflow-hidden">
                  <div 
                    className="h-full bg-rose-600 transition-all duration-300" 
                    style={{ width: `${Math.min(100, paranoiaLevel * 1.2)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Centro: Transmisiones de Radio de Soporte */}
            <div className="hidden lg:flex items-center gap-2 bg-black/80 border border-amber-500/10 px-4 py-2.5 rounded backdrop-blur-sm pr-6">
              <Radio className="h-4 w-4 text-amber-400 animate-pulse flex-shrink-0" />
              <div className="text-[10px] font-mono leading-tight tracking-wider text-amber-300 max-w-sm uppercase">
                {radioTransmission}
              </div>
            </div>

            {/* Derecha: Red Local, Batería y Minimapa Sismográfico en tiempo real */}
            <div className="flex flex-col gap-3 items-end pointer-events-auto">
              
              {/* Minimapa Circular (Estilo Fortnite / ASINC HUD) */}
              <div className="relative border border-amber-500/20 bg-zinc-950/90 rounded-full p-1.5 shadow-3xl overflow-hidden backdrop-blur-md">
                <canvas 
                  ref={minimapCanvasRef} 
                  width={128} 
                  height={128}
                  className="rounded-full select-none block"
                  title="Sismógrafo de Posición Angular (Tiempo Real)"
                />
              </div>

              {/* Red Local y Batería de Linterna Fluorescente */}
              <div className="flex flex-col gap-1 bg-black/75 border border-zinc-850 px-4 py-3 rounded backdrop-blur-md shadow-2xl text-right font-mono items-end transition duration-200">
                <span className="text-[9px] text-amber-500 font-bold block tracking-widest flex items-center gap-1.5 uppercase">
                  <Wifi className="h-3 w-3 text-cyan-400" />
                  <span>P2P NETWORK PROTOCOL</span>
                </span>
                <div className="flex flex-col gap-1 text-[11px] text-zinc-350 mt-1">
                  <div className="flex items-center gap-2 justify-end">
                    <span>LINK:</span>
                    <span className={isCompSyncActive ? "text-cyan-400 font-bold" : "text-zinc-500"}>
                      {isCompSyncActive ? "SYNC-OK (30Hz)" : "OFFLINE"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 mt-1 items-end">
                    <div className="flex justify-between w-28 text-[10px] gap-2">
                       <span>LINTERNA:</span>
                      <span className={`font-bold ${flashlightBattery > 25 ? "text-yellow-400" : "text-red-500 animate-pulse"}`}>
                        {flashlightBattery > 0 ? `${flashlightBattery}%` : "VACÍO"}
                      </span>
                    </div>
                    <div className="w-28 bg-zinc-900 h-1 border border-zinc-800 rounded overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-300 ${flashlightBattery > 25 ? "bg-yellow-400" : "bg-red-500 animate-pulse"}`} 
                        style={{ width: `${flashlightBattery}%` }} 
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* HUD Central: Cuadro de Prompt Interactivo para [E] */}
          {activeInteractivePrompt && (
            <div className="absolute top-[52%] left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/85 border border-amber-500 text-amber-400 px-5 py-3 rounded-md font-mono text-center shadow-[0_0_40px_rgba(245,158,11,0.25)] pointer-events-none select-none animate-pulse max-w-xs z-20">
              <span className="text-[10px] text-zinc-500 block uppercase tracking-widest font-bold">INTERACTIVO DETECTADO</span>
              <div className="text-sm font-bold uppercase tracking-wider mt-1 flex items-center justify-center gap-2 text-white">
                <span className="bg-amber-600 px-1.5 py-0.5 rounded text-black text-xs font-black">E</span>
                <span>{activeInteractivePrompt}</span>
              </div>
            </div>
          )}

          {/* HUD Inferior: Controles Operativos Integrados */}
          <div className="flex justify-between items-end">
            
            {/* Cuadro de Información de Control y Puntuación Coleccionable */}
            <div className="bg-black/75 border border-zinc-850 px-4 py-3 rounded backdrop-blur-md pointer-events-auto text-[11px] font-mono text-zinc-300 space-y-2 max-w-xs shadow-2xl">
              <div className="flex justify-between items-center border-b border-zinc-800 pb-1">
                <span className="text-[9px] text-amber-500 font-bold uppercase tracking-wider">GUÍA EN OPERACIÓN</span>
                <span className="bg-amber-950 px-1.5 py-0.5 rounded text-[9.5px] border border-amber-800 text-amber-400 font-bold">
                  {scoreItemsCollected}/3 REGISTROS
                </span>
              </div>
              <p className="leading-tight text-zinc-400 text-[10px]">
                Mover: <strong className="text-white">W A S D</strong> / Flechas.<br />
                Correr (Aumenta ruido): <strong className="text-cyan-400">SHIFT</strong>.<br />
                Interactuar: <strong className="text-amber-400">E</strong> sobre registros / disyuntores.
              </p>
              <div className="flex gap-2 pt-1 border-t border-zinc-900">
                <button
                  onClick={handleCrankFlashlight}
                  className="flex items-center gap-1.5 px-2 py-1 bg-amber-950/20 hover:bg-amber-950/40 text-amber-500 border border-amber-900/40 rounded text-[9px] transition font-bold uppercase tracking-wider cursor-pointer"
                  title="Dar cuerda manual a la dinamo"
                >
                  <BatteryCharging className="h-3.5 w-3.5 animate-pulse" />
                  <span>Dinamo [R]</span>
                </button>
                <button
                  onClick={() => setIsFlashlightOn(prev => !prev)}
                  className="px-2 py-1 bg-zinc-900 hover:bg-zinc-800 text-white rounded text-[9px] border border-zinc-700 font-mono tracking-wide cursor-pointer"
                >
                  <span>Luz [F]</span>
                </button>
              </div>
            </div>

            {/* Menú de Pausa o Ajustes mimetizado para inmersión */}
            <div className="flex gap-2 pointer-events-auto">
              <button
                onClick={() => setIsPaused(prev => !prev)}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-black/85 border border-zinc-800 hover:border-amber-600 hover:bg-amber-950/15 text-zinc-300 hover:text-white rounded text-[11px] font-mono tracking-wider transition cursor-pointer shadow-xl"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>{isPaused ? "REANUDAR SIMULACIÓN" : "SISTEMA DE CONFIGURACIÓN"}</span>
              </button>
            </div>

          </div>

          {/* Estado crítico visual de sismo */}
          {paranoiaLevel > 45 && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-950/85 border-2 border-red-800 text-red-100 px-6 py-4 rounded font-mono text-center shadow-[0_0_60px_rgba(239,68,68,0.45)] animate-pulse pointer-events-none select-none max-w-xs">
              <ShieldAlert className="h-7 w-7 text-red-500 mx-auto mb-1 animate-bounce" />
              <div className="text-[11px] font-bold uppercase tracking-widest">NIVEL DE PARANOIA CRÍTICO</div>
              <div className="text-[9px] text-red-400 mt-0.5 uppercase">Efecto Glitch de Video VHS detectado</div>
            </div>
          )}

        </div>
      )}

      {/* 3. MENU DE INICIO INTERACTIVO (BOOT SYSTEM 1989) */}
      {gameState === 'BOOT' && (
        <div className="absolute inset-x-0 inset-y-0 bg-[#020101] flex flex-col items-center justify-center p-6 select-none z-30" id="intro-screen">
          <div className="w-full max-w-2xl space-y-8 relative border border-zinc-850 px-8 py-10 rounded bg-[#010204]/98 shadow-[0_0_120px_rgba(251,191,36,0.08)]">
            <div className="absolute -top-3 left-6 bg-black px-2.5 py-0.5 border border-zinc-800 text-[8.5px] font-mono text-amber-500 tracking-widest font-black uppercase">
              A.S.I.N.C. COCKPIT // V3.2-SECURE
            </div>
            
            <div className="text-center space-y-1">
              <span className="text-amber-500 h-8 w-8 mx-auto animate-pulse block font-bold text-2xl font-mono">▲</span>
              <h1 className="text-white text-3xl font-black tracking-[0.22em] font-mono uppercase">ECHOES OF LIMINALITY</h1>
              <span className="text-[9px] font-mono text-zinc-500 max-w-md mx-auto block uppercase tracking-[0.25em]">
                DISPOSITIVO DE COMPRESIÓN SENSORIAL DIEGÉTICO MODELO 10
              </span>
            </div>

            <p className="text-zinc-400 text-[11px] font-mono leading-relaxed max-w-xl mx-auto text-center">
              Inserción física en coordenadas no euidianas deterministas. Las expediciones locales exigen recuperar tres microfichas magnéticas de registro científico y restaurar los disyuntores sismográficos síncronos de pared. Evite el contacto visual con las manifestaciones fotosensibles.
            </p>

            {onOpenStudio && (
              <div className="bg-emerald-950/20 border border-emerald-900/60 p-4 rounded text-center space-y-2 relative" id="dbg-radar-trigger">
                <div className="absolute top-[-7px] right-4 bg-black px-1.5 border border-emerald-800 text-[7px] font-mono text-emerald-400 tracking-widest font-black uppercase">
                  NUEVA FASE TÉCNICA
                </div>
                <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest block">
                  ★ SISTEMA DE GRAFOS COMPILADOS REVELADOS EN 2D
                </span>
                <p className="text-zinc-400 text-[9px] font-mono leading-relaxed max-w-md mx-auto">
                  La simulación contiene el algoritmo de crecimiento en cuadrícula de pasillos limitados con habitaciones especiales elegidas cada 7 pasillos en nodos hoja desocupados.
                </p>
                <button
                  onClick={onOpenStudio}
                  className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-mono text-[10px] font-bold tracking-widest transition duration-200 rounded uppercase cursor-pointer flex items-center justify-center gap-1.5 mx-auto shadow-md animate-pulse"
                >
                  <span>INICIAR SIMULACIÓN DE GRAFO EN CUADRÍCULA 2D</span>
                  <span>▶</span>
                </button>
              </div>
            )}

            <div className="text-left space-y-3">
              <span className="text-[10px] text-zinc-400 font-bold font-mono tracking-wider block border-b border-zinc-900 pb-1 uppercase">SELECCIONE EL BIOMA DE EXTRACCIÓN</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Opción Oficinas */}
                <button
                  onClick={() => {
                    setCurrentWorld('OFICINAS');
                    rebuildLiminalLevel(currentSeed, 'OFICINAS');
                    setGameState('PLAYING');
                    startAudioEngine();
                  }}
                  className="group relative flex flex-col items-start px-5 py-4 bg-amber-950/10 hover:bg-amber-950/20 border border-amber-950/60 hover:border-amber-500 text-left rounded transition-all duration-300 cursor-pointer shadow-md hover:shadow-amber-500/5"
                >
                  <div className="flex justify-between items-center w-full">
                    <span className="text-[12px] font-black text-amber-400 uppercase tracking-wider font-mono">SECTOR_1 // MEMBRANA ACÚSTICA</span>
                    <span className="bg-amber-500/10 px-1.5 py-0.5 rounded text-[8px] font-black text-amber-500 border border-amber-500/20 uppercase">OFFICES</span>
                  </div>
                  <p className="text-zinc-400 text-[9.5px] leading-relaxed font-mono mt-1.5 pl-0.5">
                    Entorno de yeso envejecido, alfombras monótonas mojadas y ruido de bobina de 55Hz constante. La entidad asume un aspecto espectral de sombra densa.
                  </p>
                  <div className="text-[9px] font-black font-mono text-amber-500/80 mt-3 group-hover:text-amber-400 uppercase flex items-center gap-1">
                    <span>VINCULAR VISOR DE OFICINA</span> <span className="text-xs transition-transform group-hover:translate-x-1">→</span>
                  </div>
                </button>

                {/* Opción Poolrooms */}
                <button
                  onClick={() => {
                    setCurrentWorld('POOLROOMS');
                    rebuildLiminalLevel(currentSeed, 'POOLROOMS');
                    setGameState('PLAYING');
                    startAudioEngine();
                  }}
                  className="group relative flex flex-col items-start px-5 py-4 bg-cyan-950/10 hover:bg-cyan-950/20 border border-cyan-950/60 hover:border-cyan-400 text-left rounded transition-all duration-300 cursor-pointer shadow-md hover:shadow-cyan-400/5"
                >
                  <div className="flex justify-between items-center w-full">
                    <span className="text-[12px] font-black text-cyan-400 uppercase tracking-wider font-mono">SECTOR_4 // ALBERCAS SUBTERRÁNEAS</span>
                    <span className="bg-cyan-500/10 px-1.5 py-0.5 rounded text-[8px] font-black text-cyan-400 border border-cyan-400/20 uppercase">POOLROOMS</span>
                  </div>
                  <p className="text-zinc-400 text-[9.5px] leading-relaxed font-mono mt-1.5 pl-0.5">
                    Azulejos blancos esmaltados, aguas templadas cloradas con reverberación sónica acuática profunda. La entidad asume las propiedades físicas de un espectro líquido.
                  </p>
                  <div className="text-[9px] font-black font-mono text-cyan-400/80 mt-3 group-hover:text-cyan-300 uppercase flex items-center gap-1">
                    <span>VINCULAR VISOR DE POOLROOMS</span> <span className="text-xs transition-transform group-hover:translate-x-1">→</span>
                  </div>
                </button>

              </div>
            </div>
            
            <div className="flex justify-between items-center text-[9px] text-zinc-600 font-mono tracking-wider uppercase border-t border-zinc-950 pt-5">
              <span>Shift+L // PUENTE DE DEPURA-INGENIERÍA</span>
              <span className="text-zinc-500">ASINC CORP © 1989</span>
            </div>
          </div>
        </div>
      )}

      {/* 4. MENÚ DE MUERTE INTEGRAL (ANOMALÍA DETECTADA) */}
      {gameState === 'CAUGHT' && (
        <div className="absolute inset-x-0 inset-y-0 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-6 select-none z-40 animate-fade-in" id="death-screen">
          <div className="max-w-md space-y-6 text-center border border-red-900/60 p-8 rounded bg-zinc-950/90 shadow-[0_0_80px_rgba(239,68,68,0.3)]">
            <h1 className="text-red-600 text-2xl font-black tracking-widest uppercase font-mono animate-pulse">
              COLISIÓN CON ANOMALÍA espectral
            </h1>
            
            <div className="text-xs font-mono text-zinc-400 leading-relaxed space-y-3">
              <p>Tu bio-firma sufrió una ruptura de consistencia física por colisión directa con el Espectro.</p>
              <div className="p-3 bg-black/80 border border-zinc-900 rounded text-[10px] text-zinc-300 text-left">
                Coordenada cuántica de compresión: <span className="text-amber-500 font-bold">{currentSeed}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={handleRestart}
                className="px-6 py-3 bg-gradient-to-r from-red-800 to-red-700 hover:from-red-700 hover:to-red-600 text-white rounded text-xs font-bold font-mono tracking-widest transition duration-200 cursor-pointer uppercase flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Re-vincular Sujeto (Teclado [R])</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4-B. MENÚ DE CAÍDA AL RETÍCULO (GRAVEDAD ANÓMALA) */}
      {gameState === 'FALLEN' && (
        <div className="absolute inset-x-0 inset-y-0 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-6 select-none z-40 animate-fade-in" id="fallen-screen">
          <div className="max-w-md space-y-6 text-center border border-amber-900/60 p-8 rounded bg-zinc-950/90 shadow-[0_0_80px_rgba(245,158,11,0.3)] animate-pulse">
            <h1 className="text-amber-500 text-2xl font-black tracking-widest uppercase font-mono">
              FALLO GRAVEDAD: CAÍDA AL RETÍCULO
            </h1>
            
            <div className="text-xs font-mono text-zinc-400 leading-relaxed space-y-3">
              <p>Tu bio-firma sufrió un colapso inercial al precipitarse en las aberturas sismográficas profundas sin protección magnética.</p>
              <div className="p-3 bg-black/80 border border-zinc-900 rounded text-[10px] text-zinc-300 text-left leading-normal">
                Estatus de compresión cuántica: <span className="text-red-500 font-bold">BIO-NÚCLEO DISPERSO - AL CABO DE LA FOSA</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={handleRestart}
                className="px-6 py-3 bg-gradient-to-r from-amber-800 to-amber-700 hover:from-amber-700 hover:to-amber-600 text-white rounded text-xs font-bold font-mono tracking-widest transition duration-200 cursor-pointer uppercase flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Re-vincular Sujeto (Teclado [R])</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- VISOR DIEGÉTICO DE NOTAS Y REGISTROS EN EL CASCO --- */}
      {activeNoteText && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-6 select-none z-50">
          <div className="w-full max-w-lg bg-zinc-950/95 border-2 border-amber-600 rounded-lg p-6 shadow-[0_0_80px_rgba(245,158,11,0.2)] font-mono space-y-5">
            <div className="flex justify-between items-center border-b border-amber-800 pb-2 text-amber-500">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4.5 w-4.5 text-amber-500" />
                <span className="text-xs font-black tracking-widest uppercase">{activeNoteText.category}</span>
              </div>
              <span className="text-[9px] text-zinc-500 uppercase">ASINC LAB-REDRUM</span>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-black text-white tracking-wide uppercase">{activeNoteText.title}</h2>
              <pre className="text-[11px] text-zinc-300 leading-relaxed whitespace-pre-wrap font-mono select-text bg-black/60 p-4 border border-zinc-900 rounded max-h-72 overflow-y-auto">
                {activeNoteText.content}
              </pre>
            </div>

            <div className="flex justify-between items-center pt-2">
              <span className="text-[9px] text-emerald-400 tracking-wider">▲ DATOS DE REGISTRO DESCOMPRIMIDOS</span>
              <button
                onClick={() => {
                  setActiveNoteText(null);
                  // Continuar audio
                  if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
                    audioCtxRef.current.resume();
                  }
                }}
                className="px-4 py-1.5 bg-amber-600 text-black font-bold rounded text-[10px] hover:bg-amber-500 uppercase tracking-widest cursor-pointer transition"
              >
                VINCULAR AL TRAJE [ENTER]
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. MENÚ DE CONFIGURACIÓN DEL TRAJE (PAUSA DIEGÉTICA COMPLETA) */}
      {isPaused && gameState === 'PLAYING' && (
        <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 select-none z-50">
          <div className="w-full max-w-md bg-zinc-950 border border-zinc-850 rounded shadow-3xl overflow-hidden font-mono text-xs">
            
            {/* Cabecera ASINC */}
            <div className="bg-zinc-900 px-4 py-3 border-b border-zinc-800 flex justify-between items-center">
              <div className="flex items-center gap-1.5 text-amber-500 font-bold text-[11px]">
                <Settings className="h-4 w-4" />
                <span>CONFIGURACIÓN DEL DISPOSITIVO MODEL-10</span>
              </div>
              <button 
                onClick={() => setIsPaused(false)}
                className="text-zinc-500 hover:text-white transition cursor-pointer text-sm"
              >
                ✕
              </button>
            </div>

            {/* Opciones del Traje */}
            <div className="p-5 space-y-5">
              
              {/* Bloque Quántico (Semilla) */}
              <div className="space-y-2">
                <span className="text-[10px] text-amber-500 font-bold uppercase block tracking-wider">MODULADOR FRECUENCIA CUÁNTICA (SECTOR)</span>
                <p className="text-[11px] text-zinc-400 leading-tight">
                  Altera el código de coordenadas para comprimir estructuralmente un laberinto modular diferente:
                </p>
                <form onSubmit={handleSeedSubmit} className="flex gap-2 mt-1">
                  <input
                    type="text"
                    value={inputSeed}
                    onChange={(e) => setInputSeed(e.target.value)}
                    placeholder="Semilla (ej: 849204214)"
                    className="bg-black border border-zinc-800 text-white rounded px-2.5 py-1.5 font-mono text-xs flex-1 focus:outline-none focus:border-amber-700"
                  />
                  <button
                    type="submit"
                    disabled={seedRegenerationActive}
                    className="px-3 py-1.5 bg-amber-950/30 hover:bg-amber-900/40 border border-amber-800/60 text-amber-500 hover:text-amber-400 rounded transition font-bold cursor-pointer"
                  >
                    {seedRegenerationActive ? 'VINCULANDO...' : 'VINCULAR'}
                  </button>
                </form>
                <div className="text-[10px] text-zinc-500">
                  Coordenadas activas en microondas: <span className="text-white">{currentSeed}</span>
                </div>
              </div>

              {/* Parámetros de Dispositivo */}
              <div className="space-y-2 pt-3 border-t border-zinc-900">
                <span className="text-[10px] text-zinc-400 font-bold uppercase block tracking-wider">SENSORES COMPLEMENTARIOS</span>
                
                <div className="grid grid-cols-2 gap-3 mt-1.5 text-zinc-300">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      checked={isCompSyncActive} 
                      onChange={() => setIsCompSyncActive(prev => !prev)}
                      className="accent-amber-500 rounded cursor-pointer"
                    />
                    <span>Sync Enlace LAN</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      checked={isAudioEnabled} 
                      onChange={() => {
                        if (isAudioEnabled) {
                          stopAudioEngine();
                          setIsAudioEnabled(false);
                        } else {
                          setIsAudioEnabled(true);
                        }
                      }}
                      className="accent-amber-500 rounded cursor-pointer"
                    />
                    <span>Hum de Bobina 55Hz</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      checked={scanlinesActive} 
                      onChange={() => setScanlinesActive(prev => !prev)}
                      className="accent-amber-500 rounded cursor-pointer"
                    />
                    <span>Scanlines CRT</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      checked={helmetVisorFrame} 
                      onChange={() => setHelmetVisorFrame(prev => !prev)}
                      className="accent-amber-500 rounded cursor-pointer"
                    />
                    <span>Visor del Casco</span>
                  </label>
                </div>
              </div>

              {/* Plano Sismográfico Estilizado */}
              <div className="pt-3 border-t border-zinc-900 space-y-1.5">
                <span className="text-[10px] text-zinc-400 font-bold uppercase block tracking-wider">DISPOSITIVO RADAR SÍSMICO (SENSORIAL)</span>
                <div className="bg-black/90 p-2 border border-zinc-900 rounded flex justify-center">
                  <div 
                    className="grid gap-[0.5px] bg-[#030712] p-1.5 border border-amber-500/10 rounded max-w-[200px]"
                    style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}
                  >
                    {(() => {
                      const radarRadius = 7; // creates a 15x15 grid
                      const playerYCell = Math.floor(playerY.current);
                      const playerXCell = Math.floor(playerX.current);
                      const radarRows = [];
                      for (let dy = -radarRadius; dy <= radarRadius; dy++) {
                        const rIdx = playerYCell + dy;
                        const row = [];
                        for (let dx = -radarRadius; dx <= radarRadius; dx++) {
                          const cIdx = playerXCell + dx;
                          row.push({ rIdx, cIdx });
                        }
                        radarRows.push(row);
                      }

                      return radarRows.map((row, localR) => 
                        row.map(({ rIdx, cIdx }, localC) => {
                          const isOutOfBounds = rIdx < 0 || rIdx >= 100 || cIdx < 0 || cIdx >= 100;
                          const isPlayer = rIdx === playerYCell && cIdx === playerXCell;
                          const isEnemy = enemyActive.current && Math.floor(enemyY.current) === rIdx && Math.floor(enemyX.current) === cIdx;
                          let cellType = 0;
                          if (!isOutOfBounds && gridCellsRef.current[rIdx]) {
                            cellType = gridCellsRef.current[rIdx][cIdx] || 0;
                          }
                          const isWall = !isOutOfBounds && mapGrid.current[rIdx] && mapGrid.current[rIdx][cIdx] > 0;
                          
                          let cellColorClass = 'bg-transparent';
                          if (isPlayer) {
                            cellColorClass = 'bg-amber-400 shadow-[0_0_8px_#f59e0b]';
                          } else if (isEnemy) {
                            cellColorClass = 'bg-rose-500 animate-pulse';
                          } else if (isOutOfBounds) {
                            cellColorClass = 'bg-zinc-950/40 opacity-40';
                          } else if (cellType === 5) { // Exit Portal!
                            cellColorClass = 'bg-sky-400 animate-pulse shadow-[0_0_6px_#38bdf8]';
                          } else if (cellType === 3) { // Start Zone!
                            cellColorClass = 'bg-emerald-500/70 border border-emerald-500/30';
                          } else if (cellType === 2) { // Special Structure!
                            cellColorClass = 'bg-zinc-700/60 border border-zinc-600/40';
                          } else if (isWall) {
                            cellColorClass = 'bg-zinc-900 border border-zinc-800/10';
                          }

                          return (
                            <div 
                              key={`${localR}-${localC}`}
                              className={`w-3 h-3 rounded-[0.5px] transition-colors duration-200 ${cellColorClass}`}
                            />
                          );
                        })
                      );
                    })()}
                  </div>
                </div>
                <div className="flex justify-center gap-4 text-[9px] text-zinc-550 uppercase">
                  <span>▲ Sismógrafo de Campo centrado en 15x15 dinámico</span>
                </div>
              </div>

            </div>

            {/* Botón de cierre */}
            <div className="bg-zinc-900 p-3 flex justify-end gap-2 border-t border-zinc-800">
              <button 
                onClick={() => setIsPaused(false)}
                className="px-4 py-2 bg-amber-600 text-black font-bold rounded hover:bg-amber-500 text-[10px] uppercase cursor-pointer"
              >
                Volver a la Expedición
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 6. PUENTE DE INGENIERÍA OCULTO (Solo visible pulsando Shift+L para desarrollo) */}
      {showDeveloperMeters && (
        <div className="absolute top-4 left-4 bottom-24 w-80 bg-zinc-950/95 border border-amber-600/30 rounded shadow-2xl backdrop-blur-xl flex flex-col text-zinc-350 font-mono text-[11px] z-50">
          
          {/* Cabecera */}
          <div className="p-3 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between text-amber-500 font-bold">
            <div className="flex items-center gap-1.5 uppercase tracking-widest text-[10px]">
              <span>[!] CONSOLA DE INGENIERO DE DISEÑO</span>
            </div>
            <button 
              onClick={() => setShowDeveloperMeters(false)}
              className="px-1.5 py-0.5 hover:bg-zinc-800 text-zinc-400 hover:text-white rounded text-[10px] cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <p className="text-[10px] text-zinc-500 leading-normal">
              Esta sección de ingeniería está oculta para los jugadores. Permite inspeccionar mallas y scripts C# sincronizables en Unity 6 para la Fase de Integración.
            </p>

            {/* Selector de archivos */}
            <div className="space-y-1.5">
              <span className="text-[9px] text-amber-500 font-bold block uppercase tracking-wider">C# SCRIPTS COMPORTAMIENTO (UNITY 6)</span>
              <div className="flex flex-col gap-1 bg-black p-1 border border-zinc-900 rounded">
                {Object.keys(fileRegistry).map((f) => (
                  <button
                    key={f}
                    onClick={() => setSelectedFile(f)}
                    className={`text-left p-1.5 rounded text-[9px] transition cursor-pointer flex items-center justify-between ${
                      selectedFile === f 
                        ? 'bg-amber-950/20 border border-amber-800/40 text-amber-400 font-bold' 
                        : 'bg-transparent text-zinc-500 hover:text-zinc-350 border border-transparent'
                    }`}
                  >
                    <span>• {f}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Código */}
            <div className="bg-black p-2 rounded border border-zinc-850 relative">
              <pre className="text-[8px] max-h-36 overflow-auto text-zinc-400 leading-normal">
                <code>{fileRegistry[selectedFile].code}</code>
              </pre>
              <button
                onClick={handleCopyCode}
                className="absolute top-2 right-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2 py-0.5 text-[8px] text-amber-400 rounded cursor-pointer transition font-bold"
              >
                {copied ? 'Listo' : 'Copiar'}
              </button>
            </div>

            {/* Opción de volver al estudio de preproducción suite si está disponible */}
            {onOpenStudio && (
              <div className="pt-2 border-t border-zinc-900">
                <button
                  onClick={() => {
                    setShowDeveloperMeters(false);
                    onOpenStudio();
                  }}
                  className="w-full py-1.5 bg-zinc-900 hover:bg-zinc-850 text-zinc-350 rounded border border-zinc-800 text-[9px] font-bold uppercase transition"
                >
                  Abrir Suite de Estudio Principal
                </button>
              </div>
            )}
          </div>
          
          <div className="p-2.5 bg-zinc-900 border-t border-zinc-800 text-[8px] text-zinc-500 text-center uppercase tracking-widest leading-none">
            ASINC Preproduction Shell model V3.0
          </div>
        </div>
      )}

    </div>
  );
}
