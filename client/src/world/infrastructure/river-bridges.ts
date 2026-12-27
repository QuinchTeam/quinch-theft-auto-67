import {
  eastEnd,
  hasRail,
  linkCenter,
  linkLevel,
  linkPiers,
  panelLength,
  riverLinks,
  sideWidth,
  westEnd,
  type RiverLink,
} from "../../../../shared/metro/crossings.js"
import { concrete, Frame, light, metal, plaster, tile } from "../../rendering/frame.js"
import type { XYZ } from "../../rendering/geometry.js"
import type { Detail } from "../../rendering/lod.js"
import { at } from "../props/fixtures.js"
import { board } from "../props/signs/bgc.js"
import type { BlockModel } from "../sites.js"

const dark = 0x263640,
  iron = 0x3d535e,
  chalk = 0xece6cc,
  ochre = 0xffbd3e,
  cement = 0x959c9c
const accents = { truss: 0xf59c32, arch: 0x4ee6e8, cable: 0xff497f }
const steel = { truss: 0xb4492a, arch: 0xe7edde, cable: 0x2e525e }

function rod(f: Frame, a: XYZ, b: XYZ, r: number, tint: number, finish = metal) {
  f.g.tube(a, b, r, r, tint, 5, finish, finish)
}

// Four-metre chords match the collision slabs. The painted stripes, footway,
// deck edges and handrail follow the same slope along each chord.
function road(f: Frame, link: RiverLink, x: number, detail: Detail) {
  const a = linkLevel(link, x),
    b = linkLevel(link, x + panelLength)
  const end = x + panelLength
  const slope = (b - a) / panelLength
  const edge = sideWidth(link),
    half = link.width / 2
  const accent = accents[link.kind],
    trim = steel[link.kind]
  const near = detail === 2
  const rail = hasRail(x + panelLength / 2)
  function strip(z: number, w: number, h: number, tint: number, finish: number) {
    f.face(
      [
        [x, a + h, z - w / 2],
        [end, b + h, z - w / 2],
        [end, b + h, z + w / 2],
        [x, a + h, z + w / 2],
      ],
      h < 0 ? [slope, -1, 0] : [-slope, 1, 0],
      tint,
      finish,
    )
  }
  function wall(z: number, h0: number, h1: number, tint: number, finish: number) {
    f.face(
      [
        [x, a + h0, z],
        [end, b + h0, z],
        [end, b + h1, z],
        [x, a + h1, z],
      ],
      [0, 0, Math.sign(z)],
      tint,
      finish,
    )
  }
  strip(0, edge * 2, 0.023, 0x434c53, concrete)
  strip(0, edge * 2, -0.84, iron, metal)
  const i = (x - westEnd) / panelLength
  for (const s of [-1, 1]) {
    wall(edge * s, -0.84, 0.024, trim, metal)
    if (!detail) continue
    strip(s * (edge - link.walk / 2), link.walk, 0.065, 0x999d99, tile)
    strip(s * (half - 0.46), 0.16, 0.048, chalk, plaster)
    if (rail) {
      strip(s * 0.16, 0.16, 0.046, ochre, plaster)
      if (i % 2 === 0) {
        for (let d = 3.65; d < half - 1.9; d += 3.65) strip(s * d, 0.16, 0.048, chalk, plaster)
      }
      const outside = s * (edge - 0.04)
      wall(outside, 0.05, 0.55, cement, concrete)
      wall(s * (edge - 0.28), 0.05, 0.55, cement, concrete)
      strip(s * (edge - 0.16), 0.25, 0.55, iron, metal)
      const post = s * (edge - 0.14)
      f.box(x, a + 0.5, post, 0.15, 0.7, 0.19, dark, metal)
      wall(post, 1.04, 1.19, trim, metal)
      strip(post, 0.18, 1.19, accent, light)
      if (near) {
        wall(post, 0.77, 0.83, iron, metal)
        wall(s * (edge + 0.012), -0.56, -0.4, accent, light)
        f.box(x, a + 0.6, post, 0.24, 0.21, 0.28, i % 4 ? chalk : accent, light)
        strip(s * (half + 0.22), 0.32, 0.074, i % 2 ? 0xffc953 : 0x242e34, plaster)
      }
    }
    if (near && i % 4 === 0) {
      f.box(x, a - 1.2, s * (edge - 1.6), 0.3, 0.46, 3.2, trim, metal)
      f.box(x, a + 0.024, s * (half / 2), 0.095, 0.013, half - 0.15, dark, metal)
    }
  }
}

