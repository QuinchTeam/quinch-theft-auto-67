import { light, type Frame } from "../../rendering/frame.js"

// Extruded letters for the public art and smaller painted plaques. Each
// row is merged into horizontal strokes, including the broken curves.
const letters: Record<string, number[]> = {
  " ": [0, 0, 0, 0, 0],
  A: [2, 5, 7, 5, 5],
  B: [6, 5, 6, 5, 6],
  C: [3, 4, 4, 4, 3],
  D: [6, 5, 5, 5, 6],
  E: [7, 4, 6, 4, 7],
  F: [7, 4, 6, 4, 4],
  G: [3, 4, 5, 5, 3],
  H: [5, 5, 7, 5, 5],
  I: [7, 2, 2, 2, 7],
  J: [1, 1, 1, 5, 2],
  K: [5, 5, 6, 5, 5],
  L: [4, 4, 4, 4, 7],
  M: [5, 7, 7, 5, 5],
  N: [5, 7, 7, 7, 5],
  O: [2, 5, 5, 5, 2],
  P: [6, 5, 6, 4, 4],
  Q: [2, 5, 5, 7, 3],
  R: [6, 5, 6, 5, 5],
  S: [3, 4, 2, 1, 6],
  T: [7, 2, 2, 2, 2],
  U: [5, 5, 5, 5, 7],
  V: [5, 5, 5, 5, 2],
  W: [5, 5, 7, 7, 5],
  X: [5, 5, 2, 5, 5],
  Y: [5, 5, 2, 2, 2],
  Z: [7, 1, 2, 4, 7],
  "0": [7, 5, 5, 5, 7],
  "1": [2, 6, 2, 2, 7],
  "2": [6, 1, 2, 4, 7],
  "3": [6, 1, 2, 1, 6],
  "4": [5, 5, 7, 1, 1],
  "5": [7, 4, 6, 1, 6],
  "6": [2, 4, 7, 5, 7],
  "7": [7, 1, 1, 2, 2],
  "8": [7, 5, 7, 5, 7],
  "9": [7, 5, 7, 1, 6],
  "-": [0, 0, 7, 0, 0],
  ".": [0, 0, 0, 0, 2],
  "/": [1, 1, 2, 4, 4],
  Ñ: [3, 0, 5, 7, 5],
}
export function text(
  f: Frame,
  title: string,
  x: number,
  y: number,
  z: number,
  size: number,
  tint = 0xf6ead3,
  depth = 0,
) {
  const x0 = x - ((title.length * 4 - 1) * size) / 2
  for (const [i, letter] of [...title].entries()) {
    const rows = letters[letter.toUpperCase()] ?? letters[" "]
    for (const [j, bits] of rows.entries()) {
      for (let a = 0; a < 3; a++) {
        if (!(bits & (4 >> a))) continue
        const left = a
        while (a + 1 < 3 && bits & (4 >> (a + 1))) a++
        const w = (a - left + 1) * size
        const u = x0 + (i * 4 + left) * size + w / 2,
          v = y + (4 - j) * size
        if (depth) f.box(u, v, z, w, size, depth, tint, 0)
        else f.panel(u, v, z, w, size, tint, light)
      }
    }
  }
}
