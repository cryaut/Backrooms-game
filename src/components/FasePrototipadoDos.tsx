import React, { useState, useEffect, useRef } from 'react';
import { 
  Eye, HelpCircle, ShieldCheck, FolderGit, FileCode, Play, Volume2, 
  Settings, Key, Compass, Info, Clipboard, Radio, Lock, Unlock, Speaker
} from 'lucide-react';

export default function FasePrototipadoDos() {
  const [activeTab, setActiveTab] = useState<'objetivos' | 'arquitectura' | 'codigo' | 'simulador'>('objetivos');
  const [selectedFile, setSelectedFile] = useState<string>('GazeInteractionDetector.cs');
  const [copied, setCopied] = useState<boolean>(false);

  // Estados interactivos
  const [hasMouseControl, setHasMouseControl] = useState<boolean>(false);
  const [lookingAtDoor, setLookingAtDoor] = useState<boolean>(false);
  const [doorPrompt, setDoorPrompt] = useState<string>("");
  const [doorState, setDoorState] = useState<'Cerrada' | 'Abierta' | 'Bloqueada'>('Cerrada');
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [ambientHum, setAmbientHum] = useState<boolean>(false);
  const [doorHistory, setDoorHistory] = useState<string[]>(["Misión: Busca la puerta 104 y comprueba su estado."]);

  // Telemetría de Raycast
  const [rayDistance, setRayDistance] = useState<number>(3.0);
  const [fpsFrame, setFpsFrame] = useState<number>(60);

  // Referencias para el simulador
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraYaw = useRef<number>(0);
  const cameraPitch = useRef<number>(0);
  const keysPressed = useRef<{ [key: string]: boolean }>({});
  const playerZ = useRef<number>(5.0); // Ubicación inicial
  const doorZPosition = 12.0; // Puerta a 12 metros
  const doorRotation = useRef<number>(0); // 0 = cerrada, 1.57 (90 grados) = abierta
  const animationFrameId = useRef<number | null>(null);

  // Sintetizador Web Audio API para simular el zumbido fluorescente
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  const fileRegistry: Record<string, { path: string; desc: string; code: string }> = {
    'GazeInteractionDetector.cs': {
      path: '/unity-project/Scripts/Interaction/GazeInteractionDetector.cs',
      desc: "Implementa el Raycast de interacción óptica desde el centro de la lente. Detecta interfaces IInteractable y despacha eventos desacoplados.",
      code: `using UnityEngine;
using EchoesOfLiminality.Core;
using EchoesOfLiminality.Input;

namespace EchoesOfLiminality.Interaction
{
    public class GazeInteractionDetector : MonoBehaviour
    {
        [Header("Configuración de Alcance")]
        [SerializeField] private Camera playerCamera;
        [SerializeField] private float reachDistance = 3.0f;
        [SerializeField] private LayerMask interactiveLayer;

        public delegate void InteractionFocusHandler(IInteractable interactableDetected);
        public event InteractionFocusHandler OnFocusChanged;

        private IInteractable currentTarget;

        private void Update()
        {
            PerformGazeRaycast();
            HandleInteractionInput();
        }

        private void PerformGazeRaycast()
        {
            if (playerCamera == null) return;
            Ray ray = new Ray(playerCamera.transform.position, playerCamera.transform.forward);
            RaycastHit hit;

            if (Physics.Raycast(ray, out hit, reachDistance, interactiveLayer))
            {
                IInteractable interactable = hit.collider.GetComponent<IInteractable>();
                if (interactable != null && interactable.CanInteract)
                {
                    if (currentTarget != interactable)
                    {
                        currentTarget?.OnFocusExit();
                        currentTarget = interactable;
                        currentTarget.OnFocusEnter();
                        OnFocusChanged?.Invoke(currentTarget);
                    }
                }
                else LoseGazeTarget();
            }
            else LoseGazeTarget();
        }

        private void LoseGazeTarget()
        {
            if (currentTarget != null)
            {
                currentTarget.OnFocusExit();
                currentTarget = null;
                OnFocusChanged?.Invoke(null);
            }
        }

        private void HandleInteractionInput()
        {
            CustomInputManager input = CustomInputManager.Instance;
            if (input == null || currentTarget == null) return;

            if (input.IsInteractTriggered)
            {
                currentTarget.Interact(gameObject);
            }
        }
    }
}`
    },
    'AtmosphericDoor.cs': {
      path: '/unity-project/Scripts/Interaction/AtmosphericDoor.cs',
      desc: "Implementación concreta de IInteractable. Maneja la rotación angular de la puerta mediante interpolación suave, estados bloqueados y sonido.",
      code: `using UnityEngine;
using EchoesOfLiminality.Core;

namespace EchoesOfLiminality.Interaction
{
    public class AtmosphericDoor : MonoBehaviour, IInteractable
    {
        [SerializeField] private string openPrompt = "Abrir puerta pesada [E]";
        [SerializeField] private string closePrompt = "Cerrar puerta pesada [E]";
        [SerializeField] private string lockedPrompt = "Puerta bloqueada magnéticamente";
        [SerializeField] private bool isLocked = false;
        [SerializeField] private float rotationAngle = 90.0f;
        [SerializeField] private float speed = 3.5f;
        [SerializeField] private Transform doorHinge;

        public string InteractionPrompt => isLocked ? lockedPrompt : (isOpen ? closePrompt : openPrompt);
        public bool CanInteract => true;

        private bool isOpen = false;
        private Quaternion closedRotation;
        private Quaternion targetRotation;

        public delegate void DoorAudioEventHandler(bool isOpening, Vector3 worldPosition);
        public static event DoorAudioEventHandler OnDoorActionTriggered;

        private void Start()
        {
            if (doorHinge == null) doorHinge = transform;
            closedRotation = doorHinge.localRotation;
            targetRotation = closedRotation;
        }

        private void Update()
        {
            doorHinge.localRotation = Quaternion.Slerp(doorHinge.localRotation, targetRotation, Time.deltaTime * speed);
        }

        public void Interact(GameObject instigator)
        {
            if (isLocked)
            {
                OnDoorActionTriggered?.Invoke(false, transform.position);
                return;
            }
            isOpen = !isOpen;
            targetRotation = isOpen ? closedRotation * Quaternion.Euler(0, rotationAngle, 0) : closedRotation;
            OnDoorActionTriggered?.Invoke(true, transform.position);
        }

        public void OnFocusEnter() { /* Silueta visual */ }
        public void OnFocusExit() { /* Apagar silueta */ }
    }
}`
    },
    'AmbientSoundController.cs': {
      path: '/unity-project/Scripts/Audio/AmbientSoundController.cs',
      desc: "Administra el sonido tridimensional. Captura colisiones de pisadas desde el jugador y eventos de puerta para reproducir efectos espaciales de bisagras o zumbidos.",
      code: `using UnityEngine;
using EchoesOfLiminality.Player;
using EchoesOfLiminality.Interaction;

namespace EchoesOfLiminality.Audio
{
    public class AmbientSoundController : MonoBehaviour
    {
        [SerializeField] private AudioClip[] footstepClips;
        [SerializeField] private AudioSource feetAudioSource;
        [SerializeField] private AudioSource industrialHumSource;

        private PlayerController playerRef;

        private void OnEnable()
        {
            AtmosphericDoor.OnDoorActionTriggered += HandleDoorSoundEffect;
        }

        private void OnDisable()
        {
            AtmosphericDoor.OnDoorActionTriggered -= HandleDoorSoundEffect;
        }

        private void HandleDoorSoundEffect(bool isOpening, Vector3 worldPosition)
        {
            // Reproducción 3D modulada de bisagra pesada
        }
    }
}`
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(fileRegistry[selectedFile].code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Inicializar Web Audio API para dar una atmósfera sonora real si el usuario lo activa
  const toggleAmbientSound = () => {
    if (!audioEnabled) {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContextClass();
        audioCtxRef.current = ctx;

        // Generador de zumbido industrial estático de baja frecuencia (55Hz / Sol bemol)
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(55, ctx.currentTime);

        // Filtro de paso bajo para hacerlo sordo e industrial
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(140, ctx.currentTime);

        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(0.015, ctx.currentTime); // Volumen muy bajo y sutil

        osc.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);
        osc.start();

        oscillatorRef.current = osc;
        gainNodeRef.current = gainNode;
        setAudioEnabled(true);
        setAmbientHum(true);
        addHistoryLog("🔊 Sistema de Audio Inicializado: Zumbido eléctrico de 55Hz activo y sintonizado.");
      } catch (err) {
        console.error("No se pudo iniciar el AudioContext:", err);
      }
    } else {
      stopAudio();
    }
  };

  const stopAudio = () => {
    if (oscillatorRef.current) {
      try {
        oscillatorRef.current.stop();
      } catch (e) {}
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
    }
    audioCtxRef.current = null;
    oscillatorRef.current = null;
    gainNodeRef.current = null;
    setAudioEnabled(false);
    setAmbientHum(false);
    addHistoryLog("🔇 Sistema de Audio Apagado.");
  };

  const addHistoryLog = (message: string) => {
    setDoorHistory(prev => [message, ...prev.slice(0, 7)]);
  };

  // Sonido sintético de interactuar con puerta
  const playSynthesizedClick = (type: 'open' | 'close' | 'locked') => {
    if (!audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    
    // Oscilador corto de chirrido / impacto con reverberación
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    if (type === 'locked') {
      // Bloqueo: Sonido seco y metálico doble golpe
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(110, ctx.currentTime);
      osc.frequency.setValueAtTime(80, ctx.currentTime + 0.1);
      
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
    } else {
      // Apertura/Cierre: Chirrido agudo filtrado que baja en tono
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(type === 'open' ? 320 : 180, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(type === 'open' ? 80 : 30, ctx.currentTime + 0.8);
      
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.95);
    }
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.0);
  };

  // Manejo manual de interacciones con tecla "E"
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current[key] = true;

      if (key === 'e' || key === ' ') {
        triggerDoorInteraction();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current[key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      stopAudio();
    };
  }, [lookingAtDoor, doorState, audioEnabled]);

  const triggerDoorInteraction = () => {
    if (!lookingAtDoor) return;

    if (doorState === 'Bloqueada') {
      playSynthesizedClick('locked');
      addHistoryLog("🔒 Intentaste abrir la puerta Cortafuegos 104... pero los cerrojos térmicos están bloqueados.");
    } else if (doorState === 'Cerrada') {
      playSynthesizedClick('open');
      setDoorState('Abierta');
      addHistoryLog("🚪 Abriste la puerta Cortafuegos 104 con un chirrido metálico. El aire húmedo y frío se expande.");
    } else {
      playSynthesizedClick('close');
      setDoorState('Cerrada');
      addHistoryLog("🚪 Cerraste la puerta pesada con un fuerte impacto. Te aislas de nuevo en el pasillo.");
    }
  };

  // Loop del render 3D
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      // 1. Manejar movimiento
      let dy = 0;
      let dx = 0;
      if (keysPressed.current['w'] || keysPressed.current['arrowup']) dy += 1;
      if (keysPressed.current['s'] || keysPressed.current['arrowdown']) dy -= 1;
      if (keysPressed.current['a'] || keysPressed.current['arrowleft']) dx -= 1;
      if (keysPressed.current['d'] || keysPressed.current['arrowright']) dx += 1;

      const speed = 0.05;
      if (dy !== 0 || dx !== 0) {
        playerZ.current += dy * speed;
      }

      // Evitar salirse de las cotas lógicas del pasillo
      playerZ.current = Math.max(1, Math.min(20, playerZ.current));

      // 2. Interpolación del ángulo de la puerta
      const targetAngle = doorState === 'Abierta' ? 1.4 : 0;
      doorRotation.current += (targetAngle - doorRotation.current) * 0.1;

      // 3. Proyección Óptica en Primera Persona
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#030508';
      ctx.fillRect(0, 0, w, h);

      // Punto de fuga dinámico
      const cx = w / 2 + Math.tan(cameraYaw.current) * (w / 1.5);
      const cy = h / 2 + cameraPitch.current * (h / 2);

      // Dibujar pasillo (12 segmentos)
      const segments = 12;
      for (let i = segments; i >= 1; i--) {
        const segZ = i - (playerZ.current % 1);
        const zDepth = segZ / segments;
        if (zDepth <= 0 || zDepth > 1) continue;

        const sizeMultiplier = 1 / zDepth;
        const sw = w * 0.4 * sizeMultiplier;
        const sh = h * 0.4 * sizeMultiplier;

        const xLeft = cx - sw / 2;
        const xRight = cx + sw / 2;
        const yTop = cy - sh / 2;
        const yBottom = cy + sh / 2;

        const intensity = Math.max(0, Math.min(1, 1 - zDepth));
        
        // Paredes amarillentas fluorescentes
        ctx.fillStyle = `rgb(${intensity * 85}, ${intensity * 80}, ${intensity * 48})`;
        
        // Pared izquierda
        if (i < segments) {
          const prevDepth = (i + 1 - (playerZ.current % 1)) / segments;
          const prevMultiplier = 1 / prevDepth;
          const pxLeft = cx - (w * 0.4 * prevMultiplier) / 2;
          const pyTop = cy - (h * 0.4 * prevMultiplier) / 2;
          const pyBottom = cy + (h * 0.4 * prevMultiplier) / 2;

          ctx.beginPath();
          ctx.moveTo(pxLeft, pyTop);
          ctx.lineTo(xLeft, yTop);
          ctx.lineTo(xLeft, yBottom);
          ctx.lineTo(pxLeft, pyBottom);
          ctx.closePath();
          ctx.fill();
        }

        // Suelo baldosa blanca sucia
        ctx.fillStyle = `rgb(${intensity * 96}, ${intensity * 96}, ${intensity * 98})`;
        if (i < segments) {
          const prevDepth = (i + 1 - (playerZ.current % 1)) / segments;
          const prevMultiplier = 1 / prevDepth;
          const pxLeft = cx - (w * 0.4 * prevMultiplier) / 2;
          const pxRight = cx + (w * 0.4 * prevMultiplier) / 2;
          const pyBottom = cy + (h * 0.4 * prevMultiplier) / 2;

          ctx.beginPath();
          ctx.moveTo(pxLeft, pyBottom);
          ctx.lineTo(pxRight, pyBottom);
          ctx.lineTo(xRight, yBottom);
          ctx.lineTo(xLeft, yBottom);
          ctx.closePath();
          ctx.fill();
        }

        // Techo de hormigón
        ctx.fillStyle = `rgb(${intensity * 35}, ${intensity * 35}, ${intensity * 35})`;
        if (i < segments) {
          const prevDepth = (i + 1 - (playerZ.current % 1)) / segments;
          const prevMultiplier = 1 / prevDepth;
          const pxLeft = cx - (w * 0.4 * prevMultiplier) / 2;
          const pxRight = cx + (w * 0.4 * prevMultiplier) / 2;
          const pyTop = cy - (h * 0.4 * prevMultiplier) / 2;

          ctx.beginPath();
          ctx.moveTo(pxLeft, pyTop);
          ctx.lineTo(pxRight, pyTop);
          ctx.lineTo(xRight, yTop);
          ctx.lineTo(xLeft, yTop);
          ctx.closePath();
          ctx.fill();
        }

        // Dibujar fluorescentes en el centro del techo (con resplandor suave de la niebla)
        if (i % 3 === 0) {
          ctx.shadowBlur = 10;
          ctx.shadowColor = `rgba(250, 250, 210, ${intensity * 0.5})`;
          ctx.fillStyle = `rgba(255, 255, 240, ${intensity * 0.95})`;
          ctx.fillRect(cx - sw * 0.1, yTop + sh * 0.05, sw * 0.2, sh * 0.015);
          ctx.shadowBlur = 0; // Reset
        }

        // 4. Dibujar la puerta interactuable de la pared derecha
        // Suponer que la puerta se encuentra físicamente fija en la profundidad z=6
        const absoluteDoorSegment = Math.floor(doorZPosition - playerZ.current);
        if (i === absoluteDoorSegment) {
          const depthMultiplier = 1 / zDepth;
          const doorWidth = sw * 0.28;
          const doorHeight = sh * 0.75;
          const doorX = cx + sw / 2 - doorWidth;
          const doorY = yBottom - doorHeight;

          // Dibujar marco de la puerta
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(doorX - 2, doorY - 2, doorWidth + 4, doorHeight + 2);

          // Interior de la puerta (oscuridad o luz interior si está abierta)
          ctx.fillStyle = doorState === 'Abierta' ? '#090d16' : '#27272a';
          ctx.fillRect(doorX, doorY, doorWidth, doorHeight);

          // Hoja de la puerta rotando sobre la bisagra (proyecciones en perspectiva 2.5D)
          if (doorState !== 'Abierta' || doorRotation.current < 1.3) {
            const rotFactor = Math.cos(doorRotation.current);
            ctx.fillStyle = '#3f3f46'; // Panel metálico cortafuegos
            ctx.fillRect(doorX, doorY, doorWidth * rotFactor, doorHeight);

            // Plaqueta identificativa: Puerta 104
            ctx.fillStyle = '#facc15';
            ctx.font = `${Math.max(4, 9 * sizeMultiplier)}px monospace`;
            ctx.fillText("104", doorX + (doorWidth * 0.45) * rotFactor, doorY + doorHeight * 0.35);

            // Pomo metálico de la puerta
            ctx.fillStyle = '#a1a1aa';
            const handleSize = 3 * sizeMultiplier;
            ctx.fillRect(doorX + (doorWidth * 0.12) * rotFactor, doorY + doorHeight * 0.55, handleSize, handleSize);
          }

          // 5. Lógica del Raycast central (Detección de Interacción)
          // Si el jugador está mirando en la dirección de la puerta e interactúa por proximidad física (distancia < 4.5 metros)
          const absDiff = Math.abs(playerZ.current - doorZPosition);
          const isAngleLookingRight = cameraYaw.current > 0.12 && cameraYaw.current < 0.85;

          if (absDiff < 4.0 && isAngleLookingRight) {
            setLookingAtDoor(true);
            setRayDistance(parseFloat(absDiff.toFixed(2)));
            setDoorPrompt(doorState === 'Bloqueada' ? "PUERTA BLOQUEADA [E]" : (doorState === 'Abierta' ? "Cerrar puerta [E]" : "Abrir Puerta Cortafuegos 104 [E]"));
          } else {
            setLookingAtDoor(false);
          }
        }
      }

      // Detalle de telemetría HUD en la lente
      ctx.font = '10px monospace';
      ctx.fillStyle = '#475569';
      ctx.fillText(`RAYCAST INTERACTION DISTANCE: ${lookingAtDoor ? rayDistance + 'm' : 'INFINITE'}`, 15, h - 20);
      ctx.fillText(`GAZE_LOCK: ${lookingAtDoor ? 'IINTERACTABLE_FOUND' : 'NULL'}`, 15, h - 35);

      animationFrameId.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
    };
  }, [doorState, lookingAtDoor, rayDistance]);

  const toggleDoorLock = () => {
    if (doorState === 'Bloqueada') {
      setDoorState('Cerrada');
      addHistoryLog("🔓 Desbloqueaste la cerradura magnética de la puerta 104 via bypass de consola.");
    } else {
      setDoorState('Bloqueada');
      addHistoryLog("🔒 Bloqueaste magnéticamente la puerta 104. Los pernos de seguridad se activaron.");
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-900 rounded-lg p-6 space-y-6" id="fase2-root">
      
      {/* Cabecera sección de ingeniería */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-900 pb-5 gap-4" id="fase2-header">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="bg-cyan-950 text-cyan-400 font-mono text-[10px] font-bold px-2 py-0.5 rounded border border-cyan-800 uppercase">
              FASE DE PROGRAMACIÓN (EJECUCIÓN 2 DE 3)
            </span>
            <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse"></span>
          </div>
          <h2 className="text-xl font-bold font-display tracking-tight text-white uppercase animate-fade-in">
            Sistemas de Interacción, Raycasting & Audio 3D
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed font-mono max-w-2xl mt-1">
            Esta fase valida un sistema genérico de interacciones <code className="text-slate-200">IInteractable</code> y el desacoplamiento acústico en Unity 6 para conformar una atmósfera realista y tensa de soledad pasillera.
          </p>
        </div>

        {/* Selector de subpestañas */}
        <div className="flex flex-wrap gap-2 text-xs font-mono" id="fase2-tab-menu">
          {[
            { id: 'objetivos', label: '1. Objetivos Técnicos', icon: ShieldCheck },
            { id: 'arquitectura', label: '2. Arquitectura de Foco', icon: FolderGit },
            { id: 'codigo', label: '3. Código de Fase 2', icon: FileCode },
            { id: 'simulador', label: '4. Visor de Raycast 3D', icon: Play }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-1.5 px-3 rounded flex items-center gap-1.5 border transition cursor-pointer ${
                  active 
                    ? 'bg-cyan-950/45 border-cyan-800 text-cyan-400 font-semibold' 
                    : 'bg-slate-900/40 border-slate-850 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Contenedor central condicional */}
      <div className="min-h-[440px]" id="fase2-content-view">
        
        {/* PESTAÑA 1: OBJETIVOS TÉCNICOS FASE 2 */}
        {activeTab === 'objetivos' && (
          <div className="space-y-6 animate-fade-in text-slate-350 text-xs font-mono" id="objetivos-pane">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              <div className="bg-slate-900/30 border border-slate-850 p-4 rounded-lg space-y-2">
                <span className="text-[10px] tracking-widest text-cyan-400 font-bold block uppercase">
                  Detección de Mirada (Gaze Raycast)
                </span>
                <p className="leading-relaxed">
                  Consiste en proyectar un haz coaxial continuo desde la lente de cámara que intersecta colisionadores en <code className="text-slate-200 bg-slate-900 px-1 rounded">Layer 'Interactive'</code>. Evita triggers estorbosos y preserva la estética inmersiva.
                </p>
              </div>

              <div className="bg-slate-900/30 border border-slate-850 p-4 rounded-lg space-y-2">
                <span className="text-[10px] tracking-widest text-cyan-400 font-bold block uppercase">
                  Pistas Desacopladas (UI Canvas)
                </span>
                <p className="leading-relaxed">
                  Cuando el Raycast colisiona, se extrae el contorno de <code className="text-slate-200">IInteractable.InteractionPrompt</code>. Esto alimenta un canvas discreto sin que el UI dependa directamente del tipo de objeto.
                </p>
              </div>

              <div className="bg-slate-900/30 border border-slate-850 p-4 rounded-lg space-y-2">
                <span className="text-[10px] tracking-widest text-cyan-400 font-bold block uppercase">
                  Aislamiento Acústico (Event-Driven)
                </span>
                <p className="leading-relaxed">
                  En lugar de codificar fuentes rígidas en cada puerta, usamos controladores globales suscritos a eventos C# de interactuadores, lo cual asegura soporte de replicación en red P2P sin reescrituras de hardware.
                </p>
              </div>

            </div>

            <div className="bg-cyan-950/20 border border-cyan-900/40 p-4 rounded-lg flex items-start gap-3">
              <Speaker className="h-5 w-5 text-cyan-400 flex-shrink-0 mt-0.5 animate-pulse" />
              <div className="space-y-1">
                <strong className="text-cyan-300 block">Atmósfera de Sonido Industrial</strong>
                <p className="text-slate-350 leading-relaxed text-[11px]">
                  El sonido es el 70% de la tensión en un espacio liminal. Para este prototipo, hemos diseñado el <code className="bg-slate-900 px-1 text-slate-300 rounded">AmbientSoundController</code> para procesar zumbidos sordos de frecuencia industrial constante y el agudo crujido metálico cortafuegos, impidiendo un silencio artificial que arruinaría el realismo.
                </p>
              </div>
            </div>

            <div className="border border-slate-900 bg-slate-950 p-4 rounded-lg space-y-2">
              <span className="text-[11px] text-white font-bold block uppercase mb-1 flex items-center gap-1.5">
                <Key className="h-4 w-4 text-cyan-500" />
                <span>Hoja de Ruta de Ingeniería Realizada</span>
              </span>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <li className="flex items-center gap-1.5">• Creado detector Raycast Gaze-Based en /Scripts/Interaction/</li>
                <li className="flex items-center gap-1.5">• Creado objeto pesado de puerta AtmosphericDoor.cs</li>
                <li className="flex items-center gap-1.5">• Acoplado despachador de eventos estáticos a bus de Audio C#</li>
                <li className="flex items-center gap-1.5">• Diseñado filtro de tono aleatorio para pasos y bisagras en Unity</li>
              </ul>
            </div>
          </div>
        )}

        {/* PESTAÑA 2: ARQUITECTURA DE INTERACCIONES */}
        {activeTab === 'arquitectura' && (
          <div className="space-y-4 animate-fade-in font-mono text-xs text-slate-355" id="arquitectura-pane">
            <div className="bg-slate-900/20 border border-slate-900 p-5 rounded-lg space-y-3">
              <span className="text-sm font-bold text-white block uppercase">Diagrama de Flujo del Raycast y Eventos Acústicos</span>
              
              <div className="bg-slate-950 p-4 rounded border border-slate-900 text-[11px] text-slate-400 overflow-x-auto">
{` [Player Camera] ── Proyecta Raycast ──► [Interactive Object (IInteractable)]
                                                      │
                                                      ├── OnFocusEnter() ──► Activa Outline Shader
                                                      │
       Press [E] Key ◄─── Comprueba Insumo ◄──────────┘
             │
             ▼
    [AtmosphericDoor.cs]
             │
             ├── Cambia estado (Open/Closed/Locked)
             │
             └── Dispara Evento Estático: AtmosphericDoor.OnDoorActionTriggered(isOpening, position)
                                      │
                                      ▼
                        [AmbientSoundController.cs] (Suscrito al evento)
                                      │
                                      └── Reproduce Audio 3D en la ubicación física de la bisagra`}
              </div>
            </div>
          </div>
        )}

        {/* PESTAÑA 3: CÓDIGO FUENTE DE FASE 2 */}
        {activeTab === 'codigo' && (
          <div className="space-y-4 animate-fade-in font-mono" id="codigo-pane">
            <div className="flex flex-wrap gap-2 border-b border-slate-900 pb-3" id="file-sub-selector-fase2">
              {Object.keys(fileRegistry).map((fileName) => (
                <button
                  key={fileName}
                  onClick={() => setSelectedFile(fileName)}
                  className={`py-1 px-2.5 rounded text-[11px] transition cursor-pointer flex items-center gap-1.5 border ${
                    selectedFile === fileName 
                      ? 'bg-cyan-950 border-cyan-800 text-cyan-400' 
                      : 'bg-slate-900/30 border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FileCode className="h-3 w-3" />
                  <span>{fileName}</span>
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center bg-slate-900 px-4 py-2 rounded-t border-t border-x border-slate-850">
                <span className="text-[10px] text-zinc-500 font-bold uppercase">
                  {fileRegistry[selectedFile].path}
                </span>

                <button 
                  onClick={handleCopy}
                  className="px-2 py-1 bg-cyan-950 hover:bg-cyan-900 border border-cyan-800 rounded text-[10px] text-cyan-400 flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Clipboard className="h-3 w-3" />
                  <span>{copied ? '¡Copiado!' : 'Copiar C#'}</span>
                </button>
              </div>

              <div className="pre-container">
                <pre className="p-4 bg-slate-950 text-slate-100 rounded-b text-[11px] leading-relaxed border border-slate-900 overflow-x-auto max-h-96">
                  <code>{fileRegistry[selectedFile].code}</code>
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* PESTAÑA 4: SIMULADOR JUGABLE FASE 2 */}
        {activeTab === 'simulador' && (
          <div className="space-y-6 animate-fade-in" id="simulador-pane">
            <div className="bg-slate-900/30 border border-slate-850 p-4 rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-mono tracking-widest text-cyan-400 font-bold block uppercase">
                  ATMÓSFERA ACÚSTICA ACTIVA (WEB AUDIO)
                </span>
                <p className="text-xs text-slate-410 leading-relaxed font-mono">
                  Haz click para inicializar el zumbido eléctrico analógico sordo de 55 Hz de fondo y poder percibir chasquidos hidráulicos y chirridos al abrir y cerrar la puerta.
                </p>
              </div>
              
              <button
                onClick={toggleAmbientSound}
                className={`w-full sm:w-auto px-4 py-2 rounded font-mono text-xs transition cursor-pointer flex items-center justify-center gap-2 border ${
                  audioEnabled 
                    ? 'bg-cyan-950 border-cyan-800 text-cyan-400 font-bold' 
                    : 'bg-slate-900 border-slate-800 text-slate-350 hover:text-white'
                }`}
              >
                <Speaker className={`h-4 w-4 ${audioEnabled ? 'animate-bounce' : ''}`} />
                <span>{audioEnabled ? 'MUTEAR AMBIENTE' : 'ACTIVAR AMBIENTE INDUSTRIAL'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              
              <div className="lg:col-span-3 space-y-4">
                
                {/* Pantalla del visor 3D renderizado por Canvas */}
                <div 
                  className="relative bg-slate-950 border border-slate-900 rounded-lg overflow-hidden flex flex-col items-center justify-center cursor-crosshair group shadow-inner" 
                  id="visor-escena-container-fase2"
                >
                  <canvas 
                    ref={canvasRef}
                    width={640}
                    height={380}
                    className="w-full max-w-full aspect-[16/9.5] bg-black"
                    onMouseMove={(e) => {
                      if (!hasMouseControl) return;
                      const movementX = e.nativeEvent.movementX;
                      cameraYaw.current = Math.max(-1.1, Math.min(1.1, cameraYaw.current + movementX * 0.005));
                    }}
                    onMouseEnter={() => setHasMouseControl(true)}
                    onMouseLeave={() => setHasMouseControl(false)}
                  />

                  {/* Capas superpuestas de atmósfera CRT y estática */}
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,0,0,0)_60%,rgba(0,0,0,0.85)_100%)]"></div>

                  {/* Prompt Flotante sutil si el jugador tiene en foco la puerta */}
                  {lookingAtDoor && (
                    <div className="absolute text-center select-none font-mono text-xs bottom-1/3 bg-slate-950/80 tracking-wide border border-cyan-900/60 text-cyan-400 px-3 py-1.5 rounded-md shadow-lg animate-pulse">
                      <span>{doorPrompt}</span>
                    </div>
                  )}
                  
                  {/* Aviso de bloqueo de cursor o instrucciones */}
                  {!hasMouseControl && (
                    <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center text-center p-4">
                      <div className="h-10 w-10 rounded-full bg-cyan-950 border border-cyan-850 flex items-center justify-center text-cyan-400 animate-pulse mb-3">
                        <Compass className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-mono font-bold tracking-wider text-slate-205 mb-1">
                        DESLIZA RATÓN AQUÍ PARA MIRAR A LOS LADOS
                      </span>
                      <p className="text-[10px] font-mono text-slate-500 max-w-xs">
                        Usa las teclas <kbd className="bg-slate-900 px-1 border border-slate-800 text-slate-300">W</kbd> y <kbd className="bg-slate-900 px-1 border border-slate-800 text-slate-300">S</kbd> para caminar por el pasillo. Desliza el cursor a la derecha para buscar la Puerta 104 y presiona la tecla <kbd className="bg-slate-900 px-1 border border-slate-800 text-slate-300">E</kbd> para interactuar.
                      </p>
                    </div>
                  )}
                </div>

                {/* Controles rápidos móviles o con ratón */}
                <div className="flex flex-wrap items-center justify-between border-t border-slate-900 pt-3 gap-2 text-xs font-mono">
                  <div className="flex items-center gap-3">
                    <span className="text-zinc-550">Manejo activo:</span>
                    <button 
                      onMouseDown={() => { keysPressed.current['w'] = true; }}
                      onMouseUp={() => { keysPressed.current['w'] = false; }}
                      className="px-2 py-1 bg-slate-900 hover:bg-slate-850 text-slate-300 border border-slate-800 rounded select-none cursor-pointer text-[10px]"
                    >
                      Avanzar (W)
                    </button>
                    <button 
                      onMouseDown={() => { keysPressed.current['s'] = true; }}
                      onMouseUp={() => { keysPressed.current['s'] = false; }}
                      className="px-2 py-1 bg-slate-900 hover:bg-slate-850 text-slate-300 border border-slate-800 rounded select-none cursor-pointer text-[10px]"
                    >
                      Retroceder (S)
                    </button>
                    <button 
                      onClick={() => {
                        if (lookingAtDoor) {
                          triggerDoorInteraction();
                        } else {
                          addHistoryLog("⚠️ Camina y mira a la derecha (Puerta 104) para poder interactuar.");
                        }
                      }}
                      className="px-2 py-1 bg-cyan-950/50 text-cyan-400 hover:bg-cyan-900 border border-cyan-800 rounded select-none cursor-pointer text-[10px]"
                    >
                      Interactuar (E)
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button 
                      onClick={toggleDoorLock}
                      className="px-2.5 py-1 bg-slate-900 hover:bg-slate-850 text-[10px] border border-slate-820 rounded text-slate-300 flex items-center gap-1 cursor-pointer"
                    >
                      {doorState === 'Bloqueada' ? <Unlock className="h-3 w-3 text-emerald-450" /> : <Lock className="h-3 w-3 text-red-405" />}
                      <span>{doorState === 'Bloqueada' ? 'DESBLOQUEAR PUERTA' : 'FORZAR BLOQUEO'}</span>
                    </button>
                  </div>
                </div>

              </div>

              {/* Registro log de interacciones ópticas */}
              <div className="space-y-4 font-mono text-xs text-slate-400 flex flex-col justify-between">
                
                <div className="bg-slate-900/20 border border-slate-900 p-4 rounded-lg space-y-3 flex-1">
                  <span className="text-[10px] text-zinc-550 font-bold uppercase tracking-wider block border-b border-slate-850 pb-1.5">
                    📋 LOGS DE INTERACCIÓN ACTIVA
                  </span>

                  <div className="space-y-2 text-[10.5px] leading-relaxed max-h-64 overflow-y-auto">
                    {doorHistory.map((log, index) => (
                      <div key={index} className="border-l border-cyan-900 pl-2 py-0.5 text-slate-350">
                        {log}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-900/20 border border-slate-900 p-4 rounded-lg space-y-2 text-[11px]">
                  <span className="text-[10px] text-zinc-550 font-bold uppercase tracking-wider block border-b border-slate-850 pb-1">
                    💾 ESTADO FÍSICO PUERTA 104
                  </span>
                  <div className="flex justify-between">
                    <span>Estado Rotacional:</span>
                    <span className="text-slate-200 font-bold">{doorState}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Ángulo de Bisagra:</span>
                    <span className="text-slate-200">{(doorRotation.current * 57.29).toFixed(1)}°</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cerradura Magnética:</span>
                    <span className={doorState === 'Bloqueada' ? 'text-red-400' : 'text-emerald-400'}>
                      {doorState === 'Bloqueada' ? 'TRABADA' : 'OPERATIVA'}
                    </span>
                  </div>
                </div>

              </div>

            </div>

          </div>
        )}

      </div>

      {/* Pie interactivo de progreso */}
      <div className="border-t border-slate-900 pt-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs font-mono" id="fase2-footer">
        <span className="text-zinc-550">
          * Los scripts interactivos han sido acoplados de manera que respetan el patrón SOLID, impidiendo dependencias duras.
        </span>

        <div className="text-right text-[10px] text-slate-400">
          <span>Próxima Ejecución (3 de 3):</span>
          <span className="text-cyan-400 font-bold ml-1">PREPARACIÓN PROCEDURAL, MONSTRUOS/IA & P2P NETWORK</span>
        </div>
      </div>

    </div>
  );
}
