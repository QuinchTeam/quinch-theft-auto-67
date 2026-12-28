import { trailDistance } from "../../../../../shared/geography.js"
import { adornmentClearance } from "../../../../../shared/province/adornments.js"
import { crops, fieldAt, fieldRoadMargin, fieldsNear, isRice, type CropType } from "../../../../../shared/province/crops.js"
import { ruralRoad } from "../../../../../shared/province/roads.js"
import { utilityClearance } from "../../../../../shared/province/utilities.js"
import { terraceAt } from "../../../../../shared/province/terraces.js"
import { randomSequence } from "../../../../../shared/random.js"
import { TAU, type PaintedGeometry } from "../../../rendering/geometry.js"
import type { Detail } from "../trees/detail.js"
import { cityTurf } from "./lawns.js"

type Ground = (x: number, z: number) => number
type Shoots = (x: number, z: number, a: number, h: number, width: number, lean: number, color: number) => void
type Grain = (x: number, z: number, a: number, h: number) => void

// Strap leaves spring from the upper nodes of each cane. Taro has a
// much wider, cupped blade and a projecting tip beyond the midrib.
function broadleaf(
  g: PaintedGeometry,
  x: number,
  y: number,
  z: number,
  a: number,
  h: number,
  cane: boolean,
  tint: number,
  detail: Detail,
) {
  const c = Math.cos(a),
    s = Math.sin(a)
  function point(side: number, along: number, rise: number, color: number, w: number, u: number) {
    return g.point(
      x + along * c - s * side,
      y + rise * h,
      z + along * s + c * side,
      color,
      0.3 * c - side * 1.5 * s,
      0.8,
      0.3 * s + side * 1.5 * c,
      w,
      u,
      w,
    )
  }
  const tilt = cane ? 0.13 : 0.25
  const stalk = cane ? 0x899b49 : 0x59873f
  const width = cane ? 0.059 : 0.032
  const top = cane ? 0.79 : 0.9
  const k = point(-width, 0, -0.11, stalk, 0, -1)
  point(width, 0, -0.11, stalk, 0, 1)
  point(0.018, tilt, top, tint, top, 1)
  point(-0.018, tilt, top, tint, top, -1)
  g.quad(k, k + 1, k + 2, k + 3)
  if (cane && detail === "near") {
    for (let i = 1; i <= 4; i++) {
      const t = i / 6
      const j = point(-0.046, (tilt * t) / top, t, 0x687535, t, -1)
      point(0.046, (tilt * t) / top, t, 0x687535, t, 1)
      point(0.046, (tilt * t) / top + 0.005, t + 0.016, 0xc4bf66, t, 1)
      point(-0.046, (tilt * t) / top + 0.005, t + 0.016, 0xc4bf66, t, -1)
      g.quad(j, j + 1, j + 2, j + 3)
    }
  }
  const size = cane ? 0.112 : 0.23
  const base = point(0, tilt, top, tint, top, 0)
  const ridge = point(0, tilt + 0.22, 1.04, cane ? 0xc8d366 : 0xb4d85a, 1, 0)
  const tip = point(0, tilt + (cane ? 0.61 : 0.43), cane ? 0.88 : 0.69, tint, 1, 0)
  for (const side of [-1, 1]) {
    const edge = point(side * size, tilt + 0.12, cane ? 0.97 : 0.84, cane ? 0x699a35 : 0x398044, 0.98, side)
    g.indices.push(base, ridge, edge, ridge, edge, tip)
    if (detail === "middle") continue
    const lobe = point(side * size * 0.72, tilt - (cane ? 0.046 : 0.17), cane ? 0.89 : 0.97, tint, top, side)
    g.indices.push(base, edge, lobe)
    if (!cane && detail === "near") {
      const lip = point(side * 0.128, tilt + 0.36, 0.74, 0x5c993c, 1, side * 0.5)
      g.indices.push(edge, lip, tip)
    }
  }
}

const length: Record<CropType, number> = {
  palay: 0.98,
  seedlings: 0.53,
  stubble: 0.31,
  cane: 2.13,
  taro: 0.94,
}

