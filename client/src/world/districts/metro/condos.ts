import type { Lot } from "../../../../../shared/metro/blocks.js"
import { door, lobby, wall as wallDepth } from "../../../../../shared/metro/interiors.js"
import {
  lane,
  landingDepth,
  railHeight,
  residence,
  residenceName,
  run,
  slab,
  stairWidth,
  type Residence,
  type Wing,
} from "../../../../../shared/metro/residences.js"
import { Geometry, type XYZ } from "../../../rendering/geometry.js"
import { Frame, glass, metal } from "../../../rendering/frame.js"
import { apartmentWindow } from "./fenestration.js"
import type { Detail } from "../../../rendering/lod.js"
import { lobbyGeometry } from "./interiors.js"
import { finish } from "./material.js"
import { label } from "./signs.js"
import { roofDeck } from "./terraces.js"
import { serviceRuns } from "./services.js"

// Stucco, the painted stair housing, sun shades and the recess behind a
// window. The service side faces the bay on some blocks and the alley on others.
const colors = [
  [0xeee8d3, 0xaa573f, 0x4e8f83, 0x335460],
  [0xcbb6a0, 0x3e666a, 0xe2ac66, 0x354251],
  [0xd7cdc0, 0x84483f, 0xd09265, 0x32465a],
  [0xb4c3bc, 0x305473, 0x65b9b1, 0x244153],
  [0xe8dbc2, 0x818880, 0xc65f48, 0x3e5365],
  [0xc1c2c7, 0x4d6276, 0xefa754, 0x373753],
  [0xebd2af, 0x914441, 0x78b99a, 0x334d55],
  [0xd8cbac, 0x776555, 0xf8aa45, 0x443c50],
  [0xe3e6e4, 0x586b75, 0x5ecbd1, 0x254a58],
  [0xc3977e, 0x5f6358, 0xeaba84, 0x3a4744],
]
export function palette(b: Lot) {
  const [wall, core, awning, pane] = colors[b.paint]
  return { wall, core, awning, pane }
}

const shadow = 0x383b40,
  pale = 0xe6dbc2
export function suites(b: Lot, wing: Wing, i: number) {
  const count = Math.max(2, Math.floor(wing.width / (b.seed % 3 === 2 ? 4.1 : 4.85)))
  const size = wing.width / count
  return Array.from({ length: count }, (_, j) => {
    const x = wing.x + (j + 0.5 - count / 2) * size
    const s = (j + i + b.seed) % 2 ? 1 : -1
    return {
      x,
      size,
      s,
      door: x - s * (size / 2 - 0.83),
      window: x + s * 0.68,
      width: Math.min(3.26, size - 2.18),
      index: j,
    }
  })
}

// Keep the stair stringers in the basic mesh. The nearby layer adds the
// individual treads and non-slip strips without replacing the supporting slab.
function stringer(f: Frame, x: number, z: number, a: number, b: number, tint: number) {
  const left = x - lane / 2,
    right = x + lane / 2
  const end = z + run
  const slope = (a - b) / run
  for (const side of [-1, 1]) {
    const dy = side > 0 ? -0.1 : -slab
    f.face(
      [
        [left, a + dy, z],
        [right, a + dy, z],
        [right, b + dy, end],
        [left, b + dy, end],
      ],
      [0, side, side * slope],
      tint,
      finish.cement,
    )
    const u = x + (side * lane) / 2
    f.face(
      [
        [u, a - slab, z],
        [u, a, z],
        [u, b, end],
        [u, b - slab, end],
      ],
      [side, 0, 0],
      tint,
      finish.cement,
    )
  }
}

