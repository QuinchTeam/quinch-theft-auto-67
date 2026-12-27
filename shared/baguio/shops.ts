import type { DeedSite } from "./blocks.js"

// Floor plans are in metres from the centre of the shop, looking in from the street.
// The server and renderer both use these dimensions, including space for the chairs.
const sizes = {
  table: [3.7, 3.4, 1.25],
  display: [2.5, 2.5, 1.55],
  island: [4.8, 2.6, 1.05],
  piano: [4.6, 1.9, 2.35],
  decks: [3.5, 1.7, 1.26],
  loudspeaker: [1.65, 1.5, 2.9],
  strings: [4, 1.53, 2.99],
  easel: [2.2, 1.56, 2.95],
  wheel: [2.21, 2.21, 1.65],
  kiln: [3.5, 3.4, 3.51],
  loom: [3.7, 2.41, 3],
  roll: [3.65, 1.63, 2.63],
  desk: [4.7, 2.76, 1.22],
  globe: [2, 2, 2.68],
  mountain: [6.4, 4.7, 2.32],
  camera: [1.56, 1.65, 2.4],
  backdrop: [4.7, 1.22, 3.74],
  lamp: [1.5, 1.52, 3.4],
  stove: [3.18, 2.26, 2.38],
  roaster: [3.1, 2.71, 3.2],
  bread: [3.82, 2.15, 1.6],
  pots: [2.6, 2.37, 2.84],
  baskets: [3.2, 2.4, 1.62],
  preserves: [4.1, 2.3, 1.54],
  produce: [4.57, 2.8, 1.3],
  service: [4.4, 1.75, 2.5],
  booth: [4.5, 3.72, 1.95],
}
export type Exhibit = keyof typeof sizes
type Position = [Exhibit, number, number]
type Plan = [counterSide: -1 | 0 | 1, shelves: "both" | "left" | "right" | "none", ...items: Position[]]

// prettier-ignore
const plans: Record<string, Plan> = {
  "Montaña": [-1,"left",["decks",-7,-6], ["island",-7,0], ["piano",8,1], ["loudspeaker",5,-6], ["loudspeaker",11,-6], ["display",9,7]],
  "The Reading Room": [1,"both",["desk",-8,-5], ["globe",-11,0], ["island",-7,5], ["island",9,-6], ["desk",8,.5]],
  "Atelier Nila": [-1,"both",["loom",-8,-5], ["roll",-7,1], ["island",8,-6], ["loom",8,0], ["roll",9,7]],
  "Dapithapon": [0,"none",["easel",-6,-6], ["easel",-8,-1], ["display",-5,2], ["easel",6,-4], ["display",8,1]],
  "Alpenglow": [1,"none",["table",-7,-8], ["table",-8,-2], ["roaster",-8,7], ["table",7,-7], ["table",8,1], ["service",-8,13]],
  "The Blue Hour": [-1,"none",["camera",-7,-6], ["backdrop",-7,1], ["lamp",-10,-3], ["lamp",-4,-3], ["display",7,-6], ["camera",7,0], ["backdrop",7,7]],
  "Luntian": [0,"both",["produce",-7,-8], ["preserves",-7,-2], ["produce",-7,3.5], ["preserves",7,-8], ["island",7,-2], ["produce",7,3.5]],
  "Ube House": [1,"none",["kiln",-10,10], ["bread",-8,3], ["preserves",-7,-4], ["bread",-8,-11], ["table",8,-8], ["table",9,0]],
  "Calle de Té": [-1,"none",["table",-9,-6], ["table",-10,0], ["pots",6,-7], ["table",11,-3], ["table",7,2], ["service",10,9]],
  "Bamboo Brass": [1,"both",["strings",-10,-8], ["strings",-9,-3], ["strings",-9,2], ["piano",-9,8], ["display",9,-7], ["island",9,0]],
  "Grandstand Grill": [0,"none",["booth",-13,-6], ["booth",-13,1], ["table",-6,-3], ["stove",13,7], ["table",7,-6], ["table",11,0]],
  "The Kiln": [1,"left",["wheel",-9,-6], ["wheel",-5,-3], ["display",-8,1], ["kiln",-9,7], ["pots",9,-6], ["island",9,1]],
  "Camote": [1,"right",["baskets",-16,-6], ["produce",-8,-6], ["produce",-8,1], ["baskets",-16,1], ["produce",-13,8], ["produce",8,-7], ["produce",16,-7], ["island",12,0]],
  "Museo ng Bundok": [0,"both",["mountain",-20,-6], ["globe",-9,-6], ["easel",-28,-5], ["display",-15,2], ["loom",-26,6], ["mountain",12,-6], ["display",22,-6], ["wheel",28,1], ["display",9,1], ["easel",24,7]],
  "City Library": [0,"both",["desk",-17,-7], ["desk",-7,-7], ["desk",7,-7], ["desk",17,-7], ["island",-17,1], ["globe",-7,1], ["island",8,1], ["island",17,1]],
  "Café Rizal": [-1,"none",["table",-13,-7], ["table",-6,-7], ["booth",-11,0], ["service",12,8], ["table",8,-6], ["booth",13,1]],
  "Kalinga": [0,"left",["loom",-8,-6], ["island",-8,1], ["baskets",7,-8], ["baskets",11,-3], ["baskets",7,2]],
  "The Red Barn": [-1,"right",["produce",-10,-8], ["baskets",-6,-2], ["produce",-10,3], ["preserves",8,-7], ["preserves",8,0], ["island",9,8]],
  "First Light": [1,"none",["booth",-17,-7], ["booth",-17,0], ["table",-8,-6], ["stove",-13,7], ["booth",17,-7], ["booth",17,0], ["table",8,-5], ["table",8,1]],
  "Lime Tree": [0,"none",["pots",-18,-6], ["table",-15,1], ["table",-8,-6], ["service",-18,8], ["pots",18,6], ["table",9,-5], ["table",17,-4], ["table",11,1]],
  "Botanical House": [-1,"both",["pots",-12,-6], ["pots",-6,-6], ["island",-9,0], ["display",7,-5], ["pots",13,-2], ["pots",8,2], ["pots",12,7]],
  "Pigmento": [0,"right",["easel",-8,-5], ["easel",-5,-2], ["display",-8,1], ["island",7,-4], ["display",7,.5]],
  "Kahel": [1,"none",["bread",-6,-4], ["kiln",-7,4], ["table",6,-3]],
  "Harvest Moon": [-1,"none",["table",-8,-5], ["table",-6,1], ["booth",8,-5], ["table",9,1], ["service",8,8]],
}

export type Fitting = {
  type: Exhibit | "counter" | "shelf"
  x: number
  z: number
  w: number
  d: number
  h: number
}
export function furnished(b: DeedSite): Fitting[] {
  if (!b.open) return []
  const [side, shelves, ...positions] = plans[b.name]
  const w = b.width,
    d = b.depth
  const objects: Fitting[] = [
    { type: "counter", x: side * w * 0.15, z: d * 0.28, w: w * (side ? 0.46 : 0.56), d: 1.65, h: 1.22 },
  ]
  for (const s of [-1, 1]) {
    if (shelves === "both" || shelves === (s < 0 ? "left" : "right"))
      objects.push({ type: "shelf", x: s * (w / 2 - 1.4), z: 0, w: 1.7, d: d * 0.73, h: 3.3 })
  }
  for (const [type, x, z] of positions) {
    const [width, depth, h] = sizes[type]
    objects.push({ type, x, z, w: width, d: depth, h })
  }
  return objects
}
