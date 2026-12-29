import { elevation, randomSequence, type Building } from "../../../../../shared/terrain.js"
import { gallery, hipRun, leanTo, upperFloor, worldPoint } from "../../../../../shared/village.js"
import { backDeck } from "../../../../../shared/surfaces.js"
import {
  Frame,
  concrete,
  glass,
  light,
  masonry,
  metal,
  planks,
  plaster,
  sawali,
  thatch,
  tile,
  wood,
} from "../../../rendering/frame.js"
import { Geometry } from "../../../rendering/geometry.js"
import { patterns, roomWindow } from "../../../rendering/materials/fenestration.js"
import {
  chair,
  charcoal,
  condenser,
  drum,
  iron,
  ivory,
  line,
  paint,
  pick,
  planter,
  rail,
  shadeRoof,
  timber,
  type Random,
} from "../../props/household.js"
import { shopSigns } from "../../props/signs/atlas.js"
import { sign } from "../../props/signs/panel.js"
import { kiosk } from "./shopfront.js"

import { families } from "../../../../../shared/households.js"
import { paintwork } from "./palette.js"
import { household } from "./residents.js"
import { entrance, opening, windowStyle } from "./windows.js"
import { highWater } from "./anod.js"
import { periodFacade, pictureHouse, church, streetGable, cornice } from "./fronts.js"

const lumber = [0x856045, 0x9a765c, 0xb38b5f, 0x6b523c, 0x967059, 0x6e6656, 0x8b7d66]

function finishes(b: Building) {
  const c = paintwork(b)
  const finish =
    b.form === "bamboo"
      ? sawali
      : b.form === "shed"
        ? metal
        : b.form === "stone"
          ? masonry
          : b.form === "cottage"
            ? planks
            : b.river
              ? wood
              : concrete
  return {
    ...c,
    finish,
    paint: paint[b.seed % paint.length],
    edge: b.form === "bamboo" || b.form === "shed" ? c.wood : b.form === "stone" ? 0xe8c993 : ivory,
    window: [0x213b45, 0x295063, 0x29434c, 0x3a544f, 0x423d34][b.seed % 5],
  }
}
type Finish = ReturnType<typeof finishes>

function windowBay(
  f: Frame,
  x: number,
  y: number,
  w: number,
  h: number,
  c: Finish,
  r: Random,
  detail: boolean,
  unit: number,
  level: number,
) {
  const slatted = r() >= 0.11
  f.panel(x, y - 0.104, -0.038, w + 0.196, h + 0.2, charcoal)
  roomWindow(f, x, y, -0.061, w, h, c.window, unit, level, slatted ? patterns.shutters : patterns.home)
  if (!detail) return
  const frame = r() < 0.53 ? c.edge : charcoal
  f.box(x, y - 0.16, -0.132, w + 0.34, 0.132, 0.31, frame, concrete)
  f.panel(x, y, -0.082, 0.074, h, frame)
  f.panel(x, y + h * 0.65, -0.092, w, 0.044, frame)
  if (r() < 0.64) {
    const n = Math.floor(w / 0.237)
    for (let i = 1; i < n; i++) f.panel(x + w * (i / n - 0.5), y - 0.05, -0.103, 0.032, h + 0.09, charcoal)
    for (const dy of [0.21, 0.87]) f.panel(x, y + dy, -0.108, w + 0.06, 0.043, charcoal)
  }
  if (r() < 0.37) {
    f.box(x, y + h + 0.158, -0.214, w + 0.45, 0.091, 0.48, c.edge, metal)
    for (const s of [-1, 1])
      f.beam(
        [x + s * w * 0.45, y + h - 0.195, -0.09],
        [x + s * w * 0.45, y + h + 0.15, -0.407],
        0.035,
        charcoal,
      )
  } else if (r() < 0.29) condenser(f, x, y - 0.86)
  if (slatted && r() < 0.3) f.panel(x - w * 0.32, y, -0.071, w * 0.295, h, c.paint)
}

