import assert from "node:assert/strict"
import { test } from "node:test"
import { bindGame } from "../client/src/input/bindings.js"
import { prompt } from "../client/src/input/interaction.js"
import { feet } from "../server/movement.js"
import { Simulation } from "../server/simulation.js"
import { Player, WorldState } from "../server/state.js"
import { afloat, FLOAT_DEPTH, swimming, waterLevel } from "../shared/baguio/water.js"
import { controlVersion } from "../shared/battle.js"
import { cliff, flightSpan, stairEnd, swimSteps } from "../shared/palawan/landing.js"
import { ferries, hotel, ports } from "../shared/palawan/ports.js"
import { gallery, terraceLip, terraceY } from "../shared/palawan/resort.js"
import { resort, resortPools } from "../shared/palawan/survey.js"
import { lookout, pass } from "../shared/palawan/kayangan.js"
import { localPoint, worldPoint } from "../shared/plots.js"
import { liftAt } from "../shared/surfaces.js"
import { elevation } from "../shared/terrain.js"
import { canResume } from "../shared/world.js"

function near(value: number, expected: number, margin = 0.001) {
  assert.ok(Math.abs(value - expected) < margin, `expected ${expected}, got ${value}`)
}

function visitor(x: number, z: number, ms = 50) {
  const state = new WorldState()
  const p = new Player({
    x, z, lift: liftAt(x, z), name: "Visitor", stance: "stand", sprint: false,
    jump: 0, yaw: 0, pitch: 0, climbing: false, aiming: false, weapon: 0,
  })
  state.players.set("me", p)
  const sim = new Simulation(state.players, () => {}, undefined, state)
  function walk(axis: "x" | "z", goal: number, sprint = false) {
    const d = Math.sign(goal - p[axis])
    const movement = { action: "move", x: axis === "x" ? d : 0, z: axis === "z" ? d : 0, sprint }
    let maxJump = 0
    for (let i = 0; (goal - p[axis]) * d > 0.08; i++) {
      assert.ok(i < 800, `blocked at (${p.x}, ${p.z}) heading for ${axis}=${goal}`)
      sim.input("me", movement)
      sim.step(ms)
      maxJump = Math.max(maxJump, p.jump)
    }
    sim.input("me", { action: "stop" })
    return maxJump
  }
  function checkFloor(y: number) {
    near(feet(p), y)
    assert.ok(canResume({ x: p.x, z: p.z, floorY: y }))
    near(elevation(p.x, p.z) + liftAt(p.x, p.z, y), y)
  }
  return { p, sim, state, walk, checkFloor }
}

test("Kayangan Steps connect Twin Lagoon to the lake on foot in both directions", () => {
  for (const heading of [-1, 1]) {
    const half = pass.width / 2
    const start = worldPoint(pass, -heading * (half + 15), 0)
    const { p, sim, checkFloor } = visitor(start.x, start.z)
    const progress = () => localPoint(pass, p.x, p.z).x * heading
    assert.ok(swimming(p.x, p.z, feet(p)))
    let viewed = false
    for (let i = 0; progress() < half + 15; i++) {
      assert.ok(i < 780, "Blocked at " + p.x + ", " + p.z)
      sim.input("me", { action: "move", x: pass.cos * heading, z: pass.sin * heading, sprint: true })
      sim.step(50)
      if (!viewed && Math.abs(progress()) < 1) {
        checkFloor(lookout)
        viewed = true
      }
    }
    assert.ok(viewed && swimming(p.x, p.z, feet(p)))
  }
})

for (const port of ports) {
  test(port.name + " can be reached by swimming, crossed to shore and reentered from land", () => {
    const sea = port.z + port.side * (3 + swimSteps.count * swimSteps.run + 2)
    const { p, walk, checkFloor } = visitor(port.x, sea)
    assert.ok(swimming(p.x, p.z, feet(p)))
    assert.equal(walk("z", port.z), 0)
    checkFloor(port.y)
    assert.equal(walk("z", port.z - port.side * (port.length + 2)), 0)
    assert.ok(elevation(p.x, p.z) > 0)
    assert.equal(walk("z", port.z), 0)
    checkFloor(port.y)
    walk("z", sea)
    assert.equal(p.jump, 0)
    near(afloat(p.x, p.z, feet(p)), -FLOAT_DEPTH)
  })
}

for (const port of ports.slice(0, 2)) {
  test(port.name + " takes a visitor to the hotel and back via the matching desk", () => {
    const { p, sim, state, walk, checkFloor } = visitor(port.x, port.z + 5)
    assert.equal(prompt(p, state), undefined)
    walk("z", port.z)
    assert.deepEqual(prompt(p, state), { key: "ferry", label: "Sail to " + hotel.name })
    sim.input("me", { action: "move", x: 1, z: 0, sprint: true })
    sim.input("me", { action: "use", x: 10, z: 23, to: "spoofed destination" })
    assert.equal(sim.traveling("me"), false)
    assert.equal(controlVersion(p), 1)
    assert.equal(p.sprint, false)
    assert.equal(p.stance, "stand")
    near(p.yaw, Math.PI)
    near(p.x, hotel.x)
    near(p.z, hotel.z)
    checkFloor(hotel.y)
    assert.equal(prompt(p, state), undefined)
    sim.input("me", { action: "use" })
    sim.step(100)
    near(p.x, hotel.x)
    near(p.z, hotel.z)
    const desk = ferries.find((f) => f.to.x === port.x)
    assert.ok(desk)
    walk("z", desk.z + 5)
    walk("x", desk.x)
    walk("z", desk.z + 2.5)
    assert.deepEqual(prompt(p, state), { key: "ferry", label: "Sail to " + port.name })
    sim.input("me", { action: "use" })
    assert.equal(controlVersion(p), 2)
    assert.equal(p.deaths, 0)
    near(p.yaw, 0)
    near(p.x, port.x)
    near(p.z, port.z + 5)
    checkFloor(port.y)
    assert.equal(prompt(p, state), undefined)
  })
}

