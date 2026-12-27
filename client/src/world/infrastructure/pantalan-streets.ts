import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { hasSidewalk, roads, roadside, type Road } from "../../../../shared/streets.js"
import { elevation, randomSequence } from "../../../../shared/terrain.js"
import { streetDistance } from "../../../../shared/village.js"
import { Frame, concrete, fabric, plaster } from "../../rendering/frame.js"
import { Geometry, type XYZ } from "../../rendering/geometry.js"
import { charcoal, ivory, pick, type Random } from "../props/household.js"
import { litter, tricycle, utilityPole, vendor } from "../props/street.js"
import { districtSign } from "../props/signs/atlas.js"
import { addJeepney } from "../../vehicles/jeepney.js"
import { alley } from "./alleys.js"

function at(s: Road, d: number, offset: number, lift = 0): XYZ {
  const { x, z } = roadside(s, d, offset)
  return [x, elevation(x, z) + lift, z]
}

function pavement(g: Geometry, s: Road, side: number, rnd: Random) {
  const f = new Frame(g),
    length = Math.sqrt(s.length2)
  const curb = (side * s.width) / 2,
    outer = curb + 1.36 * side
  for (let d = 2.7; d < length - 3.6;) {
    const len = 1.19 + rnd() * 0.92,
      stop = d + len
    const mid = roadside(s, d + len / 2, outer)
    const start = d
    d = stop + 0.037
    if (streetDistance(mid.x, mid.z) < 0.2 || rnd() < 0.077) continue
    const height = rnd() < 0.14 ? 0.061 : 0.162
    const a = at(s, start, curb, height),
      b = at(s, stop, curb, height)
    const c = at(s, stop, outer, height),
      e = at(s, start, outer, height)
    f.face([a, b, c, e], [0, 1, 0], pick([0xb7afa0, 0xc5bca9, 0xbfbeb2, 0xb9b5a4], rnd), concrete)
    const sink = ([x, y, z]: XYZ): XYZ => [x, y - 0.35, z]
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, e],
      [e, a],
    ])
      f.face(
        [u, v, sink(v), sink(u)],
        [(-s.dz * side) / length, 0, (s.dx * side) / length],
        0x847f74,
        concrete,
      )
    if (rnd() < 0.32) {
      f.face(
        [
          a,
          b,
          at(s, stop, curb + 0.154 * side, height + 0.007),
          at(s, start, curb + 0.154 * side, height + 0.007),
        ],
        [0, 1, 0],
        rnd() < 0.34 ? 0xc89a41 : 0x686969,
      )
    }
  }
}

function cables(f: Frame, a: XYZ, b: XYZ, droop: number, color: number, radius: number) {
  let previous = a
  for (let i = 1; i <= 8; i++) {
    const t = i / 8
    const p: XYZ = [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - 4 * droop * t * (1 - t),
      a[2] + (b[2] - a[2]) * t,
    ]
    f.g.tube(previous, p, radius, radius, color, 4)
    previous = p
  }
}

