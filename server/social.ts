import { chatHistory, chatLength, idleTimeoutMs, idleWarningMs, type ChatKind } from "../shared/social.js"
import { voiceFrameMs, voiceSamples } from "../shared/voice.js"
import { ChatLine, type Player, type WorldState } from "./state.js"
import type { TravelerSave } from "./store.js"
import type { Economy } from "./economy.js"

// Store a bounded feed in room state so a late join or a slow scene load
// cannot miss events. Each patch sends one append and at most one deletion.
export function post(state: WorldState, name: string, kind: ChatKind, text = "") {
  const sequence = ++state.chatSequence
  state.chat.set(String(sequence), new ChatLine({ name, kind, text }))
  if (sequence > chatHistory) state.chat.delete(String(sequence - chatHistory))
}

// Keep each name and message on one line. Disallow directional overrides
// that could visually swap the sender and the body of a message.
export function singleLine(text: string) {
  return text
    .replace(/[\u200B\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/[\p{Cc}\s]+/gu, " ")
    .trim()
}

export class PlayerSession {
  economy?: Economy
  save?: TravelerSave
  saveDelayed?: boolean
  private x = 0
  private z = 0
  private height = 0
  private warned = false
  private chatCreditMs = 4000
  private refill = 0
  private nextVoice = 0
  kicked = false

  constructor(
    readonly userId: string,
    private lastActive: number,
  ) {}

  active(now: number) {
    this.lastActive = now
  }

  // Measure progress instead of counting packets. The same held direction
  // arrives twenty times a second even when a wall stops the player.
  observe(p: Pick<Player, "x" | "z" | "jump" | "lift">, now: number, traveling = true) {
    const height = p.lift + p.jump
    if (Math.hypot(this.x - p.x, this.z - p.z, this.height - height) < 0.05) return
    this.x = p.x
    this.z = p.z
    this.height = height
    // Rebase on knockback, falls and respawns without extending an idle session.
    if (traveling) this.active(now)
  }

  check(now: number) {
    if (this.kicked) return
    const remaining = idleTimeoutMs - (now - this.lastActive)
    if (remaining <= 0) {
      this.kicked = true
      return "kick"
    }
    const warn = remaining <= idleWarningMs
    if (warn === this.warned) return
    this.warned = warn
    return warn ? "warn" : "clear"
  }

  // Allow a small burst after network jitter, never an accumulated backlog.
  acceptVoice(samples: Uint8Array, now: number) {
    if (this.kicked || !(samples instanceof Uint8Array) || samples.length !== voiceSamples) return false
    if (this.nextVoice > now + 2 * voiceFrameMs) return false
    this.nextVoice = Math.max(now, this.nextVoice) + voiceFrameMs
    this.active(now)
    return true
  }

  message(input: unknown, now: number) {
    if (this.kicked || typeof input !== "string" || input.length > chatLength) return
    const text = singleLine(input)
    if (!text) return
    this.chatCreditMs = Math.min(4000, this.chatCreditMs + now - this.refill)
    this.refill = now
    if (this.chatCreditMs < 1000) return
    this.chatCreditMs -= 1000
    this.active(now)
    return text
  }
}