function door(f: Frame, x: number, y: number, c: Finish, detail: boolean) {
  f.panel(x, y, -0.087, 1.61, 2.84, charcoal)
  f.panel(x, y + 0.04, -0.113, 1.397, 2.63, c.trim, planks)
  if (!detail) return
  f.box(x, y - 0.31, -0.26, 1.9, 0.358, 0.55, 0x948c7e, concrete)
  f.panel(x, y + 1.65, -0.125, 1.14, 0.769, 0x30454e, glass)
  for (const t of [-1, 0, 1]) f.panel(x + 0.326 * t, y + 1.65, -0.137, 0.041, 0.772, ivory)
  f.panel(x, y + 2.09, -0.146, 1.14, 0.04, ivory)
  f.box(x + 0.532, y + 1.03, -0.185, 0.086, 0.29, 0.133, 0xd9be84)
  f.box(x, y + 2.85, -0.214, 1.84, 0.11, 0.46, c.edge, concrete)
}

function patchwork(f: Frame, x: number, y: number, w: number, h: number, r: Random) {
  for (let i = 0; i < Math.floor(w / 1.32); i++) {
    const u = x - w / 2 + 0.59 + (w - 1.2) * r(),
      v = y + r() * (h - 1.55)
    const sheet = r() < 0.5
    f.panel(
      u,
      v,
      -0.012 - i * 0.002,
      0.46 + r() * 0.68,
      0.46 + r() * 0.94,
      pick(sheet ? iron : lumber, r),
      sheet ? metal : planks,
    )
  }
  for (const s of [-1, 1]) {
    const u = x + s * (w / 2 - 0.117)
    f.box(u, y, -0.04, 0.123, h, 0.135, pick(lumber, r), wood)
  }
  const start = x - w / 2 + 0.21
  f.beam([start, y + 0.43, -0.11], [start + 1.16, y + 1.43, -0.105], 0.054, timber)
  f.box(x, y + h - 0.2, -0.112, w, 0.123, 0.12, pick(lumber, r))
}

function upperGallery(
  f: Frame,
  balcony: NonNullable<ReturnType<typeof gallery>>,
  y: number,
  c: Finish,
  r: Random,
) {
  const { center: x, span, depth: d } = balcony
  f.box(x, y - 0.21, -d / 2, span + 0.16, 0.21, d + 0.08, c.edge, concrete)
  f.box(x, y - 0.244, -d, span + 0.27, 0.095, 0.16, c.trim, plaster)
  rail(f, x, y, -d + 0.03, span, c.trim)
  for (const s of [-1, 1]) {
    const end = x + (s * span) / 2
    f.box(end, y + 0.952, -d / 2, 0.07, 0.07, d, c.trim, plaster)
    f.box(end, y + 0.08, -d / 2, 0.055, 0.26, d, c.trim, plaster)
    f.beam([end, y - 0.88, -0.069], [end, y - 0.2, -d + 0.08], 0.073, c.trim)
  }
  if (r() < 0.6) line(f, x, y + 2.18, -d + 0.1, span - 0.25, r)
  else {
    planter(f, x - span * 0.37, y, -d * 0.57, r)
    if (span > 3.8) chair(f, x + span * 0.22, y, -d * 0.47, ivory)
  }
}

