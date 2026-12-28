import { guardrails } from "../../../../../shared/baguio/wayside.js"
import { concrete, light, metal, type Frame } from "../../../rendering/frame.js"
import { at, iron } from "../../props/fixtures.js"
import type { Feature } from "../../sites.js"

const amber = 0xffbc22
function marker(f: Frame, x: number, y: number, side: number) {
  f.box(x, y + 0.81, 0, 0.079, 1.38, 0.085, 0x494946, metal)
  f.box(x, y + 1.62, 0, 0.08, 1.17, 1.08, iron, metal)
  for (const dir of [-1, 1]) {
    f.box(x + dir * 0.044, y + 1.66, 0, 0.014, 1.09, 1, amber, light)
    const u = x + dir * 0.06,
      v = y + 2.21
    for (const s of [-1, 1])
      f.face(
        [
          [u, v, side * 0.365],
          [u, v, side * 0.018],
          [u, v + s * 0.49, side * -0.399],
          [u, v + s * 0.49, side * -0.052],
        ],
        [dir, 0, 0],
        0x1b2023,
      )
  }
}

function post(f: Frame, x: number, y: number, side: number, cap: boolean, near: boolean) {
  f.box(x, y - 0.38, -0.075 * side, 0.17, 1.31, 0.14, 0x5d645f, metal)
  if (near) {
    f.box(x, y - 0.2, 0, 0.28, 0.28, 0.32, 0x968875, concrete)
    f.box(x, y + 0.675, 0.135 * side, 0.115, 0.107, 0.064, iron, metal)
  }
  if (cap || near) {
    f.box(x, y + 0.921, 0, 0.203, 0.115, 0.22, 0x222832)
    f.box(x, y + 0.95, 0, 0.212, 0.074, 0.23, amber, light)
  }
  if (cap) {
    f.box(x, y + 0.35, side * 0.075, 0.385, 0.58, 0.205, 0x292b29, metal)
    for (let i = 0; i < 3; i++) f.box(x, y + 0.38 + i * 0.19, side * 0.079, 0.392, 0.088, 0.211, amber)
  }
}

// The gap between each cold-rolled steel rail and the ground follows the
// same two measured end elevations as its collision plane.
export function waysideFeatures(): Feature[] {
  return guardrails.map((run, i) => {
    const center = run[Math.floor(run.length / 2)]
    const { x, y, z } = center
    return {
      name: "Mountain guardrail " + i,
      x,
      y,
      z,
      angle: 0,
      minDetail: 1,
      radius: Math.max(...run.map((r) => Math.hypot(x - r.x, z - r.z) + 4)),
      draw(g, detail) {
        if (!detail) return
        for (const r of run) {
          at(g, r.x - x, r.y - 0.94 - y, r.z - z, Math.atan2(r.sin, r.cos), (f) => {
            const near = detail === 2,
              w = r.width / 2,
              a = -w * r.slope
            post(f, -w, a, r.side, r.startCap, near)
            if (r.endCap) post(f, w, -a, r.side, true, near)
            if (r.arrow) marker(f, -w, a, r.side)
            const profile = near
              ? [
                  [0.47, 0.034],
                  [0.56, 0.137],
                  [0.69, 0.065],
                  [0.81, 0.145],
                  [0.9, 0.031],
                ]
              : [
                  [0.47, 0.097],
                  [0.9, 0.097],
                ]
            const colors = [0x596663, 0xc7cac1, 0x818984, 0xdadad0]
            for (let j = 1; j < profile.length; j++) {
              const [l, v] = profile[j - 1],
                [h, u] = profile[j]
              const start = -w - 0.031,
                end = w + 0.031
              f.face(
                [
                  [start, l + a, v * r.side],
                  [end, l - a, v * r.side],
                  [end, h - a, u * r.side],
                  [start, h + a, u * r.side],
                ],
                [0, (v - u) / (h - l), r.side],
                near ? colors[j - 1] : 0xa6aca7,
                metal,
              )
            }
          })
        }
      },
    }
  })
}
