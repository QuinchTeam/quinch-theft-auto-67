import { bank, elevation, inland } from "../../../../shared/terrain.js"
import { rockyCoast } from "../../../../shared/baguio/coast.js"
import { TAU, type PaintedGeometry, type XYZ } from "../../rendering/geometry.js"
import { finish, type DrawScenery, type Scenery } from "../terrain/scenery.js"

export function scatterShells(random: () => number): Scenery[] {
  const sites: Scenery[] = []
  function strand(depth: number) {
    const angle = random() * TAU,
      dx = Math.sin(angle),
      dz = Math.cos(angle)
    // Accept bearings against the original survey, then project their
    // cross-shore offsets onto the new strand. A new cove on the west
    // must not reshuffle the strandline on the opposite side of the island.
    const distance = inland(dx, dz, true) + 1 - (0.8 + random() * depth)
    return { x: dx * distance, z: dz * distance }
  }
  for (let i = 0; i < 3400; i++) {
    const { x, z } = strand(4.4)
    if (bank(x, z) < 1.6) continue
    const star = random() < 0.32
    const radius = (star ? 0.29 : 0.22) * (0.6 + random() * 0.7)
    sites.push({
      kind: star ? "star" : "shell",
      x,
      y: elevation(x, z),
      z,
      radius,
      angle: random() * TAU,
      seed: i,
    })
  }
  // Strands of dark seaweed wash up together. Drier wood collects farther up
  // the beach. Leave both river mouths clear and skip very steep headlands.
  for (let i = 0; i < 2280; i++) {
    const wood = i % 4 === 0
    const { x, z } = strand(wood ? 7.4 : 1.7)
    if (
      bank(x, z) < 2 ||
      Math.hypot(
        inland(x + 0.5, z, true) - inland(x - 0.5, z, true),
        inland(x, z + 0.5, true) - inland(x, z - 0.5, true),
      ) > 3
    )
      continue
    const radius = (wood ? 0.91 : 0.39) * (0.56 + random() * 0.94)
    sites.push({
      kind: wood ? "driftwood" : "kelp",
      x,
      y: elevation(x, z),
      z,
      radius,
      angle: random() * TAU,
      seed: i,
    })
  }
  return sites.filter((site) => {
    const { x, z } = site
    if (rockyCoast(x, z) >= 0.5) return false
    if (x < 0 || (x > 1350 && z > 390)) {
      const delta = inland(x, z) - inland(x, z, true)
      if (delta > 0) {
        const scale = 1 + delta / Math.hypot(x, z)
        site.x *= scale
        site.z *= scale
        site.y = elevation(site.x, site.z)
      }
    }
    return true
  })
}

// Project onto the local sand plane so neither tip of a star hangs in the air.
function bed(g: PaintedGeometry, site: Scenery) {
  const { x, y, z, kind } = site
  const dx = elevation(x + 0.5, z) - elevation(x - 0.5, z)
  const dz = elevation(x, z + 0.5) - elevation(x, z - 0.5)
  return (u: number, v: number, lift: number, tint: number, s: number, t: number, rise = 1) =>
    g.point(
      x + u,
      y + u * dx + v * dz + lift,
      z + v,
      tint,
      u / site.radius - dx,
      rise,
      v / site.radius - dz,
      finish[kind],
      s,
      t,
    )
}

export const drawShell: DrawScenery = (g, site, detail) => {
  const { radius: r, angle, seed } = site
  const point = bed(g, site)
  const ribs = detail === "near" ? 18 : detail === "light" ? 12 : 8
  const rows = detail === "near" ? 5 : detail === "light" ? 3 : 1
  const petal = [0xffdbc7, 0xffebbb, 0xf9bc9e, 0xf7dedf][seed % 4]
  const hinge = point(0, 0, r * 0.1, 0xbb6c51, 0.5, 0)
  for (let i = 1; i <= rows; i++) {
    const t = i / rows
    for (let j = 0; j <= ribs; j++) {
      const u = j / ribs,
        a = angle + (u - 0.5) * 2.16
      const ridge = j % 2
      const d = r * t * (0.94 + 0.06 * ridge)
      const arch = Math.sin(t * Math.PI) * (1 - 0.91 * (2 * u - 1) ** 4)
      const h = 0.1 - 0.09 * t + (0.28 + 0.085 * ridge) * arch + 0.025 * t * ridge
      const k = point(
        Math.cos(a) * d,
        Math.sin(a) * d,
        r * h,
        ridge ? 0xfff6db : petal,
        u,
        t,
        ridge ? 1.2 : 0.86,
      )
      if (!j) continue
      if (i === 1) g.indices.push(hinge, k - 1, k)
      else g.quad(k - ribs - 2, k - ribs - 1, k, k - 1)
    }
  }
}

