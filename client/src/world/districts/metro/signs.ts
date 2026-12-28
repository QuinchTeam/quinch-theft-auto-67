import { businesses, landmarks } from "../../../../../shared/metro/blocks.js"
import { condoNames } from "../../../../../shared/metro/residences.js"
import { manilaAvenues, manilaDistricts, manilaStreets, plazas } from "../../../../../shared/metro/roads.js"
import { skyways } from "../../../../../shared/metro/skyways.js"
import { stations } from "../../../../../shared/metro/transit.js"
import type { Frame } from "../../../rendering/frame.js"
import { sign } from "../../props/signs/panel.js"
import { mural, pictures } from "./murals.js"

export const lights = [
  0xff417c, 0x38ffce, 0xffbb48, 0xc8a5ff, 0x5cdaf8, 0xff6b40, 0xe8ec71, 0x62ef95, 0xff76c7, 0x83b7ff,
]
export const palette = [
  "#ff417c",
  "#38ffce",
  "#ffbb48",
  "#c8a5ff",
  "#5cdaf8",
  "#ff6b40",
  "#e8ec71",
  "#62ef95",
  "#ff76c7",
  "#83b7ff",
]
const inks = [
  "#3a112b",
  "#0d333a",
  "#492126",
  "#210f43",
  "#0b2541",
  "#421526",
  "#313721",
  "#142f35",
  "#37102d",
  "#142344",
]
type Graphic =
  | "bowl"
  | "store"
  | "machine"
  | "tower"
  | "logo"
  | "direction"
  | "eye"
  | "orbit"
  | "dial"
  | "sun"
  | "fish"
  | "coffee"
type Board = { title: string; legend: string; paint: number; graphic: Graphic }
export const boards: Board[] = []
const index = new Map<string, number>()
function add(title: string, legend: string, graphic: Graphic, paint: number) {
  if (index.has(title)) return
  index.set(title, boards.length)
  boards.push({ title, legend, graphic, paint: paint % 10 })
}
const sectors = {
  eatery: ["BUKAS 24 ORAS", "bowl"],
  store: ["BILI NA    /    TINGI • DAMI", "store"],
  repair: ["SERVICE   •   PARTS", "machine"],
  arcade: ["PISO PLAY   •   LEVEL 2", "dial"],
  office: ["METRO MANILA   •   HQ", "logo"],
  home: ["UNITS FOR RENT", "tower"],
  factory: ["SAFETY FIRST", "machine"],
} as const
for (const [key, names] of Object.entries(businesses)) {
  const [legend, icon] = sectors[key as keyof typeof sectors]
  for (const [i, name] of names.entries()) add(name, legend, icon, i * 7 + boards.length)
}
for (const [i, [name]] of Object.values(landmarks).entries())
  add(name, "PILIPINAS   /   SEKTOR  0" + (i + 1), "sun", i * 3)
for (const [i, d] of manilaDistricts.entries()) add(d.name, "M E T R O   M A N I L A", "direction", i * 9)
for (const [i, r] of [...manilaAvenues, ...manilaStreets].entries())
  add(r.name, "METRO MANILA    •    " + String(i + 1).padStart(2, "0"), "direction", 1)
for (const [i, s] of stations.entries())
  add("L2 " + s.name, "L I N Y A   D O S    •    0" + (i + 1), "direction", 2)
