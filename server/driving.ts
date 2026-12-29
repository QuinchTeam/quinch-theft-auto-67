import { Car, type WorldState, type Player } from "./state.js"
import { blocked, blockedByTerrain, canStand, canStep, insideWorld, type Point } from "../shared/world.js"
import { elevation } from "../shared/terrain.js"
import { afloat, FLOAT_DEPTH, waterLevel } from "../shared/baguio/water.js"
import { deckHeight, footing, radius, streetDeck } from "../shared/surfaces.js"
import { estateEdge } from "../shared/moa/site.js"
import { mallBays } from "../shared/moa/boulevard.js"
import { bridgeAt, roadStation, ruralRoad } from "../shared/province/roads.js"
import { soffitOf, surfaceOf, type Solid } from "../shared/baguio/city.js"
import { crossingAt } from "../shared/metro/crossings.js"
import { flyoverAt, isManilaDeck, type ManilaDeck } from "../shared/metro/transit.js"
import { manilaClearance, manilaLanes, manilaRoad, avenueX, streetZ } from "../shared/metro/roads.js"
import { lotDistance, overlaps, worldPoint, type Rectangle } from "../shared/plots.js"
import { nearbyStructures } from "../shared/passages.js"
import { matSolids, riverPollution } from "../shared/smokey/river.js"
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
  vehicleSeats,
  vessels,
  isBoat,
  driveStep,
  footBrake,
  freeRoll,
  boardingCar,
  vacantSeat,
  chassisY,
  insideCar,
  topSpeed,
  wheelbase,
  type CarPose,
  type CarSeat,
  type Pedals,
} from "../shared/driving.js"
import { feet } from "./movement.js"
import { estateParking } from "../shared/bgc/estates.js"
import { hullMotion } from "../shared/watercraft.js"
import { boatExit, sail } from "./watercraft.js"

// Floating refuse supports a swimmer but gives way beneath a car. Concrete
// structures, trees and rocks in the same reach still stop the chassis.
function floatingMat(x: number, z: number) {
  let top = -Infinity
  if (riverPollution(x, z) > 0) {
    for (const s of nearbyStructures(x, z)) {
      if (matSolids.has(s) && lotDistance(s, x, z) <= radius) top = Math.max(top, s.y)
    }
  }
  return top
}

