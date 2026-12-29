# Tree catalog

**18 designs.** Woodland and BGC palms are separate designs. Metro Manila and its waterfront share BGC’s three street designs. The Balete counts once. Leafy, bare and frosted mountain snags share one design. The number of trees changes as roads, slopes and farmland affect available planting space.

Run `pnpm trees` from the project root for current placement counts, triangle counts and texture sizes. [The catalog](catalog.ts) uses the same builders as the game. The preview below shows the original survey and fits each model to its own frame.

Run `pnpm assets` to check each generated form against its triangle budget, the [surface standard](../../../rendering/pixels.ts) and the [detail thresholds](detail.ts). The [LOD profiles](../../../rendering/lod.ts) set the GPU and software distances.

[![All 18 close meshes, labeled by design, region and placement count](catalog.webp)](catalog.webp)

## Pixel scale

All 18 designs use one [128 × 128 RGBA tile](pixels.ts) on their near, software-light and middle meshes. Woodland originally generated its close bark and veins mathematically. Its distant views were 128 pixels wide. That width sets the shared square tile size. One tile repeats every four metres, giving **32 texels per metre** on the projection plane.

The [tree shader](material.ts) projects the tile onto each triangle in its resting pose, accounting for model scale. This keeps the pattern attached through wind, camera motion and changes in tree height. It samples the nearest texel and blends mip levels as the view recedes. Grain, colour, normals and procedural detail follow the same pixel grid. The four texture channels hold noise at 1, 2, 4 and 8 pixel scales. Species retain their own palettes.

[![The original and current oak bark, rain tree foliage, Balete roots and bonsai in matching WebGL 2 views](pixels.webp)](pixels.webp)

## Rendering layers

| Layer | Shared behavior | Special cases and limits |
| --- | --- | --- |
| Geometry | Indexed triangles with vertex colours, normals and UVs. [Tapered limbs](branches.ts) carry continuous bark coordinates. | Broadleaf trees use folded [blades and shoots](sprays.ts). Conifers use needle sprays. Both palms share [split fronds](foliage.ts). |
| Surface detail | The material draws fissures, knots, moss, leaf veins and tip highlights. | Palms have trunk rings. Fruit has a specular highlight. No normal, bump or roughness maps. |
| Light and opacity | [Sunlight and moonlight](../../../../../docs/daylight.md), distance fog, two-sided leaves and light through the canopy. | Lamps retain their colour. Distant silhouettes use alpha cutouts and follow the same time of day as the branches. |
| Ambient occlusion | [Canopy shading](branches.ts) darkens the inner boughs and leaves. Upper shoots and the outer rim get more light. | Vertex colours carry the shading into distant views. There is no dynamic self-shadowing. |
| Shadows | Each [outdoor tree](shade.ts) casts a continuous trunk shadow and a soft footprint for its crown. [World-space pixels](../../../rendering/lighting.ts) blend the morning, noon and afternoon projections across grass and roads. | Bare snags skip the crown. Logs cast along their length. Indoor planters use floor contact patches. |
| Motion | Live crowns sway with the wind. Leaf tips flutter according to their flex weights. | Indoor leaf flex is reduced. Dead wood, Balete roots, snow, pots, stands and lamps stay fixed. |
| Visibility | Close and middle trees can hide individually when they block the camera. [Mesh pools](pool.ts) reuse woodland, BGC and indoor geometry. | Logs stay visible underfoot. The renderer keeps the original collision data. There is no individual branch collision or picking. |
| Variation | Seeded branches and colours keep the same tree recognizable across views. | Street trees reuse five forms per design. Flowers, surviving mountain leaves and snow depend on location. |

### Detail levels

[Woodland](forest.ts) and [regional trees](regional.ts) share [detail thresholds](detail.ts). Close meshes appear within 36 metres on GPU or 14 metres on software. The return trip adds six metres before switching back. Leaf vein highlights fade from 7 to 20 metres. Fine bark fades from 23 to 34 metres or sooner when the grooves become too small on screen.

Outdoor groups switch to individual meshes within 135 metres of the group centre on GPU or 53 metres on software. They keep those meshes for another 12 metres on the way out. The switches have no cross-fade. Fourteen designs use distant silhouettes. Mountain trees keep simplified geometry to preserve slope and snow. Indoor trees leave view with distance.

## Triangle counts

Each column counts triangles per tree at one level of detail, from the mesh index count divided by three. Light is the close mesh on software. A pair in the far column gives GPU and software counts. Ranges include flowering and mountain variants. Indoor counts include pots and stands. The counts exclude benches, buildings and terrain.

