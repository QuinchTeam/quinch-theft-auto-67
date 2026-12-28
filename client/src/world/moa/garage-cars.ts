import { Frame, metal, plaster } from "../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { bright, mirror, type Detail } from "./kit.js"

const bodyPaint = [0xf4f2e7, 0xb1202e, 0x315889, 0x364652, 0xeaa437, 0x46a19b, 0xc1c9cc]
const tyre = 0x18212a,
  glass = 0x1d445b,
  trim = 0xbac7c9
const silhouettes = new Map<number, Geometry>()

// Bays draw the parkedBody profile from the shared plan, nose toward -V.
// Compact sedans, hatchbacks and tall wagons have different greenhouses.
export function parkedCar(model: number, detail: Detail) {
  const key = 10 * detail + model
  const old = silhouettes.get(key)
  if (old) return old
  const g = new Geometry()
  const f = new Frame(g)
  const tint = bodyPaint[model],
    wagon = model % 3 === 0,
    hatch = model % 3 === 2
  const height = wagon ? 1.73 : 1.43,
    belt = wagon ? 1.03 : 0.89
  const nose = -2.25,
    tail = hatch ? 1.99 : 2.25
  if (!detail) {
    f.box(0, 0.16, 0, 1.94, belt - 0.16, tail - nose, tint, plaster)
    f.box(0, belt, wagon ? 0.35 : 0.13, 1.63, height - belt, wagon ? 3.1 : 2.4, glass, mirror)
    silhouettes.set(key, g)
    return g
  }
  const roofFront = wagon ? -0.77 : -0.49,
    roofRear = wagon ? 1.86 : hatch ? 1.56 : 0.88
  const rear = wagon ? 2.14 : hatch ? 1.89 : 1.65
  const pillar = wagon ? 0.8 : 0.71
  const low = wagon ? 0.38 : 0.35
  const outline = [
    [nose, 0.83, belt - 0.19],
    [-1.85, 0.96, belt - 0.097],
    [-1.29, 0.97, belt],
    [rear, 0.96, belt],
    [tail, 0.86, belt - 0.077],
  ]
  for (let i = 1; i < outline.length; i++) {
    const [z, w, h] = outline[i - 1],
      [end, b, t] = outline[i]
    f.face(
      [
        [-w, h, z],
        [w, h, z],
        [b, t, end],
        [-b, t, end],
      ],
      [0, 1, (h - t) / (end - z)],
      tint,
    )
    for (const s of [-1, 1]) {
      f.face(
        [
          [s * w, h, z],
          [s * b, t, end],
          [s * b, 0.26, end],
          [s * w, 0.26, z],
        ],
        [s, 0.07, (w - b) / (end - z)],
        tint,
      )
    }
  }
  f.face(
    [
      [-pillar, height, roofFront],
      [pillar, height, roofFront],
      [pillar, height, roofRear],
      [-pillar, height, roofRear],
    ],
    [0, 1, 0],
    tint,
  )
  f.face(
    [
      [-0.9, belt, -1.29],
      [0.9, belt, -1.29],
      [pillar, height, roofFront],
      [-pillar, height, roofFront],
    ],
    [0, 0.82, -1],
    glass,
    mirror,
  )
  f.face(
    [
      [-pillar, height, roofRear],
      [pillar, height, roofRear],
      [0.9, belt, rear],
      [-0.9, belt, rear],
    ],
    [0, wagon ? 0.21 : 1, 1],
    glass,
    mirror,
  )
  for (const s of [-1, 1]) {
    f.face(
      [
        [0.9 * s, belt, -1.29],
        [0.9 * s, belt, rear],
        [pillar * s, height, roofRear],
        [pillar * s, height, roofFront],
      ],
      [s, 0.31, 0],
      glass,
      mirror,
    )
    if (detail === 2) {
      for (const [z, t] of [
        [-1.29, roofFront],
        [0.37, 0.3],
        [rear, roofRear],
      ]) {
        f.face(
          [
            [s * 0.91, belt, z - 0.044],
            [s * 0.91, belt, z + 0.044],
            [s * (pillar + 0.013), height, t + 0.047],
            [s * (pillar + 0.013), height, t - 0.047],
          ],
          [s, 0.24, 0],
          z === 0.37 ? tyre : tint,
        )
      }
      f.face(
        [
          [0.974 * s, 0.3, 0.36],
          [0.974 * s, 0.3, 0.39],
          [0.974 * s, belt, 0.39],
          [0.974 * s, belt, 0.36],
        ],
        [s, 0, 0],
        tyre,
      )
      f.box(0.929 * s, belt - 0.027, -0.91, 0.13, 0.124, 0.267, tint, metal)
      for (const z of [0.19, 1.17]) f.box(0.967 * s, belt - 0.14, z, 0.035, 0.049, 0.24, trim, metal)
      f.face(
        [
          [0.974 * s, 0.22, -1.22],
          [0.974 * s, 0.22, 1.28],
          [0.974 * s, 0.305, 1.28],
          [0.974 * s, 0.305, -1.22],
        ],
        [s, 0, 0],
        tyre,
      )
    }

    const [z, width, h] = s > 0 ? outline.at(-1)! : outline[0]
    const end = new Frame(g, s > 0 ? 2 : 0)
    end.panel(0, 0.26, -Math.abs(z), 2 * width, h - 0.26, tint)
    end.panel(0, 0.205, -Math.abs(z) - 0.011, 1.61, 0.14, tyre)
    end.panel(0, 0.36, -Math.abs(z) - 0.018, s > 0 ? 0.5 : 0.76, s > 0 ? 0.14 : 0.23, tyre)
    for (const q of [-1, 1])
      end.panel(q * 0.58, h - 0.195, -Math.abs(z) - 0.024, 0.43, 0.148, s > 0 ? 0xe22935 : bright)
    if (detail === 2) {
      end.panel(0, 0.35, -Math.abs(z) - 0.028, 0.46, 0.125, 0xf7f6e6)
      for (const q of [-1, 1]) {
        end.panel(0.77 * q, h - 0.2, -Math.abs(z) - 0.034, 0.075, 0.146, 0xffb424)
        end.panel(0.52 * q, h - 0.15, -Math.abs(z) - 0.034, 0.28, 0.044, s > 0 ? 0x781a27 : 0xe8e8d3)
      }
      end.panel(0, 0.62, -Math.abs(z) - 0.032, 0.164, 0.054, trim, metal)
      for (let i = -2; i <= 2; i++) end.panel(i * 0.067, 0.38, -Math.abs(z) - 0.04, 0.03, 0.056, tyre)
    }
    for (const z of [-1.47, wagon ? 1.51 : 1.34]) {
      const n = detail === 2 ? 10 : 6
      const at = (i: number, r: number, edge: number): XYZ => [
        s * edge,
        low + r * Math.cos((i * TAU) / n),
        z + r * Math.sin((i * TAU) / n),
      ]
      const hub = f.g.point(...at(0, 0, 0.993), trim, s, 0, 0, metal)
      for (let i = 0; i < n; i++) {
        if (detail === 2) {
          f.face(
            [
              at(i, low, 0.975),
              at(i + 1, low, 0.975),
              at(i + 1, low * 0.66, 0.988),
              at(i, low * 0.66, 0.988),
            ],
            [s, 0, 0],
            tyre,
          )
          f.face(
            [at(i, low, 0.975), at(i + 1, low, 0.975), at(i + 1, low, 0.7), at(i, low, 0.7)],
            [0, Math.cos(((i + 0.5) * TAU) / n), Math.sin(((i + 0.5) * TAU) / n)],
            tyre,
          )
        }
        const colour = detail === 2 ? (i % 2 ? 0x435061 : trim) : tyre
        const radius = detail === 2 ? low * 0.66 : low
        const a = g.point(...at(i, radius, 0.988), colour, s, 0, 0, metal)
        const b = g.point(...at(i + 1, radius, 0.988), colour, s, 0, 0, metal)
        g.indices.push(hub, a, b)
      }
    }
  }
  if (detail === 2) {
    f.box(0, 0.183, 0, 1.71, 0.094, 3.96, tyre)
    if (wagon) for (const s of [-1, 1]) f.box(s * 0.69, height - 0.052, 0.55, 0.06, 0.052, 2.3, tyre, metal)
  }
  silhouettes.set(key, g)
  return g
}
