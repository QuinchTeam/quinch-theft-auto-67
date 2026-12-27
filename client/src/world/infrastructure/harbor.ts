import type { Material } from "@babylonjs/core/Materials/material.js"
import { harbor, shoreAt } from "../../../../shared/streets.js"
import { bridgeDecks, pierHeight } from "../../../../shared/surfaces.js"
import { bank, elevation, randomSequence, riverX } from "../../../../shared/terrain.js"
import { Frame, concrete, fabric, light, metal, plaster, wood } from "../../rendering/frame.js"
import { Geometry, type XYZ } from "../../rendering/geometry.js"
import { charcoal, drum, ivory, pick, timber } from "../props/household.js"
import { sign } from "../props/signs/panel.js"
import { litter } from "../props/street.js"
import { surfaceHeight } from "../water/waves.js"

const bamboo = 0xd8ae66
const hulls = [0x1a93ad, 0xba3f2c, 0x228878, 0xeb972b, 0x2361a0, 0x20a9b7]
const shrinkWrap = [0x1f796d, 0x356794, 0x9e3f28, 0xf8c87a]

function fishCrate(f: Frame, x: number, y: number, z: number, color: number, full: boolean) {
  f.box(x, y, z, 1, 0.42, 0.7, color, plaster)
  f.box(x, y + 0.417, z, 1.05, 0.085, 0.77, ivory, plaster)
  f.box(x, y + 0.487, z, 0.91, 0.024, 0.613, 0x303f43, plaster)
  for (let i = 0; i < 5; i++) {
    const u = x + (i - 2) * 0.17
    f.panel(u, y + 0.19, z - 0.357, 0.116, 0.107, charcoal)
    if (!full) continue
    f.oval([u, y + 0.524, z + 0.041], [0.078, 0.079, 0.231], i % 2 ? 0x96b2bd : 0xbbc6bd, 6)
    f.face(
      [
        [u, y + 0.55, z - 0.144],
        [u - 0.09, y + 0.597, z - 0.297],
        [u + 0.09, y + 0.597, z - 0.297],
      ],
      [0, 1, 0],
      0x7199a8,
    )
    f.oval([u + 0.037, y + 0.578, z + 0.178], [0.019, 0.021, 0.021], charcoal, 5)
  }
}

function banca(color: number, cover: boolean, flag: number) {
  const g = new Geometry(),
    f = new Frame(g)
  // Deep, narrow hull. Both curved bamboo outriggers sit at the waterline.
  for (const s of [-1, 1]) {
    const station = (i: number, t: number): XYZ => {
      const u = i / 8 - 1
      const flare = Math.abs(u) ** 2.76
      return [4.31 * u, -0.42 + 0.986 * t + 0.492 * flare, s * (0.34 + 0.39 * t) * (1 - flare)]
    }
    for (let i = 0; i < 16; i++) {
      for (const [lo, hi, c] of [
        [0, 0.59, color],
        [0.59, 0.72, ivory],
        [0.72, 0.89, color],
        [0.89, 1, flag],
      ]) {
        f.face(
          [station(i, lo), station(i + 1, lo), station(i + 1, hi), station(i, hi)],
          [0.55 * (i / 8 - 1), -0.37, s],
          c,
          plaster,
        )
      }
      f.beam(station(i, 1), station(i + 1, 1), 0.047, ivory)
    }
    const z = s * 2.54
    f.beam([-2.81, 0.067, z], [2.85, 0.067, z], 0.101, bamboo)
    for (const dir of [-1, 1]) {
      f.beam([dir * 2.8, 0.067, z], [dir * 3.42, 0.267, z], 0.087, color)
      f.beam([dir * 1.77, 0.644, 0], [dir * 1.77, 0.644, s * 1.79], 0.065, bamboo)
      f.beam([dir * 1.77, 0.644, s * 1.79], [dir * 1.82, 0.167, z], 0.074, ivory)
      f.beam([dir * 0.547, 0.54, s * 0.61], [dir * 1.77, 0.56, s * 1.79], 0.043, bamboo)
    }
    for (const x of [-1.93, -1.78, 1.77, 1.91])
      f.beam([x, 0.643, s * 1.688], [x, 0.648, s * 1.798], 0.073, charcoal)
  }
  f.box(0, 0.073, 0, 5.12, 0.097, 0.989, 0x67452d)
  for (const x of [-2.335, -0.64, 1.22, 2.29]) f.box(x, 0.46, 0, 0.342, 0.086, 1.241, 0xbfa26e)
  f.box(-1.524, 0.236, 0, 0.644, 0.559, 0.544, 0x39444f, metal)
  f.beam([-1.54, 0.462, 0], [-4.37, -0.329, 0.31], 0.052, charcoal)
  if (cover) {
    for (const x of [-1.26, 1.24])
      for (const z of [-0.651, 0.651]) f.beam([x, 0.486, z], [x, 2.033, z], 0.04, bamboo)
    for (const s of [-1, 1]) {
      f.face(
        [
          [-1.62, 2.25, 0],
          [1.73, 2.25, 0],
          [1.73, 1.97, s * 0.973],
          [-1.62, 1.97, s * 0.973],
        ],
        [0, 1, s * 0.287],
        color,
      )
      f.box(0.055, 1.831, s * 0.952, 3.35, 0.145, 0.05, ivory, plaster)
    }
  }
  f.beam([2.68, 0.61, 0], [2.68, 2.88, 0], 0.033, timber)
  f.face(
    [
      [2.68, 2.85, 0],
      [2.68, 2.451, 0],
      [1.841, 2.573, 0.14],
    ],
    [0, 0, -1],
    flag,
    fabric,
  )
  f.beam([2.68, 2.395, 0], [4.26, 1.062, 0], 0.012, charcoal)
  return g
}

