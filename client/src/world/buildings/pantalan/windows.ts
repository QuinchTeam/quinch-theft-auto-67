import type { Building } from "../../../../../shared/terrain.js"
import { concrete, woven, glass, light, metal, planks, sawali, type Frame } from "../../../rendering/frame.js"
import { patterns, roomWindow } from "../../../rendering/materials/fenestration.js"
import { cane, gold } from "../../palettes/pantalan.js"
import { hoop } from "../../props/crafts.js"
import { charcoal, ivory, timber } from "../../props/household.js"
import type { paintwork } from "./palette.js"

type Paint = ReturnType<typeof paintwork>

// Openings follow the use of the room. Workshops get air, looms get filtered
// light, and the fishing families reuse round salvaged glass on their end walls.
export function windowStyle(b: Building, paint: Paint, side: number, level: number) {
  if (side && !level && (b.household === "diver" || b.household === "tide" || b.household === "captain"))
    return "porthole"
  if (!level && side && (b.form === "shed" || paint.area === "kilns")) return "vent"
  if (paint.area === "cloth" || b.household === "loom" || b.household === "dye") return "cloth"
  if (b.form === "bamboo" || b.river) return "awning"
  if (b.form === "cottage" || paint.area === "tree" || paint.area === "nursery") return "shutters"
  if (b.form === "deco" || paint.area === "cinema") return "ribbon"
  if (level && paint.area === "hill") return "sun"
  if (b.form === "shed" || (paint.area === "yard" && side)) return "workshop"
  if (!level && side && paint.area === "storm") return "braced"
}

