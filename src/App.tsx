import React, { useState } from 'react';
import {
  Terminal, Layers, RefreshCw, Palette, Grid3X3, Code, Footprints,
  Volume2, BookOpen, Wifi, ShieldAlert, FileCheck, Info, Radio, Settings, Gamepad2, BrainCircuit, LayoutTemplate, Play
} from 'lucide-react';

// Components imports
import FasePrototipadoUno from './components/FasePrototipadoUno';
import FasePrototipadoDos from './components/FasePrototipadoDos';
import FasePrototipadoTres from './components/FasePrototipadoTres';
import GraphGenerator2D from './components/GraphGenerator2D';
import ConceptoCentral from './components/ConceptoCentral';
import PilaresDiseno from './components/PilaresDiseno';
import CoreLoop from './components/CoreLoop';
import DireccionArtistica from './components/DireccionArtistica';
import LvlDesigner from './components/LvlDesigner';
import TechArchitecture from './components/TechArchitecture';
import ExplorationSystem from './components/ExplorationSystem';
import AudioAtmosphere from './components/AudioAtmosphere';
import NarrativaMysterio from './components/NarrativaMysterio';
import MultijugadorFuturo from './components/MultijugadorFuturo';
import RestriccionesDiseno from './components/RestriccionesDiseno';
import ResumenEntregable from './components/ResumenEntregable';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('fase3');
  const [showStudioView, setShowStudioView] = useState<boolean>(false);

  const menuItems = [
    { id: 'fase3', label: '🕹️ Prototipo (Fase 3/3)', icon: Gamepad2, category: 'DESARROLLO 3D' },
    { id: 'graph2d', label: '🕸️ Generador de Grafos 2D', icon: BrainCircuit, category: 'DESARROLLO 3D' },
    { id: 'fase2', label: '🚪 Prototipo (Fase 2/3)', icon: Volume2, category: 'DESARROLLO 3D' },
    { id: 'fase1', label: '💻 Prototipo (Fase 1/3)', icon: Code, category: 'DESARROLLO 3D' },
    { id: 'concept', label: '1. Concepto Central', icon: Terminal, category: 'GENERAL' },
    { id: 'pillars', label: '2. Pilares de Diseño', icon: Layers, category: 'GENERAL' },
    { id: 'loop', label: '3. Bucle de Juego', icon: RefreshCw, category: 'SISTEMAS' },
    { id: 'art', label: '4. Dirección Artística', icon: Palette, category: 'DIRECCIÓN' },
    { id: 'levels', label: '5. Entornos y Niveles', icon: Grid3X3, category: 'DIRECCIÓN' },
    { id: 'architecture', label: '6. Arq. Técnica Futura', icon: Code, category: 'SISTEMAS' },
    { id: 'exploration', label: '7. Exploración Táctil', icon: Footprints, category: 'SISTEMAS' },
    { id: 'atmosphere', label: '8. Tensión y Sonido', icon: Volume2, category: 'DIRECCIÓN' },
    { id: 'narrative', label: '9. Narrativa y Misterio', icon: BookOpen, category: 'GENERAL' },
    { id: 'multiplayer', label: '10. P2P Local Futuro', icon: Wifi, category: 'SISTEMAS' },
    { id: 'rules', label: '11. Constitución', icon: ShieldAlert, category: 'RESTRICCIONES' },
    { id: 'deliverable', label: '12. Entregable Resumen', icon: FileCheck, category: 'RESTRICCIONES' }
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'fase3': return <FasePrototipadoTres />;
      case 'graph2d': return <GraphGenerator2D />;
      case 'fase2': return <FasePrototipadoDos />;
      case 'fase1': return <FasePrototipadoUno />;
      case 'concept': return <ConceptoCentral />;
      case 'pillars': return <PilaresDiseno />;
      case 'loop': return <CoreLoop />;
      case 'art': return <DireccionArtistica />;
      case 'levels': return <LvlDesigner />;
      case 'architecture': return <TechArchitecture />;
      case 'exploration': return <ExplorationSystem />;
      case 'atmosphere': return <AudioAtmosphere />;
      case 'narrative': return <NarrativaMysterio />;
      case 'multiplayer': return <MultijugadorFuturo />;
      case 'rules': return <RestriccionesDiseno />;
      case 'deliverable': return <ResumenEntregable />;
      default: return <FasePrototipadoTres />;
    }
  };

  const getCategorizedItems = (catName: string) => {
    return menuItems.filter(item => item.category === catName);
  };

  // Modo de juego directo e inmersivo en pantalla completa
  if (!showStudioView) {
    return (
      <div className="min-h-screen bg-black text-slate-100 font-sans relative select-none overflow-hidden" id="game-immersive-screen">
        <FasePrototipadoTres onOpenStudio={() => {
          setActiveTab('graph2d');
          setShowStudioView(true);
        }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-950 selection:text-cyan-400" id="studio-app-root">
      
      {/* Top Header Panel Status Bar */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur sticky top-0 z-50 py-3 px-6 flex flex-wrap items-center justify-between gap-4" id="studio-header">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 bg-cyan-950/80 border border-cyan-850/60 rounded flex items-center justify-center text-cyan-400 font-mono shadow shadow-cyan-950/40">
            <BrainCircuit className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <span className="text-[10px] font-mono tracking-widest text-cyan-500 block uppercase">Estudio de Videojuegos Vibe Studio</span>
            <span className="text-sm font-semibold tracking-wide font-display text-slate-100 uppercase">ECHOES OF LIMINALITY // PREPRODUCTION SUITE</span>
          </div>
        </div>

        {/* Action Button & Engine metadata indicators */}
        <div className="flex items-center gap-4 text-xs font-mono" id="header-telemetry-metrics">
          <button
            onClick={() => setShowStudioView(false)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-cyan-600/20 hover:bg-cyan-600/35 border border-cyan-500/40 text-cyan-300 rounded transition font-mono text-xs cursor-pointer mr-2 shadow"
            id="back-to-game-btn"
          >
            <Play className="h-3 w-3 fill-cyan-400 text-cyan-400" />
            <span>Regresar al Juego Completo</span>
          </button>

          <div className="hidden sm:block border-l border-slate-900 pl-4">
            <span className="text-[9px] text-zinc-500 block uppercase">Local TCP Socket</span>
            <span className="text-emerald-400 flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span> PORT 3000
            </span>
          </div>

          <div className="hidden md:block border-l border-slate-900 pl-4">
            <span className="text-[9px] text-zinc-500 block uppercase">Simulación Seed base</span>
            <span className="text-cyan-400">#849204214</span>
          </div>

          <div className="border-l border-slate-900 pl-4 py-0.5">
            <span className="text-[9px] text-zinc-500 block uppercase">Estado del Motor</span>
            <span className="bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800 text-[10px] text-cyan-400 font-bold">
              PLANNER READY
            </span>
          </div>
        </div>
      </header>

      {/* Main Studio content splits */}
      <div className="flex-1 flex flex-col md:flex-row" id="studio-content-split">
        
        {/* Left Side Navigation Menu */}
        <aside className="w-full md:w-64 bg-slate-950 border-r border-slate-900 p-4 md:sticky md:top-15 md:h-[calc(100vh-60px)] flex flex-col justify-between" id="studio-sidebar-menu">
          <div className="space-y-5">
            {/* Nav category: DESARROLLO 3D & GENERAL */}
            {['DESARROLLO 3D', 'GENERAL', 'DIRECCIÓN', 'SISTEMAS', 'RESTRICCIONES'].map((category) => (
              <div key={category} className="space-y-1.5">
                <span className="text-[9px] font-mono tracking-widest text-zinc-500 block uppercase font-bold pl-2.5 pb-0.5">
                  {category}
                </span>
                <div className="space-y-1">
                  {getCategorizedItems(category).map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        className={`w-full text-left py-2 px-3 rounded-md text-xs font-mono font-medium flex items-center gap-2.5 transition duration-150 cursor-pointer ${
                          isActive
                            ? 'bg-cyan-950/45 border border-cyan-850/60 text-cyan-400'
                            : 'text-slate-400 hover:bg-slate-900/30 hover:text-slate-205 border border-transparent'
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${isActive ? 'text-cyan-400' : 'text-slate-405'}`} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Developer status profile */}
          <div className="border-t border-slate-900 pt-4 mt-6 md:mt-2 text-[10px] font-mono text-zinc-500 space-y-1" id="studios-authors">
            <span className="text-cyan-500 block font-bold">👥 EQUIPO DE PREPRODUCCIÓN:</span>
            <div className="grid grid-cols-2 gap-1 text-[9px] text-slate-400">
              <span>• Dir. Creativo</span>
              <span>• Game Dev Sñr</span>
              <span>• Technical Dir</span>
              <span>• Art Director</span>
              <span>• UI/UX Designer</span>
              <span>• Prod. Técnico</span>
            </div>
          </div>
        </aside>

        {/* Right Active viewport layout */}
        <main className="flex-1 bg-slate-950 overflow-y-auto p-4 md:p-8" id="studio-main-frame">
          <div className="max-w-4xl mx-auto space-y-6">
            
            {/* Render active document section */}
            <div className="transition duration-200" id="rendered-document-stage">
              {renderContent()}
            </div>

            {/* General Help disclaimer */}
            <div className="border border-slate-900 bg-slate-950/30 p-4 rounded-lg flex items-start gap-3 mt-8 text-xs text-slate-450 leading-relaxed font-mono" id="preproduction-legal">
              <Info className="h-4.5 w-4.5 text-cyan-500 flex-shrink-0 mt-0.5" />
              <div>
                <span>Este entorno interactivo ha sido desarrollado de forma exclusiva como la <strong>constitución de diseño técnico base y fotométrico de preproducción</strong>. Representa los estándares requeridos por un estudio serio de videojuegos triple A para un posterior desarrollo modular ágil.</span>
              </div>
            </div>

          </div>
        </main>
      </div>

      {/* Production footer status */}
      <footer className="border-t border-slate-900 bg-slate-950 py-2.5 px-6 flex items-center justify-between text-[10px] font-mono text-zinc-500" id="global-studio-footer">
        <span>© 2026 Vibe Studio Entertainment. Echoes of Liminality.</span>
        <span className="flex items-center gap-1.5">
          <Gamepad2 className="h-3.5 w-3.5 text-cyan-400" />
          <span>PREPRODUCTION SUITE VERSION 1.12 // DESIGN COMPLIANT</span>
        </span>
      </footer>

    </div>
  );
}

