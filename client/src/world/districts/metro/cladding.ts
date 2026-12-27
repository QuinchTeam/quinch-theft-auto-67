import type { Lot } from "../../../../../shared/metro/blocks.js"
import { branchAt } from "../../../../../shared/metro/chains.js"
import { lobby, towerCorner, type Stack } from "../../../../../shared/metro/interiors.js"
import { Frame } from "../../../rendering/frame.js"
import type { Geometry } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { glazing, grid, patterns, type Pattern } from "./fenestration.js"
import { finish } from "./material.js"
import { lights } from "./signs.js"

export const dark = 0x283846,
  alloy = 0xa5b3b7,
  porcelain = 0xece3cb
const limewash = [
  0xe9c69b, 0xe1dcc6, 0xe1a57d, 0xe5d7aa, 0x9ba9a8, 0xc4c0b3, 0xf0ddb1, 0xa1bdb6, 0xd59d85, 0xdad5bc,
]
const offices = [
  0xebe9dd, 0x91a9b8, 0xc6bba9, 0xd9e1de, 0x98b5b8, 0xb2b6b2, 0xe6dabc, 0xc6cac6, 0xc6afa1, 0xa2b7c1,
]
const warehouses = [
  0xbf9a84, 0x9cafaf, 0xc4beab, 0x909fa2, 0x93928d, 0xadb3ac, 0xd3bd96, 0x7b8e8c, 0xb39686, 0xabafaa,
]
const brick = [0xa5593f, 0xbd7a5a, 0x93544b, 0x995e4e, 0xa26852]

export function wallColour(b: Lot) {
  if (b.use === "office" || b.use === "tower") return offices[b.paint]
  if (b.use === "garage" || b.use === "factory") return warehouses[b.paint]
  return limewash[b.paint]
}

const rightAngle = Math.PI / 2

// Each curved bay has its own local frame. Return its tangent coordinate
// and projected extents so a sill, light or metal fin can share the plane.
export type Wall = {
  f: Frame
  side: number
  corner: boolean
  x: number
  width: number
  left: number
  right: number
  skin?: Pattern
  colour: number
  surface: number
}
export type Shell = {
  walls: Wall[]
  low: number
  high: number
  radius: number
  w: number
  d: number
  shaft: boolean
}

function corporate(b: Lot, shaft: boolean): Pattern {
  if (!shaft && (b.seed % 3 === 0 || b.landmark)) return patterns.ribbon
  if (b.form === "blade" || b.form === "crown") return patterns.bronze
  if (b.form === "twin" || b.form === "bridge" || b.form === "helix") return patterns.crystal
  if (b.form === "ribbon" || b.form === "shelf") return patterns.ribbon
  return patterns.office
}

function skinOf(
  b: Lot,
  shaft: boolean,
  side: number,
  corner: boolean,
  width: number,
  rise: number,
): Pattern | undefined {
  if (rise < 1.48 || width < 1.17) return
  if (rise < 1.85) return side === 0 ? patterns.home : undefined
  const commercial = b.use === "office" || b.use === "tower"
  if (commercial) {
    if (corner) return width < 1.78 ? undefined : patterns.crystal
    if (side === 3 && b.seed % 4 === 0 && !b.landmark) return
    return corporate(b, shaft)
  }
  const key = b.seed % 12
  if (side % 2 && ((key + side) % 3 !== 0 || width < 9)) return
  if (side === 2 && !b.through && key % 2 === 0) return
  if (b.use === "factory" || b.use === "garage") return patterns.mill
  if (side === 0 && branchAt(b)) return patterns.home
  if (side === 0 && rise > 2.71 && key % 3 === 1) return patterns.balcony
  if (key % 4 === 2 && b.use === "shophouse") return patterns.brick
  return key % 3 === 0 ? patterns.shutters : patterns.home
}