function power(g: Geometry, s: Road, angle: number, rnd: Random) {
  const f = new Frame(g),
    side = rnd() < 0.5 ? 1 : -1,
    length = Math.sqrt(s.length2)
  const offset = (s.width / 2 + 0.26) * side
  const arm = s.type === "alley" ? 1.08 : 1.97
  const count = Math.max(1, Math.round(length / (18 + rnd() * 9)))
  const start = length * 0.1,
    end = length * 0.9
  const heights = Array.from({ length: count + 1 }, () => 6.94 + rnd() * 2.13)
  const wire = (i: number, off: number, dh: number) =>
    at(s, start + ((end - start) * i) / count, offset + off, heights[i] + dh)
  for (let i = 0; i <= count; i++) {
    const pos = wire(i, 0, -heights[i])
    const pole = utilityPole(
      heights[i],
      rnd() < 0.61 ? arm : 0,
      Math.floor(rnd() * 3),
      rnd,
      i === 0 ? districtSign(s.area) : undefined,
    )
    g.append(pole, ...pos, angle + (side > 0 ? Math.PI : 0))
    if (!i) continue
    for (const o of [-0.73, 0, 0.73])
      cables(f, wire(i - 1, o, -0.14), wire(i, o, -0.14), 0.55 + rnd() * 0.39, charcoal, 0.02)
    for (let k = 0; k < 3; k++) {
      const o = 0.073 * k * side,
        h = -1.57 - k * 0.175
      cables(f, wire(i - 1, o, h), wire(i, o, h), 0.67 + rnd() * 0.71, 0x25262a, k === 0 ? 0.037 : 0.019)
    }
    if (rnd() < 0.78) {
      const a = wire(i, 0, -1.34),
        b = at(s, Math.max(0, (end * i) / count - 4), -offset - side * 0.75, 4.29 + rnd())
      cables(f, a, b, 0.675, charcoal, 0.022)
    }
  }
  if ((s.name === "Liga" || s.name === "Makulay") && length > 18) {
    for (const t of [0.33, 0.61]) {
      const a = at(s, length * t, offset + side * 1.3, 4.84),
        b = at(s, length * t + 2.61, -offset - side * 1.1, 5.11)
      cables(f, a, b, 0.45, charcoal, 0.019)
      const n = Math.floor((s.width + 2.6) / 0.57)
      const point = (p: number, drop = 0): XYZ => [
        a[0] + (b[0] - a[0]) * p,
        a[1] + (b[1] - a[1]) * p - 1.8 * p * (1 - p) - drop,
        a[2] + (b[2] - a[2]) * p,
      ]
      for (let j = 0; j < n; j++)
        f.face(
          [point(j / n), point((j + 0.81) / n), point((j + 0.4) / n, 0.43)],
          [s.dx / length, 0, s.dz / length],
          pick([0xd84232, 0xffcb37, 0x2a8f88, ivory, 0x288bc4], rnd),
          fabric,
        )
    }
  }
}

