import type { WorldConnection } from "../network/room.js"
import type { WorldScene } from "../scene.js"
import { BOMB_THROW_MS, ranged, type Stance, type Weapon } from "../../../shared/actions.js"
import { activeSuper, channelMs, hasMini } from "../../../shared/runes.js"
import { boardingCar, isBoat } from "../../../shared/driving.js"
import type { EconomyAction } from "../../../shared/economy.js"
import { controlVersion, type SummonSignal } from "../../../shared/battle.js"
import { nearFire } from "../../../shared/world.js"
import { prompt } from "./interaction.js"
import { WheelGesture, type WheelState } from "./weapon-wheel.js"

// The live wheel keeps WASD active. Selecting the wheel inside inventory stays paused.
export const inventoryKeys = { inventory: "i", characters: "k", runes: "e", armory: "r", map: "m" } as const
export type InventoryTab = keyof typeof inventoryKeys
export type GameOverlay = "menu" | "scores" | "weapons" | "station" | InventoryTab
const shortcuts = new Map<string, InventoryTab>(
  (Object.keys(inventoryKeys) as InventoryTab[]).map((tab) => [inventoryKeys[tab], tab]),
)
export type ChatMode = "scroll" | "write" | null

export function bindGame(
  canvas: HTMLCanvasElement,
  room: WorldConnection,
  world: WorldScene,
  onMenu: (overlay: GameOverlay | null) => void,
  showDraw: (active: boolean) => void,
  showScope: (active: boolean) => void,
  showChat: (mode: ChatMode) => void,
  showWheel: (state: WheelState) => void = () => {},
  showSniper: (zoom: number) => void = () => {},
  toggleMic: () => void = () => {},
  optics?: { magnification: number; change: (level: number) => void },
  inventory?: { slot: (index: number) => string | undefined; canVisit: () => boolean },
) {
  const events = new AbortController()
  const { signal } = events
  const keys = new Set<string>()
  const pad = new Set<string>()
  let stance: Stance = "stand"
  let weapon = (room.state?.players?.get(room.sessionId)?.weapon ?? 0) as Weapon
  let pendingItem: { item: string; until: number } | undefined
  let wheel: WheelGesture | undefined
  let held = false
  let trigger = 0
  let throwingUntil = 0
  let channelStart: number | undefined
  let magnification = optics?.magnification ?? 2
  let sniperZoom = 0
  let pinchStart = 0
  let summoning: number | undefined
  let paused: GameOverlay | null = null
  let chat: ChatMode = null
  let alt = false
  let active = false
  let hadLock = false
  let capturing = false
  let firstMotion = false
  let lockWarp: { x: number; y: number } | undefined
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
    world.draw(active)
    showDraw(active)
    channelStart = active && weapon === 4 ? performance.now() : undefined
  }
  function sniper(zoom: number) {
    if (zoom === sniperZoom) return
    sniperZoom = zoom
    pinchStart = 0
    world.sniper(zoom)
    showSniper(zoom)
  }
  function setMagnification(level: number) {
    if (!sniperZoom || magnification === level) return
    magnification = level
    optics?.change(level)
    sniper(level)
  }
  function adjustScope(closer: boolean) {
    setMagnification(Math.min(16, Math.max(2, magnification * (closer ? 2 : 0.5))))
  }
  function span() {
    const [a, b] = touches.values()
    return a && b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0
  }
  // Colyseus can finish joining before it delivers the first player list.
  const local = () => room.state?.players?.get(room.sessionId)
  // A packet in transit during a defeat belongs to the old life. Include
  // the last server death and recall counts so it cannot move or fire
  // from the new position.
  function send(action: string, data = {}) {
    const me = local()
    if (me) room.send("input", { action, ...data, life: controlVersion(me) })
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
    if (paused || chat || !p || p.stunned) return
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
      sniper(0)
      onDraw(false)
      if (target.key === "lift" || target.key === "ride" || target.key === "ferry") {
        summon("cancel")
        stance = "stand"
      }
      send("use")
    } else if (nearFire(p)) room.send("fire")
  }
  // A number key and a click can both arrive before the next room patch.
  // Use the ordered selection for that click. A rejected switch expires.
  function inHand() {
    const current = local()?.held ?? ""
    if (pendingItem && (pendingItem.item === current || performance.now() >= pendingItem.until))
      pendingItem = undefined
    return pendingItem?.item ?? current
  }
  function attack(action: "down" | "up") {
    if (action === "down") trigger++
    const item = weapon === 0 && inHand()
    send(action, { weapon, trigger, ...(item && { item }), ...world.view(ranged(weapon)) })
  }
  function canAct() {
    const me = local()
    return !!me && !paused && !chat && !seated() && !world.scoped() && !me.climbing && !me.stunned
  }
  function aboardBoat() {
    const me = local()
    const vehicle = me?.car && room.state.cars.get(me.car)
    return !!vehicle && isBoat(vehicle)
  }
  function canFire() {
    const me = local()
    if (me && inHand() === "rod" && aboardBoat()) return !paused && !chat && !me.stunned
    return canAct()
  }
  function hasSniper() {
    const me = local()
    return weapon === 3 && !!me && activeSuper(me) === "sharpshooter"
  }
  function toggleSniper() {
    if (canAct() && hasSniper()) sniper(sniperZoom ? 0 : magnification)
  }
  function dash() {
    const me = local()
    if (!me || !canAct() || !hasMini(me, "brute") || me.dashMs > 0) return
    sniper(0)
    send("dash", world.view())
  }
  function fire(down: boolean) {
    if (down === held || (down && (!canFire() || (weapon === 6 && performance.now() < throwingUntil)))) return
    held = down
    if (down) {
      if (weapon === 1 || weapon === 4 || weapon === 6) onDraw(true)
      attack("down")
    } else {
      if (canFire()) attack("up")
      else send("stop")
      onDraw(false)
    }
  }
  function openWheel(pressed = false) {
    if (!canAct()) return
    wheel = new WheelGesture(weapon, pressed, showWheel)
    menu(true, "weapons")
  }
  function closeWheel(next: Weapon | null = null) {
    if (!wheel) return
    menu(false)
    if (next !== null && canAct()) equip(next)
  }
  function equip(next: Weapon) {
    weapon = next
    pendingItem = { item: "", until: performance.now() + 500 }
    send("equip", { weapon })
  }
  function syncWeapon() {
    pendingItem = undefined
    weapon = (local()?.weapon ?? 0) as Weapon
  }
  function equipFromInventory(next: Weapon) {
    const me = local()
    if (paused !== "armory" || !me || seated() || me.climbing || me.stunned || world.scoped()) return
    menu(false)
    equip(next)
  }
  function economy(action: EconomyAction) {
    if (action.action !== "select") {
      send(action.action, action)
      return
    }
    const me = local()
    if (!me || me.stunned || me.climbing || world.scoped() || chat === "write" ||
      (paused && paused !== "inventory")) return
    const { item } = action
    if (seated() && (!aboardBoat() || (item !== "rod" && item !== "weapon:0"))) return
    if (paused) menu(false)
    held = false
    sniper(0)
    onDraw(false)
    if (!me.car && item.startsWith("weapon:")) return equip(Number(item.slice(7)) as Weapon)
    weapon = 0
    pendingItem = { item: item === "weapon:0" ? "" : item, until: performance.now() + 500 }
    send("select", { item })
  }
  function selectSlot(index: number) {
    const item = inventory?.slot(index)
    if (item) economy({ action: "select", item })
  }
  function visitStation() {
    if (paused === "station") return menu(false)
    if (!paused && !world.scoped() && chat !== "write" && inventory?.canVisit()) menu(true, "station")
  }
  function summon(phase: Exclude<SummonSignal, "held">) {
    if (phase === "start" ? !canAct() : summoning === undefined) return
    send("summon", { phase })
    window.clearInterval(summoning)
    summoning =
      phase === "start" ? window.setInterval(() => send("summon", { phase: "held" }), 250) : undefined
  }
  function recall() {
    if (!canAct() || local()?.recallMs) return
    summon("cancel")
    send("recall")
  }
  const axis = (letter: string, arrow: string) =>
    Number(keys.has(letter) || keys.has(arrow) || pad.has(letter))
  function axes() {
    const reverse = axis("s", "arrowdown")
    return {
      x: axis("d", "arrowright") - axis("a", "arrowleft"),
      z: local()?.car && reverse ? -1 : (pad.has("run") ? 1 : axis("w", "arrowup")) - reverse,
    }
  }
  function climb() {
    const me = local()
    if (paused || chat || !me || me.stunned || me.ride || me.ridingLift || world.scoped()) return
    held = false
    sniper(0)
    onDraw(false)
    stance = "stand"
    if (me.car || boardingCar(room.state.cars.values(), me)) {
      summon("cancel")
      return send("ride")
    }
    send("climb", { ...world.view(), wall: axes() })
  }
  function jump() {
    if (!canAct()) return
    if (local()?.dive) {
      stance = "stand"
      pad.delete("dive")
      return move(true)
    }
    move(true)
    send("jump")
  }

  function move(force = false) {
    const me = local()
    if ((paused && !wheel) || chat || !me || me.stunned || me.ride || me.ridingLift) return
    if (me.car && room.state.cars.get(me.car)?.driver !== room.sessionId) {
      active = false
      return
    }
    const wall = axes()
    const { x, z } = wall
    const brake = !!me.car && (keys.has("b") || pad.has("b"))
    const moving = !!(x || z || held || brake)
    // A borrowed Deadeye can expire even while standing still in the scope.
    if (sniperZoom && !hasSniper()) sniper(0)
    if (world.scoped() && moving) scope(false)
    if (force || moving || active)
      send("move", {
        ...world.direction(x, z),
        ...world.view(held && ranged(weapon)),
        weapon,
        trigger: held ? trigger : 0,
        wall,
        brake,
        sprint: keys.has("shift") || pad.has("run"),
        stance: pad.has("dive") ? "crawl" : stance,
      })
    active = moving
  }
  function clear(reason?: "stun" | "weapons" | "respawn") {
    summon("cancel")
    if (!reason && local()?.dive) stance = "stand"
    sniper(0)
    if (world.scoped()) scope(false)
    // The wheel and stun leave the touch pad mounted to receive releases.
    // Dive and brake disappear when choosing a weapon.
    if (reason === "weapons") {
      pad.delete("dive")
      pad.delete("b")
      keys.delete("b")
    } else if (reason !== "stun") {
      pad.clear()
      keys.clear()
    }
    throwingUntil = 0
    held = false
    touches.clear()
    active = false
    onDraw(false)
    if (reason === "weapons") {
      send("cancelAttack")
      move(true)
    } else send("stop")
  }
  async function capture() {
    if (paused || chat || capturing || document.pointerLockElement || !matchMedia("(pointer:fine)").matches)
      return
    capturing = true
    firstMotion = true
    lockWarp = undefined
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
      unlock()
    } else {
      canvas.focus({ preventScroll: true })
      if (document.hasFocus()) void capture()
    }
  }
  function finishChat() {
    openChat(alt ? "scroll" : null)
  }
  function unlock() {
    hadLock = false
    lockWarp = undefined
    if (document.pointerLockElement === canvas) document.exitPointerLock()
  }
  function menu(open: boolean, page: GameOverlay = "menu") {
    if (open && paused) {
      // Releasing pointer lock also requests the menu. Preserve a map that is already open.
      if ((page !== "menu" || wheel) && paused !== page) {
        if (wheel) {
          clear()
          world.pause("overlay")
        }
        wheel = undefined
        unlock()
        paused = page
        onMenu(paused)
      }
      return
    }
    if (!open && !paused) return
    paused = open ? page : null
    if (paused !== "weapons") wheel = undefined
    onMenu(paused)
    world.pause(open ? (wheel ? "weapons" : "overlay") : null)
    if (open) {
      alt = false
      chat = null
      showChat(null)
      clear(wheel ? "weapons" : undefined)
      if (!wheel?.state.held) unlock()
    } else {
      canvas.focus({ preventScroll: true })
      if (document.hasFocus()) void capture()
    }
  }
  document.addEventListener(
    "pointerlockchange",
    () => {
      if (document.pointerLockElement === canvas) {
        if ((paused && !wheel?.state.held) || chat) unlock()
        else hadLock = true
      } else if (hadLock) {
        hadLock = false
        if (wheel) closeWheel()
        else menu(true)
      }
    },
    { signal },
  )
  window.addEventListener(
    "keydown",
    (event) => {
      const key = event.key.toLowerCase()
      if (!event.repeat) activity()
      if (event.isComposing || event.defaultPrevented) return
      const tab = shortcuts.get(key)
      if (wheel) {
        if (event.metaKey || event.ctrlKey || event.altKey) return
        event.preventDefault()
        if (event.repeat) return
        if (wheelMovement(key)) {
          keys.add(key)
          move(true)
        } else if (key === "escape" || key === "r") closeWheel()
        else if (tab) menu(true, tab)
        else if (key === "enter" || key === " ") closeWheel(wheel.state.selected)
        else if (key === "arrowleft" || key === "arrowup" || (key === "tab" && event.shiftKey))
          wheel.cycle(-1)
        else if (key === "arrowright" || key === "arrowdown" || key === "tab") wheel.cycle(1)
        return
      }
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
      // Leave typeahead to the map's destination list and text entry to its field.
      if (paused && (event.target as HTMLElement | null)?.matches?.("select, textarea, input:not([type=radio],[type=range])")) return
      if (key === "t" && (!paused || paused === "menu")) {
        event.preventDefault()
        if (!event.repeat) toggleMic()
        return
      }
      if (key === "h" && (!paused || paused === "station")) {
        if (!event.repeat) visitStation()
        return
      }
      if (tab && (tab !== "armory" || paused)) {
        event.preventDefault()
        if (!event.repeat) menu(paused !== tab, tab)
        return
      }
      if (key === "tab" && paused && paused !== "scores") return
      if (key === "tab") event.preventDefault()
      if (key === "tab" && !event.repeat) {
        menu(paused !== "scores", "scores")
        return
      }
      if (paused) return
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright", "tab"].includes(key))
        event.preventDefault()
      if (event.repeat) return
      if (key === "b" && !local()?.car) return recall()
      // Keep physical movement keys current through a stun. move() suppresses
      // packets until the first frame after recovery. Attacks need a new press.
      if (wheelMovement(key) || ["b", "arrowup", "arrowleft", "arrowdown", "arrowright"].includes(key)) {
        keys.add(key)
        return move(true)
      }
      if (local()?.stunned) return
      if (/^[1-6]$/.test(key)) return selectSlot(Number(key) - 1)
      if (key === "r") {
        event.preventDefault()
        return openWheel(true)
      }
      if (key === "g") use()
      if (key === "f") climb()
      if (seated() || world.scoped()) return
      if (key === "v" && !local()?.climbing) summon("start")
      if (key === " ") jump()
      if ((key === "c" || key === "z") && !local()?.climbing) {
        const next = key === "c" ? "crouch" : "crawl"
        stance = stance === next ? "stand" : next
        move(true)
      }
    },
    { signal },
  )
  window.addEventListener(
    "keyup",
    (event) => {
      const key = event.key.toLowerCase()
      if (key === "r" && wheel?.state.held) {
        const result = wheel.release()
        if (result === undefined) unlock()
        else closeWheel(result)
        return
      }
      if (key === "v") summon("release")
      if (key === "alt" && alt) {
        event.preventDefault()
        alt = false
        if (chat === "scroll") openChat(null)
      }
      if (keys.delete(key)) move(true)
    },
    { signal },
  )
  canvas.addEventListener("contextmenu", (e) => e.preventDefault(), { signal })
  window.addEventListener(
    "wheel",
    (event) => {
      if (sniperZoom && event.deltaY) {
        event.preventDefault()
        return adjustScope(event.deltaY < 0)
      }
      if (!wheel || !event.deltaY) return
      event.preventDefault()
      wheel.cycle(Math.sign(event.deltaY))
    },
    { signal, passive: false, capture: true },
  )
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
      if (wheel) {
        event.preventDefault()
        if (event.button === 0 || event.button === 2)
          closeWheel(event.button === 0 ? wheel.state.selected : null)
        return
      }
      if (touches.size || !canFire()) return
      if (event.button === 2) {
        event.preventDefault()
        const breakthrough = hasMini(local()!, "brute")
        const rifle = hasSniper()
        if (!rifle && !breakthrough) return
        void capture()
        // With both runes, aiming must never spend the dash.
        if (rifle && !(event.shiftKey && breakthrough)) toggleSniper()
        else dash()
        return
      }
      if (event.button !== 0 || held) return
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
  canvas.addEventListener("lostpointercapture", (e) => {
    touches.delete(e.pointerId)
    pinchStart = 0
  }, { signal })
  canvas.addEventListener(
    "pointermove",
    (e) => {
      const previous = touches.get(e.pointerId)
      if (paused || chat || !previous) return
      activity()
      const oldSpan = span()
      touches.set(e.pointerId, e)
      if (touches.size === 1) {
        pinchStart = 0
        world.look(e.clientX - previous.clientX, e.clientY - previous.clientY)
      } else if (sniperZoom && oldSpan) {
        pinchStart ||= oldSpan
        const ratio = span() / pinchStart
        if (ratio > 1.22 || ratio < 0.82) {
          adjustScope(ratio > 1)
          pinchStart = span()
        }
      } else if (oldSpan && span()) world.zoom(oldSpan / span())
    },
    { signal },
  )
  document.addEventListener(
    "mousemove",
    (event) => {
      if (!event.movementX && !event.movementY) return
      // Chromium may repeat the exact cursor reset on a button edge after
      // pointerlockchange. A different delta immediately resumes camera input.
      const origin = event.clientX === 0 && event.clientY === 0
      const reset = event.movementX === -event.clientX && event.movementY === -event.clientY
      if (firstMotion) {
        firstMotion = false
        if ((!document.pointerLockElement && origin) || reset) {
          lockWarp = { x: event.movementX, y: event.movementY }
          return
        }
      } else if (lockWarp) {
        if ((origin || reset) && event.movementX === lockWarp.x && event.movementY === lockWarp.y) return
        lockWarp = undefined
      }
      activity()
      if (wheel?.state.held) return wheel.flick(event.movementX, event.movementY)
      if (!paused && !chat && !touches.size) world.look(event.movementX, event.movementY)
    },
    { signal },
  )
  window.addEventListener(
    "blur",
    () => {
      alt = false
      if (wheel) closeWheel()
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
    // One sustained press casts a single beam. Keep the trigger latched
    // until the matching release, even after the charge ring disappears.
    // Wild Card can change the cast time after the initial press.
    if (channelStart !== undefined) {
      const me = local()
      if (me && time - channelStart >= channelMs(me)) onDraw(false)
    }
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
    economy,
    selectSlot,
    visitStation,
    fire,
    dash,
    toggleSniper,
    setMagnification,
    windUpBomb() {
      if (weapon !== 6 || !canAct()) return false
      // An extra press in flight before the wind-up acknowledgement was
      // rejected by the server. Do not keep displaying a second charge.
      if (held) {
        held = false
        onDraw(false)
      }
      throwingUntil = performance.now() + BOMB_THROW_MS
      return true
    },
    summon,
    recall,
    openWheel,
    equipFromInventory,
    syncWeapon,
    highlightWeapon: (slot: Weapon) => wheel?.select(slot),
    closeWheel,
    reset(reason: "stun" | "respawn" = "respawn") {
      if (wheel) closeWheel()
      clear(reason)
      stance = "stand"
      syncWeapon()
    },
    writeChat: () => openChat("write"),
    finishChat,
    use,
    climb,
    jump,
    walk(key: string, down: boolean) {
      if (!down && !pad.has(key)) return
      if (down && !chat && (!paused || (wheel && (wheelMovement(key) || key === "run")))) pad.add(key)
      else pad.delete(key)
      move(true)
    },
    dispose() {
      events.abort()
      sniper(0)
      summon("cancel")
      cancelAnimationFrame(frame)
      if (document.pointerLockElement === canvas) document.exitPointerLock()
    },
  }
}

function wheelMovement(key: string) {
  return key === "shift" || key === "w" || key === "a" || key === "s" || key === "d"
}
