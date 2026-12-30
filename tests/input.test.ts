import assert from "node:assert/strict"
import { test, type TestContext } from "node:test"
import { bindGame, type GameOverlay } from "../client/src/input/bindings.js"
import { slots, slotAngle, weaponAt, type WheelState } from "../client/src/input/weapon-wheel.js"
import { Car, Player, WorldState } from "../server/state.js"
import type { Stance } from "../shared/actions.js"

function game(t: TestContext) {
  const player = Object.assign(new Player(), { weapon: 0, deaths: 1 })
  const state = new WorldState()
  state.players.set("me", player)
  type Packet = {
    action: string
    life: number
    weapon?: number
    trigger?: number
    x?: number
    z?: number
    sprint?: boolean
    brake?: boolean
    stance?: Stance
    eye?: object
    phase?: string
    item?: string
  }
  const inputs: Packet[] = []
  const room = {
    state,
    sessionId: "me",
    send(type: string, packet: Packet) {
      if (type === "input") inputs.push(packet)
    },
  }
  let frame: FrameRequestCallback
  const canvas = Object.assign(new EventTarget(), { focus() {}, setPointerCapture() {} })
  const globals = {
    window: Object.assign(new EventTarget(), { clearTimeout, clearInterval, setTimeout, setInterval }),
    matchMedia: () => ({ matches: true }),
    document: Object.assign(new EventTarget(), {
      hasFocus: (): boolean => false,
      pointerLockElement: null as EventTarget | null,
      exitPointerLock() {
        globals.document.pointerLockElement = null
        globals.document.dispatchEvent(new Event("pointerlockchange"))
      },
    }),
    requestAnimationFrame(fn: FrameRequestCallback) {
      frame = fn
      return 1
    },
    cancelAnimationFrame() {},
  }
  Object.assign(globalThis, globals)
  const looks: [number, number][] = []
  const zooms: number[] = []
  const world = {
    direction: (x: number, z: number) => ({ x, z }),
    view: (sight = false) => ({ yaw: 0, pitch: 0, eye: sight ? { x: 1, y: 2, z: 3 } : undefined }),
    scoped: () => false,
    look(x: number, y: number) {
      looks.push([x, y])
    },
    draw() {},
    pause() {},
    scope() {},
    sniper(zoom: number) { zooms.push(zoom) },
    switchFeed() {},
    zoom() {},
    dispose() {},
  }
  let overlay: GameOverlay | null = null
  let wheel: WheelState
  let drawing = false
  let micToggles = 0
  const controls = bindGame(
    canvas as unknown as HTMLCanvasElement,
    room as unknown as Parameters<typeof bindGame>[1],
    world,
    (page) => {
      overlay = page
    },
    (value) => {
      drawing = value
    },
    () => {},
    () => {},
    (state) => {
      wheel = state
    },
    () => {},
    () => micToggles++,
    undefined,
    { slot: (i) => ["rod", "weapon:2", "weapon:3", "weapon:0", "raw:carp", ""][i], canVisit: () => true },
  )
  t.after(() => {
    controls.dispose()
    for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key)
  })
  function key(key: string, type?: "down" | "up") {
    for (const edge of type ? [type] : ["down", "up"]) {
      window.dispatchEvent(Object.assign(new Event("key" + edge), { key }))
    }
  }
  function lock() {
    globals.document.pointerLockElement = canvas
    document.dispatchEvent(new Event("pointerlockchange"))
  }
  return {
    key,
    lock,
    canvas,
    looks,
    zooms,
    focus() {
      globals.document.hasFocus = () => true
    },
    player,
    state,
    controls,
    inputs,
    frame: (time: number) => frame(time),
    wheel: () => wheel,
    overlay: () => overlay,
    drawing: () => drawing,
    micToggles: () => micToggles,
  }
}

