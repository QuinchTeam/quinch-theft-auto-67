# Project layout and asset checks

Most models in this game are TypeScript builders. [The scene](../client/src/scene.ts) connects them to the camera, lighting and game state. A model lives with its feature. A district places models and controls which ones are visible.

## Where things live

| Work | Location |
| --- | --- |
| Terrain mesh, ground shading, road masks and paving | [world/terrain](../client/src/world/terrain/) |
| Trees, grass and flowers | [world/vegetation](../client/src/world/vegetation/) |
| Rocks, beach debris, ocean and distant scenery | [rocks](../client/src/world/rocks/), [shoreline](../client/src/world/shoreline/), [water](../client/src/world/water/), [atmosphere](../client/src/world/atmosphere/) |
| Building shells, interiors and landmark models | [world/buildings](../client/src/world/buildings/) |
| Streets, paths, barriers and the harbor | [world/infrastructure](../client/src/world/infrastructure/) |
| Furniture, signs and small objects | [world/props](../client/src/world/props/) |
| Site layouts, district landmarks and streaming | [world/districts](../client/src/world/districts/) |
| Mall of Asia, parking, market and rooftop attractions | [floor plans and collision](../shared/moa/), [rendering](../client/src/world/moa/), [directory](../client/src/ui/map/mall-directory.ts), [walking routes](../client/src/ui/map/mall-route.ts) |
| SM by the Bay | [ride paths and stations](../shared/by-the-bay/), [boarding and seats](../server/park-rides.ts), [park models](../client/src/world/districts/by-the-bay/) |
| Smokey Mountain rubbish | [rafts and drift cells](../shared/smokey/river.ts), [shared displacement](../server/drift.ts) |
| Western province, farm roads, rivers and crater lakes | [survey and movement](../shared/province/), [landmarks](../client/src/world/districts/province/), [paving](../client/src/world/terrain/paving/province.ts), [route planner](../client/src/ui/map/province-map.ts) |
| BGC beach and both banks of the Manila channel | [survey](../shared/waterfront/), [meshes](../client/src/world/districts/waterfront/), [map](../client/src/ui/map/waterfront-map.ts) |
| Palawan islands, resort, dive passages and mainland piers | [survey and routes](../shared/palawan/), [district meshes](../client/src/world/districts/palawan/), [chart](../client/src/ui/map/palawan-map.ts) |
| Speedboats, kayaks and swimming | [hull motion](../shared/watercraft.ts), [navigation](../server/watercraft.ts), [boat models](../client/src/vehicles/boats.ts), [strokes](../client/src/animation/swimming.ts) |
| Skyline estates and Baguio slopes | [parcels](../shared/bgc/parcels.ts), [villas](../client/src/world/districts/bgc/estates.ts), [hillside homes](../shared/baguio/homes.ts), [cliffs](../shared/baguio/coast.ts) |
| Animated pedestrians, walking paths and shop staff | [city residents](../client/src/world/districts/people.ts), [Metro Manila](../client/src/world/districts/metro/people.ts), [BGC](../client/src/world/districts/bgc/people.ts) |
| Metro Manila roads, buildings, sewers, bridges and map | [shared/metro](../shared/metro/), [district meshes](../client/src/world/districts/metro/), [river bridges](../client/src/world/infrastructure/river-bridges.ts), [map](../client/src/ui/map/manila-map.ts) |
| Metro coastline, port, gardens and paving | [survey](../shared/metro/survey.ts), [bay](../shared/metro/bay.ts), [parks](../shared/metro/gardens.ts), [sidewalks](../shared/metro/sidewalks.ts) |
| Condos, shop interiors and facade details | [floor plans](../shared/metro/residences.ts), [store fixtures](../shared/metro/chains.ts), [building shells](../client/src/world/districts/metro/cladding.ts), [nearby details](../client/src/world/districts/metro/closeups.ts) |
| Geometry, lighting, materials, pixel scale and level of detail (LOD) | [rendering](../client/src/rendering/) |
| [Time of day](daylight.md), sky and night lighting | [clock](../shared/time.ts), [sun and moon](../client/src/rendering/daylight.ts), [atmosphere](../client/src/world/atmosphere/), [lamp positions](../client/src/world/infrastructure/lamps.ts), [light map](../client/src/world/terrain/lamps.ts) |
| People, vehicles, movement and effects | [characters](../client/src/characters/), [vehicles](../client/src/vehicles/), [animation](../client/src/animation/), [effects](../client/src/effects/) |
| Camera, controls and [account settings](persistence.md) | [camera](../client/src/camera/), [input](../client/src/input/), [browser preferences](../client/src/preferences/), [validation](../server/preferences.ts), [store](../server/store.ts) |
| Joining the world and drawing the first frame | [entry](../client/src/App.tsx), [loading steps](../client/src/ui/WorldLoading.tsx), [scene](../client/src/scene.ts), [terrain worker](../client/src/world/terrain/survey.worker.ts) |
| Menus, HUD and maps | [inventory](../client/src/ui/InventoryMenu.tsx), [game menu](../client/src/ui/PauseMenu.tsx), [map controls](map.md), [map drawing](../client/src/ui/map/), [overview build](../scripts/assets/island-map.ts) |
| Music, ambience and effects | [Sound sheet and map audit](audio/README.md), [audio engine](../client/src/audio/), [mastering scripts](../scripts/audio/) |
| Static menu art served at `/assets/ui/` | [client/public/assets/ui](../client/public/assets/ui/) |
| Account and room connections | [network](../client/src/network/) |
| Proximity voice chat | [capture and playback](../client/src/voice/), [distance and audio format](../shared/voice.ts), [room relay](../server/room.ts) |
| Ranged attacks, melee, cover and damage | [actions](../shared/actions.ts), [combat](../server/combat.ts), [sight lines](../server/sight.ts), [weapon controls](weapons.md) |
| Runes and hit feedback | [guide](runes.md), [paths and stats](../shared/runes.ts), [server rules](../server/runes.ts), [dialog](../client/src/ui/RuneDialog.tsx), [status](../client/src/ui/RuneHud.tsx), [hit tint](../client/src/rendering/hit-flash.ts), [health bars](../client/src/ui/VitalMeter.tsx) |
| Weapon wheel, Claymore and bombs | [wheel](../client/src/ui/WeaponWheel.tsx), [gesture](../client/src/input/weapon-wheel.ts), [poses](../client/src/animation/heavy-motion.ts), [grenades](../server/grenades.ts) |
| World bosses | [zones](../shared/bosses.ts), [encounters](../server/bosses/), [models and warnings](../client/src/bosses/), [HUD](../client/src/ui/BossHud.tsx), [combat guide](bosses.md) |
| Health, respawns, recall and rankings | [battle rules](battle.md), [server](../server/battle.ts), [shared values](../shared/battle.ts), [beacon effects](../client/src/effects/beacon.ts), [HUD](../client/src/ui/BattleHud.tsx) |
| World data, collision shapes and rules used by both sides | [shared](../shared/) |
| Authoritative simulation, saves and hosting | [server](../server/), [cloudflare](../cloudflare/) |

