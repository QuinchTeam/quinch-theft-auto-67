import { Car, type WorldState, type Player } from "./state.js"
import { blockedByTerrain, canStand, type Point } from "../shared/world.js"
import { elevation } from "../shared/terrain.js"
import { waterLevel } from "../shared/baguio/water.js"
import { deckHeight } from "../shared/surfaces.js"
import { lotDistance, overlaps, worldPoint } from "../shared/plots.js"
import { nearbyStructures } from "../shared/passages.js"
import { roads } from "../shared/streets.js"
import { streetDistance } from "../shared/village.js"
import { along, lanes, climb, closestRoute, kennonLength, type Lane } from "../shared/baguio/roads.js"
import {
  atDistance,
  campLanes,
  descentLanes,
  metroLanes,
  metroRoad,
  parkwayLength,
  avenuesNS,
  streetsEW,
  promenade,
  avenues,
  streets,
} from "../shared/bgc/roads.js"
import {
  carBody,
  carPaint,
  driveStep,
  footBrake,
  freeRoll,
  boardingCar,
  chassisY,
  insideCar,
  type CarPose,
  type Pedals,
} from "../shared/driving.js"
import { feet } from "./movement.js"

function navigable(x: number, z: number, y: number) {
  const deck = deckHeight(x, z)
  if (deck > y + 0.42) return false
  if (Math.max(elevation(x, z), deck) < waterLevel(x, z) - 0.28) return false
  return canStand({ x, z })
}
const samplePoints = [
  [-0.88, 2.12],
  [0.88, 2.12],
  [-0.88, -2.12],
  [0.88, -2.12],
  [0, 2.17],
  [0, -2.17],
  [-0.93, 0],
  [0.93, 0],
]

// Test the swept chassis, including corners, against the same walls, railings,
// bridge decks, planted trunks and parked scenery the walking simulation uses.
export function roadClear(p: CarPose, world: WorldState, ignore?: Car) {
  const r = carBody(p),
    y = chassisY(p.x, p.z)
  if (!navigable(p.x, p.z, y)) return false
  for (const s of nearbyStructures(p.x, p.z)) {
    if (s.bottom < y + 1.62 && s.y > y + 0.32 && overlaps(r, s, 0.06)) return false
  }
  for (const other of world.cars.values()) {
    if (other === ignore || Math.abs(other.x - p.x) > 6 || Math.abs(other.z - p.z) > 6) continue
    if (overlaps(r, carBody(other), 0.05)) return false
  }
  for (const traveler of world.players.values()) {
    if (traveler.car || traveler.ridingLift || lotDistance(r, traveler.x, traveler.z) > 0.33) continue
    if (Math.abs(feet(traveler) - y) < 1.85) return false
  }
  for (const [u, v] of samplePoints) {
    const q = worldPoint(r, u, v),
      h = chassisY(q.x, q.z)
    if (Math.abs(h - y) > 1.27 || !navigable(q.x, q.z, h) || blockedByTerrain(q.x, q.z, 0.62)) return false
  }
  return true
}

