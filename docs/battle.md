# Health and respawning

Your base health is **750 HP**. Check the number and bar at the bottom left. Other players have a bar above their name. Base recovery is half a point every second until full. Taking another hit keeps the recovery clock running.

For a quicker heal, equip [a fish](fishing.md#eat-cook-or-sell) and hold left-click for **1.6 seconds**. You move slowly and cannot attack. Getting hit interrupts the meal and leaves the fish in your pack. Cooked fish restore twice as much health. A cooked legendary also gives you a power for one minute.

Characters and enemies [flash red when they lose HP](screenshots/rune-hit.webp). A short red trail marks the lost part of the health bar. A grey shield absorbs damage first. When it absorbs the whole hit, [the flash is pale blue](screenshots/rune-shield.webp). Press **E** to preview [runes](runes.md) that change health, shields and recovery.

[![A two-player fight on Maharlika Skybridge, with the cyan spawn beacon, both health bars, kill announcement and standings](screenshots/bridge-battle.webp)](screenshots/bridge-battle.webp)

## Damage

| Attack | Damage per target |
| --- | ---: |
| Punch | 160 |
| Sword cut | 215 |
| Sword spin | 370 |
| Ground dash | 285 |
| Air dash | 320 |
| Claymore cleave | 375 |
| Claymore spin | 245 per turn |
| Claymore landing | 485 |
| Arrow | 95 |
| Fully drawn fire arrow | 255 |
| AK-47 round | 31 |
| Wand orb | 130 |
| Wand beam | 340 |
| Bomb | 430 |
| Supercharged bomb | 660 |

At base values, five punches or four sword cuts can defeat a healthy opponent. A rifle needs at least 25 hits. Runes and cooked legendary fish can change these numbers. See the [weapon guide](weapons.md) for timing, range and controls.

## Set a spawn point

1. Stand still on dry, stable ground outside the red [boss zones](bosses.md). Hold **V** for three seconds. On touchscreens, hold the spawn control under your health bar.
2. Look for the cyan marker on **M** or your minimap. Other players can see your character on their maps. Only you see your spawn marker.
3. Your beacon has **2,000 HP**. It retracts under your feet in your view. Other players can still see and damage the full beacon within 36 metres. You cannot damage your own. Setting a new beacon removes the old one.
4. At zero HP, you immediately [return to your beacon at full health](screenshots/beacon-respawn.webp), on the same floor where you placed it. If someone destroys it, you receive a notice and future deaths return you to camp.

Your account keeps the beacon's location, floor and remaining HP between visits. It disappears from the world while you're offline. Rejoining puts you at your last safe location. Press **B** to return to your beacon. A destroyed beacon stays gone.

## Heal and recall

When injured, step inside the green dashed ring around your beacon. It heals **only you** within **six metres** on the same level. Green crosses rise as you recover **250 HP per second**. Missing 50 HP takes 0.2 seconds. A nearly empty 750 HP bar fills in three seconds. Outside the ring, normal recovery resumes.

[![Green crosses and a dashed ring mark the healing area around a spawn beacon](screenshots/beacon-healing.webp)](screenshots/beacon-healing.webp)

Press **B** once on foot or tap **Recall** under your health bar. Keep moving or fighting while the [blue spiral](screenshots/beacon-recall.webp) charges for **1.5 seconds**. Taking damage interrupts the teleport, including boss attacks and burn damage. You can retry immediately. Losing your beacon cancels the trip.

You arrive on your saved floor with your current health and weapon. Healing starts there. Recall works inside a boss zone if you already have a beacon outside. In a car, **B** still brakes.

## Kills and standings

The server credits the player who lands the last hit and announces both names in global chat. The bottom-right panel shows the five leaders and your own rank. Press **Tab** or choose **All** to see everyone online. On small landscape screens the compact panel keeps your rank and the button.

More kills rank first. Fewer deaths break ties, then name and player ID. **Scores reset when you leave.**

Boss victories appear in chat. Defeating a boss or a fledgling adds no PvP kills. Dying to a boss counts as a death and returns you to your beacon or camp immediately.

The [server](../server/battle.ts) applies [these values](../shared/battle.ts). It sends nearby beacon positions separately from the public player list.