| Design | Near | Light | Middle | Far |
| --- | ---: | ---: | ---: | ---: |
| [Oak](foliage.ts) | 76,934 | 25,094 | 10,088 | 18 / 6 |
| [Linden](foliage.ts) | 52,742 | 18,182 | 10,088 | 18 / 6 |
| [Gold](foliage.ts) | 52,742 | 18,182 | 10,088 | 18 / 6 |
| [Apple](foliage.ts) | 44,988 | 20,988 | 9,276 | 18 / 6 |
| [Orange](foliage.ts) | 33,946 | 15,946 | 9,028 | 18 / 6 |
| [Fir](foliage.ts) | 63,984 | 23,704 | 8,254 | 18 / 6 |
| [Spruce](foliage.ts) | 74,640 | 27,576 | 9,630 | 18 / 6 |
| [Woodland palm](foliage.ts) | 8,584 | 5,704 | 3,056 | 18 / 6 |
| [Pine](foliage.ts) | 54,660 | 20,316 | 7,050 | 18 / 6 |
| [BGC street palm](bgc.ts) | 8,528 | 5,608 | 3,020 | 18 / 6 |
| [BGC rain tree](bgc.ts) | 17,224 | 7,448 | 1,844 | 18 / 6 |
| [BGC pocket garden](bgc.ts) | 19,012 | 8,014 | 2,058 | 18 / 6 |
| [Pantalan flowering tree](pantalan.ts) | 12,592–15,436 | 5,500–6,412 | 1,740 | 18 / 6 |
| [Balete](pantalan.ts) | 74,956 | 33,408 | 9,956 | 18 / 6 |
| [Standing snag](smokey.ts) | 560–7,320 | 452–3,356 | 264–1,104 | 144–272 |
| [Fallen log](smokey.ts) | 236–296 | 200–260 | 200–260 | 72–132 |
| [Potted tree](indoor.ts) | 12,028 | 5,280 | 1,668 | — |
| [Bonsai](indoor.ts) | 7,020 | 3,164 | 1,100 | — |

## Distant views and the pine regression

The [atlas builder](impostors.ts) bakes 16 middle meshes into one texture. Nine woodland models, three BGC models, three flowering palettes and the Balete cover 14 designs. Each view occupies **128 × 192 pixels** with a four-pixel border on each side. The extra height fits the silhouette of a whole tree. Close surfaces use the separate square tile.

| Renderer | Slices | Atlas | Power-of-two fallback |
| --- | ---: | ---: | ---: |
| GPU, three depth layers on each axis | 144 | 2,048 × 1,728 | 2,048 × 2,048 |
| Software, one layer on each axis | 48 | 2,048 × 576 | 2,048 × 1,024 |

The original 2,048 × 1,024 texture only fit 80 complete slices. Woodland needed 81. The last overhead pine slice extended beyond the image, leaving streaks on all 606 distant pines. The atlas now allocates full rows for the actual model count.

[![Overhead view of a distant pine before and after the atlas fix](pine.webp)](pine.webp)

## Editing trees

- Edit [woodland species and camera bounds](species.ts), [BGC trees](bgc.ts), [Pantalan trees](pantalan.ts), [Smokey Mountain trees](smokey.ts) or [indoor trees](indoor.ts) here. [Regional sites](sites.ts) map shared placements to builders. Street furniture, garden walls and room furnishings stay with their hosts.
- Coordinates and collision data stay available to both client and server in [terrain](../../../../../shared/terrain.ts), [Baguio plantings](../../../../../shared/baguio/pines.ts), [street fixtures](../../../../../shared/bgc/streetscape.ts), [Metro Manila plazas](../../../../../shared/metro/blocks.ts), [park groves](../../../../../shared/passages.ts), [mountain sites](../../../../../shared/smokey/sites.ts) and [room plans](../../../../../shared/bgc/interiors.ts).
- A separate seeded pass covers the new coast outside the original island survey. It runs before the Baguio rows, whose order carries their species and height. For smaller plants and the grass mask, see [lawns and garden foliage](../../../../../docs/vegetation.md).
- Keep the trunk positions fixed when widening crowns. The renderer shares each species’ height and radius between live boughs, shadow footprints and camera cutaways. [Vegetation tests](../../../../../tests/vegetation.test.ts) check crown overlap, interior shade and the number of shadow projections.
- Run `pnpm trees` and `node --import tsx --test tests/forest.test.ts` after changing a model. The [forest tests](../../../../../tests/forest.test.ts) cover placement counts, material sharing, UVs, geometry, fruit, camera cutaways and mesh reuse. They check the old 81-slice boundary and the full atlas, including visible pixels in the previously clipped half of the pine crown.