test("six number slots equip the current item, stop firing, and leave menu and chat typing alone", (t) => {
  const { key, inputs, player, controls, overlay, frame, drawing } = game(t)
  key("1")
  assert.deepEqual(inputs.at(-1), { action: "select", item: "rod", life: 1 })
  controls.fire(true)
  player.held = "rod"
  controls.fire(false)
  assert.deepEqual(inputs.slice(-2).map((m) => [m.action, m.item]), [["down", "rod"], ["up", "rod"]])
  key("3")
  player.held = ""
  controls.fire(true)
  assert.equal(inputs.at(-1)?.weapon, 3)
  key("5")
  assert.equal(drawing(), false)
  player.held = "raw:carp"
  controls.fire(false)
  assert.equal(inputs.at(-1)?.item, "raw:carp")
  controls.fire(true)
  frame(100)
  assert.ok(inputs.at(-1)?.trigger)
  controls.fire(false)
  const length = inputs.length
  key("6")
  assert.equal(inputs.length, length)
  key("h")
  assert.equal(overlay(), "station")
  key("3")
  assert.equal(inputs.at(-1)?.action, "stop")
  key("h")
  assert.equal(overlay(), null)
  controls.writeChat()
  key("1")
  key("h")
  assert.equal(overlay(), null)
  assert.equal(inputs.at(-1)?.action, "stop")
})

test("boat drivers and passengers can reel with the rod without enabling gunfire aboard", (t) => {
  const { key, player, state, controls, inputs } = game(t)
  player.car = "boat"
  const vessel = new Car()
  vessel.kind = "kayak"
  vessel.driver = "other"
  state.cars.set(player.car, vessel)
  key("3")
  controls.fire(true)
  assert.equal(inputs.length, 0)
  key("1")
  for (const driver of ["other", "me"]) {
    vessel.driver = driver
    controls.fire(true)
    player.held = "rod"
    controls.fire(false)
    assert.deepEqual(inputs.slice(-2).map((m) => m.item), ["rod", "rod"])
  }
  vessel.kind = "car"
  const length = inputs.length
  controls.fire(true)
  assert.equal(inputs.length, length)
})

test("T toggles the microphone once during play and never while typing or using browser shortcuts", (t) => {
  const { key, controls, player, micToggles } = game(t)
  key("T")
  for (const flag of ["repeat", "isComposing", "ctrlKey", "metaKey", "altKey"]) {
    window.dispatchEvent(Object.assign(new Event("keydown"), { key: "t", [flag]: true }))
  }
  controls.writeChat()
  key("t")
  controls.finishChat()
  assert.equal(micToggles(), 1)
  player.car = "car"
  key("t")
  controls.menu(true)
  key("t")
  assert.equal(micToggles(), 3)
})

test("the wheel uses the same north-first sectors for a click and a locked flick", (t) => {
  for (const slot of slots)
    for (const margin of [-0.49, 0, 0.49]) {
      const angle = slotAngle * (slot + margin)
      assert.equal(weaponAt(Math.sin(angle), -Math.cos(angle)), slot)
    }
  const { key, lock, wheel, overlay, inputs, looks } = game(t)
  for (const unbound of ["`", "0", "7", "8", "9"]) key(unbound)
  assert.equal(inputs.length, 0)
  lock()
  key("R", "down")
  assert.equal(overlay(), "weapons")
  assert.ok(document.pointerLockElement)
  document.dispatchEvent(Object.assign(new Event("mousemove"), { movementX: -70, movementY: 14 }))
  assert.equal(wheel().selected, 5)
  assert.deepEqual(looks, [])
  key("R", "up")
  assert.equal(overlay(), null)
  assert.ok(document.pointerLockElement)
  assert.deepEqual(inputs.at(-1), { action: "equip", life: 1, weapon: 5 })
  key("r", "down")
  for (const movementX of [50, -50])
    document.dispatchEvent(Object.assign(new Event("mousemove"), { movementX, movementY: 0 }))
  key("r", "up")
  assert.equal(overlay(), null)
  assert.equal(inputs.filter((p) => p.action === "equip").length, 1)
  key("r")
  assert.equal(document.pointerLockElement, null)
  assert.equal(wheel().equipped, 5)
  key("ArrowRight")
  key("Enter")
  assert.deepEqual(inputs.at(-1), { action: "equip", life: 1, weapon: 6 })
  key("r")
  key("ArrowRight")
  key("Escape")
  assert.equal(overlay(), null)
  assert.equal(inputs.filter((p) => p.action === "equip").length, 2)
})

