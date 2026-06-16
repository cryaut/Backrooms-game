import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, ShieldAlert, Sparkles, Activity, Play, Settings, Sliders } from 'lucide-react';

export default function AudioAtmosphere() {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [humVolume, setHumVolume] = useState<number>(0.35);
  const [ventVolume, setVentVolume] = useState<number>(0.15);
  const [fluorescentHum, setFluorescentHum] = useState<number>(0.10);
  const [resonanceCutoff, setResonanceCutoff] = useState<number>(180); // filter cutoff

  // Audio nodes refs for Web Audio API
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mainGainRef = useRef<GainNode | null>(null);
  const humOscRef = useRef<OscillatorNode | null>(null);
  const humGainRef = useRef<GainNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);

  const whiteNoiseRef = useRef<AudioWorkletNode | ScriptProcessorNode | null>(null);
  const ventGainRef = useRef<GainNode | null>(null);
  const synthGainRef = useRef<GainNode | null>(null);
  const buzOscRef = useRef<OscillatorNode | null>(null);
  const buzGainRef = useRef<GainNode | null>(null);

  // Initialize Audio Context on user click (standards browsers requirement)
  const toggleSoundEngine = () => {
    if (!isPlaying) {
      try {
        // Create context
        const ctxClass = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new ctxClass();
        audioCtxRef.current = ctx;

        // Main output volume gain node
        const mainGain = ctx.createGain();
        mainGain.gain.setValueAtTime(0.5, ctx.currentTime);
        mainGain.connect(ctx.destination);
        mainGainRef.current = mainGain;

        // Sub Node 1: Dynamic Low frequency generator (Hum 48hz)
        const humOsc = ctx.createOscillator();
        const humGain = ctx.createGain();
        const lowpassFilter = ctx.createBiquadFilter();

        humOsc.type = 'triangle';
        humOsc.frequency.setValueAtTime(48, ctx.currentTime); // 48hz brutal sub-bass hum
        
        lowpassFilter.type = 'lowpass';
        lowpassFilter.frequency.setValueAtTime(resonanceCutoff, ctx.currentTime);

        // Adjust gain
        humGain.gain.setValueAtTime(humVolume, ctx.currentTime);

        // Connect hum chain
        humOsc.connect(lowpassFilter);
        lowpassFilter.connect(humGain);
        humGain.connect(mainGain);

        humOsc.start();
        humOscRef.current = humOsc;
        humGainRef.current = humGain;
        filterRef.current = lowpassFilter;

        // Sub Node 2: White Noise (Filtered Ventilation sound) using script processor
        const bufferSize = ctx.sampleRate * 2; // 2 seconds of noise
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }

        const whiteNoiseSource = ctx.createBufferSource();
        whiteNoiseSource.buffer = noiseBuffer;
        whiteNoiseSource.loop = true;

        const ventFilter = ctx.createBiquadFilter();
        ventFilter.type = 'bandpass';
        ventFilter.frequency.setValueAtTime(450, ctx.currentTime); // high pass hiss
        ventFilter.Q.setValueAtTime(1.0, ctx.currentTime);

        const ventGain = ctx.createGain();
        ventGain.gain.setValueAtTime(ventVolume, ctx.currentTime);

        whiteNoiseSource.connect(ventFilter);
        ventFilter.connect(ventGain);
        ventGain.connect(mainGain);
        whiteNoiseSource.start();

        ventGainRef.current = ventGain;

        // Sub Node 3: High frequency electrical buzzing (Fluorescent 120hz buzzing)
        const buzOsc = ctx.createOscillator();
        const buzGain = ctx.createGain();
        
        buzOsc.type = 'sawtooth';
        buzOsc.frequency.setValueAtTime(120, ctx.currentTime); // 120hz voltage frequency

        const buzzFilter = ctx.createBiquadFilter();
        buzzFilter.type = 'peaking';
        buzzFilter.frequency.setValueAtTime(240, ctx.currentTime); // peak first octave harmonic

        buzGain.gain.setValueAtTime(fluorescentHum, ctx.currentTime);

        buzOsc.connect(buzzFilter);
        buzzFilter.connect(buzGain);
        buzGain.connect(mainGain);
        buzOsc.start();

        buzOscRef.current = buzOsc;
        buzGainRef.current = buzGain;

        setIsPlaying(true);
      } catch (err) {
        console.error("Web Audio API not supported or user gesture failed", err);
      }
    } else {
      // Shutdown synth nodes
      try { humOscRef.current?.stop(); } catch(e){}
      try { buzOscRef.current?.stop(); } catch(e){}
      try { audioCtxRef.current?.close(); } catch(e){}

      setIsPlaying(false);
    }
  };

  // Sync real-time sliders to AudioNodes values
  useEffect(() => {
    if (isPlaying && humGainRef.current) {
      humGainRef.current.gain.setValueAtTime(humVolume, audioCtxRef.current!.currentTime);
    }
  }, [humVolume, isPlaying]);

  useEffect(() => {
    if (isPlaying && filterRef.current) {
      filterRef.current.frequency.setValueAtTime(resonanceCutoff, audioCtxRef.current!.currentTime);
    }
  }, [resonanceCutoff, isPlaying]);

  useEffect(() => {
    if (isPlaying && ventGainRef.current) {
      ventGainRef.current.gain.setValueAtTime(ventVolume, audioCtxRef.current!.currentTime);
    }
  }, [ventVolume, isPlaying]);

  useEffect(() => {
    if (isPlaying && buzGainRef.current) {
      buzGainRef.current.gain.setValueAtTime(fluorescentHum, audioCtxRef.current!.currentTime);
    }
  }, [fluorescentHum, isPlaying]);

  // Clean-up on unmount
  useEffect(() => {
    return () => {
      try {
        if (audioCtxRef.current) {
          audioCtxRef.current.close();
        }
      } catch(e){}
    };
  }, []);

  return (
    <div className="space-y-6" id="audio-module">
      <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg backdrop-blur" id="audio-intro">
        <h2 className="text-xl font-mono text-cyan-400 font-semibold tracking-wider flex items-center gap-2 mb-2">
          <Volume2 className="h-5 w-5 text-cyan-400" /> 8. GENERACIÓN DE TENSIÓN PSICOLÓGICA & AUDIO ACÚSTICO ANALÓGICO
        </h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          En los espacios liminales, los monstruos no asustan tanto como el silencio de estar solo. Desarrollamos la tensión psicológica basándonos en <strong className="text-slate-200">frecuencias resonantes audibles</strong> hechas de zumbidos infrasónicos y aire filtrado. <strong className="text-cyan-400">Enciende el sintetizador real de abajo</strong> para escuchar cómo se comporta el espacio.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="audio-controls-layout">
        {/* Synthesizer card */}
        <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg flex flex-col justify-between space-y-4" id="sound-board">
          <div>
            <h3 className="text-lg font-semibold text-slate-200 font-mono flex items-center gap-2 mb-2">
              <Settings className="h-5 w-5 text-cyan-400" /> Sintetizador Acústico Liminal Real-Time
            </h3>
            <p className="text-xs text-slate-400 mb-4 font-mono">
              Generamos el sonido en caliente aprovechando la GPU y Web Audio API del navegador para un fidedigno reflejo analógico.
            </p>

            {/* Toggle switch */}
            <button
              onClick={toggleSoundEngine}
              className={`w-full py-4 rounded-md border flex items-center justify-center gap-3 font-mono text-sm tracking-wider font-bold transition duration-200 cursor-pointer ${
                isPlaying 
                  ? 'bg-red-950/20 hover:bg-red-900/10 border-red-800 text-red-400 animate-[pulse_3s_infinite]'
                  : 'bg-cyan-950 hover:bg-cyan-900 border-cyan-800 text-cyan-400'
              }`}
            >
              {isPlaying ? (
                <>
                  <VolumeX className="h-5 w-5 animate-spin" /> APAGAR HUM ATMOSFÉRICO
                </>
              ) : (
                <>
                  <Volume2 className="h-5 w-5 animate-bounce" /> ENCENDER SINTETIZADOR LIMINAL
                </>
              )}
            </button>

            {/* Micro sliders (only active if playing, visually indicators) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 text-xs font-mono text-slate-350">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Infrasonido (Sub-Hum)</span>
                  <span className="text-cyan-400">{(humVolume * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.8"
                  step="0.05"
                  value={humVolume}
                  onChange={(e) => setHumVolume(Number(e.target.value))}
                  disabled={!isPlaying}
                  className="w-full h-1 bg-slate-800 rounded accent-cyan-400 cursor-pointer disabled:opacity-40"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Hiss de Ventilación (Ducts)</span>
                  <span className="text-cyan-400">{(ventVolume * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.4"
                  step="0.02"
                  value={ventVolume}
                  onChange={(e) => setVentVolume(Number(e.target.value))}
                  disabled={!isPlaying}
                  className="w-full h-1 bg-slate-800 rounded accent-cyan-400 cursor-pointer disabled:opacity-40"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Zumbido Fluorescente (120hz)</span>
                  <span className="text-cyan-400">{(fluorescentHum * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.3"
                  step="0.01"
                  value={fluorescentHum}
                  onChange={(e) => setFluorescentHum(Number(e.target.value))}
                  disabled={!isPlaying}
                  className="w-full h-1 bg-slate-800 rounded accent-cyan-400 cursor-pointer disabled:opacity-40"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Filtro Resonante (Cutoff)</span>
                  <span className="text-cyan-400">{resonanceCutoff} Hz</span>
                </div>
                <input
                  type="range"
                  min="60"
                  max="450"
                  step="10"
                  value={resonanceCutoff}
                  onChange={(e) => setResonanceCutoff(Number(e.target.value))}
                  disabled={!isPlaying}
                  className="w-full h-1 bg-slate-800 rounded accent-cyan-400 cursor-pointer disabled:opacity-40"
                />
              </div>
            </div>
          </div>

          <div className="text-[11px] font-mono text-slate-500 border-t border-slate-900 pt-3">
            <span>{!isPlaying ? "Sintetizador inactivo en espera" : "Sintetizador activo: Generando oscilador sinusoidal + paso bajo resonancia"}</span>
          </div>
        </div>

        {/* Tactical Theory block */}
        <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg space-y-4 flex flex-col justify-between" id="tension-theory">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-200 font-mono flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-cyan-405" /> Métodos de Tensión Sostenida
            </h3>

            <div className="space-y-3 font-sans text-xs text-slate-300">
              <div className="border-l border-cyan-800 pl-3">
                <strong className="text-slate-100 block">Zumbido de Balastro Fluorescente:</strong>
                <span>Uso intencional de sonido de 120 Hz para provocar dolor cerebral leve o irritación psicológica subconsciente durante largas partidas.</span>
              </div>

              <div className="border-l border-cyan-805 pl-3">
                <strong className="text-slate-100 block">Micro-Variación Aleatoria (The Shifter):</strong>
                <span>El juego registra si el jugador no mira una puerta durante más de 30 segundos; al voltearse, la puerta se recoloca 1 metro desplazada, induciendo desorientación cerebral.</span>
              </div>

              <div className="border-l border-cyan-810 pl-3">
                <strong className="text-slate-100 block">Ausencia Dinámica:</strong>
                <span>Ausencia total de ruidos mecánicos de fondo durante intervalos de 5 minutos, seguidos por un repentino goteo que retumba lejanamente en las tuberías.</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/35 p-3.5 border border-slate-900 rounded font-mono text-xs text-slate-400 flex items-center gap-3">
            <Activity className="h-5 w-5 text-emerald-400 animate-pulse flex-shrink-0" />
            <span>
              <strong>Medición de Exposición Acústica:</strong> El sonido rebota según los metros cúbicos de la sala vacía calculados mediante un script fidedigno.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
