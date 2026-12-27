import { marketRows, vendors } from "../../../../../shared/baguio/city.js"
import { landmarks } from "../../../../../shared/baguio/grade.js"
import { Frame, concrete, fabric, light, metal, planks, woven } from "../../../rendering/frame.js"
import {
  arch,
  at,
  beam,
  bouquet,
  brass,
  canopy,
  column,
  cream,
  iron,
  roof,
  signboard,
  site,
} from "../../props/fixtures.js"
import type { Detail } from "../../../rendering/lod.js"
import { crate, pottery } from "../../props/merchandise.js"
import { bloom, fan, stem } from "../../vegetation/foliage.js"

const green = 0x236449,
  rust = 0xac4535,
  indigo = 0x404e78,
  wood = 0xad753e
const cloth = [0x8e2335, 0x195a69, 0xd39232, 0x733565, 0x223d72, 0xd16146, 0x52947d, 0x776237]
const stalls = [
  0x448235, 0xd36a25, 0x306f5b, 0xc79226, 0xc63449, 0x735487, 0x734639, 0xd85679, 0x902e47, 0x44498a,
  0x946536, 0x385868, 0xe9a547, 0x824f2c, 0x92436e, 0xba523a,
]

// Each counter has three tiers. The produce, bundling and hanging displays identify its vendor.
function produce(f: Frame, id: number, x: number, y: number, z: number, j: number) {
  switch (id) {
    case 0:
    case 1:
    case 3:
    case 4:
      crate(
        f,
        x,
        y,
        z,
        1.87,
        [0x81b33c, 0xee8623, 0, 0xf5c443, 0xce2345][id],
        id === 1 ? 1 : id === 4 ? 0 : 2,
      )
      break
    case 2:
      f.box(x, y, z, 1.8, 0.16, 0.93, wood, planks)
      for (let i = -2; i <= 2; i++) {
        f.g.tube(
          [x + i * 0.32, y + 0.17, z - 0.51],
          [x + i * 0.32 + 0.14, y + 0.33, z + 0.51],
          0.115,
          0.103,
          i % 2 ? green : 0x6d9942,
          6,
        )
        f.box(x + i * 0.32 + 0.06, y + 0.15, z, 0.25, 0.22, 0.13, brass)
      }
      break
    case 5:
      for (const u of [-0.61, 0, 0.61]) {
        column(f, x + u, y, z, 0.69, 0.261, 0x673464)
        column(f, x + u, y + 0.23, z, 0.32, 0.27, cream)
        f.oval([x + u, y + 0.69, z], [0.28, 0.092, 0.28], brass)
        f.oval([x + u, y + 0.38, z - 0.27], [0.141, 0.11, 0.022], 0x9a4b94)
      }
      break
    case 6:
      f.g.tube([x, y, z], [x, y + 0.72, z], 0.43, 0.63, 0xcd9e5e, 8)
      f.oval([x, y + 0.74, z], [0.65, 0.23, 0.65], j % 2 ? 0x6a3724 : 0x473023, 7)
      for (let i = -1; i <= 1; i++) f.oval([x + i * 0.29, y + 0.93, z], [0.11, 0.09, 0.14], 0x8e5b37)
      break
    case 7:
      for (const u of [-0.39, 0.39]) bouquet(f, x + u, y, z, j % 2 ? 0xe1385d : 0xffbd22)
      break
  }
}
function crafts(f: Frame, id: number, x: number, y: number, z: number, j: number) {
  const tint = cloth[j]
  switch (id) {
    case 8:
      f.box(x, y, z, 1.22, 1.08, 0.61, tint, woven)
      f.box(x, y + 0.48, z, 1.24, 0.24, 0.64, brass, woven)
      arch(f, x, y + 1.07, z, 0.39, 0.5, beam, 0.071)
      f.face(
        [
          [x - 0.29, y + 0.6, z - 0.337],
          [x, y + 0.94, z - 0.337],
          [x + 0.29, y + 0.6, z - 0.337],
          [x, y + 0.26, z - 0.337],
        ],
        [0, 0, -1],
        cream,
      )
      break
    case 9:
      for (let i = 0; i < 4; i++) {
        f.box(x, y + i * 0.23, z, 1.76, 0.21, 1.09, cloth[(j + i) % 8], woven)
        f.box(x + 0.43, y + i * 0.23, z, 0.23, 0.22, 1.12, cream, woven)
      }
      break
    case 10:
      for (const u of [-0.53, 0, 0.53]) {
        f.g.tube([x + u, y, z], [x + u + 0.13, y + 0.86, z + 0.17], 0.29, 0.074, 0xd0a44d, 8)
        f.beam([x + u + 0.1, y + 0.68, z + 0.12], [x + u + 0.44, y + 2.31, z + 0.41], 0.063, beam)
        f.oval([x + u + 0.09, y + 0.57, z + 0.133], [0.168, 0.079, 0.175], tint)
      }
      break
    case 11:
      f.g.tube([x, y, z], [x, y + 0.83, z], 0.53, 0.64, 0xa5b7bd, 10, metal, metal)
      f.oval([x, y + 0.86, z], [0.67, 0.17, 0.67], 0xc3cece, 9, metal)
      f.oval([x, y + 1.06, z], [0.16, 0.12, 0.16], iron)
      for (const u of [-0.67, 0.67]) f.box(x + u, y + 0.58, z, 0.31, 0.11, 0.28, iron)
      break
    case 12:
      for (const u of [-0.37, 0.37]) {
        f.oval([x + u, y + 0.12, z], [0.32, 0.13, 0.53], beam)
        f.oval([x + u, y + 0.215, z - 0.17], [0.35, 0.27, 0.31], tint, 7)
        f.box(x + u, y + 0.38, z - 0.19, 0.55, 0.08, 0.11, brass)
      }
      break
    case 13:
      for (let i = 0; i <= 2; i++) {
        f.oval([x, y + i * 0.24 + 0.18, z], [0.69, 0.2, 0.6], i % 2 ? beam : wood, 8)
        f.oval([x, y + i * 0.24 + 0.29, z], [0.54, 0.11, 0.5], 0x69402a, 8)
      }
      break
    case 14:
      f.oval([x, y + 0.38, z], [0.61, 0.56, 0.55], tint, 8, woven)
      column(f, x, y + 0.11, z, 0.29, 0.61, cream, woven)
      f.oval([x, y + 0.98, z], [0.22, 0.25, 0.22], cream, 6)
      break
    case 15:
      pottery(f, x, y, z, 0.49, j % 2 ? 0xdf9451 : rust)
      pottery(f, x + 0.61, y, z - 0.23, 0.28, j % 2 ? green : 0x7f4733)
      break
  }
}

