export type Stance = "stand" | "crouch" | "crawl"
export type Weapon = 0 | 1 | 2 | 3 | 4 | 5 | 6
export type Strike = "cut" | "spin" | "dash" | "airDash" | "punch" | "cleave" | "whirl" | "plunge"
export type Attack = Strike | "arrow" | "fireArrow" | "bullet" | "orb" | "beam" | "bomb" | "superBomb"
  | "lightning" | "storm" | "sniper" | "frostArrow" | "frostFireArrow"
export function isWeapon(value: unknown): value is Weapon {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 6
}
export type Position = { x: number; y: number; z: number }
type Launch = { id: string; owner: string; origin: Position }
export type Missile = Launch & { velocity: Position } & (
    { kind: "arrow"; charged: boolean; blue?: boolean } | { kind: "bullet" } | { kind: "orb" }
  )
export type Bomb = Launch & { kind: "bomb"; velocity: Position; charged: boolean }
export type Effect =
  | { kind: Strike; id: string; yaw: number; variant: number; rate?: number }
  | { kind: "burst"; id: string; at: Position; yaw: number; style: "dash" | "jump" }
  | Missile
  | Bomb
  | { kind: "throw"; id: string; charged: boolean }
  | { kind: "fuse"; id: string; at: Position; age: number }
  | (Launch & { kind: "beam"; end: Position; style?: "lightning" | "storm" | "sniper" | "sky" })
  | {
      kind: "impact"
      id: string
      at: Position
      hit: boolean
      age?: number
      through?: boolean
      attack?: Attack
    }

export function ranged(weapon: number): weapon is 1 | 3 | 4 | 6 {
  return weapon === 1 || weapon === 3 || weapon === 4 || weapon === 6
}

export const GRAVITY = 17
export const DRAW_MS = 920
export const CHANNEL_MS = 1000
export const BULLET_MS = 100
export const BULLET_PACE = 0.76
export const BEAM_RANGE = 135
export const BLAST_RADIUS = 3.25
export const HOLD_MS = 280
export const BOMB_THROW_MS = 1000
export const BOMB_FUSE_MS = 1000
export const BOMB_CHARGE_MS = 3000
export const BOMB_RADIUS = 7
export const BOMB_GRAVITY = 19
export const BOMB_SPEED = 30
export const SUPER_BOMB_SPEED = 88
export const SUPER_BOMB_RANGE = 135
export const PLUNGE_RADIUS = 5.4
export const CUT_COUNT = 4
export const ARROW_SPEED = 52
export const ARROW_RANGE = 115
export const ARROW_SECONDS = ARROW_RANGE / ARROW_SPEED
export const missiles = {
  arrow: { speed: ARROW_SPEED, range: ARROW_RANGE, interval: 260 },
  bullet: { speed: 165, range: 120, interval: BULLET_MS },
  orb: { speed: 31, range: 85, interval: 460 },
} as const
export const SHOT_HEIGHT = { stand: 1.54, crouch: 1.12, crawl: 0.48 }
export const HIT_HEIGHT = { stand: 2.03, crouch: 1.6, crawl: 0.8 }
export const HIT_RADIUS = 0.44

// The server and the rig use the same contact frames. Left leads, right follows.
export const PUNCHES = [
  { name: "jab", side: -1, seconds: 0.34, contact: 0.29, reach: 1.46, height: 1.55 },
  { name: "straight", side: 1, seconds: 0.39, contact: 0.42, reach: 1.56, height: 1.51 },
  { name: "hook", side: -1, seconds: 0.43, contact: 0.48, reach: 1.33, height: 1.49 },
  { name: "uppercut", side: 1, seconds: 0.45, contact: 0.5, reach: 1.27, height: 1.44 },
  { name: "body", side: -1, seconds: 0.39, contact: 0.44, reach: 1.47, height: 1.04 },
  { name: "overhand", side: 1, seconds: 0.48, contact: 0.51, reach: 1.52, height: 1.42 },
] as const
export const PUNCH_COUNT = PUNCHES.length

const swordTiming = {
  cut: { seconds: 0.48, contact: 0.42 },
  spin: { seconds: 1.18, contact: 0.25 },
  dash: { seconds: 0.62, contact: 0.24 },
  airDash: { seconds: 0.76, contact: 0.26 },
  cleave: { seconds: 0.86, contact: 0.53 },
  whirl: { seconds: 0.62, contact: 0 },
  plunge: { seconds: 0.72, contact: 0.68 },
}
export function strikeTiming(kind: Strike, variant: number) {
  return kind === "punch" ? PUNCHES[variant] : swordTiming[kind]
}

export const rushes = {
  dash: { windup: 0.075, duration: 0.345, distance: 9.6 },
  airDash: { windup: 0.09, duration: 0.455, distance: 14.4 },
  plunge: { windup: 0.025, duration: 0.415, distance: 11.8 },
}

export function speedFactor(stance: Stance, sprint: boolean) {
  return (stance === "crawl" ? 0.25 : stance === "crouch" ? 0.54 : 1) * (sprint ? 1.78 : 1)
}

export function arrowVelocity(yaw: number, pitch: number, speed = ARROW_SPEED) {
  const horizontal = speed * Math.cos(pitch)
  return { x: Math.sin(yaw) * horizontal, y: Math.sin(pitch) * speed, z: Math.cos(yaw) * horizontal }
}

export function arrowPosition(origin: Position, velocity: Position, t: number) {
  return {
    x: origin.x + velocity.x * t,
    y: origin.y + velocity.y * t,
    z: origin.z + velocity.z * t,
  }
}

export function bombPosition(origin: Position, velocity: Position, t: number, charged: boolean) {
  const point = arrowPosition(origin, velocity, t)
  if (!charged) point.y -= 0.5 * BOMB_GRAVITY * t * t
  return point
}

// An uphill throw from a tall rooftop can be airborne much longer than
// one from street level. Allow it to reach sea level before expiring.
export function bombLifetime({ origin, velocity, charged }: Bomb) {
  if (charged) return SUPER_BOMB_RANGE / SUPER_BOMB_SPEED
  const v = velocity.y
  return (v + Math.sqrt(v * v + 2 * BOMB_GRAVITY * Math.max(0, origin.y))) / BOMB_GRAVITY + 0.1
}

// The blade leaves the thrust at the right shoulder and sweeps one full turn.
export function spinProgress(t: number) {
  const u = Math.max(0, Math.min(1, (t - 0.4) / 0.48))
  return u * u * (3 - 2 * u)
}
export const sweepStart = 1.36