function footbridge(b: (typeof bridgeDecks)[number]) {
  const g = new Geometry(),
    f = new Frame(g)
  const road = b.width > 6,
    w = b.width / 2
  if (road) {
    f.box(0, -0.623, 0, 2 * b.reach, 0.623, 2 * w, 0x858785, concrete)
    for (let x = -30; x <= 30; x += 6) f.box(x, 0.006, 0, 3.05, 0.014, 0.12, 0xf8d778)
  } else {
    f.box(0, -0.31, 0, 2 * b.reach, 0.27, 2 * w, timber)
    for (let x = -b.reach + 0.25; x < b.reach; x += 0.5)
      f.box(x, -0.115, 0, 0.478, 0.115, 2 * w, Math.floor(x) % 2 ? 0x946c47 : 0x886448, wood)
  }
  for (const s of [-1, 1]) {
    const z = s * (w - 0.079)
    f.box(0, 0.02, z, 2 * b.reach, 0.19, 0.22, road ? 0xc4b895 : timber)
    for (let x = -b.reach; x <= b.reach; x += 3) {
      const c = road ? 0xe6bb54 : 0x8d6748
      f.box(x, -0.13, z, 0.16, 1.274, 0.16, c, plaster)
      if (x % 9 === 0) {
        f.box(
          x,
          -6.5,
          z * 0.84,
          road ? 1.1 : 0.47,
          6.3,
          0.68,
          road ? 0x898577 : timber,
          road ? concrete : wood,
        )
        f.beam([x, -3.1, z * 0.84], [x + 2.1, -0.23, z * 0.84], 0.16, 0x70635a)
      }
      if (x % 15 === 0 && road) {
        f.box(x, 0, z, 0.176, 5.37, 0.176, 0x365060, plaster)
        f.beam([x, 4.94, z], [x, 5.36, z - s * 1.26], 0.081, 0x365060)
        f.box(x, 5.225, z - s * 1.16, 0.357, 0.137, 0.671, 0xffde84, light)
      }
    }
    for (const h of [0.57, 1.088]) f.box(0, h, z, 2 * b.reach, 0.092, 0.112, road ? charcoal : timber)
  }
  return g
}

