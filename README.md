# Quinch Theft Auto 67

A browser sandbox for up to 10 friends in Quinchy World. The island spans about 3.04 km east to west and 3.05 km north to south. Drive from the fishing port to Baguio, follow Skyline Parkway down to Bonifacio Global City or climb the lookout on Smokey Mountain.

## Run locally

Use Node.js 22.13+ and pnpm 10.29.3 with a running Docker daemon. From this folder, run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm db:start
pnpm exec supabase migration up
pnpm dev
```

Open [127.0.0.1:5173](http://127.0.0.1:5173) and select **Create account**. Local sign-up accepts a test email and an eight-character or longer password. Use another browser profile or a private window for a second player. Each account can have one active character.

The Supabase CLI provides local credentials to the server. No hosted keys are needed. If you already have a local world, run `pnpm exec supabase migration up` to keep your saves and add support for stacked walkways. After setup, use `pnpm dev` while the local database is running. Stop the game with Ctrl+C. Run `pnpm db:stop` to stop the database and keep its data.

`pnpm db:start` uses a dedicated loopback network for the database and API, following the [Supabase local development guide](https://supabase.com/docs/guides/local-development). If Docker Desktop is unavailable and the local engine uses the default Linux socket, set `DOCKER_HOST=unix:///var/run/docker.sock` in your local `.env`.

## Play

[Meet Shabu and Camie](docs/characters.md) · [Watch the character switch](docs/characters/switch.mp4) · [See both outfits](docs/characters/selection.png) · [View portraits](docs/characters/portraits.png)

Press **K** or choose **Switch character** from the game menu. On touchscreens, tap the minimap to open that menu. Select **Portrait** for a close-up or **Rotate** to see the outfits from other angles. Pick a card to play. Shabu is the default, and this browser remembers your choice for each account.

[Shabu](docs/characters/shabu.png) wears a blue bomber jacket, black cargos and a paisley bandana. [Camie](docs/characters/camie.png) wears a fitted ivory top, an emerald sash and a pleated skort. [See Camie from six angles](docs/characters/camie-views.png).

Camie takes shorter, quicker steps than Shabu. Both travelers move at the same speed and share the same attacks. Switching keeps your position and equipped weapon. Opening the menu stops movement and cancels a held attack while friends keep playing.

[Watch the movement and combat preview](docs/traveler.mp4). See the walk accelerate into a sprint, follow a stride in slow motion and watch the character turn while crouching and crawling. The second half covers jumps, landings and weapon attacks.

The minimap follows you with north at the top. On both maps, the red arrow shows your position and which way your character faces. Looking around while standing still leaves the arrow in place. Gold dots mark other players. Dots at the edge point toward friends outside your local view. Open the island map with **M** or choose **Island map** from the game menu.

Follow the trail south from the fire. Stay south at the fork near the river to reach [Pantalan](docs/pantalan.md). The minimap names the streets and landmarks as you cross the 17 neighborhoods. Follow the [yellow route in the guide](docs/pantalan/district.png) through the plaza and both market halls to Fish Port. Cross the river to find the dye workshops and the long veranda at Azotea. Take the stairs at either end or walk under the middle arch. Houses have climbable walls and walkable roofs. On a terrace, walk up to the next wall to continue climbing.

[Watch the Pantalan walkthrough](docs/pantalan/walk.mp4) · [Open the street guide](docs/pantalan.md) · [View the whole island](docs/bgc/island.png)

To reach **Baguio**, the first district of Ernesto Global City, cross the southern ford east of the fork or follow Mangostan north out of Pantalan. Follow Kennon Road uphill past the lion. At Victory Circle, take Session Road straight ahead or turn left toward Burnham Lake. Press **M**, select **Baguio guide** and pin a landmark or an open shop to track it on the minimap.

[Watch the mountain tour](docs/baguio/walk.mp4) · [Explore Baguio on foot](docs/baguio.md) · [Open the district map](docs/baguio/district.png)

For **BGC**, open **M** and pin **BGC**. Take Session Road north through Baguio. Continue past Magsaysay Avenue onto Ridge Road and follow Skyline Parkway downhill. Fifth Avenue leads to the giant tabby at 28th Street. Walk east along Bonifacio High Street to the Portal and the fountains. Press **E** at the displays in eight open shops to collect stamps in the **BGC guide**.

At Meridian One, follow the gold arrows in the lobby. Press **E** by the elevator and stay at the doors. On level 80, walk north across the compass rose and press **E** to launch the Sky Parade. Other players can watch it too.

[Watch the northern tour](docs/bgc/north.mp4) · [Explore High Street](docs/bgc/README.md) · [Open the BGC map](docs/bgc/district.png)

To reach **Smokey Mountain** from Camp, cross the north ford and follow the trail to the broken fence. From Baguio, take Magsaysay west to Ridge Road and turn onto the service road. Pin **Summit tower** to follow Haul Road all the way up. At the snowfield, press **F** beside a yellow ladder and hold **W** to reach the 360 m observation deck.

