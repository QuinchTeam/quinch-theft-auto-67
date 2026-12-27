import type { WorldConnection } from "./App.js"
import type { mountScene } from "./scene.js"
import type { Stance, Weapon } from "../../shared/actions.js"
import { boardingCar } from "../../shared/driving.js"
import { nearFire } from "../../shared/world.js"
import { prompt } from "./interaction.js"

export type GameOverlay = "menu" | "map" | "characters"

export function bindGame(
  canvas: HTMLCanvasElement,
  room: WorldConnection,
  world: ReturnType<typeof mountScene>,
  onMenu: (overlay: GameOverlay | null) => void,
  showDraw: (active: boolean) => void,
  showScope: (active: boolean) => void,
) {
  const events = new AbortController()
  const { signal } = events
  const keys = new Set<string>()
  let stance: Stance = "stand"
  let weapon: Weapon = 0
  let held = false
  let paused: GameOverlay | null = null
  let active = false
  let hadLock = false
  let capturing = false
  const touches = new Map<number, PointerEvent>()
  function onDraw(active: boolean) {
    world.draw(active)
    showDraw(active)
  }
  function span() {
    const [a, b] = touches.values()
    return a && b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0
  }
  const send = (action: string, data = {}) => room.send("input", { action, ...data })
  const local = () => room.state.players.get(room.sessionId)
  function seated() {
    const me = local()
    return !!(me?.car || me?.ridingLift)
  }
  function scope(active: boolean, parade = false) {
    world.scope(active, parade)
    showScope(active)
  }
  function use() {
    const p = local()
    if (paused || !p || seated()) return
    if (world.scoped()) return scope(false)
    const target = prompt(p, room.state)
    if (target?.key === "window") return world.switchFeed()
    if (target?.key === "parade") {
      clear()
      scope(true, true)
      if (room.state.paradeTime) return
    }
    if (target?.key === "lens") {
      clear()
      return scope(true)
    }
    if (target?.key === "lift") {
      held = false
      onDraw(false)
      stance = "stand"
    }
    if (target) send("use")
    else if (nearFire(p)) room.send("fire")
  }
  function attack(action: "down" | "up") {
    // Movement determines attack heading. The camera supplies vertical aim.
    send(action, { weapon, pitch: world.view().pitch })
  }
  const axis = (letter: string, arrow: string) => Number(keys.has(letter) || keys.has(arrow))
  function axes() {
    const reverse = axis("s", "arrowdown")
    return {
      x: axis("d", "arrowright") - axis("a", "arrowleft"),
      z: local()?.car && reverse ? -1 : axis("w", "arrowup") - reverse,
    }
  }
  function climb() {
    const me = local()
    if (paused || !me || me.ridingLift || world.scoped()) return
    held = false
    onDraw(false)
    stance = "stand"
    if (me.car || boardingCar(room.state.cars.values(), me)) return send("ride")
    send("climb", { ...world.view(), wall: axes() })
  }
  function jump() {
    if (paused || seated() || world.scoped() || local()?.climbing) return
    move(true)
    send("jump")
  }

  function move(force = false) {
    if (paused || local()?.ridingLift) return
    const wall = axes()
    const { x, z } = wall
    const brake = keys.has("b")
    const moving = !!(x || z || held || brake)
    if (world.scoped() && moving) scope(false)
    if (force || moving || active)
      send("move", {
        ...world.direction(x, z),
        ...world.view(),
        wall,
        brake,
        sprint: keys.has("shift"),
        stance,
      })
    active = moving
  }
  function clear() {
    if (world.scoped()) scope(false)
    keys.clear()
    held = false
    touches.clear()
    active = false
    onDraw(false)
    send("stop")
  }
  async function capture() {
    if (paused || capturing || document.pointerLockElement || !matchMedia("(pointer:fine)").matches) return
    capturing = true
    try {
      await canvas.requestPointerLock?.()
    } catch {
      /* Free movement still works if the entry gesture expired. */
    } finally {
      capturing = false
    }
  }
  function menu(open: boolean, page: GameOverlay = "menu") {
    if (open && paused) {
      // Releasing pointer lock also requests the menu. Preserve a map that is already open.
      if (page !== "menu" && paused !== page) {
        paused = page
        onMenu(paused)
      }
      return
    }
    if (!open && !paused) return
    paused = open ? page : null
    onMenu(paused)
    world.pause(open)
    if (open) {
      clear()
      if (document.pointerLockElement === canvas) document.exitPointerLock()
    } else {
      canvas.focus({ preventScroll: true })
      void capture()
    }
  }
  document.addEventListener(
    "pointerlockchange",
    () => {
      if (document.pointerLockElement === canvas) {
        if (paused) document.exitPointerLock()
        else hadLock = true
      } else if (hadLock) {
        hadLock = false
        menu(true)
      }
    },
    { signal },
  )
  window.addEventListener(
    "keydown",
    (event) => {
      const key = event.key.toLowerCase()
      if (key === "escape" && !event.repeat) {
        event.preventDefault()
        menu(!paused)
        return
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if ((key === "m" || key === "k") && !event.repeat) {
        event.preventDefault()
        const page = key === "m" ? "map" : "characters"
        menu(paused !== page, page)
        return
      }
      if (paused) return
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright", "tab"].includes(key))
        event.preventDefault()
      if (event.repeat) return
      keys.add(key)
      if (key === "e") use()
      if (key === "f") climb()
      if (key === "shift" || movementKey(key)) move(true)
      if (seated() || world.scoped()) return
      if (key === " ") jump()
      if ((key === "c" || key === "z") && !room.state.players.get(room.sessionId)?.climbing) {
        const next = key === "c" ? "crouch" : "crawl"
        stance = stance === next ? "stand" : next
        move(true)
      }
      const bow = key === "1" || event.code === "Digit1"
      const sword = key === "2" || event.code === "Digit2"
      if (bow || sword || event.code === "Backquote" || key === "`") {
        event.preventDefault()
        if (bow && weapon !== 1) world.readyBow()
        weapon = bow ? 1 : sword ? 2 : 0
        held = false
        onDraw(false)
        send("equip", { weapon })
      }
    },
    { signal },
  )
  window.addEventListener(
    "keyup",
    (event) => {
      const key = event.key.toLowerCase()
      if (keys.delete(key) && (key === "shift" || movementKey(key))) move(true)
    },
    { signal },
  )
  canvas.addEventListener("contextmenu", (e) => e.preventDefault(), { signal })
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (paused) return
      if (event.pointerType === "touch") {
        touches.set(event.pointerId, event)
        canvas.setPointerCapture(event.pointerId)
      }
    },
    { signal },
  )
  // Mouse events retain individual button releases even when several buttons
  // are down, including during pointer lock. Weapon zero is a valid attack.
  canvas.addEventListener(
    "mousedown",
    (event) => {
      if (
        paused ||
        event.button !== 0 ||
        seated() ||
        world.scoped() ||
        held ||
        touches.size ||
        room.state.players.get(room.sessionId)?.climbing
      )
        return
      event.preventDefault()
      void capture()
      held = true
      if (weapon === 1) onDraw(true)
      attack("down")
    },
    { signal },
  )
  window.addEventListener(
    "mouseup",
    (event) => {
      if (paused || event.button !== 0 || !held) return
      held = false
      attack("up")
      onDraw(false)
    },
    { signal, capture: true },
  )
  canvas.addEventListener("lostpointercapture", (e) => touches.delete(e.pointerId), { signal })
  canvas.addEventListener(
    "pointermove",
    (e) => {
      const previous = touches.get(e.pointerId)
      if (paused || !previous) return
      const oldSpan = span()
      touches.set(e.pointerId, e)
      if (touches.size === 1) world.look(e.clientX - previous.clientX, e.clientY - previous.clientY)
      else if (oldSpan && span()) world.zoom(oldSpan / span())
    },
    { signal },
  )
  document.addEventListener(
    "mousemove",
    (event) => {
      if (!paused && !touches.size) world.look(event.movementX, event.movementY)
    },
    { signal },
  )
  window.addEventListener(
    "blur",
    () => {
      if (!paused) clear()
    },
    { signal },
  )
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) menu(true)
    },
    { signal },
  )
  const interval = window.setInterval(() => move(), 50)
  if (document.hasFocus()) void capture()
  return {
    menu,
    use,
    climb,
    jump,
    walk(key: string, down: boolean) {
      if (down && !paused) keys.add(key)
      else keys.delete(key)
      move(true)
    },
    dispose() {
      events.abort()
      clearInterval(interval)
      if (document.pointerLockElement === canvas) document.exitPointerLock()
    },
  }
}

function movementKey(key: string) {
  return ["w", "a", "s", "d", "b", "arrowup", "arrowleft", "arrowdown", "arrowright"].includes(key)
}