function streetGeometry(s: Road) {
  const g = new Geometry(),
    f = new Frame(g),
    angle = Math.atan2(s.dz, s.dx)
  if (s.type === "avenue") addJeepney(g, s.id)
  alley(g, s)
  const rnd = randomSequence(s.id * 3001 + 923)
  const length = Math.sqrt(s.length2)
  const trading = ["market", "port", "cinema", "court"].includes(s.area)
  const busy = trading || s.area === "river" || s.area === "yard"
  for (const side of [-1, 1]) {
    const paved = hasSidewalk(s, side)
    if (paved) pavement(g, s, side, rnd)
    const offset = (s.width / 2) * side
    for (let d = 3 + rnd() * 2; d < length - 2; d += 3 + rnd() * 6.3) {
      if (busy && rnd() < (s.area === "river" ? 0.54 : 0.21)) {
        const p = at(s, d, offset - side * (0.14 + rnd() * 0.23))
        litter(g, ...p, rnd, 3 + Math.floor(rnd() * 7), rnd() < (s.type === "alley" ? 0.38 : 0.18))
      } else if (s.width > 3.7 && rnd() < 0.33) {
        const p = at(s, d, offset - 0.24 * side, 0.025)
        const drain = new Geometry(),
          grate = new Frame(drain)
        grate.box(0, -0.154, 0, 0.91, 0.16, 0.377, 0x292b2a, plaster)
        for (let i = -4; i <= 4; i++) grate.box(i * 0.099, 0.013, 0, 0.039, 0.022, 0.367, 0x696865, plaster)
        g.append(drain, ...p, angle)
      }
    }
  }
  const clearFront =
    (s.name === "Azotea" && s.x >= 379 && s.x < 500) ||
    (s.name === "Rizal" && s.x >= 405 && s.x < 461) ||
    // The yard needs clearance to move masts across the lane to the beach.
    (s.name === "Daungan" && (s.x === -301 || s.x === -270)) ||
    s.name === "Kampana" ||
    (s.name === "Sulyap" && (s.z === -714 || s.z === -761)) ||
    (s.name === "Makulay" && (s.x === -357 || s.x === -325)) ||
    (s.name === "Bola" && s.z === -845) ||
    (s.name === "Takilya" && s.x === 397)
  if (
    !clearFront &&
    length > 17 &&
    (s.type === "avenue" ||
      (s.type === "lane" && (busy || rnd() < 0.47)) ||
      (s.area === "river" && rnd() < 0.39))
  )
    power(g, s, angle, rnd)
  if (!clearFront && s.width > 3.9 && length > 17 && rnd() < (trading ? 0.61 : busy ? 0.29 : 0.08)) {
    const side = rnd() < 0.5 ? -1 : 1,
      cart = trading && rnd() < 0.34
    const sidecar = s.width >= 5.31 && rnd() < 0.78
    const p = at(s, length * (0.21 + rnd() * 0.54), side * (s.width / 2 - (sidecar ? 1.02 : 0.5)), 0.035)
    g.append(
      cart ? vendor(rnd) : tricycle(pick([0xcc3331, 0x2679a1, 0xf9b339, 0x347a63, 0x9573a2], rnd), sidecar),
      ...p,
      angle + (side > 0 ? Math.PI : 0) + (rnd() - 0.5) * 0.25,
    )
  }
  if (s.type === "avenue" && (s.width > 7 || s.area === "port")) {
    for (let d = 4; d < length - 4; d += 5.8) {
      if (rnd() < 0.18) continue
      const a = at(s, d, -0.068, 0.029),
        b = at(s, d, 0.068, 0.029)
      f.face([a, b, at(s, d + 2, 0.068, 0.029), at(s, d + 2, -0.068, 0.029)], [0, 1, 0], 0xdfbb67, concrete)
    }
    if (length > 20 && rnd() < 0.28) {
      for (let i = -s.width / 2 + 0.7; i < s.width / 2 - 0.58; i += 0.72)
        f.face(
          [at(s, 4, i, 0.04), at(s, 4, i + 0.38, 0.04), at(s, 6.8, i + 0.38, 0.04), at(s, 6.8, i, 0.04)],
          [0, 1, 0],
          0xe1dcca,
          concrete,
        )
    }
  }
  for (let j = 0; j < length / (busy ? 14 : 44); j++) {
    const u = length * (0.12 + rnd() * 0.78),
      v = (rnd() - 0.5) * s.width * 0.73
    const c = pick([0x696461, 0x766f63, 0x625f59, 0x5a6063], rnd)
    const center = at(s, u, v, 0.036)
    const points = Array.from({ length: 9 }, (_, i) =>
      at(
        s,
        u + Math.cos(i * 0.698) * (0.43 + 0.58 * rnd()),
        v + Math.sin(i * 0.698) * (0.27 + 0.28 * rnd()),
        0.029,
      ),
    )
    for (const [i, p] of points.entries()) f.face([center, p, points[(i + 1) % 9]], [0, 1, 0], c, concrete)
  }
  return g
}

export function createStreets(material: Material, software: boolean) {
  const active = new Map<Road, Mesh>(),
    range = software ? 88 : 142
  let x0 = Infinity,
    z0 = Infinity
  return (x: number, z: number) => {
    if (Math.abs(x - x0) + Math.abs(z - z0) < 5) return
    x0 = x
    z0 = z
    for (const s of roads) {
      if (s.type === "bridge" || s.pedestrian) continue
      const d = Math.hypot(s.x + s.dx / 2 - x, s.z + s.dz / 2 - z) - Math.sqrt(s.length2) / 2
      if (d < range && !active.has(s)) {
        const g = streetGeometry(s)
        if (!g.indices.length) continue
        const mesh = g.mesh("eskinita " + s.id, material)
        mesh.freezeWorldMatrix()
        active.set(s, mesh)
      } else if (d > range + 19 && active.has(s)) {
        active.get(s)!.dispose()
        active.delete(s)
      }
    }
  }
}
