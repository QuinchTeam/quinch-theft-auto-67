import type { Material } from "@babylonjs/core/Materials/material.js"
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import { Frame, light, plaster } from "../../../rendering/frame.js"
import { Geometry, TAU, type XYZ } from "../../../rendering/geometry.js"
import { board } from "../../props/signs/bgc.js"
import { catHouse } from "../../../../../shared/bgc/blocks.js"
import { cityY } from "../../../../../shared/bgc/roads.js"

const fur = 0xe48239,
  ginger = 0x984325,
  cream = 0xffe9c5,
  charcoal = 0x35242a,
  pink = 0xf59388

// A physical anamorphic display. The body sinks into the video wall and
// the whiskers, paws and toy break the plane of the wrapping LED bezel.
function face(g: Geometry) {
  const f = new Frame(g)
  f.oval([0, 0, 0], [5.64, 4.37, 3.32], fur, 28)
  f.oval([0, -2.34, -0.63], [4.29, 2.14, 2.89], cream, 22)
  for (const s of [-1, 1]) {
    const x = 3.51 * s
    g.loft(
      [
        [1.28, 2.15, 1.43, x],
        [3.53, 1.69, 1.04, x * 1.07],
        [6.15, 0.25, 0.12, x * 1.32],
        [6.24, 0, 0, x * 1.31],
      ],
      fur,
      12,
    )
    f.face(
      [
        [s * 2.26, 2.4, -1.34],
        [s * 5.01, 2.41, -1.13],
        [s * 4.49, 5.51, -0.48],
      ],
      [0, 0, -1],
      pink,
    )
    f.oval([s * 3.46, -1.43, -2.36], [1.87, 1.58, 0.97], 0xfab864, 18)
    f.oval([s * 1.17, -1.58, -3.38], [1.67, 1.32, 1], cream, 20)
    for (let k = 0; k < 3; k++) {
      const h = 0.99 - 0.73 * k
      g.tube([s * 5.22, h, -1.33], [s * (3.55 + 0.13 * k), h - 0.29, -2.94], 0.39, 0.045, ginger, 9)
      g.tube(
        [s * 1.72, -1.66 + k * 0.25, -4.24],
        [s * (6.95 - 0.22 * k), -2.58 + k * 0.93, -4.83],
        0.06,
        0.018,
        cream,
      )
      f.oval([s * (1.5 + 0.28 * k), -1.42 - 0.25 * (k % 2), -4.38], [0.078, 0.078, 0.055], ginger, 7)
    }
    g.tube([s * 1.17, 1.93, -2.87], [s * 3.4, 2.43, -2.05], 0.11, 0.035, ginger, 9)
    for (let i = 0; i < 10; i++) {
      const at = (n: number): XYZ => [s * (n * 0.108), -1.98 - 0.32 * Math.sin(n * 0.31), -4.39]
      g.tube(at(i), at(i + 1), 0.084, 0.081, charcoal)
    }
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.16
    g.tube(
      [x, 3.66 - 0.15 * Math.abs(i), -1.53],
      [x * 0.66, 1.48 + Math.abs(i) * 0.47, -3.22],
      0.47,
      0.044,
      ginger,
      10,
    )
  }
  f.oval([0, -1.27, -4.38], [0.77, 0.47, 0.41], 0x833a38, 15)
  f.oval([0, -1.16, -4.58], [0.62, 0.35, 0.33], pink, 14)
  g.tube([0, -1.57, -4.48], [0, -2.05, -4.39], 0.095, 0.081, charcoal)
}
function eyes(g: Geometry) {
  const f = new Frame(g)
  for (const s of [-1, 1]) {
    const x = s * 2.46
    f.oval([x, 0, 0], [1.39, 1.48, 0.68], charcoal, 20)
    f.oval([x, 0, -0.19], [1.25, 1.35, 0.68], 0x9cca84, 20)
    f.oval([x - s * 0.09, -0.06, -0.56], [0.81, 1.18, 0.58], 0x142334, 20)
    f.oval([x - 0.38, 0.49, -1.12], [0.29, 0.32, 0.13], 0xfffdee, 10, light)
    f.oval([x + 0.24, -0.64, -1.03], [0.125, 0.145, 0.08], 0xfffdee, 8, light)
  }
}

