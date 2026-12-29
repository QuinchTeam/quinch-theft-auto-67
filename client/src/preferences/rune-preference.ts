import { readRunes, type RuneLoadout } from "../../../shared/runes.js"
import { readPlayerSetting, writePlayerSetting } from "./player-storage.js"

export function preferredRunes(account: string) {
  try {
    const value = readPlayerSetting(account, "runes")
    if (value) return readRunes(JSON.parse(value))
  } catch {
    // A missing or unreadable preference leaves all three slots open.
  }
}

export function rememberRunes(account: string, selection: RuneLoadout) {
  try {
    writePlayerSetting(account, "runes", JSON.stringify(selection))
  } catch {
    // Storage may be disabled. The room still has the accepted build.
  }
}
