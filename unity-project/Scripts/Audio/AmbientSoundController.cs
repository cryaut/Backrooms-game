using UnityEngine;
using EchoesOfLiminality.Player;
using EchoesOfLiminality.Interaction;

namespace EchoesOfLiminality.Audio
{
    /// <summary>
    /// Gestión de la atmósfera sonora de Liminalidad.
    /// Captura los eventos de pasos emitidos por el PlayerController, reproduce el zumbido eléctrico
    /// tridimensional de las lámparas fluorescentes y gestiona chirridos o bloqueos de puertas interactuables.
    /// </summary>
    public class AmbientSoundController : MonoBehaviour
    {
        [Header("Efectos de Audio del Jugador")]
        [SerializeField] private AudioClip[] footstepClips;
        [SerializeField] private AudioSource feetAudioSource;

        [Header("Zumbido Fluorescente Liminal")]
        [SerializeField] private AudioSource industrialHumSource;
        [SerializeField] private float standardHumVolume = 0.45f;
        [SerializeField] private float flickerHumVolume = 0.95f;

        [Header("Puertas e Interacciones")]
        [SerializeField] private AudioSource transitionAudioSource;
        [SerializeField] private AudioClip doorCreakClip;
        [SerializeField] private AudioClip doorLockedClip;

        private PlayerController playerRef;

        private void OnEnable()
        {
            // Suscribirse a eventos desacoplados
            AtmosphericDoor.OnDoorActionTriggered += HandleDoorSoundEffect;
            
            FindAndSubscribeToPlayer();
        }

        private void OnDisable()
        {
            AtmosphericDoor.OnDoorActionTriggered -= HandleDoorSoundEffect;
            if (playerRef != null)
            {
                playerRef.OnFootstepTriggered -= HandleFootstepSound;
            }
        }

        private void Start()
        {
            // Forzar zumbido industrial continuo de fondo
            if (industrialHumSource != null && !industrialHumSource.isPlaying)
            {
                industrialHumSource.loop = true;
                industrialHumSource.volume = standardHumVolume;
                industrialHumSource.Play();
            }
        }

        private void FindAndSubscribeToPlayer()
        {
            if (playerRef == null)
            {
                playerRef = FindFirstObjectByType<PlayerController>();
                if (playerRef != null)
                {
                    playerRef.OnFootstepTriggered += HandleFootstepSound;
                }
            }
        }

        /// <summary>
        /// Escucha del evento desenganchado de pisadas. Elige una muestra física del azulejo y modula tono.
        /// </summary>
        private void HandleFootstepSound(float intensity, bool isRunning)
        {
            if (feetAudioSource == null || footstepClips == null || footstepClips.Length == 0) return;

            // Selección pseudoaleatoria de pisada para evitar redundancia artificial
            int randomIndex = Random.Range(0, footstepClips.Length);
            feetAudioSource.clip = footstepClips[randomIndex];

            // Modulación de tono aleatorio para emular la fatiga del pie apoyándose en el suelo de azulejo húmedo
            feetAudioSource.pitch = Random.Range(0.85f, 1.15f);
            feetAudioSource.volume = intensity;
            feetAudioSource.PlayOnShot(feetAudioSource.clip);
        }

        /// <summary>
        /// Reproduce dinámicamente clips de audio tridimensionales según la interacción despachada sobre la puerta.
        /// </summary>
        private void HandleDoorSoundEffect(bool isOpening, Vector3 worldPosition)
        {
            if (transitionAudioSource == null) return;

            // Reproducir en la ubicación del evento (Espacialización 3D heredada)
            transitionAudioSource.transform.position = worldPosition;

            if (isOpening)
            {
                transitionAudioSource.clip = doorCreakClip;
                transitionAudioSource.pitch = Random.Range(0.9f, 1.1f);
            }
            else
            {
                transitionAudioSource.clip = doorLockedClip;
                transitionAudioSource.pitch = 1.0f;
            }

            transitionAudioSource.Play();
        }

        /// <summary>
        /// Modulado externo desde un emisor eléctrico de luz. Genera picos de volumen e interferencia
        /// al compás de la fluctuación luminosa de la escena 3D.
        /// </summary>
        public void ModifyFluorescentBuzz(bool isFlickering)
        {
            if (industrialHumSource == null) return;
            float targetVolume = isFlickering ? flickerHumVolume : standardHumVolume;
            // Interpolación ágil para simular relés electromagnéticos
            industrialHumSource.volume = Mathf.MoveTowards(industrialHumSource.volume, targetVolume, Time.deltaTime * 6f);
        }
    }
}
