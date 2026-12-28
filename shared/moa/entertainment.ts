import { region } from "./plan.js"
import { levelY, plaza } from "./site.js"

const { box, solids } = region()
export const entertainmentSolids = solids
export const performanceY = plaza + 0.93
export const gardenY = levelY(4)
export type FixtureKind =
  | "chair"
  | "keys"
  | "guitars"
  | "amp"
  | "microphone"
  | "drums"
  | "lineArray"
  | "truss"
  | "screen"
  | "palm"
  | "bed"
  | "sofa"
  | "table"
  | "post"
  | "sail"
  | "sculpture"
  | "pedestal"
  | "bar"
  | "pergola"
  | "stool"
  | "deck"
  | "step"
  | "rail"
  | "scope"
export type Fixture = {
  kind: FixtureKind
  u: number
  v: number
  y: number
  w: number
  d: number
  h: number
  angle: number
  variant: number
}
export type Venue = {
  name: string
  u: number
  v: number
  y: number
  radius: number
  zone: "inside" | "roof"
  fixtures: Fixture[]
}
export const venues: Venue[] = []

// The same local fixture describes its solid and the model drawn on top.
// Upper trusses, awnings and planters have their own finite undersides.
function venue(name: string, u: number, v: number, radius: number, indoor = false) {
  const fixtures: Fixture[] = []
  venues.push({
    name,
    u,
    v,
    y: indoor ? plaza + 7.3 : gardenY,
    radius,
    zone: indoor ? "inside" : "roof",
    fixtures,
  })
  return (
    kind: FixtureKind,
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    variant = 0,
  ) => {
    fixtures.push({ kind, u, y, v, w, h, d, angle, variant })
    box(u, y, v, w, h, d, angle)
  }
}
type Place = ReturnType<typeof venue>
const sides = [-1, 1] as const
const Y = gardenY,
  T = performanceY

// The mall supplies the stage, four centre steps and stepped side terraces.
// The two front rows stop well short of the edges of the central stairs.
{
  const put = venue("Music Hall • floor seats", 242, 0, 22, true)
  for (const s of sides)
    for (let i = 0; i < 4; i++)
      for (const z of [7.65, 16.1]) {
        put("chair", 239 + 1.82 * i, plaza, s * z, 0.79, 1.06, 6.41, 0, i)
      }
}
{
  const put = venue("Music Hall • concert rig", 256, 0, 16, true)
  put("screen", 261.93, T, 0, 0.93, 9.44, 19.38)
  for (const s of sides) {
    for (const x of [251, 260.83]) put("truss", x, T, 10.6 * s, 0.76, 10.44, 0.76)
    put("truss", 255.91, T + 10.44, 10.6 * s, 10.59, 0.76, 0.76)
    put("lineArray", 250.91, T, s * 8.76, 1.29, 4.86, 1.66)
  }
  for (const x of [251, 260.83]) put("truss", x, T + 10.44, 0, 21.96, 0.76, 0.76, Math.PI / 2)
}
{
  const put = venue("Music Hall • instruments", 256, 0, 13, true)
  put("drums", 258.57, T, 0, 3.46, 2.17, 4.63)
  put("keys", 255.36, T, -5.92, 1.08, 1.16, 2.88, -0.19)
  put("stool", 256.61, T, -5.68, 0.78, 0.81, 0.78)
  put("guitars", 254.93, T, 5.63, 0.93, 1.81, 2.27, 0.23)
  for (const s of sides) put("amp", 258.55, T, s * 6.87, 1.42, 1.37, 2.13)
  put("microphone", 252.37, T, -1.52, 0.19, 1.76, 0.19)
}

function palm(put: Place, u: number, v: number, i = 0) {
  put("bed", u, Y, v, 3.2, 0.98, 3.2, 0, i)
  put("palm", u, Y + 0.97, v, 0.52, 5.18, 0.52, 0, i)
}
function cornerSet(put: Place, u: number, v: number, variant: number, halfDepth = 13.6) {
  for (const s of sides)
    for (const k of sides) palm(put, u + s * 10.8, v + k * halfDepth, variant + (k + s + 2) / 2)
}

