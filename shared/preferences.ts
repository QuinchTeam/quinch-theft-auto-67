import type { Weapon } from "./actions.js"
import type { Character, Skin } from "./characters.js"
import type { Inventory } from "./economy.js"
import type { RuneLoadout } from "./runes.js"

export const defaultMix = { muted: false, music: 55, ambience: 60, effects: 80 }
export type Mix = typeof defaultMix
export const orbitRadius = { min: 3.5, max: 12, default: 5.9 } as const

export type PlayerPreferences = {
  inventory?: Inventory
  character: Character
  skins: Record<Character, Skin>
  runes: RuneLoadout
  weapon: Weapon
  stamps: number
  mix: Mix
  destination: string
  cameraRadius: number
  magnification: number
}

// Only these controls can change through a private settings message. Gameplay
// choices come from the authoritative player after the room accepts the action.
export type PreferencePatch = Partial<Pick<PlayerPreferences, "mix" | "destination" | "cameraRadius" | "magnification">>

export function readLevels(value: unknown, fallback = defaultMix): Mix {
  const mix = { ...fallback }
  if (!value || typeof value !== "object" || Array.isArray(value)) return mix
  const input = value as Record<string, unknown>
  if (typeof input.muted === "boolean") mix.muted = input.muted
  for (const name of ["effects", "music", "ambience"] as const) {
    const level = input[name]
    if (typeof level === "number" && Number.isFinite(level)) mix[name] = Math.max(0, Math.min(100, Math.round(level)))
  }
  return mix
}