for (const [i, r] of skyways.entries()) add(r.name, "SKYWAY    •    KEEP RIGHT", "direction", i * 3)
for (const [i, p] of plazas.entries()) add(p.name, "T U L O Y   P O   K A Y O", "sun", i)
export const posters = [
  ["TUMINGIN", "EYEWIRE  •  NEW IRIS 05", "eye"],
  ["BUKAS PA", "BORROW TOMORROW", "orbit"],
  ["KURYENTE", "CHARGE FOR LESS", "dial"],
  ["ISANG ARAW", "MANILA SOLAR / 24H", "sun"],
  ["ULAP", "CLOUDLINE   /   9G", "orbit"],
  ["BANTAY", "CITY SURVEILLANCE", "eye"],
  ["SULIT!", "2 FOR 1 LATE SHIFT", "bowl"],
  ["PANAGINIP", "LIVE AT ORBITAL COURT", "eye"],
  ["ORAS", "TIME IS CREDIT", "dial"],
  ["HILAGA", "FLY ABOVE THE CROWD", "orbit"],
  ["KUMAIN KA", "BREAKFAST ALL DAY", "bowl"],
  ["GISING", "SYNTH COFFEE", "sun"],
  ["HULOG", "NO CASH DOWN", "tower"],
  ["BUHAY", "LIFE EXTENSION", "eye"],
  ["BAGONG MUNDO", "OWN THE SKY", "tower"],
  ["TANSAN", "ISANG TAGAY   •   5°C", "dial"],
] as const
for (const [i, [title, legend, graphic]] of posters.entries()) add(title, legend, graphic, i * 3)
for (const [t, l, g, p] of [
  ["ESTERO", "PUMPING STATION   /   07", "machine", 2],
  ["ILALIM 01", "SALAMIN    /    KANLURAN", "machine", 5],
  ["ILALIM 02", "SALAMIN    /    SILANGAN", "machine", 5],
  ["BOMBA", "BAWAL HAWAKAN", "machine", 2],
  ["BABALA", "FLOOD RISK    •    6 M", "direction", 5],
  ["LABAS", "EXIT TO STREET   ↑", "direction", 1],
  ["BYPASS", "MAINTENANCE   /   12", "direction", 4],
  ["METRO MANILA", "MALIGAYANG PAGDATING", "sun", 0],
  ["LIMA", "LEVEL 05   /   STREET", "direction", 1],
  ["TAWIRAN", "OVERPASS    /    ↑", "direction", 2],
  ["L2", "SERVICE   •   LINYA DOS", "direction", 2],
  ["USOK", "RESPIRATOR ZONE", "machine", 5],
  ["HINAY", "SLOW    •    ROADWORK", "direction", 2],
  ["NASAAN KA?", "SIGNAL LOST", "eye", 0],
  ["HULING BIYAHE", "BAYBAY    •    PIER SIYETE", "direction", 1],
  ["MANILA BAY", "SA TABING DAGAT", "sun", 1],
  ["BAYWALK", "BAYBAYIN  •  PROMENADE", "sun", 4],
  ["PIER 06", "NORTH HARBOR", "machine", 2],
  ["DAUNGAN", "HARBOR   •   CARGO", "machine", 5],
  ["FERRY", "PANTALAN   /   PIER 06", "direction", 2],
  ["KAPITAN", "SHIPPING CO.", "logo", 5],
  ["PASYALAN", "OPEN FROM 5 AM", "sun", 1],
  ["LUNTIAN PARK", "HARDIN NG BAYAN", "sun", 4],
  ["SAKAY", "FERRY TICKETS", "direction", 2],
  ["KALASAG", "COLD STORAGE", "machine", 5],
  ["MAYNILA", "MARAMING SALAMAT", "sun", 1],
  ["06", "CONTROL TOWER", "tower", 2],
  ["PORT AUTHORITY", "PIER 06    /    MAYNILA", "logo", 5],
  ["SARIWANG ISDA", "BAGONG HULI  •  04:00", "fish", 4],
  ["BANGUS", "MULA SA PALAISDAAN", "fish", 1],
  ["LUTONG DAGAT", "IHAW-IHAW SA BAYBAY", "bowl", 5],
  ["BANCA", "SAKAY NA    /    PIER", "direction", 2],
  ["KAPENG BARAKO", "BATANGAS    •    MAINÍT", "coffee", 2],
] as const)
  add(t, l, g, p)

// Block names, warning plates and unit numbers need their own contrast at
// street level. Keep the same UV slots as the larger illuminated adverts.
const lettering: Record<string, [string, string]> = {
  "7-Eleven": ["#f6f0d6", "#006346"],
  Jollibee: ["#ce1725", "#fffcee"],
  "24 HOURS": ["#006647", "#fffcea"],
  Chickenjoy: ["#bd1924", "#ffe497"],
  Coffee: ["#512c26", "#ffc68e"],
  Ice: ["#164868", "#e4f7ff"],
  "Rice Meals": ["#195442", "#fff6b7"],
  Merienda: ["#d95720", "#fff2cd"],
  "Cold Drinks": ["#125d68", "#c0faec"],
  "Salamat!": ["#ab2e2b", "#fff1db"],
  Palabok: ["#f5ad33", "#812820"],
  Yumburger: ["#b71b31", "#ffe48c"],
  "Pick Up": ["#6c2334", "#ffe7b3"],
  "Order Here": ["#db3623", "#fff6d6"],
  EXIT: ["#006348", "#fffde5"],
  STAIRS: ["#006348", "#fffde5"],
  "SLOW 40": ["#f39723", "#271b26"],
  ARAW: ["#006149", "#fffee2"],
  LUNA: ["#006149", "#fffee2"],
  MERGE: ["#f19722", "#1f1825"],
  "WALANG TAWIRAN": ["#ad1836", "#fffde6"],
  "ROOF DECK": ["#253749", "#d4eee2"],
  LOBBY: ["#243347", "#f3d9a8"],
  "BAWAL MAGKALAT": ["#f0dbaf", "#af2e27"],
  "MATAAS NA BOLTAHE": ["#efb63c", "#201e19"],
  TUBIG: ["#165ca3", "#f3ecdb"],
}
for (let i = 0; i < 10; i++) lettering[i] = ["#164362", "#f5f2dd"]
for (const [i, name] of condoNames.entries()) lettering[name] = [i % 2 ? "#542437" : "#1f3347", "#fff4d8"]
for (const title of Object.keys(lettering)) add(title, "", "store", 0)
for (const name of pictures) add(name, "", "store", 0)

