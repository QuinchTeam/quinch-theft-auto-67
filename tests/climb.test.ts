import assert from "node:assert/strict"
import { test } from "node:test"
import { Player } from "../server/state.js"
import { Simulation } from "../server/simulation.js"
import type { Effect } from "../shared/actions.js"
import { crossings, harbor, roads, type Site } from "../shared/streets.js"
import { holdDistance } from "../shared/climbing.js"
import { backDeck, footing, liftAt, pierHeight, roofLevel, wallHeight } from "../shared/surfaces.js"
import { buildings, elevation, type Building } from "../shared/terrain.js"
import { hipRun, localPoint, lotDistance, roofHeight, upperFloor, worldPoint } from "../shared/village.js"
import { canResume, canStand } from "../shared/world.js"

function play(start: Site) {
  const player = new Player({
    ...start,
    name: "Scout",
    stance: "stand",
    sprint: false,
    jump: 0,
    lift: liftAt(start.x, start.z),
    climbing: false,
    weapon: 0,
    aiming: false,
    yaw: 0,
    pitch: 0,
  })
  const events: Effect[] = []
  const simulation = new Simulation(new Map([["a", player]]), (e) => events.push(e))
  const send = (action: string, data = {}) => simulation.input("a", { action, ...data })
  const tick = (frames = 1) => {
    for (let i = 0; i < frames; i++) simulation.step(50)
  }
  const feet = () => elevation(player.x, player.z) + player.lift + player.jump
  function walk(direction: Site, frames: number) {
    for (let i = 0; i < frames; i++) {
      send("move", direction)
      tick()
    }
  }
  function climb(frames = 160) {
    for (let i = 0; i < frames && player.climbing; i++) walk({ x: 0, z: 1 }, 1)
    send("move", { x: 0, z: 0 })
  }
  return { player, send, tick, feet, walk, climb, events, simulation }
}

const tower = buildings.find((b) => b.storeys === 5 && !b.terrace && !b.rise && b.fence === "none")!
const doorway = (b: Building) => worldPoint(b, 0, -b.depth / 2 - 0.73)
function address(street: string, household: Building["household"]) {
  const homes = buildings.filter((b) => roads[b.road].name === street && b.household === household)
  assert.equal(homes.length, 1, `Expected one ${household} on ${street}`)
  return homes[0]
}

const risingGap = [address("Sikad", "coach"), address("Liga", "flats")] as const
const fallingGap = [address("Banyera", "wash"), address("Yelo", "flats")] as const

test("F holds at the grab height until input, including when the map opens or input goes stale", () => {
  const { player, send, tick, feet, climb } = play(doorway(tower))
  const start = feet()
  send("climb", { yaw: -tower.angle })
  tick(50)
  assert.ok(player.climbing && Math.abs(feet() - start) < 0.001)
  climb(25)
  const hold = feet()
  assert.ok(hold > start + 4)
  send("stop")
  tick(40)
  assert.ok(player.climbing && Math.abs(feet() - hold) < 0.001)
  send("move", { x: 0, z: 1, wall: { x: Infinity, z: 1 } })
  tick(3)
  assert.ok(Math.abs(feet() - hold) < 0.001)
  send("move", { x: 0, z: 1 })
  tick(12)
  const expired = feet()
  assert.ok(expired > hold && expired < hold + 2)
  tick(40)
  assert.ok(player.climbing && Math.abs(feet() - expired) < 0.001)
})

test("climb axes stay relative to the wall, normalize diagonals and descend to the ground", () => {
  const { player, send, tick, feet, climb, walk } = play(doorway(tower))
  send("climb", { yaw: -tower.angle })
  climb(19)
  const y = feet()
  const start = localPoint(tower, player.x, player.z)
  const yaw = player.yaw
  for (let i = 0; i < 10; i++) {
    send("move", { x: -1, z: 0, yaw: yaw + 2, wall: { x: 1, z: 1 }, sprint: true })
    tick()
  }
  const across = localPoint(tower, player.x, player.z).x - start.x
  const rise = feet() - y
  assert.equal(player.yaw, yaw)
  assert.ok(across > 1 && Math.abs(across - rise) < 0.001)
  assert.ok(Math.abs(Math.hypot(across, rise) - 1.95) < 0.001)
  walk({ x: -1, z: -1 }, 10)
  assert.ok(Math.abs(feet() - y) < 0.001)
  assert.ok(Math.abs(localPoint(tower, player.x, player.z).x - start.x) < 0.001)
  for (let i = 0; i < 30 && player.climbing; i++) walk({ x: 0, z: -1 }, 1)
  assert.equal(player.climbing, false)
  assert.equal(player.jump, 0)
  assert.equal(player.lift, 0)
})

