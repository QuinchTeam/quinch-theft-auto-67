import { Frame, light, metal, plaster } from "../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { globe as siteGlobe, mallX, plaza } from "../../../../shared/moa/site.js"
import { bright, glowStrip, ink, navy, rod, screen, sign, skylineLattice, turf, type Detail, type Exhibit } from "./kit.js"

export const globeHeight = plaza + 19.1
const centre = siteGlobe.x - mallX,
  radius = 14.45
const rad = Math.PI / 180
// Hand-plotted continental silhouettes on the open LED globe. Rotating the
// longitudes a quarter turn puts Southeast Asia above the approach road.
const land = [
  [
    [-18, 33],
    [8, 38],
    [32, 32],
    [43, 12],
    [52, 10],
    [43, -8],
    [32, -29],
    [17, -35],
    [9, -17],
    [10, 2],
    [-14, 5],
  ],
  [
    [-10, 36],
    [-8, 56],
    [21, 71],
    [44, 65],
    [65, 73],
    [103, 76],
    [135, 70],
    [174, 69],
    [161, 52],
    [142, 55],
    [138, 43],
    [124, 40],
    [121, 25],
    [107, 19],
    [106, 7],
    [100, 7],
    [95, 20],
    [80, 9],
    [71, 22],
    [54, 25],
    [45, 14],
    [36, 32],
    [24, 39],
    [19, 48],
    [10, 39],
  ],
  [
    [113, -21],
    [122, -16],
    [131, -12],
    [137, -16],
    [144, -10],
    [154, -24],
    [146, -38],
    [131, -31],
    [116, -35],
  ],
  [
    [-168, 61],
    [-157, 71],
    [-94, 72],
    [-63, 62],
    [-52, 50],
    [-77, 38],
    [-82, 25],
    [-98, 26],
    [-86, 10],
    [-105, 16],
    [-121, 33],
    [-128, 52],
  ],
  [
    [-77, 9],
    [-60, 9],
    [-47, -2],
    [-34, -6],
    [-44, -23],
    [-55, -34],
    [-68, -55],
    [-73, -39],
    [-71, -16],
    [-81, -4],
  ],
  [
    [-57, 60],
    [-67, 78],
    [-45, 84],
    [-20, 81],
    [-19, 71],
  ],
  [
    [106, 6],
    [120, 7],
    [119, -5],
    [110, -3],
  ],
  [
    [130, 35],
    [143, 46],
    [145, 38],
    [136, 32],
  ],
  [
    [95, 6],
    [116, -6],
    [127, -9],
    [111, -10],
    [99, -3],
  ],
  [
    [130, -2],
    [146, -4],
    [153, -10],
    [135, -9],
  ],
  [
    [118, 18],
    [123, 19],
    [123, 12],
    [127, 8],
    [125, 4],
    [120, 9],
  ],
  [
    [43, -25],
    [47, -13],
    [50, -15],
    [48, -25],
  ],
  [
    [165, -47],
    [177, -34],
    [179, -39],
    [169, -48],
  ],
  [
    [76, 10],
    [81, 8],
    [82, 6],
    [78, 5],
  ],
]
function continent(x: number, z: number) {
  if (z < -68 - 6 * Math.sin(x * 0.16)) return true
  return land.some((path) => {
    let inside = false
    for (let i = 0, j = path.length - 1; i < path.length; j = i++) {
      const [a, b] = path[j],
        [c, d] = path[i]
      if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) inside = !inside
    }
    return inside
  })
}
function at(longitude: number, latitude: number, r = radius): XYZ {
  const a = (longitude - 123) * rad,
    b = latitude * rad,
    span = r * Math.cos(b)
  return [centre - span * Math.cos(a), globeHeight + r * Math.sin(b), -span * Math.sin(a)]
}

// The open steel truss is subpixel on the horizon. Keep the exact outline
// and sample the same land plates on larger facets over a blue-green core.
export function skylineGlobe(g: Geometry) {
  const f = new Frame(g)
  g.loft([[plaza, 9, 9, centre], [plaza + 4.9, 6, 6, centre]], ink, 10, plaster)
  for (let i = -180; i < 180; i += 20) {
    for (let j = -90; j < 90; j += 20) {
      const [x, y, z] = at(i + 10, j + 10, 1)
      const mainland = continent(i + 10, j + 10)
      // The meridians meet at one point on either pole.
      const face = [at(i, j), at(i + 20, j + 20)]
      if (j > -90) face.splice(1, 0, at(i + 20, j))
      if (j < 70) face.push(at(i, j + 20))
      f.face(face, [x - centre, y - globeHeight, z], mainland ? 0x04c9ea : 0x17537e, skylineLattice)
    }
  }
}

