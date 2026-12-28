import {
  atDistance,
  avenues,
  avenuesNS,
  campLanes,
  cityY,
  descentLanes,
  parkway,
  pathLength,
  streets,
  streetsEW,
} from "../../../../shared/bgc/roads.js"
import { elevation } from "../../../../shared/terrain.js"
import type { Lane } from "../../../../shared/baguio/roads.js"
import { Geometry } from "../../rendering/geometry.js"
import { at } from "../props/fixtures.js"
import { Frame, plaster } from "../../rendering/frame.js"
import type { BlockModel } from "../sites.js"

const chalk = 0xedeedd,
  ochre = 0xf4be57,
  turquoise = 0x44967f
// The relief atlas retains road colour at any distance. At street level the
// flat district supports narrow painted markings without texture blur.
function stripe(f: Frame, x: number, z: number, w: number, d: number, color = chalk, y = 0.044) {
  const l = x - w * 0.5,
    r = x + w * 0.5,
    b = z + d
  f.face(
    [
      [l, y, z],
      [r, y, z],
      [r, y, b],
      [l, y, b],
    ],
    [0, 1, 0],
    color,
    plaster,
  )
}

function arrow(f: Frame, x: number, z: number) {
  stripe(f, x, z, 0.26, 3.79)
  f.face(
    [
      [x - 0.91, 0.044, z + 0.17],
      [x, 0.044, z - 1.71],
      [x + 0.91, 0.044, z + 0.17],
    ],
    [0, 1, 0],
    chalk,
  )
}
function bike(f: Frame, x: number, z: number) {
  for (const u of [-0.83, 0.83]) {
    for (let j = 0; j < 10; j++) {
      const point = (i: number): [number, number, number] => [
        x + 0.31 * Math.cos((i * Math.PI) / 5),
        0.059,
        z + u + 0.423 * Math.sin((i * Math.PI) / 5),
      ]
      f.beam(point(j), point(j + 1), 0.045, chalk)
    }
  }
  stripe(f, x, z - 0.83, 0.119, 1.66, chalk, 0.057)
  stripe(f, x, z + 0.29, 0.71, 0.121, chalk, 0.057)
  stripe(f, x, z - 0.046, 0.33, 0.15, chalk, 0.057)
}

function approach(
  f: Frame,
  start: number,
  end: number,
  width: number,
  cycle: boolean,
  pedestrian: boolean,
  detail: boolean,
) {
  const half = width / 2
  if (!pedestrian) {
    const n = Math.floor(width / 1.08)
    for (let j = 0; j < n; j++) stripe(f, (j - (n - 1) * 0.5) * 1.04, start + 0.99, 0.52, 3.6)
  }
  // Right-hand traffic approaches the crossing in the -X half of this frame.
  const offset = start + (pedestrian ? 1.36 : 5.88)
  stripe(f, -half * 0.5, offset, half - 0.71, 0.38)
  // On a two-lane approach the centre of the carriageway is a dashed line.
  const lane = width >= 16 && width <= 20 ? half * 0.25 : (half - (cycle ? 1.86 : 0)) * 0.5
  if (detail) arrow(f, -lane, Math.min(offset + 5.82, end - 4.8))
  const begin = offset + 0.54
  // Neighbouring junctions each draw half a block. Centre whole dashes
  // in equal intervals so their two end gaps meet in the middle.
  const count = Math.max(1, Math.round((end - begin) / 9.7))
  const pitch = (end - begin) / count
  for (const s of [-1, 1]) {
    stripe(f, s * (half - 0.29), start, 0.145, end - start)
    if (cycle) {
      stripe(f, s * (half - 1.04), begin, 1.75, end - begin, turquoise, 0.022)
      stripe(f, s * (half - 2.04), begin, 0.123, end - begin)
      if (detail) bike(f, s * (half - 1.04), begin + 12.26)
    }
    if (width >= 16) {
      stripe(f, s * 0.237, begin, 0.138, end - begin, ochre)
      for (const w of width > 20 ? [3.35, 6.25] : [width / 4])
        for (let i = 0; i < count; i++)
          stripe(f, s * w, begin + (i + 0.5) * pitch - 2, 0.149, 4)
    }
  }
  if (width < 16) stripe(f, 0, begin, 0.155, end - begin, ochre)
}