test("ferry prompt and server both require a visitor in reach on the correct floor", () => {
  const port = ports[0]
  for (const change of [
    { lift: 0 }, { z: port.z + 5 }, { jump: 0.1 }, { climbing: true },
    { dive: 1 }, { ridingLift: true }, { car: "boat" }, { recallMs: 250 },
  ]) {
    const { p, sim, state } = visitor(port.x, port.z)
    Object.assign(p, change)
    assert.equal(prompt(p, state), undefined)
    sim.input("me", { action: "use", ...ferries[0] })
    assert.equal(p.teleports, 0)
  }
})

test("G and touch Use send the same ferry command with the current control version", (t) => {
  const { p, sim, state, walk } = visitor(ports[0].x, ports[0].z)
  const globals = {
    window: Object.assign(new EventTarget(), { clearInterval }),
    document: Object.assign(new EventTarget(), { hasFocus: () => false }),
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
  }
  Object.assign(globalThis, globals)
  const packets: unknown[] = []
  const room = {
    sessionId: "me", state,
    send(type: string, packet: unknown) {
      if (type !== "input") return
      packets.push(packet)
      sim.input("me", packet)
    },
  }
  const scene = {
    direction: (x: number, z: number) => ({ x, z }),
    view: () => ({ yaw: 0, pitch: 0 }),
    scoped: () => false,
    draw() {}, scope() {}, sniper() {}, switchFeed() {}, look() {}, zoom() {}, pause() {}, dispose() {},
  }
  const controls = bindGame(
    new EventTarget() as HTMLCanvasElement,
    room as unknown as Parameters<typeof bindGame>[1],
    scene,
    () => {}, () => {}, () => {}, () => {},
  )
  t.after(() => {
    controls.dispose()
    for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key)
  })
  window.dispatchEvent(Object.assign(new Event("keydown"), { key: "g" }))
  near(p.x, hotel.x)
  controls.use()
  assert.deepEqual(packets, [{ action: "use", life: 0 }])
  walk("z", ferries[1].z + 5)
  walk("x", ferries[1].x)
  walk("z", ferries[1].z + 2.5)
  controls.use()
  assert.deepEqual(packets[1], { action: "use", life: 1 })
  near(p.x, ports[0].x)
})

for (const ms of [50, 100]) {
  test(`all Baguio flights join the pier to the mountain road at ${ms} ms ticks`, () => {
    const { p, walk, checkFloor } = visitor(cliff.x, ports[1].z, ms)
    for (let i = 1; i < cliff.flights; i++) {
      const middle = cliff.z + i * flightSpan - cliff.landing / 2
      assert.equal(walk("z", middle), 0)
      checkFloor(cliff.y + i * cliff.count * cliff.rise)
    }
    assert.equal(walk("z", stairEnd + 1), 0)
    near(feet(p), cliff.y + cliff.flights * cliff.count * cliff.rise, 0.4)
    assert.equal(walk("z", ports[1].z, true), 0)
    checkFloor(ports[1].y)
  })

  test(`hotel guests can climb one staircase and descend the other at ${ms} ms ticks`, () => {
    const lobby = resort.z + gallery.foot + 2
    const { p, walk, checkFloor } = visitor(resort.x - gallery.x, lobby, ms)
    assert.equal(walk("z", resort.z + terraceLip - 2, true), 0)
    checkFloor(resort.y + terraceY)
    assert.equal(walk("x", resort.x, true), 0)
    checkFloor(resort.y + terraceY)
    // A player beneath the same terrace must still rejoin at lobby level.
    near(elevation(p.x, p.z) + liftAt(p.x, p.z, resort.y), resort.y)
    assert.equal(walk("x", resort.x + gallery.x, true), 0)
    assert.equal(walk("z", lobby, true), 0)
    checkFloor(resort.y)
  })
}

for (const pool of resortPools) {
  test(`guests can swim across the hotel pool at x=${pool.x} and climb out on either side`, () => {
    const edge = pool.rz + 2
    const { p, walk, checkFloor } = visitor(pool.x, pool.z - edge)
    checkFloor(resort.y)
    assert.equal(walk("z", pool.z), 0)
    near(feet(p), pool.bed)
    near(waterLevel(p.x, p.z, feet(p)), pool.level)
    near(afloat(p.x, p.z, feet(p)), pool.level - FLOAT_DEPTH)
    for (const side of [1, -1]) {
      assert.equal(walk("z", pool.z + side * edge), 0)
      checkFloor(resort.y)
      assert.equal(swimming(p.x, p.z, feet(p)), false)
    }
  })
}
