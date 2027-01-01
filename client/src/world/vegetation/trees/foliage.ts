import { randomSequence } from "../../../../../shared/random.js"
import { type XYZ, TAU } from "../../../rendering/geometry.js"
import { TreeGeometry, between, canopyLight, fruitSkin, limb, mixColor, offset, palmBark, roots } from "./branches.js"
import type { Detail, TreeDetail } from "./detail.js"
import { conifer, fruitTree, species, type Species } from "./species.js"

// Width stations along folded blades. A lobed oak, a pointed heart, a long
// citrus leaf and a round, tapered apple leaf have distinct silhouettes.
type Profile = readonly (readonly [number, number])[]
const lobed: Profile = [
  [0.22, 0.76],
  [0.39, 0.55],
  [0.56, 1.08],
  [0.68, 0.68],
  [0.83, 0.78],
]
const heart: Profile = [
  [0.19, 0.91],
  [0.38, 1],
  [0.72, 0.58],
]
export const lance: Profile = [
  [0.47, 1],
  [0.72, 0.65],
]
export const oval: Profile = [
  [0.22, 0.72],
  [0.53, 1],
  [0.8, 0.62],
]
export const simple: Profile = [[0.48, 1]]

function tone(tree: Species, light: number) {
  const ramp = tree.tones
  const t = Math.max(0, Math.min(4.999, light)),
    i = Math.floor(t)
  return mixColor(ramp[i], ramp[i + 1], t - i)
}

export function blade(
  g: Pick<TreeGeometry, "point" | "indices">,
  start: XYZ,
  a: number,
  len: number,
  width: number,
  rise: number,
  tilt: number,
  col: number,
  profile: Profile,
) {
  const dx = Math.cos(a),
    dz = Math.sin(a)
  const [x, y, z] = start
  // The centre fold shares its base and tip, with lighter, thinner margins.
  const k = g.point(x, y, z, col, dx * 0.24, 1, dz * 0.24, 0.24, 0, 0)
  const peak = g.point(
    x + dx * len * 0.51,
    y + rise * 0.51 + len * 0.16,
    z + dz * len * 0.51,
    col,
    dx * 0.59,
    1,
    dz * 0.59,
    0.52,
    0,
    0.51,
  )
  const end = g.point(x + dx * len, y + rise, z + dz * len, col, dx, 0.52, dz, 1, 0, 1)
  for (const side of [-1, 1]) {
    let prev = k
    for (const [t, w] of profile) {
      const s = w * side * width
      const u = g.point(
        x + dx * len * t - dz * s,
        y + t * rise + tilt * s + 0.04 * len,
        z + dz * len * t + dx * s,
        col,
        dx * t - dz * (side * 0.45 - tilt),
        1,
        dz * t + dx * (side * 0.45 - tilt),
        0.4 + 0.55 * t,
        side,
        t,
      )
      g.indices.push(prev, u, peak)
      prev = u
    }
    g.indices.push(prev, end, peak)
  }
}

function fruit(g: TreeGeometry, at: XYZ, a: number, size: number, apple: boolean) {
  const p = offset(at, a, 0.057, -0.14 - size * 0.78)
  const [x, y, z] = p
  g.tube(at, [x, y + size * 0.52, z], 0.022, 0.014, 0x69452c, 5)
  blade(g, between(at, p, 0.43), a + 1, 0.34, 0.09, 0.08, 0.4, 0x649e33, lance)
  const col = apple
    ? mixColor(0xc51e24, 0xfc5930, (size - 0.143) * 13)
    : mixColor(0xf7770c, 0xffbd2b, (size - 0.143) * 13)
  const shape = apple
    ? [
        [-0.91, 0.37],
        [-0.65, 0.77],
        [0.11, 1],
        [0.66, 0.91],
        [0.92, 0.55],
        [0.72, 0],
      ]
    : [
        [-1, 0],
        [-0.77, 0.63],
        [-0.26, 0.97],
        [0.33, 0.94],
        [0.78, 0.61],
        [1, 0],
      ]
  g.loft(
    shape.map(([h, r]) => [y + h * size, r * size, r * size, x, z]),
    col,
    9,
    fruitSkin,
  )
  if (apple) g.oval([x, y - 0.86 * size, z], [0.4 * size, 0.14 * size, 0.4 * size], 0xb6241c, 6, fruitSkin)
}

