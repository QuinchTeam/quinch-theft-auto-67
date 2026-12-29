import {
  columns, floorRise, gallery, guestWings, terraceLip, terraceY,
} from "../../../../../shared/palawan/resort.js"
import { resort } from "../../../../../shared/palawan/survey.js"
import { Frame, fabric, glass, light, metal, planks, sawali, tile, woven } from "../../../rendering/frame.js"
import type { Detail } from "../../../rendering/lod.js"
import { glazingCoordinates, patterns } from "../../../rendering/materials/fenestration.js"
import { TAU } from "../../../rendering/geometry.js"
import type { RegionalSite } from "../../sites.js"
import { fan, vine } from "../../vegetation/foliage.js"
import { board, brass, canopy, coral, dark, jade, lantern, local, pearl, rattan, teak, teal } from "./kit.js"

const sides = [-1, 1]

// Capiz lights and louvres sit behind the balcony edge. The shade of a
// continuous teak arcade ties the shorter end pavilions to the tall wings.
function wing(b: (typeof guestWings)[number], d: Detail) {
  return local((f) => {
    const { width: w, depth, floors, rooms } = b
    const tall = floors * floorRise, pitch = w / rooms, front = depth / 2
    f.box(0, -0.5, 0, w - 0.04, tall + 0.5, depth, pearl, 0)
    // Keep the night light map aligned with the real balcony dividers.
    for (const side of [0, 2]) {
      const face = new Frame(f.g, side, front + 0.075)
      const first = f.g.colors.length, tint = side ? 0x325454 : 0x527573
      face.panel(0, 0, 0, w - 0.04, tall, tint, patterns.balcony.kind)
      glazingCoordinates(face, first, tint, b.x < 0 ? 0 : rooms, 0, rooms, floors)
    }
    for (let i = 0; i < floors; i++) {
      const y = i * floorRise
      f.box(0, y + floorRise - 0.2, front + 1.14, w, 0.2, 2.28, pearl, 0)
      if (!d) continue
      f.box(0, y + floorRise - 0.34, front + 2, w, 0.145, 0.22, teak)
      f.box(0, y + 1.07, front + 2.16, w, 0.078, 0.098, rattan)
      f.box(0, y + 0.09, front + 2.16, w, 0.17, 0.11, dark)
      for (const s of sides) {
        f.box(s * w / 2, y + 0.39, 0, 0.08, 2.41, 0.77 * depth, teal, glass)
        for (let k = -2; k <= 2; k++) f.box(s * w / 2, y, 2.84 * k, 0.33, floorRise, 0.29, teak)
      }
      for (let j = 0; j < rooms; j++) {
        const x = (j + 0.5) * pitch - w / 2
        f.box(x, y, front + 0.11, 0.11, 3, 0.093, dark)
        f.box(x, y + 2.63, front + 0.12, pitch - 0.17, 0.55, 0.21, rattan, sawali)
        f.box(x - pitch / 2 + 0.21, y, -front - 0.12, 0.79, floorRise, 0.39, pearl, 0)
        if (d < 2) continue
        const blind = (i * 13 + j * 7 + floors) % 5
        if (blind < 3)
          f.box(x + (blind - 1) * 0.97, y + 0.08, front + 0.097, blind === 1 ? 3.7 : 1.8, 2.54, 0.027,
            blind === 1 ? 0xc89e62 : 0xd5c199, fabric)
        f.box(x - pitch * 0.41, y + 1.86, front + 0.365, 0.15, 0.62, 0.157, 0xffd18c, light)
        for (let k = -4; k <= 4; k++) f.box(x + k * pitch / 10, y + 0.18, front + 2.16, 0.046, 0.9, 0.056, dark)
        if (blind === 2 || blind === 4) {
          f.box(x - 1.47, y, front + 1.69, 1.2, 0.43, 0.57, teak)
          fan(f, [x - 1.47, y + 0.38, front + 1.69], [0.83, 0.91, 0.64], 0x7f9f37, 1, x)
        }
      }
    }
    for (let j = 0; j <= rooms; j++) {
      const x = j * pitch - w / 2
      f.box(x, -0.06, front + 1.1, 0.25, tall, 2.2, teak)
      if (d) f.box(x, 0, front + 2.2, 0.18, tall, 0.22, 0xc89558)
    }
    canopy(f, 0, tall, 0.8, w + 2.48, depth + 4.86, 3.91, 0x21655e, d, tile)
    if (d) {
      canopy(f, 0, tall + 2.3, 0.8, w - 4.48, depth - 6.2, 2.84, jade, d, tile)
      if (d === 2) for (const s of sides)
        vine(f, [s * (w / 2 - 0.23), tall, front + 2.6],
          [s * (w / 2 - 0.42), tall - 6.3, front + 2.42], 0.51, 0x42672c, 2, 0xd45778)
    }
  })
}

