import { hillStairs } from "../../../../shared/hill-steps.js"
import { arcadePosts, boardwalk, stairs, veranda } from "../../../../shared/passages.js"
import { places } from "../../../../shared/places.js"
import { Frame, concrete, fabric, light, masonry, planks } from "../../rendering/frame.js"
import { basket, flowerBox, net, oar } from "../props/crafts.js"
import { cane, gold, lagoon, scarlet } from "../palettes/pantalan.js"
import { Geometry, type XYZ } from "../../rendering/geometry.js"
import { charcoal, ivory, timber } from "../props/household.js"
import { districtSign } from "../props/signs/atlas.js"
import { sign } from "../props/signs/panel.js"

const blue = 0x244f55
export function azotea(g: Geometry) {
  const f = new Frame(g)
  const base = places.veranda
  const y = veranda.y - base.y,
    z = veranda.z - base.z
  const edge = z - veranda.depth / 2
  f.box(0, -0.16, z, 98, 0.214, 9.4, 0xc8b89a, masonry)
  f.box(0, -0.1, 0, 5.72, 0.16, 17.96, 0xb9a78a, masonry)
  f.box(0, y - 0.3, z, veranda.width, 0.3, veranda.depth, 0xb35f3a, masonry)
  f.box(0, y - 0.33, edge, veranda.width + 0.22, 0.24, 0.11, ivory, concrete)
  f.box(0, y - 0.38, edge, veranda.width + 0.23, 0.11, 0.19, blue)
  for (const step of stairs) {
    const x = step.x - base.x,
      h = step.y - base.y
    f.box(x, 0, z, step.width, h - 0.067, step.depth, 0xe0c392, concrete)
    f.box(x, h - 0.071, z, step.width + 0.017, 0.07, step.depth + 0.048, 0x98513b, masonry)
  }
  for (const side of [-1, 1]) {
    const end = (side * veranda.width) / 2
    const foot = side * 48
    for (const v of [edge + 0.095, z + 1.605]) {
      for (let i = 0; i <= 24; i++) {
        const x = foot + ((end - foot) * i) / 24,
          h = (i / 24) * y
        f.box(x, h, v, 0.084, 1.06, 0.084, blue)
        if (i % 6 === 0) {
          f.box(x, h, v, 0.202, 1.163, 0.203, ivory)
          f.oval([x, h + 1.19, v], [0.154, 0.14, 0.154], gold)
        }
      }
      for (const h of [0.28, 1.057]) f.beam([foot, h, v], [end, h + y, v], 0.063, blue)
    }
  }
  for (const [j, x] of arcadePosts.entries()) {
    const v = edge + 0.27
    f.box(x, -0.17, v, 0.24, 4.2, 0.24, ivory, concrete)
    f.box(x, 0, v, 0.44, 0.592, 0.44, blue, concrete)
    f.box(x, 0.54, v, 0.519, 0.127, 0.529, 0xc0974d)
    f.box(x, 3.5, v, 0.41, 0.111, 0.41, blue)
    f.box(x, 3.872, z, 0.28, 0.176, 3.58, timber)
    for (const s of [-1, 1]) {
      if (Math.abs(x + s) > veranda.width / 2) continue
      f.beam([x, 3.34, v], [x + s * 0.84, 3.948, v], 0.078, blue)
    }
    f.beam([x, 3.04, v], [x, 3.931, v + 1.045], 0.094, blue)
    f.box(x, y, edge + 0.095, 0.167, 1.208, 0.167, ivory)
    f.oval([x, y + 1.236, edge + 0.092], [0.154, 0.163, 0.154], gold)
    if (!j) continue
    const a = arcadePosts[j - 1],
      m = (x + a) / 2,
      w = x - a
    for (const h of [0.104, 0.87, 1.03])
      f.box(m, y + h, edge + 0.085, w, 0.092, 0.133, h === 1.03 ? timber : blue)
    for (let i = 0; i < 18; i++) {
      const u = a + (w * (i + 0.5)) / 18
      f.box(u, y + 0.183, edge + 0.084, 0.064, 0.733, 0.067, blue)
      if (i % 2) f.oval([u, y + 0.55, edge + 0.084], [0.098, 0.156, 0.082], 0x386962, 5)
    }
    if (j !== 5) {
      const u = m + (j % 2 ? 1.62 : -1.46)
      flowerBox(f, u, y + 0.72, edge - 0.1, j % 3 ? 2.4 : 3.76, j % 2 ? 0xea6289 : 0xffac3d)
      f.beam([m, y - 0.31, z], [m, 3.43, z], 0.033, charcoal)
      f.oval([m, 3.307, z], [0.225, 0.257, 0.225], 0xffde8b, 8, light)
      f.box(m, 3.536, z, 0.46, 0.086, 0.46, blue)
    } else {
      f.box(m, 3.27, edge - 0.084, 3.534, 1.174, 0.15, blue)
      sign(f, districtSign("terrace"), m, 3.32, edge - 0.172, 3.32, 1.058)
      for (const h of [0.13, 1.05]) f.box(0, y + h, z + 1.636, w, 0.112, 0.14, blue)
      for (let i = -8; i <= 8; i++) f.box(i * 0.38, y, z + 1.636, 0.064, 1.09, 0.079, blue)
    }
  }
}

