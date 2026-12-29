import { Frame, metal, light, concrete, wood, plaster } from "../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { avenues, groves, mallBays, mallTrees, walkPiers } from "../../../../shared/moa/boulevard.js"
import { ends, southWalk } from "../../../../shared/moa/galleries.js"
import { inTerminal } from "../../../../shared/moa/terminal.js"
import { plaza, mallX, mallZ, levelY } from "../../../../shared/moa/site.js"
import {
  aqua,
  bright,
  ink,
  pearl,
  navy,
  glowStrip,
  rod,
  sign,
  planter,
  tarmac,
  turf,
  type Detail,
  type Exhibit,
} from "./kit.js"

const asphalt = 0x46515d,
  paint = 0xf7f1d6,
  stripe = 0xf9c248
const ground = plaza + 0.032
const crossingDepth = 6.1

// Lane paint is batched with the road directly beneath it. Keep the rounded
// turn at the Globe separate from the two straight connecting avenues.
export function flat(
  f: Frame,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  color: number,
  finish = plaster,
) {
  const a = w * 0.5,
    b = d * 0.5
  f.face(
    [
      [x - a, y, z - b],
      [x + a, y, z - b],
      [x + a, y, z + b],
      [x - a, y, z + b],
    ],
    [0, 1, 0],
    color,
    finish,
  )
}
function roads(g: Geometry, detail: Detail) {
  const f = new Frame(g)
  for (const l of avenues) {
    const { u, v, w, d, vertical } = l
    const width = vertical ? w : d,
      length = vertical ? d : w
    const line = (
      across: number,
      along: number,
      breadth: number,
      span: number,
      color: number,
      h = 0.035,
      kind = plaster,
    ) => {
      flat(
        f,
        u + (vertical ? across : along),
        ground + h,
        v + (vertical ? along : across),
        vertical ? breadth : span,
        vertical ? span : breadth,
        color,
        kind,
      )
    }
    line(0, 0, width + 0.78, length, 0xb2b2a3, -0.009, concrete)
    line(0, 0, width, length, asphalt, 0, tarmac)
    for (let j = 4; j < length - 2; j += 6) {
      const along = j - length * 0.5
      const x = u + (vertical ? 0 : along),
        z = v + (vertical ? along : 0)
      if (Math.hypot(x + 244, z) < 45) continue
      if (vertical && (Math.abs(z) > 316 || (u < 0 && Math.abs(z) < 15))) continue
      if (!vertical && Math.abs(z) > 310 && [-179, -75, 75, 144, 300].some((c) => Math.abs(x - c) < 14))
        continue
      for (const s of ends) {
        line(0.15 * s, along, 0.115, 6.04, stripe)
        line((width / 2 - 0.47) * s, along, 0.2, 6.04, paint)
        if (detail && width > 16) line(width * 0.24 * s, along, 0.14, 2.55, paint)
      }
    }
    if (vertical)
      for (const stop of [-138, -70, 0, 70, 138]) {
        // The short garage approaches only have room for the centre crossing.
        if (Math.abs(stop) + crossingDepth / 2 > length / 2) continue
        if (u === -179 && !stop) continue
        line(0, stop, width, crossingDepth, 0x70808b, 0.047)
        for (let j = 1.25; j < width - 0.35; j += 1.45) line(j - width / 2, stop, 0.77, 5.65, bright, 0.06)
      }
  }
  const ring = (r: number, a: number, h: number): XYZ => [-244 + r * Math.cos(a), ground + h, r * Math.sin(a)]
  const n = detail ? 112 : 64
  for (let j = 0; j < n; j++) {
    const a = (j * TAU) / n,
      b = ((j + 1) * TAU) / n
    function arc(r: number, w: number, h: number, tint: number, mat = plaster) {
      f.face([ring(r, a, h), ring(r + w, a, h), ring(r + w, b, h), ring(r, b, h)], [0, 1, 0], tint, mat)
    }
    arc(0, 24, 0.13, 0x679649, turf)
    arc(23.8, 20.7, 0.023, asphalt, tarmac)
    arc(24.4, 0.74, 0.079, j % 2 ? 0xf9e8aa : 0x2f4152)
    arc(25.5, 0.19, 0.06, stripe)
    if (j % 2) arc(34, 0.19, 0.06, paint)
    if (Math.abs(Math.sin(a)) > 0.31) arc(43.68, 0.45, 0.067, bright)
  }
  for (const b of mallBays) {
    if (Math.abs(b.z - mallZ) > 200) continue
    const u = b.x - mallX,
      v = b.z - mallZ
    flat(f, u, ground, v, 4.8, 10.6, asphalt, tarmac)
    for (const s of ends) flat(f, u, ground + 0.038, v + s * 4.8, 4.7, 0.17, paint)
  }
}

