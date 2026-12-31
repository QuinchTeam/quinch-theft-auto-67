import { fieldEdge, MILL, OGRE_CLEARING, trailDistance } from "../../../../../shared/geography.js"
import { rockyCoast } from "../../../../../shared/baguio/coast.js"
import { sandWidth } from "../../../../../shared/province/relief.js"
import { citySand } from "../../../../../shared/waterfront/dunes.js"
import { fieldAt, fieldRoadMargin } from "../../../../../shared/province/crops.js"
import { villageClearance } from "../../../../../shared/village.js"
import { bank, inland, randomSequence, smooth, siteClearance } from "../../../../../shared/terrain.js"
import { PaintedGeometry, TAU } from "../../../rendering/geometry.js"
import { groundSampler, terrainResolution, type PatchSampler } from "../../terrain/grid.js"
import { wildflower } from "../flowers/wildflowers.js"
import type { Detail } from "../trees/detail.js"
import { grassSite } from "./lawns.js"
import { plantRows } from "./rows.js"

export const patchSize = 12
export const grassPalettes = {
  meadow: [0x5d9c43, 0x89ac41, 0x77ac3f, 0x94b940],
  upland: [0x457761, 0x477e54, 0x68945c, 0x698d43],
  wheat: [0xcca035, 0xf5c94a, 0xeab441, 0xe5bf52],
  reeds: [0x447857, 0x759048, 0x617e3a, 0x729a4c],
  dunes: [0x90a85b, 0x628641, 0xa8b25e, 0xbca858],
  lawn: [0x458048, 0x68a547, 0x83b541, 0x90b85b],
  pitch: [0x36804c, 0x5ca14c, 0x68ab54, 0x82b855],
}
type Habitat = keyof typeof grassPalettes
type Ground = ReturnType<typeof groundSampler>

function blade(
  g: PaintedGeometry,
  ground: Ground,
  x: number,
  z: number,
  top: number,
  a: number,
  width: number,
  lean: number,
  tint: number,
  detail: Detail,
  trimmed: boolean,
) {
  const dx = Math.cos(a),
    dz = Math.sin(a)
  const y = ground(x, z)
  // On steep cuts, upright blades keep their tips above the uphill slope.
  const rise = ground(x + dx * lean, z + dz * lean) - y
  if (rise > top * 0.45) lean *= (top * 0.45) / rise
  function point(side: number, t: number, w: number, d: number, h: number) {
    const u = side * width * w
    const fold = side * (detail === "middle" ? 0 : 0.38)
    return g.point(
      x + dx * d + dz * u,
      y + h,
      z + dz * d - dx * u,
      tint,
      dx * 0.46 + dz * fold,
      0.67 + t * 0.47,
      dz * 0.46 - dx * fold,
      t,
      side,
      trimmed ? -1 - t : t,
    )
  }
  const k = point(-1, 0, 1, 0, -0.101)
  point(1, 0, 1, 0, -0.101)
  const tip = point(0, 1, 0, lean, top)
  if (detail === "middle") {
    g.indices.push(k, k + 1, tip)
    return
  }
  const l = point(-1, 0.56, 0.73, lean * 0.31, top * 0.63)
  const r = point(1, 0.56, 0.73, lean * 0.31, top * 0.63)
  if (detail === "near") {
    const fold = point(0, 0.56, 0, lean * 0.31 + width * 0.43, top * 0.65)
    g.indices.push(k, k + 1, fold, k, fold, l, k + 1, r, fold, l, fold, tip, fold, r, tip)
  } else {
    g.quad(k, k + 1, r, l)
    g.indices.push(l, r, tip)
  }
}

