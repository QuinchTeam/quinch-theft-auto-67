import type { Character } from "../../../shared/characters.js"

type Setting = "character" | "stamps" | "runes" | "audio" | `skin:${Character}`

const key = (account: string, setting: Setting) => `quinch-theft-auto-67:${setting}:${account}`

export function readPlayerSetting(account: string, setting: Setting) {
  const value = localStorage.getItem(key(account, setting))
  if (value !== null || (setting !== "character" && setting !== "stamps")) return value

  // Older saves used a single-word game name and different separators for each setting.
  const suffix = setting === "character" ? `:character:${account}` : `-stamps-${account}`
  const previous = Object.keys(localStorage).find(
    (name) => name.endsWith(suffix) && /^quinch[a-z]+$/.test(name.slice(0, -suffix.length)),
  )
  return previous ? localStorage.getItem(previous) : null
}

export function writePlayerSetting(account: string, setting: Setting, value: string) {
  localStorage.setItem(key(account, setting), value)
}
