import { landmarks, properties, stops } from "../../../../../shared/baguio/grade.js"
import { routes } from "../../../../../shared/baguio/roads.js"
import { buildingsBGC, parks } from "../../../../../shared/bgc/blocks.js"
import { avenues, avenuesNS, highStreet } from "../../../../../shared/bgc/roads.js"
import { plot, worldPoint, type Rectangle } from "../../../../../shared/plots.js"

// Both the ground painter and the meadow read these layers, in drawing order.
// The map can use different ink without changing where the grass grows.
export type Turf = "lawn" | "pitch"

// Side, seat position in that wall's frame, and optional planter behind it.
export const plazaSeats = [
  [2, -14, -4.9, true],
  [0, 15, 4.8, true],
  [2, 14, -4.7, true],
  [1, 4.9, -16, false],
  [0, -13, 18, true],
  [3, 10, -8, false],
] as const

export type Plot = Rectangle & {
  edge: "ellipse" | number
  color: string
  turf?: Turf
  map?: string | false
  outline?: number
  crosswalk?: boolean
}

function paving() {
  const patches: Plot[] = []
  function rect(b: Rectangle, edge: number, color: string, turf?: Turf, map?: string | false) {
    patches.push({ ...b, edge, color, turf, map })
  }
  function yard(b: Rectangle, margin: number, color: string, map?: string) {
    rect({ ...b, width: b.width + 2 * margin, depth: b.depth + 2 * margin }, 0, color, undefined, map)
  }
  function pad(x: number, z: number, w: number, d: number, r: number, color: string, turf?: Turf) {
    rect(plot(x, z, w, d), Math.min(r, w / 2, d / 2), color, turf)
  }
  function oval(x: number, z: number, w: number, d: number, color: string, turf?: Turf, map?: false) {
    patches.push({ ...plot(x, z, 2 * w, 2 * d), edge: "ellipse", color, turf, map })
  }
  function chalkLine(x: number, z: number, w: number, d: number, edge: Plot["edge"] = 0) {
    patches.push({ ...plot(x, z, w, d), edge, color: "#fff3d3", outline: 0.41, map: false })
  }
  return { patches, rect, pad, oval, yard, chalkLine }
}

function highland() {
  const { patches, yard, pad } = paving()
  for (const b of properties) yard(b, 2.7, b.trade === "home" ? "#a69871" : "#c3b395", "#c7ad87")
  const l = landmarks
  for (const b of [
    l.cityHall,
    l.bazaar,
    l.market,
    l.terminal,
    l.view,
    l.cathedral,
    l.mansion,
    l.boats,
    l.orchids,
  ])
    yard(b, 5, "#d6c49e", "#ddc595")
  for (const s of stops)
    if (s.id !== "gate" && s.id !== "cliff" && s.id !== "welcome") yard(s, 3.6, "#bfb299")
  for (const [x, z, w, d, color, turf] of [
    [750, 82, 55, 56, "#c8a662"],
    [1348, -253, 92, 30, "#c3b08b"],
    [1014, -117, 70, 150, "#74a351", "lawn"],
    [1043, -425, 81, 55, "#9c9888"],
    [1070, -375, 15, 22, "#aa9f8a"],
    [1075, -455, 16, 43, "#a49882"],
    [817, 264, 136, 42, "#bcb49d"],
    [784, -200, 70, 14, "#c5a779"],
    [1327, -82, 71, 59, "#d8c6af"],
    [1122, -100, 95, 5, "#d3bda2"],
    [1118, 222, 182, 28, "#bb9c81"],
    [859, 301, 53, 13, "#d4b791"],
    [1019, 252, 190, 60, "#ccab7f"],
    [1354, 194, 66, 36, "#aa985f"],
    [1100, 283, 29, 19, "#cfb890"],
  ] as const)
    pad(x + w / 2, z + d / 2, w, d, 0, color, turf)
  return patches
}