// Tall spikes distinguish the wet banks from the windmill's golden crops.
function spike(
  g: PaintedGeometry,
  x: number,
  y: number,
  z: number,
  h: number,
  a: number,
  reed: boolean,
  detail: Detail,
) {
  const c = Math.cos(a),
    s = Math.sin(a)
  const stalk = reed ? 0x769456 : 0xd49e3b
  const seed = reed ? 0x8d5430 : 0xffcf54
  const tx = x + c * h * 0.17,
    tz = z + s * h * 0.17
  const i = g.point(x - s * 0.013, y - 0.064, z + c * 0.013, stalk)
  g.point(x + s * 0.013, y - 0.064, z - c * 0.013, stalk)
  g.point(tx + s * 0.013, y + h, tz - c * 0.013, stalk, 0, 1, 0, 1, 1, 1)
  g.point(tx - s * 0.013, y + h, tz + c * 0.013, stalk, 0, 1, 0, 1, -1, 1)
  g.quad(i, i + 1, i + 2, i + 3)
  const length = reed ? 0.32 : 0.23
  for (let k = 0; k < (detail === "middle" ? 1 : 2); k++) {
    const dx = k ? c : s,
      dz = k ? s : -c
    const j = g.point(tx, y + h - 0.017, tz, seed, 0, 1, 0, 1, 0, 2)
    for (const side of [-1, 1]) {
      const w = side * (reed ? 0.052 : 0.043)
      g.point(
        tx + dx * w + c * 0.012,
        y + h + length * 0.37,
        tz + dz * w + s * 0.012,
        seed,
        side * dx,
        1,
        side * dz,
        1,
        side,
        2.37,
      )
    }
    g.point(tx + c * 0.059, y + h + length, tz + s * 0.059, reed ? 0xae713c : 0xffed94, c, 1, s, 1, 0, 3)
    g.quad(j, j + 1, j + 3, j + 2)
  }
  if (reed || detail !== "near") return
  for (let k = 0; k < 6; k++) {
    const side = k % 2 ? 1 : -1,
      t = (k + 1) / 8
    const bx = tx + c * 0.045 * t,
      by = y + h + length * t,
      bz = tz + s * 0.045 * t
    const j = g.point(bx, by, bz, seed, 0, 1, 0, 1, 0, 2)
    g.point(bx + s * side * 0.036, by, bz - c * side * 0.036, seed, 0, 1, 0, 1, 1, 2)
    g.point(bx + s * side * 0.072, by + 0.116, bz - c * side * 0.072, 0xffedab, 0, 1, 0, 1, 0, 3)
    g.indices.push(j, j + 1, j + 2)
  }
}

// A few low ferns fill damp hollows. Each paired blade shares its root with
// a curving stem, keeping the silhouette low enough to see a traveler.
function fern(g: PaintedGeometry, x: number, y: number, z: number, a: number, detail: Detail) {
  const count = detail === "near" ? 5 : 3
  for (let i = 0; i < count; i++) {
    const angle = a + i * 2.4,
      c = Math.cos(angle),
      s = Math.sin(angle)
    const length = 0.42 + 0.14 * Math.cos(a + i)
    const segments = detail === "near" ? 5 : 3
    for (let j = 0; j < segments; j++) {
      const t = j / segments
      const d = length * t,
        tip = (length * (j + 1)) / segments
      const h = y + 0.33 * Math.sin(t * 2.42)
      const endY = y + 0.33 * Math.sin(((j + 1) * 2.42) / segments)
      const width = (0.115 + 0.066 * Math.sin(t * Math.PI)) * (1 - t * 0.69)
      for (const side of [-1, 1]) {
        const k = g.point(x + c * d, h, z + s * d, 0x305e43, c, 1, s, t * 0.71, 0, t)
        g.point(
          x + c * tip - s * side * width,
          endY + 0.037,
          z + s * tip + c * side * width,
          0x92be57,
          -s * side,
          1,
          c * side,
          (t + 0.16) * 0.71,
          side,
          t + 0.18,
        )
        g.point(
          x + c * tip,
          endY,
          z + s * tip,
          0x529351,
          c,
          1,
          s,
          ((j + 1) / segments) * 0.71,
          0,
          (j + 1) / segments,
        )
        g.indices.push(k, k + 1, k + 2)
      }
    }
  }
}

function clump(
  g: PaintedGeometry,
  ground: Ground,
  x: number,
  z: number,
  habitat: Habitat,
  cover: number,
  patch: number,
  seed: number,
  detail: Detail,
) {
  const random = randomSequence(seed)
  const tall = habitat === "wheat" || habitat === "reeds"
  const trimmed = habitat === "lawn" || habitat === "pitch"
  const h = cover * (tall ? 0.79 + random() * 0.32 : 0.28 + random() * 0.28 + patch * 0.059)
  const palette = grassPalettes[habitat]
  const color = palette[Math.floor(random() * palette.length)]
  const angle = random() * TAU
  for (let i = 0; i < 5; i++) {
    const a = angle + i * 2.4 + 0.49 * random()
    // Mown grass is a carpet of individual shoots. Spread the same blade
    // budget across the ground instead of scaling down a dense wild tuft.
    const spread = trimmed ? 0.135 + (i % 3) * 0.086 : 0.104
    const bx = x + Math.cos(a) * spread,
      bz = z + Math.sin(a) * spread
    const width = ((tall ? 0.019 : 0.028) + random() * 0.041) * (trimmed ? 0.77 : 1)
    const top = h * (0.61 + random() * 0.54)
    const lean = ((tall ? 0.15 : 0.093) + random() * 0.19) * (trimmed ? 0.5 : 1)
    blade(g, ground, bx, bz, top, a, width, lean, color, detail, trimmed)
  }
  if (cover < 0.32 || trimmed) return
  const y = ground(x, z)
  if (tall) {
    if (random() < (habitat === "wheat" ? 0.8 : 0.41))
      spike(g, x, y, z, h + 0.11, angle, habitat === "reeds", detail)
  } else if (random() < (patch > 1.1 ? 0.34 : 0.054)) {
    const tint = habitat === "dunes" ? 0xdca3f4 : patch > 1.3 ? 0xfff4d0 : patch < -0.5 ? 0xcdb1f7 : 0xffbb3c
    wildflower(g, x, y, z, h + 0.145, tint, angle, detail)
  } else if (patch < -0.64 && habitat !== "dunes" && random() < 0.17 && detail !== "middle") {
    fern(g, x, y, z, angle, detail)
  }
}

