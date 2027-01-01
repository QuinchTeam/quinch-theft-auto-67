<p align="center">
  <img src="client/public/assets/ui/quinch-theft-auto-67.webp" alt="Quinch Theft Auto 67" width="260">
</p>

<p align="center">An ai-slop open-world game.</p>

<p align="center"><a href="https://quinch-theft-auto-67.quinchy.dev">Play online</a> · <a href="docs/hosting.md">Hosting guide</a></p>

## Run locally

Use Node.js 22.13+ and pnpm 10.29.3. Start Docker first.

```sh
pnpm install --frozen-lockfile
pnpm db:start
pnpm exec supabase migration up
pnpm dev
```

Select **Create account** at [127.0.0.1:5173](http://127.0.0.1:5173).

## Playing together

- Press **I** or tap [**Inventory**](docs/screenshots/mobile-inventory.webp) for consumables, permanent gear and the fish encyclopedia. Choose an item and press **1–6** to assign it. During play, press the number or click the slot to equip it. **K**, **E**, **R** and **M** open your character, runes, weapon wheel and map. **Esc** opens the [game menu](docs/screenshots/game-menu.webp).
- Try [fishing](docs/fishing.md) with the rod in slot **1**. Face the water, left-click to cast and click again when the float dips. Hold left-click with a fish in hand to eat it. Press **H** at a fire or stove to cook, at a fishery to sell raw fish, or at a casino to play Lucky 777 and baccarat with Quinch Coins.
- Open the [map](docs/map.md) with **M** or tap the minimap. Select a region or zoom with the wheel, a pinch or **+** and **−**. Drag or use the arrow keys to pan. Select a destination to pin it. **Home** on the map restores the island view.
- Your [account settings](docs/persistence.md) include equipment, skins, runes, High Street stamps, game audio, camera distance, scope magnification and your named map pin. On your first visit after the update, use the browser where you last played to import any older settings.
- The minimap shows [island time](docs/daylight.md) in AM and PM. Everyone shares one 20-minute day. Look east at **6 AM** for sunrise and west at **6 PM** for sunset.
- Press **K** to choose [Shabu, Camie, Quinch or Deniel](docs/characters.md). Preview a skin under Shabu or Camie, then select the character to equip it. All four share the same movement controls. Names appear above nearby travelers and their cars.
- Press **R** to open the [weapon wheel](docs/weapons.md). Choose fists, bow, sword, AK-47, wand, Claymore or Bomb while moving with **WASD** and sprinting with **Shift**. Hold **R**, flick toward a weapon and release to switch quickly.
- Press **E** to choose [runes](docs/runes.md). Pick a mini rune, its matching super, then a mini from another path. Your character stops while you choose. Use **G** for the campfire, elevators, rides and viewing stations.
- Right-click to dash with **Breakthrough** or toggle the **Deadeye** sniper scope. With both equipped, **Shift + right-click** dashes while using the sniper. Left-click attacks.
- Pin one of the [four world bosses](docs/bosses.md) on **M**. Enter the red ring to join a fight. Everyone shares each boss’s health and ten-minute respawn timer. The final blow pays **175–400 Quinch Coins**.
- Your base health is **750 HP** and you recover **0.5 HP per second** before rune bonuses. Press **Tab** for the full [leaderboard and combat rules](docs/battle.md).
- Hold **V** for three seconds to set a [spawn beacon](docs/battle.md#set-a-spawn-point). It heals you at **250 HP per second** within six metres. Press **B** on foot to return. Avoid damage for **1.5 seconds** to complete the teleport.
- Press **Enter** to chat with everyone on the island. Press it again to send, or leave the field empty to close. **Esc** cancels a draft. Hold **Alt** to release the pointer and scroll the top-right feed. On touchscreens, tap **Chat**.
- Messages can contain up to 180 characters. The feed keeps the last 60 messages, kills, joins, departures and kicks combined. It clears when the last player leaves.
- Press **T** or tap the microphone beside **Chat** to talk or mute yourself. You start muted on every visit. You can still hear others if you deny microphone access. Switching tabs mutes your mic.
- Each name has a crossed-out mic when muted, a white mic when unmuted and quiet, and green sound bars while speaking. The same icons appear in the player list and pause menu.
- Everyone within 6 metres hears you at full volume. Voices fade gradually and cut off at 64 metres, even between floors. Dive underwater and your voice turns into a muffled gurgle.
- Open **Esc** and choose **Game audio** to set music, ambience and effects separately. Muting the game leaves voice chat on. The [sound sheet](docs/audio/README.md) lists the day and night themes, boss phases and effects.
- You can watch a full day from one spot. The server warns after 20½ minutes of inactivity and disconnects after 21 minutes. Moving, looking around or chatting keeps you connected. Holding a direction against a wall does not.
- Open **M** and pin the nearest available car. Press **F** to drive or join a stopped car as one of three passengers. Use **W/S** to accelerate or reverse, **A/D** to steer and **B** to brake. Press **F** again to exit or request the next stop.
- Press **F** where **Climb** appears on a building. Hold **W** to pull onto the roof, **S** to descend or **A/D** to move sideways. Press **F** again to let go.
- Head east through BGC to [SM Mall of Asia](docs/bay-city.md). Zoom into **Bonifacio Global City** on **M** and select a mall destination or floor. Press **G** at a seaside ride gate to board or leave.
- Cross any of the three bridges west of BGC to [Metro Manila](docs/metro.md). Open **M** and select **Metro Manila**. Pin **Pier 06** for the docks, **Duyan** for the rooftop court or **Mabuhay Skyway** for the highway ramp.
- For [the coast and countryside](docs/province/README.md), pin **Tinago Falls**, **Taal** or **Mayon**. Follow the highway west of Camp and look for the signed turnouts. **BGC Beach Park** is at the north end of Fifth Avenue.
- Open **M**. Pin **Pantalan Pier** in Pantalan or **Baguio Landing** in Baguio and press **G** beside the boatman for a ride to [Palawan Grand](docs/palawan/README.md).
- Press **F** to board a [four-seat speedboat or tandem kayak](docs/watercraft.md). Find speedboats along the coast and kayaks in Palawan.
- Swim with **WASD**. Hold **Shift** for freestyle. At sea, press **Z** to dive, **C** to hold depth and **Space** to surface. Zoom into Palawan to find underwater passages.
- Swim out to the dashed line on the map. Along [Smokey Mountain](docs/smokey-mountain/README.md), push through loose rubbish or climb onto the compacted rafts.
- At speed, a crest can launch the car. Steering and braking resume on landing. You can cross rough ground and shallows. Deep water floods the engine. Press **F** to swim out.

## Project layout and asset checks

The [project guide](docs/project-structure.md) maps the game folders and shows [landscape and water examples](docs/project-structure.md#adding-scenery-or-water). The [vegetation guide](docs/vegetation.md) covers city grass and leaf painting.
Check [render and multiplayer performance](docs/performance.md) when adding scenery, players or effects. Run `pnpm assets` to check asset registration, repeatable geometry, pixel paint and triangle budgets before building.
Run `pnpm trees` for placement counts, triangle counts and texture sizes. The [tree catalog](client/src/world/vegetation/trees/README.md) shows all 18 designs and their rendering layers.

## Screenshots

See the [painted world gallery](docs/world-art.md) for meadow, city, coast and night views from the game.

<p align="center">
  <a href="docs/world-art.md"><img src="docs/screenshots/world-hillside.webp" alt="Wildflowers and bands of golden grass under the pines" width="49%"></a>
  <a href="docs/world-art.md"><img src="docs/screenshots/world-sunset.webp" alt="Sunset and gold-edged clouds over Baguio Landing" width="49%"></a>
  <br>
  <a href="docs/screenshots/inventory.webp"><img src="docs/screenshots/inventory.webp" alt="Inventory with Shabu, Quinch Coins, fish and a six-slot hotbar" width="49%"></a>
  <a href="docs/map.md"><img src="docs/screenshots/island-map.webp" alt="Island overview with seven selectable regions" width="49%"></a>
  <br>
  <a href="docs/daylight.md"><img src="docs/screenshots/west-coast-sunset.webp" alt="Orange and violet clouds over the west coast at 5:33 PM" width="49%"></a>
  <a href="docs/daylight.md"><img src="docs/screenshots/bgc-night.webp" alt="Streetlights and lit tower windows along Fifth Avenue at 8:24 PM" width="49%"></a>
  <br>
  <img src="docs/screenshots/windmill-ogre.webp" alt="Shabu faces the Windmill Ogre in the rice paddies" width="49%">
  <img src="docs/screenshots/solar-flock.webp" alt="The reborn Solar Phoenix and its flock dive over Fifth Avenue" width="49%">
  <br>
  <img src="docs/screenshots/metro-drive.webp" alt="A yellow GT approaching the Araw ramp between glass towers in Metro Manila" width="49%">
  <img src="docs/screenshots/metro-bay.webp" alt="Sailboats behind the palm-lined Manila Bay promenade at sunset" width="49%">
  <br>
  <img src="docs/screenshots/maharlika.webp" alt="Quinch crossing the Maharlika Skybridge from BGC to Metro Manila" width="49%">
  <img src="docs/screenshots/hagdan-plaza.webp" alt="Commuters and food stalls on the upper deck of Hagdan Plaza" width="49%">
  <br>
  <img src="docs/characters/quinch-deniel.webp" alt="Quinch and Deniel in a two-player session with names above both characters" width="49%">
  <img src="docs/screenshots/hill-jump.webp" alt="A driving replay showing a GT airborne above the river valley at 131 km/h" width="49%">
  <br>
  <img src="docs/screenshots/bonifacio-global-city.webp" alt="Shabu beside an orange coupe on Fifth Avenue in Bonifacio Global City" width="49%">
  <img src="docs/screenshots/baguio.webp" alt="Shabu sprinting down Session Road in Baguio with his sword drawn" width="49%">
  <br>
  <img src="docs/screenshots/pantalan.webp" alt="Shabu drawing his bow on the riverside boardwalk in Pantalan" width="49%">
  <img src="docs/screenshots/smokey-mountain.webp" alt="Shabu looking out over the skyline from Smokey Mountain" width="49%">
</p>