for (const s of sides) {
  const label = s > 0 ? "North" : "South"
  const u = 182,
    v = s * 33
  const put = venue(label + " sea garden", u, v, 27)
  cornerSet(put, u, v, s + 1, 17.5)
  put("pedestal", u, Y, v, 6.61, 1.12, 6.61)
  put("sculpture", u, Y + 1.12, v, 5.57, 8.24, 5.57, 0, s > 0 ? 0 : 1)
  for (const k of sides) {
    put("sofa", u + k * 9, Y, v, 6.64, 1.16, 1.34, (k * Math.PI) / 2, 1)
    put("bed", u + k * 12.4, Y, v, 2.72, 0.93, 11, 0, 1)
  }

  const shade = venue(label + " sail terrace", 249, s * 44, 25)
  for (const k of sides) {
    palm(shade, 249 + k * 15.2, s * 44, 1)
    shade("sofa", 249 + 8.7 * k, Y, s * 44, 7.34, 1.11, 1.74, (k * Math.PI) / 2, s > 0 ? 0 : 2)
    shade("table", 249 + 5.6 * k, Y, s * 44, 1.44, 0.59, 4.72)
    for (const n of sides) shade("post", 249 + 10.6 * k, Y, s * 44 + n * 8.1, 0.28, 5.11, 0.28)
  }
  shade("sail", 249, Y + 4.48, s * 44, 21.2, 0.64, 16.2, 0, s > 0 ? 0 : 1)

  for (const x of [179, 255]) {
    const grove = venue(label + " promenade " + x, x, 101 * s, 27)
    cornerSet(grove, x, 101 * s, x === 179 ? 1 : 3)
    for (const k of sides) {
      grove("bed", x + 9.91 * k, Y, 101 * s, 2.91, 1.07, 14.96, 0, k > 0 ? 1 : 2)
      grove("sofa", x + 7.42 * k, Y, 101 * s, 6.3, 1.08, 1.42, (k * Math.PI) / 2, 2)
    }
    grove("bed", x, Y, 101 * s, 6.11, 0.82, 5.89, 0, 2)
  }
  const deck = venue(label + " outlook", 245, s * 169, 31)
  for (const k of sides) {
    palm(deck, 245 + 16.1 * k, 169 * s, 3)
    deck("sofa", 245 + 7 * k, Y, 169 * s, 7.74, 1.17, 1.54, s > 0 ? 0 : Math.PI, 1)
    deck("bed", 245 + 7 * k, Y, 169 * s - 2 * s, 8.66, 0.88, 1.62, 0, 1)
    deck("scope", 267, Y, 169 * s + 5.54 * k, 0.72, 1.63, 0.67)
  }
}

{
  const put = venue("Bay Lounge", 248, 216, 35)
  put("bar", 248, Y, 228, 18.4, 1.15, 2.37)
  put("pergola", 248, Y + 4.79, 228, 24.7, 0.44, 12.5)
  for (const s of sides) {
    for (const k of sides) put("post", 248 + s * 11.83, Y, 228 + k * 5.71, 0.42, 4.82, 0.42)
    for (let i = 0; i < 4; i++) put("stool", 248 + s * (1.81 + i * 2.02), Y, 225.63, 0.83, 0.84, 0.83)
    for (const z of [201, 217]) {
      put("sofa", 248 + s * 13.2, Y, z, 6.92, 1.17, 1.73, (s * Math.PI) / 2)
      put("table", 248 + s * 10.16, Y, z, 1.62, 0.63, 4.86)
      palm(put, 248 + s * 17.2, z, 3)
    }
    palm(put, 248 + s * 17.2, 233, 2)
  }
}
{
  const put = venue("Sunset Deck", 248, -216, 31)
  const h = 2.85
  put("deck", 248, Y, -220, 36, h, 20)
  for (let i = 0; i < 10; i++) put("step", 248, Y, -204.3 - i * 0.6, 11, (h * (i + 1)) / 10, 0.6)
  put("rail", 248, Y + h, -230, 36, 1.19, 0.17)
  for (const s of sides) {
    put("rail", 248 + s * 17.9, Y + h, -220, 0.17, 1.19, 20)
    put("rail", 248 + s * 11.84, Y + h, -210, 12.26, 1.19, 0.17)
    put("scope", 248 + 15 * s, Y + h, -226, 0.68, 1.63, 0.73)
    put("sofa", 248 + s * 8.5, Y + h, -215, 6.66, 1.12, 1.55, Math.PI, 1)
    put("table", 248 + s * 8.5, Y + h, -217.93, 5.11, 0.59, 1.26)
    palm(put, 248 + s * 17, -205.6)
  }
}

{
  const put = venue("Orchid Court", 187, -216, 35)
  for (const s of sides)
    for (const k of sides) {
      palm(put, 187 + s * 18, -216 + k * 16, 1)
      put("bed", 187 + s * 11, Y, -216 + k * 8, 6.77, 0.68, 4.45, s * k * 0.47, 1)
    }
  for (const s of sides) put("sofa", 187, Y, -216 + s * 15, 8.86, 1.1, 1.64, s > 0 ? Math.PI : 0, 2)
  put("pedestal", 187, Y, -216, 7.18, 1.25, 7.18)
  put("sculpture", 187, Y + 1.25, -216, 6.53, 8.38, 6.53, 0, 2)
}
