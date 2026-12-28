import {
  auditoriums,
  bowling,
  cinemaLobbies,
  gameRooms,
  gameStations,
  imaxDome,
  laneOffset,
  lobbyPlanters,
  lobbySeats,
  seatPlan,
  stanchions,
  type Auditorium,
  type CinemaLobby,
  type GameRoom,
} from "../../../../shared/moa/cinema.js"
import { levelY } from "../../../../shared/moa/site.js"
import { Frame, glass, light, plaster, planks, wood } from "../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import {
  aqua,
  bright,
  gold,
  ink,
  mirror,
  navy,
  pearl,
  planter,
  porcelain,
  rod,
  screen,
  sign,
  terrazzo,
  type Detail,
  type Exhibit,
} from "./kit.js"

const night = 0x101728,
  coal = 0x202438,
  pewter = 0x57637d,
  silver = 0xa2bed5
const cherry = 0xb72d47,
  red = 0xf24658,
  purple = 0x7043b4,
  plum = 0x362354
const blue = 0x115ead,
  neon = 0x18bfc9,
  pink = 0xff61a4,
  amber = 0xe1944e
const brass = 0xba7b40,
  velvet = 0x491932,
  wine = 0x85253d,
  spruce = 0x136962
const accents = [cherry, blue, purple, spruce, wine]
const floorClearance = 7.62

function placed(g: Geometry, u: number, y: number, v: number, angle: number, draw: (f: Frame) => void) {
  const piece = new Geometry()
  draw(new Frame(piece))
  g.append(piece, u, y, v, angle)
}

function carpet(
  f: Frame,
  x: number,
  z: number,
  w: number,
  d: number,
  y: number,
  color: number,
  finish = plaster,
) {
  f.face(
    [
      [x - w / 2, y, z - d / 2],
      [x + w / 2, y, z - d / 2],
      [x + w / 2, y, z + d / 2],
      [x - w / 2, y, z + d / 2],
    ],
    [0, 1, 0],
    color,
    finish,
  )
}

function dome(g: Geometry, d: Detail) {
  const { radius, height } = imaxDome
  const slices = [24, 48, 64][d],
    bands = [5, 9, 13][d]
  const ring = (from: number, to: number, r: number, color: number, finish: number) =>
    g.loft(
      [
        [from, r, r],
        [to, r, r],
      ],
      color,
      slices,
      finish,
    )
  ring(0, 0.35, radius, ink, plaster)
  ring(0.35, 0.77, radius, aqua, light)
  ring(0.77, 4.51, radius, ink, plaster)
  ring(4.51, 5.1, radius, bright, porcelain)
  g.loft(
    [
      [5.1, radius, radius],
      [5.31, radius - 1.64, radius - 1.64],
    ],
    silver,
    slices,
  )

  // Stagger the joints half a panel on alternate rings. Each triangle
  // reflects a slightly different part of the sky, like folded zinc.
  const polar = (i: number, j: number, offset = 0): XYZ => {
    const a = ((j + 0.5 * (i % 2)) * TAU) / slices,
      t = (i * TAU) / (4 * bands)
    const r = (radius - 1.2 + offset) * Math.cos(t)
    return [r * Math.sin(a), 5 + (height - 5 + offset) * Math.sin(t), r * Math.cos(a)]
  }
  const f = new Frame(g)
  for (let i = 0; i < bands; i++)
    for (let j = 0; j < slices; j++) {
      const a = polar(i, j),
        b = polar(i, j + 1),
        c = polar(i + 1, j + (i % 2))
      const facet = (a: XYZ, b: XYZ, c: XYZ, tint: number) => {
        f.face(
          [a, b, c],
          [(a[0] + b[0] + c[0]) / 82, (a[1] + b[1] + c[1] - 15) / 54, (a[2] + b[2] + c[2]) / 82],
          tint,
          mirror,
        )
      }
      facet(a, b, c, (i + j) % 3 ? 0x6292b6 : 0x9bc7e2)
      if (i < bands - 1) facet(a, c, polar(i + 1, j + (i % 2) - 1), (i + j) % 4 ? 0x396e9c : 0x4c82ac)
      if (d && j % (slices / 16) === 0)
        rod(g, polar(i, j, 0.047), polar(i + 1, j, 0.047), 0.115, i % 3 ? silver : bright, plaster, 5)
      if (d === 2 && i > 0) rod(g, a, b, 0.052, silver, plaster, 4)
    }
  for (let j = 0; j < 4; j++) {
    const side = new Frame(g, j)
    side.box(0, 0.28, -radius, 15.47, 5.07, 0.59, navy, plaster)
    side.box(0, 0.28, -radius - 0.31, 15.47, 0.19, 0.13, aqua, light)
    sign(
      g,
      "IMAX",
      ...side.at(0, 0.59, -radius - 0.47),
      14.55,
      4.51,
      (j * Math.PI) / 2,
      navy,
      bright,
      "sport",
    )
    if (d)
      for (const s of [-1, 1]) {
        const p = new Frame(g, j + s * 0.32)
        for (let k = -3; k <= 3; k++)
          p.box(k * 0.548, 0.77, -radius, 0.263, 3.74, 0.265, k % 2 ? blue : silver, plaster)
      }
  }
  g.oval([0, height, 0], [1.84, 0.54, 1.84], bright, 12, light)
}

