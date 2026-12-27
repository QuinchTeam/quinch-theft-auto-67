import type { Material } from "@babylonjs/core/Materials/material.js"
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { attractions, type Attraction } from "../../../../../shared/bgc/interiors.js"
import { smooth } from "../../../../../shared/geography.js"
import { Geometry, TAU } from "../../../rendering/geometry.js"
import { Frame, light, plaster } from "../../../rendering/frame.js"
import { at, column, disc, ring } from "../../props/fixtures.js"
import { bloom, fan, leaf, shrub, stem } from "../../vegetation/foliage.js"
import { brass, ink, marble, zinc } from "../../palettes/bgc.js"
import { trainer, colours } from "../../props/furniture.js"

type Animate = (mesh: Mesh, t: number, age: number) => void
type Add = (draw: (f: Frame) => void, animate?: Animate) => void
const lemon = 0xffbe52,
  cream = 0xffefbe,
  mint = 0x69dfbf,
  scarlet = 0xed532d

function vapor(add: Add) {
  for (let j = 0; j < 3; j++)
    add(
      (f) => {
        for (let i = 0; i < 3; i++)
          f.oval(
            [0.19 * Math.cos(i * 2), i * 0.33, 0.14 * Math.sin(i * 2)],
            [0.078, 0.18, 0.082],
            0xfffeee,
            6,
            light,
          )
      },
      (mesh, t) => {
        const phase = (t * 0.61 + j / 3) % 1
        mesh.position.set(
          0.63 * Math.cos(t * 1.41 + j * 3),
          1.41 + phase * 1.47,
          0.32 * Math.sin(t * 1.5 + j * 2),
        )
        mesh.scaling.setAll(Math.max(0.001, Math.sin(phase * Math.PI)))
      },
    )
}

function barista(add: Add, mode: number) {
  add((f) => {
    const tint = [0x1d5338, cream, 0xd56135][mode]
    column(f, 0, 0.02, 0, 0.102, 1.78, marble)
    ring(f, 0, 0.135, 0, 1.54, 0.065, brass)
    f.g.loft(
      [
        [0.1, 0.82, 0.82],
        [0.34, 1, 1],
        [1.49, 1.21, 1.21],
        [1.52, 1.09, 1.09],
        [0.26, 0.856, 0.856],
      ],
      tint,
      32,
    )
    ring(f, 1.15, 0.87, 0, 0.55, 0.121, tint, true, 18)
    ring(f, 0, 1.496, 0, 1.15, 0.061, brass, false, 36)
    f.oval([0, 0.82, -1.1], [0.43, 0.44, 0.066], mode === 1 ? 0x1d5338 : cream, 12)
    f.oval([0, 0.83, -1.154], [0.179, 0.254, 0.063], 0x744027, 9)
    f.beam([-0.05, 0.68, -1.21], [0.047, 0.98, -1.21], 0.023, cream)
    for (let i = 0; i < 11; i++) {
      const a = i * 2.05,
        r = 1.81 + 0.22 * Math.sin(i)
      f.oval([r * Math.cos(a), 0.14, r * Math.sin(a)], [0.21, 0.118, 0.142], 0x65301a, 6)
    }
  })
  add(
    (f) => {
      disc(f, 0, 0, 0, 1.076, [0x4a231b, 0x985432, 0xe0b574][mode], plaster, 32)
      if (mode) {
        for (let j = -2; j <= 2; j++) disc(f, j * 0.166, 0.013, Math.cos(j * 0.96) * 0.29, 0.226, cream)
        ring(f, 0, 0.015, 0, 0.74, 0.038, cream)
      }
    },
    (mesh, _t, age) => {
      const amount = smooth(0, 1.8, age)
      mesh.position.y = 0.41 + amount * 1.016
      mesh.scaling.x = mesh.scaling.z = 0.83 + 0.17 * amount
    },
  )
  add(
    (f) => column(f, 0, 0, 0, 3.55, 0.059, mode === 2 ? cream : 0x683519),
    (m, _t, age) => {
      m.setEnabled(age < 1.67)
      m.position.y = 0.34 + 3.38 * smooth(1.4, 1.68, age)
    },
  )
  add((f) => {
    f.box(0, 0, 1.72, 0.34, 4.38, 0.35, ink, plaster)
    f.box(0, 3.93, 0.79, 0.76, 0.51, 2.28, brass, plaster)
    column(f, 0, 3.53, 0, 0.52, 0.18, zinc)
  })
  if (mode) vapor(add)
}