function port() {
  const g = new Geometry(),
    f = new Frame(g),
    r = randomSequence(922)
  const plank = [0x946748, 0x8b6548, 0x986d51, 0xa67c57, 0x996d48]
  for (let j = 0; j < 38; j++) f.box(0, -0.22, -7.75 + j * 0.5, 7.2, 0.22, 0.481, pick(plank, r))
  for (let i = 0; i < 60; i++) f.box(-14.75 + 0.5 * i, -0.22, -11.5, 0.482, 0.22, 7, pick(plank, r))
  for (const s of [-1, 1]) {
    f.box(s * 3.01, -0.68, 1.5, 0.44, 0.52, 19.25, 0x573f33)
    for (let z = -7; z <= 10; z += 3) {
      f.box(s * 3.36, -5, z, 0.33, 5.93, 0.342, timber)
      for (const h of [0.23, 0.31, 0.73]) f.box(s * 3.36, h, z, 0.376, 0.076, 0.384, 0xc69d63)
      if (z < 8) f.beam([s * 3.37, 0.717, z], [s * 3.37, 0.724, z + 3], 0.044, bamboo)
    }
    for (let x = -14; x <= 14; x += 4) {
      const z = -11.5 + s * 3.16
      f.box(x, -6.23, z, 0.48, 6.86, 0.492, timber)
      f.box(x, 0.56, z, 0.53, 0.103, 0.529, 0x403b36)
      f.beam([x, 0.35, z - 0.315], [x, 0.35, z + 0.315], 0.072, charcoal)
    }
    f.box(0, -0.69, -11.5 + s * 2.41, 30, 0.47, 0.418, 0x5e4034)
    f.box(s * 3.117, -0.27, 7.43, 0.329, 5.4, 0.312, 0x215965)
    f.box(s * 3.117, 0.911, 7.43, 0.364, 0.22, 0.36, 0xe2a932)
  }
  f.box(0, 3.32, 7.43, 6.72, 1.663, 0.318, 0xe6b444)
  sign(new Frame(g, 2, 7.43), 15, 0, 3.42, -0.181, 6.55, 1.462)
  sign(f, 24, 0, 3.42, 7.249, 6.55, 1.462)
  for (const x of [-10, 9.5]) {
    const shade = pick(shrinkWrap, r)
    for (const side of [-1, 1]) {
      f.box(x + side * 2.44, 0, -10.472, 0.137, 3.154, 0.133, timber)
      f.box(x + side * 2.44, 0, -12.687, 0.137, 3.208, 0.133, timber)
      f.face(
        [
          [x - 2.88, 3.4, -11.5],
          [x + 2.88, 3.4, -11.5],
          [x + 2.88, 3.07, -11.5 + side * 1.677],
          [x - 2.88, 3.07, -11.5 + side * 1.677],
        ],
        [0, 1, 0.189 * side],
        shade,
        metal,
      )
      f.box(x + side * 1.711, 0, -10.92, 0.185, 0.827, 0.88, timber)
    }
    f.box(x, 0.731, -10.976, 4.44, 0.172, 1.22, 0xb58354)
    f.box(x, 2.261, -10.39, 4.76, 0.856, 0.098, timber)
    sign(new Frame(g, 2, -10.39), x > 0 ? 31 : 24, -x, 2.31, -0.064, 4.4, 0.762)
    sign(f, x > 0 ? 24 : 31, x, 2.31, -10.452, 4.4, 0.762)
    for (let j = 0; j < 4; j++) fishCrate(f, x - 1.59 + j * 1.06, 0.913, -10.877, pick(shrinkWrap, r), true)
    for (let j = 0; j < 3; j++) fishCrate(f, x - 1.71, 0.499 * j, -12.581, pick(shrinkWrap, r), false)
    drum(f, x + 1.711, 0, -12.468, 0.41, 1.088, 0x326a8e)
    for (let j = 0; j < 7; j++) {
      const u = x - 2.33 + j * 0.76
      for (let k = 0; k < 7; k++)
        f.beam([u + 0.08 * k, 0.58, -12.64], [u + 0.08 * k, 2.76, -12.84], 0.011, 0x528677)
      for (let k = 0; k < 9; k++)
        f.beam(
          [u, 0.64 + k * 0.245, -12.64 - k * 0.022],
          [u + 0.72, 0.64 + k * 0.245, -12.64 - k * 0.022],
          0.012,
          0x699976,
        )
    }
  }
  for (let i = 0; i < 3; i++) fishCrate(f, -2.49, 0.501 * i, -3.25, pick(shrinkWrap, r), false)
  for (let i = 0; i < 2; i++) drum(f, 2.653, 0, 1.83 + i * 1.03, 0.399, 0.985, i ? 0x315e9a : 0x6e8b53)
  return g
}

