import { isWeapon } from "../shared/actions.js"
import { fullPage } from "../shared/bgc/interiors.js"
import { characters, defaultCharacter, defaultSkin, isCharacter, isSkin, type Character } from "../shared/characters.js"
import { defaultMix, orbitRadius, readLevels, type PlayerPreferences } from "../shared/preferences.js"
import { emptyRunes, readRunes } from "../shared/runes.js"
import type { Player } from "./state.js"
import { readInventory } from "./inventory.js"

export type JoinOptions = { character?: unknown; skin?: unknown; runes?: unknown; preferences?: unknown }
// A pre-update tab sends only its active outfit. Even an empty list means
// the account's browser mix and stamp book are still eligible for import.
export type StoredPreferences = PlayerPreferences & { unimportedSkins?: Character[] }

function fields(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

// Names are private labels. The map also checks that the pin still exists in
// its current catalog. Never persist a live vehicle search or malformed UTF-16.
function validDestination(value: unknown): value is string {
  return typeof value === "string" && value.length <= 96 && value.trim() === value &&
    !/[\p{C}\p{Zl}\p{Zp}]/u.test(value) && !value.startsWith("Nearest available ")
}

export function updateControls(saved: StoredPreferences, value: unknown): StoredPreferences {
  const input = fields(value)
  const mix = input.mix ? readLevels(input.mix, saved.mix) : saved.mix
  const { cameraRadius, magnification, destination } = input
  const radius = typeof cameraRadius === "number" && cameraRadius >= orbitRadius.min && cameraRadius <= orbitRadius.max
    ? Math.round(cameraRadius * 100) / 100 : saved.cameraRadius
  const zoom = magnification === 2 || magnification === 4 || magnification === 8 || magnification === 16
    ? magnification : saved.magnification
  const pin = validDestination(destination) ? destination : saved.destination
  if (radius === saved.cameraRadius && zoom === saved.magnification && pin === saved.destination &&
      mix.muted === saved.mix.muted && mix.music === saved.mix.music &&
      mix.ambience === saved.mix.ambience && mix.effects === saved.mix.effects) return saved
  return { ...saved, mix, cameraRadius: radius, magnification: zoom, destination: pin }
}

export function readPreferences(value: unknown): StoredPreferences {
  const input = fields(value)
  const outfits = fields(input.skins)
  const skins = Object.fromEntries(characters.map((name) => {
    const skin = outfits[name]
    return [name, isSkin(name, skin) ? skin : defaultSkin]
  })) as PlayerPreferences["skins"]
  const stamps = input.stamps
  const pending = input.unimportedSkins
  return updateControls({
    ...(Array.isArray(pending) && { unimportedSkins: characters.filter((name) => pending.includes(name)) }),
    ...(input.inventory && typeof input.inventory === "object" ? { inventory: readInventory(input.inventory) } : {}),
    character: isCharacter(input.character) ? input.character : defaultCharacter,
    skins,
    runes: readRunes(input.runes) ?? { ...emptyRunes },
    weapon: isWeapon(input.weapon) ? input.weapon : 0,
    stamps: typeof stamps === "number" && Number.isInteger(stamps) && stamps >= 0 && stamps <= fullPage ? stamps : 0,
    mix: { ...defaultMix },
    cameraRadius: orbitRadius.default,
    magnification: 2,
    destination: "",
  }, input)
}

// Only import fields that existed in browser storage. Clients cannot request
// a second import or seed equipment by including extra fields in the envelope.
export function importPreferences(options?: JoinOptions) {
  const { character, skin, runes, preferences } = fields(options)
  const { skins, stamps, mix } = fields(preferences)
  const saved = readPreferences({ character, skins, runes, stamps, mix })
  if (isCharacter(character) && isSkin(character, skin)) saved.skins[character] = skin
  return saved
}

export function restorePreferences(stored: StoredPreferences | undefined, options?: JoinOptions): StoredPreferences {
  if (!stored) {
    const saved = importPreferences(options)
    if (!options?.preferences) saved.unimportedSkins = characters.filter((name) => name !== options?.character)
    return saved
  }
  if (!stored.unimportedSkins || !options?.preferences) return stored
  const browser = importPreferences(options)
  const { unimportedSkins, ...saved } = stored
  const skins = { ...saved.skins }
  for (const name of unimportedSkins) skins[name] = browser.skins[name]
  return { ...saved, skins, mix: browser.mix, stamps: saved.stamps | browser.stamps }
}

export function updateLoadout(saved: StoredPreferences, player: Player): StoredPreferences {
  const { character, skin, mini, superRune, extra, weapon, stamps } = player
  if (saved.character === character && saved.skins[character] === skin &&
      saved.runes.mini === mini && saved.runes.superRune === superRune && saved.runes.extra === extra &&
      saved.weapon === weapon && saved.stamps === stamps) return saved
  const next = {
    ...saved,
    character,
    skins: { ...saved.skins, [character]: skin },
    runes: { mini, superRune, extra },
    weapon: isWeapon(weapon) ? weapon : saved.weapon,
    stamps,
  }
  if (saved.unimportedSkins?.includes(character))
    next.unimportedSkins = saved.unimportedSkins.filter((name) => name !== character)
  return next
}
