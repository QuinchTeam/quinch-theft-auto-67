import type { Lot } from "../../../../../shared/metro/blocks.js"
import type { Stack } from "../../../../../shared/metro/interiors.js"
import type { Geometry, XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { alloy } from "./cladding.js"
import { finish } from "./material.js"
import { lights } from "./signs.js"

const gold = 0xe29344,
  pearl = 0xf8d091

// Follow the actual survey of each setback. The running ribs tie the
// individual volumes together all the way from the podium to the crown.
function trace(g: Geometry, path: XYZ[], radius: number, colour: number, lit = false) {
  const metal = lit ? finish.neon : finish.frame
  for (let i = 1; i < path.length; i++) g.tube(path[i - 1], path[i], radius, radius, colour, 4, metal, metal)
}

function solarFrame(g: Geometry, b: Lot, parts: Stack[], d: Detail) {
  const y = b.podium + (b.height - b.podium) * 0.494
  const r = b.width * 0.174
  // Eight rays float off the main ring. Four paired cable stays suspend
  // the assembly from the two lintels across its upper and lower openings.
  for (let i = 0; i < 8; i++) {
    const turn = (Math.PI * (i + 0.5)) / 4
    const c = Math.cos(turn),
      s = Math.sin(turn)
    g.tube(
      [c * r, y + s * r, 0],
      [c * r * 1.246, y + s * r * 1.246, 0],
      1.318,
      0.245,
      0xffce65,
      5,
      finish.neon,
      finish.neon,
    )
  }
  const upper = parts.at(-2)!
  for (const x of [-1, 1]) {
    const shaft = parts.slice(1, -2).filter((s) => s.x * x > 0)
    for (const face of [-1, 1]) {
      function stay(s: Stack, high: boolean): XYZ {
        return [s.x - x * (s.w * 0.5 - 0.59), high ? s.end : s.start, face * s.d * 0.385]
      }
      const arc = shaft.map((s) => stay(s, false))
      arc.push(stay(shaft[shaft.length - 1], true))
      trace(g, arc, 0.809, pearl)
      for (const side of [-1, 1]) {
        const beam = side > 0 ? upper : parts[0]
        const top = side > 0 ? beam.start : beam.end
        g.tube(
          [x * r * 0.595, y + side * r * 0.807, 0],
          [x * beam.w * 0.187, top, face * beam.d * 0.221],
          0.191,
          0.498,
          gold,
          4,
          finish.frame,
          finish.frame,
        )
      }
      if (d) {
        const outer = shaft.map((s): XYZ => [s.x + x * (s.w * 0.5 - 1.8), s.start, face * s.d * 0.516])
        const last = shaft[shaft.length - 1]
        outer.push([last.x + x * (last.w * 0.5 - 1.7), last.end, face * last.d * 0.516])
        trace(g, outer, 1.108, gold)
        const strip = outer.map(([u, v, w]): XYZ => [u, v, w + face * 1.084])
        trace(g, strip, 0.245, 0xffab48, true)
      }
    }
  }
  const peak = parts[parts.length - 1]
  for (let i = -2; i <= 2; i++) {
    const top = b.height + 25 - Math.abs(i) * 7.4
    const x = peak.x + peak.w * i * 0.176
    g.tube([x, b.height, 0], [x, top, 0], 2.6, 0.429, pearl, 6, finish.frame, finish.frame)
    g.tube([x, top - 0.16, 0], [x, top + 1.67, 0], 0.499, 0.265, 0xff892e, 5, finish.neon, finish.neon)
  }
}

function helix(g: Geometry, b: Lot, parts: Stack[], d: Detail) {
  const increment = parts[1].angle - parts[0].angle
  for (let k = 0; k < 4; k++) {
    const path: XYZ[] = []
    for (const p of [...parts, parts[parts.length - 1]]) {
      const end = path.length === parts.length
      const a = k * Math.PI * 0.5 + p.angle + (end ? increment : 0)
      const r = p.w * 0.59
      path.push([Math.cos(a) * r, end ? p.end : p.start, Math.sin(a) * r])
    }
    trace(g, path, 0.668, alloy)
    if (d) {
      const strip = path.map(([x, y, z]): XYZ => [x * 1.038, y, z * 1.038])
      trace(g, strip, 0.245, lights[b.paint], true)
      for (const [x, y, z] of path)
        g.tube(
          [x * 0.749, y, z * 0.749],
          [x * 1.046, y, z * 1.046],
          0.812,
          0.663,
          alloy,
          5,
          finish.frame,
          finish.frame,
        )
    }
  }
}

export function tracery(g: Geometry, b: Lot, parts: Stack[], d: Detail) {
  if (b.form === "eclipse") return solarFrame(g, b, parts, d)
  if (b.form === "helix") return helix(g, b, parts, d)
  if (b.form !== "blade" && b.form !== "fang") return
  const single = b.form === "blade"
  for (const side of [-1, 1]) {
    const volumes = single ? parts : parts.filter((p) => p.x * side > 0)
    const last = volumes[volumes.length - 1]
    for (const face of [-1, 1]) {
      const path = volumes.map((p): XYZ => [p.x + side * p.w * 0.362, p.start, face * (p.d * 0.5 + 0.694)])
      path.push([last.x + side * last.w * 0.301, last.end + 8, face * last.d * 0.393])
      trace(g, path, 1.174, single ? gold : alloy)
      if (d) {
        const strip = path.map(([x, y, z]): XYZ => [x, y, z + face * 1.147])
        trace(g, strip, 0.316, lights[b.paint], true)
      }
      if (!single) {
        // Inclined ribs span the inner steps of the two horns. Keep a
        // clear view of the hollow between the structural arches.
        const inner = volumes.map((p): XYZ => [p.x - side * (p.w * 0.5 + 0.21), p.start, face * p.d * 0.389])
        inner.push([last.x - side * last.w * 0.5, last.end, face * last.d * 0.389])
        trace(g, inner, 1.419, alloy)
        if (d) {
          const highlight = inner.map(([x, y, z]): XYZ => [x - side * 1.367, y, z])
          trace(g, highlight, 0.271, lights[b.paint], true)
          for (let i = 1; i < inner.length; i++) {
            const [x, y, z] = inner[i],
              prior = inner[i - 1]
            const brace: XYZ = [prior[0], y, prior[2]]
            g.tube(brace, [x, (y + prior[1]) * 0.5, z], 0.651, 0.625, alloy, 4, finish.frame, finish.frame)
          }
        }
        const anchor: XYZ = [last.x + side * last.w * 0.412, last.end, face * last.d * 0.341]
        const point: XYZ = [anchor[0] + side * 5.83, last.end + 26, face * last.d * 0.244]
        g.tube(anchor, point, 3.171, 0.117, alloy, 6, finish.frame, finish.frame)
      }
    }
  }
}
