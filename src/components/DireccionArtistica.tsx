import React, { useState, useEffect, useRef } from 'react';
import { Palette, Layers, Sliders, Sun, Eye, RefreshCw, HelpCircle } from 'lucide-react';

export default function DireccionArtistica() {
  const [flickerSpeed, setFlickerSpeed] = useState<number>(30); // scale 0-100
  const [fogDensity, setFogDensity] = useState<number>(45); // scale 0-100
  const [grainDensity, setGrainDensity] = useState<number>(60); // scale 0-100
  const [colorTemp, setColorTemp] = useState<'cold-hospital' | 'toxic-yellow' | 'concrete-grey'>('toxic-yellow');
  const [dustParticles, setDustParticles] = useState<number>(40); 

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const requestRef = useRef<number | null>(null);
  const particlesRef = useRef<Array<{ x: number, y: number, r: number, vx: number, vy: number, alpha: number }>>([]);

  // Initialize dust particles
  useEffect(() => {
    const arr = [];
    for (let i = 0; i < 150; i++) {
      arr.push({
        x: Math.random() * 400,
        y: Math.random() * 250,
        r: Math.random() * 1.5 + 0.5,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.2 - 0.1, // slowly float up
        alpha: Math.random() * 0.5 + 0.1
      });
    }
    particlesRef.current = arr;
  }, []);

  // Animation Loop for real-time 3D hallway canvas rendering!
  useEffect(() => {
    let tick = 0;
    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      tick++;

      // Color scheme calculation based on colorTemp select
      let wallColor = '#d9d2b2'; // default: yellow wallpaper
      let ceilingColor = '#efebdf'; 
      let floorColor = '#413c32';
      let accentLight = 'rgba(255, 240, 180, '; // warm yellowish incandescent

      if (colorTemp === 'cold-hospital') {
        wallColor = '#c4d4d4';
        ceilingColor = '#e2ebeb';
        floorColor = '#212a2a';
        accentLight = 'rgba(190, 235, 235, '; // cyan/blue cold tubes
      } else if (colorTemp === 'concrete-grey') {
        wallColor = '#7e8386';
        ceilingColor = '#a8b0b5';
        floorColor = '#1f2122';
        accentLight = 'rgba(230, 230, 230, '; // cold fluorescent grey-white
      }

      // Flicker simulation calculation
      let lightIntensity = 1.0;
      if (Math.random() * 100 < flickerSpeed * 0.25) {
        // High flicker speed means frequent small voltage drops
        lightIntensity = Math.random() * 0.4 + 0.3; // flicker drop
      } else if (Math.random() * 250 < flickerSpeed * 0.15) {
        lightIntensity = 0.05; // temporary complete burnout black-out!
      }

      // Draw Ceiling, Walls & Floor perspective mesh
      ctx.fillStyle = '#0a0a0a';
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2 - 10; // vanishing point

      // Draw Ceiling quad
      ctx.fillStyle = ceilingColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(cx + 40, cy - 20);
      ctx.lineTo(cx - 40, cy - 20);
      ctx.closePath();
      ctx.fill();

      // Ceiling tile grids
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 1;
      for (let offset = -150; offset <= 150; offset += 50) {
        ctx.beginPath();
        ctx.moveTo(cx + offset, 0);
        ctx.lineTo(cx + (offset * 0.15), cy - 20);
        ctx.stroke();
      }

      // Draw Floor quad
      ctx.fillStyle = floorColor;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(w, h);
      ctx.lineTo(cx + 40, cy + 30);
      ctx.lineTo(cx - 40, cy + 30);
      ctx.closePath();
      ctx.fill();

      // Floor carpet seams
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      for (let offset = -200; offset <= 200; offset += 80) {
        ctx.beginPath();
        ctx.moveTo(cx + offset, h);
        ctx.lineTo(cx + (offset * 0.15), cy + 30);
        ctx.stroke();
      }

      // Left Wall
      ctx.fillStyle = wallColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(cx - 40, cy - 20);
      ctx.lineTo(cx - 40, cy + 30);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Wallpaper vertical stripe textures
      ctx.strokeStyle = 'rgba(0,0,0,0.06)';
      for (let xOffset = 0; xOffset < cx - 40; xOffset += 15) {
        ctx.beginPath();
        ctx.moveTo(xOffset, 0 + (xOffset * 0.45));
        ctx.lineTo(xOffset, h - (xOffset * 0.6));
        ctx.stroke();
      }

      // Water damage moisture spots on Left Wall (realism!)
      ctx.fillStyle = 'rgba(80, 72, 50, 0.22)';
      ctx.beginPath();
      ctx.arc(40, h / 2 + 10, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(60, 52, 40, 0.18)';
      ctx.beginPath();
      ctx.arc(42, h / 2 + 15, 12, 0, Math.PI * 2);
      ctx.fill();

      // Right Wall
      ctx.fillStyle = wallColor;
      ctx.beginPath();
      ctx.moveTo(w, 0);
      ctx.lineTo(cx + 40, cy - 20);
      ctx.lineTo(cx + 40, cy + 30);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Corridor Wall Panels
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + 120, h / 2 - 40);
      ctx.lineTo(cx + 120, h / 2 + 62);
      ctx.stroke();

      // Exit Door on Left side
      ctx.fillStyle = 'rgba(20, 20, 20, 0.85)'; // door frame
      ctx.beginPath();
      ctx.moveTo(60, h / 2 - 25);
      ctx.lineTo(95, h / 2 - 15);
      ctx.lineTo(95, h / 2 + 55);
      ctx.lineTo(60, h / 2 + 80);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(50,50,50,0.5)';
      ctx.stroke();

      // Vanishing End of hallway
      ctx.fillStyle = '#050505';
      ctx.fillRect(cx - 40, cy - 20, 80, 50);

      // --- LIGHTING OVERLAYS & CONTRAST ---
      // Fluorescent tube panels on ceiling with glow
      const lightsCount = 3;
      for (let i = 0; i < lightsCount; i++) {
        const factor = 0.3 + (i * 0.3); // spatial layout
        const lx = cx;
        const ly = cy - 20 - (20 * (1 - factor));
        const lRadiusX = 14 * factor;
        const lRadiusY = 3.5 * factor;

        // Draw fluorescent bulb glow block
        const bulbGrad = ctx.createLinearGradient(lx - lRadiusX, ly, lx + lRadiusX, ly);
        bulbGrad.addColorStop(0, 'rgba(255,255,255,0.1)');
        bulbGrad.addColorStop(0.5, accentLight + `${0.9 * lightIntensity})`);
        bulbGrad.addColorStop(1, 'rgba(255,255,255,0.1)');
        ctx.fillStyle = bulbGrad;
        ctx.fillRect(lx - lRadiusX, ly - lRadiusY, lRadiusX * 2, lRadiusY * 2);

        // Light cone beam casting downward
        if (lightIntensity > 0.1) {
          const coneGrad = ctx.createRadialGradient(
            lx, ly, 1,
            lx, ly + (60 * factor), 100 * factor
          );
          coneGrad.addColorStop(0, accentLight + `${0.35 * lightIntensity})`);
          coneGrad.addColorStop(0.5, accentLight + `${0.08 * lightIntensity})`);
          coneGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = coneGrad;
          ctx.beginPath();
          ctx.moveTo(lx - lRadiusX - 10, ly);
          ctx.lineTo(lx + lRadiusX + 10, ly);
          ctx.lineTo(lx + (120 * factor), h);
          ctx.lineTo(lx - (120 * factor), h);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Draw Dust Particles (Simulating air density)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      const activeParticles = particlesRef.current.slice(0, dustParticles);
      activeParticles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        
        // Reset check
        if (p.x < 0 || p.x > w || p.y < 0) {
          p.x = Math.random() * w;
          p.y = h + Math.random() * 20;
        }

        ctx.beginPath();
        // Particle glows more intense closer to center fluorescent glow
        const highlightMod = (Math.abs(p.x - cx) < 80 && p.y < cy) ? 1.8 : 1.0;
        ctx.fillStyle = `rgba(255, 250, 220, ${p.alpha * lightIntensity * highlightMod})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw volumetric Fog layer
      if (fogDensity > 1) {
        ctx.fillStyle = `rgba(15, 18, 18, ${fogDensity * 0.0075})`;
        ctx.fillRect(0, 0, w, h);

        // Render deep volumetric noise clouds near vanishing endpoint
        const fogGradient = ctx.createRadialGradient(cx, cy, 2, cx, cy, 140);
        fogGradient.addColorStop(0, `rgba(15, 15, 15, ${fogDensity * 0.009})`);
        fogGradient.addColorStop(0.4, `rgba(10, 10, 10, ${fogDensity * 0.004})`);
        fogGradient.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fogGradient;
        ctx.beginPath();
        ctx.arc(cx, cy, 150, 0, Math.PI * 2);
        ctx.fill();
      }

      // Heavy Noise Analog Grain Shader (simulated)
      if (grainDensity > 1) {
        const grainData = ctx.createImageData(w, h);
        const data = grainData.data;
        const grainVal = grainDensity * 0.28;
        for (let i = 0; i < data.length; i += 4) {
          const rand = (Math.random() - 0.5) * grainVal;
          data[i] = Math.min(255, Math.max(0, data[i] + rand));     // R
          data[i+1] = Math.min(255, Math.max(0, data[i+1] + rand)); // G
          data[i+2] = Math.min(255, Math.max(0, data[i+2] + rand)); // B
          data[i+3] = grainVal * 0.7; // constant alpha grain overlay
        }
        ctx.putImageData(grainData, 0, 0);
      }

      // Lens Vignette Border
      const vignette = ctx.createRadialGradient(cx, cy, w * 0.22, cx, cy, w * 0.65);
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(0.65, 'rgba(0,0,0,0.55)');
      vignette.addColorStop(1, 'rgba(0,0,0,0.94)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, w, h);

      // Render camera horizontal scanlines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.lineWidth = 1;
      for (let y = 0; y < h; y += 4) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      requestRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [flickerSpeed, fogDensity, grainDensity, colorTemp, dustParticles]);

  return (
    <div className="space-y-6" id="art-direction-module">
      <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg backdrop-blur" id="art-intro">
        <h2 className="text-xl font-mono text-cyan-400 font-semibold tracking-wider flex items-center gap-2 mb-2">
          <Palette className="h-5 w-5 text-cyan-400" /> 4. DIRECCIÓN ARTÍSTICA E IDENTIDAD VISUAL REALISTA
        </h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          Diseñamos atmósferas que provocan <strong className="text-slate-200">fobia a los espacios liminales genuinos</strong>. No decoramos artificialmente el espacio para dar miedo; el horror radica en que el espacio parece completamente real, funcional y aséptico, pero estresantemente vacío y frío. Controla el pre-render del motor de visualización artística abajo.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="art-panel-grid">
        {/* Sliders Control Panel */}
        <div className="lg:col-span-5 border border-slate-800 bg-slate-950/60 p-5 rounded-lg flex flex-col justify-between space-y-4" id="render-settings">
          <div>
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 border-b border-slate-950 pb-2 mb-4 flex items-center gap-1">
              <Sliders className="h-3.5 w-3.5 text-cyan-400" /> Parámetros Fotométricos del Nivel
            </h3>

            <div className="space-y-4">
              {/* Color style selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400 block">Filtro de Color / Paleta Cromática</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setColorTemp('toxic-yellow')}
                    className={`p-2 text-[10px] font-mono rounded border text-center transition ${
                      colorTemp === 'toxic-yellow'
                        ? 'bg-yellow-950/20 border-yellow-550 text-yellow-400'
                        : 'bg-slate-900/40 border-slate-900 text-slate-500 hover:text-slate-350'
                    }`}
                  >
                    💡 Oficina Amarilla
                  </button>
                  <button
                    onClick={() => setColorTemp('cold-hospital')}
                    className={`p-2 text-[10px] font-mono rounded border text-center transition ${
                      colorTemp === 'cold-hospital'
                        ? 'bg-cyan-950/20 border-cyan-800 text-cyan-400'
                        : 'bg-slate-900/40 border-slate-900 text-slate-500 hover:text-slate-350'
                    }`}
                  >
                    ❄️ Clínica Azulada
                  </button>
                  <button
                    onClick={() => setColorTemp('concrete-grey')}
                    className={`p-2 text-[10px] font-mono rounded border text-center transition ${
                      colorTemp === 'concrete-grey'
                        ? 'bg-zinc-900/45 border-zinc-700 text-zinc-300'
                        : 'bg-slate-900/40 border-slate-900 text-slate-500 hover:text-slate-350'
                    }`}
                  >
                    🪨 Hormigón Brutal
                  </button>
                </div>
              </div>

              {/* Flicker speed slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono text-slate-350">
                  <span>Inestabilidad Voltaje (Flickers/Min)</span>
                  <span className="text-amber-400">{flickerSpeed}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={flickerSpeed}
                  onChange={(e) => setFlickerSpeed(Number(e.target.value))}
                  className="w-full h-1 bg-slate-900 rounded appearance-none cursor-pointer accent-cyan-400"
                />
              </div>

              {/* Fog density slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono text-slate-350">
                  <span>Densidad Niebla Suspendida (Micro-Partículas)</span>
                  <span className="text-cyan-400">{fogDensity}%</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="100"
                  value={fogDensity}
                  onChange={(e) => setFogDensity(Number(e.target.value))}
                  className="w-full h-1 bg-slate-900 rounded appearance-none cursor-pointer accent-cyan-400"
                />
              </div>

              {/* Grain / Analog static slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono text-slate-350">
                  <span>Ruido de Sensor analógico (ISO-Tape)</span>
                  <span className="text-cyan-400">{grainDensity}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={grainDensity}
                  onChange={(e) => setGrainDensity(Number(e.target.value))}
                  className="w-full h-1 bg-slate-900 rounded appearance-none cursor-pointer accent-cyan-400"
                />
              </div>

              {/* Dust Particles count */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono text-slate-350">
                  <span>Volumetría de Polvo suspendido</span>
                  <span className="text-cyan-450">{dustParticles} Partículas</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="120"
                  value={dustParticles}
                  onChange={(e) => setDustParticles(Number(e.target.value))}
                  className="w-full h-1 bg-slate-900 rounded appearance-none cursor-pointer accent-cyan-400"
                />
              </div>
            </div>
          </div>

          <div className="bg-slate-905 border border-slate-950 p-3.5 rounded text-xs text-slate-400 font-mono space-y-1 leading-relaxed">
            <span className="text-cyan-400 font-bold block">🎨 Directiva Artísitica Técnica:</span>
            "El estilo visual simula metraje encontrado tape de los 90. Utilizamos un canal alfa de grano para romper las líneas poligonales demasiado perfectas generadas por la GPU. El parpadeo de luz fluorescentes se programa mediante curvas aleatorias interpoladas en lugar de fases constantes repetitivas."
          </div>
        </div>

        {/* Real-time Render Viewport Component */}
        <div className="lg:col-span-7 border border-slate-800 bg-slate-950/60 p-5 rounded-lg flex flex-col justify-between" id="render-viewport">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-mono flex items-center gap-1.5">
                <Sun className="h-4 w-4 text-amber-500 animate-[spin_10s_infinite_linear]" /> RENDER ENGINE PREVIEW (2D RAYMARCH SHADER SIMULATOR)
              </span>
              <span className="text-[10px] font-mono bg-slate-900 text-emerald-400 border border-slate-800 px-2.5 py-0.5 rounded uppercase">
                Active
              </span>
            </div>

            {/* Viewport Box Canvas wrapper */}
            <div className="relative border border-slate-900 rounded overflow-hidden aspect-video bg-black flex items-center justify-center">
              <canvas
                ref={canvasRef}
                width={400}
                height={250}
                className="w-full h-full object-cover"
                id="analog-render-canvas"
              ></canvas>

              {/* Grid calibration crosshair */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none">
                <div className="w-4 h-[0.5px] bg-cyan-400/35 relative">
                  <div className="w-[0.5px] h-4 bg-cyan-400/35 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"></div>
                </div>
              </div>

              {/* Interactive Camera Tag */}
              <div className="absolute bottom-2 left-2 text-[9px] font-mono text-zinc-400/80 bg-slate-950/80 px-2 py-0.5 rounded border border-slate-900 pointer-events-none">
                CAM_102 // SUB_GRID
              </div>
            </div>

            {/* Architectural details description */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-2" id="material-specs">
              <div className="bg-slate-950/40 p-2.5 border border-slate-900 rounded">
                <span className="text-cyan-400 font-mono font-bold block mb-0.5">⚙️ Materiales</span>
                <span className="text-slate-400 text-[11px] leading-tight block">Vinilo viejo, moqueta de bucle industrial mojada, paneles acústicos de yeso picado.</span>
              </div>
              <div className="bg-slate-950/40 p-2.5 border border-slate-900 rounded">
                <span className="text-emerald-400 font-mono font-bold block mb-0.5">💡 Luces</span>
                <span className="text-slate-400 text-[11px] leading-tight block">Tubos de mercurio T12 de 40W que producen el clásico zumbido de frecuencia audible.</span>
              </div>
              <div className="bg-slate-950/40 p-2.5 border border-slate-900 rounded">
                <span className="text-amber-500 font-mono font-bold block mb-0.5">🕸️ Desgaste</span>
                <span className="text-slate-400 text-[11px] leading-tight block">Marcas de corrosión, moho salino por rotura de cañerías altas, sedimentos de polvo.</span>
              </div>
            </div>
          </div>

          <div className="text-[10px] font-mono text-slate-500 flex justify-between items-center border-t border-slate-900 pt-3 mt-4 bg-slate-950/15 p-2 rounded">
            <span>Motor: WebGL 2D Rasterizer Shader Pipeline</span>
            <span>Estilo: Hiperrealismo Sucio / Industrial 1995</span>
          </div>
        </div>
      </div>
    </div>
  );
}