function twig(g: TreeGeometry, start: XYZ, end: XYZ, color: number, weight: number) {
  g.tube(start, end, weight, weight * 0.33, color, 4)
}

function crown(
  g: TreeGeometry,
  tree: Species,
  origin: XYZ,
  a: number,
  light: number,
  seed: number,
  detail: Detail,
) {
  const close = detail !== "middle"
  const random = randomSequence(seed)
  const form =
    tree.name === "oak" ? lobed : tree.name === "linden" ? heart : tree.name === "orange" ? lance : oval
  const size = tree.radius / 5.55
  const count = fruitTree(tree) ? 5 : 6
  for (let j = 0; j < count; j++) {
    const heading = a + j * 2.4 + random() * 0.72
    const reach = size * (0.65 + 0.74 * random())
    const rise = (j === 0 ? 1.16 : 0.98 - j * 0.31) + random() * 0.46
    const tip = offset(origin, heading, reach, size * rise)
    const shade = light + (rise - 0.3) * 0.52 + random() * 0.68 - 0.31
    twig(g, origin, tip, tree.bark, 0.033)
    const details = randomSequence(seed * 71 + j * 312)
    const fans = detail === "light" ? 2 : 3
    for (let f = 0; f < fans; f++) {
      const t = (f + 1) / fans
      const base = between(origin, tip, t)
      const direction = heading + (f === 0 ? -1 : f === 1 ? 1 : 0) * 1.03
      const lit = shade + 0.62 * t - 0.2
      // Use the same branch tips at both distances. The middle level folds a
      // rosette into two larger facets so the gaps between boughs stay open.
      const n = detail === "near" ? 7 : detail === "light" ? 3 : 2
      for (let k = 0; k < n; k++) {
        const angle = direction + (k / n - 0.46) * (close ? 5.69 : 3.95) + details() * 0.39
        const len = size * (0.46 + details() * 0.42) * (detail === "near" ? 1 : 1.31)
        const width =
          len *
          (detail === "near"
            ? (form === lance ? 0.304 : 0.384) * (0.84 + details() * 0.53)
            : close
              ? 0.5
              : 0.72)
        const h = len * (details() * 0.94 - 0.65 + rise * 0.26)
        const tint = tone(tree, lit + (details() - 0.55) * 1.32 + h * 0.62)
        blade(g, base, angle, len, width, h, details() * 1.22 - 0.61, tint, close ? form : simple)
      }
    }
  }
}