function facade(g: Geometry, b: Building, c: Finish, side: number, level: number, detail: boolean) {
  const upper = level === b.storeys - 1 && !!b.terrace
  const zone = upper ? upperFloor(b) : { x: 0, z: 0, width: b.width, depth: b.depth }
  const w = side % 2 ? zone.depth : zone.width
  const mid = [zone.x, zone.z, -zone.x, -zone.z][side]
  const edge = [
    zone.depth / 2 - zone.z,
    zone.width / 2 + zone.x,
    zone.depth / 2 + zone.z,
    zone.width / 2 - zone.x,
  ][side]
  const f = new Frame(g, side, edge)
  const floor = 0.32 + b.floor * level
  const r = randomSequence(b.seed + side * 9901 + level * 313)
  const store = families[b.household].board >= 0
  if (c.area === "storm" && !level && detail) highWater(f, b, side, w)
  if (side === 0 && (b.kind === "cinema" || b.kind === "chapel")) return
  if (periodFacade(f, b, c, mid, w, side, level, floor, detail)) return
  if (b.river && detail && (b.form === "shed" || b.household === "wash"))
    patchwork(f, mid, floor - 0.14, w, b.floor + 0.1, r)
  if (!detail && b.river) {
    f.panel(mid - w * 0.23, floor + 0.23, -0.023, w * 0.33, b.floor - 0.61, pick(iron, r), metal)
    f.panel(mid, floor + b.floor - 0.24, -0.085, w, 0.143, timber)
  }
  if (!detail && !b.river) f.panel(mid, floor + b.floor - 0.36, -0.07, w, 0.239, c.edge)
  if (detail && !b.river) {
    f.box(mid, floor + b.floor - 0.327, -0.07, w + 0.14, 0.245, 0.21, c.edge, plaster)
    if (level === 0 && side !== 0) f.box(mid, 0.45, -0.062, w, 0.19, 0.17, c.trim, plaster)
    for (const s of [-1, 1])
      f.box(mid + s * (w / 2 - 0.105), floor, -0.067, 0.211, b.floor - 0.11, 0.171, c.edge, concrete)
    if (r() < 0.54)
      f.beam(
        [mid - w / 2 + 0.29, floor - 0.33, -0.184],
        [mid - w / 2 + 0.29, floor + b.floor, -0.184],
        0.062,
        0xa7a99a,
      )
  }
  if (!level && side === 0) {
    if (store) {
      const board = families[b.household].board
      door(f, -w * 0.291, 0.166, c, detail)
      kiosk(f, w, board, shopSigns.get(b.id) ?? board, c.trim, detail, r)
      return
    }
    if (!entrance(f, b, c, detail)) door(f, 0, 0.147, c, detail)
    if (detail && b.kind !== "chapel" && b.storeys === 1 && !b.river)
      shadeRoof(f, 0, 3.09, Math.min(w - 0.35, 4.7), 1.38, c.roof, false)
    if (b.kind === "chapel") sign(f, 28, 0, 3.39, -0.192, 3.43, 1.08)
  }
  const firstRoom = (b.seed % 29) + side * 5
  if (!level && side === 2 && backDeck(b)) {
    door(f, 0, 0.233, c, detail)
    if (w > 5.2) windowBay(f, -w * 0.315, 1.273, 1.08, 1.09, c, r, detail, firstRoom, level)
    return
  }
  const bays =
    side === 0 ? Math.max(1, 2 * Math.floor((w - 0.98) / 5.38) + 1) : Math.max(1, Math.round(w / 3.69))
  const bay = w / bays
  const balcony = side === 0 && gallery(b, level)
  const style = windowStyle(b, c, side, level)
  for (let j = 0; j < bays; j++) {
    const x = mid + (j - (bays - 1) / 2) * bay
    if (side === 0 && j === (bays - 1) / 2) {
      if (!level || b.kind === "chapel") continue
      if (balcony || upper) {
        door(f, x, floor, c, detail)
        continue
      }
    }
    const width = Math.min(bay * 0.64, b.river ? 1.4 : 2.46)
    if (side !== 0 && r() < 0.13) continue
    const height = b.river ? 1.19 : 1.62
    if (style) opening(f, style, c, x, floor + 0.82, width, height, detail, firstRoom + j, level)
    else windowBay(f, x, floor + 0.82, width, height, c, r, detail, firstRoom + j, level)
  }
  if (!detail) {
    if (balcony) {
      f.box(
        balcony.center,
        floor - 0.19,
        -balcony.depth / 2,
        balcony.span,
        0.19,
        balcony.depth,
        c.edge,
        plaster,
      )
      f.panel(balcony.center, floor + 0.75, -balcony.depth, balcony.span, 0.18, c.trim)
    }
    return
  }
  if (balcony) upperGallery(f, balcony, floor, c, r)
  if (b.river && side === 2 && (b.stilt || r() < 0.5)) line(f, mid, floor + 2.61, -0.83, w - 0.47, r)
  if (!level && side === 0) {
    f.box(-w * 0.34, 2.49, -0.18, 0.32, 0.408, 0.29, 0x9eada9, plaster)
    f.oval([-w * 0.34, 2.715, -0.332], [0.106, 0.106, 0.043], 0x3c5557, 7, glass)
    if (w > 6.2 && r() < 0.61) {
      f.box(w * 0.329, 2.945, -0.18, 0.38, 0.09, 0.268, 0xffdd89, light)
      f.box(w * 0.329, 3.044, -0.16, 0.497, 0.093, 0.326, charcoal)
    }
  }
}

