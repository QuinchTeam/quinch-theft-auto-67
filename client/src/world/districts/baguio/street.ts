import { furniture, sessionLamp, type Fixture } from "../../../../../shared/baguio/furniture.js"
import { Frame, concrete, fabric, light, metal, planks, woven } from "../../../rendering/frame.js"
import { type XYZ } from "../../../rendering/geometry.js"
import {
  at,
  beam,
  bench,
  bouquet,
  brass,
  canopy,
  column,
  cream,
  cycle,
  iron,
  lamp,
  parasol,
  planter,
  ring,
  roses,
  signboard,
} from "../../props/fixtures.js"
import type { Detail } from "../../../rendering/lod.js"
import { fan, vine } from "../../vegetation/foliage.js"
import { crate, guitar, mug, painting } from "../../props/merchandise.js"
import { picnic, rentalStand } from "./lake.js"
import { board } from "../../props/signs/baguio.js"
import { cab, jeepney } from "../../../vehicles/baguio.js"
import type { Feature } from "../../sites.js"

export function flag(f: Frame, x: number, y: number, z: number, h = 10) {
  column(f, x, y - 0.65, z, h + 0.65, 0.119, iron)
  f.oval([x, y + h, z], [0.21, 0.21, 0.21], brass)
  for (const [dy, hue] of [
    [0, 0xc92739],
    [1, 0x245285],
  ]) {
    f.panel(x + 2, y + h - 2.27 + dy, z, 4, 1, hue, fabric)
  }
  for (const dz of [-0.04, 0.04]) {
    f.face(
      [
        [x, y + h - 0.27, z + dz],
        [x + 1.75, y + h - 1.27, z + dz],
        [x, y + h - 2.27, z + dz],
      ],
      [0, 0, Math.sign(dz)],
      cream,
      fabric,
    )
    f.oval([x + 0.56, y + h - 1.27, z + dz * 2], [0.24, 0.24, 0.04], brass, 8, fabric)
  }
}

function cart(f: Frame, name: string, tint: number, close: boolean) {
  f.box(0, 0.4, 0, 3.42, 0.95, 1.85, tint, planks)
  f.box(0, 1.24, 0, 3.74, 0.15, 2.13, cream)
  for (const x of [-1.34, 1.34])
    for (const s of [-1, 1]) {
      f.oval([x, 0.46, s * 0.96], [0.47, 0.47, 0.116], iron, 9)
      f.oval([x, 0.46, s * 1.07], [0.29, 0.29, 0.039], brass, 7)
    }
  parasol(f, 0.06, 0.15, 0.08, 2.36, tint)
  board(f, name, 0, 0.51, -0.947, 1.97, 0.73)
  if (!close) return
  f.beam([1.64, 1.18, -0.81], [2.29, 1.03, -0.81], 0.079, iron)
  f.beam([1.64, 1.18, 0.81], [2.29, 1.03, 0.81], 0.079, iron)
  f.beam([2.29, 1.03, -0.81], [2.29, 1.03, 0.81], 0.079, iron)
  if (["Taho", "Kape", "Puto Bumbong", "Ice Cream"].includes(name)) {
    for (const x of [-1.21, -0.46, 0.46]) {
      const h = name === "Ice Cream" ? 0.36 : 0.68
      column(f, x, 1.38, 0, h, 0.329, 0xbbc2bf, metal)
      f.oval([x, 1.39 + h, 0], [0.37, 0.09, 0.37], 0xd5d4cc, 8, metal)
      f.oval([x, 1.51 + h, 0], [0.093, 0.09, 0.096], iron)
      if (name === "Puto Bumbong") column(f, x, 1.45 + h, 0, 0.34, 0.078, 0x80a044)
    }
    for (const z of [-0.56, 0.03, 0.59]) mug(f, 1.25, 1.39, z, cream)
  } else if (name === "Habi" || name === "Sundays" || name === "Chimes") {
    for (let i = 0; i < 8; i++) {
      const x = i * 0.42 - 1.47
      f.box(x, 1.39, -0.34, 0.39, 0.44, 0.56, roses[i % 6], woven)
      f.beam([x - 0.16, 1.75, -0.34], [x, 2.03, -0.34], 0.029, beam)
      f.beam([x + 0.16, 1.75, -0.34], [x, 2.03, -0.34], 0.029, beam)
    }
  } else if (name === "Fresh Corn") {
    for (const x of [-0.88, 0.88]) crate(f, x, 1.39, -0.19, 1.54, 0xffc42f, 2)
  } else for (const x of [-1, 1]) bouquet(f, x, 1.39, 0, tint)
}

