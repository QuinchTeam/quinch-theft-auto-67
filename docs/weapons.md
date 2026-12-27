# Weapons

Press a number key to equip a weapon. Click the left mouse button to attack. On touchscreens, tap the weapon name beside your health to cycle through the loadout. Drag the view to aim and use the crosshair button to attack.

| Key | Weapon | Tap | Hold |
| --- | --- | --- | --- |
| Backquote | Fists | Throw the next punch in a six-hit combination. | Keep punching. |
| **1** | Bow | Release a single arrow. | Draw for **0.92 seconds**, then release a piercing fire arrow. |
| **2** | Sword | Chain four different cuts. | After **0.28 seconds**, thrust and spin. Sprint to dash instead. |
| **3** | AK-47 | Fire one tracer. | Fire **10 rounds per second** at 76% of normal movement speed. |
| **4** | Wand | Launch an orb that bursts on contact. | Channel for **1 second** to cast a beam automatically. Release before starting another cast. |

## Aim with the camera

Keep the target under the center dot. Drawing a bow leaves the camera angle, zoom and field of view unchanged. Your character turns to face the shot, even when you were running in the opposite direction. At close zoom, your character fades around the sight so you can still see the target.

Watch the charge ring fill. Flames climb the bow limbs and the arrowhead glows as the draw reaches full strength. Release to send a red trail through every opponent in the line of fire. Regular arrows and rifle rounds stop at the first opponent.

| Full draw at camp | Piercing shot on Bonifacio High Street |
| --- | --- |
| [![Fire gathering at the bow with the target under the center dot](screenshots/bow-draw.webp)](screenshots/bow-draw.webp) | [![A fire arrow crossing BGC’s promenade](screenshots/fire-arrow.webp)](screenshots/fire-arrow.webp) |

## Pick a shot

| Attack | Range | Timing and effects |
| --- | --- | --- |
| Bow | 115 m | Both arrows travel at 52 m/s. Leave 0.26 seconds between releases. |
| AK-47 | 120 m | Rounds travel at 165 m/s. Look for a muzzle flash, ejected brass, gold tracer and impact sparks. |
| Wand orb | 85 m | The orb travels at 31 m/s. The blast reaches 3.25 m from impact. Leave 0.46 seconds between casts. |
| Wand beam | 135 m | The beam strikes all opponents along a single line instantly. Recovery takes 0.55 seconds. |

Projectiles take time to arrive, so aim ahead of a moving target. A wall can still block the path from your weapon even if you can see over it. Solid cover stops a piercing shot and shields players on the far side of an explosion. Water impacts kick up a splash.

| Automatic fire | Charged beam |
| --- | --- |
| [![Deniel’s rifle firing a gold tracer](screenshots/rifle-tracer.webp)](screenshots/rifle-tracer.webp) | [![Shabu’s wand sending a blue beam through a target](screenshots/wand-beam.webp)](screenshots/wand-beam.webp) |

## Close the gap

Face an opponent before punching or cutting. Watch the trail of the striking hand or blade. A punch produces a pressure ring on the contact frame, and sword cuts leave broad arcs that show the direction of the sweep.

For a **ground dash**, run while holding **Shift** and hold attack with the sword equipped. The dash covers up to 9.6 m. For an **air dash**, jump from a sprint and attack while airborne. Even a tap sends you up to 14.4 m. A solid obstacle stops either lunge.

See [weapon timings and movement](../shared/actions.ts) and [damage per hit](../shared/battle.ts) for the values used by the server.
