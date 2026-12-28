import { blossom, foliage, type Frame } from "../../../rendering/frame.js"
import { TAU, type XYZ } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"
import { fan, leaf, stem } from "../../vegetation/foliage.js"
import { between, offset } from "../../vegetation/trees/branches.js"

export function bamboo(f: Frame, base: XYZ, seed: number, d: Detail) {
  const n = [3, 4, 6][d]
  const h = 6.7 + (seed % 137) * 0.026
  const turn = (seed % 133) * 0.092
  for (let j = 0; j < n; j++) {
    const a = turn + j * 2.41
    const root = offset(base, a, 0.468 + 0.164 * Math.sin(a), -0.51)
    const height = h * (0.86 + 0.163 * Math.sin(1.57 * j + turn))
    const middle = offset(root, a, 0.334, height * 0.56)
    const tip = offset(middle, a, 0.93 + 0.55 * Math.sin(a), height * 0.44)
    const green = [0x386330, 0x769645, 0x446333][j % 3]
    const r = 0.069 + 0.018 * Math.sin(a)
    f.g.tube(root, middle, r, r * 0.87, green, 5, foliage, foliage)
    f.g.tube(middle, tip, r * 0.87, 0.023, green, 5, foliage, foliage)
    if (d === 2)
      for (let k = 1; k < 12; k++) {
        const at = k < 7 ? between(root, middle, k / 7) : between(middle, tip, (k - 7) / 5)
        const radius = r * (1.17 - 0.042 * k)
        f.g.tube(at, [at[0], at[1] + 0.068, at[2]], radius, radius * 0.91, 0xc5bf6b, 5, foliage, foliage)
      }
    const branches = [1, 3, 5][d]
    for (let i = 0; i < branches; i++) {
      const at = i < 3 ? between(middle, tip, 1 - i * 0.362) : between(root, middle, i === 3 ? 0.94 : 0.65)
      const angle = a + 2.7 * i
      const end = offset(at, angle, i === 0 ? 0.48 : 1.07, i === 0 ? 0.54 : 0.29)
      stem(f, at, end, 0.025, 0x4d6a2b)
      if (d === 2 && i < 4) {
        const elbow = between(at, end, 0.64)
        const tip = offset(elbow, angle - 1.24, 0.682, 0.233)
        stem(f, elbow, tip, 0.022, 0x35622b)
        for (let k = 0; k < 5; k++)
          leaf(
            f,
            tip,
            angle - 1.24 + Math.cos(k * 2.37),
            0.776 + 0.11 * Math.sin(k),
            0.096,
            0.171 * Math.cos(i + k) - 0.33,
            k === 0 ? 0x5d8d2a : 0x367236,
            0,
          )
      }
      const blades = [3, 4, 7][d]
      for (let k = 0; k < blades; k++) {
        const dir = angle + Math.cos(k * 2.39) * 1.34
        const start = k % 2 ? between(at, end, 0.51) : end
        leaf(
          f,
          start,
          dir,
          0.801 + 0.174 * Math.sin(k),
          d === 2 ? 0.101 : 0.197,
          0.322 * Math.cos(k) - 0.23,
          k % 3 ? 0x4f812a : 0x8caa38,
          0,
        )
      }
    }
  }
  if (d) fan(f, base, [1.51, 1.36, 1.44], 0x467632, d === 2 ? 1 : 0, turn)
}

// Pairs of narrow leaflets follow a bent rachis. The curved midrib is
// retained beyond the detail boundary so the fern keeps its silhouette.
export function fern(f: Frame, base: XYZ, seed: number, d: Detail) {
  const turn = seed % 71
  const scale = 0.82 + (seed % 121) * 0.005
  if (!d) {
    fan(f, base, [scale * 1.25, scale, scale * 1.08], 0x669137, 0, turn)
    return
  }
  for (let i = 0; i < (d === 2 ? 8 : 6); i++) {
    const a = turn + 2.391 * i
    const reach = scale * (1.34 + 0.341 * Math.sin(a * 1.43))
    const knee = offset(base, a, reach * 0.49, scale * (0.69 + 0.21 * Math.cos(a)))
    const tip = offset(knee, a, reach * 0.54, scale * (-0.27 + 0.18 * Math.sin(i)))
    stem(f, base, knee, 0.029, 0x50722c)
    stem(f, knee, tip, 0.019, 0x89a32d)
    const count = d === 2 ? 10 : 5
    for (let j = 1; j < count; j++) {
      const t = j / count
      const root = t < 0.5 ? between(base, knee, t * 2) : between(knee, tip, t * 2 - 1)
      for (const sign of [-1, 1]) {
        const v = a + sign * 0.816
        leaf(
          f,
          root,
          v,
          scale * (0.436 - 0.16 * t),
          scale * (d === 2 ? 0.067 : 0.091),
          0.172 - 0.306 * t,
          j < 4 ? 0x58862c : 0x8fb53e,
          0,
        )
      }
    }
    leaf(f, tip, a, scale * 0.217, 0.044, -0.15, 0x9dbf41, 0)
  }
  fan(f, base, [scale * 0.63, scale * 0.87, scale * 0.66], 0x5b842c, d === 2 ? 1 : 0, turn)
}