test("a sideways climb wraps a corner and can reverse back to the original handhold", () => {
  const { player, feet, send, walk, climb } = play(doorway(tower))
  send("climb", { yaw: -tower.angle })
  climb(16)
  const start = { x: player.x, y: feet(), z: player.z, yaw: player.yaw }
  walk({ x: 1, z: 0 }, Math.ceil((tower.width / 2 + 2) / 0.195))
  assert.ok(player.climbing && Math.abs(feet() - start.y) < 0.001)
  assert.ok(localPoint(tower, player.x, player.z).x > tower.width / 2)
  assert.ok(Math.sin(player.yaw - start.yaw) < -0.99)
  walk({ x: -1, z: 0 }, Math.ceil((tower.width / 2 + 2) / 0.195))
  assert.ok(Math.hypot(player.x - start.x, player.z - start.z) < 0.001)
  assert.equal(player.yaw, start.yaw)
})

test("a climber can traverse the joined riverside shop and house without pressing F again", () => {
  const shop = address("Kanluran", "catch")
  const next = worldPoint(shop, shop.width / 2 + 0.5, 0)
  const home = buildings.find((b) => lotDistance(b, next.x, next.z) < 0)!
  assert.ok(shop.river && home.river && home.terrace && home.kind === "home")
  const { player, send, feet, climb, walk } = play(doorway(shop))
  send("climb", { yaw: -shop.angle })
  climb(15)
  const y = feet()
  for (let i = 0; i < 40; i++) {
    walk({ x: 1, z: 0 }, 1)
    assert.ok(player.climbing && Math.abs(feet() - y) < 0.001)
    assert.ok(roofLevel(player.x, player.z) < y + 0.001)
  }
  assert.ok(lotDistance(shop, player.x, player.z) > 2)
  assert.ok(lotDistance(home, player.x, player.z) < 1)
  climb()
  assert.ok(!player.climbing && lotDistance(home, player.x, player.z) < 0)
  assert.ok(Math.abs(feet() - home.y - home.eaves + home.floor) < 0.001)
})

test("F catches a rising or falling player between actual rooftops at the current height", () => {
  // Cross each alley from the back of a flat roof to a higher house.
  for (const [from, to, frame] of [
    [...risingGap, 8],
    [...fallingGap, 16],
  ] as const) {
    const run = { x: -from.sin, z: from.cos, sprint: true, yaw: -from.angle }
    const { player, send, tick, feet, climb } = play(worldPoint(from, 0, from.depth / 2 - 0.85))
    const startY = feet()
    send("move", run)
    send("jump")
    for (let i = 0; i < frame; i++) {
      send("move", run)
      tick()
    }
    const air = feet()
    assert.ok(air > startY + 1 && player.jump > 0 && lotDistance(to, player.x, player.z) < 1.32)
    send("climb", { yaw: -from.angle })
    assert.ok(player.climbing && !player.jump && !player.sprint)
    tick(30)
    assert.ok(Math.abs(feet() - air) < 0.001)
    assert.ok(player.climbing && lotDistance(to, player.x, player.z) > 0)
    climb()
    assert.ok(!player.climbing && lotDistance(to, player.x, player.z) < 0)
    assert.ok(Math.abs(feet() - to.y - roofHeight(to, player.x, player.z)) < 0.001)
  }
})

test("a brief early F press catches the approaching wall, but does not persist across the whole jump", () => {
  const [from, to] = fallingGap
  const run = { x: -from.sin, z: from.cos, sprint: true, yaw: -from.angle }
  for (const early of [2, 8]) {
    const { player, send, tick } = play(worldPoint(from, 0, from.depth / 2 - 0.85))
    send("move", run)
    send("jump")
    for (let i = 0; i < 16; i++) {
      send("move", run)
      if (i === 16 - early) {
        assert.ok(lotDistance(to, player.x, player.z) > 1.32)
        send("climb")
        assert.ok(!player.climbing)
      }
      tick()
    }
    assert.equal(player.climbing, early === 2)
  }
})