export function arbor(f: Frame, tint: number, close: boolean) {
  for (const x of [-3.2, 3.2])
    for (const z of [-1.8, 1.8]) {
      f.box(x, -0.86, z, 0.36, 5.1, 0.36, beam)
      f.box(x, -0.68, z, 0.62, 1.22, 0.62, 0xbd966e, concrete)
      f.beam([x, 3.11, z], [x * 0.63, 4.22, z], 0.114, beam)
    }
  for (const z of [-1.8, 1.8]) f.box(0, 4.09, z, 7.92, 0.29, 0.29, beam)
  for (let i = -5; i <= 5; i++) {
    f.box(i * 0.72, 4.31, 0, 0.24, 0.28, 5.1, 0x8d4532)
    if (!close && i % 2) continue
    for (const z of [-1.84, 1.84]) {
      const x = i * 0.72
      const green = i % 2 ? 0x356937 : 0x568a3a
      fan(f, [x, 4.52, z], [0.82, 0.64, 1.01], green, close ? 1 : 0, i)
      if (close) {
        const end: XYZ = [x + 0.19, 3.53 + 0.31 * Math.cos(i * 4), z * 1.26]
        vine(f, [x, 4.51, z * 1.29], end, 0.41, green, 1, i % 3 ? tint : cream)
      }
    }
  }
}

// Catenary between the cast-iron posts on opposite sides of Session Road.
function garland(f: Frame, tint: number, close: boolean) {
  const point = (i: number): XYZ => [i * 1.5, 4.85 + 0.036 * i * i, 0]
  for (let i = -7; i < 7; i++) {
    f.beam(point(i), point(i + 1), 0.031, iron)
    const [x, y] = point(i)
    f.face([point(i), point(i + 1), [x + 0.75, y - 0.98, 0]], [0, 0, -1], roses[(i + 7) % 6], fabric)
    if (close) f.oval([x + 0.02, y - 0.16, 0], [0.118, 0.17, 0.118], cream, 5, light)
  }
  if (close) {
    for (let i = -3; i <= 3; i++) {
      const x = i * 2.7,
        y = 6.22 + 0.016 * x * x
      f.oval([x, y, 0], [0.32, 0.46, 0.32], i % 2 ? tint : brass, 8, light)
      f.beam([x, y + 0.4, 0], [x, 4.85 + 0.016 * x * x, 0], 0.019, iron)
    }
  }
}
function visibleAtMiddle({ kind }: Fixture) {
  return kind !== "bicycle" && kind !== "rack" && kind !== "easel"
}

