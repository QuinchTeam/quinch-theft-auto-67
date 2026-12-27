import type { Site } from "./streets.js"

export function plot(x: number, z: number, width: number, depth: number, angle = 0): Rectangle {
  return { x, z, width, depth, cos: Math.cos(angle), sin: Math.sin(angle) }
}
export type Rectangle = Site & { width: number; depth: number; cos: number; sin: number }
export function localPoint(lot: Rectangle, x: number, z: number) {
  const dx = x - lot.x,
    dz = z - lot.z
  return { x: dx * lot.cos + dz * lot.sin, z: dz * lot.cos - dx * lot.sin }
}
export function worldPoint(lot: Rectangle, u: number, v: number) {
  return { x: lot.x + u * lot.cos - v * lot.sin, z: lot.z + u * lot.sin + v * lot.cos }
}
export function lotDistance(lot: Rectangle, x: number, z: number) {
  const p = localPoint(lot, x, z)
  return Math.max(Math.abs(p.x) - lot.width / 2, Math.abs(p.z) - lot.depth / 2)
}

// Reject overlapping plots on either rectangle's axes, including each front yard.
function separated(a: Rectangle, b: Rectangle, gap: number) {
  const p = localPoint(a, b.x, b.z)
  const c = Math.abs(a.cos * b.cos + a.sin * b.sin),
    s = Math.abs(a.sin * b.cos - a.cos * b.sin)
  return (
    Math.abs(p.x) + 1e-5 >= (a.width + c * b.width + s * b.depth) / 2 + gap ||
    Math.abs(p.z) + 1e-5 >= (a.depth + s * b.width + c * b.depth) / 2 + gap
  )
}
export function overlaps(a: Rectangle, b: Rectangle, gap = 0) {
  return !(separated(a, b, gap) || separated(b, a, gap))
}
