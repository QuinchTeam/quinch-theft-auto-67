import type { BossKind } from "../../../shared/bosses.js"

// The same little cut-metal silhouettes appear on the island and above each health bar.
export const crests: Record<BossKind, { color: string; path: string }> = {
  ogre: {
    color: "#ffd184",
    path: "M4 5 10 9 14 6H18L22 9 28 5 27 13 24 16 25 22 20 27H12L7 22 8 16 5 13ZM9 13 11 17 15 16ZM23 13 17 16 21 17ZM10 18 11 24H21L22 18 19 21H13ZM15 18H17L16 16Z",
  },
  maiden: {
    color: "#adfff1",
    path: "M16 1 19 8 16 11 13 8ZM6 6 11 9 16 14 21 9 26 6 23 15 26 25 20 21 16 30 12 21 6 25 9 15ZM9 13 14 18 15 16ZM23 13 17 16 18 18ZM16 19 14 21 16 25 18 21Z",
  },
  cyborg: {
    color: "#91e2ff",
    path: "M9 5H23L27 9V20L21 26H11L5 20V9ZM8 11V16L16 19 24 16V11ZM11 20V22L14 24V21ZM21 20 18 21V24L21 22ZM2 9H4V18H2ZM28 9H30V18H28ZM10 13H22L16 16Z",
  },
  phoenix: {
    color: "#ffb67c",
    path: "M1 4 12 10 15 15 14 8 17 4 22 8 18 9 17 15 20 10 31 4 28 12 22 16 28 14 23 21 19 20 16 30 13 20 9 21 4 14 10 16 4 12ZM6 10 8 13 13 15ZM26 10 19 15 24 13ZM16 17 14 19 16 24 18 19Z",
  },
}

export function remaining(until: number, now: number) {
  const seconds = Math.ceil(Math.max(0, until - now) / 1000)
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
}