// The projection is a scanline mosaic. Grouping horizontal runs eliminates
// overlapping decals and keeps each auditorium a single static mesh.
function film(f: Frame, theme: number, x: number, y: number, z: number, w: number, h: number, d: Detail) {
  const cols = d === 2 ? 86 : 36,
    rows = d === 2 ? 34 : 15
  const sunset = theme % 3 === 0,
    city = theme % 3 === 1
  const sky = sunset
    ? [0xffb967, 0xff8c68, 0xe55775, 0x984880, 0x654285]
    : city
      ? [0x87ddef, 0x51c6f2, 0x438ada, 0x405cbe, 0x353177]
      : [0x5b3eae, 0x493a9a, 0x31306a, 0x27235c, 0x181635]
  const pixel = (i: number, j: number) => {
    const u = i / cols,
      v = j / rows
    const dx = ((u - (city ? 0.705 : 0.39)) * w) / h,
      dy = v - 0.593
    const a = Math.floor(u * 24)
    const wave = Math.sin(u * 15 + theme) + 0.5 * Math.sin(u * 24)
    const skyline = 0.29 + 0.13 * Math.cos(a * 4) + 0.087 * Math.sin(a * 6)
    if (city && v < skyline) {
      const shade = a % 3 === 0 ? 0x23234c : 0x323267
      return j % 3 && i % 2 && (a + j) % 7 ? 0xffdc84 : shade
    }
    if (!city && v < 0.172 + 0.079 * wave) return 0x1b183d
    if (!city && v < 0.275 + 0.086 * Math.sin(u * 9)) return sunset ? 0x63366a : 0x7752bd
    const radius = Math.hypot(dx, dy)
    if (!city && !sunset && Math.abs(dy - dx * 0.35) < 0.033 && Math.abs(dx) < 0.51) return 0xffcfbc
    if (radius < 0.231) return sunset ? 0xffef9a : city ? 0xc1f7ff : dy > 0 ? 0xff8aa2 : 0xe45588
    if (v > 0.51 && (i * 13 + j * 31 + i * j * 11) % 83 < 1) return bright
    if (sunset && v < 0.441 && Math.abs(dx) < 0.48 && j % 2) return 0xffdb8d
    return sky[Math.floor(v * sky.length)]
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols;) {
      const start = i,
        tint = pixel(i++, j)
      while (i < cols && pixel(i, j) === tint) i++
      f.panel(
        x + w * ((start + i) / (2 * cols) - 0.5),
        y + (j * h) / rows,
        z,
        (w * (i - start)) / cols,
        h / rows,
        tint,
        screen,
      )
    }
  }
}

function screenWall(f: Frame, hall: Auditorium, d: Detail) {
  const { depth, width, number, format } = hall
  const imax = format === "imax"
  const h = imax ? 12.69 : 5.26,
    w = imax ? 33.4 : Math.min(20.23, width - 9.3)
  const z = depth - 1.75,
    y = 1.516
  f.box(0, 0, depth - 2.1, width - 2.4, 0.77, 3.32, night, plaster)
  f.box(0, 0.19, depth - 3.79, width - 2.7, 0.086, 0.084, gold, light)
  f.box(0, y - 0.366, z + 0.42, w + 0.82, h + 0.72, 0.42, 0x080812, plaster)
  film(f, number, 0, y, z, w, h, d)
  for (const s of [-1, 1]) {
    const gap = (width - w) / 2
    const n = d === 2 ? 13 : 6
    for (let i = 0; i < n; i++) {
      const x = s * (w / 2 + 0.65 + (i * (gap - 1.45)) / n)
      f.box(
        x,
        0.77,
        z + 0.11 - (0.99 * i) / n - (i % 2) * 0.186,
        gap / n,
        h + 1.32,
        0.58,
        imax ? (i % 2 ? navy : blue) : i % 2 ? wine : velvet,
        plaster,
      )
    }
  }
}

function seats(f: Frame, hall: Auditorium, d: Detail, tint: number) {
  const row = seatPlan(hall),
    club = hall.format === "club"
  for (const side of [-1, 1]) {
    const x = side * row.center
    for (let j = 0; j < row.count; j++) {
      const back = 6 + j * row.pitch
      const z = back + 0.79,
        y = (row.count - j) * row.rise
      f.box(x, 0, back + row.pitch / 2, row.bank, y, row.pitch, night, plaster)
      f.box(x, y + 0.095, z, row.bank, 0.353, 1, tint, plaster)
      f.box(x, y + 0.446, z - 0.453, row.bank, 0.468, 0.26, tint, plaster)
      for (const sign of [-1, 1])
        f.box(x + (sign * row.bank) / 2, y - 0.136, z + row.pitch / 2, 0.061, 0.078, 0.567, gold, light)
      const w = row.bank / row.seats
      for (let k = 0; k < row.seats; k++) {
        const seat = x + (k + 0.5) * w - row.bank / 2
        if (d === 1) {
          f.panel(seat, y + 0.91, z - 0.598, w * 0.878, 0.335, tint)
          carpet(f, seat, z - 0.465, w * 0.878, 0.266, y + 1.245, tint)
          continue
        }
        carpet(f, seat, z + 0.074, w * 0.866, 0.835, y + 0.506, tint)
        f.panel(seat, y + 0.432, z + 0.491, w * 0.866, 0.074, tint)
        f.box(seat, y + 0.53, z - 0.449, w * 0.909, 0.68, 0.363, tint, plaster)
        f.box(seat, y + 1.14, z - 0.44, w * 0.728, 0.116, 0.356, club ? brass : tint, plaster)
        f.box(seat - w * 0.465, y + 0.44, z + 0.055, w * 0.14, 0.254, 0.791, coal, plaster)
        if (club) {
          f.box(seat, y + 0.131, z + 0.787, w * 0.89, 0.302, 0.551, velvet, plaster)
          f.box(seat + w * 0.419, y + 0.693, z + 0.33, 0.401, 0.055, 0.36, brass)
        }
      }
    }
  }
}

