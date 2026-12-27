import assert from "node:assert/strict"
import { test } from "node:test"
import { Simulation } from "../server/simulation.js"
import { Player } from "../server/state.js"
import { arrowPosition, ARROW_SPEED, DRAW_MS, rushes, type Effect } from "../shared/actions.js"
import { riverX, trees } from "../shared/terrain.js"

function traveler(x: number, z: number) {
  return new Player({
    name: "Scout",
    x,
    z,
    stance: "stand",
    sprint: false,
    jump: 0,
    lift: 0,
    climbing: false,
    weapon: 0,
    aiming: false,
    yaw: 0,
    pitch: 0,
  })
}
function setup(buttonTime?: () => number) {
  const hero = traveler(-2, -2)
  const players = new Map([["a", hero]])
  const events: Effect[] = []
  const sim = new Simulation(players, (e) => events.push(e), buttonTime)
  const send = (action: string, data = {}) => sim.input("a", { action, ...data })
  function tick(frames = 1) {
    for (let i = 0; i < frames; i++) sim.step(50)
  }
  return { hero, players, send, tick, events }
}

test("sprint increases every stance speed and movement stays ordered", () => {
  function travel(stance: string, sprint = false) {
    const { hero, send, tick } = setup()
    send("move", { x: 0, z: 1, stance, sprint })
    tick()
    assert.equal(hero.stance, stance)
    assert.equal(hero.sprint, sprint)
    return hero.z + 2
  }
  for (const mode of ["crawl", "crouch", "stand"]) assert.ok(travel(mode, true) > travel(mode))
  assert.ok(travel("crawl") < travel("crouch"))
  assert.ok(travel("crouch") < travel("stand"))
})

test("a jump lands, cannot be retriggered midair and cannot start while swimming", () => {
  const { hero, send, tick } = setup()
  send("jump")
  tick(9)
  assert.ok(hero.jump > 1)
  send("jump")
  tick(10)
  assert.equal(hero.jump, 0)
  hero.z = 74
  hero.x = riverX(hero.z)
  send("jump")
  tick()
  assert.equal(hero.jump, 0)
})

test("cancelled draws and stale releases never fire an arrow", () => {
  for (const cancel of ["stale", "equip", "stop"]) {
    const { hero, send, tick, events } = setup()
    send("equip", { weapon: 1 })
    send("down", { weapon: 1 })
    if (cancel === "stale") tick(12)
    else {
      tick(7)
      send(cancel, { weapon: 0 })
    }
    send("up", { weapon: 1 })
    tick(10)
    assert.equal(events.length, 0)
    assert.equal(hero.aiming, false)
  }
})

test("the draw threshold uses the time of the mouse release between server ticks", () => {
  for (const duration of [0, 71, DRAW_MS - 1, DRAW_MS]) {
    let now = 47
    const { send, tick, events } = setup(() => now)
    send("equip", { weapon: 1 })
    send("down", { weapon: 1 })
    tick(6)
    now += duration
    send("up", { weapon: 1 })
    assert.equal(events.length, 1)
    const shot = events[0]
    assert.ok(shot.kind === "arrow")
    assert.equal(shot.charged, duration === DRAW_MS)
    assert.equal(shot.velocity.y, 0)
    assert.equal(shot.velocity.z, ARROW_SPEED)
    const at = arrowPosition(shot.origin, shot.velocity, 1.5)
    assert.equal(at.y, shot.origin.y)
    assert.ok(at.z > shot.origin.z + 70)
  }
})

test("only a released bow fires, and both taps and charged arrows hit a friend at the same speed", () => {
  function shoot(duration: number) {
    const { players, send, tick, events, hero } = setup()
    const target = traveler(-2, 1)
    players.set("b", target)
    send("equip", { weapon: 1 })
    send("down", { weapon: 1 })
    for (let i = 0; i < duration; i++) {
      send("move", { x: 0, z: 0 })
      tick()
    }
    assert.ok(hero.aiming)
    assert.equal(events.length, 0)
    send("up", { weapon: 1 })
    send("up", { weapon: 1 })
    tick(8)
    assert.equal(hero.aiming, false)
    const shot = events[0]
    assert.ok(shot.kind === "arrow")
    assert.equal(shot.owner, "a")
    assert.equal(events.filter((e) => e.kind === "arrow").length, 1)
    assert.ok(events.some((e) => e.kind === "impact" && e.id === shot.id && e.hit && e.age && e.age > 0))
    assert.ok(target.z > 1)
    return shot.velocity.z
  }
  assert.equal(shoot(20), shoot(0))
})

