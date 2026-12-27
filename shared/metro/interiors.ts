import type { Lot } from "./blocks.js"
import { branchAt, chainInterior } from "./chains.js"

// A room and its collision boxes use one furniture list in local coordinates.
// Every layout keeps a central aisle through to the far side of the shop.
export type Item = {
  type:
    | "counter"
    | "chiller"
    | "table"
    | "shelf"
    | "bed"
    | "sofa"
    | "bench"
    | "lift"
    | "cabinet"
    | "server"
    | "crate"
    | "lathe"
  x: number
  z: number
  width: number
  depth: number
  height: number
}
export const wall = 0.32
export const lobby = 4.48
export const door = (b: Lot) => Math.max(2.48, Math.min(6.4, b.width * 0.44))
export function furnish(b: Lot) {
  const branch = branchAt(b)
  if (branch) return chainInterior(branch)
  const furniture: Item[] = []
  const w = b.width * 0.5,
    d = b.depth * 0.5
  const aisle = door(b) * 0.5 + 0.41
  const gap = w - aisle - wall
  const counterWidth = Math.min(gap * 0.81, 2.8)
  const counterX = aisle + counterWidth * 0.5
  const edgeX = w - wall - 0.5
  const length = Math.min(b.depth * 0.59, 7.8)
  function add(type: Item["type"], x: number, z: number, width: number, depth: number, height: number) {
    furniture.push({ type, x, z, width, depth, height })
  }
  switch (b.shop) {
    case "eatery":
      add("counter", -counterX, 0, counterWidth, length, 1.03)
      for (const side of [-1, 1])
        add("table", counterX, side * d * 0.46, Math.min(1.4, counterWidth), 1.34, 0.84)
      break
    case "store":
      for (const side of [-1, 1]) add("shelf", edgeX * side, 0, 0.79, b.depth * 0.75, 2.52)
      if (gap > 2.1) add("counter", -counterX, -d * 0.63, counterWidth * 0.68, 1.09, 1.12)
      break
    case "arcade":
      for (const side of [-1, 1])
        for (const sign of [-1, 1]) add("cabinet", edgeX * side, d * sign * 0.45, 0.96, 1.64, 2.13)
      break
    case "office":
      for (const side of [-1, 1]) {
        add(
          "sofa",
          counterX * side,
          -d * 0.41,
          Math.min(1.28, counterWidth),
          Math.min(length * 0.6, 4.6),
          0.95,
        )
        add("counter", counterX * side, d * 0.54, counterWidth, 1.43, 1.14)
      }
      break
    case "home":
      add("bed", -counterX, d * 0.49, counterWidth, 2.35, 0.56)
      add("sofa", counterX, -d * 0.39, Math.min(1.23, counterWidth), 2.07, 0.95)
      add("table", counterX, d * 0.53, Math.min(1.27, counterWidth), 1.32, 0.78)
      break
    case "repair":
      add("bench", edgeX, 0, 0.97, length, 1.04)
      add("lathe", -counterX, d * 0.2, counterWidth, Math.min(length, 4.7), 1.4)
      break
    case "factory":
      for (const side of [-1, 1]) {
        add("crate", counterX * side, -d * 0.41, counterWidth, Math.min(length * 0.6, 3.85), 2.48)
        add("server", counterX * side, d * 0.42, counterWidth, Math.min(length * 0.6, 3.85), 3.43)
      }
  }
  if (!b.through)
    add(
      b.shop === "office" ? "lift" : "shelf",
      0,
      d - 0.94,
      Math.min(5.4, door(b) - 0.12),
      0.91,
      b.shop === "office" ? 3.37 : 2.3,
    )
  // Larger halls keep the same entry aisle, with independent bays on both sides.
  if (w > 13) {
    for (let i = 9; i < w - 3; i += 8.5) {
      for (const side of [-1, 1]) {
        const type = b.shop === "office" ? "server" : b.shop === "factory" ? "crate" : "shelf"
        add(type, i * side, 0, 1.36, Math.min(length * 1.4, d), type === "server" ? 3.25 : 2.36)
      }
    }
  }
  return furniture
}

export type Stack = { x: number; z: number; start: number; end: number; w: number; d: number; angle: number }
// A rounded setback extrudes a rectangle with the same number of facets
// around each corner. The renderer and climbable solids use this survey.
export function towerCorner(b: Lot, p: Stack) {
  const span = Math.min(p.w, p.d)
  if (span < 3.4 || b.use === "condo") return { radius: 0, facets: 0 }
  const curve = b.form === "ribbon" || b.form === "twin" || (b.form === "helix" && b.landmark)
  if (curve) return { radius: Math.min(11, span * 0.394), facets: span >= 13 ? 4 : 3 }
  if (b.form === "crown" || (b.form === "shelf" && b.paint % 2 === 0))
    return { radius: Math.min(7, span * 0.252), facets: 2 }
  return { radius: Math.min(4.65, span * (b.form === "blade" ? 0.276 : 0.142)), facets: 1 }
}