function support(f: Frame, link: RiverLink, x: number, detail: Detail) {
  const cable = link.kind === "cable",
    y = linkLevel(link, x)
  const width = sideWidth(link),
    outset = cable ? width + 1.3 : width - 2.4
  f.box(x, y - 2.3, 0, 4.1, 1.5, outset * 2 + 3, cement, concrete)
  for (const side of [-1, 1]) {
    const z = side * outset
    f.box(x, -6, z, cable ? 5 : 2.8, y + 5.16, 2.7, cement, concrete)
    if (detail) {
      f.box(x, -1.8, z, 6.8, 3.2, 5.9, dark, concrete)
      for (const h of [0.66, 1.12]) f.box(x, h, z, 6.9, 0.23, 6, ochre, plaster)
      f.box(x, y - 3.25, z, 3.6, 0.95, 3.5, steel[link.kind], metal)
      rod(f, [x, y - 7.5, z], [x, y - 1.65, z * 0.45], 0.86, cement, concrete)
    }
    if (!cable) continue
    f.box(x, y - 1, z, 4.95, 50, 2.7, chalk, concrete)
    f.box(x, y + 0.1, z, 3.65, 49, 3.04, iron, metal)
    // Inverted Y crown with illuminated sunburst and a fan of tension stays.
    rod(f, [x, y + 17, z], [x, y + 37, 0], 1.24, chalk, concrete)
    f.box(x, y + 47, z, 5, 0.5, 3.11, ochre, light)
    if (detail) {
      f.box(x, y + 49, z, 1.1, 1.6, 1.1, 0xff4046, light)
      for (const face of [-1, 1]) {
        f.box(x + face * 2.5, y + 2.1, z, 0.16, 42, 0.45, accents.cable, light)
        rod(f, [x + face * 1.2, y + 17, z], [x + face * 1.2, y + 37, 0], 0.135, ochre, light)
      }
    }
    for (const dir of [-1, 1]) {
      const reach = dir === Math.sign(x - linkCenter) ? 120 : 88
      for (let n = 1; n <= 10; n += detail ? 1 : 2) {
        const foot = x + (dir * reach * n) / 10
        const upper: XYZ = [x, y + 18 + n * 2.8, z]
        const lower: XYZ = [foot, linkLevel(link, foot) + 0.4, side * (width + 0.12)]
        rod(f, upper, lower, 0.142, n % 3 ? chalk : ochre)
        if (detail === 2) f.box(foot, lower[1] - 1.3, lower[2], 1.8, 2.55, 0.96, iron, metal)
      }
    }
  }
  if (!cable) return
  f.box(x, y + 14.5, 0, 3.5, 2.8, 2 * outset, iron, metal)
  if (detail) {
    f.box(x, y + 15, 0, 3.6, 0.26, 2 * outset, accents.cable, light)
    f.g.tube([x - 1, y + 25, 0], [x + 1, y + 25, 0], 3.85, 3.85, ochre, 16, metal, metal)
    f.oval([x, y + 25, 0], [1.18, 3.81, 3.81], 0xffca36, 16, light)
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      const ray = (r: number): XYZ => [x, y + 25 + Math.sin(a) * r, Math.cos(a) * r]
      rod(f, ray(4.45), ray(i % 2 ? 6 : 7.2), 0.31, ochre, light)
    }
  }
}