// Both layers use the same turf, paving and shoreline masks. Sample the
// rendered terrain so low shoots also stay rooted on sloping ground.
export function meadowSite(px: number, pz: number, ground: Ground, layer: "tall" | "grass") {
  const site = grassSite(px, pz)
  if (site === false) return
  const verge = typeof site === "object" ? site.gap : Infinity
  const turf = typeof site === "object" ? undefined : site
  const short = layer === "grass"
  const crop = short || verge > fieldRoadMargin ? fieldAt(px, pz) : undefined
  if (crop && (short || crop.gap > 0.64)) return
  const coast = inland(px, pz)
  const shore = coast - sandWidth(px, pz)
  if (shore < 5.6 + 12 * rockyCoast(px, pz)) return
  const water = bank(px, pz)
  if (water < -0.36) return
  const field = (short || verge === Infinity) && fieldEdge(px, pz) < 0
  const border = water < 2.37 || shore < 11.5
  if (short && !turf && (field || border)) return
  const patch = Math.sin(px * 0.53 + Math.sin(pz)) + Math.sin(pz * 0.87 + px * 0.33)
  const groundCover = turf
    ? turf === "pitch"
      ? 0.36
      : 0.63
    : (field
        ? smooth(5, 9, Math.hypot(px - MILL.x, pz - MILL.z))
        : verge < Infinity
          ? 0.4 + 0.68 * smooth(0.12, 1.5, verge)
          : smooth(0, short ? 0.78 : 1.7, siteClearance(px, pz, coast, layer))) *
      smooth(0.22, 1, villageClearance(px, pz))
  let cover =
    smooth(5.6, 9.1, shore) *
    smooth(1.75, 3.75, Math.hypot(px, pz)) *
    smooth(-0.36, 0.27, water) *
    (border ? smooth(-0.42, 0.53, patch) : 1) *
    groundCover *
    (1 - citySand(px, pz, coast)) *
    smooth(0.2, 1.3, trailDistance(px, pz))
  if (cover < 0.09) return
  if (short && Math.abs(px - OGRE_CLEARING.x) < OGRE_CLEARING.radius) {
    const edge = Math.hypot(px - OGRE_CLEARING.x, pz - OGRE_CLEARING.z) - OGRE_CLEARING.radius
    cover *= 0.75 + 0.25 * smooth(-4, 0, edge)
  }
  const y = ground(px, pz)
  if (y > 116) return
  // The city boundary also encloses Kennon's exposed rock cuts. Thin
  // the lawn where the ground shader blends the meadow into bare rock.
  if (turf === "lawn") {
    // Average the bank over two metres so a small clod doesn't turn a
    // grass-covered slope into a patch of bare cliff on the finer mesh.
    const dx = (ground(px + 1, pz) - ground(px - 1, pz)) / 2,
      dz = (ground(px, pz + 1) - ground(px, pz - 1)) / 2
    cover *= smooth(0.57, 0.81, 1 / Math.hypot(1, dx, dz) + patch * 0.027)
    if (cover < 0.09) return
  }
  const habitat: Habitat =
    turf ??
    (field ? "wheat" : water < 2.37 ? "reeds" : shore < 11.5 ? "dunes" : y > 60 ? "upland" : "meadow")
  return { habitat, cover, patch, y }
}

export function meadowPatch(x: number, z: number, detail: Detail, software = false, sample?: PatchSampler) {
  const seed = 192 + (x + 132) * 537 + (z + 132) * 103
  const random = randomSequence(seed)
  const g = new PaintedGeometry()
  const radius = patchSize / 2 + 1
  const ground = sample?.(x, z, radius) ?? groundSampler(x, z, radius, terrainResolution(software))
  plantRows(
    g,
    ground,
    x,
    z,
    patchSize / 2,
    detail,
    (px, pz, a, h, w, lean, tint) => blade(g, ground, px, pz, h, a, w, lean, tint, detail, false),
    (px, pz, a, h) => spike(g, px, ground(px, pz), pz, h, a, false, detail),
  )
  // Keep the centres and colour of each tuft independent of blade complexity.
  for (let i = 0; i < 352; i++) {
    const px = x + patchSize * (random() - 0.5),
      pz = z + patchSize * (random() - 0.5)
    const site = meadowSite(px, pz, ground, "tall")
    if (!site) continue
    clump(g, ground, px, pz, site.habitat, site.cover, site.patch, Math.imul(seed + i, 2654435761), detail)
  }
  return g
}
