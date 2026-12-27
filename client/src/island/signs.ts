import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { neighborhoods, roads, type Area } from "../../../shared/streets.js"
import { lots } from "../../../shared/village.js"
import { families } from "../../../shared/households.js"
import { directory } from "./directory.js"
import type { Frame } from "./architecture.js"
import { paintLettering } from "./baguio/lettering.js"

const districts = Object.keys(neighborhoods) as Area[]
export const districtSign = (area: Area) => 32 + districts.indexOf(area)
const boards = [
  ["NENA'S", "SARI-SARI STORE", "#a72c27", "#fff1bc"],
  ["PANDESAL", "PANADERYA NI LITO", "#f1c03c", "#7d291c"],
  ["KAINAN", "LUTONG BAHAY", "#066455", "#fff1c4"],
  ["TINDÀHAN", "NI ALING LUZ", "#1378a8", "#ffffdb"],
  ["GUPIT", "BARBER SHOP", "#e1dfcc", "#173d5e"],
  ["BIGASAN", "TINGI  •  SAKO", "#ce4125", "#fff4bf"],
  ["TUBIG", "WATER REFILLING", "#3499a5", "#fff5d7"],
  ["PISO WI-FI", "LOAD DITO", "#5d3874", "#ffdf65"],
  ["BOTIKA", "GAMOT AT BITAMINA", "#ffefd2", "#197453"],
  ["TAPSILOG", "BUKAS 24 ORAS", "#ffca42", "#862c23"],
  ["KAPE AT TINAPAY", "KAPENG BARAKO", "#583324", "#ffe7ae"],
  ["MERYENDA", "HALO-HALO  •  TURON", "#147172", "#fff3c5"],
  ["SAMPAGUITA", "MGA BULAKLAK", "#ad4064", "#fff2c0"],
  ["HILOT", "MASSAGE  •  SPA", "#12616c", "#ffeeba"],
  ["PANTALAN INN", "ROOMS FOR RENT", "#254757", "#ffdb80"],
  ["PUERTO", "BRGY. PANTALAN", "#0a5966", "#fff1b6"],
  ["PANTALAN", "PALENGKE  •  PIER", "#ffbc2f", "#261e24"],
  ["BAWAL", "MAGTAPON NG BASURA", "#f6efcc", "#af352c"],
  ["MABAGAL", "MARAMING BATA", "#e9b338", "#2f302d"],
  ["PANTALAN", "LIGA NG BARANGAY", "#0e6265", "#ffeba9"],
  ["LANZONES", "PUROK 2", "#16644d", "#f1f3ca"],
  ["SANTOL", "PUROK 3", "#16644d", "#f1f3ca"],
  ["MANGGA", "PUROK 4", "#16644d", "#f1f3ca"],
  ["NARRA", "PUROK 5", "#16644d", "#f1f3ca"],
  ["SARIWANG ISDA", "DIRETSO SA BANGKA", "#be4227", "#ffe7aa"],
  ["BRGY. PANTALAN", "MALIGAYANG PAGDATING", "#17716d", "#fff3ca"],
  ["Y E L O", "MAYROON DITO", "#276791", "#fffad6"],
  ["BIBINGKA", "MAINIT NA MAINIT", "#b33727", "#ffdfa6"],
  ["PANTALAN", "KAPILYA", "#235786", "#ffe6aa"],
  ["UKAY-UKAY", "BAGONG DATING", "#ab4265", "#ffefbc"],
  ["MOTOR SHOP", "VULCANIZING", "#28373f", "#ffc742"],
  ["PALENGKE", "BAGONG HULI", "#188972", "#fff0cf"],
  ...districts.map((area, i) => [
    neighborhoods[area].toUpperCase(),
    "PUROK " + (i + 1) + "   •   PANTALAN",
    "#11605d",
    "#fff4bf",
  ]),
  ["SINE LUNA", "NGAYONG GABI   •   7:30", "#9e282e", "#ffe5a3"],
  ["HULING BIYAHE", "ISANG PELIKULA", "#162e51", "#ffd684"],
  ["PAARALAN", "ELEMENTARYA NG PANTALAN", "#164c82", "#fff6c6"],
  ["YELUHAN", "BLOKE   •   DUROG   •   TUBIG", "#275582", "#d5f7ed"],
  ["HURNONG BAYAN", "MGA BANGA AT PASO", "#8a3a23", "#ffdd99"],
  ["DINA", "TAHI   •   BURDA   •   RETASO", "#7f2756", "#ffe0bc"],
  ["BAGONG UMAGA", "PANTALAN   •   09", "#293e50", "#fef0c8"],
  ["DATING DAAN", "SARADO MATAPOS ANG BAGYO", "#ffcd57", "#4c231a"],
  ["ALING CELY", "BULAKLAK   •   HALAMAN", "#286940", "#f3ebaa"],
  ["GULAYAN", "SAKAHAN NG PANTALAN", "#527635", "#fff4cd"],
  ["PRUTAS", "SAGING   •   MANGGA", "#aa3822", "#ffe69a"],
  ["ISDAAN", "MULA SA DAUNGAN", "#12667a", "#fffdf0"],
  ["DAING", "PILI   •   BILAD   •   BALOT", "#934222", "#f9e2b3"],
  ["SAKAYAN", "PALENGKE   •   PANTALAN", "#efa735", "#362f32"],
  ["BANGKA NI RAMOS", "KUMPUNI   •   MULA 1972", "#1d535c", "#ffdea1"],
  ["HANGGANG DITO", "ANG BAHA NOONG BAGYO", "#f2eada", "#953c29"],
  ["FINALS NG LIGA", "SABADO   •   7 NG GABI", "#194877", "#ffe08a"],
  ["SINE LUNA", "DALAWANG PALABAS", "#f7d5a0", "#9e2c22"],
  ["SA TABI NG ILOG", "MATINEE   •   3:00", "#004249", "#ffefbc"],
  ["MAG-INGAT", "MAY TUMATAWID NA BATA", "#f2d359", "#362f32"],
]
const shopStart = boards.length

