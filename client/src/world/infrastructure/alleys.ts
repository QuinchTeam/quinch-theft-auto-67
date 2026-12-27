import { roadside, type Road } from "../../../../shared/streets.js"
import { elevation, type Building } from "../../../../shared/terrain.js"
import { Frame, light, plaster } from "../../rendering/frame.js"
import { gold, lagoon, scarlet } from "../palettes/pantalan.js"
import { Geometry } from "../../rendering/geometry.js"
import { charcoal, ivory, timber } from "../props/household.js"
import { sign } from "../props/signs/panel.js"

function digit(f: Frame, n: number, x: number, y: number) {
  const segments = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"][
    n
  ]
  for (const s of segments) {
    const flat = "agd".includes(s)
    const u = flat ? 0 : "bc".includes(s) ? 0.064 : -0.064
    const v = flat ? "dga".indexOf(s) * 0.127 : "ce".includes(s) ? 0 : 0.126
    f.panel(x + u, y + v, -0.025, flat ? 0.145 : 0.037, flat ? 0.036 : 0.159, ivory)
  }
}

// Two teams share the laundry line outside the coach's house on Bola.
function jerseys(g: Geometry, road: Road) {
  const numbers = [
    [1, 3, 4, 6, 8],
    [2, 5, 7, 9, 12],
    [10, 11, 13, 21, 24],
    [14, 15, 23, 27, 32],
  ]
  for (const [i, team] of numbers.entries()) {
    const row = new Geometry(),
      f = new Frame(row)
    const color = i % 2 ? 0xb4372e : 0x1d4f91,
      trim = i % 2 ? gold : 0x47bca9
    const y = (x: number) => 4.182 + 0.115 * x * x
    for (const s of [-1, 1]) {
      f.box(s * 2.17, -0.471, 0, 0.071, 5.38, 0.084, timber)
      f.oval([s * 2.17, 4.917, 0], [0.092, 0.097, 0.092], gold, 6)
    }
    for (let j = -6; j < 6; j++) {
      const a = (j * 2.17) / 6,
        b = ((j + 1) * 2.17) / 6
      f.beam([a, y(a), 0], [b, y(b), 0], 0.019, charcoal)
    }
    for (const [j, n] of team.entries()) {
      const x = (j - 2) * 0.814,
        v = y(x) - 0.913
      f.panel(x, v, 0, 0.576, 0.716, color)
      for (const s of [-1, 1]) {
        f.panel(x + s * 0.183, v + 0.69, 0, 0.133, 0.224, color)
        f.panel(x + s * 0.239, v + 0.693, -0.006, 0.035, 0.226, trim)
        f.panel(x + s * 0.274, v, -0.008, 0.04, 0.71, trim)
        f.box(x + s * 0.194, v + 0.836, 0, 0.039, 0.139, 0.064, ivory)
      }
      f.panel(x, v + 0.047, -0.012, 0.538, 0.057, trim)
      for (const [k, d] of String(n).split("").entries())
        digit(f, Number(d), x + (n < 10 ? 0 : (k - 0.5) * 0.21), v + 0.252)
      f.panel(x, v + 0.02, 0.027, 0.555, 0.674, color)
      f.panel(x, v + 0.494, 0.034, 0.447, 0.081, trim)
      f.panel(x, v + 0.064, 0.032, 0.55, 0.072, ivory)
      f.face(
        [
          [x - 0.116, v + 0.344, 0.04],
          [x, v + 0.222, 0.04],
          [x + 0.116, v + 0.344, 0.04],
          [x, v + 0.471, 0.04],
        ],
        [0, 0, 1],
        ivory,
      )
    }
    const p = roadside(road, 6 + i * 6.5, 0)
    g.append(row, p.x, elevation(p.x, p.z), p.z, Math.atan2(-road.dx, road.dz))
  }
}

export function alley(g: Geometry, s: Road) {
  if (s.name === "Bola" && s.z === -845) jerseys(g, s)
}

// The painter behind the cinema displays the afternoon and evening posters at home.
function poster(f: Frame, x: number, late: boolean) {
  const color = late ? 0x222d55 : 0xdd8651
  f.box(x, 0.58, -0.498, 1.924, 2.589, 0.127, timber)
  f.panel(x, 0.649, -0.568, 1.789, 2.446, color, plaster)
  f.oval([x + 0.31, 2.385, -0.575], [0.417, 0.417, 0.063], late ? ivory : gold, 15, light)
  if (late) {
    for (const s of [-1, 1]) {
      f.panel(x + s * 0.595, 1.431, -0.646, 0.488, 0.71, 0x172637)
      for (const j of [0, 1, 2]) f.panel(x + s * 0.581, 1.576 + j * 0.224, -0.662, 0.226, 0.081, gold)
    }
    f.panel(x, 1.323, -0.645, 0.866, 0.624, scarlet)
    f.panel(x, 1.654, -0.654, 0.676, 0.238, charcoal)
    f.panel(x, 1.993, -0.651, 1.081, 0.081, ivory)
    for (const s of [-1, 1]) f.oval([x + s * 0.312, 1.476, -0.675], [0.085, 0.083, 0.023], ivory, 7, light)
  } else {
    f.face(
      [
        [x - 0.869, 1.472, -0.646],
        [x - 0.416, 2.539, -0.646],
        [x + 0.64, 1.473, -0.646],
      ],
      [0, 0, -1],
      lagoon,
    )
    f.face(
      [
        [x - 0.31, 1.472, -0.655],
        [x + 0.597, 2.08, -0.655],
        [x + 0.867, 1.472, -0.655],
      ],
      [0, 0, -1],
      0x235d67,
    )
    f.panel(x, 1.214, -0.658, 1.772, 0.31, 0x479ca5)
    f.face(
      [
        [x - 0.132, 1.299, -0.662],
        [x + 0.413, 1.321, -0.662],
        [x - 0.071, 1.478, -0.662],
      ],
      [0, 0, -1],
      ivory,
    )
  }
  sign(f, late ? 50 : 67, x, 0.68, -0.68, 1.782, 0.673)
}

export function streetBoard(f: Frame, b: Building, name: string) {
  if (name === "Bola" && b.household === "coach") sign(f, 65, 0, 3.11, -0.331, 3.44, 0.885)
  if (name === "Pasukan" && b.household === "scholar" && b.wing === 1)
    sign(f, 68, 0, 3.162, -0.315, 2.73, 0.78)
  if (name === "Takilya" && b.household === "signs") {
    sign(f, 66, 0, 3.17, -0.387, 3.13, 0.827)
    for (const s of [-1, 1]) poster(f, s * b.width * 0.3, s === -1)
    return true
  }
  return false
}
