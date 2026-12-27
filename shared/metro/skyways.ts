import { streetHeight } from "./estero.js"

export type RoutePoint = { x: number; z: number; y: number }
export type Skyway = {
  name: string
  width: number
  color: number
  points: RoutePoint[]
  // The two main roads at the first and last point of a curved connector.
  fork: false | [Skyway, Skyway]
}

export const skyways: Skyway[] = []
// Each slope blends into its apron and crest over a circular-looking easing
// section. A vehicle has one continuous tangent when it leaves the surface.
function rise(t: number, length: number, gain: number, toe = Math.min(length * 0.31, 68), crest = toe) {
  const run = length - (toe + crest) * 0.5
  const distance =
    t < toe ? (t * t) / (2 * toe) : t > length - crest ? run - (length - t) ** 2 / (2 * crest) : t - toe * 0.5
  return (gain * distance) / run
}
function expressway(
  name: string,
  fixed: number,
  north: boolean,
  start: number,
  end: number,
  run: number,
  peak: number,
  width: number,
  color: number,
) {
  const points: RoutePoint[] = []
  function add(s: number, y: number) {
    points.push(north ? { x: fixed, z: s, y } : { x: s, z: fixed, y })
  }
  const n = Math.ceil(run / 6)
  for (let i = 0; i <= n; i++) {
    const t = (run * i) / n
    add(start + t, streetHeight + rise(t, run, peak - streetHeight))
  }
  const flat = end - start - run * 2
  const m = Math.ceil(flat / 22)
  for (let i = 1; i < m; i++) add(start + run + (flat * i) / m, peak)
  for (let i = n; i >= 0; i--) {
    const t = (run * i) / n
    add(end - t, streetHeight + rise(t, run, peak - streetHeight))
  }
  const road: Skyway = { name, width, color, points, fork: false }
  skyways.push(road)
  return road
}
export const central = expressway("Mabuhay Skyway", 1320, false, -1510, -88, 310, 42, 15, 0xff5cac)
export const rizal = expressway("Rizal Highline", -598, true, 760, 1790, 354, 64, 14, 0x22efd4)
export const bonifacio = expressway("Andres Viaduct", -1152, true, 769, 1799, 216, 31, 11, 0xff9a48)
export const magallanes = expressway("Silangan Flyover", -310, true, 763, 1792, 307, 48, 10, 0xffcd58)
export const kalayaan = expressway("Kalayaan Link", 990, false, -1513, -90, 164, 18.2, 7.9, 0x9d99ff)
export const northLine = expressway("Hilagang Express", 1650, false, -1508, -87, 381, 56, 7.9, 0x48cbff)

// Tangential quarter turns join two separate levels without flattening
// the street below. Leave the inside parapet open at each merge.
function bend(
  name: string,
  cx: number,
  cz: number,
  r: number,
  sx: number,
  sz: number,
  from: Skyway,
  to: Skyway,
  width: number,
  color: number,
) {
  const points: RoutePoint[] = []
  const low = Math.max(...from.points.map((p) => p.y))
  const high = Math.max(...to.points.map((p) => p.y))
  for (let i = 0; i <= 32; i++) {
    const t = i / 32,
      angle = (t * Math.PI) / 2
    const x = cx + sx * r * Math.sin(angle)
    const z = cz + sz * r * Math.cos(angle)
    // The overlapping quarters share exactly the same elevation so the
    // chassis can cross either seam without striking a second drive surface.
    // Of the middle sixteen chords, ease into the climb over one and
    // round off the crest over nine. At 42 m/s gravity can still follow
    // the curve, with Araw's peak grade held close to 30 percent.
    const s = Math.min(16, Math.max(0, i - 8))
    points.push({ x, z, y: low + rise(s, 16, high - low, 1, 9) })
  }
  skyways.push({ name, points, width, color, fork: [from, to] })
}
// Araw must clear the Mabuhay curb lane before the first rising slab.
bend("Araw Interchange", -464, 1186, 134, -1, 1, central, rizal, 8.7, 0xffde66)
bend("Luna Interchange", -1024, 1118, 128, -1, -1, kalayaan, bonifacio, 9.2, 0x57dcea)

// A wider turn needs the same shoulder on the through road while merging.
// Taper back to the normal section well before the ramps, where widening
// the deck would pinch the two surface lanes on Kalayaan.
export function mergeWidth(road: Skyway, x: number, z: number) {
  let width = road.width
  for (const turn of skyways) {
    if (!turn.fork || turn.width <= width || !turn.fork.includes(road)) continue
    const join = turn.fork[0] === road ? turn.points[0] : turn.points.at(-1)!
    const distance = Math.hypot(x - join.x, z - join.z)
    const taper = Math.max(0, Math.min(1, (200 - distance) / 120))
    width = Math.max(width, road.width + (turn.width - road.width) * taper)
  }
  return width
}
