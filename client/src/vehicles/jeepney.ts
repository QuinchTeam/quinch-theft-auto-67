import { randomSequence, elevation } from "../../../shared/terrain.js"
import { parking, type Rectangle, worldPoint } from "../../../shared/village.js"
import { Frame, glass, light, plaster } from "../rendering/frame.js"
import { Geometry } from "../rendering/geometry.js"
import { charcoal, ivory, pick } from "../world/props/household.js"
import { sign } from "../world/props/signs/panel.js"

const chrome = 0xc1cdcf,
  gold = 0xffb631

function wheels(f: Frame, x: number, s: number, color: number) {
  const z = s * 0.928
  const rim = (r: number, a: number, b: number, c: number) => {
    f.g.tube([x, 0.436, z + a * s], [x, 0.436, z + b * s], r, r, c, 14)
    f.g.tube([x, 0.436, z + b * s], [x, 0.436, z + (b + 0.006) * s], r, 0.002, c, 14)
  }
  rim(0.443, -0.198, 0.167, 0x23252a)
  rim(0.301, 0.155, 0.179, chrome)
  rim(0.238, 0.176, 0.188, color)
  rim(0.128, 0.182, 0.215, chrome)
  f.box(x, 0.919, z, 1.261, 0.117, 0.461, color, plaster)
  for (const k of [-1, 1]) {
    f.beam([x + k * 0.573, 0.976, z + s * 0.223], [x + k * 0.724, 0.611, z + s * 0.223], 0.061, chrome)
    f.box(x + k * 0.621, 0.176, z, 0.093, 0.443, 0.311, charcoal, plaster)
  }
}

