import { readPlayerSetting, writePlayerSetting } from "../preferences/player-storage.js"
import { defaultMix, readLevels, type Mix } from "../../../shared/preferences.js"

export { defaultMix, type Mix }
export type Bus = Exclude<keyof Mix, "muted">

export function readMix(account: string): Mix {
  try {
    return readLevels(JSON.parse(readPlayerSetting(account, "audio") ?? "null"))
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
