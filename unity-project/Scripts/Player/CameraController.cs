using UnityEngine;
using EchoesOfLiminality.Input;

namespace EchoesOfLiminality.Player
{
    /// <summary>
    /// Gestión de la cámara en primera persona del jugador.
    /// Incorpora rotación con Clamp, Headbobbing procedimental (para fatiga de pisada) y
    /// un sistema de focalización visual (tunneling/zoom con FOV dinámico) que asocia el miedo con la vista estrecha.
    /// </summary>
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
            if (playerCamera == null)
            {
                playerCamera = GetComponentInChildren<Camera>();
            }
            if (playerCamera != null)
            {
                cameraDefaultLocalPosition = playerCamera.transform.localPosition;
                playerCamera.fieldOfView = standardFieldOfView;
            }
        }

        private void Update()
        {
            HandleCameraRotation();
            
            if (allowHeadbob && playerCamera != null)
            {
                ApplyProceduralHeadbob();
            }

            if (playerCamera != null)
            {
                ApplyTunnelVisionFieldOfView();
            }
        }

        /// <summary>
        /// Rota la cámara verticalmente (Clampeado) y rota el cuerpo del jugador horizontalmente de forma unísona.
        /// </summary>
        private void HandleCameraRotation()
        {
            CustomInputManager input = CustomInputManager.Instance;
            if (input == null) return;

            float mouseX = input.LookInput.x * lookSensitivityMultiplier * Time.deltaTime;
            float mouseY = input.LookInput.y * lookSensitivityMultiplier * Time.deltaTime;

            xRotation -= mouseY;
            xRotation = Mathf.Clamp(xRotation, verticalClampMin, verticalClampMax);

            // Rotación vertical de la gónada física (Cámara)
            if (playerCamera != null)
            {
                playerCamera.transform.localRotation = Quaternion.Euler(xRotation, 0f, 0f);
            }
            else
            {
                transform.localRotation = Quaternion.Euler(xRotation, 0f, 0f);
            }

            // Rotación lateral del cuerpo entero del personaje
            if (playerBody != null)
            {
                playerBody.Rotate(Vector3.up * mouseX);
            }
        }

        /// <summary>
        /// Efecto procedimental matemático de Headbobbing que recrea el balanceo de la cabeza al caminar.
        /// Se acelera si el deudor está moviéndose por el suelo de azulejos.
        /// </summary>
        private void ApplyProceduralHeadbob()
        {
            CustomInputManager input = CustomInputManager.Instance;
            if (input == null) return;

            float speedMagnitude = input.MovementInput.magnitude;

            if (speedMagnitude > 0.1f)
            {
                // El balanceo se acumula proporcionalmente al tiempo y movimiento del jugador
                float currentFrequencyMultiplier = input.IsHoldBreathPressed ? 0.7f : 1.2f;
                bobTimer += Time.deltaTime * (bobFrequency * currentFrequencyMultiplier);

                float horizontalOffset = Mathf.Cos(bobTimer) * bobHorizontalAmount * speedMagnitude;
                float verticalOffset = Mathf.Sin(bobTimer * 2f) * bobVerticalAmount * speedMagnitude;

                playerCamera.transform.localPosition = new Vector3(
                    cameraDefaultLocalPosition.x + horizontalOffset,
                    cameraDefaultLocalPosition.y + verticalOffset,
                    cameraDefaultLocalPosition.z
                );
            }
            else
            {
                // Retornar suavemente a la posición de reposo ocular
                bobTimer = 0f;
                playerCamera.transform.localPosition = Vector3.Lerp(
                    playerCamera.transform.localPosition,
                    cameraDefaultLocalPosition,
                    Time.deltaTime * 5.0f
                );
            }
        }

        /// <summary>
        /// Transiciona gradualmente el Field Of View de la lente de la cámara para acentuar el claustrofóbico efecto
        /// de aguantar la respiración, simulando una focalización fóbica en el vacío liminal.
        /// </summary>
        private void ApplyTunnelVisionFieldOfView()
        {
            CustomInputManager input = CustomInputManager.Instance;
            if (input == null) return;

            float targetFOV = input.IsHoldBreathPressed ? holdBreathFieldOfView : standardFieldOfView;
            playerCamera.fieldOfView = Mathf.Lerp(playerCamera.fieldOfView, targetFOV, Time.deltaTime * fovTransitionSpeed);
        }
    }
}
