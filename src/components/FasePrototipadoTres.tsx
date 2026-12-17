import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldAlert, Wifi, RefreshCw, Volume2, Activity, Play, RotateCcw, 
  Settings, Check, Copy, FileCode, Sliders, Monitor, BatteryCharging, 
  HelpCircle, Eye, EyeOff, Radio, BookOpen, AlertTriangle, Dices
} from 'lucide-react';
import { SoftwareLiminalEngine } from '../engine/SoftwareLiminalEngine';
import {
  CELL_CORRIDOR,
  CELL_EXIT,
  CELL_FURNITURE,
  CELL_PILLAR,
  CELL_ROOM,
  CELL_START_NODE,
  CELL_WALL,
  GRID_CELL_COUNT,
  GRID_SIZE,
  START_X,
  START_Y,
  SeededRandom,
  WALL_E,
  WALL_N,
  WALL_S,
  WALL_W,
  cellIndex,
  generateProceduralMap,
  stepFrontierExpansion,
} from './ProceduralMapGenerator';
import type {
  GeneratedMapState,
  GraphEdge,
  GraphNode,
  RoomStructure,
} from './ProceduralMapGenerator';

export type { GraphEdge, GraphNode, RoomStructure };

interface FasePrototipadoTresProps {
  onOpenStudio?: () => void;
  seed?: number;
  onSeedChange?: (seed: number) => void;
}