test("a sword tap cuts, a hold spins, and sprinting with a hold pierces forward", () => {
  for (const kind of ["cut", "spin", "dash"]) {
    const { send, tick, events, hero, players } = setup()
    const target = traveler(-2, -0.1)
    players.set("b", target)
    send("equip", { weapon: 2 })
    send("move", { x: 0, z: kind === "dash" ? 1 : 0, sprint: kind === "dash" })
    send("down", { weapon: 2 })
    if (kind === "cut") send("up", { weapon: 2 })
    tick(7)
    if (kind !== "cut") send("up", { weapon: 2 })
    tick(5)
    assert.equal(events[0].kind, kind)
    assert.equal(events.filter((e) => e.kind === "impact").length, 1)
    assert.ok(target.z > 0)
    if (kind === "dash") assert.ok(hero.z > 4)
    else assert.equal(hero.z, -2)
  }
})

test("a spin strikes all around the player exactly once and pushes outward", () => {
  const { send, tick, events, players } = setup()
  const behind = traveler(-2, -4),
    side = traveler(-0.2, -2),
    distant = traveler(-2, -6)
  players.set("b", behind)
  players.set("c", side)
  players.set("d", distant)
  send("equip", { weapon: 2 })
  send("down", { weapon: 2 })
  tick(7)
  send("up", { weapon: 2 })
  tick(20)
  assert.deepEqual(
    events.map((e) => e.kind),
    ["spin", "impact", "impact"],
  )
  assert.ok(behind.z < -4 && side.x > -0.2)
  assert.equal(distant.z, -6)
})

test("taps cycle through independent sword and fist combos, including a buffered follow-up", () => {
  const { send, tick, events, hero } = setup()
  for (const weapon of [2, 0]) {
    send("equip", { weapon })
    assert.equal(hero.weapon, weapon)
    for (let i = 0; i < (weapon === 2 ? 5 : 7); i++) {
      send("down", { weapon })
      send("up", { weapon })
      tick(i === 0 ? 5 : 11)
    }
  }
  const strikes = events.flatMap((e) => ("variant" in e ? [[e.kind, e.variant]] : []))
  assert.deepEqual(strikes, [
    ...[0, 1, 2, 3, 0].map((i) => ["cut", i]),
    ...[0, 1, 2, 3, 4, 5, 0].map((i) => ["punch", i]),
  ])
})

test("a punch connects in front at arm's length", () => {
  const { send, tick, events, players } = setup()
  const close = traveler(-2, -0.68),
    behind = traveler(-2, -3),
    far = traveler(-2, 0.13)
  players.set("b", close)
  players.set("c", behind)
  players.set("d", far)
  send("down", { weapon: 0 })
  send("up", { weapon: 0 })
  tick(6)
  assert.deepEqual(
    events.map((e) => e.kind),
    ["punch", "impact"],
  )
  assert.ok(close.z > -0.68)
  assert.equal(behind.z, -3)
  assert.equal(far.z, 0.13)
})

test("a sprint jump carries momentum after release and rises higher than a standing jump", () => {
  const normal = setup(),
    sprint = setup()
  sprint.send("move", { x: 0, z: 1, sprint: true })
  for (const player of [normal, sprint]) {
    player.send("jump")
    player.tick()
    player.send("move", { x: 0, z: 0 })
    player.tick(7)
  }
  assert.ok(sprint.hero.jump > normal.hero.jump)
  assert.ok(sprint.hero.z > normal.hero.z + 2)
})

