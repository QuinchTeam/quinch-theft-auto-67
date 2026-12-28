import { region } from "./plan.js"
import { levelY } from "./site.js"

// In both wings the local Z axis runs from the lobby towards the screen.
// Rotating the south rooms also keeps projected images the right way round.
export type Wing = 1 | -1
type Format = "cinema" | "imax" | "club"
export type Auditorium = {
  number: number
  floor: number
  side: Wing
  u: number
  front: number
  width: number
  depth: number
  format: Format
}

const zone = region()
export const cinemaSolids = zone.solids
export const cinemaLobbies = [
  { side: 1, floor: 1, name: "SM CINEMA", desk: "POPCORN CLUB" },
  { side: 1, floor: 2, name: "IMAX", desk: "SNACK TIME" },
  { side: 1, floor: 3, name: "DIRECTORS CLUB", desk: "LOUNGE" },
  { side: -1, floor: 1, name: "SM CINEMA", desk: "POPCORN CLUB" },
  { side: -1, floor: 2, name: "GAME ZONE", desk: "PRIZES" },
  { side: -1, floor: 3, name: "SM GAME PARK", desk: "SHOE RENTAL" },
] as const
export type CinemaLobby = (typeof cinemaLobbies)[number]
export const lobbyPlanters = [
  [162, 159],
  [162, 185],
  [212, 161],
  [234, 161],
  [272, 161],
] as const
export const lobbySeats = [
  [161, 167],
  [161, 177],
  [244, 185],
  [267, 185],
] as const
export const stanchions = [202.06, 205.8, 209.54, 241, 246.5, 252, 257.5, 263]
for (const { side, floor } of cinemaLobbies) {
  const y = levelY(floor)
  zone.box(185, y, side * 154.23, 58, 7.62, 0.46)
  zone.box(254, y, side * 154.23, 44, 7.62, 0.46)
  zone.box(223, y + 5.04, side * 154.23, 18, 2.58, 0.46)
  zone.box(252, y, side * 162, 27.8, 1.27, 6.9)
  zone.box(252, y + 1.27, side * 158.78, 27.8, 4.61, 0.46)
  zone.box(205.8, y, side * 162, 8.44, 1.27, 6.9)
  zone.box(205.8, y + 1.27, side * 158.78, 8.44, 4.61, 0.46)
  for (const [u, v] of lobbyPlanters) zone.box(u, y, side * v, 1.84, 1.1, 1.84)
  for (const [u, v] of lobbySeats)
    zone.box(u, y, side * v, u === 161 ? 1.3 : 6.44, 1.05, u === 161 ? 6.44 : 1.3)
  for (const u of stanchions) zone.box(u, y, side * 167.99, 0.188, 1.073, 3.974)
}

export const auditoriums: Auditorium[] = []
function screen(side: Wing, floor: number, u: number, width: number, format: Format = "cinema") {
  const imax = format === "imax"
  auditoriums.push({
    number: auditoriums.length + 1,
    side,
    floor,
    u,
    width,
    format,
    front: imax ? 193.55 : 191,
    depth: imax ? 44.9 : 56.7,
  })
}
for (const u of [176, 216, 256]) screen(1, 1, u, 39.6)
screen(1, 2, 189, 46.9, "imax")
for (const u of [232, 261]) screen(1, 2, u, 28.6)
for (const u of [232, 261]) screen(1, 3, u, 28.6, "club")
for (const u of [176, 216, 256]) screen(-1, 1, u, 39.6)
for (const u of [176, 216]) screen(-1, 2, u, 39.6)

export function seatPlan({ width, depth, format }: Auditorium) {
  const club = format === "club",
    imax = format === "imax"
  const count = club ? 7 : 10
  const pitch = (depth - (imax ? 15 : 21)) / count
  const bank = width * 0.5 - 6.7
  return {
    count,
    pitch,
    bank,
    seats: Math.floor(bank / (club ? 1.42 : 1.04)),
    center: bank / 2 + 2.3,
    rise: imax ? 0.27 : 0.175,
  }
}

