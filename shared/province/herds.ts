import { fieldEdge, trailDistance } from "../geography.js"
import { plot, worldPoint } from "../plots.js"
import { randomSequence } from "../random.js"
import { elevation, nearby, siteClearance } from "../terrain.js"
import { fieldAt } from "./crops.js"
import { homesteads } from "./villages.js"

type Pasture = ReturnType<typeof plot> & { y: number; seed: number }
export const carabaos: Pasture[] = []

// The grazing strips are between fields and the back of the farmyard.
// Test each hoof against the same terrain that carries the player.
for (const h of homesteads) {
  if (h.kind !== "kubo" && h.kind !== "silong" && h.kind !== "bodega") continue
  const random = randomSequence(h.seed ^ 0xb15)
  const size = random() < 0.46 ? 2 : 1
  if (carabaos.some((b) => Math.hypot(b.x - h.x, b.z - h.z) < 77)) continue
  let first: Pasture | undefined
  for (let i = 0, count = 0; i < 30 && count < size; i++) {
    const angle = random() * Math.PI * 2
    const { x, z } = first
      ? worldPoint(first, (random() < 0.5 ? -1 : 1) * (4 + random() * 4), random() * 8 - 4)
      : worldPoint(h, random() * 42 - 21, h.depth / 2 + 7 + random() * 16)
    if (siteClearance(x, z) < 3 || fieldEdge(x, z) < 6 || trailDistance(x, z) < 3 || fieldAt(x, z)) continue
    const { trees, boulders } = nearby(x, z)
    if (
      trees.some(([u, v]) => Math.hypot(x - u, z - v) < 3.7) ||
      boulders.some((b) => Math.hypot(b.x - x, b.z - z) < b.radius + 2)
    )
      continue
    const b: Pasture = { ...plot(x, z, 1.08, 2.64, angle), y: elevation(x, z), seed: h.seed + i }
    const feet = [-0.34, 0.34].flatMap((u) => [-0.8, 0.72].map((v) => worldPoint(b, u, v)))
    const heights = feet.map((p) => elevation(p.x, p.z))
    if (b.y < 3 || Math.max(...heights) - Math.min(...heights) > 0.14) continue
    b.y = Math.min(b.y, ...heights)
    carabaos.push(b)
    first = b
    count++
  }
}