function recreation() {
  const { patches, oval, pad, rect, chalkLine } = paving()
  oval(1220, -350, 17.7, 17.7, "#dac498")
  oval(1220, -350, 15.6, 15.6, "#7f9a41", "lawn")
  for (let band = 0; band < 5; band++)
    pad(1047.5, -90.5 + band * 23, 57, 23, 0, band % 2 ? "#7bad59" : "#74a351", "pitch")
  chalkLine(1047, -45, 54, 106)
  for (const z of [-91, 1]) chalkLine(1047, z, 26, 14)
  rect(plot(1047, -45, 54, 0.39), 0, "#fff3d3", undefined, false)
  chalkLine(1047, -45, 16, 16, "ellipse")
  oval(802, -246, 60, 23, "#ba5c40")
  oval(802, -246, 51, 15, "#82ae58", "pitch")
  oval(972, -203, 31, 19, "#b45e4e")
  oval(972, -203, 28, 16, "#5b9b99")
  oval(884, 137, 13, 13, "#d8ba7f")
  oval(884, 137, 10, 10, "#4ca8aa")
  return patches
}

// A few crossings extend beyond the paved kerb, including Pavilion Walk.
// Index their full footprint so grass cannot sprout between painted stripes.
function markings() {
  const { patches, rect } = paving()
  function zebra(x: number, z: number, width: number, side: boolean) {
    const crossing = plot(x, z, width, 4.4, side ? Math.PI / 2 : 0)
    const center = z === 246 ? worldPoint(crossing, 0, -0.8) : { x, z }
    patches.push({ ...crossing, ...center, edge: 0, color: "#fff3d3", crosswalk: true })
  }
  for (const x of [681, 1112, 1220])
    for (const z of [-284, -162, -52, 78, 185, 246]) {
      const width = x === 1220 ? 16.8 : x === 681 ? 12 : 14
      if (x === 681 && z === 246) continue
      const cross = routes.some(
        (r) => r.points.some((p) => p.x === x && p.z === z) && r.points[0].x !== r.points.at(-1)!.x,
      )
      if (!cross && x === 681) continue
      rect(plot(x, z, width, 14), 0, "#5a5d60")
      if (z !== 246) zebra(x, z + 11, width, false)
      if (z !== -284 || x !== 681) zebra(x, z - 11, width, false)
      if (z !== -52) zebra(x + (x === 681 ? 11 : -13), z, 9, true)
    }
  for (const [x, z, side] of [
    [1220, -312, 0],
    [1220, -388, 0],
    [1181, -350, 1],
    [1259, -350, 1],
  ])
    zebra(x, z, 14, !!side)
  // Rows of tilled soil behind the dairy and orchard.
  for (const z of [-379, -369, -359])
    for (const x of [792, 902, 942])
      for (let i = 0; i < 6; i++)
        rect(plot(x + i * 5 + 1, z + 3, Math.hypot(2, 6), 2.3, Math.atan2(6, 2)), 0, "#795534")
  return patches
}

const chalk = "#f2f0dd",
  sand = "#dbccb6"
function lowland() {
  const { patches, rect, pad } = paving()
  pad(1052, 1320, 1268, 929, 38, "#91ae71", "lawn")
  for (const b of buildingsBGC) {
    rect({ ...b, width: b.width + 18, depth: b.depth + 16 }, 3, "#c7c5ba")
    const entrance = worldPoint(b, 0, -b.depth / 2 - 7)
    rect(plot(entrance.x, entrance.z, b.open ? 26 : 17, 22, b.angle), 2, "#d7cfbf")
  }
  return patches
}

