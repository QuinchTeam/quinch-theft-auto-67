import { falls, watercourse } from "../../../../shared/province/water.js"
import { elevation } from "../../../../shared/terrain.js"
import type { WaterContacts } from "./splashes.js"
import { surfaceHeight } from "./waves.js"

// Feed the nearest plunge pool into the ordinary contact system. Even
// the largest fall leaves most of the impact slots for swimmers and cars.
export function createRapids(contacts: Pick<WaterContacts, "splash">) {
  let next = 0
  return (x: number, y: number, z: number, now: number) => {
    if (now < next || x > -360 || z > 438 || y > 174) return
    let nearest: (typeof falls)[number] | undefined,
      limit = 54 ** 2
    for (const f of falls) {
      const d = (x - f.base.x) ** 2 + (z - f.base.z) ** 2 + (y - f.base.level) ** 2
      if (d < limit) {
        nearest = f
        limit = d
      }
    }
    if (!nearest) return
    const { base, stream, drop } = nearest
    const side = base.width * (0.46 * Math.sin(now * 3.46) + 0.24 * Math.sin(now * 11.91))
    const u = base.x + (stream === "Tinago" ? 1.2 : side)
    const v = base.z + (stream === "Tinago" ? side : -1.2)
    const bed = elevation(u, v)
    const pool = watercourse(u, v)
    if (pool && pool.level > bed + 0.08)
      contacts.splash(u, surfaceHeight(u, v, bed, now), v, Math.min(2, 0.84 + drop * 0.053))
    next = now + (drop > 10 ? 0.21 : 0.48)
  }
}
