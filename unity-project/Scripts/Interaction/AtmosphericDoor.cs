using UnityEngine;
using EchoesOfLiminality.Core;

namespace EchoesOfLiminality.Interaction
{
    /// <summary>
    /// Objeto interactuable de tipo Puerta Cortafuegos Atmosférica.
    /// Incorpora rotación angular modulada, bloqueo lógico, emisión de eventos de sonido,
    /// y total compatibilidad con la replicación P2P del estado físico del mundo en fases posteriores.
    /// </summary>
    public class AtmosphericDoor : MonoBehaviour, IInteractable
    {
        [Header("Configuración de Interacción")]
        [SerializeField] private string openPrompt = "Abrir puerta pesada [E]";
        [SerializeField] private string closePrompt = "Cerrar puerta pesada [E]";
        [SerializeField] private string lockedPrompt = "Puerta trabada desde el otro extremo";
        
        [Header("Parámetros del Estado de Puerta")]
        [SerializeField] private bool isLocked = false;
        [SerializeField] private bool startOpen = false;
        [SerializeField] private float rotationAngle = 90.0f;
        [SerializeField] private float speed = 3.5f;

        [Header("Ejes Rotacionales")]
        [SerializeField] private Transform doorHinge;

        // Propiedades requeridas por IInteractable
        public string InteractionPrompt
        {
            get
            {
                if (isLocked) return lockedPrompt;
                return isOpen ? closePrompt : openPrompt;
            }
        }

        public bool CanInteract => true;

        // Estado interno de la puerta
        private bool isOpen = false;
        private Quaternion closedRotation;
        private Quaternion targetRotation;

        // Callback para que el motor de sonido acústico reproduzca el chirrido metálico
        public delegate void DoorAudioEventHandler(bool isOpening, Vector3 worldPosition);
        public static event DoorAudioEventHandler OnDoorActionTriggered;

        private void Start()
        {
            if (doorHinge == null)
            {
                doorHinge = transform;
            }

            closedRotation = doorHinge.localRotation;
            isOpen = startOpen;
            
            UpdateTargetRotationInstant();
        }

        private void Update()
        {
            // Transición suave de rotación física usando cuaterniones angulares
            doorHinge.localRotation = Quaternion.Slerp(doorHinge.localRotation, targetRotation, Time.deltaTime * speed);
        }

        /// <summary>
        /// Ejecuta la lógica física de interactuar.
        /// </summary>
        public void Interact(GameObject instigator)
        {
            if (isLocked)
            {
                // Disparar sonido de pomo metálico trabado
                OnDoorActionTriggered?.Invoke(false, transform.position);
                return;
            }

            isOpen = !isOpen;
            targetRotation = isOpen 
                ? closedRotation * Quaternion.Euler(0, rotationAngle, 0) 
                : closedRotation;

            // Disparar chirrido de bisagra oxidada para el gestor de atmósfera
            OnDoorActionTriggered?.Invoke(true, transform.position);
        }

        /// <summary>
        /// Foco de mirada sobre el colisionador. Puede activar un shader de silueta o luz indicadora en Unity.
        /// </summary>
        public void OnFocusEnter()
        {
            // Opcional: Activar silueta de emisión (Outline Shader) para guiar la retina
        }

        public void OnFocusExit()
        {
            // Opcional: Apagar silueta de emisión
        }

        private void UpdateTargetRotationInstant()
        {
            targetRotation = isOpen
                ? closedRotation * Quaternion.Euler(0, rotationAngle, 0)
                : closedRotation;
            doorHinge.localRotation = targetRotation;
        }

        /// <summary>
        /// Permite al sistema de sincronización multijugador P2P forzar el estado de la puerta
        /// basándose en las órdenes procesadas por el host de la partida.
        /// </summary>
        public void SyncNetworkState(bool open, bool locked)
        {
            isLocked = locked;
            if (isOpen != open)
            {
                isOpen = open;
                targetRotation = isOpen 
                    ? closedRotation * Quaternion.Euler(0, rotationAngle, 0) 
                    : closedRotation;
                
                OnDoorActionTriggered?.Invoke(true, transform.position);
            }
        }
    }
}
