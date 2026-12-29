import type { Player } from "../../../server/state.js"
import { decodeSample } from "./codec.js"

export type VoiceStatus = "muted" | "open" | "speaking"

// Only the mic switch is room state. Speech is local to a captured or
// received stream, and expires with the player when they leave.
type Speaker = Pick<Player, "micOn">
const speakingUntil = new WeakMap<Speaker, number>()
const localMic = new WeakMap<Speaker, boolean>()
const power = Float32Array.from({ length: 128 }, (_, code) => decodeSample(code) ** 2)

// The local nameplate follows the actual device without waiting for a round trip.
export function setLocalMic(player: Speaker, on: boolean) {
  localMic.set(player, on)
  if (!on) speakingUntil.delete(player)
}

export function noteSpeech(player: Speaker, samples: Uint8Array, now = performance.now()) {
  // Ignore quiet background noise and the silence sent at the end of a word.
  const threshold = samples.length * 0.005 ** 2
  let energy = 0
  for (let i = 0; i < samples.length; i++) {
    energy += power[samples[i] & 127]
    if (energy >= threshold) {
      speakingUntil.set(player, now + 320)
      return
    }
  }
}

export function voiceStatus(player: Speaker, now = performance.now()): VoiceStatus {
  if (!(localMic.get(player) ?? player.micOn)) {
    speakingUntil.delete(player)
    return "muted"
  }
  return (speakingUntil.get(player) ?? 0) > now ? "speaking" : "open"
}