test("F at an exposed roof edge hangs below the lip and S climbs down without falling", () => {
  const { player, send, tick, feet, walk } = play(worldPoint(tower, 0, -tower.depth / 2 + 0.48))
  const roof = feet()
  send("climb", { yaw: Math.PI - tower.angle })
  tick(10)
  assert.ok(player.climbing && feet() < roof - 1 && lotDistance(tower, player.x, player.z) > 0)
  walk({ x: 0, z: -1 }, 12)
  send("move", { x: 0, z: 0 })
  const pause = feet()
  tick(20)
  assert.ok(player.climbing && pause < roof - 3 && Math.abs(feet() - pause) < 0.001)
  for (let i = 0; i < 140 && player.climbing; i++) walk({ x: 0, z: -1 }, 1)
  assert.ok(!player.climbing && !player.jump && canStand(player))
  const middle = play({ x: tower.x, z: tower.z })
  middle.send("climb")
  assert.ok(!middle.player.climbing)
})

test("stopping during the pull onto a roof holds position and S reverses it", () => {
  const { player, send, tick, feet, climb, walk } = play(doorway(tower))
  send("climb")
  const high = tower.y + tower.eaves
  climb(Math.ceil((high - feet()) / 0.195) + 2)
  const at = { x: player.x, y: feet(), z: player.z }
  assert.ok(player.climbing && at.y > high)
  tick(20)
  assert.ok(Math.hypot(player.x - at.x, feet() - at.y, player.z - at.z) < 0.001)
  walk({ x: 1, z: 0 }, 5)
  assert.ok(Math.hypot(player.x - at.x, player.z - at.z) > 0.9)
  assert.ok(player.climbing && Math.abs(feet() - at.y) < 0.001)
  walk({ x: 0, z: -1 }, 10)
  assert.ok(player.climbing && feet() < high - 1 && lotDistance(tower, player.x, player.z) > 0)
  climb()
  assert.ok(!player.climbing && Math.abs(feet() - high) < 0.001)
})

test("a diagonal pull at a shared corner stays on its original roof", () => {
  // At these corners the adjacent wall begins halfway through the pull-up.
  for (const x of [-1, 1]) {
    const corners = buildings.filter((b) => {
      const height = b.eaves - (b.terrace ? b.floor : 0)
      if (b.rise || height > b.width / 2) return false
      const point = worldPoint(b, (x * b.width) / 2, -b.depth / 2 + 0.57)
      return buildings.some((o) => {
        if (o === b || o.road !== b.road || o.eaves < height) return false
        const gap = lotDistance(o, point.x, point.z)
        const remaining = b.width / 2 + gap - holdDistance - height
        return gap < holdDistance && remaining > 0.14 && remaining < 0.91
      })
    })
    assert.ok(corners.length >= 2)
    for (const b of corners) {
      const { player, send, feet, simulation } = play(doorway(b))
      send("climb", { yaw: -b.angle })
      assert.ok(player.climbing)
      for (let i = 0; i < 160 && player.climbing; i++) {
        const before = { x: player.x, y: feet(), z: player.z }
        send("move", { x, z: 1 })
        simulation.step(65)
        assert.ok(Math.hypot(player.x - before.x, feet() - before.y, player.z - before.z) < 0.65)
      }
      assert.ok(!player.climbing && lotDistance(b, player.x, player.z) < 0, `left ${b.id}, direction ${x}`)
      assert.ok(Math.abs(feet() - footing(player.x, player.z)) < 0.001)
    }
  }
})

test("letting go and grabbing the wall again arrests a fall without a vertical snap", () => {
  const { player, send, feet, tick, climb } = play(doorway(tower))
  send("climb")
  climb(35)
  const high = feet()
  send("climb")
  tick(5)
  const catchHeight = feet()
  assert.ok(player.jump > 0 && catchHeight < high - 0.4)
  send("climb")
  tick(20)
  assert.ok(player.climbing && !player.jump && Math.abs(feet() - catchHeight) < 0.001)
})