function gallery(f: Frame, d: Detail) {
  const g = f.g
  f.box(0, 7.62, 0.22, 46.9, 1.36, 0.44, ink, plaster)
  for (const s of [-1, 1]) f.box(s * 18.898, 8.98, 0.22, 9.12, 4.76, 0.12, 0x34637a, glass)
  f.box(0, 13.74, 0.22, 46.9, 1.88, 0.44, ink, plaster)
  for (let j = -6; j <= 6; j++) {
    if (j !== 0) f.box(j * 3.581, 8.891, 0.22, 0.16, 5.11, 0.326, silver, plaster)
    f.box(j * 3.581, 8, -0.696, 0.096, 1.17, 0.096, navy, plaster)
  }
  for (const y of [8.26, 8.673, 9.17]) rod(g, [-22, y, -0.696], [22, y, -0.696], 0.071, silver, porcelain)
  f.box(0, 13.912, -0.056, 46.7, 0.171, 0.163, aqua, light)
  sign(g, "IMAX", 0, 14.254, -0.121, 5.36, 1.198, 0, navy, bright, "sport")
  for (const side of [-1, 1]) {
    const panel = new Frame(g, side)
    for (let j = 0; j < 4; j++) {
      const z = 6.88 + j * 10.426
      panel.box(side * z, 8.61, -23.485, 5.194, 5.34, 0.11, ink, plaster)
      if (d === 2) film(panel, j, side * z, 9.19, -23.638, 4.65, 4.449, 1)
      else panel.panel(side * z, 9.19, -23.638, 4.65, 4.449, j % 2 ? navy : blue)
    }
  }
}

function auditorium(f: Frame, hall: Auditorium, d: Detail) {
  const { width, depth, format, number } = hall
  const imax = format === "imax",
    club = format === "club"
  const title = imax ? "IMAX" : club ? "CLUB " + (number - 6) : "CINEMA " + number
  const tint = imax ? blue : club ? wine : accents[(number - 1) % accents.length]
  const accent = imax ? aqua : club ? amber : gold
  const h = imax ? 15.62 : floorClearance
  const wall = club ? 0x362432 : 0x1e2133
  f.box(0, 0, depth - 0.22, width, h, 0.44, wall, plaster)
  f.box(0, 4.75, 0.22, 6, floorClearance - 4.75, 0.44, wall, plaster)
  if (imax) gallery(f, d)
  f.box(0, 5.04, -0.29, 14.41, 2.22, 0.57, tint, plaster)
  f.box(0, 4.951, -0.807, 14.6, 0.13, 1.63, accent, light)
  sign(f.g, title, 0, 5.251, -0.674, 12.93, 1.743, 0, tint, bright, imax ? "sport" : "film")
  sign(f.g, "EXIT", 0, 5.127, 0.596, 3.173, 0.893, Math.PI, 0x117853, bright)
  carpet(f, 0, depth / 2, width - 0.832, depth - 0.74, 0.027, night)
  carpet(f, 0, depth / 2, 4.28, depth - 0.45, 0.055, club ? velvet : 0x30334d)
  f.box(0, h - 0.22, depth / 2, width - 0.64, 0.198, depth - 0.76, night, plaster)
  for (const s of [-1, 1]) {
    f.box(s * (width / 2 - 0.22), 0, depth / 2, 0.44, h, depth, wall, plaster)
    f.box(s * (width / 4 + 1.5), 0, 0.22, width / 2 - 3, floorClearance, 0.44, wall, plaster)
    f.box(s * 3.16, 0, -0.131, 0.325, 5.16, 0.318, accent, light)
    f.box(s * 3.49, 0, -0.192, 0.276, 5.1, 0.407, tint, plaster)
    const x = s * (width * 0.262 + 2)
    f.box(x, 0.78, -0.12, 5.68, 5.537, 0.248, tint, plaster)
    film(f, number + (s < 0 ? 1 : 0), x, 1.527, -0.342, 5.29, 4.413, 1)
    sign(f.g, s < 0 ? "NEXT SHOW" : "NOW SHOWING", x, 0.911, -0.342, 5.29, 0.631, 0, night, accent, "film")
    carpet(f, s * 2.022, depth / 2, 0.063, depth - 1, 0.073, brass)
    for (let j = 0; j < 9; j++) {
      const v = 3.5 + (j * (depth - 9)) / 8
      f.box(s * (width / 2 - 0.571), 0, v, 0.312, h, 1.03, coal, plaster)
      f.box(s * (width / 2 - 0.768), 1.247, v, 0.116, h * 0.471, 0.128, accent, light)
      if (d === 2) {
        f.box(s * (width / 2 - 0.741), h - 2.6, v + 0.53, 0.53, 1.38, 0.914, night, plaster)
        for (const dx of [0.63, 0.84, 1.055])
          f.box(s * (width / 2 - dx), h - 0.88, v, 0.164, 0.568, 0.21, tint, plaster)
      }
    }
    f.box(s * (width / 2 - 1.12), h - 0.69, depth / 2, 1.697, 0.553, depth - 0.81, coal, plaster)
    f.box(s * (width / 2 - 1.98), h - 0.468, depth / 2, 0.081, 0.14, depth - 0.82, accent, light)
    if (d === 2)
      for (let k = 0; k < 33; k++) {
        const x = s * (1.1 + ((k * 6.12) % (width / 2 - 3.45)))
        const z = 2.7 + ((k * 17.81) % (depth - 5.71))
        carpet(f, x, z, 0.107, 0.107, h - 0.253, bright, light)
      }
  }
  seats(f, hall, d, tint)
  screenWall(f, hall, d)
}

