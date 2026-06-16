using UnityEngine;
using EchoesOfLiminality.Core;
using EchoesOfLiminality.Input;

namespace EchoesOfLiminality.Interaction
{
    /// <summary>
    /// Detector óptico en primera persona basado en Raycast.
    /// Identifica objetos heredados de IInteractable en el centro del haz de la cámara,
    /// emite avisos visuales (Prompts) para la UI y despacha la acción "Interactuar" al presionar la tecla asignada.
    /// </summary>
    public class GazeInteractionDetector : MonoBehaviour
    {
        [Header("Configuración de Alcance")]
        [SerializeField] private Camera playerCamera;
        [SerializeField] private float reachDistance = 3.0f;
        [SerializeField] private LayerMask interactiveLayer;

        // Eventos desenganchados para actualizar la UI sin crear acoplamiento fuerte
        public delegate void InteractionFocusHandler(IInteractable interactableDetected);
        public event InteractionFocusHandler OnFocusChanged;

        private IInteractable currentTarget;

        private void Start()
        {
            if (playerCamera == null)
            {
                playerCamera = GetComponentInChildren<Camera>();
                if (playerCamera == null)
                {
                    playerCamera = Camera.main;
                }
            }
        }

        private void Update()
        {
            PerformGazeRaycast();
            HandleInteractionInput();
        }

        /// <summary>
        /// Proyecta un haz físico invisible desde la retina del jugador para intersectar superficies reactivas.
        /// </summary>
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
                        // Si estábamos enfocando a otro objeto, disparar finalización de foco previa
                        currentTarget?.OnFocusExit();
                        
                        currentTarget = interactable;
                        currentTarget.OnFocusEnter();
                        
                        // Notificar a la interfaz de usuario que hay un nuevo objetivo mecánico
                        OnFocusChanged?.Invoke(currentTarget);
                    }
                }
                else
                {
                    LoseGazeTarget();
                }
            }
            else
            {
                LoseGazeTarget();
            }
        }

        /// <summary>
        /// Saca de foco el interactuable actual y limpia el canal de telemetría de UI.
        /// </summary>
        private void LoseGazeTarget()
        {
            if (currentTarget != null)
            {
                currentTarget.OnFocusExit();
                currentTarget = null;
                OnFocusChanged?.Invoke(null);
            }
        }

        /// <summary>
        /// Despacha la pulsación física capturada desde CustomInputManager hacia el interactuable enfocado.
        /// </summary>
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
}