function noodles(add: Add, mode: number) {
  add((f) => {
    const rim = [scarlet, ink, 0x28605e][mode]
    column(f, 0, 0, 0, 0.128, 0.73, rim)
    f.g.loft(
      [
        [0.12, 0.74, 0.74],
        [0.47, 1.29, 1.29],
        [1.26, 1.8, 1.8],
        [1.39, 1.84, 1.84],
        [1.42, 1.77, 1.77],
        [0.41, 1, 1],
      ],
      marble,
      32,
    )
    for (const [y, r] of [
      [0.87, 1.56],
      [1.35, 1.807],
    ])
      ring(f, 0, y, 0, r, 0.068, rim, false, 32)
    for (let j = -2; j <= 2; j++)
      f.oval([j * 0.48, 1.09, -Math.sqrt(1.68 ** 2 - (j * 0.48) ** 2)], [0.093, 0.091, 0.093], rim, 6)
    for (const s of [-1, 1])
      f.beam([0.64, 1.05, 0.22 + s * 0.17], [2.09, 3.71, 0.29 + s * 0.34], 0.061, 0x97422c)
  })
  add(
    (f) => {
      disc(f, 0, 0, 0, 1.74, [0xc98427, 0xe8c391, 0xad3c15][mode], plaster, 26)
      for (let i = 0; i < 5; i++)
        ring(f, -0.23 + 0.051 * i, 0.08, 0.036 * i, 0.88 + i * 0.08, 0.072, 0xffde91, false, 17)
      for (let i = 0; i < 10; i++) {
        const a = i * 2.399
        f.oval(
          [1.3 * Math.cos(a), 0.19, 1.32 * Math.sin(a)],
          [0.16, 0.098, 0.16],
          i % 2 ? 0x68a046 : 0x276438,
          5,
        )
      }
      f.oval([-0.68, 0.195, -0.56], [0.46, 0.32, 0.64], marble, 10)
      f.oval([-0.68, 0.437, -0.58], [0.31, 0.161, 0.38], lemon, 9)
      if (mode > 0)
        for (let i = 0; i < 3; i++)
          f.oval(
            [0.72, 0.26 + i * 0.147, -0.66 + i * 0.36],
            [0.64, 0.2, 0.42],
            i % 2 ? 0xea8855 : 0xab5037,
            8,
          )
      if (mode === 2)
        for (let i = 0; i < 3; i++) f.box(-0.64 + i * 0.21, 0.08, 1.01, 0.61, 1.06, 0.11, 0x234131)
    },
    (mesh, _t, age) => {
      const h = smooth(0, 0.84, age)
      mesh.position.y = 0.591 + h * 0.684
      mesh.scaling.x = mesh.scaling.z = 0.54 + h * 0.46
    },
  )
  vapor(add)
}

function book(add: Add, mode: number) {
  add((f) => {
    f.box(0, 0.01, 0, 5.18, 0.15, 3.57, 0x7f3022)
    for (const s of [-1, 1]) {
      f.box(s * 1.27, 0.16, 0, 2.43, 0.35, 3.34, cream, plaster)
      for (let j = -1; j <= 1; j++) f.box(s * 1.24, 0.52, 1.06 + j * 0.126, 1.89, 0.022, 0.046, zinc)
    }
    f.box(0, 0.25, 1.21, 0.14, 0.31, 1.79, scarlet)
  })
  add(
    (f) => f.box(1.19, 0.01, 0, 2.38, 0.035, 3.29, marble, plaster),
    (m, _t, age) => {
      m.position.y = 0.552
      m.rotation.z = Math.PI * smooth(0, 0.89, age)
    },
  )
  // A different island district unfolds from the paper on each turn.
  add(
    (f) => {
      f.oval([0, 0, -0.34], [2.19, 0.32, 1.29], 0x71a567, 12)
      if (mode === 0) {
        f.oval([0.08, 0.29, 0.13], [1, 0.08, 0.61], 0x52bcca, 10)
        for (const x of [-1.41, 1.41]) {
          f.box(x, 0.26, -0.47, 0.73, 0.85, 0.79, cream)
          f.g.tube([x, 1.11, -0.47], [x, 1.6, -0.47], 0.74, 0.01, scarlet, 4)
          for (let i = -1; i <= 1; i++) f.box(x + 0.19 * i, 0.66, -0.871, 0.11, 0.2, 0.035, ink)
        }
        for (const x of [-0.66, 0, 0.66])
          f.g.tube([x, 0.22, -1], [x, 1.7 - Math.abs(x) * 0.38, -1], 0.46, 0.01, 0x2b5e46, 8)
      } else if (mode === 1) {
        for (let j = -2; j <= 2; j++)
          for (let n = 0; n < 2; n++) {
            const h = 0.83 + (1 - Math.abs(j) * 0.31) * (n * 1.17 + 0.6)
            const x = j * 0.71,
              z = n * -0.91
            f.box(x, 0.21, z, 0.5, h, 0.53, j % 2 ? 0x1b5871 : 0x3b90a0)
            for (let y = 0.52; y < h + 0.3; y += 0.33) f.box(x, y, z, 0.56, 0.057, 0.56, marble)
          }
      } else {
        f.g.tube([0, 0.16, -0.4], [0, 2.24, -0.4], 1.53, 0.22, 0x645955, 11)
        f.g.tube([0, 1.55, -0.4], [0, 2.29, -0.4], 0.718, 0.23, marble, 11)
        f.box(0, 2.19, -0.4, 0.24, 0.82, 0.24, ink)
        f.box(0, 3.01, -0.4, 0.61, 0.16, 0.61, brass)
      }
    },
    (m, _t, age) => {
      m.position.y = 0.62
      m.scaling.y = 0.002 + 0.998 * smooth(0.51, 1.4, age)
    },
  )
}