## Loading the world

Keep the title visible until the renderer draws a frame with the local player. [Game](../client/src/ui/Game.tsx) lets the browser paint each loading step before the next batch of work. The HUD and controls become active after that first frame.

The [terrain grid](../client/src/world/terrain/grid.ts) uses any completed worker samples for the starting position. It fills missing tiles locally with the [same survey](../client/src/world/terrain/survey.ts). Check both paths with `pnpm test:e2e -g "world entry|entry works"`.

## Adding a model

1. Start with the closest feature. Build shrubs, vines and planters with [foliage.ts](../client/src/world/vegetation/foliage.ts) as shown in the [vegetation guide](vegetation.md). Keep a house builder in `world/buildings/<district>/` and its placement in the district. Keep collision data in `shared/` when gameplay depends on it.
2. Connect the builder to the existing catalog or site list. For trees, use the [tree catalog](../client/src/world/vegetation/trees/README.md). For buildings, follow the [site contracts](../client/src/world/sites.ts) and the district's renderer. A shared builder must work without importing district assembly.
3. Use the renderer's [LOD profile](../client/src/rendering/lod.ts). These profiles set near and middle distances for GPU and software rendering. Extra retention distance prevents flicker at a boundary. District detail levels are 2 for near, 1 for middle and 0 for far. Set `minDetail` on a feature that intentionally disappears at a lower level. Dense BGC batches always disappear at the far level.
4. Use [pixelGrain](../client/src/rendering/pixels.ts) for trees, vegetation, rocks, beach debris, ground and water. Each scene shares one seeded 128 × 128 RGBA tile. A four-metre repeat gives 32 texels per metre. Nearest sampling preserves the pixels and mipmaps reduce shimmer at distance. Use resting coordinates for moving meshes so the paint follows the model.
   For [painted surfaces](world-art.md), subtract `0.5` from the sampled tile and pass those four channels to [brushPaint](../client/src/rendering/shaders.ts) before lighting. Use the shared `mist` function after lighting so the scene applies its colour grade once. For a grass or crop variation, sample [pasture](../client/src/world/vegetation/grass/paint.ts) at its resting world position to match the soil.
   For fixed district maps and signs, [atlasTexture](../client/src/rendering/pixels.ts) preserves the original dimensions. On WebGL 1 it clamps the edges and skips mipmaps when either dimension falls between powers of two.
