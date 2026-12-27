# Metro Manila

Metro Manila covers 1.77 km² across 13 districts west of BGC. The river widens to about 314 metres between the two cities. Three bridges span 496 metres each from First Avenue to Pampang Drive.

Take [**Maharlika Skybridge**](screenshots/maharlika.webp) west from BGC. The pink sign beyond Pampang Drive marks the entrance to Mabuhay Skyway. Stay near the centre to climb the ramp or follow the outside lanes along Avenida Central. Try the steel trusses of Bakal Bridge to the south or the arch of Tulay ng Tala to the north for a quieter crossing.

[![Mabuhay Skyway above the open markets and side streets](screenshots/metro-skyways.webp)](screenshots/metro-skyways.webp)

Press **M** and choose **Metro Manila guide**. Select a landmark, station, sewer stair or expressway to pin it. On an elevated road, the line follows a ramp back to street level. Picking a skyway takes you to its entrance.

| Island crossings | Route from Hagdan Plaza to Mabuhay Skyway |
| --- | --- |
| [![All three bridges between Metro Manila and BGC](screenshots/island-crossings.webp)](screenshots/island-crossings.webp) | [![Manila districts, skyways, station stops and sewer entrances](screenshots/metro-guide.webp)](screenshots/metro-guide.webp) |

**Open doors** lists the eight signature buildings and an accessible example of each interior. Enter through the opening under the shop sign. A closed roller shutter marks a sealed frontage. Of the 2,305 buildings here, 1,074 have furnished ground floors and 236 have a second exit onto another street or alley.

## Places to start

| Pin | What to look for |
| --- | --- |
| [Araw Exchange](screenshots/metro-araw.webp) | A moving sun hangs between the two sides of the 347 m tower. The exchange opens on Avenida Central. |
| [Pamilihang Gabi](screenshots/metro-market.webp) | Follow the lantern strings past food stalls, vendors and outdoor tables. The narrow side streets lead into Looban. |
| [Hagdan Plaza](screenshots/hagdan-plaza.webp) | The produce market has a second street on its roof. Climb the yellow-railed steps at the southeast or northwest corner. Look for the LIMA directories. |
| Junction | Seven roads converge on Rotonda ng Bukas. A surveillance billboard overlooks the abandoned buses and cars in the middle. |
| [Bagong Bayan station](screenshots/metro-linya-dos.webp) | Take the sidewalk stairs on either side of Daang Bakal. Two four-car trains serve five stops between Pier Siyete and Baybay. You can explore the platforms and watch the trains. Boarding is unavailable. |
| [Pabrika 12](screenshots/metro-usok.webp) | Head west past the stacks and tanks to the factories. Smog thickens near the industrial blocks. |

On Hagdan’s upper level, walk east between the shafts of Bahay sa Langit or west to the rooftop food court at Hagdan Exchange. A 374 m walk links the two outer terraces across the plaza, 18.4 m above the street. Take the opposite stairs down to return to the market.

## Below the city

[![The west stair and mouth of Estero de Salamin beneath the shopping street](screenshots/metro-estero.webp)](screenshots/metro-estero.webp)

Estero de Salamin runs through the city and meets the river between Manila and BGC. Nine street bridges cross its open reaches. The central 444 m pass under a street.

1. Pin **Estero West sewer stairs** near Tubero or **Estero East sewer stairs** near Quiapo. Stairs on both banks have bright yellow rails.
2. Descend to the shelf beside the water. Turn around at the bottom and walk back along the water side of the stair. Follow the orange **ILALIM** sign into the tunnel.
3. The south bank goes straight through. On the north bank, take a grated footbridge over each outlet to stay on the main channel, or turn at the **BYPASS** sign to follow the flood channel under Avenida Central. Both branches return to the estero.
4. At the far end, pass the foot of the next stairs before turning around to climb out. The street stays overhead until you ascend.

## Driving

The street network covers 49.7 km of avenues, winding diagonals and side streets. Press **F** beside a parked GT to [drive through the shops in Parian](screenshots/parian-drive.webp). At a stacked junction, you can only enter cars on your level.

The raised roads add 7.8 km, including the Araw and Luna interchanges. The map markers follow the colours of each road’s illuminated barriers.

| Skyway | Street below | Height above street |
| --- | --- | ---: |
| Mabuhay Skyway | Avenida Central | 34 m |
| Rizal Highline | Rizal Avenue | 56 m |
| Andres Viaduct | Andres Bonifacio | 23 m |
| Silangan Flyover | Magallanes | 40 m |
| Kalayaan Link | Kalayaan | 10.2 m |
| Hilagang Express | Luntian | 48 m |

For a change of level, drive west from Maharlika on Mabuhay Skyway. Take the curved Araw Interchange south onto Rizal Highline. Luna Interchange connects Kalayaan Link to Andres Viaduct farther west. Slow to about 55 km/h before a downhill turn. At high speed the car can leave the pavement and run wide.

## District checks

The [shared survey](../shared/metro/) defines the lots, furniture, retaining walls, stairs and road grades used by both simulation and rendering. The [district renderer](../client/src/world/districts/metro/) streams 72 m blocks. On software renderers, towers beyond 540 m keep their height, setbacks and landmark crowns while dropping fine roof trim. These screenshots use the game renderer with a staged camera and the HUD hidden.

- `node --import tsx --test tests/metro.test.ts` checks every open doorway, each station, the underground return walks, both rooftop links, the road clearances, full-speed expressway runs, turns in both directions and the offshore scenery.
- `pnpm assets` checks the [Metro catalogue](../scripts/assets/manila.ts) against the shared tree pixels. It samples all tower, room, street prop and transit types at each visible detail level, rebuilds the selected meshes and checks their triangle limits and surface codes.