export const shopSigns = new Map<number, number>()
const tenants = new Map<string, number>()
for (const b of lots) {
  if (b.kind !== "store") continue
  const street = roads[b.road].name
  const key = street + "/" + b.household
  const position = tenants.get(key) ?? 0
  const merchant = directory[b.household]?.filter(([name]) => name === street)[position]
  if (!merchant) continue
  tenants.set(key, position + 1)
  const [, title, specialty] = merchant
  const [, , bg, fg] = boards[families[b.household].board]
  shopSigns.set(b.id, boards.length)
  boards.push([title.toUpperCase(), specialty.toUpperCase(), ...(b.seed % 3 === 1 ? [fg, bg] : [bg, fg])])
}

export const signColumns = 8,
  signRows = 64
export function storefronts(scene: Scene) {
  const sheet = document.createElement("canvas")
  sheet.width = 2048
  sheet.height = 4096
  const c = sheet.getContext("2d")!
  c.scale(sheet.width / (signColumns * 512), sheet.height / (signRows * 256))
  for (const [i, [title, small, bg, fg]] of boards.entries()) {
    const x = (i % signColumns) * 512,
      y = Math.floor(i / signColumns) * 256
    c.fillStyle = bg
    c.fillRect(x, y, 512, 256)
    c.fillStyle = c.strokeStyle = fg
    c.lineWidth = 5
    c.strokeRect(x + 12, y + 12, 488, 232)
    c.textAlign = "center"
    c.font =
      i < shopStart || i % 3 === 0
        ? "italic 1000 112px Arial, sans-serif"
        : i % 3 === 1
          ? "bold 104px Georgia, serif"
          : "900 103px Arial, sans-serif"
    c.fillText(title, x + 256, y + 133, 446)
    c.fillRect(x + 39, y + 155, 434, 4)
    c.font = "bold 46px Arial, sans-serif"
    c.fillText(small, x + 256, y + 213, 433)
  }
  paintLettering(c)
  const pixels = c.getImageData(0, 0, sheet.width, sheet.height).data
  return RawTexture.CreateRGBATexture(
    new Uint8Array(pixels.buffer),
    sheet.width,
    sheet.height,
    scene,
    true,
    false,
  )
}

// Encode the corners and board number in vertex color to batch signs with their walls.
export function sign(
  f: Frame,
  index: number,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
) {
  const i = f.g.positions.length / 3
  const n = f.at(0, 0, -1),
    o = f.at(0, 0, 0)
  for (const [u, v] of [
    [0, 1],
    [1, 1],
    [1, 0],
    [0, 0],
  ]) {
    const p = f.at(x + (u - 0.5) * width, y + (1 - v) * height, z)
    f.g.point(
      ...p,
      ((u * 255) << 16) + ((v * 255) << 8) + (index % 256),
      n[0] - o[0],
      0,
      n[2] - o[2],
      index >= 256 ? 17 : 11,
    )
  }
  f.g.quad(i, i + 1, i + 2, i + 3)
}
