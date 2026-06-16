import React, { useState, useEffect, useRef } from 'react';
import { 
  Terminal, ShieldCheck, FolderGit, FileCode, Play, Pause, RefreshCw, 
  Eye, Move, Compass, ShieldAlert, FileText, ArrowRight, Clipboard, ChevronRight, HelpCircle
} from 'lucide-react';

export default function FasePrototipadoUno() {
  const [activeTab, setActiveTab] = useState<'objetivos' | 'arquitectura' | 'codigo' | 'simulador'>('objetivos');
  const [selectedFile, setSelectedFile] = useState<string>('PlayerController.cs');
  const [copied, setCopied] = useState<boolean>(false);

  // Estados de simulación física del canvas 3D
  const [simActive, setSimActive] = useState<boolean>(true);
  const [hasMouseControl, setHasMouseControl] = useState<boolean>(false);
  const [holdingBreath, setHoldingBreath] = useState<boolean>(false);
  const [flickerActive, setFlickerActive] = useState<boolean>(false);
  const [tensionMeter, setTensionMeter] = useState<number>(30); // 0-100%
  const [stepCount, setStepCount] = useState<number>(0);
  const [isWalking, setIsWalking] = useState<boolean>(false);

  // Referencias para el render 3D
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysPressed = useRef<{ [key: string]: boolean }>({});
  const cameraYaw = useRef<number>(0); // Rotación horizontal
  const cameraPitch = useRef<number>(0); // Rotación vertical
  const playerZ = useRef<number>(0); // Posición longitudinal en el pasillo
  const playerX = useRef<number>(0); // Desviación lateral
  const bobPhase = useRef<number>(0);
  const animationFrameId = useRef<number | null>(null);

  // Archivos de código real grabados en el sistema
  const fileRegistry: Record<string, { path: string; desc: string; code: string }> = {
    'PlayerController.cs': {
      path: '/unity-project/Scripts/Player/PlayerController.cs',
      desc: "Controlador físico para Unity 6. Administra movimiento inercial WASD, gravedad progresiva y eventos de pisadas basadas en el estado biomecánico.",
      code: `using UnityEngine;
using EchoesOfLiminality.Input;

namespace EchoesOfLiminality.Player
{
    [RequireComponent(typeof(CharacterController))]
    public class PlayerController : MonoBehaviour
    {
        [Header("Configuración de Velocidades")]
        [SerializeField] private float walkSpeed = 3.2f;
        [SerializeField] private float exhaustedWalkSpeed = 1.6f;
        [SerializeField] private float runSpeed = 5.5f;
        [SerializeField] private float accelerationSpeed = 8.5f;

        [Header("Físicas y Gravedad")]
        [SerializeField] private float gravityValue = -18.0f;
        [SerializeField] private Transform groundCheck;
        [SerializeField] private float groundDistance = 0.35f;
        [SerializeField] private LayerMask groundMask;

        public enum MovementState { Idle, Walking, Running, Exhausted }
        public MovementState CurrentState { get; private set; } = MovementState.Idle;

        private CharacterController characterController;
        private Vector3 currentVelocity;
        private Vector3 smoothedMovementVector;
        private bool isGrounded;

        public delegate void FootstepEventHandler(float intensity, bool isRunning);
        public event FootstepEventHandler OnFootstepTriggered;

        private float footstepTimer = 0f;
        [SerializeField] private float footstepIntervalWalk = 0.65f;

        private void Awake() => characterController = GetComponent<CharacterController>();

        private void Start()
        {
            Cursor.lockState = CursorLockMode.Locked;
            Cursor.visible = false;
        }

        private void Update()
        {
            CheckIsGrounded();
            HandleGravityAndSurfaces();
            HandlePhysicsMovement();
            CalculateFootstepsCadence();
        }

        private void CheckIsGrounded()
        {
            if (groundCheck != null)
                isGrounded = Physics.CheckSphere(groundCheck.position, groundDistance, groundMask);
            else
                isGrounded = characterController.isGrounded;

            if (isGrounded && currentVelocity.y < 0)
                currentVelocity.y = -2f;
        }

        private void HandleGravityAndSurfaces()
        {
            if (!isGrounded)
                currentVelocity.y += gravityValue * Time.deltaTime;
            characterController.Move(currentVelocity * Time.deltaTime);
        }

        private void HandlePhysicsMovement()
        {
            CustomInputManager input = CustomInputManager.Instance;
            if (input == null) return;

            Vector3 targetDirection = transform.forward * input.MovementInput.y + transform.right * input.MovementInput.x;
            float targetSpeed = walkSpeed;

            if (input.MovementInput.magnitude > 0.1f)
            {
                if (input.IsHoldBreathPressed)
                {
                    CurrentState = MovementState.Exhausted;
                    targetSpeed = exhaustedWalkSpeed;
                }
                else
                {
                    CurrentState = MovementState.Walking;
                    targetSpeed = walkSpeed;
                }
            }
            else
            {
                CurrentState = MovementState.Idle;
                targetSpeed = 0f;
            }

            smoothedMovementVector = Vector3.Lerp(smoothedMovementVector, targetDirection * targetSpeed, Time.deltaTime * accelerationSpeed);
            characterController.Move(smoothedMovementVector * Time.deltaTime);
        }

        private void CalculateFootstepsCadence()
        {
            if (CurrentState == MovementState.Idle || !isGrounded) return;

            footstepTimer += Time.deltaTime;
            if (footstepTimer >= footstepIntervalWalk)
            {
                footstepTimer = 0f;
                OnFootstepTriggered?.Invoke(0.55f, false);
            }
        }
    }
}`
    },
    'CameraController.cs': {
      path: '/unity-project/Scripts/Player/CameraController.cs',
      desc: "Gestión de focalización visual en primera persona. Controla la rotación de cámara con limitador de ángulo, balanceo procedimental (Headbobbing) y zoom inmersivo.",
      code: `using UnityEngine;
using EchoesOfLiminality.Input;

namespace EchoesOfLiminality.Player
{
    public class CameraController : MonoBehaviour
    {
        [Header("Referencias de Jerarquía")]
        [SerializeField] private Transform playerBody;
        [SerializeField] private Camera playerCamera;

        [Header("Sensibilidades de Mirada")]
        [SerializeField] private float lookSensitivityMultiplier = 15.0f;
        [SerializeField] private float verticalClampMin = -80f;
        [SerializeField] private float verticalClampMax = 80f;

        [Header("Headbobbing Fisiológico")]
        [SerializeField] private bool allowHeadbob = true;
        [SerializeField] private float bobFrequency = 8.5f;
        [SerializeField] private float bobHorizontalAmount = 0.04f;
        [SerializeField] private float bobVerticalAmount = 0.05f;

        [Header("FOV Dinámico (Focalización o Miedo)")]
        [SerializeField] private float standardFieldOfView = 65f;
        [SerializeField] private float holdBreathFieldOfView = 53f;
        [SerializeField] private float fovTransitionSpeed = 4.0f;

        private float xRotation = 0f;
        private float bobTimer = 0f;
        private Vector3 cameraDefaultLocalPosition;

        private void Start()
        {
            if (playerCamera == null) playerCamera = GetComponentInChildren<Camera>();
            if (playerCamera != null)
            {
                cameraDefaultLocalPosition = playerCamera.transform.localPosition;
            }
        }

        private void Update()
        {
            HandleCameraRotation();
            if (allowHeadbob && playerCamera != null) ApplyProceduralHeadbob();
            if (playerCamera != null) ApplyTunnelVisionFieldOfView();
        }

        private void HandleCameraRotation()
        {
            CustomInputManager input = CustomInputManager.Instance;
            if (input == null) return;

            float mouseX = input.LookInput.x * lookSensitivityMultiplier * Time.deltaTime;
            float mouseY = input.LookInput.y * lookSensitivityMultiplier * Time.deltaTime;

            xRotation -= mouseY;
            xRotation = Mathf.Clamp(xRotation, verticalClampMin, verticalClampMax);

            if (playerCamera != null) playerCamera.transform.localRotation = Quaternion.Euler(xRotation, 0f, 0f);
            if (playerBody != null) playerBody.Rotate(Vector3.up * mouseX);
        }

        private void ApplyProceduralHeadbob()
        {
            CustomInputManager input = CustomInputManager.Instance;
            if (input == null) return;

            float speedMagnitude = input.MovementInput.magnitude;
            if (speedMagnitude > 0.1f)
            {
                bobTimer += Time.deltaTime * bobFrequency;
                float horizontalOffset = Mathf.Cos(bobTimer) * bobHorizontalAmount;
                float verticalOffset = Mathf.Sin(bobTimer * 2f) * bobVerticalAmount;

                playerCamera.transform.localPosition = new Vector3(
                    cameraDefaultLocalPosition.x + horizontalOffset,
                    cameraDefaultLocalPosition.y + verticalOffset,
                    cameraDefaultLocalPosition.z
                );
            }
            else
            {
                playerCamera.transform.localPosition = Vector3.Lerp(playerCamera.transform.localPosition, cameraDefaultLocalPosition, Time.deltaTime * 5f);
            }
        }

        private void ApplyTunnelVisionFieldOfView()
        {
            CustomInputManager input = CustomInputManager.Instance;
            if (input == null) return;

            float targetFOV = input.IsHoldBreathPressed ? holdBreathFieldOfView : standardFieldOfView;
            playerCamera.fieldOfView = Mathf.Lerp(playerCamera.fieldOfView, targetFOV, Time.deltaTime * fovTransitionSpeed);
        }
    }
}`
    },
    'CustomInputManager.cs': {
      path: '/unity-project/Scripts/Input/CustomInputManager.cs',
      desc: "Abstrae los periféricos de entrada. Permite intercambiar controles táctiles para móvil o red local de forma aislada de la clase de comportamiento física.",
      code: `using UnityEngine;

namespace EchoesOfLiminality.Input
{
    public class CustomInputManager : MonoBehaviour
    {
        public static CustomInputManager Instance { get; private set; }

        public Vector2 MovementInput { get; private set; }
        public Vector2 LookInput { get; private set; }
        public bool IsHoldBreathPressed { get; private set; }
        public bool IsInteractTriggered { get; private set; }

        private void Awake()
        {
            if (Instance != null && Instance != this) { Destroy(gameObject); return; }
            Instance = this;
            DontDestroyOnLoad(gameObject);
        }

        private void Update()
        {
            float moveX = UnityEngine.Input.GetAxisRaw("Horizontal");
            float moveY = UnityEngine.Input.GetAxisRaw("Vertical");
            MovementInput = new Vector2(moveX, moveY).normalized;

            float lookX = UnityEngine.Input.GetAxis("Mouse X");
            float lookY = UnityEngine.Input.GetAxis("Mouse Y");
            LookInput = new Vector2(lookX, lookY);

            IsHoldBreathPressed = UnityEngine.Input.GetKey(KeyCode.LeftShift);
            IsInteractTriggered = UnityEngine.Input.GetKeyDown(KeyCode.E);
        }
    }
}`
    },
    'LiminalInterfaces.cs': {
      path: '/unity-project/Scripts/Core/LiminalInterfaces.cs',
      desc: "Contratos SOLID centrales que dictaminan cómo se insertarán las futuras celdas procedurales, monstruos patrullantes y replicación de sockets locales P2P.",
      code: `using UnityEngine;

namespace EchoesOfLiminality.Core
{
    public interface IInteractable
    {
        string InteractionPrompt { get; }
        bool CanInteract { get; }
        void OnFocusEnter();
        void OnFocusExit();
        void Interact(GameObject instigator);
    }

    public interface ILiminalCell
    {
        string CellID { get; }
        Transform[] ConnectionPoints { get; }
        void InitializeProceduralState(int seed);
    }

    public interface IEntityStateController
    {
        void AlertStateChanged(float currentFearValue);
        void SetTarget(Transform targetTransform);
    }

    public interface INetworkSynchronizable
    {
        uint NetworkID { get; }
        bool IsLocalOwner { get; }
        void OnReceiveStateUpdate(Vector3 position, Quaternion rotation, byte entityState);
    }
}`
    }
  };

  // Copiar código al portapapeles
  const handleCopy = () => {
    navigator.clipboard.writeText(fileRegistry[selectedFile].code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Escucha de teclado para el simulador
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current[key] = true;
      if (key === 'shift') {
        setHoldingBreath(true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current[key] = false;
      if (key === 'shift') {
        setHoldingBreath(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Loop de la simulación del Canvas 3D
  useEffect(() => {
    if (!simActive) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let localFrame = 0;
    let flickerTimer = 0;

    const render = () => {
      localFrame++;
      
      // 1. Manejar movimiento analógico simulado
      let dy = 0;
      let dx = 0;
      if (keysPressed.current['w'] || keysPressed.current['arrowup']) dy += 1;
      if (keysPressed.current['s'] || keysPressed.current['arrowdown']) dy -= 1;
      if (keysPressed.current['a'] || keysPressed.current['arrowleft']) dx -= 1;
      if (keysPressed.current['d'] || keysPressed.current['arrowright']) dx += 1;

      // Rotación con teclado (como alternativa si no hay puntero bloqueado)
      if (keysPressed.current['q']) cameraYaw.current -= 0.03;
      if (keysPressed.current['e']) cameraYaw.current += 0.03;

      // Velocidad física con fatiga
      const currentSpeed = holdingBreath ? 0.04 : 0.08;
      
      if (dy !== 0 || dx !== 0) {
        setIsWalking(true);
        // Avanzar por el plano Z relativo al ángulo
        const rad = cameraYaw.current;
        playerZ.current += (dy * Math.cos(rad) - dx * Math.sin(rad)) * currentSpeed;
        playerX.current += (dy * Math.sin(rad) + dx * Math.cos(rad)) * currentSpeed;
        
        // Frecuencia de pasos dependiente de aguantar aire
        const speedFactor = holdingBreath ? 0.05 : 0.1;
        bobPhase.current += speedFactor;

        // Disparador visual de pasos
        if (Math.sin(bobPhase.current) < -0.9 && localFrame % 8 === 0) {
          setStepCount(prev => prev + 1);
          setTensionMeter(prev => Math.min(100, Math.max(10, prev + (holdingBreath ? -2 : 1))));
        }
      } else {
        setIsWalking(false);
        // Desaceleración
        bobPhase.current = Math.sin(bobPhase.current) * 0.8;
      }

      // 2. Simular parpadeo eléctrico de luces de pasillo (Tensión ambiental fluctuante)
      flickerTimer++;
      if (flickerTimer > (flickerActive ? 12 : 210)) {
        flickerTimer = 0;
        const triggerFlicker = Math.random() > 0.65;
        setFlickerActive(triggerFlicker);
      }

      // Incremento lento de tensión pasiva por el vacío
      if (localFrame % 180 === 0) {
        setTensionMeter(prev => Math.min(95, prev + 1));
      }

      // 3. Renderizado del Entorno 3D (Proyección Directa de Perspectiva Convergente)
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#05070c'; // Fondo negro profundo (vacío liminal)
      ctx.fillRect(0, 0, w, h);

      // Vanishing point dependiente del Yaw/Pitch del jugador
      const cx = w / 2 + Math.tan(cameraYaw.current) * (w / 1.5) - playerX.current * 40;
      const cy = h / 2 + cameraPitch.current * (h / 2) + Math.sin(bobPhase.current) * (isWalking ? 4 : 0.4);

      // Ajuste dinámico de campo de visión (FOV zoom con Hold Breath)
      const fovFactor = holdingBreath ? 1.4 : 1.0;

      // Dibujar pasillo infinito (15 segmentos proyectados)
      const segments = 16;
      for (let i = segments; i >= 1; i--) {
        // Fracción logarítmica para crear efecto de túnel infinito
        const zDepth = (i - (playerZ.current % 1)) / segments;
        if (zDepth <= 0 || zDepth > 1) continue;

        // Tamaño del segmento proyectado
        const sizeMultiplier = (1 / zDepth) * fovFactor;
        const sw = w * 0.45 * sizeMultiplier;
        const sh = h * 0.45 * sizeMultiplier;

        // Esquinas proyectadas
        const xLeft = cx - sw / 2;
        const xRight = cx + sw / 2;
        const yTop = cy - sh / 2;
        const yBottom = cy + sh / 2;

        // Intensidad luminosa atenuada por distancia (Niebla de profundidad realista)
        const intensity = Math.max(0, Math.min(1, 1 - zDepth));
        const colorVal = Math.floor(intensity * 140);
        
        // Parpadeo aplicado a la luz fluorescente del techo
        const lightValue = flickerActive && i % 4 === 0 
          ? Math.floor(colorVal * 0.15) 
          : colorVal;

        // Dibujar paredes amarillentas sucias del pasillo
        ctx.fillStyle = `rgb(${Math.floor(lightValue * 0.85)}, ${Math.floor(lightValue * 0.82)}, ${Math.floor(lightValue * 0.45)})`;
        // Pared Izquierda
        if (i < segments) {
          const prevDepth = (i + 1 - (playerZ.current % 1)) / segments;
          const prevMultiplier = (1 / prevDepth) * fovFactor;
          const pxLeft = cx - (w * 0.45 * prevMultiplier) / 2;
          const pyTop = cy - (h * 0.45 * prevMultiplier) / 2;
          const pyBottom = cy + (h * 0.45 * prevMultiplier) / 2;

          ctx.beginPath();
          ctx.moveTo(pxLeft, pyTop);
          ctx.lineTo(xLeft, yTop);
          ctx.lineTo(xLeft, yBottom);
          ctx.lineTo(pxLeft, pyBottom);
          ctx.closePath();
          ctx.fill();

          // Líneas o divisiones de paneles en las paredes
          ctx.strokeStyle = `rgba(0, 0, 0, ${intensity * 0.4})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Suelo de baldosas blancas brillantes
        ctx.fillStyle = `rgb(${Math.floor(lightValue * 0.7)}, ${Math.floor(lightValue * 0.7)}, ${Math.floor(lightValue * 0.72)})`;
        if (i < segments) {
          const prevDepth = (i + 1 - (playerZ.current % 1)) / segments;
          const prevMultiplier = (1 / prevDepth) * fovFactor;
          const pxLeft = cx - (w * 0.45 * prevMultiplier) / 2;
          const pxRight = cx + (w * 0.45 * prevMultiplier) / 2;
          const pyBottom = cy + (h * 0.45 * prevMultiplier) / 2;

          ctx.beginPath();
          ctx.moveTo(pxLeft, pyBottom);
          ctx.lineTo(pxRight, pyBottom);
          ctx.lineTo(xRight, yBottom);
          ctx.lineTo(xLeft, yBottom);
          ctx.closePath();
          ctx.fill();

          // Cuadrantes de baldosas (líneas de perspectiva)
          ctx.strokeStyle = `rgba(10, 10, 10, ${intensity * 0.35})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Techo con paneles luminosos fluorescentes empotrados
        ctx.fillStyle = `rgb(${Math.floor(lightValue * 0.3)}, ${Math.floor(lightValue * 0.3)}, ${Math.floor(lightValue * 0.3)})`;
        if (i < segments) {
          const prevDepth = (i + 1 - (playerZ.current % 1)) / segments;
          const prevMultiplier = (1 / prevDepth) * fovFactor;
          const pxLeft = cx - (w * 0.45 * prevMultiplier) / 2;
          const pxRight = cx + (w * 0.45 * prevMultiplier) / 2;
          const pyTop = cy - (h * 0.45 * prevMultiplier) / 2;

          ctx.beginPath();
          ctx.moveTo(pxLeft, pyTop);
          ctx.lineTo(pxRight, pyTop);
          ctx.lineTo(xRight, yTop);
          ctx.lineTo(xLeft, yTop);
          ctx.closePath();
          ctx.fill();
        }

        // Dibujar los tubos fluorescentes de techo individuales
        if (i % 3 === 0) {
          // Luz brillante blanca/amarilla
          const opacity = flickerActive ? 0.15 : 0.95;
          ctx.fillStyle = `rgba(255, 255, 230, ${intensity * opacity})`;
          const tubeW = sw * 0.25;
          const tubeH = sh * 0.015;
          ctx.fillRect(cx - tubeW / 2, yTop + sh * 0.04, tubeW, tubeH);
          
          // Resplandor de luz fluorescente
          ctx.shadowBlur = 15;
          ctx.shadowColor = `rgba(255, 255, 200, ${intensity * opacity * 0.5})`;
          ctx.fillStyle = `rgba(255, 255, 250, ${intensity * opacity * 0.4})`;
          ctx.fillRect(cx - tubeW / 2, yTop + sh * 0.04, tubeW, tubeH);
          ctx.shadowBlur = 0; // Reset
        }
      }

      // Detalle de suciedad / Ruido analógico de lente (CRT feel de cámara de seguridad)
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      for (let j = 0; j < 3; j++) {
        const randX = Math.random() * w;
        const randY = Math.random() * h;
        ctx.fillRect(randX, randY, 1.5, 1.5);
      }

      // 4. Retícula o Crosshair minimalista de interacción (UI Mínima)
      ctx.strokeStyle = holdingBreath ? 'rgba(34, 211, 238, 0.6)' : 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, holdingBreath ? 4 : 2, 0, Math.PI * 2);
      ctx.stroke();

      // Indicadores táctiles de UI sobre el visor
      ctx.font = '10px monospace';
      ctx.fillStyle = '#64748b';
      ctx.fillText("VIDEOSTREAM ENG_POV_LENSES_STABLE", 15, 20);
      ctx.fillText("REC ●", w - 50, 20);

      animationFrameId.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
    };
  }, [simActive, holdingBreath, flickerActive, isWalking]);

  // Manejo de giro de cámara por arrastre del ratón sobre el canvas
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!hasMouseControl) return;
    const movementX = e.nativeEvent.movementX;
    const movementY = e.nativeEvent.movementY;
    
    // Sensibilidad del mouse
    cameraYaw.current += movementX * 0.0035;
    cameraPitch.current = Math.max(-0.6, Math.min(0.6, cameraPitch.current - movementY * 0.0035));
  };

  return (
    <div className="bg-slate-950 border border-slate-900 rounded-lg p-6 space-y-6" id="fase1-root">
      
      {/* Cabecera sección de ingeniería */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-900 pb-5 gap-4" id="fase1-header">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="bg-cyan-950 text-cyan-400 font-mono text-[10px] font-bold px-2 py-0.5 rounded border border-cyan-800 uppercase">
              FASE DE PROGRAMACIÓN (EJECUCIÓN 1 DE 3)
            </span>
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
          </div>
          <h2 className="text-xl font-bold font-display tracking-tight text-white uppercase">
            Sistemas Base del Juego y Física del Jugador
          </h2>
          <p className="text-xs text-slate-405 leading-relaxed font-mono max-w-2xl mt-1">
            Tratamiento riguroso de la primera iteración de desarrollo bajo Unity 6. Hemos acoplado los scripts C# a la arquitectura SOLID y diseñado este simulador para testear mecánicas in situ.
          </p>
        </div>

        {/* Selector de subpestañas */}
        <div className="flex flex-wrap gap-2 text-xs font-mono" id="fase1-tab-menu">
          {[
            { id: 'objetivos', label: '1. Objetivos Técnicos', icon: ShieldCheck },
            { id: 'arquitectura', label: '2. Arquitectura SOLID', icon: FolderGit },
            { id: 'codigo', label: '3. Código Fuente C#', icon: FileCode },
            { id: 'simulador', label: '4. Simulador Jugable', icon: Play }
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
      <div className="min-h-[440px]" id="fase1-content-view">
        
        {/* PESTAÑA 1: OBJETIVOS TÉCNICOS */}
        {activeTab === 'objetivos' && (
          <div className="space-y-6 animate-fade-in" id="objetivos-pane">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              <div className="bg-slate-900/30 border border-slate-850 p-4 rounded-lg space-y-2">
                <span className="text-[10px] font-mono tracking-widest text-cyan-400 font-bold block uppercase">
                  PERSONAJE JUGABLE
                </span>
                <p className="text-xs text-slate-400 leading-relaxed font-mono">
                  Configurado sobre un <code className="text-slate-200 bg-slate-900 px-1 py-0.5 rounded">CharacterController</code> personalizado en Unity 6 para un desplazamiento analógico fluido, aceleraciones y fricción en terrenos lisos.
                </p>
              </div>

              <div className="bg-slate-900/30 border border-slate-850 p-4 rounded-lg space-y-2">
                <span className="text-[10px] font-mono tracking-widest text-cyan-400 font-bold block uppercase">
                  ÓPTICA DE CÁMARA
                </span>
                <p className="text-xs text-slate-400 leading-relaxed font-mono">
                  Simbiosis simétrica con el cuerpo. Bloqueador de ángulos axiales, <strong className="text-slate-200">Headbobbing procedimental</strong> de balanceo orgánico y FOV dinámico según estrés físico.
                </p>
              </div>

              <div className="bg-slate-900/30 border border-slate-850 p-4 rounded-lg space-y-2">
                <span className="text-[10px] font-mono tracking-widest text-cyan-400 font-bold block uppercase">
                  INTERACCIÓN GASE-BASED
                </span>
                <p className="text-xs text-slate-400 leading-relaxed font-mono">
                  Raycasting optimizado desde el centro óptico para la detección de <strong className="text-slate-200">IInteractable</strong> en el espacio. Desacoplamiento absoluto de lógica.
                </p>
              </div>

            </div>

            <div className="border border-slate-900 bg-slate-950 p-5 rounded-lg space-y-4">
              <h3 className="text-sm font-bold font-mono text-white flex items-center gap-2">
                <ShieldAlert className="h-4.5 w-4.5 text-cyan-500" />
                <span>DECLARACIÓN DE EXCLUSIÓN Y ALCANCE (ESTRICTO)</span>
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono leading-relaxed text-slate-400">
                <div className="space-y-2 border-l-2 border-cyan-800 pl-4">
                  <span className="text-cyan-400 font-bold block uppercase text-[10px]">
                    SÍ INTEGRADO EN ESTA EJECUCIÓN (BASE 1/3)
                  </span>
                  <ul className="space-y-1 text-[11px]">
                    <li>• Estructuras de ficheros y directorios limpios</li>
                    <li>• Mecánicas de físicas y gravedad (Player movement)</li>
                    <li>• Cámara 1ra Persona con inercias y oscilación</li>
                    <li>• Contratos de expansión (Procedural, P2P, IA)</li>
                    <li>• Capturador desacoplado de Inputs de teclado</li>
                  </ul>
                </div>

                <div className="space-y-2 border-l-2 border-slate-700 pl-4">
                  <span className="text-zinc-500 font-bold block uppercase text-[10px]">
                    EXCLUIDO PARA FUTURAS ETAPAS (2/3 Y 3/3)
                  </span>
                  <ul className="space-y-1 text-[11px] text-zinc-500">
                    <li>• Algoritmos de Laberintos Procedurales (Falta 2/3)</li>
                    <li>• Patrullas de IA y Percepción Física (Falta 2/3)</li>
                    <li>• Sockets sincronizados en Red Local LAN (Falta 3/3)</li>
                    <li>• Estanterías, llaves y puzles mecánicos complex</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="bg-cyan-950/20 border border-cyan-900/60 p-4 rounded-lg flex items-start gap-3">
              <HelpCircle className="h-5 w-5 text-cyan-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs leading-relaxed font-mono">
                <strong className="text-cyan-300 block">Justificación Tecnológica: Unity 6 + C#</strong>
                <p className="text-slate-350">
                  Hemos seleccionado la arquitectura nativa C# de Unity 6 debido a su alta compatibilidad con compilación cruzada móvil/PC (Web-GL de alto rendimiento) y su facilidad para acoplar sockets UDP de red local sin latencia para el futuro multijugador cooperativo sin intermediarios.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* PESTAÑA 2: ARQUITECTURA */}
        {activeTab === 'arquitectura' && (
          <div className="space-y-6 animate-fade-in font-mono text-xs text-slate-350" id="arquitectura-pane">
            <div className="bg-slate-900/20 border border-slate-905 p-5 rounded-lg space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FolderGit className="h-4.5 w-4.5 text-cyan-500" />
                <span>ORGANIZACIÓN DE CARPETAS DE PROYECTO (UNITY 6)</span>
              </h3>
              
              <div className="bg-slate-950 p-4 rounded border border-slate-900 text-left overflow-x-auto text-[11px]">
{`Assets/
├── 📁 EchoesOfLiminality/
│   ├── 📁 Core/                 # Interfaces base y contratos de desacoplamiento (SOLID)
│   │   └── LiminalInterfaces.cs
│   ├── 📁 Scripts/                # Lógica del juego estructurada por sistemas
│   │   ├── 📁 Input/
│   │   │   └── CustomInputManager.cs
│   │   ├── 📁 Player/
│   │   │   ├── PlayerController.cs
│   │   │   └── CameraController.cs
│   │   └── 📁 Interaction/
│   │       └── GazeInteractionDetector.cs
│   ├── 📁 Prefabs/                # Objetos listos para instanciar (Jugador, Fluorescentes)
│   ├── 📁 Materials/              # Texturas, mapas rugosos y de relieve del azulejo
│   ├── 📁 Audio/                  # Efectos sonoros de pasos (Tile_Step) y zumbido estático
│   └── 📁 Scenes/                 # Escena manual base de preproducción`}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-900/20 border border-slate-900 p-4 rounded-lg space-y-2">
                <span className="text-cyan-400 font-bold uppercase text-[10px]">RESPONSABILIDADES AISLADAS</span>
                <p className="leading-relaxed">
                  El motor se divide en módulos que no conversan directamente. El jugador se limita a correr su colisión e inyectar velocidad. Cuando ejecuta un paso, en lugar de invocar un archivo de sonido (acoplamiento duro), dispara un <code className="bg-slate-900 px-1 text-slate-200 rounded">event C#</code>. El AudioManager de la escena se suscribe para determinar qué material pisó sin tocar la lógica del controlador.
                </p>
              </div>

              <div className="bg-slate-900/20 border border-slate-900 p-4 rounded-lg space-y-2">
                <span className="text-cyan-400 font-bold uppercase text-[10px]">PREPARACIÓN EXPANSIVA FUTURA</span>
                <p className="leading-relaxed">
                  Gracias a los contratos definidos en <code className="bg-slate-900 px-1 text-slate-200 rounded">LiminalInterfaces.cs</code>, podemos programar el generador espacial procedural o la IA enemiga como scripts independientes que heredan de estas firmas, asegurando que no tengamos que modificar ni una sola línea de código física del jugador en la Fase 2/3.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* PESTAÑA 3: CÓDIGO FUENTE C# */}
        {activeTab === 'codigo' && (
          <div className="space-y-4 animate-fade-in font-mono" id="codigo-pane">
            
            <div className="flex flex-wrap gap-2 border-b border-slate-900 pb-3" id="file-sub-selector">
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

              <div className="bg-slate-900/10 p-3 border-x border-b border-slate-850 rounded-b text-xs text-slate-400 leading-relaxed italic">
                {fileRegistry[selectedFile].desc}
              </div>

              <pre className="p-4 bg-slate-950 text-slate-100 rounded-lg text-[11px] leading-relaxed border border-slate-900 overflow-x-auto max-h-96">
                <code>{fileRegistry[selectedFile].code}</code>
              </pre>
            </div>

          </div>
        )}

        {/* PESTAÑA 4: SIMULADOR JUGABLE */}
        {activeTab === 'simulador' && (
          <div className="space-y-4 animate-fade-in" id="simulador-pane">
            
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              
              <div className="lg:col-span-3 space-y-4">
                {/* Pantalla del visor 3D renderizado por Canvas */}
                <div 
                  className="relative bg-slate-950 border border-slate-900 rounded-lg overflow-hidden flex flex-col items-center justify-center cursor-crosshair group shadow-inner" 
                  id="visor-escena-container"
                >
                  <canvas 
                    ref={canvasRef}
                    width={640}
                    height={380}
                    className="w-full max-w-full aspect-[16/9.5] bg-black"
                    onMouseMove={handleMouseMove}
                    onMouseEnter={() => setHasMouseControl(true)}
                    onMouseLeave={() => setHasMouseControl(false)}
                  />

                  {/* Capas superpuestas de atmósfera CRT y estática */}
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,0,0,0)_60%,rgba(0,0,0,0.85)_100%)]"></div>
                  
                  {/* Aviso de bloqueo de cursor o instrucciones */}
                  {!hasMouseControl && (
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-4">
                      <div className="h-10 w-10 rounded-full bg-cyan-950 border border-cyan-850 flex items-center justify-center text-cyan-400 animate-pulse mb-3">
                        <Compass className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-mono font-bold tracking-wider text-slate-205 mb-1">
                        MOVER RATÓN AQUÍ PARA ACTIVAR CÁMARA
                      </span>
                      <p className="text-[10px] font-mono text-slate-500 max-w-xs">
                        Desliza tu ratón libremente por el visor para rotar la vista 3D. Controla el movimiento en el plano con las teclas <kbd className="bg-slate-900 px-1 border border-slate-800 text-slate-300">W</kbd> <kbd className="bg-slate-900 px-1 border border-slate-800 text-slate-300">A</kbd> <kbd className="bg-slate-900 px-1 border border-slate-800 text-slate-300">S</kbd> <kbd className="bg-slate-900 px-1 border border-slate-800 text-slate-300">D</kbd> o las flechas de dirección.
                      </p>
                    </div>
                  )}

                  {/* Alarma visual si deudor está reteniendo aire */}
                  {holdingBreath && (
                    <div className="absolute top-4 left-4 flex items-center gap-1.5 bg-cyan-950 border border-cyan-800/80 text-[10px] font-mono text-cyan-400 px-2 py-0.5 rounded shadow">
                      <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-ping"></span>
                      <span>FOV ENFOQUE (ZOOM -12%) INICIADO</span>
                    </div>
                  )}

                  {flickerActive && (
                    <div className="absolute bottom-4 left-4 flex items-center gap-1.5 bg-yellow-950/80 border border-yellow-800/60 text-[10px] font-mono text-yellow-400 px-2 py-0.5 rounded shadow">
                      <span>⚡ PARPADEO FLUORESCENTE DETECTADO</span>
                    </div>
                  )}
                </div>

                {/* Controles rápidos móviles o con ratón */}
                <div className="flex flex-wrap items-center justify-between border-t border-slate-900 pt-3 gap-2 text-xs font-mono">
                  <div className="flex items-center gap-3">
                    <span className="text-zinc-500">Manejo activo:</span>
                    <button 
                      onMouseDown={() => { keysPressed.current['w'] = true; }}
                      onMouseUp={() => { keysPressed.current['w'] = false; }}
                      className="px-2 py-1 bg-slate-900 hover:bg-slate-850 text-slate-200 border border-slate-800 rounded select-none active:bg-cyan-950 active:border-cyan-800 cursor-pointer text-[10px]"
                    >
                      Avanzar (W)
                    </button>
                    <button 
                      onMouseDown={() => { keysPressed.current['s'] = true; }}
                      onMouseUp={() => { keysPressed.current['s'] = false; }}
                      className="px-2 py-1 bg-slate-900 hover:bg-slate-850 text-slate-200 border border-slate-800 rounded select-none active:bg-cyan-950 active:border-cyan-800 cursor-pointer text-[10px]"
                    >
                      Retroceder (S)
                    </button>
                    <button
                      onMouseDown={() => setHoldingBreath(true)}
                      onMouseUp={() => setHoldingBreath(false)}
                      className="px-2 py-1 bg-cyan-950/40 hover:bg-cyan-900/60 text-cyan-400 border border-cyan-900 rounded select-none active:bg-cyan-950 cursor-pointer text-[10px]"
                    >
                      Mantener Aire (Shift)
                    </button>
                  </div>

                  <span className="text-[10px] text-slate-500">
                    *Mueve el cursor hacia los lados para rotar. Teclas Q/E como alternativa lateral.
                  </span>
                </div>
              </div>

              {/* Telemetría y diagnóstico de los scripts */}
              <div className="space-y-4 font-mono text-xs text-slate-400">
                
                <div className="bg-slate-900/20 border border-slate-900 p-4 rounded-lg space-y-3">
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block border-b border-slate-850 pb-1.5">
                    ⚙️ TELEMETRÍA DEL JUGADOR
                  </span>

                  <div className="space-y-2 text-[11px]">
                    <div className="flex justify-between">
                      <span>Posición Longitudinal (Z):</span>
                      <span className="text-slate-200">{playerZ.current.toFixed(2)}m</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Caminar (WASD):</span>
                      <span className={isWalking ? 'text-emerald-400' : 'text-zinc-550'}>
                        {isWalking ? 'ACTIVO' : 'REPOSO'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Contener Respiración:</span>
                      <span className={holdingBreath ? 'text-cyan-400' : 'text-zinc-550'}>
                        {holdingBreath ? 'ZOOM ACTIVO' : 'NORMAL'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Fricción de Suelo:</span>
                      <span className="text-slate-350">BALDOSAS SUCIAS</span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900/20 border border-slate-900 p-4 rounded-lg space-y-3">
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block border-b border-slate-850 pb-1.5">
                    🧠 CONTROLLER FISIOLÓGICO
                  </span>

                  <div className="space-y-2">
                    <div className="flex justify-between text-[11px]">
                      <span>Conteo de Pasos:</span>
                      <span className="text-cyan-400 font-bold">{stepCount}</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span>Tensión Autonómica:</span>
                        <span className="text-slate-300 font-bold">{tensionMeter}%</span>
                      </div>
                      <div className="w-full bg-slate-950 rounded-full h-1.5 border border-slate-900 overflow-hidden">
                        <div 
                          className="h-full bg-cyan-500 transition-all duration-300"
                          style={{ width: `${tensionMeter}%` }}
                        />
                      </div>
                    </div>
                    
                    <p className="text-[9px] text-slate-500 leading-relaxed italic">
                      La tensión sube de forma progresiva estando en la soledad del pasillo. Retener la respiración (Shift) ralentiza el ritmo cardíaco de forma temporal pero estrecha el FOV de cámara.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    playerZ.current = 0;
                    playerX.current = 0;
                    cameraYaw.current = 0;
                    cameraPitch.current = 0;
                    setStepCount(0);
                    setTensionMeter(30);
                  }}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 rounded font-mono text-center text-[10px] transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>RESET ESTADO SIMULADOR</span>
                </button>

              </div>

            </div>

          </div>
        )}

      </div>

      {/* Pie interactivo de progreso */}
      <div className="border-t border-slate-900 pt-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs font-mono" id="fase1-footer">
        <span className="text-zinc-500">
          * Para inyectar el código en tu proyecto Unity 6: Copia cada fragmento o descárgalos directamente de tu workspace local.
        </span>

        <div className="text-right text-[10px] text-slate-400">
          <span>Próxima Ejecución (2 de 3):</span>
          <span className="text-cyan-400 font-bold ml-1">SISTEMA DE INTERACCIÓN GENERAL + ATMÓSFERA VISUAL</span>
        </div>
      </div>

    </div>
  );
}