export const drawStar: DrawScenery = (g, site, detail) => {
  const point = bed(g, site)
  const { radius: r, angle, seed } = site
  const tint = [0xf36f42, 0xe25936, 0xf3954f][seed % 3]
  const center = point(0, 0, 0.31 * r, 0xffc562, 0, 0)
  const segments = detail === "near" ? 3 : 1
  // Each arm starts at the same two corners of the central disc as its
  // neighbours. Keep a raised orange ridge between the darker sides.
  for (let i = 0; i < 5; i++) {
    const a = angle + (i * TAU) / 5
    const c = Math.cos(a),
      s = Math.sin(a)
    const curl = 0.127 * Math.sin(seed + i * 1.78)
    const length = 0.92 + 0.08 * Math.cos(seed + i * 2.41)
    const tip = point(c * length * r - s * curl * r, s * length * r + c * curl * r, 0.042 * r, tint, 0, 1)
    if (detail === "middle") {
      for (const side of [-1, 1]) {
        const u = a + (side * TAU) / 10
        const corner = point(Math.cos(u) * 0.364 * r, Math.sin(u) * 0.364 * r, 0.025 * r, 0xc84a2f, 1, 0.3)
        g.indices.push(center, corner, tip)
      }
      continue
    }
    for (let j = 0; j <= segments; j++) {
      const t = j / segments
      const d = 0.3 + (length - 0.359) * t
      const width = j ? 0.196 - 0.134 * t : 0.3 * Math.tan(TAU / 10)
      for (const side of [-1, 0, 1]) {
        const w = curl * t * t + width * side
        point(
          (d * c - w * s) * r,
          (d * s + w * c) * r,
          (side ? 0.016 : 0.254 - 0.16 * t) * r,
          side ? 0xcd4b2b : tint,
          Math.abs(side),
          d,
          side ? 0.48 : 1.28,
        )
      }
      const k = g.positions.length / 3 - 3
      if (!j) g.indices.push(center, k, k + 1, center, k + 1, k + 2)
      else {
        g.quad(k - 3, k - 2, k + 1, k)
        g.quad(k - 2, k - 1, k + 2, k + 1)
      }
      if (j === segments) g.indices.push(k, k + 1, tip, k + 1, k + 2, tip)
    }
  }
}

export const drawKelp: DrawScenery = (g, site, detail) => {
  const point = bed(g, site)
  const { radius: r, angle, seed } = site
  const count = detail === "near" ? 7 : detail === "light" ? 5 : 3
  const steps = detail === "near" ? 6 : detail === "light" ? 4 : 2
  for (let blade = 0; blade < count; blade++) {
    const a = angle + 1.4 * Math.cos(seed + blade * 2.4)
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      const w = r * (0.025 + 0.09 * Math.sin(Math.PI * t))
      const curl = r * 0.134 * Math.sin(blade + t * 7)
      const d = r * t * (0.79 + 0.22 * Math.cos(blade))
      const h = r * (0.026 + 0.135 * Math.sin(Math.PI * t) * Math.sin(Math.PI * t + blade) ** 2)
      for (const side of [-1, 1]) {
        const u = d * Math.cos(a) - (curl + side * w) * Math.sin(a)
        const v = d * Math.sin(a) + (curl + side * w) * Math.cos(a)
        const k = point(u, v, h, blade % 2 ? 0x6e713a : 0x425d37, side, t)
        if (j && side === 1) g.quad(k - 3, k - 2, k, k - 1)
      }
    }
  }
}

export const drawDriftwood: DrawScenery = (g, site, detail) => {
  const { radius: r, angle, x, z } = site
  const sides = detail === "near" ? 7 : detail === "light" ? 5 : 4
  const branches = detail === "near" ? 4 : detail === "light" ? 3 : 1
  for (let i = 0; i < branches; i++) {
    const a = angle + [0, 0.57, -0.94, 2.41][i]
    const at = i === 0 ? -0.74 : (i - 1) * 0.28 - 0.23
    const u = x + Math.cos(angle) * r * at,
      v = z + Math.sin(angle) * r * at
    const length = r * [1.6, 0.79, 0.51, 0.34][i]
    const endX = u + Math.cos(a) * length,
      endZ = v + Math.sin(a) * length
    const radius = r * (i === 0 ? 0.112 : 0.053)
    const start: XYZ = [u, elevation(u, v) + 0.056 * r, v]
    const end: XYZ = [endX, elevation(endX, endZ) + (i === 1 ? 0.25 : 0.061) * r, endZ]
    let ring = g.positions.length / 3
    g.tube(
      start,
      end,
      radius,
      radius * (i ? 0.23 : 0.58),
      i ? 0xbc9567 : 0xc9b08c,
      sides,
      finish.driftwood,
      finish.driftwood,
    )
    // Close both broken ends. The heartwood is darker than the sun-bleached bark.
    for (const p of [start, end]) {
      const sign = p === start ? -1 : 1
      const k = g.point(
        ...p,
        0x865537,
        sign * Math.cos(a),
        (sign * (end[1] - start[1])) / length,
        sign * Math.sin(a),
        finish.driftwood,
      )
      for (let j = 0; j < sides; j++) g.indices.push(k, ring + j, ring + ((j + 1) % sides))
      ring += sides
    }
  }
}
