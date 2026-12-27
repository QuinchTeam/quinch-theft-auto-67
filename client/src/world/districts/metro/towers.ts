import { branchAt } from "../../../../../shared/metro/chains.js"
import { lobby, stack, type Stack } from "../../../../../shared/metro/interiors.js"
import type { Lot } from "../../../../../shared/metro/blocks.js"
import { Geometry } from "../../../rendering/geometry.js"
import { Frame, metal } from "../../../rendering/frame.js"
import type { Detail } from "../../../rendering/lod.js"
import { branch } from "./branches.js"
import { clad, shell, wallColour } from "./cladding.js"
import { condo } from "./condos.js"
import { closeFront, storefront } from "./fronts.js"
import { lobbyGeometry } from "./interiors.js"
import { finish } from "./material.js"
import { roofPlant, utilities } from "./rooftops.js"
import { serviceWalls } from "./servicewalls.js"
import { billboard } from "./signmounts.js"
import { label, lights, posters } from "./signs.js"
import { tracery } from "./tracery.js"
import { closeWindows } from "./windows.js"

const zinc = 0x697988,
  shadow = 0x242733
type Level = Detail | "skyline"

function shaft(g: Geometry, b: Lot, p: Stack, i: number, d: Detail, skyline: boolean) {
  const shape = shell(g, b, p, skyline)
  const h = shape.high
  const lamp = lights[b.paint]
  const top = p.end >= b.height - 0.01
  clad(shape, b, d, skyline, top)
  if (skyline) return
  if (top) roofPlant(g, b, h, p.w, p.d, d)
  if (!d || h < 12) return
  for (const run of shape.walls) {
    if (run.corner || run.width < 4.6 || run.side % 2 === 1) continue
    const { f, x, width } = run
    if ((b.form === "bridge" || b.form === "gate" || b.seed % 5 === 2) && h > 19) {
      const count = Math.min(13, Math.round(h / 20))
      const r = Math.min(width * 0.027, 0.327)
      for (let j = 0; j < count; j++) {
        const v = (h * j) / count
        const u = width * 0.431 * (j % 2 ? 1 : -1)
        const light = b.landmark && run.side === 0
        const material = light ? finish.neon : finish.frame
        f.g.tube(
          f.at(x + u, v, -0.379),
          f.at(x - u, v + h / count, -0.379),
          r,
          r,
          light ? lamp : zinc,
          4,
          material,
          material,
        )
        if (d === 2) f.box(x + u, v, -0.213, r * 2.21, r * 2.36, 0.549, zinc, finish.frame)
      }
    } else if (b.landmark && (i === 0 || h > 62)) {
      const span = Math.min(width * 0.81, h * 0.88, 43)
      const badge = posters[(b.id + i) % posters.length][0]
      billboard(f, x, h * 0.39, span, span * 0.386, badge, d)
    } else if (!b.landmark && b.seed % 6 === 1 && h > 25 && run.side === 0 && !branchAt(b)) {
      const high = Math.min(h * 0.596, 28),
        span = Math.min(width * 0.61, high * 0.361)
      billboard(f, x, h * 0.294, span, high, posters[(b.seed + i) % posters.length][0], d, true)
    }
  }
}

