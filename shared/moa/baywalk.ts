import type { Survey } from "./fabric.js"
import { ends } from "./galleries.js"
import { plaza } from "./site.js"

// Keep sightlines from the midway to the water. The gaps in the low wall
// are beach access. The T at the end carries a continuous safety rail.
export const promenade = { u: 404, v: 0, w: 8, d: 448 }
export const pier = { u: 435.5, v: 0, w: 55, d: 10 }
export const lookout = { u: 474, v: 0, w: 22, d: 32 }
export const shoreBays = ends.flatMap((s) => [28, 82, 136, 190].map((v) => v * s))
export const posts = ends.flatMap((s) =>
  [12, 29, 46]
    .map((x) => ({ u: 408 + x, v: s * 4.22 }))
    .concat([466, 482].flatMap((u) => [3.92, 13.84].map((z) => ({ u, v: s * z })))),
)

export function baywalk(p: Survey) {
  for (const area of [promenade, pier, lookout]) p.deck("park", plaza, area)
  // Solid abutment over the sloping beach. Swim under the deep end.
  p.box("parapet", 423, -0.2, 0, 30, plaza - 0.18, 9.98, 0, true)
  for (const { u, v } of posts) p.box("column", u, -16, v, 1.04, plaza + 15.62, 1.04, 0, true)
  for (const v of shoreBays) {
    p.box("parapet", 407.7, plaza, v, 0.48, 0.68, 37, 0, true)
    for (const s of ends) {
      p.box("bronze", 407.7, plaza, v + 18 * s, 0.53, 4.35, 0.53, 0, true)
      p.box("bronze", 401.14, plaza, v + 7 * s, 0.89, 0.91, 4.21)
    }
  }
  for (const s of ends) {
    p.box("rail", pier.u, plaza, s * 4.92, pier.w, 1.23, 0.16, 0, true)
    p.box("rail", lookout.u, plaza, s * 15.92, lookout.w, 1.23, 0.16, 0, true)
    p.box("rail", 463.08, plaza, s * 10.5, 0.16, 1.23, 11, 0, true)
    for (const u of [413, 428, 443, 458]) p.box("bronze", u, plaza, s * 4.8, 0.31, 3.65, 0.31, 0, true)
    for (const u of [466, 482]) p.box("bronze", u, plaza, s * 13.84, 0.43, 4.48, 0.43, 0, true)
    p.box("bronze", 467, plaza, s * 9.12, 0.89, 0.91, 4.21)
  }
  p.box("rail", 484.92, plaza, 0, 0.16, 1.23, 32, 0, true)
}
