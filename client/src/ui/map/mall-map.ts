import { mallX, mallZ, levelY } from "../../../../shared/moa/site.js"
import { shops, rink } from "../../../../shared/moa/retail.js"
import { arcadeBays } from "../../../../shared/moa/arcade.js"
import { terminalStops, terminalBays } from "../../../../shared/moa/terminal.js"
import { southWalk } from "../../../../shared/moa/galleries.js"
import { promenade, pier, lookout } from "../../../../shared/moa/baywalk.js"
import { avenues, groves, mallTrees } from "../../../../shared/moa/boulevard.js"
import { flights, pieces, mallSolids } from "../../../../shared/moa/layout.js"
import { parkingRows } from "../../../../shared/moa/parking.js"
import { amphitheatre, sanctuary, pitch, pawPark } from "../../../../shared/moa/sky.js"
import { circles, fences, stalls } from "../../../../shared/by-the-bay/sites.js"
import { rideStations } from "../../../../shared/by-the-bay/layout.js"
import { floorNames, floorTitles, mallView } from "./mall-directory.js"

type Canvas = CanvasRenderingContext2D
const ink = "#123b48",
  mint = "#9aead1",
  pearl = "#fcf3d6",
  tau = Math.PI * 2
const fill = {
  style: "#be8db2",
  sports: "#85a2cc",
  tea: "#df975e",
  dining: "#df975e",
  tech: "#6baec3",
  books: "#bb956f",
  design: "#c98fa5",
  jewel: "#b7996e",
  toy: "#cb9fa7",
  kitchen: "#df975e",
  games: "#6baec3",
}
function tools(c: Canvas) {
  function box(x: number, z: number, w: number, d: number, color: string, corner = 0) {
    c.fillStyle = color
    if (!corner) c.fillRect(x - w / 2, z - d / 2, w, d)
    else {
      c.beginPath()
      c.roundRect(x - w / 2, z - d / 2, w, d, corner)
      c.fill()
    }
  }
  function disc(x: number, z: number, r: number, color: string) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, z, r, 0, tau)
    c.fill()
  }
  return { box, disc }
}

// Draw in metres so the island, the indoor minimap and the directory share
// a single survey. Water is east and the North Wing is above the atrium.
function streets(c: Canvas) {
  const { box, disc } = tools(c)
  box(-4, 0, 646, 696, "#dbcfb3")
  box(360, 0, 80, 496, "#ead8ad")
  for (const p of [promenade, pier, lookout]) box(p.u, p.v, p.w, p.d, "#cd9464")
  for (const a of avenues) box(a.u, a.v, a.w, a.d, "#586473")
  for (const v of [-138, 138]) box(0, v, 288, 18, "#586473")
  for (const p of groves) box(p.u, p.v, p.w, p.d, "#75a673", 4)
  for (const t of terminalStops) {
    box(t.u, t.v, 107, 44, "#526372")
    box(t.u, t.v, 89, 10.6, "#ece4c8", 2)
  }
  for (const b of terminalBays) box(b.u, b.v, 12, 4, b.number % 2 ? "#f9b830" : "#75e2d6", 1)
  for (const t of mallTrees) {
    disc(t.x - mallX, t.z - mallZ, 3.8, "#387462")
    disc(t.x - mallX - 1, t.z - mallZ + 1, 2.4, "#98c96e")
  }
  disc(-244, 0, 44, "#586473")
  disc(-244, 0, 24, "#729c60")
  disc(-244, 0, 16, pearl)
  disc(-244, 0, 13, "#248da2")
  box(-244, 0, 24, 2, pearl)
  box(-244, 0, 2, 24, pearl)
  box(360, 0, 72, 487, "#ceaa79", 7)
  for (const p of fences) {
    box(p.x - mallX, p.z - mallZ, p.width, p.depth, "#9b614e", 8)
    box(p.x - mallX, p.z - mallZ, p.width - 6, p.depth - 6, "#ecbd76", 6)
  }
  for (const t of circles) {
    disc(t.x - mallX, t.z - mallZ, t.radius, "#a45b5a")
    disc(t.x - mallX, t.z - mallZ, t.radius * 0.65, pearl)
  }
  for (const [x, z] of stalls) box(x - mallX, z - mallZ, 6, 8, "#b14e50")
  for (const s of rideStations) disc(s.x - mallX, s.z - mallZ, 5.5, "#ffdfa1")
}
function sky(c: Canvas) {
  const { box, disc } = tools(c)
  box(0, 0, 262, 242, "#adc68b")
  for (let i = -5; i <= 5; i++) box(0, i * 10.4, pitch.halfWidth * 2, 10.5, i % 2 ? "#368967" : "#3e926c")
  for (const s of [-1, 1]) {
    box(s * 37, 0, 1.2, 115, pearl)
    box(0, pitch.halfLength * s, 74, 1.2, pearl)
    for (const d of [-1, 1]) box(s * 43, d * 25, 7, 47, "#557b9c")
    box(0, s * 50, 35, 14, pearl)
    box(0, s * 50, 33, 12, "#3e926c")
  }
  disc(0, 0, 10, pearl)
  disc(0, 0, 9, "#3e926c")
  box(0, 0, 74, 1.25, pearl)
  disc(amphitheatre.u, amphitheatre.v, 22, "#c39268")
  disc(amphitheatre.u, amphitheatre.v, 12, pearl)
  disc(sanctuary.u, sanctuary.v, 19, "#60856d")
  disc(sanctuary.u, sanctuary.v, 13, "#9dc683")
  box(pawPark.u, 0, pawPark.w, pawPark.d, "#669866", 6)
}
export function paintMall(c: Canvas) {
  c.save()
  c.translate(mallX, mallZ)
  const { box, disc } = tools(c)
  streets(c)
  box(2, -3, 269, 544, "#787974")
  box(0, 0, 264, 540, "#e4e3ce")
  for (const v of [-138, 138]) box(0, v, 264, 32, "#87adbd")
  for (const s of [-1, 1]) {
    for (const u of [-75, -26, 26, 75]) box(u, s * 209, 39, 80, "#4a7184", 1.5)
    for (let j = 0; j < 7; j++) box(0, s * (179 + j * 10), 192, 1.65, "#b1cac3")
  }
  box(220, -3, 121, 495, "#7e857d")
  box(216, 0, 120, 496, "#e3dfc8")
  box(216, 0, 106, 478, "#9fb295")
  for (const v of [-138, -70, 70, 138]) box(144, v, 26, 16, "#97b4bc")
  box(246, 0, 42, 48, "#5995ab")
  disc(189, 216, 26, "#5e819c")
  disc(189, 216, 19, "#8ab9c3")
  box(-143, 0, 24, 520, "#a4bec0")
  box(southWalk.u, southWalk.v, southWalk.w, southWalk.d, "#e5dfa9")
  disc(-132, 0, 27, "#5a95a2")
  sky(c)
  c.restore()
}

