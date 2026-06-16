using UnityEngine;
using UnityEngine.InputSystem;

namespace EchoesOfLiminality.Input
{
    /// <summary>
    /// Gestión central de entradas de usuario de forma abstracta para PC y Mobile.
    /// Diseñado para ser desacoplado del PlayerController y posibilitar la inyección de input de red local en el futuro.
    /// </summary>
    public class CustomInputManager : MonoBehaviour
    {
        public static CustomInputManager Instance { get; private set; }

        [Header("Configuración de Sensibilidad")]
        [Range(0.1f, 5.0f)] public float mouseSensitivity = 1.0f;
        [Range(0.1f, 3.0f)] public float movementSensitivityMultiplier = 1.0f;

        // Propiedades de lectura pública
        public Vector2 MovementInput { get; private set; }
        public Vector2 LookInput { get; private set; }
        public bool IsHoldBreathPressed { get; private set; }
        public bool IsFlashlightCrankPressed { get; private set; }
        public bool IsInteractTriggered { get; private set; }

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            DontDestroyOnLoad(gameObject);
        }

        private void Update()
        {
            ReadKeyboardMouseInputs();
        }

        /// <summary>
        /// Captura analógica estándar para teclado, ratón o joystick virtual móvil.
        /// </summary>
        private void ReadKeyboardMouseInputs()
        {
            // Movimiento lateral/frontal (WASD / Flechas)
            float moveX = UnityEngine.Input.GetAxisRaw("Horizontal");
            float moveY = UnityEngine.Input.GetAxisRaw("Vertical");
            MovementInput = new Vector2(moveX, moveY).normalized * movementSensitivityMultiplier;

            // Rotación de cámara (Ratón / Touchpad)
            float lookX = UnityEngine.Input.GetAxis("Mouse X");
            float lookY = UnityEngine.Input.GetAxis("Mouse Y");
            LookInput = new Vector2(lookX, lookY) * mouseSensitivity;

            // Botón de contención de respiración analógica manual (Mantener pulsada tecla 'Left Shift' o 'Space')
            IsHoldBreathPressed = UnityEngine.Input.GetKey(KeyCode.LeftShift);

            // Botón para girar dador / recarga de manivela de linterna (Tecla 'R')
            IsFlashlightCrankPressed = UnityEngine.Input.GetKeyDown(KeyCode.R);

            // Botón de interacción física (Tecla 'E' o botón izquierdo de ratón)
            IsInteractTriggered = UnityEngine.Input.GetKeyDown(KeyCode.E) || UnityEngine.Input.GetMouseButtonDown(0);
        }

        /// <summary>
        /// Inyectar inputs de forma programática. Vital si en el futuro se añade multijugador local (P2P)
        /// o cinemáticas enlatadas controladas por el motor del juego.
        /// </summary>
        public void ForceInjectInput(Vector2 simulatedMove, Vector2 simulatedLook, bool isHoldingBreath)
        {
            MovementInput = simulatedMove;
            LookInput = simulatedLook;
            IsHoldBreathPressed = isHoldingBreath;
        }
    }
}
