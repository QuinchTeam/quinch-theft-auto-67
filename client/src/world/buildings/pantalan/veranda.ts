import type { Household } from "../../../../../shared/households.js"
import { woven, light, metal, plaster, type Frame } from "../../../rendering/frame.js"
import { cane, gold, lagoon, scarlet } from "../../palettes/pantalan.js"
import { hoop, jar, spool, star } from "../../props/crafts.js"
import { chair, charcoal, ivory, timber } from "../../props/household.js"

function table(f: Frame, x: number, y: number, w: number) {
  f.box(x, y + 0.79, -0.61, w, 0.1, 0.7, timber)
  for (const i of [-1, 1]) f.box(x + i * (w / 2 - 0.119), y, -0.6, 0.12, 0.8, 0.49, timber)
}

function chess(f: Frame, x: number, y: number) {
  table(f, x, y, 0.88)
  chair(f, x - 0.82, y, -0.58, lagoon)
  chair(f, x + 0.82, y, -0.58, scarlet)
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const u = x + (i - 3.5) * 0.079,
        z = -0.61 + (j - 3.5) * 0.079
      f.box(u, y + 0.89, z, 0.079, 0.018, 0.079, (i + j) % 2 ? ivory : charcoal)
    }
  for (const [i, j, h] of [
    [0, 0, 0.119],
    [5, 1, 0.093],
    [2, 4, 0.144],
    [3, 4, 0.1],
    [5, 7, 0.145],
    [2, 6, 0.094],
    [1, 5, 0.113],
  ]) {
    const u = x + (i - 3.5) * 0.079,
      z = -0.61 + (j - 3.5) * 0.079
    const color = j < 5 ? 0xf5c47a : 0x77322b
    f.g.tube(f.at(u, y + 0.903, z), f.at(u, y + 0.903 + h, z), 0.036, 0.016, color, 7)
    f.oval([u, y + 0.91 + h, z], [0.028, 0.028, 0.028], color, 7)
  }
}

