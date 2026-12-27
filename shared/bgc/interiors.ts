import { worldPoint, localPoint } from "../plots.js"
import {
  lift,
  meridian,
  venues,
  skyDeck,
  type BuildingBGC,
  type Venue,
  portal,
  rooftopPortal,
  telescope,
  skyStage,
} from "./blocks.js"
import { cityY } from "./roads.js"

export const lobbyHeight = 7.8
export const doorWidth = 9.8
export const partitions = {
  bench: [6, 1.3, 1.1],
  sofa: [5.2, 2, 1.35],
  tree: [2.9, 2.9, 2.5],
  reception: [11, 2.1, 1.32],
  vitrine: [6, 2.8, 1.8],
  bar: [14, 3.2, 1.42],
  pastry: [6, 2, 1.62],
  dining: [4.4, 3.1, 1.16],
  bookcase: [2, 10, 3.3],
  stacks: [7, 2.8, 1.6],
  rack: [5.5, 1.8, 2.1],
  shoeWall: [9, 1.5, 3.45],
  bonsai: [6, 5, 2.5],
  planter: [3.9, 9, 1.4],
  console: [6, 2.4, 1.38],
  screen: [7, 0.8, 4.8],
  speaker: [2.7, 2.6, 4],
  kitchen: [9, 2.2, 2.6],
  easel: [4.6, 1.5, 3.7],
  sculpture: [4.3, 4.3, 3.4],
  map: [10, 6, 1.38],
  exhibit: [6, 5, 4.8],
} as const
export type Prop = keyof typeof partitions
export type Item = { kind: Prop; x: number; z: number; width: number; depth: number; top: number }
type Layout = [kind: Prop, x: number, z: number][]
const tables = (...xs: number[]): Layout =>
  xs.flatMap((x) => [-12, -5, 3, 11].map((z) => ["dining", x, z] as Layout[number]))

