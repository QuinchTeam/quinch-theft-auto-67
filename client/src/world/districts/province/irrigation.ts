import type { sluices } from "../../../../../shared/province/utilities.js"
import { concrete, Frame, metal } from "../../../rendering/frame.js"
import type { Detail } from "../../../rendering/lod.js"
import { brass, column, iron, ring } from "../../props/fixtures.js"

// The long axis follows the furrow. The lip sits above its waterline
// and the steel slide stops short of the bed to let water through.
export function sluice(f: Frame, gate: (typeof sluices)[number], detail: Detail) {
  for (const side of [-1, 1]) {
    const z = 0.74 * side
    f.box(0, -0.46, z, gate.width, 0.64, 0.23, 0x918a70, concrete)
    f.box(0, 0.145, z, gate.width, 0.045, 0.241, 0xb5ad8c, concrete)
    f.box(0, 0.16, z, 0.16, 0.71, 0.13, iron, metal)
    if (detail === 2) {
      f.box(0, -0.073, z, gate.width, 0.127, 0.237, 0x58643b, concrete)
      for (const x of [-1.47, 1.47]) f.box(x, -0.12, z, 0.032, 0.32, 0.247, 0x645f50, concrete)
      for (let n = 0; n < 6; n++)
        f.box(0, 0.27 + 0.088 * n, z - side * 0.071, n % 2 ? 0.098 : 0.044, 0.029, 0.02, 0xf9df97)
    }
  }
  f.box(0, -0.14, 0, 0.107, 0.58, 1.36, 0x45827d, metal)
  f.box(0, 0.82, 0, 0.21, 0.12, 1.77, iron, metal)
  column(f, 0, 0.39, 0, 0.75, 0.036, brass, metal)
  if (detail < 2) return
  for (const x of [-0.065, 0.065]) {
    for (let i = -2; i <= 2; i++) f.box(x, -0.08, 0.27 * i, 0.038, 0.498, 0.04, 0x244e47, metal)
    f.box(x, 0.34, 0, 0.077, 0.075, 1.31, iron, metal)
  }
  ring(f, 0, 1.11, 0, 0.234, 0.024, 0xaa3723, false, 12)
  for (let n = 0; n < 3; n++) {
    const a = (n * 2 * Math.PI) / 3
    f.beam([0, 1.11, 0], [0.234 * Math.sin(a), 1.11, 0.234 * Math.cos(a)], 0.018, 0x943523)
  }
  column(f, 0, 0.915, 0, 0.075, 0.09, 0x787972, metal)
}