function stall(f: Frame, id: number, close: boolean) {
  const tint = stalls[id]
  f.box(0, -0.41, 0, 12, 1.61, 4, tint, planks)
  f.box(0, 1.17, 0, 12.11, 0.12, 4.16, cream)
  f.box(0, 1.26, 1.04, 11.77, 0.49, 1.45, wood, planks)
  for (const x of [-5.67, 5.67]) f.box(x, 1.22, 0, 0.22, 3.7, 0.23, beam)
  canopy(f, 0, 4.36, 1.96, 12.64, 4.51, tint, cream, 13)
  signboard(f, vendors[id], 0, 3.29, -2.63, 6.74, 1.6, tint)
  if (!close) {
    f.box(0, 1.27, 0, 10, 0.57, 2.39, tint)
    return
  }
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 2.18
    if (id < 8) produce(f, id, x, 1.29, -1.05, j)
    else crafts(f, id, x, 1.29, -1.05, j)
    if (id === 9 || id === 8 || id === 14 || id === 12) {
      f.panel(x, 1.62, 1.56, 1.95, 2.75, cloth[(j + id) % 8], fabric)
      for (const y of [1.96, 2.19, 3.71, 3.94]) f.panel(x, y, 1.461, 1.94, 0.13, brass, fabric)
    } else if (id === 7 || id === 10) {
      f.beam([x, 4.61, 0.84], [x, 3.48, 0.84], 0.024, iron)
      f.g.tube([x, 3.15, 0.84], [x, 3.67, 0.84], 0.45, 0.66, wood, 6)
      fan(f, [x, 3.6, 0.84], [0.86, 0.43, 0.8], green, 2, j)
      stem(f, [x, 3.6, 0.84], [x + 0.23, 3.99, 0.54], 0.036, green)
      bloom(f, [x + 0.23, 3.99, 0.54], 0.38, j, cloth[j], true)
    } else if (id < 8) produce(f, id, x, 1.74, 0.94, j + 1)
    else crafts(f, id, x, 1.74, 0.94, 6 - j)
  }
  for (const x of [-4.5, 4.5]) {
    f.beam([x, 4.14, -2.1], [x, 3.45, -2.1], 0.057, iron)
    f.oval([x, 3.32, -2.11], [0.21, 0.38, 0.22], 0xffd484, 6, light)
  }
}

