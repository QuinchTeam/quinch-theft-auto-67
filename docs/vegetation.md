# Wild vegetation, lawns and garden foliage

## Roadside thickets

Look along the country roads near the mill, on lakeshores and above the bends on Kennon Road. [Wild plants](../client/src/world/vegetation/grass/thickets.ts) grow in uneven stands. Broad leaves fan out close to the ground, flowering shrubs carry trailing vines and talahib seed heads rise above them. Roots can grow as close as 12 centimetres to the pavement edge. Leaves can reach over it. Planted and fallow fields, bus stops, drives, clipped lawns and sports pitches stay clear.

Each 20 × 20 metre patch samples the terrain under individual stems. Two scales of noise control how dense a stand becomes across patch boundaries. Plants keep their roots and species when detail changes. The [meadow shader](../client/src/world/vegetation/grass/meadow.ts) reads UV rows 4–7 for these taller plants, with wind and footstep movement weighted by height. Thickets switch to simplified geometry at 18 metres on GPU or 12 on software and fade away by 76 or 39 metres. On GPU, [wider stands](#beyond-the-near-plants) replace them.

At the **Baguio Orchidarium**, flowering vines wind around the entrance posts and trail from hanging baskets. Follow the lakeside path toward the Rose Garden for yellow flowers in wooden planters. The lawn reaches the edge of the path.

| Orchidarium entrance | Lakeside path |
| --- | --- |
| [![Individual climbing leaves and flowers beside the Fern Walk sign](screenshots/orchidarium.webp)](screenshots/orchidarium.webp) | [![Folded leaves and yellow flowers along the Baguio lawn](screenshots/park-planter.webp)](screenshots/park-planter.webp) |

In **BGC**, look beside the benches at 29th Street. The planters have branching stems and overlapping leaves. Short grass fills the spaces between paths and beds.

[![A flowering hedge and clipped grass beside 29th Street in BGC](screenshots/greenway.webp)](screenshots/greenway.webp)

## Where grass grows

The [paving plans](../client/src/world/terrain/paving/plots.ts) describe both the painted ground and the footprint available to plants. The [lawn index](../client/src/world/vegetation/grass/lawns.ts) checks the topmost feature at each seed. Buildings, paths, water and the three bridge approaches stay clear. Baguio and BGC lawns can grow inside the wider exclusion zone for woodland and boulders. In Pantalan, the same check makes room for grass around the nursery, plaza and spring.

Short grass fills the gaps between taller plants, including in the Windmill Ogre’s clearing and along the shoulder of Camp Drive. Each 5 × 5 metre patch of open grassland holds up to 256 [tufts](../client/src/world/vegetation/grass/litter.ts) on GPU or 144 on software. Half grow lower and spread between their neighbours. Each tuft has 18 blades on 24 triangles, gathered into three small fans so their roots read as one painted clump. The roots follow the slope while the tips sway in the wind and bend underfoot. Lawns and sports fields keep a shorter cut with the chalk lines exposed.

[![Short grass between wildflowers on the slope beside the road](screenshots/grass-patches.webp)](screenshots/grass-patches.webp)

The [ground cover renderer](../client/src/world/vegetation/grass/cover.ts) draws both heights in one instanced batch. The lower tufts fade first. These fine tufts all disappear by 12 metres from the player on GPU or 7 metres on software. The renderer checks each root against its own range after half a metre of movement, including vertically. It keeps one step of overlap so the fade can finish before a tuft leaves the batch.

The [terrain shader](../client/src/world/terrain/ground.ts), short tufts and tall meadow blades share a [field of colour](../client/src/world/vegetation/grass/paint.ts) anchored in metres. On the [hillside trail](world-art.md), the same sweep of olive, straw or cool green runs from the ground up the stalks. Wind moves the blades while their colour stays attached. Four of the 18 blades in each nearby tuft get a broken dark edge, which fades as the blade approaches pixel width. Beyond the last plants the soil carries the pattern on its own.

The [root shadows](../client/src/world/vegetation/grass/shade.ts) darken the ground under clusters of blades. A 64 × 64 single-channel texture covers 32 metres around the player. It uses the surveyed roots before distance culling, so the shade stays in place as individual tufts fade. Shorter grass casts less shade. The [terrain shader](../client/src/world/terrain/ground.ts) blends this shadow into the painted grass at the edge of the patch.

Each 12 × 12 metre [meadow patch](../client/src/world/vegetation/grass/clumps.ts) tries another 352 seeded tufts with five taller blades apiece. A [height sampler](../client/src/world/terrain/grid.ts) fits each blade to the terrain triangle beneath it. This keeps roots grounded across tile seams. In Baguio, grass thins out where the hillside gives way to bare rock.

Moving between detail levels preserves the seed positions. The taller grass switches to a simpler mesh at 17 metres on GPU or 9 on software, then fades out by 38 or 19 metres. The [streamer](../client/src/world/vegetation/grass/meadow.ts) retains meshes a little longer on the way out.

### Beyond the near plants

On GPU, rings of wider plants carry the vegetation towards the horizon. Each ring doubles the size of its patches, its range and the width of its plants. It holds about as many plants as the ring inside it, so they cover a [similar share of the ground](performance.md#distant-plants) at every distance.

| Plants | Rings reach | One plant stands for |
| --- | --- | --- |
| Short grass | 24, 48, 96 and 192 m | Several tufts, as 32 single-triangle blades |
| Brush | 181, 362 and 724 m | A stand of leaves, talahib plumes and flowers on 56 triangles |
| Crops | 90, 181 and 362 m | A length of several rows, on 20 triangles in the crop’s colour |

Every ring rises over the distance where the finer plants inside it sink, which hides the change. Distant brush follows the same rules as the thickets and distant rows the same rules as the crops, so a hillside carries what the player will find on it up close. Plants beside a road, bund or wall get narrower. Short grass skips slopes steeper than 1 in 2.

Each plant bends along the [terrain tile](../client/src/world/terrain/grid.ts) drawn beneath it. After a respawn, the rings wait for that tile’s survey. They share two milliseconds of each frame, nearest ring first.

The [camera check](../client/src/world/vegetation/grass/view.ts) keeps one draw per ring. It skips plants outside the image, with room for the whole bent fan and a little camera motion. A turn, zoom or step can expose more plants without a new survey. The root shadow map still sees every nearby plant.

The other three ground cover batches draw weeds, pebbles and fallen leaves. The [placement rules](../client/src/world/vegetation/grass/litter.ts) sample 10 metre patches, favouring stones on paths and leaves under trees. These instances shrink out of view at 21 metres from the camera on GPU or 13 on software. See the [landscape gallery](landscape/README.md) for roadside and woodland views.

## Tree silhouettes

Pines and spruces use staggered, uneven whorls of boughs. Each tier gets a darker lower shelf and brighter shoots toward the crown, so the outline stays layered at middle detail. The [distant atlas](../client/src/world/vegetation/trees/impostors.ts) bakes that same middle geometry for far views, then shifts its canopy gently toward mountain haze with distance. This keeps the tree line continuous while allowing fine branch shapes to merge into broader painted masses.

The [street tree renderer](../client/src/world/vegetation/trees/regional.ts) groups whole blocks of distant palms and rain trees. The Mall of Asia courtyards share a single batch so the palms remain visible around the Globe from Meridian One.

## Adding a plant

Use [`fan`, `shrub`, `vine` and `bloom`](../client/src/world/vegetation/foliage.ts) in the host district’s frame and pass its detail level. These builders reuse the [tree blades](../client/src/world/vegetation/trees/foliage.ts) and the shared 128 × 128 grain tile at 32 texels per metre. The [garden shader](../client/src/rendering/materials/garden.ts) reads each leaf’s side and length from the fractional part of its surface code in both the [district](../client/src/rendering/materials/architecture.ts) and [Metro Manila](../client/src/world/districts/metro/material.ts) materials. Veins and flecks follow the leaf as the wind moves its tip. Pots and stems stay fixed.

Run `pnpm assets` after editing a plant. The [landscape audit](../scripts/assets/landscape.ts) rebuilds seven grass habitats, five garden fixtures and three whole Pantalan gardens. It checks triangle budgets, repeatable geometry, paint, blade tips and paired leaf edges. Add a sample and budgets there for each new plant family.

The [thicket audit](../scripts/assets/thickets.ts) checks four sample patches for repeatable geometry, leaf and seed-head detail, wind weights and triangle budgets at all three mesh levels.

Run `node --import tsx --test tests/landscape.test.ts tests/forest.test.ts tests/vegetation.test.ts` to check lawns, road edges, water, crossings, woodland and shadow coverage. The [tree catalog](../client/src/world/vegetation/trees/README.md) covers the larger trees and their distant silhouettes.
