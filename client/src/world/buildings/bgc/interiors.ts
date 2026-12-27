import { Frame, light, planks, plaster, wood } from "../../../rendering/frame.js"
import { Geometry } from "../../../rendering/geometry.js"
import { at, column, disc, ring } from "../../props/fixtures.js"
import { board, mural } from "../../props/signs/bgc.js"
import { fan, vine } from "../../vegetation/foliage.js"
import { ink, marble, brass, video } from "../../palettes/bgc.js"
import { furnishings, textiles, colours } from "../../props/furniture.js"
import { plans } from "../../../../../shared/bgc/interiors.js"
import type { BuildingBGC, Venue } from "../../../../../shared/bgc/blocks.js"

const cream = 0xffeac0,
  ash = 0xb48961,
  blue = 0x263d53,
  coal = 0x222738
const identity: Record<Venue, [wall: number, floor: number, roof: number, board: string]> = {
  lift: [0xe7dece, 0xcecbc2, 0x263749, "Deck"],
  gallery: [0xf6f0db, 0xdedbd1, 0xfff2d6, "One Bonifacio"],
  light: [0xb6d2db, 0xb0bccc, 0x34274d, "Wall"],
  brew: [0x33644e, 0xb68a59, 0xb3805c, "Fifth & Bean"],
  books: [0xefdbab, 0xc79967, 0x523a30, "Shelf"],
  sneakers: [0xf1ece4, 0xc5cbc6, 0x252933, "Sale"],
  garden: [0x92b286, 0xbab795, 0x406258, "Moss House"],
  noodle: [0xa23c28, 0xc29b6d, 0x412b26, "Broth Lab"],
  sound: [0x443454, 0x39344c, 0x141729, "Waveform"],
}

