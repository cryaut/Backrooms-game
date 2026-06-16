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

export const STRUCTURE_TEMPLATES: StructureTemplate[] = [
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
      { x: -1, y: -1, char: '🕳️', color: '#ef4444', name: 'Abismo Profundo' },
      { x: 1, y: 1, char: '🕳️', color: '#f59e0b', name: 'Fosa Sismográfica' },
      { x: -1, y: 1, char: '🕳️', color: '#3f3f46', name: 'Agujero de Drenaje Abisal' }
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
      { x: 1, y: 1, char: '▲', color: '#f59e0b', name: 'Soporte del Techo Fracturado' },
      { x: -1, y: 1, char: '〰️', color: '#eab308', name: 'Grieta del Suelo' }
    ]
  },
  {
    type: 'VEHICULO_POLICIA',
    title: 'ÁREA DE DEPOSITADO: COCHE PATRULLA',
    desc: 'Un coche de policía local abandonado de los años 80, con luces parpadeantes rotas sismográficas.',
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
    desc: 'Una unidad de diagnóstico móvil de ASINC Corporation con equipamiento sismográfico sordo y herramientas.',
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
      { x: 2, y: -1, char: '⚙️', color: '#475569', name: 'Válvula Reguladora de Flujo' },
      { x: 0, y: 1, char: '🕳️', color: '#3b82f6', name: 'Hundimiento Elevación' }
    ]
  }
];
