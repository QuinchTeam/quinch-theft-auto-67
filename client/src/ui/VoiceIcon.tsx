import type { WorldState } from "../../../server/state.js"
import { voiceStatus, type VoiceStatus } from "../voice/activity.js"

export type Roster = ReadonlyMap<string, { name: string; voice: VoiceStatus }>

// Reuse the HUD snapshot across room ticks until a name or a mic icon changes.
export function readRoster(players: WorldState["players"], previous: Roster): Roster {
  const now = performance.now()
  let changed = previous.size !== players.size
  for (const [id, member] of previous) {
    const player = players.get(id)
    if (!player || player.name !== member.name || voiceStatus(player, now) !== member.voice) {
      changed = true
      break
    }
  }
  if (!changed) return previous
  return new Map(Array.from(players, ([id, player]) => [id, { name: player.name, voice: voiceStatus(player, now) }]))
}

export const voiceLabels = {
  muted: "Muted",
  open: "Microphone on",
  speaking: "Speaking",
}

export function VoiceIcon({ status }: { status: VoiceStatus }) {
  return <i className="voice-icon" role="img" data-voice={status} aria-label={voiceLabels[status]} />
}
