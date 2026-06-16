import React, { useState } from 'react';
import { DesignPillar } from '../types';
import { Layers, Volume2, ShieldAlert, Compass, Eye, Heart, EyeOff, Radio } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function PilaresDiseno() {
  const [activePillar, setActivePillar] = useState<number>(0);

  const pillars: DesignPillar[] = [
    {
      title: "Coherencia Arquitectónica Deprimente",
      tag: "Arquitectura & Credibilidad",
      icon: "Layers",
      description: "Los espacios se esculpen respetando reglas arquitectónicas reales de finales del siglo XX. Oficinas del Estado, conductos del aire, sótanos con instalaciones eléctricas plausibles. No es fantasioso; la anomalía reside en que la escala no sirve a ningún propósito humano y está totalmente desierta.",
      gameplay: "El jugador utiliza la topografía (como techos de panel falso, tuberías de drenaje o pilares maestros de carga) para descifrar dónde hay salidas lógicas.",
      art: "Uso estricto de materiales industriales genuinos: hormigón cepillado, papel tapiz liso de fibra de vidrio manchado de humedad, falsos techos acústicos rotos y cableado desnudo expuesto.",
      narrative: "El espacio se comporta como una estructura corporativa obsoleta 'olvidada por el tiempo'. Da la sensación de haber sido abandonado apresuradamente a mitad de una auditoría secreta.",
      playerExperience: "Melancolía, familiaridad retorcida. Sentimiento de intrusión en un mausoleo de cemento que respira."
    },
    {
      title: "Dominio de la Hipervigilancia Acústica",
      tag: "Audio Dinámico",
      icon: "Volume2",
      description: "El sonido es el gameplay. La acústica de cada sala se asocia con el volumen de reverberación físico. Los pasos del jugador cambian drásticamente al pisar moqueta mojada, hormigón rugoso o planchas de metal galvanizado.",
      gameplay: "El eco generado por las zapatillas del jugador revela la amplitud de la sala adyacente. Los ruidos de la ventilación son pistas de atajos o posibles zonas transitables.",
      art: "Dirección de arte enfocada a la acústica analógica: materiales duros que producen rebote seco de luz y sonido. La iluminación parpadea sincronizada con pequeños picos de frecuencia eléctrica en el audio analógico local.",
      narrative: "El espacio emite zumbidos característicos que forman el 'latido del sistema'. Se insinúa una maquinaria masiva que corre bajo los suelos pero que nunca logramos ver.",
      playerExperience: "Pánico auditivo. El jugador se obliga a detenerse por completo para escuchar de dónde proviene el sutil silbido de viento frío."
    },
    {
      title: "Falta de HUD y Orientación Orgánica",
      tag: "UI / Inmersión Fisiológica",
      icon: "Compass",
      description: "Absoluto rechazo de elementos flotantes en pantalla. No hay barra de salud, no hay brújula omnisciente, no hay minimapa flotante, no hay notificaciones de misión. Toda la telemetría del jugador es natural: respiración acelerada, zapatillas gastadas ruidosas, mareo visual o fallos estáticos en su visor.",
      gameplay: "Obliga al jugador a cartografiar mentalmente (o dibujando en papel real) la distribución espacial. La orientación depende de señales físicas fijas (muescas en los marcos, números de habitación).",
      art: "Los objetos interactivos emiten destellos sutiles basados en polvo de aire en suspensión o tubos de luz directos, nunca marcadores 3D flotantes.",
      narrative: "Refuerza la hostilidad e indiferencia del mundo hacia el jugador. No hay sistema que ayude a tu rescate; estás completamente desvinculado de ayudas.",
      playerExperience: "Vulnerabilidad cruda. El jugador pasa de correr locamente a caminar con cautela, buscando desesperadamente marcas en las paredes."
    },
    {
      title: "Tensión por Vacío Absoluto",
      tag: "Psicología del Terror",
      icon: "ShieldAlert",
      description: "Anomalía estética sin jumpscares. El miedo nace del vacío infinito y de constatar que hay algo ligeramente 'descolocado' en los patrones geométricos. No hay criaturas saltando a tu cara; la expectación de un encuentro que nunca ocurre crea un estado de colapso psicológico gradual.",
      gameplay: "El juego juega con la paranoia. Un pasillo largo simula ruidos distantes pero lógicamente consistentes, variando según la dirección del viento climatológico interno.",
      art: "Simetría perfecta que se rompe de forma sutil: un azulejo faltante en el medio, un interruptor torcido, o una luz fluorescente solitaria colgada boca abajo del techo.",
      narrative: "La historia insinúa un colapso dimensional. El lugar no está habitado por entes, el lugar EN SÍ MISMO es una entidad que asila a quienes entran erróneamente.",
      playerExperience: "Disonancia cognitiva y miedo existencial sostenido. El ansia de encontrar por fin a alguien para romper el silencio ensordecedor."
    },
    {
      title: "Legibilidad Física del Entorno",
      tag: "Semiótica Ambiental",
      icon: "Eye",
      description: "El espacio físico habla. Las luces de salida colgadas sobre dinteles indican zonas de transición estructural. Los cables que discurren por el suelo apuntan a generadores primarios. El moho y las filtraciones indican salidas de fluidos o proximidades con conductos del exterior.",
      gameplay: "La resolución de rutas se basa puramente en la lógica espacial analógica. Seguir el mapa de instalación de tuberías para no perderse en bucles.",
      art: "Cada textura de la pared cuenta una historia de acumulación técnica: polvo en las esquinas superiores de los fluorescentes, corrosión salina en los techos, óxido en las bases metálicas de mamparas.",
      narrative: "El mundo fue construido por ingenieros anónimos hace décadas antes del colapso que lo dejó vacío de vida pero de pie.",
      playerExperience: "Sensación de estar ante un rompecabezas físico real tridimensional que funciona bajo leyes físicas frías y mecánicas."
    },
    {
      title: "Arquitectura de Celdas Modulares",
      tag: "Diseño e Ingeniería de Sistemas",
      icon: "Radio",
      description: "Los niveles están compuestos arquitectónicamente por bloques lógicos y puertos de anclaje fijos. Aunque el mapa actual está diseñado a mano para consistencia atmosférica inicial, se respeta rígidamente una métrica cuadriculada estándar (Modular Matrix Layout).",
      gameplay: "Consistencia de escala: el jugador siempre reconoce anchos de pared de 4 metros, puertas de 2.2 metros, facilitando el reconocimiento y el aprendizaje espacial.",
      art: "Los assets artísticos se dividen limpiamente en piezas encajables de alto nivel (Paredes, Esquinas, Techos enrejados, Columnas conductoras) para control fotométrico de oclusión de luces.",
      narrative: "Simboliza la fría repetición industrial y los procesos repetitivos de clonación burocrática del siglo anterior.",
      playerExperience: "Permite una coherencia espacial absoluta. La modularidad genera la sensación opresiva de estar atrapado en una cuadrícula infinita de dimensiones calculadas."
    }
  ];

  const getIconComponent = (iconName: string) => {
    switch (iconName) {
      case 'Layers': return <Layers className="h-5 w-5 text-cyan-400" />;
      case 'Volume2': return <Volume2 className="h-5 w-5 text-emerald-400" />;
      case 'Compass': return <Compass className="h-5 w-5 text-amber-400" />;
      case 'ShieldAlert': return <ShieldAlert className="h-5 w-5 text-red-400" />;
      case 'Eye': return <Eye className="h-5 w-5 text-blue-400" />;
      case 'Radio': return <Radio className="h-5 w-5 text-purple-400" />;
      default: return <Layers className="h-5 w-5 text-cyan-400" />;
    }
  };

  return (
    <div className="space-y-6" id="design-pillars-module">
      <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg backdrop-blur" id="pillars-intro">
        <h2 className="text-xl font-mono text-cyan-400 font-semibold tracking-wider flex items-center gap-2 mb-2">
          <Layers className="h-5 w-5 text-cyan-400" /> 2. PILARES FUNDAMENTALES DEL DISEÑO (CORE PILLARS)
        </h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          Nuestros 6 pilares de desarrollo aseguran la cohesión interna entre arte, diseño técnico y mecánicas narrativas. Cada pilar actúa como una ley inquebrantable para descartar mecánicas de relleno u ocurrencias artísticas absurdas.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="pillars-tabs-container">
        {/* Left Side Navigation Cards */}
        <div className="md:col-span-1 space-y-2.5 flex flex-col justify-start" id="pillars-list">
          {pillars.map((pillar, idx) => (
            <button
              key={idx}
              onClick={() => setActivePillar(idx)}
              className={`w-full text-left p-4 rounded-lg border transition duration-200 flex items-center gap-3 relative overflow-hidden ${
                activePillar === idx
                  ? 'border-cyan-500/80 bg-slate-900/60 text-cyan-400 shadow-lg shadow-cyan-950/20'
                  : 'border-slate-850 bg-slate-950/40 text-slate-400 hover:bg-slate-900/30 hover:text-slate-200'
              }`}
            >
              {activePillar === idx && (
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-cyan-400 animate-[pulse_2s_infinite]"></div>
              )}
              <div className="p-1.5 bg-slate-950/70 border border-slate-800 rounded">
                {getIconComponent(pillar.icon)}
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-slate-500 font-mono tracking-wider">{pillar.tag}</span>
                <span className="text-sm font-semibold tracking-tight">{pillar.title}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Right Side Info Visualizer Panel */}
        <div className="md:col-span-2 border border-slate-800 bg-slate-950/60 rounded-lg p-6 flex flex-col justify-between" id="pillar-viewer">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePillar}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div>
                  <span className="text-xs bg-slate-900 text-cyan-400 border border-slate-800 px-2 py-0.5 rounded font-mono uppercase tracking-widest block w-fit mb-1">
                    {pillars[activePillar].tag}
                  </span>
                  <h3 className="text-xl font-bold font-mono text-slate-200 uppercase tracking-tight">
                    {pillars[activePillar].title}
                  </h3>
                </div>
                <div className="p-3 bg-slate-900/40 rounded-full border border-slate-800 shadow-inner">
                  {getIconComponent(pillars[activePillar].icon)}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <span className="text-xs text-cyan-500 font-mono font-semibold uppercase tracking-wider block">Definición de Preproducción</span>
                <p className="text-sm text-slate-300 leading-relaxed bg-slate-900/20 p-3.5 border border-slate-900 rounded">
                  {pillars[activePillar].description}
                </p>
              </div>

              {/* Matrix Impacts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                <div className="border border-slate-900 bg-slate-950/40 p-3 rounded space-y-1">
                  <span className="text-xs text-emerald-400 font-mono font-bold block">🎯 Impacto en Gameplay</span>
                  <span className="text-xs text-slate-400 block leading-relaxed">{pillars[activePillar].gameplay}</span>
                </div>

                <div className="border border-slate-900 bg-slate-950/40 p-3 rounded space-y-1">
                  <span className="text-xs text-amber-400 font-mono font-bold block">🎨 Impacto en Dirección Artística</span>
                  <span className="text-xs text-slate-400 block leading-relaxed">{pillars[activePillar].art}</span>
                </div>

                <div className="border border-slate-900 bg-slate-950/40 p-3 rounded space-y-1 col-span-1 md:col-span-2 lg:col-span-1">
                  <span className="text-xs text-blue-400 font-mono font-bold block">📜 Impacto Narrativo</span>
                  <span className="text-xs text-slate-400 block leading-relaxed">{pillars[activePillar].narrative}</span>
                </div>

                <div className="border border-slate-900 bg-slate-950/40 p-3 rounded space-y-1 col-span-1 md:col-span-2 lg:col-span-1">
                  <span className="text-xs text-red-400 font-mono font-bold block">🧠 Experiencia del Jugador</span>
                  <span className="text-xs text-slate-400 block leading-relaxed">{pillars[activePillar].playerExperience}</span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          <footer className="mt-6 border-t border-slate-950 pt-3 text-[11px] font-mono text-slate-500 flex justify-between items-center bg-slate-950/25 p-2 rounded">
            <span>Directiva Pilares v1.2</span>
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 inline-block"></span> 
              Conforme con las restricciones del proyecto
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
}