function lining(f: Frame, b: Lot, p: Residence, wing: Wing, d: Detail) {
  const { wall, core, awning, pane } = palette(b)
  const h = wing.top - wing.bottom
  const w = wing.width
  f.box(wing.x, wing.bottom, wing.z, w, h, wing.depth, wall, d ? finish.stucco : finish.apartment)
  if (!d) return
  const side = new Frame(f.g, p.side > 0 ? 3 : 1)
  const edge = -(b.width / 2 - (b.width - stairWidth - w))
  const u = -p.side * wing.z
  const back = new Frame(f.g, 2)
  // Solid end walls and framed strips alternate with shaded apartment bays.
  // No random rows of windows across the front or across the stairwell.
  back.panel(-wing.x, wing.bottom, -wing.z - wing.depth / 2 - 0.012, w * 0.86, h, wall, finish.apartment)
  if (b.seed % 4 !== 0) {
    side.panel(u, wing.bottom, edge - 0.012, wing.depth * 0.63, h, wall, finish.apartment)
    side.box(u + wing.depth * 0.32, wing.bottom, edge - 0.104, 0.49, h, 0.265, awning, finish.stucco)
    side.box(
      u - wing.depth * 0.39,
      wing.bottom,
      edge - 0.087,
      wing.depth * 0.09,
      h,
      0.225,
      core,
      finish.bricks,
    )
  } else side.panel(u, wing.bottom, edge - 0.012, wing.depth * 0.78, h, wall, finish.bricks)
  const front = new Frame(f.g, 0, -p.start)
  for (let i = wing.first; i < wing.last; i++) {
    const y = p.levels[i]
    const height = p.levels[i + 1] - y
    // The gallery overhang shades a full storey of inset glass and doors.
    front.panel(wing.x, y, -0.009, w, height - slab, shadow, finish.stucco)
    if (d === 2) {
      for (const suite of suites(b, wing, i)) {
        // A continuous lintel joins three solid wall sections. Leave the
        // two openings real so the reveal remains visible at grazing angles.
        const skin = (i + b.paint) % 5 === 0 ? finish.bricks : finish.stucco
        const { door, window, width, s } = suite
        const left = suite.x - s * (suite.size / 2 - 0.029)
        const right = suite.x + s * (suite.size / 2 - 0.029)
        const pilaster = (a: number, b: number) =>
          front.panel((a + b) / 2, y + 0.035, -0.142, Math.abs(a - b), 2.176, wall, skin)
        pilaster(left, door - s * 0.505)
        pilaster(door + s * 0.505, window - s * width * 0.5)
        pilaster(window + s * width * 0.5, right)
        front.panel(window, y + 0.035, -0.142, width, 0.774, wall, skin)
        front.panel(suite.x, y + 2.211, -0.142, suite.size - 0.058, height - slab - 2.235, wall, skin)
        front.panel(suite.door, y + 0.037, -0.028, 1.003, 2.17, core, finish.boards)
        apartmentWindow(front, window, y + 0.813, width, wall, suite.index, i)
      }
    } else {
      front.panel(wing.x, y + 0.83, -0.018, w - 0.62, 1.35, pane, glass)
    }
  }
}

function gallery(f: Frame, b: Lot, p: Residence, i: number, d: Detail) {
  const y = p.levels[i]
  const { wall, core, awning } = palette(b)
  const half = b.width / 2
  const { front, start, turn, up, down, well, side } = p
  const low = p.levels[i - 1]
  const mid = (y + low) / 2
  const rail = i === p.levels.length - 1 ? pale : (i + b.paint) % 3 === 0 ? awning : wall
  const corners: XYZ[] = [
    [-half, y, front],
    [half, y, front],
    [half, y, start],
    [-half, y, start],
  ]
  f.face(corners, [0, 1, 0], 0xbaad9c, finish.tiles)
  f.face(
    corners.map(([x, h, z]) => [x, h - slab, z]),
    [0, -1, 0],
    0x756966,
    finish.cement,
  )
  f.panel(0, y - slab, front, b.width, slab, rail, finish.stucco)
  f.panel(0, y + railHeight - 0.06, front - 0.022, b.width, 0.076, core, metal)
  for (const s of [-1, 1]) {
    const end = new Frame(f.g, s > 0 ? 1 : 3)
    end.panel((s * (front + start)) / 2, y - slab, -half, p.galleryDepth, slab, rail, finish.cement)
    end.box(
      (s * (front + start)) / 2,
      y,
      -half + 0.061,
      p.galleryDepth,
      railHeight,
      0.11,
      core,
      finish.stucco,
    )
  }
  const breaks = Math.max(2, Math.round(b.width / 5.3))
  const section = b.width / breaks
  for (let j = 0; j < breaks; j++) {
    const x = (j + 0.5 - breaks / 2) * section
    const open = (i + j + b.paint) % 3 === 0
    if (!open || d === 1) {
      const h = open ? 0.36 : 0.84
      f.box(x, y, front + 0.083, section - 0.045, h, 0.15, open ? core : rail, finish.stucco)
    } else f.panel(x, y + 0.12, front + 0.072, section - 0.07, 0.81, 0x56979c, finish.window)
  }
  if (d === 1) return
  const ledge = wingsAt(p, i)
  const gap = b.width - stairWidth - ledge.width
  if (gap > 0.01)
    f.box((-side * (b.width - gap)) / 2, y, start - 0.055, gap, railHeight, 0.11, core, finish.stucco)
  f.box(well, mid - slab, turn + landingDepth / 2, stairWidth, slab, landingDepth, wall, finish.cement)
  stringer(f, up, start, low, mid, wall)
  stringer(f, down, start, y, mid, wall)
  // Pierced outer screen with a view over the neighbourhood.
  const outside = new Frame(f.g, side > 0 ? 1 : 3)
  outside.box(
    (side * (start + p.end)) / 2,
    mid - 0.21,
    -half + 0.06,
    p.end - start,
    0.83,
    0.2,
    core,
    finish.bricks,
  )
  outside.box((side * (start + turn)) / 2, low + 0.11, -half + 0.03, run, 0.23, 0.16, awning, finish.cement)
}

function wingsAt(p: Residence, i: number) {
  return p.wings.find((s) => i >= s.first && i < s.last) ?? p.wings.at(-1)!
}