// Each reach is built along +X before rotating into place. Leave the joints
// clear for a turn and the bank side open for swimmers and fishing boats.
export function riverWalk(g: Geometry) {
  for (const [index, d] of boardwalk.entries()) {
    const local = new Geometry(),
      f = new Frame(local)
    const n = Math.ceil((d.width - 3.3) / 3.42)
    const post = (j: number) => (j / n - 0.5) * (d.width - 3.3)
    f.box(0, -0.183, 0, d.width, 0.18, d.depth, index % 2 ? 0xb88752 : 0xc49362, planks)
    for (const s of [-1, 1]) {
      f.box(0, -0.387, s * 0.98, d.width, 0.227, 0.172, timber)
      for (let j = 0; j <= n; j++) {
        const x = post(j),
          z = s * 1.34
        const tall = s === 1 || j === 1 || j === n - 1
        f.beam([x, -6.7, z], [x, tall ? 1.17 : 0.24, z], 0.115, timber)
        f.beam([x - 0.455, -0.388, z], [x + 0.455, -0.388, z], 0.106, timber)
        if (tall) {
          f.box(x, 1.014, z, 0.216, 0.14, 0.218, ivory)
          f.box(x, 0.968, z, 0.219, 0.057, 0.221, index % 2 ? lagoon : scarlet)
        }
        if (j > 0 && s === 1) {
          const mid = (post(j - 1) + x) / 2
          f.beam([post(j - 1), 0.95, z], [mid, 0.741, z], 0.027, cane)
          f.beam([mid, 0.741, z], [x, 0.95, z], 0.027, cane)
          f.beam([post(j - 1), -1.76, z], [x, -0.43, z], 0.078, timber)
        }
      }
    }
    if (index === 2 || index === 4) {
      const x = post(3)
      for (const u of [x - 2.3, x + 2.3]) f.beam([u, -5.9, 1.33], [u, 2.598, 1.33], 0.088, cane)
      f.beam([x - 2.5, 2.24, 1.33], [x + 2.5, 2.29, 1.33], 0.057, cane)
      net(f, x, 0.64, 1.318, 4.53, 1.64)
      basket(f, x - 0.91, 0, 1.12, 0.396, true)
      oar(f, x + 1.564, 0, 1.075, 1, lagoon)
    }
    if (index === 1 || index === 3) {
      for (const j of [1, n - 1]) {
        const x = post(j)
        for (const s of [-1, 1]) f.beam([x, 0, 1.34 * s], [x, 3.971, 1.34 * s], 0.077, cane)
        f.beam([x, 3.78, -1.73], [x, 3.78, 1.73], 0.075, cane)
        f.oval([x, 3.5, 0.18], [0.167, 0.23, 0.167], 0xffb04c, 6, light)
      }
      const a = post(1),
        b = post(n - 1)
      const p = (t: number, fall = 0): XYZ => [a + (b - a) * t, 3.79 - 2.5 * t * (1 - t) - fall, -1.36]
      for (let j = 0; j < 12; j++) {
        const c = [ivory, lagoon, gold, scarlet][j % 4]
        f.beam(p(j / 12), p((j + 1) / 12), 0.02, timber)
        if (index === 1) {
          const u = j / 12,
            v = (j + 0.74) / 12
          f.face([p(u), p(v), p(v, 1.32 - (j % 3) * 0.25), p(u, 1.34 - (j % 3) * 0.25)], [0, 0, 1], c, fabric)
        } else f.face([p(j / 12), p((j + 0.82) / 12), p((j + 0.4) / 12, 0.394)], [0, 0, 1], c, fabric)
      }
    }
    g.append(local, d.x, d.y + (index % 2) * 0.009, d.z, Math.atan2(d.sin, d.cos))
  }
}

const bands = [0x357abb, 0x239bba, 0x36b79e, 0xffcc42, 0xec6846, 0xbb3b54]
export function hagdan(g: Geometry) {
  for (const [j, { flight, steps }] of hillStairs.entries()) {
    const pieces = new Geometry(),
      f = new Frame(pieces)
    for (const [i, step] of steps.entries()) {
      const u = (i + 0.5) * step.width - flight.width / 2
      const c = bands[(j * 2 + Math.floor(i / 4)) % bands.length]
      f.box(u, step.y - 1.233, 0, step.width, 1.169, step.depth, 0xafa494, concrete)
      f.box(u, step.y - 0.069, 0, step.width + 0.007, 0.069, step.depth + 0.022, c, concrete)
      f.box(u + step.width / 2, step.y - 0.158, 0, 0.055, 0.146, step.depth, c)
      if (i % 3 === 0) f.box(u + 0.19, step.y - 0.006, 0, 0.058, 0.018, step.depth, ivory)
      if (i % 4 === 0 || i === steps.length - 1) {
        const v = step.depth / 2 - 0.03
        f.box(u, step.y - 0.28, v, 0.091, 1.276, 0.091, ivory)
        if (i > 0) {
          const k = Math.floor((i - 1) / 4) * 4,
            prev = steps[k]
          f.beam([u - (i - k) * step.width, prev.y + 1, v], [u, step.y + 1, v], 0.057, blue)
        }
      }
    }
    g.append(pieces, flight.x, 0, flight.z, Math.atan2(flight.sin, flight.cos))
  }
}
