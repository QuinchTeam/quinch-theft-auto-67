import { estateEdge } from "../../../../shared/moa/site.js"
import type { Point } from "../../../../shared/world.js"
import { paintFloor } from "./mall-map.js"
import { floorNames, mallDestinations, mallView } from "./mall-directory.js"
import { mallPathfinder } from "./mall-route.js"
import { paintRoute } from "./route-guide.js"

// Cache one local deck independently of the guide. No route field or floor
// bitmap is allocated when playing elsewhere on the island.
export function mallOverlay() {
  let find: ReturnType<typeof mallPathfinder> | undefined
  let bitmap: HTMLCanvasElement | undefined,
    lastFloor = -1
  const size = mallView.radius * 2
  function nearby(
    c: CanvasRenderingContext2D,
    floor: number,
    px: (x: number) => number,
    py: (z: number) => number,
    scale: number,
  ) {
    if (!bitmap || floor !== lastFloor) {
      bitmap ??= document.createElement("canvas")
      bitmap.width = bitmap.height = size * 2
      const pen = bitmap.getContext("2d")!
      pen.translate(size, size)
      pen.scale(2, -2)
      pen.translate(-mallView.x, -mallView.z)
      paintFloor(pen, floor)
      lastFloor = floor
    }
    c.drawImage(bitmap, px(mallView.x - size / 2), py(mallView.z + size / 2), size * scale, size * scale)
  }
  function directions(
    c: CanvasRenderingContext2D,
    me: Point,
    here: number,
    floor: number,
    selected: string,
    full: boolean,
    px: (x: number) => number,
    py: (z: number) => number,
  ) {
    const target = mallDestinations.get(selected)
    if (!target || (!full && estateEdge(me.x, me.z) > 0)) return
    find ??= mallPathfinder()
    const route = find(me, here, target)
    // Stop at each change of floor. Only join the ends by the escalator.
    for (let i = 0; i < route.length; i++) {
      if (route[i].floor !== floor) continue
      const first = i
      while (i + 1 < route.length && route[i + 1].floor === floor) i++
      const next = route[i + 1]
      if (i > first || next) paintRoute(c, route.slice(first, i + (next ? 2 : 1)), px, py, full)
      if (!next) continue
      const x = px(route[i].x),
        y = py(route[i].z)
      c.save()
      c.translate(x, y)
      if (full) c.scale(1.32, 1.32)
      c.fillStyle = "#0f4148"
      c.strokeStyle = "#fff1ca"
      c.lineWidth = 1.5
      c.beginPath()
      c.roundRect(-24, -24, 48, 24, 7)
      c.fill()
      c.stroke()
      c.font = "bold 14px system-ui,sans-serif"
      c.fillStyle = "#a4ffe3"
      c.textAlign = "center"
      c.fillText((next.floor > floor ? "↑ " : "↓ ") + floorNames[next.floor], 0, -7)
      c.restore()
    }
  }
  return { nearby, directions }
}
