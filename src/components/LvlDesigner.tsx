import React, { useState } from 'react';
import { ZoneType } from '../types';
import { Layers, HelpCircle, Save, Trash2, Eye, Cpu, Minimize2, Brackets, Wand2 } from 'lucide-react';

export default function LvlDesigner() {
  // 10x10 map grid state representing the Level Base Room Matrix
  const initialGrid = Array(8).fill(null).map(() => Array(10).fill('empty'));
  const [grid, setGrid] = useState<string[][]>(initialGrid);
  const [selectedZone, setSelectedZone] = useState<string>('closed');
  const [hoveredCell, setHoveredCell] = useState<{ r: number, c: number } | null>(null);

  const zones: ZoneType[] = [
    {
      id: 'safe',
      name: 'Zona de Calma (Safe)',
      color: 'bg-emerald-500 border-emerald-600',
      bgColor: 'rgba(16, 185, 129, 0.15)',
      borderColor: 'rgba(16, 185, 129, 0.5)',
      description: 'Zonas estables. Luces limpias de baja intensidad, ventilación suave de aire fresco. El pulso se descompresiona.',
      complexity: 'Baja',
      soundBuzz: 50,
      lightStatus: 'stable'
    },
    {
      id: 'ambiguous',
      name: 'Transición Ambivalente',
      color: 'bg-blue-500 border-blue-600',
      bgColor: 'rgba(59, 130, 246, 0.15)',
      borderColor: 'rgba(59, 130, 246, 0.5)',
      description: 'Zonas que conectan plantas. Estructura simétrica de escaleras mecánicas detenidas, rampa de montacargas.',
      complexity: 'Media',
      soundBuzz: 80,
      lightStatus: 'flickering'
    },
    {
      id: 'labyrinth',
      name: 'Laberinto Modular',
      color: 'bg-purple-500 border-purple-600',
      bgColor: 'rgba(139, 92, 246, 0.15)',
      borderColor: 'rgba(139, 92, 246, 0.5)',
      description: 'Pasillos cortos auto-replicantes. Mamparas idénticas que inducen ceguera de dirección táctica.',
      complexity: 'Crítica (Alta)',
      soundBuzz: 110,
      lightStatus: 'broken'
    },
    {
      id: 'wide',
      name: 'Nave Amplia (Atrio)',
      color: 'bg-orange-550 border-orange-700',
      bgColor: 'rgba(249, 115, 22, 0.15)',
      borderColor: 'rgba(249, 115, 22, 0.5)',
      description: 'Depósitos y sótanos inundados con ecos lejanos masivos. Altura de techo superior a 12 metros.',
      complexity: 'Media-Baja',
      soundBuzz: 60,
      lightStatus: 'dark'
    },
    {
      id: 'closed',
      name: 'Pasillo Cerrado',
      color: 'bg-cyan-500 border-cyan-600',
      bgColor: 'rgba(6, 182, 212, 0.15)',
      borderColor: 'rgba(6, 182, 212, 0.5)',
      description: 'Unión crítica de celdas. Anchos fijos de 4 metros con iluminación fría de alta presencia acústica.',
      complexity: 'Baja',
      soundBuzz: 115,
      lightStatus: 'flickering'
    },
    {
      id: 'narrative',
      name: 'Nodo de Misterio (PloT)',
      color: 'bg-rose-500 border-rose-600',
      bgColor: 'rgba(244, 63, 94, 0.15)',
      borderColor: 'rgba(244, 63, 94, 0.5)',
      description: 'Oficinas amuebladas congeladas en el tiempo, ordenadores apagados o grabadoras magnéticas.',
      complexity: 'Alta (Clues)',
      soundBuzz: 40,
      lightStatus: 'stable'
    }
  ];

  const handleCellClick = (r: number, c: number) => {
    const updated = grid.map((row, rowIdx) => {
      if (rowIdx === r) {
        return row.map((cell, colIdx) => {
          if (colIdx === c) {
            // Toggle between selected zone and empty
            return cell === selectedZone ? 'empty' : selectedZone;
          }
          return cell;
        });
      }
      return row;
    });
    setGrid(updated);
  };

  const handleClearGrid = () => {
    setGrid(Array(8).fill(null).map(() => Array(10).fill('empty')));
  };

  const currentZoneData = zones.find(z => z.id === selectedZone);

  // Expose JSON seed for the built board (proves architecture is seed-ready)
  const generateProceduralJSON = () => {
    const activeRooms = [];
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c] !== 'empty') {
          activeRooms.push({
            coord: [r, c],
            type: grid[r][c],
            light: zones.find(z => z.id === grid[r][c])?.lightStatus || 'stable',
            buzz: zones.find(z => z.id === grid[r][c])?.soundBuzz || 60
          });
        }
      }
    }
    return JSON.stringify({
      version: "1.0-preproduction",
      seed: 849204214,
      layoutGridSize: [8, 10],
      compiledRoomsCount: activeRooms.length,
      rooms: activeRooms
    }, null, 2);
  };

  const paintPresetMap = () => {
    // Paints a beautiful hand-crafted maze to save the user time
    const preset = [
      ['safe', 'closed', 'closed', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty'],
      ['empty', 'empty', 'closed', 'empty', 'wide', 'wide', 'wide', 'empty', 'empty', 'empty'],
      ['empty', 'empty', 'ambiguous', 'empty', 'wide', 'narrative', 'wide', 'empty', 'empty', 'empty'],
      ['empty', 'empty', 'closed', 'closed', 'closed', 'empty', 'closed', 'empty', 'empty', 'empty'],
      ['empty', 'nested', 'empty', 'empty', 'empty', 'empty', 'ambiguous', 'empty', 'empty', 'empty'],
      ['empty', 'labyrinth', 'labyrinth', 'closed', 'empty', 'empty', 'closed', 'closed', 'closed', 'narrative'],
      ['empty', 'labyrinth', 'empty', 'closed', 'closed', 'closed', 'closed', 'empty', 'empty', 'empty'],
      ['empty', 'safe', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty'],
    ];
    setGrid(preset);
  };

  return (
    <div className="space-y-6" id="level-design-module">
      <div className="border border-slate-800 bg-slate-950/60 p-6 rounded-lg backdrop-blur" id="levels-intro">
        <h2 className="text-xl font-mono text-cyan-400 font-semibold tracking-wider flex items-center gap-2 mb-2">
          <Layers className="h-5 w-5 text-cyan-400" /> 5. DISEÑO DE ENTORNOS Y MATRIZ DE NIVELES MODULARES
        </h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          Para garantizar una producción seria libre de fallos de diseño, dividimos los espacios en <strong className="text-slate-200">6 Clases Lógicas de Celdas</strong>. Diseña a mano o carga un patrón prefabricado en el planificador táctico de abajo para ver cómo mapearíamos el mapa antes de inyectar generación procedural.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="level-editor-interface">
        {/* Left column: Grid Editor Brush and Details */}
        <div className="lg:col-span-5 border border-slate-800 bg-slate-950/60 p-5 rounded-lg flex flex-col justify-between space-y-4" id="brush-panel">
          <div>
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 border-b border-slate-950 pb-2 mb-4 flex items-center gap-1.5">
              <Cpu className="h-4 w-4 text-cyan-400" /> Clasificación de Celdas de Entorno
            </h3>

            {/* Brush list */}
            <div className="space-y-2">
              {zones.map((zn) => (
                <button
                  key={zn.id}
                  onClick={() => setSelectedZone(zn.id)}
                  className={`w-full text-left p-3 rounded-md border text-xs flex items-center gap-3 transition ${
                    selectedZone === zn.id
                      ? 'border-cyan-500 bg-cyan-950/20 text-cyan-300'
                      : 'border-slate-900 bg-slate-950/30 text-slate-400 hover:bg-slate-900/30'
                  }`}
                >
                  <div className={`h-4 w-4 rounded-sm ${zn.color} border shadow-inner`}></div>
                  <div className="flex-1">
                    <span className="font-semibold block">{zn.name}</span>
                    <span className="text-[10px] text-slate-500 leading-none">{zn.complexity} Complejidad</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Display active brush details */}
            {currentZoneData && (
              <div className="mt-4 p-3.5 bg-slate-900/20 border border-slate-900 rounded space-y-2">
                <span className="text-[10px] font-mono text-cyan-400 font-bold block uppercase">
                  Ficha Técnica: {currentZoneData.name}
                </span>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {currentZoneData.description}
                </p>
                <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-500">
                  <div>Ref. Eléctrica: <span className="text-slate-350">{currentZoneData.lightStatus.toUpperCase()}</span></div>
                  <div>Zumbido Elect: <span className="text-slate-350">{currentZoneData.soundBuzz} Hz</span></div>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button
              onClick={paintPresetMap}
              className="flex-1 bg-cyan-950/40 hover:bg-cyan-900/30 border border-cyan-800 text-cyan-400 font-mono text-xs py-2 px-3 rounded flex items-center justify-center gap-2 transition"
            >
              <Wand2 className="h-4 w-4" /> Cargar Patrón Manual
            </button>
            <button
              onClick={handleClearGrid}
              className="p-2 bg-slate-900 text-red-400 hover:bg-slate-850 border border-slate-800 rounded transition"
              title="Borrar Nivel"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right column: Interactive Grid Canvas */}
        <div className="lg:col-span-7 border border-slate-800 bg-slate-950/60 p-5 rounded-lg flex flex-col justify-between" id="level-canvas-view">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-mono flex items-center gap-1.5">
                <Minimize2 className="h-4 w-4 text-cyan-400" /> PLANIFICADOR MATRICIADO (MODULAR MATRIX MAPPING)
              </span>
              <span className="text-[10px] text-slate-500 font-mono italic">
                {hoveredCell ? `Coordenada: [R:${hoveredCell.r}, C:${hoveredCell.c}]` : 'Pincel sobre Grid'}
              </span>
            </div>

            {/* Simulated Grid Board */}
            <div className="bg-black/90 p-3 rounded-lg border border-slate-900 flex justify-center">
              <div className="grid grid-cols-10 gap-1.5 w-full max-w-lg select-none">
                {grid.map((row, rIdx) =>
                  row.map((cell, cIdx) => {
                    const zoneMeta = zones.find(z => z.id === cell);
                    return (
                      <div
                        key={`${rIdx}-${cIdx}`}
                        onClick={() => handleCellClick(rIdx, cIdx)}
                        onMouseEnter={() => setHoveredCell({ r: rIdx, c: cIdx })}
                        onMouseLeave={() => setHoveredCell(null)}
                        className={`aspect-square rounded border cursor-pointer transition flex items-center justify-center text-[8px] font-mono font-bold ${
                          cell === 'empty'
                            ? 'border-slate-900 bg-slate-950/40 hover:bg-slate-900/30 text-slate-800'
                            : `${zoneMeta?.color} text-slate-100 shadow-md`
                        }`}
                        title={cell !== 'empty' ? zoneMeta?.name : 'Casilla Vacía'}
                      >
                        {cell !== 'empty' && (
                          <span>{cell.substring(0, 2).toUpperCase()}</span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Seed Export output (ready for future procedural integration!) */}
            <details className="border border-slate-900 rounded bg-slate-950/80 p-3 flex flex-col justify-between cursor-pointer group">
              <summary className="text-[11px] font-mono font-bold text-cyan-400/90 hover:text-cyan-400 flex items-center gap-1">
                <Brackets className="h-3.5 w-3.5" /> EXPORTAR STRUCTURAL ROOM MATRIX SEED (JSON)
              </summary>
              <div className="mt-3">
                <p className="text-[10px] text-slate-400 mb-2 leading-relaxed">
                  Copia esta estructura de semillas lógicas. Nuestro motor procedural leería estas mismas coordenadas para instanciar en tiempo de ejecución los bloques artísticos (paredes, puertas) sin alterar el código de flujo:
                </p>
                <pre className="text-[9px] font-mono text-zinc-500 bg-black/40 border border-slate-950 p-3 rounded max-h-40 overflow-y-auto leading-tight selection:bg-cyan-950/50">
                  {generateProceduralJSON()}
                </pre>
              </div>
            </details>
          </div>

          <div className="text-[10px] font-mono text-slate-500 flex justify-between items-center border-t border-slate-900 pt-3 mt-4">
            <span>Resolución de Celda: 4.0m x 4.0m (Fija)</span>
            <span>Estilo de Rejilla: Ortho Flat Grid Layout</span>
          </div>
        </div>
      </div>
    </div>
  );
}