function counter(f: Frame, title: string, tint: number, d: Detail, tickets = false) {
  const g = f.g
  const w = tickets ? 8.44 : 27.8
  f.box(0, 0, 0, w, 1.168, 6.89, tint, plaster)
  f.box(0, 1.171, 0, w + 0.222, 0.126, 7.09, pearl, porcelain)
  f.box(0, 0.292, -3.49, w, 0.078, 0.097, gold, light)
  f.box(0, 1.297, 3.22, w, 4.564, 0.46, coal, plaster)
  f.box(0, 4.679, 0, w + 0.21, 1.183, 7.034, tint, plaster)
  f.box(0, 4.59, 0, w + 0.32, 0.131, 7.28, gold, light)
  sign(g, title, 0, 4.746, -3.672, tickets ? 7.648 : 12.8, 1.044, 0, tint, bright, tickets ? "sans" : "film")
  for (const s of [-1, 1]) f.box(s * (w / 2 - 0.189), 1.29, -3.206, 0.237, 3.402, 0.25, brass, porcelain)
  const sections = tickets ? 2 : 5
  for (let j = 0; j < sections; j++) {
    const x = ((j - (sections - 1) / 2) * w) / sections
    const width = w / sections - 0.28
    f.box(x, 2.311, 2.861, width, 1.93, 0.22, night, plaster)
    if (tickets) {
      film(f, j + 1, x, 2.47, 2.628, width - 0.391, 1.613, 1)
    } else if (title === "POPCORN CLUB" || title === "SNACK TIME" || title === "LOUNGE") {
      sign(
        g,
        ["COLD DRINKS", "POPCORN", "COMBOS", "NACHOS", "CANDY"][j],
        x,
        3.447,
        2.621,
        width - 0.21,
        0.666,
        0,
        night,
        gold,
        "menu",
      )
      for (let k = 0; k < 4; k++) {
        f.panel(x - 0.531, 2.479 + k * 0.23, 2.629, 2.411 + 0.417 * Math.sin(j + k), 0.082, pearl, light)
        f.panel(x + 1.627, 2.479 + k * 0.23, 2.629, 0.719, 0.083, amber, light)
      }
    } else {
      for (let k = 0; k < 4; k++) {
        f.box(x, 1.447 + k * 0.716, 2.414, width, 0.104, 1.382, silver, plaster)
        for (let m = 0; m < 5; m++) {
          const color = [red, aqua, pink, amber][(k + m) % 4]
          f.box(x + (m - 2) * 0.929, 1.552 + k * 0.716, 2.161, 0.694, 0.339, 0.439, color, plaster)
        }
      }
    }
    if (tickets || j % 2) {
      f.box(x, 1.296, -2.952, 0.892, 0.103, 0.823, coal, plaster)
      f.box(x, 1.382, -2.916, 0.177, 0.561, 0.16, pewter, plaster)
      f.box(x, 1.581, -2.923, 1.08, 0.702, 0.153, night, plaster)
      f.panel(x, 1.654, -3.075, 0.946, 0.535, neon, screen)
      if (d === 2) {
        f.box(x + 0.814, 1.306, -3.102, 0.358, 0.102, 0.517, ink, plaster)
        carpet(f, x + 0.814, -3.153, 0.284, 0.246, 1.417, gold, light)
      }
    } else if (title === "SNACK TIME" || title === "POPCORN CLUB") {
      if (j === 2) {
        f.box(x, 1.296, -2.481, 2.971, 0.336, 1.674, cherry, plaster)
        f.box(x, 1.63, -2.481, 2.791, 1.191, 1.48, 0x638eae, glass)
        f.box(x, 2.821, -2.481, 2.946, 0.255, 1.649, red, plaster)
        f.box(x, 1.633, -2.481, 2.616, 0.476, 1.313, amber, plaster)
        for (const s of [-1, 1]) f.box(x + s * 1.352, 1.58, -3.19, 0.091, 1.31, 0.091, red, plaster)
        if (d === 2)
          for (let k = 0; k < 16; k++)
            g.oval(
              [
                x + 1.092 * Math.cos(k * 2.52),
                2.11 + 0.083 * Math.sin(k),
                -2.48 + 0.484 * Math.sin(k * 0.843),
              ],
              [0.312, 0.164, 0.282],
              k % 2 ? gold : pearl,
              5,
            )
      } else
        for (let k = -3; k <= 3; k++) {
          const u = x + k * 0.455
          g.tube([u, 1.29, -2.825], [u, 1.796, -2.825], 0.134, 0.187, k % 2 ? red : pearl, 7)
          if (d === 2) {
            g.oval([u, 1.79, -2.825], [0.19, 0.093, 0.191], gold, 5)
            rod(g, [u, 1.831, -2.811], [u + 0.05, 2.03, -2.81], 0.019, red, plaster, 4)
          }
        }
    } else if (d === 2)
      for (let k = -3; k <= 3; k++) {
        const u = x + k * 0.47
        f.box(u, 1.3, -2.491, 0.413, 0.266, 0.839, accents[(k + 3) % 5], plaster)
        f.box(u, 1.563, -2.331, 0.378, 0.123, 0.411, bright, plaster)
      }
  }
  if (d === 2)
    for (let j = 1; j < w * 2; j++)
      f.box(-w / 2 + j * 0.5, 0.435, -3.492, 0.063, 0.567, 0.085, j % 4 ? brass : amber, plaster)
}

function sofa(f: Frame, tint: number, w = 6.44) {
  f.box(0, 0.08, 0, w, 0.322, 1.259, coal, plaster)
  f.box(0, 0.314, 0.421, w, 0.746, 0.364, tint, plaster)
  for (const s of [-1, 1]) f.box(s * (w / 2 - 0.132), 0.314, 0, 0.25, 0.474, 1.208, tint, plaster)
  for (let j = 0; j < 4; j++)
    f.box(((j - 1.5) * (w - 0.54)) / 4, 0.392, -0.183, (w - 0.68) / 4, 0.194, 0.871, tint, plaster)
}