// A cross fills the straight sides. An inscribed rectangle spans each
// corner chord and its opposite edge, so every point of the polygon is
// supported without leaving an invisible square ledge beyond the curve.
export function stackFootprint(b: Lot, p: Stack): Stack[] {
  const { radius, facets } = towerCorner(b, p)
  if (!radius) return [p]
  const w = p.w - 2 * radius
  const d = p.d - 2 * radius
  const parts = [
    { ...p, w },
    { ...p, d },
  ]
  const half = Math.PI / (4 * facets)
  const c = Math.cos(p.angle),
    s = Math.sin(p.angle)
  const width = 2 * radius * Math.cos(half)
  const depth = 2 * radius * Math.sin(half)
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const u = (sx * w) / 2,
        v = (sz * d) / 2
      const x = p.x + u * c - v * s,
        z = p.z + u * s + v * c
      for (let i = 0; i < facets; i++)
        parts.push({ ...p, x, z, w: width, d: depth, angle: p.angle + sx * sz * (2 * i + 1) * half })
    }
  return parts
}

// Broken silhouettes with real setbacks, including the voids of the arch,
// sky gate and twin towers.
export function stack(b: Lot) {
  const parts: Stack[] = []
  const w = b.width,
    d = b.depth,
    lo = b.podium,
    h = b.height - lo
  if (h < 0.1) return parts
  function add(x: number, z: number, start: number, end: number, width: number, depth: number, angle = 0) {
    parts.push({
      x: w * x,
      z: d * z,
      start: lo + h * start,
      end: lo + h * end,
      w: width * w,
      d: depth * d,
      angle,
    })
  }
  switch (b.form) {
    case "eclipse":
      // Two arcs open around a circular, building-height observation window.
      add(0, 0, 0, 0.14, 0.82, 0.77)
      for (let i = 0; i < 9; i++) {
        const extent = Math.sqrt(1 - ((i - 4) / 5) ** 2) * 0.235
        for (const side of [-1, 1]) {
          const a = 0.41 - 0.018 * i
          add(
            side * (a + extent) * 0.5,
            0,
            0.14 + i * 0.079,
            0.14 + (i + 1) * 0.079,
            a - extent,
            0.69 - i * 0.018,
          )
        }
      }
      add(0, 0, 0.851, 0.924, 0.54, 0.58)
      add(-0.055, 0, 0.924, 1, 0.31, 0.43)
      break
    case "bridge":
    case "gate":
      for (const side of [-1, 1]) add(side * 0.29, 0, 0, 0.91, 0.25, 0.73)
      add(0, 0, 0.91, 1, 0.9, 0.76)
      if (b.form === "bridge") add(0, -0.028, 0.46, 0.52, 0.36, 0.46)
      break
    case "twin":
    case "fang":
      for (const side of [-1, 1]) {
        const end = side === -1 ? 0.75 : 1
        if (b.form === "fang") {
          for (let i = 0; i < 5; i++)
            add(
              side * (0.21 + i * 0.047),
              0,
              (end * i) / 5,
              (end * (i + 1)) / 5,
              0.34 - i * 0.049,
              0.74 - i * 0.072,
            )
        } else add(side * 0.219, side * 0.062, 0, end, 0.37, side > 0 ? 0.64 : 0.72)
      }
      break
    case "crown":
      add(0, 0, 0, 0.78, 0.85, 0.83)
      for (let i = -1; i <= 1; i++) add(0.278 * i, 0, 0.78, 1 - Math.abs(i) * 0.106, 0.24, 0.58 - i * 0.136)
      break
    case "helix": {
      const size = Math.min(w, d) * 0.65
      for (let i = 0; i < 7; i++) add(0, 0, i / 7, (i + 1) / 7, size / w, size / d, i * 0.195)
      break
    }
    case "shelf":
    case "blade":
    case "ribbon": {
      const n = b.form === "shelf" ? 4 : 7
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1),
          blade = b.form === "blade",
          wave = b.form === "ribbon"
        add(
          wave ? Math.sin(t * 6.28) * 0.114 : t * (blade ? 0.33 : -0.14),
          wave ? Math.cos(t * 6.28) * 0.09 : 0,
          i / n,
          (i + 1) / n,
          wave ? 0.7 : 0.87 - t * (blade ? 0.62 : 0.48),
          0.77 - t * (blade ? 0.3 : 0.15),
        )
      }
      break
    }
  }
  return parts
}
