import React from 'react';
import { Wifi, Shield, Network, RefreshCw, Cpu, Radio } from 'lucide-react';

export default function MultijugadorFuturo() {
  return (
    <div className="space-y-6" id="multiplayer-module">
      <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg backdrop-blur" id="multi-intro">
        <h2 className="text-xl font-mono text-cyan-400 font-semibold tracking-wider flex items-center gap-2 mb-2">
          <Wifi className="h-5 w-5 text-cyan-400" /> 10. PROTOCOLO DE CONEXIÓN MULTIJUGADOR LOCAL FUTURO (P2P HOTSPOT)
        </h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          Diseñamos la arquitectura base para que añadir <strong className="text-slate-200">cooperativo local sin internet (Hotspot/Lan Direct)</strong> no requiera reescribir nada. El primer jugador actúa como servidor local (Host) transmitiendo su semilla lógica (`seed`) para clonar el nivel de forma determinista para los demás clientes.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="multi-content-panel">
        {/* Serialization model blueprints */}
        <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg space-y-4 flex flex-col justify-between" id="serialization-model">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-200 font-mono flex items-center gap-2">
              <Network className="h-5 w-5 text-cyan-400" /> Delta Serialization Blueprint
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed font-mono">
              Para no colapsar redes locales de baja latencia o hotspots móviles, la posición de los jugadores se serializa en paquetes binarios condensados y ligeros:
            </p>

            <div className="space-y-2 text-xs font-mono">
              <div className="bg-slate-900/30 border border-slate-900 p-2.5 rounded flex justify-between items-center">
                <span className="text-slate-350">`peerID`</span>
                <span className="text-cyan-400">uint8 (1 Byte)</span>
              </div>
              <div className="bg-slate-900/30 border border-slate-900 p-2.5 rounded flex justify-between items-center">
                <span className="text-slate-350">`posX, posY, posZ`</span>
                <span className="text-cyan-400">float32 x3 (12 Bytes)</span>
              </div>
              <div className="bg-slate-900/30 border border-slate-900 p-2.5 rounded flex justify-between items-center">
                <span className="text-slate-350">`flashlightPitch, flashlightYaw`</span>
                <span className="text-cyan-400">float32 x2 (8 Bytes)</span>
              </div>
              <div className="bg-slate-900/30 border border-slate-900 p-2.5 rounded flex justify-between items-center">
                <span className="text-slate-350">`biometricHeartRate`</span>
                <span className="text-cyan-400">uint8 (1 Byte)</span>
              </div>
              <div className="bg-slate-900/30 border border-slate-900 p-2.5 rounded flex justify-between items-center">
                <span className="text-slate-350">`isHoldingBreath`</span>
                <span className="text-cyan-400">boolean (1 Bit)</span>
              </div>
            </div>
          </div>

          <div className="text-[10px] text-slate-500 font-mono border-t border-slate-900 pt-3">
            <span>Suma de Carga de Frame: ~23 Bytes por jugador (Súper optimizado)</span>
          </div>
        </div>

        {/* Sync flow explanations card */}
        <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg flex flex-col justify-between space-y-4" id="sync-architecture">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-205 font-mono flex items-center gap-2">
              <Shield className="h-5 w-5 text-cyan-400" /> Reglas de Sincronización Estructural
            </h3>

            <div className="space-y-3 text-xs leading-relaxed text-slate-300">
              <div className="border-l border-cyan-800 pl-3">
                <span className="font-bold text-slate-150 block uppercase text-[11px]">Servidor Determinista Basado en Seed:</span>
                <span>Al entrar un nuevo compañero a la LAN, el Host le envía el número semilla (ej. `849204214`). El terminal del cliente genera el mismo laberinto exacto celda a celda de forma matemática local, eliminando transmisión de polígonos pesados.</span>
              </div>

              <div className="border-l border-cyan-805 pl-3">
                <span className="font-bold text-slate-150 block uppercase text-[11px]">Sincronización de Breaker Box:</span>
                <span>Los interruptores de fusibles, rejas abiertas y bombillas fundidas se almacenan como vectores booleanos indexados compartidos por la sesión local, sincronizándose vía mensajes RPC directos de LAN.</span>
              </div>

              <div className="border-l border-cyan-810 pl-3">
                <span className="font-bold text-slate-150 block uppercase text-[11px]">Controlador de Audio Distribuido:</span>
                <span>Los pasos lejanos del compañero se filtran según los tabiques de concreto intermedios. Usaremos el estimador de muros sobre el mapa lógico del cliente para amortiguar el volumen del paso antes de reproducirlo.</span>
              </div>
            </div>
          </div>

          <div className="bg-cyan-950/10 border border-cyan-900/40 p-3 rounded font-mono text-xs text-cyan-300 flex items-center gap-2.5">
            <Radio className="h-5 w-5 text-cyan-400 animate-pulse flex-shrink-0" />
            <span>
              <strong>Auto-Descubrimiento Local (LAN):</strong> El juego rastrea la subred local buscando el puerto `3000` libre para autoconectar sin requierir registrar cuentas externas de usuario.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