function veranda(f: Frame, d: Detail) {
  f.box(0, terraceY - 0.34, (terraceLip - 13) / 2, 38.4, 0.34, 13 + terraceLip, rattan, planks)
  for (const s of sides) {
    const x = s * gallery.x
    if (!d) {
      f.beam([x, 0, gallery.foot], [x, terraceY, terraceLip], 0.78, teak)
      continue
    }
    const { count, rise, run, width, foot } = gallery
    for (let i = 0; i < count; i++) {
      const z = foot - (i + 0.5) * run, y = (i + 1) * rise
      f.box(x, y - 0.31, z, width, 0.31, run, i % 2 ? 0xb07847 : 0xbd8b58)
      if (d === 2) f.box(x, y - 0.047, z + run / 2, width, 0.053, 0.06, brass, metal)
    }
    for (const h of [-1, 1]) {
      const u = x + h * width / 2
      f.beam([u, 0.98, foot], [u, terraceY + 0.98, terraceLip], 0.068, dark)
      f.beam([u, -0.14, foot], [u, terraceY - 0.14, terraceLip], 0.17, teak)
      for (let j = 0; j <= count; j += 2)
        f.box(u, j * rise - 0.12, foot - j * run, 0.086, 1.14, 0.086, teak)
    }
    for (const [z, u] of [[terraceLip - 0.12, 7.1], [-12.78, 9.5]]) {
      f.box(s * u, terraceY + 0.97, z, 14.2, 0.098, 0.123, dark)
      for (let j = -7; j <= 7; j++) {
        f.box(s * u + j, terraceY, z, 0.092, 0.98, 0.096, rattan)
        if (d === 2 && j < 7) {
          f.beam([s * u + j, terraceY, z], [s * u + j + 1, terraceY + 1, z], 0.032, brass)
          f.beam([s * u + j, terraceY + 1, z], [s * u + j + 1, terraceY, z], 0.032, brass)
        }
      }
    }
  }
}

// A flared double roof frames the view from the jetty. Keep the long
// sightline through reception open below the hanging shell lanterns.
function lobby(d: Detail) {
  return local((f) => {
    f.box(0, -0.23, 0, 38.4, 0.252, 27.5, 0xe9d2a4, tile)
    canopy(f, 0, 9.82, 0, 40.8, 29, 6.39, 0x29796d, d, tile)
    canopy(f, 0, 13.14, -0.9, 30.7, 18.83, 5.19, jade, d, tile)
    veranda(f, d)
    for (const x of columns) for (const z of [-11.3, 10.8]) {
      f.box(x, 0, z, 0.76, 9.9, 0.76, teak)
      if (d) {
        for (const y of [0.06, 1.32, 7.77, 8.63, 9.36]) f.box(x, y, z, 0.88, 0.13, 0.88, brass, metal)
        for (const s of sides) {
          f.beam([x, 7.7, z], [x + 2.8 * s, 9.81, z], 0.19, rattan)
          f.beam([x, 7.7, z], [x, 9.81, z + 2.84 * s], 0.19, rattan)
        }
      }
    }
    for (const s of sides) {
      f.box(10 * s, 0.05, 5.2, 4.7, 0.38, 1.1, teak)
      f.box(10 * s, 0.39, 5.2, 4.56, 0.18, 1, pearl, woven)
      f.box(10 * s, 0.52, 4.77, 4.63, 0.48, 0.22, pearl, woven)
      if (d) for (const a of sides)
        f.box(10 * s + a * 1.64, 0.57, 5.02, 0.56, 0.52, 0.29, a < 0 ? coral : teal, fabric)
    }
    f.box(0, 0, -3, 9.6, 3.94, 0.38, teak, sawali)
    f.box(0, 0, -0.5, 7.4, 1.14, 1.32, jade, sawali)
    f.box(0, 1.11, -0.5, 7.62, 0.083, 1.41, pearl, 0)
    if (!d) return
    board(f, "PALAWAN GRAND", 0, 7.31, 13.79, 0.248, 1, jade, 0xffd489)
    board(f, "MABUHAY", 0, 2.27, -2.71, 0.119, 1)
    for (let i = -10; i <= 10; i++)
      f.box(i * 1.9, 9.51, 0, 0.19, 0.31, 28.3, rattan)
    for (const z of [-11.3, 10.8, 13.8])
      f.box(0, 9.01, z, 40.3, 0.51, 0.31, teak)
    for (const s of sides) {
      lantern(f, 10 * s, 9.6, 6.1, 4.9, 0.61, d)
      lantern(f, 10 * s, 9.6, -9, 2.2, 0.39, d)
    }
    for (let i = 0; i < (d === 2 ? 14 : 7); i++) {
      const a = TAU * i / 7 + (i > 6 ? 0.41 : 0), r = i < 7 ? 2.75 : 1.43
      lantern(f, Math.sin(a) * r, 9.67, 5.9 + r * Math.cos(a), 3.6 + 0.19 * i, 0.32, d)
    }
    if (d === 2) {
      for (let i = 0; i < 24; i++) {
        const a = i * TAU / 24, b = a + TAU / 48, r = i % 3 === 0 ? 3.36 : 2.49
        f.face([[0, 0.032, 6.6], [r * Math.cos(a), 0.032, 6.6 + r * Math.sin(a)],
          [1.71 * Math.cos(b), 0.032, 6.6 + 1.71 * Math.sin(b)]], [0, 1, 0], i % 3 ? brass : teal, tile)
      }
      for (let i = -8; i <= 8; i++) f.box(i * 0.42, 0.08, 0.18, 0.061, 1.02, 0.061, brass, metal)
    }
  })
}

export const hotelSites: RegionalSite[] = [
  { ...resort, name: "Palawan Grand • Arrival hall", radius: 26, model: lobby },
  ...guestWings.map((b) => ({
    x: resort.x + b.x, y: resort.y, z: resort.z + b.z, radius: b.width * 0.74,
    name: "Palawan Grand • " + (b.x < 0 ? "Amihan" : "Habagat") + (b.floors > 3 ? " wing" : " pavilion"),
    model: (d: Detail) => wing(b, d),
  })),
]
