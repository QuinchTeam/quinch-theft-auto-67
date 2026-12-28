import type { Material } from "@babylonjs/core/Materials/material.js"
import { elevation, randomSequence, TOWER } from "../../../../../shared/terrain.js"
import { watchtowerCrown } from "../../../../../shared/landmarks.js"
import { Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import { Frame } from "../../../rendering/frame.js"
import { leaf, stem } from "../../vegetation/foliage.js"

export function ruin(stone: Material, material: Material) {
  const random = randomSequence(726)
  const g = new Geometry(),
    ivy = new Frame(new Geometry())
  const colors = [0x958e7c, 0x8b867c, 0xadab96, 0xafaa8b, 0x827d72, 0x9f9e89]
  // Individual arc stones. The broken rim, door and arrow slits are gaps in the courses.
  function block(a: number, b: number, y: number, h: number, r: number, w: number, color: number) {
    const corners: XYZ[] = []
    for (const radius of [r - w, r + w])
      for (const angle of [a, b]) {
        corners.push([radius * Math.sin(angle), y, radius * Math.cos(angle)])
      }
    function face(indices: number[], nx: number, ny: number, nz: number) {
      const first = g.positions.length / 3
      for (const i of indices) {
        const [x, y, z] = corners[i % 4]
        g.point(x, y + (i >= 4 ? h : 0), z, color, nx, ny, nz)
      }
      g.quad(first, first + 1, first + 2, first + 3)
    }
    const mid = (a + b) / 2,
      s = Math.sin(mid),
      c = Math.cos(mid)
    face([2, 3, 7, 6], s, 0, c)
    face([1, 0, 4, 5], -s, 0, -c)
    face([0, 2, 6, 4], -c, 0, s)
    face([3, 1, 5, 7], c, 0, -s)
    face([4, 6, 7, 5], 0, 1, 0)
    face([0, 1, 3, 2], 0, -1, 0)
  }
  const step = TAU / 24
  for (let row = 0; row < 23; row++) {
    for (let i = 0; i < 24; i++) {
      const a = (i + (row % 2) * 0.5) * step
      const y = row * 0.65 - 0.18
      const top = watchtowerCrown(a)
      const gap = Math.abs(a - Math.PI)
      if (
        row > Math.round(top) ||
        (row < 6 && gap < (row === 5 ? 0.22 : 0.39)) ||
        (row > 7 && row < 12 && Math.abs(Math.sin(a * 2 + 0.85)) < 0.26)
      )
        continue
      const lip = row === 0 || row === 6 || row === 13
      const moss = row >= Math.floor(top) - 1 && random() < 0.6
      block(
        a - step * 0.493,
        a + step * 0.493,
        y,
        0.637,
        TOWER.radius + random() * 0.066,
        lip ? 0.68 : 0.474,
        moss ? 0x77884b : lip ? 0xb9ae8b : colors[Math.floor(random() * colors.length)],
      )
    }
  }
  for (let i = 0; i < 14; i++) {
    const a = 0.5 + (i * TAU) / 14
    if (Math.abs(a - Math.PI) < 0.38) continue
    for (let j = 0; j < 5; j++)
      block(a - 0.073, a + 0.073, j * 0.65, 0.63, 4.91, 0.55 - j * 0.08, colors[(i + j) % 6])
  }
  for (let i = 0; i < 45; i++) {
    const a = random() * TAU
    const r = 5.3 + random() * 2.4
    if (Math.abs(a - Math.PI) < 0.42) continue
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r
    const size = 0.16 + random() * 0.44
    g.oval(
      [x, elevation(x + TOWER.x, z + TOWER.z) - TOWER.height, z],
      [size, 0.72 * size, size * 0.81],
      i % 2 ? 0x777866 : 0x909277,
      6,
    )
  }
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      start = 4.55 + random() * 3
    if (Math.cos(a) < -0.92) continue
    let previous: XYZ | undefined
    for (let j = 0; j < 25; j++) {
      const t = a + 0.045 * Math.sin(j * 0.52) + 0.08 * random()
      const r = 4.88 + random() * 0.15
      const y = start - 0.21 * j
      if (y < 0) break
      const node: XYZ = [r * Math.sin(t), y, r * Math.cos(t)]
      if (previous) stem(ivy, previous, node, 0.031, 0x345731)
      for (const side of [-1, 0, 1]) {
        const angle = Math.PI / 2 - t + side * 1.24 + Math.sin(j * 2.31) * 0.43
        const length = 0.27 + 0.116 * Math.cos(j + side * 1.7)
        const tint = (j + side) % 3 ? 0x507641 : 0x839c36
        leaf(ivy, node, angle, length, length * 0.44, -0.17 + 0.19 * Math.cos(angle * 2.3), tint, 2)
      }
      previous = node
    }
  }
  for (const mesh of [g.mesh("broken watchtower", stone), ivy.g.mesh("tower ivy", material)]) {
    mesh.position.set(TOWER.x, TOWER.height, TOWER.z)
    if (mesh.name === "tower ivy") mesh.addLODLevel(175, null)
    mesh.freezeWorldMatrix()
  }
}
