import type { Survey } from "./fabric.js"
import { ends, southWalk } from "./galleries.js"
import { atMall, levelY, plaza, wallAt, topAt, baseAt, canopyPoint, canopyY } from "./site.js"
import { plot } from "../plots.js"
import { inTerminal, terminalY } from "./terminal.js"
import type { Wall } from "./plan.js"

export type Lane = { u: number; v: number; w: number; d: number; vertical: boolean }
export const boulevardPosts = [20, 51, 88, 120, 154, 191, 225, 259, 298]
export const avenues: Lane[] = [
  { u: -289, v: 0, w: 86, d: 24, vertical: false },
  { u: -204, v: 0, w: 52, d: 21, vertical: false },
  { u: -179, v: 0, w: 19, d: 660, vertical: true },
  { u: 144, v: 0, w: 15, d: 660, vertical: true },
  { u: 300, v: 0, w: 23, d: 680, vertical: true },
]
export const groves: { u: number; v: number; w: number; d: number }[] = []
for (const s of ends) {
  avenues.push({ u: -14, v: s * 330, w: 632, d: 22, vertical: false })
  for (const u of [-75, 75]) avenues.push({ u, v: s * 300, w: 16.5, d: 60, vertical: true })
  for (const v of [95, 200]) groves.push({ u: -259, v: s * v, w: 107, d: 66 })
  groves.push({ u: -259, v: s * 275, w: 107, d: 54 })
  for (const u of [-109, -36, 36, 109]) groves.push({ u, v: s * 300, w: 38, d: 25 })
  groves.push({ u: 221, v: s * 288, w: 98, d: 47 })
}

export const mallBays = [
  [-165, -42, 0],
  [-165, 42, Math.PI],
  [315, -42, 0],
  [315, 42, Math.PI],
  [-117, -239, 0],
  [117, 239, Math.PI],
  [-121, 239, Math.PI],
  [117, -239, 0],
].map(([u, v, yaw]) => ({ ...atMall(u, v), yaw }))

type Plant = ReturnType<typeof atMall> & {
  y: number
  variant: number
  angle: number
  kind: "palm" | "rain" | "grove"
}
export const mallTrees: Plant[] = []
function plant(u: number, v: number, kind: Plant["kind"], curb = 0.17) {
  if (inTerminal(u, v)) return
  const variant = mallTrees.length + 1
  mallTrees.push({ ...atMall(u, v), kind, y: plaza + curb, variant, angle: variant * 2.399 })
}
for (const { u, v, w, d } of groves) {
  const n = Math.floor(w / 15)
  for (let j = 0; j < n; j++)
    for (const s of ends) {
      if (d < 30 && s < 0) continue
      plant(u + (j - (n - 1) / 2) * 15, v + (d / 2 - 4.5) * s, j % 4 === 1 ? "rain" : "palm")
    }
  if (d > 47) for (const x of [-22, 9, 31]) plant(u + x, v + Math.sin(u + x) * 6, "grove")
}
for (const s of ends) {
  for (const v of [34, 59, 84, 110, 128, 153, 180, 211, 237, 261]) plant(-161, s * v, "palm", 0)
  for (const v of [36, 54, 88, 118, 152, 174, 198, 219, 239, 279]) plant(281, s * v, "palm", 0)
  for (const v of [28, 52, 73, 91, 110, 128, 146, 166, 189, 209, 235, 273, 299]) plant(-197, s * v, "palm", 0)
  for (const u of [-316, -300]) plant(u, 17 * s, "palm", 0)
}

// The steel frame and ribbons are drawn by frontage.ts. Shape their
// supports separately so the sheltered bus and car lanes remain open.
function portal(p: Survey) {
  function skin(u: number, v: number, w: number, d: number, bottom: number, y: number) {
    const centre = atMall(u, v)
    const body: Wall = { ...plot(centre.x, centre.z, w, d), y, bottom }
    p.solids.push(body)
    return body
  }
  for (const s of ends) {
    // Divide the straight canopy at its columns. Only the short pieces
    // above a support have a grip, so no one can climb a free edge of air.
    let start = 32.85
    for (const v of [53, 106, 192, 228]) {
      const width = 0.94,
        a = v - width / 2,
        b = v + width / 2
      skin(-144.1, (s * (start + a)) / 2, 23.8, a - start, canopyY - 0.47, canopyY)
      const panel = skin(-144.1, s * v, 23.8, width, canopyY - 0.47, canopyY)
      const column = p.box("column", -155, plaza, s * v, width, 6.1, width, 0, true, 3)
      panel.climb = true
      panel.climbBase = column.y
      panel.climbFace = 3
      start = b
    }
    skin(-144.1, (s * (start + 254.95)) / 2, 23.8, 254.95 - start, canopyY - 0.47, canopyY)
    const step = 109 / 48
    for (let i = 0; i < 48; i++) {
      const v = s * (13 + step * (i + 0.5)),
        u = wallAt(v)
      const top = topAt(v),
        width = -132 - u
      const body = skin(u + width / 2, v, width, step + 0.002, baseAt(v), (top + levelY(4)) / 2)
      body.slope = (levelY(4) - top) / width
      // The low, unlettered bays are reachable from the flat canopy.
      if (Math.abs(v) > 38 && Math.abs(v) < 47) {
        body.climb = true
        body.climbBase = canopyY
        body.climbFace = 3
      }
    }
  }
  // The glass fan slopes gently to the curb. Chords meet the white awnings
  // at both ends within a single step of the walking surface.
  for (let j = -16; j < 16; j += 0.5) {
    const a = canopyPoint(j),
      b = canopyPoint(j + 0.5)
    const v = (a.v + b.v) / 2,
      w = -148 - (a.u + b.u) / 2
    const rise = 0.46 * (1 - Math.abs(v) / 35.9)
    const body = skin(-148 - w / 2, v, w, b.v - a.v + 0.002, 13.69, 14.1 + rise / 2)
    body.slope = rise / w
  }
}

