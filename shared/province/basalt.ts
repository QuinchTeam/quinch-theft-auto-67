import { trailDistance } from "../geography.js"
import { lotDistance, plot, worldPoint, type Rectangle } from "../plots.js"
import { randomSequence } from "../random.js"
import { elevation, nearby } from "../terrain.js"
import { ruralRoad } from "./roads.js"
import { channel, crater, falls, islandRim, watercourse, type Stream } from "./water.js"

type Bank = Stream | "Taal"
export type Basalt = Rectangle & {
  bank: Bank
  seed: number
  foot: number
  bottom: number
  y: number
  slope: number
  climb: true
}

// A lip is a grip and a landing. Orient its exposed face down the local
// slope; a block on the inside of a bend can face back up the river.
function survey() {
  const blocks: Basalt[] = []
  const random = randomSequence(84773)
  function ledge(bank: Bank, x: number, z: number, width: number, depth: number, rise: number) {
    const seed = Math.floor(random() * 65536)
    const angle = (random() - 0.5) * 0.56
    const slope = (random() - 0.5) * 0.54
    const radius = Math.hypot(width, depth) / 2
    if (trailDistance(x, z) < radius + 2 || ruralRoad(x, z).gap < radius + 4) return
    const dx = elevation(x - 1, z) - elevation(x + 1, z)
    const dz = elevation(x, z - 1) - elevation(x, z + 1)
    const cap = plot(x, z, width, depth, Math.atan2(-dx, dz) + angle)
    if (blocks.some((b) => Math.hypot(x - b.x, z - b.z) < Math.min(width, depth, b.width, b.depth) * 0.53))
      return
    const local = nearby(x, z)
    if (local.trees.some(([tx, tz]) => lotDistance(cap, tx, tz) < 0.95)) return
    if (local.boulders.some((r) => lotDistance(cap, r.x, r.z) < r.radius * 0.87)) return
    const ground = elevation(x, z)
    let foot = ground
    // Measure the perimeter against the actual water mask, including
    // plunge pools. Keep the dry bank between the lip and swimmers.
    for (const u of [-0.5, 0, 0.5])
      for (const v of [-0.5, 0, 0.5]) {
        const p = worldPoint(cap, (width + 1.3) * u, (depth + 1.3) * v)
        if ((watercourse(p.x, p.z)?.edge ?? Infinity) < 0.82) return
        foot = Math.min(foot, elevation(p.x, p.z))
      }
    // A coarse terrain triangle can cut well below the analytic surface
    // at a steep lip. Carry its stone into the floor of the plunge pool.
    const gradient = Math.hypot(dx, dz)
    if (bank !== "Taal" && gradient > 2.8) {
      const fall = falls.find((f) => f.stream === bank && f.drop >= 10)
      if (fall) foot = Math.min(foot, fall.base.level)
    }
    const y = ground + rise + Math.min(6.1, gradient * 0.63)
    blocks.push({
      ...cap,
      bank,
      seed,
      foot: foot - (bank === "Taal" ? 2.2 : 4),
      bottom: -Infinity,
      slope,
      y,
      climb: true,
    })
  }

  for (const { stream, lip, foot, drop } of falls) {
    if (drop < 10) continue
    const north = stream === "Tinago"
    for (const side of [-1, 1]) {
      for (const t of [0.24, 0.61, 0.95, 1.23, 1.57, 2.1]) {
        const s = lip + t * (foot - lip)
        const center = channel(stream, s)
        const point = (r: number) => ({
          x: north ? s : center.x + side * r,
          z: north ? center.z + side * r : -s,
        })
        let edge = center.width
        while (edge < 42) {
          const p = point(edge)
          if ((watercourse(p.x, p.z)?.edge ?? Infinity) >= 0) break
          edge += 0.5
        }
        // Stagger broad, interlocking columns near the brow.
        for (let d = 6.2 + random() * 1.8; d < (t < 1.25 ? 32 : 23); d += 3.2 + random() * 2.4) {
          const p = point(edge + d)
          const spread = (random() - 0.5) * (t > 1 ? 5 : 1.9)
          ledge(
            stream,
            p.x + (north ? spread : 0),
            p.z + (north ? 0 : spread),
            3.4 + random() * 4.5,
            2.8 + random() * 3.4,
            1.2 + random() ** 2 * (t > 1 ? 4.6 : 3.4),
          )
        }
      }
      // Exposed, jointed ribs on the steep lower face. Their shorter
      // crowns form footholds among the taller masses behind them.
      for (let s = lip + 0.63 * (foot - lip); s < foot + 6; s += 1.68) {
        const center = channel(stream, s)
        for (let d = center.width + 4.6; d < center.width + 17; d += 3.2) {
          const x = north ? s : center.x + side * d
          const z = north ? center.z + side * d : -s
          ledge(stream, x, z, 2.25 + random() * 1.2, 2.33 + random() * 0.91, 1.3 + random() * 3.08)
        }
      }
      // Small fins root right beside the cascade. Measure the actual
      // bank at each station, even on oblique reaches and turns.
      for (let s = lip + 1; s <= foot + 5; s += 1.28) {
        const center = channel(stream, s)
        for (let d = center.width + 2.54; d < 42; d += 0.42) {
          const x = north ? s : center.x + side * d
          const z = north ? center.z + side * d : -s
          if ((watercourse(x, z)?.edge ?? Infinity) < 2.84) continue
          ledge(stream, x, z, 1.33 + random() * 0.58, 1.36 + random() * 0.42, 0.65 + random() * 2.67)
          break
        }
      }
    }
  }
  // Recesses in the rim leave occasional bare runs of tuff between
  // groups of towers. The inner lake and its rim remain accessible.
  for (let a = 0; a < Math.PI * 2; a += 0.049 + random() * 0.057) {
    const dx = Math.cos(a) / 0.82,
      dz = Math.sin(a)
    const rim = 1 - islandRim(crater.x + dx, crater.z + dz)
    const fault = Math.sin(5 * a + 0.91) + 0.67 * Math.sin(11 * a)
    // Dark outcrops follow individual faults. Keep the long east and
    // south approaches open from the lake all the way to the crater.
    for (const inset of [5.9, 11.7, 18.6]) {
      if (Math.cos(a) > 0.73 || Math.sin(a) < -0.86 || fault < (inset > 12 ? 0.85 : 0.12)) continue
      const d = rim - inset + (random() - 0.5) * 3.2
      ledge(
        "Taal",
        crater.x + d * dx,
        crater.z + d * dz,
        3.4 + random() * 4.6,
        3.35 + random() * 3.1,
        0.9 + random() ** 2 * 3.5,
      )
    }
  }
  return blocks
}

export const basaltSolids = survey()
