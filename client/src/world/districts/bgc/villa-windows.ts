import type { Block } from "../../../../../shared/bgc/villas.js"
import { Frame } from "../../../rendering/frame.js"
import { finish } from "../metro/material.js"
import { glazing, grid, patterns } from "../metro/fenestration.js"
import type { Studio } from "./estate-style.js"

// Glazing sits behind the owner-coloured fins. The shader traces rooms and
// curtains inside exactly these openings, including on the quieter returns.
export function wing(s: Studio, a: Block, index: number) {
  const { b, paint, wood, stone, d, trim, glass, g } = s
  const { design, seed } = b.p
  const hearth = index === 0 && design === "Limestone"
  const service = a === b.utility,
    ground = index < 0
  const material = hearth ? finish.stone : service ? finish.boards : finish.stucco
  const body = hearth ? stone : service ? wood : paint
  s.block(ground ? { ...a, y: 0.193, h: a.h - 0.193 } : a, body, material)
  for (let side = 0; side < 4; side++) {
    const end = side % 2 === 1
    const axis = end ? a.z : a.x
    const length = end ? a.d : a.w
    const facing = side === 0 ? -a.z : side === 1 ? a.x : side === 2 ? a.z : -a.x
    const offset = facing + (end ? a.w : a.d) / 2
    const center = side > 1 ? -axis : axis
    const order = (seed + side * 3 + index * 7) & 15
    const inner = end && (side === 1 ? 1 : -1) * b.side * (service ? 1 : -1) < 0
    if (ground && inner) continue
    if (
      !ground &&
      end &&
      b.roof.some(
        (o) =>
          o !== a &&
          Math.abs(o.y - a.y) < 0.1 &&
          Math.abs((side === 1 ? o.x : -o.x) - o.w / 2 - offset) < 0.12,
      )
    )
      continue
    const f = new Frame(g, side, offset + 0.032)
    if (hearth && (end || side === 2)) {
      if (d)
        for (const sign of [-1, 1])
          f.box(center + sign * length * 0.42, a.y, -0.049, 0.112, a.h, 0.18, trim, finish.frame)
      continue
    }
    const slit = end || service || a.h < 2 || (side === 2 && order % 4 === 0)
    const shutter =
      !slit && length > 5 && order % 3 !== 1 ? Math.min(2.64, length * (0.1 + order * 0.009)) : 0
    const strip = order % 2 === 0 ? -1 : 1
    const width = length - (slit ? 0.92 : 0.52) - shutter
    const y = a.y + (slit ? a.h * 0.27 : ground ? 0.34 : 0.16)
    const height = slit ? a.h * 0.57 : a.h - (ground ? 0.69 : 0.43)
    const u = center - shutter * 0.5 * strip
    if (width < 1.02) continue
    const skin = slit
      ? patterns.ribbon
      : design === "Limestone" || design === "Atrium"
        ? patterns.bronze
        : patterns.crystal
    glazing(f, u, y, width, height, glass, skin)
    if (!d) continue
    const depth = slit ? 0.21 : design === "Gallery" ? 0.72 : 0.42
    const bottom = y - 0.087,
      top = y + height
    f.box(u, bottom, -depth * 0.36, width + 0.32, 0.111, depth + 0.1, stone, finish.stone)
    f.box(u, top - 0.012, -depth * 0.44, width + 0.38, 0.138, depth + 0.18, paint, finish.stucco)
    if (shutter)
      f.box(
        center + strip * (length - shutter) * 0.5,
        a.y,
        -0.018,
        shutter - 0.07,
        a.h,
        0.142,
        wood,
        finish.boards,
      )
    if (d < 2) continue
    for (const start of [-1, 1]) {
      const x = u + start * width * 0.5
      f.box(x, y, -depth * 0.36, 0.128, height, depth, paint, finish.stucco)
      f.box(x - 0.082 * start, y, -0.058, 0.046, height, 0.1, trim, finish.frame)
    }
    const { across, pitch } = grid(skin, width, height)
    for (let k = 1; k < across; k++) {
      const x = u - width * 0.5 + k * pitch
      const blade = skin === patterns.bronze || design === "Lanai" || (design === "Orchard" && side === 0)
      f.box(
        x,
        y,
        blade ? -0.16 : -0.074,
        blade ? 0.124 : 0.071,
        height,
        blade ? 0.4 : 0.163,
        blade ? wood : trim,
        blade ? finish.boards : finish.frame,
      )
    }
    if (!slit) {
      f.box(u, y + height * 0.776, -0.048, width, 0.056, 0.086, trim, finish.frame)
      f.box(u, top - 0.077, -depth * 0.68, width, 0.04, 0.053, 0xffd29b, finish.neon)
    }
    if (shutter) {
      const n = Math.ceil(shutter / 0.245)
      for (let i = 0; i < n; i++) {
        const x = center + strip * (length * 0.5 - ((i + 0.5) * shutter) / n)
        f.box(x, a.y, -0.123, 0.078, a.h, 0.18, order % 3 === 0 ? trim : wood, finish.boards)
      }
    }
    if (slit && end && a.h > 2.2) {
      for (let i = 0; i < 3; i++)
        f.box(u, top - 0.22 - i * 0.2, -0.26, width, 0.066, 0.42, wood, finish.boards)
    }
  }
}
