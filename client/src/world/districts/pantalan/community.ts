import type { Material } from "@babylonjs/core/Materials/material.js"
import { villageEntry } from "../../../../../shared/geography.js"
import { elevation, randomSequence } from "../../../../../shared/terrain.js"
import { court } from "../../../../../shared/village.js"
import { Frame, concrete, fabric, plaster } from "../../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import { charcoal, ivory, pick } from "../../props/household.js"
import { sign } from "../../props/signs/panel.js"
import { vendor } from "../../props/street.js"

function basketball() {
  const g = new Geometry(),
    f = new Frame(g)
  const jade = 0x347f77,
    clay = 0xb05c3f,
    line = 0xf3dfb3
  f.box(0, -0.152, 0, 14, 0.18, 24, jade, concrete)
  function ring(x: number, z: number, r: number, half = 0) {
    const pos = (i: number, d: number): XYZ => {
      const t = (i * TAU) / 40
      return [x + d * Math.cos(t), 0.062, z + d * Math.sin(t) * (half || 1)]
    }
    for (let i = 0; i < (half ? 20 : 40); i++)
      f.face([pos(i, r), pos(i + 1, r), pos(i + 1, r + 0.083), pos(i, r + 0.083)], [0, 1, 0], line)
  }
  ring(0, 0, 1.63)
  f.box(0, 0.043, 0, 13.2, 0.014, 0.097, line, plaster)
  for (const s of [-1, 1]) {
    f.box(s * 6.53, 0.042, 0, 0.108, 0.013, 22.9, line, plaster)
    f.box(0, 0.042, s * 11.39, 13.17, 0.013, 0.105, line, plaster)
    f.box(0, 0.03, s * 9.162, 4.24, 0.01, 4.36, clay, concrete)
    for (const side of [-1, 1]) f.box(side * 2.16, 0.042, s * 9.16, 0.095, 0.013, 4.41, line, plaster)
    f.box(0, 0.042, s * 6.94, 4.39, 0.013, 0.092, line, plaster)
    ring(0, s * 6.94, 1.63, -s)
    ring(0, s * 10.44, 5.31, -s)
    const goal = new Frame(g, s === 1 ? 0 : 2, -11.144)
    goal.box(0, -0.41, 1.024, 0.191, 4.325, 0.238, charcoal, plaster)
    goal.beam([0, 2.197, 1.024], [0, 3.307, 0.125], 0.111, charcoal)
    goal.box(0, 2.92, 0, 1.918, 1.338, 0.093, ivory, concrete)
    goal.panel(0, 3.048, -0.063, 0.781, 0.673, clay)
    goal.panel(0, 3.155, -0.079, 0.6, 0.482, ivory)
    goal.box(0, 3.046, -0.155, 0.203, 0.083, 0.31, clay)
    const loop = (i: number, y: number, r: number): XYZ => [
      r * Math.cos((i * TAU) / 12),
      y,
      -0.438 + r * Math.sin((i * TAU) / 12),
    ]
    for (let i = 0; i < 12; i++) {
      goal.beam(loop(i, 3.069, 0.254), loop(i + 1, 3.069, 0.254), 0.026, 0xdd481f)
      goal.beam(loop(i, 3.04, 0.249), loop(i + 1, 2.662, 0.143), 0.009, ivory)
      goal.beam(loop(i, 3.04, 0.249), loop(i - 1, 2.662, 0.143), 0.009, ivory)
    }
    for (let j = -1; j <= 1; j++) {
      f.box(s * 7.47, 0.285, 4.3 * j, 0.762, 0.189, 3.89, 0xb8b496, concrete)
      for (const a of [-1, 1])
        f.box(s * 7.47, -0.39, 4.3 * j + a * 1.51, 0.68, 0.75, 0.191, 0x8e877b, concrete)
    }
  }
  const board = new Frame(g, 1, -7.86)
  for (const x of [-1.66, 1.66]) board.box(x, -0.24, 0, 0.139, 3.46, 0.139, charcoal)
  board.box(0, 1.646, 0, 3.948, 1.612, 0.128, ivory)
  sign(board, 19, 0, 1.71, -0.075, 3.813, 1.476)
  f.oval([3.51, 0.232, -3.15], [0.206, 0.206, 0.206], 0xc36228, 10)
  const random = randomSequence(688)
  g.append(vendor(random), -5.32, 0, -12.61, 0.26)
  return g
}

function welcome() {
  const g = new Geometry(),
    f = new Frame(g)
  const random = randomSequence(25)
  for (const s of [-1, 1]) {
    f.box(s * 3.95, -1, 0, 0.519, 6.61, 0.561, 0x2e756e, concrete)
    f.box(s * 3.95, -0.41, 0, 0.82, 1.39, 0.838, ivory, concrete)
    for (const h of [0.95, 4.05, 5.46]) f.box(s * 3.95, h, 0, 0.684, 0.187, 0.69, 0xf2ba4a)
  }
  f.box(0, 4.18, 0, 8.15, 1.446, 0.417, ivory, concrete)
  sign(new Frame(g, 2), 25, 0, 4.25, -0.229, 7.34, 1.3)
  sign(f, 25, 0, 4.25, -0.229, 7.34, 1.3)
  const pennant = (t: number, h = 0): XYZ => [-3.95 + 7.9 * t, 4.147 - 1.76 * t * (1 - t) - h, 0.04]
  for (let i = 0; i < 15; i++) {
    f.beam(pennant(i / 15), pennant((i + 1) / 15), 0.019, charcoal)
    f.face(
      [pennant(i / 15), pennant((i + 0.84) / 15), pennant((i + 0.42) / 15, 0.354)],
      [0, 0, 1],
      pick([0x27879e, 0xd53e31, ivory, 0xf4b13c], random),
      fabric,
    )
  }
  return g
}

export function community(material: Material) {
  const floor = basketball().mesh("barangay basketball court", material)
  floor.position.set(court.x, court.y, court.z)
  floor.freezeWorldMatrix()
  floor.addLODLevel(188, null)
  const arch = welcome().mesh("Welcome to Pantalan", material)
  const x = villageEntry.x - 0.77,
    z = villageEntry.z + 8
  arch.position.set(x, elevation(x, z), z)
  arch.rotation.y = -0.094
  arch.freezeWorldMatrix()
  arch.addLODLevel(367, null)
}
