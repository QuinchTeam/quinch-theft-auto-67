import type { BaySite } from "../../../../../shared/metro/bay.js"
import { Frame, light } from "../../../rendering/frame.js"
import type { XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { finish } from "./material.js"
import { label } from "./signs.js"

const marine = 0x295169,
  oxide = 0xa14529,
  cream = 0xf6e9c8,
  steel = 0x394454,
  sea = 0x308b8f,
  amber = 0xf2ab35

export function rod(f: Frame, a: XYZ, b: XYZ, r: number, color: number, sides = 5) {
  f.g.tube(f.at(...a), f.at(...b), r, r, color, sides, finish.pipe, finish.pipe)
}

const paints = [0xbb5533, 0x208891, 0xe2ab57, 0x3d637d, 0x8a3e42, 0x608865, 0xcabda0]
function container(f: Frame, x: number, y: number, z: number, id: number, d: Detail) {
  const paint = paints[Math.abs(id) % paints.length]
  f.box(x, y, z, 12.05, 2.56, 2.45, paint, finish.sheet)
  if (!d) return
  for (const s of [-1, 1]) {
    f.box(x + s * 5.94, y + 0.04, z, 0.19, 2.48, 2.54, steel, finish.frame)
    f.box(x, y + (s > 0 ? 2.39 : 0.04), z, 12.1, 0.13, 2.54, paint, finish.frame)
  }
  if (d < 2) return
  for (const k of [-1, 1]) {
    // Folded corrugations and locking rods project off the steel skin.
    const side = z + k * 1.25
    for (let i = -10; i <= 10; i++)
      f.box(x + i * 0.535, y + 0.18, side, 0.11, 2.2, 0.072, paint, finish.frame)
    for (let j = -1; j <= 1; j++)
      f.box(x + k * 6.07, y + 0.12, z + j * 0.76, 0.078, 2.27, 0.062, cream, finish.frame)
    for (const h of [0.25, 2.04]) f.box(x + k * 6.09, y + h, z, 0.088, 0.14, 2.34, steel, finish.frame)
  }
  label(f, id % 2 ? "KALASAG" : "KAPITAN", x - 2.9, y + 0.57, z - 1.31, 4.5, 1.48)
}

export function cargo(f: Frame, s: BaySite, d: Detail) {
  for (let i = 0; i < s.variant; i++) container(f, 0, i * 2.59, 0, Math.floor(s.x + s.z) + i * 3, d)
}

// Rail-mounted ship-to-shore crane. The portal straddles both tracks.
// The free end of the boom points over the slip, not down the road.
export function gantry(f: Frame, s: BaySite, d: Detail) {
  const paint = s.angle ? sea : 0xd75b32,
    girder = finish.frame
  for (const a of [-1, 1]) {
    f.box(a * 5, 0, 0, 2.25, 1.8, 13, steel, girder)
    for (const b of [-1, 1]) {
      rod(f, [5 * a, 1.2, 5 * b], [4.5 * a, 19, 3 * b], 1.05, paint, 4)
      if (!d) continue
      f.box(5 * a, 0.66, 5 * b, 2.2, 1.52, 2.85, amber, girder)
      f.box(5 * a, 1.5, 5 * b, 2.24, 0.3, 2.88, steel, girder)
      rod(f, [5 * a, 5, 4.6 * b], [4.5 * a, 15, -3.5 * b], 0.26, paint, 4)
      rod(f, [5 * a, 9, 4 * b], [0, 18.9, 3 * b], 0.31, paint, 4)
      if (d === 2)
        for (const v of [-1, 1])
          rod(f, [a * 5 - 0.8, 0.39, 5 * b + v * 0.79], [a * 5 + 0.8, 0.39, 5 * b + v * 0.79], 0.48, steel, 8)
    }
    rod(f, [a * 3.4, 20, -6], [a * 3.4, 32, -0.8], 0.49, paint, 4)
    rod(f, [a * 3.4, 20, 3], [a * 3.4, 32, -0.8], 0.49, paint, 4)
    f.box(a * 3.4, 18.8, 8, 0.92, 1.47, 45, paint, girder)
    // Tension stays, including the pair over the counterweight.
    for (const z of [-14, 16, 29.8]) rod(f, [a * 3.4, 32, -0.8], [a * 3.4, 20.12, z], 0.105, steel, 4)
    if (!d) continue
    f.box(a * 3.4, 21.62, 8, 0.38, 0.34, 45, paint, girder)
    for (let n = 0; n < 18; n++) {
      const h = n % 2 === 0 ? 20 : 21.72
      rod(f, [a * 3.4, h, -14.5 + n * 2.5], [a * 3.4, 41.72 - h, -12 + n * 2.5], 0.15, paint, 4)
    }
    f.box(a * 3.4, 31.96, -0.84, 0.38, 0.51, 0.38, 0xff4638, finish.warning)
    f.box(a * 3.4, 21.92, 30.2, 0.41, 0.32, 0.42, cream, light)
  }
  f.box(0, 18.48, 0, 11.5, 1.72, 9.8, paint, girder)
  f.box(0, 32, -0.8, 7.4, 0.52, 0.6, paint, girder)
  f.box(0, 19, -11, 8.2, 3.24, 6.1, cream, finish.sheet)
  f.box(0, 18.3, 18, 8, 0.58, 3.2, steel, girder)
  for (const a of [-1, 1]) rod(f, [a * 3, 18.3, 18], [a * 3, 9, 18], 0.064, steel)
  f.box(0, 8.34, 18, 9, 0.68, 2.44, amber, girder)
  if (!d) return
  label(f, "PORT AUTHORITY", 0, 19.5, -14.07, 7.1, 2.22)
  f.box(-2.1, 15.6, 10, 3.1, 2.88, 3.45, cream, finish.sheet)
  f.box(-2.1, 16.36, 10, 3.2, 1.59, 3.55, marine, finish.windshield)
  f.box(-2.1, 18.04, 10, 3.8, 0.25, 4.05, amber, girder)
  for (let j = 0; j < 10; j++) f.box(0, 19, 30 - j * 4.74, 7, 0.59, 0.54, paint, girder)
  if (d < 2) return
  for (const x of [-5.92, -5.11]) rod(f, [x, 1, 5.95], [x, 20, 4.03], 0.079, steel)
  for (let i = 0; i < 38; i++) {
    const y = 1.4 + 0.49 * i
    rod(f, [-5.92, y, 6 - 0.1 * y], [-5.11, y, 6 - 0.1 * y], 0.051, cream)
  }
  for (const a of [-1, 1]) {
    f.box(0, 20.2, a * 4.95, 12, 0.32, 0.54, amber, girder)
    for (let i = -5; i <= 5; i += 2) f.box(i, 20.47, a * 4.95, 0.11, 1, 0.11, amber, girder)
    f.box(0, 21.37, a * 4.95, 12, 0.1, 0.11, amber, girder)
    f.box(a * 2.5, 22.1, -10.9, 2.2, 1.38, 3.1, steel, finish.louvers)
    f.box(a * 4, 8.28, 18, 1, 0.8, 2.48, steel, girder)
  }
}

// The chine, anti-fouling stripe, freeboard and gunwale follow a series
// of changing transverse sections. The bow flares above the waterline.
export function hull(f: Frame, w: number, d: number, h: number, base: number) {
  const shape = [
    [0, 0.94],
    [0.07, 1],
    [0.71, 1],
    [0.83, 0.93],
    [0.93, 0.61],
    [1, 0.035],
  ]
  const levels = [
    [-1, 0.79, 0],
    [h * 0.2, 0.9, oxide],
    [h * 0.88, 1, base],
    [h, 1.035, cream],
  ]
  const point = (i: number, j: number, side: number): XYZ => {
    const [u, b] = shape[i],
      [y, scale] = levels[j]
    const rise = Math.max(0, u - 0.73) * h * 0.68
    return [(u - 0.5) * w * (0.77 + 0.23 * scale), y + rise, b * d * 0.5 * scale * side]
  }
  for (let i = 1; i < shape.length; i++) {
    const along = shape[i][0] - shape[i - 1][0],
      taper = shape[i - 1][1] - shape[i][1]
    for (let j = 1; j < levels.length; j++)
      for (const k of [-1, 1]) {
        const m = Math.atan2(taper * d * 0.5, along * w)
        f.face(
          [point(i - 1, j - 1, k), point(i, j - 1, k), point(i, j, k), point(i - 1, j, k)],
          [Math.sin(m), -0.16, k * Math.cos(m)],
          levels[j][2],
          finish.frame,
        )
      }
    f.face(
      [point(i - 1, 3, 1), point(i, 3, 1), point(i, 3, -1), point(i - 1, 3, -1)],
      [0, 1, 0],
      0x828177,
      finish.boards,
    )
  }
  for (const i of [0, shape.length - 1])
    for (let j = 1; j < levels.length; j++)
      f.face(
        [point(i, j - 1, 1), point(i, j - 1, -1), point(i, j, -1), point(i, j, 1)],
        [i ? 1 : -1, 0, 0],
        levels[j][2],
        finish.frame,
      )
}

export function vessel(f: Frame, s: BaySite, d: Detail) {
  const cargo = s.kind === "freighter"
  const h = cargo ? 5.9 : 3.2
  hull(f, s.width, s.depth, h, cargo ? marine : sea)
  const bridge = cargo ? -15 : 4
  if (cargo) {
    for (let x = 0; x < 2; x++)
      for (let z = 0; z < 4; z++)
        for (let j = 0; j < (x === 1 && z % 2 ? 1 : 2); j++)
          container(
            f,
            -2.24 + x * 12.42,
            h + 0.02 + j * 2.59,
            -4.17 + z * 2.78,
            j + z + 3 * x,
            d === 2 ? 1 : 0,
          )
    f.box(-16, h, 0, 10, 5, 11.9, cream, finish.stucco)
    f.box(-16, h + 2, 0, 10.55, 0.43, 12.2, marine, finish.frame)
    f.box(-21, h + 4.8, 2.9, 2.7, 5.45, 2.63, oxide, finish.sheet)
    f.box(-21, h + 9.75, 2.9, 2.82, 1, 2.78, steel, finish.louvers)
    if (d) label(f, "KAPITAN", -0.4, 2.12, -7.88, 12.35, 2.61)
  } else {
    for (const y of [h, h + 2.55]) {
      f.box(-2, y, 0, 20, 2.5, 7.8, cream, finish.lacquer)
      f.box(-2, y + 0.74, 0, 20.26, 1.32, 8, marine, finish.windshield)
      f.box(-2, y + 2.2, 0, 21, 0.34, 8.67, oxide, finish.frame)
      if (d) for (let x = -12; x <= 8; x += 1.42) f.box(x, y + 0.7, 0, 0.12, 1.62, 8.1, cream, finish.frame)
    }
    if (d) label(f, "FERRY", -1, 0.88, -5.12, 6, 1.86)
  }
  f.box(bridge, h + 5, 0, 7.3, 2.86, 9, cream, finish.frame)
  f.box(bridge, h + 5.65, 0, 7.55, 1.71, 9.32, marine, finish.windshield)
  f.box(bridge, h + 7.58, 0, 8, 0.43, 9.95, cream, finish.frame)
  rod(f, [bridge, h + 8, 0], [bridge, h + 13, 0], 0.14, cream)
  if (!d) return
  f.box(bridge, h + 12.74, 0, 0.39, 0.46, 0.39, 0xfc4b40, finish.warning)
  f.box(bridge, h + 11.44, 0, 0.28, 0.29, 5.3, cream, finish.frame)
  f.box(bridge, h + 9.44, 0, 4, 0.37, 0.66, marine, finish.frame)
  for (let x = -3.25; x <= 3.25; x += 1.3)
    f.box(bridge + x, h + 5.65, 0, 0.17, 1.78, 9.44, cream, finish.frame)
  for (const k of [-1, 1]) {
    const z = k * (s.depth * 0.5 - 0.75),
      l = s.width * 0.72
    f.box(-s.width * 0.08, h + 0.9, z, l, 0.105, 0.105, cream, finish.frame)
    if (d === 2)
      for (let x = -l * 0.61; x < l * 0.38; x += 1.6) f.box(x, h, z, 0.073, 0.93, 0.073, cream, finish.frame)
  }
  if (d === 2)
    for (let x = -s.width * 0.43; x < s.width * 0.22; x += 2.3) {
      const z = s.depth * 0.5
      rod(f, [x, h * 0.58, -z * 0.94], [x, h * 0.58, -z * 1.04], 0.3, steel, 9)
      rod(f, [x, h * 0.58, -z * 0.97], [x, h * 0.58, -z * 1.05], 0.225, sea, 9)
    }
}

export function sailboat(f: Frame, s: BaySite, d: Detail) {
  hull(f, s.width, s.depth, 1.25, cream)
  f.box(-1, 1.24, 0, 4, 1.19, 2.7, marine, finish.windshield)
  f.box(-1, 2.33, 0, 4.5, 0.18, 3, cream, finish.frame)
  rod(f, [0.4, 1, 0], [0.4, 17, 0], 0.12, steel)
  f.face(
    [
      [0.22, 16.8, 0],
      [-5, 3.4, -0.67],
      [0.22, 3.5, 0],
    ],
    [0.13, 0.01, -1],
    cream,
    finish.stucco,
  )
  f.face(
    [
      [0.6, 15.84, 0],
      [5.9, 2.54, 0.6],
      [0.6, 3.51, 0],
    ],
    [0.13, 0.01, -1],
    sea,
    finish.stucco,
  )
  if (d) {
    rod(f, [5.9, 1.6, 0.6], [0.4, 16.8, 0], 0.034, cream)
    rod(f, [-6, 1.5, -0.67], [0.4, 16.8, 0], 0.034, cream)
    f.face(
      [
        [0.5, 17, 0],
        [2.3, 16.32, 0],
        [0.5, 15.97, 0],
      ],
      [0, 0, -1],
      oxide,
      finish.frame,
    )
  }
}