[See the mountain field guide](docs/smokey-mountain/README.md) · [Trace the route to the summit](docs/bgc/summit.png)

The western trails pass Lily Pond and the windmill on the way to the lighthouse. Head northwest from Camp for the ruined watchtower or take the southern ford toward Sea Arch.

Look for apples just north of camp, oranges beside the village lanes and coconuts on the coast. The fruit is decorative. Firs and spruce grow on the high slopes near the watchtower.

Punches, sword attacks and arrows follow your character's facing. Turn with WASD or the arrow keys, including diagonals, while standing, crouching or crawling. Release the keys to keep facing that way while looking around. The bow sight marks the shot's path or shows a direction arrow for shots outside the view.

| Input | Action |
| --- | --- |
| Mouse, wheel | Look around and zoom. The cursor is hidden during play. |
| K | Open or close character selection. Browse with Left and Right, then press Enter to switch. Esc cancels. |
| M | Open or close the island map. Pin a destination, open the Baguio or BGC guide, or select **Find the nearest car**. |
| Esc | Open the game menu to resume, toggle fullscreen or leave. Other players keep playing. |
| WASD or arrows | Walk relative to the camera. Keep moving to break into a run. Enter deep water to swim. |
| Shift | Hold to move faster in any stance. |
| C or Z | Toggle crouch or crawl. Turn with the movement keys. Press the same stance key again to stand. |
| Space | Jump. Sprint into a jump to leap higher and farther. |
| F near a mint key | Get in the parked car. Press again to brake and step out on a clear side. |
| W, A/D, S, B in a car | Accelerate, steer, slow down into reverse, or brake to a stop. Release the pedals to coast. |
| F near a wall | Grab a nearby wall, including during a jump or fall. At an exposed roof edge, hang from the lip. Press F again to drop. |
| WASD or arrows while attached | W climbs up, S climbs down and A/D move sideways. Combine keys to move diagonally. Release the keys to hang still. Keep moving sideways to round corners or cross joined walls. |
| 1, left mouse | Equip the bow. Tap to fire straight along the sight. Aim higher or lower with the mouse. All shots travel up to 115 metres. Hold until the ring turns gold at 0.92 seconds, then release a longer arrow that pierces players and kicks you back up to 2.35 metres. Solid obstacles stop the shot. |
| 2, left mouse | Equip the sword. Tap to cycle through four cuts. Hold to wind up, thrust and sweep a full turn. Hold while sprinting to dash up to 9.6 metres. Attack during a sprint jump for a 14.4-metre diving lunge. |
| Backquote (&#96;), left mouse | Put away your weapon. Tap to cycle through a jab, straight, hook, uppercut, body shot and overhand. Hold to keep punching. |
| E | Use the nearby object, including the campfire, exhibits, elevator, Portal and telescopes. Press again to leave a viewing mode. |

Sparring knocks players back. The island has no health or death system. The playable water extends up to 17 metres offshore. The distant islands are scenery. On touchscreens, drag to look, pinch to zoom and tap the map for the menu. Use Jump and the nearby Climb, Grab, Hang or Drop button. Hold two directions on the pad for diagonal movement.

## Project layout

| Path | Purpose |
| --- | --- |
| `client/src` | React account screens, HUD and Babylon.js rendering |
| `server` | Node.js, Colyseus, account verification, simulation and saves |
| `client/src/island` | Terrain meshes, shaders, vegetation, waves and character animation |
| `client/src/island/forest.ts` | Switches between shared branch and leaf meshes nearby and batched views of distant groves |
| `shared/actions.ts` | Movement speeds, strike contact frames, dash distances and arrow trajectories |
| `server/combat.ts` | Projectile collisions, melee reach and knockback |
| `client/src/island/traveler.ts`, `client/src/island/combat-motion.ts` | Character movement, footwork and weapon poses |
| `client/src/island/rig.ts`, `client/src/island/wardrobe.ts` | Linked skeleton, joint constraints and skinned clothing |
| `client/src/CharacterMenu.tsx`, `client/src/island/character-preview.ts` | Character selection and live 3D portraits |
| `client/src/island/shabu.ts`, `client/src/island/camie.ts`, `client/src/island/silver-hair.ts` | Outfits, accessories and hair movement |
| `client/src/island/gait.ts` | Stride timing, foot paths and arm swing |
| `client/src/island/motion.ts`, `client/src/island/footwork.ts` | Turns, springs, hand and foot planting, and slope contact |
| `shared/geography.ts` | Coastline, river, fords, landmarks and walking trails |
| `shared/terrain.ts` | Elevation, tree and rock placement and nearby obstacle queries |
| `client/src/island/terrain-grid.ts` | Matching land and water tiles with finer detail near the player |
| `shared/baguio/roads.ts`, `grade.ts` and `water.ts` | Road alignments, building pads, switchbacks, steps and the lake bed |
| `shared/baguio/blocks.ts`, `shops.ts` and `city.ts` | Named lots, floor plans and the solid surfaces used for movement and camera collision |
| `client/src/island/baguio/` | Mountain architecture, gardens, interiors, road markings and landmarks at three levels of detail |
| `client/src/baguio-map.ts` | Street names, landmark icons, shop entrances and destination pins |
| `shared/bgc/`, `client/src/island/bgc/` | Coastal road grades, city blocks, public spaces, the skyline, interiors and interactive exhibits |
| `shared/smokey/`, `client/src/island/smokey/` | Mountain profile, haul road, fence, yards, lookout and weather |
| `shared/driving.ts`, `server/driving.ts`, `client/src/island/cars.ts` | Steering, coasting, shared cars, collision checks and wheel animation |
| `server/elevator.ts` | Elevator calls, passengers, exhibits and the synchronized drone show |
| `client/src/route-guide.ts` | Signed drives between Camp, Baguio, the coast and the mountain |
| `shared/streets.ts`, `shared/places.ts` | Pantalan's named streets, footpaths, landmarks, bridges and port |
| `shared/addresses.ts`, `shared/households.ts` | The order of neighbors on each curb and the space each family needs |
| `shared/village.ts` | Fits plots to streets and places the fixed buildings, yards, gates and terraces |
| `shared/passages.ts`, `shared/hill-steps.ts`, `shared/surfaces.ts` | Floors, stairs, ceilings, decks and walls shared by the renderer and server |
| `client/src/island/pantalan.ts`, `client/src/island/residents.ts` | Public spaces and signs of home life and work |
| `client/src/island/directory.ts` | The name, street and specialty of each shop |
| `shared/climbing.ts`, `server/climbing.ts` | Wall and ledge selection, movement around corners and handoffs between adjoining buildings |
| `client/src/island/village.ts` | Streams detailed houses and streets nearby and batches distant blocks |
| `shared/world.ts` | Collisions, spawn locations and player limit |
| `supabase/migrations` | Server-only tables for player positions and the shared fire |
| `tests` | Movement, character animation, combat and browser integration checks |

Cars spawn on roads when the shared room starts. They stay where drivers leave them until the server restarts. A collision stops a car without damage. Leaving while driving saves a nearby spot on foot. The stamp book stays in this browser for your account.

The server creates one room and keeps it alive when empty. Clients send directions. The server controls movement, collisions, climbing and campfire access. It writes changed positions every 10 seconds and on departure. A sudden crash can lose movement since the last save. Campfire changes reach players after the database write succeeds. Saves record the last settled position and floor height. This keeps a traveler above or below a shared walkway on rejoining. Older saves have no floor height and still resolve to the ground, deck or rooftop at their coordinates. Invalid positions fall back to camp.

## Verify

```sh
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

The build includes strict TypeScript checks. The browser suite uses local Supabase, creates temporary accounts, switches characters, opens both city guides, rides the elevator and checks saves on Burnham Lake, two rooftops and both levels of a veranda. It also toggles the fire. Run it with an empty local world. To use an existing Chrome installation on Linux, run `CHROME_PATH=/usr/bin/google-chrome pnpm test:e2e`. To try the production bundle locally, use `pnpm start` with port 2567 free.

## Run continuously on a VPS

1. Create a hosted Supabase project. In the SQL editor, apply the [world migration](supabase/migrations/20261225000000_world.sql) followed by the [traveler floor migration](supabase/migrations/20261227000000_traveler_floor.sql). For an existing world with the first migration installed, apply only the second before starting the updated server.
2. Enable email and password authentication, email confirmation and email delivery. Set the Supabase site URL to your public HTTPS origin.
3. Copy the project to the VPS, excluding local credentials, `node_modules`, `dist` and `supabase/.temp`. On the VPS, create a private `.env` from [.env.example](.env.example). Set the project URL, publishable key, server secret and comma-separated `FRIEND_EMAILS`. Include your own email. Keep the secret exclusively on the server.
4. Run `docker compose up -d --build`. Check `docker compose ps` and `curl -fsS http://127.0.0.1:2567/health`. Enable Docker at boot and keep one game container running. Compose restarts it unless manually stopped.
5. Point the game domain to the VPS. Terminate HTTPS at a reverse proxy on the host with WebSocket support. The container binds only to loopback. For example, a Caddy site can use the following configuration.

```caddyfile
play.example.com {
    reverse_proxy 127.0.0.1:2567
}
```

The friends list controls game entry. Supabase manages sign-up separately. After editing the list, run `docker compose up -d` to load it. Local accounts and saves stay separate from the hosted database.

[Title artwork and generation prompts](docs/title-art.md)