function botany(add: Add, mode: number) {
  add((f) => {
    column(f, 0, 0, 0, 0.19, 1.95, brass)
    disc(f, 0, 0.2, 0, 1.79, 0x533729)
    shrub(f, [0, 0.47, 0], [1.52, 0.36, 1.52], 0x326042, 2)
    for (let j = 0; j < 10; j++) {
      const a = (j * TAU) / 10
      fan(
        f,
        [1.34 * Math.cos(a), 0.19, 1.32 * Math.sin(a)],
        [0.71, 0.83, 0.72],
        j % 2 ? 0x75ac49 : 0x45774b,
        2,
        a,
      )
    }
  })
  add(
    (f) => {
      for (let j = 0; j < 11; j++) {
        const a = j * 2.4,
          r = 0.59 + 1.04 * (j / 11),
          x = r * Math.cos(a),
          z = r * Math.sin(a)
        const h = 2.42 + Math.sin(a) * 0.9
        stem(f, [0, 0, 0], [x, h, z], 0.068, 0x2e7337)
        for (const s of [-1, 1]) {
          const t = s < 0 ? 0.74 : 0.58
          leaf(f, [x * t, h * t, z * t], a + s, 0.88, 0.32, 0.33, s < 0 ? 0x87bb4c : 0x669643, 2)
        }
        if (mode)
          bloom(
            f,
            [x, h, z],
            0.72,
            a,
            mode === 1 ? (j % 2 ? 0xf74e73 : 0xf89d60) : j % 2 ? cream : 0xd692ff,
            true,
          )
        else fan(f, [x, h, z], [0.31, 0.65, 0.31], 0xc1ca61, 2, a)
      }
    },
    (m, t, age) => {
      m.scaling.y = 0.02 + smooth(0, 1.58, age) * (mode ? 0.99 : 0.59)
      m.rotation.y = 0.125 * Math.sin(t * 0.65)
      m.position.y = 0.36
    },
  )
}

function colourscape(add: Add, mode: number, sound: boolean) {
  const palette = sound
    ? [
        [0xa1f6fc, 0xc16eff, 0xf75f91],
        [0xff502f, 0xff924a, 0xffdd6b],
        [0x2166d7, 0x13dfd9, 0x66ff8c],
      ]
    : [
        [0x5c64e6, 0x8b93ff, 0xc774ff],
        [0xff6454, 0xffcb56, 0xff974c],
        [mint, 0x4ddaea, 0x70adfe],
      ]
  const tint = palette[mode]
  if (sound)
    add(
      (f) => {
        for (const x of [-1.07, 1.07]) {
          column(f, x, 0, -0.68, 0.16, 0.97, zinc)
          disc(f, x, 0.17, -0.68, 0.91, ink)
          disc(f, x, 0.18, -0.68, 0.36, tint[0], light)
        }
      },
      (m, t) => {
        m.position.y = 0.13 + 0.038 * Math.sin(t * 6.1)
      },
    )
  else
    add((f) => {
      f.box(0, 0.12, 0.73, 5.2, 3.55, 0.31, ink)
      f.box(0, 3.65, 0.69, 5.21, 0.089, 0.46, tint[0], light)
    })
  const count = sound ? 15 : 13
  for (let j = 0; j < count; j++)
    add(
      (f) => {
        const h = sound ? 0.78 : 1
        for (let k = 0; k < 8; k++)
          f.box(
            0,
            k * 0.411 * h,
            0,
            sound ? 0.298 : 0.32,
            0.39 * h,
            sound ? 0.57 : 0.324,
            tint[Math.floor((k * 3) / 8)],
            light,
          )
      },
      (m, t) => {
        const x = (j - count / 2 + 0.5) * (sound ? 0.357 : 0.379)
        const a = t * (sound ? 4.7 : 1.67)
        m.position.set(x, 0.18, sound ? 0.56 : 0.29)
        m.scaling.y =
          0.62 +
          0.28 * Math.sin(a * (mode + 1) * 0.53 + j * 0.68) +
          0.137 * Math.cos(j * (mode + 1) * 0.79 - a * 1.3)
      },
    )
}