export function shell(g: Geometry, b: Lot, p?: Stack, skyline = false): Shell {
  const w = p?.w ?? b.width,
    d = p?.d ?? b.depth
  const low = p || skyline ? 0 : lobby
  const high = p ? p.end - p.start : b.podium
  const corner = p ? towerCorner(b, p) : { radius: 0, facets: 0 }
  const { radius } = corner
  const facets = skyline ? Math.min(corner.facets, 1) : corner.facets
  const points: { u: number; v: number; side: number; corner: boolean }[] = []
  for (let side = 0; side < 4; side++) {
    const x = (side % 2 ? d : w) / 2,
      z = (side % 2 ? w : d) / 2
    const c = Math.cos(side * rightAngle),
      s = Math.sin(side * rightAngle)
    function point(u: number, v: number, corner: boolean) {
      points.push({ u: u * c - v * s, v: v * c + u * s, side, corner })
    }
    point(radius - x, -z, false)
    for (let i = 0; i < facets; i++) {
      const turn = (rightAngle * i) / facets
      point(x - radius + radius * Math.sin(turn), radius - z - radius * Math.cos(turn), true)
    }
  }
  const lamp = lights[b.paint]
  const solid = wallColour(b)
  const walls = points.map(({ u, v, side, corner }, i) => {
    const next = points[(i + 1) % points.length]
    const du = next.u - u,
      dv = next.v - v
    const width = Math.hypot(du, dv)
    const tangent = Math.atan2(dv, du)
    const c = du / width,
      s = dv / width
    const f = new Frame(g, tangent / rightAngle, u * s - v * c)
    const x = u * c + v * s + width / 2
    const skin = skinOf(b, !!p, side, corner, width, high - low)
    const clay = skin === patterns.brick || (!skin && (b.seed + side) % 5 === 0 && !p)
    const colour = clay ? brick[b.seed % brick.length] : solid
    const surface = clay
      ? finish.bricks
      : p
        ? corner
          ? b.landmark
            ? finish.neon
            : finish.frame
          : finish.louvers
        : b.use === "factory" || b.use === "garage"
          ? finish.cement
          : finish.stucco
    const turn = facets ? rightAngle / facets : rightAngle
    const half = Math.tan(turn / 2)
    const quarter = Math.tan(turn / 4)
    const left =
      !facets || (corner && points[(i + points.length - 1) % points.length].corner) ? half : quarter
    const right = !facets || (corner && next.corner) ? half : quarter
    return {
      f,
      side,
      x,
      width,
      corner,
      skin,
      colour: surface === finish.neon ? lamp : colour,
      surface,
      left,
      right,
    }
  })
  return { walls, low, high, radius, w, d, shaft: !!p }
}

// Front and two returns. A long pilaster uses one strip across all floors.
export function fin(
  f: Frame,
  x: number,
  y: number,
  w: number,
  h: number,
  d: number,
  tint: number,
  material = finish.frame,
) {
  const l = x - w / 2,
    r = x + w / 2
  f.panel(x, y, -d, w, h, tint, material)
  for (const sign of [-1, 1]) {
    const u = sign < 0 ? l : r
    f.face(
      [
        [u, y, 0],
        [u, y, -d],
        [u, y + h, -d],
        [u, y + h, 0],
      ],
      [sign, 0, 0],
      tint,
      material,
    )
  }
}

// The lip meets adjacent faces on the bisector at each corner. Carry
// the underside into the wall so it remains solid when walking below.
export function rim(
  shell: Shell,
  y: number,
  h: number,
  d: number,
  tint: number,
  material: number,
  depth = true,
) {
  for (const { f, x, width, left, right } of shell.walls) {
    const a = x - width / 2,
      e = x + width / 2,
      l = a - left * d,
      r = e + right * d
    f.panel((l + r) / 2, y, -d, r - l, h, tint, material)
    if (depth) {
      f.face(
        [
          [l, y, -d],
          [r, y, -d],
          [e, y, 0],
          [a, y, 0],
        ],
        [0, -1, 0],
        dark,
        finish.panel,
      )
      f.face(
        [
          [l, y + h, -d],
          [r, y + h, -d],
          [e, y + h, 0],
          [a, y + h, 0],
        ],
        [0, 1, 0],
        tint,
        material,
      )
    }
  }
}

