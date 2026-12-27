import { Frame, metal } from "../architecture.js"
import { Geometry, TAU, type XYZ } from "../geometry.js"
import { addLettering, type TextId } from "./lettering.js"

export const rust = 0xaa5234,
  ember = 0xe48039,
  iron = 0x424144,
  ore = 0x714c3c,
  soot = 0x22272d
export const ash = 0x8a877f,
  tin = 0x7a999e,
  ochre = 0xe7a233,
  moss = 0x5c7267,
  birch = 0xcdaa84
export const snow = 0xdfeaf0,
  frost = 0xb2c8d3,
  cloth = 0xdb5d43,
  lead = 0x445b66,
  brass = 0xcc9557
export const oil = 0x323940,
  red = 0xb53d25
export type Detail = 0 | 1 | 2

// A site is built in local metres, then batched with its neighbours. Lettered
// faces use a separate small atlas so the two existing towns keep their signs.
export class Kit extends Frame {
  labels = new Geometry()
  constructor(readonly detail: Detail) {
    super(new Geometry())
  }
  join(child: Kit, x = 0, y = 0, z = 0, a = 0) {
    this.g.append(child.g, x, y, z, a)
    if (child.labels.indices.length) this.labels.append(child.labels, x, y, z, a)
  }
  // Rotate each discarded object from its upright pose onto the local slope.
  // Transform normals with the same rotation to preserve the lighting.
  spill(child: Kit, x: number, y: number, z: number, yaw: number, dx: number, dz: number) {
    const first = this.g.positions.length
    this.g.append(child.g, x, y, z, yaw)
    const up = 1 / Math.hypot(dx, 1, dz),
      nx = -dx * up,
      nz = -dz * up
    const f = 1 / (1 + up)
    const rotate = (p: number[], ox: number, oy: number, oz: number) => {
      for (let i = first; i < p.length; i += 3) {
        const u = p[i] - ox,
          v = p[i + 1] - oy,
          w = p[i + 2] - oz
        const horizontal = nx * u + nz * w,
          t = v - f * horizontal
        p[i] += nx * t
        p[i + 1] = oy + v * up - horizontal
        p[i + 2] += nz * t
      }
    }
    rotate(this.g.positions, x, y, z)
    rotate(this.g.normals, 0, 0, 0)
  }
  sign(id: TextId, x: number, y: number, z: number, w: number, h: number, side = 0) {
    this.box(x, y, z, w + 0.12, h + 0.12, 0.13, iron, metal)
    addLettering(this.labels, id, x, y + 0.06, z + (side === 0 ? -0.072 : 0.072), w, h, side)
  }
  pole(x: number, z: number, y: number, h: number, r: number, tint: number, finish = 0) {
    this.g.tube([x, y, z], [x, y + h, z], r, r, tint, 6, finish)
  }
  arch(x: number, y: number, z: number, rx: number, ry: number, r: number, tint: number, n = 12) {
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n,
        b = (TAU * (i + 1)) / n
      this.beam(
        [x + rx * Math.cos(a), y + ry * Math.sin(a), z],
        [x + rx * Math.cos(b), y + ry * Math.sin(b), z],
        r,
        tint,
      )
    }
  }
  sheet(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    dx: number,
    dz: number,
    tint: number,
    finish = metal,
  ) {
    this.face(
      [
        [x - w / 2, y, z],
        [x + w / 2, y, z],
        [x + w / 2 + dx, y + h, z + dz],
        [x - w / 2 + dx, y + h, z + dz],
      ],
      [0, dz / h, -1],
      tint,
      finish,
    )
  }
  slab(a: XYZ, b: XYZ, w: number, tint: number, finish = metal) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    const x = ((a[1] - b[1]) / length) * w * 0.5,
      y = ((b[0] - a[0]) / length) * w * 0.5
    this.face(
      [
        [a[0] - x, a[1] - y, a[2]],
        [a[0] + x, a[1] + y, a[2]],
        [b[0] + x, b[1] + y, b[2]],
        [b[0] - x, b[1] - y, b[2]],
      ],
      [0, 0, -1],
      tint,
      finish,
    )
  }
  stripe(x: number, y: number, z: number, w: number, h: number, s = 1) {
    this.box(x, y, z, w, h, 0.14, soot, 0)
    for (let i = -w / 2 + h * 0.35; i < w / 2 - h; i += h * 1.38)
      this.sheet(x + i, y, z - 0.077, h * 0.68, h, h * 0.61 * s, 0, ochre, 0)
  }
}

export type Patch = {
  name: string
  x: number
  y: number
  z: number
  radius: number
  angle?: number
  model: (detail: Detail) => Kit
}