test("climbing reaches every type of roof and allows a second ascent from the terrace", () => {
  const examples = new Map<string, Building>()
  for (const b of buildings) examples.set([b.kind, b.storeys, b.river, !!b.terrace, !!b.rise].join("-"), b)
  for (const b of examples.values()) {
    const { player, feet, climb, send, walk } = play(doorway(b))
    const direction = { x: -b.sin, z: b.cos }
    send("climb", { yaw: -b.angle })
    assert.ok(player.climbing)
    climb()
    assert.equal(player.climbing, false)
    assert.ok(lotDistance(b, player.x, player.z) < 0)
    assert.ok(Math.abs(feet() - (b.y + roofHeight(b, player.x, player.z))) < 0.001)
    if (b.terrace) {
      const top = upperFloor(b)
      walk(direction, 22)
      assert.ok(feet() < b.y + b.eaves - 0.5)
      assert.ok(lotDistance(b, player.x, player.z) < 0)
      send("climb", { yaw: -b.angle })
      assert.ok(player.climbing, `no second climb at ${b.id}, setback ${top.z * 2}`)
      climb()
      assert.ok(feet() >= b.y + b.eaves - 1e-5)
    }
    assert.ok(canResume(player))
    assert.ok(!canStand(player))
    assert.equal(player.jump, 0)
    assert.ok(Math.abs(liftAt(player.x, player.z) - player.lift) < 0.001)
  }
})

test("rooftop walking, jumping, firing a bow, and leaving an edge respect absolute height", () => {
  const b = tower
  const { player, feet, send, tick, walk, events, climb } = play(doorway(b))
  send("climb")
  climb()
  const high = b.y + b.eaves
  walk({ x: -b.sin, z: b.cos }, 17)
  send("stop")
  assert.ok(Math.abs(feet() - high) < 0.001)
  send("jump")
  tick(7)
  assert.ok(feet() > high + 1)
  tick(15)
  assert.equal(player.jump, 0)
  assert.ok(Math.abs(feet() - high) < 0.001)
  send("equip", { weapon: 1 })
  send("down", { weapon: 1, yaw: b.angle })
  tick(7)
  send("up", { weapon: 1 })
  const shot = events.find((e) => e.kind === "arrow")
  assert.ok(shot && shot.origin.y > high + 1.4)
  let fell = false
  for (let i = 0; i < 50; i++) {
    walk({ x: b.sin, z: -b.cos }, 1)
    if (player.jump > 0) {
      assert.ok(feet() > high - 0.2)
      fell = true
      break
    }
  }
  assert.ok(fell)
  send("stop")
  tick(50)
  assert.equal(player.jump, 0)
  assert.equal(player.lift, 0)
  assert.ok(canStand(player))
})

test("only nearby walls can be climbed and a cancelled climb drops with gravity", () => {
  const camp = play({ x: -2, z: -2 })
  camp.send("climb", { x: tower.x, z: tower.z, y: 99 })
  camp.tick()
  assert.equal(camp.player.climbing, false)
  assert.equal(camp.player.lift, 0)
  {
    const { player, feet, send, tick, events, climb } = play(doorway(tower))
    send("climb", { x: 0, z: 0, y: 99 })
    climb(27)
    assert.ok(player.climbing && player.lift > 4 && player.lift < 6)
    const air = feet()
    send("jump")
    send("down", { weapon: 0 })
    tick(3)
    assert.equal(player.jump, 0)
    assert.deepEqual(events, [])
    send("climb")
    tick(4)
    assert.ok(!player.climbing && feet() < air + 0.61 && player.jump > 0)
    tick(28)
    assert.equal(player.lift, 0)
    assert.equal(player.jump, 0)
    assert.ok(canStand(player))
  }
})

test("both bridges and the T-shaped pier hold the traveler above water", () => {
  for (const b of crossings) {
    const { player, walk, feet } = play({ x: b.x - b.reach - 2, z: b.z })
    for (let i = 0; i < Math.ceil((2 * b.reach + 10) / 0.25); i++) {
      walk({ x: 1, z: 0 }, 1)
      assert.ok(feet() > 1.6)
      assert.ok(Math.abs(feet() - footing(player.x, player.z)) < 0.01)
    }
    assert.ok(player.x > b.x + b.reach)
  }
  const { player, feet, walk } = play({ x: harbor.x, z: harbor.z + 13 })
  walk({ x: 0, z: -1 }, 108)
  assert.ok(player.z < harbor.z - 8 && player.z > harbor.z - 14)
  assert.equal(feet().toFixed(2), pierHeight.toFixed(2))
  walk({ x: 1, z: 0 }, 48)
  assert.ok(player.x - harbor.x > 10)
  assert.ok(Math.abs(feet() - pierHeight) < 0.001)
})

