# In-game performance checks

## Rendering

Run the renderer locally from the project root after installing dependencies. The harness bundles the game into memory and serves it only to Playwright through a local route. No game server, account or database is involved.

```sh
node --import tsx --test tests/render-performance.test.ts
pnpm perf:render drive battle distant metro lake meadow facade sparks camera
```

Set `CHROME_PATH` for a system Chrome installation. On Linux, point `DISPLAY` to an active GPU display. Check the renderer string in the JSON output before comparing timing. `PERF_SOFTWARE=1` exercises Chromium's software path at its lower in-game resolution.

### How to compare changes

Use the same GPU, browser, viewport and power settings for both versions. Close other GPU-heavy tabs and run each route at least three times. Each scene warms up for 120 frames and then measures 300 frames at a fixed camera path. The 1,100 × 720 CSS viewport uses the game's usual resolution cap.

| Run | Workload |
| --- | --- |
| `drive` | Advance along Fifth Avenue in BGC by 195 m with a moving camera. |
| `metro` | Move 195 m through Metro Manila at night from an elevated viewpoint. |
| `lake` | Swim 12 m across Burnham Lake at dusk, facing the pavilion and its reflection. |
| `meadow` | Walk 34.5 m through grass and wildflowers with the camera angled toward the ground. |
| `battle` | Ten nearby players. Nine moving opponents produce five lightning beams, four bullets and their impact events every 12 frames. |
| `distant` | Repeat the same fight 600 m further away. |
| `facade` | Pan across a real office wall at noon and midnight at 35, 250, 650 and 1,200 m. |
| `sparks` | Check that GPU instances illuminate the scene and leave no pixels after expiry. |
| `camera` | Restore a saved radius and exercise pinch, telescope, sniper and mouse-wheel input. |

`frameMs` measures intervals between browser frames. `submitMs` measures main-thread time from engine frame start through draw submission, including injected movement and combat events. It does not time completion on the GPU. Inspect p95 and p99 alongside the number of frames over 33.34 and 50 ms. A 60 Hz display allows roughly 16.67 ms per frame. Compare draw calls and triangles to catch new work even when frame pacing stays capped. `cityResults` counts replies from the optional building worker.

These runs exercise the production scene renderer with simulated player state. End-to-end checks still cover menus, networking, voice, persistence and actual controls.

### Local rendering sample

Chrome reported ANGLE OpenGL ES 3.2 on an NVIDIA GTX 1650. The baseline used the renderer from `3184d1b`. The updated build includes the shared terrain and deck optimizations. Each entry is the median of three runs. Timings are in milliseconds. Lower p95 and p99 values indicate fewer long frames.

| Route | Main thread p50 | Main thread p95 | Frame interval p99 | Draw calls p50 |
| --- | ---: | ---: | ---: | ---: |
| BGC | 6.7 → 6.7 | 14.7 → 11.9 | 26.5 → 17.5 | 187 → 187 |
| Metro Manila at night | 5.8 → 5.5 | 21.4 → 10.6 | 37.5 → 17.1 | 146 → 145 |
| Nearby fight | 6.5 → 7.0 | 19.3 → 11.6 | 26.7 → 17.2 | 330 → 302 |
| Distant fight | 6.4 → 5.1 | 17.0 → 6.9 | 24.7 → 16.9 | 330 → 193 |

Across 3,600 frames per build, 19 frames exceeded 33.34 ms before and three afterward. The nearby fight added 0.5 ms at the median while reducing the longest frame intervals. The remaining spikes were on the two moving routes. Browser scheduling, shader compilation and device limits can change these numbers.

### Lake reflection and lighting

On a GTX 1650, the same dusk swim took **16.7 ms per frame at the median** and **16.9 ms at p95** both before and after the lighting update. The comparison used the renderer from `371d751` with the same `lake` route, Chrome and viewport. Each column shows the median of three 300-frame runs.

| Burnham Lake at dusk | Before | After |
| --- | ---: | ---: |
| Main thread p50 | 6.8 ms | 7.0 ms |
| Draw calls p50 | 374 | 375 |
| Triangles p50 | 468,373 | 496,365 |