function hall(f: Frame, detail: Detail, bazaar: boolean) {
  const tint = bazaar ? indigo : green,
    trim = bazaar ? brass : cream
  f.box(0, -0.28, 0, 65, 0.33, 39, 0xab8d69, concrete)
  f.box(0, 8.5, 0, 66, 0.5, 40, tint, metal)
  roof(f, 0, 9, 0, 68, 41, 3.2, bazaar ? 0x506b81 : rust)
  for (const side of [-1, 1]) {
    f.box(0, 7.39, side * 18.26, 65, 1.19, 0.4, trim)
    for (let j = -2; j <= 2; j++) {
      const x = j * 15,
        z = side * 18
      f.box(x, -0.5, z, 0.57, 9, 0.57, tint, metal)
      if (!detail) continue
      f.box(x, 0.01, z, 0.88, 1.46, 0.88, wood, planks)
      for (const h of [-1, 1]) {
        f.beam([x, 5.51, z], [x + h * 3.2, 7.91, z], 0.185, tint)
        f.beam([x, 5.54, z], [x, 8.47, z - side * 4.6], 0.177, tint)
      }
      if (j < 2) {
        arch(f, x + 7.5, 5.74, z, 7.43, 2.21, tint, 0.2)
        f.oval([x + 7.47, 7.18, z], [0.63, 0.88, 0.61], 0xeeaf59, 8, light)
      }
    }
    at(f.g, 0, 0, side * 20.26, side === 1 ? Math.PI : 0, (b) => {
      signboard(b, bazaar ? "Maharlika Bazaar" : "Public Market", 0, 6.89, -0.44, 21.42, 3.13, tint)
      for (const s of [-1, 1]) b.box(s * 15, 8, -0.6, 8, 0.27, 0.31, brass)
    })
  }
  if (!detail) return
  for (const item of marketRows) {
    at(f.g, item.x, 0, item.z, item.z > 0 ? 0 : Math.PI, (b) =>
      stall(b, item.id + (bazaar ? 8 : 0), detail === 2),
    )
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 7.5
    f.box(x, 8.03, 0, 0.31, 0.56, 37, tint)
    for (const z of [-9, 0, 9]) {
      f.beam([x, 8.41, z], [x, 6.6, z], 0.055, iron)
      f.g.tube([x, 6.28, z], [x, 6.86, z], 0.79, 0.1, tint, 8)
      f.oval([x, 6.17, z], [0.46, 0.25, 0.48], cream, 6, light)
    }
  }
  for (const end of [-1, 1]) {
    const face = new Frame(f.g, end, 32.4)
    signboard(face, bazaar ? "Maharlika Bazaar" : "Public Market", 0, 6.52, -0.17, 11.43, 2.55, tint)
  }
}
export function marketFeatures() {
  return [
    site(landmarks.market, (f, d) => hall(f, d, false)),
    site(landmarks.bazaar, (f, d) => hall(f, d, true)),
  ]
}
