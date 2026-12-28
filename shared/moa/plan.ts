import { plot, type Rectangle } from "../plots.js"
import type { Solid } from "../baguio/city.js"
import { mallX, mallZ } from "./site.js"

export type Wall = Solid & { climbBase?: number }
export type Point = { u: number; v: number }
export type Hole = { u: number; v: number; w: number; d: number }

// Each venue has a separate solids list so tests, streaming and rendering can
// query a single part of the plan without bringing in a second world model.
export function region() {
  const solids: Wall[] = []
  function box(
    u: number,
    bottom: number,
    v: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    climb = false,
  ) {
    const body: Wall = { ...plot(u + mallX, v + mallZ, w, d, angle), bottom, y: bottom + h }
    if (climb) {
      body.climb = true
      body.climbBase = bottom
    }
    solids.push(body)
    return body
  }
  function span(a: Point, b: Point, bottom: number, h: number, d: number, climb = false) {
    const du = b.u - a.u,
      dv = b.v - a.v
    return box((a.u + b.u) / 2, bottom, (a.v + b.v) / 2, Math.hypot(du, dv), h, d, Math.atan2(dv, du), climb)
  }
  function slope(a: Point, b: Point, low: number, high: number, width: number, slab = 0.28) {
    const body = span(a, b, low - slab, high - low + slab, width)
    body.slope = (high - low) / body.width
    body.slab = slab
    body.y = (high + low) / 2
    return body
  }
  return { box, span, slope, solids }
}
export type Region = ReturnType<typeof region>
export function bounds(rect: Rectangle) {
  const c = Math.abs(rect.cos),
    s = Math.abs(rect.sin)
  return { x: (c * rect.width + s * rect.depth) / 2, z: (s * rect.width + c * rect.depth) / 2 }
}
