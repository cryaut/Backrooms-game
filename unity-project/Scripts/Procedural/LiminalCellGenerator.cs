using UnityEngine;
using System.Collections.Generic;
using EchoesOfLiminality.Core;

namespace EchoesOfLiminality.Procedural
{
    /// <summary>
    /// Generador procedural de espacios liminales gobernado por Semilla (Seed).
    /// Instancia celdas (ILiminalCell) basándose en conectores modularizados para evitar solapamientos físicos.
    /// Diseñado para ser determinista: misma semilla produce exactamente el mismo infinito de oficinas/pasillos.
    /// </summary>
    public class LiminalCellGenerator : MonoBehaviour
    {
        [Header("Estructura de Semilla")]
        [SerializeField] private int globalSeed = 849204214;
        [SerializeField] private bool useRandomSeedAtStart = false;

        [Header("Prefabs de Celdas Modulares")]
        [SerializeField] private List<GameObject> cellPrefabs;
        [SerializeField] private int maxActiveCells = 10;
        
        [Header("Punto de Partida")]
        [SerializeField] private Transform generationOrigin;

        private Queue<GameObject> activeCells = new Queue<GameObject>();
        private List<Transform> availableConnectors = new List<Transform>();
        private System.Random pseudoRandomGenerator;

        private void Start()
        {
            InitializeGenerator();
        }

        /// <summary>
        /// Inicializa el estado determinista aprovechando la semilla pseudoaleatoria estándar de C#.
        /// </summary>
        public void InitializeGenerator()
        {
            if (useRandomSeedAtStart)
            {
                globalSeed = Random.Range(100000, 999999);
            }

            pseudoRandomGenerator = new System.Random(globalSeed);
            
            // Registrar origen como conector inicial
            if (generationOrigin != null)
            {
                availableConnectors.Add(generationOrigin);
            }

            GenerateInitialMaze();
        }

        /// <summary>
        /// Genera la zona de inicio utilizando la cola deslizante de celdas activas para mantener alta tasa de FPS.
        /// </summary>
        private void GenerateInitialMaze()
        {
            for (int i = 0; i < maxActiveCells; i++)
            {
                SpawnNextCell();
            }
        }

        /// <summary>
        /// Algoritmo modular de encaje de celdas. Busca un conector abierto, elige una pieza compatible por semilla,
        /// calcula el offset rotacional e instancia el prefab de pasillo/oficina.
        /// </summary>
        public void SpawnNextCell()
        {
            if (cellPrefabs == null || cellPrefabs.Count == 0 || availableConnectors.Count == 0) return;

            // Extraer el conector más antiguo (Breadth-First generation feel)
            Transform connector = availableConnectors[0];
            availableConnectors.RemoveAt(0);

            // Selección determinista mediante la semilla cargada
            int randomIndex = pseudoRandomGenerator.Next(0, cellPrefabs.Count);
            GameObject chosenPrefab = cellPrefabs[randomIndex];

            // Instanciar y encajar geométricamente
            GameObject newCellObj = Instantiate(chosenPrefab, connector.position, connector.rotation);
            ILiminalCell cellComponent = newCellObj.GetComponent<ILiminalCell>();

            if (cellComponent != null)
            {
                cellComponent.InitializeProceduralState(globalSeed);
                
                // Extraer nuevos conectores para continuar extendiendo el laberinto
                foreach (Transform connPoint in cellComponent.ConnectionPoints)
                {
                    if (connPoint != connector)
                    {
                        availableConnectors.Add(connPoint);
                    }
                }
            }

            activeCells.Enqueue(newCellObj);

            // Recorte de celdas lejanas para prevenir saturación de memoria en dispositivos móviles
            if (activeCells.Count > maxActiveCells)
            {
                GameObject decommissionedCell = activeCells.Dequeue();
                ILiminalCell comp = decommissionedCell.GetComponent<ILiminalCell>();
                comp?.DeconstructCell();
                Destroy(decommissionedCell);
            }
        }

        /// <summary>
        /// Seteo externo de semilla, útil si se recibe desde el socket de sincronización del host de multijugador local.
        /// </summary>
        public void SetGlobalSeed(int networkSeed)
        {
            globalSeed = networkSeed;
            
            // Limpiar activos
            while (activeCells.Count > 0)
            {
                Destroy(activeCells.Dequeue());
            }
            availableConnectors.Clear();
            
            InitializeGenerator();
        }
    }
}