test("an unlocked R tap ignores a stationary pointer and a flick starts at its current position", (t) => {
  const { key, wheel, overlay, inputs } = game(t)
  function mouse(movementX: number, movementY: number) {
    document.dispatchEvent(
      Object.assign(new Event("mousemove"), {
        clientX: 10 + movementX,
        clientY: 12 + movementY,
        movementX,
        movementY,
      }),
    )
  }
  key("r", "down")
  mouse(0, 0)
  key("r", "up")
  assert.equal(overlay(), "weapons")
  assert.equal(wheel().held, false)
  key("Escape")
  key("r", "down")
  mouse(70, 5)
  key("r", "up")
  assert.equal(overlay(), null)
  assert.equal(inputs.at(-1)?.weapon, 2)
})

test("recapturing the pointer after a wheel click ignores duplicate cursor resets only", (t) => {
  const { controls, focus, lock, looks } = game(t)
  controls.openWheel()
  focus()
  controls.closeWheel(3)
  function mouse(movementX: number, movementY: number, clientX = 0, clientY = 0) {
    document.dispatchEvent(Object.assign(new Event("mousemove"), { movementX, movementY, clientX, clientY }))
  }
  mouse(-631, -528)
  lock()
  controls.fire(true)
  mouse(-631, -528)
  mouse(-631, -528, 631, 528)
  assert.deepEqual(looks, [])
  mouse(-12, -5)
  mouse(-631, -528)
  assert.deepEqual(looks, [
    [-12, -5],
    [-631, -528],
  ])
})

test("a live weapon wheel keeps WASD, Shift and the touch pad moving while arrow keys select", (t) => {
  const { key, controls, frame, inputs } = game(t)
  key("w", "down")
  key("Shift", "down")
  key("r")
  key("ArrowRight", "down")
  frame(0)
  assert.equal(inputs.at(-1)?.z, 1)
  assert.equal(inputs.at(-1)?.x, 0)
  assert.equal(inputs.at(-1)?.sprint, true)
  assert.ok(!inputs.some(({ action }) => action === "stop"))
  key("Enter")
  frame(50)
  const move = inputs.at(-1)!
  assert.equal(move.weapon, 1)
  assert.equal(move.action, "move")
  assert.equal(move.z, 1)
  assert.equal(move.x, 0)
  assert.ok(move.sprint)
  key("ArrowRight", "up")
  key("r")
  key("w", "up")
  key("Shift", "up")
  key("d", "down")
  frame(100)
  assert.equal(inputs.at(-1)?.x, 1)
  key("Escape")
  frame(150)
  assert.equal(inputs.at(-1)?.z, 0)
  assert.equal(inputs.at(-1)?.x, 1)
  assert.equal(inputs.at(-1)?.sprint, false)
  key("d", "up")
  controls.walk("run", true)
  controls.walk("a", true)
  controls.openWheel()
  frame(200)
  assert.equal(inputs.at(-1)?.z, 1)
  assert.equal(inputs.at(-1)?.sprint, true)
  assert.equal(inputs.at(-1)?.x, -1)
  controls.walk("a", false)
  controls.walk("d", true)
  frame(250)
  assert.equal(inputs.at(-1)?.x, 1)
  controls.closeWheel(5)
  frame(300)
  assert.equal(inputs.at(-1)?.sprint, true)
  assert.equal(inputs.at(-1)?.weapon, 5)
  controls.walk("d", false)
  controls.walk("run", false)
  assert.equal(inputs.at(-1)?.z, 0)
  const equipped = inputs.length
  frame(350)
  assert.equal(inputs.length, equipped)
})

