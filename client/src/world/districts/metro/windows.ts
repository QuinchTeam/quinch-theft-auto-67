import type { Lot } from "../../../../../shared/metro/blocks.js"
import type { Frame } from "../../../rendering/frame.js"
import { fabric } from "../../../rendering/frame.js"
import { vine } from "../../vegetation/foliage.js"
import { alloy, balconyWidth, bayChoice, dark, fin, porcelain, type Shell, type Wall } from "./cladding.js"
import { grid, patterns } from "./fenestration.js"
import { finish } from "./material.js"

// Fold the sheet back to the wall and close its ends. The underside
// is dark even on the sunny elevation.
export function sill(
  f: Frame,
  x: number,
  y: number,
  w: number,
  h: number,
  d: number,
  tint: number,
  material = finish.frame,
) {
  const left = x - w / 2,
    right = x + w / 2
  f.panel(x, y, -d, w, h, tint, material)
  for (const s of [-1, 1]) {
    const v = s < 0 ? y : y + h
    const u = s < 0 ? left : right
    f.face(
      [
        [u, y, 0],
        [u, y, -d],
        [u, y + h, -d],
        [u, y + h, 0],
      ],
      [s, 0, 0],
      tint,
      material,
    )
    f.face(
      [
        [left, v, 0],
        [right, v, 0],
        [right, v, -d],
        [left, v, -d],
      ],
      [0, s, 0],
      s < 0 ? dark : tint,
      material,
    )
  }
}

function compressor(f: Frame, x: number, y: number, z: number) {
  f.box(x, y, z - 0.22, 0.88, 0.563, 0.41, 0xc1c3b7, finish.cement)
  const axis = x - 0.167
  f.panel(x + 0.228, y + 0.096, z - 0.43, 0.317, 0.347, 0x687671, finish.vent)
  f.panel(x + 0.226, y + 0.455, z - 0.433, 0.248, 0.057, 0x457174, finish.frame)
  const centre = f.point(axis, y + 0.281, z - 0.446, 0x576261, 0, 0, -1, finish.frame)
  for (let i = 0; i <= 12; i++) {
    const a = (i * Math.PI) / 6
    const q = f.point(
      axis + Math.cos(a) * 0.22,
      y + 0.281 + Math.sin(a) * 0.22,
      z - 0.43,
      i % 2 ? 0x465451 : dark,
      0,
      0,
      -1,
      finish.frame,
    )
    if (i) f.g.indices.push(centre, q - 1, q)
  }
  for (let i = -2; i <= 2; i++)
    f.panel(axis, y + 0.28 + i * 0.074, z - 0.451, 0.41 - Math.abs(i) * 0.042, 0.017, alloy, finish.frame)
  for (const s of [-1, 1]) f.box(x + s * 0.32, y - 0.063, z - 0.193, 0.055, 0.067, 0.515, dark, finish.frame)
}

function balcony(run: Wall, x: number, y: number, w: number, variant: number) {
  const { f } = run
  const lead = variant % 3 === 0,
    tint = lead ? 0x687b86 : 0x596462
  const half = w * 0.5
  f.box(x, y + 0.901, -0.903, w, 0.06, 0.074, tint, finish.frame)
  for (const s of [-1, 1]) {
    const u = x + s * (half - 0.034)
    f.box(u, y + 0.902, -0.465, 0.058, 0.056, 0.92, tint, finish.frame)
    f.box(u, y, -0.456, 0.055, 0.91, 0.046, tint, finish.frame)
  }
  const pieces = lead ? 2 : Math.ceil(w / 0.24)
  for (let j = 0; j <= pieces; j++) {
    const u = x + (j / pieces - 0.5) * (w - 0.055)
    f.box(u, y, -0.906, 0.044, 0.917, 0.043, tint, finish.frame)
  }
  if (variant % 8 === 2 && w > 1.65) {
    // A clothesline attached to both side walls. The fabric bends in the
    // same wind channel as the awnings and roadside banners.
    f.box(x, y + 1.91, -0.732, w, 0.031, 0.031, 0x27313b, finish.frame)
    for (let i = 0; i < 3; i++) {
      const tone = [0xe87749, 0xe6d4a6, 0xbec9cf, 0x638e9c][(variant + i) % 4]
      f.panel(
        x + (i - 1) * 0.533,
        y + 1.18 + (i % 2) * 0.136,
        -0.735,
        0.46,
        0.73 - (i % 2) * 0.136,
        tone,
        fabric,
      )
    }
  } else if (variant % 5 === 0) {
    f.box(x, y + 0.722, -1.024, Math.min(w * 0.68, 1.32), 0.226, 0.27, 0x9a5f46, finish.stucco)
    vine(f, [x + 0.22, y + 0.934, -1.121], [x - 0.41, y - 0.296, -1.264], 0.207, 0x527c42, 1)
  }
}

