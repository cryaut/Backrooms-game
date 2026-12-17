# Echoes of Liminality — Procedural Generation & Software 2.5D Engine Documentation

## 1. Core Idea & Design Philosophy

The procedural world system in **Echoes of Liminality** generates vast, claustrophobic yet navigable **liminal spaces** (*Backrooms Level 0: Offices* and *Level 37: Poolrooms*) alternating between narrow hallways, thin free-standing interior partitions (`WALL_T = 0.2`) that stop in open floor, `1x1` structural pillars (`6`), and monumental columned halls — while guaranteeing **100% determinism, zero trapped states, strict seen-geometry invariance, and continuous exit reachability**.

All systems consume a single **`100 x 100` world-unit data model** (`1 cell = 1 world unit`, `GRID_SIZE = 100`, `GRID_CELL_COUNT = 10000`) exported from `src/components/ProceduralMapGenerator.ts`. Both the **Software 2.5D DDA Engine** (`src/engine/SoftwareLiminalEngine.ts` + `src/components/FasePrototipadoTres.tsx`) and the **2D Preproduction Simulator** (`src/components/GraphGenerator2D.tsx`) share the same typed arrays, DDA raytracer, thin-wall circle collision resolver, light visibility bitsets, and frontier growth rules.

---

## 2. Single Source of Truth Data Model (`100 x 100`)

### Core Files
| File | Role |
| :--- | :--- |
| `src/components/ProceduralMapGenerator.ts` | Unified `100 x 100` typed-array generator (`cells`, `wallBits`, `wallSideCounts`, `seenBits`), `SeededRandom` LCG PRNG, `CORRIDOR_WIDTH = 2` band builders (`getCorridorBandCells`), Amanatides-Woo `traceDDA(from, to, mode)`, `resolveCircleWallCollision`, `recomputeLightVis`/`isCellInLightVis`, Rule 4 pillars & partitions, `attachRoomExit`, Tarjan `findWalkablePockets` + 40-round `runLoopPass`, and Rule 5 `stepFrontierExpansion` with `digLoopFromLeaf` fallback. |
| `src/components/StructureTemplates.ts` | Shared catalog of `25` `StructureTemplate` data recipes (`20` classic rooms + `5` large hall recipes), supporting `rect` and rotatable `l_hall` polygon footprints plus prop and floor-hole placements. |
| `src/engine/SoftwareLiminalEngine.ts` | Zero-allocation software 2.5D DDA raycaster + half-res (`RENDER_SCALE = 0.5`) floor/ceiling perspective caster with `CEIL_H = 1.25`, `EYE_H = 0.5`, perspective ceiling tile grid lines & emissive flat light panels, shared `sampleLightAt` lighting model (`AMBIENT = 0.03`, `LIGHT_R = 9`, `EXPOSURE = 0.72` LUT), cached per-cell floor/ceiling irradiance grids, and film grain/scanlines/vignette. |
| `src/components/FasePrototipadoTres.tsx` | 3D game shell integrating `SoftwareLiminalEngine` with `stepFrontierExpansion` (executed prior to raycasting every frame), incremental `syncIncrementalChanges` dirty cell/light updates (covering both branch growth and runtime loop digs), Spanish radio warnings on `deadEnd` leaves, and the `100x100` minimap / `15x15` pause radar drawing `wallBits` lines. |
| `src/components/GraphGenerator2D.tsx` | Synchronized 2D simulator rendering the `100 x 100` grid (`cameraZoom = 22`), drawing `wallBits` as thin dark lines (`0` red skirting), `6` pillars and `4` furniture blocks, casting DDA `seenBits` visibility rays, moving with `resolveCircleWallCollision` (`PLAYER_RADIUS = 0.25`), displaying pocket metrics, and stepping `stepFrontierExpansion`. |

### Typed Array Schema (`100 x 100` = `10,000` cells)
* **`cells: Uint8Array(10000)`:**
  * `0` (`CELL_WALL`): Solid rock perimeter (not walkable).
  * `1` (`CELL_CORRIDOR`): Walkable carved hallway.
  * `2` (`CELL_ROOM`): Walkable room / hall floor.
  * `3` (`CELL_START_NODE`): Protected `5x5` start hub (`38..42`) and graph node pivots.
  * `4` (`CELL_FURNITURE`): Furniture blocker (blocks player walking & `'light'` rays; **transparent** to camera `'ray'` casts; **never** receives `wallBits`).
  * `5` (`CELL_EXIT`): Walkable extraction portal placed on the deepest reachable leaf node (`node_81_47` on seed `849204214`).
  * `6` (`CELL_PILLAR`): Solid `1x1` square pillar (blocks walking, camera rays, and light).