function lobby(f: Frame, site: CinemaLobby, d: Detail) {
  const { side, name, floor, desk } = site
  const g = f.g,
    reverse = side > 0 ? Math.PI : 0
  const games = side < 0 && floor > 1
  const tint = games ? plum : floor === 3 ? velvet : floor === 2 ? navy : cherry
  const trim = games ? pink : floor === 2 ? aqua : gold
  const style = games ? "arcade" : floor === 3 ? "serif" : "film"
  const front = side * 154.23
  f.box(185, 0, front, 58, floorClearance, 0.46, coal, plaster)
  f.box(254, 0, front, 44, floorClearance, 0.46, coal, plaster)
  f.box(223, 5.04, front, 18, 2.58, 0.46, tint, plaster)
  for (const s of [-1, 1]) {
    const v = side * (154.23 + s * 0.4)
    sign(g, name, 223, 5.331, v, 16.7, 1.94, s * side > 0 ? Math.PI : 0, tint, pearl, style)
    f.box(223, 5.023, v, 18.233, 0.148, 0.396, trim, light)
    f.box(223 + s * 9.27, 0, front, 0.44, 7.6, 0.89, trim, light)
  }
  for (const [center, w] of [
    [185, 58],
    [254, 44],
  ]) {
    f.box(center, 0.678, side * 154.547, w, 0.088, 0.146, trim, light)
    f.box(center, 6.797, side * 154.547, w, 0.187, 0.175, tint, light)
    if (d === 2)
      for (let j = 0; j + 0.58 < w; j += 0.74)
        f.box(
          center - w / 2 + j + 0.32,
          0.866,
          side * 154.492,
          0.267,
          5.576,
          0.064,
          j % 3 < 1 ? pewter : ink,
          plaster,
        )
  }
  // Keep the escalator opening exposed. Only the clear lobby centre
  // receives the striped terrazzo medallion and hanging light.
  carpet(f, 223, side * 172.92, 16.42, 36.74, 0.034, tint, terrazzo)
  for (const s of [-1, 1])
    for (const dx of [7.43, 7.88])
      carpet(f, 223 + s * dx, side * 172.92, 0.169, 36.74, 0.063, trim, porcelain)
  for (const r of [2.14, 3.95, 5.92]) {
    const cy = 4.82 + r * 0.216
    g.loft(
      [
        [cy, r, r, 223, side * 176],
        [cy + 0.417, r, r, 223, side * 176],
      ],
      tint,
      32,
      plaster,
    )
    g.loft(
      [
        [cy - 0.111, r + 0.025, r + 0.025, 223, side * 176],
        [cy, r + 0.025, r + 0.025, 223, side * 176],
      ],
      trim,
      32,
      light,
    )
    for (const s of [-1, 1])
      rod(g, [223 + s * r, cy, side * 176], [223 + s * r, 7.612, side * 176], 0.048, brass, plaster)
  }
  for (const [u, v] of lobbyPlanters) planter(g, u, 0, side * v, 1.081, d, pearl)
  for (const [u, v] of lobbySeats)
    placed(g, u, 0, side * v, u === 161 ? Math.PI / 2 : side > 0 ? 0 : Math.PI, (frame) => sofa(frame, tint))
  placed(g, 205.8, 0, side * 162, reverse, (frame) =>
    counter(frame, games ? "GAME CARDS" : "BOX OFFICE", tint, d, true),
  )
  placed(g, 252, 0, side * 162, reverse, (frame) => counter(frame, desk, tint, d))
  for (const u of stanchions) {
    for (const v of [166.102, 169.877]) {
      rod(g, [u, 0, side * v], [u, 1.074, side * v], 0.08, silver, porcelain, 5)
      if (d === 2) {
        g.oval([u, 1.074, side * v], [0.102, 0.107, 0.102], gold, 5, porcelain)
        g.oval([u, 0.067, side * v], [0.241, 0.063, 0.241], silver, 6)
      }
    }
    f.box(u, 0.859, side * 167.99, 0.054, 0.113, 3.786, tint, plaster)
  }
  for (let i = 0; i < 4; i++) {
    placed(g, 167 + i * 8.32, 0, side * 154.91, reverse, (panel) => {
      panel.box(0, 0.577, 0, 5.911, 5.821, 0.458, tint, plaster)
      film(panel, i + floor, 0, 1.475, -0.386, 5.633, 4.782, 1)
      sign(panel.g, games ? "GAME PARK" : "COMING SOON", 0, 0.734, -0.401, 5.58, 0.596, 0, ink, bright, style)
    })
  }
  for (const u of [160.5, 203.26, 236.46, 253.48, 270.5]) {
    f.box(u, 7.174, side * 172.16, 1.19, 0.37, 34.25, tint, plaster)
    f.box(u, 7.064, side * 172.16, 0.24, 0.11, 34.19, pearl, light)
  }
  for (let i = 0; i < 9; i++) {
    const u = 161.55 + i * 13.534
    f.box(u, 6.97, side * 187.18, 9.82, 0.253, 0.37, trim, light)
  }
}

function tenPin(f: Frame, x: number, z: number, d: Detail) {
  if (d === 1) {
    f.panel(x, 0.107, z, 0.201, 0.394, bright)
    f.panel(x, 0.501, z, 0.109, 0.086, red)
    f.panel(x, 0.587, z, 0.134, 0.126, bright)
    return
  }
  f.g.loft(
    [
      [0.105, 0.091, 0.091, x, z],
      [0.292, 0.129, 0.129, x, z],
      [0.507, 0.057, 0.057, x, z],
    ],
    bright,
    5,
    porcelain,
  )
  f.g.loft(
    [
      [0.507, 0.057, 0.057, x, z],
      [0.576, 0.058, 0.058, x, z],
    ],
    red,
    5,
  )
  f.g.loft(
    [
      [0.576, 0.058, 0.058, x, z],
      [0.651, 0.079, 0.079, x, z],
      [0.727, 0.018, 0.018, x, z],
    ],
    bright,
    5,
    porcelain,
  )
}