// Generate the grid in field coordinates. A plant belongs to exactly one
// meadow patch, including at a diagonal seam or after a detail change.
export function plantRows(
  g: PaintedGeometry,
  ground: Ground,
  cx: number,
  cz: number,
  half: number,
  detail: Detail,
  shoot: Shoots,
  grain: Grain,
) {
  if (cx > 30 || cx < -1570 || cz > 665 || cz < -884) return
  for (const field of fieldsNear(cx, cz)) {
    if ((field.x - cx) ** 2 + (field.z - cz) ** 2 > (field.radius + half * 1.42) ** 2) continue
    const { cos, sin, seed, crop } = field
    const { spacing, blade } = crops[crop]
    const x0 = (cx - field.x) * cos + (cz - field.z) * sin,
      z0 = (cz - field.z) * cos - (cx - field.x) * sin
    const d = (Math.abs(cos) + Math.abs(sin)) * half + 0.16
    const step = crop === "cane" ? 0.82 : spacing
    for (let i = Math.ceil((x0 - d) / spacing); i * spacing <= x0 + d; i++) {
      for (let j = Math.ceil((z0 - d) / step); j * step <= z0 + d; j++) {
        const random = randomSequence(seed ^ Math.imul(i, 86509) ^ Math.imul(j, 153077))
        const u = i * spacing + random() * 0.134 - 0.067,
          v = j * step + random() * 0.218 - 0.109
        const x = field.x + u * cos - v * sin,
          z = field.z + u * sin + v * cos
        if (x < cx - half || x >= cx + half || z < cz - half || z >= cz + half) continue
        const hit = fieldAt(x, z)
        if (
          hit?.field !== field ||
          hit.gap < 1.04 ||
          cityTurf(x, z) === false ||
          trailDistance(x, z) < 1.2 ||
          adornmentClearance(x, z) < 0.24 ||
          utilityClearance(x, z) < 0.24
        )
          continue
        if (isRice(crop)) {
          const cut = terraceAt(x, z, hit)
          if (!cut) continue
          // Sedges take root on the raised lips, including beside fallow
          // plots. Leave the open inlet, deep furrows and walls free of rice.
          if (cut.gap > 1.04 && (cut.gap < 2.24 || (cut.across > 0.72 && cut.across < 1.49))) {
            const a = random() * TAU
            const height = 0.13 + random() * 0.28
            for (let k = 0; k < 5; k++) {
              const r = a + k * 2.4
              shoot(x + Math.cos(r) * 0.09, z + Math.sin(r) * 0.09, r, height * (0.61 + 0.49 * random()),
                0.025 + 0.024 * random(), 0.11 + 0.14 * random(), k < 3 ? 0x718439 : 0x97ad46)
            }
            continue
          }
          if (field.fallow || cut.gap < 3.78 || cut.furrow > 0.35 || cut.level - cut.mud < 0.085) continue
        } else if (hit.gap < 1.42 || ruralRoad(x, z).gap < fieldRoadMargin) continue
        const h = length[crop] * (0.84 + random() * 0.29)
        const a = random() * TAU
        if (crop === "cane" || crop === "taro") {
          const y = ground(x, z)
          for (let k = 0; k < 3; k++)
            broadleaf(g, x, y, z, a + k * 2.23, h * (1 - k * 0.11), crop === "cane", blade, detail)
          if (crop === "cane") shoot(x, z, a, h, 0.087, 0.096, 0x98bc48)
        } else {
          for (let k = 0; k < 6; k++) {
            const r = a + k * 2.4
            const color =
              k < 3 ? blade : crop === "palay" ? 0xbaac3a : crop === "seedlings" ? 0x669631 : 0xb28848
            shoot(
              x + 0.087 * Math.cos(r),
              z + 0.087 * Math.sin(r),
              r,
              h * (0.71 + 0.4 * random()),
              0.037 + 0.046 * random(),
              (0.33 + 0.19 * random()) * Math.min(1, h),
              color,
            )
          }
          if (crop === "palay") grain(x, z, a, h + 0.06)
        }
      }
    }
  }
}