* **`wallBits: Uint8Array(10000)`:** Bitflags `WALL_N = 1`, `WALL_E = 2`, `WALL_S = 4`, `WALL_W = 8`.
  * **Derived walls:** Any walkable cell `(1, 2, 3, 5)` bordering `0` (`CELL_WALL`) or `6` (`CELL_PILLAR`) automatically gets the matching edge bit (`wallBits` is never derived next to `4`).
  * **Partitions:** Free-standing interior thin walls set matching symmetric bits (`WALL_N`/`WALL_S` or `WALL_E`/`WALL_W`) on both walkable cells sharing each partition edge.
  * **`wallSideCounts: Uint8Array(10000)`:** Precomputed popcount (`0..4`) of `wallBits & 15`, driving floor/ceiling corner darkening `(1 - 0.12 * wallSideCounts[idx])`.
* **`seenBits: Uint8Array(10000)`:** `bit 0` (`SEEN_CELL = 1`) marks cell visibility; `bits 1..4` (`SEEN_N/E/S/W = 2, 4, 8, 16`) mark observed wall sides as `traceDDA` traverses cells.
* **`lightVis: Uint32Array(12)` per light:** Compact bitset covering the `(2 * LIGHT_R + 1)^2 = 19 x 19 = 361` neighborhood (`LIGHT_R = 9`), computed via `recomputeLightVis` using `'light'`-mode `traceDDA` (capped at `<= 8` dirty lights per frame on runtime geometry edits; flicker intensity changes never re-cast `lightVis`).

---

## 3. Core Algorithms & Simulation Rules

### Amanatides-Woo DDA & Thin Walls (`WALL_T = 0.2`)
* **`traceDDA(fromX, fromY, toX, toY, mode, cells, wallBits, outHit?, seenBits?)`:**
  * Steps cleanly across grid cells in world units without heap allocations.
  * Evaluates slab intersections with thin wall thickness `WALL_T = 0.2` (`HALF_WALL_T = 0.1` offset toward viewer) on every active `wallBits` side (`WALL_N/E/S/W`).
  * Evaluates exposed `0.1 x 0.1` orthogonal corner fillets where neighboring horizontal and vertical wall slabs meet at a grid vertex (propagating diagonal `0`/`6` `cellCode` and facing `seenBits`), ensuring `1x1` pillars (`6`), convex rock corners (`0`), and partition L-junctions render as continuous 90° corners with zero diagonal notches.
  * **Mode `'ray'`:** Stops on solid `0`/`6` or any active `wallBits` slab/corner fillet; ignores `4` (`CELL_FURNITURE`). If `seenBits` is provided, marks traversed cells (`SEEN_CELL`) and hit wall faces (`bit << 1`).
  * **Mode `'light'`:** Stops on `0`, `6`, `4` (furniture occlusion), and `wallBits`/corner fillets.
* **Shared Circle Collision (`resolveCircleWallCollision`):**
  * Circle radius `PLAYER_RADIUS = 0.25`, wall clearance `WALL_COLLISION_DIST = PLAYER_RADIUS + HALF_WALL_T = 0.35` to any `wallBits` line segment, and circle-vs-AABB overlap blocking against `0`, `4`, and `6`.
  * Resolves X-axis then Y-axis movement independently for smooth wall sliding in both 3D (`SoftwareLiminalEngine`) and 2D (`GraphGenerator2D`).

