import { afloat, waterLevel } from "../shared/baguio/water.js"
import { soffitOf, surfaceOf } from "../shared/baguio/city.js"
import {
  boardingPath,
  carBody,
  carPaint,
  insideCar,
  vessels,
  type BoatKind,
  type CarPose,
  type CarSeat,
  type Pedals,
} from "../shared/driving.js"
import { inland } from "../shared/geography.js"
import { palawanMoorings } from "../shared/palawan/ports.js"
import { headroom, nearbyStructures } from "../shared/passages.js"
import { lotDistance, overlaps, worldPoint } from "../shared/plots.js"
import { decks, footing } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { hullMotion, sailStep } from "../shared/watercraft.js"
import { blockedByTerrain, canStep, insideWorld, type Point } from "../shared/world.js"
import { feet } from "./movement.js"
import { Car, type WorldState } from "./state.js"

type Mooring = CarPose & { kind: BoatKind }

// Bearings around the mainland, from the western fishing villages past
// Manila Bay and BGC to Pantalan. Launch normal to the local beach, which
// can be very different from the bearing of a headland seen from camp.
export const mainlandMoorings: Mooring[] = [
  -165, -126, -110, -82, -51, -30, -13, 15, 24, 34, 56, 72, 85, 94, 101, 143, 152, 170,
].map((degrees) => {
  const angle = degrees * Math.PI / 180
  const dx = Math.sin(angle), dz = Math.cos(angle)
  const r = inland(dx, dz) + 1
  const x = dx * r, z = dz * r
  const yaw = Math.atan2(inland(x - 0.25, z) - inland(x + 0.25, z), inland(x, z - 0.25) - inland(x, z + 0.25))
  return { x: x + 7 * Math.sin(yaw), z: z + 7 * Math.cos(yaw), yaw, kind: "speedboat" }
})

// Use the charted depth for grounding so the next trough cannot maroon
// a boat on the sand. A swimmer well below the keel can pass underneath.
export function waterClear(p: Mooring, world: WorldState, ignore?: Car) {
  const r = carBody(p)
  const { draft } = vessels[p.kind]
  const top = p.kind === "kayak" ? 1.26 : 1.77
  for (const u of [-0.5, 0, 0.5]) {
    for (const v of [-0.5, 0, 0.5]) {
      const { x, z } = worldPoint(r, u * r.width, v * r.depth)
      if (!insideWorld(x, z) || waterLevel(x, z) !== 0) return false
      const ground = elevation(x, z)
      if (ground > -draft || blockedByTerrain(x, z, -draft - ground)) return false
    }
  }
  for (const d of decks) {
    if (d.y > -draft && d.y < top + 0.45 && overlaps(r, d)) return false
  }
  for (const s of nearbyStructures(p.x, p.z)) {
    if (soffitOf(s, p.x, p.z) < top && surfaceOf(s, p.x, p.z) > -draft && overlaps(r, s, 0.04)) return false
  }
  for (const other of world.cars.values()) {
    if (other === ignore || Math.abs(other.x - p.x) > 7 || Math.abs(other.z - p.z) > 7) continue
    if (other.y < top && other.y + 1.55 > -draft && overlaps(r, carBody(other), 0.06)) return false
  }
  for (const t of world.players.values()) {
    if (t.car || t.ridingLift || (t.ride && t.rideSeat >= 0) || lotDistance(r, t.x, t.z) > 0.31) continue
    const y = afloat(t.x, t.z, feet(t), t.dive)
    if (y < top && y + headroom > -draft) return false
  }
  return true
}

export function boatExit(c: Car, world: WorldState, seat?: CarSeat) {
  const r = carBody(c)
  const side = seat?.x && seat.x < 0 ? -1 : 1
  let swim: Point | undefined
  // Prefer a pier or dry landing within boarding reach, then a clear
  // patch of water. Other riders may have just disembarked on this side.
  function landing(u: number, v: number) {
    const p = worldPoint(r, u, v)
    const floor = footing(p.x, p.z, undefined, 1.65)
    const y = afloat(p.x, p.z, floor)
    if (floor < 0 && swim) return
    if (!canStep(p.x, p.z, y) || !boardingPath(c, p, floor)) return
    for (const other of world.cars.values()) {
      if (other !== c && Math.abs(other.y - y) < 2 && insideCar(p, other, 0.38)) return
    }
    for (const t of world.players.values()) {
      if (t.car || Math.hypot(t.x - p.x, t.z - p.z) > 0.76) continue
      if (Math.abs(afloat(t.x, t.z, feet(t), t.dive) - y) < headroom) return
    }
    if (floor >= 0) return p
    swim = p
  }
  for (const gap of [0.75, 1.7, 2.65]) {
    for (const sign of [side, -side]) {
      for (const z of [seat?.z ?? 0, -1.54, 1.54]) {
        const point = landing(sign * (r.width / 2 + gap), z)
        if (point) return point
      }
      const end = landing(0, sign * (r.depth / 2 + gap))
      if (end) return end
    }
  }
  return swim
}

export function populateBoats(world: WorldState) {
  for (const [i, point] of [...mainlandMoorings, ...palawanMoorings].entries()) {
    if (!waterClear(point, world)) continue
    const boat = new Car({
      ...point, speed: 0, steer: 0, driver: "", braking: false, exiting: false, paint: i % carPaint.length,
    })
    if (boatExit(boat, world)) world.cars.set("boat" + i, boat)
  }
}

export function sail(c: Car & { kind: BoatKind }, input: Pedals, dt: number, world: WorldState) {
  const { grade } = hullMotion(c, c.kind, world.seaTime - dt)
  const count = Math.max(1, Math.ceil((dt * (Math.abs(c.speed) + 1)) / 0.32))
  for (let i = 0; i < count; i++) {
    const next = sailStep(c, c.kind, input, dt / count, grade)
    if (!c.speed && next.yaw === c.yaw) break
    if (!waterClear(next, world, c)) {
      c.speed = c.steer = 0
      c.braking = true
      break
    }
    c.x = next.x
    c.z = next.z
    c.yaw = next.yaw
  }
  const motion = hullMotion(c, c.kind, world.seaTime)
  c.y = motion.y
  return motion
}
