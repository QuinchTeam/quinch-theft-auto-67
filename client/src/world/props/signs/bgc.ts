import type { Scene } from "@babylonjs/core/scene.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import { buildingsBGC, parks } from "../../../../../shared/bgc/blocks.js"
import { avenuesNS, streetsEW } from "../../../../../shared/bgc/roads.js"
import { motorwaySigns } from "../../../../../shared/bgc/streetscape.js"
import { WORLD_NAME } from "../../../../../shared/world.js"
import type { Frame } from "../../../rendering/frame.js"
import { sign } from "./panel.js"

type Board = { key: string; title: string; legend: string; bg: string; ink: string; kind: number }
const all: Board[] = []
const lookup = new Map<string, number>()
function add(key: string, title: string, legend = "", bg = "#112d3c", ink = "#fcf8ee", kind = 0) {
  if (lookup.has(key)) return
  lookup.set(key, all.length)
  all.push({ key, title, legend, bg, ink, kind })
}
const badges = [
  ["#122c3b", "#92ece2"],
  ["#d3eecc", "#1d5049"],
  ["#493228", "#f3d5a5"],
  ["#353136", "#fcca66"],
  ["#f9f6e8", "#113436"],
  ["#1a2345", "#c5f4ff"],
  ["#eae4dc", "#644541"],
]
const ids: Record<string, [string, string, string, string]> = {
  "Bonifacio Grand": ["BONIFACIO GRAND", "R E S I D E N C E S    /    P O O L", "#103b40", "#fae8b4"],
  "Meridian One": ["MERIDIAN", "ONE     /     OBSERVATORY", "#122436", "#edca8b"],
  "One Bonifacio": ["ONE BONIFACIO", "HIGH STREET   /   GALLERY", "#172533", "#fff1cf"],
  "Central Square": ["Central Square", "LIGHT STUDIO", "#f7f5ec", "#2e3b49"],
  "Fifth & Bean": ["Fifth & Bean", "F I F T H     A V E N U E", "#174138", "#f4ebd3"],
  Stride: ["S T R I D E", "BGC    /    LAB   05", "#ed5d39", "#fffaf2"],
  "Yellow Door": ["Yellow Door", "BOOKSELLERS", "#ffcf56", "#243641"],
  "Moss House": ["Moss House", "THE    CONSERVATORY", "#264d3b", "#e4efaf"],
  "Broth Lab": ["BROTH LAB", "NOODLES   •   28TH", "#ad3727", "#fff3e3"],
  Waveform: ["W A V E F O R M", "STUDIO   /   08", "#272344", "#e6c6ff"],
}
for (const b of buildingsBGC) {
  const [bg, ink] = badges[b.paint]
  if (ids[b.name]) add(b.name, ...ids[b.name], b.open === "brew" || b.open === "books" ? 1 : 0)
  else
    add(
      b.name,
      b.name.toUpperCase(),
      b.height > 135 ? "B O N I F A C I O" : "ERNESTO   GLOBAL   CITY",
      bg,
      ink,
      b.paint % 3,
    )
}
for (const a of [...avenuesNS, ...streetsEW]) add(a.name, a.name, "", "#124339", "#ffffff", 3)
for (const p of parks) add(p.name, p.name.toUpperCase(), "BONIFACIO   /   PARKS", "#196750", "#ffffff")
for (const [i, p] of motorwaySigns.entries()) add("road" + i, p.label, p.sub, "#086051", "#f7ffff", 3)
for (const [key, title, legend] of [
  ["Tip turn", "Smokey Mt   →", "MAGSAYSAY   /   WEST"],
  ["Service turn", "Smokey Mt   ↗", "VIA WEST RIDGE"],
  ["Tip west", "←   Smokey Mt", "SERVICE ROAD   /   250 m"],
  ["No through road", "ROAD CLOSED", "LANDFILL   /   KEEP OUT"],
  ["Tip gate", "Smokey Mt   →", "CAMP   /   STRAIGHT"],
  ["Gate ahead", "←   Smokey Mt", "BAGUIO   /   STRAIGHT"],
])
  add(key, title, legend, "#633121", "#ffe1a1", 3)