The [reflection](../client/src/world/districts/baguio/reflection.ts) draws a single mesh at 320 × 192. The [water audit](../scripts/assets/water.ts) limits it to 26,000 triangles. The scene also draws lamp shafts in the existing halo pass. On the `lake` route, check that `lakePasses` reaches 300 on hardware. Software renderers keep the cloud reflection and report zero extra passes.

### Short grass

The `meadow` route uses the same walk and camera path on both builds. The baseline uses the renderer from `83bec6f`. Each value is the median of five 300-frame runs in Chrome with ANGLE Vulkan on an NVIDIA GTX 1650. Other CPU workloads varied during the runs, so the frame intervals include some scheduling noise.

| Meadow walk | Before | With [short grass](vegetation.md#where-grass-grows) |
| --- | ---: | ---: |
| Frame interval p50 | 16.7 ms | 16.7 ms |
| Frame interval p95 | 23.6 ms | 27.5 ms |
| Frame interval p99 | 31.3 ms | 40.6 ms |
| Main thread p50 | 5.6 ms | 6.1 ms |
| Draw calls p50 | 191 | 191 |
| Triangles p50 | 1,116,251 | 1,160,515 |

The extra blades added 4.0% to the median triangle count on this route. They reuse the existing grass batch and fade out by 12 metres on hardware or 7 metres on software. The median number of frames over 33.34 ms rose from three to six per 300-frame walk.

On the `drive` route, the median frame interval changed from 16.8 to 16.9 ms. The p95 interval rose from 24.2 to 29.5 ms and the p99 interval rose from 58.6 to 61.4 ms. Both builds used 187 draw calls at the median.

In a separate run, the [ground cover update](../client/src/world/vegetation/grass/cover.ts) took 1.8 ms at p95 on the walk and 0.7 ms at p95 on the drive. These timings include the grass, root shadows and litter on the main thread. They exclude GPU execution.

To check coverage, stand beside Camp Drive at `(30, -42)` at noon. Set the camera radius to 5.9 metres, alpha to −π/2 and beta to 1.06 radians. Count visible terrain pixels within four horizontal metres of the player. Divide by the count with only the short grass hidden, leaving the taller plants in place. In this [roadside view](screenshots/grass-patches.webp), 6.6% of those pixels remained visible on the GPU and 17.3% on the software renderer.

### Distant plants

On hardware, [rings of wider plants](vegetation.md#beyond-the-near-plants) take over where the near grass, brush and crops fade. Grass reaches 192 metres, crops 362 and brush 724. The baseline uses the renderer from `2563853`. Each value is the median of three 300-frame runs in Chrome with ANGLE OpenGL on an NVIDIA GTX 1650.

| | Meadow walk | BGC drive |
| --- | ---: | ---: |
| Frame interval p50 | 16.7 → 16.7 ms | 16.7 → 16.7 ms |
| Frame interval p95 | 18.0 → 16.9 ms | 16.8 → 16.9 ms |
| Frame interval p99 | 25.5 → 22.7 ms | 19.1 → 18.4 ms |
| Main thread p50 | 6.2 → 6.5 ms | 7.1 → 7.1 ms |
| Main thread p95 | 17.7 → 15.2 ms | 12.3 → 12.1 ms |
| Draw calls p50 | 191 → 198 | 188 → 194 |
| Triangles p50 | 1,159,902 → 1,911,151 | 442,282 → 474,926 |

GPU timer queries over whole frames, with no frame cap, put the grass out to 96 metres at 0.1–0.6 ms. The last ring of grass, the brush and the crops add another 0.5 ms in open country, 0.4 ms beside the fields and 0.1 ms at the Athletic Bowl. On the software renderer, which draws no rings, the median meadow frame took 233 ms before and 237 ms after across two runs each.

The table below gives the share of the ground covered by short grass at noon, by distance ahead of the player. The camera stays still, with taller plants and litter hidden. A pixel counts as covered when hiding the short grass changes it.

| | 3–6 m | 6–9 m | 9–12 m | 12–18 m | 18–27 m | 27–42 m |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Athletic Bowl, before | 77% | 48% | 6% | 0% | 0% | 0% |
| Athletic Bowl, after | 75% | 76% | 85% | 79% | 72% | 72% |
| Meadow, before | 95% | 70% | 8% | 0% | 0% | 0% |
| Meadow, after | 97% | 93% | 83% | 90% | 89% | 86% |

Over a 480 metre square of the province, the three rings of brush cover 88%, 73% and 63% of the ground that the near thickets would. Crop rows cover 94%, 84% and 71%. The missing share lies beside roads, bunds and trees, where a wide plant has to get narrower.

The rings share two milliseconds of each frame. Crossing the province at 42 m/s, the top speed of a car, every ring stayed full at 55 frames per second. After a respawn, the whole horizon fills within 5 seconds.

### Camera motion and building detail

The façade check reads the centre 96 × 96 pixels as the camera moves horizontally by one eighth of a pixel per step. It compares the green channel across 12 steps, or 110,592 samples per distance. The same office wall at midnight on a GTX 1650 had the following changes. A jump is an absolute change greater than 32 on the 0–255 scale. Means are rounded to two decimal places.

| Wall distance | Mean change before → after | Jumps before → after |
| --- | ---: | ---: |
| 35 m | 0.44 → 0.47 | 319 → 209 |
| 250 m | 2.37 → 2.00 | 1,093 → 185 |
| 650 m | 1.76 → 0.34 | 83 → 0 |
| 1,200 m | 0.72 → 0.00 | 0 → 0 |

This isolates a single wall without overlapping geometry. Check interiors, rooftop trim, angled glass and distant towers in motion too. A low score alone could also mean a loss of visible detail.

### Keeping frame work bounded

- [City streaming](../client/src/world/districts/city-stream.ts) prepares up to four nearby replacements on a worker on devices reporting four or more logical CPUs. Metro Manila and BGC share the queue. The renderer keeps existing meshes until a replacement is ready and discards stale replies after a direction change. Ground within 32 m loads immediately after a long jump. When workers are unavailable, blocked or stalled, the same builders run locally. The time budgets between builds are soft limits because an individual synchronous build can exceed them.
- [Window paint](../client/src/rendering/materials/fenestration.ts) uses projected pane size to filter room lighting, small trim and glass coverage. Magnification reveals the individual rooms again. An unobstructed orbit uses a 32 cm near plane to improve distance precision. Tight collisions, dives, cabs and rides retain the 8 cm clearance.
- [Multiplayer visibility](../client/src/effects/visibility.ts) includes the full sniper range plus 48 m. A further 32 m margin keeps rigs from repeatedly rebuilding at the edge. Telescopes retain distant players. Projectiles crossing into view remain visible. These checks affect rendering only.
- Matching travelers share immutable geometry while skeletons, bows, poses and hit flashes stay independent. The [ranged effects](../client/src/effects/ranged.ts) cache holds up to 12 recent templates. Each projectile keeps its own timing and exact endpoint.
- [Impact sparks](../client/src/effects/shards.ts) use a single 128 KiB instance buffer for up to 2,048 shards. Excess bursts replace the oldest particles. The last shard retires after 430 ms and removes the draw call.

Run the [asset audits](project-structure.md) alongside these scenarios when adding a district, material or effect.

## Browser downloads

Run `pnpm build:client`, then `pnpm perf:workers`. Set `CHROME_PATH` if using
system Chrome. The [check](../scripts/perf/workers.mjs) serves the built
JavaScript on loopback, loads the game module in a fresh browser, starts all
three workers and checks a BGC mesh, a terrain survey and a map tile. It fails
if the workers together fetch over 64 KiB of additional gzipped JavaScript.
Even the smallest separate worker bundle previously exceeded that amount.

The [build plugin](../scripts/assets/shared-workers.ts) gives module workers
the same URLs for shared terrain and geometry code that the scene uses.
Only fingerprinted Vite files under `/assets/bundle/` get a long-lived cache
policy. The HTML entry point still revalidates. A new release can change the
module URLs without requiring a manual cache clear.

A local cold visit downloaded the following JavaScript in Chrome. Counts use
Node's default gzip compression and exclude HTTP headers, CSS, audio, map
images and account libraries loaded separately by the sign-in screen.

| JavaScript | Separate worker bundles | Shared modules |
| --- | ---: | ---: |
| Game entry and static imports | 1,114,772 B | 1,124,552 B |
| Additional requests from workers | 666,436 B | 979 B |
| Combined | 1,781,208 B | 1,125,531 B |

The game entry costs about 10 KB more. Loading all three workers saves about
656 KB overall. A device that skips the workers only pays the entry cost.
The browser still runs each worker in its own context.

## Full-room check

Run these separately on an idle machine to compare steady play with repeated
settings changes.

```sh
pnpm perf:room --no-settings
pnpm perf:room
pnpm perf:room --browser
pnpm test:db
```

The [room benchmark](../scripts/perf/room.ts) connects ten loopback clients,
warms up for 40 ticks and samples 200 movement ticks. Five players fire AKs and
five cast Archmage spells. All ten send synthetic voice frames. The second run
also sends five camera changes per second per player. The room uses the normal
batch encoder and simulates an 80 ms SQL wait. The separate PostgreSQL test
uses Docker and times 20 real updates of ten profiles in a disposable local database.

Compare the simulation callback against the 50 ms server step. Socket handling,
encoding and client decoding also affect patch intervals and total process CPU.
These timings cover a local Node process. A browser frame and a hosted round
trip have separate costs.

### Play in the full room

After `pnpm build:client`, run `pnpm perf:room --browser` with the same
Chrome settings as the renderer check. This replaces one automated player with
[a browser](../scripts/perf/browser.ts) running the built game. It walks from
side to side on Fifth Avenue and turns the camera. The server checks that a
second client actually observed the walk. Five other players fire rifles and
four cast lightning while sending voice frames and changing settings. The
browser draws the HUD, minimap and live effects and runs the audio mix.

`browserFrameMs` measures the time between browser animation callbacks.
`framesOver33ms` counts intervals above 33.34 ms. These intervals include
browser scheduling and the UI. They cannot tell you the GPU cost of one draw.
The endpoint is local and the test account is synthetic. No real accounts,
saved games, authentication server or microphone are needed. Add
`--no-settings` to compare without the automated camera edits.

Three isolated runs of the production client in Chrome on the GTX 1650
gave the following results. Each run lasted about 10.2 seconds. The room
received 450 settings messages per run and saved them in seven batches.
One client saw 500–510 rifle shots and 100 lightning beams per run.

| Run | Browser intervals | Browser p95 | Browser p99 | Over 33.34 ms | Simulation p95 | Client patch p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 614 | 16.8 ms | 16.8 ms | 0 | 9.20 ms | 57.22 ms |
| 2 | 611 | 16.7 ms | 16.8 ms | 2 | 8.94 ms | 56.97 ms |
| 3 | 612 | 16.7 ms | 16.8 ms | 0 | 8.86 ms | 58.57 ms |

Two of 1,837 animation intervals reached 33.4 ms. The slowest simulation
callback took 13.31 ms. All 600 callbacks finished inside the 50 ms step
budget. This tests the local room, one rendering client and nine simulated
clients on one machine. Network latency, mobile GPUs and competing workloads
can all change frame pacing.

### Local sample on Node 22.23.4

The first profile showed frequent terrain and deck lookups on projectile paths.
The [terrain sampler](../shared/terrain.ts) now skips hills where the BGC street
grade fully replaces them. A [spatial index](../shared/surfaces.ts) narrows
deck searches while preserving overlap order. A comparison of 177,689 samples
across the world, BGC boundaries and deck edges found identical heights and
collision results.

Two runs per condition before and after those changes each lasted about
10.3 seconds. These are ranges of per-run p95 measurements. Both versions
included the new persistence code.

| Settings changes per run | Earlier simulation p95 | Updated simulation p95 | Updated client patch interval p95 | Writes per run |
| --- | --- | --- | --- | --- |
| 0 | 16.05–16.44 ms | 9.46–11.18 ms | 58.64–60.21 ms | 1 |
| 500 | 15.69–15.90 ms | 9.55–9.70 ms | 59.29–61.95 ms | 7 |

All 800 updated simulation callbacks fit within 50 ms. The longest callback
took 33.68 ms, while one client patch interval reached 106.60 ms. Each run
with changes serialized about 26 KB of database parameters. The separate local
PostgreSQL 17 check measured 2.07–3.73 ms at p50 and 2.99–5.28 ms at p95 for
a ten-player batch across three runs. Repeat both checks after changes to the save
format or simulation. Timings vary with host load.