export function opening(
  f: Frame,
  style: NonNullable<ReturnType<typeof windowStyle>>,
  p: Paint,
  x: number,
  y: number,
  w: number,
  h: number,
  detail: boolean,
  unit: number,
  level: number,
) {
  const a = w / 2
  const b = h / 2
  if (style === "porthole") {
    const r = Math.min(a, b) * 0.73
    f.oval([x, y + b, -0.061], [r, r, 0.051], 0x31546a, 12, glass)
    hoop(f, x, y + b, -0.087, r, 0.072, cane, 12)
    if (detail) {
      for (let i = 0; i < 8; i++) {
        const theta = (i * Math.PI) / 4
        f.panel(x + Math.sin(theta) * r, y + b + Math.cos(theta) * r - 0.027, -0.163, 0.057, 0.054, charcoal)
      }
      f.panel(x, y + b - 0.036, -0.152, 2 * r, 0.072, p.wood)
    }
    return
  }
  if (style === "vent") {
    const tint = p.area === "kilns" ? 0x974526 : 0x706658
    f.panel(x, y + 0.056, -0.038, w, h * 0.81, tint, concrete)
    f.box(x, y, -0.07, w + 0.18, 0.13, 0.29, p.wood)
    const columns = Math.max(3, Math.round(w / 0.324))
    if (!detail) {
      f.panel(x, y + 0.16, -0.046, w - 0.14, h * 0.63, charcoal)
      return
    }
    for (let i = 0; i < columns; i++)
      for (let j = 0; j < 3; j++) {
        const u = x + ((i + 0.5) / columns - 0.5) * w,
          v = y + 0.11 + (j + 0.5) * h * 0.253
        const dx = (w / columns) * 0.414,
          dy = h * 0.108
        f.face(
          [
            [u - dx, v, -0.06],
            [u, v + dy, -0.06],
            [u + dx, v, -0.06],
            [u, v - dy, -0.06],
          ],
          [0, 0, -1],
          0x3d322b,
        )
        f.face(
          [
            [u - dx, v, -0.064],
            [u, v - dy, -0.064],
            [u + dx, v, -0.064],
            [u, v - dy * 0.68, -0.064],
          ],
          [0, 0, -1],
          cane,
        )
      }
    return
  }
  if (style === "ribbon") {
    roomWindow(f, x, y + 0.15, -0.052, w + 0.07, h * 0.74, 0x315e69, unit, level, patterns.ribbon)
    f.box(x, y + h * 0.8 + 0.16, -0.175, w + 0.287, 0.156, 0.475, ivory, concrete)
    if (detail) {
      f.box(x, y + 0.045, -0.129, w + 0.25, 0.136, 0.274, p.trim, concrete)
      for (const i of [-1, 0, 1]) f.panel(x + (i * w) / 4, y + 0.15, -0.089, 0.047, h * 0.74, ivory)
      f.panel(x, y + h * 0.58, -0.091, w, 0.055, ivory)
    }
    return
  }
  f.panel(x, y - 0.09, -0.038, w + 0.2, h + 0.18, p.wood)
  if (style === "braced") f.panel(x, y, -0.064, w, h, 0x263b3c, planks)
  else if (style === "workshop") roomWindow(f, x, y, -0.064, w, h, 0x396061, unit, level, patterns.mill)
  else roomWindow(f, x, y, -0.064, w, h, 0x263b3c, unit, level)
  if (!detail) return
  f.box(x, y - 0.14, -0.142, w + 0.26, 0.125, 0.33, p.wood)
  for (const s of [-1, 1]) f.box(x + s * (a + 0.036), y, -0.077, 0.074, h + 0.07, 0.17, p.wood)
  switch (style) {
    case "awning": {
      const low = y + h * 0.694,
        high = y + h + 0.065
      f.face(
        [
          [x - a, high, -0.145],
          [x + a, high, -0.145],
          [x + a, low, -0.735],
          [x - a, low, -0.735],
        ],
        [0, 0.59, low - high],
        cane,
        sawali,
      )
      for (const s of [-1, 1]) {
        const u = x + s * (a - 0.073)
        f.beam([u, y + 0.16, -0.138], [u, low, -0.735], 0.033, timber)
        f.beam([u, high, -0.145], [u, low, -0.735], 0.04, p.wood)
      }
      f.box(x, low - 0.047, -0.73, w + 0.09, 0.08, 0.09, p.wood)
      for (let i = 1; i < 7; i++) f.panel(x + w * (i / 7 - 0.5), y, -0.105, 0.04, h, cane)
      break
    }
    case "shutters": {
      for (const s of [-1, 1]) {
        const u = x + s * w * 0.423
        f.box(u, y, -0.171, w * 0.314, h, 0.087, p.trim, planks)
        for (let i = 0; i < 6; i++) f.panel(u, y + h * (0.08 + i * 0.156), -0.218, w * 0.237, 0.057, p.wood)
      }
      f.panel(x, y, -0.13, 0.058, h, ivory)
      f.panel(x, y + h * 0.52, -0.137, w * 0.556, 0.06, ivory)
      break
    }
    case "cloth": {
      const t = Math.abs(Math.round(x * 3 + y)) % 3
      const ink = [p.trim, 0x367695, 0x9d2e50][t]
      f.box(x, y + h - 0.032, -0.133, w + 0.31, 0.059, 0.077, cane)
      for (const s of [-1, 1]) {
        const u = x + s * w * 0.316,
          len = h * (s === 1 ? 0.7 : 0.9)
        f.panel(u, y + h - len, -0.16, w * 0.356, len, ink, woven)
        for (let i = 0; i < 3; i++)
          f.panel(u, y + h - len + 0.06 + i * 0.09, -0.171, w * 0.356, 0.043, i === 1 ? gold : ivory, woven)
        f.face(
          [
            [u - 0.129, y + h * 0.613, -0.174],
            [u, y + h * 0.766, -0.174],
            [u + 0.129, y + h * 0.613, -0.174],
            [u, y + h * 0.46, -0.174],
          ],
          [0, 0, -1],
          gold,
          woven,
        )
      }
      break
    }
    case "sun": {
      f.panel(x, y, -0.088, w, 0.12, ivory)
      const r = Math.min(a, b) * 0.6
      for (let i = 0; i <= 6; i++) {
        const angle = (Math.PI * i) / 6
        const dx = Math.cos(angle),
          dy = Math.sin(angle)
        const len = Math.min(a / (Math.abs(dx) || 1), h / (dy || 1))
        f.beam([x, y, -0.116], [x + len * dx, y + len * dy, -0.116], 0.035, ivory)
      }
      f.oval([x, y + 0.02, -0.139], [r, r, 0.061], gold, 10, light)
      break
    }
    case "workshop":
      for (const s of [-1, 1]) f.panel(x + (s * w) / 6, y, -0.076, 0.071, h, timber)
      f.panel(x, y + b, -0.081, w, 0.11, timber)
      f.panel(x, y + h * 0.714, -0.08, w, 0.066, timber)
      break
    case "braced":
      for (const s of [-1, 1]) {
        const u = x + s * w * 0.26
        f.panel(u, y, -0.101, w * 0.48, h, p.trim, metal)
        f.beam([u - 0.21 * w, y + 0.08, -0.13], [u + 0.21 * w, y + h - 0.08, -0.13], 0.058, cane)
      }
      break
  }
}