function ceiling(g: Geometry, b: BuildingBGC) {
  const v = b.open!,
    tint = textiles[v]
  const w = b.width - 1,
    d = b.depth - 1
  const f = new Frame(g)
  const [wall, floor, roof, sign] = identity[v]
  const boards = ["brew", "books", "noodle", "garden"].includes(v)
  f.box(0, 0.038, 0, w, 0.033, d, floor, boards ? planks : plaster)
  if (!boards)
    for (const side of [0, 1]) {
      const a = new Frame(g, side),
        len = side ? d : w
      const tile = v === "lift" ? 4.3 : 5.1
      for (let i = tile * 0.5; i < len / 2; i += tile)
        for (const s of [-1, 1])
          a.box(s * i, 0.071, 0, 0.025, 0.004, side ? w : d, v === "sound" ? ink : 0xada692, plaster)
    }
  // The three closed walls have their own interior finish and cove lighting.
  for (let j = 1; j <= 3; j++) {
    const width = j % 2 ? d : w
    const a = new Frame(g, j, (j % 2 ? w : d) / 2 - 0.052)
    a.box(0, 0.02, 0, width, 7.62, 0.18, wall, plaster)
    a.box(0, 0.1, 0.13, width, 1, 0.18, tint, boards ? wood : plaster)
    a.box(0, 1.11, 0.24, width, 0.1, 0.2, brass)
    a.box(0, 6.5, 0.05, width, 0.14, 0.32, cream, light)
    for (const s of [-1, 1])
      for (let k = 0; k < 6; k++)
        a.box(s * (width * 0.5 - 1 - k * 0.48), 1, 0.12, 0.18, 5.47, 0.17, boards ? ash : ink)
  }
  f.box(0, 7.41, 0, w, 0.23, d, roof, boards ? planks : plaster)
  const glow =
    v === "light" || v === "sound" ? 0x8efff8 : v === "gallery" || v === "sneakers" ? 0xf9ffff : cream
  for (let i = -2; i <= 2; i++) {
    const x = i * w * 0.19
    f.box(x, 7.25, 0, 0.43, 0.18, d, ink)
    f.box(x, 7.21, 0, 0.25, 0.052, d, glow, light)
    const spacing = d / 6
    for (let j = -2; j <= 2; j++) {
      const z = j * spacing
      if (v === "noodle" || v === "brew") {
        f.beam([x, 7.32, z], [x, 5.92, z], 0.041, ink)
        if (v === "noodle") {
          f.oval([x, 5.43, z], [0.62, 0.97, 0.62], (j + i) % 2 ? 0xf3472b : 0xffbc45, 9, light)
          for (const y of [4.6, 6.22]) column(f, x, y, z, 0.13, 0.38, coal)
          ring(f, x, 5.43, z, 0.619, 0.037, cream, false, 10)
        } else {
          f.g.tube([x, 6.25, z], [x, 5.52, z], 0.19, 0.89, i % 2 ? tint : brass, 10)
          f.oval([x, 5.51, z], [0.83, 0.16, 0.83], cream, 7, light)
        }
      } else if (v === "garden") {
        f.box(x, 7.18, z, 11, 0.19, 6.23, (j + i) % 2 ? 0x95bd93 : 0x9bcece, light)
        for (let k = 0; k < 6; k++) {
          const u = x - 3.3 + k * 1.4
          const tint = k % 2 ? 0x538c46 : 0x335e48
          if ((j + k) % 3 === 0)
            vine(f, [u, 7.19, z], [u + 0.31, 5.08 + 0.48 * Math.sin(k), z - 0.32], 0.63, tint, 1)
          else fan(f, [u, 7.18, z], [1.04, -1.27 - 0.31 * (k % 3), 1.14], tint, 1, k * 2.4)
        }
      } else {
        column(f, x, 6.72, z, 0.47, 0.37, tint)
        column(f, x, 6.55, z, 0.19, 0.38, glow, light)
      }
    }
  }
  const sideBoard = v === "sneakers" || v === "sound"
  const x0 = sideBoard ? -w * 0.235 : 0
  if (v !== "noodle" && v !== "light" && v !== "sound") {
    f.box(x0, 2.05, d / 2 - 0.31, 18.4, 4.39, 0.33, ink)
    board(f, sign, x0, 2.2, d / 2 - 0.504, 18.1, 4.07)
  }
  // Interior header faces visitors walking back toward the street.
  const exit = new Frame(g, 2)
  board(exit, v === "lift" ? "Fifth" : "High Street", 0, 4.92, -d / 2 - 0.03, 10.5, 1.97)
  for (const s of [-1, 1]) {
    const a = new Frame(g, s === 1 ? 1 : 3, w / 2 - 0.229)
    // Face into the room toward the aisles.
    const inward = new Frame(g, s === 1 ? 3 : 1, -w / 2 + 0.18)
    if (v === "gallery" || v === "sneakers") mural(inward, 0, 1.29, -0.19, d * 0.68, 5.18)
    else if (v === "light" || v === "sound") inward.panel(0, 1.29, -0.19, d * 0.66, 5.17, marble, video)
    else {
      const wallSign =
        v === "lift"
          ? ["Deck", "Roof", "High Street"]
          : v === "garden"
            ? ["Hills", "Garden", "Moss House"]
            : v === "brew"
              ? ["Tea", "Cold", "Choc"]
              : v === "noodle"
                ? ["Noon", "Broth Lab", "After"]
                : ["Arts", "Yellow Door", "Stories"]
      for (const [i, x] of [-0.25, 0, 0.25].entries()) {
        for (const sign of [-1, 1]) {
          a.box(d * x + sign * 4.36, 1.85, 0.05, 0.18, 4.1, 0.15, brass)
          a.box(d * x, 3.81 + sign * 1.96, 0.05, 8.85, 0.19, 0.15, brass)
        }
        board(inward, wallSign[i], -x * d, 2.04, -0.185, 8.58, 3.73)
      }
    }
  }
}