test("E stops movement and drawing for the rune dialog, even when switching from the live wheel", (t) => {
  const { key, controls, inputs, overlay, frame, drawing, lock, player } = game(t)
  lock()
  controls.openWheel()
  controls.closeWheel(1)
  key("w", "down")
  controls.fire(true)
  assert.equal(drawing(), true)
  key("E")
  assert.equal(overlay(), "runes")
  assert.equal(drawing(), false)
  assert.equal(document.pointerLockElement, null)
  assert.equal(inputs.at(-1)?.action, "stop")
  const stopped = inputs.length
  controls.fire(false)
  controls.fire(true)
  controls.walk("run", true)
  for (const k of [" ", "f", "w", "b", "g"]) key(k)
  frame(100)
  key("e")
  assert.equal(overlay(), null)
  frame(200)
  assert.equal(inputs.length, stopped)
  key("r")
  key("d", "down")
  assert.equal(inputs.at(-1)?.x, 1)
  key("e")
  assert.equal(inputs.at(-1)?.action, "stop")
  assert.equal(overlay(), "runes")
  key("Escape")
  controls.writeChat()
  key("e")
  assert.equal(overlay(), null)
  controls.finishChat()
  player.ride = "eye"
  key("g")
  assert.equal(inputs.at(-1)?.action, "use")
})

test("right-click dashes once without attacking, including while left is held", (t) => {
  const { controls, canvas, player, inputs, zooms, key } = game(t)
  const right = () => {
    canvas.dispatchEvent(Object.assign(new Event("mousedown"), { button: 2 }))
    window.dispatchEvent(Object.assign(new Event("mouseup"), { button: 2 }))
  }
  right()
  assert.equal(inputs.length, 0)
  player.mini = "brute"
  right()
  assert.deepEqual(inputs, [{ action: "dash", life: 1, yaw: 0, pitch: 0, eye: undefined }])
  player.dashMs = 1500
  right()
  assert.equal(inputs.length, 1)
  player.dashMs = 0
  controls.fire(true)
  right()
  controls.fire(false)
  assert.deepEqual(inputs.map((e) => e.action), ["dash", "down", "dash", "up"])
  assert.deepEqual(zooms, [])
  key("e")
  right()
  controls.dash()
  assert.equal(inputs.at(-1)?.action, "stop")
  assert.equal(inputs.filter((e) => e.action === "dash").length, 2)
})

test("right-click toggles the sniper independently of fire, and Shift + right-click dashes with both runes", (t) => {
  const { controls, player, key, canvas, inputs, zooms, frame } = game(t)
  const right = (shiftKey = false) => {
    canvas.dispatchEvent(Object.assign(new Event("mousedown"), { button: 2, shiftKey }))
    window.dispatchEvent(Object.assign(new Event("mouseup"), { button: 2 }))
  }
  player.mini = player.superRune = "sharpshooter"
  player.extra = "brute"
  controls.openWheel()
  controls.closeWheel(3)
  const equipped = inputs.length
  right()
  assert.equal(inputs.length, equipped)
  assert.deepEqual(zooms, [2])
  controls.fire(true)
  for (const deltaY of [-100, -100, -100, -100, 100])
    window.dispatchEvent(Object.assign(new Event("wheel"), { deltaY }))
  assert.deepEqual(zooms, [2, 4, 8, 16, 8])
  controls.fire(false)
  assert.equal(zooms.at(-1), 8)
  assert.deepEqual(inputs.slice(equipped).map((e) => e.action), ["down", "up"])
  assert.deepEqual(inputs.at(-2)?.eye, { x: 1, y: 2, z: 3 })
  assert.equal(inputs.at(-1)?.action, "up")
  assert.deepEqual(inputs.at(-1)?.eye, { x: 1, y: 2, z: 3 })
  right()
  assert.equal(zooms.at(-1), 0)
  right(true)
  assert.equal(inputs.at(-1)?.action, "dash")
  assert.equal(zooms.at(-1), 0)
  controls.fire(true)
  assert.equal(zooms.at(-1), 0)
  right()
  assert.equal(zooms.at(-1), 8)
  key("e")
  assert.equal(zooms.at(-1), 0)
  controls.fire(false)
  assert.equal(inputs.at(-1)?.action, "stop")
  key("e")
  player.mini = player.superRune = "jester"
  controls.fire(true)
  assert.equal(zooms.at(-1), 0)
  player.buff = "sharpshooter"
  frame(100)
  assert.equal(zooms.at(-1), 0)
  right()
  assert.equal(zooms.at(-1), 8)
  controls.fire(false)
  player.buff = ""
  frame(150)
  assert.equal(zooms.at(-1), 0)
  player.buff = "sharpshooter"
  controls.toggleSniper()
  assert.equal(zooms.at(-1), 8)
  controls.reset("stun")
  assert.equal(zooms.at(-1), 0)
})

