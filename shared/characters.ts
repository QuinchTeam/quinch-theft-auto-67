export const characters = ["Shabu", "Camie", "Quinch", "Deniel"] as const
export type Character = (typeof characters)[number]
export const defaultCharacter = characters[0]

export function isCharacter(value: unknown): value is Character {
  return characters.some((name) => value === name)
}

export const defaultSkin = "Default"
export const skins = {
  Shabu: [defaultSkin, "Broken Covenant"],
  Camie: [defaultSkin, "Pool Party"],
  Quinch: [defaultSkin],
  Deniel: [defaultSkin],
} as const satisfies Record<Character, readonly string[]>
export type Skin = (typeof skins)[Character][number]

export function isSkin(character: Character, value: unknown): value is Skin {
  return skins[character].some((skin) => skin === value)
}

export function readAppearance(value: unknown) {
  // Earlier clients sent just the character name.
  if (isCharacter(value)) return { character: value, skin: defaultSkin } as const
  if (!value || typeof value !== "object" || !("character" in value) || !("skin" in value)) return
  const { character, skin } = value
  if (isCharacter(character) && isSkin(character, skin)) return { character, skin }
}
