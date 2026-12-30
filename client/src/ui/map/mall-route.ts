import { mallSolids, flights, pieces } from "../../../../shared/moa/layout.js"
import { byTheBaySolids } from "../../../../shared/by-the-bay/sites.js"
import { atMall, levelY, mallX, mallZ, estateEdge } from "../../../../shared/moa/site.js"
import { mallCasino, stationSolids } from "../../../../shared/stations.js"
import type { Point } from "../../../../shared/world.js"
import { mallEntry, type MallStop } from "./mall-directory.js"

// A local, two-metre wayfinding survey. Level plates define the walkable
// domain. Paint obstacles conservatively so even a 15cm divider blocks an
// edge between samples. The server remains authoritative for movement.
const cell = 2,
  west = -332,
  south = -352,
  width = 414,
  height = 353
const page = width * height,
  count = page * 8
const floorOf = (k: number) => Math.floor(k / page)
function address(u: number, v: number, floor: number) {
  return floor * page + Math.round((v - south) / cell) * width + Math.round((u - west) / cell)
}
function point(k: number) {
  return {
    ...atMall(west + (k % width) * cell, south + Math.floor((k % page) / width) * cell),
    floor: floorOf(k),
  }
}

function survey() {
  const open = new Uint8Array(count)
  function rect(floor: number, u: number, v: number, rx: number, rz: number, value: number) {
    const x0 = Math.max(1, Math.ceil((u - rx - west) / cell))
    const x1 = Math.min(width - 2, Math.floor((u + rx - west) / cell))
    const z0 = Math.max(1, Math.ceil((v - rz - south) / cell))
    const z1 = Math.min(height - 2, Math.floor((v + rz - south) / cell))
    if (x1 < x0) return
    for (let j = z0; j <= z1; j++) {
      const id = floor * page + width * j
      open.fill(value, id + x0, id + x1 + 1)
    }
  }
  for (const { finish, solid: s } of pieces) {
    if (!["garage", "gallery", "walk", "park", "sky", "asphalt"].includes(finish)) continue
    const floor = s.y < 3 ? 0 : Math.round((s.y - levelY(1)) / 8) + 1
    rect(floor, s.x - mallX, s.z - mallZ, s.width / 2, s.depth / 2, 1)
  }
  const cabinets = stationSolids.filter((s) => s.x === mallCasino.x && s.z === mallCasino.z)
  for (const s of [...mallSolids, ...byTheBaySolids, ...cabinets]) {
    const c = Math.abs(s.cos),
      d = Math.abs(s.sin)
    const rx = (c * s.width + d * s.depth) / 2,
      rz = (d * s.width + c * s.depth) / 2
    for (let floor = 0; floor < 8; floor++) {
      const y = levelY(floor)
      if (s.bottom >= y + 1.85 || s.y + Math.abs(s.slope ?? 0) * s.width * 0.5 <= y + 0.36) continue
      rect(floor, s.x - mallX, s.z - mallZ, rx + 1.21, rz + 1.21, 0)
    }
  }
  function nearest(p: Point, floor: number, within = 7) {
    const u = p.x - mallX,
      v = p.z - mallZ
    if (u < west || v < south || u > west + cell * (width - 1) || v > south + cell * (height - 1)) return -1
    const target = address(u, v, floor)
    if (open[target]) return target
    let id = -1,
      best = Infinity
    for (let i = -within; i <= within; i++)
      for (let j = -within; j <= within; j++) {
        const k = target + i + j * width
        if (!open[k] || floorOf(k) !== floor) continue
        const q = point(k)
        const cost = (p.x - q.x) ** 2 + (p.z - q.z) ** 2
        if (cost < best) {
          id = k
          best = cost
        }
      }
    return id
  }
  const links = new Map<number, number>()
  for (const f of flights) {
    if (f.drive) continue
    const span = f.direction * (f.w / 2 + 3)
    const a = nearest(atMall(f.u - span, f.v), f.floor, 2)
    const b = nearest(atMall(f.u + span, f.v), f.floor + 1, 2)
    if (a >= 0 && b >= 0) {
      links.set(a, b)
      links.set(b, a)
    }
  }
  return { open, links, nearest }
}

export type MallRouteRequest = { kind: "route"; id: number; from: Point; floor: number; target: string }
export type MallRouteResult = { kind: "route"; id: number; path: ReturnType<typeof point>[] }

// Check the two-metre cell before asking the worker for new directions.
// Never send a live room object (or its network schema) across the boundary.
export function routeRequest(me: Point, floor: number, target: MallStop, last?: MallRouteRequest): MallRouteRequest | undefined {
  const local = estateEdge(me.x, me.z) < 6
  const { x, z } = local ? me : mallEntry
  if (!local) floor = 1
  if (last && target.name === last.target &&
    address(x - mallX, z - mallZ, floor) === address(last.from.x - mallX, last.from.z - mallZ, last.floor)) return
  return { kind: "route", id: (last?.id ?? 0) + 1, from: { x, z }, floor, target: target.name }
}

// Build one reverse breadth-first search for a destination. The minimap
// and the full map can then share it while the player moves.
export function mallPathfinder() {
  const { open, links, nearest } = survey()
  const queue = new Int32Array(count),
    next = new Int32Array(count)
  let previous: MallStop | undefined
  function field(to: MallStop) {
    const end = nearest(to, to.floor)
    previous = to
    next.fill(-1)
    if (end < 0) return
    next[end] = end
    queue[0] = end
    let tail = 1
    for (let head = 0; head < tail; head++) {
      const k = queue[head]
      for (const n of [k + 1, k - 1, k + width, k - width]) {
        if (open[n] && next[n] === -1) {
          queue[tail++] = n
          next[n] = k
        }
      }
      if (links.has(k)) {
        const side = links.get(k)!
        if (next[side] === -1) {
          queue[tail++] = side
          next[side] = k
        }
      }
    }
  }
  return (from: Point, floor: number, to: MallStop) => {
    if (to !== previous) field(to)
    const local = estateEdge(from.x, from.z) < 6
    const start = nearest(local ? from : mallEntry, local ? floor : 1)
    if (start < 0 || next[start] < 0) return []
    const path = [point(start)]
    let k = start
    while (next[k] !== k) {
      const n = next[k]
      if (n - k !== next[n] - n || floorOf(k) !== floorOf(n)) path.push(point(n))
      k = n
    }
    path.push({ ...to })
    return path
  }
}
