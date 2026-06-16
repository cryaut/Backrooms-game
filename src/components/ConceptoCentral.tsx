import React, { useState } from 'react';
import { Camera, Eye, Zap, Film, Compass, ChevronRight, User, Terminal } from 'lucide-react';
import { motion } from 'motion/react';

export default function ConceptoCentral() {
  const [cameraMode, setCameraMode] = useState<'vhs' | 'realistic'>('vhs');
  const [fov, setFov] = useState<number>(75);
  const [exposure, setExposure] = useState<number>(0.85);

  return (
    <div className="space-y-8" id="concept-central-module">
      {/* Header with Developer Roles */}
      <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg backdrop-blur" id="roles-header">
        <div className="flex flex-wrap gap-3 items-center justify-between border-b border-b-slate-800 pb-4 mb-4">
          <h2 className="text-xl font-mono text-cyan-400 font-semibold tracking-wider flex items-center gap-2">
            <Terminal className="h-5 w-5" /> 1. CONCEPTO CENTRAL DEL VIDEOJUEGO
          </h2>
          <span className="text-xs bg-cyan-950/80 border border-cyan-800 text-cyan-400 font-mono px-3 py-1 rounded">
            Fase: Preproducción Avanzada
          </span>
        </div>
        <p className="text-sm text-slate-400 leading-relaxed mb-4">
          Nuestra reinterpretación original de los espacios liminales parte del concepto de <strong className="text-slate-200">"El Vacío Estructurado"</strong>: una dimensión paralela construida por fragmentos de oficinas olvidades, subniveles industriales, y terminales de tránsito subterráneos abandonados. No es una copia literal de Backrooms; no hay moqueta amarilla húmeda infinita, sino una amalgama de infraestructuras obsoletas de finales de los 90.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3" id="roles-signatures">
          <div className="text-xs border border-slate-900 bg-slate-950/40 p-3 rounded" id="signature-director">
            <span className="text-cyan-500 font-mono font-medium block">👔 Director Creativo</span>
            <span className="text-slate-400 block mt-1">"Buscamos la angustia de lo familiar pero asépticamente vacío. El horror no reside en lo que te persigue, sino en la sospecha constante de que este espacio enorme no debería existir tal y como está estructurado."</span>
          </div>
          <div className="text-xs border border-slate-900 bg-slate-950/40 p-3 rounded" id="signature-designer">
            <span className="text-emerald-500 font-mono font-medium block">🎯 Game Designer Senior</span>
            <span className="text-slate-400 block mt-1">"La orientación espacial es el core looping. El jugador debe usar lógica deductiva para entender patrones geométricos fijos manualmente esculpidos antes de poder salir. No hay minimapa."</span>
          </div>
          <div className="text-xs border border-slate-900 bg-slate-950/40 p-3 rounded" id="signature-art">
            <span className="text-amber-500 font-mono font-medium block">🎨 Art Director</span>
            <span className="text-slate-400 block mt-1">"Utilizaremos iluminación fotométrica fría e incandescente de tubos fluorescentes, y texturas industriales con micro-desgaste físico realista para inducir desorientación absoluta."</span>
          </div>
        </div>
      </div>

      {/* Conceptual Details Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="concept-details-container">
        <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2 font-mono">
              <Eye className="h-5 w-5 text-cyan-400" /> Atributos de la Experiencia
            </h3>

            <div className="space-y-3">
              <div className="border-l-2 border-cyan-500 pl-3">
                <span className="text-xs text-slate-400 block uppercase font-mono tracking-widest">Fantasía del Jugador</span>
                <span className="text-sm text-slate-200">Un inspector o técnico de mantenimiento que se ha salido accidentalmente de la "coherencia física estándar" de nuestro mundo, intentando reconciliar y mapear un sistema arquitectónico masivo inexplicablemente silencioso.</span>
              </div>

              <div className="border-l-2 border-cyan-500 pl-3">
                <span className="text-xs text-slate-400 block uppercase font-mono tracking-widest">Tono Emocional del Gameplay</span>
                <span className="text-sm text-slate-200">Hipervigilancia, soledad abrumadora y fascinación por la belleza decadente de las estructuras vacías. Es "angustia existencial" en vez de terror sangriento o jumpscares reactivos.</span>
              </div>

              <div className="border-l-2 border-cyan-500 pl-3">
                <span className="text-xs text-slate-400 block uppercase font-mono tracking-widest">Por Qué es Explorativo</span>
                <span className="text-sm text-slate-200">No es lineal porque el espacio carece de un único camino lógico. Las puertas reincidentes y las escaleras sin retorno obligan a la observación atenta de señales en el entorno o flujos de aire virtuales para avanzar.</span>
              </div>

              <div className="border-l-2 border-cyan-500 pl-3">
                <span className="text-xs text-slate-400 block uppercase font-mono tracking-widest">Inquietante sin Entidades</span>
                <span className="text-sm text-slate-200">La tensión proviene del silencio que se siente "demasiado ruidoso" (con zumbidos de baja frecuencia) y de los cambios sutiles que ocurren cuando el jugador vuelve la espalda: luces apagadas en pasillos previamente iluminados.</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/30 p-4 rounded border border-slate-800 text-xs font-mono text-slate-400 mt-4">
            <span className="text-cyan-400 font-bold block mb-1">🔍 Nota sobre el Diseño Base:</span>
            "El jugador pasará el 90% del tiempo analizando la geometría de los espacios para encontrar rutas transitables. La falta de monstruos por ahora agudiza sus otros sentidos corporales."
          </div>
        </div>

        {/* Viewport Configurator & Interactive Camera Simulator */}
        <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2 font-mono mb-2">
              <Camera className="h-5 w-5 text-cyan-400" /> Simulador de Cámara (Cámara Técnica)
            </h3>
            <p className="text-xs text-slate-400 mb-4 font-mono">
              Tweak & visualiza nuestra cámara física principal. El juego requiere renderizado fotorrealista de lente con distorsión barril simulada.
            </p>

            <div className="flex gap-4 mb-4">
              <button
                onClick={() => setCameraMode('vhs')}
                className={`flex-1 py-2 px-3 text-xs font-mono font-medium rounded border transition ${
                  cameraMode === 'vhs'
                    ? 'border-cyan-500/50 bg-cyan-950/40 text-cyan-400 shadow-lg shadow-cyan-950/20'
                    : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                📹 Grabación VHS VHS-98
              </button>
              <button
                onClick={() => setCameraMode('realistic')}
                className={`flex-1 py-2 px-3 text-xs font-mono font-medium rounded border transition ${
                  cameraMode === 'realistic'
                    ? 'border-cyan-500/50 bg-cyan-950/40 text-cyan-400 shadow-lg shadow-cyan-950/20'
                    : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                🔬 Ojo Humano Fotorrealista
              </button>
            </div>

            {/* Simulated Viewport */}
            <div className="relative h-48 bg-black rounded border border-slate-900 overflow-hidden flex flex-col items-center justify-center">
              {/* Camera indicators */}
              <div className="absolute top-2 left-2 flex items-center gap-1.5 md:gap-3 text-[10px] font-mono text-red-500">
                <span className="h-2.5 w-2.5 bg-red-600 rounded-full animate-pulse inline-block"></span>
                <span>REC</span>
                <span className="text-slate-400/80">00:00:24</span>
              </div>
              <div className="absolute top-2 right-2 text-[10px] font-mono text-slate-400 uppercase">
                {cameraMode === 'vhs' ? 'Mode: VHS-Tape' : 'Mode: Cinematic'}
              </div>

              {/* Graphical representation based on params */}
              <div
                className="w-full h-full flex flex-col items-center justify-center relative p-6 bg-slate-900"
                style={{
                  filter: cameraMode === 'vhs' 
                    ? `contrast(1.2) brightness(${exposure}) saturate(0.8) sepia(0.08)` 
                    : `contrast(1.0) brightness(${exposure}) saturate(1.0)`
                }}
              >
                {/* The visual composition of hallway */}
                <div className="absolute inset-0 bg-radial-gradient from-transparent to-black/80 pointer-events-none"></div>
                <div className="w-16 h-2 bg-yellow-400/20 blur-[1px] absolute top-8 shadow-md"></div>
                
                {/* 3D Wireframe perspective simulator with simple css */}
                <div className="w-full h-full flex items-center justify-center opacity-70">
                  <div className="relative w-full h-24 border border-slate-700/60 rounded">
                    {/* Perspective Line Converging To Center */}
                    <svg className="absolute inset-0 w-full h-full text-slate-500/30" xmlns="http://www.w3.org/2000/svg">
                      <line x1="0" y1="0" x2="100%" y2="100%" stroke="currentColor" strokeWidth="1" strokeDasharray="3,3" />
                      <line x1="100%" y1="0" x2="0" y2="100%" stroke="currentColor" strokeWidth="1" strokeDasharray="3,3" />
                      <line x1="0" y1="50%" x2="100%" y2="50%" stroke="currentColor" strokeWidth="0.5" />
                    </svg>
                    
                    {/* Retro Camera HUD Layer if VHS */}
                    {cameraMode === 'vhs' && (
                      <div className="absolute inset-0 border-[0.5px] border-cyan-500/20 pointer-events-none flex items-center justify-center">
                        <span className="absolute bottom-2 left-2 text-[8px] text-green-400 font-mono">TAPE PLAY v1.02</span>
                        <div className="absolute bottom-2 right-2 text-[8px] text-green-400 font-mono tracking-widest">SP [02:34:52]</div>
                        <div className="w-full h-px bg-white/20 absolute animate-[bounce_8s_infinite] top-1/2 opacity-30 shadow-sm"></div>
                      </div>
                    )}
                    
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[10px] text-slate-500 font-mono select-none">
                        SIMULACIÓN PERSPECTIVA: CÓRNER CORREDOR {fov}° FOV
                      </span>
                      <span className="text-[8px] text-zinc-600 font-mono">
                        MODULAR GRID INTERLOCK (XYZ-COORDINATES METADATA)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Ambient Fog rendering simulation */}
                <div className="absolute bottom-0 w-full h-12 bg-gradient-to-t from-slate-950/80 to-transparent pointer-events-none"></div>
              </div>

              {/* Glitch Overlay if VHS */}
              {cameraMode === 'vhs' && (
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/5 to-transparent animate-[scroll_4s_infinite] pointer-events-none select-none"></div>
              )}
            </div>

            {/* Interactive Sliders */}
            <div className="grid grid-cols-2 gap-4 mt-4 text-xs font-mono text-slate-300">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span>Campo de Visión (FOV)</span>
                  <span className="text-cyan-400">{fov}°</span>
                </div>
                <input
                  type="range"
                  min="60"
                  max="110"
                  value={fov}
                  onChange={(e) => setFov(Number(e.target.value))}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span>Exposición Cámara</span>
                  <span className="text-cyan-400">{exposure.toFixed(2)} EV</span>
                </div>
                <input
                  type="range"
                  min="0.30"
                  max="1.50"
                  step="0.05"
                  value={exposure}
                  onChange={(e) => setExposure(Number(e.target.value))}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>
            </div>
          </div>

          <div className="text-[11px] font-mono text-slate-500 border-t border-slate-900 pt-3 flex items-center justify-between">
            <span>Configuración: FPS Locked (30hz Film Filter)</span>
            <span>Estilo: Lente Anamórfico 35mm</span>
          </div>
        </div>
      </div>
    </div>
  );
}