test("a dash does not tunnel through a tree", () => {
  const { hero, send, tick } = setup()
  const [x, z] = trees[0]
  hero.x = x
  hero.z = z - 4
  send("equip", { weapon: 2 })
  send("move", { x: 0, z: 1, sprint: true })
  send("down", { weapon: 2 })
  tick(10)
  assert.ok(hero.z <= z - 0.8)
})

test("opening the menu or losing input cancels moving, charging and repeated strikes", () => {
  for (const weapon of [1, 2]) {
    const { hero, send, tick, events } = setup()
    send("equip", { weapon })
    send("move", { x: 1, z: 0, sprint: true })
    send("down", { weapon })
    send("stop")
    send("up", { weapon })
    tick(20)
    assert.equal(hero.x, -2)
    assert.equal(hero.aiming, false)
    assert.equal(events.length, 0)
    send("down", { weapon })
    tick(20)
    const count = events.length
    assert.equal(hero.aiming, false)
    tick(20)
    assert.equal(events.length, count)
  }
})

test("a tap follows the actual sight pitch with no automatic upward correction", () => {
  for (const pitch of [-0.3, 0, 0.43]) {
    const { send, events } = setup()
    send("equip", { weapon: 1 })
    send("down", { weapon: 1 })
    send("move", { x: 1, z: 0, yaw: 0 })
    send("up", { weapon: 1, pitch, yaw: 0 })
    const shot = events[0]
    assert.ok(shot.kind === "arrow")
    assert.equal(Math.sign(shot.velocity.y), Math.sign(pitch))
    assert.ok(Math.abs(Math.atan2(shot.velocity.y, shot.velocity.x) - pitch) < 1e-7)
    assert.ok(Math.abs(shot.velocity.z) < 1e-6)
  }
})

test("only a full draw pierces multiple opponents and propels the shooter backward once", () => {
  for (const full of [false, true]) {
    const { hero, players, send, tick, events } = setup()
    players.set("second", traveler(-2, 4))
    players.set("first", traveler(-2, 1))
    send("equip", { weapon: 1 })
    send("down", { weapon: 1 })
    if (full)
      for (let i = 0; i < 19; i++) {
        send("move", { x: 0, z: 0 })
        tick()
      }
    send("up", { weapon: 1 })
    tick()
    if (full) assert.ok(hero.z < -2 && hero.z > -4.35)
    tick(10)
    const hits = events.filter((e) => e.kind === "impact" && e.hit)
    assert.equal(hits.length, full ? 2 : 1)
    assert.ok(Math.abs(hero.z - (-2 + (full ? rushes.recoil.distance : 0))) < 1e-5)
    assert.equal(players.get("second")!.z > 4, full)
  }
})

test("an airborne sprint attack has its own longer lunge, even when tapped", () => {
  for (const airborne of [false, true]) {
    const { hero, send, tick, events } = setup()
    send("equip", { weapon: 2 })
    send("move", { x: 0, z: 1, sprint: true })
    if (airborne) send("jump")
    send("down", { weapon: 2 })
    if (!airborne) tick(6)
    send("up", { weapon: 2 })
    if (airborne) tick()
    const start = hero.z
    const kind = airborne ? "airDash" : "dash"
    assert.equal(events[0].kind, kind)
    send("move", { x: 0, z: 0 })
    tick(airborne ? 10 : 8)
    assert.ok(Math.abs(hero.z - start - rushes[kind].distance) < 0.02)
    assert.equal(hero.jump > 0, airborne)
    tick(18)
    assert.equal(hero.jump, 0)
    assert.equal(events.filter((e) => e.kind === kind).length, 1)
  }
})

test("a spin connects in front on the thrust before it sweeps behind", () => {
  const { send, tick, events, players } = setup()
  players.set("front", traveler(-2, 0))
  players.set("back", traveler(-2, -4))
  send("equip", { weapon: 2 })
  send("down", { weapon: 2 })
  tick(6)
  send("up", { weapon: 2 })
  tick(6)
  assert.ok(players.get("front")!.z > 0)
  assert.equal(players.get("back")!.z, -4)
  tick(19)
  assert.ok(players.get("back")!.z < -4)
  assert.equal(events.filter((e) => e.kind === "impact").length, 2)
})