// Local +z points inside. Keep the first five metres of each doorway clear.
// prettier-ignore
const designs:Record<Venue,Layout>={
 lift:[["reception",-14,4],["map",11,10],["tree",-25,-19],["tree",25,22],["tree",-29,22],
       ["sofa",-25,-9],["sofa",-25,-15],["sofa",8,19],["sofa",16,19],["bench",26,6],
       ["screen",-15,10],["sculpture",30,-11],["bench",12,-9],["tree",30,-19],["vitrine",-15,20]],
 gallery:[["exhibit",0,-25],["bench",-14,-20],["bench",14,-20],["tree",-23,-28],["tree",23,-28],
          ["sculpture",-15,-7],["sculpture",15,-7],["map",0,13],["easel",-19,12],["easel",19,12],
          ["easel",-14,23],["easel",14,23],["vitrine",-14,4],["vitrine",14,4],["bench",0,25]],
 light:[["exhibit",0,-25],["screen",0,-11],["tree",22,-30],["tree",-22,-30],["console",-17,-16],
        ["console",17,-16],["vitrine",13,0],["vitrine",-13,0],["sofa",-14,14],["sofa",14,14],
        ["screen",-16,21],["screen",16,21],["reception",0,29],["sculpture",0,7]],
 brew:[["exhibit",0,-11],["bar",-15,6],["pastry",-27,6],["pastry",-7,14],["kitchen",-18,15],
       ["tree",-37,15],["tree",39,16],["tree",10,16],["sofa",-26,-14],["sofa",-17,-14],
       ["bench",-22,-6],["bench",-12,-6],...tables(15,24,33)],
 sneakers:[["exhibit",0,-11],["shoeWall",-31,17],["shoeWall",-18,17],["shoeWall",18,17],["shoeWall",31,17],
           ["reception",0,13],["rack",-18,5],["rack",18,5],["sofa",-17,-6],["sofa",17,-6],
           ["vitrine",-29,-11],["vitrine",29,-11],["vitrine",-29,2],["vitrine",29,2],["screen",0,4]],
 books:[["exhibit",0,-11],["reception",0,14],["stacks",-14,-12],["stacks",14,-12],
        ["bookcase",-32,3],["bookcase",-25,3],["bookcase",-18,3],["bookcase",-11,3],
        ["bookcase",30,4],["bookcase",23,4],["sofa",13,9],["sofa",13,1],["tree",36,-13],
        ["bench",30,-12],["bench",-32,-12],["tree",-40,-14],["stacks",-28,16],["stacks",28,16]],
 garden:[["exhibit",0,-11],["tree",-10,-10],["tree",10,-10],["tree",-36,15],["tree",36,15],
         ["planter",-21,-8],["planter",21,-8],["planter",-21,9],["planter",21,9],
         ["bonsai",-33,-3],["bonsai",33,-3],["bonsai",0,12],["bench",-11,7],["bench",11,7],
         ["bench",33,-13],["bench",-33,-13]],
 noodle:[["exhibit",0,-11],["kitchen",-13,16],["kitchen",0,16],["kitchen",13,16],
         ["bar",0,7],["tree",-13,-13],["tree",13,-13],...tables(-36,-26,26,36),
         ["bench",-15,0],["bench",15,0]],
 sound:[["exhibit",0,-11],["console",0,9],["speaker",-9,11],["speaker",9,11],["screen",0,16],
        ["vitrine",-20,-6],["vitrine",20,-6],["screen",-29,14],["screen",29,14],
        ["speaker",-35,13],["speaker",35,13],["sofa",-29,4],["sofa",29,4],
        ["console",-30,-13],["console",30,-13],["bench",-10,-5],["bench",10,-5]],
}
export const plans = new Map(
  venues.map((b) => [
    b,
    designs[b.open!].map(([kind, x, z]): Item => {
      const [width, depth, top] = partitions[kind]
      return { kind, x, z, width, depth, top }
    }),
  ]),
)
export function insideVenue(x: number, z: number) {
  if (z < 1230 || z > 1520 || x < 846 || x > 1370) return
  return venues.find((b) => {
    const p = localPoint(b, x, z)
    return Math.abs(p.x) < b.width / 2 && Math.abs(p.z) < b.depth / 2
  })
}
const prompts: Record<Venue, string> = {
  lift: "Ride to the sky deck",
  gallery: "Rotate the sculpture",
  light: "Change the light wall",
  brew: "Pour a coffee",
  sneakers: "Change the colourway",
  books: "Turn the pop-up page",
  garden: "Bloom the garden",
  noodle: "Serve a bowl",
  sound: "Switch the visualizer",
}
export type Piece = Venue | "fountain" | "orrery" | "cat" | "lens" | "window" | "parade"
// Stable bit positions also identify the ink stamps in a saved local map.
const editions: Piece[] = ["gallery", "light", "brew", "sneakers", "books", "garden", "noodle", "sound"]
export const fullPage = (1 << editions.length) - 1
export function stampFor(key: Piece) {
  const i = editions.indexOf(key)
  return i < 0 ? 0 : 1 << i
}
export type Attraction = {
  key: Piece
  label: string
  x: number
  y: number
  z: number
  radius: number
  building?: BuildingBGC
}
export const attractions: Attraction[] = venues
  .filter((b) => b !== meridian)
  .map((b) => {
    const focus = plans.get(b)!.find((f) => f.kind === "exhibit")!
    return {
      key: b.open!,
      label: prompts[b.open!],
      ...worldPoint(b, focus.x, focus.z),
      y: cityY,
      radius: 8.4,
      building: b,
    }
  })
attractions.push(
  { key: "cat", label: "Play with the billboard cat", x: 936, z: 1297, y: cityY, radius: 8 },
  { key: "fountain", label: "Conduct the fountains", x: 1172, z: 1311, y: cityY, radius: 8 },
  { key: "orrery", label: "Set the planets in motion", x: 764, z: 1034, y: cityY, radius: 8 },
  { key: "lens", label: "Look through the telescope", ...telescope, radius: 4 },
  { key: "parade", label: "Launch the drone show", ...skyStage, radius: 6 },
  { key: "window", label: "Change the Portal view", ...portal, radius: 8 },
  { key: "window", label: "Change the Portal view", ...rooftopPortal, radius: 7 },
)
export function liftSide(x: number, z: number, y: number) {
  if (Math.abs(x - lift.x) > 4.8 || z < lift.doorZ - 0.1 || z > lift.landZ + 4.5) return
  if (Math.abs(y - cityY) < 0.7) return "lobby"
  if (Math.abs(y - skyDeck.y) < 0.7) return "roof"
}
export function nearbyAttraction(x: number, z: number, y: number) {
  return attractions.find((a) => Math.abs(a.y - y) < 1.8 && (x - a.x) ** 2 + (z - a.z) ** 2 <= a.radius ** 2)
}