for (const [key, title, legend] of [
  ["City ascent", "BGC   ↑", "SKYLINE PARKWAY"],
  ["City east", "BGC   ↑", "MAGSAYSAY   /   EAST"],
  ["Service east", "Ridge Road   ↑", "BAGUIO   /   BGC"],
  ["Fork east", "←   Baguio", "BGC   /   RIDGE RD     •     CAMP   →"],
  ["North ford", "Camp   ↑", "VIA NORTH FORD"],
  ["Manila west", "Metro Manila   ↑", "PAMPANG DRIVE   /   WEST"],
  ["Bonifacio east", "BGC   ↑", "FIRST AVENUE   /   EAST"],
])
  add(key, title, legend, "#174c40", "#fff7d7", 3)
for (const [key, title, legend, bg, ink] of [
  ["High Street", "High Street", "B O N I F A C I O", "#fbf7e8", "#133330"],
  ["Bonifacio", "Bonifacio", "H I G H    S T R E E T", "#fffbed", "#215a50"],
  ["The Portal", "THE PORTAL", "5TH AVE    /    SKY DECK", "#17232c", "#81f6f0"],
  ["Zest", "Z E S T", "CALAMANSI", "#ffda5c", "#254936"],
  ["Halo Halo", "HALO HALO", "HANDMADE  /  ICE", "#86284e", "#ffe8b3"],
  ["BGC", "B G C", "BONIFACIO   GLOBAL   CITY", "#123c39", "#fff5d9"],
  ["Open", "OPEN", "WALK   IN", "#087d66", "#fbffef"],
  ["Play", "P L A Y", "G   /   INTERACT", "#253f56", "#84ece7"],
  ["Parade", "SKY   PARADE", "G   /   DRONE SHOW", "#172e42", "#ffe1a1"],
  ["Lift", "SKY LIFT", "L O B B Y   •   8 0", "#142637", "#f8d194"],
  ["To lift", "SKY LIFT    →", "LEVEL  80   /   OBSERVATORY", "#142637", "#f8d194"],
  ["Fifth", "5TH AVENUE", "MAIN EXIT   /   BGC", "#142637", "#f8d194"],
  ["Menu", "KAPENG BARAKO", "FLAT WHITE   •   COLD BREW", "#134630", "#ffeed3"],
  ["Tea", "SALABAT", "SPICED GINGER", "#415838", "#ffdeb0"],
  ["Cold", "ICED TEA", "CALAMANSI", "#93483d", "#fff3b2"],
  ["Choc", "TSOKOLATE", "LOCAL CACAO", "#4e3426", "#fff0b8"],
  ["Bake", "ENSAYMADA", "FRESHLY BAKED", "#9e5a2e", "#ffebce"],
  ["Noon", "LUNCH SETS", "GYOZA   •   RICE", "#562732", "#fff0de"],
  ["After", "Supper Club", "BGC   /   28TH", "#f4deac", "#712217"],
  ["Sale", "LACE UP", "SPORTS   /   28TH", "#1e3156", "#b9f5e8"],
  ["Sport", "02   /   TRACK", "RUNNING", "#284d4d", "#ecf8cb"],
  ["Studio", "01   /   STUDIO", "TRAINING", "#953923", "#ffeac5"],
  ["Court", "03   /   COURT", "BASKETBALL", "#3e3040", "#f9efe1"],
  ["Sneaker", "04   /   CITY", "STREET", "#115e79", "#eaffff"],
  ["Deck", "VIEWING DECK", "SOUTH   /   BAGUIO", "#182e39", "#ffdf98"],
  ["Garden", "ORCHIDS", "TROPICAL   GARDENS", "#745745", "#ffd4d5"],
  ["Hills", "HIGHLANDS", "NURSERY   /   FERNS", "#213f37", "#ffeecb"],
  ["Arts", "01   /   ARTS", "ESSAYS", "#3d4b67", "#fff0cf"],
  ["Maps", "02   /   MAPS", WORLD_NAME.toUpperCase().replaceAll(" ", "   "), "#964835", "#ffdeb1"],
  ["Travel", "03   /   TRAVEL", "GUIDES", "#195346", "#fff0dc"],
  ["Stories", "04   /   FICTION", "STORIES", "#70405a", "#ffdae9"],
  ["Print", "05   /   PRINTS", "DESIGN", "#18384a", "#fff5bc"],
  ["Roof", "80   /   SKY DECK", "M E R I D I A N    O N E", "#172a33", "#faddaa"],
  ["Exit", "LOBBY", "G    •    RETURN", "#174839", "#fcfcf2"],
  ["Drive", "DRIVE", "F    /    Q   MOTORS", "#153a47", "#7ffff1"],
  ["Bus", "BGC BUS", "5TH     •     CIRCLE", "#1a3951", "#fef7db"],
  ["Clock", "Q   E X C H A N G E", "▲ QI  34.6    ▲ EGC  42.1", "#121f25", "#5feac5"],
  ["Wall", "LIGHT / SPACE", "A   P R I S M   S T U D Y", "#2b1e48", "#f8deff"],
  ["Brew", "SINGLE ORIGIN", "HIGHLAND   ROAST    /    06", "#433329", "#ffdfa3"],
  ["Shelf", "LITERATURE", "ART    /    TRAVEL    /    DESIGN", "#122a30", "#fff0b1"],
  ["Ramen", "SHOYU    •    MISO", "HOUSE   BROTH", "#9b2819", "#fff1be"],
  ["Turf", "0     /     0", "BURGOS   FIELD", "#222e33", "#ffc87b"],
  ["Paw", "TAP   TO   PLAY", "THE   HIGH   STREET   CAT", "#fa7147", "#fffcef"],
  ["Loop", "BONIFACIO", "5TH   AVE   /   28TH   ST", "#12584b", "#f7f6ec"],
  ["Ridge", "BGC    ↑", "MAGSAYSAY   /   RIDGE RD", "#156454", "#fcf5d5"],
  ["Pass", "↓    B G C", "SKYLINE PARKWAY", "#0e5c4b", "#f4f7db"],
  ["Gate", "BONIFACIO", "GLOBAL      CITY", "#183d49", "#ffebc6"],
  ["Street", "28th Street", "5TH AVENUE", "#144d42", "#ffffff"],
  ["Taste", "THE TABLE", "MODERN   DINING", "#ad4b36", "#fcf1db"],
  ["Shop", "ORDINARY", "GOODS   &   APPAREL", "#232936", "#f8eddb"],
  ["Club", "S T A T E", "HEALTH   CLUB", "#d8e9c4", "#112e29"],
  ["GT", "Q  MOTORS", "G R A N   T U R I S M O", "#14212b", "#ffcea1"],
  ["Pool", "POOL   ↑", "LOUNGE   /    SUN   DECK", "#123f4a", "#e9eed8"],
  ["Pool bar", "DALANDAN", "COLD    PRESSED    /    JUICE", "#f8db94", "#215142"],
  ["Residences", "LOBBY   ↓", "BONIFACIO    GRAND", "#103b40", "#fae8b4"],
  ["Bakery", "Choux", "PATISSERIE", "#fff3ed", "#903828"],
  ["East", "SOUTH FORD", "↑   KENNON ROAD", "#1a6748", "#ffffff"],
  ["Camp", "CAMP DRIVE", "CARS   /   SOUTH FORD", "#114a4f", "#f4f0db"],
])
  add(key, title, legend, bg, ink, key === "Bakery" ? 1 : 0)

