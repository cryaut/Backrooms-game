import React, { useState } from 'react';
import { Mail, ShieldCheck, Download, Printer, ExternalLink, Sparkles, Terminal } from 'lucide-react';

export default function ResumenEntregable() {
  const [copiedDoc, setCopiedDoc] = useState<boolean>(false);

  const handleExportDoc = () => {
    const rawGDD = `==================================================
DOCUMENTO BASE DE PREPRODUCCIÓN: ECHOES OF LIMINALITY
==================================================
1. CONCEPTO CENTRAL:
   - Terror explorativo realista en espacios liminales de los 90.
   - Perspectiva Primera Persona con lente anamórfico e inestabilidad VHS.
   - Atmosférico, basado en el suspenso constante sin depender de jumpscares flotantes.
   - Modular Grid Setup para alineación estructural nativa.

2. PILARES:
   - Coherencia Brutalista
   - Dominio Acústico Analógico
   - Inmersión Fisiológica sin HUD
   - Tensión por Vacío Sostenido
   - Semiótica Ambiental
   - Matriz Modular de Celdas

3. PREPARACIONES PARA LA EXPANSIÓN FUTURA:
   - Proceduralidad: Conectado a semillas (seed interfaces) en ProceduralGeneratorBase.
   - Hostiles: Controladores de IA acústicas en HostileEntityBase desacopladas de renders.
   - Cooperativo: Paquetes delta serializados ligeros para hotspots LAN de baja carga.

4. REGLAS CONSTITUCIONALES:
   - Inexistencia de combates o armas.
   - Telemetría ambiental orgánica.
   - Tono solemne y solitario.
`;
    navigator.clipboard.writeText(rawGDD);
    setCopiedDoc(true);
    setTimeout(() => setCopiedDoc(false), 2000);
  };

  return (
    <div className="space-y-6" id="summary-module">
      {/* Visual summary grid */}
      <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg backdrop-blur text-center space-y-4" id="summary-header">
        <div className="h-12 w-12 rounded-full bg-emerald-950/50 border border-emerald-800 flex items-center justify-center mx-auto text-emerald-400">
          <ShieldCheck className="h-6 w-6 animate-[pulse_2s_infinite]" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-mono text-cyan-400 font-semibold tracking-wider uppercase">
            12. ENTREGABLE FINAL - SELLO DE PREPRODUCCIÓN COMPLETO
          </h2>
          <p className="text-xs text-slate-500 font-mono">
            Documentación aprobada para fase de Prototipado Técnico Vibe Coding (Ready-to-Build)
          </p>
        </div>
        <p className="text-sm text-slate-400 leading-relaxed max-w-2xl mx-auto">
          Hemos definido de manera unánime la hoja de ruta y la constitución estructural de nuestro videojuego de terror de espacios liminales. Toda la arquitectura modular queda asentada para permitir un desarrollo acelerado, limpio y sin reescritos molestos de código.
        </p>

        <div className="flex gap-3 justify-center pt-2">
          <button
            onClick={handleExportDoc}
            className="bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-800 text-cyan-400 font-mono text-xs py-2.5 px-4 rounded flex items-center gap-2 transition font-semibold cursor-pointer shadow"
          >
            <Download className="h-4 w-4" /> 
            {copiedDoc ? "¡Copiado al portapapeles!" : "Copiar GDD Estructurado"}
          </button>
        </div>
      </div>

      {/* Breakdown board grids */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="executive-cards">
        <div className="border border-slate-900 bg-slate-950/40 p-4 rounded space-y-2">
          <span className="text-[10px] text-cyan-405 font-mono block uppercase tracking-widest font-bold">Identidad Estética</span>
          <p className="text-[12px] text-slate-400 leading-relaxed">
            Grano de sensor analógico, iluminación parpadeante sincronizada con micro-variación acústica de 120Hz y moqueta húmeda desgastada bajo arquitectura brutalista.
          </p>
        </div>

        <div className="border border-slate-900 bg-slate-950/40 p-4 rounded space-y-2">
          <span className="text-[10px] text-emerald-400 font-mono block uppercase tracking-widest font-bold">Estructura Modular</span>
          <p className="text-[12px] text-slate-400 leading-relaxed">
            Separación estricta de las celdas de cuadrículas lógicas (Matriz de 4x4m), asegurando que el planificador pueda inyectar semillas automáticamente en el futuro.
          </p>
        </div>

        <div className="border border-slate-900 bg-slate-950/40 p-4 rounded space-y-2">
          <span className="text-[10px] text-amber-500 font-mono block uppercase tracking-widest font-bold">Inquietud Sin Monstruos</span>
          <p className="text-[12px] text-slate-400 leading-relaxed">
            Tensión provocada por la sospecha de cambio espacial cuando el jugador no observa (disonancia de fase geométrica) y sonidos de ventilación silbante.
          </p>
        </div>
      </div>

      {/* Production pipeline visual mapping */}
      <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg space-y-4" id="game-pipeline">
        <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 border-b border-slate-950 pb-2 flex items-center gap-1.5">
          <Terminal className="h-4 w-4 text-cyan-400" /> Próximas Fases de Desarrollo del Estudio
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-mono" id="pipeline-stages">
          <div className="bg-slate-900/10 border border-slate-900 p-3 rounded" id="pipeline-current">
            <span className="text-cyan-400 font-bold block mb-1">FASE ACTUAL // OK</span>
            <span className="text-slate-200 block font-sans">Estructurar & Documentar GDD</span>
            <span className="text-[10px] text-slate-500 block mt-1">Garantiza reglas lógicas duras, simulador de renders y audio del espacio. Sello completo.</span>
          </div>

          <div className="bg-slate-900/15 border border-slate-950 p-3 rounded text-slate-450" id="pipeline-2">
            <span className="text-slate-500 font-bold block mb-1">FASE 2 // ESPERA</span>
            <span className="text-slate-400 block font-sans">Prototipado Geometría 3D</span>
            <span className="text-[10px] text-slate-600 block mt-1">Importar meshes modulares en motor visual y sincronizar controles físicos de zapatillas.</span>
          </div>

          <div className="bg-slate-905 border border-slate-950 p-3 rounded text-slate-450" id="pipeline-3">
            <span className="text-slate-500 font-bold block mb-1">FASE 3 // PROCEDURAL</span>
            <span className="text-slate-400 block font-sans">Generador Aleatorio Activo</span>
            <span className="text-[10px] text-slate-600 block mt-1">Conectar IModularCell a inyectores de semillas pseudoaleatorios del Host en red.</span>
          </div>

          <div className="bg-slate-905 border border-slate-950 p-3 rounded text-slate-450" id="pipeline-4">
            <span className="text-slate-500 font-bold block mb-1">FASE 4 // ENTIDADES</span>
            <span className="text-slate-400 block font-sans">Caza Acústica Sutil</span>
            <span className="text-[10px] text-slate-600 block mt-1">Habilitar inteligencias espectrales HostileEntityBase que responden al pulso manual.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
