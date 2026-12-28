import { coaches, overlook } from "../../../../../shared/baguio/city.js"
import { landmarks } from "../../../../../shared/baguio/grade.js"
import {
  Frame,
  concrete,
  glass,
  light,
  masonry,
  metal,
  plaster,
  planks,
  tile,
} from "../../../rendering/frame.js"
import {
  arch,
  at,
  beam,
  bench,
  brass,
  clockFace,
  column,
  cream,
  iron,
  planter,
  railing,
  ring,
  roof,
  signboard,
  site,
} from "../../props/fixtures.js"
import type { Detail } from "../../../rendering/lod.js"
import { border } from "../../vegetation/flowers/bed.js"
import { flag } from "./street.js"
import { coach } from "../../../vehicles/baguio.js"
import { roomPane } from "../../buildings/baguio/windows.js"

const ivory = 0xffedcd,
  ochre = 0xdbab6e,
  red = 0x96432b,
  jade = 0x285948,
  sky = 0x5a8997

// Deep painted casings stand proud of the stucco. The room projection lives
// at the back of the casing, behind the sash and the fanlight.
function fanlight(
  f: Frame, x: number, y: number, z: number, w: number, h: number, trim: number, close: boolean, arched = false,
) {
  f.panel(x, y, z - 0.027, w, h, trim)
  roomPane(f, x, y + 0.13, z - 0.054, w - 0.28, h - 0.27, Math.round(x + 60), trim, false)
  if (!close) return
  f.box(x, y - 0.14, z - 0.21, w + 0.43, 0.18, 0.49, cream, concrete)
  for (const s of [-1, 1]) f.box(x + s * (w / 2 - 0.115), y, z - 0.15, 0.14, h, 0.31, trim)
  const n = Math.ceil(w / 1.6)
  for (let i = 1; i < n; i++) f.box(x - w / 2 + (w * i) / n, y, z - 0.16, 0.076, h, 0.1, trim)
  f.box(x, y + h * 0.68, z - 0.2, w, 0.1, 0.11, trim)
  if (arched) arch(f, x, y + h * 0.81, z - 0.28, w / 2, h * 0.32, cream, 0.19)
}

function colonnade(f: Frame, x: number, z: number, h: number, r: number) {
  f.box(x, -0.29, z, r * 2.18, 1.81, r * 2.18, ochre, concrete)
  column(f, x, 1, z, h - 1, r, ivory)
  for (const rise of [1.28, 1.67, h - 1.12, h - 0.63]) column(f, x, rise, z, 0.24, r * 1.19, ochre)
  f.box(x, h - 0.57, z, r * 2.91, 0.57, r * 2.91, ivory, concrete)
}
function cityHall(f: Frame, detail: Detail) {
  const close = detail === 2
  f.box(0, -1.43, 5, 84, 20.93, 34, 0xdec195, plaster)
  for (const y of [1.42, 6.88, 12.39, 18.66]) f.box(0, y, 5, 84.82, 0.61, 34.72, ivory, concrete)
  f.box(0, 19.39, 5, 85, 0.56, 34.98, jade)
  f.box(0, 16, -15.93, 45, 1.56, 9.17, ivory, concrete)
  roof(f, 0, 17.49, -15.73, 46, 10, 4.65, jade)
  f.face(
    [
      [-22.9, 17.46, -20.79],
      [22.9, 17.46, -20.79],
      [0, 22.18, -20.79],
    ],
    [0, 0, -1],
    ochre,
  )
  for (const s of [-1, 1]) f.beam([0, 22.21, -20.84], [23 * s, 17.48, -20.84], 0.283, ivory)
  for (const x of [-20, -12, -4, 4, 12, 20]) colonnade(f, x, -19, 16, 0.72)
  signboard(f, "Baguio City Hall", 0, 15.47, -20.95, 29.71, 2.74, jade)
  if (detail) clockFace(f, 0, 19.86, -21, 1.53)
  flag(f, 0, 19.9, 1, 14)
  for (const side of [0, 1, 2, -1]) {
    const end = side % 2 !== 0
    const face = new Frame(f.g, side, end ? 42 : side === 0 ? 12 : 22)
    const bays = end ? 6 : 14
    for (let j = 0; j < bays; j++) {
      const x = (j - (bays - 1) / 2) * (end ? 5.39 : 5.91) + (end ? 5 * side : 0)
      for (let k = 0; k < 3; k++) {
        if (side === 0 && Math.abs(x) < 5 && k === 0) continue
        if (detail) fanlight(face, x, 2.09 + k * 5.48, -0.036, 4.31, 4.14, jade, close)
        else roomPane(face, x, 2.09 + k * 5.48, -0.037, 4.24, 4.08, j, jade, false)
      }
      if (detail) face.box(x + 2.71, 1.42, -0.1, 0.57, 17.3, 0.55, ivory, plaster)
    }
  }
  if (!detail) return
  f.box(0, 0.01, -12.06, 11.74, 6.69, 0.59, beam, planks)
  for (const x of [-3.6, 0, 3.6]) fanlight(f, x, 0.28, -12.45, 3.36, 5.72, brass, close, true)
  for (const s of [-1, 1]) {
    border(f, s * 31, -14.25, 15, 2.4, red, close)
    at(f.g, s * 31, 0, -17.18, 0, (b) => bench(b, 0, 0, 0, beam, 5.84))
    flag(f, s * 23, -0.43, -20.31, 13)
  }
}