export function paintFloor(c: Canvas, floor: number) {
  const { box } = tools(c)
  c.save()
  c.translate(mallX, mallZ)
  if (floor === 1) streets(c)
  const y = levelY(floor)
  for (const { solid: s, finish } of pieces) {
    if (Math.abs(s.y - y) > 0.14) continue
    const tint =
      finish === "garage"
        ? "#9aabb1"
        : finish === "gallery"
          ? "#eedfc6"
          : finish === "sky"
            ? "#a9c9a0"
            : undefined
    if (tint) box(s.x - mallX, s.z - mallZ, s.width, s.depth, tint)
  }
  if (floor === 4) sky(c)
  for (const row of parkingRows)
    if (row.floor === floor) {
      box(row.u, row.v, 3.25 * row.slots, 5.75, "#657786")
      for (let i = 1; i < row.slots; i++) box(row.u + 3.25 * (i - row.slots / 2), row.v, 0.65, 5.75, pearl)
    }
  if (floor === 3) box(rink.u, 0, rink.w, rink.d, "#82d7e8", 6)
  for (const s of shops)
    if (s.floor === floor) {
      c.save()
      c.translate(s.u, s.v)
      c.rotate(s.angle)
      box(0, 0, s.w, s.d, fill[s.trade], 1.25)
      box(0, -s.d / 2, s.door, 2.5, "#fff4cc")
      c.restore()
    }
  for (const s of mallSolids) {
    if (s.bottom >= y + 1.8 || s.y <= y + 0.8 || s.slope || Math.max(s.width, s.depth) < 2.5) continue
    c.save()
    c.translate(s.x - mallX, s.z - mallZ)
    c.rotate(Math.atan2(s.sin, s.cos))
    box(0, 0, Math.max(1.6, s.width), Math.max(1.6, s.depth), s.y > y + 3 ? "#334f5b" : "#4c5e6c95")
    c.restore()
  }
  for (const bay of arcadeBays)
    if (bay.floor === floor) {
      for (const k of bay.kiosks) box(k.u, k.v, 7, 4.5, k.stock === "desk" ? "#2776aa" : "#cc8344", 1)
      for (const g of bay.gardens) box(g.u, g.v, 8, 3.2, "#639973", 1)
    }
  // On a middle floor the same escalator goes up and down.
  for (const f of flights) {
    if (f.floor !== floor && f.floor + 1 !== floor) continue
    box(f.u, f.v, f.w + 2, f.d + 3, ink, 2)
    box(f.u, f.v, f.w, f.d, f.drive ? "#859aa7" : "#50d8bd", 1)
    for (let i = -2; i <= 2; i++) box(f.u + (i * f.w) / 6, f.v, 0.95, f.d - 1, ink)
  }
  c.restore()
}