function landmark(g: Geometry, b: Lot, d: Detail) {
  const f = new Frame(g),
    w = b.width,
    h = b.height,
    depth = b.depth
  const lamp = lights[b.paint]
  if (b.form === "eclipse") {
    // A captive sun floats inside the negative space between the two towers.
    const y = b.podium + (h - b.podium) * 0.494
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16,
        beta = a + Math.PI / 16
      f.g.tube(
        [Math.cos(a) * w * 0.174, y + Math.sin(a) * w * 0.174, 0],
        [Math.cos(beta) * w * 0.174, y + Math.sin(beta) * w * 0.174, 0],
        1.26,
        1.26,
        0xffb245,
        d ? 7 : 4,
        finish.neon,
        finish.neon,
      )
    }
    f.oval([0, y, 0], [w * 0.126, w * 0.126, w * 0.126], 0xff632e, d ? 16 : 8, finish.screen)
  } else if (b.form === "blade" || b.form === "helix") {
    for (const s of [-1, 1])
      f.g.tube(
        [b.form === "blade" ? 0.29 * w : s * 3, h, 0],
        [b.form === "blade" ? 0.38 * w : s * 3, h + 17 + s * 8, 0],
        1.85,
        0.15,
        s > 0 ? lamp : zinc,
        6,
        finish.neon,
        finish.neon,
      )
  } else if (b.form === "bridge" || b.form === "gate") {
    f.box(0, h - 7, 0, w * 0.75, 4, depth * 0.77, lamp, finish.screen)
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * w * 0.15
      f.g.tube([x, h, 0], [x, h + 6 + i * 2, 0], 0.56, 0.34, lamp, 5, finish.neon, finish.neon)
    }
  }
  if (b.form === "twin" || b.form === "bridge") {
    // The fifth-storey passage continues through the tower footprint.
    // A suspended sign on both ends marks the opening between the shafts.
    for (const side of [0, 2]) {
      const hall = new Frame(g, side, depth * 0.5 - 5.4)
      const span = b.form === "twin" ? 12.8 : 24.4
      hall.box(0, b.podium + 5.3, 0, span, 3.86, 0.6, shadow, metal)
      hall.box(0, b.podium + 5.1, 0, span + 0.26, 0.19, 0.72, lamp, finish.neon)
      label(hall, b.name, 0, b.podium + 5.55, -0.321, span - 0.59, 3.39)
      for (const s of [-1, 1]) hall.box(s * span * 0.486, b.podium, 0, 0.42, 5.4, 0.48, zinc, metal)
    }
  }
  if (!d) return
  for (const side of [0, 1, 2, 3]) {
    const end = side % 2 !== 0
    const fs = new Frame(g, side, (end ? w : depth) / 2)
    const width = Math.min((end ? depth : w) * 0.65, 27)
    const y = Math.min(b.podium - 4.2, 8.5)
    if (y >= 5.78) {
      billboard(fs, 0, y, width, 3.58, b.name, d)
    }
    for (const s of [-1, 1])
      fs.box((end ? depth : w) * 0.41 * s, 0, -0.175, 1.2, b.podium, 0.69, lamp, finish.neon)
  }
}

export function tower(g: Geometry, b: Lot, detail: Level) {
  if (b.use === "condo") return condo(g, b, detail)
  // Keep each setback, angled shaft and landmark crown in the distant
  // skyline. Ordinary roof trim and aerials are narrower than a pixel.
  const skyline = detail === "skyline" && !b.landmark
  const d = detail === "skyline" ? 0 : detail
  const f = new Frame(g)
  const main = shell(g, b, undefined, !d)
  const flat = b.height === b.podium
  clad(main, b, d, skyline, flat)
  const parts = stack(b)
  for (const [i, p] of parts.entries()) {
    const part = new Geometry()
    shaft(part, b, p, i, d, skyline)
    g.append(part, p.x, p.start, p.z, p.angle)
  }
  if (b.landmark) {
    landmark(g, b, d)
    tracery(g, b, parts, d)
  }
  if (flat) roofPlant(g, b, b.height, b.width, b.depth, d)
  if (!d) return
  if (b.open) lobbyGeometry(g, b, d === 2)
  else
    f.box(0, 0, 0, b.width, lobby, b.depth, wallColour(b), b.seed % 3 === 1 ? finish.bricks : finish.stucco)
  if (branch(g, b, d)) return
  storefront(g, b, d)
  serviceWalls(g, b, d)
}

// The extra hardware streams by eye height, including when the traveler
// stands on an interchange, crosses an upper market or climbs the tower.
export function towerCloseup(g: Geometry, b: Lot, low: number, high: number) {
  if (b.use === "condo") return
  const corporate = b.use === "tower" || b.use === "office"
  if (low <= b.podium + 1) {
    closeWindows(b, shell(g, b), low, high)
    if (!branchAt(b)) {
      if (low <= lobby + 0.11 && high >= 0) {
        closeFront(g, b)
        serviceWalls(g, b, "near")
      }
      utilities(g, b, low, high)
    }
  }
  if (high < b.podium - 1 || low > b.height + 5.2) return
  if (!corporate && b.height === b.podium) roofPlant(g, b, b.height, b.width, b.depth, 2, true)
  for (const p of stack(b)) {
    if (low > p.end + 4.6 || high < p.start - 0.26) continue
    const part = new Geometry()
    const body = shell(part, b, p)
    closeWindows(b, body, low - p.start, high - p.start)
    if (p.end >= b.height - 0.01 && high >= p.end - 0.58) roofPlant(part, b, body.high, p.w, p.d, 2, true)
    g.append(part, p.x, p.start, p.z, p.angle)
  }
}
