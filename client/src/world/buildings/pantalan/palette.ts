import { roads, type Area } from "../../../../../shared/streets.js"
import type { Lot } from "../../../../../shared/village.js"

// The roof seen from an island trail and its mark on the map use the same pigment.
// The hillside is a single mural, going from blue water to a yellow crest.
type Paint = [walls: number[], trim: number[], roofs: number[]]
const districts: Record<Area, Paint> = {
  nursery: [
    [0xf9e3b6, 0xf5bbb3, 0x9ed1b0, 0xe8ecc8],
    [0x196453, 0x437650, 0xa23450],
    [0x398574, 0x6d8964, 0xa5523d],
  ],
  plaza: [
    [0xe9cd9a, 0xf5e5bc, 0xd6cbaa, 0xffedcc],
    [0x663628, 0x225550, 0x6e4533],
    [0xaa4625, 0xbd5d36, 0x97432b],
  ],
  lantern: [
    [0xebb46d, 0xe1d8c1, 0xb8d8c7, 0xea846b],
    [0x08796e, 0xa52929, 0x244885],
    [0xac4430, 0x396775, 0xce7740],
  ],
  river: [
    [0x96714d, 0xbb8b5f, 0x8b725d, 0x997f62],
    [0x226b74, 0x3e5f65, 0x814435],
    [0x9b5241, 0x698587, 0xa5a695, 0x536773],
  ],
  court: [
    [0xe7e2c4, 0x82c6bc, 0xf5ca73, 0xeeb695],
    [0x147674, 0x195988, 0xb34332],
    [0x3e7292, 0x486975, 0xb44936],
  ],
  kilns: [
    [0xc28158, 0xc77950, 0xe5b586, 0xd3ac8d],
    [0x72372b, 0x4e4640, 0x325857],
    [0x8c4935, 0x885448, 0xb36546],
  ],
  hill: [
    [0xe86644, 0xf2a24c, 0x3899a5, 0x537eb3],
    [0x254379, 0x862f56, 0x087a75],
    [0x4797a1, 0x41679a, 0xad4b44],
  ],
  yard: [
    [0x96aaad, 0xc7b491, 0x8d9e94, 0xf0d19f],
    [0x1f4d63, 0xa34823, 0x235450],
    [0x4f727e, 0x517f88, 0x994637],
  ],
  drying: [
    [0xe3c393, 0xf2ddae, 0xc5a179, 0xbcb190],
    [0x9c552e, 0x446250, 0x694334],
    [0xb88e54, 0x937256, 0x948b76],
  ],
  port: [
    [0xa1c8ce, 0xf2ead5, 0x97b1b7, 0xe0cdae],
    [0x13506c, 0x955137, 0x286ca0],
    [0x2b7991, 0x3d6780, 0x9e5741],
  ],
  market: [
    [0xebd7a4, 0xda9378, 0xd1cbab, 0xbccbb2],
    [0x1b624f, 0xaf3430, 0x874434],
    [0xb85b41, 0x9c4b2a, 0x457874],
  ],
  storm: [
    [0xc2c4b5, 0xa7b1ad, 0xd7c6a8, 0xd8d6c0],
    [0x484e56, 0x2d6777, 0xa13c2e],
    [0x818d90, 0x4a7a94, 0x9a5845],
  ],
  cloth: [
    [0xf2b3a8, 0xbcb1c7, 0xe1d5a9, 0xc9d5ce],
    [0x6e3961, 0xa1315b, 0x215064],
    [0xab5755, 0x725873, 0x757b90],
  ],
  cinema: [
    [0xf0c381, 0xf3dcaa, 0x8fc3ba, 0xe2c0a4],
    [0x207874, 0x862f32, 0x1d536f],
    [0x386064, 0x9e6458, 0x7e837c],
  ],
  tree: [
    [0xc1d6b2, 0xe6d7a0, 0xaeaf88, 0xf3dab1],
    [0x457044, 0x794833, 0x335e55],
    [0x4d694c, 0x7e8457, 0xa76440],
  ],
  kites: [
    [0xf4e1b5, 0xf3f1d7, 0x97cbcc, 0xe3dec9],
    [0x1a6e9c, 0x187e84, 0xc87029],
    [0x409298, 0x4184ac, 0x8c9e9b],
  ],
  terrace: [
    [0xf2dbb1, 0xf4e6c5, 0xefdacc, 0xd4e2ce],
    [0x33564d, 0x633525, 0x2b5c70],
    [0xb25932, 0xb25342, 0xa35f3e],
  ],
}

export function paintwork(b: Lot) {
  const area = roads[b.road].area
  const [walls, trim, roofs] = districts[area]
  const timber = [0x6c402d, 0x765237, 0x8d5540, 0x683d34]
  const wood = timber[(b.seed >>> 3) % timber.length]
  const coat = (b.seed >>> 7) % walls.length
  const accent = trim[(b.seed >>> 12) % trim.length]
  const roof =
    b.kind === "chapel"
      ? 0x9c432b
      : b.form === "bamboo" && !b.river
        ? 0xa9834e
        : roofs[(b.seed >>> 22) % roofs.length]
  const mural = [0x357abb, 0x239bba, 0x36b79e, 0xf06a55, 0xff9148, 0xffcd41]
  const band = Math.max(0, Math.min(5, Math.floor((b.z + 798) / 29 + 0.85 * Math.sin(b.x * 0.054))))
  const base =
    b.kind === "chapel"
      ? 0xf9e8c3
      : b.kind === "cinema"
        ? 0xe6b372
        : area === "hill"
          ? mural[band]
          : walls[coat]
  const upper =
    b.form === "stone"
      ? wood
      : area === "hill"
        ? mural[Math.min(5, band + 1)]
        : walls[(coat + 1) % walls.length]
  return { area, base, upper, trim: accent, wood, roof }
}
