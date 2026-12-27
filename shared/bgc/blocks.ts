import { plot, worldPoint } from "../plots.js"
import { cityY } from "./roads.js"

export type Architecture =
  | "prism"
  | "crown"
  | "terrace"
  | "sail"
  | "loom"
  | "frame"
  | "steps"
  | "band"
  | "grid"
  | "spire"
  | "grove"
  | "portal"
  | "mall"
  | "flagship"
  | "tower"
export type Venue =
  | "lift"
  | "gallery"
  | "brew"
  | "sneakers"
  | "light"
  | "books"
  | "garden"
  | "noodle"
  | "sound"
type Lot = [
  name: string,
  form: Architecture,
  x: number,
  z: number,
  width: number,
  depth: number,
  height: number,
  paint: number,
  front?: "N" | "E" | "S" | "W",
  open?: Venue,
]

// Each entry is a separate building envelope. Width runs along the storefront.
// The first four avenues step down toward the river and the science gardens.
// prettier-ignore
const west:Lot[]=[
 ["Gatehouse", "frame",506,936,75,57,49,3,"E"],
 ["Copperline", "loom",609,937,63,34,106,2,"W"],
 ["Linnaeus", "terrace",660,939,60,42,72,4,"E"],
 ["Pixel Exchange", "grid",767,937,75,62,137,0],
 ["Cobalt South", "sail",895,936,60,76,176,5,"E"],
 ["Clover Clinic","band",499,1046,68,54,39,6,"E"],
 ["Discovery Annex","steps",630,1045,84,54,71,1,"N"],
 ["Exchange South","frame",862,1040,54,29,185,3,"W"],
 ["Exchange North","prism",910,1047,66,46,212,0,"E"],
 ["Burgos Lodge","grove",507,1155,59,70,84,4,"E"],
 ["Understory","steps",642,1156,82,56,42,1,"N"],
 ["The Regent","spire",737,1151,58,32,148,2,"W"],
 ["Jasper House","grid",788,1155,61,41,96,4,"E"],
 ["Insular Bank","crown",895,1153,76,58,227,5,"N"],
 ["The Printworks","loom",633,1263,76,58,88,3,"E"],
 ["West Arcade","steps",763,1256,82,50,37,6,"N"],
 ["Sampaguita","prism",487,1376,61,39,123,4,"W"],
 ["Golden Gate","loom",533,1373,57,32,87,2,"E"],
 ["Burgos Square","grove",768,1387,81,46,59,4],
 ["Valley House","terrace",504,1483,78,57,81,3],
 ["Kite Studios","sail",610,1489,58,32,108,5,"W"],
 ["Cascada","band",657,1485,65,43,75,0,"E"],
 ["St. Luke Plaza","frame",763,1486,78,61,145,6,"N"],
 ["Acacia Flats","grove",504,1594,66,69,84,1,"W"],
 ["The Sola","steps",613,1592,60,33,96,3,"W"],
 ["Turnstone","prism",659,1597,64,36,134,5,"E"],
 ["Panorama","band",894,1597,65,72,183,0,"E"],
 ["Northpoint","sail",509,1707,70,61,117,1,"N"],
 ["Breakwater","loom",633,1700,73,55,76,2,"N"],
 ["Pier West","grove",739,1704,62,35,56,4,"W"],
 ["Pier East","terrace",786,1703,67,42,91,3,"E"],
 ["Glasswing Hotel","crown",894,1706,67,54,181,0,"N"],
]

// Fifth Avenue, the High Street gardens and the two wraparound screens.
// The central buildings have a deep setback for the flagstone walk.
// prettier-ignore
const centre:Lot[]=[
 ["One Bonifacio","mall",895,1259,62,76,30,2,"E","gallery"],
 ["Central Square","flagship",895,1382,62,76,28,0,"E","light"],
 ["Meridian One","tower",892,1485,76,62,312,5,"S","lift"],
 ["Exchange Hall","grid",1026,939,76,63,89,3,"W"],
 ["Sapphire","sail",1025,1046,93,58,182,0,"N"],
 ["Arc Capital","loom",1026,1156,64,84,207,2,"W"],
 ["Fifth & Bean","flagship",1026,1257,91,47,22,6,"N","brew"],
 ["Stride","mall",1028,1383,90,46,24,4,"S","sneakers"],
 ["Solstice","prism",1003,1484,62,42,247,0,"W"],
 ["Arcadia","band",1055,1488,53,38,153,6,"E"],
 ["Palm Court","grove",1027,1597,69,88,85,1,"W"],
 ["Sun Gallery","terrace",1025,1706,86,58,78,4,"N"],
 ["Yellow Door","band",1172,1258,95,48,19,3,"N","books"],
 ["Moss House","grove",1174,1384,96,47,19,1,"S","garden"],
 ["Broth Lab","flagship",1318,1257,96,46,17,2,"N","noodle"],
 ["Waveform","mall",1315,1384,93,47,21,5,"S","sound"],
 ["Terra Arcade","steps",1461,1258,88,49,26,4,"N"],
 ["The Courtyard","grove",1460,1386,94,43,26,1,"S"],
 ["Market East","mall",1595,1257,85,45,22,3,"N"],
 ["Market West","flagship",1592,1382,86,45,24,6],
]