function score(f: Frame, x: number, y: number, z: number, d: Detail, tint: number) {
  f.box(x, y, z, 3.34, 1.467, 0.243, night, plaster)
  f.panel(x, y + 0.941, z - 0.149, 3.179, 0.372, tint, screen)
  for (let j = 0; j < (d === 2 ? 9 : 4); j++) {
    const u = x + (j - 4) * 0.317
    for (let r = 0; r < 2; r++)
      f.panel(u, y + 0.171 + 0.39 * r, z - 0.162, 0.239, j % 3 ? 0.206 : 0.115, j % 4 ? bright : pink, light)
  }
}

function alley(f: Frame, d: Detail) {
  const g = f.g
  f.box(0, 0, -29.55, 58.5, floorClearance, 3.9, ink, plaster)
  f.box(0, 0, -27.45, 56.81, 0.79, 0.211, night, plaster)
  f.box(0, 5.88, -27.25, 58.31, 0.271, 0.636, aqua, light)
  f.box(0, 0, -12.85, 52.49, 0.077, 29.39, 0xc79061, planks)
  carpet(f, 0, 10.397, 57.518, 14.82, 0.039, 0x282543, terrazzo)
  for (let i = 0; i < bowling.lanes; i++) {
    const x = laneOffset(i),
      tint = [neon, pink, gold, purple][i % 4]
    const home = 2 * Math.floor(i / 2)
    const u = laneOffset(home + 0.5)
    f.box(x, 0.075, -16.83, 2.405, 0.032, 20.975, 0xe7b470, planks)
    f.box(x, 0.109, -6.326, 2.408, 0.022, 0.117, red, plaster)
    for (const s of [-1, 1]) {
      f.box(x + s * 1.382, 0.076, -16.83, 0.358, 0.022, 20.975, night, plaster)
      f.box(x + s * 1.553, 0.082, -16.83, 0.049, 0.143, 20.975, tint, light)
    }
    for (let row = 0; row < 4; row++)
      for (let pin = 0; pin <= row; pin++) tenPin(f, x + (pin - row * 0.5) * 0.473, -24.631 - row * 0.436, d)
    if (d === 2)
      for (let k = -3; k <= 3; k++) {
        const x0 = x + 0.276 * k,
          v = -11.12 + Math.abs(k) * 0.367
        f.face(
          [
            [x0 - 0.079, 0.127, v],
            [x0 + 0.079, 0.127, v],
            [x0, 0.127, v - 0.261],
          ],
          [0, 1, 0],
          night,
        )
      }
    if (i % 2) continue
    const first = bowling.lanes - i - 1
    const title = String(first).padStart(2, "0") + "  /  " + String(first + 1).padStart(2, "0")
    placed(g, u, 0, -27.242, Math.PI, (panel) => {
      panel.box(0, 1.22, 0, 6.254, 4.108, 0.498, tint, plaster)
      panel.box(0, 1.29, -0.287, 5.887, 3.793, 0.127, night, plaster)
      sign(panel.g, title, 0, 2.247, -0.447, 5.262, 1.832, 0, night, bright, "sport")
      for (const s of [-1, 1])
        for (let j = 0; j < 3; j++)
          panel.panel(s * (2.09 - j * 0.472), 1.605, -0.452, 0.346, 0.161, tint, light)
    })
    f.box(u, 7.074, -8.921, 0.622, 0.451, 36.464, coal, plaster)
    f.box(u, 7.018, -8.921, 0.213, 0.108, 36.472, tint, light)
    f.box(u, 0, 4.1, 0.946, 0.604, 3.746, pewter, plaster)
    f.box(u, 0.598, 2.819, 0.925, 0.363, 1.042, coal, plaster)
    for (const s of [-1, 1]) f.box(u + 0.319 * s, 0.624, 4.673, 0.092, 0.146, 2.631, silver, porcelain)
    for (let j = 0; j < 4; j++)
      g.oval(
        [u, 0.874, 3.683 + j * 0.617],
        [0.288, 0.288, 0.288],
        accents[(i + j) % 5],
        d === 2 ? 7 : 4,
        porcelain,
      )
    placed(g, u, 0, 10.48, 0, (frame) => sofa(frame, tint, 4.92))
    placed(g, u, 0, 0.67, Math.PI, (frame) => score(frame, 0, 4.84, 0, d, tint))
    rod(g, [u, 6.02, 0.67], [u, 7.31, 0.67], 0.079, pewter, plaster)
  }
  for (const s of [-1, 1]) f.box(12.14 * s, 5.985, 20.494, 0.176, 1.629, 0.194, silver, plaster)
  f.box(0, 4.261, 20.494, 26.2, 2.353, 0.352, plum, plaster)
  sign(g, "SM BOWLING", 0, 4.429, 20.788, 20.612, 2.017, Math.PI, plum, bright, "sport")
  f.box(0, 4.207, 20.483, 26.254, 0.162, 0.43, pink, light)
}

