import type { WorldConnection } from "../network/room.js"
import type { mountScene } from "../scene.js"
import { CHANNEL_MS, ranged, type Stance, type Weapon } from "../../../shared/actions.js"
import { boardingCar } from "../../../shared/driving.js"
import type { SummonSignal } from "../../../shared/battle.js"
import { nearFire } from "../../../shared/world.js"
import { prompt } from "./interaction.js"

export type GameOverlay = "menu" | "map" | "characters" | "scores"
export type ChatMode = "scroll" | "write" | null

export function bindGame(
  canvas: HTMLCanvasElement,
  room: WorldConnection,
  world: ReturnType<typeof mountScene>,
  onMenu: (overlay: GameOverlay | null) => void,
  showDraw: (active: boolean) => void,
  showScope: (active: boolean) => void,
  showChat: (mode: ChatMode) => void,
) {
  const events = new AbortController()
  const { signal } = events
  const keys = new Set<string>()
  let stance: Stance = "stand"
  let weapon: Weapon = 0
  let held = false
  let trigger = 0
  let channel: number | undefined
  let summoning: number | undefined
  let paused: GameOverlay | null = null
  let chat: ChatMode = null
  let alt = false
  let active = false
  let hadLock = false
  let capturing = false
  let firstMotion = false
  const touches = new Map<number, PointerEvent>()
  // The server already measures movement. Report local interactions such as
  // looking around, typing or reading the map only on real input edges.
  let lastActivity = -Infinity
  function activity() {
    const now = performance.now()
    if (now - lastActivity < 5000 || document.hidden) return
    lastActivity = now
    room.send("activity")
  }
  window.addEventListener("pointerdown", activity, { signal, capture: true })
  window.addEventListener("wheel", activity, { signal, capture: true, passive: true })
  function onDraw(active: boolean) {
    window.clearTimeout(channel)
    world.draw(active)
    showDraw(active)
    // One sustained press casts a single beam. Keep the trigger latched
    // until the matching release, even after the charge ring disappears.
    if (active && weapon === 4) channel = window.setTimeout(() => onDraw(false), CHANNEL_MS)
  }
  function span() {
    const [a, b] = touches.values()
    return a && b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0
  }
  // Colyseus can finish joining before it delivers the first player list.
  const local = () => room.state?.players?.get(room.sessionId)
  // A packet in transit during a defeat belongs to the old life. Include
  // the last server death count so it cannot move or fire from the new one.
  function send(action: string, data = {}) {
    const me = local()
    if (me) room.send("input", { action, ...data, life: me.deaths })
  }
  function seated() {
    const me = local()
    return !!(me?.car || me?.ride || me?.ridingLift)
  }
  function scope(active: boolean, parade = false) {
    world.scope(active, parade)
    showScope(active)
  }
  function use() {
    const p = local()
    if (paused || chat || !p) return
    if (p.ride) return send("use")
    if (seated()) return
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
    if (target) {
      held = false
      onDraw(false)
      if (target.key === "lift" || target.key === "ride") {
        summon("cancel")
        stance = "stand"
      }
      send("use")
    } else if (nearFire(p)) room.send("fire")
  }
  function attack(action: "down" | "up") {
    if (action === "down") trigger++
    send(action, { weapon, trigger, ...world.view(ranged(weapon)) })
  }
  function canAct() {
    const me = local()
    return !!me && !paused && !chat && !seated() && !world.scoped() && !me.climbing
  }
  function fire(down: boolean) {
    if (down === held || (down && !canAct())) return
    held = down
    if (down) {
      if (weapon === 1 || weapon === 4) onDraw(true)
      attack("down")
    } else {
      attack("up")
      onDraw(false)
    }
  }
  function equip(next: Weapon) {
    if (paused || chat || seated() || world.scoped()) return
    weapon = next
    held = false
    onDraw(false)
    send("equip", { weapon })
  }
  function summon(phase: Exclude<SummonSignal, "held">) {
    if (phase === "start" ? !canAct() : summoning === undefined) return
    send("summon", { phase })
    window.clearInterval(summoning)
    summoning = phase === "start" ? window.setInterval(() => send("summon", { phase: "held" }), 250) : undefined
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
    if (paused || chat || !me || me.ride || me.ridingLift || world.scoped()) return
    held = false
    onDraw(false)
    stance = "stand"
    if (me.car || boardingCar(room.state.cars.values(), me)) {
      summon("cancel")
      return send("ride")
    }
    send("climb", { ...world.view(), wall: axes() })
  }
  function jump() {
    if (paused || chat || seated() || world.scoped() || local()?.climbing) return
    move(true)
    send("jump")
  }

  function move(force = false) {
    const me = local()
    if (paused || chat || !me || me.ride || me.ridingLift) return
    if (me.car && room.state.cars.get(me.car)?.driver !== room.sessionId) {
      active = false
      return
    }
    const wall = axes()
    const { x, z } = wall
    const brake = keys.has("b")
    const moving = !!(x || z || held || brake)
    if (world.scoped() && moving) scope(false)
    if (force || moving || active)
      send("move", {
        ...world.direction(x, z),
        ...world.view(held && ranged(weapon)),
        weapon,
        trigger: held ? trigger : 0,
        wall,
        brake,
        sprint: keys.has("shift"),
        stance,
      })
    active = moving
  }
  function clear() {
    summon("cancel")
    if (world.scoped()) scope(false)
    keys.clear()
    held = false
    touches.clear()
    active = false
    onDraw(false)
    send("stop")
  }
  async function capture() {
    if (paused || chat || capturing || document.pointerLockElement || !matchMedia("(pointer:fine)").matches)
      return
    capturing = true
    firstMotion = true
    try {
      await canvas.requestPointerLock?.()
    } catch {
      /* Free movement still works if the entry gesture expired. */
    } finally {
      capturing = false
    }
  }
  function openChat(next: ChatMode) {
    if (paused || chat === next) return
    const wasOpen = !!chat
    chat = next
    showChat(next)
    if (wasOpen === !!next) return
    world.pause(next ? "chat" : null)
    if (next) {
      clear()
      // Releasing the pointer for chat must not request the pause menu.
      hadLock = false
      if (document.pointerLockElement === canvas) document.exitPointerLock()
    } else {
      canvas.focus({ preventScroll: true })
      if (document.hasFocus()) void capture()
    }
  }
  function finishChat() {
    openChat(alt ? "scroll" : null)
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
    world.pause(open ? "overlay" : null)
    if (open) {
      alt = false
      chat = null
      showChat(null)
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
        if (paused || chat) document.exitPointerLock()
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
      if (!event.repeat) activity()
      if (event.isComposing) return
      if (!paused && key === "alt" && !event.ctrlKey) {
        event.preventDefault()
        alt = true
        if (!chat) openChat("scroll")
        return
      }
      if (chat === "write") {
        if (key === "enter" && event.repeat) event.preventDefault()
        if (key === "escape") {
          event.preventDefault()
          finishChat()
        }
        return
      }
      if (!paused && key === "enter" && !event.ctrlKey && !event.metaKey) {
        event.preventDefault()
        if (!event.repeat) openChat("write")
        return
      }
      if (chat) return
      if (key === "escape" && !event.repeat) {
        event.preventDefault()
        menu(!paused)
        return
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (key === "tab" && paused && paused !== "scores") return
      if (key === "tab") event.preventDefault()
      if ((key === "m" || key === "k" || key === "tab") && !event.repeat) {
        event.preventDefault()
        const page = key === "m" ? "map" : key === "tab" ? "scores" : "characters"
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
      if (key === "v" && !local()?.climbing) summon("start")
      if (key === " ") jump()
      if ((key === "c" || key === "z") && !local()?.climbing) {
        const next = key === "c" ? "crouch" : "crawl"
        stance = stance === next ? "stand" : next
        move(true)
      }
      const digit = event.code.match(/^Digit([1-4])$/)?.[1] ?? key
      if (/^[1-4]$/.test(digit) || event.code === "Backquote" || key === "`") {
        event.preventDefault()
        equip((Number(digit) || 0) as Weapon)
      }
    },
    { signal },
  )
  window.addEventListener(
    "keyup",
    (event) => {
      const key = event.key.toLowerCase()
      if (key === "v") summon("release")
      if (key === "alt" && alt) {
        event.preventDefault()
        alt = false
        if (chat === "scroll") openChat(null)
      }
      if (keys.delete(key) && (key === "shift" || movementKey(key))) move(true)
    },
    { signal },
  )
  canvas.addEventListener("contextmenu", (e) => e.preventDefault(), { signal })
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (paused) return
      if (chat) {
        event.preventDefault()
        finishChat()
        return
      }
      if (event.pointerType === "touch") {
        event.preventDefault()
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
      if (event.button !== 0 || held || touches.size || !canAct()) return
      event.preventDefault()
      void capture()
      fire(true)
    },
    { signal },
  )
  window.addEventListener(
    "mouseup",
    (event) => {
      if (event.button === 0) fire(false)
    },
    { signal, capture: true },
  )
  canvas.addEventListener("lostpointercapture", (e) => touches.delete(e.pointerId), { signal })
  canvas.addEventListener(
    "pointermove",
    (e) => {
      const previous = touches.get(e.pointerId)
      if (paused || chat || !previous) return
      activity()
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
      if (!event.movementX && !event.movementY) return
      // Chromium can report a warp to the origin on either side of
      // pointerlockchange. Discard that single delta when recapturing.
      if (firstMotion) {
        firstMotion = false
        const origin = !document.pointerLockElement && event.clientX === 0 && event.clientY === 0
        if (origin || (event.movementX === -event.clientX && event.movementY === -event.clientY)) return
      }
      activity()
      if (!paused && !chat && !touches.size) world.look(event.movementX, event.movementY)
    },
    { signal },
  )
  window.addEventListener(
    "blur",
    () => {
      alt = false
      if (chat === "scroll") openChat(null)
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
  // A busy renderer can run several frames before servicing a timer. Send
  // the latest held controls once per 50 ms slot, never a backlog of moves.
  let lastSlot = -1
  function sampleControls(time: number) {
    const slot = Math.floor(time / 50)
    if (slot !== lastSlot) {
      lastSlot = slot
      move()
    }
    frame = requestAnimationFrame(sampleControls)
  }
  let frame = requestAnimationFrame(sampleControls)
  if (document.hasFocus()) void capture()
  return {
    menu,
    fire,
    summon,
    cycleWeapon: () => equip(((weapon + 1) % 5) as Weapon),
    reset() {
      clear()
      stance = "stand"
      weapon = (local()?.weapon ?? 0) as Weapon
    },
    writeChat: () => openChat("write"),
    finishChat,
    use,
    climb,
    jump,
    walk(key: string, down: boolean) {
      if (down && !paused && !chat) keys.add(key)
      else keys.delete(key)
      move(true)
    },
    dispose() {
      events.abort()
      summon("cancel")
      window.clearTimeout(channel)
      cancelAnimationFrame(frame)
      if (document.pointerLockElement === canvas) document.exitPointerLock()
    },
  }
}

function movementKey(key: string) {
  return ["w", "a", "s", "d", "b", "arrowup", "arrowleft", "arrowdown", "arrowright"].includes(key)
}