function broadleaf(g: TreeGeometry, tree: Species, detail: Detail, seed: number) {
  const random = randomSequence(1873 + seed * 917)
  const close = detail !== "middle"
  const h = tree.height,
    r = tree.radius,
    crop = fruitTree(tree)
  const sway = random() * TAU
  const centre = (t: number) =>
    offset([0, 0, 0], sway + 0.88 * Math.sin(t * 6.4), Math.pow(t, 1.2) * r * 0.2, t * h)
  const bark = tree.bark
  const foot: XYZ = [0, -1, 0]

  const trunk = [foot, [0, 0.16, 0] as XYZ, ...[0.09, 0.21, 0.33, 0.49, 0.62, 0.75, 0.89].map(centre)]
  limb(g, trunk, [0.74, 0.6, 0.47, 0.42, 0.37, 0.285, 0.21, 0.139, 0.044], bark, close ? 14 : 8)
  if (close) roots(g, bark, sway, 0.97)
  const count = crop ? 10 : 12
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1)
    const a = i * 2.4 + sway + 0.37 * random()
    const origin = centre(0.215 + t * 0.55)
    const span = r * (0.52 + 0.19 * random()) * Math.sqrt(1 - t * t)
    const high = (0.422 + 0.466 * t + (random() - 0.5) * 0.115) * h
    const top = offset(centre(high / h), a, span, 0)
    const fork = offset(between(origin, top, 0.34), a + 0.99, 0.28, -0.27)
    const bend = offset(between(origin, top, 0.68), a - 0.96, 0.32, -0.29)
    const toneIndex = 1.48 + 1.9 * t + 0.97 * (random() - 0.5)
    const jointHeight = 0.19 + random() * 0.19
    const base = 0.265 - 0.14 * t
    limb(g, [origin, fork, bend, top], [base, base * 0.75, base * 0.5, 0.057], bark, close ? 8 : 5)
    for (let j = 0; j < 4; j++) {
      const id = seed * 2041 + i * 73 + j * 367 + 1093
      const split = randomSequence(id)
      const heading = a + [1.31, -1.27, 0.18, 2.46][j] + (split() - 0.5) * 0.68
      const source = j === 3 ? fork : j === 2 ? top : bend
      // Carry a fourth cluster back toward the trunk. The other three spread
      // past the fork, leaving a broken silhouette above a shaded lower tier.
      const tip = offset(
        j === 3 ? between(bend, top, 0.27) : top,
        heading,
        (0.15 + 0.122 * split()) * r,
        (split() - 0.34) * r * 0.26 + (j === 3 ? 0.54 : 0),
      )
      const elbow = offset(
        between(source, tip, 0.53),
        heading + 0.9,
        0.17,
        j === 3 ? jointHeight : -jointHeight * 0.48,
      )
      if (close || crop) limb(g, [source, elbow, tip], [0.087 - 0.033 * t, 0.052, 0.023], bark, close ? 5 : 3)
      else twig(g, source, tip, bark, 0.078)
      crown(g, tree, tip, heading, toneIndex + 0.37 * (split() - 0.5), id, detail)
      if (crop && j !== 3 && i < 7 && split() > 0.19) {
        const spur = offset(between(elbow, tip, 0.62), heading, 0.56, -0.42 - split() * 0.52)
        twig(g, elbow, spur, bark, 0.046)
        const amount = split() > 0.71 ? 3 : 2
        const leaves = close ? 9 : 4
        for (let leaf = 0; leaf < leaves; leaf++) {
          const t = (leaf + 1) / leaves
          const side = heading + leaf * 2.4
          blade(
            g,
            between(elbow, spur, t),
            side,
            close ? 0.51 : 0.61,
            close ? 0.18 : 0.34,
            0.24 * Math.sin(leaf * 8.2),
            0.39,
            tone(tree, toneIndex + 0.66 * Math.cos(side)),
            close ? oval : simple,
          )
        }
        for (let k = 0; k < amount; k++) {
          const angle = heading + (k * TAU) / amount
          const p = offset(spur, angle, 0.21 + 0.1 * split(), -0.09 - split() * 0.23)
          twig(g, spur, p, bark, 0.019)
          // Consume the same seed sequence at every distance so fruit stays on its spur.
          const tint = tone(tree, 2.24 + split()),
            size = 0.143 + split() * 0.064
          if (close) {
            blade(g, p, angle, 0.49, 0.13, 0.12, -0.38, tint, oval)
            fruit(g, p, angle, size, tree.name === "apple")
          } else {
            const centre = offset(p, angle, 0.057, -0.14 - size * 0.78)
            twig(g, p, centre, bark, 0.028)
            g.oval(centre, [size, size, size], tree.name === "apple" ? 0xe63826 : 0xff971a, 4, fruitSkin)
          }
        }
      }
    }
  }
}