function palace(f: Frame, detail: Detail) {
  const close = detail === 2
  f.box(0, -1.4, 4, 61, 17, 36, ivory, plaster)
  roof(f, 0, 15.6, 4, 63, 37.71, 4.8, red)
  for (const h of [1.32, 7.49, 14.74]) f.box(0, h, 4, 62, 0.56, 36.61, ochre, concrete)
  f.box(0, 11.19, -19, 23.77, 1.11, 10, ivory)
  at(f.g, 0, 12.26, -19, Math.PI / 2, (r) => roof(r, 0, 0, 0, 12, 24.62, 4.84, red))
  f.face(
    [
      [-12.3, 12.3, -25.1],
      [12.3, 12.3, -25.1],
      [0, 17.13, -25.1],
    ],
    [0, 0, -1],
    ivory,
  )
  for (const s of [-1, 1]) {
    f.beam([s * 12.36, 12.35, -25.26], [0, 17.17, -25.26], 0.28, red)
    for (const u of [6, 10]) colonnade(f, s * u, -22, 11.2, 0.58)
    for (const x of [6, 18, 30]) {
      const u = s * x
      f.box(u, -1.72, -33, 1.49, 7.47, 1.48, ivory, masonry)
      f.box(u, 5.54, -33, 1.93, 0.39, 1.94, ochre)
      f.oval([u, 6.47, -33], [0.55, 0.63, 0.55], brass, 8)
    }
  }
  flag(f, 0, 20.26, 4)
  if (!detail) return
  for (const s of [-1, 1]) {
    const wall = new Frame(f.g, s, 30.53)
    for (let x = -2; x <= 2; x++)
      for (const y of [1.91, 8.69]) fanlight(wall, s * 4 + x * 6.6, y, 0, 4.25, 5.19, jade, close, y < 4)
    for (let j = 0; j < 5; j++) {
      const x = (j * 5.86 + 4.9) * s
      for (const y of [1.91, 8.69]) {
        if (j !== 0) fanlight(f, x, y, -14.06, 3.91, 4.81, jade, close, true)
        fanlight(new Frame(f.g, 2, 22.05), x, y, 0, 4, 4.81, jade, close)
      }
      if (close && j > 1) planter(f, x, 1.27, -14.57, 4.2, 0xd95451)
    }
    for (const x of [12, 24]) {
      const u = x * s
      for (const y of [0.46, 1.29, 3.72]) f.box(u, y, -33, 12, 0.17, 0.19, iron)
      for (let i = -7; i <= 7; i++) {
        const v = u + i * 0.76,
          h = 4.09 + 0.45 * Math.cos(i * 0.42)
        f.box(v, -0.37, -33, 0.091, h + 0.39, 0.11, iron)
        if (close) f.g.tube([v, h, -33], [v, h + 0.52, -33], 0.19, 0, brass, 5)
      }
      if (close) for (let i = -2; i <= 2; i++) ring(f, u + 2.24 * i, 2.48, -33, 0.87, 0.055, iron, true, 12)
    }
    at(f.g, s * 30, 0, -23.5, (s * Math.PI) / 2, (b) => {
      for (const h of [0.44, 1.32, 3.6]) b.box(0, h, 0, 19, 0.17, 0.17, iron)
      for (let j = -12; j <= 12; j++) b.box(j * 0.76, -0.53, 0, 0.15, 4.51, 0.15, iron)
    })
  }
  f.box(0, 0.12, -14.17, 7.9, 6.72, 0.69, beam, planks)
  for (const x of [-1.87, 1.87]) fanlight(f, x, 0.89, -14.56, 3.25, 5.27, brass, true, true)
  signboard(f, "The Mansion", 0, 11.37, -25.48, 13.54, 2.44)
  f.oval([0, 14.88, -25.31], [1.17, 1.17, 0.24], brass, 9)
  for (const s of [-1, 1]) signboard(f, "The Mansion", s * 12, 1.65, -33.33, 7.52, 1.84)
}