// Southern arrival plazas, the arts and sports blocks and the waterfront.
// prettier-ignore
const east:Lot[]=[
 ["Pacific Clearing","prism",1143,931,60,37,123,0,"W"],
 ["Delta Treasury","grid",1196,935,65,48,92,4,"E"],
 ["Eclipse","crown",1319,937,86,61,152,5],
 ["Grand Terminal","portal",1593,936,76,56,26,1,"W"],
 ["Rizal Exchange","steps",1176,1046,89,57,156,6,"N"],
 ["Fold House","sail",1286,1047,67,36,168,0,"W"],
 ["Pandan","loom",1343,1040,62,38,110,2,"E"],
 ["The Gallery Tower","frame",1458,1046,85,55,178,3,"N"],
 ["Dusk Apartments","band",1598,1042,74,64,126,1,"W"],
 ["Sixth Avenue Hotel","spire",1174,1152,94,63,236,3,"N"],
 ["Cultural Centre","portal",1314,1152,85,55,38,6,"N"],
 ["East Eight","prism",1434,1153,68,38,145,5,"W"],
 ["Mirador","terrace",1488,1155,65,38,91,4,"E"],
 ["Beacon Business Park","grid",1595,1156,78,56,82,0,"N"],
 ["Bonifacio Grand","frame",1171,1487,92,62,186,5,"S"],
 ["Pearl Plaza","steps",1462,1481,86,63,98,6],
 ["Mayumi","loom",1574,1484,60,36,129,2,"W"],
 ["Breeze Lodge","band",1621,1483,54,33,96,0,"E"],
 ["Narrows West","prism",1144,1598,69,39,135,1,"W"],
 ["Narrows East","crown",1198,1596,65,42,183,5,"E"],
 ["Civic Library","portal",1314,1592,90,56,39,2,"S"],
 ["Juniper House","grove",1456,1594,62,85,73,4,"W"],
 ["Tide Residence","terrace",1595,1593,82,60,85,3,"N"],
 ["Glass Marina","sail",1166,1704,92,58,137,0,"N"],
 ["Reef Centre","steps",1318,1704,93,58,92,1,"N"],
 ["Coral West","band",1430,1704,65,34,109,6,"W"],
 ["Coral East","prism",1485,1705,60,47,146,0,"E"],
 ["Harbour House","grove",1593,1705,82,60,66,2,"N"],
]

export const buildingsBGC = [...west, ...centre, ...east].map(
  ([name, form, x, z, width, depth, height, paint, front = "S", open]) => {
    const angle = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 }[front]
    const body = plot(x, z, width, depth, angle)
    const entrance = worldPoint(body, 0, -depth / 2 - 2.4)
    const podium =
      form === "mall" || form === "flagship"
        ? height
        : form === "tower"
          ? 10
          : Math.min(height * 0.4, form === "portal" ? 11 : 14)
    return { ...body, name, form, height, paint, angle, open, y: cityY, entrance, podium }
  },
)
export type BuildingBGC = (typeof buildingsBGC)[number]
export const venues = buildingsBGC.filter((b) => b.open)
export const meridian = venues.find((b) => b.open === "lift")!
export const catHouse = venues.find((b) => b.open === "gallery")!
export const lightHouse = venues.find((b) => b.open === "light")!
export const lift = {
  x: meridian.x + 17,
  z: meridian.z - 26.5,
  base: cityY,
  rise: meridian.height,
  landZ: meridian.z - 20.2,
  doorZ: meridian.z - 23.4,
}
export const skyDeck = { ...plot(meridian.x, meridian.z, 60, 50), y: cityY + meridian.height }
export const portal = { x: 1007, z: 1331, y: cityY }
export const rooftopPortal = { x: 875, z: 1471, y: skyDeck.y }
export const telescope = { x: meridian.x - 22, z: meridian.z - 20, y: skyDeck.y }
export const skyStage = { x: meridian.x, z: meridian.z + 20, y: skyDeck.y }
export const paradeDuration = 40

export const parks = [
  { x: 764, z: 1045, name: "Discovery Park", kind: "science" },
  { x: 507, z: 1265, name: "Burgos Field", kind: "turf" },
  { x: 636, z: 1375, name: "Greenway", kind: "green" },
  { x: 764, z: 1595, name: "De Jesus Oval", kind: "oval" },
  { x: 1460, z: 935, name: "Terra 28th", kind: "play" },
  { x: 1316, z: 1485, name: "Track 30th", kind: "track" },
] as const
export type Park = (typeof parks)[number]