for (const hall of auditoriums) {
  const { u, side, floor, front, depth, width, format } = hall
  const y = levelY(floor),
    h = format === "imax" ? 15.62 : 7.62
  const row = seatPlan(hall)
  for (const s of [-1, 1]) {
    zone.box(u + s * (width / 2 - 0.22), y, side * (front + depth / 2), 0.44, h, depth)
    zone.box(u + s * (width / 4 + 1.5), y, side * (front + 0.22), width / 2 - 3, h, 0.44)
    // Two blocks, a central aisle and side exits. Leave enough room
    // between individual rows to pass behind a chair.
    const x = u + s * row.center
    for (let i = 0; i < row.count; i++) {
      const z = front + 6 + i * row.pitch,
        rise = (row.count - i) * row.rise
      zone.box(x, y, side * (z + row.pitch / 2), row.bank, rise, row.pitch)
      zone.box(x, y + rise, side * (z + 0.79), row.bank, 1.25, 1.24)
    }
  }
  zone.box(u, y + 4.75, side * (front + 0.22), 6, h - 4.75, 0.44)
  zone.box(u, y, side * (front + depth - 0.22), width, h, 0.44)
  zone.box(u, y, side * (front + depth - 2.1), width - 2.4, 0.77, 3.32)
}

// The double-height theatre encloses the entire cut-out. A waist-high
// balustrade stands on the L3 landing in front of its viewing window.
zone.box(189, levelY(3), 192.86, 44, 1.17, 0.16)
export const imaxDome = { u: 189, v: 216, radius: 28.8, base: levelY(4), height: 26 }
for (let layer = 0; layer < 6; layer++) {
  const { radius, height, base, u, v } = imaxDome
  const low = layer === 0 ? 0 : 5 + ((height - 5) * (layer - 1)) / 5
  const top = 5 + ((height - 5) * layer) / 5
  const r = layer ? (radius - 1.2) * Math.sqrt(1 - ((layer - 0.5) / 5) ** 2) : radius
  const n = layer ? 16 : 36,
    depth = (2 * r) / n
  for (let i = 0; i < n; i++) {
    const z = (i + 0.5) * depth - r
    zone.box(u, base + low, v + z, 2 * Math.sqrt(r * r - z * z), top - low, depth)
  }
}

export const bowling = { u: 186.5, v: -216, floor: 3, lanes: 16, spacing: 3.22 }
export const laneOffset = (i: number) => (i - (bowling.lanes - 1) / 2) * bowling.spacing
const lanesY = levelY(bowling.floor)
zone.box(bowling.u, lanesY, -245.55, 58.5, 7.62, 3.9)
for (let i = 0; i < bowling.lanes; i += 2) {
  const x = bowling.u + laneOffset(i + 0.5)
  zone.box(x, lanesY, -211.9, 0.95, 0.96, 3.76)
  zone.box(x, lanesY, -205.52, 4.92, 1.12, 1.25)
}

export const gameRooms = [
  { u: 256, v: -218, floor: 2, width: 38, name: "GAME ZONE" },
  { u: 247, v: -218, floor: 3, width: 56, name: "ARCADE" },
] as const
export type GameRoom = (typeof gameRooms)[number]
export type Game = "cabinet" | "rally" | "prizes" | "hockey" | "pool" | "dance"
export function gameStations(room: GameRoom) {
  const rows: { x: number; z: number; w: number; d: number; game: Game }[] = []
  const banks = room.floor === 2 ? 4 : 6
  const line: Game[] = ["cabinet", "rally", "prizes", "dance", "hockey", "pool"]
  for (let i = 0; i < banks; i++)
    for (let j = 0; j < 4; j++) {
      const x = (i - (banks - 1) / 2) * 8.37
      const z = 18 - j * 12.38
      const game = line[(i + j * 2 + room.floor) % line.length]
      const [w, d] = {
        cabinet: [5.4, 1.52],
        rally: [4.56, 4.22],
        prizes: [4.94, 1.87],
        dance: [4.46, 1.54],
        hockey: [2.46, 4.98],
        pool: [2.46, 4.98],
      }[game]
      rows.push({ x, z, w, d, game })
    }
  return rows
}

for (const room of gameRooms) {
  const y = levelY(room.floor)
  zone.box(room.u - room.width / 2, y, room.v, 0.46, 7.62, 57.9)
  for (const { x, z, w, d, game } of gameStations(room)) {
    const h = game === "hockey" || game === "pool" ? 0.95 : 3.14
    zone.box(room.u + x, y, room.v + z, w, h, d)
  }
}