test("each sniper pinch measures its own starting distance, independently of firing", (t) => {
  const { controls, player, canvas, zooms } = game(t)
  const touch = (type: string, pointerId: number, clientX: number) => {
    canvas.dispatchEvent(Object.assign(new Event(type), { pointerType: "touch", pointerId, clientX, clientY: 0 }))
  }
  player.mini = player.superRune = "sharpshooter"
  controls.openWheel()
  controls.closeWheel(3)
  controls.toggleSniper()
  touch("pointerdown", 1, 0)
  touch("pointerdown", 2, 100)
  touch("pointermove", 2, 140)
  touch("lostpointercapture", 2, 140)
  touch("pointerdown", 3, 200)
  touch("pointermove", 3, 202)
  assert.deepEqual(zooms, [2, 4])
  touch("pointermove", 3, 250)
  assert.deepEqual(zooms, [2, 4, 8])
  controls.setMagnification(16)
  controls.fire(true)
  controls.fire(false)
  controls.toggleSniper()
  controls.setMagnification(4)
  assert.deepEqual(zooms, [2, 4, 8, 16, 0])
  controls.toggleSniper()
  assert.equal(zooms.at(-1), 16)
})

test("Wild Card can shorten an in-progress wand channel without releasing the trigger", (t) => {
  const { controls, player, drawing, inputs, frame } = game(t)
  player.mini = player.superRune = "jester"
  controls.openWheel()
  controls.closeWheel(4)
  controls.fire(true)
  const started = performance.now()
  frame(started + 400)
  assert.ok(drawing())
  player.buff = "arcane"
  frame(started + 500)
  assert.equal(drawing(), false)
  assert.equal(inputs.at(-1)?.action, "move")
  assert.ok(inputs.at(-1)?.trigger)
  controls.fire(false)
  assert.equal(inputs.at(-1)?.action, "up")
})

test("focus loss or a full menu stops movement that was live through the wheel", (t) => {
  const { key, controls, frame, inputs, overlay } = game(t)
  for (const close of [() => window.dispatchEvent(new Event("blur")), () => controls.menu(true)]) {
    key("w", "down")
    controls.walk("d", true)
    key("r")
    assert.equal(overlay(), "weapons")
    assert.equal(inputs.at(-1)?.x, 1)
    assert.equal(inputs.at(-1)?.z, 1)
    close()
    assert.notEqual(overlay(), "weapons")
    assert.equal(inputs.at(-1)?.action, "stop")
    const stopped = inputs.length
    controls.menu(false)
    frame(stopped * 50)
    assert.equal(inputs.length, stopped)
  }
})

test("movement samples continue through a held R flick without leaking an attack", (t) => {
  const { key, controls, inputs, frame, lock } = game(t)
  lock()
  key("w", "down")
  controls.fire(true)
  key("r", "down")
  const start = inputs.length
  for (let i = 0; i < 40; i++) frame(i * 50)
  const samples = inputs.slice(start)
  assert.equal(samples.length, 40)
  assert.ok(samples.every((p) => p.action === "move" && p.z === 1 && p.trigger === 0))
  key("w", "up")
  assert.equal(inputs.at(-1)?.z, 0)
  document.dispatchEvent(Object.assign(new Event("mousemove"), { movementX: -70, movementY: 14 }))
  key("r", "up")
  assert.equal(inputs.at(-1)?.weapon, 5)
  assert.equal(inputs.filter((p) => p.action === "down").length, 1)
  assert.ok(!inputs.some((p) => p.action === "up"))
})

