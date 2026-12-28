import type { Survey } from "./fabric.js"
import type { Hole } from "./plan.js"
import { basement, canopyY, levelY, plaza } from "./site.js"

export const ends = [-1, 1] as const
export const mainDoors = [
  [-111, 12],
  [-53, 12],
  [0, 12],
  [53, 12],
  [111, 12],
]
export const links = [-138, -70, 70, 138]
export const southWalk = { u: -183.5, v: -138, w: 103, d: 9.4 }
export const musicHall = { u: 246, v: 0, w: 42, d: 48 }
export const skylights: Hole[] = [
  { u: -106, v: 0, w: 43, d: 24 },
  ...ends.map((s) => ({ u: -59, v: 32 * s, w: 20, d: 48 })),
]
export const wells: Hole[] = [...skylights, ...ends.map((s) => ({ u: 42, v: 32 * s, w: 16, d: 40 }))]

export function galleries(p: Survey) {
  const { box, partition, deck, flight, railing } = p
  const holes = Array.from({ length: 8 }, () => [] as Hole[])
  function stack(u: number, v: number, first: number, last: number, direction: 1 | -1, drive = false) {
    for (let floor = first; floor < last; floor++) {
      const f = flight(u, v, floor, direction, drive)
      holes[floor + 1].push(f)
      if (floor + 1 === last) box("rail", u - direction * (f.w / 2 + 0.1), levelY(last), v, 0.16, 1.14, f.d)
    }
  }
  for (const s of ends) {
    // Escalators beside each light well, and through each department store.
    stack(-88, s * 32, 1, 3, 1)
    stack(86, s * 48, 1, 3, -1)
    for (const side of ends) {
      stack(62 * side, s * 97, 0, 4, side)
      stack(70 * side, s * 196, 0, 4, side)
    }
    stack(183, s * 172, 1, 4, 1)
    stack(221, s * 96, 1, 4, s)
    stack(0, s * 239, 0, 7, 1, true)
    stack(-97, s * 252, 0, 7, 1)
    stack(97, s * 252, 0, 7, -1)
  }
  // Sunken public parking extends under the galleries and outdoor streets.
  deck("garage", basement, { u: 0, v: 0, w: 258, d: 532 }, [], true)
  for (const s of ends) {
    box("wall", s * 129, basement, 0, 0.5, plaza - basement, 532)
    box("wall", 0, basement, s * 266, 258, plaza - basement, 0.5)
  }
  deck("gallery", plaza, { u: 0, v: 0, w: 264, d: 244 }, holes[1], true)
  deck("gallery", plaza, { u: 216, v: 0, w: 120, d: 496 }, [], true)
  // Each open air lane has a deck above it, linking all four wings.
  for (let floor = 1; floor <= 4; floor++) {
    const y = levelY(floor),
      roof = floor === 4
    const cut = holes[floor]
    if (floor > 1) {
      deck(roof ? "sky" : "gallery", y, { u: 0, v: 0, w: 264, d: 244 }, [
        ...cut,
        ...(roof ? skylights : wells),
      ])
      for (const h of roof ? skylights : wells) {
        railing(h, y, roof)
        if (roof) box("skylight", h.u, y - 0.18, h.v, h.w, 0.18, h.d, 0, true)
      }
      // The IMAX room rises through the third level.
      const cinema = { u: 189, v: 216, w: 46, d: 44 }
      deck(roof ? "sky" : "gallery", y, { u: 216, v: 0, w: 120, d: 496 }, [
        ...cut,
        musicHall,
        ...(floor === 3 ? [cinema] : []),
      ])
      railing(musicHall, y, roof)
      if (roof) box("skylight", musicHall.u, y - 0.18, 0, musicHall.w, 0.18, musicHall.d, 0, true)
      for (const v of links) {
        deck(roof ? "sky" : "gallery", y, { u: 144, v, w: 24, d: 16 })
        for (const s of ends) box("rail", 144, y, v + 8 * s, 24, 1.2, 0.18, 0, true)
      }
    }
    const ramp = floor === 1
    for (const s of ends) {
      deck(ramp ? "walk" : roof ? "sky" : "gallery", y, { u: 0, v: s * 138, w: 264, d: 32 }, [], ramp)
      deck(roof ? "garage" : "gallery", y, { u: 0, v: s * 188, w: 264, d: 68 }, cut, true)
      deck("garage", y, { u: 0, v: s * 246, w: 264, d: 48 }, cut, true)
      if (!ramp) {
        const h = roof ? 1.16 : 7.62
        const exit = s < 0 && floor === 2 ? [[southWalk.v, southWalk.d]] : []
        partition("rail", "v", -132, s * 138 - 16, s * 138 + 16, y, 1.15, exit, 0.15, true)
        partition("rail", "v", 132, s * 138 - 16, s * 138 + 16, y, 1.15, [[s * 138, 16]], 0.15, true)
        // A glazed bridge crosses the roadway even in the rainy season.
        if (!roof)
          for (const v of [s * 70, s * 138])
            for (const edge of ends) box("window", 144, y + 1.2, v + 8 * edge, 24, h - 1.2, 0.12, 0, true)
      }
    }
  }
  // Three additional open decks, including the solar roofs.
  for (let floor = 5; floor <= 7; floor++)
    for (const s of ends)
      deck("garage", levelY(floor), { u: 0, v: 212 * s, w: 264, d: 116 }, holes[floor], true)

  // The cut to B1 ends behind the apron of the street.
  for (const s of ends) {
    deck("asphalt", plaza, { u: 0, v: 276 * s, w: 264, d: 12 }, [], true)
    deck("asphalt", plaza, { u: 138 * s, v: 0, w: 12, d: 564 }, [], true)
  }

  for (let floor = 1; floor <= 4; floor++) {
    const y = levelY(floor),
      roof = floor === 4
    const front = roof ? "rail" : "window",
      height = roof ? 1.12 : 8
    const west = (f: number) =>
      f === 1
        ? [
            [-70, 12],
            [0, 23],
            [70, 12],
          ]
        : f === 4
          ? [
              [-42.5, 5],
              [0, 22],
              [42.5, 5],
            ]
          : []
    // Only the open side of a window offers a grip. The west facade is
    // covered by the street ribbons, and both cross streets have ceilings.
    partition(front, "v", -132, -122, 122, y, height, west(floor), 0.42, true)
    partition(
      front,
      "v",
      132,
      -122,
      122,
      y,
      height,
      floor === 1
        ? [
            [-70, 16],
            [0, 14],
            [70, 16],
          ]
        : [
            [-70, 16],
            [70, 16],
          ],
      0.42,
      true,
      roof ? false : 1,
    )
    for (const s of ends) {
      partition(
        front,
        "u",
        122 * s,
        -132,
        132,
        y,
        height,
        roof
          ? [
              [-48, 18],
              [48, 18],
            ]
          : mainDoors,
        0.42,
        true,
      )
      partition(
        roof ? "parapet" : "window",
        "u",
        154 * s,
        -132,
        132,
        y,
        roof ? 1.2 : 8,
        roof
          ? [
              [-98, 12],
              [0, 12],
              [98, 12],
            ]
          : mainDoors,
        0.44,
        true,
      )
      if (!roof)
        partition(
          "wall",
          "u",
          222 * s,
          -132,
          132,
          y,
          8,
          [
            [-98, 12],
            [0, 12],
            [98, 12],
          ],
          0.46,
        )
      const gap = floor === 1 ? [[176 * s, 12]] : []
      for (const edge of ends)
        if (!roof)
          partition(
            "window",
            "v",
            edge * 132,
            188 * s - 34,
            188 * s + 34,
            y,
            8,
            gap,
            0.42,
            true,
            edge < 0 ? 3 : 1,
            edge < 0 && floor === 1 ? canopyY : y,
          )
    }
    const bays = links.map((v) => [v, 16])
    partition(
      front,
      "v",
      156,
      -248,
      248,
      y,
      height,
      floor === 1 ? [...bays.slice(0, 2), [0, 14], ...bays.slice(2)] : bays,
      0.42,
      true,
      roof ? false : 3,
    )
    const bayDoors =
      floor === 1
        ? [
            [-176, 12],
            [-138, 16],
            [-70, 14],
            [0, 42],
            [70, 14],
            [138, 16],
            [176, 12],
          ]
        : []
    partition(front, "v", 276, -248, 248, y, height, bayDoors, 0.42, true, roof ? false : 1)
    for (const s of ends)
      partition(front, "u", 248 * s, 156, 276, y, height, [], 0.42, true, roof ? false : s > 0 ? 2 : 0)
  }
  for (let floor = 1; floor <= 7; floor++) {
    const y = levelY(floor)
    for (const s of ends) {
      const entry =
        floor === 1
          ? [
              [-75, 17],
              [75, 17],
            ]
          : []
      partition("parapet", "u", 270 * s, -132, 132, y, 1.13, entry, 0.46, true)
      if (floor > 4) box("parapet", 0, y, 154 * s, 264, 1.13, 0.46, 0, true)
      const span = floor > 3 ? 116 : 48
      for (const side of ends) {
        const from = side * 132
        box("parapet", from, y, s * (270 - span / 2), 0.48, 1.13, span, 0, true)
      }
    }
  }
  // Structural piers extend all the way up each open parking facade.
  for (const s of ends) {
    for (const u of [-131, -111, -91, -58, -35, -12, 12, 35, 58, 91, 111, 131]) {
      box("column", u, plaza, 269.85 * s, 1.1, 48, 1.08, 0, true, s > 0 ? 2 : 0)
      box("column", u, levelY(4), 154.15 * s, 1.1, 24, 1.08, 0, true, s > 0 ? 0 : 2)
    }
    for (const side of ends) {
      for (const v of [225, 244, 260]) {
        const column = box("column", side * 132, plaza, v * s, 1.12, 48, 1.08, 0, true, side > 0 ? 1 : 3)
        if (side < 0 && v < 255) column.climbBase = canopyY
      }
      for (const v of [164, 181, 199, 216])
        box("column", side * 132, levelY(4), v * s, 1.12, 24, 1.08, 0, true, side > 0 ? 1 : 3)
    }
  }
}