export function condo(g: Geometry, b: Lot, detail: Detail | "skyline") {
  const d = detail === "skyline" ? 0 : detail
  const p = residence(b)
  const f = new Frame(g)
  const { wall, core, awning } = palette(b)
  const { well, front, end, start, side, galleryDepth, wings } = p
  const top = wings.at(-1)!
  for (const w of wings) lining(f, b, p, w, d)
  // The stair tower continues above the penthouses as a water tank room.
  f.box(well, 0, (end - front) / 2, stairWidth, b.height + 2.23, -front - end, core, finish.bricks)
  if (!d) {
    f.box(0, 0, galleryDepth / 2, b.width, lobby, p.hall.depth, core, finish.panel)
    f.box(well, 0, (start + end) / 2, stairWidth, b.height, end - start, wall, finish.stucco)
    if (detail !== "skyline") {
      f.box(top.x, b.height, top.z, top.width, 1.02, top.depth, wall, finish.stucco)
      f.box(0, lobby, front + galleryDepth / 2, b.width, b.height - lobby, galleryDepth, wall, finish.gallery)
    }
    return
  }
  serviceRuns(g, b, p, d === 2)
  const body = new Geometry()
  lobbyGeometry(body, p.hall, d === 2)
  g.append(body, 0, 0, galleryDepth / 2)
  f.box(-well, 0, galleryDepth / 2, stairWidth, lobby, p.hall.depth, core, finish.bricks)
  f.box(0, 2.7, start + wallDepth / 2, door(p.hall), lobby - 2.7, wallDepth, wall, finish.stone)

  // Core divider and openings at the two landings. Both returns remain
  // clear so a player can cross between flights without jumping.
  f.box(well, 0, start + run / 2, 0.12, b.height + railHeight, run, wall, finish.cement)
  for (const z of [start + 0.08, p.turn - 0.1, end - 0.1])
    f.box(side * (b.width / 2 - 0.085), 0, z, 0.17, b.height + railHeight, 0.17, core, finish.stucco)
  for (let i = 1; i < p.levels.length; i++) gallery(f, b, p, i, d)

  // Roof terrace and balustrades protecting the stair opening.
  f.box(top.x, b.height - 0.036, top.z, top.width, 0.042, top.depth, 0x88867e, finish.tiles)
  f.box(top.x, b.height, top.z + top.depth / 2 - 0.07, top.width, railHeight, 0.14, wall, finish.cement)
  for (const sign of [-1, 1])
    f.box(
      top.x + sign * (top.width / 2 - 0.07),
      b.height,
      top.z,
      0.14,
      railHeight,
      top.depth,
      wall,
      finish.cement,
    )
  f.box(p.up, b.height, start - 0.055, lane, railHeight, 0.11, core, finish.panel)

  // Run fins up the open side instead of glazing over the stairwell.
  const outside = new Frame(g, side > 0 ? 1 : 3)
  const fins = b.seed % 3 === 0 ? 6 : 4
  for (let k = 1; k < fins; k++) {
    const z = start + ((end - start) * k) / fins
    outside.box(
      side * z,
      0,
      -b.width / 2 - 0.048,
      0.13,
      b.height + 0.42,
      0.29,
      k % 2 ? awning : wall,
      finish.stucco,
    )
  }
  // Tall slim pilasters carry the long projecting edge. The resulting
  // vertical rhythm is different for each frontage width.
  for (const x of p.posts) {
    f.box(x, 0, front + 0.119, 0.21, b.height, 0.29, core, finish.cement)
    if (d === 2) f.box(x, 0.24, front - 0.044, 0.097, b.height - 0.12, 0.064, awning, finish.frame)
  }
  if (d === 1) return
  roofDeck(f, b, p, false)
  label(f, residenceName(b), -well, 2.68, start - 0.175, 3.31, 1.13)
  f.box(-well, 2.62, start - 0.046, 3.48, 1.254, 0.168, shadow, metal)
  label(f, "STAIRS", well, 3.08, front - 0.14, 2.84, 1.02)
  f.box(well, 3.03, front - 0.058, 2.98, 1.16, 0.144, shadow, metal)
  label(f, p.hall.label, 0, 2.8, start - 0.145, Math.min(p.hall.width - 0.04, 5.68), 1.45)
  f.box(0, 2.74, start - 0.054, Math.min(p.hall.width, 5.8), 1.57, 0.155, core, metal)
  f.box(
    well,
    b.height + 2.23,
    (end - front) / 2,
    stairWidth + 0.28,
    0.138,
    -front - end + 0.23,
    pale,
    finish.cement,
  )
  // A communal water tank stands above the stair house.
  const tankZ = end + Math.min(1.52, (-front - end) / 2)
  g.loft(
    [
      [b.height + 2.35, 1.02, 1.02, well, tankZ],
      [b.height + 2.67, 1.19, 1.19, well, tankZ],
      [b.height + 4.08, 1.19, 1.19, well, tankZ],
      [b.height + 4.33, 0.86, 0.86, well, tankZ],
      [b.height + 4.339, 0.003, 0.003, well, tankZ],
    ],
    b.seed % 2 ? 0x567ba0 : 0x5e6f66,
    10,
    finish.sheet,
  )
}