export const walkPiers = [-231, -203, -161]
function southFootbridge(p: Survey) {
  const { u, v, w, d } = southWalk,
    y = levelY(2)
  p.deck("gallery", y, southWalk)
  p.flight(-247, v, 1, 1, false, true)
  for (const s of ends) {
    p.box("rail", u, y, v + (s * d) / 2, w, 1.22, 0.15, 0, true)
    p.box("rail", u - w / 2, y, v + s * (d / 4 + 1.5), 0.15, 1.22, d / 2 - 3, 0, true)
  }
  // The beam abuts the drop-off canopy. Close the gap between slabs so a
  // climber cannot walk under the bridge into a space lower than their head.
  p.box("parapet", -144.1, canopyY, v, 23.8, y - 0.38 - canopyY, d, 0, true)
  for (const x of walkPiers) {
    p.box("column", x, plaza, v, 1.28, y - 0.38 - plaza, 1.38, 0, true)
  }
}

export function boulevard(p: Survey) {
  const { deck, box, line } = p
  // Match the ground-floor slab drawn by galleries. Keep the short streets
  // through the site, boulevard crossings and both sides of the rotunda open.
  deck("walk", plaza, { u: -235.5, v: 0, w: 183, d: 696 }, [], true)
  for (const s of ends) {
    deck("walk", plaza, { u: 88, v: s * 315, w: 464, d: 66 }, [], true)
    deck("walk", plaza, { u: 216, v: 265 * s, w: 120, d: 34 }, [], true)
  }
  deck("asphalt", plaza, { u: 150, v: 0, w: 12, d: 564 }, [], true)
  deck("walk", plaza, { u: 298, v: 0, w: 44, d: 564 }, [], true)
  deck("park", plaza, { u: 360, v: 0, w: 80, d: 496 }, [], true)

  for (const { u, v, w, d } of groves) {
    if (inTerminal(u, v)) {
      deck("asphalt", terminalY, { u, v, w, d: 44 }, [], true)
      for (const s of ends) box("grass", u, plaza, v + s * 27.5, w, 0.17, 11, 0, true)
    } else box("grass", u, plaza, v, w, 0.17, d, 0, true)
  }
  for (const tree of mallTrees)
    p.solids.push({
      x: tree.x,
      z: tree.z,
      bottom: tree.y,
      y: tree.y + 5,
      width: 0.83,
      depth: 0.83,
      sin: 0,
      cos: 1,
    })
  // The Globe sits inside a planted roundabout. The axis through the dome
  // and the Main Mall opens onto the music stage on the opposite shore.
  box("bronze", -244, plaza, 0, 12, 4.1, 12, Math.PI / 4, true)
  for (let i = 0; i < 28; i++) {
    const t = ((i + 0.5) * Math.PI) / 14
    box("grass", -244 + 21 * Math.cos(t), plaza, 21 * Math.sin(t), 7.2, 0.25, 5.52, t, true)
    if (i % 7 !== 3)
      box("column", -244 + 6.7 * Math.cos(t), plaza + 3, 6.7 * Math.sin(t), 0.8, 5.2, 0.8, 0, true)
  }
  // Curved entry drum with an open middle and clear doors under the canopy.
  const apex = levelY(4)
  for (let i = -12; i < 12; i++) {
    const end = (j: number) => ({
      u: -132 - 19 * Math.cos((j * Math.PI) / 24),
      v: 16 * Math.sin((j * Math.PI) / 24),
    })
    const bottom = plaza + (i >= -4 && i < 4 ? 6.3 : 0)
    line("window", end(i), end(i + 1), bottom, apex + 2 - bottom, 0.25, true)
    if (i % 2 === 0) {
      const a = end(i)
      box("column", a.u, bottom, a.v, 0.24, apex + 2 - bottom, 0.39, 0, true)
    }
  }
  deck("sky", apex, { u: -138, v: 0, w: 12, d: 21.9 })
  for (const s of ends) {
    box("rail", -138, apex, 10.95 * s, 12, 1.18, 0.14, 0, true)
    box("column", -155, plaza, 24 * s, 0.94, 6.1, 0.94, 0, true)
    for (const v of [20, 51, 88, 120, 154, 191, 225, 259, 298]) {
      box("bronze", -191, plaza, s * v, 0.48, 2.2, 0.48, 0, true)
      box("bronze", 285, plaza, s * v, 0.48, 2.2, 0.48, 0, true)
    }
  }
  box("rail", -144, apex, 0, 0.18, 1.18, 21.9, 0, true)
  portal(p)
  southFootbridge(p)
  // Narrow rooftop terraces at the seaward exit to each shopping street.
  for (const s of ends)
    for (const v of [s * 70, s * 138]) {
      for (const edge of ends) {
        const z = v + edge * 8.4
        box("column", 135, plaza, z, 0.84, 24, 0.84, 0, true, edge > 0 ? 2 : 0)
        box("column", 153, plaza, z, 0.84, 24, 0.84, 0, true, edge > 0 ? 2 : 0)
      }
    }
}
