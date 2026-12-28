import { Frame, concrete, glass, light, metal, plaster, wood } from "../../rendering/frame.js"
import { Geometry, type XYZ } from "../../rendering/geometry.js"
import { pieces, flights } from "../../../../shared/moa/layout.js"
import { landingSigns, type Finish, type Piece } from "../../../../shared/moa/fabric.js"
import { bounds } from "../../../../shared/moa/plan.js"
import { ends } from "../../../../shared/moa/galleries.js"
import { mallX, mallZ, plaza, levelY } from "../../../../shared/moa/site.js"
import {
  aqua,
  bright,
  glowStrip,
  ice,
  ink,
  navy,
  pearl,
  porcelain,
  rod,
  sign,
  tarmac,
  terrazzo,
  turf,
  type Detail,
  type Exhibit,
} from "./kit.js"

const palette: Record<Finish, [number, number]> = {
  gallery: [0xf9f1de, porcelain],
  sky: [0xe9dec8, terrazzo],
  asphalt: [0x4e5965, tarmac],
  walk: [0xdacfb9, terrazzo],
  park: [0xe2c795, terrazzo],
  garage: [0x828b93, concrete],
  shell: [bright, plaster],
  window: [0x90c5d3, glass],
  rail: [0xaed9dc, glass],
  wall: [0xfff4e3, plaster],
  parapet: [0xe9e5da, concrete],
  column: [0xf3f0ec, plaster],
  escalator: [0x68727c, metal],
  ramp: [0x777d83, tarmac],
  guard: [0xbacfda, glass],
  skylight: [0xb0e5ed, glass],
  grass: [0x709d4e, turf],
  bronze: [0x41504d, metal],
  stage: [0x302e43, wood],
  rink: [0xfdf8ee, plaster],
  ice: [0xbaeffa, ice],
  shutter: [0x939ba1, metal],
  steps: [0xdbb77e, wood],
}

// Guard panels and inclined slabs share the exact pitch used in the server.
function run(g: Geometry, p: Piece, u: number, v: number, detail: Detail) {
  const { solid: s, finish: k } = p
  const { width: w, depth: d, y } = s,
    end = w / 2,
    rise = s.slope! * end
  const dx = s.cos,
    dz = s.sin
  const at = (x: number, h: number, z: number): XYZ => [
    u + x * dx - z * dz,
    y + h + (x / end) * rise,
    v + x * dz + z * dx,
  ]
  const f = new Frame(g)
  const slab = s.slab!
  const rail = k === "guard",
    road = k === "ramp" || (rail && w > 50)
  const [tint, mat] = palette[k]
  function strip(z: number, width: number, h: number, color: number, finish: number) {
    const a = z - width / 2,
      b = z + width / 2
    f.face(
      [at(-end, h, a), at(end, h, a), at(end, h, b), at(-end, h, b)],
      [-s.slope! * dx, 1, -s.slope! * dz],
      color,
      finish,
    )
  }
  strip(0, d, 0, rail ? ink : tint, rail ? metal : mat)
  if (!detail) return
  strip(0, d, -slab, rail ? ink : 0x495866, metal)
  for (const side of ends) {
    const z = (side * d) / 2
    f.face(
      [at(-end, 0, z), at(end, 0, z), at(end, -slab, z), at(-end, -slab, z)],
      [-dz * side, 0, dx * side],
      road ? 0xd5d3c7 : tint,
      road ? concrete : mat,
    )
  }
  if (rail) {
    rod(g, at(-end, 0, 0), at(end, 0, 0), 0.095, road ? 0xffcc43 : 0x182536)
    if (!road) glowStrip(g, at(-end, -slab + 0.15, 0), at(end, -slab + 0.15, 0), 0.044, aqua)
  } else if (road) {
    for (const side of [-1, 1]) {
      strip(side * 0.22, 0.15, 0.016, 0xffce55, plaster)
      strip(side * (d * 0.5 - 0.58), 0.13, 0.015, bright, plaster)
    }
  } else {
    // Treads rise by one riser. The handrails and player support remain a
    // continuous slope, eliminating a jump at each rendered step.
    const n = Math.ceil((2 * rise) / 0.189),
      step = w / n
    for (let j = 0; j < n; j++) {
      const x = -end + (j + 0.5) * step
      const [a, b, c] = at(x, 0.012, 0)
      f.box(a, b - 0.12, c, step + 0.007, 0.22, d - 0.35, 0x43505d, metal)
      if (detail === 2) f.box(a - dx * step * 0.4, b + 0.101, c, 0.055, 0.017, d - 0.35, 0xffcd4a, light)
    }
    // The two lanes share one broad, unobstructed walking surface.
    for (const z of [-0.095, 0.095]) strip(z, 0.065, 0.126, 0xfaf0be, light)
  }
}

