# The painted island

[![Gold and green meadow grass beneath the pines along a hillside path](screenshots/world-hillside.webp)](screenshots/world-hillside.webp)

Look along the shadow at the trail edge. The same gold and green patches run across the soil, short grass and taller plants. A few blades have a broken line on their shaded side. The pines carry a darker stroke under each tier of branches. The strongest outline stays on the traveler.

The gallery uses WebGL 2. On WebGL 1 the game draws travelers and wardrobe portraits directly because the [outline pass](../client/src/rendering/character-ink.ts) needs a separate depth texture. The painted shading and the strokes on plants and buildings still work in that mode.

## From the orchard to Fifth Avenue

| Orchard at 10:30 AM | Fifth Avenue at 12:42 PM |
| --- | --- |
| [![Apple trees, broad leaves and wildflowers in a patch of shade](screenshots/world-orchard.webp)](screenshots/world-orchard.webp) | [![Palm fronds against the blue glass of Fifth Avenue](screenshots/world-fifth.webp)](screenshots/world-fifth.webp) |

The [brush texture](../client/src/rendering/pixels.ts) packs short chisel strokes and broader patches of colour into one 128 × 128 tile. Wood, stone, fabric, glass and foliage each pick up a different amount of that pattern. Mipmaps soften the small marks as they recede. Signs, traffic lights and screens keep their lettering and light patterns.

## Light on the water

| Pantalan Pier at 6:30 AM | Baguio Landing at 5:37 PM |
| --- | --- |
| [![Apricot clouds and a bright path of light on the water at Pantalan Pier](screenshots/world-sunrise.webp)](screenshots/world-sunrise.webp) | [![Sunset behind the hills seen from the Palawan ferry landing in Baguio](screenshots/world-sunset.webp)](screenshots/world-sunset.webp) |

The [cloud layers](../client/src/world/atmosphere/sky.ts) catch light on their sunward edges. Sunrise brings pale coral over lavender. Sunset deepens the shadows to plum and lights the cloud tops in gold. The sea samples the same clouds, then trades foam for longer strokes offshore. The air and water meet in the same horizon colour.

[![A single meteor between blue clouds above the lantern at Pantalan Pier](screenshots/world-meteor.webp)](screenshots/world-meteor.webp)

Look up from the pier after dark. Stars brighten independently, and a [meteor](../client/src/world/atmosphere/sky-effects.ts) occasionally crosses a clear patch. Its timing and direction come from the shared sea clock. Two players looking the same way see the same streak. The clouds can hide it.

## Below Twin Lagoon

[![A diver passes between crystal clusters beneath a limestone arch in Twin Lagoon](screenshots/world-lagoon.webp)](screenshots/world-lagoon.webp)

Short brush marks follow the [seabed](../client/src/world/terrain/ground.ts) under the reef. The crystals cast pools of light across the cave floor in Twin Lagoon, Secret Lagoon and Cathedral Cave. The water softens their colours with depth.

## Above the city

| Smokey Mountain at 5:18 PM | Araw exit at 12:04 AM |
| --- | --- |
| [![Towers of BGC glowing violet below the mountain viewing deck](screenshots/world-summit.webp)](screenshots/world-summit.webp) | [![Lit offices and the Araw exit on the elevated highway](screenshots/world-skyway.webp)](screenshots/world-skyway.webp) |

The [colour grade](../client/src/rendering/shaders.ts) cools the darkest shades and eases bright highlights toward white as the light changes. It runs in the world materials, leaving the interface and wardrobe lighting independent. Distant towers share batches. Their windows keep larger reflections and bands of light while fine mullions fade with screen size.

## Mall of Asia

| On the plaza | From Meridian One, 1.09 km away |
| --- | --- |
| [![Gold lattice of the Globe in front of the curved mall entrance](screenshots/world-plaza.webp)](screenshots/world-plaza.webp) | [![Mall of Asia, the rooftop football pitch and the MOA Eye seen through a magnified view](screenshots/world-mall.webp)](screenshots/world-mall.webp) |

At a distance, [one opaque mesh](../client/src/world/moa/far.ts) carries the frontage, Globe, roof, pitch, garage wings and cinema dome. The palms and the MOA Eye keep their own lightweight shapes. The silhouette stays visible until the full district is ready.

| Previous view from Smokey Mountain | Same view with the distant mall |
| --- | --- |
| [![The old renderer shows patches of bare terrain behind the BGC towers](screenshots/world-bay-before.webp)](screenshots/world-bay-before.webp) | [![Both mall wings and the MOA Eye are visible beyond the BGC towers](screenshots/world-bay.webp)](screenshots/world-bay.webp) |

The last pair looks across **1.59 km** from the summit to the centre of the mall. The old renderer dropped separate building clusters at different distances. The magnified shots use the game's optics just above the railings. The towers still block the parts of the mall behind them.

## Reproduce the views

Run `pnpm perf:render gallery` from the project root. Chromium writes twelve WebP frames to `test-results/world-gallery/`. The [camera positions and clocks](../scripts/perf/gallery.ts) use the local renderer with a simulated player and no HUD. The earlier mountain view is a reference capture from before this change. Wind, tiny particles and how quickly a district finishes streaming can vary between runs.

See [rendering measurements](performance.md), [field and tree detail](vegetation.md), [daylight](daylight.md) and [Bay City](bay-city.md).