export function board(f: Frame, key: string, x: number, y: number, z: number, width: number, height: number) {
  const id = lookup.get(key)
  if (id === undefined) throw new Error("Unknown Bonifacio board " + key)
  sign(f, id, x, y, z, width, height)
  const c = f.g.colors
  for (let j = c.length - 1; j >= c.length - 16; j -= 4) c[j] = 21
}
export function mural(f: Frame, x: number, y: number, z: number, w: number, h: number) {
  sign(f, 0, x, y, z, w, h)
  const c = f.g.colors
  for (let j = c.length - 1; j >= c.length - 16; j -= 4) c[j] = 26
}

export function citySigns(scene: Scene) {
  const sheet = document.createElement("canvas")
  sheet.width = 2048
  sheet.height = 4096
  const c = sheet.getContext("2d", { willReadFrequently: true })!
  if (all.length > 224) throw new Error("Bonifacio lettering atlas is full")
  for (const [i, b] of all.entries()) {
    c.save()
    c.translate((i % 8) * 256, Math.floor(i / 8) * 128)
    c.fillStyle = b.bg
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = c.strokeStyle = b.ink
    c.textAlign = "center"
    c.textBaseline = "middle"
    if (b.kind === 3) {
      c.lineWidth = 3
      c.strokeRect(7, 9, 242, 110)
    } else if (b.kind === 2) {
      c.beginPath()
      c.moveTo(119, 18)
      c.lineTo(128, 7)
      c.lineTo(137, 18)
      c.lineTo(128, 25)
      c.fill()
    }
    const font = b.kind === 1 ? "Georgia,serif" : "Arial, sans-serif"
    c.font = (b.kind === 1 ? "bold " : "800 ") + (b.legend ? (b.kind === 2 ? 40 : 46) : 57) + "px " + font
    c.fillText(b.title, 128, b.legend ? 50 : 65, b.kind === 3 ? 218 : 226)
    c.font = "700 19px Arial,sans-serif"
    if (b.legend) c.fillText(b.legend, 128, 94, 222)
    c.restore()
  }
  // A continuous painted ribbon beneath the corner screen, including fruit,
  // leaves, sunbursts and interlocking wave bands.
  c.save()
  c.translate(0, 3584)
  c.fillStyle = "#fb8356"
  c.fillRect(0, 0, 2048, 512)
  const colors = ["#ffb331", "#16496c", "#09ab98", "#ed456f", "#fff2bd", "#8c4da2"]
  for (let i = 0; i < 19; i++) {
    c.save()
    c.translate(i * 121 - 40, 200 + 112 * Math.sin(i * 4.3))
    c.rotate(i * 1.1)
    c.fillStyle = colors[i % 6]
    c.beginPath()
    c.arc(0, 0, 164, 0, Math.PI * 2)
    c.fill()
    for (let j = 0; j < 10; j++) {
      c.rotate(Math.PI / 5)
      c.fillStyle = colors[(i + (j % 2 ? 1 : 3)) % 6]
      c.beginPath()
      c.ellipse(0, 82, 23, 56, 0.36, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = "#ffcd4b"
    c.beginPath()
    c.arc(0, 0, 29, 0, 6.29)
    c.fill()
    c.restore()
  }
  for (let j = 0; j < 6; j++) {
    c.beginPath()
    c.lineWidth = 20
    c.strokeStyle = colors[j]
    for (let x = 0; x <= 2048; x += 4) c.lineTo(x, 366 + j * 22 + 59 * Math.sin(x * 0.013))
    c.stroke()
  }
  c.restore()
  const data = c.getImageData(0, 0, sheet.width, sheet.height)
  const texture = RawTexture.CreateRGBATexture(
    new Uint8Array(data.data.buffer),
    sheet.width,
    sheet.height,
    scene,
    true,
    false,
  )
  texture.anisotropicFilteringLevel = 8
  return texture
}