export function furnitureModel(f: Frame, o: Fixture, detail: Detail) {
  const close = detail === 2,
    c = o.color,
    name = o.label
  if (!close) {
    if (!visibleAtMiddle(o)) return
    switch (o.kind) {
      case "lamp":
        f.box(0, -0.68, 0, 0.21, 7.4, 0.21, iron)
        f.box(0, 6.4, 0, 2.77, 0.2, 0.21, iron)
        for (const s of sessionLamp(o) ? [-1, 1] : [1]) f.box(s * 1.38, 5.5, 0, 0.59, 1, 0.59, cream, light)
        if (o.x === 1209.5) at(f.g, 0, 0, -10.5, -Math.PI / 2, (b) => garland(b, c, false))
        return
      case "bench":
        f.box(0, 0.36, 0, 3, 0.24, 0.9, beam)
        f.box(0, 0.48, 0.35, 3, 0.72, 0.19, beam)
        return
      case "cafe":
      case "cart":
        f.g.tube([0, 2.6, 0], [0, 3.63, 0], 2.39, 0.09, c, 10)
        f.box(0, 0.92, 0, 3.5, 0.44, 1.84, c)
        column(f, 0, 0, 0, 3.4, 0.19, beam)
        return
    }
  }
  switch (o.kind) {
    case "bench":
      bench(f, 0, 0, 0)
      break
    case "lamp": {
      const session = sessionLamp(o)
      lamp(f, true, session)
      if (!session) break
      if (o.x === 1209.5) at(f.g, 0, 0, -10.5, -Math.PI / 2, (b) => garland(b, c, true))
      const tint = roses[Math.abs(o.z) % 6]
      f.box(0, 4.98, 0, 2.82, 0.083, 0.094, brass)
      for (const s of [-1, 1]) {
        const x = s * 0.74
        f.panel(x, 2.28, 0, 1.14, 2.72, tint, fabric)
        for (let j = 0; j < 6; j++) {
          const a = (j * Math.PI) / 3
          f.oval([x + 0.33 * Math.sin(a), 4 + 0.33 * Math.cos(a), 0], [0.18, 0.18, 0.116], cream, 5)
        }
        f.oval([x, 4, 0], [0.18, 0.18, 0.19], brass)
        f.face(
          [
            [x - 0.57, 2.3, 0],
            [x + 0.57, 2.3, 0],
            [x, 1.86, 0],
          ],
          [0, 0, -1],
          tint,
          fabric,
        )
      }
      break
    }
    case "tub":
      f.box(0, -0.32, 0, 3.43, 0.35, 0.67, iron)
      planter(f, 0, 0, 0, 3.47, c, close)
      break
    case "cart":
      cart(f, name, c, close)
      break
    case "kiosk":
      rentalStand(f, name, c)
      if (close) {
        for (const s of [-1, 1]) {
          if (name === "Bikes" || name === "Skate Hire") {
            f.box(s * 1.7, 1.3, -0.1, 1.17, 0.42, 0.77, c, metal)
            for (const t of [-1, 1]) f.oval([s * 1.7 + t * 0.4, 1.33, -0.41], [0.16, 0.16, 0.16], iron)
          } else if (name === "Kape" || name === "Ice Cream") mug(f, s * 2, 1.29, -0.18, c)
          else if (name === "Fresh Corn") crate(f, s * 1.88, 1.29, -0.12, 1.59, 0xffc327, 2)
          else bouquet(f, s * 2.1, 1.31, 0, c)
        }
      }
      break
    case "cafe":
      picnic(f, c)
      break
    case "sign":
      column(f, 0, -0.6, 0, 4.18, 0.119, iron)
      f.oval([0, 3.62, 0], [0.21, 0.26, 0.21], brass)
      signboard(f, name, 0, 1.97, -0.16, 4.33, 1.38, c)
      at(f.g, 0, 0, 0, Math.PI, (b) => board(b, name, 0, 1.97, 0.03, 4.33, 1.38))
      break
    case "bicycle":
      cycle(f, 0, 0, 0, c)
      break
    case "rack":
      for (let i = -1; i <= 1; i++)
        at(f.g, i * 1.95, 0, 0, 0.21, (b) => cycle(b, 0, 0, 0, roses[(i + 3) % 6]))
      break
    case "jeep":
      jeepney(f, c, close)
      break
    case "taxi":
      cab(f, c, close)
      break
    case "busStop":
      for (const x of [-2.76, 2.76]) f.box(x, -0.54, 0.47, 0.19, 3.68, 0.19, iron)
      canopy(f, 0, 3.07, 0.52, 6.75, 2.5, c, cream, 8)
      signboard(f, name, 0, 2.08, 0.33, 5.2, 0.92)
      bench(f, 0, 0, -0.16, beam, 5.7)
      break
    case "flag":
      flag(f, 0, 0, 0)
      break
    case "stage":
      f.box(0, -0.65, 0, 8.41, 0.99, 4.64, beam, planks)
      for (const s of [-1, 1]) {
        f.box(s * 3.48, 0.34, -0.88, 1, 1.7, 0.83, iron)
        for (const h of [0.82, 1.6]) f.oval([s * 3.48, h, -1.33], [0.34, 0.34, 0.08], 0x181921, 8)
        f.box(s * 3.48, 0.34, 2, 0.14, 3.2, 0.16, beam)
      }
      guitar(f, 1.74, 0.37, -0.16, 0xd78537)
      signboard(f, "Sundays", 0, 1.9, 1.93, 5.65, 1.6, c)
      column(f, -0.28, 0.33, -1, 1.7, 0.046, iron)
      f.oval([-0.24, 2.05, -1], [0.21, 0.091, 0.081], iron)
      break
    case "easel":
      for (const x of [-0.68, 0.68]) f.beam([x, -0.41, -0.27], [0, 2.64, 0], 0.064, beam)
      f.beam([0, -0.46, 0.62], [0, 2.63, 0], 0.073, beam)
      f.box(0, 0.66, -0.31, 1.89, 0.11, 0.41, beam)
      painting(f, 0, 0.77, -0.27, 1.72, 1.42, c)
      break
    case "pergola":
      arbor(f, 0xbe4474, close)
      break
    case "signal":
      column(f, 0, -0.45, 0, 6.1, 0.123, iron)
      f.box(0, 3.57, 0, 0.94, 2.21, 0.55, iron)
      for (const [i, hue] of [0x317b52, 0xb58322, 0xd32b28].entries()) {
        const h = 4.03 + i * 0.67
        f.box(0, h + 0.263, -0.43, 0.75, 0.09, 0.61, iron)
        f.oval([0, h, -0.29], [0.28, 0.28, 0.113], hue, 8, i === (o.z < 0 ? 0 : 2) ? light : metal)
      }
      break
    case "statue":
      f.box(0, -0.56, 0, 3, 1.12, 3, 0x646975, concrete)
      f.box(0, 0.51, 0, 2.42, 2.24, 2.42, 0xc2b09a, concrete)
      signboard(f, "Baguio 2600", 0, 1.25, -1.24, 1.89, 0.91)
      f.oval([0, 3.42, 0], [1.07, 0.87, 0.63], c)
      f.oval([0, 4.64, -0.14], [0.62, 0.82, 0.64], c)
      f.oval([0, 5, 0], [0.69, 0.58, 0.65], 0x614731)
      f.oval([0, 4.55, -0.73], [0.12, 0.16, 0.145], c)
      for (const s of [-1, 1]) ring(f, s * 0.268, 4.73, -0.753, 0.187, 0.024, iron, true, 9)
      break
  }
}

// Group nearby objects under one draw call, leaving the rest of the city unloaded.
export function streetFeatures(): Feature[] {
  const blocks = new Map<number, Fixture[]>()
  for (const item of furniture) {
    const key = Math.floor(item.x / 52) * 100 + Math.floor(item.z / 52)
    const list = blocks.get(key) ?? []
    list.push(item)
    blocks.set(key, list)
  }
  return Array.from(blocks.values(), (items) => {
    const x = (Math.floor(items[0].x / 52) + 0.5) * 52,
      z = (Math.floor(items[0].z / 52) + 0.5) * 52
    return {
      name: "Street " + x + " " + z,
      minDetail: items.some(visibleAtMiddle) ? 1 : 2,
      x,
      y: 0,
      z,
      radius: 40,
      angle: 0,
      draw: (g, detail) => {
        if (!detail) return
        for (const item of items)
          at(g, item.x - x, item.y, item.z - z, item.angle, (f) => furnitureModel(f, item, detail))
      },
    }
  })
}
