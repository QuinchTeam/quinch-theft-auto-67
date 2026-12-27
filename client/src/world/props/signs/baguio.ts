import { properties } from "../../../../../shared/baguio/grade.js"
import { vendors } from "../../../../../shared/baguio/city.js"
import type { Frame } from "../../../rendering/frame.js"
import { sign } from "./panel.js"

type Style = "lodge" | "deco" | "paper" | "shop" | "highway" | "park" | "enamel"
type Board = { title: string; caption: string; bg: string; ink: string; style: Style }
const boards: Board[] = []
const index = new Map<string, number>()
export function color(n: number) {
  return "#" + n.toString(16).padStart(6, "0")
}
function make(title: string, caption: string, style: Style = "park", bg = "#14483f", ink = "#fff1bf") {
  if (index.has(title)) throw new Error("Duplicate Baguio sign " + title)
  index.set(title, 256 + boards.length)
  boards.push({ title, caption, style, bg, ink })
}
for (const b of properties) {
  const style = ["chalet", "log", "halfTimber", "mill"].includes(b.facade)
    ? "lodge"
    : ["fin", "streamline", "steps", "tower"].includes(b.facade)
      ? "deco"
      : ["arcade", "portico", "mansard"].includes(b.facade)
        ? "paper"
        : "shop"
  const dark = color(b.trim)
  if (style === "paper") make(b.name, b.specialty, style, "#fff1c9", dark)
  else make(b.name, b.specialty, style, dark, style === "deco" ? "#ffda85" : "#fff6df")
}
for (const [title, caption] of [
  ["ERNESTO GLOBAL CITY", "BAGUIO     •     MOUNTAIN DISTRICT"],
  ["BAGUIO", "WELCOME TO THE CITY OF PINES"],
  ["SESSION ROAD", "↑   CATHEDRAL      •      MARKET"],
  ["BURNHAM PARK", "←   LAKE      •      ROSE GARDEN"],
  ["KENNON ROAD", "↑    BAGUIO       1.5  km"],
  ["LION’S HEAD", "KENNON ROAD     •     CAMP 6"],
  ["VIEW DECK", "CORDILLERA OVERLOOK"],
  ["CAMP SEVEN", "HOT COFFEE     •     REST AREA"],
  ["MOUNTAIN PASS", "KEEP RIGHT     •     SLOW"],
  ["OUTLOOK DRIVE", "→     WRIGHT PARK     •     MINES VIEW"],
  ["UPPER SESSION", "↓   VICTORY CIRCLE"],
  ["SOUTHBOUND", "↓     PANTALAN"],
])
  make(title, caption, "highway", "#08594d", "#fffbee")
for (const [title, caption] of [
  ["Baguio City Hall", "MUNICIPAL HALL   •   PUBLIC SERVICE"],
  ["Cathedral Steps", "104 STEPS   •   MOUNT MARY"],
  ["Baguio Cathedral", "OUR LADY OF THE ATONEMENT"],
  ["The Mansion", "WRIGHT PARK"],
  ["Mines View", "LOOKOUT TERRACE"],
  ["Rose Garden", "BURNHAM PARK"],
  ["Orchidarium", "ORCHID HOUSE   •   NURSERY"],
  ["Phalaenopsis", "MOTH ORCHID"],
  ["Cattleya", "CORSAGE ORCHID"],
  ["Dendrobium", "CANE ORCHID"],
  ["Vanda", "HANGING ORCHID"],
  ["Cymbidium", "BOAT ORCHID"],
  ["Oncidium", "DANCING LADY"],
  ["Wright Park", "POOL OF PINES"],
  ["Pine Court", "OUTDOOR STAGE"],
  ["Skating Rink", "ROLLER SKATES   •   RENTALS"],
  ["Athletic Bowl", "TRACK   •   FIELD"],
  ["Botanical Garden", "THE FERN WALK"],
  ["Melvin Jones", "GRANDSTAND   •   FOOTBALL GREEN"],
  ["Children’s Park", "SWINGS   •   PLAYHOUSE"],
  ["Burnham Lake", "SWAN LANDING   •   BOATHOUSE"],
  ["Island Pavilion", "BURNHAM LAKE"],
  ["Harrison Road", "NIGHT MARKET"],
  ["Public Market", "LA TRINIDAD   •   FRESH PRODUCE"],
  ["Maharlika Bazaar", "TEXTILES   •   HANDICRAFTS"],
  ["Baguio Terminal", "PANTALAN     •     CAMP SEVEN"],
  ["Calderon Street", "SUNDAY ARTISTS"],
  ["Shanum Street", "ROSE GARDEN"],
  ["Kisad Road", "LODGE DISTRICT"],
  ["Abanao Street", "CITY HALL   •   BURNHAM PARK"],
  ["Baguio Dairy", "MILK   •   STRAWBERRIES"],
  ["Session Road", "BAGUIO   •   ERNESTO GLOBAL CITY"],
  ["Upper Market Lane", "PUBLIC MARKET"],
  ["Aurora Steps", "96 STEPS   •   RIDGE TRAIL"],
  ["Sunrise Terrace", "AURORA HEIGHTS"],
  ["Sky Bell", "MOUNTAIN TRAIL   •   BAGUIO"],
])
  make(title, caption)
