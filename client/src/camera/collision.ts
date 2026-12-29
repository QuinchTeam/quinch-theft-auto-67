import { intersectsStructure } from "../../../shared/passages.js"
import { deckHeight, roofLevel, wallHeight } from "../../../shared/surfaces.js"
import { buildings, elevation } from "../../../shared/terrain.js"
import { localPoint, nearbyLots } from "../../../shared/village.js"
import { blockedByTerrain } from "../../../shared/world.js"
import { waterLevel } from "../../../shared/baguio/water.js"

// Keep a small gap for the lens. The step is narrower than a padded fence panel.
const lens = 0.14
export function cameraReach(x: number, y: number, z: number, dx: number, dy: number, dz: number, diving = false) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 0.2))
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const px = x + dx * t,
      py = y + dy * t,
      pz = z + dz * t
    const ground = elevation(px, pz)
    if (
      py < ground + 0.32 ||
      (!diving && py < waterLevel(px, pz, py) + 0.57) ||
      py < roofLevel(px, pz, lens) + lens ||
      py < deckHeight(px, pz) + lens ||
      intersectsStructure(px, pz, py - lens, py + lens, lens) ||
      blockedByTerrain(px, pz, py - ground)
    )
      return (i - 1) / steps
    if (py < ground + 4.3) {
      for (const lot of nearbyLots(px, pz)) {
        if (Math.abs(px - lot.x) > 16 || Math.abs(pz - lot.z) > 16) continue
        // A display, awning or shutter can project past a clear wall. Retract
        // only on approach so the player can still look out from the doorway.
        if (py < buildings[lot.id].y + 3.75) {
          const p = localPoint(lot, px, pz)
          const advance = dz * lot.cos - dx * lot.sin
          const across = dx * lot.cos + dz * lot.sin
          const front =
            advance > 1e-5 && Math.abs(p.x) < lot.width / 2 + 0.12 && Math.abs(p.z + lot.depth / 2) < 1.06
          const side =
            across * p.x < -1e-5 && Math.abs(p.z) < lot.depth / 2 && Math.abs(p.x) < lot.width / 2 + 0.77
          if (front || side) return (i - 1) / steps
        }
        const wall = wallHeight(lot, px, pz, lens)
        if (wall && py < ground + wall + lens) return (i - 1) / steps
      }
    }
  }
  return 1
}

// When a wall behind the climber blocks the view, look along the alley.
// Prefer the current side until the other side offers substantially more space.
export function climbViewYaw(x: number, y: number, z: number, yaw: number, previous: number) {
  const distance = 2.8
  const view = (angle: number) =>
    cameraReach(x, y, z, -Math.sin(angle) * distance, 0.85, -Math.cos(angle) * distance)
  const back = view(yaw)
  if (back === 1) return yaw
  const left = yaw - Math.PI / 2,
    right = yaw + Math.PI / 2
  const a = view(left),
    b = view(right)
  if (Math.max(a, b) < back + 0.2) return yaw
  return a - b > 0.24 * Math.sin(previous - yaw) ? left : right
}