function cap({ walls }: Shell, at: number, normal: number) {
  const g = walls[0].f.g
  const start = g.positions.length / 3
  for (const { f, x, width } of walls)
    f.point(
      x - width * 0.5,
      at,
      0,
      normal > 0 ? 0xa5a49b : dark,
      0,
      normal,
      0,
      normal > 0 ? finish.cement : finish.panel,
    )
  for (let i = 2; i < walls.length; i++) g.indices.push(start, start + i - 1, start + i)
}

export function bayChoice(b: Lot, side: number, col: number, row: number) {
  return (b.seed % 53) + col + row * 3 + side
}

export function balconyWidth(pitch: number) {
  return Math.min(pitch - 0.39, patterns.balcony.width * pitch + 0.41)
}

// The balcony, guard rail and coloured infill stay in place outside the
// close-up radius. A nearby camera adds balusters, a planter or washing.
function balconies(run: Wall, b: Lot, base: number, rise: number) {
  const { f, x, width, side } = run
  const skin = patterns.balcony
  const { across, rows, floor, pitch } = grid(skin, width, rise)
  const w = balconyWidth(pitch)
  for (let row = 0; row < rows; row++) {
    const y = base + (row + skin.centre - 0.5 * skin.height) * floor - 0.103
    for (let j = 0; j < across; j++) {
      const choice = bayChoice(b, side, j, row)
      if (choice % 2) continue
      const u = x - width / 2 + (j + 0.5) * pitch
      const lead = choice % 3 === 0,
        tint = lead ? 0x687b86 : 0x596462
      f.box(u, y - 0.125, -0.475, w, 0.15, 0.954, porcelain, finish.cement)
      f.panel(u, y + 0.901, -0.946, w, 0.07, tint, finish.frame)
      if (lead) f.panel(u, y + 0.067, -0.909, w, 0.716, 0x749598, finish.window)
      else f.panel(u, y + 0.145, -0.901, w, 0.077, tint, finish.frame)
      for (const s of [-1, 1]) {
        const edge = u + s * (w * 0.5 - 0.034)
        f.panel(edge, y, -0.919, 0.055, 0.91, tint, finish.frame)
        f.face(
          [
            [edge, y + 0.902, 0],
            [edge, y + 0.902, -0.926],
            [edge, y + 0.963, -0.926],
            [edge, y + 0.963, 0],
          ],
          [s, 0, 0],
          tint,
          finish.frame,
        )
      }
    }
  }
}

function shadowLine({ f, x, width }: Wall, y: number, height: number, z: number) {
  f.panel(x, y, -z, width, height, 0x455463, finish.panel)
}