export function paintMallGuide(c: Canvas, floor: number) {
  c.save()
  const k = 512 / mallView.radius
  c.fillStyle = floor === 1 ? "#072d3e74" : "#0e2d3bef"
  c.fillRect(0, 0, 1024, 1024)
  c.save()
  c.translate(512, 512)
  c.scale(k, -k)
  c.translate(-mallView.x, -mallView.z)
  paintFloor(c, floor)
  c.restore()
  const label = (title: string, u: number, v: number, size = 21, color = pearl) => {
    const x = 512 + (u + mallX - mallView.x) * k,
      z = 512 - v * k
    c.font = "bold " + size + "px system-ui,sans-serif"
    c.lineJoin = "round"
    c.textBaseline = "middle"
    c.textAlign = "center"
    c.strokeStyle = "#102f3af4"
    c.lineWidth = 7
    c.strokeText(title, x, z)
    c.fillStyle = color
    c.fillText(title, x, z)
  }
  if (floor === 1) {
    label("MOA Globe", -244, -58)
    for (const t of terminalStops) label(t.v > 0 ? "North Terminal" : "South Terminal", t.u, t.v, 18)
    label("MOA Eye", 346, 90, 20)
    label("Bay Flyers", 346, -34, 18)
    label("Lookout", 454, 29, 16)
    label("Viking", 350, 205, 18)
    label("Carousel", 346, 159, 18)
    label("Coaster", 346, -122, 20)
    label("SM by the Bay", 327, 267)
    label("Seaside Blvd", 287, -281, 19)
  }
  if (floor >= 1 && floor < 4) {
    if (floor === 2) label("South Footbridge", southWalk.u, southWalk.v + 14, 16)
    label(["", "Hypermarket", "Cyberzone", "North Commons"][floor], 0, 185)
    label("The SM Store", 0, -185)
    label(["", "Cinema", "IMAX", "Director’s Club"][floor], 216, 188, 19)
    label(["", "Cinema", "Game Zone", "Game Park"][floor], 216, -190, 19)
    label("Music Hall", 224, 0, 19)
    if (floor === 3) {
      label("Food Hall", -25, 0, 19)
      label("Ice rink", 85, 0, 19)
    } else label("Atrium", -56, 0, 19)
    label("Main Mall", 0, -79, 19)
    label("North Arcade", 0, 138, 18)
    label("South Arcade", 0, -138, 18)
  }
  if (floor === 0) label("Lower concourse", 0, 0)
  if (floor === 4) {
    label("Pitch", 0, 0, 19)
    label("Paw Park", 88, 0, 18)
    label("Sanctuary", -100, 42, 17)
    label("Theatre", -100, -51, 17)
    label("Sky Plaza", 0, 86, 20)
    label("Sea Gardens", 208, 20, 17)
    label("Bay Lounge", 220, 192, 17)
    label("Sunset Deck", 217, -198, 17)
  }
  label("North Parking", 0, 279, 20)
  label("South Parking", 0, -279, 20)
  c.fillStyle = "#092d39"
  c.fillRect(0, 0, 1024, 86)
  c.fillStyle = mint
  c.fillRect(0, 84, 1024, 2)
  c.textAlign = "left"
  c.textBaseline = "middle"
  c.font = "bold 31px Georgia,serif"
  c.fillStyle = pearl
  c.fillText(floorNames[floor] + "   ·   " + floorTitles[floor], 28, 44)
  let offset = 527
  for (const [text, color] of [
    ["Escalator", "#50d8bd"],
    ["Dining", fill.tea],
    ["Shops", fill.style],
    ["Parking", "#859aa7"],
  ]) {
    c.fillStyle = color
    c.fillRect(offset, 35, 16, 16)
    c.font = "600 19px system-ui,sans-serif"
    c.fillStyle = pearl
    c.fillText(text, offset + 23, 45)
    offset += c.measureText(text).width + 42
  }
  c.restore()
}
