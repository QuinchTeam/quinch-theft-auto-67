import type { PlayerPreferences, PreferencePatch } from "../../../shared/preferences.js"
import { readMix } from "../audio/settings.js"
import type { WorldConnection } from "../network/room.js"
import { preferredCharacter, preferredSkins } from "./character-preference.js"
import { readPlayerSetting } from "./player-storage.js"
import { preferredRunes } from "./rune-preference.js"

export function joinPreferences(account: string) {
  const character = preferredCharacter(account)
  const skins = preferredSkins(account)
  let stamps = 0
  try {
    stamps = Number(readPlayerSetting(account, "stamps"))
  } catch {
    // Private browsing must not block restoring a server save.
  }
  return {
    character,
    skin: skins[character],
    runes: preferredRunes(account),
    preferences: { skins, stamps, mix: readMix(account) },
  }
}

// The server queues this alongside the first world snapshot. Wait for it
// before mounting audio so a muted player never hears the default mix.
export function receivePreferences(room: WorldConnection) {
  return new Promise<PlayerPreferences>((resolve, reject) => {
    const timer = setTimeout(() => {
      failed()
      void room.leave()
    }, 10_000)
    const off = room.onMessage<PlayerPreferences>("preferences", (saved) => {
      cleanup()
      resolve(saved)
    })
    function cleanup() {
      clearTimeout(timer)
      off()
      room.onLeave.remove(failed)
    }
    function failed() {
      cleanup()
      reject(new Error("Couldn't load your saved settings. Enter again to retry."))
    }
    room.onLeave(failed)
  })
}

// Send the first change immediately and merge continuous adjustments into at
// most five packets per second. Flush the last slider tick before signing out.
export function preferenceWriter(room: WorldConnection) {
  let pending: PreferencePatch | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let last = -Infinity
  let closed = false
  function flush() {
    clearTimeout(timer)
    timer = undefined
    if (closed || !pending) return
    room.send("preferences", pending)
    pending = undefined
    last = performance.now()
  }
  function visibility() {
    // A mobile browser may suspend a hidden page before its next timer fires.
    if (document.hidden) flush()
  }
  globalThis.document?.addEventListener("visibilitychange", visibility)
  globalThis.addEventListener?.("pagehide", flush)
  room.onLeave(() => {
    closed = true
    pending = undefined
    clearTimeout(timer)
    globalThis.document?.removeEventListener("visibilitychange", visibility)
    globalThis.removeEventListener?.("pagehide", flush)
  })
  return (patch?: PreferencePatch) => {
    if (closed) return
    if (!patch) return flush()
    pending = { ...pending, ...patch }
    const wait = 200 - (performance.now() - last)
    if (wait <= 0) return flush()
    timer ??= setTimeout(flush, wait)
  }
}