function cabinet(f: Frame, x: number, w: number, tint: number, d: Detail) {
  f.box(x, 0.092, 0, w, 3.016, 1.37, night, plaster)
  f.box(x, 0.941, -0.664, w, 0.26, 0.57, tint, plaster)
  f.box(x, 2.561, -0.678, w, 0.47, 0.513, tint, plaster)
  f.panel(x, 1.398, -0.741, w * 0.82, 1.049, 0x141932, screen)
  f.panel(x, 2.726, -0.991, w * 0.811, 0.137, bright, light)
  for (const s of [-1, 1]) {
    f.box(x + s * w * 0.463, 0.236, -0.692, 0.059, 2.812, 0.081, tint, light)
    f.panel(x + s * w * 0.214, 1.46 + (s + 1) * 0.097, -0.82, w * 0.273, 0.076, s > 0 ? gold : pink, light)
  }
  if (d === 2) {
    f.panel(x, 0.48, -0.756, 0.409, 0.19, pewter, plaster)
    f.panel(x, 0.526, -0.81, 0.201, 0.086, gold, light)
    rod(f.g, [x - 0.23, 1.178, -0.802], [x - 0.263, 1.387, -0.858], 0.037, silver, plaster)
    f.g.oval([x - 0.263, 1.396, -0.858], [0.092, 0.079, 0.092], red, 5)
    for (let j = 0; j < 3; j++) {
      f.box(x + j * 0.126, 1.199, -0.807, 0.084, 0.067, 0.099, [red, gold, aqua][j], light)
      for (let k = -2; k <= 2; k++) {
        if ((k + j) % 3)
          f.panel(x + w * k * 0.148, 1.936 + 0.152 * j, -0.814, w * 0.117, 0.081, j % 2 ? tint : aqua, light)
      }
    }
  }
}

function sportsTable(f: Frame, pool: boolean, tint: number, d: Detail) {
  for (const x of [-0.847, 0.847])
    for (const z of [-2.054, 2.054]) f.box(x, 0, z, 0.36, 0.741, 0.36, coal, plaster)
  f.box(0, 0.623, 0, 2.451, 0.343, 4.96, pool ? brass : tint, pool ? wood : plaster)
  carpet(f, 0, 0, 2.129, 4.614, 0.982, pool ? spruce : pearl, pool ? plaster : porcelain)
  if (pool) {
    if (d === 2) {
      for (const x of [-1.02, 1.02])
        for (const z of [-2.197, 0, 2.197]) f.g.oval([x, 0.983, z], [0.137, 0.021, 0.137], night, 5)
      for (let k = 0; k < 4; k++)
        for (let j = 0; j <= k; j++)
          f.g.oval(
            [(j - k / 2) * 0.185, 1.073, -0.861 - k * 0.16],
            [0.091, 0.091, 0.091],
            [gold, blue, red, purple, night][(k + j) % 5],
            5,
          )
      rod(f.g, [-0.522, 1.08, 0.25], [-0.904, 1.09, 2.19], 0.031, amber, wood)
    }
    f.g.oval([0.172, 1.078, 1.127], [0.103, 0.103, 0.103], bright, 6)
  } else {
    for (const z of [-2.3, 2.3]) {
      f.box(0, 0.937, z, 1.13, 0.18, 0.287, night, plaster)
      const u = z * 0.16
      f.g.oval([u, 1.039, z * 0.71], [0.221, 0.069, 0.221], z > 0 ? red : blue, 7)
      rod(f.g, [u, 1.054, z * 0.71], [u, 1.225, z * 0.71], 0.099, z > 0 ? red : blue, plaster)
    }
    carpet(f, 0, 0, 2.133, 0.058, 0.997, red)
    f.g.oval([0.264, 1.041, 0.376], [0.14, 0.052, 0.14], night, 6)
  }
  f.box(0, 3.229, 0, 0.727, 0.248, 3.55, pool ? spruce : tint, plaster)
  f.box(0, 3.149, 0, 0.671, 0.086, 3.483, pearl, light)
  for (const z of [-1.331, 1.331]) rod(f.g, [0, 3.381, z], [0, 7.619, z], 0.037, pewter, plaster, 4)
}

function crane(f: Frame, x: number, tint: number, d: Detail) {
  f.box(x, 0, 0, 2.309, 0.805, 1.831, tint, plaster)
  f.box(x, 0.811, 0.85, 2.251, 1.964, 0.066, 0x396e8a, glass)
  f.box(x, 2.774, 0, 2.29, 0.364, 1.828, tint, plaster)
  f.box(x, 0.65, -0.968, 1.02, 0.17, 0.292, night, plaster)
  for (const s of [-1, 1]) {
    f.box(x + s * 1.102, 0.811, 0, 0.043, 1.964, 1.774, 0x648baa, glass)
    f.box(x + s * 1.102, 0.716, -0.89, 0.094, 2.089, 0.087, pearl, light)
    rod(f.g, [x + 0.264 * s, 2.148, -0.219], [x, 2.331, -0.219], 0.051, silver, plaster)
    rod(f.g, [x + 0.264 * s, 2.148, -0.219], [x + 0.172 * s, 1.891, -0.219], 0.051, silver, plaster)
  }
  rod(f.g, [x, 2.344, -0.219], [x, 2.839, -0.219], 0.047, night, plaster)
  for (let j = -2; j <= 2; j++) {
    const color = [red, gold, blue, pink, neon][j + 2]
    const u = x + 0.384 * j,
      z = (j % 2) * 0.337
    if (d === 2) {
      f.g.oval([u, 1.128, z], [0.311, 0.327, 0.339], color, 5)
      for (const s of [-1, 1]) {
        f.box(u + s * 0.153, 1.302, z, 0.134, 0.234, 0.176, color, plaster)
        f.box(u + s * 0.115, 1.181, z - 0.281, 0.054, 0.065, 0.071, night, plaster)
      }
    } else f.box(u, 0.789, z, 0.453, 0.564, 0.496, color, plaster)
  }
}