function globe(g: Geometry, detail: Detail) {
  const f = new Frame(g)
  const steel = 0xc7ac75
  g.loft(
    [
      [plaza + 0.19, 24.1, 24.1, centre, 0],
      [plaza + 0.292, 24.1, 24.1, centre, 0],
      [plaza + 0.293, 0, 0, centre, 0],
    ],
    0x659c48,
    64,
    turf,
  )
  g.loft(
    [
      [plaza, 8.6, 8.6, centre, 0],
      [plaza + 1.8, 7.36, 7.36, centre, 0],
      [plaza + 3.92, 6.27, 6.27, centre, 0],
      [plaza + 4, 0.01, 0.01, centre, 0],
    ],
    ink,
    32,
    metal,
  )
  for (const [y, r] of [
    [1.65, 7.55],
    [3.74, 6.5],
  ])
    g.loft(
      [
        [plaza + y, r, r, centre, 0],
        [plaza + y + 0.15, r, r, centre, 0],
      ],
      0xffeea0,
      32,
      light,
    )
  // Open truss with longitude hoops, latitude bands and faceted land plates.
  const step = detail === 2 ? 3 : detail ? 4 : 9
  for (let i = -180; i < 180; i += step) {
    for (let j = -90; j < 90; j += step) {
      const l = i + step * 0.5,
        b = j + step * 0.5
      if (!continent(l, b)) continue
      const p = at(l, b, 1)
      const tint = (i * 13 + j * 7) % 5 === 0 ? 0x60e8e7 : (i + j) % 2 ? 0x0a91e1 : 0x03acce
      f.face(
        [at(i, j), at(i + step, j), at(i + step, Math.min(90, j + step)), at(i, Math.min(90, j + step))],
        [p[0] - centre, p[1] - globeHeight, p[2]],
        tint,
        screen,
      )
    }
  }
  const arc = detail === 2 ? 7.5 : detail ? 10 : 20
  for (let i = 0; i < 360; i += arc) {
    const n = detail === 2 ? 7.5 : 15
    for (let j = -90; j < 90; j += n) {
      const p = at(i, j, radius + 0.12)
      const next = at(i, j + n, radius + 0.12)
      const across = at(i + arc, j, radius + 0.12)
      if (detail) {
        rod(g, p, next, i % 30 === 0 ? 0.127 : 0.065, steel, metal, 4)
        if (j !== -90) rod(g, p, across, j % 30 === 0 ? 0.123 : 0.068, steel, metal, 4)
        if (detail === 2 && i % 15 === 0) {
          rod(g, at(i, j, radius - 0.35), next, 0.045, 0x787765, metal, 4)
          if (j !== -90) rod(g, p, at(i + arc, j + n, radius + 0.12), 0.03, 0x889286, metal, 4)
        }
      } else {
        const t = at(i + 0.66, j, radius + 0.12),
          q = at(i + 0.66, j + n, radius + 0.12)
        f.face([p, t, q, next], [0, 1, 0], steel, light)
        if (j !== -90) f.face([p, across, at(i + arc, j + 0.53), at(i, j + 0.53)], [0, 1, 0], steel, light)
      }
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16
    const point = (r: number, h: number): XYZ => [centre + r * Math.cos(a), plaza + h, r * Math.sin(a)]
    rod(g, point(5.9, 2), point(7, 7.1), 0.26, 0x687575)
    if (detail) glowStrip(g, point(18, 0.33), point(18, 0.61), 0.19, 0x9dfff7)
  }
  if (detail) {
    for (const s of [-1, 1]) {
      sign(
        g,
        "SM MALL OF ASIA",
        centre + s * 8,
        plaza + 0.71,
        0,
        6.3,
        1.05,
        (s * Math.PI) / 2,
        navy,
        bright,
        "sans",
      )
      f.box(centre + s * 7.85, plaza + 0.5, 0, 0.25, 1.43, 6.6, 0x154996, plaster)
    }
  }
}

export const globeExhibit: Exhibit = {
  name: "MOA Globe",
  u: centre,
  v: 0,
  y: globeHeight,
  radius: 26,
  zone: "outside",
  draw: globe,
}
