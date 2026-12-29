import { Geometry, TAU, type XYZ } from "../rendering/geometry.js"
import type { RuneBuff } from "../../../shared/runes.js"

const ice = 0xe7ffff
const blue = 0x4ca6ff
const violet = 0x9651ff
const ember = 0xff693b

// Build the forks in metres so a near hit gets the same line weight as a
// long cast. The beam renderer stretches the finished mesh between sockets.
export function lightning(style: "lightning" | "storm" | "sky", length: number) {
  const g = new Geometry()
  const sky = style === "sky"
  const distance = Math.max(0.1, length)
  const count = Math.min(80, Math.max(4, Math.ceil(distance / 0.89)))
  const size = (sky ? 1.7 : style === "storm" ? 1.38 : 0.78) * Math.min(1, distance / 2)
  const end: XYZ = [0, 0, distance]
  g.tube([0, 0, 0], end, 0.165 * size, 0.165 * size, violet, 7, -0.29, -0.29)
  if (style !== "lightning") g.tube([0, 0, 0], end, 0.084 * size, 0.084 * size, ice, 7, -0.94, -0.94)
  for (let branch = 0; branch < (sky ? 4 : 2); branch++) {
    let previous: XYZ = [0, 0, 0]
    for (let j = 1; j <= count; j++) {
      const angle = j * 4.37 + branch * 2.41
      const r = size * (0.16 + 0.115 * Math.sin(j * 17 + branch)) * (branch ? 1.55 : 1)
      const z = (j * distance) / count
      const here: XYZ = j === count ? end : [Math.cos(angle) * r, Math.sin(angle) * r, z]
      const width = (branch ? 0.029 : 0.046) * size
      g.tube(previous, here, width * 2.5, width * 2.5, branch ? blue : violet, 5, -0.47, -0.48)
      g.tube(previous, here, width, width, branch ? 0xbef5ff : ice, 5, -0.89, -1)
      if (j % 4 === 2 && j < count) {
        const tip: XYZ = [here[0] * 2.5, here[1] * 2.5, Math.min(distance, z + 0.51)]
        g.tube(here, tip, width, width / 2, ice, 4)
        const fork: XYZ = [tip[0] + 0.37 * size, tip[1] - 0.13 * size, Math.min(z + 0.91, distance)]
        g.tube(tip, fork, width / 2, 0, blue, 4)
      }
      previous = here
    }
  }
  // The sky strike lands on a fixed point. Its luminous seal lies flat
  // across the impact instead of tracking the caster's wand.
  if (sky) {
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12
      const point = (u: number, r: number): XYZ => [Math.cos(u) * r, Math.sin(u) * r, distance - 0.04]
      const tip = point(a, i % 3 === 0 ? 2.1 : 1.47)
      for (const s of [-1, 1]) g.tube(point(a + s * 0.22, 1.03), tip, 0.047, 0, ice, 5)
      g.tube(point(a - 0.22, 0.93), point(a + 0.22, 0.93), 0.048, 0.048, violet, 5)
    }
  }
  for (let i = 2; i < g.positions.length; i += 3) g.positions[i] /= distance
  return g
}

export function sniperTrace() {
  const g = new Geometry()
  g.tube([0, 0, 0], [0, 0, 1], 0.021, 0.033, ice, 6, -0.98, -0.95)
  g.tube([0, 0, 0], [0, 0, 1], 0.082, 0.149, blue, 6, -0.27, -0.35)
  return g
}

// The shared shard shader expands and fades the wave over 430 ms. Dash
// leaves a vertical gate, while the second jump pushes a ring downwards.
export function movementWave(jump: boolean, start: number) {
  const g = new Geometry()
  for (let i = 0; i < 8; i++) {
    const angle = (i * TAU) / 8
    for (let j = 0; j <= 9; j++) {
      const a = angle + j * 0.073
      const x = Math.sin(a),
        y = Math.cos(a)
      const w = Math.sin((j * Math.PI) / 9)
      const radius = jump ? 1.36 : 1.65
      const point = (r: number, z: number, tint: number) =>
        g.point(r * x, r * y, z, tint, x * radius, y * radius, jump ? 0.12 : -0.53, start)
      const k = point(0.28, 0, ice)
      point(0.28 + w * 0.074, 0.04, jump ? 0x36f6ff : 0xffcc60)
      point(0.28 + w * 0.196, w * (jump ? 0.44 : 1.17), jump ? blue : ember)
      if (j) {
        g.quad(k - 3, k - 2, k + 1, k)
        g.quad(k - 2, k - 1, k + 2, k + 1)
      }
    }
  }
  return g
}

const colors = {
  arcane: 0xbaacff,
  behemoth: 0x82ecc0,
  sharpshooter: 0x73dbff,
  brute: 0xffa575,
  jackpot: 0xffcc56,
  frenzy: ember,
  slow: 0x74d6ac,
}

// Marks sit below a crouched player's sight line. Five diamond pips show a
// Wild Card roll, scarlet blades show max Frenzy and green weights show slow.
export function runeMarks(status: RuneBuff | "slow" | "frenzy") {
  const g = new Geometry()
  const slow = status === "slow"
  const frenzy = status === "frenzy"
  const tint = colors[status]
  const count = slow ? 8 : 5
  for (let i = 0; i < count; i++) {
    const a = (TAU * i) / count
    const x = 0.59 * Math.sin(a),
      z = 0.59 * Math.cos(a)
    const height = slow ? 0.11 : 0.17
    const width = frenzy ? 0.056 : 0.097
    const drift = frenzy ? 0.59 : 0
    const low: XYZ = [x, -height, z]
    const high: XYZ = [x + z * drift, height, z - x * drift]
    g.tube(low, [x, 0, z], 0, width, tint, 4, -0.88, -0.31)
    g.tube([x, 0, z], high, width, slow ? width : 0, slow ? 0x285e55 : ice, 4, -0.79, -0.95)
    if (!frenzy)
      g.tube([x, 0, z], [x, 0.03, z], width * 1.03, width * 1.03, slow ? ice : 0xff83cc, 4)
    if (status === "jackpot") g.oval([x, 0.24, z], [0.043, 0.043, 0.043], tint, 5)
  }
  return g
}
