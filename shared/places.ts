import { plot, type Rectangle } from "./plots.js"
import { eastBankExtension } from "./geography.js"
import type { Area } from "./streets.js"

function site(area: Area, name: string, x: number, z: number, y: number, width: number, depth: number) {
  return { ...plot(x, z, width, depth), area, name, y }
}

// Keep the public ground, doorways and sight lines clear even when a neighboring
// family changes its house. These are also the surveyed levels for the meshes.
export const places = {
  garden: site("nursery", "Punlaan", -21, -665, 9.8, 35, 27),
  plaza: site("plaza", "Liwasan", 42, -754, 7.8, 51, 46),
  lantern: site("lantern", "Parol", 132, -677, 7.1, 19, 17),
  court: site("court", "Court", -64, -874, 6.24, 17, 27),
  school: site("court", "Paaralan", -121, -762, 8.2, 34, 24),
  kiln: site("kilns", "Hurno", -219, -745, 8.1, 41, 39),
  lookout: site("hill", "Tanawan", -357, -694, 24.2, 19, 13),
  shipyard: site("yard", "Gawaan", -254, -923, 3.1, 25, 31),
  racks: site("drying", "Daingan", -61, -1007, 4.2, 40, 29),
  ice: site("port", "Pabrika ng Yelo", 47, -1091, 2.3, 23, 27),
  market: site("market", "Palengke", 101, -965, 4.3, 27, 65),
  wreck: site("storm", "Anod", 211, -965, 4.1, 28, 29),
  dyers: site("cloth", "Tina", 380 + eastBankExtension, -678, 7.1, 20, 30),
  terminal: site("cinema", "Rotonda", 432 + eastBankExtension, -814, 6.2, 33, 33),
  spring: site("tree", "Balete", 589 + eastBankExtension, -728, 9.4, 52, 46),
  launch: site("kites", "Amihan", 720 + eastBankExtension, -753, 4.4, 32, 24),
  veranda: site("terrace", "Azotea", 435 + eastBankExtension, -905, 3.6, 103, 18),
}
export type Place = keyof typeof places
export const court = places.court

// Grades extend to the backs of the chapel, cinema and gallery houses.
export const grades = [
  ...Object.values(places),
  { ...plot(42, -795, 26, 29), y: 7.8 },
  { ...plot(places.terminal.x, -778, 23, 16), y: 6.2 },
  { ...plot(places.veranda.x, -897, 81, 12), y: 3.6 },
]

export const fishWalk: [x: number, z: number][] = [
  [267, -823],
  [292, -823],
  [301, -846],
  [302, -879],
  [307, -904],
  [313, -923],
  [292, -923],
]

export const publicGround: Rectangle[] = [
  ...Object.values(places),
  plot(279, -823, 27, 5),
  plot(303, -923, 23, 5),
  plot(51, -599, 13, 29),
  plot(places.veranda.x, -893, 81, 7),
]
