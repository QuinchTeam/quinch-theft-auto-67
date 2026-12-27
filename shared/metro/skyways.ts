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
function rise(t: number, length: number, peak: number) {
  const ease = Math.min(length * 0.31, 68)
  const distance =
    t < ease
      ? (t * t) / (2 * ease)
      : t > length - ease
        ? length - ease - (length - t) ** 2 / (2 * ease)
        : t - ease * 0.5
  return streetHeight + ((peak - streetHeight) * distance) / (length - ease)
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
    add(start + t, rise(t, run, peak))
  }
  const flat = end - start - run * 2
  const m = Math.ceil(flat / 22)
  for (let i = 1; i < m; i++) add(start + run + (flat * i) / m, peak)
  for (let i = n; i >= 0; i--) {
    const t = (run * i) / n
    add(end - t, rise(t, run, peak))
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
    const s = Math.min(100, Math.max(0, (t - 0.25) * 200))
    points.push({ x, z, y: low + rise(s, 100, streetHeight + high - low) - streetHeight })
  }
  skyways.push({ name, points, width: 8.2, color, fork: [from, to] })
}
bend("Araw Interchange", -464, 1186, 134, -1, 1, central, rizal, 0xffde66)
bend("Luna Interchange", -1024, 1118, 128, -1, -1, kalayaan, bonifacio, 0x57dcea)
