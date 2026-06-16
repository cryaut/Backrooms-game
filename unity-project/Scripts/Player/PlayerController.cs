using UnityEngine;
using EchoesOfLiminality.Input;

namespace EchoesOfLiminality.Player
{
    /// <summary>
    /// Controlador físico del jugador en primera persona sustentado sobre CharacterController heredado.
    /// Incorpora físicas analógicas simuladas, gravedad realista acelerada en el pasillo, y
    /// un emisor de eventos para que el sistema de audio interprete la cadencia de la pisada en el azulejo.
    /// </summary>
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
        [SerializeField] private float slopeLimit = 45.0f;
        [SerializeField] private Transform groundCheck;
        [SerializeField] private float groundDistance = 0.35f;
        [SerializeField] private LayerMask groundMask;

        // Atributos de Estado del Personaje
        public enum MovementState { Idle, Walking, Running, Exhausted }
        public MovementState CurrentState { get; private set; } = MovementState.Idle;

        private CharacterController characterController;
        private Vector3 currentVelocity;
        private Vector3 smoothedMovementVector;
        private bool isGrounded;

        // Callback de pasos para el sistema del entorno acústico (desacoplado)
        public delegate void FootstepEventHandler(float intensity, bool isRunning);
        public event FootstepEventHandler OnFootstepTriggered;

        private float footstepTimer = 0f;
        [SerializeField] private float footstepIntervalWalk = 0.65f;
        [SerializeField] private float footstepIntervalRun = 0.42f;

        private void Awake()
        {
            characterController = GetComponent<CharacterController>();
        }

        private void Start()
        {
            // Bloquear puntero por defecto en inicio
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

        /// <summary>
        /// Comprobación realista del contacto físico con el suelo (usando un LayerMask específico de Liminalidad).
        /// </summary>
        private void CheckIsGrounded()
        {
            if (groundCheck != null)
            {
                isGrounded = Physics.CheckSphere(groundCheck.position, groundDistance, groundMask);
            }
            else
            {
                // Fallback si no hay transform asignado
                isGrounded = characterController.isGrounded;
            }

            if (isGrounded && currentVelocity.y < 0)
            {
                // Reset de inercia de caída vertical para evitar acumular gravedad infinita
                currentVelocity.y = -2f;
            }
        }

        /// <summary>
        /// Aplica la fuerza de aceleración gravitatoria para recrear peso e inmersión o caídas por huecos.
        /// </summary>
        private void HandleGravityAndSurfaces()
        {
            if (!isGrounded)
            {
                currentVelocity.y += gravityValue * Time.deltaTime;
            }
            characterController.Move(currentVelocity * Time.deltaTime);
        }

        /// <summary>
        /// Translación del personaje aplicando curvas de aceleración para emular inercia real del cuerpo humano.
        /// </summary>
        private void HandlePhysicsMovement()
        {
            CustomInputManager input = CustomInputManager.Instance;
            if (input == null) return;

            // Conseguir vector de entrada respecto a la rotación local del jugador
            Vector3 targetDirection = transform.forward * input.MovementInput.y + transform.right * input.MovementInput.x;

            // Determinar velocidad según estado actual (preparado para ser conectado a un sistema de Estamina en el futuro)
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

            // Interpolación suavizada para evitar frenazos instantáneos de robot en el espacio liminal
            smoothedMovementVector = Vector3.Lerp(smoothedMovementVector, targetDirection * targetSpeed, Time.deltaTime * accelerationSpeed);
            characterController.Move(smoothedMovementVector * Time.deltaTime);
        }

        /// <summary>
        /// Control acústico y rítmico de pasos. Lanza el evento desenganchado para que el AudioAtmosphere lo capture.
        /// </summary>
        private void CalculateFootstepsCadence()
        {
            if (CurrentState == MovementState.Idle || !isGrounded)
            {
                footstepTimer = 0f;
                return;
            }

            float currentInterval = (CurrentState == MovementState.Running) ? footstepIntervalRun : footstepIntervalWalk;
            footstepTimer += Time.deltaTime;

            if (footstepTimer >= currentInterval)
            {
                footstepTimer = 0f;
                float intensity = (CurrentState == MovementState.Running) ? 1.0f : 0.55f;
                
                // Disparo de evento desacoplado
                OnFootstepTriggered?.Invoke(intensity, CurrentState == MovementState.Running);
            }
        }

        /// <summary>
        /// Permite al servidor de red o a un script de teleporte de portal de bucle espacial
        /// alterar la posición del personaje ignorando colisionadores temporalmente.
        /// </summary>
        public void TeleportToPosition(Vector3 newWorldPosition, Quaternion newRotation)
        {
            characterController.enabled = false;
            transform.position = newWorldPosition;
            transform.rotation = newRotation;
            characterController.enabled = true;
        }
    }
}
