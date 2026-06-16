using UnityEngine;

namespace EchoesOfLiminality.Core
{
    /// <summary>
    /// Contrato para cualquier objeto interactuable dentro del mapa manual o procedural.
    /// Diseñado para que la cámara del jugador (Raycast) o el sistema multijugador P2P lance la interacción.
    /// </summary>
    public interface IInteractable
    {
        string InteractionPrompt { get; }
        bool CanInteract { get; }
        void OnFocusEnter();
        void OnFocusExit();
        void Interact(GameObject instigator);
    }

    /// <summary>
    /// Contrato que define un módulo o celda arquitectónica que soporta inserción procedural estructurada.
    /// </summary>
    public interface ILiminalCell
    {
        string CellID { get; }
        Transform[] ConnectionPoints { get; }
        void InitializeProceduralState(int seed);
        void DeconstructCell();
    }

    /// <summary>
    /// Interfaz para entidades con estados de IA (monstruos/presencias) que patrullan o persiguen en el fondo.
    /// </summary>
    public interface IEntityStateController
    {
        void AlertStateChanged(float currentFearValue);
        void SetTarget(Transform targetTransform);
        void ForceDespawn();
    }

    /// <summary>
    /// Contrato de sincronización P2P para multijugador local futuro.
    /// Permite ser acoplado a un NetworkTransform local o un StateMirror sin rehacer los componentes locales.
    /// </summary>
    public interface INetworkSynchronizable
    {
        uint NetworkID { get; }
        bool IsLocalOwner { get; }
        void OnReceiveStateUpdate(Vector3 position, Quaternion rotation, byte entityState);
        void SetNetworkOwner(bool isLocal);
    }
}
