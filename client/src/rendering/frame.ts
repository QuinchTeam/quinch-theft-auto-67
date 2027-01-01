import { Geometry, type XYZ } from "./geometry.js"

// Static meshes can use the wind channel to select a finish. Keep patterns in
// building space so planks, mortar and roof tiles follow the rotation of each lot.
export const plaster = 0,
  wood = 1,
  masonry = 2,
  glass = 3,
  tile = 4,
  light = 5,
  metal = 6,
  planks = 7,
  concrete = 8,
  jalousie = 9,
  fabric = 10,
  sawali = 12,
  thatch = 13,
  woven = 15,
  parolLamp = 16,
  foliage = 35,
  blossom = 36,
  roofDeck = 38,
  campFlame = 39,
  flight = 40

// Construct all four façades in the same coordinates. Y is the lower edge,
// negative Z projects out of the wall and positive X runs along the frontage.
export class Frame {
  private readonly cos: number
  private readonly sin: number
  constructor(
    readonly g: Geometry,
    side = 0,
    private readonly offset = 0,
  ) {
    this.cos = Math.cos((side * Math.PI) / 2)
    this.sin = Math.sin((side * Math.PI) / 2)
  }

  at(x: number, y: number, z: number): XYZ {
    const depth = z - this.offset
    return [x * this.cos - depth * this.sin, y, x * this.sin + depth * this.cos]
  }

  point(x: number, y: number, z: number, tint: number, nx: number, ny: number, nz: number, finish: number) {
    return this.g.point(
      ...this.at(x, y, z),
      tint,
      nx * this.cos - nz * this.sin,
      ny,
      nx * this.sin + nz * this.cos,
      finish,
    )
  }

  face(points: XYZ[], [nx, ny, nz]: XYZ, tint: number, finish = plaster) {
    const i = this.g.positions.length / 3
    for (const p of points) this.point(...p, tint, nx, ny, nz, finish)
    if (points.length === 3) this.g.indices.push(i, i + 1, i + 2)
    else this.g.quad(i, i + 1, i + 2, i + 3)
  }

  panel(x: number, y: number, z: number, w: number, h: number, tint: number, finish = plaster) {
    const l = x - w / 2,
      r = x + w / 2
    this.face(
      [
        [l, y, z],
        [r, y, z],
        [r, y + h, z],
        [l, y + h, z],
      ],
      [0, 0, -1],
      tint,
      finish,
    )
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, tint: number, finish = wood) {
    const left = x - w / 2,
      right = x + w / 2,
      front = z - d / 2,
      back = z + d / 2,
      top = y + h
    for (const s of [-1, 1]) {
      const u = s < 0 ? left : right,
        v = s < 0 ? front : back,
        t = s < 0 ? y : top
      this.face(
        [
          [left, y, v],
          [right, y, v],
          [right, top, v],
          [left, top, v],
        ],
        [0, 0, s],
        tint,
        finish,
      )
      this.face(
        [
          [u, y, front],
          [u, y, back],
          [u, top, back],
          [u, top, front],
        ],
        [s, 0, 0],
        tint,
        finish,
      )
      this.face(
        [
          [left, t, front],
          [right, t, front],
          [right, t, back],
          [left, t, back],
        ],
        [0, s, 0],
        tint,
        finish,
      )
    }
  }

  beam(a: XYZ, b: XYZ, r: number, tint: number) {
    this.g.tube(this.at(...a), this.at(...b), r, r, tint, 6, wood)
  }

  oval(p: XYZ, size: XYZ, tint: number, sides = 6, finish = plaster) {
    const [a, b, c] = size
    this.g.oval(this.at(...p), Math.abs(this.sin) > 0.5 ? [c, b, a] : size, tint, sides, finish)
  }
}
