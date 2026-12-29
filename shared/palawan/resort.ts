import { plot } from "../plots.js"
import type { Solid } from "../baguio/city.js"
import { resort } from "./survey.js"

// The lobby is open from the beach to the rear garden. Stairs at its
// edges lead up to a shared veranda overlooking the two swimming pools.
export const guestWings = [-1, 1].flatMap((side) => [
  { x: side * 34.8, z: -2.7, width: 31.2, depth: 16.8, floors: 5, rooms: 6 },
  { x: side * 58.3, z: 1.6, width: 15.8, depth: 15.6, floors: 3, rooms: 3 },
])
export const floorRise = 3.48
export const gallery = { foot: 6, count: 28, rise: 0.18, run: 0.38, x: 16.5, width: 3.4 }
export const terraceY = gallery.count * gallery.rise
export const terraceLip = gallery.foot - gallery.count * gallery.run
export const columns = [-13.35, -6.7, 6.7, 13.35]
export const resortLanterns = [15.8, 19.2, 28.8, 35.2, 41.2, 49, 57, 65]
export const palms = [-1, 1].flatMap((s) =>
  [[7.1, 17], [7.1, 31], [7.1, 45], [7.1, 57], [16, 34], [49, 23], [49, 36], [62, 15], [62, 32]]
    .map(([x, z], i) => ({ x: s * x, z, height: 8.8 + 2 * Math.sin(i * 5.6 + s) })))
export const resortSolids: Solid[] = []

function part(x: number, z: number, w: number, d: number, h: number, low = -Infinity): Solid {
  const body = { ...plot(resort.x + x, resort.z + z, w, d), bottom: resort.y + low, y: resort.y + h }
  resortSolids.push(body)
  return body
}

for (const b of guestWings) {
  const h = b.floors * floorRise
  part(b.x, b.z, b.width, b.depth, h + 2.3).climb = true
  for (let i = 1; i <= b.floors; i++)
    part(b.x, b.z + b.depth / 2 + 1.14, b.width, 2.28, i * floorRise, i * floorRise - 0.2)
}
part(0, 0, 40.8, 29, 16, 9.82)
part(0, (terraceLip - 13) / 2, 38.4, 13 + terraceLip, terraceY, terraceY - 0.34)
part(0, -0.5, 7.4, 1.32, 1.19)
part(0, -3, 9.6, 0.38, 3.94)
for (const x of columns) {
  for (const z of [-11.3, 10.8])
    part(x, z, 0.76, 0.76, 9.84)
}
for (const s of [-1, 1]) {
  for (let i = 0; i < gallery.count; i++) {
    const z = gallery.foot - (i + 0.5) * gallery.run
    const y = (i + 1) * gallery.rise
    part(s * gallery.x, z, gallery.width, gallery.run + 0.002, y, y - 0.31)
  }
  for (const u of [gallery.x - gallery.width / 2, gallery.x + gallery.width / 2]) {
    const handrail = part(s * u, (gallery.foot + terraceLip) / 2, gallery.foot - terraceLip, 0.1, terraceY / 2 + 1.01, 0.4)
    handrail.cos = 0
    handrail.sin = -1
    Object.assign(handrail, { slope: gallery.rise / gallery.run, slab: 0.65 })
  }
  part(s * 10, 5.2, 4.7, 1.1, 0.95)
  part(s * 10, 29.1, 3.2, 0.79, 1)
  for (const x of [6, 13]) part(s * x, -12.78, 6.99, 0.1, terraceY + 1.05, terraceY)
  part(s * 7.1, terraceLip - 0.12, 14.2, 0.1, terraceY + 1.05, terraceY)
}
for (const p of palms) {
  // The last rows descend the sloping strand.
  part(p.x, p.z, 0.56, 0.56, p.height * 0.74)
}
