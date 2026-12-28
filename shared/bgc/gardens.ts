import { randomSequence } from "../random.js"
import { box, type Block, type Villa } from "./villas.js"

type Plant = Block & { kind: "palm" | "cypress" | "crown"; spread: number }

export function garden(b: Villa) {
  const { p, side, front, rear, w } = b
  const x = p.width / 2,
    z = p.depth / 2,
    rng = randomSequence(p.seed + 93)
  const paving: Block[] = []
  function pave(x: number, a: number, end: number, width: number) {
    const strip = box(x, (a + end) * 0.5, width, end - a, 0, 0.068)
    paving.push(strip)
    return strip
  }
  const driveway = pave(p.garage, -p.drive + 0.35, front + 0.16, 6.52)
  const entry = pave(0, -z + 0.3, front + 0.08, 3.25)
  const stairWalk = pave(b.stair.x, -z + 0.36, front + 0.36, 2.16)
  const patio = pave(0, rear, z - 1, p.width * 0.61)
  paving.push(b.floor, b.stair, b.landing)
  const coping = p.pool
  if (coping) paving.push(box(coping.u, coping.v, (coping.rx + 0.58) * 2, (coping.rz + 0.58) * 2, 0, 0.327))
  const edge = -z + 0.78,
    drive = Math.abs(p.garage)
  const walls: Block[] = []
  function border(start: number, end: number, h: number) {
    if (end - start > 0.7) walls.push(box(side * (start + end) * 0.5, edge, end - start, 0.47, 0, h))
  }
  border(-x + 0.89, -w - 2.6, 0.75)
  border(-w + 0.39, -1.93, 0.48 + 0.28 * rng())
  border(1.97, drive - 3.85, 0.47)
  border(drive + 3.85, x - 0.89, 0.82)
  for (const s of [-1, 1]) {
    walls.push(box(s * (x - 0.74), 0.12, 0.36, p.depth - 1.26, 0, 0.61 + rng() * 0.42))
  }
  walls.push(box(0, z - 0.7, p.width - 1.86, 0.35, 0, 0.62))
  const marker = box(-side * 2.81, edge, 1.79, 0.68, 0, 1.48)
  const gate = [drive - 3.76, drive + 3.76].map((u) => box(side * u, edge, 0.68, 0.69, 0, 1.3))
  const trees: Plant[] = []
  function plant(u: number, v: number, kind: Plant["kind"], h: number, spread: number) {
    const trunk = kind === "palm" ? 0.44 : kind === "cypress" ? 0.61 : 0.51
    trees.push({ ...box(side * u, v, trunk, trunk, 0, h), kind, spread })
  }
  // Palm pairs frame the motor court. Higher up the ridge, narrow conifers
  // and flowering trees leave long sightlines back through the open salon.
  const species = p.y > 72 ? "cypress" : "palm"
  for (const s of [-1, 1])
    plant(drive + s * 4.22, -z + 2.71, species, 6.91 + rng() * 3.9, species === "palm" ? 2.7 : 1.17)
  plant(-0.59 * w, -z + 3.94, p.seed % 3 === 1 ? "palm" : "crown", 5.6 + rng() * 2.3, 2.64 + rng() * 0.72)
  for (const s of [-1, 1]) {
    plant(s * (x - 2.45), z - 2.76, p.seed % 3 === 0 ? "crown" : species, 6.4 + 2.8 * rng(), 2.46)
    for (let j = 0; j < 3 + (p.seed % 3); j++) {
      plant(s * (x - 1.82), -5.72 + j * 3.24, "cypress", 4.41 + rng() * 2.13, 0.81 + rng() * 0.28)
    }
  }
  const seatSide = coping ? -Math.sign(coping.u) : side
  const parasol = box(seatSide * 7.3, rear + (z - rear) * 0.58, 0.14, 0.14, 0, 2.74)
  const loungers = [-1, 1].map((s) => box(parasol.x + s * 1.32, parasol.z, 0.91, 2.18, 0.068, 0.52))
  return { paving, driveway, entry, stairWalk, patio, walls, marker, gate, trees, parasol, loungers }
}
