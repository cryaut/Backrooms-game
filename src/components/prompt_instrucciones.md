# Plan de Desarrollo en 4 Fases: Echoes of Liminality

Este documento contiene las especificaciones recibidas para la mejora del generador de mapas del proyecto. Se realizarán 4 entregas (1/4 del prompt por cada comando CONTINÚA).

## ESTADO POR FASES
- [x] **Fase 1**: Crear un catálogo masivo de 16 estructuras aleatorias en `STRUCTURE_TEMPLATES`, ajustar la frecuencia de generación (conectar cada 5 nodos a una estructura especial), desactivar por completo al Espectro (hecho), añadir y centrar el minimapa rotante estilo brújula radar de Fortnite en el HUD superior derecho (hecho), y corregir la paleta visual amarilla húmeda/ocre en techos, suelos y paredes para eliminar los negros.
- [x] **Fase 2**: Implementación avanzada de validación de tamaños en nodos (Nodo Hoja robusto) evitando superposiciones espaciales complejas (hecho: se incorporó interfaz de metadatos tipada y validación rigurosa de tipo de nodo, tamaños mínimos y máximos por plantilla, prevención de repetición contigua, y chequeo estricto de colisión de cuadrícula).
- [x] **Fase 3**: Añadir el ecosistema de decoración detallada (mesas, archivadores, mesas de reuniones, sillas volcadas, etc.) y objetos de ambientación dentro de pasillos y habitaciones sutiles sin saturar el espacio (hecho: se incorporó renderizador de billboards 2.5D retro CRT, mapeo de blockers a celdas transitables por rayos pero sólidas al paso, y spawn dinámico en expansión de nivel).
- [x] **Fase 4**: Añadir de forma rara y controlada los vehículos policiacos, de servicio, barreras y elementos de mantenimiento especiales en espacios que realmente quepan por su escala, asegurando que sigan la lógica espacial, y dar un pulido general de consistencia (hecho: se añadieron 4 plantillas raras y excepcionales con vehículos policiales retro, ambulancias de servicio de ASINC, barreras blindadas, y compuertas de filtrado pesado sismográficas con su respectivo renderizado y lógica espacial de colisiones).

---

## 1. INVESTIGACIÓN Y REFERENCIA VISUAL (Fase 1)
- Color dominante: Amarillo envejecido o amarillo sucio (ocre, mostaza húmedo).
- Acústica de plafones con rejilla metálica en el techo.
- Suelo de moqueta con manchas de humedad.
- Cero techos o suelos negros en el nivel de Oficinas.
- Iluminación física coherente con luz de lámparas direccionales y fluorescentes empotrados.
- Materiales mates para que se sienta el desgaste y la textura rugosa.

## 2. CATÁLOGO COMPLETO DE ESTRUCTURAS (Fase 1)
Se definen las siguientes 16 plantillas:
1. **HABITACIÓN VACÍA** (`LAB_VACIA`) - Silenciosa y húmeda.
2. **HABITACIÓN PEQUEÑA CON MESA** (`HAB_MESA`) - Mesa central solitaria.
3. **HABITACIÓN CON VARIAS MESAS** (`HAB_MESAS_MULTI`) - Distribución administrativa.
4. **HABITACIÓN CON CLOSET O ARCHIVADOR** (`HAB_ARCHIVADORES`) - Almacenamiento burocrático de carpetas.
5. **HABITACIÓN CON MUEBLES DAÑADOS** (`HAB_MUEBLES_ROTO`) - Destrucción física en el nivel.
6. **HABITACIÓN CON MUEBLES ATRAPADOS O DESPLAZADOS** (`MUEBLES_TRAP`) - Mobiliario incrustado o suspendido de forma caótica.
7. **HABITACIÓN CON MÚLTIPLES AGUJEROS O ROTURAS** (`AGUJEROS`) - Huecos y fisuras al vacío sismológico.
8. **HABITACIÓN DE MANTENIMIENTO** (`HAB_MANTENIMIENTO`) - Filtros hidráulicos y disyuntores.
9. **HABITACIÓN DE TRANSICIÓN** (`CHAMBER_TRANS`) - Compuertas de seguridad e intercomunicadores.
10. **HABITACIÓN CON PANELES ELÉCTRICOS** (`HAB_PANELES_ELEC`) - Cableado expuesto y disyuntores de pared.
11. **HABITACIÓN CON ESCRITORIOS Y SILLAS** (`HAB_DESK_S_CHAIR`) - Estaciones de trabajo abandonadas.
12. **HABITACIÓN DE ALMACENAMIENTO** (`SALA_ALMACEN`) - Cajas y estuches apilados.
13. **HABITACIÓN CON ELEMENTOS DE OFICINA DISPERSOS** (`HAB_OFIC_DISPERSO`) - Desorden de papeles y material de oficina.
14. **SALA DE OBSERVACIÓN ACÚSTICA** (`OBSERVACION`) - Sistemas de visualización sismográfica y pantallas de tubo.
15. **HABITACIÓN DE SERVICIO** (`HAB_SERVICIO`) - Carretas e implementos de limpieza.
16. **HABITACIÓN PARCIALMENTE COLAPSADA** (`DESTRUIDA`) - Columnas rotas de yeso y andamios.

## 3. FRECUENCIA DE GENERACIÓN DE ESTRUCTURAS (Fase 1)
- Cada 5 nodos creados por el algoritmo procedural, se debe forzar el posicionamiento de una estructura especial del catálogo en un nodo válido.
- Selección aleatoria, evitando duplicar de inmediato la misma estructura consecutiva.