function paw(g: Geometry) {
  const f = new Frame(g)
  f.oval([0, 0.7, 1.24], [1.96, 1.83, 3.02], fur, 20)
  f.oval([0, 0.01, -0.3], [1.8, 1.41, 2.1], cream, 18)
  for (let i = -1; i <= 1; i++) f.oval([i * 0.94, -0.46, -1.67], [0.82, 0.93, 1.07], cream, 16)
  for (const d of [1.2, 2.42]) f.oval([0, 2.11, d], [1.31, 0.48, 0.27], ginger, 14)
}
function ribbon(g: Geometry) {
  const at = (i: number): XYZ => [
    -8 - i * 0.75,
    1.04 + 0.027 * i * i - 0.011 * Math.max(0, i - 11) ** 3,
    -1.25 - 0.32 * Math.sin(i * 0.51),
  ]
  for (let i = 0; i < 14; i++) {
    const tint = i % 4 === 1 ? ginger : i > 11 ? cream : fur
    g.tube(at(i), at(i + 1), 1, 0.99, tint, 11)
    g.oval(at(i + 1), [1, 1, 1], tint, 10)
  }
}
export function catBillboard(m: Material) {
  const scene = m.getScene()
  const root = new TransformNode("High Street • LED theatre", scene)
  root.position.set(catHouse.x + catHouse.depth / 2 + 2.6, cityY + 9.75, catHouse.z + catHouse.width * 0.155)
  root.rotation.y = -Math.PI / 2
  function piece(name: string, draw: (g: Geometry) => void, x: number, y: number, z: number, parent = root) {
    const g = new Geometry()
    draw(g)
    const mesh = g.mesh("Tabby / " + name, m, parent)
    mesh.position.set(x, y, z)
    return mesh
  }
  const body = piece(
    "coat",
    (g) => {
      const f = new Frame(g)
      f.oval([0, 0, 0], [10.24, 3.94, 3.75], fur, 24)
      f.oval([0.22, -1.88, -1.45], [8.47, 2.21, 2.59], cream, 24)
      f.oval([10.2, -0.22, -0.44], [5.67, 3.33, 3.12], fur, 22)
      f.oval([10.15, -1.18, -1.45], [4.31, 2.68, 2.56], cream, 18)
      for (let i = -3; i <= 3; i++) {
        const x = i * 2.13
        const arc = (j: number): XYZ => [
          x + j * 0.11,
          3.76 * Math.cos(0.33 + j * 0.23) * Math.sqrt(1 - (x / 10.3) ** 2),
          -3.86 * Math.sin(0.33 + j * 0.23) * Math.sqrt(1 - (x / 10.3) ** 2),
        ]
        for (let j = 0; j < 5; j++)
          g.tube(arc(j), arc(j + 1), 0.49 - j * 0.083, 0.49 - (j + 1) * 0.083, ginger, 9)
      }
      f.oval([-7, -1.15, -1.68], [3.91, 2.68, 2.87], fur, 20)
      f.oval([-9.3, -2.29, -3.77], [2.51, 1.28, 1.28], cream, 16)
    },
    -1.25,
    3.64,
    -0.22,
  )
  const head = piece("head", face, 10, 6.04, -1.81)
  const look = piece("eyes", eyes, 0, 0.35, -2.78, head)
  const paws = [piece("left paw", paw, 5, 0.6, -3.78), piece("right paw", paw, 13.35, 0.71, -3.55)]
  const tail = piece("tail", ribbon, 0, 1, 0)
  const toy = piece(
    "yarn",
    (g) => {
      g.tube([0, 5.1, 0], [0, 0, 0], 0.056, 0.056, cream)
      g.oval([0, 0, 0], [1.4, 1.4, 1.4], 0xef5363, 18)
      for (let j = -1; j <= 1; j++) {
        const at = (t: number): XYZ => [
          1.21 * Math.sin(t),
          j * 0.31 + 0.37 * Math.sin(t + 0.62),
          1.43 * Math.cos(t),
        ]
        for (let i = 0; i < 24; i++)
          g.tube(at((i * TAU) / 24), at(((i + 1) * TAU) / 24), 0.069, 0.067, 0xffb887)
      }
    },
    -11,
    10.45,
    -2.45,
  )
  piece(
    "corner",
    (g) => {
      const f = new Frame(g)
      f.box(22.79, -0.77, 1.38, 2.94, 16.54, 3.05, 0x342835, plaster)
      f.box(22.21, -0.53, -0.19, 0.32, 16.02, 0.26, 0xffcd91, light)
      const wing = new Frame(g, 1, 24.31)
      board(wing, "Paw", 27, 5.61, -0.17, 17.5, 5.81)
      for (let j = 0; j < 22; j++) {
        const a = j * 2.154,
          x = 5 + j * 2.06,
          h = 7 + 4.75 * Math.sin(a * 0.27)
        if (Math.abs(x - 27) < 10 && Math.abs(h - 8) < 4) continue
        wing.oval([x, h, -0.24], [0.67, 0.57, 0.19], 0xffb270, 10, light)
        for (const u of [-1, 0, 1])
          wing.oval([x + u * 0.49, h + 1 - 0.16 * u * u, -0.24], [0.2, 0.3, 0.17], cream, 8, light)
      }
    },
    0,
    0,
    0,
  )
  return (x: number, z: number, t: number, mode: number) => {
    const show = Math.hypot(x - root.position.x, z - root.position.z) < 468
    root.setEnabled(show)
    if (!show) return
    const pace = mode === 1 ? 1.9 : mode === 2 ? 0.51 : 1
    const time = t * pace
    const wave = Math.sin(time * 1.5)
    head.position.y = 6.14 + 0.31 * wave
    head.rotation.z = 0.065 * Math.sin(time * 0.8) + 0.037
    head.rotation.y = -0.31 + 0.305 * Math.sin(0.76 * time)
    look.scaling.y = mode === 2 ? 0.12 : Math.max(0.045, Math.min(1, Math.abs(Math.sin(time * 0.81)) * 15))
    body.scaling.y = 1 + 0.026 * Math.cos(t * 1.95)
    tail.rotation.x = 0.29 * Math.sin(time * 1.9)
    tail.position.y = 0.45 + 0.51 * wave
    paws[0].position.y = 0.42 + Math.max(0, wave) ** 3 * (mode === 1 ? 5.5 : 1.39)
    paws[0].rotation.z = 0.17 * wave
    paws[1].position.z = -3.7 + 0.36 * Math.sin(0.46 * time)
    toy.position.x = -10.47 + 3.4 * Math.sin(time * 0.94)
    toy.position.y = 10.67 + 0.71 * Math.sin(time * 1.88)
    toy.rotation.y = time * 0.88
  }
}