function edge(g: Geometry, p: Piece, u: number, v: number, detail: Detail) {
  const { solid: s, finish: k } = p,
    { width: w, depth: d, bottom: b } = s
  const h = s.y - b
  const [color, kind] = palette[k]
  const f = new Frame(g)
  const along = w >= d
  const span = along ? w : d
  function strip(y: number, height: number, extension: number, tint: number, finish = metal) {
    f.box(u, y, v, along ? w : extension, height, along ? extension : d, tint, finish)
  }
  if (k === "rail" || k === "parapet" || k === "rink") {
    if (!detail && k === "rail") return
    strip(b, h, Math.min(w, d), color, kind)
    if (detail) {
      strip(s.y - 0.08, 0.1, Math.min(w, d) + 0.08, k === "rink" ? 0xe23a4a : 0x72838a)
      strip(b, 0.13, Math.min(w, d) + 0.07, k === "rink" ? 0xe49b1f : k === "rail" ? 0x497680 : 0xd3cbb9)
      if (k === "rail" && detail === 2) {
        const n = Math.ceil(span / 2.4)
        for (let j = 0; j < n; j++) {
          const alongEdge = span * ((j + 0.5) / n - 0.5)
          f.box(along ? u + alongEdge : u, b, along ? v : v + alongEdge, 0.075, h, 0.075, 0xc1c3bf, metal)
        }
      }
    }
    return
  }
  if (k === "window") {
    const a = along ? w / 2 : 0,
      c = along ? 0 : d / 2
    const normal: XYZ = along ? [0, 0, 1] : [1, 0, 0]
    // One thin pane per opening. Using a solid box here doubles the
    // reflection density and blocks the view of the real interior.
    f.face(
      [
        [u - a, b, v - c],
        [u + a, b, v + c],
        [u + a, s.y, v + c],
        [u - a, s.y, v - c],
      ],
      normal,
      color,
      kind,
    )
    if (!detail) return
    const depth = p.shell ? 0.33 : 0.14
    strip(s.y - 0.24, 0.24, depth, 0xb7ced5)
    strip(b, 0.19, depth, 0x5d6f78)
    if (h > 5.2) {
      strip(b + 2.85, 0.09, depth * 0.59, 0x5e7785)
      strip(s.y - 1.08, 0.79, depth + 0.11, bright, plaster)
      strip(s.y - 1.13, 0.075, depth + 0.14, 0x77ddfa, light)
    }
    if (detail === 2 || p.shell) {
      const n = Math.ceil(span / (p.shell ? 3.24 : 2.15))
      const jamb = p.shell ? 0.12 : 0.065
      for (let i = 0; i <= n; i++) {
        const x = span * (i / n - 0.5)
        f.box(
          u + (along ? x : 0),
          b,
          v + (along ? 0 : x),
          along ? jamb : depth,
          h,
          along ? depth : jamb,
          0x516d7b,
          metal,
        )
      }
    }
    return
  }
  f.box(u, b, v, w, h, d, color, kind)
  if (!detail) return
  if (k === "column") {
    for (const y of [b, s.y - 0.21]) f.box(u, y, v, w + 0.18, 0.21, d + 0.18, 0x758f9c, metal)
    if (!p.shell && h >= 6)
      for (let y = b + 5.9; y < s.y; y += 8) f.box(u, y, v, w + 0.16, 0.09, d + 0.16, 0xffe69e, light)
  }
  if (k === "sky" || k === "gallery" || k === "garage") {
    if (w < 1.5 || d < 1.5) return
    // A lighter soffit separates the floor finish from the ceiling below.
    f.face(
      [
        [u - w / 2, b - 0.012, v - d / 2],
        [u + w / 2, b - 0.012, v - d / 2],
        [u + w / 2, b - 0.012, v + d / 2],
        [u - w / 2, b - 0.012, v + d / 2],
      ],
      [0, -1, 0],
      k === "garage" ? 0xc3c7c6 : 0xfff8ef,
      plaster,
    )
    if (k === "garage") return
    if (s.y < plaza + 1) return
    const n = Math.floor(w / 9),
      m = Math.floor(d / 9)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const x = u + w * ((i + 0.5) / n - 0.5),
          z = v + d * ((j + 0.5) / m - 0.5)
        f.face(
          [
            [x - 1.6, b - 0.026, z - 0.18],
            [x + 1.6, b - 0.026, z - 0.18],
            [x + 1.6, b - 0.026, z + 0.18],
            [x - 1.6, b - 0.026, z + 0.18],
          ],
          [0, -1, 0],
          0xfff8cc,
          light,
        )
      }
  }
}

