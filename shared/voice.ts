import { afloat } from "./baguio/water.js"
import { elevation } from "./terrain.js"

// Mono, one µ-law byte per sample. The client only sends the samples.
export const voiceRate = 16_000
export const voiceFrameMs = 60
export const voiceSamples = (voiceRate * voiceFrameMs) / 1000
export type VoiceFrame = { speaker: string; samples: Uint8Array }

type Position = { x: number; z: number; lift: number; jump: number; dive: number }
const fullVolume = 6
const range = 64

function height(p: Position) {
  // A swimmer's collision floor can be far below their floating position.
  return afloat(p.x, p.z, elevation(p.x, p.z) + p.lift + p.jump, p.dive)
}

export function voiceGain(a: Position, b: Position) {
  const horizontal = (a.x - b.x) ** 2 + (a.z - b.z) ** 2
  if (horizontal >= range ** 2) return 0
  const distance = Math.sqrt(horizontal + (height(a) - height(b)) ** 2)
  if (distance <= fullVolume) return 1
  if (distance >= range) return 0
  // Ease out of full volume so a few steps never swallow a conversation.
  // Half volume at 24 m, a quarter at 32 m, then a soft fade to silence.
  const t = ((distance - fullVolume) / (range - fullVolume)) ** 2
  return ((1 - t) / (1 + 3 * t)) ** 2
}
