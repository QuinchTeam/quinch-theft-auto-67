import { stations, type Station } from "../../../../shared/stations.js"
import { campFlame, Frame, glass, light, masonry, metal, planks, plaster, woven } from "../../rendering/frame.js"
import { Geometry } from "../../rendering/geometry.js"
import { fish } from "../props/crafts.js"
import { column, disc } from "../props/fixtures.js"
import { text } from "../props/pixel-letters.js"
import type { RegionalSite } from "../sites.js"
import type { Resident } from "./people.js"

const ink = 0x182335, cream = 0xffedc8, gold = 0xffbb50, jade = 0x11847b, blue = 0x154c62

// Use the existing animated vendor rig. Pier and market counters already
// have their own fittings, so only the new freestanding stalls need staff.
export const fishmongers: Resident[] = stations
  .filter((s) => s.variant === "stall")
  .map((s, i) => {
    const x = s.x - 0.34 * Math.sin(s.angle), z = s.z + 0.34 * Math.cos(s.angle)
    return {
      region: "bgc", venue: "noodle", look: 23 + i, floor: s.y + 0.02,
      phase: (0.413 * i) % 1, speed: 0, path: { x, z, radius: 0 },
      position: () => ({ x, z, yaw: Math.PI - s.angle }),
    }
  })

function billboard(f: Frame, title: string, y: number, z: number, size: number, tint: number) {
  const w = (title.length * 4 + 2) * size
  f.box(0, y, z, w, 8 * size, 0.064, tint)
  f.panel(0, y + size * 0.55, z - 0.034, w - size, 6.9 * size, ink)
  text(f, title, 0, y + 1.5 * size, z - 0.038, size, cream)
}

function fishery(f: Frame, near: boolean) {
  f.box(0, -0.4, 0, 2.84, 0.51, 1.66, 0x885036, planks)
  f.box(0, 0.1, -0.47, 2.81, 0.81, 0.71, jade, planks)
  f.box(0, 0.91, -0.47, 2.92, 0.08, 0.8, cream, plaster)
  f.box(0, 0.1, 0.76, 2.73, 0.97, 0.12, blue, planks)
  for (const side of [-1, 1]) {
    for (const z of [-0.73, 0.73]) f.box(1.32 * side, 0.12, z, 0.106, 2.36, 0.106, gold)
    f.box(1.32 * side, 0.83, 0, 0.12, 0.13, 1.5, gold)
  }
  f.box(0, 2.42, 0, 3.14, 0.22, 2.06, blue, metal)
  f.box(0, 2.64, 0, 3.21, 0.076, 2.11, gold)
  billboard(f, "FISHERY", 2.23, -1.05, 0.074, gold)
  if (!near) return
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.282
    f.box(x, 2.19, -0.987, 0.282, 0.24, 0.071, i % 2 ? cream : jade, woven)
    f.oval([x, 2.19, -0.987], [0.14, 0.07, 0.035], i % 2 ? cream : jade, 5, woven)
  }
  for (const x of [-1.14, 1.14]) {
    f.box(x, 1.96, -0.67, 0.15, 0.23, 0.15, 0xffd68c, light)
    f.box(x, 2.18, -0.67, 0.2, 0.07, 0.2, blue)
  }
  billboard(f, "SELL RAW", 0.31, -0.85, 0.047, gold)
  // Two crates of iced fish, with their tails pointing towards the aisle.
  for (const x of [-0.6, 0.6]) {
    f.box(x, 0.99, -0.47, 1.14, 0.065, 0.72, blue)
    f.box(x, 1.05, -0.47, 1.09, 0.03, 0.66, 0xd4f6ff, glass)
    for (const j of [-1.5, -0.5, 0.5, 1.5]) {
      fish(f, x + j * 0.27, 1.12, -0.42, 0.94, x < 0 ? 0x58a8bc : 0xe88265)
    }
  }
}

function arcade(f: Frame, near: boolean) {
  const pink = 0xff457c, cyan = 0x42ecea
  f.box(0, -0.16, 0, 2.56, 0.28, 1.22, ink)
  f.box(0, 2.14, 0, 2.56, 0.53, 1.15, 0x6f2549)
  billboard(f, "CASINO", 2.15, -0.59, 0.074, gold)
  for (const side of [-1, 1]) {
    const x = side * 0.64, hue = side < 0 ? pink : cyan
    f.box(x, 0.12, 0, 1.26, 0.84, 1.17, 0x38254b, plaster)
    f.box(x, 1.06, 0.17, 1.26, 1.08, 0.83, ink, plaster)
    f.box(x, 1.9, -0.14, 1.25, 0.24, 0.73, ink, plaster)
    f.panel(x, 1.17, -0.25, 1.11, 0.68, hue, light)
    f.panel(x, 1.2, -0.26, 1.05, 0.62, 0x250d32)
    f.box(x, 0.96, 0, 1.26, 0.045, 1.18, hue, light)
    f.box(x, 1.005, 0, 1.26, 0.055, 1.22, ink, plaster)
    if (!near) continue
    text(f, side < 0 ? "LUCKY" : "BACCARAT", x, 1.94, -0.51, 0.03, hue)
    f.box(x, 0.34, -0.586, 0.69, 0.26, 0.075, ink)
    f.panel(x, 0.47, -0.627, 0.54, 0.042, gold, light)
    for (const dx of [-0.56, 0.56]) {
      f.panel(x + dx, 0.13, -0.59, 0.038, 0.83, hue, light)
      f.panel(x + dx, 1.94, -0.51, 0.038, 0.15, hue, light)
    }
    for (const dx of [-0.33, 0, 0.33]) {
      column(f, x + dx, 1.06, -0.43, 0.06, 0.075, ink)
      disc(f, x + dx, 1.125, -0.43, 0.064, dx ? hue : gold, light, 10)
      f.panel(x + dx, 1.32, -0.269, 0.273, 0.4, cream, light)
      const glyph = side < 0 ? "7" : dx < 0 ? "A" : dx === 0 ? "8" : "K"
      text(f, glyph, x + dx, 1.395, -0.274, 0.05, side < 0 || dx === 0 ? 0xdc254a : ink)
    }
  }
  if (near) {
    for (const x of [-1.17, 1.17])
      for (const y of [2.25, 2.41, 2.57]) f.oval([x, y, -0.59], [0.049, 0.049, 0.06], gold, 5, light)
  }
}