function casing(
  run: Wall,
  x: number,
  y: number,
  width: number,
  height: number,
  divided: boolean,
  metal: number,
  projection: number,
) {
  const { f } = run
  // Shaded side reveals are behind a lighter flange and a deep stone sill.
  for (const s of [-1, 1]) {
    const u = x + s * width * 0.5
    f.face(
      [
        [u, y, 0],
        [u, y, -projection],
        [u, y + height, -projection],
        [u, y + height, 0],
      ],
      [-s, 0, 0],
      0x5e666a,
      finish.frame,
    )
    f.panel(u + s * 0.039, y - 0.034, -projection, 0.081, height + 0.111, metal, finish.frame)
  }
  sill(f, x, y + height, width + 0.26, 0.139, projection + 0.076, metal)
  sill(f, x, y - 0.112, width + 0.27, 0.121, projection + 0.046, metal)
  if (divided) fin(f, x, y, 0.061, height, 0.091, dark)
  f.panel(x, y + height * 0.766 - 0.029, -0.053, width, 0.063, 0x72818a, finish.frame)
}

function closeWall(run: Wall, b: Lot, base: number, rise: number, low: number, high: number, shaft: boolean) {
  const { skin, f, x, width, side, corner } = run
  if (!skin) return
  const { across, rows, floor, pitch } = grid(skin, width, rise)
  const a = Math.max(0, Math.floor((low - base - 0.3) / floor))
  const z = Math.min(rows, Math.ceil((high - base + 0.2) / floor))
  if (a >= z) return
  const glazing = skin.kind < 64
  const mill = skin === patterns.mill
  const metal = skin === patterns.bronze ? 0xd4a767 : glazing ? alloy : porcelain
  const from = x - width / 2
  if (glazing) {
    // Continuous commercial frames. Each mullion spans the full group of
    // visible storeys. The transoms and spandrels run across adjacent panes.
    const bronze = skin === patterns.bronze
    const projection = bronze ? 0.336 : skin === patterns.ribbon ? 0.179 : 0.129
    const access = base + a * floor
    for (let j = 1; j < across; j++) {
      const q = from + j * pitch
      fin(f, q, access, bronze ? 0.139 : 0.06, (z - a) * floor, projection, metal)
      if (bronze) f.panel(q, access, -projection - 0.0015, 0.052, (z - a) * floor, 0x976440, finish.frame)
    }
    for (let row = a; row < z; row++) {
      const y = base + row * floor
      const h = skin.height * floor
      const floorY = y + floor * skin.centre - h / 2
      const cap = skin === patterns.ribbon ? 0.571 : projection + 0.056
      sill(f, x, floorY - 0.068, width, 0.071, projection + 0.054, metal)
      sill(f, x, floorY + h - 0.031, width, 0.068, cap, metal)
      if (!corner && !bronze && skin !== patterns.ribbon)
        f.panel(x, floorY + h * 0.84 - 0.028, -0.056, width, 0.056, 0x58666e, finish.frame)
      if (!shaft && b.seed % 4 === 1 && side === 0) {
        for (let i = 0; i < 3; i++) sill(f, x, floorY + h - 0.33 - i * 0.18, width, 0.046, 0.35, metal)
      }
    }
    return
  }
  const w = skin.width * pitch,
    h = skin.height * floor
  for (let row = a; row < z; row++) {
    const y = base + floor * (row + skin.centre) - h * 0.5
    for (let j = 0; j < across; j++) {
      const u = from + (j + 0.5) * pitch
      const choice = bayChoice(b, side, j, row)
      casing(run, u, y, w, h, true, mill ? alloy : metal, mill ? 0.184 : 0.231)
      if (mill) {
        for (const s of [-1, 1]) fin(f, u + (w * s) / 4, y, 0.053, h, 0.094, alloy)
      } else if (skin === patterns.shutters && choice % 3 === 0) {
        // Open wooden shutters cast long, asymmetric returns.
        for (const s of [-1, 1]) {
          const hinge = u + s * (w / 2 + 0.083),
            tip = hinge + s * 0.26
          f.face(
            [
              [hinge, y, -0.241],
              [tip, y, -0.7],
              [tip, y + h, -0.7],
              [hinge, y + h, -0.241],
            ],
            [0.87 * s, 0, 0.496],
            0x7a4831,
            finish.boards,
          )
        }
      } else if (skin === patterns.balcony && choice % 2 === 0) {
        // Recessed doorway inside the frame, behind the rail.
        balcony(run, u, y - 0.103, balconyWidth(pitch), choice)
      } else if (y > base + 0.72 && w > 1.25 && choice % 4 === 1 && (side !== 0 || row > 0)) {
        // Reserve the first lintel for shop marquees and roof signs.
        compressor(f, u - 0.11, y - 0.716, -0.051)
      }
    }
  }
}

export function closeWindows(b: Lot, facade: Shell, low: number, high: number) {
  const { walls, low: base, high: top, shaft } = facade
  const rise = top - base
  if (low > top + 0.36 || high < base - 0.74) return
  for (const run of walls) closeWall(run, b, base, rise, low, high, shaft)
}