function tideLine(material: Material) {
  const r = randomSequence(467)
  for (let start = -248; start < 646; start += 34) {
    const g = new Geometry(),
      f = new Frame(g)
    for (let i = 0; i < 11; i++) {
      const x = start + r() * 34,
        z = shoreAt(x) + 0.51 + r() ** 2 * 6.7
      if (Math.abs(x - harbor.x) < 4 || bank(x, z) < 1) continue
      const y = elevation(x, z)
      litter(g, x, y, z, r, 6 + Math.floor(r() * 14), r() < 0.3)
      if (r() < 0.65) {
        const end = x + r() * 1.84 - 0.92
        f.beam(
          [x, y + 0.04, z],
          [end, elevation(end, z + 0.48) + 0.05, z + 0.48],
          0.052 + r() * 0.048,
          0x815b39,
        )
      }
      if (r() < 0.29) {
        const c = pick([0x827561, 0x635e4c, 0x797f49], r)
        for (let k = 0; k < 5; k++)
          f.oval([x + 0.35 * r(), y + 0.013, z + 0.46 * r()], [0.143, 0.052, 0.123], c, 5)
      }
    }
    if (g.indices.length) {
      const debris = g.mesh("high tide wrack", material)
      debris.freezeWorldMatrix()
      debris.addLODLevel(112, null)
    }
  }
  for (let start = -1020; start < -595; start += 32) {
    const g = new Geometry(),
      f = new Frame(g)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 16; j++) {
        const z = start + r() * 32
        const rx = riverX(z)
        const x = rx + s * (-bank(rx, z) + r() * 3.9 - 0.35)
        const y = elevation(x, z)
        litter(g, x, y, z, r, 8, r() < 0.15)
        if (r() < 0.24) {
          const h = r() * 1.92 + 0.9
          f.beam([x, -0.78, z], [x + 0.185 * s, h, z + 0.129], 0.067, timber)
          f.beam([x, -0.78, z + 0.64], [x - 0.12 * s, h - 0.29, z + 0.74], 0.05, bamboo)
        }
      }
    }
    const mesh = g.mesh("riverbank debris", material)
    mesh.freezeWorldMatrix()
    mesh.addLODLevel(98, null)
  }
}

export function createHarbor(material: Material) {
  for (const b of bridgeDecks) {
    const mesh = footbridge(b).mesh("river crossing", material)
    mesh.position.set(b.x, b.y, b.z)
    mesh.freezeWorldMatrix()
  }
  const pier = port().mesh("Pantalan", material)
  pier.position.set(harbor.x, pierHeight, harbor.z)
  pier.freezeWorldMatrix()
  pier.addLODLevel(480, null)
  tideLine(material)
  const boats = [
    [8, -1144, 1.43],
    [48, -1145, -1.25],
    [21, -1137, -1.56],
    [35, -1136, 1.631],
    [23, -1153, 0.104],
    [39, -1154, -0.11],
    [58, -1140, 0.56],
    [-16, -1143, -0.61],
    [riverX(-815) + 9, -815, 1.27],
    [riverX(-765) - 10, -765, 1.24],
    [riverX(-917) + 9, -917, 1.3],
    [riverX(-1009) - 8, -1009, 1.31],
  ].map(([x, z, yaw], i) => {
    const mesh = banca(hulls[i % 6], i % 3 !== 2, i % 2 ? 0xd44824 : 0xffd350).mesh("bangka", material)
    mesh.position.set(x, 0, z)
    mesh.rotation.y = yaw
    mesh.addLODLevel(344, null)
    return { mesh, x, z, yaw, depth: elevation(x, z) }
  })
  return (time: number) => {
    for (const { mesh, x, z, yaw, depth } of boats) {
      const wave = (u: number, v: number) =>
        surfaceHeight(
          x + u * Math.cos(yaw) + v * Math.sin(yaw),
          z - u * Math.sin(yaw) + v * Math.cos(yaw),
          depth,
          time,
        )
      mesh.position.y =
        0.075 + 0.4 * wave(0, 0) + 0.15 * (wave(2, 0) + wave(-2, 0) + wave(0, 2) + wave(0, -2))
      mesh.rotation.z = (wave(2, 0) - wave(-2, 0)) * 0.176
      mesh.rotation.x = (wave(0, -2) - wave(0, 2)) * 0.146
    }
  }
}