function build(seed: number) {
  const r = randomSequence(seed * 2011)
  const paint = pick([0x166eaa, 0xc62f24, 0x198165, 0x8f4688, 0xe55226], r)
  const accent = pick([0xfcbd2a, 0xf58b2d, 0x4dc8c4, ivory], r)
  const g = new Geometry(),
    f = new Frame(g)
  f.box(0.11, 0.362, 0, 5.643, 0.279, 1.45, charcoal, plaster)
  f.box(0.839, 0.578, 0, 4.267, 0.267, 1.978, chrome, plaster)
  f.box(-2.082, 0.629, 0, 1.942, 0.721, 1.517, paint, plaster)
  f.box(-2.067, 1.327, 0, 2.067, 0.102, 1.64, chrome, plaster)
  f.box(0.853, 2.274, 0, 4.939, 0.164, 2.215, paint, plaster)
  f.box(0.872, 2.426, 0, 4.782, 0.083, 2.093, accent, plaster)
  f.box(0.867, 2.24, 0, 4.943, 0.043, 2.273, chrome, plaster)
  // Parallel benches and the open rear entry sit behind the cab.
  for (const s of [-1, 1]) {
    const side = new Frame(g, s < 0 ? 0 : 2, 1.046)
    for (const x of [-2.116, 2.122]) wheels(f, x, s, paint)
    f.box(1.446, 0.786, s * 0.731, 3.16, 0.169, 0.47, 0x6a392c)
    f.box(1.446, 0.932, s * 0.912, 3.16, 0.46, 0.138, 0x884431)
    f.box(-0.796, 0.834, s * 0.48, 0.569, 0.17, 0.674, 0x643331)
    f.box(-0.492, 0.953, s * 0.48, 0.156, 0.695, 0.662, 0x793b2a)
    f.box(1.329, 0.935, s * 0.992, 3.696, 0.536, 0.108, paint, plaster)
    f.box(1.31, 1.447, s * 0.993, 3.753, 0.089, 0.13, chrome, plaster)
    f.box(-0.863, 0.416, s * 0.993, 1.161, 0.111, 0.389, chrome, plaster)
    for (const x of [-1.345, -0.341, 0.807, 1.944, 3.082]) {
      f.box(x, 0.866, s * 0.979, 0.085, 1.451, 0.103, chrome, plaster)
      f.box(x, 2.491, s * 0.936, 0.052, 0.212, 0.052, charcoal, plaster)
    }
    for (const y of [1.698, 1.858]) f.beam([-0.322, y, s * 0.973], [3.101, y, s * 0.973], 0.025, chrome)
    f.beam([-1.415, 2.686, s * 0.94], [3.147, 2.686, s * 0.94], 0.032, chrome)
    f.beam([-1.267, 1.553, s * 0.974], [-1.455, 1.859, s * 1.273], 0.033, chrome)
    f.box(-1.433, 1.813, s * 1.297, 0.104, 0.32, 0.149, chrome, plaster)
    f.box(-2.005, 0.957, s * 0.807, 1.607, 0.061, 0.113, accent, plaster)
    for (let i = 0; i < 6; i++)
      f.box(-2.72 + i * 0.141, 1.102, s * 0.764, 0.034, 0.154, 0.035, chrome, plaster)
    sign(side, 16, -s * 1.261, 1.022, -0.026, 2.238, 0.386)
    for (const x of [0.184, 2.65]) {
      const u = -s * x
      side.face(
        [
          [u - 0.214, 1.198, -0.034],
          [u, 1.417, -0.034],
          [u + 0.219, 1.198, -0.034],
          [u, 1.011, -0.034],
        ],
        [0, 0, -1],
        accent,
      )
    }
    f.box(3.116, 0.682, s * 0.758, 0.121, 1.608, 0.487, paint, plaster)
    for (let i = 0; i < 3; i++)
      f.oval([3.208, 0.87 + i * 0.229, s * 0.817], [0.044, 0.074, 0.082], i === 2 ? gold : 0xf13b26, 8, light)
    f.beam([3.246, 0.481, s * 0.491], [3.246, 2.25, s * 0.491], 0.041, chrome)
  }
  f.box(3.089, 0.299, 0, 0.484, 0.119, 1.335, chrome, plaster)
  f.box(3.134, 0.534, 0, 0.367, 0.105, 1.491, paint, plaster)
  for (let i = 0; i < 6; i++)
    f.beam([-1.28 + i * 0.845, 2.533, -0.948], [-1.28 + i * 0.845, 2.533, 0.948], 0.026, chrome)
  const front = new Frame(g, 3, 3.062)
  front.panel(0, 0.658, -0.036, 1.015, 0.663, charcoal)
  for (let i = -4; i <= 4; i++) front.box(i * 0.105, 0.644, -0.068, 0.046, 0.714, 0.079, chrome, plaster)
  front.box(0, 0.47, -0.121, 2.231, 0.179, 0.276, chrome, plaster)
  front.box(0, 0.421, -0.273, 0.542, 0.199, 0.064, gold, plaster)
  for (let i = 0; i < 6; i++) front.panel((i - 2.5) * 0.073, 0.456, -0.312, 0.045, 0.106, charcoal)
  for (const s of [-1, 1]) {
    front.box(s * 0.774, 0.771, 0.033, 0.527, 0.493, 0.249, paint, plaster)
    front.oval([s * 0.759, 1.012, -0.127], [0.203, 0.201, 0.088], chrome, 10)
    front.oval([s * 0.759, 1.012, -0.182], [0.14, 0.14, 0.069], 0xffebac, 10, light)
    front.box(s * 0.452, 1.416, 1.632, 0.87, 0.754, 0.102, 0x30617b, glass)
    front.box(s * 0.926, 1.348, 1.62, 0.109, 0.931, 0.149, paint, plaster)
    front.beam([s * 0.261, 1.491, 1.564], [s * 0.73, 1.73, 1.564], 0.022, charcoal)
    for (let i = 0; i < 3; i++)
      front.oval(
        [s * (0.62 + i * 0.153), 2.54, 1.483],
        [0.059, 0.085, 0.079],
        i === 1 ? 0xe9492d : gold,
        7,
        light,
      )
    front.beam([s * 0.613, 1.474, 0.16], [s * 0.613, 1.474, 1.35], 0.029, chrome)
    for (const a of [0.184, 1.274]) front.box(s * 0.612, 1.402, a, 0.068, 0.195, 0.067, chrome, plaster)
  }
  front.box(0, 1.379, 1.617, 0.077, 0.887, 0.162, chrome, plaster)
  front.box(0, 2.19, 1.521, 1.397, 0.467, 0.139, paint, plaster)
  sign(front, 16, 0, 2.215, 1.44, 1.294, 0.393)
  return g
}

function roadGrade(b: Rectangle) {
  const a = worldPoint(b, -2.116, 0),
    c = worldPoint(b, 2.116, 0)
  return (elevation(c.x, c.z) - elevation(a.x, a.z)) / 4.232
}

export function addJeepney(g: Geometry, road: number) {
  const b = parking.find((p) => p.road === road)
  if (!b) return
  const body = build(road),
    grade = roadGrade(b)
  for (let i = 0; i < body.positions.length; i += 3) body.positions[i + 1] += grade * body.positions[i]
  g.append(body, b.x, elevation(b.x, b.z), b.z, Math.atan2(b.sin, b.cos))
}