export function populate(world: WorldState, random = Math.random) {
  const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)]
  function insert(p: Point, yaw: number) {
    if (
      p.z > 850 &&
      avenues.some((x) => Math.abs(x - p.x) < 18) &&
      streets.some((z) => Math.abs(z - p.z) < 18)
    )
      return false
    if (p.z < 410 && p.z > -435) {
      const cross = lanes.some((l) => {
        if (
          !l.route.walk ||
          l.route.width < 7 ||
          Math.abs(Math.sin(yaw) * l.dz - Math.cos(yaw) * l.dx) < l.length * 0.48
        )
          return false
        const u = Math.min(1, Math.max(0, ((p.x - l.x) * l.dx + (p.z - l.z) * l.dz) / l.length2))
        return (p.x - l.x - u * l.dx) ** 2 + (p.z - l.z - u * l.dz) ** 2 < (5 + l.route.width / 2) ** 2
      })
      if (cross) return false
    }
    for (const c of world.cars.values()) if (Math.hypot(c.x - p.x, c.z - p.z) < 34) return false
    if (!roadClear({ ...p, yaw }, world)) return false
    const car = new Car({
      x: p.x,
      z: p.z,
      yaw,
      speed: 0,
      steer: 0,
      braking: false,
      exiting: false,
      paint: Math.floor(random() * carPaint.length),
      driver: "",
    })
    world.cars.set("q" + world.cars.size, car)
    return true
  }
  function alongRoute(path: Lane[], start: number, range: number, lateral: number, forward = true) {
    for (let n = 0; n < 24; n++) {
      const p = atDistance(path, start + range * random(), lateral * (forward ? 1 : -1))
      if (insert(p, Math.PI / 2 - p.angle + (forward ? 0 : Math.PI))) return
    }
  }
  // Guarantee a reachable first key. Jitter each pickup within its stretch.
  alongRoute(campLanes, 12, 25, 2.65)
  alongRoute(campLanes, 210, 167, 2.65, false)
  alongRoute(campLanes, 482, 65, 2.65)
  for (let j = 0; j < 5; j++)
    alongRoute(climb, [22, 336, 702, 985, kennonLength - 167][j], j ? 112 : 48, 6.75, j % 2 === 0)
  for (let j = 0; j < 3; j++) alongRoute(descentLanes, 70 + (j * parkwayLength) / 3, 195, 7.25, j !== 1)
  function park(candidates: Lane[], number: number) {
    for (let i = 0; i < number; i++) {
      for (let n = 0; n < 60; n++) {
        const l = pick(candidates),
          dir = random() > 0.5 ? 1 : -1
        const p = along(l, 0.12 + 0.76 * random(), dir * (l.route.width / 2 - 1.95))
        if (insert(p, Math.PI / 2 - p.angle + (dir < 0 ? Math.PI : 0))) break
      }
    }
  }
  park(
    lanes.filter((l) => l.route.name === "Session Road"),
    3,
  )
  park(
    lanes.filter(
      (l) => l.route.walk > 0 && l.length > 74 && l.route.width >= 9 && l.route.style !== "highway",
    ),
    10,
  )
  const grid = metroLanes.filter(
    (l) => l.route !== promenade && (avenuesNS.includes(l.route) || streetsEW.includes(l.route)),
  )
  park(
    grid.filter((l) => l.route === avenuesNS[4]),
    3,
  )
  park(grid, 20)
  const town = roads.filter(
    (s) => s.width >= 5.8 && s.type !== "bridge" && !s.pedestrian && s.length2 > 25 ** 2,
  )
  for (let n = 0; n < 6; n++) {
    for (let i = 0; i < 64; i++) {
      const r = pick(town),
        t = 0.2 + random() * 0.6,
        len = Math.sqrt(r.length2),
        side = r.width / 2 - 1.49
      const p = { x: r.x + t * r.dx + (side * r.dz) / len, z: r.z + t * r.dz - (side * r.dx) / len }
      if (insert(p, Math.atan2(r.dx, r.dz))) break
    }
  }
}
function netAxis(axis: unknown) {
  return typeof axis === "number" && Number.isFinite(axis) ? Math.max(-1, Math.min(1, axis)) : 0
}
function paved(x: number, z: number) {
  if (metroRoad(x, z, true).gap < 0.6 || streetDistance(x, z) < 0.6) return true
  const { route, gap } = closestRoute(x, z, 1)
  return !!route && route.walk > 0 && gap + route.walk < 0.6
}
function clearExit(p: Point, c: Car, world: WorldState) {
  if (!canStand(p) || Math.abs(chassisY(p.x, p.z) - chassisY(c.x, c.z)) > 0.67) return false
  if (chassisY(p.x, p.z) < waterLevel(p.x, p.z) - 0.32) return false
  for (const t of [0.45, 0.6, 0.75, 0.9])
    if (!canStand({ x: c.x + (p.x - c.x) * t, z: c.z + (p.z - c.z) * t })) return false
  for (const o of world.cars.values()) if (insideCar(p, o, 0.38)) return false
  for (const other of world.players.values())
    if (!other.car && Math.hypot(p.x - other.x, p.z - other.z) < 0.75) return false
  return true
}
export function exitPoint(c: Car, world: WorldState) {
  const r = carBody(c)
  for (const [u, v] of [
    [-1.92, 0],
    [1.92, 0],
    [-1.85, -1.45],
    [1.85, -1.45],
    [0, -3.28],
    [0, 3.28],
    [-1.9, 1.4],
    [1.9, 1.4],
  ]) {
    const q = worldPoint(r, u, v)
    if (clearExit(q, c, world)) return q
  }
  // A tight parallel stop may only have room along one wheel arch.
  for (const s of [-1, 1])
    for (let v = -2.3; v <= 2.3; v += 0.4) {
      const q = worldPoint(r, 1.53 * s, v)
      if (clearExit(q, c, world)) return q
    }
}

