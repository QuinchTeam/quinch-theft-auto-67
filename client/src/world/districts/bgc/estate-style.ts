import type { Estate } from "../../../../../shared/bgc/estates.js"
import type { Block } from "../../../../../shared/bgc/villas.js"
import { Frame } from "../../../rendering/frame.js"
import type { Geometry } from "../../../rendering/geometry.js"
import type { Detail } from "../../../rendering/lod.js"

// Mineral render / stone / timber / bronze or painted aluminium / glazing / upholstery.
const finishes = [
  [0xf3eddb, 0xc4aa84, 0xa15c32, 0x403e37, 0x72b8c1, 0x3d837d],
  [0xd9d7cc, 0x898888, 0xb86e43, 0x313c48, 0x649cbc, 0xcb6d41],
  [0xede0c5, 0xac795a, 0x864327, 0x604334, 0x68b0a9, 0xb14d3b],
  [0xabb4af, 0x725b4c, 0xc38350, 0x2d383c, 0x549dac, 0xe6ac51],
  [0xf2f0dc, 0xcdbda1, 0x7e462e, 0x283d43, 0x86bdd0, 0x475289],
  [0xe3caad, 0xb1977e, 0x98643d, 0x554938, 0x73a3b0, 0xb44853],
  [0xd2ddd9, 0x838982, 0xb97c50, 0x415c64, 0x71a7ab, 0x688957],
  [0xf0e9d9, 0xadad9f, 0xa46640, 0x273037, 0x5f9eb0, 0xd6a940],
]
export function studio(g: Geometry, b: Estate, d: Detail) {
  const [paint, stone, wood, trim, glass, accent] = finishes[(b.p.id * 3 + (b.p.seed >> 9)) % finishes.length]
  const f = new Frame(g)
  function block(a: Block, color: number, finish: number) {
    f.box(a.x, a.y, a.z, a.w, a.h, a.d, color, finish)
  }
  return { g, f, b, d, paint, stone, wood, trim, glass, accent, block }
}
export type Studio = ReturnType<typeof studio>
