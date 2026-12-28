import { estates } from "../../../../../shared/bgc/estates.js"
import { skyline } from "../../../../../shared/bgc/roads.js"
import type { Block } from "../../../../../shared/bgc/villas.js"

export function paintEstates(c: CanvasRenderingContext2D, map: boolean) {
  function round(x: number, z: number, r: number, ink: string) {
    c.fillStyle = ink
    c.beginPath()
    c.arc(x, z, r, 0, Math.PI * 2)
    c.fill()
  }
  function area(a: Block, ink: string, inset = 0) {
    c.fillStyle = ink
    c.fillRect(a.x - a.w / 2 + inset, a.z - a.d / 2 + inset, a.w - 2 * inset, a.d - 2 * inset)
  }
  const { turning } = skyline
  round(turning.x, turning.z, 11.4, "#c7c4b6")
  round(turning.x, turning.z, 9.65, map ? "#536069" : "#454f58")
  for (const b of estates) {
    const p = b.p
    c.save()
    c.translate(p.x, p.z)
    c.rotate(p.angle)
    c.fillStyle = ["#779b53", "#789548", "#81a65b", "#649655"][p.seed % 4]
    c.fillRect(-p.width / 2 + 0.55, -p.depth / 2 + 0.55, p.width - 1.1, p.depth - 1.1)
    area(b.driveway, "#88897f")
    area(b.driveway, map ? "#e0d2b7" : "#b6b0a0", 0.36)
    for (const path of [b.entry, b.stairWalk, b.stair, b.landing, b.patio]) area(path, "#cfbf9f")
    area(b.floor, "#ac9b80")
    if (map) {
      area(b.deck, "#69675e")
      area(b.deck, "#d5cbb8", 0.69)
      for (const w of b.roof) {
        area(w, "#846f60")
        area(w, p.design === "Butterfly" ? "#a16e51" : "#eee5cc", 0.71)
      }
      area(b.stair, "#ac8c64")
    }
    for (const a of b.trees) {
      round(a.x, a.z, map ? a.spread : 0.67, map ? "#30654a" : "#684b30")
      if (map) round(a.x - 0.24, a.z - 0.26, a.spread * 0.69, "#589559")
    }
    if (p.pool) {
      const { u, v, rx } = p.pool
      round(u, v, rx + 0.51, "#ecdfc3")
      round(u, v, rx, map ? "#36a7bb" : "#3b9f9d")
    }
    c.restore()
  }
}
