import assert from "node:assert/strict"
import { test } from "node:test"
import { bindGame } from "../client/src/input/bindings.js"
import { Player, WorldState } from "../server/state.js"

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
