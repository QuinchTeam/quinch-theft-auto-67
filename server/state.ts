import { schema, t, type SchemaType } from "@colyseus/schema"
import { defaultCharacter, type Character } from "../shared/characters.js"

export const Player = schema(
  {
    name: t.string(),
    x: t.number(),
    z: t.number(),
    stance: t.string(),
    sprint: t.boolean(),
    jump: t.number(),
    lift: t.number(),
    climbing: t.boolean(),
    car: t.string().default(""),
    ridingLift: t.boolean().default(false),
    liftCall: t.boolean().default(false),
    stamps: t.number().default(0),
    weapon: t.number(),
    aiming: t.boolean(),
    yaw: t.number(),
    pitch: t.number(),
    character: t.string<Character>().default(defaultCharacter),
  },
  "Player",
)

export type Player = SchemaType<typeof Player>

export const Car = schema(
  {
    x: t.number(),
    z: t.number(),
    yaw: t.number(),
    speed: t.number(),
    steer: t.number(),
    driver: t.string(),
    paint: t.number(),
    braking: t.boolean(),
    exiting: t.boolean(),
  },
  "Car",
)
export type Car = SchemaType<typeof Car>

export const WorldState = schema(
  {
    players: t.map(Player),
    cars: t.map(Car),
    liftHeight: t.number().default(0),
    liftDoors: t.number().default(1),
    liftMoving: t.boolean().default(false),
    paradeTime: t.number().default(0),
    installations: t.map("number"),
    fireLit: t.boolean(),
  },
  "WorldState",
)

export type WorldState = SchemaType<typeof WorldState>
