import { ridgeFlights, ridgeStairs, skyBell } from "../../../../../shared/baguio/grade.js"
import { Frame, concrete, light, masonry, metal, wood } from "../../../rendering/frame.js"
import { beam, brass, bench, cream, iron, roof, signboard, site } from "../../props/fixtures.js"
import type { Detail } from "../../../rendering/lod.js"

// Seen from the lower street, the vertical faces form two continuous murals.
// Keep the horizontal stone clear so the edges read on the way back down.
function pigment(x: number, y: number, sunrise: boolean) {
  if (sunrise) {
    if (y < 11 + Math.abs(x - 3) * 0.65) return 0x204d58
    if (y < 23 - Math.abs(x + 11) * 0.71 || y < 26 - Math.abs(x - 13) * 0.92) return 0x406478
    if ((x + 1) ** 2 + (y - 29) ** 2 < 78) return 0xffec8a
    return y < 23 ? 0xffb236 : y < 29 ? 0xff914b : y < 36 ? 0xe85b57 : y < 42 ? 0xc95673 : 0x814580
  }
  const diamond = Math.abs(x) + Math.abs(y - 24) * 0.69
  if (diamond < 14) {
    if (y < 14 && Math.abs(x) < 1.4) return 0x753b36
    if (y < 35 && y >= 14 && Math.abs(x) < (36 - y) * 0.36 - ((35 - y) % 7) * 0.17) return 0x155853
    return diamond < 12 ? 0xffdd80 : 0xf37c48
  }
  return [0x164657, 0x246878, 0x45a299, 0xffe18a, 0xde4540, 0x963946][Math.floor((diamond - 14) / 2) % 6]
}
function stairs(f: Frame, detail: Detail, sunrise: boolean) {
  const { width: w, run, rise, count } = ridgeStairs
  const length = run * count,
    front = -length / 2,
    h = count * rise
  if (!detail) return
  for (let i = 0; i < count; i++) {
    const z = front + i * run,
      y = i * rise
    f.box(0, y - 0.57, z + run / 2, w, rise + 0.571, run, 0xc6b69c, concrete)
    const pixels = 32
    let from = 0
    while (from < pixels) {
      const color = pigment(from - 15.5, i, sunrise)
      let end = from + 1
      while (end < pixels && pigment(end - 15.5, i, sunrise) === color) end++
      f.panel(
        w * ((from + end) / (2 * pixels) - 0.5),
        y - 0.002,
        z - 0.012,
        (w * (end - from)) / pixels,
        rise + 0.004,
        color,
      )
      from = end
    }
    for (const x of [-w / 2, w / 2]) {
      f.box(x, y - 1.1, z + run / 2, 0.37, 1.56, run, 0x8b7660, masonry)
      f.box(x, y + 0.46, z + run / 2, 0.44, 0.1, run, cream, concrete)
      if (i % 3 === 0) f.box(x, y + 0.51, z, 0.098, 0.76, 0.098, iron, metal)
    }
  }
  for (const x of [-w / 2, w / 2]) {
    f.beam([x, 1.22, front], [x, h + 1.22, -front], 0.085, iron)
    for (const d of [0, 12, 24, 36, 48]) {
      const y = d * rise,
        z = front + run * d
      f.box(x, y - 0.6, z, 0.63, 2, 0.63, 0x873e3f)
      f.box(x, y + 1.4, z, 0.7, 0.15, 0.7, cream)
      f.oval([x, y + 1.74, z], [0.21, 0.24, 0.21], brass, 7)
    }
  }
}

function belfry(f: Frame, detail: Detail) {
  for (const x of [-4.5, 4.5]) {
    for (const z of [-3, 3]) {
      f.box(x, -0.43, z, 0.78, 1.2, 0.78, 0x855040, masonry)
      f.box(x, 0.77, z, 0.53, 6.6, 0.53, beam, wood)
      f.beam([x, 4.51, z], [x * 0.58, 6.8, z], 0.19, beam)
      f.beam([x, 4.51, z], [x, 6.8, z * 0.39], 0.19, beam)
      if (detail) f.oval([x, 4.5, z - 0.43], [0.33, 0.65, 0.33], 0xffbf60, 8, light)
    }
    if (detail) bench(new Frame(f.g, x > 0 ? 3 : 1), 0, 0, -4.48, beam, 4)
  }
  for (const z of [-3, 0, 3]) f.box(0, 6.5, z, 10.48, 0.66, 0.48, beam)
  roof(f, 0, 7.1, 0, 11.55, 9.25, 3.15, 0x2b6256)
  roof(f, 0, 10.2, 0, 4, 4, 2.05, 0x3b8473)
  f.box(0, 12.18, 0, 0.15, 2.4, 0.15, brass, metal)
  f.oval([0, 14.65, 0], [0.37, 0.37, 0.37], brass)
  if (!detail) return
  signboard(f, "Sky Bell", 0, 6.61, -3.49, 5.6, 1.63)
  f.g.loft(
    [
      [4.1, 1.22, 1.22],
      [4.3, 1.28, 1.28],
      [4.74, 0.97, 0.97],
      [5.95, 0.73, 0.73],
      [6.25, 0.35, 0.35],
      [6.68, 0.19, 0.19],
    ],
    brass,
    16,
    metal,
  )
  f.oval([0, 4.02, 0], [0.29, 0.32, 0.29], 0x904728, 10, metal)
}

export function ridgeFeatures() {
  return [
    ...ridgeFlights.map((p, i) => ({
      ...site(p, (f, detail) => stairs(f, detail, i === 1)),
      minDetail: 1 as const,
    })),
    site(skyBell, belfry),
  ]
}
