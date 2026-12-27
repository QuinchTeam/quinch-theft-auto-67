import assert from "node:assert/strict"
import { test } from "node:test"
import { feet } from "../server/movement.js"
import { Player } from "../server/state.js"
import { Simulation } from "../server/simulation.js"
import { fishWalk, places } from "../shared/places.js"
import { eastBankExtension } from "../shared/geography.js"
import { veranda } from "../shared/passages.js"
import { neighborhoods, roads } from "../shared/streets.js"
import { addresses } from "../shared/addresses.js"
import { lots, worldPoint } from "../shared/village.js"
import { buildings, elevation } from "../shared/terrain.js"
import { addressAt } from "../client/src/ui/map/pantalan-map.js"
import { liftAt } from "../shared/surfaces.js"
import { blocked, canStand } from "../shared/world.js"
import { cameraReach } from "../client/src/camera/collision.js"

type Path = [number, number][]

test("every planned family occupies its own address on the intended curb", () => {
  const ordinary = lots.filter((b) => !b.veranda && (b.kind === "home" || b.kind === "store"))
  const entries = Object.entries(addresses)
  assert.equal(
    ordinary.length,
    entries.reduce((n, [, sides]) => n + sides[0].length + sides[1].length, 0),
  )
  for (const [name, sides] of entries) {
    const line = ordinary.filter((b) => roads[b.road].name === name)
    for (const [i, side] of [1, -1].entries()) {
      assert.deepEqual(
        line.filter((b) => b.wing === side).map((b) => b.household),
        sides[i],
        name + " side " + side,
      )
    }
  }
})

test("the minimap identifies every district by its own public space", () => {
  const areas = new Set<string>()
  const neighborhoodAt = (x: number, z: number) => addressAt(x, z)?.neighborhood ?? ""
  for (const site of Object.values(places)) {
    const name = neighborhoodAt(site.x, site.z)
    assert.equal(name, neighborhoods[site.area])
    areas.add(name)
  }
  for (const [x, z] of fishWalk) {
    const name = neighborhoodAt(x, z)
    assert.equal(name, neighborhoods.river)
    areas.add(name)
  }
  for (const [x, z] of [
    [28, -1126],
    [28, -1145],
    [14, -1146],
    [42, -1146],
  ]) {
    assert.equal(neighborhoodAt(x, z), neighborhoods.port)
  }
  for (const b of buildings) {
    const door = worldPoint(b, 0, -b.depth / 2 - 0.9)
    assert.equal(neighborhoodAt(door.x, door.z), neighborhoods[roads[b.road].area], "address " + b.id)
  }
  assert.deepEqual(areas, new Set(Object.values(neighborhoods)))
  assert.equal(neighborhoodAt(0, 0), "")
})

test("the minimap names distinctive streets and distinguishes both levels of Lagusan", () => {
  const { x, z, y } = veranda
  assert.equal(addressAt(x, z)?.detail, "Lagusan")
  assert.equal(addressAt(x, z, y - places.veranda.y)?.detail, "Veranda")
  assert.equal(addressAt(-39, -858)?.detail, "Bola")
  assert.equal(addressAt(places.dyers.x, -675)?.detail, "Burda")
  assert.equal(addressAt(101, -963)?.detail, "Pasilyo")
  assert.equal(addressAt(91, -965)?.detail, "Tawiran")
  assert.equal(addressAt(28, -1145)?.detail, "Fish Port")
  assert.equal(addressAt(301.5, -860)?.detail, "Boardwalk")
  assert.equal(addressAt(0, 0), undefined)
})

test("work areas at the front of steep lots are level and the hills clear every roof", () => {
  for (const b of buildings)
    for (const side of [-1, 1]) {
      const front = worldPoint(b, b.width * 0.355 * side, -b.depth / 2 - 0.66)
      const rear = worldPoint(b, b.width * 0.5 * side, b.depth / 2)
      assert.ok(Math.abs(elevation(front.x, front.z) - b.y) < 0.28, "work area " + b.id)
      assert.ok(elevation(rear.x, rear.z) < b.y + b.eaves - 0.8, "roof " + b.id)
    }
})

