import { randomSequence } from "../../../../shared/random.js"
import { blossom, foliage, type Frame } from "../../rendering/frame.js"
import { TAU, type XYZ } from "../../rendering/geometry.js"
import type { Detail } from "../../rendering/lod.js"
import { between, mixColor, offset } from "./trees/branches.js"
import { blade, lance, oval, simple } from "./trees/foliage.js"

// Garden leaves use the tree builder inside a single district draw call. The
// finish's fractional part stores the side (-1, 0, 1) and distance along the
// blade. This keeps the stem fixed without adding UVs to entire buildings.
function sheets(f: Frame, finish: number) {
  return {
    indices: f.g.indices,
    point(x: number, y: number, z: number, color: number, nx = 0, ny = 1, nz = 0, _wind = 0, u = 0, v = 0) {
      return f.point(x, y, z, color, nx, ny, nz, finish + u / 8 + v / 32)
    },
  }
}

export function leaf(
  f: Frame,
  at: XYZ,
  a: number,
  length: number,
  width: number,
  rise: number,
  tint: number,
  detail: Detail,
) {
  blade(
    sheets(f, foliage),
    at,
    a,
    length,
    width,
    rise,
    0.34 * Math.sin(a * 2.6),
    tint,
    detail === 2 ? oval : detail === 1 ? lance : simple,
  )
}

export function stem(f: Frame, start: XYZ, end: XYZ, radius: number, tint: number) {
  f.g.tube(f.at(...start), f.at(...end), radius, radius * 0.54, tint, 3, foliage, foliage)
}

// Alternate lit and shaded petals around a raised pollen disc. Buds and small
// clusters need only one ring. The large outer petals cup the second ring.
export function bloom(f: Frame, at: XYZ, r: number, turn: number, tint: number, full = false) {
  const petals = sheets(f, blossom)
  const count = full ? 8 : 5
  for (let i = 0; i < count + (full ? 5 : 0); i++) {
    const inner = i >= count
    const a = turn + (((i % count) + (inner ? 0.4 : 0)) * TAU) / (inner ? 5 : count)
    const rise = (inner ? 0.58 : 0.23) - 0.35 * Math.cos(a - turn)
    const tone = mixColor(tint, 0xffefb1, (inner ? 0.22 : 0.02) + (i % 3) * 0.06)
    blade(
      petals,
      at,
      a,
      (inner ? 0.53 : 1) * r,
      (inner ? 0.29 : 0.49) * r,
      r * rise,
      0.17 * Math.sin(a),
      tone,
      simple,
    )
  }
  const top: XYZ = [at[0], at[1] + r * (full ? 0.43 : 0.22), at[2]]
  f.g.tube(f.at(...at), f.at(...top), r * 0.28, r * 0.05, 0xffbe32, 5, blossom, blossom)
}

// A radial fan has one root. Downward-facing outer leaves expose the lighter
// shoots in the centre and break the outline of planters and hanging pots.
export function fan(f: Frame, at: XYZ, size: XYZ, tint: number, detail: Detail, turn = 0) {
  const g = sheets(f, foliage)
  const [rx, ry, rz] = size
  const count = detail === 2 ? 14 : detail === 1 ? 8 : 4
  for (let i = 0; i < count; i++) {
    const a = turn + i * 2.4
    const s = Math.cos(a) * rx,
      t = Math.sin(a) * rz
    const inner = i % 3 === 0
    const length = Math.hypot(s, t) * (inner ? 0.53 : 0.94 + 0.14 * Math.sin(3.71 * i))
    const rise = ry * ((inner ? 0.87 : 0.27) + 0.36 * Math.sin(2.73 * i + turn))
    const tone = mixColor(tint, inner ? 0xc9de5a : 0x0f482e, 0.19 + 0.14 * Math.cos(i * 2.1))
    blade(
      g,
      at,
      Math.atan2(t, s),
      length,
      Math.min(rx, rz) * (detail === 2 ? 0.28 : 0.45),
      rise,
      Math.cos(i) * 0.58,
      tone,
      detail === 2 && inner ? lance : simple,
    )
  }
}

