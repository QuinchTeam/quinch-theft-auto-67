# Wild vegetation, lawns and garden foliage

## Roadside thickets

Look along the country roads near the mill, on lakeshores and above the bends on Kennon Road. [Wild plants](../client/src/world/vegetation/grass/thickets.ts) grow in uneven stands. Broad leaves fan out close to the ground, flowering shrubs carry trailing vines and talahib seed heads rise above them. Roots can grow as close as 12 centimetres to the pavement edge. Leaves can reach over it. Planted and fallow fields, bus stops, drives, clipped lawns and sports pitches stay clear.

Each 20 × 20 metre patch samples the terrain under individual stems. Two scales of noise control how dense a stand becomes across patch boundaries. Plants keep their roots and species when detail changes. The [meadow shader](../client/src/world/vegetation/grass/meadow.ts) reads UV rows 4–7 for these taller plants, with wind and footstep movement weighted by height. Thickets switch to simplified geometry at 18 metres on GPU or 12 on software and fade away by 76 or 39 metres.

At the **Baguio Orchidarium**, flowering vines wind around the entrance posts and trail from hanging baskets. Follow the lakeside path toward the Rose Garden for yellow flowers in wooden planters. The lawn reaches the edge of the path.

| Orchidarium entrance | Lakeside path |
| --- | --- |
| [![Individual climbing leaves and flowers beside the Fern Walk sign](screenshots/orchidarium.webp)](screenshots/orchidarium.webp) | [![Folded leaves and yellow flowers along the Baguio lawn](screenshots/park-planter.webp)](screenshots/park-planter.webp) |

In **BGC**, look beside the benches at 29th Street. The planters have branching stems and overlapping leaves. Short grass fills the spaces between paths and beds.

[![A flowering hedge and clipped grass beside 29th Street in BGC](screenshots/greenway.webp)](screenshots/greenway.webp)

## Where grass grows

The [paving plans](../client/src/world/terrain/paving/plots.ts) describe both the painted ground and the footprint available to plants. The [lawn index](../client/src/world/vegetation/grass/lawns.ts) checks the topmost feature at each seed. Buildings, paths, water and the three bridge approaches stay clear. Baguio and BGC lawns can grow inside the wider exclusion zone for woodland and boulders. In Pantalan, the same check makes room for grass around the nursery, plaza and spring.

Each 12 × 12 metre [grass patch](../client/src/world/vegetation/grass/clumps.ts) tries 352 seeded tufts with five blades apiece. A [height sampler](../client/src/world/terrain/grid.ts) fits each blade to the terrain triangle beneath it. This keeps roots grounded across tile seams. In Baguio, grass thins out where the hillside gives way to bare rock. Lawns spread the blades farther apart and bend less in the wind. Sports fields keep them shorter and leave the chalk lines exposed.

Moving between detail levels preserves the seed positions. Close grass switches to a simpler mesh at 17 metres on GPU or 9 on software, then fades out by 38 or 19 metres. The [streamer](../client/src/world/vegetation/grass/meadow.ts) retains meshes a little longer on the way out.

Nearby [ground cover](../client/src/world/vegetation/grass/cover.ts) uses four GPU-instanced meshes for tufts, weeds, pebbles and fallen leaves. The [placement rules](../client/src/world/vegetation/grass/litter.ts) sample 10 metre patches, favouring stones on paths and leaves under trees. The instances follow the terrain and shrink out of view at 21 metres on GPU or 13 on software. See the [landscape gallery](landscape/README.md) for roadside and woodland views.

## Adding a plant

Use [`fan`, `shrub`, `vine` and `bloom`](../client/src/world/vegetation/foliage.ts) in the host district’s frame and pass its detail level. These builders reuse the [tree blades](../client/src/world/vegetation/trees/foliage.ts) and the shared 128 × 128 grain tile at 32 texels per metre. The [garden shader](../client/src/rendering/materials/garden.ts) reads each leaf’s side and length from the fractional part of its surface code in both the [district](../client/src/rendering/materials/architecture.ts) and [Metro Manila](../client/src/world/districts/metro/material.ts) materials. Veins and flecks follow the leaf as the wind moves its tip. Pots and stems stay fixed.

Run `pnpm assets` after editing a plant. The [landscape audit](../scripts/assets/landscape.ts) rebuilds seven grass habitats, five garden fixtures and three whole Pantalan gardens. It checks triangle budgets, repeatable geometry, paint, blade tips and paired leaf edges. Add a sample and budgets there for each new plant family.

The [thicket audit](../scripts/assets/thickets.ts) checks four sample patches for repeatable geometry, leaf and seed-head detail, wind weights and triangle budgets at all three mesh levels.

Run `node --import tsx --test tests/landscape.test.ts tests/forest.test.ts tests/vegetation.test.ts` to check lawns, road edges, water, crossings, woodland and shadow coverage. The [tree catalog](../client/src/world/vegetation/trees/README.md) covers the larger trees and their distant silhouettes.
