import React, { useState } from 'react';
import { Compass, Eye, ShieldAlert, ArrowUp, ArrowLeft, ArrowRight, CornerDownRight, Footprints, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function ExplorationSystem() {
  const [steps, setSteps] = useState<number>(0);
  const [currentLocation, setCurrentLocation] = useState<string>("Corredor Técnico Sección B");
  const [compassDecline, setCompassDecline] = useState<string>("Estable (042°N)");
  const [isGlitching, setIsGlitching] = useState<boolean>(false);
  const [environmentLogs, setEnvironmentLogs] = useState<string[]>([
    "Sigues el conducto de cobre maestro.",
    "El aire se siente excepcionalmente seco y frío."
  ]);

  // Handle a step forward inside the exploration simulation
  const handleWalkForward = () => {
    setSteps(pre => pre + 1);
    const mathEvent = Math.random() * 100;

    let destination = currentLocation;
    let compass = "Estable (042°N)";
    let evLog = "";
    let glitch = false;

    if (mathEvent < 25) {
      destination = "Subnodo de Centralita Eléctrica B-14";
      compass = "Flicker (Declinando a 220°S)";
      evLog = "Ves una flecha rayada toscamente en la pintura de la pared izquierda.";
    } else if (mathEvent < 50) {
      destination = "Hueco de Escalera Mecánica Sin Energía";
      compass = "GIRO DINÁMICO (Anomalía Magnética)";
      evLog = "El zumbido fluorescentes cesa. El eco de tus zapatillas resuena doble.";
      glitch = true;
    } else if (mathEvent < 75) {
      destination = "Sala de Archivo Clínico Secundario";
      compass = "PERDIDO (Frecuencia Nula)";
      evLog = "Encuentras una cinta magnética para registradora colgada en un picaporte.";
    } else {
      destination = "Pasillo Ciego de Tuberías Oxidantes";
      compass = "Estable (042°N)";
      evLog = "Un goteo persistente crea un charco de líquido denso y alcalino.";
    }

    setIsGlitching(glitch);
    setCurrentLocation(destination);
    setCompassDecline(compass);
    setEnvironmentLogs(pre => [evLog, ...pre].slice(0, 4));
  };

  const handleTurnLeft = () => {
    setSteps(pre => pre + 1);
    setCurrentLocation("Pasillo de Muro Falso Ciego");
    setCompassDecline("Flicker (90°W)");
    setEnvironmentLogs(pre => [
      "Giras a la izquierda. La simetría del pasillo es exactamente igual a la de origen.",
       ...pre
    ].slice(0, 4));
  };

  const handleInspect = () => {
    setEnvironmentLogs(pre => [
      `[ANÁLISIS DE ENTORNO] Inspeccionas un disyuntor térmico modelo 'Eaton-Delta98'. Carece de fusibles.`,
      `[PISTA AMBIENTAL] Notas pequeñas muescas en la moldura del marco que sugieren paso mecánico previo.`,
       ...pre
    ].slice(0, 4));
  };

  return (
    <div className="space-y-6" id="exploration-system-module">
      <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg backdrop-blur" id="exp-intro">
        <h2 className="text-xl font-mono text-cyan-400 font-semibold tracking-wider flex items-center gap-2 mb-2">
          <Footprints className="h-5 w-5 text-cyan-400" /> 7. SISTEMA DE EXPLORACIÓN HIPER-INMERSIVA Y ORIENTACIÓN TÁCTIL
        </h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          Nuestra exploración no se basa en velocidad, sino en el <strong className="text-slate-200">mantenimiento tensional y la observación microscópica</strong>. El jugador no es guiado por un mapa, sino por señales físicas fidedignas (marcas de fluidos, conductos termoeléctricos, fallos acústicos). Prueba el simulador de ruta abajo.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="exploration-panel-grid">
        {/* Walk controllers panel */}
        <div className="lg:col-span-5 border border-slate-800 bg-slate-950/60 p-5 rounded-lg flex flex-col justify-between space-y-4" id="navigation-controls">
          <div className="space-y-4">
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 border-b border-slate-950 pb-2 flex items-center gap-1">
              <Compass className="h-4 w-4 text-cyan-400" /> Control del Inspector Técnico
            </h3>

            {/* Stepper controls */}
            <div className="grid grid-cols-3 gap-2" id="direction-arrows">
              <button
                onClick={handleTurnLeft}
                className="bg-slate-900 hover:bg-slate-850 text-slate-300 font-mono text-xs py-3 px-2 rounded border border-slate-800 flex flex-col items-center gap-1 cursor-pointer transition active:scale-95"
              >
                <ArrowLeft className="h-4 w-4 text-cyan-400" />
                <span>Girar Izq</span>
              </button>
              
              <button
                onClick={handleWalkForward}
                className="bg-cyan-950/40 hover:bg-cyan-900/30 text-cyan-400 font-mono text-xs py-3 px-2 rounded border border-cyan-800 flex flex-col items-center gap-1 cursor-pointer transition active:scale-95"
              >
                <ArrowUp className="h-4 w-4 text-cyan-400 animate-bounce" />
                <span>Avanzar</span>
              </button>

              <button
                onClick={handleInspect}
                className="bg-slate-900 hover:bg-slate-850 text-slate-300 font-mono text-xs py-3 px-2 rounded border border-slate-800 flex flex-col items-center gap-1 cursor-pointer transition active:scale-95"
              >
                <Eye className="h-4 w-4 text-cyan-400" />
                <span>Analizar</span>
              </button>
            </div>

            {/* Simulated HUD elements right in hands */}
            <div className="bg-black/40 border border-slate-900 p-3.5 rounded space-y-3" id="hud-hands-simulator">
              <span className="text-[10px] font-mono text-slate-500 block uppercase border-b border-slate-950 pb-1">
                Dispositivos en Mano (Analógicos)
              </span>

              {/* Compass display with glitch animations */}
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Compass className={`h-4 w-4 text-cyan-450 ${isGlitching ? 'animate-spin text-red-400' : ''}`} /> Brújula Magnética:
                </span>
                <span className={`font-bold uppercase ${isGlitching ? 'text-red-500 animate-pulse' : 'text-slate-200'}`}>
                  {compassDecline}
                </span>
              </div>

              {/* Noise exposure */}
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400 flex items-center gap-1.5 font-mono">
                  🦶 Distancia Recorrida:
                </span>
                <span className="text-cyan-400 font-bold">
                  {steps * 4} metros ({steps} pasos)
                </span>
              </div>
            </div>
          </div>

          <div className="text-[11px] font-mono text-slate-400 leading-relaxed bg-slate-950 p-3 rounded border border-slate-900">
            <span className="text-emerald-400 font-bold block mb-0.5">📌 Claves de Orientación Táctica:</span>
            "El jugador utiliza rutas alternativas conectadas por huecos en techos flotantes. Al carecer de enemigos inmediatos, el riesgo reside en quedar atrapado en bucles espaciales de pasillos idénticos sin saber volver."
          </div>
        </div>

        {/* Real-time Environmental readout */}
        <div className="lg:col-span-7 border border-slate-800 bg-slate-950/60 p-5 rounded-lg flex flex-col justify-between" id="exploration-status">
          <div className="space-y-4">
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 border-b border-slate-950 pb-2 flex items-center gap-1.5">
              <CornerDownRight className="h-4 w-4 text-cyan-400" /> Estado Sensor de Entorno (Sensor Logs)
            </h3>

            {/* Location display card */}
            <div className="bg-slate-950/90 border border-slate-900 p-4 rounded-lg flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-mono text-cyan-500 uppercase tracking-widest">Inspector Localización</span>
                <h4 className="text-lg font-bold font-mono text-slate-200 uppercase mt-0.5 tracking-tight">
                  {currentLocation}
                </h4>
              </div>
              
              <div className="mt-3 flex items-center gap-2 text-xs font-mono text-slate-400 bg-slate-900/40 p-2 rounded border border-slate-950">
                <AlertCircle className="h-4 w-4 text-cyan-400 flex-shrink-0" />
                <span>Sensación Termoclimática: <strong className="text-cyan-300">14.2°C (Vuelo Térmico Estable)</strong></span>
              </div>
            </div>

            {/* Readout log list */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono text-slate-500 block uppercase">Registro De Lectura de Entorno:</span>
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                <AnimatePresence>
                  {environmentLogs.map((log, idx) => (
                    <motion.div
                      key={`${idx}-${log.substring(0, 10)}`}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="text-xs bg-slate-900/20 py-2.5 px-3 border border-slate-900 rounded-md font-mono text-slate-305 flex items-start gap-2"
                    >
                      <span className="text-cyan-500 select-none font-bold">»</span>
                      <span>{log}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>

          <div className="text-[10px] font-mono text-slate-500 flex justify-between items-center border-t border-slate-900 pt-3 mt-4">
            <span>Interacción: Cerraduras manuales y muelle mecánico</span>
            <span>Sensor: Biométrico Anclado a Visor Técnico v1.01</span>
          </div>
        </div>
      </div>
    </div>
  );
}
