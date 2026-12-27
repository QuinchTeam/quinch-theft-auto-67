import { Frame, concrete, glass, light, metal, plaster, planks } from "../../../rendering/frame.js"
import { chair, charcoal, ivory, line, paint, pick, planter, shadeRoof, type Random } from "../../props/household.js"
import { sign } from "../../props/signs/panel.js"

const wrappers = [0xf6edce, 0x3862a0, 0xdd5348, 0xf4ad3d, 0x4bb9af, 0xc6487e, 0x363e5d, 0xadc9cf]

function bakery(f: Frame, x: number, w: number, rnd: Random) {
  const count = Math.floor(w / 0.345)
  for (let i = 0; i < 3; i++) {
    const y = 1.142 + i * 0.422
    f.box(x, y, -0.337, w, 0.044, 0.418, 0xc7c8b7, plaster)
    for (let j = 0; j < count; j++) {
      const u = x + ((j + 0.5) / count - 0.5) * w
      f.oval(
        [u, y + 0.137, -0.326],
        [0.155, 0.091 + rnd() * 0.044, 0.132],
        pick([0xbe713d, 0xffcc73, 0xd89237], rnd),
        6,
      )
      if (i === 0) f.panel(u, y + 0.174, -0.452, 0.071, 0.041, 0xffd795)
    }
  }
  for (const s of [-1, 0, 1]) f.box(x + s * (w / 2 - 0.036), 1.127, -0.563, 0.044, 1.37, 0.061, ivory)
  f.panel(x, 2.419, -0.552, w, 0.046, ivory)
  f.panel(x, 1.76, -0.553, 0.63, 0.2, 0xf9c23c)
  f.panel(x, 1.851, -0.56, 0.395, 0.048, charcoal)
}

function eatery(f: Frame, x: number, w: number, rnd: Random) {
  for (let i = 0; i < Math.floor(w / 0.671); i++) {
    const u = x - w / 2 + 0.411 + i * 0.671
    const [a, , b] = f.at(u, 0, -0.372)
    f.g.loft(
      [
        [1.122, 0.196, 0.196, a, b],
        [1.4, 0.263, 0.263, a, b],
        [1.438, 0.272, 0.272, a, b],
        [1.506, 0.033, 0.033, a, b],
      ],
      i % 2 ? 0xb2bbb7 : 0xe4d6bc,
      10,
    )
    f.box(u, 1.49, -0.372, 0.114, 0.051, 0.102, charcoal)
    for (const s of [-1, 1]) f.box(u + 0.269 * s, 1.32, -0.372, 0.086, 0.038, 0.133, charcoal)
  }
  for (const s of [-1, 1]) {
    const u = x + s * w * 0.293
    f.panel(u, 1.775, -0.162, w * 0.332, 0.58, ivory)
    for (let i = 0; i < 4; i++)
      f.panel(u, 1.87 + i * 0.117, -0.176, w * 0.23, 0.055, i === 3 ? 0xab3431 : charcoal)
  }
  const color = pick([0xbc3830, 0x246697, ivory], rnd)
  chair(f, x + w * 0.24, 0.022, -0.904, color)
}

function water(f: Frame, x: number, w: number) {
  for (let i = 0; i < Math.floor(w / 0.49); i++) {
    const u = x - w / 2 + 0.285 + i * 0.49
    const [a, , v] = f.at(u, 0, -0.348)
    f.g.loft(
      [
        [1.127, 0.172, 0.172, a, v],
        [1.224, 0.206, 0.206, a, v],
        [1.686, 0.206, 0.206, a, v],
        [1.79, 0.063, 0.063, a, v],
        [1.891, 0.063, 0.063, a, v],
      ],
      i % 2 ? 0x3785b2 : 0x235e9c,
      9,
    )
    f.box(u, 1.859, -0.348, 0.142, 0.081, 0.144, ivory)
    f.panel(u, 1.311, -0.561, 0.245, 0.173, 0x98d3df)
  }
  f.box(x, 2.194, -0.34, w * 0.89, 0.067, 0.087, 0xd6f6ff, light)
}

function sacks(f: Frame, x: number, w: number, rnd: Random) {
  const count = Math.floor(w / 0.717)
  for (let i = 0; i < count; i++) {
    const u = x + w * ((i + 0.5) / count - 0.5)
    const [a, , v] = f.at(u, 0, -0.372)
    const c = pick([0xedd885, 0xf7f0d9, 0xdfa891], rnd)
    f.g.loft(
      [
        [1.115, 0.29, 0.222, a, v],
        [1.51, 0.338, 0.249, a, v],
        [1.768, 0.32, 0.241, a, v],
      ],
      c,
      8,
    )
    f.oval([u, 1.723, -0.372], [0.317, 0.136, 0.238], ivory, 8)
    f.panel(u, 1.356, -0.629, 0.329, 0.211, i % 2 ? 0xa83336 : 0x276272)
    f.box(u, 1.845, -0.442, 0.311, 0.177, 0.046, 0xf4cb64)
  }
}

function barber(f: Frame, x: number, w: number) {
  f.panel(x, 1.17, -0.162, w - 0.32, 1.214, 0x688c9a, glass)
  for (const s of [-1, 1]) {
    const u = x + s * w * 0.227
    f.panel(u, 1.31, -0.17, 0.131, 0.354, ivory)
    f.panel(u, 1.63, -0.19, 0.089, 0.121, 0x329b91)
    f.box(u, 0.17, -0.753, 0.59, 0.334, 0.563, charcoal)
    f.box(u, 0.491, -0.776, 0.646, 0.158, 0.632, 0xa8372e)
    f.box(u, 0.59, -1.04, 0.583, 0.409, 0.105, 0xa8372e)
  }
  const u = x + w * 0.455
  for (let i = 0; i < 12; i++) {
    const col = [0xb33535, ivory, 0x2d6a9a, ivory][i % 4]
    f.g.tube(f.at(u, 1.327 + i * 0.081, -0.376), f.at(u, 1.408 + i * 0.081, -0.376), 0.131, 0.131, col, 9)
  }
  for (const y of [1.3, 2.31]) f.oval([u, y, -0.376], [0.168, 0.099, 0.168], ivory, 8)
}