test("B recalls on foot, brakes in cars and respects menus, chat, stun and the new input version", (t) => {
  const { key, controls, player, state, inputs } = game(t)
  key("b")
  assert.deepEqual(inputs, [{ action: "recall", life: 1 }])
  player.recallMs = 450
  key("b")
  player.recallMs = 0
  player.car = "red"
  state.cars.set("red", Object.assign(new Car(), { driver: "me" }))
  key("b")
  assert.equal(inputs.at(-2)?.brake, true)
  assert.equal(inputs.at(-1)?.brake, false)
  player.car = ""
  controls.writeChat()
  key("b")
  controls.finishChat()
  key("r")
  key("b")
  key("Escape")
  player.stunned = true
  key("b")
  assert.equal(inputs.filter((p) => p.action === "recall").length, 1)
  player.stunned = false
  player.teleports++
  controls.recall()
  assert.deepEqual(inputs.at(-1), { action: "recall", life: 2 })
})

test("holding Dive on touch uses the same low stance as Z and releases while swimming", (t) => {
  const { controls, frame, inputs, key } = game(t)
  controls.walk("w", true)
  controls.walk("dive", true)
  frame(100)
  assert.equal(inputs.at(-1)?.stance, "crawl")
  assert.equal(inputs.at(-1)?.z, 1)
  controls.walk("dive", false)
  assert.equal(inputs.at(-1)?.stance, "stand")
  key("z")
  assert.equal(inputs.at(-1)?.stance, "crawl")
  key("z")
  assert.equal(inputs.at(-1)?.stance, "stand")
})

test("a diver can hold depth, sprint and surface without requesting a jump", (t) => {
  const { key, player, inputs } = game(t)
  key("z")
  player.dive = 3
  key("c")
  assert.equal(inputs.at(-1)?.stance, "crouch")
  key("w", "down")
  key("shift", "down")
  assert.equal(inputs.at(-1)?.sprint, true)
  assert.equal(inputs.at(-1)?.stance, "crouch")
  key(" ")
  assert.equal(inputs.at(-1)?.action, "move")
  assert.equal(inputs.at(-1)?.stance, "stand")
  assert.equal(inputs.at(-1)?.sprint, true)
  assert.ok(!inputs.some((p) => p.action === "jump"))
})

test("touch sprint, jump, walk and a long spin preserve the original trigger", (t) => {
  const { controls, frame, inputs } = game(t)
  controls.openWheel()
  controls.closeWheel(5)
  controls.walk("run", true)
  controls.jump()
  assert.equal(inputs.at(-1)?.action, "jump")
  assert.equal(inputs.at(-2)?.sprint, true)
  assert.equal(inputs.at(-2)?.z, 1)
  controls.fire(true)
  const press = inputs.at(-1)!
  assert.equal(press.action, "down")
  assert.equal(press.weapon, 5)
  assert.ok(press.trigger)
  for (let i = 0; i < 200; i++) {
    if (i === 72) {
      controls.walk("w", true)
      controls.walk("run", false)
    }
    frame(50 * i)
    assert.equal(inputs.at(-1)?.trigger, press.trigger)
    assert.equal(inputs.at(-1)?.sprint, i < 72)
  }
  controls.fire(false)
  assert.equal(inputs.at(-1)?.action, "up")
  assert.equal(inputs.at(-1)?.trigger, press.trigger)
  frame(10050)
  assert.equal(inputs.at(-1)?.trigger, 0)
})

