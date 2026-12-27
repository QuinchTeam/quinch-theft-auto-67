export const characters = ["Shabu", "Camie", "Quinch", "Deniel"] as const
export type Character = (typeof characters)[number]
export const defaultCharacter = characters[0]

export function isCharacter(value: unknown): value is Character {
  return characters.some((name) => value === name)
}