test("a charged arrow stops at a trunk and cannot hit a player behind it", () => {
  let now = 0
  const { hero, players, events, send, tick } = setup(() => now)
  const [x, z] = trees[0]
  hero.x = x
  hero.z = z - 3
  const hidden = traveler(x, z + 1.4)
  players.set("hidden", hidden)
  send("equip", { weapon: 1 })
  send("down", { weapon: 1 })
  now = DRAW_MS
  send("up", { weapon: 1 })
  tick(12)
  assert.equal(hidden.z, z + 1.4)
  const hit = events[1]
  assert.ok(hit.kind === "impact" && !hit.hit)
  assert.ok(hit.at.z < z && hit.at.z >= z - 0.8)
  assert.equal(events.length, 2)
})

test("recoil stops short of obstacles and a dash cannot damage through a trunk", () => {
  const [x, z] = trees[0]
  for (const weapon of [1, 2]) {
    let now = 0
    const { hero, players, events, send, tick } = setup(() => now)
    hero.x = x
    hero.z = z + (weapon === 1 ? 1.7 : -1.7)
    const hidden = traveler(x, z + 0.97)
    if (weapon === 2) players.set("hidden", hidden)
    send("equip", { weapon })
    if (weapon === 2) send("move", { x: 0, z: 1, sprint: true })
    send("down", { weapon })
    now = DRAW_MS
    tick()
    send("up", { weapon })
    tick(15)
    assert.equal(events[0].kind, weapon === 1 ? "arrow" : "dash")
    assert.ok(weapon === 1 ? hero.z >= z + 0.8 : hero.z <= z - 0.8)
    assert.ok(Math.abs(hero.z - z) < 1.1)
    assert.equal(
      events.some((e) => e.kind === "impact" && e.hit),
      false,
    )
    assert.equal(hidden.z, z + 0.97)
  }
})

function assertHeading(actual: number, expected: number) {
  assert.ok(
    Math.abs(Math.sin(actual - expected)) < 1e-6 && Math.cos(actual - expected) > 0,
    actual + " vs " + expected,
  )
}

test("all eight directions drive taps even when the turn and attack arrive between ticks", () => {
  for (const camera of [0, 0.73])
    for (let i = 0; i < 8; i++)
      for (const weapon of [0, 1, 2]) {
        const { send, events, tick, hero } = setup()
        const heading = camera + (i * Math.PI) / 4
        send("equip", { weapon })
        send("move", { x: Math.sin(heading), z: Math.cos(heading), yaw: camera })
        send("down", { weapon, yaw: camera })
        send("up", { weapon, yaw: camera })
        send("move", { x: 0, z: 0, yaw: camera })
        tick()
        const e = events[0]
        assert.equal(e.kind, ["punch", "arrow", "cut"][weapon])
        assertHeading(hero.yaw, heading)
        if (e.kind === "arrow") assertHeading(Math.atan2(e.velocity.x, e.velocity.z), heading)
        else if ("yaw" in e) assertHeading(e.yaw, heading)
        else assert.fail("Expected an attack")
      }
})

test("a stopped traveler strikes the opponent he faces even after a camera orbit", () => {
  for (const weapon of [0, 1, 2]) {
    const { send, tick, hero, players, events } = setup()
    send("move", { x: 0, z: -1, yaw: 0 })
    tick(3)
    send("move", { x: 0, z: 0, yaw: Math.PI / 2 })
    tick(6)
    const z = hero.z
    const toward = traveler(hero.x, z - 1.15)
    const away = traveler(hero.x, z + 1.15)
    players.set("toward", toward)
    players.set("away", away)
    send("equip", { weapon })
    send("down", { weapon, yaw: 0 })
    send("up", { weapon, yaw: 0 })
    tick(9)
    assertHeading(hero.yaw, Math.PI)
    assert.equal(events.filter((e) => e.kind === "impact" && e.hit).length, 1)
    assert.ok(toward.z < z - 1.15)
    assert.equal(away.z, z + 1.15)
  }
})

