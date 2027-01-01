# A day on the island

The clock in the upper left of the minimap shows the same island time for everyone. **One game hour takes 50 seconds.** Sunrise to sunset takes ten minutes. Another ten brings you back to sunrise. You can stay in one spot for the entire cycle.

<details>
<summary>Watch a full day in 9.6 seconds</summary>

![The north shore under moonlight, sunrise, midday sun and sunset](screenshots/north-shore-cycle.webp)

The camera stayed on the beach north of the mall for 20 real minutes. Each frame shows one game hour.

</details>

## Morning on the east coast

Look east from the beach north of the Mall of Asia around **6 AM**. The low sun lights the tops of the palms and leaves a gold reflection on the waves. By midmorning, look up for wispy cirrus and small patches of cirrocumulus above the rounded cumulus clouds. The flatter bands below them are stratus.

<p>
  <img src="screenshots/island-sunrise.webp" alt="Sunrise through coastal palms at 6:27 AM" width="49%">
  <img src="screenshots/daytime-clouds.webp" alt="Four layers of clouds above the north shore at 10:18 AM" width="49%">
</p>

## Burnham Lake

Swim south of the Island Pavilion in Baguio and look back at the red roof. Its reflection breaks into short strokes as ripples pass. At dusk, the four lanterns light the deck and leave gold streaks across the water.

<p>
  <img src="screenshots/burnham-day.webp" alt="The pavilion roof and trees reflected in the lake at 10 AM" width="49%">
  <img src="screenshots/burnham-dusk.webp" alt="Gold lantern reflections below the pavilion just after sunset" width="49%">
</p>

## Sunset and moonrise

Follow the highway west from Camp and walk down to the beach. Face west a little before **6 PM** to watch the light turn orange, rose and violet. Turn east as the sun sets to see the moon rise. The moon casts a cooler reflection across the water.

<p>
  <img src="screenshots/west-coast-sunset.webp" alt="The sun sinks between two islands at 5:33 PM" width="49%">
  <img src="screenshots/coastal-moonrise.webp" alt="The moon shines through broken clouds at 7:18 PM" width="49%">
</p>

## After dark

Walk Fifth Avenue in [BGC](bgc/README.md) or take a GT across the river to [Metro Manila](metro.md). Watch the headlight beams follow the road as you turn. Look across the street to see faint shafts of light below tall lamps. Light falls across pavements, nearby walls and people. Look up for a mix of warm apartment windows, cool offices and dark rooms.

<p>
  <img src="screenshots/bgc-night.webp" alt="Streetlights illuminate the crossing on Fifth Avenue at 8:24 PM" width="49%">
  <img src="screenshots/metro-night.webp" alt="Lit windows beneath the Metro Manila skyway at 9:57 PM" width="49%">
</p>

## How time reaches the scene

- The [room](../server/room.ts) sends a [tick](../shared/time.ts) from 0 through 23,999. Each tick lasts 50 ms. Server time determines the phase, so leaving the island empty or restarting the room preserves the cycle.
- [Daylight](../client/src/rendering/daylight.ts) calculates the sun direction, moonlight, haze and lamp intensity for each scene. The [sky](../client/src/world/atmosphere/sky.ts) lights the cloud edges facing the low sun while their undersides deepen to violet and blue. Its four cloud layers move across one [pixel texture](../client/src/world/atmosphere/clouds.ts) with the shared wave clock.
- [Stars and meteors](../client/src/world/atmosphere/sky-effects.ts) appear behind the clouds in the same sky draw. Each star has its own pulse. A shared seed gives each 12-second window a different launch time, bearing and arc. Players looking in the same direction see the same meteor, even if one joined mid-flight.
- [Water](../client/src/world/water/ocean.ts) samples that same cloud texture. On hardware renderers, [Burnham Lake](../client/src/world/districts/baguio/reflection.ts) also reflects the pavilion, swan boats, lamps and simplified shoreline. A single 320 × 192 pass runs when the camera is near the lake, above water and facing the basin. Moving players and vehicles stay out of the reflection.
- A [16 × 16 normal map](../client/src/rendering/materials/relief.ts) gives bricks bevelled edges and clay tiles curved faces. [Terrain occlusion](../client/src/world/terrain/occlusion.ts) reduces skylight in nearby hollows and fades out by 20 metres. The [colour grade](../client/src/rendering/shaders.ts) cools daylight shadows and lifts dark tones at night. It leaves the interface and character preview alone.
- Trees and buildings use [morning, noon and afternoon shadow maps](../client/src/world/terrain/masks.ts). The [lighting shader](../client/src/rendering/lighting.ts) blends their footprints as the sun moves.
- The [local light map](../client/src/world/terrain/lamps.ts) covers a 512-metre square. It stores the light colour and surface height for nearby [lamps and lanterns](../client/src/world/infrastructure/lamps.ts). The map shifts after 64 metres of travel on either axis. The three nearest occupied cars on the ground can project moving beams.

Run `pnpm exec node --import tsx --test tests/daylight.test.ts tests/atmosphere.test.ts tests/shadows.test.ts tests/lamps.test.ts tests/ocean.test.ts tests/reflection.test.ts tests/architecture.test.ts tests/social.test.ts` to check the cycle, sky, shadows, lighting, water, materials and multiplayer clock.

Compare the [dawn, sunset and meteor views](world-art.md#light-on-the-water). Run `pnpm exec playwright test tests/sky-paint.spec.ts` to check the rendered sky. It samples the shader at dawn, dusk and night, including a meteor passing behind a cloud.