export class Fleet {
  private pedals = new Map<string, Pedals & { until: number }>()
  private time = 0
  constructor(private world: WorldState) {}
  enter(id: string, p: Player) {
    const c = boardingCar(this.world.cars.values(), p)
    if (!c) return false
    const code = Array.from(this.world.cars.entries()).find(([, v]) => v === c)![0]
    p.car = code
    c.driver = id
    c.exiting = false
    this.seat(p, c)
    return true
  }
  private seat(p: Player, c: Car) {
    p.x = c.x
    p.z = c.z
    p.yaw = c.yaw
    p.lift = chassisY(c.x, c.z) - elevation(c.x, c.z)
    p.sprint = p.aiming = false
    p.stance = "stand"
    p.jump = 0
  }
  input(id: string, p: Player, data: Record<string, unknown>) {
    const c = this.world.cars.get(p.car)
    if (!c || c.driver !== id) return
    if (data.action === "ride") {
      c.exiting = true
      return
    }
    if (data.action === "stop") {
      this.pedals.set(id, { ...footBrake, until: Infinity })
      return
    }
    if (data.action !== "move" || !data.wall || typeof data.wall !== "object") return
    const wall = data.wall as Record<string, unknown>
    this.pedals.set(id, {
      throttle: netAxis(wall.z),
      steer: netAxis(wall.x),
      brake: data.brake === true,
      until: this.time + 0.48,
    })
  }
  release(id: string, p: Player, disconnect = false) {
    const c = this.world.cars.get(p.car)
    if (!c || c.driver !== id) return
    const q = exitPoint(c, this.world)
    if (!q && !disconnect) {
      c.exiting = false
      return
    }
    const point = q ?? c
    p.x = point.x
    p.z = point.z
    p.lift = chassisY(point.x, point.z) - elevation(point.x, point.z)
    p.car = ""
    c.driver = ""
    c.speed = c.steer = 0
    c.braking = c.exiting = false
    this.pedals.delete(id)
  }
  step(dt: number) {
    this.time += dt
    for (const c of this.world.cars.values()) {
      if (!c.driver) continue
      const p = this.world.players.get(c.driver)
      if (!p) continue
      const active = this.pedals.get(c.driver)
      const input = c.exiting ? footBrake : active && active.until >= this.time ? active : freeRoll
      const n = Math.max(1, Math.ceil((dt * (Math.abs(c.speed) + 1)) / 0.32))
      const ground = paved(c.x, c.z)
      const dx = Math.sin(c.yaw) * 1.3,
        dz = Math.cos(c.yaw) * 1.3
      const grade = (chassisY(c.x + dx, c.z + dz) - chassisY(c.x - dx, c.z - dz)) / 2.6
      for (let j = 0; j < n; j++) {
        const next = driveStep(c, input, dt / n, grade, ground)
        if (!c.speed) continue
        if (!roadClear(next, this.world, c)) {
          c.speed = 0
          c.braking = true
          break
        }
        c.x = next.x
        c.z = next.z
        c.yaw = next.yaw
      }
      this.seat(p, c)
      if (c.exiting && c.speed === 0) this.release(c.driver, p)
    }
  }
}
