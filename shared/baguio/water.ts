import { smooth } from "../geography.js"

export const lake = { x: 884, z: -43, rx: 94, rz: 122, level: 66 }
export const parkLevel = lake.level + 0.92
export const FLOAT_DEPTH = 1.12

// Both the perimeter promenade and the minimap trace the rounded boating basin.
export function lakeShore(angle: number, offset = 0) {
  const a = Math.cos(angle),
    b = Math.sin(angle)
  const r = 1 / Math.pow(a ** 4 + b ** 4, 0.25)
  return {
    x: lake.x + (lake.rx + offset) * r * a,
    z: lake.z + (lake.rz + offset) * r * b,
  }
}

export function lakeEdge(x: number, z: number) {
  const u = (x - lake.x) / lake.rx,
    v = (z - lake.z) / lake.rz
  return (Math.pow(u ** 4 + v ** 4, 0.25) - 1) * lake.rx
}

export function lakeBed(x: number, z: number) {
  const d = lakeEdge(x, z)
  // Wading shelves at each end lead down to the swimming channel.
  const shallows = smooth(45, 85, Math.abs(z - lake.z)) * (1 - smooth(20, 58, Math.abs(x - lake.x)))
  const depth = 4.6 * smooth(0, 15 + 12 * shallows, -d)
  return lake.level - depth + (parkLevel - lake.level) * smooth(0, 5.2, d)
}

// The margin is on level dry land, so no part of the lake can flood a lower hillside.
export function waterLevel(x: number, z: number) {
  return Math.abs(x - lake.x) <= lake.rx + 12 && Math.abs(z - lake.z) <= lake.rz + 12 ? lake.level : 0
}

export function afloat(x: number, z: number, feet: number) {
  return Math.max(feet, waterLevel(x, z) - FLOAT_DEPTH)
}