function vulcanizing(f: Frame, x: number, w: number, tint: number) {
  f.panel(x, 1.123, -0.176, w, 1.331, 0x8d9395, metal)
  for (let i = 0; i < 7; i++) f.panel(x, 1.19 + i * 0.188, -0.201, w, 0.029, charcoal)
  for (const s of [-1, 1]) {
    const [a, , v] = f.at(s === 1 ? x + w * 0.365 : x - w * 0.386, 0, -0.444)
    for (let i = 0; i < (s === 1 ? 4 : 2); i++) {
      const y = 0.072 + i * 0.206
      f.g.loft(
        [
          [y, 0.364, 0.364, a, v],
          [y + 0.047, 0.408, 0.408, a, v],
          [y + 0.163, 0.408, 0.408, a, v],
          [y + 0.21, 0.364, 0.364, a, v],
          [y + 0.21, 0.199, 0.199, a, v],
          [y, 0.199, 0.199, a, v],
        ],
        0x252931,
        12,
      )
    }
  }
  f.box(x, 1.119, -0.341, 0.806, 0.321, 0.371, tint, concrete)
  f.box(x, 1.364, -0.357, 0.327, 0.209, 0.109, charcoal)
  f.panel(x, 1.208, -0.541, 0.695, 0.048, ivory)
}

export function kiosk(
  f: Frame,
  width: number,
  board: number,
  label: number,
  tint: number,
  detail: boolean,
  rnd: Random,
) {
  const w = Math.min(4.7, width * 0.58, width * 0.78 - 1.25),
    x = width * 0.16 + Math.max(0, 5.7 - width) * 0.09
  f.panel(x, 0.43, -0.058, w, 2.48, 0x222b32)
  f.panel(x, 0.4, -0.091, w, 0.6, tint, planks)
  f.box(x, 1, -0.265, w + 0.14, 0.12, 0.61, 0xc88c57)
  f.panel(x, 2.67, -0.144, w + 0.3, 1.12, charcoal)
  sign(f, label, x, 2.725, -0.184, w + 0.19, 0.989)
  if (!detail) return
  shadeRoof(f, x, 2.51, w + 0.49, 1.17, tint, board % 3 !== 0)
  f.box(x, 2.58, -0.35, 1.13, 0.064, 0.13, 0xfff1b5, light)
  if (board === 1 || board === 10 || board === 27) return bakery(f, x, w, rnd)
  if (board === 2 || board === 9 || board === 11) return eatery(f, x, w, rnd)
  if (board === 30) return vulcanizing(f, x, w, tint)
  if (board === 4) return barber(f, x, w)
  if (board === 6 || board === 26) return water(f, x, w)
  if (board === 5) return sacks(f, x, w, rnd)
  if (board === 29) return line(f, x, 2.38, -0.435, w - 0.18, rnd)
  if (board >= 12 && board <= 14) {
    f.panel(x, 1.12, -0.136, w - 0.19, 1.33, 0x52828b, glass)
    for (const s of [-1, 0, 1]) f.panel(x + w * 0.256 * s, 1.12, -0.15, 0.066, 1.33, ivory)
    for (let j = -1; j <= 1; j++) {
      const u = x + j * w * 0.29
      planter(f, u, 1.124, -0.341, rnd)
      if (board === 12)
        for (let k = 0; k < 4; k++)
          f.oval(
            [u + 0.215 * Math.sin(k * 2.4), 1.846 + rnd() * 0.157, -0.43],
            [0.124, 0.109, 0.12],
            pick([0xe97ea4, 0xffdf61, ivory], rnd),
            5,
          )
    }
    return
  }
  // Small goods hang in strips behind a grilled serving window.
  for (let k = 0; k < 2; k++) {
    const y = 1.115 + k * 0.54
    f.panel(x, y - 0.035, -0.14, w, 0.046, ivory)
    for (let j = 0; j < Math.floor(w / 0.233); j++) {
      const u = x - w / 2 + 0.16 + j * 0.227
      const c = pick(wrappers, rnd)
      f.panel(u, y, -0.15, 0.161, 0.235 + rnd() * 0.164, c)
      f.panel(u, y + 0.076, -0.166, 0.151, 0.089, ivory)
    }
  }
  for (let i = 0; i < 5; i++) {
    const u = x - w / 2 + 0.21 + i * 0.247
    const packet = pick(paint, rnd)
    for (let j = 0; j < 3; j++) {
      f.panel(u, 2.39 - j * 0.199, -0.232, 0.192, 0.178, packet)
      f.panel(u, 2.45 - j * 0.199, -0.239, 0.138, 0.043, ivory)
    }
  }
  for (let i = 0; i <= w; i += 0.29) f.panel(x - w / 2 + i, 1.08, -0.187, 0.028, 1.61, charcoal)
  f.panel(x, 1.88, -0.188, w, 0.031, charcoal)
  const crateX = x + w * 0.33
  f.box(crateX, 0.15, -0.46, 0.8, 0.49, 0.55, 0xb03a29, plaster)
  for (let j = 0; j < 4; j++) {
    const u = crateX - 0.27 + j * 0.18
    f.box(u, 0.62, -0.46, 0.119, 0.17, 0.119, 0x2e5746, glass)
    f.box(u, 0.79, -0.46, 0.066, 0.084, 0.066, 0x183931, glass)
  }
}