export function entrance(f: Frame, b: Building, p: Paint, detail: boolean) {
  const y = 0.15
  const sliding = b.form === "shed" || b.household === "joiner" || b.household === "repair"
  const split = b.form === "bamboo" || b.form === "cottage" || b.river
  if (!sliding && !split && b.form !== "deco") return false
  const w = sliding ? 1.972 : 1.53
  f.panel(0, y - 0.03, -0.062, w + 0.22, 2.91, p.wood)
  f.panel(
    0,
    y,
    -0.107,
    w,
    2.75,
    sliding ? p.trim : split ? cane : p.trim,
    sliding ? metal : split ? sawali : planks,
  )
  if (!detail) return true
  f.box(0, -0.14, -0.219, w + 0.29, 0.31, 0.503, sliding ? 0x8d8978 : p.wood, sliding ? concrete : planks)
  if (sliding) {
    f.box(0, y + 2.786, -0.163, w + 0.55, 0.095, 0.176, charcoal, metal)
    for (const i of [-1, 0, 1]) f.panel((i * w) / 2, y, -0.132, 0.07, 2.75, charcoal)
    for (const s of [-1, 1]) {
      const x = (s * w) / 4
      f.beam([0, y + 0.23, -0.156], [(s * w) / 2, y + 2.48, -0.156], 0.057, cane)
      f.box(x, y + 2.41, -0.126, w * 0.5, 0.094, 0.11, cane)
      f.box(x, y + 0.226, -0.126, w * 0.5, 0.094, 0.11, cane)
      f.box(s * 0.103, y + 1.25, -0.211, 0.041, 0.29, 0.15, charcoal)
    }
  } else if (split) {
    for (const i of [-1, 0, 1]) f.panel((i * w) / 2, y, -0.135, 0.085, 2.722, timber)
    for (const i of [0.112, 1.16, 2.631]) f.box(0, y + i, -0.137, w + 0.15, 0.116, 0.13, timber)
    f.panel(0, y + 1.293, -0.128, w - 0.164, 1.315, charcoal)
    for (let i = -3; i <= 3; i++) f.box(i * 0.182, y + 1.279, -0.146, 0.057, 1.355, 0.052, cane)
    f.box(0.48, y + 1.13, -0.227, 0.282, 0.058, 0.087, p.trim)
  } else {
    f.panel(0, y + 1.21, -0.135, 1.23, 1.32, 0x244c60, glass)
    for (let i = -1; i <= 1; i++) f.box(i * 0.26, y + 1.21, -0.172, 0.039, 1.32, 0.063, ivory)
    for (let i = 0; i < 3; i++) f.panel(0, y + 0.2 + i * 0.184, -0.139, 1.29, 0.09, ivory)
    f.box(0, y + 2.85, -0.217, w + 0.36, 0.153, 0.54, ivory, concrete)
    f.box(0.51, y + 0.854, -0.221, 0.067, 0.29, 0.14, gold)
  }
  return true
}
