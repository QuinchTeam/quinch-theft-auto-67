import { TAU, type PaintedGeometry, type XYZ } from "../../rendering/geometry.js"
import { drawRock } from "../rocks/scatter.js"
import { drawShell, drawStar } from "../shoreline/shells.js"
import { marine, type Scenery } from "../terrain/scenery.js"
import type { Detail } from "../vegetation/trees/detail.js"

export type MarineKind = "blade" | "coral" | "clam" | "scrap" | "shell" | "star" | "pebble"
export type MarineSite = Omit<Scenery, "kind"> & { kind: MarineKind }

// Plant ribbons bow downstream, but remain pinned below the sand at both
// detail transitions. The second texture coordinate controls current sway.
function grass(g: PaintedGeometry, { x, y, z, radius: r, angle, seed }: MarineSite, detail: Detail) {
  const blades = detail === "near" ? 9 : detail === "light" ? 6 : 3
  const joints = detail === "near" ? 5 : detail === "light" ? 3 : 2
  for (let i = 0; i < blades; i++) {
    const a = angle + i * 2.4, dx = Math.cos(a), dz = Math.sin(a)
    const color = [0x679143, 0x508743, 0x36966a, 0x92b251][(seed + i) % 4]
    const length = r * (0.78 + 0.22 * Math.cos(i * 2.73 + angle))
    for (let j = 0; j <= joints; j++) {
      const t = j / joints
      const arch = length * (0.07 + t * t * 0.43)
      const h = length * (t - 0.27 * t ** 3) - 0.046
      const width = r * (0.019 + 0.045 * Math.sin(2.61 * t + 0.46))
      for (const side of [-1, 1]) {
        const k = g.point(
          x + arch * dx - side * dz * width + 0.12 * t * t,
          y + h,
          z + arch * dz + side * dx * width,
          color, -dx, 0.27 + t, -dz, marine.blade, side, t,
        )
        if (j && side === 1) g.quad(k - 3, k - 2, k, k - 1)
      }
    }
  }
}

const polyps = [0xf28458, 0xbc5f65, 0xeaab58, 0xc9718a, 0xa46d99, 0xcf8f72]

function coral(g: PaintedGeometry, { x, y, z, radius: r, angle, seed }: MarineSite, detail: Detail) {
  const color = polyps[seed % polyps.length]
  const near = detail === "near"
  const middle = detail === "middle"
  if (seed % 3 === 0) {
    // Foliose coral. Several off-centre, scalloped plates grow on a
    // common stalk, with a cream rim where new skeleton is deposited.
    const sides = middle ? 7 : near ? 18 : 12
    for (let i = 0; i < (middle ? 2 : 3); i++) {
      const level = y + r * (0.13 + 0.19 * i)
      const a = angle + 2.36 * i
      const cx = x + r * 0.22 * Math.sin(a), cz = z + r * 0.22 * Math.cos(a)
      const center = g.point(x, y - 0.046, z, color, 0, 1, 0, marine.coral)
      for (let j = 0; j < sides; j++) {
        const t = a + TAU * j / sides, dx = Math.cos(t), dz = Math.sin(t)
        const spread = r * (0.71 - i * 0.092 + 0.081 * Math.sin(t * 5.2 + angle))
        const rise = level + r * 0.069 * Math.sin(t * 3 + angle)
        const k = g.point(cx + dx * spread, rise, cz + dz * spread, color, dx * .23, 1, dz * .23, marine.coral)
        g.point(cx + dx * spread * 1.04, rise + r * 0.057, cz + dz * spread * 1.04, 0xffd9a2,
          dx, 0.46, dz, marine.coral)
        const next = center + 1 + ((j + 1) % sides) * 2
        g.indices.push(center, k, next)
        g.quad(k, k + 1, next + 1, next)
      }
    }
    return
  }
  // Staghorn colonies divide into white-tipped fingers.
  const sides = near ? 5 : 4
  const tips = near ? 6 : middle ? 3 : 4
  const tube = (a: XYZ, b: XYZ, base: number, tip: number, tint: number) =>
    g.tube(a, b, r * base, r * tip, tint, sides, marine.coral, marine.coral)
  for (let i = 0; i < tips; i++) {
    const a = angle + i * 2.4
    const dx = Math.cos(a) * r, dz = Math.sin(a) * r
    const height = r * (0.58 + 0.16 * Math.cos(i + angle))
    const base: XYZ = [x + dx * 0.36, y + height * 0.63, z + dz * 0.36]
    tube([x, y - 0.057, z], base, 0.143, 0.09, color)
    for (const s of middle ? [0] : [-1, 1]) {
      const u = dx * 0.53 - dz * s * 0.155, v = dz * 0.53 + dx * s * 0.155
      const tip: XYZ = [x + u, y + height + 0.05 * s, z + v]
      tube(base, tip, 0.083, 0.044, color)
      if (!middle) tube(tip, [x + u, tip[1] + r * 0.083, z + v], 0.046, 0.005, 0xffdea0)
    }
  }
}