5. Register a new renderer or public file in [sources.ts](../scripts/assets/sources.ts). Runtime imports connect helpers to their renderer. Register modules that call `Geometry.mesh()` or import the shader factory or Babylon material, texture or mesh creation APIs. Add a matching geometry audit for a new LOD system. Keep feature-specific shaders with their features and general rendering code independent of world models.

## Adding scenery or water

<p align="center">
  <img src="screenshots/meadow.webp" alt="Close view of the shared paint on wildflowers, grass, soil and bark" width="49%">
  <img src="screenshots/shoreline.webp" alt="Foam along wet sand with sea stars, driftwood, shells and outcrops" width="49%">
  <br>
  <img src="screenshots/water-lilies.webp" alt="A floating lily, reeds and pixel reflections on Burnham Lake" width="49%">
  <img src="screenshots/fountain.webp" alt="Footstep ripples, jets and edge foam at the Rose Garden fountain" width="49%">
</p>

For a rock, beach find or water lily, add its kind to [Scenery](../client/src/world/terrain/scenery.ts). Register its seeded placements and builder in [landmarks.ts](../client/src/world/landmarks.ts). Use the tree detail levels and declare a triangle budget for each in [landscape.ts](../scripts/assets/landscape.ts). A zero budget means the object must disappear at that distance. Meadow patches have separate distance limits.

[Reef patches](../client/src/world/water/reef.ts) sample the rendered bed in 16 m squares around the player. Add submerged models to [marine.ts](../client/src/world/water/marine.ts). Keep each patch’s seed stable across detail levels. Depth and shelter select marine life or river stones. The Smokey and Manila runoff surveys also allow submerged litter. [The seabed audit](../scripts/assets/reef.ts) checks repeatable placement, materials and triangle counts for four sample habitats.

Use the shared [elevation survey](../shared/terrain.ts) for changes that affect footing, wheels or plant roots. [Erosion](../shared/erosion.ts) adds small undulations in pasture and deeper channels in the highlands. The survey preserves level building sites, cuts [paddy beds and banks](../shared/province/terraces.ts) and raises [roadbeds](../shared/roadbed.ts). [Rock weathering](../client/src/world/terrain/geology.ts) follows the exposed face even on near-vertical cuts.

The [road painter](../client/src/world/terrain/paving/detail.ts) redraws nearby pavement from the district surveys in a 192 m square around the camera. Roads with painted mesh strips keep those markings. [Sidewalks](../shared/sidewalks.ts) taper at crossings and entrances. The [curb mesh](../client/src/world/infrastructure/curbs.ts) and movement use the same [slab heights](../shared/curbs.ts). Check the road crown, bridge approaches and curb triangles with `node --import tsx --test tests/roadbed.test.ts tests/province-wayside.test.ts`.

The [terrain grid](../client/src/world/terrain/grid.ts) uses six tile sizes from 20 to 640 metres. The nearest mesh samples every 42 cm on GPU and 71 cm on software or without a worker. The [survey worker](../client/src/world/terrain/survey.worker.ts) stays active after entry to prepare tiles as the camera moves. A distant respawn refines the camera footprint while the rest of the tiles stream in. Pass the grid's `sample` function to plants to reuse surveyed heights and follow the mesh diagonals.

On sharp slopes the grid uses the surrounding heights to choose the diagonal that better follows the contour. The outer row keeps its original split for stitching. The [ground shader](../client/src/world/terrain/ground.ts) uses slope, elevation and local material heights to blend rock, grass and soil. Compare road edges, slopes and waterlines against the [landscape gallery](landscape/README.md).

For a pool, define its footprint, surface height and bed in [basins.ts](../shared/basins.ts). Use the same dimensions for movement, water contact and rendering. Register the pool's district profile, any upper bowls and jet paths in the [water catalog](../client/src/world/water/catalog.ts). Each stream ends on the waterline of its receiving pool. Set per-tier limits for the surface and jets in [the water audit](../scripts/assets/water.ts). The coast, pond and river use the [terrain grid](../client/src/world/terrain/grid.ts). They share the same water material and impact effects as local pools.

