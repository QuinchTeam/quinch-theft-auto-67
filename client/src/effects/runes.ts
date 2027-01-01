import { Geometry, TAU, type XYZ } from "../rendering/geometry.js"
import type { RuneBuff } from "../../../shared/runes.js"
import { glint, storm, stroke, sun, surf } from "./strokes.js"

const ice = 0xe7ffff
const blue = 0x4ca6ff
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
  g.tube([0, 0, 0], end, 0.17 * size, 0.17 * size, storm.rim, 7, -0.23, -0.23)
  for (let branch = 0; branch < (sky ? 4 : 2); branch++) {
    let previous: XYZ = [0, 0, 0]
    for (let j = 1; j <= count; j++) {
      const angle = j * 4.37 + branch * 2.41
      const r = size * (0.19 + 0.091 * Math.sin(j * 17 + branch)) * (branch ? 1.63 : 1)
      const z = (j * distance) / count
      const here: XYZ = j === count ? end : [Math.cos(angle) * r, Math.sin(angle) * r, z]
      const width = (branch ? 0.024 : 0.049) * size
      const ink = branch % 2 ? surf : storm
      g.tube(previous, here, width * 3.11, width * 2.43, ink.body, 5, -0.37, -0.72)
      g.tube(previous, here, width * 1.72, width * 1.66, ink.light, 5, -0.86, -0.77)
      g.tube(previous, here, width, width * 0.81, ice, 5, -0.96, -1)
      if (j % 4 === 2 && j < count) {
        const tip: XYZ = [here[0] * 2.5, here[1] * 2.5, Math.min(distance, z + 0.51)]
        g.tube(here, tip, width, width / 2, ice, 4)
        const fork: XYZ = [tip[0] + 0.37 * size, tip[1] - 0.13 * size, Math.min(z + 0.91, distance)]
        g.tube(tip, fork, width / 2, 0, blue, 4)
        glint(g, tip, size * (branch ? 0.073 : 0.161), ink)
      }
      previous = here
    }
  }
  if (style !== "lightning") g.tube([0, 0, 0], end, 0.061 * size, 0.073 * size, ice, 7, -1, -1)
  // The sky strike lands on a fixed point. Its luminous seal lies flat
  // across the impact instead of tracking the caster's wand.
  if (sky) {
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12
      const point = (u: number, r: number): XYZ => [Math.cos(u) * r, Math.sin(u) * r, distance - 0.04]
      const tip = point(a, i % 3 === 0 ? 2.1 : 1.47)
      for (const s of [-1, 1]) g.tube(point(a + s * 0.22, 1.03), tip, 0.047, 0, ice, 5)
      glint(g, tip, i % 3 ? 0.093 : 0.213, storm)
      for (let j = 0; j <= 7; j++) {
        const b = a - 0.25 + 0.072 * j
        const w = 0.29 * Math.sin(Math.PI * j / 7)
        stroke(g, j, storm.blade, point(b, 1.02), [-Math.cos(b) * w, -Math.sin(b) * w, -w * 0.73])
      }
    }
  }
  for (let i = 2; i < g.positions.length; i += 3)
    g.positions[i] = Math.min(1, Math.max(0, g.positions[i] / distance))
  return g
}

export function sniperTrace() {
  const g = new Geometry()
  g.tube([0, 0, 0], [0, 0, 1], 0.103, 0.152, surf.body, 6, -0.24, -0.43)
  for (const z of [0.038, 0.127, 0.392, 0.799]) {
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j <= 9; j++) {
        const a = (i * TAU) / 3 + j * 0.192 + z * 13
        const x = Math.sin(a), y = Math.cos(a)
        const w = 0.125 * Math.sin(j * Math.PI / 9)
        stroke(g, j, i === 1 ? sun.thread : surf.thread, [x * 0.123, y * 0.123, z], [x * w, y * w, -0.096 * w])
      }
    }
  }
  g.tube([0, 0, 0], [0, 0, 1], 0.054, 0.074, surf.light, 6, -0.71, -0.83)
  g.tube([0, 0, 0], [0, 0, 1], 0.029, 0.038, ice, 6, -1, -1)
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