// Each spray has a raised spine and serrated edges, with smaller shoots
// alternating on either side of a bowed, upturned branch.
const needles: Profile = [
  [0.15, 0.89],
  [0.23, 0.27],
  [0.34, 1.09],
  [0.42, 0.28],
  [0.53, 1.06],
  [0.63, 0.27],
  [0.74, 0.81],
  [0.8, 0.19],
  [0.88, 0.5],
]
const shoot: Profile = [
  [0.28, 0.92],
  [0.43, 0.33],
  [0.58, 1],
  [0.69, 0.29],
  [0.84, 0.55],
]
function evergreen(g: TreeGeometry, tree: Species, detail: Detail, seed: number) {
  const close = detail !== "middle"
  const h = tree.height,
    r = tree.radius
  const random = randomSequence(43673 + seed * 39)
  const lean = random() * TAU
  const stem = (y: number) => offset([0, 0, 0], lean, 0.48 * (y / h) ** 2, y)

  limb(
    g,
    [-1, 0.25, 1.2, h * 0.22, h * 0.45, h * 0.72, h].map(stem),
    [0.74, 0.55, 0.46, 0.395, 0.302, 0.172, 0.034],
    tree.bark,
    close ? 13 : 7,
  )
  if (close) {
    roots(g, tree.bark, lean, 0.87)
    for (let i = 0; i < 11; i++) {
      const start = stem(1.87 + i * 0.216),
        a = 2.4 * i + lean
      const p = offset(start, a, 0.52 + random() * 0.61, random() * 0.56 - 0.23)
      limb(g, [start, p, offset(p, a + 0.41, 0.17, 0.15)], [0.096, 0.055, 0.013], tree.bark, 6)
    }
  }
  const highland = tree.name === "pine"
  const whorls = highland ? 11 : tree.name === "spruce" ? 15 : 13
  for (let row = 0; row < whorls; row++) {
    const t = row / (whorls - 1)
    const height = h * (highland ? 0.456 + t * 0.523 : 0.217 + t * 0.772)
    const crown = highland ? (0.71 + 0.31 * Math.sin(t * 4.35)) * (1 - 0.69 * t ** 5) : 1 - 0.97 * t
    const spread = r * crown * (1.06 + 0.14 * Math.sin(row * 1.4))
    // Pine boughs step in uneven tiers: the dark lower shelf and the
    // staggered upper shoots make a layered silhouette at every LOD.
    // Group the rows in pairs with one deep, blue-green fold underneath.
    // The atlas inherits the same rhythm as the individual needle sprays.
    const lower = (row + seed) % 2 === 0
    const light = .94 + 2.35 * t + (lower ? -.42 : .28) * (1 - .51 * t)
    const n = 8 - Math.floor(t * 3) + (row % 3 === 0 ? 1 : 0)
    for (let j = 0; j < n; j++) {
      const bud = randomSequence(2342 + seed * 5021 + row * 149 + j * 5607)
      const a = (j * TAU) / n + row * 2.4 + lean + bud() * 0.36
      const span = spread * (0.8 + bud() * 0.41)
      const start = stem(height + (bud() - 0.51) * 0.65)
      const sag = span * (tree.name === "spruce" ? 0.38 : 0.24) * (1.12 - t) + bud() * 0.43
      const rise = highland ? 2.2 * (1 - t) + bud() * 0.9 : (t - 0.32) * 1.08 + bud() * 0.48
      function joint(t: number) {
        return offset(start, a + 0.12 * Math.sin(t * Math.PI), span * t, t * rise - sag * Math.sin(t * 2.08))
      }
      const end = joint(1),
        c = light + (bud() - 0.5) * 0.93
      const bough = [start, joint(1 / 3), joint(2 / 3), end]
      limb(g, bough, [0.106 - 0.054 * t, 0.067 - 0.028 * t, 0.033, 0.01], tree.bark, close ? 5 : 3)
      const pairs = detail === "near" ? 7 : 4
      for (let k = 0; k < pairs; k++) {
        const u = (k + 0.62) / pairs
        // Pin needles to the straight segments of the rendered branch.
        const along = u * (bough.length - 1),
          segment = Math.floor(along)
        const base = between(bough[segment], bough[segment + 1], along - segment)
        for (const side of [-1, 1]) {
          const angle = a + side * (1.35 - u * 0.76 + bud() * 0.26)
          const len = (0.79 + span * 0.219) * (1.15 - 0.48 * u) * (0.77 + bud() * 0.33) * (1 - 0.41 * t ** 5)
          const drop = -(0.21 + bud() * 0.49) * len + 0.35 * (t + u - 0.73)
          // Alternate a few lower-right needle tips into the shadow ramp,
          // giving the tier a broken scallop edge instead of a hard outline.
          const shade = c + u * 0.82 + bud() * 0.62 - 0.22 - (u > 0.72 && side > 0 && t < 0.72 ? 0.48 : 0)
          if (detail === "near") {
            blade(g, base, angle, len, len * 0.365, drop, 0.38 * side, tone(tree, shade), needles)
            const eye = offset(base, angle, len * 0.31, drop * 0.31 + 0.065)
            blade(
              g,
              eye,
              angle + side * 0.59,
              len * 0.62,
              len * 0.156,
              drop - 0.19,
              side * 0.6,
              tone(tree, shade - 0.55),
              shoot,
            )
            blade(
              g,
              base,
              angle - side * 0.54,
              len * 0.86,
              len * 0.17,
              drop + 0.34,
              -side * 0.4,
              tone(tree, shade + 0.38),
              shoot,
            )
          } else {
            blade(
              g,
              base,
              angle,
              len * 1.22,
              len * 0.72,
              drop - 0.15,
              0.53 * side,
              tone(tree, shade),
              close ? needles : simple,
            )
            blade(
              g,
              base,
              angle - side * 0.68,
              len * 1.04,
              len * 0.47,
              drop + 0.38,
              -0.34 * side,
              tone(tree, shade + 0.21),
              simple,
            )
          }
        }
      }
      blade(g, end, a, 0.56, 0.16, 0.39, 0.15, tone(tree, c + 1.08), close ? needles : simple)
    }
  }
}