test("boundary walls stop walkers while the central gate remains open", () => {
  for (const fence of ["wall", "scrap"]) {
    const b = buildings.find((b) => b.fence === fence)!
    const f = -b.depth / 2 - b.yard + 0.25
    const wall = worldPoint(b, 2, f)
    assert.ok(wallHeight(b, wall.x, wall.z) > 1)
    assert.ok(!canStand(wall))
    assert.ok(canStand(worldPoint(b, 0, f)))
  }
})

test("swimmers can board riverside landings and continue to the roof", () => {
  let count = 0
  for (const b of buildings) {
    const d = backDeck(b)
    if (!d) continue
    count++
    const start = worldPoint(d, 0, d.depth / 2 + 0.55)
    const { player, send, climb, walk, feet } = play(start)
    const toward = { x: b.sin, z: -b.cos }
    walk(toward, 9)
    assert.ok(feet() < d.y - 1, `walk snapped onto landing ${b.id}`)
    send("climb", { yaw: Math.PI - b.angle })
    climb()
    assert.ok(Math.abs(feet() - d.y) < 0.001, `missed landing ${b.id}`)
    walk(toward, 21)
    send("climb", { yaw: Math.PI - b.angle })
    climb()
    assert.ok(feet() >= b.y + b.eaves - 1e-5, `missed roof ${b.id}`)
    assert.equal(player.jump, 0)
  }
  assert.ok(count > 30)
})

test("equipping during ascent is remembered and does not interrupt the climb", () => {
  const { player, send, tick, events, climb } = play(doorway(tower))
  send("climb")
  climb(9)
  send("equip", { weapon: 1 })
  assert.ok(player.climbing)
  climb()
  assert.equal(player.weapon, 1)
  send("down", { weapon: 1 })
  tick(9)
  send("up", { weapon: 1 })
  assert.ok(events.some((event) => event.kind === "arrow"))
})

test("sprinting across a sloping roof follows the pitch even on long server frames", () => {
  for (const b of buildings) {
    const run = hipRun(b)
    if (!run) continue
    const upper = upperFloor(b)
    const start = upper.x - upper.width / 2 + 0.127
    const { player, send, simulation } = play(worldPoint(b, start, upper.z))
    send("move", { x: b.cos, z: b.sin, sprint: true })
    simulation.step(100)
    simulation.step(100)
    assert.ok(localPoint(b, player.x, player.z).x - start > 1.43, `stuck on roof ${b.id}`)
    assert.equal(player.jump, 0)
    send("stop")
    send("move", { x: -b.cos, z: -b.sin, sprint: true })
    simulation.step(100)
    simulation.step(100)
    assert.equal(player.jump, 0, `lost contact with roof ${b.id}`)
  }
})

test("an idle traveler falls after being knocked off a saved rooftop", () => {
  const b = tower
  const attacker = play(worldPoint(b, 0, -b.depth / 2 + 1.13)).player
  attacker.yaw = Math.PI - b.angle
  const other = play(worldPoint(b, 0, -b.depth / 2 + 0.088)).player
  const players = new Map([
    ["attacker", attacker],
    ["idle", other],
  ])
  const sim = new Simulation(players, () => {})
  sim.input("attacker", { action: "down", weapon: 0, yaw: Math.PI - b.angle })
  sim.step(50)
  sim.step(100)
  assert.ok(other.jump > 0)
  for (let i = 0; i < 40; i++) sim.step(50)
  assert.equal(other.jump, 0)
  assert.equal(other.lift, 0)
  assert.ok(canStand(other))
})

test("swinging around an eave never moves the climber inside the opposite house", () => {
  let crossings = 0
  for (const b of buildings) {
    if (!b.rise) continue
    for (const side of [-1, 1]) {
      const start = worldPoint(b, side * (b.width / 2 + 0.55), 0)
      const behind = worldPoint(b, side * (b.width / 2 + 1.12), 0)
      if (!canStand(start) || !Number.isFinite(roofLevel(behind.x, behind.z))) continue
      const { player, send, tick, feet } = play(start)
      send("climb", { yaw: -b.angle - (side * Math.PI) / 2 })
      if (!player.climbing) continue
      crossings++
      for (let frame = 0; frame < 155 && player.climbing; frame++) {
        send("move", { x: 0, z: 1 })
        tick()
        assert.ok(roofLevel(player.x, player.z, -0.02) <= feet() + 0.35, `wall collision near ${b.id}`)
      }
      assert.equal(player.climbing, false)
    }
  }
  assert.ok(crossings > 20)
})
