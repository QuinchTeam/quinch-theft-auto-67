import type { WaterfrontSite } from "../../../../../shared/waterfront/sites.js"
import { Frame, glass, metal, planks, woven } from "../../../rendering/frame.js"
import type { XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { blue, gold, iron, ivory, navy, red, rod, rust, teal, text, wheel } from "./kit.js"

export function boat(f: Frame, s: WaterfrontSite, d: Detail) {
  const tug = s.x < 200,
    l = s.width / 2
  const coat = tug ? [0x614536, 0x5c6052, 0x656a72][s.variant % 3] : [teal, red, blue][s.variant % 3]
  const seam = tug ? rust : ivory
  const stations = [
    [-l, 0.53, 0.8],
    [-l * 0.71, 1.74, 0.46],
    [l * 0.57, 1.81, 0.49],
    [l * 0.86, 1.02, 0.89],
    [l, 0.065, 1.16],
  ]
  for (let i = 1; i < stations.length; i++) {
    const [x, r, h] = stations[i - 1],
      [v, w, k] = stations[i]
    for (const b of [-1, 1]) {
      const a: XYZ = [x, h, b * r],
        c: XYZ = [v, k, b * w]
      f.face(
        [a, c, [v, -0.64, b * w * 0.63], [x, -0.64, b * r * 0.63]],
        [0, -0.3, b],
        coat,
        tug ? metal : planks,
      )
      if (d) rod(f, a, c, 0.091, seam)
    }
    f.face(
      [
        [x, h, -r],
        [x, h, r],
        [v, k, w],
        [v, k, -w],
      ],
      [0, 1, 0],
      tug ? 0x725743 : 0xd4c5a2,
      planks,
    )
  }
  f.box(-l + 0.022, -0.67, 0, 0.076, 1.49, 1.04, coat)
  if (tug) {
    f.box(-2.18, 0.46, 0, 4.53, 1.31, 2.86, 0x9f8e68, planks)
    f.box(-2.18, 1.76, 0, 4.49, 0.981, 2.78, navy, glass)
    f.box(-2.18, 2.711, 0, 5.01, 0.216, 3.19, iron, metal)
    for (const z of [-0.9, 0.9]) {
      rod(f, [-4.72, 0.41, z], [-4.72, 3.47, z], 0.286, rust)
      rod(f, [-4.72, 3.2, z], [-4.72, 3.48, z], 0.304, iron)
    }
    if (!d) return
    for (const z of [-1.4, 1.4])
      for (let i = 0; i <= 4; i++) f.box(-4.38 + i * 1.1, 1.72, z, 0.097, 1.04, 0.097, ivory)
    for (let i = 0; i < 3; i++) {
      f.box(1.1 + i * 1.25, 0.651, -0.58, 1.2, 0.914, 1.04, rust, planks)
      rod(f, [1.1 + i * 1.25, 0.63, 0.87], [1.1 + i * 1.25, 1.83, 0.87], 0.52, iron, 9)
    }
    rod(f, [-2.97, 2.83, 0], [-2.97, 5.1, 0], 0.069, iron)
    rod(f, [-3.98, 4.61, 0], [-1.99, 4.61, 0], 0.071, ivory)
    for (const z of [-1.82, 1.82])
      for (let j = -2; j <= 2; j++) wheel(f, 1.73 * j, 0.33, z, 0.53, 0.176, 0x282a25)
  } else {
    const y = 2.51
    f.box(-0.37, y, 0, 6.32, 0.186, 3.27, coat, woven)
    f.box(-2.37, 1.01, 0, 1.53, 1.39, 2.91, 0x427585, glass)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) f.box(-0.38 + 2.98 * a, 0.47, 1.44 * b, 0.086, 2.09, 0.091, ivory)
    if (!d) return
    for (const u of [-1.22, 0.21, 1.57]) f.box(u, 0.61, 0, 0.51, 0.49, 2.41, ivory)
    for (const z of [-1.66, 1.66]) {
      f.box(-0.37, 2.45, z, 6.28, 0.129, 0.098, ivory)
      f.box(-0.37, 1.28, z, 6.35, 0.084, 0.086, coat)
      wheel(f, 1.85, 1.41, z, 0.334, 0.084, red, true)
    }
    f.box(0.12, 2.7, 0, 2.55, 0.167, 1.36, navy)
    f.box(-3.48, -0.24, 0, 0.84, 1.68, 1.16, iron)
    f.box(-3.48, 1.46, 0, 0.78, 0.178, 1.11, coat)
  }
}

export function davit(f: Frame, s: WaterfrontSite, d: Detail) {
  f.box(0, 0, 0, 2.56, 0.63, 2.58, iron, metal)
  rod(f, [0, 0.41, 0], [0, 5.76, 0], 0.86, 0xbe742e, d ? 10 : 6, metal)
  f.box(0, 5.46, 0, 2.18, 0.76, 2.17, rust, metal)
  f.box(4.08, 5.96, 0, 9.36, 0.66, 1.48, gold, metal)
  f.box(-0.91, 5.47, 0, 2.2, 1.89, 1.76, iron, metal)
  f.box(0, 6.57, 0, 0.53, 2.24, 0.89, iron)
  for (const a of [-1, 1]) {
    rod(f, [0, 8.64, a * 0.349], [8.63, 6.56, a * 0.447], 0.057, iron)
    rod(f, [8.42, 6.23, a * 0.21], [8.42, 1.02, a * 0.21], 0.036, iron)
  }
  if (!d) return
  wheel(new Frame(f.g, 1), 0, 1.11, -8.42, 0.37, 0.086, rust)
  for (const a of [-1, 1])
    for (let j = 0; j < 6; j++) f.box(0.94 + j * 1.33, 5.91, a * 0.76, 0.427, 0.71, 0.067, navy)
  f.box(-0.98, 5.71, -0.9, 1.98, 0.929, 0.15, navy)
  text(f, "M" + (1 + (s.variant % 5)), -0.98, 5.83, -0.981, 0.13)
  if (d === 2) for (let j = 0; j < 13; j++) f.box(0, 0.76 + j * 0.36, -0.93, 0.74, 0.069, 0.091, ivory)
}