function palm(g: TreeGeometry, tree: Species, detail: Detail) {
  const close = detail !== "middle"
  const crown: XYZ = [1.46, tree.height - 1.38, 0.21]

  limb(
    g,
    [[0, -1, 0], [0, 0.36, 0], [0.13, 3, 0], [0.64, 6, 0.12], [1.24, 8.9, 0.18], [1.48, 10.9, 0.23], crown],
    [0.67, 0.48, 0.35, 0.3, 0.265, 0.28, 0.44],
    tree.bark,
    close ? 12 : 7,
    palmBark,
  )
  palmFronds(g, crown, tree.radius, detail, 8397)
}

export function palmFronds(g: TreeGeometry, crown: XYZ, radius: number, detail: TreeDetail, seed: number) {
  const tree = species.find((s) => s.name === "palm")!
  const random = randomSequence(seed)
  const close = detail === "near" || detail === "light"
  const pairs = detail === "near" ? 21 : detail === "light" ? 13 : 9
  const extraWidth = detail === "near" ? 0 : detail === "light" ? 0.056 : 0.17
  for (let k = 0; k < 10; k++) {
    const a = k * 2.4
    const p = offset(crown, a, 0.38 + (k % 2) * 0.2, -0.32 - (k % 3) * 0.25)
    twig(g, crown, p, 0x887034, 0.081)
    g.oval(p, [0.26, 0.34, 0.26], k % 2 ? 0xc68a29 : 0x94932d, close ? 8 : 5, fruitSkin)
  }
  for (let j = 0; j < 18; j++) {
    const a = j * 2.4,
      layer = j % 4
    const span = radius * (1 - layer * 0.099) * (0.91 + 0.11 * random())
    const down = 3.23 - layer * 1.27
    const col = 0.89 + layer * 0.88 + random() * 0.6
    const node = (t: number) =>
      offset(crown, a + 0.087 * t * t, t * span, Math.sin(Math.PI * t) * 1.83 - down * t)
    for (let k = 0; k < pairs; k++) {
      const t = k / pairs,
        p = node(t),
        end = node((k + 1) / pairs)
      const width = (1 - t * 0.68) * 0.064
      const tint = tone(tree, col + t * 0.52)
      g.tube(p, end, width, width * 0.94, tint, 4)
      for (const s of [-1, 1]) {
        const reach = 0.39 + 0.97 * Math.sin((t + 0.13) * 2.61)
        const heading = a + s * (1.28 - 0.88 * t + random() * 0.12)
        blade(
          g,
          p,
          heading,
          reach,
          0.119 + random() * 0.055 + extraWidth,
          -0.42 - 0.52 * t + random() * 0.26 + 0.38 * Math.cos(t * Math.PI),
          0.57 * s,
          tone(tree, col + 0.91 * random() + 0.24 * t),
          close ? lance : simple,
        )
      }
    }
  }
}

export function treeGeometry(type: number, detail: Detail) {
  const g = new TreeGeometry(),
    tree = species[type]
  if (conifer(tree)) evergreen(g, tree, detail, type)
  else if (tree.name === "palm") palm(g, tree, detail)
  else broadleaf(g, tree, detail, type)
  return canopyLight(g, tree.radius, tree.height)
}