function patio(f: Frame, b: Building, c: Finish) {
  const yard = b.yard,
    half = b.width / 2,
    r = randomSequence(b.seed + 56)
  // Sink the plinth into the slope. Keep the door sill at street level.
  if (b.fence !== "none") {
    f.box(0, -0.46, -yard / 2, b.width - 0.12, 0.53, yard - 0.18, 0xac9f8b, concrete)
    const wall = b.fence === "wall"
    for (const s of [-1, 1]) {
      const x = s * (half - 0.098),
        w = half - 1.25
      const finish = wall ? masonry : r() < 0.5 ? planks : metal
      const color = wall ? c.base : pick(iron, r)
      f.box(x, -0.45, -yard / 2, 0.155, wall ? 2.35 : 1.94, yard - 0.23, color, finish)
      f.box(s * (1.22 + w / 2), -0.45, -yard + 0.26, w, wall ? 1.59 : 1.97, 0.151, color, finish)
      for (const u of [s * 1.25, x]) {
        f.box(
          u,
          -0.19,
          -yard + 0.26,
          0.243,
          wall ? 2.39 : 1.92,
          0.246,
          wall ? c.edge : timber,
          wall ? concrete : wood,
        )
        if (wall) f.box(u, 2.19, -yard + 0.26, 0.342, 0.133, 0.343, c.trim, plaster)
      }
      if (wall) {
        const n = Math.ceil(w / 0.199)
        if (b.seed % 4 === 1) {
          for (let i = 0; i < 6; i++)
            f.box(s * (1.22 + w / 2), 1.147 + i * 0.139, -yard + 0.18, w, 0.102, 0.094, c.trim, plaster)
        } else if (b.seed % 4 === 2) {
          for (let i = 0; i < Math.floor(w / 0.45); i++) {
            const mid = s * (1.22 + 0.45 * i + 0.226)
            for (const h of [1.131, 1.526]) {
              f.box(mid, h, -yard + 0.18, 0.453, 0.109, 0.142, c.edge, concrete)
              f.box(mid, h + 0.089, -yard + 0.18, 0.147, 0.328, 0.144, c.edge, concrete)
            }
          }
        } else
          for (let i = 1; i < n; i++)
            f.panel(s * (1.22 + (w * i) / n), 1.13, -yard + 0.168, 0.049, 0.866, c.trim)
        f.box(s * (1.22 + w / 2), 1.931, -yard + 0.225, w, 0.072, 0.126, c.trim)
        f.box(x, 1.866, -yard / 2, 0.229, 0.09, yard - 0.1, c.trim)
        // Sliding steel leaves leave a pedestrian opening down the middle.
        f.box(s * 1.965, 0.09, -yard + 0.104, 1.35, 1.96, 0.103, c.trim, metal)
        for (const h of [0.17, 1.55, 1.964]) f.box(s * 1.965, h, -yard + 0.036, 1.39, 0.069, 0.07, charcoal)
        f.box(s * 1.358, 0.83, -yard - 0.04, 0.061, 0.44, 0.069, ivory)
        if (b.seed % 5 === 0) {
          f.box(s * 1.251, 2.312, -yard + 0.261, 0.183, 0.142, 0.192, charcoal)
          f.oval([s * 1.251, 2.571, -yard + 0.261], [0.173, 0.191, 0.173], 0xffdea2, 8, light)
        }
      } else {
        f.beam([s * 1.2, 0.38, -yard + 0.109], [x, 1.14, -yard + 0.109], 0.068, timber)
      }
    }
    if (half > 4.1 && r() < 0.76) {
      const u = half - 1.46
      f.box(u, 0.79, -1.32, 1.16, 0.095, 0.74, c.edge, plaster)
      for (const s of [-1, 1]) f.box(u + 0.41 * s, 0.055, -1.32, 0.12, 0.76, 0.52, c.trim)
      chair(f, u - 1.06, 0.07, -1.22, pick(paint, r))
      planter(f, -half + 0.72, 0.07, -0.87, r)
    }
    if (wall && half > 4.5 && yard > 3.25 && b.seed % 3 === 1) {
      const u = half * 0.576,
        span = half - 0.9
      shadeRoof(f, u, 2.89, span, yard - 0.43, c.roof, false)
      for (const s of [-1, 1])
        f.box(u + s * (span / 2 - 0.16), 0.08, -yard + 0.588, 0.136, 2.871, 0.141, c.edge, concrete)
      f.box(u, 2.76, -yard + 0.578, span, 0.154, 0.16, c.edge, concrete)
    }
  }
  if (half > 2.45 && r() < 0.22) {
    const x = -half + 0.71
    if (r() < 0.66) planter(f, x, 0.04, -0.439, r)
    else drum(f, x, 0.021, -0.54, 0.345, 0.97, 0x33739b)
  }
  if (half > 3.63 && b.river && r() < 0.5) chair(f, half - 0.72, 0.02, -0.51, pick(laundryChairColors, r))
}
const laundryChairColors = [0x3569a1, 0xd84833, 0xe8d5b9]