for (const [title, caption, bg] of [
  ["Taho", "STRAWBERRY   •   UBE", "#be3346"],
  ["Puto Bumbong", "BUTTER   •   COCONUT", "#74345c"],
  ["Kape", "BENGUET ARABICA", "#643826"],
  ["Silog", "ALL DAY BREAKFAST", "#a03128"],
  ["Taxi", "BAGUIO", "#34543e"],
  ["Day Trip", "BAGUIO    •    PANTALAN", "#0b6170"],
  ["Uphill", "BAGUIO EXPRESS", "#ad353d"],
  ["Pines Line", "VICTORY CIRCLE", "#415386"],
  ["The Valley", "MOUNTAIN ROUTE", "#236b49"],
  ["Boats", "TICKETS   •   LIFE VESTS", "#295674"],
  ["Skate Hire", "OPEN DAILY", "#ac323d"],
  ["Bikes", "RENT BY THE HOUR", "#2c657f"],
  ["Sundays", "CHALK ART   •   SESSION", "#814866"],
  ["Habi", "WOVEN IN THE HIGHLANDS", "#653f75"],
  ["Chimes", "UP IN THE PINES", "#883940"],
  ["Ice Cream", "STRAWBERRY   •   VANILLA", "#ab425b"],
  ["Fresh Corn", "ROASTED   •   STEAMED", "#275743"],
  ["Mga Tala", "TONIGHT   •   7 PM", "#264268"],
  ["After Rain", "A MOUNTAIN STORY", "#793138"],
  ["Garage", "SERVICE BAY", "#274556"],
  ["Baguio 2600", "THE CITY OF PINES", "#235449"],
  ["Barako", "ESPRESSO   •   BENGUET DRIP", "#213d35"],
  ["Pan de ube", "PURPLE YAM   •   MILK LOAF", "#63375c"],
  ["Tisanes", "LEMONGRASS   •   GINGER", "#245549"],
  ["Inihaw", "PORK BELLY   •   GARLIC RICE", "#8f3326"],
  ["Almusal", "HOT CHOCOLATE   •   SUMAN", "#523323"],
  ["All day", "TAPSILOG   •   LONGSILOG", "#305273"],
  ["Iced tea", "CALAMANSI   •   HONEY", "#27624d"],
  ["Pan de sal", "FRESH FROM THE OVEN", "#753522"],
  ["Kakanin", "BIKO   •   BIBINGKA", "#6f4534"],
  ["Open", "WELCOME IN", "#126344"],
])
  make(title, caption, "enamel", bg)
for (const [i, title] of vendors.entries())
  make(title, i < 8 ? "FRESH TODAY" : "HANDMADE", "paper", "#ffecb9", i < 8 ? "#285638" : "#862d2d")

export function board(f: Frame, title: string, x: number, y: number, z: number, w: number, h: number) {
  const id = index.get(title)
  if (id === undefined) throw new Error("Missing Baguio sign " + title)
  sign(f, id, x, y, z, w, h)
}

export function paintLettering(c: CanvasRenderingContext2D) {
  if (boards.length > 256) throw new Error("Baguio sign atlas is full")
  for (const [i, b] of boards.entries()) {
    c.save()
    c.translate((i % 8) * 512, 8192 + Math.floor(i / 8) * 256)
    c.fillStyle = b.bg
    c.fillRect(0, 0, 512, 256)
    c.fillStyle = c.strokeStyle = b.ink
    c.lineWidth = 5
    const deco = b.style === "deco",
      highway = b.style === "highway",
      park = b.style === "park"
    const paper = b.style === "paper",
      lodge = b.style === "lodge"
    c.textAlign = "center"
    if (deco) {
      for (let j = 0; j < 3; j++)
        for (const side of [0, 1]) c.fillRect(side ? 380 + j * 28 : 8, 17 + j * 11, 124 - j * 28, 5)
      c.beginPath()
      c.moveTo(233, 30)
      c.lineTo(256, 8)
      c.lineTo(279, 30)
      c.lineTo(256, 50)
      c.fill()
    } else if (lodge || park) {
      c.strokeRect(10, 13, 492, 230)
      for (const x of [45, 467])
        for (let j = 0; j < 3; j++) {
          const d = 10 + 6 * j
          c.beginPath()
          c.moveTo(x - d, 206 + 8 * j)
          c.lineTo(x, 173 + 10 * j)
          c.lineTo(x + d, 206 + 8 * j)
          c.fill()
        }
    } else if (highway || paper) {
      c.strokeRect(10, 11, 492, 234)
      if (paper) {
        c.lineWidth = 2
        c.strokeRect(19, 21, 474, 214)
      }
    } else {
      c.fillRect(0, 12, 512, 8)
      c.fillRect(0, 235, 512, 8)
    }
    c.font = highway
      ? "bold 104px Arial,sans-serif"
      : deco
        ? "900 105px sans-serif"
        : paper
          ? "italic bold 122px Georgia,serif"
          : lodge || park
            ? "bold 102px Georgia,serif"
            : b.style === "enamel"
              ? "italic 900 122px sans-serif"
              : "bold 114px Arial,sans-serif"
    const text = deco ? b.title.toUpperCase() : b.title
    c.fillText(text, 256, deco ? 144 : 128, Math.min(439, Math.max(214, text.length * 38)))
    c.fillRect(deco ? 28 : 70, 156, deco ? 456 : 372, deco ? 7 : 3)
    c.font = "bold 43px Arial,sans-serif"
    c.fillText(b.caption.toUpperCase(), 256, 212, lodge || park ? 359 : 433)
    c.restore()
  }
}