function makePiece(g: Geometry, p: Piece, detail: Detail) {
  const s = p.solid,
    u = s.x - mallX,
    v = s.z - mallZ
  if (s.slope) return run(g, p, u, v, detail)
  if (s.sin === 0 && s.cos === 1) return edge(g, p, u, v, detail)
  const sub = new Geometry()
  edge(sub, p, 0, 0, detail)
  g.append(sub, u, 0, v, Math.atan2(s.sin, s.cos))
}

// Keep the load-bearing shell visible from the opposite wing. Furnishings
// and enclosed floor-by-floor partitions can stream independently.
export function structureExhibits() {
  const groups = new Map<string, Piece[]>()
  for (const p of pieces) {
    const s = p.solid
    const scale = p.shell ? 110 : 52
    const group = [
      p.shell ? 1 : 0,
      Math.floor((s.x - mallX) / scale),
      Math.floor((s.z - mallZ) / scale),
      p.shell ? 0 : Math.round((s.bottom - plaza) / 8),
    ].join(":")
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group)!.push(p)
  }
  const out: Exhibit[] = []
  for (const [key, items] of groups) {
    const shell = items[0].shell
    let l = Infinity,
      r = -Infinity,
      b = Infinity,
      t = -Infinity
    for (const { solid: s } of items) {
      const a = bounds(s)
      l = Math.min(l, s.x - a.x)
      r = Math.max(r, s.x + a.x)
      b = Math.min(b, s.z - a.z)
      t = Math.max(t, s.z + a.z)
    }
    out.push({
      name: "Mall frame " + key,
      u: (l + r) / 2 - mallX,
      v: (t + b) / 2 - mallZ,
      y: shell ? plaza + 10 : items[0].solid.bottom + 3.8,
      radius: Math.hypot(r - l, t - b) / 2 + 0.35,
      zone: shell ? "outside" : "inside",
      draw(g, detail) {
        for (const p of items) makePiece(g, p, detail)
      },
    })
  }
  return out
}

export function landingExhibits() {
  const out: Exhibit[] = []
  for (const flight of flights) {
    if (flight.drive) continue
    const { u, v, floor, direction: x } = flight,
      y = (levelY(floor) + levelY(floor + 1)) / 2
    const signs = landingSigns(flight)
    const name = (n: number) =>
      n === 0
        ? "B1"
        : n === 1
          ? "GF"
          : n === 7
            ? "Roof"
            : n === 4 && signs[1].open
              ? "MOA Sky"
              : (n >= 4 ? "P" : "L") + n
    const lower = name(floor),
      dest = name(floor + 1)
    out.push({
      name: "Escalator " + u + "," + v,
      u,
      v,
      y,
      radius: 13.2,
      zone: "inside",
      draw(g, detail) {
        const f = new Frame(g)
        for (const { u: a, h, d, open, ceiling } of signs) {
          const label = d > 0 ? lower + "   ↓" : dest + "   ↑"
          f.box(a, h + 3.46, v, 0.29, 1.13, 6.58, navy, metal)
          sign(
            g,
            label,
            a + d * x * 0.16,
            h + 3.52,
            v,
            5.95,
            0.99,
            (d * x * Math.PI) / 2,
            dest === "MOA Sky" && d < 0 ? 0xd63379 : navy,
            pearl,
            "directory",
          )
          sign(
            g,
            d > 0 ? dest : lower,
            a - d * x * 0.16,
            h + 3.52,
            v,
            5.95,
            0.99,
            (-d * x * Math.PI) / 2,
            navy,
            pearl,
            "directory",
          )
          if (detail)
            for (const k of ends) {
              const start = open ? h : h + 4.5,
                width = open ? 0.21 : 0.064
              f.box(a, start, v + k * 3.12, width, open ? 3.5 : ceiling - start, width, 0x849ea9, metal)
            }
        }
      },
    })
  }
  return out
}