function createRandomSeed(): number {
  return Math.floor(Math.random() * 899999999) + 100000000;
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

// -------------------------------------------------------------
// HELPERS DE SUPERFICIE POR BIOMA (100x100)
// -------------------------------------------------------------

export default function FasePrototipadoTres({ onOpenStudio, seed, onSeedChange }: FasePrototipadoTresProps) {
  // Configuración del juego y menús inmersivos
  const [gameState, setGameState] = useState<'BOOT' | 'PLAYING' | 'CAUGHT' | 'VICTORY' | 'FALLEN'>('BOOT');
  const [currentWorld, setCurrentWorld] = useState<'OFICINAS' | 'POOLROOMS'>('OFICINAS');
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [showDeveloperMeters, setShowDeveloperMeters] = useState<boolean>(false); // Oculto por defecto
  const [copied, setCopied] = useState<boolean>(false);
  
  // Parámetros de Generación Cuántica
  const [initialSeedValue] = useState<number>(() => seed ?? createRandomSeed());
  const [inputSeed, setInputSeed] = useState<string>(() => String(initialSeedValue));
  const [currentSeed, setCurrentSeed] = useState<number>(initialSeedValue);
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

  // Referencias para el renderizador 2.5D DDA por software y minimapa
  const threeMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SoftwareLiminalEngine | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const animationFrameId = useRef<number | null>(null);
  const [isPointerLocked, setIsPointerLocked] = useState<boolean>(false);

  // Refs sincronizados para leer el estado React más reciente dentro del loop WebGL sin reiniciar el contexto
  const gameStateRef = useRef(gameState);
  const isPausedRef = useRef(isPaused);
  const activeNoteTextRef = useRef(activeNoteText);
  const isFlashlightOnRef = useRef(isFlashlightOn);
  const isCompSyncActiveRef = useRef(isCompSyncActive);
  const paranoiaLevelRef = useRef(paranoiaLevel);
  const scanlinesActiveRef = useRef(scanlinesActive);
  const repairedBreakersRef = useRef(repairedBreakers);
  const currentWorldRef = useRef(currentWorld);
  const currentSeedRef = useRef(currentSeed);
  const activeInteractiveIdRef = useRef<string | null>(activeInteractiveId);
  const activeInteractivePromptRef = useRef<string | null>(activeInteractivePrompt);

  gameStateRef.current = gameState;
  isPausedRef.current = isPaused;
  activeNoteTextRef.current = activeNoteText;
  isFlashlightOnRef.current = isFlashlightOn;
  isCompSyncActiveRef.current = isCompSyncActive;
  paranoiaLevelRef.current = paranoiaLevel;
  scanlinesActiveRef.current = scanlinesActive;
  repairedBreakersRef.current = repairedBreakers;
  currentWorldRef.current = currentWorld;
  currentSeedRef.current = currentSeed;
  activeInteractiveIdRef.current = activeInteractiveId;
  activeInteractivePromptRef.current = activeInteractivePrompt;

  useEffect(() => {
    if (seed !== undefined && seed !== currentSeedRef.current) {
      setInputSeed(String(seed));
      setCurrentSeed(seed);
      currentSeedRef.current = seed;
      rebuildLiminalLevel(seed, currentWorldRef.current);
    }
  }, [seed]);

  // Audios sintéticos mediante Web Audio API
  const audioCtxRef = useRef<AudioContext | null>(null);
  const humOscillator = useRef<OscillatorNode | null>(null);
  const humGain = useRef<GainNode | null>(null);
  const staticGain = useRef<GainNode | null>(null);

  // Datos de control de Teclado
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  // -------------------------------------------------------------
  // FUENTE ÚNICA DE VERDAD 100x100 (cells + wallBits + seenBits)
  // -------------------------------------------------------------
  const mapStateRef = useRef<GeneratedMapState | null>(null);
  const nodesRef = useRef<Record<string, GraphNode>>({});
  const edgesRef = useRef<Record<string, GraphEdge>>({});
  const roomsRef = useRef<Record<string, RoomStructure>>({});
  const cellsRef = useRef<Uint8Array>(new Uint8Array(GRID_CELL_COUNT));
  const wallBitsRef = useRef<Uint8Array>(new Uint8Array(GRID_CELL_COUNT));
  const wallSideCountsRef = useRef<Uint8Array>(new Uint8Array(GRID_CELL_COUNT));
  const seenBitsRef = useRef<Uint8Array>(new Uint8Array(GRID_CELL_COUNT));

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

    // 1. Generar nivel mediante el generador procedural compartido (idéntico al simulador 2D)
    const generated = generateProceduralMap({
      seed: seedNum,
      maxNodes: 70,
      minCorridorLength: 5,
      maxCorridorLength: 11,
      maxBranchesPerNode: 2,
      hallFrequency: 6,
      pillarSpacingMin: 3,
      pillarSpacingMax: 5,
    });
    // Expansión inicial antes de lanzar rayos (paridad exacta con el simulador 2D)
    stepFrontierExpansion(generated, START_X + 0.5, START_Y + 0.5);
    mapStateRef.current = generated;
    cellsRef.current = generated.cells;
    wallBitsRef.current = generated.wallBits;
    wallSideCountsRef.current = generated.wallSideCounts;
    seenBitsRef.current = generated.seenBits;
    nodesRef.current = generated.nodes;
    edgesRef.current = generated.edges;
    roomsRef.current = generated.rooms;

    const deepestNode = generated.exitNodeId
      ? generated.nodes[generated.exitNodeId]
      : undefined;

    // 7. Instanciar microfichas (notas) y disyuntores mecánicos dentro de las salas especiales ubicadas por los grafos
    const roomsList = Object.values(roomsRef.current) as RoomStructure[];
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
      const room: RoomStructure | undefined = roomsList[roomPointer % roomsList.length];
      if (room) {
        const node = nodesRef.current[room.nodeId];
        const nx = node ? node.x : room.x + Math.floor(room.w / 2);
        const ny = node ? node.y : room.y + Math.floor(room.h / 2);
        itemsList.push({
          ...note,
          x: nx + 0.5,
          y: ny + 0.5,
          collected: false
        });
        roomPointer++;
      }
    });

    // Spawn de disyuntores en el centro de los cuartos subsecuentes
    switchesSource.forEach((sw) => {
      const room: RoomStructure | undefined = roomsList[roomPointer % roomsList.length];
      if (room) {
        const node = nodesRef.current[room.nodeId];
        const nx = node ? node.x : room.x + Math.floor(room.w / 2);
        const ny = node ? node.y : room.y + Math.floor(room.h / 2);
        itemsList.push({
          ...sw,
          x: nx + 0.5,
          y: ny + 0.5,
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
      if (!node.sealed) {
        generateLightsForNode(node, lightRng, targetWorld);
      }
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

    // 8. Re-vincular posición del jugador y reconstruir mundo 3D de forma síncrona
    playerX.current = START_X + 0.5;
    playerY.current = START_Y + 0.5;
    playerAngle.current = 0;

    enemyActive.current = false;
    enemyX.current = -999;
    enemyY.current = -999;

    setIsPaused(false);
    setParanoiaLevel(8);
    setHeartRate(68);

    engineRef.current?.rebuildWorld({
      worldType: targetWorld,
      cells: generated.cells,
      wallBits: generated.wallBits,
      wallSideCounts: generated.wallSideCounts,
      seenBits: generated.seenBits,
      items: itemsList,
      physicalLights: physicalLightsRef.current,
    });
    engineRef.current?.setPlayerGridPosition(START_X + 0.5, START_Y + 0.5, 0);

    setTimeout(() => {
      setSeedRegenerationActive(false);
    }, 350);
  };

  const handleSeedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSeed = parseInt(inputSeed.replace(/\D/g, ''), 10) || createRandomSeed();
    setInputSeed(String(cleanSeed));
    setCurrentSeed(cleanSeed);
    currentSeedRef.current = cleanSeed;
    onSeedChange?.(cleanSeed);
    rebuildLiminalLevel(cleanSeed, currentWorld);
  };

  const handleRandomizeSeed = (rebuildNow = true) => {
    const nextSeed = createRandomSeed();
    setInputSeed(String(nextSeed));
    setCurrentSeed(nextSeed);
    currentSeedRef.current = nextSeed;
    onSeedChange?.(nextSeed);
    if (rebuildNow) {
      rebuildLiminalLevel(nextSeed, currentWorldRef.current);
    }
    return nextSeed;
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
    const targetId = activeInteractiveIdRef.current;
    const targetPrompt = activeInteractivePromptRef.current;
    if (targetId && targetPrompt) {
      const target = itemsInteractivos.current.find(item => item.id === targetId);
      if (target) {
        if (target.type === 'NOTA' && !target.collected) {
          setActiveNoteText({
            title: target.title || 'REGISTRO DE CAMPO',
            category: (target as any).category || 'ASINC EXPERIMENT',
            content: (target as any).text || ''
          });
          target.collected = true;
          setScoreItemsCollected(prev => prev + 1);
          setRadioTransmission(`SISTEMA: REGISTRO "${target.label}" SINCRONIZADO CON ÉXITO`);
          engineRef.current?.exitPointerLock();
        } else if (target.type === 'SWITCH') {
          if (!repairedBreakersRef.current.includes(target.id)) {
            target.active = true;
            playBreakerSound();
            const nextBreakers = [...repairedBreakersRef.current, target.id];
            repairedBreakersRef.current = nextBreakers;
            setRepairedBreakers(nextBreakers);
            setRadioTransmission(`SISTEMA: REPARADO DISYUNTOR SISMOGRÁFICO "${target.label}"`);

            if (enemyActive.current) {
              enemyPushedTimer.current = 150;
              enemyX.current += Math.cos(playerAngle.current + Math.PI) * 4;
              enemyY.current += Math.sin(playerAngle.current + Math.PI) * 4;
            }
          }
        } else if (target.type === 'EXIT_PORTAL') {
          setGameState('VICTORY');
          engineRef.current?.exitPointerLock();
          playBreakerSound();
          setRadioTransmission("SISTEMA: ENTRANDO EN SECUENCIA DE EXTRACCIÓN...");
        }
      }
    }
  };

  // Liberar Pointer Lock y limpiar teclas al pausar, abrir nota o salir de PLAYING
  useEffect(() => {
    if (gameState !== 'PLAYING' || isPaused || activeNoteText !== null) {
      keysPressed.current = {};
      engineRef.current?.exitPointerLock();
    }
  }, [gameState, isPaused, activeNoteText]);

  // Teclado, pausas y atajos para ingenieros
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();

      if (e.key === 'L' && e.shiftKey) {
        setShowDeveloperMeters(prev => !prev);
        return;
      }

      if (activeNoteTextRef.current && (e.key === 'Enter' || e.key === 'Escape')) {
        e.preventDefault();
        setActiveNoteText(null);
        if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume();
        }
        return;
      }

      if (gameState !== 'PLAYING') {
        if ((gameState === 'CAUGHT' || gameState === 'FALLEN' || gameState === 'VICTORY') && key === 'r') {
          handleRestart();
        }
        return;
      }

      if (e.key === ' ') {
        e.preventDefault();
      }

      keysPressed.current[key] = true;

      if (key === 'r' && !isPausedRef.current && !activeNoteTextRef.current) {
        handleCrankFlashlight();
      }
      if (key === 'f' && !isPausedRef.current && !activeNoteTextRef.current) {
        setIsFlashlightOn(prev => !prev);
      }
      if (key === 'p' || e.key === 'Escape') {
        setIsPaused(prev => !prev);
      }
      if (key === 'e' && !isPausedRef.current && !activeNoteTextRef.current) {
        handleInteractAction();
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
  }, [isAudioEnabled, gameState]);

  // Ciclo para radio transmisiones
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const interval = setInterval(() => {
      triggerRadioBroadcast();
    }, 15000); // Cada 15 segundos cambia el mensaje de radio ambientándonos

    return () => clearInterval(interval);
  }, [gameState]);

  // -------------------------------------------------------------
  // MOTOR THREE.JS WEBGL REALISTA + LOOP DE SIMULACIÓN UNIFICADO
  // -------------------------------------------------------------
  useEffect(() => {
    const mount = threeMountRef.current;
    if (!mount) return;

    const engine = new SoftwareLiminalEngine(mount, {
      onPointerLockChange: (locked) => setIsPointerLocked(locked),
    });
    engineRef.current = engine;

    // Inicializar primer nivel procedural en el motor 3D de forma síncrona
    rebuildLiminalLevel(currentSeedRef.current, currentWorldRef.current);

    const handleResize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      engine.resize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mount);
    window.addEventListener('resize', handleResize);
    handleResize();

    let totalFrames = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    const renderSceneLoop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;
      totalFrames++;

      const activePlay =
        gameStateRef.current === 'PLAYING' &&
        !isPausedRef.current &&
        !activeNoteTextRef.current;

      // I. EXPANSIÓN FRONTERIZA ANTES DE LANZAR RAYOS (SYNC <= 28, BACKGROUND <= 40 MAX 1/FRAME)
      const mapState = mapStateRef.current;
      if (activePlay && mapState) {
        const curPos = engine.getPlayerGridPosition();
        const frontier = stepFrontierExpansion(mapState, curPos.gx, curPos.gy);

        if (frontier.syncExpanded + frontier.backgroundExpanded > 0 || frontier.worldDirty) {
          if (frontier.syncExpanded + frontier.backgroundExpanded > 0) {
            const lightExpansionRng = new SeededRandom(
              currentSeedRef.current +
                Math.floor(curPos.gx) * 23 +
                Math.floor(curPos.gy) * 59 +
                101
            );

            frontier.newEdges.forEach((newEdge) => {
              generateLightsForEdge(newEdge, lightExpansionRng, currentWorldRef.current);
            });
            frontier.newNodes.forEach((newNode) => {
              generateLightsForNode(newNode, lightExpansionRng, currentWorldRef.current);
            });
            frontier.newRooms.forEach((newRoom) => {
              generateLightsForRoom(newRoom, lightExpansionRng, currentWorldRef.current);

              const roomNode = nodesRef.current[newRoom.nodeId];
              const rx = roomNode ? roomNode.x : newRoom.x + Math.floor(newRoom.w / 2);
              const ry = roomNode ? roomNode.y : newRoom.y + Math.floor(newRoom.h / 2);

              const noteText =
                currentWorldRef.current === 'OFICINAS'
                  ? {
                      id: `off_procedural_${newRoom.nodeId}`,
                      type: 'NOTA' as const,
                      label: `REGISTRO SÍSMICO ${newRoom.nodeId.slice(-4)}`,
                      title: 'COMPRESIÓN MODULAR EN TIEMPO REAL',
                      category: 'A.S.I.N.C. PROCEDURAL',
                      text: `ESTADO DE FRAGMENTO EXPANDIDO:\n\nSintonización completada en coordenadas de expansión ${rx}, ${ry}. El laberinto aumenta en consistencia sólida.`,
                    }
                  : {
                      id: `pool_procedural_${newRoom.nodeId}`,
                      type: 'NOTA' as const,
                      label: `ALBERCA EXPANDIDA ${newRoom.nodeId.slice(-4)}`,
                      title: 'BITÁCORA SUB-ACUÁTICA DE SOPORTE',
                      category: 'A.S.I.N.C. PROCEDURAL',
                      text: `ESTADO DE AZULEJO ACUMULADO:\n\nFluido de filtración recirculado a la malla sismográfica en ${rx}, ${ry}. El Sector amplía sus cubas.`,
                    };
              itemsInteractivos.current.push({
                ...noteText,
                x: rx + 0.5,
                y: ry + 0.5,
                collected: false,
              });

              if (newRoom.items) {
                newRoom.items.forEach((it, itIdx) => {
                  itemsInteractivos.current.push({
                    id: `decor_${newRoom.id}_${itIdx}`,
                    type: 'DECORATION',
                    x: it.x + 0.5,
                    y: it.y + 0.5,
                    char: it.char,
                    color: it.color,
                    name: it.name,
                    collected: false,
                  });
                });
              }
            });
          }

          if (frontier.worldDirty) {
            engine.syncIncrementalChanges(
              frontier.dirtyCells,
              itemsInteractivos.current,
              physicalLightsRef.current
            );
            const pasajesTotal = frontier.syncExpanded + frontier.backgroundExpanded;
            setRadioTransmission(
              pasajesTotal > 0
                ? `DETECCIÓN: ACOPLAMIENTO DE ${pasajesTotal} NUEVOS PASAJES (${frontier.dirtyCells.length} CELDAS)`
                : `DETECCIÓN: APERTURA DE BUCLE DE CONEXIÓN (${frontier.dirtyCells.length} CELDAS)`
            );
          }
        } else if (frontier.failedReasons.length > 0) {
          setRadioTransmission(`AVISO SÍSMICO: ${frontier.failedReasons[0]}`);
        }
      }

      // II. PASO DE FÍSICA, COLISIÓN CIRCULAR (r=0.25), LUCES Y RENDERIZADO DDA
      engine.step({
        dt,
        elapsed,
        isPlaying: activePlay,
        keys: keysPressed.current,
        cells: cellsRef.current,
        wallBits: wallBitsRef.current,
        wallSideCounts: wallSideCountsRef.current,
        seenBits: seenBitsRef.current,
        items: itemsInteractivos.current,
        physicalLights: physicalLightsRef.current,
        repairedBreakers: repairedBreakersRef.current,
        isFlashlightOn: isFlashlightOnRef.current,
        flashlightCharge: flashlightCharge.current,
        paranoiaLevel: paranoiaLevelRef.current,
        scanlinesActive: scanlinesActiveRef.current,
        enemyState: {
          active: enemyActive.current,
          gx: enemyX.current,
          gy: enemyY.current,
        },
        peerState: {
          active: isCompSyncActiveRef.current && gameStateRef.current === 'PLAYING',
          gx: ghostX.current,
          gy: ghostY.current,
        },
        onFootstep: () => {
          const cx = Math.floor(playerX.current);
          const cy = Math.floor(playerY.current);
          const pSurface =
            cy >= 0 && cy < GRID_SIZE && cx >= 0 && cx < GRID_SIZE
              ? cellsRef.current[cellIndex(cx, cy)]
              : 1;
          playFootstepSound(pSurface);
        },
        onJump: () => {
          playCrankSound();
        },
        onLand: (impact: number) => {
          if (impact > 1.2) {
            const cx = Math.floor(playerX.current);
            const cy = Math.floor(playerY.current);
            const pSurface =
              cy >= 0 && cy < GRID_SIZE && cx >= 0 && cx < GRID_SIZE
                ? cellsRef.current[cellIndex(cx, cy)]
                : 1;
            playFootstepSound(pSurface);
          }
        },
      });

      const pos = engine.getPlayerGridPosition();
      playerX.current = pos.gx;
      playerY.current = pos.gy;
      playerAngle.current = pos.angleRad;

      if (activePlay) {
        const isRunning = Boolean(keysPressed.current['shift']);
        const currentCellX = Math.floor(playerX.current);
        const currentCellY = Math.floor(playerY.current);

        // CHECK CONDICIÓN DE EXTRACCIÓN SISMOGRÁFICA DE SALIDA
        if (
          currentCellY >= 0 &&
          currentCellY < GRID_SIZE &&
          currentCellX >= 0 &&
          currentCellX < GRID_SIZE
        ) {
          if (cellsRef.current[cellIndex(currentCellX, currentCellY)] === CELL_EXIT) {
            setGameState('VICTORY');
            engine.exitPointerLock();
            playBreakerSound();
            setRadioTransmission("SISTEMA: ¡EXTRACCIÓN SISMOGRÁFICA SOBERANA INICIADA!");
          }
        }

        // CONTROL DE CAÍDA AL RETÍCULO/ABISMO (AGUJERO 3D PROFUNDO)
        itemsInteractivos.current.forEach((it) => {
          if (it.type === 'DECORATION' && gameStateRef.current === 'PLAYING') {
            const nameLower = (it.name || '').toLowerCase();
            const isHole =
              it.char === '🕳️' ||
              nameLower.includes('agujero') ||
              nameLower.includes('fosa') ||
              nameLower.includes('abismo') ||
              nameLower.includes('vacío');
            if (isHole) {
              const dxDist = playerX.current - it.x;
              const dyDist = playerY.current - it.y;
              const distToHole = Math.sqrt(dxDist * dxDist + dyDist * dyDist);
              if (distToHole < 0.38) {
                setGameState('FALLEN');
                engine.exitPointerLock();
                setRadioTransmission(
                  "ALERTA: DESORGANIZACIÓN GRAVITATORIA. DETECTADA CAÍDA LIBRE AL RETÍCULO."
                );
                playBreakerSound();
              }
            }
          }
        });

        // Batería linterna fluorescente
        if (isFlashlightOnRef.current && flashlightCharge.current > 0) {
          flashlightCharge.current = Math.max(0, flashlightCharge.current - 0.016);
          if (totalFrames % 15 === 0) {
            setFlashlightBattery(Math.floor(flashlightCharge.current));
          }
        }

        // II. ACTUALIZACIÓN DE ILUMINACIÓN FÍSICA PROCEDIMENTAL
        const pX = playerX.current;
        const pY = playerY.current;
        const lightsList = Object.values(physicalLightsRef.current) as PhysicalLightFixture[];

        let sumNearbyIntensity = 0;
        let countedNearbyLights = 0;
        let anySparkOccurred = false;

        lightsList.forEach((light) => {
          light.stateTimer += dt;

          switch (light.flickerType) {
            case 'STABLE':
              light.intensity = light.baseIntensity * (0.98 + Math.sin(totalFrames * 0.22) * 0.02);
              break;
            case 'SLOW_BZZZ': {
              const isBuzzingNow = Math.sin(totalFrames * 0.6) > 0.85;
              const buzzingState = isBuzzingNow ? 0.35 : 1.0;
              const slowGlowState = 0.82 + Math.sin(totalFrames * 0.015) * 0.15;
              light.intensity = light.baseIntensity * slowGlowState * buzzingState;

              if (isBuzzingNow && Math.random() < 0.02 && humGain.current && audioCtxRef.current) {
                humGain.current.gain.setValueAtTime(0.003, audioCtxRef.current.currentTime);
              }
              break;
            }
            case 'SLOW_PULSE':
              light.intensity = light.baseIntensity * (0.5 + Math.sin(light.stateTimer * 0.7) * 0.45);
              break;
            case 'DECAYING': {
              const decayVal = Math.sin(light.stateTimer * 1.1) + Math.cos(light.stateTimer * 2.8);
              if (decayVal > 1.35) {
                light.intensity = light.baseIntensity * 0.06;
              } else {
                light.intensity = light.baseIntensity * (0.9 + Math.sin(totalFrames * 0.09) * 0.04);
              }
              break;
            }
            case 'SPARKING':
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

          const dx = light.x + 0.5 - pX;
          const dy = light.y + 0.5 - pY;
          const distSq = dx * dx + dy * dy;
          if (distSq < 25) {
            sumNearbyIntensity += light.intensity;
            countedNearbyLights++;
          }
        });

        activeLightsNearPlayer.current = lightsList.filter((l) => {
          const dx = l.x - pX;
          const dy = l.y - pY;
          return dx * dx + dy * dy < 225;
        });

        if (countedNearbyLights > 0) {
          ambientLightLevel.current = Math.min(
            1.0,
            0.2 + (sumNearbyIntensity / countedNearbyLights) * 0.8
          );
        } else {
          ambientLightLevel.current = 0.2;
        }

        if (humGain.current && audioCtxRef.current) {
          const targetVol = anySparkOccurred
            ? 0.025
            : 0.004 + ambientLightLevel.current * 0.01;
          humGain.current.gain.setValueAtTime(targetVol, audioCtxRef.current.currentTime);
        }

        // III. IA "EL OBSERVADOR FOTOSENSIBLE"
        if (enemyActive.current) {
          const dxToPlayer = playerX.current - enemyX.current;
          const dyToPlayer = playerY.current - enemyY.current;
          const distToPlayer = Math.sqrt(dxToPlayer * dxToPlayer + dyToPlayer * dyToPlayer);

          if (distToPlayer < 0.45) {
            setGameState('CAUGHT');
            engine.exitPointerLock();
            playCaughtSound();
          }

          const angleToEnemy = Math.atan2(dyToPlayer, dxToPlayer);
          let viewDiff = angleToEnemy - playerAngle.current;
          while (viewDiff < -Math.PI) viewDiff += Math.PI * 2;
          while (viewDiff > Math.PI) viewDiff -= Math.PI * 2;

          const isDirectlyIlluminated =
            isFlashlightOnRef.current &&
            flashlightCharge.current > 0 &&
            Math.abs(viewDiff) < Math.PI / 10 &&
            distToPlayer < 6.5;

          if (enemyPushedTimer.current > 0) {
            enemyPushedTimer.current--;
            enemyX.current -= Math.cos(playerAngle.current) * 0.022;
            enemyY.current -= Math.sin(playerAngle.current) * 0.022;
          } else if (isDirectlyIlluminated) {
            enemyX.current -= (dxToPlayer / distToPlayer) * 0.012;
            enemyY.current -= (dyToPlayer / distToPlayer) * 0.012;

            if (totalFrames % 40 === 0) {
              setRadioTransmission("SISTEMA: DETECTADA INDUCCIÓN FOTÓNICA - ESPECTRO RETROCEDE");
            }
          } else {
            const speedFactor = isRunning ? 1.7 : 0.95;
            enemyX.current += (dxToPlayer / distToPlayer) * enemySpeed.current * speedFactor;
            enemyY.current += (dyToPlayer / distToPlayer) * enemySpeed.current * speedFactor;
          }

          enemyOscillation.current += 0.08;

          if (totalFrames % 20 === 0) {
            const calculatedParanoia = Math.min(
              100,
              Math.max(5, Math.floor((1.2 / distToPlayer) * 85))
            );
            setParanoiaLevel(calculatedParanoia);
            setHeartRate(62 + Math.floor(calculatedParanoia * 0.95));

            if (staticGain.current && audioCtxRef.current) {
              const staticVolume = Math.min(0.09, (calculatedParanoia / 100) * 0.12);
              if (Number.isFinite(staticVolume) && Number.isFinite(audioCtxRef.current.currentTime)) {
                staticGain.current.gain.setValueAtTime(
                  staticVolume,
                  audioCtxRef.current.currentTime
                );
              }
            }
          }
        }

        // IV. MOVIMIENTO PROCEDURAL FICTICIO DEL JUGADOR MULTIJUGADOR COIL
        if (isCompSyncActiveRef.current) {
          const targetGhostX = playerX.current + Math.sin(totalFrames * 0.005) * 2.2;
          const targetGhostY = playerY.current + Math.cos(totalFrames * 0.005) * 2.2;
          ghostX.current += (targetGhostX - ghostX.current) * 0.03;
          ghostY.current += (targetGhostY - ghostY.current) * 0.03;
          ghostAngle.current = Math.atan2(
            playerY.current - ghostY.current,
            playerX.current - ghostX.current
          );
        }

        // V. VERIFICACIÓN DE PUNTOS INTERACTIVOS CERCANOS
        let closestId: string | null = null;
        let closestPrompt: string | null = null;
        let minDist = 1.45;

        itemsInteractivos.current.forEach((item) => {
          if (item.type === 'DECORATION') return;
          if (item.type === 'NOTA' && item.collected) return;
          if (item.type === 'SWITCH' && repairedBreakersRef.current.includes(item.id)) return;

          const dxItem = item.x - playerX.current;
          const dyItem = item.y - playerY.current;
          const dist = Math.sqrt(dxItem * dxItem + dyItem * dyItem);
          if (dist < minDist) {
            minDist = dist;
            closestId = item.id;
            closestPrompt =
              item.type === 'NOTA'
                ? `EXAMINAR ${item.label}`
                : item.type === 'EXIT_PORTAL'
                  ? `INGRESAR AL ${item.label} [Pulsar E]`
                  : `ACTIVAR ${item.label}`;
          }
        });

        if (activeInteractiveIdRef.current !== closestId) {
          setActiveInteractiveId(closestId);
        }
        if (activeInteractivePromptRef.current !== closestPrompt) {
          setActiveInteractivePrompt(closestPrompt);
        }
      }

      // -------------------------------------------------------------
      // PLANO SISMOGRÁFICO DE NAVEGACIÓN EN TIEMPO REAL (RADAR COMPÁS)
      // -------------------------------------------------------------
      const minimapCanvas = minimapCanvasRef.current;
      if (minimapCanvas && gameStateRef.current === 'PLAYING' && !isPausedRef.current) {
        const mCtx = minimapCanvas.getContext('2d');
        if (mCtx) {
          const w_m = minimapCanvas.width;
          const h_m = minimapCanvas.height;
          mCtx.clearRect(0, 0, w_m, h_m);

          const cx = w_m / 2;
          const cy = h_m / 2;
          const radius = w_m / 2 - 4;

          mCtx.save();
          mCtx.beginPath();
          mCtx.arc(cx, cy, radius, 0, Math.PI * 2);
          mCtx.clip();

          mCtx.fillStyle = 'rgba(10, 10, 12, 0.85)';
          mCtx.fillRect(0, 0, w_m, h_m);

          mCtx.save();
          mCtx.translate(cx, cy);
          mCtx.rotate(-playerAngle.current - Math.PI / 2);

          const cellPx = 10;
          const pxW = playerX.current;
          const pyW = playerY.current;

          const rangeCell = 8;
          const minCol = Math.max(0, Math.floor(pxW - rangeCell));
          const maxCol = Math.min(GRID_SIZE, Math.ceil(pxW + rangeCell));
          const minRow = Math.max(0, Math.floor(pyW - rangeCell));
          const maxRow = Math.min(GRID_SIZE, Math.ceil(pyW + rangeCell));

          for (let rIdx = minRow; rIdx < maxRow; rIdx++) {
            for (let cIdx = minCol; cIdx < maxCol; cIdx++) {
              const idx = cellIndex(cIdx, rIdx);
              const cellType = cellsRef.current[idx];
              const wb = wallBitsRef.current[idx];

              const rx = (cIdx - pxW) * cellPx;
              const ry = (rIdx - pyW) * cellPx;

              if (cellType === CELL_PILLAR) {
                mCtx.fillStyle = currentWorldRef.current === 'POOLROOMS' ? '#0e7490' : '#27272a';
                mCtx.fillRect(rx, ry, cellPx - 0.4, cellPx - 0.4);
              } else if (cellType === CELL_WALL) {
                mCtx.fillStyle =
                  currentWorldRef.current === 'POOLROOMS' ? '#164e63' : '#3f3f46';
                mCtx.fillRect(rx, ry, cellPx - 0.4, cellPx - 0.4);
              } else {
                mCtx.fillStyle =
                  currentWorldRef.current === 'POOLROOMS'
                    ? 'rgba(21, 94, 117, 0.2)'
                    : 'rgba(39, 39, 42, 0.35)';
                mCtx.fillRect(rx, ry, cellPx - 0.4, cellPx - 0.4);

                if (cellType === CELL_EXIT) {
                  mCtx.fillStyle = '#0ea5e9';
                  mCtx.fillRect(rx, ry, cellPx - 0.4, cellPx - 0.4);
                } else if (cellType === CELL_START_NODE) {
                  mCtx.fillStyle = '#10b981';
                  mCtx.fillRect(rx, ry, cellPx - 0.4, cellPx - 0.4);
                } else if (cellType === CELL_ROOM) {
                  mCtx.fillStyle = '#b45309';
                  mCtx.fillRect(rx, ry, cellPx - 0.4, cellPx - 0.4);
                } else if (cellType === CELL_FURNITURE) {
                  mCtx.fillStyle = '#78716c';
                  mCtx.fillRect(rx + 1.5, ry + 1.5, cellPx - 3.4, cellPx - 3.4);
                }
              }

              // Dibujar muros y tabiques de wallBits como líneas oscuras finas (sin borde rojo)
              if (wb !== 0) {
                mCtx.strokeStyle = '#09090b';
                mCtx.lineWidth = 1.6;
                mCtx.beginPath();
                if (wb & WALL_N) {
                  mCtx.moveTo(rx, ry);
                  mCtx.lineTo(rx + cellPx, ry);
                }
                if (wb & WALL_S) {
                  mCtx.moveTo(rx, ry + cellPx);
                  mCtx.lineTo(rx + cellPx, ry + cellPx);
                }
                if (wb & WALL_W) {
                  mCtx.moveTo(rx, ry);
                  mCtx.lineTo(rx, ry + cellPx);
                }
                if (wb & WALL_E) {
                  mCtx.moveTo(rx + cellPx, ry);
                  mCtx.lineTo(rx + cellPx, ry + cellPx);
                }
                mCtx.stroke();
              }
            }
          }

          const activeLights = Object.values(physicalLightsRef.current) as PhysicalLightFixture[];
          activeLights.forEach((light) => {
            if (light.intensity > 0.1) {
              const lx = (light.x + 0.5 - pxW) * cellPx;
              const ly = (light.y + 0.5 - pyW) * cellPx;
              mCtx.fillStyle = light.color;
              mCtx.beginPath();
              mCtx.arc(lx, ly, 2, 0, Math.PI * 2);
              mCtx.fill();
            }
          });

          mCtx.restore();

          mCtx.fillStyle = '#f59e0b';
          mCtx.shadowColor = '#f59e0b';
          mCtx.shadowBlur = 6;
          mCtx.beginPath();
          mCtx.moveTo(cx, cy - 6);
          mCtx.lineTo(cx - 5, cy + 5);
          mCtx.lineTo(cx + 5, cy + 5);
          mCtx.closePath();
          mCtx.fill();
          mCtx.shadowBlur = 0;

          mCtx.strokeStyle = 'rgba(245, 158, 11, 0.18)';
          mCtx.lineWidth = 1;
          mCtx.beginPath();
          mCtx.arc(cx, cy, radius * 0.45, 0, Math.PI * 2);
          mCtx.arc(cx, cy, radius * 0.82, 0, Math.PI * 2);
          mCtx.stroke();

          mCtx.restore();

          mCtx.strokeStyle =
            currentWorldRef.current === 'POOLROOMS' ? '#0891b2' : '#f59e0b';
          mCtx.lineWidth = 2.5;
          mCtx.beginPath();
          mCtx.arc(cx, cy, radius, 0, Math.PI * 2);
          mCtx.stroke();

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

          drawDirections('N', -Math.PI / 2);
          drawDirections('E', 0);
          drawDirections('S', Math.PI / 2);
          drawDirections('W', Math.PI);
          mCtx.restore();
        }
      }

      animationFrameId.current = requestAnimationFrame(renderSceneLoop);
    };

    animationFrameId.current = requestAnimationFrame(renderSceneLoop);

    return () => {
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleRestart = (randomizeSeed = false) => {
    const targetSeed = randomizeSeed
      ? handleRandomizeSeed(false)
      : Number(currentSeedRef.current);
    rebuildLiminalLevel(targetSeed, currentWorldRef.current);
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
      
      {/* 1. VIEWPORT RAYCASTER 2.5D DDA (100x100 · RENDER_SCALE 0.5) */}
      <div
        ref={threeMountRef}
        onClick={() => {
          if (gameState === 'BOOT') {
            setGameState('PLAYING');
            startAudioEngine();
            engineRef.current?.requestPointerLock();
          } else if (gameState === 'PLAYING' && !isPaused && !activeNoteText) {
            engineRef.current?.requestPointerLock();
          }
        }}
        className="absolute inset-0 w-full h-full cursor-crosshair bg-zinc-950"
        id="neural-three-viewport"
      />

      {/* Visor curvado del casco Hazmat */}
      {helmetVisorFrame && gameState === 'PLAYING' && (
        <div className="pointer-events-none absolute inset-0 border-[28px] border-black/75 rounded-[36px] shadow-[inset_0_0_110px_rgba(0,0,0,0.65)]"></div>
      )}

      {/* Retícula central discreta + aviso no intrusivo de captura de ratón */}
      {gameState === 'PLAYING' && !isPaused && !activeNoteText && (
        <>
          <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-amber-300/60 shadow-[0_0_6px_rgba(251,191,36,0.5)]" />
          {!isPointerLocked && (
            <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 bg-black/80 border border-amber-500/30 px-3 py-1 rounded text-[10px] font-mono text-amber-300/90 tracking-wider uppercase z-10">
              Clic en escena para capturar ratón · Arrastrar o Flechas para mirar · Espacio saltar
            </div>
          )}
        </>
      )}

      {/* 2. HUD DIEGÉTICO E INMERSIVO (Model 10 PDS HUD) */}
      {gameState === 'PLAYING' && (
        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8">
          
          {/* HUD Superior: Telemetría de Superviviencia */}
          <div className="flex justify-between items-start">
            
            {/* Izquierda: Bio-Monitoreo (PDS Biosensor) */}
            <div className="flex flex-col gap-1 bg-black/80 border border-zinc-800 px-4 py-3 rounded pointer-events-auto shadow-2xl max-w-xs transition duration-200">
              <span className="text-[9px] text-amber-500 font-mono font-bold tracking-widest flex items-center gap-1.5 uppercase">
                <Activity className="h-3.5 w-3.5 text-rose-500" />
                <span>ASINC MODEL-10 // BIO-STATUS</span>
              </span>
              <div className="flex flex-col gap-1 text-[11px] font-mono text-zinc-300 mt-1">
                <div className="flex justify-between gap-4">
                  <span>BIO-RITMO:</span>
                  <span className="text-white font-bold tracking-wide">{heartRate} BPM</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span>PARANOIA:</span>
                  <span className="text-rose-400 font-bold">{paranoiaLevel}%</span>
                </div>
                <div className="w-full bg-zinc-950 h-1 border border-zinc-800 rounded mt-1 overflow-hidden">
                  <div 
                    className="h-full bg-rose-600 transition-all duration-300" 
                    style={{ width: `${Math.min(100, paranoiaLevel * 1.2)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Centro: Transmisiones de Radio de Soporte */}
            <div className="hidden lg:flex items-center gap-2 bg-black/85 border border-amber-500/20 px-4 py-2.5 rounded pr-6 mt-5">
              <Radio className="h-4 w-4 text-amber-400 flex-shrink-0" />
              <div className="text-[10px] font-mono leading-tight tracking-wider text-amber-300 max-w-sm uppercase">
                {radioTransmission}
              </div>
            </div>

            {/* Derecha: Red Local, Batería y Minimapa Sismográfico en tiempo real */}
            <div className="flex flex-col gap-3 items-end pointer-events-auto">
              
              {/* Minimapa Circular */}
              <div className="relative border border-amber-500/25 bg-zinc-950/95 rounded-full p-1.5 shadow-2xl overflow-hidden">
                <canvas 
                  ref={minimapCanvasRef} 
                  width={128} 
                  height={128}
                  className="rounded-full select-none block"
                  title="Sismógrafo de Posición Angular (Tiempo Real)"
                />
              </div>

              {/* Red Local y Batería de Linterna Fluorescente */}
              <div className="flex flex-col gap-1 bg-black/80 border border-zinc-800 px-4 py-3 rounded shadow-2xl text-right font-mono items-end transition duration-200">
                <span className="text-[9px] text-amber-500 font-bold tracking-widest flex items-center gap-1.5 uppercase">
                  <Wifi className="h-3 w-3 text-cyan-400" />
                  <span>P2P NETWORK PROTOCOL</span>
                </span>
                <div className="flex flex-col gap-1 text-[11px] text-zinc-300 mt-1">
                  <div className="flex items-center gap-2 justify-end">
                    <span>LINK:</span>
                    <span className={isCompSyncActive ? "text-cyan-400 font-bold" : "text-zinc-500"}>
                      {isCompSyncActive ? "SYNC-OK (30Hz)" : "OFFLINE"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 mt-1 items-end">
                    <div className="flex justify-between w-28 text-[10px] gap-2">
                       <span>LINTERNA:</span>
                      <span className={`font-bold ${flashlightBattery > 25 ? "text-yellow-400" : "text-red-500"}`}>
                        {flashlightBattery > 0 ? `${flashlightBattery}%` : "VACÍO"}
                      </span>
                    </div>
                    <div className="w-28 bg-zinc-900 h-1 border border-zinc-800 rounded overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-300 ${flashlightBattery > 25 ? "bg-yellow-400" : "bg-red-500"}`} 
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
            <div className="absolute top-[52%] left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/90 border border-amber-500 text-amber-400 px-5 py-3 rounded-md font-mono text-center shadow-[0_0_40px_rgba(245,158,11,0.25)] pointer-events-none select-none max-w-xs z-20">
              <span className="text-[10px] text-zinc-400 block uppercase tracking-widest font-bold">INTERACTIVO DETECTADO</span>
              <div className="text-sm font-bold uppercase tracking-wider mt-1 flex items-center justify-center gap-2 text-white">
                <span className="bg-amber-600 px-1.5 py-0.5 rounded text-black text-xs font-black">E</span>
                <span>{activeInteractivePrompt}</span>
              </div>
            </div>
          )}

          {/* HUD Inferior: Controles Operativos Integrados */}
          <div className="flex justify-between items-end">
            
            {/* Cuadro de Información de Control y Puntuación Coleccionable */}
            <div className="bg-black/80 border border-zinc-800 px-4 py-3 rounded pointer-events-auto text-[11px] font-mono text-zinc-300 space-y-2 max-w-xs shadow-2xl">
              <div className="flex justify-between items-center border-b border-zinc-800 pb-1">
                <span className="text-[9px] text-amber-500 font-bold uppercase tracking-wider">GUÍA EN OPERACIÓN</span>
                <span className="bg-amber-950 px-1.5 py-0.5 rounded text-[9.5px] border border-amber-800 text-amber-400 font-bold">
                  {scoreItemsCollected}/3 REGISTROS
                </span>
              </div>
              <p className="leading-tight text-zinc-400 text-[10px]">
                Mover: <strong className="text-white">W A S D</strong> · Saltar: <strong className="text-white">ESPACIO</strong>.<br />
                Correr: <strong className="text-cyan-400">SHIFT</strong> · Mirar: <strong className="text-white">Ratón / Flechas</strong>.<br />
                Interactuar: <strong className="text-amber-400">E</strong> sobre registros / disyuntores.
              </p>
              <div className="flex gap-2 pt-1 border-t border-zinc-900">
                <button
                  onClick={handleCrankFlashlight}
                  className="flex items-center gap-1.5 px-2 py-1 bg-amber-950/30 hover:bg-amber-950/50 text-amber-500 border border-amber-900/50 rounded text-[9px] transition font-bold uppercase tracking-wider cursor-pointer"
                  title="Dar cuerda manual a la dinamo"
                >
                  <BatteryCharging className="h-3.5 w-3.5" />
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
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-950/90 border-2 border-red-800 text-red-100 px-6 py-4 rounded font-mono text-center shadow-[0_0_60px_rgba(239,68,68,0.45)] pointer-events-none select-none max-w-xs">
              <ShieldAlert className="h-7 w-7 text-red-500 mx-auto mb-1" />
              <div className="text-[11px] font-bold uppercase tracking-widest">NIVEL DE PARANOIA CRÍTICO</div>
              <div className="text-[9px] text-red-400 mt-0.5 uppercase">Efecto Glitch de Video VHS detectado</div>
            </div>
          )}

        </div>
      )}

      {/* 3. MENU DE INICIO INTERACTIVO (BOOT SYSTEM 1989) */}
      {gameState === 'BOOT' && (
        <div className="absolute inset-x-0 inset-y-0 bg-[#020101] flex flex-col items-center justify-center p-6 select-none z-30" id="intro-screen">
          <div className="w-full max-w-2xl space-y-8 relative border border-zinc-800 px-8 py-10 rounded bg-[#050608] shadow-[0_0_120px_rgba(251,191,36,0.08)]">
            <div className="absolute -top-3 left-6 bg-black px-2.5 py-0.5 border border-zinc-800 text-[8.5px] font-mono text-amber-500 tracking-widest font-black uppercase">
              A.S.I.N.C. COCKPIT // V3.2-SECURE
            </div>
            
            <div className="text-center space-y-1">
              <span className="text-amber-500 h-8 w-8 mx-auto block font-bold text-2xl font-mono">▲</span>
              <h1 className="text-white text-3xl font-black tracking-[0.22em] font-mono uppercase">ECHOES OF LIMINALITY</h1>
              <span className="text-[9px] font-mono text-zinc-500 max-w-md mx-auto block uppercase tracking-[0.25em]">
                DISPOSITIVO DE COMPRESIÓN SENSORIAL DIEGÉTICO MODELO 10
              </span>
            </div>

            <p className="text-zinc-400 text-[11px] font-mono leading-relaxed max-w-xl mx-auto text-center">
              Inserción física en coordenadas no euclidianas deterministas. Las expediciones locales exigen recuperar tres microfichas magnéticas de registro científico y restaurar los disyuntores sismográficos síncronos de pared. Evite las fosas abisales y las manifestaciones fotosensibles.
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
                  La simulación contiene el algoritmo de crecimiento en cuadrícula de pasillos limitados con habitaciones especiales elegidas cada 5 pasillos en nodos hoja desocupados.
                </p>
                <button
                  onClick={onOpenStudio}
                  className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-mono text-[10px] font-bold tracking-widest transition duration-200 rounded uppercase cursor-pointer flex items-center justify-center gap-1.5 mx-auto shadow-md"
                >
                  <span>INICIAR SIMULACIÓN DE GRAFO EN CUADRÍCULA 2D</span>
                  <span>▶</span>
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-950 border border-zinc-800/90 rounded px-3.5 py-2 font-mono text-[10px]">
              <span className="text-zinc-400">
                SEMILLA PROCEDURAL ACTIVA: <strong className="text-amber-400">{currentSeed}</strong>
              </span>
              <button
                type="button"
                onClick={() => handleRandomizeSeed(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-cyan-400 hover:text-cyan-300 rounded font-bold uppercase tracking-wider cursor-pointer transition"
              >
                <Dices className="h-3.5 w-3.5" />
                <span>Generar Nuevo Mapa</span>
              </button>
            </div>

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
                    engineRef.current?.requestPointerLock();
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
                    engineRef.current?.requestPointerLock();
                  }}
                  className="group relative flex flex-col items-start px-5 py-4 bg-cyan-950/10 hover:bg-cyan-950/20 border border-cyan-950/60 hover:border-cyan-400 text-left rounded transition-all duration-300 cursor-pointer shadow-md hover:shadow-cyan-400/5"
                >
                  <div className="flex justify-between items-center w-full">
                    <span className="text-[12px] font-black text-cyan-400 uppercase tracking-wider font-mono">SECTOR_4 // ALBERCAS SUBTERRÁNEAS</span>
                    <span className="bg-cyan-500/10 px-1.5 py-0.5 rounded text-[8px] font-black text-cyan-400 border border-cyan-400/20 uppercase">POOLROOMS</span>
                  </div>
                  <p className="text-zinc-400 text-[9.5px] leading-relaxed font-mono mt-1.5 pl-0.5">
                    Azulejos blancos esmaltados, aguas templadas cloradas con reflejos acuáticos y reverberación profunda. La entidad asume las propiedades de un espectro líquido.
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
        <div className="absolute inset-x-0 inset-y-0 bg-black/95 flex flex-col items-center justify-center p-6 select-none z-40" id="death-screen">
          <div className="max-w-md space-y-6 text-center border border-red-900/60 p-8 rounded bg-zinc-950 shadow-[0_0_80px_rgba(239,68,68,0.3)]">
            <h1 className="text-red-600 text-2xl font-black tracking-widest uppercase font-mono">
              COLISIÓN CON ANOMALÍA ESPECTRAL
            </h1>
            
            <div className="text-xs font-mono text-zinc-400 leading-relaxed space-y-3">
              <p>Tu bio-firma sufrió una ruptura de consistencia física por colisión directa con el Espectro.</p>
              <div className="p-3 bg-black/80 border border-zinc-900 rounded text-[10px] text-zinc-300 text-left">
                Coordenada cuántica de compresión: <span className="text-amber-500 font-bold">{currentSeed}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => handleRestart(false)}
                className="px-6 py-3 bg-gradient-to-r from-red-800 to-red-700 hover:from-red-700 hover:to-red-600 text-white rounded text-xs font-bold font-mono tracking-widest transition duration-200 cursor-pointer uppercase flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Re-vincular Sujeto (Teclado [R])</span>
              </button>
              <button
                onClick={() => handleRestart(true)}
                className="px-6 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-cyan-300 rounded text-[10px] font-bold font-mono tracking-widest transition cursor-pointer uppercase flex items-center justify-center gap-1.5"
              >
                <Dices className="h-3.5 w-3.5" />
                <span>Nuevo Mapa Aleatorio</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4-B. MENÚ DE CAÍDA AL RETÍCULO (GRAVEDAD ANÓMALA) */}
      {gameState === 'FALLEN' && (
        <div className="absolute inset-x-0 inset-y-0 bg-black/95 flex flex-col items-center justify-center p-6 select-none z-40" id="fallen-screen">
          <div className="max-w-md space-y-6 text-center border border-amber-900/60 p-8 rounded bg-zinc-950 shadow-[0_0_80px_rgba(245,158,11,0.3)]">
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
                onClick={() => handleRestart(false)}
                className="px-6 py-3 bg-gradient-to-r from-amber-800 to-amber-700 hover:from-amber-700 hover:to-amber-600 text-white rounded text-xs font-bold font-mono tracking-widest transition duration-200 cursor-pointer uppercase flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Re-vincular Sujeto (Teclado [R])</span>
              </button>
              <button
                onClick={() => handleRestart(true)}
                className="px-6 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-cyan-300 rounded text-[10px] font-bold font-mono tracking-widest transition cursor-pointer uppercase flex items-center justify-center gap-1.5"
              >
                <Dices className="h-3.5 w-3.5" />
                <span>Nuevo Mapa Aleatorio</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4-C. MENÚ DE EXTRACCIÓN EXITOSA (VICTORY) */}
      {gameState === 'VICTORY' && (
        <div className="absolute inset-x-0 inset-y-0 bg-black/95 flex flex-col items-center justify-center p-6 select-none z-40" id="victory-screen">
          <div className="max-w-md space-y-6 text-center border border-sky-700/60 p-8 rounded bg-zinc-950 shadow-[0_0_90px_rgba(56,189,248,0.28)]">
            <h1 className="text-sky-400 text-2xl font-black tracking-widest uppercase font-mono">
              EXTRACCIÓN SISMOGRÁFICA COMPLETADA
            </h1>

            <div className="text-xs font-mono text-zinc-300 leading-relaxed space-y-3">
              <p>Has alcanzado el portal de retorno desde el sector procedural {currentWorld}.</p>
              <div className="p-3 bg-black/80 border border-zinc-800 rounded text-[10px] text-zinc-300 text-left space-y-1">
                <div className="flex justify-between">
                  <span>Registros recuperados:</span>
                  <span className="text-amber-400 font-bold">{scoreItemsCollected}/3</span>
                </div>
                <div className="flex justify-between">
                  <span>Disyuntores estabilizados:</span>
                  <span className="text-emerald-400 font-bold">{repairedBreakers.length}/2</span>
                </div>
                <div className="flex justify-between">
                  <span>Coordenada cuántica:</span>
                  <span className="text-sky-400 font-bold">{currentSeed}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => handleRestart(true)}
                className="px-6 py-3 bg-gradient-to-r from-sky-700 to-cyan-600 hover:from-sky-600 hover:to-cyan-500 text-white rounded text-xs font-bold font-mono tracking-widest transition duration-200 cursor-pointer uppercase flex items-center justify-center gap-1.5"
              >
                <Dices className="h-3.5 w-3.5" />
                <span>Nueva Inmersión (Mapa Aleatorio)</span>
              </button>
              <button
                onClick={() => setGameState('BOOT')}
                className="px-6 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 rounded text-[10px] font-bold font-mono tracking-widest transition cursor-pointer uppercase"
              >
                Volver al Selector de Bioma
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- VISOR DIEGÉTICO DE NOTAS Y REGISTROS EN EL CASCO --- */}
      {activeNoteText && (
        <div className="absolute inset-0 bg-black/92 flex flex-col items-center justify-center p-6 select-none z-50">
          <div className="w-full max-w-lg bg-zinc-950 border-2 border-amber-600 rounded-lg p-6 shadow-[0_0_80px_rgba(245,158,11,0.2)] font-mono space-y-5">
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
        <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center p-6 select-none z-50">
          <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded shadow-2xl overflow-hidden font-mono text-xs">
            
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
                  <button
                    type="button"
                    disabled={seedRegenerationActive}
                    onClick={() => handleRandomizeSeed(true)}
                    title="Generar semilla procedural aleatoria"
                    className="px-2.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-cyan-400 hover:text-cyan-300 rounded transition font-bold cursor-pointer flex items-center gap-1"
                  >
                    <Dices className="h-3.5 w-3.5" />
                    <span>ALEATORIA</span>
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
                      const radarRadius = 7; // 15x15 world cells
                      const playerCellY = Math.floor(playerY.current);
                      const playerCellX = Math.floor(playerX.current);
                      const radarRows = [];
                      for (let dy = -radarRadius; dy <= radarRadius; dy++) {
                        const rIdx = playerCellY + dy;
                        const row = [];
                        for (let dx = -radarRadius; dx <= radarRadius; dx++) {
                          const cIdx = playerCellX + dx;
                          row.push({ rIdx, cIdx });
                        }
                        radarRows.push(row);
                      }

                      return radarRows.map((row, localR) => 
                        row.map(({ rIdx, cIdx }, localC) => {
                          const isOutOfBounds = rIdx < 0 || rIdx >= GRID_SIZE || cIdx < 0 || cIdx >= GRID_SIZE;
                          const isPlayer = rIdx === playerCellY && cIdx === playerCellX;
                          const isEnemy = enemyActive.current && Math.floor(enemyY.current) === rIdx && Math.floor(enemyX.current) === cIdx;
                          const idx = !isOutOfBounds ? cellIndex(cIdx, rIdx) : -1;
                          const cellType = idx >= 0 ? cellsRef.current[idx] : CELL_WALL;
                          const wb = idx >= 0 ? wallBitsRef.current[idx] : 0;

                          let cellColorClass = 'bg-transparent';
                          if (isPlayer) {
                            cellColorClass = 'bg-amber-400 shadow-[0_0_8px_#f59e0b]';
                          } else if (isEnemy) {
                            cellColorClass = 'bg-rose-500 animate-pulse';
                          } else if (isOutOfBounds) {
                            cellColorClass = 'bg-zinc-950/40 opacity-40';
                          } else if (cellType === CELL_EXIT) {
                            cellColorClass = 'bg-sky-400 animate-pulse shadow-[0_0_6px_#38bdf8]';
                          } else if (cellType === CELL_PILLAR) {
                            cellColorClass = 'bg-zinc-950 border border-zinc-600';
                          } else if (cellType === CELL_START_NODE) {
                            cellColorClass = 'bg-emerald-500/70 border border-emerald-500/30';
                          } else if (cellType === CELL_ROOM) {
                            cellColorClass = 'bg-zinc-700/60 border border-zinc-600/40';
                          } else if (cellType === CELL_WALL) {
                            cellColorClass = 'bg-zinc-900 border border-zinc-800/10';
                          }

                          const wallBorders = wb !== 0 ? {
                            borderTop: wb & WALL_N ? '1.5px solid #18181b' : undefined,
                            borderBottom: wb & WALL_S ? '1.5px solid #18181b' : undefined,
                            borderLeft: wb & WALL_W ? '1.5px solid #18181b' : undefined,
                            borderRight: wb & WALL_E ? '1.5px solid #18181b' : undefined,
                          } : undefined;

                          return (
                            <div 
                              key={`${localR}-${localC}`}
                              style={wallBorders}
                              className={`w-2 h-2 rounded-[0.5px] transition-colors duration-200 ${cellColorClass}`}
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
        <div className="absolute top-4 left-4 bottom-24 w-80 bg-zinc-950 border border-amber-600/30 rounded shadow-2xl flex flex-col text-zinc-300 font-mono text-[11px] z-50">
          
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
                  className="w-full py-1.5 bg-zinc-900 hover:bg-zinc-850 text-zinc-350 rounded border border-zinc-800 text-[9px] font-bold uppercase transition cursor-pointer"
                >
                  Abrir Simulador 2D (Pantalla Completa)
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
