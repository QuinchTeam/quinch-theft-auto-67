import { CHANNEL_MS, DRAW_MS } from "./actions.js"
import { maxHealth } from "./battle.js"

export const runeKeys = ["arcane", "behemoth", "jester", "sharpshooter", "brute"] as const
export type Rune = (typeof runeKeys)[number]
export type RuneLoadout = { mini: Rune | ""; superRune: Rune | ""; extra: Rune | "" }
export const emptyRunes: RuneLoadout = { mini: "", superRune: "", extra: "" }
export type RuneBuff = Exclude<Rune, "jester"> | "jackpot"
type Attunement = Pick<RuneLoadout, "superRune"> & { buff: RuneBuff | ""; foodBuff?: string }

export const SKY_MS = 60_000
export const DASH_MS = 4000
export const SNIPER_MS = 1600
export const SNIPER_RANGE = 270
export const BUFF_MS = 30_000
export const STACK_MS = 3000
export const MAX_STACKS = 5
export const SLOW_MS = 1500
export const EDIT_MS = 6000
export const ARCANE_SHIELD = 350
export const GOLEM_SHIELD = maxHealth * 0.5
export const GOLEM_HEALTH = 2000
export const JACKPOT_HEALTH = 600
export const SKY_DAMAGE = 320
export const SLOW_FACTOR = 0.65

export const runes = {
  arcane: {
    name: "Arcane",
    mini: "Ward",
    miniText: "Gain a 350 shield at full health. Return to your spawn at full health to restore it.",
    superRune: "Archmage",
    superText: "Cast larger, instant electric beams for double wand damage. Charge in 0.5 s. A hit calls down 320 lightning damage every 60 s.",
  },
  behemoth: {
    name: "Behemoth",
    mini: "Second Wind",
    miniText: "Recover 2 HP per second, 4 at half health or less, and 8 below a quarter.",
    superRune: "Golem",
    superText: "Gain 2,000 max HP and a shield worth 50% of base HP. Hits slow enemies by 35% for 1.5 s.",
  },
  jester: {
    name: "Jester",
    mini: "Loaded Dice",
    miniText: "Each hit has a 50% chance to deal double damage.",
    superRune: "Wild Card",
    superText: "Attack to borrow one of the four other supers or hit Jackpot for +40% speed, +50% damage and +600 HP. Each roll lasts 30 s.",
  },
  sharpshooter: {
    name: "Sharpshooter",
    mini: "Tailwind",
    miniText: "Move 35% faster and jump a second time in midair.",
    superRune: "Deadeye",
    superText: "Draw in 0.46 s. Fire two larger blue-flame arrows for double damage each. The AK-47 becomes a 1,200 damage sniper with a 2–16× scope.",
  },
  brute: {
    name: "Brute",
    mini: "Breakthrough",
    miniText: "Dash forward up to 4 m. Ready every 4 s.",
    superRune: "Frenzy",
    superText: "Swing swords and Claymores 50% faster. Blade hits stack +12% damage up to five times. Gain 25% speed at full stacks. Fade after 3 s without a hit.",
  },
} as const

function isRune(value: unknown): value is Rune {
  return runeKeys.some((key) => key === value)
}

// Only prefixes of the three-step path are legal. Never copy extra fields
// from a join option, local preference or room message onto a player.
export function readRunes(value: unknown): RuneLoadout | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return
  const { mini, superRune, extra } = value as Record<string, unknown>
  if (mini !== "" && !isRune(mini)) return
  if (superRune !== "" && (!isRune(superRune) || superRune !== mini)) return
  if (extra !== "" && (!superRune || !isRune(extra) || extra === mini)) return
  return { mini, superRune, extra }
}

export function hasMini(p: RuneLoadout, rune: Rune) {
  return p.mini === rune || p.extra === rune
}

export function activeSuper(p: Attunement): RuneBuff | "" {
  return p.superRune === "jester" ? p.buff : p.superRune
}

export function shieldCapacity(p: Attunement & RuneLoadout) {
  return (hasMini(p, "arcane") ? ARCANE_SHIELD : 0) + (activeSuper(p) === "behemoth" ? GOLEM_SHIELD : 0)
}

export function healthCapacity(p: Attunement) {
  const power = activeSuper(p)
  return maxHealth + (power === "behemoth" ? GOLEM_HEALTH : power === "jackpot" ? JACKPOT_HEALTH : 0)
}

export function moveMultiplier(p: Attunement & RuneLoadout & { slowMs: number; stacks: number }) {
  const power = activeSuper(p)
  const boost = power === "jackpot" ? 1.4 : power === "brute" && p.stacks >= MAX_STACKS ? 1.25 : 1
  return boost * (hasMini(p, "sharpshooter") ? 1.35 : 1) * (p.slowMs > 0 ? SLOW_FACTOR : 1) *
    (p.foodBuff === "speed" ? 1.25 : 1)
}

export function channelMs(p: Attunement) {
  return activeSuper(p) === "arcane" ? CHANNEL_MS / 2 : CHANNEL_MS
}

export function drawMs(p: Attunement) {
  return activeSuper(p) === "sharpshooter" ? DRAW_MS / 2 : DRAW_MS
}

export function bladeRate(p: Attunement) {
  return activeSuper(p) === "brute" ? 1.5 : 1
}

// A projectile keeps the attacker's powers from launch, even if a temporary
// super expires or a different path is equipped before impact.
export function attackRunes(p: Attunement & RuneLoadout & { stacks: number }) {
  return { power: activeSuper(p), canCrit: hasMini(p, "jester"), stacks: p.stacks,
    ...(p.foodBuff === "strength" && { strength: true }) }
}
export type AttackRunes = ReturnType<typeof attackRunes>