function palmCourt(g: Geometry, detail: Detail, s: number) {
  const f = new Frame(g)
  for (const a of mallTrees) {
    if ((a.z - mallZ) * s < 0 || a.y > plaza + 0.09) continue
    const u = a.x - mallX,
      v = a.z - mallZ
    flat(f, u, ground, v, 3.63, 3.63, ink, metal)
    flat(f, u, ground + 0.018, v, 3.26, 3.26, 0x497052, turf)
    if (detail === 2)
      for (const edge of ends) {
        f.box(u, ground, v + 1.65 * edge, 3.4, 0.14, 0.16, pearl, concrete)
        f.box(u + 1.65 * edge, ground, v, 0.16, 0.14, 3.4, pearl, concrete)
      }
  }
  for (const x of [-191, 285])
    for (const z of [20, 51, 88, 120, 154, 191, 225, 259, 298]) {
      const v = z * s,
        arm = x < 0 ? 1 : -1
      rod(g, [x, plaza, v], [x, 16.2, v], 0.12, ink)
      rod(g, [x, 15.6, v], [x + 2.73 * arm, 16.3, v], 0.11, ink)
      f.box(x + 2.65 * arm, 16.12, v, 1.25, 0.21, 0.49, bright, light)
      if (detail) {
        const tint = z % 2 ? 0x0058ac : 0xd53c80
        f.box(x, 11.7, v + 0.91, 0.12, 3.16, 1.55, tint, plaster)
        for (const side of ends)
          sign(
            g,
            z % 2 ? "SM" : "Sky",
            x + 0.08 * side,
            12.16,
            v + 0.9,
            1.31,
            1.2,
            (side * Math.PI) / 2,
            tint,
            bright,
            "monogram",
          )
      }
    }
  for (const { u, v, w, d } of groves) {
    if (v * s < 0) continue
    for (const side of ends) {
      f.box(u, plaza, v + d * 0.5 * side, w, 0.23, 0.28, pearl, concrete)
      if (inTerminal(u, v)) {
        for (const a of ends) f.box(u + w * 0.5 * side, plaza, v + a * 27.5, 0.28, 0.23, 11, pearl, concrete)
        continue
      }
      f.box(u + w * 0.5 * side, plaza, v, 0.28, 0.23, d, pearl, concrete)
      if (detail && d > 34) {
        for (const dz of [-9, 9]) {
          const x = u + (w * 0.5 + 1.4) * side,
            z = v + dz
          f.box(x, plaza, z, 0.62, 0.43, 3.6, ink, metal)
          f.box(x, plaza + 0.44, z, 0.94, 0.13, 4.3, 0xac6740, wood)
          f.box(x - side * 0.38, plaza + 0.52, z, 0.14, 0.63, 4.23, 0xb97647, wood)
          if (detail === 2) planter(g, x, plaza, z + 3.2, 0.83, detail)
        }
      }
    }
  }
  for (const v of [69, 138, 250]) {
    const x = -169.3
    for (const z of [v - 4, v + 4]) rod(g, [x, plaza, z * s], [x, 10.54, z * s], 0.084, ink)
    f.box(x, 9.21, v * s, 0.28, 1.55, 8.43, navy, metal)
    sign(
      g,
      v === 69
        ? "MAIN MALL   →"
        : v === 138
          ? s > 0
            ? "NORTH ARCADE   →"
            : "SOUTH ARCADE   →"
          : "P    CAR PARK",
      -169.48,
      9.28,
      v * s,
      8.23,
      1.4,
      -Math.PI / 2,
      navy,
      bright,
      "directory",
    )
  }
  for (const u of [-75, 75]) {
    const v = s * 270
    f.box(u, 12, v, 16.99, 2.34, 1.32, ink, metal)
    sign(
      g,
      s > 0 ? "P    NORTH PARKING" : "P    SOUTH PARKING",
      u,
      12.19,
      v + s * 0.69,
      15.84,
      1.94,
      s > 0 ? Math.PI : 0,
      navy,
      bright,
      "directory",
    )
    sign(
      g,
      "EXIT      •      BGC",
      u,
      12.19,
      v - s * 0.69,
      15.84,
      1.94,
      s > 0 ? 0 : Math.PI,
      0x127763,
      bright,
      "directory",
    )
    for (const dx of [-8.6, 8.6]) rod(g, [u + dx, plaza, v], [u + dx, 14.32, v], 0.17, ink)
    glowStrip(g, [u - 8.5, 11.9, v], [u + 8.5, 11.9, v], 0.076)
  }
}