export const signColumns = 8,
  signRows = Math.ceil(boards.length / signColumns)
const w = 256,
  h = 96
export function label(
  f: Frame,
  title: string,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  vertical = false,
) {
  const slot = index.get(title)
  if (slot === undefined) throw new Error("Missing Metro Manila sign " + title)
  const start = f.g.colors.length
  sign(f, slot, x, y, z, width, height)
  if (vertical)
    for (let i = start; i < start + 16; i += 4) {
      const u = f.g.colors[i]
      f.g.colors[i] = 1 - f.g.colors[i + 1]
      f.g.colors[i + 1] = u
    }
}

type Brush = CanvasRenderingContext2D
function symbol(c: Brush, graphic: Graphic, ink: string, accent: string) {
  c.save()
  c.translate(41, 48)
  c.fillStyle = accent
  c.strokeStyle = accent
  c.lineWidth = 3
  function circle(x: number, y: number, r: number, fill = false) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    if (fill) c.fill()
    else c.stroke()
  }
  if (graphic === "fish") {
    c.rotate(-0.24)
    c.beginPath()
    c.moveTo(-32, 0)
    c.quadraticCurveTo(-11, -26, 17, -2)
    c.lineTo(31, -15)
    c.lineTo(28, 0)
    c.lineTo(31, 15)
    c.lineTo(17, 2)
    c.quadraticCurveTo(-11, 26, -32, 0)
    c.fill()
    c.fillStyle = ink
    circle(-21, -2, 2.7, true)
    c.fillRect(-14, -9, 2.6, 18)
    c.fillStyle = accent
    circle(-27, -20, 3.2)
    circle(-19, -26, 1.6)
  } else if (graphic === "coffee") {
    circle(14, 6, 10)
    c.fillRect(-21, -6, 36, 21)
    c.fillRect(-17, 14, 28, 5)
    c.fillRect(-26, 22, 47, 3)
    for (let i = -1; i <= 1; i++) {
      c.beginPath()
      c.moveTo(i * 10 - 3, -10)
      c.bezierCurveTo(i * 10 + 5, -16, i * 10 - 10, -21, i * 10 - 3, -27)
      c.stroke()
    }
  } else if (graphic === "bowl") {
    c.beginPath()
    c.arc(0, 0, 26, 0, Math.PI)
    c.fill()
    c.fillRect(-14, 22, 28, 4)
    c.fillStyle = ink
    c.fillRect(-20, 5, 40, 3)
    for (let i = -1; i <= 1; i++) {
      c.beginPath()
      c.moveTo(i * 10, -5)
      c.bezierCurveTo(i * 10 + 9, -14, i * 10 - 9, -22, i * 10, -29)
      c.stroke()
    }
  } else if (graphic === "eye") {
    c.beginPath()
    c.moveTo(-32, 0)
    c.quadraticCurveTo(0, -35, 32, 0)
    c.quadraticCurveTo(0, 35, -32, 0)
    c.closePath()
    c.fill()
    c.fillStyle = ink
    circle(0, 0, 13, true)
    c.fillStyle = accent
    circle(0, 0, 8, true)
    c.fillStyle = "#ffffff"
    circle(-4, -4, 3, true)
    for (let i = -2; i <= 2; i++) c.fillRect(i * 8, -32 + 2 * Math.abs(i), 2, 8)
  } else if (graphic === "tower" || graphic === "store") {
    for (let i = -1; i <= 1; i++) {
      const top = graphic === "store" ? -13 : -28 + Math.abs(i + 1) * 8
      c.fillRect(i * 16 - 6, top, 13, 22 - top)
      c.fillStyle = ink
      for (let j = top + 4; j < 17; j += 7) c.fillRect(i * 16 - 4, j, 8, 3)
      c.fillStyle = accent
    }
    if (graphic === "store") c.fillRect(-27, -21, 55, 7)
  } else if (graphic === "direction") {
    c.beginPath()
    c.moveTo(-26, -5)
    c.lineTo(4, -5)
    c.lineTo(4, -19)
    c.lineTo(26, 0)
    c.lineTo(4, 19)
    c.lineTo(4, 5)
    c.lineTo(-26, 5)
    c.fill()
  } else if (graphic === "orbit") {
    circle(0, 0, 22)
    c.rotate(-0.4)
    c.beginPath()
    c.ellipse(0, 0, 36, 7, 0, 0, Math.PI * 2)
    c.stroke()
    circle(24, -18, 4, true)
  } else {
    const sun = graphic === "sun"
    circle(0, 0, sun ? 16 : 13, true)
    if (!sun) {
      c.fillStyle = ink
      circle(0, 0, 7, true)
      c.fillStyle = accent
    }
    for (let i = 0; i < 12; i++) {
      c.fillRect(-2, 17, 4, i % 3 ? 8 : 14)
      c.rotate(Math.PI / 6)
    }
    if (graphic === "dial" || graphic === "logo") circle(0, 0, 28)
  }
  c.restore()
}

