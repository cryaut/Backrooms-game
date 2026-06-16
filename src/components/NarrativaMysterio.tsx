import React, { useState } from 'react';
import { BookOpen, FileText, Lock, Eye, Terminal } from 'lucide-react';

interface ArchiveLog {
  id: string;
  title: string;
  sender: string;
  date: string;
  content: string;
  locked: boolean;
}

export default function NarrativaMysterio() {
  const [activeLog, setActiveLog] = useState<number>(0);

  const logs: ArchiveLog[] = [
    {
      id: "tape-01",
      title: "Cinta Magnética: Grabación de Campo #042",
      sender: "Ing. Principal J. Varela",
      date: "04 Mayo 1993",
      content: "La centralita del subnivel 4 no deja de perder tensión. Lo curioso es que el medidor térmico marca consumo descendente continuo, como si el hormigón mismo absorbiera los voltios de los balastros. He intentado avisar a la oficina del distrito pero los teléfonos analógicos solo emiten una frecuencia de goteo cíclico. Creo que estamos... cavando en el sentido topológicamente incorrecto.",
      locked: false
    },
    {
      id: "office-audit",
      title: "Informe Técnico de Auditoría Estructural",
      sender: "Subcomisión de Planeamiento Civil",
      date: "12 Octubre 1991",
      content: "[CONFIDENCIAL] Las secciones de oficinas del ala este no concuerdan con el plano catastral aprobado en 1989. Hemos calculado un exceso volumétrico interno de 14,000 metros cúbicos que no asoman al exterior de la manzana arquitectónica. El inspector de obras reportó mareos continuos al intentar medir el pasillo central, desistiendo tras encontrar la misma oficina de secretaría duplicada tres veces seguidas...",
      locked: false
    },
    {
      id: "manifest-tape",
      title: "Registro de Incidentes de Personal",
      sender: "Oficina de Registro Técnico",
      date: "24 Noviembre 1994",
      content: "El técnico de instalación de fibra coaxial se retiró a las 18:00 del sótano de mantenimiento. No ha cruzado la cabina de control. Al revisar el tendido de cables que ingresaba al túnel, descubrimos que los hilos continúan tendiéndose metros adentro de forma ininterrumpida... Más allá de los límites físicos racionales estructurales.",
      locked: false
    },
    {
      id: "unknown-origin",
      title: "Disonancia de Fase Estructural [AUDIT]",
      sender: "DESCONOCIDO",
      date: "??/??/1998",
      content: "EL LUGAR NO TIENE FIN PORQUE ESTÁ REPLICANDO NUESTRAS CONFIGURACIONES MÁS SIMPLES. LA CLONACIÓN DE OFICINAS ES EL REFLEJO DE NUESTRAS PROPIAS MEMORIAS BUROCRÁTICAS. PARA ESCAPAR HAY QUE ENCONTRAR LA DESALINEACIÓN FÍSICA. EXPORT-GRID PROTOCOL IS SEED SEED SEED...",
      locked: true
    }
  ];

  return (
    <div className="space-y-6" id="narrative-module">
      <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg backdrop-blur" id="narrative-intro">
        <h2 className="text-xl font-mono text-cyan-400 font-semibold tracking-wider flex items-center gap-2 mb-2">
          <BookOpen className="h-5 w-5 text-cyan-400" /> 9. NARRATIVA FRAGMENTADA Y MISTERIOS DEL HISTORIAL DE CAMPO
        </h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          Nuestra historia se cuenta de forma no-intrusiva a través de la <strong className="text-slate-200">Arqueología Estructural</strong>. Sin cinemáticas baratas, el jugador infiere las razones del vacío leyendo los archivos abandonados y escuchando el desequilibrio acústico del entorno. Selecciona un archivo de preproducción abajo.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="narrative-content-split">
        {/* Left Tape selector list */}
        <div className="lg:col-span-4 border border-slate-800 bg-slate-950/60 p-5 rounded-lg space-y-2" id="tapes-catalog">
          <span className="text-[10px] font-mono text-slate-500 block uppercase border-b border-slate-950 pb-1 mb-2">
            Archivos de Auditoría Encontrados
          </span>
          <div className="space-y-2">
            {logs.map((lg, idx) => (
              <button
                key={lg.id}
                onClick={() => {
                  if (!lg.locked) {
                    setActiveLog(idx);
                  }
                }}
                disabled={lg.locked}
                className={`w-full text-left p-3 rounded border text-xs flex items-center gap-3 transition ${
                  lg.locked
                    ? 'border-slate-950 bg-slate-950/20 text-slate-650 cursor-not-allowed opacity-40'
                    : activeLog === idx
                      ? 'border-cyan-500 bg-cyan-950/20 text-cyan-300'
                      : 'border-slate-900 bg-slate-950/30 text-slate-400 hover:bg-slate-900/30'
                }`}
              >
                {lg.locked ? <Lock className="h-4 w-4" /> : <FileText className="h-4 w-4 text-cyan-405" />}
                <div className="truncate">
                  <span className="font-semibold block truncate">{lg.title}</span>
                  <span className="text-[10px] text-slate-500 font-mono block">{lg.date}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right tape contents description */}
        <div className="lg:col-span-8 border border-slate-800 bg-slate-950/60 p-6 rounded-lg flex flex-col justify-between" id="tape-content-display">
          <div className="space-y-4">
            <div className="border-b border-slate-900 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-md font-mono text-cyan-405 font-bold uppercase tracking-tight">
                  {logs[activeLog].title}
                </h3>
                <span className="text-[10px] text-slate-500 font-mono">
                  Autor: {logs[activeLog].sender} / ID: {logs[activeLog].id}
                </span>
              </div>
              <span className="text-xs font-mono bg-slate-900 text-slate-400 px-3 py-1 rounded border border-slate-800">
                {logs[activeLog].date}
              </span>
            </div>

            {/* Simulated file layout */}
            <div className="bg-black/40 border border-slate-950 p-5 rounded font-mono text-xs text-slate-300 leading-relaxed shadow-inner">
              <span className="text-cyan-400 block mb-2 font-bold select-none">[TRANSCRIPCIÓN REGALADA DE CINTA ANÁLOGA]</span>
              <p>{logs[activeLog].content}</p>
            </div>
          </div>

          <div className="text-[10px] font-mono text-slate-550 border-t border-slate-900 pt-3 mt-4 flex items-center justify-between">
            <span>Método de Entrega: Tapes físicas y documentos esparcidos</span>
            <span>Estilo: Fragmentario y Dedutivo / Miedo Arqueológico</span>
          </div>
        </div>
      </div>
    </div>
  );
}