test("the bow follows turns during a draw and recoils opposite the final diagonal", () => {
  let now = 0
  const { hero, send, tick, events } = setup(() => now)
  send("equip", { weapon: 1 })
  send("move", { x: 0, z: -1, yaw: 0 })
  send("down", { weapon: 1 })
  tick()
  send("move", { x: 1, z: -1, yaw: 0 })
  tick()
  assertHeading(hero.yaw, Math.PI * 0.75)
  const from = { x: hero.x, z: hero.z }
  send("move", { x: 0, z: 0, yaw: -1.24 })
  now = DRAW_MS
  send("up", { weapon: 1, pitch: 0.24, yaw: -1.24 })
  tick(8)
  const shot = events[0]
  assert.ok(shot.kind === "arrow" && shot.charged)
  assertHeading(Math.atan2(shot.velocity.x, shot.velocity.z), Math.PI * 0.75)
  assertHeading(Math.atan2(hero.x - from.x, hero.z - from.z), -Math.PI / 4)
  assertHeading(hero.yaw, Math.PI * 0.75)
})

test("spin thrusts, sprint lunges and airborne sword attacks use the facing at launch", () => {
  for (const kind of ["spin", "dash", "airDash"]) {
    const { send, tick, events, hero } = setup()
    send("equip", { weapon: 2 })
    send("move", { x: -1, z: 0, sprint: kind !== "spin", yaw: 0 })
    if (kind === "airDash") send("jump")
    send("down", { weapon: 2, yaw: 0 })
    tick(kind === "airDash" ? 1 : 6)
    const event = events[0]
    assert.ok("yaw" in event && event.kind === kind)
    assertHeading(event.yaw, -Math.PI / 2)
    send("up", { weapon: 2, yaw: 1.9 })
    send("move", { x: 0, z: 0, yaw: 1.9 })
    const from = hero.x
    tick(11)
    if (kind !== "spin") assert.ok(hero.x < from - 8)
    assert.equal(hero.z, -2)
  }
})

test("low stances turn in all eight directions and keep that facing through stops and camera orbits", () => {
  for (const stance of ["crouch", "crawl"]) {
    for (let i = 0; i < 8; i++) {
      const yaw = 0.47
      const heading = yaw + (i * Math.PI) / 4
      for (const weapon of [0, 1, 2]) {
        const { hero, send, events, tick } = setup()
        send("equip", { weapon })
        send("move", { x: Math.sin(heading), z: Math.cos(heading), yaw, stance })
        tick(2)
        assertHeading(hero.yaw, heading)
        send("move", { x: 0, z: 0, yaw: 1.62, stance })
        tick(4)
        send("down", { weapon, yaw: 2.5 })
        send("up", { weapon, yaw: 2.5 })
        tick()
        assertHeading(hero.yaw, heading)
        const event = events[0]
        assert.equal(event.kind, ["punch", "arrow", "cut"][weapon])
        if (event.kind === "arrow") assertHeading(Math.atan2(event.velocity.x, event.velocity.z), heading)
        else if ("yaw" in event) assertHeading(event.yaw, heading)
        else assert.fail("Expected an attack")
      }
    }
  }
})

test("changing stance while still preserves facing, including a low turn and shot between ticks", () => {
  const { hero, send, tick, events } = setup()
  send("move", { x: -1, z: -1 })
  tick()
  for (const stance of ["crouch", "crawl", "stand"]) {
    send("move", { x: 0, z: 0, yaw: 0.42, stance })
    tick()
    assertHeading(hero.yaw, -Math.PI * 0.75)
  }
  send("equip", { weapon: 1 })
  send("move", { x: 0, z: -1, stance: "crawl", yaw: 0 })
  send("down", { weapon: 1 })
  send("move", { x: 1, z: 1, stance: "crawl", yaw: 0 })
  send("up", { weapon: 1, pitch: 0.32 })
  const arrow = events[0]
  assert.ok(arrow.kind === "arrow")
  assertHeading(Math.atan2(arrow.velocity.x, arrow.velocity.z), Math.PI / 4)
  assert.ok(Math.abs(arrow.velocity.y - ARROW_SPEED * Math.sin(0.32)) < 0.001)
})