// One atlas for all emissive storefronts, station placards and roof ads.
export function signAtlas() {
  const canvas = document.createElement("canvas")
  canvas.width = signColumns * w
  canvas.height = signRows * h
  const c = canvas.getContext("2d", { willReadFrequently: true })!
  for (const [i, b] of boards.entries()) {
    c.save()
    c.translate((i % signColumns) * w, Math.floor(i / signColumns) * h)
    const painting = pictures.indexOf(b.title)
    if (painting >= 0) {
      c.beginPath()
      c.rect(0, 0, w, h)
      c.clip()
      mural(c, painting)
      c.restore()
      continue
    }
    if (Object.hasOwn(lettering, b.title)) {
      const [panel, text] = lettering[b.title]
      const number = b.title.length === 1
      c.fillStyle = panel
      c.fillRect(0, 0, w, h)
      c.fillStyle = c.strokeStyle = text
      c.textBaseline = "middle"
      c.textAlign = "center"
      c.lineWidth = 2
      if (number) c.scale(2.5, 1)
      if (b.title === "7-Eleven") {
        c.fillStyle = "#d93220"
        c.font = "900 85px Arial, sans-serif"
        c.fillText("7", 35, 55)
        c.fillStyle = text
        c.font = "900 49px Arial, sans-serif"
        c.fillText("-ELEVEN", 151, 52, 184)
      } else {
        const food = b.title === "Jollibee" || b.title === "Chickenjoy" || b.title === "Coffee"
        if (!number && !food) c.strokeRect(7, 7, w - 14, h - 14)
        c.font = "900 " + (number ? 93 : food ? 71 : 58) + "px Arial, sans-serif"
        c.fillText(b.title, number ? w / 5 : w / 2, 53, w - 31)
      }
      c.restore()
      continue
    }
    const ad = posters.some((p) => p[0] === b.title)
    const accent = palette[b.paint],
      ink = inks[b.paint]
    const reverse = !ad && i % 5 === 3
    const fg = reverse ? ink : accent,
      bg = reverse ? accent : ink
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.strokeStyle = fg
    c.lineWidth = 2
    c.strokeRect(6, 6, w - 12, h - 12)
    if (ad) {
      c.globalAlpha = 0.21
      for (let j = 0; j < 16; j++) ((c.fillStyle = accent), c.fillRect(12, 10 + j * 5, 62, 1))
      c.globalAlpha = 1
      c.shadowBlur = 7
      c.shadowColor = accent
    }
    symbol(c, b.graphic, bg, fg)
    c.fillStyle = fg
    c.fillRect(80, 16, 1.5, 62)
    c.fillRect(90, 57, 151, 2)
    c.font = "900 32px 'Arial Black', sans-serif"
    c.textAlign = "center"
    c.textBaseline = "middle"
    c.fillStyle = reverse ? ink : "#fff4db"
    c.fillText(b.title.toUpperCase(), 165, 37, 151)
    c.fillStyle = fg
    c.font = "bold 13px Arial, sans-serif"
    c.fillText(b.legend, 165, 72, 151)
    c.restore()
  }
  return c.getImageData(0, 0, canvas.width, canvas.height)
}