// These eight doors share one continuous gallery. Keep the outer two metres
// free so that the work on each threshold reads in sequence while running by.
export function doorstep(f: Frame, home: Household, y: number, tint: number) {
  f.box(0, y + 0.007, -0.549, 1.505, 0.027, 0.73, tint, woven)
  for (const i of [-1, 1]) f.box(i * 0.566, y + 0.034, -0.549, 0.105, 0.008, 0.73, cane, woven)
  switch (home) {
    case "choir": {
      star(f, -2.33, y + 2.38, -0.397, 0.72, gold)
      const x = 2.41
      f.box(x, y, -0.61, 0.41, 0.082, 0.42, charcoal)
      f.box(x, y, -0.61, 0.067, 1.28, 0.067, charcoal)
      f.box(x, y + 1.09, -0.61, 0.936, 0.62, 0.075, timber)
      for (const s of [-1, 1]) {
        const u = x + s * 0.216
        f.panel(u, y + 1.154, -0.658, 0.406, 0.502, ivory)
        for (let i = 0; i < 5; i++) f.panel(u, y + 1.268 + i * 0.061, -0.664, 0.362, 0.013, charcoal)
        for (let j = 0; j < 4; j++) {
          const a = u - 0.136 + j * 0.086,
            b = y + 1.237 + [0.066, 0.124, 0.184, 0.122][j]
          f.panel(a, b, -0.67, 0.043, 0.034, charcoal)
          f.panel(a + 0.015, b, -0.679, 0.012, 0.087, charcoal)
        }
      }
      break
    }
    case "tailor": {
      const x = -2.19,
        depth = f.at(x, 0, -0.61)[2]
      f.box(x, y, -0.62, 0.49, 0.094, 0.49, timber)
      f.box(x, y, -0.62, 0.075, 1.44, 0.075, timber)
      f.g.loft(
        [
          [y + 0.44, 0.546, 0.321, x, depth],
          [y + 1.14, 0.235, 0.167, x, depth],
          [y + 1.47, 0.329, 0.22, x, depth],
          [y + 1.648, 0.37, 0.155, x, depth],
          [y + 1.79, 0.108, 0.095, x, depth],
        ],
        0xb43a51,
        12,
        woven,
      )
      f.oval([x, y + 1.795, -0.61], [0.114, 0.063, 0.107], cane)
      f.oval([x, y + 1.15, -0.61], [0.271, 0.055, 0.193], gold)
      for (const s of [-1, 1])
        f.oval([x + s * 0.368, y + 1.57, -0.61], [0.166, 0.187, 0.195], scarlet, 8, woven)
      table(f, 2.44, y, 1.713)
      for (let j = 0; j < 4; j++)
        spool(f, 1.85 + j * 0.39, y + 0.89, -0.63, 0.177, [0xc93874, gold, lagoon, ivory][j])
      break
    }
    case "retiree":
      chess(f, 2.43, y)
      break
    case "cafe": {
      table(f, -2.43, y, 1.604)
      const z = -0.652
      for (const x of [-2.82, -2.036]) {
        f.oval([x, y + 0.9, z], [0.24, 0.038, 0.192], ivory, 9)
        f.g.tube(f.at(x, y + 0.91, z), f.at(x, y + 1.179, z), 0.113, 0.146, ivory, 10, plaster)
        f.oval([x, y + 1.177, z], [0.127, 0.009, 0.125], 0x462419, 10)
        hoop(f, x + 0.154, y + 1.055, z, 0.079, 0.021, ivory, 8)
      }
      chair(f, 2.78, y, -0.61, tint)
      chair(f, 1.99, y, -0.61, tint)
      break
    }
    case "captain": {
      const x = -2.34
      f.box(x, y + 1.09, -0.36, 1.47, 1.47, 0.175, timber)
      hoop(f, x, y + 1.823, -0.571, 0.555, 0.058, cane)
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4,
          dx = 0.79 * Math.cos(a),
          dy = 0.79 * Math.sin(a)
        f.beam([x - dx, y + 1.823 - dy, -0.581], [x + dx, y + 1.823 + dy, -0.581], 0.046, cane)
      }
      f.oval([x, y + 1.823, -0.59], [0.167, 0.175, 0.124], gold, 9, metal)
      f.box(2.54, y + 2.97, -0.422, 0.076, 0.09, 0.695, timber)
      f.beam([2.54, y + 3.04, -0.676], [2.54, y + 2.663, -0.676], 0.033, charcoal)
      f.g.tube(f.at(2.54, y + 2.27, -0.676), f.at(2.54, y + 2.71, -0.676), 0.316, 0.135, gold, 12, metal)
      f.oval([2.54, y + 2.241, -0.676], [0.082, 0.128, 0.082], gold, 7)
      break
    }
    case "glaze":
      jar(f, -2.698, y, -0.715, 1.399, 0x1e7771)
      jar(f, -1.877, y, -0.685, 0.963, 0x376296)
      table(f, 2.527, y, 2.16)
      for (const [i, tone] of [0x75a597, 0x325c7a, 0x3a8b7a, 0x4d5c7d].entries())
        jar(f, 1.764 + i * 0.528, y + 0.89, -0.594, 0.53 + i * 0.074, tone)
      break
    case "portrait": {
      const x = -2.48
      f.box(x, y + 0.902, -0.39, 1.711, 1.787, 0.163, gold)
      f.panel(x, y + 1.018, -0.488, 1.545, 1.563, 0x376568)
      f.oval([x, y + 1.358, -0.509], [0.663, 0.321, 0.059], 0x9c4736, 9)
      f.oval([x, y + 1.988, -0.535], [0.463, 0.49, 0.079], 0x45271b, 9)
      f.oval([x, y + 1.88, -0.591], [0.33, 0.374, 0.051], 0xdb9456, 9)
      for (const s of [-1, 1]) f.panel(x + 0.134 * s, y + 1.959, -0.653, 0.075, 0.043, charcoal)
      f.panel(x, y + 1.731, -0.654, 0.12, 0.023, 0x813221)
      f.oval([x, y + 1.385, -0.597], [0.081, 0.087, 0.02], gold, 7, light)
      break
    }
    case "class": {
      f.box(-1.169, y, -0.35, 0.247, 2.07, 0.088, cane)
      for (let i = 0; i < 18; i++)
        f.panel(-1.137, y + 0.14 + i * 0.104, -0.4, i % 5 ? 0.092 : 0.184, 0.026, i % 5 ? charcoal : scarlet)
      table(f, 2.397, y, 1.91)
      for (let i = 0; i < 10; i++) {
        const u = i < 6 ? 2.014 : 2.813
        f.box(
          u,
          y + 0.89 + (i % 6) * 0.074,
          -0.62,
          0.488,
          0.061,
          0.384,
          [tint, ivory, scarlet, cane][i % 4],
          plaster,
        )
      }
      break
    }
  }
}