export function shrub(f: Frame, center: XYZ, radius: XYZ, tint: number, detail: Detail, flower?: number) {
  const [x, y, z] = center,
    [rx, ry, rz] = radius
  const root: XYZ = [x, y - ry * 0.82, z]
  const seed = Math.round(x * 571 + y * 173 - z * 113)
  const g = sheets(f, foliage)
  const shoots = detail === 2 ? 7 : 4
  const dark = mixColor(tint, 0x0a332c, 0.5)
  const sun = mixColor(tint, 0xcbe158, 0.39)
  if (detail === 0) {
    fan(f, root, [rx, ry * 1.7, rz], tint, detail, seed)
    return
  }
  for (let j = 0; j < shoots; j++) {
    // Thinning the foliage must not move any retained branch.
    const random = randomSequence(seed + Math.imul(j, 2654435761))
    const a = seed * 0.49 + j * 2.4 + random() * 0.38
    const reach = j === 0 ? 0.08 : 0.43 + random() * 0.19
    const tip: XYZ = [
      x + rx * Math.cos(a) * reach,
      y + (j === 0 ? 0.56 : 0.47 * Math.sin(j * 1.78) + 0.09) * ry,
      z + rz * Math.sin(a) * reach,
    ]
    stem(f, root, tip, Math.min(rx, ry, rz) * 0.053, dark)
    for (let i = 0; i < (detail === 2 ? 7 : 3); i++) {
      const angle = a + 2.4 * i + 0.61 * random()
      const dx = Math.cos(angle) * rx,
        dz = Math.sin(angle) * rz
      const start = i < 4 ? tip : between(root, tip, 0.53)
      const length = Math.hypot(dx, dz) * (detail === 2 ? 0.48 : 0.71) * (0.87 + 0.38 * random())
      const rise = ry * (random() - 0.31) * (j === 0 ? 0.75 : 0.87)
      const exposure = (i < 4 ? 0.4 : 0.09) + 0.4 * random() + (j === 0 ? 0.16 : 0)
      const color = mixColor(dark, sun, exposure)
      blade(
        g,
        start,
        Math.atan2(dz, dx),
        length,
        length * (detail === 2 ? 0.37 : 0.55),
        rise,
        random() - 0.5,
        color,
        detail === 2 && i < 2 ? lance : simple,
      )
    }
    if (flower !== undefined && j % 3 === 0) {
      const r = Math.min(rx, rz) * 0.37
      const head = offset(tip, a, r * 0.48, r * 0.74)
      stem(f, tip, head, r * 0.11, tint)
      bloom(f, head, r, a, flower, j === 0)
    }
  }
}

// Trace a pair of tendrils round a post, or trail one down a hanging basket.
// Leaves attach to the stem at each turn, including on a horizontal support.
export function vine(
  f: Frame,
  from: XYZ,
  to: XYZ,
  radius: number,
  tint: number,
  detail: Detail,
  flower?: number,
) {
  const dx = to[0] - from[0],
    dy = to[1] - from[1],
    dz = to[2] - from[2]
  const length = Math.hypot(dx, dy, dz)
  if (length < 0.001) return
  const flat = Math.hypot(dx, dz)
  const u = flat ? dz / flat : 1,
    v = flat ? -dx / flat : 0
  const turn = from[0] * 2.7 + from[2] * 1.47 + from[1]
  const steps = Math.max(2, Math.ceil(length / Math.max(0.19, radius * 0.52)))
  const dark = mixColor(tint, 0x113723, 0.5)
  const sun = mixColor(tint, 0xc6e94a, 0.46)
  const g = sheets(f, foliage)
  const wrapping = dy >= 0 && radius > 0.47
  const strands = detail === 2 && wrapping ? 2 : 1
  const stride = detail === 2 ? 1 : detail === 1 ? 2 : 4
  for (let j = 0; j < strands; j++) {
    let last = from
    for (let i = 0; ; i = Math.min(steps, i + stride)) {
      const a = turn + i * 0.71 + j * Math.PI
      // A trailing stem grows straight out of its suspension point. A
      // climber winds round a solid post from the very first turn.
      const r = radius * (wrapping ? 0.49 : i ? 0.15 : 0)
      const b = r * Math.cos(a),
        c = r * Math.sin(a)
      const p = between(from, to, i / steps)
      const sx = u * b + (v * dy * c) / length,
        sz = v * b - (u * dy * c) / length
      const radial = Math.atan2(sz, sx)
      p[0] += sx
      p[1] += (flat * c) / length
      p[2] += sz
      if (i && detail) stem(f, last, p, Math.min(0.036, radius * 0.064), dark)
      for (let k = 0; k < (detail === 2 ? 5 : detail === 1 ? 3 : 2); k++) {
        const angle = radial + 1.53 * Math.sin(i * 3.19 + k * 2.4 + j * 0.61)
        const len = radius * (detail === 2 ? 0.59 : 0.87) * (1 + 0.22 * Math.cos(i * 3.7 + k))
        const lift = len * (0.62 * Math.cos(i + k * 2.4) - 0.38)
        const tone = mixColor(dark, sun, 0.47 + 0.42 * Math.sin(a + k * 1.91))
        blade(
          g,
          p,
          angle,
          len,
          len * (detail === 2 ? 0.42 : 0.65),
          lift,
          0.63 * Math.cos(i + k),
          tone,
          detail === 2 && k === 0 ? oval : simple,
        )
      }
      if (detail && flower !== undefined && i % 4 === 0) {
        const head = offset(p, radial, radius * 0.61, radius * 0.19)
        stem(f, p, head, radius * 0.049, tint)
        bloom(f, head, radius * 0.41, radial, flower)
      }
      if (i === steps) break
      last = p
    }
  }
}