function span(f: Frame, link: RiverLink, x: number, detail: Detail) {
  if (link.kind === "cable") return
  const truss = link.kind === "truss",
    step = truss ? 8 : panelLength
  const piers = linkPiers(link),
    first = piers[0],
    length = piers[1] - first
  if (x < first || x >= piers.at(-1)! || (x - first) % step !== 0) return
  const t = (x - first) % length
  const end = x + step,
    color = steel[link.kind]
  const height = (n: number) =>
    linkLevel(link, x + n) + (truss ? 10.2 : 0.56 + 21 * (1 - ((2 * (t + n)) / length - 1) ** 2))
  const y = height(0),
    top = height(step)
  const edge = sideWidth(link) + 0.26
  for (const side of [-1, 1]) {
    const z = side * edge
    rod(f, [x, y, z], [end, top, z], truss ? 0.41 : 0.72, color)
    if (truss || t % 8 === 0) {
      const u = truss && (x - first) % 16 === 0 ? end : x
      rod(f, [u, linkLevel(link, u), z], [x + end - u, height(end - u), z], truss ? 0.35 : 0.095, color)
    }
    if (detail) {
      const outer = z + side * (truss ? 0.4 : 0.71)
      rod(f, [x, y, outer], [end, top, outer], 0.093, accents[link.kind], light)
      if (truss) {
        rod(f, [x, linkLevel(link, x), z], [x, y, z], 0.21, iron)
        f.box(x, y - 0.52, z, 1.16, 1.1, 1.08, color, metal)
      }
    }
  }
  if (truss || (t >= 32 && t <= 56 && t % 8 === 0)) {
    rod(f, [x, y, -edge], [x, y, edge], 0.32, color)
    if (truss && detail) {
      rod(f, [x, y, -edge], [end, top, edge], 0.15, iron)
      rod(f, [end, top, -edge], [x, y, edge], 0.15, iron)
    }
  }
}

function lamp(f: Frame, link: RiverLink, x: number, s: number) {
  const y = linkLevel(link, x),
    z = s * (sideWidth(link) - 0.16)
  const tip: XYZ = [x, y + 7.46, z - s * (link.walk + 1.5)]
  rod(f, [x, y, z], [x, y + 6.2, z], 0.139, iron)
  rod(f, [x, y + 6.2, z], tip, 0.102, iron)
  f.box(x, y + 7.26, tip[2], 0.54, 0.21, 1.9, dark, metal)
  f.box(x, y + 7.21, tip[2], 0.46, 0.09, 1.75, 0xffeab0, light)
  f.box(x, y + 4.8, z, 0.35, 1.34, 0.35, accents[link.kind], light)
}

function directions(f: Frame, link: RiverLink, x: number) {
  const edge = sideWidth(link) - 0.13
  const y = linkLevel(link, x)
  const size = link.kind === "cable" ? 1.42 : 1
  for (const s of [-1, 1]) {
    f.box(x, y, s * edge, 0.5, 7.5, 0.46, iron, metal)
    rod(f, [x, y + 4, s * edge], [x, y + 7.25, s * (edge - 3.5)], 0.17, iron)
    at(f.g, x, y + 6.4, 0, (s * Math.PI) / 2, (sign) => {
      const lane = link.width * 0.25
      sign.box(lane, -0.15, -0.6, size * 8.14, size * 2.8 + 0.3, 0.3, dark, metal)
      board(sign, s === 1 ? "Manila west" : "Bonifacio east", lane, 0, -0.77, size * 8, size * 2.8)
      sign.box(lane, size * 2.8, -0.68, size * 8, 0.11, 0.38, accents[link.kind], light)
      // Horizontal aluminium braces on the reverse, facing outgoing traffic.
      for (const h of [0.35, 2.35]) sign.box(lane, h * size, -0.4, size * 8, 0.11, 0.14, cement, metal)
    })
  }
  f.box(x, y + 6.95, 0, 0.81, 0.57, 2 * edge, iron, metal)
}

// These blocks share Bonifacio's architectural paint and existing three-tier
// mesh audit. Adjacent blocks meet at a chord endpoint even across LODs.
export function riverBridges(): BlockModel[] {
  const sections: BlockModel[] = []
  const size = 16 * panelLength
  for (const link of riverLinks) {
    for (let start = westEnd; start < eastEnd; start += size) {
      const end = Math.min(eastEnd, start + size)
      const x = (start + end) / 2
      const piers = linkPiers(link).filter((p) => p >= start && p < end)
      sections.push({
        name: link.name + " / " + (start - westEnd),
        x,
        y: 0,
        z: link.z,
        angle: 0,
        reach: link.kind === "cable" && piers.length ? 132 : size * 0.66,
        dense: false,
        build(g, detail) {
          at(g, -x, 0, 0, 0, (f) => {
            for (let u = start; u < end; u += panelLength) {
              road(f, link, u, detail)
              span(f, link, u, detail)
              if (!detail) continue
              if (u === westEnd + 32 || u === eastEnd - 32) directions(f, link, u)
              const index = (u - westEnd) / panelLength
              if (hasRail(u) && index % 7 === 3) lamp(f, link, u, index % 2 ? 1 : -1)
            }
            for (const p of piers) support(f, link, p, detail)
          })
        },
      })
    }
  }
  return sections
}
