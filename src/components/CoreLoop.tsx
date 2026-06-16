import React, { useState } from 'react';
import { Play, ArrowRight, Eye, Battery, Volume2, ShieldAlert, HeartPulse, RefreshCw, LogIn } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LoopStage {
  title: string;
  subtitle: string;
  description: string;
  action: string;
  risk: string;
  tensionImpact: number;
  audioSignature: string;
  uiStateOutput: string;
}

export default function CoreLoop() {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [tension, setTension] = useState<number>(15);
  const [battery, setBattery] = useState<number>(100);
  const [heartRate, setHeartRate] = useState<number>(65);
  const [simulationLog, setSimulationLog] = useState<string[]>([
    "Inicializando telemetría biológica...",
    "Localización: Subnivel Técnico - Estación Postal No. 4."
  ]);

  const stages: LoopStage[] = [
    {
      title: "1. Inicialización & Entrada",
      subtitle: "La caída de fase corporal hacia el Umbral",
      description: "El jugador aparece súbitamente en un rincón. Un pasillo austero sin salida trasera. Solo tiene un busca o visor analógico obsoleto con estática, unas zapatillas deportivas gastadas y una linterna de manivela gastada sin pilas externas.",
      action: "Explorar la geometría del punto de origen. Buscar interruptores de pared físicos o cableado tendido en el suelo para definir conductos sanos.",
      risk: "Aparición de desorientación inmediata o claustrofobia inducida por el silencio total (que activa el acúfeno del jugador).",
      tensionImpact: 10,
      audioSignature: "Pase de silencio, pasos amortiguados en moqueta vieja.",
      uiStateOutput: "BATTERY: 100% | AMBIENT: 32dB (CRÍTICO) | PULSO: 62 bpm"
    },
    {
      title: "2. Exploración Tácita",
      subtitle: "Escaneo geométrico e identificación acústica",
      description: "El jugador camina silenciosamente para amortiguar sus pasos. Debe leer las señales físicas: el parpadeo de las bombillas de descarga de gas, marcas de agua húmeda en yeso o números en marcos metálicos de mamparas.",
      action: "Interactuar manualmente con puertas de seguridad giratorias, rejas de ventilador y conductos en busqueda de un cambio de densidad de aire.",
      risk: "Perder la noción del origen. Coger una escalera equivoca y descubrir que la puerta de entrada inicial ya no conecta del mismo modo (disonancia geométrica).",
      tensionImpact: 25,
      audioSignature: "Zumbido monótono de balastros fluorescentes 110hz.",
      uiStateOutput: "BATTERY: 88% | AMBIENT: 45dB | PULSO: 72 bpm"
    },
    {
      title: "3. Mapeo Mental & Desorientación",
      subtitle: "Descubrimiento de la no-linealidad espacial",
      description: "El jugador descubre un pasillo curvo o ramificado en bento que desafía la geometría tridimensional realista. Abre puertas en busca de tuberías maestras ('Las venas conductoras') para usarlas como guía de orientación física analógica.",
      action: "Fijar señales táctiles: apagar o encender selectivamente luces para marcar zonas ya caminadas o dejar objetos inútiles en las esquinas.",
      risk: "Quedarse a oscuras. La linterna de manivela exige accionarse mecánicamente de forma constante, generando un ruido chirriante peligroso que altera el silencio.",
      tensionImpact: 45,
      audioSignature: "Eco de pisadas reincidentes lejanas (¿el propio jugador?).",
      uiStateOutput: "BATTERY: 52% | AMBIENT: 50dB (RESONANTE) | PULSO: 94 bpm"
    },
    {
      title: "4. Detección de Anomalía de Vacío",
      subtitle: "El pico de tensión psicológica extrema",
      description: "El juego altera un elemento ambiental sutilmente: un objeto previamente observado ya no está, una bombilla parpadeante se apaga de golpe al cruzarla, o el zumbido de la ventilación se detiene abruptamente en seco, dejando el sonido absoluto del corazón palpitando.",
      action: "Control de respiración (botón específico para contener la respiración manual) para calibrar el visor amortiguador y descartar alucinaciones estáticas.",
      risk: "Hiperventilación del personaje que bloquea su rango visual secundario y agota rápidamente su resistencia física para correr si es necesario.",
      tensionImpact: 75,
      audioSignature: "Silencio absoluto de frecuencia de banda. Latido auditivo rítmico.",
      uiStateOutput: "BATTERY: 40% (BAJA) | AMBIENT: 12dB | PULSO: 128 bpm"
    },
    {
      title: "5. Alineación de Conexión & Progreso",
      subtitle: "Búsqueda activa de válvulas electromagnéticas",
      description: "Para progresar a subzonas, el jugador debe enrutar la electricidad física a través de paneles de disyuntores mecánicos de los 90. Esto activa montacargas, pesadas persianas metálicas blindadas o bombas hidráulicas que vacían depósitos inundados de drenaje.",
      action: "Manipulación de palancas, fusibles térmicos y balanceo de carga en transformadores ruidosos.",
      risk: "El ruido ensordecedor del transformador iniciado oculta cualquier otra vibración del suelo durante 30 segundos críticos de reinicio.",
      tensionImpact: 55,
      audioSignature: "Estallido de arco voltaico, arranque de motor síncrono.",
      uiStateOutput: "BATTERY: 15% (RESERVA) | AMBIENT: 78dB | PULSO: 110 bpm"
    },
    {
      title: "6. Retorno Estructurado / Subida de Fase",
      subtitle: "El escape a la siguiente zona de control",
      description: "El jugador alcanza una zona franca técnica antes del siguiente cuadrante de profundidad del espacio liminal. Un montacargas o escotilla de mantenimiento con cierre estanco. El aire cambia, un extractor gigante expulsa polvo frío hacia el exterior húmedo.",
      action: "Sellar la puerta detrás de sí para evitar reflujos de presión y reposar para restaurar fuerza respiratoria.",
      risk: "La escotilla de salida requiere tiempo físico de despresurización de la esclusa hidráulica antes de abrirse completamente.",
      tensionImpact: 20,
      audioSignature: "Chorro de aire despresurizado a alta presión, silbato hidráulico.",
      uiStateOutput: "SISTEMA SEGURO | RESISTENCIA RESTABLECIDA | PULSO: 70 bpm"
    }
  ];

  const handleNextStep = () => {
    const nextIdx = (currentStep + 1) % stages.length;
    setCurrentStep(nextIdx);

    const stepInfo = stages[nextIdx];
    setTension(stepInfo.tensionImpact);
    setBattery(Math.max(10, Math.floor(battery - (Math.random() * 12 + 4))));
    setHeartRate(60 + Math.floor(stepInfo.tensionImpact * 0.95));

    const newLogs = [
      ...simulationLog,
      `[ACCION] Transición a: ${stepInfo.title}`,
      `[TELEMETRÍA] ${stepInfo.uiStateOutput}`,
    ].slice(-6); // Keep last 6
    setSimulationLog(newLogs);
  };

  const handleResetSim = () => {
    setCurrentStep(0);
    setTension(15);
    setBattery(100);
    setHeartRate(65);
    setSimulationLog([
      "Bucle de Simulación de Gameplay Reestablecido.",
      "Localización: Subnivel Técnico - Estación Postal No. 4."
    ]);
  };

  return (
    <div className="space-y-6" id="core-loop-module">
      <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg backdrop-blur" id="loop-intro">
        <h2 className="text-xl font-mono text-cyan-400 font-semibold tracking-wider flex items-center gap-2 mb-2">
          <RefreshCw className="h-5 w-5 text-cyan-400" /> 3. BUCEAR EN EL LOOP PRINCIPAL DE EXPERIENCIA
        </h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          Diseñamos la tensión psicológica sin enemigos apoyándonos en una <strong className="text-slate-200">mecánica cíclica de desorientación, monitoreo táctil y alineación de sistemas físicos</strong>. Es un loop lento, tenso y observacional. Utiliza el simulador de abajo para probar el flujo de preproducción.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="simulator-grid">
        {/* Left Side: Simulation Gauges HUD */}
        <div className="lg:col-span-4 border border-slate-800 bg-slate-950/60 p-5 rounded-lg flex flex-col justify-between space-y-6" id="simulation-hud">
          <div className="space-y-5">
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 border-b border-slate-950 pb-2">
              Telemetría del Jugador (In-Engine Simulation)
            </h3>

            {/* Gauges */}
            <div className="space-y-4">
              {/* Tension gauge */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-red-400 flex items-center gap-1">
                    <ShieldAlert className="h-3.5 w-3.5" /> MEDIDOR DE TENSIÓN
                  </span>
                  <span className="font-bold text-red-400">{tension}%</span>
                </div>
                <div className="h-2 bg-slate-950 rounded overflow-hidden p-[1px] border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-orange-650 to-red-500 rounded transition-all duration-300"
                    style={{ width: `${tension}%` }}
                  ></div>
                </div>
              </div>

              {/* Heart rate gauge */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-pink-400 flex items-center gap-1">
                    <HeartPulse className="h-3.5 w-3.5" /> PULSOMÉTRO BIOLÓGICO
                  </span>
                  <span className="font-bold text-pink-400 animate-pulse">{heartRate} bpm</span>
                </div>
                <div className="h-2 bg-slate-950 rounded overflow-hidden p-[1px] border border-slate-800">
                  <div
                    className="h-full bg-pink-500 rounded transition-all duration-1000"
                    style={{ width: `${Math.min(100, (heartRate / 160) * 100)}%` }}
                  ></div>
                </div>
              </div>

              {/* Flashlight battery */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-yellow-400 flex items-center gap-1">
                    <Battery className="h-3.5 w-3.5" /> BATERÍA DE LINTERNA DE BOBINA
                  </span>
                  <span className="font-bold text-yellow-500">{battery}%</span>
                </div>
                <div className="h-2 bg-slate-950 rounded overflow-hidden p-[1px] border border-slate-800">
                  <div
                    className="h-full bg-yellow-500 rounded transition-all duration-300"
                    style={{ width: `${battery}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* Live Action Logs Output */}
          <div className="space-y-2">
            <span className="text-[10px] text-slate-500 font-mono block uppercase">Terminal de Ingeniería / Logs de Eventos:</span>
            <div className="bg-slate-950 border border-slate-900 p-3 rounded font-mono text-[10px] text-zinc-400 h-32 overflow-y-auto space-y-1 shadow-inner">
              {simulationLog.map((log, index) => (
                <div key={index} className="truncate">
                  <span className="text-cyan-500">{`>`}</span> {log}
                </div>
              ))}
            </div>
          </div>

          {/* Trigger next state */}
          <div className="flex gap-2">
            <button
              onClick={handleNextStep}
              className="flex-1 bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-800 text-cyan-400 font-mono text-xs py-2.5 px-3 rounded flex items-center justify-center gap-2 transition font-medium"
            >
              <LogIn className="h-4 w-4" /> Avanzar Fase Loop
            </button>
            <button
              onClick={handleResetSim}
              className="p-2.5 bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800 rounded transition"
              title="Reiniciar Simulación"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right Side: Active Loop Stage Visualizer */}
        <div className="lg:col-span-8 border border-slate-800 bg-slate-950/60 p-6 rounded-lg flex flex-col justify-between" id="simulation-viewer">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between border-b border-b-slate-900 pb-3">
                <div>
                  <h4 className="text-xl font-bold font-mono text-cyan-400 uppercase tracking-tight">
                    {stages[currentStep].title}
                  </h4>
                  <p className="text-xs text-slate-500 font-mono italic mt-0.5">
                    {stages[currentStep].subtitle}
                  </p>
                </div>
                <span className="text-xs font-mono bg-cyan-950/40 text-cyan-400 px-2.5 py-1 rounded border border-cyan-850">
                  Paso {currentStep + 1} de {stages.length}
                </span>
              </div>

              {/* Step Description */}
              <div className="space-y-1">
                <span className="text-xs text-slate-400 font-mono block">¿En qué consiste esta fase?</span>
                <p className="text-sm text-slate-300 leading-relaxed bg-slate-900/10 p-3 rounded border border-slate-900">
                  {stages[currentStep].description}
                </p>
              </div>

              {/* Actions & Risks detailed grids */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-slate-900/60 bg-slate-950/80 p-3.5 rounded space-y-1">
                  <span className="text-xs text-emerald-400 font-mono font-bold flex items-center gap-1">
                    <ArrowRight className="h-3.5 w-3.5" /> ACCIONES FUNDAMENTALES
                  </span>
                  <p className="text-[12px] text-slate-400 leading-relaxed">
                    {stages[currentStep].action}
                  </p>
                </div>

                <div className="border border-slate-900/60 bg-slate-950/80 p-3.5 rounded space-y-1">
                  <span className="text-xs text-red-400 font-mono font-bold flex items-center gap-1">
                    <ShieldAlert className="h-3.5 w-3.5" /> FACTOR DE RIESGO ATENUANTE
                  </span>
                  <p className="text-[12px] text-slate-400 leading-relaxed">
                    {stages[currentStep].risk}
                  </p>
                </div>
              </div>

              {/* Architectural Hook Note */}
              <div className="bg-cyan-950/10 border border-cyan-800/20 p-3 rounded text-xs text-cyan-300/90 font-mono flex items-start gap-2">
                <span className="bg-cyan-950 px-1.5 py-0.5 rounded text-cyan-400 border border-cyan-800 text-[10px] select-none uppercase font-bold">
                  Hook Técnico
                </span>
                <span>
                  <strong>Alineación Procedural Futura:</strong> Esta fase inyecta variables a la matriz de semillas. El nivel de estática en {stages[currentStep].audioSignature.includes('Zumbido') ? 'zumbidos' : 'frecuencias'} servirá para determinar la dificultad de anclaje de salas modulares si se decide avanzar con la generación automática.
                </span>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Loop Stages Grid tracker */}
          <div className="border-t border-slate-900 mt-6 pt-4 flex gap-2 overflow-x-auto select-none pb-1" id="loop-tracker-bar">
            {stages.map((stg, index) => (
              <button
                key={index}
                onClick={() => {
                  setCurrentStep(index);
                  setTension(stg.tensionImpact);
                }}
                className={`flex-1 min-w-[70px] text-center p-2 rounded transition font-mono text-[10px] cursor-pointer ${
                  currentStep === index
                    ? 'bg-cyan-950 text-cyan-400 border border-cyan-800'
                    : 'bg-slate-950/40 text-slate-500 hover:text-slate-350 border border-slate-900'
                }`}
              >
                <div>Fase</div>
                <div className="text-xs font-bold font-sans mt-0.5">{index + 1}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
