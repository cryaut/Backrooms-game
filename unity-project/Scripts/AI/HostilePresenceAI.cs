using UnityEngine;
using UnityEngine.AI;
using EchoesOfLiminality.Player;

namespace EchoesOfLiminality.AI
{
    /// <summary>
    /// IA de la Presencia Hostil ("The Observer/The Glitch").
    /// Patrulla aleatoriamente entre módulos liminales, utiliza un cono de detección basado en distancias
    /// y reacciona de forma violenta (aceleración rápida e interferencia estática) cuando el jugador
    /// corre o hace ruido con su linterna de dinamo auto-inducida.
    /// </summary>
    public class HostilePresenceAI : MonoBehaviour
    {
        [Header("Navegación FÍSICA")]
        [SerializeField] private NavMeshAgent navAgent;
        [SerializeField] private float patrolSpeed = 1.8f;
        [SerializeField] private float chaseSpeed = 5.2f;

        [Header("Cono de Percepción Sensorial")]
        [SerializeField] private float sightRange = 12.0f;
        [SerializeField] private float hearingRange = 18.0f;
        [SerializeField] private LayerMask PlayerLayer;
        [SerializeField] private LayerMask ObstacleLayer;

        [Header("Variables de Presencia y Glitch")]
        [SerializeField] private float paranoiaPulseRate = 1.0f;

        private Transform playerTarget;
        private Vector3 lastKnownPlayerPosition;
        private bool isPlayerDetected = false;
        private float searchTimer = 0.0f;
        private float nextParanoiaPulse = 0.0f;

        // Delegados para asustar al jugador por telemetría sensorial
        public delegate void AIParanoiaHandler(float distanceToPlayer, float fearIndex);
        public static event AIParanoiaHandler OnParanoiaInduced;

        private void Start()
        {
            if (navAgent == null)
            {
                navAgent = GetComponent<NavMeshAgent>();
            }

            FindPlayerInstance();
        }

        private void Update()
        {
            if (playerTarget == null)
            {
                FindPlayerInstance();
                return;
            }

            EvaluatePerceptionSensors();
            HandleAILogicState();
            BroadcastParanoiaToPlayer();
        }

        private void FindPlayerInstance()
        {
            PlayerController player = FindFirstObjectByType<PlayerController>();
            if (player != null)
            {
                playerTarget = player.transform;
            }
        }

        /// <summary>
        /// Compara si el jugador está en rango visual, o si emite ondas acústicas al correr (Ruido de Pisada).
        /// </summary>
        private void EvaluatePerceptionSensors()
        {
            float distance = Vector3.Distance(transform.position, playerTarget.position);

            // 1. Detección por Línea de Vista (Raycast)
            if (distance <= sightRange)
            {
                Vector3 directionToPlayer = (playerTarget.position - transform.position).normalized;
                if (!Physics.Raycast(transform.position, directionToPlayer, distance, ObstacleLayer))
                {
                    isPlayerDetected = true;
                    lastKnownPlayerPosition = playerTarget.position;
                    searchTimer = 5.0f; // Mantener alerta por 5 segundos si se esconde
                    return;
                }
            }

            // 2. Detección por Sonido (Si el PlayerController tiene velocidad alta o genera ruidos metálicos de linterna)
            PlayerController playerComp = playerTarget.GetComponent<PlayerController>();
            if (playerComp != null && playerComp.IsRunning && distance <= hearingRange)
            {
                isPlayerDetected = true;
                lastKnownPlayerPosition = playerTarget.position;
                searchTimer = 5.0f;
                return;
            }

            // Desgaste de alerta si no hay estímulos físicos
            if (searchTimer > 0)
            {
                searchTimer -= Time.deltaTime;
                if (searchTimer <= 0)
                {
                    isPlayerDetected = false;
                }
            }
        }

        /// <summary>
        /// Alterna entre patrullar a baja velocidad y asaltar con velocidad agresiva (Chase).
        /// </summary>
        private void HandleAILogicState()
        {
            if (isPlayerDetected)
            {
                navAgent.speed = chaseSpeed;
                navAgent.SetDestination(lastKnownPlayerPosition);
            }
            else
            {
                navAgent.speed = patrolSpeed;
                
                // Si llegó a su patrulla actual o no tiene ruta, escoger punto nuevo en NavMesh
                if (!navAgent.hasPath || navAgent.remainingDistance < 0.8f)
                {
                    Vector3 randomPatrolPoint = GetRandomPatrolLocation();
                    navAgent.SetDestination(randomPatrolPoint);
                }
            }
        }

        /// <summary>
        /// Emite un pulso oscilatorio de estática que la UI/HUD del jugador procesará como glitch.
        /// </summary>
        private void BroadcastParanoiaToPlayer()
        {
            if (Time.time >= nextParanoiaPulse)
            {
                nextParanoiaPulse = Time.time + (1.0f / paranoiaPulseRate);
                float distance = Vector3.Distance(transform.position, playerTarget.position);
                
                // Calcular un índice de miedo (0% a 100%)
                float fearFactor = Mathf.Clamp01(1.0f - (distance / hearingRange));
                OnParanoiaInduced?.Invoke(distance, fearFactor);
            }
        }

        private Vector3 GetRandomPatrolLocation()
        {
            Vector3 randomDirection = Random.insideUnitSphere * 15f;
            randomDirection += transform.position;
            NavMeshHit navHit;
            NavMesh.SamplePosition(randomDirection, out navHit, 15f, NavMesh.AllAreas);
            return navHit.position;
        }
    }
}