function gameFloor(f: Frame, room: GameRoom, d: Detail) {
  const g = f.g
  f.box(-room.width / 2, 0, 0, 0.46, 7.62, 57.9, plum, plaster)
  carpet(f, 0, 0, room.width - 0.38, 57.6, 0.039, 0x252342, terrazzo)
  f.box(0, 4.606, 26.071, 17.84, 1.87, 0.287, night, plaster)
  sign(g, room.name, 0, 4.706, 26.317, 14.796, 1.674, Math.PI, night, aqua, "arcade")
  for (const s of [-1, 1]) f.box(s * 8.64, 6.39, 26.081, 0.193, 1.23, 0.184, pink, light)
  for (let j = -2; j <= 2; j++) {
    const z = 11.994 * j
    f.box(0, 7.095, z, room.width - 0.64, 0.261, 0.84, night, plaster)
    f.box(0, 6.974, z, room.width - 0.63, 0.139, 0.272, j % 2 ? aqua : pink, light)
    if (d === 2)
      for (const s of [-1, 1]) {
        carpet(f, 0, z + s * 1.73, room.width - 0.87, 0.073, 0.067, j % 2 ? blue : purple)
        for (let k = -room.width / 2 + 1; k < room.width / 2 - 1; k += 1.381)
          carpet(f, k, z + s * 1.498, k % 6 > 0 ? 0.505 : 0.292, 0.077, 0.067, j % 2 ? purple : blue)
      }
  }
  for (const [i, { x, z, game }] of gameStations(room).entries()) {
    const tint = [pink, blue, purple, neon, red][i % 5]
    placed(g, x, 0, z, Math.PI, (station) => {
      if (game === "pool" || game === "hockey") sportsTable(station, game === "pool", tint, d)
      if (game === "cabinet") for (const j of [-1, 0, 1]) cabinet(station, j * 1.84, 1.698, j ? tint : ink, d)
      if (game === "prizes") for (const s of [-1, 1]) crane(station, s * 1.24, s > 0 ? tint : purple, d)
      if (game === "dance") {
        for (const s of [-1, 1]) {
          const u = s * 1.144
          cabinet(station, u, 2.14, s > 0 ? pink : aqua, d)
          station.box(u, 0, -2.057, 2.189, 0.099, 2.209, pewter, plaster)
          for (const x of [-1, 0, 1])
            for (const z of [-1, 0, 1])
              carpet(
                station,
                u + x * 0.697,
                -2.057 + z * 0.697,
                0.626,
                0.626,
                0.127,
                !x && z ? aqua : !z && x ? pink : night,
                x * z ? plaster : light,
              )
        }
      }
      if (game === "rally")
        for (const s of [-1, 1]) {
          const u = s * 1.159,
            color = s > 0 ? red : blue
          station.box(u, 0, 0, 2.089, 0.357, 4.22, night, plaster)
          station.box(u, 0.272, 1.674, 2.067, 2.728, 0.82, color, plaster)
          station.panel(u, 1.494, 1.164, 1.983, 1.367, 0x28658d, screen)
          station.box(u, 0.354, -0.96, 1.36, 0.426, 1.491, color, plaster)
          station.box(u, 0.767, -1.59, 1.351, 1.27, 0.251, coal, plaster)
          station.box(u, 0.734, 0.975, 1.942, 0.669, 0.532, night, plaster)
          if (d === 2) {
            station.face(
              [
                [u - 0.936, 1.51, 1.033],
                [u - 0.147, 2.143, 1.033],
                [u + 0.147, 2.143, 1.033],
                [u + 0.936, 1.51, 1.033],
              ],
              [0, 0, -1],
              night,
              screen,
            )
            station.panel(u, 2.41, 1.052, 0.932, 0.11, gold, light)
            const point = (j: number): XYZ => [
              u + Math.sin((j * TAU) / 9) * 0.327,
              1.418 + Math.cos((j * TAU) / 9) * 0.31,
              0.448,
            ]
            for (let j = 0; j < 9; j++) rod(station.g, point(j), point(j + 1), 0.054, coal, plaster, 4)
            rod(station.g, [u - 0.31, 1.416, 0.448], [u + 0.31, 1.416, 0.448], 0.055, silver, plaster)
          }
        }
    })
  }
}

export const cinemaExhibits: Exhibit[] = [
  {
    name: "IMAX • silver dome",
    zone: "roof",
    ...imaxDome,
    y: imaxDome.base,
    radius: 30.5,
    draw: (g, d) => placed(g, imaxDome.u, imaxDome.base, imaxDome.v, 0, (f) => dome(f.g, d)),
  },
  ...cinemaLobbies.map((site): Exhibit => ({
    name: site.name + " • " + (site.side > 0 ? "North" : "South") + " lobby L" + site.floor,
    u: 216,
    v: site.side * 172,
    y: levelY(site.floor),
    radius: 63,
    zone: "inside",
    draw: (g, d) => placed(g, 0, levelY(site.floor), 0, 0, (f) => lobby(f, site, d)),
  })),
  ...auditoriums.map((hall): Exhibit => ({
    name:
      (hall.format === "imax" ? "IMAX" : hall.format === "club" ? "Directors Club" : "Cinema") +
      " • " +
      hall.number,
    u: hall.u,
    v: hall.side * (hall.front + hall.depth / 2),
    y: levelY(hall.floor) + (hall.format === "imax" ? 4 : 0),
    radius: Math.hypot(hall.width / 2, hall.depth / 2) + 0.7,
    zone: "inside",
    draw: (g, d) =>
      placed(g, hall.u, levelY(hall.floor), hall.side * hall.front, hall.side === 1 ? 0 : Math.PI, (f) =>
        auditorium(f, hall, d),
      ),
  })),
  {
    name: "SM Game Park • 16 lanes",
    u: bowling.u,
    v: bowling.v,
    y: levelY(bowling.floor),
    radius: 43,
    zone: "inside",
    draw: (g, d) => placed(g, bowling.u, levelY(bowling.floor), bowling.v, 0, (f) => alley(f, d)),
  },
  ...gameRooms.map((room): Exhibit => ({
    name: "SM Game Park • " + room.name,
    u: room.u,
    v: room.v,
    y: levelY(room.floor),
    radius: Math.hypot(room.width / 2, 29) + 0.3,
    zone: "inside",
    draw: (g, d) => placed(g, room.u, levelY(room.floor), room.v, 0, (f) => gameFloor(f, room, d)),
  })),
]
