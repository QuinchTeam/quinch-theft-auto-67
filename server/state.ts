import { schema, t, type SchemaType } from "@colyseus/schema"
import { defaultCharacter, defaultSkin, type Character, type Skin } from "../shared/characters.js"
import type { ChatKind } from "../shared/social.js"
import { maxHealth } from "../shared/battle.js"
import type { Rune, RuneBuff } from "../shared/runes.js"
import type { RideKey } from "../shared/by-the-bay/rides.js"
import type { VehicleKind } from "../shared/driving.js"
import type { BossKind, BossMove, HazardKind } from "../shared/bosses.js"
import type { FishBuff, Rarity } from "../shared/fish.js"

export const Player = schema(
  {
    name: t.string(),
    health: t.number().default(maxHealth),
    maxHealth: t.number().default(maxHealth),
    shield: t.number().default(0),
    hitsTaken: t.number().default(0),
    shieldHit: t.boolean().default(false),
    mini: t.string<Rune | "">().default(""),
    superRune: t.string<Rune | "">().default(""),
    extra: t.string<Rune | "">().default(""),
    buff: t.string<RuneBuff | "">().default(""),
    buffMs: t.number().default(0),
    skyMs: t.number().default(0),
    sniperMs: t.number().default(0),
    dashMs: t.number().default(0),
    slowMs: t.number().default(0),
    stacks: t.number().default(0),
    stackMs: t.number().default(0),
    editMs: t.number().default(0),
    kills: t.number().default(0),
    deaths: t.number().default(0),
    healing: t.boolean().default(false),
    recallMs: t.number().default(0),
    teleports: t.number().default(0),
    x: t.number(),
    z: t.number(),
    stance: t.string(),
    sprint: t.boolean(),
    jump: t.number(),
    lift: t.number(),
    dive: t.number().default(0),
    climbing: t.boolean(),
    car: t.string().default(""),
    leavingCar: t.boolean().default(false),
    ride: t.string<RideKey | "">().default(""),
    rideSeat: t.number().default(-1),
    ridingLift: t.boolean().default(false),
    liftCall: t.boolean().default(false),
    stamps: t.number().default(0),
    weapon: t.number(),
    // Replicate only the visible item and action. The bag and wallet are private.
    held: t.string().default(""),
    activity: t.string<"" | "fishing" | "bite" | "eating" | "cooking">().default(""),
    activityMs: t.number().default(0),
    floatX: t.number().default(0),
    floatY: t.number().default(0),
    floatZ: t.number().default(0),
    approach: t.number().default(0),
    biteRarity: t.string<Rarity | "">().default(""),
    foodBuff: t.string<FishBuff | "">().default(""),
    foodBuffMs: t.number().default(0),
    aiming: t.boolean(),
    spinning: t.boolean().default(false),
    stunned: t.boolean().default(false),
    burning: t.boolean().default(false),
    yaw: t.number(),
    pitch: t.number(),
    character: t.string<Character>().default(defaultCharacter),
    skin: t.string<Skin>().default(defaultSkin),
    micOn: t.boolean().default(false),
  },
  "Player",
)

export type Player = SchemaType<typeof Player>

export const Car = schema(
  {
    kind: t.string<VehicleKind>().default("car"),
    x: t.number(),
    y: t.number().default(0),
    z: t.number(),
    vy: t.number().default(0),
    airborne: t.boolean().default(false),
    submerged: t.boolean().default(false),
    yaw: t.number(),
    speed: t.number(),
    steer: t.number(),
    driver: t.string(),
    frontRight: t.string().default(""),
    rearLeft: t.string().default(""),
    rearRight: t.string().default(""),
    paint: t.number(),
    braking: t.boolean(),
    exiting: t.boolean(),
  },
  "Car",
)
export type Car = SchemaType<typeof Car>

export const ChatLine = schema(
  {
    name: t.string(),
    kind: t.string<ChatKind>(),
    text: t.string(),
  },
  "ChatLine",
)
export type ChatLine = SchemaType<typeof ChatLine>

export const Boss = schema(
  {
    kind: t.string<BossKind>().default("ogre"),
    x: t.number().default(0),
    y: t.number().default(0),
    z: t.number().default(0),
    yaw: t.number().default(0),
    health: t.number().default(0),
    move: t.string<BossMove>().default("idle"),
    progress: t.number().default(0),
    windup: t.number().default(0),
    tx: t.number().default(0),
    ty: t.number().default(0),
    tz: t.number().default(0),
    radius: t.number().default(0),
    target: t.string().default(""),
    immune: t.boolean().default(false),
    enraged: t.boolean().default(false),
    revived: t.boolean().default(false),
    respawnAt: t.number().default(0),
  },
  "Boss",
)
export type Boss = SchemaType<typeof Boss>

export const Hazard = schema(
  {
    boss: t.string<BossKind>().default("ogre"),
    kind: t.string<HazardKind>().default("bullet"),
    x: t.number().default(0),
    y: t.number().default(0),
    z: t.number().default(0),
    yaw: t.number().default(0),
    pitch: t.number().default(0),
    health: t.number().default(0),
    target: t.string().default(""),
  },
  "Hazard",
)
export type Hazard = SchemaType<typeof Hazard>

export const WorldState = schema(
  {
    players: t.map(Player),
    bosses: t.map(Boss),
    hazards: t.map(Hazard),
    cars: t.map(Car),
    chat: t.map(ChatLine),
    chatSequence: t.number().default(0),
    liftHeight: t.number().default(0),
    liftDoors: t.number().default(1),
    liftMoving: t.boolean().default(false),
    paradeTime: t.number().default(0),
    parkTime: t.number().default(0),
    seaTime: t.number().default(0),
    installations: t.map("number"),
    drift: t.map("number"),
    footballU: t.number().default(0),
    footballV: t.number().default(0),
    footballLift: t.number().default(0),
    fireLit: t.boolean(),
    dayTick: t.number().default(0),
  },
  "WorldState",
)

export type WorldState = SchemaType<typeof WorldState>
