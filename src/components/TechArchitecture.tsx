import React, { useState } from 'react';
import { Terminal, Folder, File, Code, Brackets, Copy, Cpu, ArrowRight } from 'lucide-react';

interface BluePrintFile {
  name: string;
  lang: string;
  description: string;
  code: string;
}

export default function TechArchitecture() {
  const [activeFile, setActiveFile] = useState<number>(0);
  const [copyOutput, setCopyOutput] = useState<boolean>(false);

  const blueprints: BluePrintFile[] = [
    {
      name: "ProceduralGeneratorBase.ts",
      lang: "typescript",
      description: "Interface base y inyector de semillas para la generación aleatoria de habitaciones modulares futuras. Separa la lógica espacial del renderizado fidedigno.",
      code: `export interface IModularCell {
  x: number;
  y: number;
  cellType: 'safe' | 'ambiguous' | 'labyrinth' | 'wide' | 'closed' | 'narrative';
  seedWeight: number;
  rotation: 0 | 90 | 180 | 270;
  metadata: Record<string, any>;
}

export abstract class ProceduralGeneratorBase {
  protected seed: number;
  protected loadedC Cells: Map<string, IModularCell> = new Map();

  constructor(seed: number) {
    this.seed = seed;
  }

  // Hook central de expansión: el nivel lee esta matriz para renderizar mallas
  public abstract generateMatrix(width: number, height: number): IModularCell[];

  // Inyector de anomalías físicas sutiles durante la marcha
  public injectAnomalousState(cell: IModularCell): void {
    if (this.seed % 7 === 0) {
      cell.metadata.flickerSpeedMultiplier = 2.5;
      cell.metadata.brokenTubes = true;
    }
  }
}`
    },
    {
      name: "HostileEntityBase.ts",
      lang: "typescript",
      description: "Esqueleto controlador para entidades e inteligencias enemigas futuras. Utiliza un modelo guiado por el sonido ambiental y el pulso biológico del explorador humano, sin depender del render físicamente.",
      code: `export type AIState = 'dormant' | 'patrolling' | 'searching' | 'hunting' | 'disappearing';

export interface IPlayerFeedback {
  absolutePosition: { x: number; y: number; z: number };
  heartRate: number;
  soundDamp: number; // Footsteps noise level (dB)
}

export abstract class HostileEntityBase {
  public abstract readonly entityID: string;
  protected activeState: AIState = 'dormant';
  protected tensionLevel: number = 0;

  // El núcleo del loop de tick de IA. Conectado al audio y respiración
  public updateAIState(player: IPlayerFeedback, ambientVolume: number): AIState {
    if (player.heartRate > 110 || player.soundDamp > 60) {
      this.activeState = 'searching';
    }
    
    // Si hay silencio y sonido del corazón alto, el espectro localiza el punto
    if (ambientVolume < 20 && player.heartRate > 120) {
      this.activeState = 'hunting';
    }
    
    return this.activeState;
  }

  public abstract triggerAcousticManifestation(): void;
}`
    },
    {
      name: "LocalP2PSyncState.ts",
      lang: "typescript",
      description: "Esquema estructural seguro para la sincronización de estados compartidos en red local (sin servidor maestro externo) a través de WebRTC o WebSockets de LAN.",
      code: `export interface ILocalPlayerState {
  peerID: string;
  position: { x: number; y: number; z: number };
  flashlightRotation: number;
  biometricPulse: number;
  isBreathingHeld: boolean;
}

export interface ISharedWorldState {
  currentLobbySeed: number;
  activeDisjunctsLayout: Record<string, boolean>; // breaker status shared
  brokenLightsVector: string[]; // room coordinates where lights are out
  atmosphericTensionTracker: number;
}

export class LocalP2PSyncState {
  private peerConnections: Map<string, any> = new Map();
  private localState: ILocalPlayerState | null = null;

  // Sincroniza delta-frames binarios ligeros para evitar colapso de red local
  public serializeWorldState(state: ISharedWorldState): ArrayBuffer {
    const encoder = new TextEncoder();
    return encoder.encode(JSON.stringify(state)).buffer;
  }

  public deserializeSharedState(buffer: ArrayBuffer): ISharedWorldState {
    const decoder = new TextDecoder();
    const str = decoder.decode(new Uint8Array(buffer));
    return JSON.parse(str);
  }
}`
    },
    {
      name: "WorldStateCoordinator.ts",
      lang: "typescript",
      description: "Coordinador central del motor táctil que administra luces, fusibles, sonido y persistencia local sin acoplarse a ninguna tecnología gráfica (como Three.js o Babylon).",
      code: `export interface IWorldEvent {
  id: string;
  timestamp: number;
  type: 'breaker_blown' | 'light_burst' | 'ambient_temp_drop' | 'leak_start';
  targetCellCoordinate: [number, number];
}

export class WorldStateCoordinator {
  private activeEvents: IWorldEvent[] = [];
  private scoreProgression: number = 0;

  public triggerGlobalEvent(event: IWorldEvent): void {
    this.activeEvents.push(event);
    console.log(\`[MODULAR ENGINE EVENT] \${event.type} at \${event.targetCellCoordinate}\`);
  }

  public getAmbientMultiplier(): number {
    // Si hay fusibles rotos, la tensión sube exponencialmente
    const blownBreakers = this.activeEvents.filter(e => e.type === 'breaker_blown').length;
    return 1.0 + (blownBreakers * 0.4);
  }
}`
    }
  ];

  const handleCopy = () => {
    navigator.clipboard.writeText(blueprints[activeFile].code);
    setCopyOutput(true);
    setTimeout(() => setCopyOutput(false), 2000);
  };

  return (
    <div className="space-y-6" id="architecture-module">
      <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg backdrop-blur" id="arch-intro">
        <h2 className="text-xl font-mono text-cyan-400 font-semibold tracking-wider flex items-center gap-2 mb-2">
          <Terminal className="h-5 w-5 text-cyan-405" /> 6. ARQUITECTURA TÉCNICA E INGENIERÍA ORIENTADA A EXPANDIRSE
        </h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          Para que nuestro código crezca de manera robusta sin cuellos de botella mediante <strong className="text-slate-200">Vibe Coding</strong>, diseñamos interfaces abstractas desacopladas. Selecciona un archivo abajo para inspeccionar los conectores lógicos preparados nativamente para inyectar Proceduralidad, IA Hostil y Red P2P Local más adelante.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="architecture-split">
        {/* Left column: Tree and brief explanation */}
        <div className="lg:col-span-4 border border-slate-800 bg-slate-950/60 p-5 rounded-lg flex flex-col justify-between space-y-4" id="folders-explorer">
          <div>
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 border-b border-slate-950 pb-2 mb-3 flex items-center gap-1">
              <Folder className="h-4 w-4 text-amber-500" /> Esquema Arquitectónico
            </h3>

            {/* Tree files structure */}
            <div className="space-y-1.5 font-mono text-xs text-slate-400">
              <div className="flex items-center gap-2 font-bold text-slate-200">
                <Folder className="h-4 w-4 text-amber-500" /> /src
              </div>
              <div className="flex items-center gap-2 pl-4">
                <Folder className="h-4 w-4 text-amber-500/80" /> /core
              </div>
              
              {blueprints.map((bp, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setActiveFile(idx);
                  }}
                  className={`w-full text-left pl-8 py-2 px-2.5 rounded transition flex items-center gap-2 ${
                    activeFile === idx
                      ? 'bg-cyan-950/30 text-cyan-400 border border-cyan-900/60'
                      : 'hover:bg-slate-900/40 text-slate-400 hover:text-slate-250'
                  }`}
                >
                  <File className="h-3.5 w-3.5 text-cyan-500" /> 
                  <span className="truncate">{bp.name}</span>
                </button>
              ))}

              <div className="flex items-center gap-2 pl-4 pt-1.5">
                <Folder className="h-4 w-4 text-emerald-500/80" /> /ambient
              </div>
              <div className="text-slate-550 pl-8 flex items-center gap-1.5">
                <File className="h-3.5 w-3.5" /> AudioManager.ts
              </div>
              <div className="text-slate-550 pl-8 flex items-center gap-1.5">
                <File className="h-3.5 w-3.5" /> SensorHaptic.ts
              </div>
            </div>
          </div>

          <div className="bg-slate-905 border border-slate-950 p-3 rounded text-xs text-slate-400 font-mono space-y-1">
            <span className="text-cyan-400 font-bold block flex items-center gap-1"><Cpu className="h-3.5 w-3.5" /> Principio SOLID:</span>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              "Toda la manipulación física del juego es conducida por eventos abstractos. Al desacoplar la IA enemiga de cualquier modelo visual, podemos integrar sombras hostiles en el futuro sin modificar la lógica base de exploración."
            </p>
          </div>
        </div>

        {/* Right column: Blueprint Code Viewer */}
        <div className="lg:col-span-8 border border-slate-800 bg-slate-950/60 p-5 rounded-lg flex flex-col justify-between" id="code-viewer">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-900 pb-2">
              <span className="text-xs text-slate-300 font-mono flex items-center gap-2">
                <Code className="h-4 w-4 text-cyan-400" /> CODIGO DE ARQUITECTURA: <strong className="text-cyan-300">{blueprints[activeFile].name}</strong>
              </span>
              <button
                onClick={handleCopy}
                className="text-xs bg-slate-900 border border-slate-800 px-2.5 py-1 rounded text-slate-400 hover:text-cyan-400 transition flex items-center gap-1"
              >
                <Copy className="h-3.5 w-3.5" />
                {copyOutput ? "¡Copiado!" : "Copiar Interface"}
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed italic bg-cyan-950/5 p-2 rounded border-l-2 border-cyan-800">
              {blueprints[activeFile].description}
            </p>

            {/* Code canvas display */}
            <div className="bg-black/80 rounded border border-slate-950 overflow-hidden">
              <pre className="font-mono text-[10px] text-zinc-300 p-4 overflow-x-auto leading-relaxed max-h-72 select-text">
                {blueprints[activeFile].code}
              </pre>
            </div>
          </div>

          <div className="text-[10px] font-mono text-slate-500 flex justify-between items-center border-t border-slate-900 pt-3 mt-4">
            <span>Directiva SOLID: Abierto a Extensión / Cerrado a Modificación</span>
            <span className="flex items-center gap-1"><Brackets className="h-3.5 w-3.5 text-cyan-400" /> Export Compatible tsx/node</span>
          </div>
        </div>
      </div>
    </div>
  );
}