export function heliconia(f: Frame, base: XYZ, seed: number, d: Detail) {
  const turn = seed * 0.00061
  const scale = 0.88 + (seed % 59) * 0.009
  fan(f, base, [1.063 * scale, 1.136 * scale, 1.151 * scale], 0x47852d, d, turn)
  if (!d) return
  for (let i = 0; i < (d === 2 ? 4 : 2); i++) {
    const a = turn + i * 2.4
    const bottom = offset(base, a, 0.49, 0.88 * scale)
    const tip = offset(bottom, a, 0.13, 0.731 * scale)
    stem(f, base, bottom, 0.041, 0x497334)
    stem(f, bottom, tip, 0.032, 0x64823a)
    const count = d === 2 ? 6 : 4
    for (let k = 0; k < count; k++) {
      const from = between(bottom, tip, k / count)
      const dir = a + (k % 2) * Math.PI
      const beak = offset(from, dir, 0.284 - k * 0.016, 0.084)
      const end = offset(beak, dir, 0.086, 0.133)
      f.g.tube(from, beak, 0.043, 0.073, 0xe84825, 5, blossom, blossom)
      f.g.tube(beak, end, 0.073, 0.009, 0xf9b332, 5, blossom, blossom)
    }
    leaf(f, bottom, a - 0.72, 0.679, 0.152, 0.608, 0x6aa231, d === 2 ? 1 : 0)
  }
}

function petals(f: Frame, at: XYZ, a: number, r: number, tint: number) {
  const cos = Math.cos(a),
    sin = Math.sin(a)
  function point(x: number, y: number, z: number): XYZ {
    return [at[0] + r * (x * cos - z * sin), at[1] + r * y, at[2] + r * (x * sin + z * cos)]
  }
  for (let k = 0; k < 5; k++) {
    const v = Math.PI * 0.5 + (k * TAU) / 5
    const [x, y] = [Math.cos(v), Math.sin(v)]
    const w = k === 1 || k === 4 ? 0.495 : 0.33
    const p = point(x * 0.988, y * 0.988, 0.131)
    const mid = point(x * 0.632, y * 0.632, -0.113)
    for (const s of [-1, 1]) {
      const side = point(0.652 * x + s * w * y, 0.652 * y - s * w * x, 0.064)
      f.face([at, side, p, mid], [-sin, 0.34, cos], tint, blossom)
    }
  }
  f.face(
    [at, point(-0.37, -0.41, 0.34), point(0, -0.773, 0.46), point(0.37, -0.41, 0.34)],
    [-sin, 0.41, cos],
    0xdd3271,
    blossom,
  )
  f.g.tube(at, point(0.037, -0.142, 0.45), 0.046, 0.029, 0xffd955, 5, blossom, blossom)
}

export function orchid(f: Frame, base: XYZ, seed: number, d: Detail) {
  const turn = (seed % 23) * 1.334
  const tint = [0xf8d8fa, 0xec7bb9, 0xf8edc3, 0xcf8eef][seed % 4]
  fan(f, base, [0.971, 0.734, 0.918], 0x4a8745, d, turn)
  if (!d) return
  for (let i = 0; i < (d === 2 ? 4 : 2); i++) {
    const angle = turn + i * 2.38
    const elbow = offset(base, angle, 0.281, 0.832 + 0.189 * Math.sin(angle))
    const tip = offset(elbow, angle, 0.57, 0.218 + 0.202 * Math.cos(i))
    stem(f, base, elbow, 0.023, 0x6a963b)
    stem(f, elbow, tip, 0.015, 0x85ad39)
    for (let j = 0; j < (d === 2 ? 4 : 2); j++) {
      const base = between(elbow, tip, j / (d === 2 ? 4 : 2))
      const bloom = offset(base, angle + (j % 2 ? 1 : -1) * 1.24, 0.144, 0.069)
      stem(f, base, bloom, 0.014, 0x81a63e)
      petals(f, bloom, angle + (j % 2 ? 0.71 : -0.86), 0.153 - 0.012 * j, tint)
    }
    if (d === 2) f.oval(tip, [0.053, 0.069, 0.048], tint, 4, blossom)
  }
}
