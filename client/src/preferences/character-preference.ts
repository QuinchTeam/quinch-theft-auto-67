import {
  characters, defaultCharacter, defaultSkin, isCharacter, isSkin, skins, type Character, type Skin,
} from "../../../shared/characters.js"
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

export function preferredSkin(account: string | undefined, character: Character): Skin {
  if (!account || skins[character].length === 1) return defaultSkin
  try {
    const value = readPlayerSetting(account, `skin:${character}`)
    if (isSkin(character, value)) return value
  } catch {
    // Storage can be unavailable in private windows.
  }
  return defaultSkin
}

export function preferredSkins(account?: string) {
  return Object.fromEntries(characters.map((name) => [name, preferredSkin(account, name)])) as Record<Character, Skin>
}

export function rememberCharacter(account: string, character: Character, skin: Skin) {
  try {
    writePlayerSetting(account, "character", character)
    if (skins[character].length > 1) writePlayerSetting(account, `skin:${character}`, skin)
  } catch {
    // The room still owns the current selection for this session.
  }
}
