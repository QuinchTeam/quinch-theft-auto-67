import type { Shop } from "../../../../shared/moa/retail.js"
import { Frame, light, metal, wood } from "../../rendering/frame.js"
import type { Geometry, XYZ } from "../../rendering/geometry.js"
import { ends } from "../../../../shared/moa/galleries.js"
import { gold, ink, pearl, sign, type Detail } from "./kit.js"

// The art on each return faces the main east-west promenade. Build up
// the landscapes in shallow layers like a cut paper installation.
export function promenadeArt(g: Geometry, k: Shop, detail: Detail) {
  if (!k.floor || Math.abs(k.v) > 24 || ![178, -117, -21.6, 3.6, 82, 119].includes(k.u)) return
  const side = -Math.sign(k.v) * Math.sign(k.angle)
  const depth = k.w / 2
  const f = new Frame(g, side, depth)
  const bay = k.v > 0,
    w = k.d - 1.25
  const night = k.floor === 2,
    coast = k.floor === 3
  const [sky, haze, far, near, sea, crest] = night
    ? [0x242754, 0x605284, 0x3f3369, 0x191938, 0x1b3161, 0x55ead9]
    : coast
      ? [0x10888a, 0x9ae5d8, 0x488182, 0x155756, 0x137584, 0xffce84]
      : bay
        ? [0xe97b51, 0xffbb61, 0xb55361, 0x543466, 0x105169, 0x57bdba]
        : [0x407fb4, 0x9ce6dd, 0x427176, 0x174454, 0x236d6a, 0xa8cd57]
  f.box(0, 0.03, -0.09, w + 0.65, 7.38, 0.11, ink, metal)
  for (const s of ends) {
    f.box(s * (w / 2 + 0.13), 0.25, -0.162, 0.18, 6.99, 0.12, gold, wood)
    f.panel(0, s > 0 ? 6.96 : 0.46, -0.155, w, 0.08, pearl, light)
  }
  f.panel(0, 0.59, -0.151, w, 6.32, sky)
  f.panel(0, 2.13, -0.158, w, 2.65, haze)
  function shape(points: number[][], z: number, tint: number) {
    f.face(
      points.map(([x, y]) => [x * w, y, -z] as XYZ),
      [0, 0, -1],
      tint,
    )
  }
  const sun = (bay ? -1 : 1) * (night ? 0.28 : 0.185)
  for (let i = 0; i < 22; i++) {
    const r = night ? 0.82 : 1.41
    const ray = (j: number) => [
      sun + (r * Math.cos((j * Math.PI) / 11)) / w,
      4.45 + r * Math.sin((j * Math.PI) / 11),
    ]
    shape([[sun, 4.45], ray(i), ray(i + 1)], 0.165, night ? pearl : 0xfff3ab)
  }
  if (night)
    for (let i = 0; i < 24; i++) {
      const x = Math.sin(i * 1.27) * 0.47
      if (Math.abs(x) < 0.17) continue
      f.panel(x * w, 5.51 + 0.42 * Math.sin(i * 4.61), -0.173, 0.07, 0.068, pearl, light)
    }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 - 0.5,
      b = (i + 1) / 12 - 0.5
    const ridge = (x: number) => 3.15 + 0.32 * Math.sin(x * 21 + k.floor) + 0.34 * Math.cos(x * 18)
    shape(
      [
        [a, 2],
        [b, 2],
        [b, ridge(b)],
        [a, ridge(a)],
      ],
      0.171,
      far,
    )
  }
  if (coast) {
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 0.184,
        h = 3.82 + 1.17 * Math.cos(j * 1.5 + k.v)
      const cap = 0.042 + 0.037 * Math.sin(j * 2.5 + 1)
      shape(
        [
          [x - 0.11, 2.1],
          [x + 0.11, 2.1],
          [x + cap, h],
          [x - 0.038, h - 0.13],
        ],
        0.185 + j * 0.002,
        j % 2 ? far : near,
      )
      shape(
        [
          [x, 2.1],
          [x + 0.11, 2.1],
          [x + cap, h],
        ],
        0.193 + j * 0.002,
        0x277064,
      )
    }
  } else if (bay) {
    for (let i = 0; i < 27; i++) {
      const x = -0.48 + i * 0.036,
        top = 2.88 + (night ? 2.27 : 0.84) * Math.sin(i * 75) ** 2
      f.panel(x * w, 2.1, -0.184, w * 0.031, top - 2.1, near)
      if (detail === 2 && i % 4 === 0)
        f.panel(x * w, 2.37, -0.19, 0.05, top - 2.5, night ? crest : haze, light)
      if (night)
        for (let y = 2.7; y < top - 0.1; y += 0.39)
          f.panel(x * w, y, -0.191, w * 0.024, 0.068, i % 3 ? gold : crest, light)
    }
    if (!night)
      for (const i of [0, 1, 2, 3]) {
        f.panel((0.08 + i * 0.105) * w, 2.04, -0.196, 0.12, 1.17, ink)
        shape(
          [
            [0.08 + i * 0.105, 3.15],
            [0.089 + i * 0.105, 3.15],
            [0.11 + i * 0.105, 4.26],
          ],
          0.197,
          ink,
        )
      }
    if (!night) f.panel(0.23 * w, 2.83, -0.206, w * 0.42, 0.15, ink)
  } else if (night) {
    for (let i = 0; i < 23; i++) {
      const x = (i - 11) * 0.041,
        h = 3.06 + 0.93 * Math.sin(i * 3.72)
      const y = 0.88 + 0.52 * Math.sin(i * 2.57)
      shape(
        [
          [x - 0.052, h - y],
          [x + 0.052, h - y],
          [x, h],
        ],
        0.182 + 0.001 * i,
        near,
      )
      f.panel(x * w, 1.97, -0.185, 0.067, Math.max(0.5, h - 2.25), near)
    }
  } else {
    shape(
      [
        [-0.47, 2.1],
        [-0.105, 5.36],
        [-0.078, 5.36],
        [0.17, 2.1],
      ],
      0.185,
      near,
    )
    shape(
      [
        [-0.12, 4.13],
        [-0.105, 5.36],
        [-0.078, 5.36],
        [0.17, 2.1],
      ],
      0.19,
      0x31666e,
    )
    for (let i = 0; i < 6; i++)
      shape(
        [
          [-0.105, 5.36],
          [-0.094, 5.36],
          [-0.32 + i * 0.04, 3.33],
        ],
        0.198 + i * 0.001,
        far,
      )
  }
  f.panel(0, 0.59, -0.212, w, 1.92, sea)
  if (detail === 2)
    for (let i = 0; i < 39; i++) {
      const x = Math.sin(1.54 * i + k.floor) * 0.43
      f.panel(
        x * w,
        0.77 + (i % 11) * 0.15,
        -0.219,
        w * (0.032 + 0.023 * Math.sin(i * 34)),
        0.046,
        Math.abs(x - sun) < 0.1 ? pearl : crest,
      )
    }
  if (coast || (bay && !night)) {
    for (const x of [-0.37, -0.34, 0.23]) {
      shape(
        [
          [x, 1.4],
          [x + 0.061, 1.4],
          [x + 0.049, 2.54],
        ],
        0.225,
        pearl,
      )
      shape(
        [
          [x - 0.01, 1.32],
          [x + 0.077, 1.32],
          [x + 0.068, 1.22],
          [x, 1.22],
        ],
        0.225,
        near,
      )
    }
  }
  const text = coast
    ? bay
      ? "E L   N I D O"
      : "C O R O N"
    : night
      ? bay
        ? "M A K A T I"
        : "B A G U I O"
      : bay
        ? "M A N I L A   B A Y"
        : "B I C O L"
  sign(g, text, side * (depth + 0.19), 5.93, 0, 6.9, 0.74, (side * Math.PI) / 2, sky, pearl, "serif")
}