function walker([x, z]: Path[number], dt = 50) {
  const p = new Player({
    x,
    z,
    name: "Scout",
    stance: "stand",
    jump: 0,
    lift: liftAt(x, z),
    sprint: false,
    climbing: false,
    weapon: 0,
    aiming: false,
    yaw: 0,
    pitch: 0,
  })
  const sim = new Simulation(new Map([["a", p]]), () => {})
  const input = (action: string, data = {}) => sim.input("a", { action, ...data })
  function go([u, v]: Path[number], sprint = false, check?: (p: Player) => void) {
    const distance = () => Math.hypot(p.x - u, p.z - v)
    let moves = Math.ceil(((distance() + 2) * 1000) / (3 * dt))
    while (distance() > (sprint ? 0.47 : 0.28)) {
      assert.ok(moves-- > 0, `Blocked at ${p.x},${p.z} (feet ${feet(p)}) on the way to ${u},${v}`)
      input("move", { x: (u - p.x) / distance(), z: (v - p.z) / distance(), sprint })
      sim.step(dt)
      check?.(p)
    }
    input("stop")
  }
  return { p, sim, input, go }
}

function traverse(path: Path, check?: (p: Player) => void) {
  for (const [dt, sprint] of [
    [50, false],
    [100, true],
  ] as const) {
    for (const route of [path, path.slice().reverse()]) {
      const { go } = walker(route[0], dt)
      for (const corner of route.slice(1)) go(corner, sprint, check)
    }
  }
}

test("both staircases connect all of Azotea, with an independent route below", () => {
  const { x, z, y } = veranda
  traverse(
    [
      [x - 50, z],
      [x + 50, z],
    ],
    (p) => {
      if (Math.abs(p.x - x) < 37)
        assert.ok(Math.abs(feet(p) - y) < 0.01, `Lost the upper floor at ${p.x} (${feet(p)})`)
    },
  )
  traverse(
    [
      [x, -918],
      [x, -893],
    ],
    (p) => {
      if (Math.abs(p.z - z) < 3) assert.ok(Math.abs(feet(p) - places.veranda.y) < 0.01)
    },
  )
  assert.ok(canStand({ x, z }))
  assert.equal(blocked(x, z, 1.5), false)
  assert.equal(blocked(x, z, 4.2), true)
  assert.equal(blocked(x, z, 5.8), false)
  assert.equal(cameraReach(x, y - 2.7, z, 0, 4, 0) < 1, true)
  assert.equal(cameraReach(x, y - 2.7, z, 0, 0, 5), 1)
  assert.equal(cameraReach(x, y + 1.4, z, 5, 0, 0), 1)
})
test("a jump lands back on the shared balcony and a ground jump stays below it", () => {
  const { x, z, y } = veranda
  for (const upper of [true, false]) {
    const { p, go, sim, input } = walker(upper ? [x - 50, z] : [x, z])
    if (upper) go([x, z])
    const level = upper ? y : places.veranda.y
    input("jump")
    sim.step(100)
    assert.ok(feet(p) > level + 0.3)
    for (let i = 0; i < 13; i++) sim.step(100)
    assert.ok(Math.abs(feet(p) - level) < 0.001)
  }
})
test("the balcony stops upward climbing and catches a climber on the way down", () => {
  const { y } = veranda
  const firstHouse = veranda.x - 33.4
  const below = walker([firstHouse, -908.4])
  below.input("climb")
  assert.ok(below.p.climbing)
  for (let i = 0; i < 55; i++) {
    below.input("move", { x: 0, z: 1 })
    below.sim.step(100)
    assert.ok(feet(below.p) + 1.82 <= y - 0.3 + 0.001)
  }
  below.input("climb")
  for (let i = 0; i < 10; i++) below.sim.step(100)
  assert.ok(Math.abs(feet(below.p) - places.veranda.y) < 0.001)
  const above = walker([veranda.x - 50, veranda.z])
  above.go([firstHouse, -909.3])
  above.go([firstHouse, -908.35])
  above.input("climb")
  assert.ok(above.p.climbing)
  for (let i = 0; i < 6; i++) {
    above.input("move", { x: 0, z: 1 })
    above.sim.step(100)
  }
  assert.ok(feet(above.p) > y + 1)
  for (let i = 0; i < 9; i++) {
    above.input("move", { x: 0, z: -1 })
    above.sim.step(100)
  }
  assert.ok(!above.p.climbing)
  assert.ok(Math.abs(feet(above.p) - y) < 0.001)
})

