import { localPoint } from "../../../../../shared/plots.js"
import { randomSequence } from "../../../../../shared/random.js"
import { yards, type Yard } from "../../../../../shared/smokey/grade.js"
import { yardParts, type Part } from "../../../../../shared/smokey/sites.js"
import { concrete, light, metal } from "../../../rendering/frame.js"
import { Kit, type Patch } from "../../props/smokey-mountain/kit.js"
import type { Detail } from "../../../rendering/lod.js"
import {
  ash,
  brass,
  ember,
  iron,
  lead,
  ochre,
  ore,
  red,
  rust,
  snow,
  soot,
} from "../../palettes/smokey-mountain.js"
import type { TextId } from "../../props/signs/smokey-mountain.js"
import { plant } from "../../buildings/smokey-mountain/plant.js"
import { junk, scrap } from "../../props/smokey-mountain/salvage.js"
import { shelter } from "../../buildings/smokey-mountain/shelters.js"
import { vehicle } from "../../../vehicles/wrecks.js"

// Sign mounting points are selected beside the approaches and above each
// headhouse. They keep the shelter entrances and fire barrels unobstructed.
const markers: Record<Yard["kind"], [TextId, number, number, number, number]> = {
  gate: ["gate", 0.1, 3.57, -2.26, 4.3],
  weighbridge: ["scale", -6, 3.6, -1.71, 6.1],
  salvage: ["salvage", -11.42, 2.13, -5.27, 5.35],
  compressor: ["press", 0, 4.59, -1.64, 4.14],
  depot: ["depot", -13.84, 2.75, -6.08, 5.34],
  refuge: ["refuge", 15.04, 2.13, -5.6, 4.59],
  village: ["lost", 12.19, 2.39, -5.67, 5.17],
  tip: ["sink", -12.31, 1.79, -5.7, 5.04],
  crane: ["cable", 4.29, 1.95, -5.54, 4.86],
  bus: ["bus", 7.59, 2.09, -4.1, 4.61],
  power: ["dangerVolt", -6.21, 1.67, -2.06, 4.07],
  glass: ["glass", -7.99, 2.29, -4.05, 4.11],
  weather: ["weather", 6.59, 2.44, -4.59, 4.49],
  radio: ["radio", 3.76, 1.39, -1.54, 3.89],
}

