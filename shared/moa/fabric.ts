import { lotDistance } from "../plots.js"
import { grid } from "../baguio/roads.js"
import { region, bounds, type Point, type Hole, type Wall } from "./plan.js"
import { levelY, mallX, mallZ, plaza } from "./site.js"

export type Finish =
  | "gallery"
  | "sky"
  | "asphalt"
  | "walk"
  | "park"
  | "garage"
  | "shell"
  | "window"
  | "rail"
  | "wall"
  | "parapet"
  | "column"
  | "escalator"
  | "ramp"
  | "guard"
  | "skylight"
  | "grass"
  | "bronze"
  | "stage"
  | "rink"
  | "ice"
  | "shutter"
  | "steps"
export type Piece = { solid: Wall; finish: Finish; shell: boolean }
export type Flight = Hole & { floor: number; direction: 1 | -1; drive: boolean; exterior: boolean }
// Face numbers follow Frame: -v, +u, +v, -u. Face zero is a real grip.
type Climb = boolean | NonNullable<Wall["climbFace"]>

// Hang signs from the next slab wherever possible. Only the open rooftop
// landings need posts through the player's path.
export function landingSigns(flight: Flight) {
  return [-1, 1].map((d) => {
    const floor = flight.floor + (d > 0 ? 1 : 0)
    const open =
      flight.exterior || floor === 7 || (floor === 4 && (Math.abs(flight.v) < 154 || flight.u > 132))
    const u = flight.u + (flight.w / 2 + 0.3) * flight.direction * d
    return { u, v: flight.v, h: levelY(floor), d, open, ceiling: levelY(floor + 1) - 0.38 }
  })
}

export function fabric() {
  const district = region()
  const pieces: Piece[] = []
  const streets = grid<Wall>(16)
  const flights: Flight[] = []
  function record(solid: Wall, finish: Finish, shell = false, drive = false) {
    pieces.push({ solid, finish, shell })
    if (drive) {
      const b = bounds(solid)
      streets.add(solid.x, solid.z, b.x + 0.1, b.z + 0.1, solid)
    }
    return solid
  }
  function box(
    finish: Finish,
    u: number,
    bottom: number,
    v: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    shell = false,
    climb: Climb = false,
  ) {
    const body = district.box(u, bottom, v, w, h, d, angle, climb !== false)
    if (typeof climb === "number") body.climbFace = climb
    return record(body, finish, shell)
  }
  function line(
    finish: Finish,
    a: Point,
    b: Point,
    base: number,
    h: number,
    d: number,
    shell = false,
    climb = false,
  ) {
    return record(district.span(a, b, base, h, d, climb), finish, shell)
  }
  // Cut the actual floor geometry and collision at the same apertures. A
  // lower floor can continue beneath a flight or be seen through a light well.
  function deck(finish: Finish, y: number, area: Hole, holes: Hole[] = [], drive = false) {
    let rects = [area]
    for (const gap of holes) {
      const next: Hole[] = []
      for (const r of rects) {
        const x = r.u - r.w / 2,
          X = x + r.w,
          z = r.v - r.d / 2,
          Z = z + r.d
        const l = Math.max(x, gap.u - gap.w / 2),
          right = Math.min(X, gap.u + gap.w / 2)
        const b = Math.max(z, gap.v - gap.d / 2),
          t = Math.min(Z, gap.v + gap.d / 2)
        if (l >= right || b >= t) {
          next.push(r)
          continue
        }
        function add(x1: number, x2: number, z1: number, z2: number) {
          if (x2 > x1 && z2 > z1) next.push({ u: (x1 + x2) / 2, v: (z1 + z2) / 2, w: x2 - x1, d: z2 - z1 })
        }
        add(x, l, z, Z)
        add(right, X, z, Z)
        add(l, right, z, b)
        add(l, right, t, Z)
      }
      rects = next
    }
    for (const { u, v, w, d } of rects) record(district.box(u, y - 0.38, v, w, 0.38, d), finish, true, drive)
  }
  function flight(u: number, v: number, floor: number, direction: 1 | -1, drive = false, exterior = false) {
    const w = drive ? 104 : 24,
      d = drive ? 13 : 6
    const start = levelY(floor),
      end = levelY(floor + 1)
    const fall: Flight = { u, v, floor, direction, w, d, drive, exterior }
    flights.push(fall)
    const a = { u: u - (direction * w) / 2, v },
      b = { u: u + (direction * w) / 2, v }
    record(
      district.slope(a, b, start, end, d, drive ? 0.42 : 0.24),
      drive ? "ramp" : "escalator",
      exterior,
      drive,
    )
    if (!drive)
      for (const sign of landingSigns(fall)) {
        district.box(sign.u, sign.h + 3.46, v, 0.32, 1.13, 6.58)
        if (sign.open)
          for (const side of [-1, 1]) district.box(sign.u, sign.h, v + side * 3.12, 0.21, 3.5, 0.21)
      }
    for (const s of [-1, 1]) {
      const v1 = v + s * (d / 2 - 0.1)
      const rail = drive ? 0.86 : 1.02
      record(
        district.slope({ ...a, v: v1 }, { ...b, v: v1 }, start + rail, end + rail, 0.2, rail + 0.04),
        "guard",
        exterior,
      )
      // The low end is a landing on the outgoing floor, but on the final
      // floor it must be guarded. Gaps beside a rising run get rails too.
      if (!exterior) box("rail", u, end, v + s * (d / 2 + 0.08), w, 1.1, 0.14)
    }
    return fall
  }
  function railing(h: Hole, y: number, exterior = false) {
    for (const s of [-1, 1]) {
      box("rail", h.u, y, h.v + (s * h.d) / 2, h.w, 1.12, 0.13, 0, exterior)
      box("rail", h.u + (s * h.w) / 2, y, h.v, 0.13, 1.12, h.d, 0, exterior)
    }
  }
  // Punch doorways and bridge connections through an edge in plan.
  function partition(
    finish: Finish,
    axis: "u" | "v",
    at: number,
    a: number,
    b: number,
    base: number,
    h: number,
    openings: number[][] = [],
    depth = 0.44,
    shell = false,
    climb: Climb = false,
    climbBase = base,
  ) {
    let start = a
    function panel(x1: number, x2: number) {
      if (x2 - x1 < 0.001) return
      const mid = (x1 + x2) / 2
      const panel =
        axis === "u"
          ? box(finish, mid, base, at, x2 - x1, h, depth, 0, shell, climb)
          : box(finish, at, base, mid, depth, h, x2 - x1, 0, shell, climb)
      if (panel.climb) panel.climbBase = climbBase
    }
    for (const [x, w] of openings) {
      panel(start, Math.min(x - w / 2, b))
      start = Math.max(start, x + w / 2)
    }
    panel(start, b)
  }

  function roadTop(x: number, z: number, feet = plaza) {
    if (x < mallX - 342 || x > mallX + 488 || Math.abs(z - mallZ) > 352) return -Infinity
    let best = -Infinity
    for (const s of streets.near(x, z)) {
      if (s.bottom > feet + 0.54 || lotDistance(s, x, z) > 1e-6) continue
      const top = s.slope ? s.y + s.slope * ((x - s.x) * s.cos + (z - s.z) * s.sin) : s.y
      if (top <= feet + 0.54 && top > best) best = top
    }
    return best
  }
  return { pieces, solids: district.solids, flights, box, line, deck, flight, railing, partition, roadTop }
}
export type Survey = ReturnType<typeof fabric>
