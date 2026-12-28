import type { Boss } from "../../../server/state.js"
import { lake } from "../../../shared/baguio/lake.js"
import { bossSpecs, type BossKind } from "../../../shared/bosses.js"
import { smooth } from "../../../shared/geography.js"
import { footing } from "../../../shared/surfaces.js"
import { Geometry, TAU, type XYZ } from "../rendering/geometry.js"
import { sides } from "./art.js"

const edge = 0xffcf70,
  alarm = 0xff3838,
  white = 0xfffae6
export const accents = { ogre: 0xf59532, maiden: 0x5dffff, cyborg: 0x49cdff, phoenix: 0xff5816 }

export function floor(kind: BossKind, x: number, z: number) {
  const ground = footing(x, z, undefined, bossSpecs[kind].y)
  return kind === "maiden" ? Math.max(lake.level, ground) : ground
}

// The floor changes by several metres along a charge. Sample the lane and
// the impact circle once, when the server commits the cast. Red always
// covers the damage footprint. The pale lip stays legible from ground level.
export function warning(b: Boss) {
  const g = new Geometry()
  function marker(x: number, z: number, h: number, tint: number, alpha: number, phase = 0) {
    return g.point(x - b.x, floor(b.kind, x, z) - b.y + 0.115 + h, z - b.z, tint, phase, 1, 0, 1 + alpha)
  }

  function circle(x: number, z: number, r: number, outline = false) {
    const n = Math.max(24, Math.ceil(r * 4))
    const width = Math.min(0.26, r * 0.125)
    for (let i = 0; i <= n; i++) {
      const a = (i * TAU) / n,
        u = Math.sin(a),
        v = Math.cos(a)
      const point = (d: number, h: number, c: number, alpha: number) =>
        marker(x + d * u, z + d * v, h, c, alpha, d / r)
      const k = point(0, 0, alarm, outline ? 0.006 : 0.123)
      point(0.56 * r, 0, alarm, outline ? 0.012 : 0.16)
      point(r - width * 2, 0, alarm, outline ? 0.029 : 0.246)
      point(r - width, 0.018, alarm, 0.908)
      point(r, 0.028, edge, 0.951)
      point(r, 0.257, alarm, 0.073)
      if (i) for (let j = 0; j < 5; j++) g.quad(k + j - 6, k + j - 5, k + j + 1, k + j)
    }
    for (let i = 0; i < n; i += 4) {
      const a = (i * TAU) / n,
        u = Math.sin(a),
        v = Math.cos(a)
      const at = (d: number, h: number, side: number) =>
        marker(x + d * u + v * side, z + d * v - u * side, h, edge, 0.87)
      const p = at(r - width, 0.049, 0)
      at(r - 1.9 * width, 0.063, -width)
      at(r - 3.5 * width, 0.078, 0)
      at(r - 1.9 * width, 0.063, width)
      g.quad(p, p + 1, p + 2, p + 3)
    }
  }

  function lane(x: number, z: number, r: number) {
    const dx = b.tx - x,
      dz = b.tz - z
    const length = Math.hypot(dx, dz)
    if (length < 0.05) return
    const u = dx / length,
      v = dz / length
    const rows = Math.ceil(length / 1.62)
    const at = (t: number, o: number, h: number, c: number, a: number) =>
      marker(x + dx * t + o * v, z + dz * t - o * u, h, c, a, t)
    for (let i = 0; i <= rows; i++) {
      const t = i / rows
      const k = at(t, -r, 0.078, white, 0.977)
      at(t, -r * 0.87, 0.04, alarm, 0.71)
      at(t, 0, 0, alarm, 0.134)
      at(t, r * 0.87, 0.04, alarm, 0.71)
      at(t, r, 0.078, white, 0.977)
      if (i) for (let j = 0; j < 4; j++) g.quad(k + j - 5, k + j - 4, k + j + 1, k + j)
    }
    for (let d = 2; d < length; d += 3.6) {
      for (const s of sides) {
        const i = at(d / length, 0, 0.09, edge, 0.96)
        at((d - 0.75) / length, s * 0.61 * r, 0.09, edge, 0.8)
        at((d - 1.08) / length, s * 0.61 * r, 0.09, alarm, 0.72)
        at((d - 0.33) / length, 0, 0.09, white, 0.88)
        g.quad(i, i + 1, i + 2, i + 3)
      }
    }
  }

  switch (b.move) {
    case "smash":
    case "leap":
    case "missile":
    case "flame":
      circle(b.tx, b.tz, b.radius)
      if (b.move === "flame" && b.revived)
        for (const s of sides)
          circle(b.tx + s * 8 * Math.cos(b.yaw), b.tz - s * 8 * Math.sin(b.yaw), b.radius)
      break
    case "spin":
    case "pulse":
    case "heatwave":
      circle(b.x, b.z, b.radius)
      break
    case "summon":
      for (let i = 0; i < (b.revived ? 5 : 3); i++) {
        const a = b.yaw + (i * TAU) / (b.revived ? 5 : 3)
        circle(b.x + b.radius * Math.sin(a), b.z + b.radius * Math.cos(a), 0.85, true)
      }
      break
    case "sweep":
      circle(b.x, b.z, Math.hypot(b.tx - b.x, b.tz - b.z), true)
      if (b.progress < b.windup) lane(b.x, b.z, b.radius)
      break
    case "charge":
    case "pierce":
      circle(b.tx, b.tz, b.radius)
      circle(b.x, b.z, b.radius)
      lane(b.x, b.z, b.radius)
      break
    case "beam":
    case "bolt":
      lane(b.x, b.z, b.radius)
      break
    case "barrage":
      for (const s of sides)
        lane(b.x + s * 1.35 * Math.cos(b.yaw), b.z - s * 1.35 * Math.sin(b.yaw), b.radius)
  }
  return g
}

