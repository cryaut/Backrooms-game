import React from 'react';
import { ShieldAlert, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';

export default function RestriccionesDiseno() {
  const allowed = [
    { title: "Caminar Silencioso (Dampened Walking)", desc: "Factor clave para controlar el medidor de ruido." },
    { title: "Contener la Respiración (Manual Breath)", desc: "Botón para silenciar los biorritmos durante crisis de tensión." },
    { title: "Cargar de Linterna de Bobina", desc: "Chirridos molestos pero necesarios para ver en celdas rotas." },
    { title: "Manipulación Física de Fusibles", desc: "Rutas conectores para habilitar montacargas o puertas hidráulicas." },
    { title: "Desgaste Fisiológico Visual", desc: "El visor de aire se ensucia con vaho, obligando al personaje a limpiarse las gafas manualmente." },
  ];

  const forbidden = [
    { title: "Armas de Fuego o Combates", desc: "Estrictamente inmoral para la indefensión fidedigna que buscamos." },
    { title: "Inventario de Almacenamiento Masivo", desc: "Nada de mochilas mágicas; solo se puede cargar lo que se agarre con una mano." },
    { title: "HUDs Flotantes o Barra de Vida", desc: "La telemetría es fisiológica y natural." },
    { title: "Mecánicas de Saltar (Jump) Libres", desc: "Limita fallos físicos de colisión y mantiene el realismo pesado de la marcha." },
    { title: "Lobbies con servidores externos", desc: "Toda la estructura corre en caliente y local (LAN/Hotspot Direct)." },
  ];

  return (
    <div className="space-y-6" id="constraints-module">
      <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg backdrop-blur" id="constraints-intro">
        <h2 className="text-xl font-mono text-cyan-400 font-semibold tracking-wider flex items-center gap-2 mb-2">
          <ShieldAlert className="h-5 w-5 text-cyan-400" /> 11. RESTRICCIONES DE DISEÑO (LA CONSTITUCIÓN DEL PROYECTO)
        </h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          Estas reglas estrictas aseguran que el videojuego conserve una indentidad seria, coherente e inquietante. Si rompemos esta constitución, el proyecto decaería rápidamente en un clon genérico con mecánicas de relleno.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="constraints-comparison">
        {/* Allowed mechanics checklist */}
        <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg space-y-4" id="mechanics-allowed">
          <h3 className="text-md font-mono text-emerald-400 font-bold flex items-center gap-2 border-b border-slate-900 pb-2">
            <CheckCircle className="h-5 w-5 text-emerald-500" /> MECÁNICAS PERMITIDAS (DOs)
          </h3>

          <div className="space-y-3">
            {allowed.map((item, idx) => (
              <div key={idx} className="bg-emerald-950/5 border border-emerald-900/30 p-3 rounded flex items-start gap-2.5">
                <span className="text-emerald-500 font-bold mt-0.5">✔</span>
                <div>
                  <span className="text-xs font-mono font-bold text-slate-200 block">{item.title}</span>
                  <span className="text-[11px] text-slate-400 leading-tight block mt-0.5">{item.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Forbidden mechanics list */}
        <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg space-y-4" id="mechanics-forbidden">
          <h3 className="text-md font-mono text-red-400 font-bold flex items-center gap-2 border-b border-slate-900 pb-2">
            <XCircle className="h-5 w-5 text-red-500" /> MECÁNICAS PROHIBIDAS (DONTs)
          </h3>

          <div className="space-y-3">
            {forbidden.map((item, idx) => (
              <div key={idx} className="bg-red-950/5 border border-red-900/30 p-3 rounded flex items-start gap-2.5">
                <span className="text-red-500 font-bold mt-0.5">✖</span>
                <div>
                  <span className="text-xs font-mono font-bold text-slate-201 block">{item.title}</span>
                  <span className="text-[11px] text-slate-400 leading-tight block mt-0.5">{item.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Strict tonal warning */}
      <div className="bg-amber-950/10 border border-amber-800/40 p-4 rounded-lg flex items-start gap-3 text-xs text-amber-300 leading-relaxed font-mono">
        <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0" />
        <div>
          <strong className="text-amber-400 uppercase block mb-0.5">⚠️ Regla de Oro sobre la Paranoia:</strong>
          <span>"No se añadirán monstruos sangrientos ni jumpscares gratuitos con chillidos absurdos de audio. El temor reside exclusivamente en el vacío absoluto y la sospecha racional de que las estructuras físicas cambian sutilmente de lugar al darles la espalda."</span>
        </div>
      </div>
    </div>
  );
}