function waterside(f: Frame, b: Building, c: Finish, detail: boolean) {
  const deck = backDeck(b)
  if (!deck) return
  const w = deck.width,
    d = deck.depth
  const r = randomSequence(b.seed + 3161)
  const boards = detail ? Math.ceil(d / 0.226) : 1
  for (let i = 0; i < boards; i++)
    f.box(
      0,
      0.134,
      (-d * (i + 0.5)) / boards,
      w + (detail ? r() * 0.17 : 0),
      0.086,
      d / boards - 0.015,
      pick(lumber, r),
    )
  for (const s of [-1, 1]) {
    const u = s * (w / 2 - 0.18)
    f.box(u, -0.036, -d / 2, 0.16, 0.19, d + 0.19, timber)
    f.box(u, -5.3, -d + 0.17, 0.184, 6.47, 0.19, pick(lumber, r))
    f.beam([u, -1.88, -d + 0.17], [u, 0.043, -0.27], 0.076, timber)
    f.beam([u, 1.09, -d + 0.17], [u, 0.93, 0], 0.056, 0xb89356)
    if (detail) for (const h of [0.58, 0.92]) f.box(u, h, -d + 0.17, 0.21, 0.073, 0.22, 0xdbc48b)
  }
  if (b.seed % 3 !== 1) {
    const start = -w / 2,
      span = w * 0.41
    for (const u of [start + 0.18, start + span])
      f.beam([u, 0.18, -d + 0.17], [u, 2.94, -d + 0.17], 0.065, timber)
    for (let i = 0; i < 3; i++) {
      const a = start + (i * span) / 3,
        t = a + span / 3
      f.face(
        [
          [a, 3.43, 0],
          [t, 3.43, 0],
          [t, 2.88, -d],
          [a, 2.88, -d],
        ],
        [0, 1, -0.55 / d],
        i % 2 ? c.roof : pick(iron, r),
        metal,
      )
    }
    f.box(start + span / 2, 2.767, -d + 0.15, span, 0.139, 0.127, timber)
  }
  if (!detail) return
  if (b.seed % 2) line(f, 0, 2.58, -d + 0.21, w - 0.38, r)
  drum(f, w / 2 - 0.619, 0.221, -0.688, 0.336, 0.88, 0x356683)
  f.box(-w / 2 + 0.619, 0.216, -0.66, 0.768, 0.451, 0.682, c.trim, planks)
  for (let i = 0; i < 5; i++) f.box(-w / 2 + 0.315 + i * 0.15, 0.301, -1.013, 0.064, 0.289, 0.03, charcoal)
  // Salvaged tires hang from the outer piles as boat fenders.
  const u = w / 2 - 0.25
  f.beam([u, 0.87, -d + 0.14], [u, -0.49, -d - 0.057], 0.034, 0xe2c484)
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      t = a + Math.PI / 5
    f.beam(
      [u + 0.328 * Math.cos(a), -0.814 + 0.328 * Math.sin(a), -d - 0.058],
      [u + 0.328 * Math.cos(t), -0.814 + 0.328 * Math.sin(t), -d - 0.058],
      0.091,
      charcoal,
    )
  }
}

