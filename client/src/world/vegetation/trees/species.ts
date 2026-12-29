import { elevation, inland, trees } from "../../../../../shared/terrain.js"
import { northWest, southEast } from "../../../../../shared/village.js"
import { plantings } from "../../../../../shared/baguio/pines.js"
import { sandWidth } from "../../../../../shared/province/relief.js"
import { islandRegion } from "../../../../../shared/palawan/survey.js"

// Tree sizes are in metres. The same proportions drive the silhouette, shade and camera.
export const species = [
  {
    name: "oak",
    height: 17.6,
    radius: 8.8,
    bark: 0x825238,
    tones: [0x174843, 0x206245, 0x438138, 0x73a638, 0xa8c944, 0xd8e670],
  },
  {
    name: "linden",
    height: 19.4,
    radius: 8.2,
    bark: 0x84563f,
    tones: [0x143e40, 0x195a4d, 0x26774b, 0x469744, 0x83bf4a, 0xc7df69],
  },
  {
    name: "gold",
    height: 16.8,
    radius: 8.4,
    bark: 0x865738,
    tones: [0x3d5730, 0x61752b, 0x88932a, 0xb7b435, 0xe4d741, 0xffea73],
  },
  {
    name: "apple",
    height: 12.2,
    radius: 6.55,
    bark: 0x794733,
    tones: [0x123d39, 0x255e3b, 0x3b7e37, 0x68a139, 0x98ca43, 0xd2ec72],
  },
  {
    name: "orange",
    height: 11.8,
    radius: 6.3,
    bark: 0x72472f,
    tones: [0x133f3a, 0x13573c, 0x197744, 0x4a9a37, 0x81ba34, 0xc1db55],
  },
  {
    name: "fir",
    height: 21.3,
    radius: 5.6,
    bark: 0x774537,
    tones: [0x0d3839, 0x114b41, 0x216247, 0x338451, 0x62a65b, 0x9dc764],
  },
  {
    name: "spruce",
    height: 23.35,
    radius: 5.25,
    bark: 0x7b5340,
    tones: [0x113541, 0x13464c, 0x1d5b53, 0x327c62, 0x58a479, 0x8fbd7e],
  },
  {
    name: "palm",
    height: 15.8,
    radius: 6.4,
    bark: 0xb48452,
    tones: [0x1c5341, 0x2c7341, 0x529439, 0x82b638, 0xb0ce47, 0xdee85e],
  },
  {
    name: "pine",
    height: 30,
    radius: 8.1,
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

// These trees were surveyed before the new plantings to the west. Keep the
// original variation seeds in shoreline planting order, so shifting the
// number of trees elsewhere never changes the windbreak's species or size.
// prettier-ignore
const windbreak = [
  4759, 4769, 4770, 4772, 4776, 4779, 4797, 4802, 4803, 4804, 4810, 4812, 4814, 4815, 4818, 4819,
  4833, 4835, 4837, 4841, 4844, 4845, 4852, 4860, 4861, 4864, 4866, 4870, 4876, 4884, 4887, 4891,
  4902, 4909, 4911, 4912, 4917, 4918, 4931, 4937, 4938, 4943, 4947, 4950, 4953, 4957, 4966, 4967,
  4969, 4974, 4977, 4983, 4991, 4992, 5000, 5001, 5002, 5004, 5007, 5021, 5026, 5027, 5031, 5034,
  5040, 5047, 5048, 5049, 5050, 5051, 5056, 5057, 5062, 5066, 5069, 5077, 5087, 5088, 5089, 5094,
  5102, 5104, 5110, 5111, 5120, 5125, 5134, 5140, 5141, 5152, 5159, 5163, 5165, 5171, 5176, 5177, 5186,
  5188, 5191, 5195, 5197, 5205, 5209, 5218, 5235, 5236, 5239, 5244, 5247, 5251, 5256, 5261, 5265, 5268,
  5272, 5277, 5283, 5285, 5288, 5294, 5297, 5298, 5307, 5308, 5315, 5316, 5319, 5320, 5328, 5338,
  5357, 5358, 5365, 5368, 5370, 5377, 5380, 5385, 5386, 5388, 5392, 5399, 5412, 5418, 5420, 5421,
  5425, 5428, 5431, 5437, 5443, 5447, 5453, 5455, 5469, 5473, 5479, 5482, 5483, 5491, 5493, 5495,
  5501, 5504, 5505, 5506, 5511, 5515, 5517, 5524, 5525, 5527, 5528, 5530, 5537, 5539, 5552, 5553,
  5561, 5562, 5568, 5572, 5574, 5583, 5584, 5585, 5592, 5594, 5598, 5601, 5602, 5603, 5607, 5608,
  5619, 5626, 5628, 5631, 5632, 5635, 5636, 5656, 5658, 5663, 5667, 5674, 5677, 5679, 5681, 5688,
  5689, 5692, 5703, 5707, 5709, 5714, 5716, 5728, 5729, 5733, 5735, 5737, 5741, 5743, 5746, 5761,
  5762, 5763, 5766, 5771, 5775, 5778, 5779, 5782, 5793, 5796, 5798, 5802, 5804, 5809, 5811, 5812,
  5828, 5831,
]
let coastalIndex = 0
// Keep planting and trunk centres identical to the server's collision grid.
export const woodland = trees.map(([x, z], index) => {
  const y = elevation(x, z)
  const survey = plantings[index - trees.length + plantings.length]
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
  const i = x >= 1670 && z >= 850 ? (windbreak[coastalIndex++] ?? index) : index
  const village = x >= northWest.x && x <= southEast.x && z <= northWest.z && z >= southEast.z
  const province = x < -405 && z < 560
  const tropical = islandRegion(x, z)
  const type =
    tropical
      ? y < 6 || (y < 23 && i % 3 === 0) ? palm : i % 4 === 0 ? oak : linden
      : inland(x, z) < (province ? 53 + sandWidth(x, z) : 44)
      ? palm
      : province
        ? i % 13 === 2
          ? palm
          : y > 46
            ? i % 5 < 3
              ? linden
              : oak
            : lowland[i % lowland.length]
        : y > 46 || (y > 31 && i % 3 !== 0)
          ? i % 5 < 2
            ? spruce
            : fir
          : lowland[i % lowland.length]
  const tree = species[type]
  const orchard = fruitTree(tree)
  const width = (village ? 0.69 : tropical ? 0.72 : 0.89) + (((i * 37 + 7) % 29) / 29) * (village ? 0.14 : 0.35)
  const scale =
    i === 0 ? 1.16 : (village ? 0.81 : tropical ? 0.57 : 0.9) + (((i * 19 + 11) % 41) / 41) * (orchard || village ? 0.24 : 0.46)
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