export function ray(length: number, r: number) {
  const g = new Geometry()
  g.tube([0, 0, 0], [0, 0, length], 0.36 * r, 0.36 * r, white, 12, 0.977, 0.977)
  g.tube([0, 0, 0], [0, 0, length], r, r, 0x47f8ff, 12, 0.42, 0.42)
  for (const s of sides) {
    for (let i = 0; i <= 72; i++) {
      const a = i * 0.43,
        x = s * Math.sin(a) * r,
        y = s * Math.cos(a) * r,
        z = (length * i) / 72
      const p = g.point(x, y, z, white, 0, 1, 0, 0.85)
      g.point(0.684 * x, 0.684 * y, z, 0x815cff, 0, 1, 0, 0.19)
      if (i) g.quad(p - 2, p - 1, p + 1, p)
    }
  }
  return g
}

export function spinAngle(fire: number) {
  return TAU * 2 * smooth(0, 0.96, fire)
}

// Twin crescents trail the tips of the extended blades. Shorter, blue
// secondary edges make the direction visible even at a shallow camera angle.
export function cyclone(radius: number) {
  const g = new Geometry()
  for (const s of sides) {
    for (let i = 0; i <= 36; i++) {
      const t = i / 36,
        a = (s * Math.PI) / 2 - 2.61 * t,
        u = Math.sin(a),
        v = Math.cos(a)
      const y = 0.29 * Math.cos(2.3 * a),
        w = 0.93 * Math.sin(Math.PI * t)
      const row = (r: number, h: number, c: number, alpha: number) =>
        g.point(u * r, y + h, v * r, c, 0, 1, 0, alpha)
      const k = row(radius, 0, 0x8bfaff, 0.72 * (1 - t) + 0.02)
      row(radius - w * 0.26, 0.11 * w, white, 0.932 * (1 - t) + 0.02)
      row(radius - w, -0.044 * w, 0x189fff, 0.031)
      if (i) {
        g.quad(k - 3, k - 2, k + 1, k)
        g.quad(k - 2, k - 1, k + 2, k + 1)
      }
    }
  }
  return g
}

