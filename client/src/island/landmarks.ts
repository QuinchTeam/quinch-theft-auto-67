import type { Material } from "@babylonjs/core/Materials/material.js"
import { ORIGINAL_RADIUS, trailDistance } from "../../../shared/geography.js"
import { urbanEdge } from "../../../shared/baguio/grade.js"
import { metroClearance } from "../../../shared/bgc/roads.js"
import { villageClearance } from "../../../shared/village.js"
import {
  bank,
  boulders,
  elevation,
  inland,
  POND,
  pondEdge,
  randomSequence,
  TOWER,
} from "../../../shared/terrain.js"
import { Geometry, TAU, type XYZ } from "./geometry.js"

function ruin(stone: Material, leaves: Material) {
  const random = randomSequence(726)
  const g = new Geometry(),
    ivy = new Geometry()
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
      const top = 13 + 5.5 * Math.cos(a - 0.9) + 1.7 * Math.cos(a * 4) + 1.3 * Math.sin(a * 9)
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
    ivy.oval(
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
    for (let j = 0; j < 25; j++) {
      const t = a + 0.045 * Math.sin(j * 0.52) + 0.08 * random()
      const r = 4.88 + random() * 0.15
      const y = start - 0.21 * j
      if (y < 0) break
      ivy.oval(
        [r * Math.sin(t), y, r * Math.cos(t)],
        [0.22, 0.32, 0.21],
        j % 3 ? 0x507641 : 0x839c36,
        5,
        0.25,
      )
    }
  }
  for (const mesh of [g.mesh("broken watchtower", stone), ivy.mesh("tower ivy", leaves)]) {
    mesh.position.set(TOWER.x, TOWER.height, TOWER.z)
    if (mesh.name === "tower ivy") mesh.addLODLevel(175, null)
    mesh.freezeWorldMatrix()
  }
}

function lilies(leaves: Material) {
  const g = new Geometry(),
    random = randomSequence(701)
  const pads: XYZ[] = []
  for (let i = 0; i < 2650; i++) {
    const x = POND.x + (random() - 0.5) * POND.rx * 2,
      z = POND.z + (random() - 0.5) * POND.rz * 2
    const shore = pondEdge(x, z)
    if (shore > -0.68 || shore < -5 || pads.some(([px, , pz]) => Math.hypot(px - x, pz - z) < 0.75)) continue
    const y = 0.048 + random() * 0.02
    pads.push([x, y, z])
    const a = random() * TAU,
      r = 0.27 + random() * 0.3
    const center = g.point(x, y, z, 0x43843a)
    for (let j = 0; j < 15; j++) {
      const angle = a + (TAU * j) / 15
      const k = g.point(
        x + r * Math.sin(angle),
        y + 0.025,
        z + r * Math.cos(angle),
        j % 2 ? 0x89b84b : 0x69a445,
      )
      if (j) g.indices.push(center, k - 1, k)
    }
    if (random() > 0.38) continue
    for (let j = 0; j < 14; j++) {
      const t = (j * TAU) / 7 + (j > 6 ? 0.45 : 0),
        s = Math.sin(t),
        c = Math.cos(t)
      const radius = j < 7 ? 0.24 : 0.14
      const col = j < 7 ? 0xf298bb : 0xffded9
      const k = g.point(x, y + 0.035, z, 0xffc58a)
      for (const side of [-1, 1])
        g.point(
          x + s * radius * 0.52 + c * 0.062 * side,
          y + 0.09,
          z + c * radius * 0.52 - s * 0.062 * side,
          col,
        )
      g.point(x + s * radius, y + (j < 7 ? 0.16 : 0.23), z + c * radius, 0xfff9ed, 0, 1, 0, 0.1)
      g.quad(k, k + 1, k + 3, k + 2)
    }
    g.oval([x, y + 0.148, z], [0.085, 0.069, 0.085], 0xffbf3e, 7)
  }
  const flowers = g.mesh("water lilies", leaves)
  flowers.addLODLevel(240, null)
  flowers.freezeWorldMatrix()
}

function seashell(g: Geometry, x: number, y: number, z: number, r: number, a: number, star: boolean) {
  const center = g.point(x, y + 0.068, z, star ? 0xffcc63 : 0xfff3df)
  const count = star ? 10 : 14
  for (let j = 0; j <= count; j++) {
    const t = a + (j * (star ? TAU : 2.15)) / count
    const d = r * (j % 2 ? (star ? 0.41 : 0.89) : 1)
    const k = g.point(
      x + Math.sin(t) * d,
      y + (j % 2 ? 0.037 : 0.012),
      z + Math.cos(t) * d,
      star ? 0xed572d : j % 2 ? 0xf4a289 : 0xffecd0,
    )
    if (j) g.indices.push(center, k - 1, k)
    if (star && j % 2 === 0 && j < count)
      g.oval(
        [x + Math.sin(t) * d * 0.5, y + 0.051, z + Math.cos(t) * d * 0.5],
        [0.019, 0.014, 0.019],
        0xffedb2,
        4,
      )
  }
}

export function landmarks(stone: Material, leaves: Material) {
  ruin(stone, leaves)
  lilies(leaves)
  const random = randomSequence(2748)
  const zones = new Map<number, Geometry>()
  function zone(x: number, z: number) {
    const key = Math.floor(x / 104) * 128 + Math.floor(z / 104)
    if (!zones.has(key)) zones.set(key, new Geometry())
    return zones.get(key)!
  }
  for (const { x, z, radius: r } of boulders) {
    const y = elevation(x, z)
    const g = zone(x, z)
    g.oval([x, y + r * 0.25, z], [r, 1.16 * r, 0.91 * r], 0x817c74, 8)
    g.oval([x - 0.21 * r, y + r * 0.97, z], [r * 0.74, 0.46 * r, 0.72 * r], y > 120 ? 0xd8e4ed : 0x7d8851, 7)
    g.oval([x + r * 0.83, y, z + 0.1 * r], [r * 0.54, 0.58 * r, 0.41 * r], 0xa29984, 6)
  }
  for (let i = 0; i < 14300; i++) {
    const x = (2 * random() - 1) * ORIGINAL_RADIUS,
      z = (2 * random() - 1) * ORIGINAL_RADIUS
    const shore = inland(x, z)
    if (
      shore < -3 ||
      urbanEdge(x, z) < 1 ||
      metroClearance(x, z) < 1 ||
      Math.hypot(x, z) < 5 ||
      villageClearance(x, z) < 0.4 ||
      trailDistance(x, z) < 0
    )
      continue
    const y = elevation(x, z)
    const g = zone(x, z)
    const size = (0.08 + random() * 0.26) * (shore < 0.6 || bank(x, z) < 2 ? 2.1 : 1)
    g.oval([x, y, z], [size, size * 0.7, size * 0.89], i % 2 ? 0x877b72 : 0xaca28e, 5)
  }
  for (let i = 0; i < 3400; i++) {
    const angle = random() * TAU,
      dx = Math.sin(angle),
      dz = Math.cos(angle)
    const distance = inland(dx, dz) + 1 - (0.8 + random() * 4.4)
    const x = dx * distance,
      z = dz * distance
    if (bank(x, z) < 1.6) continue
    const star = random() < 0.32
    const size = (star ? 0.27 : 0.17) * (0.6 + random() * 0.7)
    seashell(zone(x, z), x, elevation(x, z) + 0.009, z, size, random() * TAU, star)
  }
  for (const zone of zones.values()) {
    const rocks = zone.mesh("boulders, shells and sea stars", stone)
    rocks.addLODLevel(232, null)
    rocks.freezeWorldMatrix()
  }
}