// A raised open crossing from the southern bays into Level 2. The outer
// chords spring from the piers, keeping the highway clear below the deck.
function footbridge(g: Geometry, detail: Detail) {
  const { u, v, d, w } = southWalk,
    deck = levelY(2)
  const f = new Frame(g)
  for (const x of walkPiers) {
    for (const s of ends) rod(g, [x, plaza + 3, v], [x, deck - 0.54, v + s * 4], 0.39, pearl)
    f.box(x, deck - 0.86, v, 1.64, 0.51, d, ink, metal)
  }
  for (const s of ends) {
    const z = v + s * d * 0.5
    f.box(u, deck - 0.83, z, w, 0.56, 0.32, ink, metal)
    if (detail) {
      f.box(u, deck - 0.63, z + s * 0.18, w, 0.08, 0.05, aqua, light)
      f.box(u, deck + 1.19, z, w, 0.12, 0.21, pearl, metal)
      for (let x = -234; x < -132; x += 3) f.box(x, deck, z, 0.09, 1.25, 0.18, ink, metal)
      flat(f, u, deck + 0.023, v + s * 3.45, w, 0.24, 0xa76a41)
    }
    for (let j = 0; j < walkPiers.length; j++) {
      const start = walkPiers[j],
        span = (walkPiers[j + 1] ?? -132) - start
      const point = (i: number): XYZ => [
        start + (span * i) / 16,
        deck - 0.57 + Math.sin((Math.PI * i) / 16) * span * 0.124,
        z + s * 0.36,
      ]
      for (let i = 0; i < 16; i++) {
        const a = point(i)
        rod(g, a, point(i + 1), 0.23, pearl)
        if (detail && i % 2) rod(g, [a[0], deck - 0.59, a[2]], a, 0.052, ink)
      }
    }
  }
}
export const boulevardExhibits: Exhibit[] = [
  {
    name: "South footbridge",
    u: southWalk.u,
    v: southWalk.v,
    y: levelY(2),
    radius: 53,
    zone: "outside",
    draw: footbridge,
  },
  { name: "Seaside Boulevard", u: 0, v: 0, y: plaza, radius: 476, zone: "outside", draw: roads },
  ...ends.map((s) => ({
    name: "Palm Court",
    u: 0,
    v: 164 * s,
    y: plaza,
    radius: 353,
    zone: "outside" as const,
    draw(g: Geometry, detail: Detail) {
      palmCourt(g, detail, s)
    },
  })),
]