test("opening the wheel, chat, stun and respawn cancel a held bomb without releasing it", (t) => {
  const { key, controls, inputs, player, drawing, overlay } = game(t)
  controls.openWheel()
  controls.closeWheel(6)
  player.weapon = 6
  controls.fire(true)
  assert.ok(drawing())
  assert.ok(inputs.at(-1)?.eye)
  key("r")
  assert.equal(drawing(), false)
  controls.fire(false)
  key("Escape")
  controls.fire(true)
  controls.writeChat()
  key("r")
  assert.equal(overlay(), null)
  controls.finishChat()
  controls.fire(true)
  player.stunned = true
  controls.reset("stun")
  const stopped = inputs.length
  controls.fire(false)
  controls.fire(true)
  controls.jump()
  controls.walk("w", true)
  key("r")
  assert.equal(inputs.length, stopped)
  assert.equal(drawing(), false)
  player.stunned = false
  controls.fire(true)
  const old = inputs.at(-1)!
  player.deaths++
  player.weapon = 0
  controls.reset()
  controls.fire(false)
  assert.ok(!inputs.some((p) => p.action === "up"))
  controls.fire(true)
  assert.equal(inputs.at(-1)?.weapon, 0)
  assert.equal(inputs.at(-1)?.life, old.life + 1)
  assert.notEqual(inputs.at(-1)?.trigger, old.trigger)
})

test("stun resumes held directions and sprint but cancels V, attack and grenade wind-up", (t) => {
  const { key, controls, frame, inputs, player, drawing } = game(t)
  controls.openWheel()
  controls.closeWheel(6)
  player.weapon = 6
  key("W", "down")
  key("Shift", "down")
  controls.fire(true)
  controls.fire(false)
  // Another press may have arrived before the first throw was acknowledged.
  controls.fire(true)
  assert.ok(controls.windUpBomb())
  assert.equal(drawing(), false)
  controls.fire(true)
  assert.equal(drawing(), false)
  key("v", "down")
  player.stunned = true
  controls.reset("stun")
  assert.deepEqual(
    inputs.filter((p) => p.action === "summon").map((p) => p.phase),
    ["start", "cancel"],
  )
  const stopped = inputs.length
  key("v", "up")
  controls.fire(true)
  frame(0)
  frame(950)
  assert.equal(inputs.length, stopped)
  player.stunned = false
  frame(1000)
  const move = inputs.at(-1)!
  assert.equal(move.action, "move")
  assert.equal(move.sprint, true)
  assert.equal(move.z, 1)
  assert.equal(move.trigger, 0)
  controls.fire(true)
  assert.equal(drawing(), true)
  player.stunned = true
  controls.reset("stun")
  key("W", "up")
  key("Shift", "up")
  controls.walk("run", true)
  player.stunned = false
  frame(2050)
  assert.equal(inputs.at(-1)?.sprint, true)
  assert.equal(inputs.at(-1)?.z, 1)
  assert.equal(inputs.at(-1)?.trigger, 0)
  assert.equal(drawing(), false)
  controls.walk("run", false)
  assert.equal(inputs.at(-1)?.z, 0)
})

test("release during stun, chat, blur and respawn never resume stale movement", (t) => {
  const { key, controls, frame, inputs, player } = game(t)
  for (const cancel of [
    () => key("w", "up"),
    () => {
      controls.writeChat()
      controls.finishChat()
    },
    () => window.dispatchEvent(new Event("blur")),
    () => {
      player.deaths++
      controls.reset("respawn")
    },
  ]) {
    key("w", "down")
    player.stunned = true
    controls.reset("stun")
    cancel()
    player.stunned = false
    const stopped = inputs.length
    frame(stopped * 50)
    assert.equal(inputs.length, stopped)
  }
})