Use [waterLevel(x, z, height)](../shared/baguio/water.ts) when a player or projectile can reach a raised bowl. Omitting the height selects the ground-level surface. This lets a traveler walk under a spillway and climb into the water above it.

For the moving waterline, pass the bed elevation and room clock `seaTime` in seconds to [waveField](../shared/waves.ts). It returns surface height and slopes along both horizontal axes. The [wave shader](../client/src/world/water/waves.ts) uses the same spectrum. Long swells build between 3 m and 13 m of depth. [Rock spray](../client/src/world/water/surf.ts) triggers as a rising crest hits a nearby face.

The terrain grid keeps the submerged floor around the camera. [Surface transparency](../client/src/world/water/ocean.ts) varies with depth, viewing angle and sediment. [Underwater visibility](../client/src/world/water/optics.ts) follows the camera across the moving surface. Run `node --import tsx --test tests/ocean.test.ts` to check both terrain resolutions, wave slopes, spray, visibility and reef streaming.

## What the build checks

Run `pnpm assets` from the project root. The client build runs the same checks automatically.

- **Source coverage** scans client TypeScript for new renderers. It follows runtime imports under `world`, `characters`, `vehicles`, `effects` and `rendering`. It rejects missing or unregistered modules, reverse imports into district assembly and unlisted files in `client/public`.
- **[Trees](../scripts/assets/trees.ts)** checks every generated form twice for repeatable geometry, valid vertex data and per-tier triangle limits. It also checks the shared texture, mipmaps, switching distances and distant atlas capacity. Run `pnpm trees` for the counts by design.
- **[Landscape](../scripts/assets/landscape.ts)** checks every rock, shoreline and lily placement, plus representative grass, flower bed and terrain meshes. It checks both graphics profiles, compares boulders with collision data and verifies when small details disappear.
- **[Water](../scripts/assets/water.ts)** checks registered pools and streams, shoreline tiles, open sea, splash geometry and the mirrored shore of Burnham Lake. The Manila samples cover the river crossing, open estero, covered sewer and flood bypass. The audit verifies waterlines, jet landings, switching distances and triangle budgets.
- **[Districts](../scripts/assets/districts.ts)** measures Baguio features, BGC blocks and street batches, Smokey Mountain patches and Pantalan houses. Each visible tier must draw valid geometry within its budget. Triangle counts may stay level or fall with distance. Limits round up from measured counts per site or tree mesh.
- **[Regions](../scripts/assets/regions.ts)** checks every provincial site, waterfront tile and Skyline Hills estate. It tests each visible level of detail twice, verifies placement bounds and compares triangle counts against the region's budget. The [island guide](province/README.md) shows where to inspect the results in game.
- **[Metro Manila](../scripts/assets/manila.ts)** checks the city's tile catalog, sign atlas, station geometry and building details at street, middle and rooftop heights. The [district checks](metro.md#district-checks) cover both directions of each skyway, stairs, pier routes, shop entrances and map selections.
- **[Mall of Asia](../scripts/assets/mall.ts)** rebuilds every visible tier of each streamed exhibit, checks its bounds and material channels, and verifies each sign against the lettering atlas. The [directory tests](../tests/moa-directory.test.ts) walk the actual collision surfaces to each destination.

The shared [mesh checks](../scripts/assets/mesh.ts) build each audited form twice and compare positions, normals, colors, indices and any texture coordinates. The paint check verifies that the running materials bind the shared texture with the expected dimensions, wrapping, sampling and mipmaps.

Source coverage follows imports. It cannot measure a new function inside an existing module. Independent renderers such as characters and standalone props receive source checks only. Atlas views, masks and menu artwork have their own dimensions.

Run `pnpm test` for the regression suite and `pnpm build` for type checks, asset checks and the production bundles. The [province tests](../tests/province.test.ts) check tree placement and the strandline on the extended shore. The [Bay City tests](../tests/baycity.test.ts) cover the offshore limit, pier, garage ramps and floor transitions.

For scene, effect or networking changes, use the [performance checks](performance.md) to compare the same hardware and route. For combat changes, check [weapon timing and hit detection](../tests/heavy-weapons.test.ts), [boss behavior](../tests/boss-ai.test.ts), [model animation](../tests/boss-models.test.ts) and [multiplayer encounters](../tests/boss-room.test.ts). Run `pnpm test:e2e` to exercise the weapon wheel and a boss fight in the browser.