function roof(g: Geometry, b: Building, c: Finish, detail: boolean, distant = false) {
  const f = new Frame(g),
    zone = upperFloor(b)
  const { x, z } = zone,
    w = zone.width / 2,
    d = zone.depth / 2
  const y = b.eaves,
    peak = y + b.rise
  const r = randomSequence(b.seed + 791)
  const hip = hipRun(b, zone)
  if (b.form === "gable") {
    streetGable(f, b, c, detail)
  } else if (hip) {
    const run = d + 0.43,
      end = w + (0.43 * hip) / d,
      edge = y - (0.43 * b.rise) / d
    const finish = b.form === "stone" ? tile : metal
    for (const s of [-1, 1]) {
      const ax = x + s * (w - hip),
        u = x + s * end
      f.face(
        [
          [u, edge, z - run],
          [u, edge, z + run],
          [ax, peak, z],
        ],
        [(s * b.rise) / hip, 1, 0],
        c.roof,
        finish,
      )
      f.face(
        [
          [x - end, edge, z + s * run],
          [x + end, edge, z + s * run],
          [x + w - hip, peak, z],
          [x - w + hip, peak, z],
        ],
        [0, 1, (s * b.rise) / d],
        c.roof,
        finish,
      )
      if (detail) {
        for (const t of [-1, 1]) f.beam([u, edge, z + t * run], [ax, peak, z], 0.071, c.roof)
        f.box(u, edge - 0.138, z, 0.147, 0.153, 2 * run, c.edge, plaster)
        f.box(x, edge - 0.138, z + s * run, 2 * end, 0.153, 0.145, c.edge, plaster)
      }
    }
    if (detail) f.box(x, peak - 0.052, z, (w - hip) * 2, 0.125, 0.187, c.roof, finish)
  } else if (leanTo(b)) {
    const run = d + 0.31,
      end = w + 0.19
    const slope = b.rise / (2 * d)
    for (const s of [-1, 1]) {
      f.face(
        [
          [x + s * w, y, z - d],
          [x + s * w, y, z + d],
          [x + s * w, peak, z + d],
        ],
        [s, 0, 0],
        c.upper,
        planks,
      )
      if (detail)
        f.beam(
          [x + s * end, y - slope * 0.31, z - run],
          [x + s * end, peak + slope * 0.31, z + run],
          0.071,
          c.edge,
        )
    }
    f.face(
      [
        [x - w, y, z + d],
        [x + w, y, z + d],
        [x + w, peak, z + d],
        [x - w, peak, z + d],
      ],
      [0, 0, 1],
      c.upper,
      planks,
    )
    const sheets = distant ? 1 : Math.ceil((end * 2) / (detail ? 1.13 : 2.28))
    for (let i = 0; i < sheets; i++) {
      const left = x - end + (2 * end * i) / sheets,
        right = left + (2 * end) / sheets
      const extra = detail ? r() * 0.24 : 0
      const low = y - slope * (0.31 + extra),
        high = peak + slope * 0.31
      f.face(
        [
          [left, low, z - run - extra],
          [right, low, z - run - extra],
          [right, high, z + run],
          [left, high, z + run],
        ],
        [0, 1, -slope],
        r() < 0.47 ? pick(iron, r) : c.roof,
        metal,
      )
    }
    if (!distant) {
      f.box(x, y - 0.157, z - run, 2 * end, 0.121, 0.121, c.edge)
      f.box(x, peak - 0.09, z + run, 2 * end, 0.137, 0.143, c.edge)
    }
  } else if (b.rise) {
    const run = d + (b.river ? 0.33 : 0.52),
      end = w + (b.river ? 0.145 : 0.327)
    const edge = peak - (b.rise * run) / d
    for (const s of [-1, 1]) {
      f.face(
        [
          [x + s * w, y, z - d],
          [x + s * w, y, z + d],
          [x + s * w, peak, z],
        ],
        [s, 0, 0],
        c.upper,
        b.river ? planks : concrete,
      )
      const sheets = detail ? Math.ceil((2 * end) / 1.19) : b.river && !distant ? 3 : 1
      for (let i = 0; i < sheets; i++) {
        const left = x - end + (2 * end * i) / sheets,
          right = left + (2 * end) / sheets
        const tint = b.river && b.seed % 3 === 1 && r() < 0.58 ? pick(iron, r) : c.roof
        const v = z + s * (run + (b.river && detail ? r() * 0.23 : 0))
        f.face(
          [
            [left, edge, v],
            [right, edge, v],
            [right, peak, z],
            [left, peak, z],
          ],
          [0, 1, (s * b.rise) / d],
          tint,
          b.form === "bamboo" && !b.river ? thatch : b.kind === "chapel" ? tile : metal,
        )
        if (detail && b.river && b.seed % 3 === 1 && r() < 0.48) {
          const u = 0.36 + r() * 0.19
          const near = z + s * d * u,
            far = near + s * d * 0.31
          const lo = peak - b.rise * u + 0.054
          f.face(
            [
              [left, lo, near],
              [right, lo, near],
              [right, lo - b.rise * 0.31, far],
              [left, lo - b.rise * 0.31, far],
            ],
            [0, 1, (s * b.rise) / d],
            pick(iron, r),
            metal,
          )
        }
      }
      if (detail) {
        f.box(x, edge - 0.106, z + s * run, 2 * end, 0.127, 0.113, c.edge, plaster)
        for (const k of [-1, 1])
          f.beam([x + k * end, edge, z + s * run], [x + k * end, peak, z], 0.074, c.edge)
      }
    }
    if (detail) f.box(x, peak - 0.055, z, 2 * w + 0.48, 0.15, 0.207, c.roof, metal)
  } else if (detail) {
    f.box(x, y - 0.164, z, 2 * w + 0.247, 0.183, 2 * d + 0.236, 0xb9b7a9, concrete)
    for (const s of [-1, 1]) {
      f.box(x + s * (w - 0.065), y, z, 0.13, 0.231, 2 * d, c.edge, concrete)
      f.box(x, y, z + s * (d - 0.074), 2 * w, 0.231, 0.146, c.edge, concrete)
    }
    if (r() < 0.47) line(f, x, y + 1.73, z + d - 0.63, Math.min(4.31, w * 1.65), r)
  }
  if (distant) return
  if (!detail) {
    if (!b.rise && b.seed % 3 !== 1)
      f.box(x + w - 1.36, y, z + d - 1.27, 1.25, 2.17, 1.25, b.seed % 2 ? 0x2e6492 : 0xa8b8b6, metal)
    if (b.form === "tenement" || b.household === "radio" || (b.seed % 5 === 0 && b.kind === "home")) {
      const u = x - w + 0.577
      f.box(u, peak - 0.55, z + 0.47, 0.064, 2.99, 0.064, charcoal)
      f.box(u, peak + 2.34, z + 0.47, 1.38, 0.063, 0.061, charcoal)
    }
    return
  }
  if (b.terrace) {
    const floor = b.eaves - b.floor
    rail(f, 0, floor, -b.depth / 2 + 0.082, b.width - 0.18, c.trim)
    const u = b.width / 2 - 0.736
    planter(f, u, floor, -b.depth / 2 + 0.527, r)
    chair(f, -u, floor, -b.depth / 2 + 0.957, c.paint)
    if (b.width > 7 && r() < 0.5)
      line(f, 0, floor + 2.234, -b.depth / 2 + 0.3, Math.min(b.width - 0.83, 4.78), r)
  }
  if (!b.rise && b.seed % 3 !== 1) {
    const u = x + w - 1.36,
      v = z + d - 1.27
    for (const a of [-1, 1])
      for (const t of [-1, 1]) f.box(u + a * 0.536, y, v + t * 0.54, 0.087, 0.68, 0.087, charcoal)
    f.box(u, y + 0.62, v, 1.47, 0.123, 1.45, 0x5a6364, metal)
    drum(f, u, y + 0.74, v, 0.655, 1.528, b.seed % 2 ? 0x2e6492 : 0xa8b8b6)
    f.box(u, y + 2.267, v, 0.385, 0.082, 0.385, charcoal)
    f.beam([u - 0.71, y + 0.81, v], [u - 0.71, y + 0.12, v], 0.047, 0x4882a2)
  }
  if (b.form === "tenement" || b.household === "radio" || (b.seed % 5 === 0 && b.kind === "home")) {
    const u = x - w + 0.577,
      v = z + 0.47,
      h = peak + 1.92 + r() * 1.183
    f.beam([u, y - 0.14, v], [u, h, v], 0.036, 0x536167)
    f.beam([u - 0.86, h - 0.14, v], [u + 0.61, h - 0.14, v], 0.027, charcoal)
    for (let i = 0; i < 6; i++)
      f.beam(
        [u - 0.763 + i * 0.242, h - 0.14, v - 0.42 + i * 0.038],
        [u - 0.763 + i * 0.242, h - 0.14, v + 0.42 - i * 0.038],
        0.019,
        0xbebeb8,
      )
    if (b.seed % 5 === 0) {
      f.oval([u, h - 0.733, v], [0.492, 0.465, 0.126], ivory, 10, plaster)
      f.beam([u, h - 1.136, v], [u, h - 0.75, v - 0.54], 0.031, charcoal)
    }
  }
}