function buildPart(detail: Detail, p: Part, cold: boolean) {
  const g = new Kit(detail)
  switch (p.kind) {
    case "scale":
    case "guard":
    case "hut":
    case "ruin":
    case "tent":
    case "stall":
    case "shell":
      shelter(g, p, cold)
      break
    case "truck":
    case "bus":
    case "tipper":
    case "car":
      vehicle(g, p, cold)
      break
    default:
      plant(g, p, cold)
  }
  return g
}
function pad(detail: Detail, site: Yard, parts: Part[]) {
  const g = new Kit(detail),
    random = randomSequence(8721 + site.metres)
  const cold = site.y > 202,
    w = site.width,
    d = site.depth
  const ledge = site.y > 218 ? 0x8a8e90 : 0x645d57
  g.box(0, -1.77, 0, w, 1.81, d, ledge, concrete)
  for (const p of parts) {
    const local = localPoint(site, p.x, p.z)
    g.join(buildPart(detail, p, cold), local.x, 0.045, local.z, p.angle - site.angle)
  }
  if (!detail) return g
  const [text, x, y, z, width] = markers[site.kind],
    h = width * 0.391
  const wall = site.kind === "gate" || site.kind === "weighbridge" || site.kind === "compressor"
  g.sign(text, x, y, z, width, h)
  if (!wall) {
    for (const s of [-1, 1]) {
      g.box(x + s * 0.34 * width, -0.27, z + 0.18, 0.16, y + h + 0.52, 0.19, iron, metal)
      g.box(x + s * 0.34 * width, -0.16, z + 0.18, 0.42, 0.72, 0.44, ash, concrete)
    }
    if (cold) g.box(x, y + h + 0.09, z, width + 0.22, 0.12, 0.34, snow, 0)
    else g.stripe(x, y - 0.21, z, width + 0.08, 0.23)
  }
  if (site.kind === "weighbridge" || site.kind === "depot") {
    for (let j = 0; j < 4; j++) g.box(-w * 0.37 + j * w * 0.19, 0.044, -d * 0.4, 0.14, 0.02, 2.22, brass, 0)
    for (let k = -1; k <= 1; k++) g.box(k * w * 0.25, 0.044, -d * 0.47, w * 0.22, 0.02, 0.18, ochre, 0)
  }
  if (site.kind === "refuge" || site.kind === "weather") {
    const ax = -w * 0.49,
      bx = w * 0.486,
      z = -d * 0.26
    for (const pole of [ax, bx]) g.pole(pole, z, -0.18, 6, 0.091, ore)
    for (let i = 0; i < 11; i++) {
      const u = (bx - ax) / 11
      const cable = (i: number) => 5.67 - Math.sin((i * Math.PI) / 11) * 1.52
      g.beam([ax + i * u, cable(i), z], [ax + (i + 1) * u, cable(i + 1), z], 0.026, soot)
      g.beam([ax + i * u, cable(i), z], [ax + i * u, cable(i) - 0.32, z], 0.031, iron)
      g.oval(
        [ax + i * u, cable(i) - 0.38, z],
        [0.112, 0.198, 0.112],
        i % 4 === 0 ? ember : 0xffcb72,
        6,
        light,
      )
    }
  } else if (!wall) {
    // Electrical feed at the retaining wall, abandoned after the landslide.
    for (const side of [-1, 1]) {
      const edge = side * (w / 2 - 0.54)
      g.box(edge, 0.04, d / 2 - 0.24, 0.26, 5.73, 0.26, ore)
      g.box(edge, 5.18, d / 2 - 0.24, 0.16, 0.24, 2.07, iron, metal)
      for (const t of [-1, 1]) {
        g.pole(edge, d / 2 - 0.24 + t * 0.66, 5.39, 0.48, 0.15, lead, metal)
        g.beam(
          [edge, 5.84, d / 2 - 0.24 + t * 0.66],
          [0, 4.3 + t * 0.31, d / 2 - 0.24 + t * 0.61],
          0.046,
          soot,
        )
      }
    }
  }
  if (detail === 2) {
    for (let i = 0; i < Math.floor(w * 1.4); i++) {
      const u = (random() - 0.5) * (w - 0.62),
        v = (random() - 0.5) * (d - 0.26)
      const r = 0.13 + random() * 0.32
      if (Math.abs(v) < d * 0.29 && Math.abs(u) < w * 0.22) continue
      const litter = scrap[Math.floor(random() * scrap.length)]
      g.face(
        [
          [u - r, 0.061, v - r * 0.37],
          [u + r * 0.87, 0.07, v - r * 0.8],
          [u + r, 0.123, v + r * 0.29],
          [u - r * 0.5, 0.062, v + r * 0.47],
        ],
        [0, 1, 0],
        litter,
      )
    }
    for (let j = 0; j < 7; j++) {
      const u = (j % 2 === 0 ? -1 : 1) * (w * 0.5 - 0.61),
        v = (random() - 0.5) * (d * 0.76)
      g.join(junk(2, Math.floor(random() * 143), cold), u, 0.03, v, random() * 6)
    }
    // Reflective survey pins mark the lip of the cut.
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 0.31)
      g.pole(x, -d / 2 + 0.21, -0.12, 1.16, 0.072, rust)
      g.pole(x, -d / 2 + 0.21, 1.01, 0.21, 0.09, red, light)
    }
  }
  return g
}
export function settlement(): Patch[] {
  return yards.map((site) => {
    const parts = yardParts.filter((p) => p.site === site)
    return {
      ...site,
      radius: Math.hypot(site.width, site.depth) * 0.5,
      model: (detail) => pad(detail, site, parts),
    }
  })
}