export function discharge(radius: number) {
  const g = new Geometry()
  for (let i = 0; i < 11; i++) {
    const a = (i * TAU) / 11,
      u = Math.sin(a),
      v = Math.cos(a)
    for (let j = 0; j <= 12; j++) {
      const t = j / 12,
        r = radius * (0.14 + 0.86 * t)
      const d = 0.46 * Math.sin(j * 19.72 + i) * Math.sin(Math.PI * t)
      const y = 0.8 + (1 - t) * 2.13 + 0.36 * Math.sin(i + 17.31 * j)
      const k = g.point(u * r - v * d, y, v * r + u * d, white, 0, 1, 0, 0.928)
      g.point(u * r - v * d, y + 0.085, v * r + u * d, 0x77faff, 0, 1, 0, 0.941)
      g.point(u * r - v * d, y + 0.266, v * r + u * d, 0x325dff, 0, 1, 0, 0.026)
      if (j) {
        g.quad(k - 3, k - 2, k + 1, k)
        g.quad(k - 2, k - 1, k + 2, k + 1)
      }
    }
  }
  return g
}

export function halo(tint: number, r: number, height: number, streaks: number) {
  const g = new Geometry()
  for (let i = 0; i < streaks; i++) {
    const a = (i * TAU) / streaks,
      offset = (i * 1.623) % 1
    for (let j = 0; j <= 8; j++) {
      const t = j / 8,
        angle = a + 0.65 * t
      const x = Math.sin(angle) * r,
        z = Math.cos(angle) * r
      const y = height * (0.046 + offset * 0.476 + t * 0.402)
      const w = height * 0.034 * Math.sin(Math.PI * t)
      const k = g.point(x, y - w, z, tint, 0, 1, 0, 0.024)
      g.point(x, y, z, i % 3 ? white : tint, 0, 1, 0, 0.76)
      g.point(x, y + w, z, tint, 0, 1, 0, 0.024)
      if (j) {
        g.quad(k - 3, k - 2, k + 1, k)
        g.quad(k - 2, k - 1, k + 2, k + 1)
      }
    }
    const base: XYZ = [r * Math.sin(a), height * offset, r * Math.cos(a)]
    g.tube(base, [base[0], base[1] + 0.363, base[2]], 0.079, 0, tint, 4, 0.07, 0.96)
  }
  return g
}

export function shade(kind: BossKind) {
  const g = new Geometry()
  function oval(x: number, z: number, rx: number, rz: number, alpha: number) {
    const center = g.point(x, 0, z, 0x0d1020, 0, 1, 0, alpha)
    for (let i = 0; i <= 16; i++) {
      const dx = rx * Math.sin((i * TAU) / 16),
        dz = rz * Math.cos((i * TAU) / 16)
      const k = g.point(x + dx * 0.51, 0, z + dz * 0.51, 0x101127, 0, 1, 0, 0.68 * alpha)
      g.point(x + dx, 0, z + dz, 0x161628, 0, 1, 0, 0.006)
      if (i) {
        g.indices.push(center, k - 2, k)
        g.quad(k - 2, k - 1, k + 1, k)
      }
    }
  }
  const r = bossSpecs[kind].radius
  oval(0, 0, r * 1.29, r, kind === "phoenix" ? 0.49 : 0.64)
  if (kind === "phoenix") {
    for (const s of sides) oval(s * 4.31, -1.03, 5.16, 1.98, 0.336)
    oval(0, -3.16, 2.21, 4.71, 0.289)
  } else if (kind !== "maiden") {
    for (const s of sides) oval(s * r * 0.31, r * 0.11, r * 0.407, r * 0.554, 0.64)
  }
  return g
}
