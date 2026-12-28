import { TAU, type XYZ } from "../../../rendering/geometry.js"
import { finish } from "../metro/material.js"
import type { Studio } from "./estate-style.js"

// The same circle cuts the bed and feeds the animated water surface. Only
// dry coping and mosaic walls belong to the static garden mesh.
function plunge(s: Studio) {
  const pool = s.b.p.pool
  if (!pool) return
  const { u, v, rx: r } = pool
  const { f, d } = s
  const sections = [18, 34, 64][d]
  function point(a: number, radius: number, y: number): XYZ {
    return [u + Math.sin(a) * radius, y, v + Math.cos(a) * radius]
  }
  for (let i = 0; i < sections; i++) {
    const a = (i * TAU) / sections,
      b = ((i + 1) * TAU) / sections
    const nx = Math.sin((a + b) / 2),
      nz = Math.cos((a + b) / 2)
    function rim(r1: number, h1: number, r2: number, h2: number, tint: number, material: number) {
      const normal: XYZ = h1 === h2 ? [0, 1, 0] : [nx * Math.sign(h2 - h1), 0, nz * Math.sign(h2 - h1)]
      f.face([point(a, r1, h1), point(b, r1, h1), point(b, r2, h2), point(a, r2, h2)], normal, tint, material)
    }
    rim(r + 0.443, -0.49, r + 0.443, 0.259, i % 4 === 2 ? 0x4e937e : 0x307979, finish.tiles)
    rim(r + 0.469, 0.259, r + 0.469, 0.318, 0xd8cfb5, finish.stone)
    rim(r + 0.469, 0.318, r - 0.067, 0.318, i % 3 === 0 ? 0xe8d7ba : 0xede1cb, finish.stone)
    rim(r - 0.067, 0.318, r - 0.067, 0.027, 0x659da0, finish.tiles)
  }
  if (d === 2)
    for (const sign of [-1, 1]) {
      const x = u + 0.349 * sign
      const start: XYZ = [x, 0.27, v - r - 0.237],
        turn: XYZ = [x, 0.86, v - r - 0.237],
        end: XYZ = [x, 0.78, v - r + 0.346]
      for (const [a, b] of [
        [start, turn],
        [turn, end],
        [end, [x, -0.42, v - r + 0.346] as XYZ],
      ]) {
        s.g.tube(a, b, 0.044, 0.044, 0xe1d6c0, 7, finish.frame, finish.frame)
      }
    }
}

function parasol(s: Studio) {
  const { f, b, d, accent, trim } = s
  const { x, z, h } = b.parasol
  f.box(x, 0.056, z, 0.73, 0.14, 0.68, trim, finish.stone)
  f.box(x, 0.17, z, 0.096, h, 0.096, trim, finish.frame)
  const n = d ? 12 : 8
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n,
      next = (TAU * (i + 1)) / n
    const color = i % 2 ? accent : 0xfce9c4
    const edge = (a: number, y: number): XYZ => [x + Math.cos(a) * 2.23, y, z + Math.sin(a) * 2.23]
    f.face(
      [[x, h + 0.39, z], edge(a, h - 0.11), edge(next, h - 0.11)],
      [Math.cos(a) * 0.27, 1, Math.sin(a) * 0.27],
      color,
      finish.stucco,
    )
    if (d) {
      f.face(
        [edge(a, h - 0.11), edge(next, h - 0.11), edge(next, h - 0.272), edge(a, h - 0.272)],
        [Math.cos(a), 0, Math.sin(a)],
        color,
        finish.stucco,
      )
      f.g.tube([x, h + 0.318, z], edge(a, h - 0.133), 0.024, 0.019, trim, 4, finish.frame, finish.frame)
    }
  }
  if (!d) return
  for (const seat of b.loungers) {
    f.box(seat.x, 0.19, seat.z, seat.w, 0.12, seat.d, s.wood, finish.boards)
    f.box(seat.x, 0.31, seat.z, seat.w - 0.062, 0.138, seat.d - 0.061, 0xf4e4c9, finish.stucco)
    const side = (r: number): XYZ => [seat.x + r * 0.41, 0.442, seat.z + 0.189]
    const high = (r: number): XYZ => [seat.x + r * 0.41, 0.805, seat.z + 1.05]
    f.face([side(-1), side(1), high(1), high(-1)], [0, 1, -0.43], accent, finish.stucco)
    for (const k of [-1, 1]) {
      f.box(seat.x, 0.025, seat.z + k * 0.81, 0.78, 0.173, 0.092, trim, finish.frame)
      f.g.tube(side(k), high(k), 0.044, 0.044, s.wood, 5, finish.boards, finish.boards)
    }
  }
}

export function sunTerrace(s: Studio) {
  plunge(s)
  parasol(s)
  if (!s.d) return
  const { f, b } = s
  const coping = b.p.pool
  // Overlaid teak planks follow the lawn side of the pool instead of
  // bridging its bed. Paving remains visible between the slats.
  const n = Math.floor(b.patio.w / 0.425)
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) * 0.5) * 0.425
    let rear = b.patio.z + b.patio.d / 2
    if (coping && Math.abs(x - coping.u) < coping.rx + 0.77) {
      const dx = Math.max(0, Math.abs(x - coping.u) - 0.21)
      rear = coping.v - Math.sqrt(Math.max(0, (coping.rx + 0.525) ** 2 - dx ** 2))
    }
    const l = rear - b.rear
    if (l > 0.1) f.box(x, -0.141, b.rear + l * 0.5, 0.404, 0.213, l, s.wood, finish.boards)
  }
}
