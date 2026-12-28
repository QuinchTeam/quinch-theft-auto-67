import type { WorldState } from "../../../../server/state.js"
import { bossKinds, bossSpecs, type BossSpec } from "../../../../shared/bosses.js"
import { crests } from "../boss-crests.js"

export const bossSites = bossKinds.map((kind) => bossSpecs[kind])
const cuts = new Map<string, Path2D>()

// Three homes share a city landmark. Offset only the island badge and
// its click target. Routes still point to the actual arena center.
function badge(site: BossSpec) {
  if (site.kind === "ogre") return site
  return { x: site.x + (site.kind === "cyborg" ? 148 : -148), z: site.z + 96 }
}

export function pickBoss(x: number, z: number) {
  return bossSites.find((site) => {
    const p = badge(site)
    return Math.hypot(x - p.x, z - p.z) <= 72
  })?.name
}

export function paintBosses(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  px: (x: number) => number,
  py: (z: number) => number,
  scale: number,
  island: boolean,
  district: boolean,
) {
  for (const site of bossSites) {
    const { kind, zone, notice } = site
    const x = px(site.x),
      y = py(site.z),
      r = zone * scale
    if (x < -r || x > ctx.canvas.width + r || y < -r || y > ctx.canvas.height + r) continue
    const boss = world.bosses?.get(kind)
    if (!boss) continue
    const down = boss.move === "dead"
    const { path, color } = crests[kind]
    ctx.save()
    ctx.setLineDash(island ? [5, 4] : [11, 7])
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.lineWidth = island ? 4.6 : 5.5
    ctx.strokeStyle = "#33152dbb"
    ctx.stroke()
    ctx.lineWidth = island ? 2.5 : 3.5
    ctx.strokeStyle = down ? "#d2d6ca" : "#ff876f"
    ctx.stroke()
    if (boss.move === "idle" && !island) {
      ctx.beginPath()
      ctx.arc(x, y, notice * scale, 0, Math.PI * 2)
      ctx.fillStyle = "#e2383812"
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = "#ffdf9d"
      ctx.stroke()
    }
    // Preserve the numbered shop keys printed on the district guides.
    if (!district) {
      const p = island ? badge(site) : down ? site : boss
      ctx.translate(px(p.x), py(p.z))
      ctx.setLineDash([])
      ctx.beginPath()
      ctx.moveTo(0, -20)
      ctx.lineTo(20, 0)
      ctx.lineTo(0, 20)
      ctx.lineTo(-20, 0)
      ctx.closePath()
      ctx.fillStyle = down ? "#283644" : "#4b1a28"
      ctx.fill()
      ctx.lineWidth = 2.6
      ctx.strokeStyle = down ? "#cfcec5" : "#ffb287"
      ctx.stroke()
      ctx.translate(-16, -16)
      ctx.fillStyle = down ? "#ced5d3" : color
      const key = down ? "clock" : kind
      if (!cuts.has(key))
        cuts.set(
          key,
          new Path2D(
            down
              ? "M6 16a10 10 0 1 0 20 0a10 10 0 1 0-20 0M8 16a8 8 0 1 0 16 0a8 8 0 1 0-16 0M15 10H17V16L21 19L20 21L15 17Z"
              : path,
          ),
        )
      ctx.fill(cuts.get(key)!, "evenodd")
    }
    ctx.restore()
  }
}