function character(g: Geometry, b: BuildingBGC) {
  const f = new Frame(g),
    v = b.open!
  const w = b.width,
    d = b.depth
  switch (v) {
    case "lift": {
      // Follow the gold border from the entrance, then turn right at the sign.
      f.box(0, 0.082, -23.22, 5.86, 0.021, 15.68, blue, plaster)
      f.box(9, 0.082, -18.31, 21.24, 0.021, 5.86, blue, plaster)
      for (const k of [-1, 1]) {
        f.box(k * 2.71, 0.11, -25.24, 0.132, 0.011, 11, brass)
        f.box(9.63, 0.11, -18.31 + k * 2.71, 19.9, 0.011, 0.13, brass)
      }
      f.box(0, 4.07, -13, 9.86, 2.25, 0.38, ink, plaster)
      board(f, "To lift", 0, 4.14, -13.22, 9.68, 2.13)
      for (const s of [-1, 1]) f.box(s * 4, 6.28, -13, 0.11, 1.12, 0.1, brass)
      for (let i = 0; i < 5; i++)
        for (const s of [-1, 1])
          f.beam([1 + i * 3, 0.14, -18.31], [i * 3, 0.14, -18.31 + s * 0.71], 0.069, brass)
      for (let j = 0; j < 4; j++) ring(f, 0, 6.88 - 0.44 * j, 4, 7.45 - j * 1.13, 0.083, brass, false, 36)
      break
    }
    case "gallery":
      for (let i = 0; i < 6; i++) {
        const z = 18 - i * 5
        f.box(0, 6.2 + Math.sin(i * 0.79) * 0.35, z, 17 - i, 0.21, 1.46, colours[(i + 3) % 8], plaster)
        for (const s of [-1, 1]) f.box(s * 4.63, 5.95, z, 0.05, 1.51, 0.05, brass)
      }
      disc(f, 0, 0.081, 13, 7.28, 0xb9cbca)
      break
    case "light":
    case "sound":
      for (let i = -5; i <= 5; i++) {
        const h = 1.2 + 3.7 * Math.abs(Math.cos(i * 1.05))
        for (const s of [-1, 1])
          f.box(s * (w * 0.315 + i * 1.84), 1.24, d / 2 - 0.99, 0.91, h, 0.37, colours[(i + 8) % 8], light)
      }
      for (let k = 0; k < 5; k++)
        ring(f, 0, 6.69 - k * 0.21, -10, 7.89 - k, 0.121, k % 2 ? 0xf596ff : 0x64dfdc, false, 32)
      break
    case "brew":
      board(f, "Brew", -18, 2.07, d / 2 - 0.89, 13.1, 3.79)
      for (let i = 0; i < 5; i++)
        board(f, ["Menu", "Tea", "Cold", "Choc", "Bake"][i], 15 + i * 6, 2.01, d / 2 - 0.9, 5.7, 3.09)
      break
    case "books":
      for (let i = 0; i < 5; i++) {
        const x = -32 + i * 7
        f.box(x, 4.12, -3.2, 5.21, 1.5, 0.24, ink)
        board(f, ["Arts", "Maps", "Travel", "Stories", "Print"][i], x, 4.18, -3.35, 4.98, 1.39)
        f.box(x, 5.57, -3.2, 0.101, 1.85, 0.13, brass)
      }
      break
    case "sneakers":
      for (const [i, x] of [-31, -18, 18, 31].entries()) {
        f.box(x, 3.75, 17, 9, 1.29, 0.49, ink)
        board(f, ["Studio", "Sport", "Court", "Sneaker"][i], x, 3.83, 16.737, 8.68, 1.15)
      }
      break
    case "noodle":
      for (let i = -4; i <= 4; i++)
        f.box(i * 4.02, 4.81, 7, 3.84, 2.29, 0.14, i % 2 ? 0xc63c22 : cream, plaster)
      board(f, "Ramen", 0, 4.77, 6.78, 12, 2.13)
      for (const s of [-1, 1]) board(f, s > 0 ? "After" : "Noon", s * 22, 2.3, d / 2 - 0.88, 13, 3.74)
      break
    case "garden":
      for (const s of [-1, 1])
        for (let i = -1; i <= 1; i++) {
          const x = s * (21 + i * 12)
          at(g, x, 0, -2, 0, (t) => {
            t.box(0, 6.67, 0, 0.36, 0.58, d - 6, ash)
            for (let j = -6; j <= 6; j++) {
              const y = 4.33 + Math.cos(j * 2) * 0.6
              const z = j * 2.93
              t.beam([0, 6.88, z], [0, y + 1.02, z], 0.06, 0x374e32)
              vine(t, [0, y + 1.04, z], [0.14, y - 0.34, z], 0.58, j % 2 ? 0x346930 : 0x73a555, 1)
            }
          })
        }
      break
  }
}

export function interior(g: Geometry, b: BuildingBGC) {
  ceiling(g, b)
  character(g, b)
  for (const [index, item] of plans.get(b)!.entries()) furnishings(g, item, b.open!, index)
}