function reflectingPool(f: Frame, detail: Detail) {
  f.box(0, -0.54, 0, 77, 0.97, 11, 0xc8aa83, masonry)
  for (const side of [-1, 1]) {
    f.box(0, 0.41, side * 5.21, 77, 0.31, 0.62, 0xac977c, masonry)
    f.box(38.19 * side, 0.41, 0, 0.63, 0.31, 11, 0xac977c, masonry)
    f.box(0, 0.71, side * 5.21, 77, 0.096, 0.62, cream, concrete)
    f.box(38.19 * side, 0.7, 0, 0.63, 0.11, 11, cream, concrete)
    if (!detail) continue
    for (let i = -3; i <= 3; i++) {
      const x = i * 10.69
      at(f.g, x, 0, side * 8.96, side > 0 ? 0 : Math.PI, (t) => bench(t, 0, 0, 0, beam, 4.4))
      if (detail === 2) border(f, x + 4.91, 8.86 * side, 4.39, 1.73, side > 0 ? 0xe64c73 : 0xf8d971, true)
    }
  }
}

function view(f: Frame, detail: Detail) {
  for (const x of [-11, 11])
    for (const z of [-5, 9]) {
      column(f, x, -0.88, z, 9, 0.36, beam)
      f.box(x, -0.27, z, 1.11, 1.49, 1.11, 0x916a54, masonry)
      f.beam([x, 5, z], [x * 0.63, 8.14, z], 0.22, beam)
      f.beam([x, 5, z], [x, 8.14, 2 + z * 0.51], 0.22, beam)
    }
  f.box(0, 8, 2, 23, 0.51, 16, beam, planks)
  roof(f, 0, 8.48, 2, 26, 18.34, 5.47, 0x904128, tile)
  signboard(new Frame(f.g, -1, 12.11), "Mines View", -2, 5.46, -0.04, 11.61, 2.53)
  const x = overlook.x - landmarks.view.x
  f.box(x, -0.23, 2, overlook.width, 0.46, 13, 0xa5693b, planks)
  for (let j = -2; j <= 2; j++) {
    const u = x + j * 8
    for (const z of [-3, 7]) column(f, u, -17, z, 17.22, 0.36, beam)
  }
  if (!detail) return
  for (const s of [-1, 1]) {
    railing(f, x, 0.23, 2 + s * 6.45, 35, 1.13, beam)
    bench(f, -3, 0, 2 + s * 5.62, beam, 7.2)
    const u = x + 15.7,
      z = 2 + s * 3
    column(f, u, 0.22, z, 1.5, 0.16, iron)
    f.g.tube([u - 0.86, 1.76, z], [u + 0.71, 1.98, z], 0.18, 0.32, 0xbcaa83, 9)
    f.oval([u + 0.72, 1.98, z], [0.117, 0.35, 0.35], iron, 10)
    f.oval([u + 0.788, 1.98, z], [0.092, 0.31, 0.31], sky, 10, glass)
  }
  railing(new Frame(f.g, 1, x + 17.47), 2, 0.23, 0, 13, 1.14, beam)
}

const busLines = [
  ["Pines Line", 0x303e87, 0xf6c84c],
  ["The Valley", jade, 0xe2c673],
  ["Day Trip", sky, 0xa3372b],
  ["Uphill", 0xc03939, 0xf88737],
] as const
function terminal(f: Frame, detail: Detail) {
  const close = detail === 2
  f.box(0, -0.74, 11, 77, 8.54, 12, ivory, plaster)
  f.box(0, 6.64, 0, 81, 0.46, 13, sky, metal)
  f.box(0, 7.21, 11, 78, 1, 13, red, metal)
  for (const x of [-38, -21, 0, 21, 38]) f.box(x, 0, -5.4, 0.62, 6.68, 0.62, jade, metal)
  signboard(f, "Baguio Terminal", 0, 6.68, -6.61, 18.51, 2.96)
  signboard(new Frame(f.g, 2, 17.21), "Baguio Terminal", 0, 4.84, -0.18, 18.51, 2.96)
  for (const [i, x] of coaches.entries()) {
    const [name, tint, stripe] = busLines[i]
    if (!detail) {
      f.box(x, 0.26, -10, 4.6, 4.39, 14.5, tint, metal)
      continue
    }
    at(f.g, x, 0, -10, -0.19, (b) => coach(b, name, tint, stripe, close))
    fanlight(f, x, 1.14, 4.94, 10.51, 3.1, jade, close)
    signboard(f, name, x, 4.33, 4.77, 7.62, 1.66, tint)
    signboard(f, name, x, 5.28, -6.68, 6.56, 1.81, tint)
    bench(f, x, 0, 3.87, beam, 11.4)
    for (const s of [-1, 1]) {
      f.box(x + s * 6.4, 0.07, 4.87, 0.28, 6.57, 0.46, tint)
      f.box(x + s * 5.94, 6.36, -2, 2.46, 0.28, 0.54, cream, light)
      fanlight(new Frame(f.g, 2, 17.01), x + s * 3, 0.93, 0, 5, 3.27, jade, close)
    }
  }
}

export function civicFeatures() {
  const l = landmarks
  return [
    site(l.cityHall, cityHall),
    site(l.mansion, palace),
    site(l.wright, reflectingPool),
    site(l.view, view, 49),
    site(l.terminal, terminal),
  ]
}