export function houseGeometry(b: Building, detail: boolean, distant = false) {
  const g = new Geometry(),
    f = new Frame(g),
    c = finishes(b)
  const upper = upperFloor(b)
  const baseTop = b.terrace ? b.eaves - b.floor : b.eaves
  const start = b.stilt ? 0.08 : -0.8
  if (b.kind === "chapel") church(g, b, detail)
  if (b.kind === "cinema") pictureHouse(g, b, detail)
  if (b.form === "deco" && b.kind !== "cinema") cornice(g, b, c)
  if (distant) {
    f.box(0, -2, 0, b.width, baseTop + 2, b.depth, c.base, plaster)
    if (b.form === "stone" && b.storeys > 1 && b.kind !== "chapel")
      f.box(0, b.floor + 0.32, 0, b.width + 0.1, b.floor, b.depth + 0.1, c.upper, planks)
    if (b.terrace) f.box(upper.x, baseTop, upper.z, upper.width, b.floor, upper.depth, c.upper, plaster)
    // Keep distant blocks legible from the river and taller rooftops.
    for (let level = 0; level < b.storeys; level++) {
      const stepped = level === b.storeys - 1 && !!b.terrace
      const x = stepped ? upper.x : 0,
        z = stepped ? upper.z : 0
      const w = stepped ? upper.width : b.width,
        d = stepped ? upper.depth : b.depth
      for (let side = 0; side < 4; side++) {
        if (side === 0 && (b.kind === "cinema" || b.kind === "chapel")) continue
        const edge = [d / 2 - z, w / 2 + x, d / 2 + z, w / 2 - x][side]
        const mid = [x, z, -x, -z][side]
        const wall = new Frame(g, side, edge)
        const span = side % 2 ? d : w
        const count = span > 7 ? 2 : 1
        for (let i = 0; i < count; i++) {
          roomWindow(
            wall,
            mid + span * (i - (count - 1) / 2) * 0.46,
            level * b.floor + 1.16,
            -0.13,
            Math.min(2.03, span * 0.31),
            1.61,
            c.window,
            (b.seed % 29) + side * 5 + i,
            level,
          )
        }
      }
    }
    roof(g, b, c, false, true)
    return g
  }
  if (b.stilt) {
    f.box(0, 0.026, 0, b.width + 0.145, 0.21, b.depth + 0.28, timber)
    for (const a of [-1, 0, 1])
      for (const v of [-1, 0, 1]) {
        const x = (b.width / 2 - 0.24) * a,
          z = (b.depth / 2 - 0.26) * v
        f.box(x, -3.82, z, 0.226, 4.04, 0.226, timber)
      }
  } else {
    let bottom = -1.3
    for (const a of [-0.5, 0.5])
      for (const v of [-0.5, 0.5]) {
        const p = worldPoint(b, b.width * a, b.depth * v)
        bottom = Math.min(bottom, elevation(p.x, p.z) - b.y - 0.24)
      }
    f.box(0, bottom, 0, b.width + 0.096, 0.31 - bottom, b.depth + 0.091, 0x89867a, masonry)
  }
  const twoTone =
    b.storeys > 1 &&
    b.kind !== "chapel" &&
    b.kind !== "cinema" &&
    b.form !== "deco" &&
    baseTop > b.floor + 0.4
  const split = twoTone ? b.floor + 0.32 : baseTop
  f.box(0, start, 0, b.width, split - start, b.depth, c.base, c.finish)
  if (twoTone)
    f.box(
      0,
      split,
      0,
      b.width,
      baseTop - split,
      b.depth,
      c.upper,
      b.river || b.form === "stone" ? planks : concrete,
    )
  if (b.terrace) {
    f.box(0, baseTop - 0.18, 0, b.width + 0.11, 0.197, b.depth + 0.11, c.edge, concrete)
    f.box(
      upper.x,
      baseTop,
      upper.z,
      upper.width,
      b.floor,
      upper.depth,
      c.upper,
      b.river || b.form === "stone" ? planks : concrete,
    )
  }
  for (let level = 0; level < b.storeys; level++)
    for (let side = 0; side < 4; side++) facade(g, b, c, side, level, detail)
  roof(g, b, c, detail)
  if (b.stilt) waterside(new Frame(g, 2, b.depth / 2), b, c, detail)
  if (detail) patio(new Frame(g, 0, b.depth / 2), b, c)
  if (detail && b.kind === "home")
    household(new Frame(g, 0, b.depth / 2), b, c.trim, randomSequence(b.seed + 431))
  return g
}