// The valves fold away from a wavy blue mantle. All rows share their
// end points along the hinge so the shell reads from either side.
function clam(g: PaintedGeometry, { x, y, z, radius: r, angle, seed }: MarineSite, detail: Detail) {
  const sides = detail === "near" ? 20 : detail === "light" ? 12 : 7
  const dx = Math.cos(angle), dz = Math.sin(angle)
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= sides; i++) {
      const t = i / sides
      const lobe = Math.sin(t * Math.PI) ** 0.62
      const fold = lobe * (0.8 + 0.2 * Math.sin(t * TAU * 4.5))
      const u = r * (t * 2 - 1)
      for (let j = 0; j < 4; j++) {
        const v = r * sign * [0, 0.55, 0.37, 0][j] * fold
        const h = r * [-0.1, 0.22, 0.62, 0.39][j] * fold
        const color = [0x98634d, 0xd9ac80, 0xffe6bd, seed % 2 ? 0x296ca5 : 0x198b98][j]
        const k = g.point(x + u * dx - v * dz, y + h, z + u * dz + v * dx,
          color, -dz * sign, j === 1 ? 0.16 : 1, dx * sign, marine.clam, t, j / 3)
        if (i && j) g.quad(k - 5, k - 4, k, k - 1)
      }
    }
  }
}

function refuse(g: PaintedGeometry, { x, y, z, radius: r, angle, seed }: MarineSite, detail: Detail) {
  const dx = Math.cos(angle), dz = Math.sin(angle)
  const point = (u: number, h: number, v = 0): XYZ => [x + r * (u * dx - v * dz), y + r * h, z + r * (u * dz + v * dx)]
  const sides = detail === "near" ? 9 : detail === "light" ? 6 : 4
  const band = (a: number, b: number, start: number, end: number, tint: number) =>
    g.tube(point(a, .24 + .08 * a), point(b, .24 + .08 * b), start * r, end * r,
      tint, sides, marine.scrap, marine.scrap)
  const paint = [0xb04738, 0x175778, 0xddb44d, 0x45917d][seed % 4]
  if (seed % 5 === 0) {
    // Partly buried tire with an open hub.
    const count = sides * 2
    for (let i = 0; i < count; i++) {
      const a = TAU * i / count
      const center = (v: number) => point(Math.cos(a) * v, .1 + .19 * Math.cos(a), Math.sin(a) * v)
      for (const edge of [-1, 1]) {
        const p = center(.96), q = center(.55)
        p[1] += r * edge * .21
        q[1] += r * edge * .18
        const k = g.point(...p, 0x343d39, Math.cos(a), edge, Math.sin(a), marine.scrap)
        g.point(...q, 0x4a524b, -Math.cos(a), edge, -Math.sin(a), marine.scrap)
        const next = k + (i + 1 === count ? -4 * i : 4)
        g.quad(k, next, next + 1, k + 1)
        if (edge === 1) {
          g.quad(k - 2, next - 2, next, k)
          g.quad(k - 1, next - 1, next + 1, k + 1)
        }
      }
    }
  } else if (seed % 3 === 0) {
    band(-.64, -.57, .015, .36, 0x919488)
    band(-.57, .44, .36, .31, paint)
    band(.44, .52, .31, .16, 0xc6c6b0)
  } else {
    // Crushed plastic drinks bottle, printed sleeve and cap.
    band(-.82, -.74, .02, .27, 0x809990)
    band(-.74, -.31, .27, .235, 0x99bfb7)
    band(-.31, .26, .235, .26, paint)
    band(.26, .63, .26, .105, 0xbed5c6)
    band(.63, .86, .12, .096, paint)
  }
}

export function drawMarine(g: PaintedGeometry, site: MarineSite, detail: Detail) {
  switch (site.kind) {
    case "blade": return grass(g, site, detail)
    case "coral": return coral(g, site, detail)
    case "clam": return clam(g, site, detail)
    case "scrap": return refuse(g, site, detail)
    case "shell": return drawShell(g, { ...site, kind: site.kind }, detail)
    case "star": return drawStar(g, { ...site, kind: site.kind }, detail)
    case "pebble": return drawRock(g, { ...site, kind: site.kind }, detail)
  }
}
