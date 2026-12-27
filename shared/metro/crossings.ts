import { plot } from "../plots.js"
import type { Solid } from "../baguio/city.js"

// Chainage runs west to east, from Pampang Drive in Manila to First
// Avenue in Bonifacio. Both city grids meet the ramps eight metres up.
export const riverLinks = [
  { name: "Bakal Bridge", z: 990, width: 14, walk: 2.4, rise: 4, kind: "truss" },
  { name: "Maharlika Skybridge", z: 1320, width: 32, walk: 3.4, rise: 12, kind: "cable" },
  { name: "Tulay ng Tala", z: 1650, width: 14, walk: 3.2, rise: 6, kind: "arch" },
] as const
export type RiverLink = (typeof riverLinks)[number]
export const westEnd = -52
export const eastEnd = 444
export const linkCenter = (westEnd + eastEnd) / 2
export const halfSpan = (eastEnd - westEnd) / 2
export const mainTowers = [102, 290]
const riverPiers = [64, 152, 240, 328]
export const linkPiers = (b: RiverLink) => (b.kind === "cable" ? mainTowers : riverPiers)
export const sideWidth = (b: RiverLink) => b.width / 2 + b.walk
export const hasRail = (x: number) => x - westEnd >= 26 && eastEnd - x >= 26

export function crossingAt(x: number, z: number, margin = 0) {
  if (z < 940 || z > 1700 || x < westEnd - margin || x > eastEnd + margin) return
  return riverLinks.find((link) => Math.abs(z - link.z) <= sideWidth(link) + margin)
}

export function linkLevel(link: RiverLink, x: number) {
  const t = Math.min(1, Math.max(0, (halfSpan - 26 - Math.abs(x - linkCenter)) / 174))
  return 8 + link.rise * t * t * (3 - 2 * t)
}

export const crossingSolids: Solid[] = []
export const panelLength = 4
// The same short chords carry the visual deck, feet, wheels and projectiles.
for (const link of riverLinks) {
  const side = sideWidth(link)
  for (let start = westEnd; start < eastEnd; start += panelLength) {
    const x = start + panelLength / 2
    const a = linkLevel(link, start),
      b = linkLevel(link, start + panelLength)
    const y = (a + b) / 2,
      slope = (b - a) / panelLength
    crossingSolids.push({
      ...plot(x, link.z, panelLength + 0.001, side * 2),
      y,
      bottom: Math.min(a, b) - 0.84,
      slope,
    })
    if (!hasRail(x)) continue
    for (const s of [-1, 1]) {
      crossingSolids.push({
        ...plot(x, link.z + s * (side - 0.14), panelLength, 0.28),
        y: y + 1.19,
        bottom: y - 0.3,
        slope,
      })
    }
  }
  for (const x of linkPiers(link)) {
    for (const s of [-1, 1]) {
      const tower = link.kind === "cable"
      crossingSolids.push({
        ...plot(x, link.z + s * (tower ? side + 1.3 : side - 2.4), tower ? 5 : 2.8, 2.7),
        y: linkLevel(link, x) + (tower ? 49 : -0.84),
        bottom: -Infinity,
      })
    }
  }
}