### Wide Corridors (`CORRIDOR_WIDTH = 2`), Loops & Pocket Elimination
1. **Topologic Skeleton, Room Exits & Protected Cells (`Phase 1–2`):**
   * `GraphEdge.cells` preserves the 1-cell centerline while `CORRIDOR_WIDTH = 2` (`getCorridorBandCells`) paints and validates a 2-cell-wide band (East partner `(cx + 1, cy)` for N/S edges, South partner `(cx, cy + 1)` for E/W edges) checking outer orthogonal rock clearance (`cx - 1`/`cx + 2` or `cy - 1`/`cy + 2`).
   * At all three room-placement sites (generation milestone `spawnedCount % 5 === 0`, leaf backfill `idx % 2 === 0`, and runtime `expandLeafNodeAtRuntime`), `attachRoomExit` sprouts one exit corridor from the room's node with probability `0.8` so rooms do not permanently terminate frontier growth.
   * Builds `protectedCells` covering every `getCorridorBandCells` tile of all `GraphEdge.cells`, active `GraphNode` anchors, the `5x5` start hub, and the exit (`node_78_39` on seed `849204214`).
2. **Interior Pillars (`6`), Partitions (`3..12` Edges) & Repair (`Phase 3`):**
   * Inside large hall stamps (`BIG_HALL_KINDS`), places `1x1` solid pillars (`>= 3` cells apart, never on the hall's outer ring, node center, or `protectedCells`).
   * Places straight horizontal/vertical partitions of `3..12` cell edges in `wallBits` (`H` or `V`), running flood-fill (`computeWalkableReachableMask` over walkable `cells` respecting `wallBits`), never blocking 2-cell corridor openings (`entranceProtected` + `touchesCorridorOpening`).
   * If placing a partition creates an unreachable pocket or seals any node/hall cell, the offending partition is **shortened edge-by-edge down to `3` or removed** (never discarding the room itself).
   * Whenever rollback occurs during `placeFurnitureInRoom` or `tryPlacePillar`, the full 5-cell `wallBits` neighborhood (`center + N/S/E/W`) is snapshotted and restored so symmetric partition bits remain strictly consistent.
3. **Tarjan Pocket Detection & 40-Round Loop Pass (`Phase 4`):**
   * Defines a **pocket** (`findWalkablePockets`) via Tarjan articulation points on the walkable `(cells + wallBits)` graph as any set of walkable cells cut off from start by a single cell containing **no frontier leaf** and **no exit**.
   * Runs up to `40` rounds of `runLoopPass`: for each pocket (with probability `0.6`), bucketed BFS (`wallSteps` `1..6`) digs through non-protected `CELL_WALL` (`0`) cells to the nearest walkable cell outside all pockets, carving a 2-wide loop (`carveDugPathWithWidth`, pruning degree-1 side stubs) and re-finding pockets after each dig.

### Seen-Geometry Invariance & Frontier Leaf Expansion
* **Seen Invariance Guards:** `canMutateCellWithoutViolatingSeen` and `canMutateWallBitWithoutViolatingSeen` forbid any runtime growth or loop dig from altering already-seen cell codes (`SEEN_CELL`), seen wall faces (`SEEN_N/E/S/W`), or solid neighbors behind a seen wall face.
* **Frontier List (`stepFrontierExpansion`) & Runtime Fallback:**
  * Maintains a cached frontier leaf list (`frontierLeafIds`), rebuilding only when entering a new integer cell (`frontierPlayerCellKey`).
  * Runs **before** raycasting on each frame: synchronously expands all frontier leaves within `EXPAND_NOW = 28` units until none remain, then background-expands at most `1` frontier leaf per frame in `(28, GROW_RADIUS = 40]`.
  * If a frontier leaf cannot sprout a valid branch corridor, `digLoopFromLeaf` first attempts to dig through up to `6` non-protected `0` cells (respecting `seenBits`) to an existing walkable cell `>= 8` walking steps away; only if that dig also fails is `deadEnd = true` set and a Spanish warning (`failedReasons`) emitted to the 3D radio and 2D console log.

### Software 2.5D Rendering, Lighting & Tone Mapping
* **Projection (`SoftwareLiminalEngine`):** `EYE_H = 0.5`, `CEIL_H = 1.25`, `F = height` (`top = horizon - (CEIL_H - EYE_H) * F / d`, `bottom = horizon + EYE_H * F / d`, preserving camera walk bob and jump offset), `FOG_START = 10`, `FOG_FULL = 14`, `RAY_RANGE = 16`.
* **Half-Res Upscale (`RENDER_SCALE = 0.5`):** Renders floor/ceiling scanlines, `128x128` seamlessly wrapping textures (no vertical border/edge bands), 3-height tangent-smoothed wall columns, emissive flat ceiling fixtures, whole-world ceiling tile grid lines, floor hole abyss cutouts, and lit billboard sprites into a single preallocated `640x360` `ImageData` buffer (`0` per-frame allocations) upscaled with `imageSmoothingEnabled = false`.
* **Lighting & Tone Map:** `AMBIENT_LIGHT = 0.03`, `LIGHT_POWER = 6.5`, inverse-square attenuation `I * cos(theta) / (d^2 + 0.25)` cut at `LIGHT_R = 9`, flashlight cone (`FLASHLIGHT_POWER = 5.2`) occluded by `wallBits`/`0`/`6` (no furniture shadows), smooth vertex-local wall contact AO (`0.76` concave corner, `0.88` wall edge, `1.0` open center), and `4096`-entry LUT computing `sqrt(1 - exp(-EXPOSURE * light * albedo))` (`EXPOSURE = 0.72`).
* **Connected-Vertex `3x3` Point-Light & Bounce Cache:** Both floor and ceiling cache `3x3` point-light / indirect ceiling bounce irradiance per visible cell using wall-connected neighbor visibility masks (`9`-bit neighborhood masks), producing C0-continuous shadow penumbras with zero grid-square jumps and zero light bleed through walls.

---

## 4. Verification & Measured Benchmarks

All checks ran cleanly on the TypeScript codebase:

* **Corner & Pillar Geometry (`traceDDA`):** `146 / 146` pillar sweep rays, `187 / 187` rock corner rays, and `101 / 101` L-partition corner rays hit continuously on outer `WALL_T / 2 = 0.1` corner fillets (`0` notches or wrong texture codes).
* **Floor/Ceiling C0 Continuity & Wall Tangent Smoothing:** `0 / 2,118` open shared-edge discontinuities across `floorLightGrid` and `ceilLightGrid`, ceiling indirect bounce stays softly below floor direct light (`0.859 < 3.987`), and wall-tangent seam delta across integer borders is `< 0.0007`.
* **Seed `849204214` (With `CORRIDOR_WIDTH = 2` + Loop Pass):** `77` nodes, `76` edges, `25` rooms (`3` open halls, `1` big furnished room), `15` pillars, `6` partitions (`34` edges), `38` crossing corridors, `0` dead ends, `0` pocket cells (`0.00%`), `exitNodeId = 'node_78_39'`, `1,500` reachable walkable cells, `exitReachable = true`, `allNodesReachable = true`.
* **31-Seed Pocket Metric (`849204214` + `1..30`):**
  * Original 1-cell corridor baseline: `6,144 / 39,162` walkable cells in pockets (**`15.69%`**, max `55.09%`, `0 / 31` zero-pocket seeds).
  * `CORRIDOR_WIDTH = 2` + `attachRoomExit` (before `runLoopPass`): `652 / 48,701` (**`1.34%`**, max `4.85%`, `0 / 31` zero-pocket seeds).
  * After `runLoopPass` (40 rounds): `145 / 49,225` (**`0.29%`**, max `1.22%`, `6 / 31` zero-pocket seeds; remaining `1–9` cell alcoves sit behind non-`0` pillars/furniture/partitions or `protectedCells`).
* **31-Seed Runtime Full Exploration & Determinism:** `31 / 31` seeds completed full frontier exploration (`0` `Math.random` calls, 100% deterministic across runs, `0` closed doorways); runtime dig fallback reduced dead-end leaves across 31 seeds from `1,451` (`46.81 / seed`) down to `435` (`14.03 / seed`, `-70.0%`).
* **500-Step Corridor-Exploring Walk & Seen Invariance:** `0` mutations on any `SEEN_CELL` or seen `wallBits` across `500` simulation steps.
* **Lighting Calibration:** `fixturePoolOut = 0.9149`, `darkCornerOut = 0.0948`.
* **CPU Render Frame Time (`1280x720`, internal `640x360` at `RENDER_SCALE = 0.5`, Node `npx tsx`):**
  * Before 200 walk steps: `median = 28.09 ms`, `p95 = 82.32 ms`
  * After 200 walk steps: `median = 15.05 ms`, `p95 = 19.03 ms`