export function clad(shell: Shell, b: Lot, d: Detail, skyline: boolean, top: boolean) {
  const { low, high, walls, shaft, radius } = shell
  const h = high - low
  const firm = b.use === "tower" || b.use === "office"
  for (const run of walls) {
    const { f, x, width, skin, colour, surface, corner, side } = run
    if (skin) glazing(f, x, low, width, h, colour, skin)
    else f.panel(x, low, 0, width, h, colour, surface)
    if (!d || corner) continue
    if (skin === patterns.balcony) balconies(run, b, low, h)
    // The long fins identify the structural bays, even two blocks away.
    if (firm && skin && width > 2.3) {
      const { across, pitch, floor, rows } = grid(skin, width, h)
      const cadence = skin === patterns.bronze ? 1 : skin === patterns.crystal ? 4 : 3
      const spacing = d === 1 ? cadence * 2 : cadence
      const zinc = b.seed % 3 === 0 ? porcelain : alloy
      const r = skin === patterns.bronze ? 0.287 : 0.152
      for (let i = spacing; i < across; i += spacing)
        fin(
          f,
          x - width / 2 + i * pitch,
          low,
          r,
          h,
          skin === patterns.bronze ? 0.412 : 0.24,
          skin === patterns.bronze ? 0xce935d : zinc,
        )
      if (rows > 1 && (skin === patterns.office || !shaft) && d === 2) {
        for (let i = 1; i < rows; i++) {
          const y = low + i * floor
          shadowLine(run, y - 0.25, 0.19, 0.023)
          f.panel(x, y - 0.066, -0.058, width, 0.126, zinc, finish.frame)
        }
      }
      if (!radius || side % 2 === 0)
        for (const s of [-1, 1])
          fin(
            f,
            x + s * (width / 2 - 0.135),
            low,
            0.27,
            h,
            0.193,
            b.landmark && shaft ? lights[b.paint] : zinc,
            b.landmark && shaft ? finish.neon : finish.frame,
          )
    } else if (!shaft) {
      if (!skin && side % 2) {
        const count = Math.max(2, Math.ceil(width / 6))
        for (let j = 1; j < count; j++)
          fin(f, x - width / 2 + (j * width) / count, low, 0.21, h, 0.108, colour, finish.stucco)
        if (d === 2) shadowLine(run, low, 0.214, 0.031)
      } else if (!side)
        for (const s of [-1, 1])
          fin(f, s * (width / 2 - 0.136), low, 0.27, h, 0.178, porcelain, finish.stucco)
    }
  }
  cap(shell, high, 1)
  if (shaft || b.open) cap(shell, low, -1)
  if (skyline) return
  const lamp = lights[b.paint]
  const strong = shaft && (b.landmark || b.form === "shelf" || b.form === "helix" || b.form === "ribbon")
  // A shared floor edge casts a readable shadow below each setback. Small
  // blocks carry occasional white cornices and stepped red masonry.
  if (!d) {
    if (!shaft || top || strong) {
      rim(
        shell,
        high - Math.min(h * 0.15, 0.44),
        Math.min(h * 0.15, 0.44),
        0.04,
        strong ? lamp : porcelain,
        strong ? finish.neon : finish.frame,
        false,
      )
    }
    return
  }
  const cornice = Math.min(h * 0.14, shaft ? 0.43 : 0.292)
  const capTint = strong ? lamp : firm ? alloy : b.paint % 2 === 0 ? porcelain : 0x767a79
  const depth = shaft ? 0.238 : 0.233
  rim(shell, high - cornice, cornice, depth, capTint, strong ? finish.neon : finish.cement)
  if (!shaft && d === 2 && h > 2) rim(shell, high - cornice - 0.17, 0.107, 0.126, dark, finish.panel)
  if (top && !shaft && d === 2) {
    // Low coping around flat roofs, with a cap and a weathered return.
    const rise = b.use === "factory" ? 0.29 : 0.21
    for (const { f, x, width } of walls) {
      f.panel(x, high, -0.053, width + 0.106, rise, capTint, finish.cement)
      f.panel(x, high, 0.125, width, rise, 0x85837e, finish.cement)
      const a = x - width / 2 - 0.053,
        c = x + width / 2 + 0.053
      f.face(
        [
          [a, high + rise, -0.053],
          [c, high + rise, -0.053],
          [c - 0.178, high + rise, 0.125],
          [a + 0.178, high + rise, 0.125],
        ],
        [0, 1, 0],
        capTint,
        finish.frame,
      )
    }
  }
  if (
    shaft &&
    h > 8 &&
    (b.form === "ribbon" ||
      b.form === "shelf" ||
      b.form === "twin" ||
      b.form === "bridge" ||
      b.form === "helix")
  ) {
    const skin = corporate(b, true)
    const { floor, rows } = grid(skin, shell.w, h)
    const stride = d === 2 ? (rows > 15 ? 3 : 1) : 5
    for (let i = stride; i < rows; i += stride)
      rim(
        shell,
        low + i * floor - 0.104,
        0.192,
        b.form === "ribbon" ? 0.52 : 0.284,
        i % 5 ? porcelain : lamp,
        i % 5 ? finish.frame : finish.neon,
      )
  }
}