function showpiece(add: Add, mode: number) {
  add((f) => {
    column(f, 0, 0, 0, 0.29, 0.83, ink)
    column(f, 0, 0.28, 0, 0.19, 0.66, brass)
    column(f, 0, 0.39, 0, 0.69, 0.18, zinc)
  })
  add(
    (f) => {
      for (let i = 0; i < 3; i++)
        at(f.g, 0, 0, 0, (i * TAU) / 3, (s) => {
          const tint = colours[(i * 3 + mode) % 8]
          const bend = mode === 1 ? 1.18 : mode === 2 ? -0.9 : 0.53
          let prev: [number, number, number] = [0, 0.16, 0]
          for (let k = 1; k <= 12; k++) {
            const a = (k * Math.PI) / 12
            const cur: [number, number, number] = [
              1.86 * Math.sin(a),
              0.16 + k * 0.271,
              bend * Math.sin(2 * a),
            ]
            s.beam(prev, cur, 0.187, tint)
            prev = cur
          }
          s.oval([1.87, 1.84, 0], [0.41, 0.41, 0.41], brass, 7)
        })
      f.oval([0, 1.87, 0], [0.82, 0.82, 0.82], 0xffc443, 13, light)
    },
    (m, t, age) => {
      m.position.y = 0.74
      m.rotation.y =
        mode * Math.PI * 0.71 +
        (mode === 1 ? 1.17 : mode === 2 ? -0.62 : 0.18) * t +
        smooth(0, 0.9, age) * TAU
    },
  )
}

function build(m: Material, target: Attraction, mode: number, born: number) {
  const root = new TransformNode("Exhibit • " + target.key, m.getScene())
  root.position.set(target.x, target.y + 1.27, target.z)
  root.rotation.y = -target.building!.angle
  const parts: { mesh: Mesh; animate: Animate }[] = []
  const add: Add = (draw, animate) => {
    const g = new Geometry()
    draw(new Frame(g))
    const mesh = g.mesh(target.label, m, root)
    if (animate) parts.push({ mesh, animate })
  }
  switch (target.key) {
    case "gallery":
      showpiece(add, mode)
      break
    case "brew":
      barista(add, mode)
      break
    case "noodle":
      noodles(add, mode)
      break
    case "garden":
      botany(add, mode)
      break
    case "books":
      book(add, mode)
      break
    case "sound":
    case "light":
      colourscape(add, mode, target.key === "sound")
      break
    case "sneakers":
      add((f) => column(f, 0, 0.06, 0, 0.29, 1.83, zinc))
      add(
        (f) => trainer(f, 0, 0, 0, 2.38, [scarlet, 0x047e81, 0x794ac7][mode]),
        (m, t, age) => {
          m.rotation.y = 0.61 * t + smooth(0, 0.75, age) * TAU
          m.position.y = 0.84 + Math.sin(1.61 * t) * 0.14
          m.rotation.z = 0.09
        },
      )
  }
  return {
    root,
    mode,
    update(t: number) {
      for (const { mesh, animate } of parts) animate(mesh, t, t - born)
    },
  }
}

export function createExhibits(m: Material) {
  const active = new Map<Attraction, ReturnType<typeof build>>()
  const venues = attractions.filter((a) => a.building)
  return (x: number, y: number, z: number, t: number, modes: ReadonlyMap<string, number>) => {
    for (const a of venues) {
      let exhibit = active.get(a)
      const distance = Math.hypot(x - a.x, z - a.z, y - a.y)
      if (distance > (exhibit ? 89 : 74)) {
        if (exhibit) {
          exhibit.root.dispose()
          active.delete(a)
        }
        continue
      }
      const mode = modes.get(a.key) ?? 0
      if (!exhibit || mode !== exhibit.mode) {
        exhibit?.root.dispose()
        exhibit = build(m, a, mode, exhibit ? t : t - 6)
        active.set(a, exhibit)
      }
      exhibit.update(t)
    }
  }
}
