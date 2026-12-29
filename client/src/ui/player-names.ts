import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Viewport } from "@babylonjs/core/Maths/math.viewport.js"
import type { Camera } from "@babylonjs/core/Cameras/camera.js"
import type { createTraveler } from "../characters/traveler.js"
import type { createCars } from "../vehicles/cars.js"
import type { WorldConnection } from "../network/room.js"
import { cameraReach } from "../camera/collision.js"
import { ranged } from "../../../shared/actions.js"
import { shieldCapacity } from "../../../shared/runes.js"
import { vehicleSeats, seatCount } from "../../../shared/driving.js"
import { voiceStatus } from "../voice/activity.js"
import { flashLoss } from "./VitalMeter.js"
import { voiceLabels } from "./VoiceIcon.js"

type Avatar = ReturnType<typeof createTraveler>
type Cars = ReturnType<ReturnType<typeof createCars>>
type Label = {
  tag: HTMLSpanElement
  mic: HTMLElement
  bar?: HTMLProgressElement
  shield?: HTMLProgressElement
  hits: number
  checkAt: number
  clear: boolean
}

// Project the rendered pose after animation and camera smoothing. The HUD
// uses CSS pixels even when the world is rendered at reduced resolution.
export function playerNames(layer: HTMLDivElement, room: WorldConnection, camera: Camera) {
  const labels = new Map<string, Label>()
  const viewport = new Viewport(0, 0, 1, 1)
  const anchor = new Vector3()
  const screen = new Vector3()
  const identity = Matrix.Identity()
  return (avatars: ReadonlyMap<string, Avatar>, cars: Cars, now: number) => {
    viewport.width = layer.clientWidth
    viewport.height = layer.clientHeight
    const eye = camera.globalPosition
    const transform = camera.getScene().getTransformMatrix()
    for (const [id, label] of labels) {
      if (avatars.has(id)) continue
      label.tag.remove()
      labels.delete(id)
    }
    for (const [id, avatar] of avatars) {
      const player = room.state.players.get(id)!
      const local = id === room.sessionId
      let label = labels.get(id)
      if (!label) {
        const tag = document.createElement("span")
        tag.textContent = player.name
        tag.dir = "auto"
        const mic = document.createElement("i")
        mic.className = "voice-icon"
        mic.setAttribute("role", "img")
        tag.appendChild(mic)
        let bar: HTMLProgressElement | undefined
        let shield: HTMLProgressElement | undefined
        if (local) tag.className = "local"
        else {
          bar = document.createElement("progress")
          bar.setAttribute("aria-label", player.name + " health")
          shield = document.createElement("progress")
          shield.className = "shield-meter"
          shield.setAttribute("aria-label", player.name + " shield")
          shield.hidden = true
          tag.prepend(shield, bar)
        }
        layer.appendChild(tag)
        label = { tag, mic, bar, shield, hits: player.hitsTaken, checkAt: 0, clear: true }
        labels.set(id, label)
      }
      const tag = label.tag
      // Consume hidden hits here so re-entering view can't replay an old loss.
      const hit = !tag.hidden && label.hits !== player.hitsTaken
      label.hits = player.hitsTaken
      const car = player.car ? cars.get(player.car) : undefined
      // An equipped ranged weapon always has a center sight. At close
      // zoom the local label could cover it even before drawing.
      if (!car && (!avatar.root.isEnabled() || (local && !player.ride && ranged(player.weapon)))) {
        tag.hidden = true
        continue
      }
      anchor.copyFrom(car ? car.root.position : avatar.head.getAbsolutePosition())
      anchor.y += car ? 1.86 : 0.3
      const distance = Vector3.Distance(eye, anchor)
      Vector3.ProjectToRef(anchor, identity, transform, viewport, screen)
      if (
        distance > 55 ||
        screen.z < 0 ||
        screen.z > 1 ||
        screen.x < 0 ||
        screen.x > viewport.width ||
        screen.y < 0 ||
        screen.y > viewport.height
      ) {
        tag.hidden = true
        continue
      }
      if (!local && now >= label.checkAt) {
        label.clear =
          cameraReach(eye.x, eye.y, eye.z, anchor.x - eye.x, anchor.y - eye.y, anchor.z - eye.z, eye.y < 0) === 1
        label.checkAt = now + 0.18
      }
      tag.hidden = !label.clear
      if (!label.clear) continue
      const voice = voiceStatus(player, now * 1000)
      if (label.mic.dataset.voice !== voice) {
        label.mic.dataset.voice = voice
        label.mic.setAttribute("aria-label", voiceLabels[voice])
      }
      if (label.bar && label.shield) {
        const { bar, shield } = label
        if (bar.value !== player.health || bar.max !== player.maxHealth) {
          if (hit && !player.shieldHit && bar.value > player.health) flashLoss(bar, bar.value)
          bar.max = player.maxHealth
          bar.value = player.health
          bar.classList.toggle("critical", player.health < player.maxHealth * 0.25)
        }
        const capacity = shieldCapacity(player)
        if (shield.hidden !== !capacity) shield.hidden = !capacity
        if (capacity && (shield.value !== player.shield || shield.max !== capacity)) {
          if (hit && shield.value > player.shield) flashLoss(shield, shield.value, true)
          shield.max = capacity
          shield.value = player.shield
        }
      }
      tag.style.opacity = String(Math.min(1, (55 - distance) / 12))
      // Use two columns above the roof. A long name grows outward, away
      // from the other rider, and the back row gets its own health bars.
      const auto = car && room.state.cars.get(player.car)
      const seat = auto && seatCount(auto) > 1 && vehicleSeats(auto).find((s) => auto[s.key] === id)
      const align = seat && seat.x ? (seat.x < 0 ? -100 : 0) : -50
      const x = screen.x + (seat ? Math.sign(seat.x) * 6 : 0)
      const y = screen.y - (seat && seat.z > 0 ? 34 : 0)
      tag.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(${align}%, -100%)`
    }
  }
}
