import { finish } from "../metro/material.js"
import type { Studio } from "./estate-style.js"

// Seven brass inlays fit a number to each individual street address without
// consuming a district sign texture or a draw call per character.
function address(s: Studio) {
  const { b, f, trim } = s
  const { x, z } = b.marker
  f.box(x, 0, z, 1.79, 1.48, 0.68, s.stone, finish.stone)
  f.box(x, 0.591, z - 0.348, 1.44, 0.759, 0.101, trim, finish.frame)
  f.box(x, 1.301, z - 0.424, 1.29, 0.042, 0.096, 0xffd899, finish.neon)
  const mask = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111]
  const digits = b.p.name.split(" ")[0]
  for (const [i, digit] of [...digits].entries()) {
    const u = x + (i - 0.5) * 0.419
    const parts = mask[+digit]
    for (const [k, dx, dy] of [
      [0, 0, 2],
      [1, 1, 1],
      [2, 1, -1],
      [3, 0, -2],
      [4, -1, -1],
      [5, -1, 1],
      [6, 0, 0],
    ]) {
      if (!(parts & (1 << k))) continue
      f.box(
        u + 0.126 * dx,
        0.975 + dy * 0.111,
        z - 0.423,
        dx ? 0.034 : 0.249,
        dx ? 0.207 : 0.036,
        0.036,
        0xffce84,
        finish.frame,
      )
    }
  }
}

export function court(s: Studio) {
  const { b, f, d, stone, wood, trim } = s
  for (const a of b.walls) {
    f.box(a.x, -0.23, a.z, a.w, a.h + 0.23, a.d, stone, finish.stone)
    if (d) f.box(a.x, a.h, a.z, a.w + 0.073, 0.091, a.d + 0.073, s.paint, finish.stucco)
    if (d === 2 && a.d < 0.48 && a.z < 0 && a.w > 2.8) {
      const n = Math.ceil(a.w / 2.11)
      for (let i = 0; i <= n; i++)
        f.box(a.x + (i / n - 0.5) * a.w, a.h, a.z, 0.107, 0.496, 0.103, trim, finish.frame)
      for (let i = 0; i < 3; i++)
        f.box(a.x, a.h + 0.184 + i * 0.124, a.z, a.w, 0.085, 0.071, wood, finish.boards)
    }
  }
  if (!d) return
  for (const a of b.gate) {
    s.block(a, trim, finish.frame)
    f.box(a.x, 1.17, a.z, a.w + 0.038, 0.093, a.d + 0.038, 0xffddab, finish.neon)
    f.box(a.x, 1.273, a.z, a.w + 0.081, 0.121, a.d + 0.081, stone, finish.stone)
  }
  address(s)
  const start = -b.p.depth / 2 + 0.394
  for (const a of [b.entry, b.stairWalk, b.driveway]) {
    const drive = a === b.driveway
    const count = Math.ceil((b.front - start) / (drive ? 1.63 : 0.884))
    const run = (b.front - start) / count
    const cols = drive ? 4 : 1
    for (let i = 0; i < count; i++)
      for (let j = 0; j < cols; j++) {
        f.box(
          a.x + a.w * ((j + 0.5) / cols - 0.5),
          -0.136,
          start + run * (i + 0.5),
          a.w / cols - (drive ? 0.032 : 0.15),
          0.207,
          run - (drive ? 0.022 : 0.111),
          drive ? ((i + j) % 3 === 1 ? 0xb8b3a4 : 0xaba99e) : 0xe4d4b6,
          drive ? finish.cement : finish.stone,
        )
      }
  }
  if (d === 2)
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const x = side * 1.81
        const z = b.front - 1.64 - i * 2.26
        f.box(x, -0.04, z, 0.128, 0.548, 0.133, trim, finish.frame)
        f.box(x, 0.416, z, 0.152, 0.093, 0.163, 0xffe9a4, finish.neon)
        f.box(x, 0.515, z, 0.179, 0.065, 0.182, trim, finish.frame)
      }
}
