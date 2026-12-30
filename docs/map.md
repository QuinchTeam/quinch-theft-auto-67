# Island map

Press **M**, tap the [minimap](screenshots/minimap.webp) or choose **Map** in Inventory. Switch tabs and return to keep the same view and mall floor. Closing Inventory resets the view to the whole island. Your [saved destination](persistence.md) stays pinned.

[![The seven regions on the island map](screenshots/island-map.webp)](screenshots/island-map.webp)

## Explore

Select a region name to zoom into it. The island view shows seven names. Zoom closer to see smaller places, shop entrances and streets. Where names would overlap, a small marker stays visible. Zoom farther in or tap the marker to reveal the name.

| Region | Places to look for |
| --- | --- |
| Metro Manila | Manila Bay, Pier 06, stations, sewer stairs and expressway ramps |
| Bonifacio Global City | High Street, Skyline Hills, BGC Beach Park, SM Mall of Asia and SM by the Bay |
| Baguio | Baguio Landing, Burnham Park, Session Road and the market |
| Province | Mayon, Taal, Tinago Falls, Pansol and the lookout roads |
| Pantalan | Pantalan Pier, Sea Arch, the fish port and the village |
| Smokey Mountain | The Breach, Transfer Station, Frost Camp and Summit tower |
| Palawan | Palawan Grand, Pangulasian Pier, beaches, lagoons and dive passages |

- **Zoom** with the mouse wheel, a pinch or the **+** and **−** buttons. Double-click open terrain to center and zoom. The wheel follows the pointer.
- **Pan** by dragging with a mouse or finger. With focus on the map, use the arrow keys to move and **+** or **−** to zoom.
- **Center on me** returns to your position. **Whole island**, **Home** or **0** restores the overview.
- **Pin a destination** by selecting a label or marker. You can also focus the destination list and start typing a name. **Show pin** takes you back to that spot. **Clear pin** removes the route and the saved destination.

Look for a turquoise fish to sell a raw catch, an orange flame to cook or a pink seven to play at a casino. The destination list groups these stops under **Fisheries**, **Campfires** and **Casinos**. Each pin points to the customer side of the counter or fire. [Fish habitats](fishing.md) appear in your encyclopedia as you discover them.

On [a phone](screenshots/mobile-map.webp), use two fingers to zoom and one to drag. The minimap follows you during play. Some landmarks route to the nearest safe turnout or trail entrance. Vehicle searches track the nearest available car, speedboat or kayak and expire when you leave the game.

## Around Bonifacio Global City

Open **High Street** on the district map to see your eight stamp stops. Choose a stamp to pin its venue. Visited venues have a mint highlight.

Zoom into [SM Mall of Asia](bay-city.md) to switch between floor plans. Selecting a shop from the destination list opens its floor. A gold underline identifies the pinned floor if you switch decks. Follow the route and the floor arrows at the escalators.

| BGC, Skyline Hills and the bay | Level 2 of SM Mall of Asia |
| --- | --- |
| [![BGC street map with High Street and SM Mall of Asia](screenshots/bgc-map.webp)](screenshots/bgc-map.webp) | [![Directions to IMAX on the second floor](screenshots/moa-map.webp)](screenshots/moa-map.webp) |

## Rendering and checks

The HUD follows the player with a 1,280-pixel map covering 640 metres. The backing canvas scales with the display. A margin lets the player walk some distance before the game needs a new image.

Vite [draws the static island](../scripts/assets/island-map.ts) at startup and on every build. The same [terrain and road painters](../client/src/ui/map/map-artwork.ts) supply both maps. The browser loads a small WebP overview during scene setup. It fetches the 2,688-pixel version only when the screen or zoom level needs it. Both generated files are ignored by Git.

At street level a worker draws a smaller area in greater detail and calculates indoor routes. The main thread handles players, vehicles, pins and labels. Browsers without workers draw the local terrain in batches and calculate routes locally. If both WebP requests fail, the game can draw the whole island again from the survey. Leaving the game releases the worker and its image buffers.

Run `node --import tsx --test tests/map-view.test.ts` to check region ownership, label spacing, marker selection, zoom and drag calculations, terrain reuse and floor changes.
