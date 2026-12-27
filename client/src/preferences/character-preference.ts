import { defaultCharacter, isCharacter, type Character } from "../../../shared/characters.js"
import { readPlayerSetting, writePlayerSetting } from "./player-storage.js"

export function preferredCharacter(account: string) {
  try {
    const name = readPlayerSetting(account, "character")
    if (isCharacter(name)) return name
  } catch {
    // Storage can be unavailable in private windows.
  }
  return defaultCharacter
}

export function rememberCharacter(account: string, character: Character) {
  try {
    writePlayerSetting(account, "character", character)
  } catch {
    // The room still owns the current selection for this session.
  }
}
