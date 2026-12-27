import { elevation, inland, trees } from "../../../../../shared/terrain.js"
import { northWest, southEast } from "../../../../../shared/village.js"
import { plantings } from "../../../../../shared/baguio/pines.js"

// Tree sizes are in metres. The same proportions drive the silhouette, shade and camera.
export const species = [
  {
    name: "oak",
    height: 14.8,
    radius: 5.9,
    bark: 0x825238,
    tones: [0x174843, 0x206245, 0x438138, 0x73a638, 0xa8c944, 0xd8e670],
  },
  {
    name: "linden",
    height: 16.6,
    radius: 5.1,
    bark: 0x84563f,
    tones: [0x143e40, 0x195a4d, 0x26774b, 0x469744, 0x83bf4a, 0xc7df69],
  },
  {
    name: "gold",
    height: 13.8,
    radius: 5.55,
    bark: 0x865738,
    tones: [0x3d5730, 0x61752b, 0x88932a, 0xb7b435, 0xe4d741, 0xffea73],
  },
  {
    name: "apple",
    height: 10.3,
    radius: 4.8,
    bark: 0x794733,
    tones: [0x123d39, 0x255e3b, 0x3b7e37, 0x68a139, 0x98ca43, 0xd2ec72],
  },
  {
    name: "orange",
    height: 9.7,
    radius: 4.6,
    bark: 0x72472f,
    tones: [0x133f3a, 0x13573c, 0x197744, 0x4a9a37, 0x81ba34, 0xc1db55],
  },
  {
    name: "fir",
    height: 19.6,
    radius: 4.35,
    bark: 0x774537,
    tones: [0x0d3839, 0x114b41, 0x216247, 0x338451, 0x62a65b, 0x9dc764],
  },
  {
    name: "spruce",
    height: 22,
    radius: 3.85,
    bark: 0x7b5340,
    tones: [0x113541, 0x13464c, 0x1d5b53, 0x327c62, 0x58a479, 0x8fbd7e],
  },
  {
    name: "palm",
    height: 13.2,
    radius: 5.2,
    bark: 0xb48452,
    tones: [0x1c5341, 0x2c7341, 0x529439, 0x82b638, 0xb0ce47, 0xdee85e],
  },
  {
    name: "pine",
    height: 30,
    radius: 6.6,
    bark: 0x875334,
    tones: [0x103933, 0x18483f, 0x20604b, 0x397955, 0x63904c, 0xa9bd6c],
  },
] as const
export type Species = (typeof species)[number]
export const conifer = (s: Species) => s.name === "fir" || s.name === "spruce" || s.name === "pine"
export const fruitTree = (s: Species) => s.name === "apple" || s.name === "orange"

// The repeating lowland mix favours leafy shade trees over fruit trees.
const [oak, linden, gold, apple, orange, fir, spruce, palm] = species.map((_, i) => i)
const lowland = [
  oak,
  apple,
  gold,
  linden,
  oak,
  orange,
  linden,
  oak,
  linden,
  oak,
  apple,
  gold,
  oak,
  linden,
  orange,
  oak,
  linden,
  gold,
  oak,
  linden,
]

// Keep planting and trunk centres identical to the server's collision grid.
export const woodland = trees.map(([x, z], i) => {
  const y = elevation(x, z)
  const survey = plantings[i - trees.length + plantings.length]
  if (survey) {
    const type = species.findIndex((s) => s.name === survey.species)
    const scale = survey.height / species[type].height,
      width = 0.62 + scale * 0.43
    return {
      x,
      y,
      z,
      type,
      scale,
      width,
      height: survey.height,
      radius: species[type].radius * width,
      rotation: (x - z) * 0.31,
    }
  }
  const village = x >= northWest.x && x <= southEast.x && z <= northWest.z && z >= southEast.z
  const type =
    inland(x, z) < 44
      ? palm
      : y > 46 || (y > 31 && i % 3 !== 0)
        ? i % 5 < 2
          ? spruce
          : fir
        : lowland[i % lowland.length]
  const tree = species[type]
  const orchard = fruitTree(tree)
  const width = (village ? 0.69 : 0.89) + (((i * 37 + 7) % 29) / 29) * (village ? 0.14 : 0.35)
  const scale =
    i === 0 ? 1.16 : (village ? 0.81 : 0.9) + (((i * 19 + 11) % 41) / 41) * (orchard || village ? 0.24 : 0.46)
  const height = tree.height * scale,
    radius = tree.radius * width
  return { x, y, z, type, scale, width, height, radius, rotation: (x + z) * 13 }
})
export type TreeSite = (typeof woodland)[number]
type Bounds = Pick<TreeSite, "x" | "y" | "z" | "height" | "radius"> &
  ({ type: number } | { crownBase: number })

function crownBase(kind: Species) {
  if (kind.name === "palm") return 0.52
  if (kind.name === "pine") return 0.39
  if (conifer(kind)) return 0.1
  return fruitTree(kind) ? 0.24 : 0.29
}

// Clip against the actual camera segment. A low view passes beneath the
// branches, but a nearly vertical view can enter the crown from either side.
export function treeBlocksCamera(
  site: Bounds,
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
) {
  if (site.height <= 0) return false
  const sx = site.x - x,
    sz = site.z - z
  if (Math.abs(sx) > site.radius + Math.abs(dx) || Math.abs(sz) > site.radius + Math.abs(dz)) return false
  const horizontal = dx * dx + dz * dz
  const along = sx * dx + sz * dz
  const t = Math.min(1, Math.max(0, along / Math.max(0.00001, horizontal)))
  const level = y + t * dy - site.y
  if (level >= 0 && level <= site.height && (sx - t * dx) ** 2 + (sz - t * dz) ** 2 < 0.79 ** 2) return true

  const base = "crownBase" in site ? site.crownBase : crownBase(species[site.type])
  const centre = site.y + (site.height * (base + 1.12)) / 2
  const ratio = site.radius / ((site.height * (1.12 - base)) / 2)
  const sy = (centre - y) * ratio,
    vy = dy * ratio
  const u = Math.min(1, Math.max(0, (along + sy * vy) / Math.max(0.00001, horizontal + vy * vy)))
  return (sx - u * dx) ** 2 + (sy - u * vy) ** 2 + (sz - u * dz) ** 2 < site.radius ** 2
}