function navigable(x: number, z: number, y: number, flying: boolean) {
  const ground = elevation(x, z)
  // Overlapping concrete levels are checked against the full chassis in
  // roadClear. A point on a sloped ramp can lie above the centre axle.
  if (estateEdge(x,z) < 3 || manilaClearance(x, z) < 12 || crossingAt(x, z, 3) || bridgeAt(x, z) || floatingMat(x,z) > -Infinity)
    return insideWorld(x, z) && !blockedByTerrain(x, z, y - ground)
  const deck = deckHeight(x, z)
  // A raised platform can have a solid edge. A natural hillside or a
  // downslope under the front bumper is never a wall.
  if (deck > y + 0.42 && deck > ground + 0.42) return false
  const clearance = flying ? Math.max(0, y - ground) : 0
  return insideWorld(x, z) && !blocked(x, z, clearance)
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

// A tilted ceiling can clear the axle while cutting through the nose.
// Project both chassis axes onto the slope to include a turning corner.
function lowestSoffit(s: Solid, car: Rectangle) {
  const center = soffitOf(s, car.x, car.z)
  if (!s.slope || !s.slab) return center
  const across = Math.abs(s.cos * car.cos + s.sin * car.sin)
  const along = Math.abs(s.sin * car.cos - s.cos * car.sin)
  const reach = (car.width * across + car.depth * along) / 2
  return Math.max(s.bottom, center - Math.abs(s.slope) * reach)
}

// Test the swept chassis, including corners, against the same walls, railings,
// bridge decks, planted trunks and parked scenery the walking simulation uses.
export function roadClear(p: CarPose, world: WorldState, ignore?: Car, flightY?: number) {
  const r = carBody(p)
  const y = flightY ?? chassisY(p.x, p.z, ignore?.y)
  if (!ignore && y <= waterLevel(p.x, p.z) - FLOAT_DEPTH) return false
  if (!navigable(p.x, p.z, y, flightY !== undefined)) return false
  for (const s of nearbyStructures(p.x, p.z)) {
    if (s.bottom >= y + 1.62 || matSolids.has(s)) continue
    if (
      lowestSoffit(s, r) < y + 1.62 &&
      surfaceOf(s, p.x, p.z) > y + (s.slope ? 0.5 : 0.32) &&
      overlaps(r, s, 0.06)
    )
      return false
  }
  for (const other of world.cars.values()) {
    if (other === ignore || Math.abs(other.x - p.x) > 6 || Math.abs(other.z - p.z) > 6) continue
    if (
      Math.abs(y - (other.airborne || isBoat(other) ? other.y : chassisY(other.x, other.z, other.y))) < 1.62 &&
      overlaps(r, carBody(other), 0.05)
    )
      return false
  }
  for (const traveler of world.players.values()) {
    if (traveler.car || traveler.ridingLift || (traveler.ride && traveler.rideSeat >= 0) || lotDistance(r, traveler.x, traveler.z) > 0.33) continue
    if (Math.abs(feet(traveler) - y) < 1.85) return false
  }
  for (const [u, v] of samplePoints) {
    const q = worldPoint(r, u, v)
    if (!navigable(q.x, q.z, y, flightY !== undefined)) return false
  }
  return true
}

export function populate(world: WorldState, random = Math.random) {
  const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)]
  function insert(p: Point, yaw: number, checkDoor = false) {
    if (
      manilaClearance(p.x, p.z) < 0 &&
      avenueX.some((x) => Math.abs(x - p.x) < 22) &&
      streetZ.some((z) => Math.abs(z - p.z) < 22)
    )
      return false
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
      y: chassisY(p.x, p.z),
      z: p.z,
      yaw,
      speed: 0,
      steer: 0,
      braking: false,
      exiting: false,
      paint: Math.floor(random() * carPaint.length),
      driver: "",
    })
    if ((checkDoor || manilaClearance(p.x, p.z) < 0) && !exitPoint(car, world)) return false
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
  // Place the fixed guest bays before choosing positions on the parallel
  // parkway. A roadside pickup can retry farther along the same lane.
  for (const bay of estateParking) insert(bay, bay.yaw)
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
  park(
    manilaLanes.filter((l) => l.route.style === "avenue" && l.route.width >= 14),
    24,
  )

  // Each anchor marks a level stretch between junctions, clear of driveways,
  // ramps and trailheads. Slide along the actual bend, keeping the driver's
  // door toward the road and the outer wheels inside the painted edge.
  function shoulder(x: number, z: number, spread: number, direction: 1 | -1) {
    const { lane, fraction } = ruralRoad(x, z)
    if (!lane) return
    const station = lane.start + fraction * lane.length
    const lateral = direction * (lane.route.width / 2 - 1.43)
    for (let attempt = 0; attempt < 4; attempt++) {
      const p = roadStation(lane.route, station + (2 * random() - 1) * spread, lateral)
      if (insert(p, Math.PI / 2 - p.angle + (direction < 0 ? Math.PI : 0), true)) break
    }
  }
  shoulder(-1574, 266, 5, -1) // Lighthouse
  shoulder(-1568, -555, 5, 1) // Habagat Cove
  shoulder(-1326, -751, 3, 1) // South coast
  shoulder(-1419, -126, 20, 1) // Taal Lake Road
  shoulder(-1185, -10, 12, 1) // Taal Overlook
  shoulder(-1017, -467, 5, -1) // Mayon Scenic Drive
  shoulder(-722, 449, 5, 1) // Tinago trailhead
  shoulder(-311, -36, 18, -1) // Lily Pond
  shoulder(-219, -475, 28, 1) // Maharlika village
  shoulder(-549, -45, 11, -1) // Sierra market
  shoulder(-451, -253, 10, 1) // Windmill
  shoulder(-206, 305, 15, -1) // Watchtower
  for (const bay of mallBays) insert(bay, bay.yaw, true)
}
function netAxis(axis: unknown) {
  return typeof axis === "number" && Number.isFinite(axis) ? Math.max(-1, Math.min(1, axis)) : 0
}
function paved({ x, y, z }: Car) {
  // Use the road surface under the wheels, including B1 and the sloped
  // garage ramps. The reclamation also includes unpaved beach terrain.
  if (estateEdge(x, z) <= 0 && Math.abs(streetDeck(x, z, y) - y) < 0.3) return true
  if (x < 125 && z < 762 && ruralRoad(x, z).gap < 0.6) return true
  if (crossingAt(x, z) || manilaRoad(x, z, true).gap < 0.6) return true
  // The curved interchanges and loading quays extend beyond the mapped
  // roads. Check the deck height so a car below keeps its own grip.
  if (manilaClearance(x, z) < 0) {
    for (const slab of nearbyStructures(x, z)) {
      if (
        isManilaDeck(slab) &&
        (slab.kind === "flyover" || slab.kind === "pier") &&
        lotDistance(slab, x, z) <= 0.002 &&
        Math.abs(surfaceOf(slab, x, z) - y) < 0.3
      )
        return true
    }
  }
  if (metroRoad(x, z, true).gap < 0.6 || streetDistance(x, z) < 0.6) return true
  const { route, gap } = closestRoute(x, z, 1)
  return !!route && route.walk > 0 && gap + route.walk < 0.6
}
function clearExit(p: Point, c: Car, world: WorldState) {
  const seat = afloat(c.x, c.z, chassisY(c.x, c.z, c.y))
  const mat = floatingMat(p.x, p.z)
  const y = Math.max(mat, afloat(p.x, p.z, chassisY(p.x, p.z, seat)))
  if (y > seat + (mat === y ? FLOAT_DEPTH + 0.2 : 0.67) || y < seat - 1.1) return false
  for (const t of [0.45, 0.6, 0.75, 0.9, 1]) {
    const x = c.x + (p.x - c.x) * t,
      z = c.z + (p.z - c.z) * t
    const raft = floatingMat(x, z)
    if (raft > -Infinity || streetDeck(x, z, seat) > -Infinity) {
      if (!canStep(x, z, Math.max(seat, raft))) return false
    } else if (!canStand({ x, z })) return false
  }
  for (const o of world.cars.values()) if (Math.abs(o.y - y) < 2 && insideCar(p, o, 0.38)) return false
  for (const other of world.players.values())
    if (!other.car && Math.hypot(p.x - other.x, p.z - other.z) < 0.75 && Math.abs(feet(other) - y) < 1.85)
      return false
  return true
}
export function exitPoint(c: Car, world: WorldState, seat?: CarSeat) {
  if (isBoat(c)) return boatExit(c, world, seat)
  const r = carBody(c)
  if (seat) {
    const door = worldPoint(r, Math.sign(seat.x) * 1.92, seat.z)
    if (clearExit(door, c, world)) return door
  }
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

const gravity = 9.81

function contactDeck(c: Car) {
  if (manilaClearance(c.x, c.z) < 0) return flyoverAt(c.x, c.z, c.y)
}

// Resolve the slope at the contact patch, not a point far down the hill.
// Otherwise the car pitches into the descent before it reaches the lip.
function gradeAt(p: Car, deck: ManilaDeck | undefined) {
  // The chords overlap by a few centimetres at the outside of a turn.
  // A height difference across a joint exaggerates the launch velocity.
  if (deck) return (deck.slope ?? 0) * (deck.cos * Math.sin(p.yaw) + deck.sin * Math.cos(p.yaw))
  const dx = Math.sin(p.yaw) * 0.15
  const dz = Math.cos(p.yaw) * 0.15
  const rise = chassisY(p.x + dx, p.z + dz, p.y) - chassisY(p.x - dx, p.z - dz, p.y)
  return Math.max(-1.5, Math.min(1.5, rise / 0.3))
}

// A skyway is built from short straight slabs. At a seam the instantaneous
// grade changes in one tick, even on a gentle bend. Measure curvature over
// two chords on either side. Leave the deck when gravity cannot hold the
// car against the crest, or when the surface ahead ends.
function clearsCrest(c: Car, horizontal: number, vy: number, deck: ManilaDeck | undefined) {
  // Loose earth can dip under a single tyre while both axles still
  // carry the car. Measure a full wheelbase before launching off a rut.
  const span = wheelbase * (deck ? 4.5 : manilaClearance(c.x, c.z) > 0 ? 1 : 2.5)
  const dx = Math.sin(c.yaw) * span,
    dz = Math.cos(c.yaw) * span
  const seconds = span / horizontal
  // The rising chord at the toe can sit several metres above the old
  // tangent. Follow this route during the probe, leaving the physical
  // step limit unchanged. At the end of a ramp sample the pavement.
  function probe(x: number, z: number, y: number) {
    const slab = deck && flyoverAt(x, z, y, Infinity, deck.name)
    return slab ? surfaceOf(slab, x, z) : chassisY(x, z, y)
  }
  const before = probe(c.x - dx, c.z - dz, c.y - vy * seconds)
  const after = probe(c.x + dx, c.z + dz, c.y + vy * seconds)
  return 2 * c.y - before - after > gravity * seconds ** 2
}

// A bumper can clear a low obstacle just before the side or wheels hit it.
// Resolve that overlap now so the ensuing vertical fall has a clear footprint.
function clearLanding(c: Car, world: WorldState) {
  if (roadClear(c, world, c)) return
  const backward = c.yaw + (c.speed > 0 ? Math.PI : 0)
  const pose = { x: c.x, z: c.z, yaw: c.yaw }
  for (let d = 0.08; d < 16; d += Math.min(0.4, d * 0.4)) {
    // Prefer the way in. A glancing hit can require a smaller sideways slide.
    for (const turn of [0, -Math.PI / 4, Math.PI / 4, -Math.PI / 2, Math.PI / 2]) {
      pose.x = c.x + Math.sin(backward + turn) * d
      pose.z = c.z + Math.cos(backward + turn) * d
      if (chassisY(pose.x, pose.z, c.y) > c.y + 0.1 || !roadClear(pose, world, c)) continue
      c.x = pose.x
      c.z = pose.z
      return
    }
  }
}

// Wheel speed is signed along the slope. After takeoff, preserve its
// horizontal component and integrate vertical velocity separately.
function driveSegment(c: Car, input: Pedals, dt: number, asphalt: boolean, world: WorldState) {
  let next: CarPose
  let horizontal: number
  let vy: number
  let deck: ManilaDeck | undefined
  if (c.airborne) {
    horizontal = c.speed
    vy = c.vy
    next = {
      x: c.x + Math.sin(c.yaw) * horizontal * dt,
      z: c.z + Math.cos(c.yaw) * horizontal * dt,
      yaw: c.yaw,
    }
  } else {
    c.y = chassisY(c.x, c.z, c.y)
    deck = contactDeck(c)
    const grade = gradeAt(c, deck)
    const depth = Math.max(0, waterLevel(c.x, c.z) - c.y)
    if (depth) c.speed /= 1 + depth * dt
    next = driveStep(c, input, dt, grade, asphalt)
    if (!c.speed) return false
    horizontal = c.speed / Math.hypot(1, grade)
    vy = horizontal * grade
  }

  const ground = chassisY(next.x, next.z, c.y)
  const level = waterLevel(next.x, next.z)
  const ballistic = c.y + vy * dt - 0.5 * gravity * dt * dt
  const gap = ballistic - ground
  const flying =
    gap > 0.00001 &&
    (c.airborne || gap > 0.42 || (Math.abs(c.speed) > 5 && clearsCrest(c, horizontal, vy, deck)))
  const y = flying ? ballistic : ground
  if (horizontal && !roadClear(next, world, c, flying ? y : undefined)) {
    if (c.airborne) clearLanding(c, world)
    c.speed = 0
    c.braking = true
    return false
  }
  c.x = next.x
  c.z = next.z
  c.yaw = next.yaw
  c.y = y
  if (level - y >= FLOAT_DEPTH) {
    c.submerged = true
    c.y = ground
    c.speed = c.steer = c.vy = 0
    c.airborne = false
    c.braking = false
    return false
  }
  if (flying) {
    c.speed = horizontal
    c.vy = vy - gravity * dt
    c.braking = false
  } else if (c.airborne) {
    // Absorb the normal impact. The component along the road carries on.
    const slope = gradeAt(c, contactDeck(c))
    const tangent = (horizontal + (vy - gravity * dt) * slope) / Math.hypot(1, slope)
    c.speed = horizontal * tangent > 0 ? Math.max(-10, Math.min(topSpeed, tangent)) : 0
    c.vy = 0
  }
  c.airborne = flying
  return true
}

export class Fleet {
  private pedals = new Map<string, Pedals & { until: number }>()
  private time = 0
  constructor(private world: WorldState) {}
  enter(id: string, p: Player) {
    const c = boardingCar(this.world.cars.values(), p)
    if (!c) return false
    const seat = vacantSeat(c)
    if (!seat) return false
    const code = Array.from(this.world.cars.entries()).find(([, v]) => v === c)![0]
    p.car = code
    p.leavingCar = false
    c[seat.key] = id
    if (seat.key === "driver" && !isBoat(c)) c.y = chassisY(c.x, c.z, c.y)
    this.seat(p, c, seat)
    return true
  }
  private seat(p: Player, c: Car, seat: CarSeat, motion?: ReturnType<typeof hullMotion>) {
    const point = worldPoint(carBody(c), seat.x, seat.z)
    p.x = point.x
    p.z = point.z
    p.yaw = c.yaw
    let height = c.y
    if (isBoat(c)) {
      const { y, pitch, roll } = motion ?? hullMotion(c, c.kind, this.world.seaTime)
      c.y = y
      const localY = seat.x * Math.sin(roll) + vessels[c.kind].seatLift * Math.cos(roll)
      height = y + localY * Math.cos(pitch) - seat.z * Math.sin(pitch)
    }
    p.lift = height - elevation(p.x, p.z)
    p.sprint = p.aiming = false
    p.stance = "stand"
    p.jump = 0
  }
  input(id: string, p: Player, data: Record<string, unknown>) {
    const c = this.world.cars.get(p.car)
    if (!c) return
    if (c.driver !== id) {
      // Passengers can request or cancel a stop-side exit. Their movement,
      // brake, menu and combat inputs must never reach the pedals.
      if (data.action === "ride") p.leavingCar = !p.leavingCar
      return
    }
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
    if (!c) return false
    const seats = vehicleSeats(c)
    const seat = seats.find((s) => c[s.key] === id)
    if (!seat) return false
    const q = exitPoint(c, this.world, seat)
    if (!q && !disconnect) {
      if (seat.key === "driver") c.exiting = false
      p.leavingCar = false
      return false
    }
    if (q) {
      p.x = q.x
      p.z = q.z
      const ground = elevation(q.x, q.z)
      const floor = isBoat(c) ? footing(q.x, q.z, ground, 1.65) : Math.max(chassisY(q.x, q.z, c.y), floatingMat(q.x, q.z))
      p.lift = floor - ground
    }
    p.leavingCar = false
    p.car = ""
    c[seat.key] = ""
    this.pedals.delete(id)
    if (seat.key === "driver") {
      if (!c.airborne) c.speed = c.steer = 0
      c.braking = c.exiting = false
      // Hand off only the seat. The departing driver's input stays behind.
      for (const next of seats) {
        const rider = this.world.players.get(c[next.key])
        if (!rider) continue
        c.driver = c[next.key]
        c[next.key] = ""
        c.exiting = rider.leavingCar
        rider.leavingCar = false
        this.seat(rider, c, seats[0])
        break
      }
    }
    return !!q
  }
  step(dt: number) {
    this.time += dt
    this.world.seaTime += dt
    for (const c of this.world.cars.values()) {
      if (!c.driver && !c.airborne) continue
      const p = this.world.players.get(c.driver)
      if (!p && !c.airborne) continue
      const active = this.pedals.get(c.driver)
      const input = c.exiting ? footBrake : active && active.until >= this.time ? active : freeRoll
      let motion
      if (isBoat(c)) motion = sail(c, input, dt, this.world)
      else {
        const n = Math.max(1, Math.ceil((dt * (Math.abs(c.speed) + 1)) / 0.32))
        const asphalt = paved(c)
        for (let j = 0; j < n && !c.submerged; j++) {
          if (!driveSegment(c, input, dt / n, asphalt, this.world)) break
        }
      }
      if (!p) {
        if (!c.airborne) c.speed = c.steer = 0
        continue
      }
      const stopped = !c.airborne && c.speed === 0
      for (const seat of vehicleSeats(c)) {
        const id = c[seat.key]
        const rider = id && this.world.players.get(id)
        if (!rider) continue
        this.seat(rider, c, seat, motion)
        if (stopped && rider.leavingCar) this.release(id, rider)
      }
      // Resolve passengers first so an exiting rider never takes the wheel.
      if (c.exiting && stopped) this.release(c.driver, p)
    }
  }
}