function junction(g: Geometry, i: number, j: number, detail: boolean) {
  const ns = avenuesNS[i].width,
    ew = streetsEW[j].width
  const onWalk = j === 4 && i >= 2
  if (onWalk) {
    const f = new Frame(g)
    for (let s = -4; s <= 4; s++) stripe(f, 0, s * 1.5, ns, 0.316)
    for (const s of [-1, 1]) stripe(f, 0, s * 7.65, ns, 0.32)
  }
  for (const sign of [-1, 1]) {
    // South of 24th Street the narrower parkway runs to the crossing.
    // Fifth Avenue's cycle lanes start on the other side of the junction.
    const arrival = j === 0 && i === 4 && sign < 0
    if (arrival || streets[j + sign] !== undefined) {
      at(g, 0, 0, 0, sign === 1 ? 0 : Math.PI, (f) =>
        approach(f, onWalk ? 8 : ew / 2, arrival ? 24 : 55, arrival ? parkway.width : ns, i === 4 && !arrival, onWalk, detail),
      )
    }
    if (avenues[i + sign] !== undefined && (!onWalk || (i === 2 && sign < 0))) {
      const distance = Math.abs(avenues[i + sign] - avenues[i]) / 2
      at(g, 0, 0, 0, (-sign * Math.PI) / 2, (f) => approach(f, ns / 2, distance, ew, j === 6, false, detail))
    }
  }
}
// Paint in short ribbons that follow the surveyed grade. Averaging the two
// neighbouring tangents keeps the outer shoulder continuous in a bend.
function highwayPaint(path: Lane[]): BlockModel[] {
  const express = path === descentLanes
  const half = path[0].route.width / 2
  const end = pathLength(path) - (express ? 24 : 4)
  const result: BlockModel[] = []
  for (let start = express ? 9 : 4; start < end; start += 96) {
    const stop = Math.min(start + 96, end)
    const { x, z } = atDistance(path, (start + stop) / 2)
    const y = elevation(x, z)
    result.push({
      x,
      y,
      z,
      name: path[0].route.name + " paint",
      angle: 0,
      reach: 50,
      dense: true,
      build(g) {
        function line(offset: number, w: number, color: number, dashed = false) {
          let last = -1
          for (let d = start; ; d = Math.min(stop, d + 1)) {
            const p = atDistance(path, d)
            const a = atDistance(path, d - 3),
              b = atDistance(path, d + 3)
            const scale = 1 / Math.hypot(b.x - a.x, b.z - a.z)
            for (const side of [offset - w / 2, offset + w / 2]) {
              const u = p.x + (b.z - a.z) * side * scale,
                v = p.z - (b.x - a.x) * side * scale
              g.point(u - x, elevation(u, v) - y + 0.058, v - z, color, 0, 1, 0, plaster)
            }
            const next = g.positions.length / 3 - 2
            if (last >= 0 && (!dashed || (d - start - 1) % 12 < 5)) g.quad(last, last + 1, next + 1, next)
            last = next
            if (d >= stop) break
          }
        }
        for (const s of [-1, 1]) {
          line(s * (half - 0.34), 0.16, chalk)
          if (express) {
            line(s * half * 0.5, 0.162, chalk, true)
            line(s * 0.26, 0.163, ochre)
          }
        }
        if (!express) line(0, 0.17, ochre)
      },
    })
  }
  return result
}
export function paintedLanes(): BlockModel[] {
  const grid = avenues.flatMap((x, i) =>
    streets.map((z, j) => ({
      name: avenuesNS[i].name + " / " + streetsEW[j].name,
      x,
      z,
      y: cityY,
      angle: 0,
      reach: 62,
      dense: true,
      build: (g: Geometry, d: number) => junction(g, i, j, d === 2),
    })),
  )
  return [...grid, ...highwayPaint(campLanes), ...highwayPaint(descentLanes)]
}