function firePit(f: Frame, near: boolean) {
  f.g.loft([[-0.26, 0.69, 0.69], [0.08, 0.61, 0.61]], 0x63534c, 12)
  disc(f, 0, 0.08, 0, 0.61, 0x602d22, 0, 12)
  if (near) {
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6
      f.oval([Math.cos(a) * 0.61, 0.105, Math.sin(a) * 0.61],
        [0.19, 0.14 + 0.014 * (i % 4), 0.18], i % 2 ? 0x897366 : 0x9e9082, 5)
    }
    for (const s of [-1, 1]) {
      f.beam([-0.48, 0.17, s * 0.21], [0.48, 0.17, s * 0.21], 0.095, 0x482f27)
      f.beam([s * 0.18, 0.29, -0.47], [s * 0.18, 0.29, 0.47], 0.088, 0x763c23)
    }
  }
  for (let i = 0; i < (near ? 9 : 4); i++) {
    const x = Math.cos(i * 2.4) * 0.24, z = Math.sin(i * 2.4) * 0.24
    const h = 0.67 + Math.sin(i * 4) * 0.17
    f.g.loft([[0.2, 0.19, 0.17, x, z], [0.42, 0.16, 0.14, x, z],
      [h, 0.005, 0.005, x * 1.35, z * 1.16]], i % 2 ? 0xff7324 : 0xffce48, 5, campFlame)
  }
  f.g.loft([[0.23, 0.3, 0.3], [0.6, 0.21, 0.21], [1.01, 0.008, 0.008, 0.05]], 0xff9a32, 7, campFlame)
}

function stove(f: Frame, variant: Station["variant"]) {
  const hearth = variant === "hearth", modern = variant === "induction"
  const tint = hearth ? 0xa65639 : modern ? 0x334150 : variant === "range" ? cream : jade
  f.box(0, 0, 0, 0.85, 0.14, 0.59, ink)
  f.box(0, 0.12, 0, 0.91, 0.7, 0.624, tint, hearth ? masonry : plaster)
  f.box(0, 0.81, 0, 0.94, 0.066, 0.66, modern ? ink : 0x858481, plaster)
  f.panel(0, 0.24, -0.315, 0.71, 0.37, ink)
  f.panel(0, 0.27, -0.318, 0.64, 0.29, hearth ? 0xe35923 : 0x535563, hearth ? light : glass)
  if (hearth) {
    for (let i = -3; i <= 3; i++) f.box(i * 0.09, 0.26, -0.325, 0.031, 0.32, 0.025, ink)
  } else {
    f.box(0, 0.59, -0.33, 0.65, 0.036, 0.06, 0xafa9a1, plaster)
    for (const x of [-0.34, -0.21, 0.21, 0.34])
      f.oval([x, 0.726, -0.311], [0.05, 0.05, 0.046], modern ? cream : ink, 5)
    f.panel(0, 0.684, -0.314, 0.25, 0.081, ink)
    f.panel(0, 0.72, -0.318, 0.18, 0.016, 0xffab4a, light)
  }
  for (const x of [-0.22, 0.22]) {
    column(f, x, 0.877, 0, 0.037, 0.166, ink)
    disc(f, x, 0.915, 0, 0.156, variant === "gas" ? 0x68e7ff : 0xff7240, light, 12)
    disc(f, x, 0.919, 0, 0.123, ink, 0, 12)
  }
  f.g.loft([[0.93, 0.12, 0.12, -0.22], [1.024, 0.174, 0.174, -0.22]], ink, 10)
  disc(f, -0.22, 0.963, 0, 0.14, 0x565653, 0, 10)
  f.box(-0.22, 0.994, -0.244, 0.048, 0.045, 0.2, 0x90482b)
}

function model(s: Station, near: boolean) {
  const f = new Frame(new Geometry())
  if (s.kind === "fire") firePit(f, near)
  else if (s.kind === "casino") arcade(f, near)
  else if (s.variant === "stall") fishery(f, near)
  else if (s.kind === "fishery") billboard(f, "SELL RAW", 0.33, s.variant === "counter" ? -0.417 : -0.49, 0.063, jade)
  else if (s.variant === "commercial") billboard(f, "COOK", 0.43, -0.418, 0.046, gold)
  else if (s.variant === "kitchen") billboard(f, "COOK", 0.4, -0.735, 0.033, gold)
  else if (s.variant === "tin") billboard(f, "COOK", 0.95, -0.42, 0.029, gold)
  else stove(f, s.variant)
  return f.g
}

// The original spawn fire has its own switchable mesh and lighting.
export const stationSites: RegionalSite[] = stations
  .filter((s) => s.variant !== "camp")
  .map((s) => ({
    name: s.name + " · " + s.id, x: s.x, y: s.y, z: s.z, angle: s.angle,
    radius: s.kind === "stove" || s.kind === "fire" ? 1.2 : 3.2,
    minDetail: s.kind === "stove" ? 2 : 1,
    model: (detail) => model(s, detail === 2),
  }))