function gardens() {
  const { patches, rect, pad, oval } = paving()
  // Twin garden spines run behind the front benches. The shop doors and
  // through promenade remain clear from curb to curb.
  for (let block = 2; block < 9; block++) {
    const x = (avenues[block] + avenues[block + 1]) / 2
    const w =
      avenues[block + 1] - avenues[block] - avenuesNS[block].width / 2 - avenuesNS[block + 1].width / 2
    pad(
      x,
      highStreet,
      w + 8,
      61,
      4,
      ["#d5c4b0", sand, "#e0cfaf", "#bdbab1", "#c6bcae", "#d4c6b8", "#d7bd93"][block - 2],
    )
    for (const s of [-1, 1]) {
      for (const off of [-28, 28]) {
        const p = x + off,
          z = highStreet + s * 15
        const portal = block === 4 && s === 1 && off < 0
        pad(p, z, 37, 10, 4.5, "#eae2ce")
        pad(p, z, 36, 9, 4, portal ? "#a7c4bc" : "#76a85d", portal ? undefined : "lawn")
        if (!portal)
          for (let n = -12; n <= 12; n += 6)
            oval(p + n, z, 2.1, 2.5, n % 12 === 0 ? "#5a954f" : "#85af64", "lawn", false)
      }
      pad(x, highStreet + s * 6, w - 8, 0.43, 0.15, "#a68056")
      pad(x, highStreet + s * 21, w - 8, 0.52, 0.17, "#ae987b")
    }
    for (let i = -5; i <= 5; i++)
      rect(plot(x + i * 7.5, highStreet, 0.55, 9), 0.15, "#c3afa0", undefined, false)
  }
  for (const x of [764, 892, 1028, 1172, 1316, 1460, 1596])
    for (let j = 0; j < 3; j++)
      oval(
        x,
        1320,
        6.6 - j * 0.32,
        6.6 - j * 0.32,
        ["#ad8755", "#efe6d1", x === 1172 ? "#70adae" : "#d1bca4"][j],
      )
  for (const p of parks) {
    pad(p.x, p.z, 99, 81, 8, "#7faf68", "lawn")
    for (const s of [-1, 1]) pad(p.x + s * 36.5, p.z, 4.2, 80, 2, sand)
    if (p.kind === "turf") {
      pad(p.x, p.z, 42, 53, 0, chalk)
      for (let j = 0; j < 10; j++)
        pad(p.x, p.z - 23.4 + j * 5.2, 40.7, 5.2, 0, j % 2 ? "#5b9c60" : "#52985c", "pitch")
      pad(p.x, p.z, 41, 0.27, 0, chalk)
      oval(p.x, p.z, 7, 7, chalk)
      oval(p.x, p.z, 6.58, 6.58, "#50965d", "pitch")
    } else if (p.kind === "oval" || p.kind === "track") {
      for (let j = 0; j < 8; j++)
        pad(p.x, p.z, 65 - j * 1.41, 47 - j * 1.41, 24 - j * 0.71, j % 2 ? "#bd7451" : chalk)
      pad(p.x, p.z, 53, 35, 16, "#83b66e", "pitch")
    } else {
      pad(p.x, p.z, 92, 5, 0, sand)
      pad(p.x, p.z, 6, 84, 0, sand)
      oval(p.x, p.z, 18, 18, p.kind === "science" ? "#beaa87" : "#d9cfad")
      oval(p.x, p.z, 13, 13, p.kind === "play" ? "#df8a62" : "#c7b489")
    }
  }
  return patches
}

export const baguioLots = highland(),
  baguioParks = recreation(),
  baguioMarkings = markings(),
  bonifacioLots = lowland(),
  bonifacioParks = gardens()

export function paintPlots(c: CanvasRenderingContext2D, plots: Plot[], map: boolean) {
  for (const p of plots) {
    if (map && p.map === false) continue
    c.save()
    c.translate(p.x, p.z)
    if (p.sin || p.cos !== 1) c.rotate(Math.atan2(p.sin, p.cos))
    c.fillStyle = (map && p.map) || p.color
    c.beginPath()
    if (p.crosswalk) {
      for (let i = 0.5 - p.width / 2; i < p.width / 2 - 0.6; i += 1.5) c.rect(i, -p.depth / 2, 0.83, p.depth)
    } else if (p.edge === "ellipse") c.ellipse(0, 0, p.width / 2, p.depth / 2, 0, 0, 2 * Math.PI)
    else c.roundRect(-p.width / 2, -p.depth / 2, p.width, p.depth, p.edge)
    if (p.outline) {
      c.strokeStyle = p.color
      c.lineWidth = p.outline
      c.stroke()
    } else c.fill()
    c.restore()
  }
}
