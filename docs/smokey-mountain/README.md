# Smokey Mountain

Open **M** and choose **Smokey Mountain** on the island map. From Camp, take the northeast trail across the northern ford. Turn north at the fork below the mountain. The two red **KEEP OUT** signs flank the one broken gate in the metal fence.

From [BGC](../bgc/README.md), pin **Summit tower**. Drive south on Fifth Avenue and follow Skyline Parkway back to Baguio. Turn right on Magsaysay Avenue, then right onto the western section of Ridge Road. Take the dirt road to the left. Both routes meet at the same gate.

![The broken gate under the Smokey Mountain sign](gate.png)

## Swim the river bend

Below the mountain, loose bottles, bags and other rubbish drift in the dark water. Swim through a patch to push debris aside for nearby players. The largest piles have a solid center and submerged edges. Swim onto one and walk across it. The fords stay open.

![A player standing on a floating pile of rubbish below Smokey Mountain](river.webp)

## Follow Haul Road

The climb starts at 98 m. Follow the tyre tracks uphill for **1.64 km** to the 316 m summit. A car fits through the gate and around the bends. Take the turns slowly and use **B** to brake. Leave the rusted trucks and abandoned bus where they are. They belong to the scrap yards.

![The road between a steep bank of rubbish and the old hydraulic press](haul-road.png)

The map lists all 14 stops. Distances below follow the road from the gate.

| Distance | Stops | What to look for |
| --- | --- | --- |
| 13–72 m | The Breach, Scale House | A boarded weigh station and the first burning barrel |
| 163–376 m | Razor Yard, Press No. 3, Transfer Station | Crushed scrap, hydraulic rams and loaded tippers |
| 536–765 m | Tin Roof Camp, Lost Row, Lower Sink | Walk into the shelters under the string lights, then look for the broken houses |
| 886–1,127 m | Cable End, Last Stop, The Blackout | A stranded lifting hook, a derelict bus and severed power lines |
| 1,232–1,525 m | Glass Shelf, Frost Camp, Dead Air | Frozen waste, a stove inside the last hut and the relay mast |

![The makeshift huts, market stall and fire at Tin Roof Camp](tin-roof.png)

Above the bus, mist cuts visibility. Follow the red snow poles and the wheel marks past the glass yard. The satellite dish marks the last shelter. The final bend opens onto the quiet snowfield.

![Snow settling over discarded appliances on the way to Frost Camp](snow-road.png)

## Climb the lookout

At the **316 m summit**, walk up to a yellow ladder. Press **F** to grab it and hold **W** until you pull onto the platform. The observation deck is **360 m** above sea level.

![The tower and its four ladders, seen from above the final bend](lookout.png)

The brass compass rose marks the centre of the deck. Walk toward the telescope beside the BGC sign and press **G** to look through it. Press **G** again to leave the telescope.

To get back down, stand on a yellow-edged grate at the gap in any railing. When **Hang** appears, press **F** and hold **S** to descend. Follow Haul Road back to the broken gate. At [the junction](junction.png), turn left for Baguio and BGC, or fork right for Camp.

![The compass rose, telescope and BGC skyline from the observation deck](deck.png)

## Build notes

- [The route survey](../../shared/smokey/route.ts) supplies the same bends and heights to the terrain, map, wheel marks and road furniture. [The grading code](../../shared/smokey/grade.ts) cuts level pads for the yards.
- [The site layout](../../shared/smokey/sites.ts) and [road shoulders](../../shared/smokey/shoulder.ts) define the collision shapes. The 256 fence panels follow the new ridges and share one opening with the continuous rim. Only the lookout ladders provide climbing grips in the landfill.
- [The district renderer](../../client/src/world/districts/smokey-mountain/district.ts) streams nearby structures and waste piles in batches. The [tree renderer](../../client/src/world/vegetation/trees/smokey.ts) builds snags and fallen logs. The smoke, sparks, flames and drifting snow run in a separate [weather shader](../../client/src/effects/mountain-weather.ts). The fires are visual effects.
- Run `node --import tsx --test tests/smokey.test.ts` from the project root for the perimeter, road, vehicle, shelter, climb, save and return checks. The screenshots here come from the game renderer with the HUD hidden, including one aerial view of the tower.
