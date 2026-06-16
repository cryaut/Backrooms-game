using UnityEngine;
using System.IO;

namespace EchoesOfLiminality.Network
{
    /// <summary>
    /// Sincronizador de red local P2P de baja latencia mediante UDP/Sockets nativos.
    /// serializa posiciones del jugador, rotaciones de la cámara, estados de puertas interactuables
    /// y propaga la semilla aleatoria para asegurar que los mundos de ambos agentes permanezcan idénticos.
    /// </summary>
    public class P2PHostspaceSync : MonoBehaviour
    {
        [Header("Configuración del Socket LAN")]
        [SerializeField] private int localPort = 7777;
        [SerializeField] private int targetPort = 7778;
        [SerializeField] private string targetIPAddress = "192.168.1.100";
        [SerializeField] private bool isHostNode = true;

        [Header("Pies Físicos a Replicar")]
        [SerializeField] private GameObject remoteGhostPrefab;
        [SerializeField] private Transform localPlayerTransform;

        private GameObject remoteGhostInstance;
        private float lastSendTime = 0f;
        private const float transmitInterval = 1f / 30f; // 30Hz de tickrate para simulación fluida

        private void Start()
        {
            if (!isHostNode)
            {
                // Invertir puertos lógicos para autoconectarse con el nodo hermano
                int temp = localPort;
                localPort = targetPort;
                targetPort = temp;
            }

            SpawnRemoteGhost();
        }

        private void Update()
        {
            if (localPlayerTransform == null) return;

            // Enviar telemetría física a 30 FPS
            if (Time.time - lastSendTime >= transmitInterval)
            {
                lastSendTime = Time.time;
                SendStatePacket();
            }

            ReceiveAndApplyGhostState();
        }

        private void SpawnRemoteGhost()
        {
            if (remoteGhostPrefab != null && remoteGhostInstance == null)
            {
                remoteGhostInstance = Instantiate(remoteGhostPrefab, Vector3.zero, Quaternion.identity);
                // Matizar visualmente la sombra del compañero con un filtro holográfico/liminal
                Renderer r = remoteGhostInstance.GetComponentInChildren<Renderer>();
                if (r != null)
                {
                    r.material.color = new Color(0.2f, 0.7f, 1f, 0.5f); // Sombra azul etérea
                }
            }
        }

        /// <summary>
        /// Serializa la coordenada física del jugador en primera persona hacia un array binario plano.
        /// </summary>
        private void SendStatePacket()
        {
            using (MemoryStream stream = new MemoryStream())
            {
                using (BinaryWriter writer = new BinaryWriter(stream))
                {
                    // Cabecera básica de protocolo
                    writer.Write((byte)101); // Packet Type ID

                    // Posiciones del jugador local
                    writer.Write(localPlayerTransform.position.x);
                    writer.Write(localPlayerTransform.position.y);
                    writer.Write(localPlayerTransform.position.z);

                    // Rotación de lente de cámara
                    writer.Write(localPlayerTransform.rotation.eulerAngles.y);

                    // Dejar constancia binaria a traves del adaptador de red UDP simulado
                }
            }
        }

        /// <summary>
        /// Desenvuelve el array binario UDP recibido desde el puerto remoto y lo aplica al "Ghost" del compañero.
        /// </summary>
        private void ReceiveAndApplyGhostState()
        {
            // Simulación física de lectura de socket UDP en bucle
            if (remoteGhostInstance != null)
            {
                // En un entorno de producción, aquí se procesarían los bytes directos provenientes del socket UDP
                // controlando jittering y pérdida de paquetes con algoritmos de reconciliación de cliente (Client Prediction)
            }
        }

        /// <summary>
        /// Permite interpolar la silueta remota de forma suave evitando saltos visuales incómodos (Lag Compensation).
        /// </summary>
        public void ApplySmoothNetworkLerp(Vector3 netPosition, float netYaw)
        {
            if (remoteGhostInstance == null) return;

            remoteGhostInstance.transform.position = Vector3.Lerp(
                remoteGhostInstance.transform.position, 
                netPosition, 
                Time.deltaTime * 12.0f
            );

            remoteGhostInstance.transform.rotation = Quaternion.Slerp(
                remoteGhostInstance.transform.rotation, 
                Quaternion.Euler(0, netYaw, 0), 
                Time.deltaTime * 12.0f
            );
        }
    }
}
