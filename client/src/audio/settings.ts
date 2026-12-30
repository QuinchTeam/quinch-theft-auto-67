import { readPlayerSetting, writePlayerSetting } from "../preferences/player-storage.js"

export const defaultMix = { muted: false, music: 55, ambience: 60, effects: 80 }
export type Mix = typeof defaultMix
export type Bus = Exclude<keyof Mix, "muted">

export function readMix(account: string): Mix {
  try {
    const saved = JSON.parse(readPlayerSetting(account, "audio") ?? "null")
    const mix = { ...defaultMix, muted: saved?.muted === true }
    for (const name of ["effects", "music", "ambience"] as const) {
      const value = saved?.[name]
      if (Number.isFinite(value)) mix[name] = Math.max(0, Math.min(100, Math.round(value)))
    }
    return mix
  } catch {
    return { ...defaultMix }
  }
}

export function saveMix(account: string, mix: Mix) {
  try {
    writePlayerSetting(account, "audio", JSON.stringify(mix))
  } catch {
    // Blocked storage should only affect the next visit.
  }
}
