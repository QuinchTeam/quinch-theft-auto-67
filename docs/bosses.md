# World bosses

Press **M**, open the destination list and choose a name under **World bosses** to pin a fight. The diamond on your minimap tracks the boss. The rings stay centered on its home.

| Boss | Home | Health | Notices you | Arena radius | Quinch Coins |
| --- | --- | ---: | ---: | ---: | ---: |
| Windmill Ogre | Pasture among the paddies northeast of the windmill | 24,000 | 67 m | 115 m | 250 |
| Maiden of Burnham | Burnham Lake, Baguio | 12,000 | 86 m | 148 m | 175 |
| Cyborg 07 | Quiapo, Metro Manila | 21,000 | 52 m | 93 m | 300 |
| Solar Phoenix | Fifth Avenue, BGC | 18,000 + 9,000 | 65 m | 110 m | 400 |

The player who lands the final blow gets the bounty. The Phoenix pays after its second life. Check your [Quinch Coin balance](fishing.md) above your health bar or in Inventory.

| [![Shabu faces the Ogre preparing to jump in the rice paddies](screenshots/windmill-ogre.webp)](screenshots/windmill-ogre.webp) | [![Camie faces the shielded Maiden on Burnham Lake](screenshots/lake-maiden.webp)](screenshots/lake-maiden.webp) |
| --- | --- |
| [![Deniel stands outside Cyborg 07’s blade circle](screenshots/cyborg-07.webp)](screenshots/cyborg-07.webp) | [![Quinch faces the reborn Phoenix and its fledglings on Fifth Avenue](screenshots/solar-flock.webp)](screenshots/solar-flock.webp) |

These in-engine shots use staged encounters to show the warning marks and attack poses.

## Join a fight

- Cross the **gold ring** to wake a boss. You can also land the first hit from inside the outer ring.
- Cross the **red ring** to join an ongoing fight. The current attack keeps its target and direction. Stay clear of marked lanes and circles, even when someone else has the boss’s attention.
- The thin gold line below the attack name fills as the boss prepares to strike. Move before it fills. Buildings can shield you from shots. High rooftops and underground floors put you out of the fight.
- Set a [spawn point](battle.md) outside the red ring before going in. You cannot set one anywhere inside, even during cooldown. If you die, you can run back while another player keeps the fight alive.
- A wipe or an empty arena restores the boss to full health and clears its attacks. Victory starts a shared **10-minute cooldown** for that boss. Check the clock on the map or the timer in the arena. A boss kill appears in chat and earns no PvP kills.

## Windmill Ogre

Step sideways when the charge lane appears. The Ogre can hit everyone in that lane. Run out of the landing circle during a leap, then close in with the [Claymore](weapons.md). At **6,000 HP** the Ogre enrages, moves 45% faster and hits a wider area. Release the rifle trigger to sprint at full speed before the crash.

## Maiden of Burnham

The Maiden can attack through her own shield. Save charged shots while **Immune** shows. Her shield lasts two seconds out of every eight. Her 360° beam takes 2.4 seconds to charge. Swim beyond 34 m or press **Z** in deep water to duck under the sweep. Press **Z** again to surface. On touchscreens, hold **Dive** until the beam passes.

## Cyborg 07

Keep moving across the gunner’s aim and wait for **Dodge now** before sprinting sideways. The missile stops steering for the last 9.5 m. At close range, watch for a shock pulse that stuns for one second. Clear the blades as soon as you regain control. At **5,250 HP** the Cyborg moves 85% faster.

## Solar Phoenix

Shoot the flying body and clear the small birds before they surround you. Each fledgling has 275 HP. The Phoenix dives into melee range before a heat wave. Escape the marked circle to avoid knockback and four seconds of burn damage.

Leave someone in the arena during rebirth. The Phoenix rises once with **9,000 HP**, fires three flames at a time and can keep five fledglings airborne. Only the second defeat starts its cooldown.

See the [arena definitions](../shared/bosses.ts), [attack patterns](../server/bosses/moves.ts) and [projectiles](../server/bosses/hazards.ts) for exact timings and damage.