test("held controls wait for the first room snapshot and sample once per frame after a stall", (t) => {
  let frame: FrameRequestCallback | undefined
  const globals = {
    window: Object.assign(new EventTarget(), { clearTimeout }),
    document: Object.assign(new EventTarget(), { hasFocus: () => false }),
    requestAnimationFrame(fn: FrameRequestCallback) {
      frame = fn
      return 1
    },
    cancelAnimationFrame() {
      frame = undefined
    },
  }
  // Node runs this file in an isolated process. Model only the events and
  // frame clock used between a successful join and the first state patch.
  Object.assign(globalThis, globals)
  t.after(() => {
    for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key)
  })
  const sent: { action: string; life: number; z: number }[] = []
  const room = {
    sessionId: "me",
    state: {} as WorldState,
    send(_type: string, data: (typeof sent)[number]) {
      sent.push(data)
    },
  }
  const world = {
    direction: (x: number, z: number) => ({ x, z }),
    view: () => ({ yaw: 0, pitch: 0 }),
    scoped: () => false,
  }
  const noop = () => {}
  const controls = bindGame(
    new EventTarget() as HTMLCanvasElement,
    room as unknown as Parameters<typeof bindGame>[1],
    world as Parameters<typeof bindGame>[2],
    noop,
    noop,
    noop,
    noop,
  )
  frame!(0)
  controls.walk("w", true)
  frame!(60)
  room.state = new WorldState()
  frame!(120)
  assert.equal(sent.length, 0)
  room.state.players.set("me", Object.assign(new Player(), { deaths: 2 }))
  for (const time of [150, 166, 183, 890, 1280]) frame!(time)
  controls.walk("w", false)
  frame!(1350)
  assert.deepEqual(
    sent.map(({ action, life, z }) => [action, life, z]),
    [
      ["move", 2, 1],
      ["move", 2, 1],
      ["move", 2, 1],
      ["move", 2, 0],
    ],
  )
  controls.dispose()
  assert.equal(frame, undefined)
})

test("boarding reconciles a rejected quick equip before the next wheel or shot", (t) => {
  const { player, controls, inputs, wheel } = game(t)
  player.weapon = 1
  for (const seat of [{ car: "red" }, { ride: "eye" }, { ridingLift: true }]) {
    controls.openWheel()
    controls.closeWheel(3)
    // Rapid follow-up input uses the new slot while the server reply is in flight.
    controls.fire(true)
    assert.equal(inputs.at(-1)?.weapon, 3)
    controls.fire(false)
    // The server processed boarding before equip and still has the bow.
    Object.assign(player, seat)
    const count = inputs.length
    controls.syncWeapon()
    assert.equal(inputs.length, count)
    player.car = player.ride = ""
    player.ridingLift = false
    controls.openWheel()
    assert.equal(wheel().equipped, 1)
    controls.closeWheel()
    controls.fire(true)
    assert.equal(inputs.at(-1)?.weapon, 1)
    controls.fire(false)
  }
})

test("inventory shortcuts stop movement once and separate browsing from the live wheel", (t) => {
  const { key, controls, overlay, inputs, player, frame } = game(t)
  key("w", "down")
  key("I")
  assert.equal(overlay(), "inventory")
  assert.equal(inputs.at(-1)?.action, "stop")
  const stopped = inputs.length
  key("k")
  assert.equal(overlay(), "characters")
  key("e")
  assert.equal(overlay(), "runes")
  key("m")
  assert.equal(overlay(), "map")
  key("r")
  assert.equal(overlay(), "armory")
  key("w")
  frame(100)
  assert.equal(inputs.length, stopped)
  player.climbing = true
  controls.equipFromInventory(3)
  assert.equal(overlay(), "armory")
  assert.equal(inputs.length, stopped)
  player.climbing = false
  controls.equipFromInventory(3)
  assert.equal(overlay(), null)
  assert.deepEqual(inputs.at(-1), { action: "equip", weapon: 3, life: 1 })
  key("r")
  assert.equal(overlay(), "weapons")
  key("i")
  assert.equal(overlay(), "inventory")
  key("i")
  assert.equal(overlay(), null)
  controls.writeChat()
  for (const k of ["i", "k", "e", "m", "r"]) key(k)
  assert.equal(overlay(), null)
})