test("saved feet choose a real support on either side of a suspended floor", () => {
  const { x, z, y } = veranda
  const ground = places.veranda.y
  assert.ok(Math.abs(liftAt(x, z, y) - (y - ground)) < 0.0001)
  assert.ok(Math.abs(liftAt(x, z, ground)) < 0.0001)
  assert.equal(liftAt(x, z), liftAt(x, z, ground))
  assert.equal(liftAt(x, z, 10000), liftAt(x, z, y))
  assert.equal(liftAt(x, z - 8, y), liftAt(x, z - 8))
})
test("walk the market lengthwise and leave between the two halls", () => {
  traverse(
    [
      [101, -924],
      [101, -1008],
    ],
    (p) => {
      if (Math.abs(p.z - places.market.z) < 31) assert.ok(Math.abs(feet(p) - places.market.y) < 0.01)
    },
  )
  traverse([
    [76, -965],
    [101, -965],
    [131, -965],
  ])
  traverse([
    [101, -930],
    [101, -965],
    [76, -965],
  ])
})

test("the walking guide leads from the welcome arch through the two halls to the T pier", () => {
  const path: Path = [
    [50.23, -588],
    [51, -596],
    [51, -624],
    [65, -657],
    [65, -689],
    [42, -724],
    [42, -754],
    [42, -782],
    [11, -782],
    [5, -814],
    [25, -839],
    [53, -841],
    [59, -878],
    [76, -913],
    [101, -924],
    [101, -965],
    [101, -1008],
    [76, -1008],
    [55, -1037],
    [28, -1060],
    [28, -1092],
    [28, -1117],
    [28, -1126],
    [28, -1145],
  ]
  traverse(path, (p) => assert.ok(feet(p) > 0, "guide entered water"))
})
test("the pottery stall and lantern shield the camera without blocking the lanes beside them", () => {
  const kiln = places.kiln
  assert.ok(cameraReach(kiln.x - 12, kiln.y + 1.9, kiln.z - 7, 0, 0, -5) < 0.5)
  assert.equal(cameraReach(kiln.x - 4, kiln.y + 1.9, kiln.z - 7, 0, 0, -5), 1)
  const star = places.lantern
  assert.ok(cameraReach(star.x - 3, star.y + 2, star.z, 0, 0, 6) < 1)
  traverse([
    [122, -684],
    [132, -677],
    [151, -668],
  ])
})

test("the boardwalk stays above water around every turn", () => {
  traverse(fishWalk, (p) =>
    assert.ok(feet(p) > 2.27 && feet(p) < 2.7, `Left boardwalk at ${p.x},${p.z},${feet(p)}`),
  )
})
test("the painted flights can be walked and sprinted both ways", () => {
  const route = roads.filter((s) => s.name === "Hagdán")
  const path: Path = route.map((s) => [s.x, s.z])
  const last = route.at(-1)!
  traverse([...path, [last.x + last.dx, last.z + last.dz]])
})
test("the hidden spring, school gate, plaza and dye lane are reachable on foot", () => {
  const east = (path: Path) => traverse(path.map(([x, z]) => [x + eastBankExtension, z]))
  east([
    [540, -715],
    [560, -710],
    [562, -722],
    [573, -730],
    [581, -728],
    [588, -731],
  ])
  traverse([
    [-155, -775],
    [-133, -770],
    [-121, -766],
    [-112, -770],
    [-95, -774],
  ])
  traverse([
    [42, -724],
    [42, -782],
  ])
  traverse([
    [11, -754],
    [73, -754],
  ])
  east([
    [375, -659],
    [386, -694],
  ])
})
