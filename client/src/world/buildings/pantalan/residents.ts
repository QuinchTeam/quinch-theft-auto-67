import type { Building } from "../../../../../shared/terrain.js"
import { roads } from "../../../../../shared/streets.js"
import { streetBoard } from "../../infrastructure/alleys.js"
import {
  Frame,
  concrete,
  fabric,
  glass,
  light,
  metal,
  plaster,
  planks,
  woven,
} from "../../../rendering/frame.js"
import { districtSign } from "../../props/signs/atlas.js"
import { sign } from "../../props/signs/panel.js"
import { fan, vine } from "../../vegetation/foliage.js"
import type { XYZ } from "../../../rendering/geometry.js"
import {
  basket,
  bloom,
  fish,
  flowerBox,
  hoop,
  jar,
  kite,
  net,
  oar,
  paintTin,
  spool,
  star,
} from "../../props/crafts.js"
import { cane, gold, lagoon, scarlet } from "../../palettes/pantalan.js"
import { chair, charcoal, drum, ivory, line, planter, timber, type Random } from "../../props/household.js"

// Keep work on one side of the front steps. A hanging object can project out
// beyond a shallow sill, but the workbench stays inside the property.
export function household(f: Frame, b: Building, tint: number, r: Random) {
  if (streetBoard(f, b, roads[b.road].name)) return
  const x = b.width * 0.305,
    z = -Math.min(b.yard * 0.45, 0.79)
  const left = b.seed % 2 ? x : -x
  const bench = () => {
    f.box(left, 0.78, z, 1.84, 0.14, 0.75, timber)
    for (const s of [-1, 1]) f.box(left + s * 0.72, -0.28, z, 0.13, 1.07, 0.64, cane)
  }
  switch (b.household) {
    case "orchids":
    case "garland":
    case "seeds": {
      const pink = b.household === "garland" ? ivory : 0xea477d
      flowerBox(f, left, 0.21, z, Math.min(2.5, x), pink)
      for (const i of [-1, 0, 1]) {
        const u = -left + i * 0.43
        f.beam([u, 3.24, -0.12], [u, 3.24, z - 0.05], 0.032, timber)
        f.beam([u, 3.24, z], [u, 2.57 + Math.abs(i) * 0.18, z], 0.012, charcoal)
        if (b.household === "garland") {
          vine(f, [u, 2.77, z], [u, 1.86, z], 0.185, 0x74af59, 1, ivory)
        } else {
          basket(f, u, 2.23 + i * 0.18, z, 0.25)
          fan(f, [u, 2.39 + i * 0.18, z], [0.33, 0.19, 0.31], 0x659445, 1, i)
          bloom(f, u, 2.46 + i * 0.18, z - 0.12, 0.182, i ? pink : gold)
        }
      }
      break
    }
    case "potter":
    case "glaze":
    case "clay": {
      const fired = b.household !== "clay"
      jar(f, left, 0.04, z, 1.25, fired ? 0xa55332 : 0xce9665)
      jar(f, left + 0.57, 0.04, z - 0.4, 0.73, 0xc17852)
      for (const h of [0.81, 1.58]) {
        f.box(-left, h, z + 0.17, 1.84, 0.08, 0.51, timber)
        for (let i = -1; i <= 1; i++)
          jar(
            f,
            -left + i * 0.52,
            h + 0.08,
            z + 0.17,
            0.44 + r() * 0.19,
            b.household === "glaze" ? (i ? lagoon : 0x275375) : 0xaf6643,
          )
      }
      for (const side of [-1, 1]) f.box(-left + side * 0.83, -0.1, z + 0.36, 0.07, 2.1, 0.08, timber)
      break
    }
    case "frames":
    case "parol":
      for (const i of [-1, 1]) {
        f.beam([i * x, 3.53, -0.11], [i * x, 3.53, z - 0.18], 0.04, timber)
        f.beam([i * x, 3.53, z - 0.18], [i * x, 2.95, z - 0.18], 0.018, charcoal)
        star(
          f,
          i * x,
          2.39,
          z - 0.18,
          i === 1 ? 0.83 : 0.59,
          i === 1 ? scarlet : lagoon,
          b.household === "frames" && i === 1,
        )
      }
      if (b.household === "frames") {
        bench()
        spool(f, left, 0.92, z, 0.22, scarlet)
      }
      break
    case "bamboo":
    case "joiner":
    case "boatwright":
    case "carver":
      for (let i = 0; i < 8; i++) {
        const u = left + (i - 3.5) * 0.142
        f.beam([u, 0.04, z - 0.34], [u - 0.38, 2.83 + 0.66 * r(), -0.17], 0.067, i % 3 ? cane : timber)
      }
      if (b.household === "boatwright") {
        for (const i of [-1, 0, 1]) oar(f, -left + 0.33 * i, 0.04, -0.49, -1, i ? ivory : tint)
      } else {
        for (let i = 0; i < 4; i++)
          f.box(-left, 0.05 + i * 0.17, z, Math.min(2.3, x), 0.15, 0.61, i % 2 ? cane : timber)
        f.box(-left, 0.73, z, 0.64, 0.064, 0.54, 0x909797, metal)
      }
      break
    case "baskets":
      for (let i = 0; i < 4; i++) basket(f, left, 0.08 + 0.23 * i, z, 0.49 - i * 0.027)
      f.box(-left, 2.794, z, 1.961, 0.074, 0.089, cane)
      for (const i of [-1, 1]) {
        const u = -left + i * 0.468
        f.beam([u, 2.801, z], [u, 2.812, -0.02], 0.047, timber)
        hoop(f, u, 2.554, z, 0.24, 0.029, cane, 9)
        basket(f, u, 1.96, z, 0.41, true)
      }
      break
    case "rattan": {
      chair(f, left, 0.062, z, cane)
      const point = (i: number): XYZ => [
        left + 0.697 * Math.cos(i * 0.125 * Math.PI),
        1.053 + 0.716 * Math.sin(i * 0.125 * Math.PI),
        z + 0.128,
      ]
      for (let j = -1; j <= 9; j++) {
        f.beam([left, 0.574, z + 0.153], point(j), 0.029, cane)
        if (j < 9) f.beam(point(j), point(j + 1), 0.043, timber)
      }
      for (const h of [0.073, 0.352]) basket(f, -left, h, z, 0.48)
      break
    }
    case "crab": {
      basket(f, left, 0.082, z, 0.487, true)
      net(f, -left, 2.74, -0.47, 1.41, 1.96)
      f.box(left, 2.526, -0.123, 0.102, 0.119, 0.421, timber)
      f.beam([left, 2.533, -0.311], [left, 1.992, -0.327], 0.018, charcoal)
      f.oval([left, 1.861, -0.352], [0.271, 0.18, 0.107], scarlet, 7)
      for (const s of [-1, 1]) {
        for (const h of [1.605, 1.746, 1.89])
          f.beam([left, 1.851, -0.366], [left + s * 0.439, h, -0.337], 0.026, scarlet)
        f.beam([left + s * 0.156, 1.929, -0.356], [left + s * 0.348, 2.137, -0.354], 0.037, scarlet)
        f.oval([left + s * 0.36, 2.189, -0.36], [0.112, 0.135, 0.071], scarlet, 6)
        f.panel(left + s * 0.107, 1.96, -0.461, 0.054, 0.05, ivory)
      }
      break
    }
    case "loom":
    case "dye":
    case "tailor":
      bench()
      if (b.household === "tailor") {
        f.box(left, 0.93, z, 0.96, 0.074, 0.39, charcoal)
        f.box(left + 0.28, 1, z, 0.178, 0.42, 0.23, charcoal)
        f.box(left, 1.36, z, 0.74, 0.171, 0.216, charcoal)
        hoop(f, left + 0.39, 1.38, z - 0.07, 0.21, 0.039, 0x49474a, 10)
        f.beam([left - 0.32, 1.41, z], [left - 0.32, 1, z], 0.017, ivory)
      } else
        for (const i of [-1, 0, 1])
          spool(f, left + i * 0.51, 0.92, z, 0.217, i === -1 ? 0xed882d : i ? lagoon : 0xb32952)
      for (let i = 0; i < 3; i++) {
        const u = -left + (i - 1) * 0.49
        f.panel(u, 0.71 + i * 0.15, -0.49, 0.465, 2.32 - i * 0.15, [0xca4661, 0x4365a2, 0xe7a438][i], fabric)
        for (let j = 0; j < 3; j++)
          f.panel(u, 0.82 + j * 0.121 + i * 0.15, -0.498, 0.456, 0.044, ivory, fabric)
      }
      f.box(-left, 3.04, -0.45, 1.79, 0.067, 0.076, cane)
      break
    case "kite":
    case "sail":
      if (b.household === "kite") {
        kite(f, left, 2.14, -0.43, 0.83, lagoon, false)
        kite(f, -left, 1.91, -0.44, 0.68, scarlet, false)
        spool(f, left, 0.04, z, 0.33, scarlet)
      } else {
        oar(f, left, 0.02, z, -1, lagoon)
        oar(f, left - 0.37, 0.02, z - 0.11, -1, scarlet)
        f.face(
          [
            [-left - 0.8, 0.65, -0.362],
            [-left + 0.7, 0.65, -0.362],
            [-left + 0.7, 3.3, -0.36],
          ],
          [0, 0, -1],
          ivory,
          fabric,
        )
        f.beam([-left + 0.72, 0.05, -0.37], [-left + 0.72, 3.38, -0.34], 0.038, cane)
      }
      break
    case "nets":
    case "diver":
    case "tide":
      net(f, left, 2.88, -0.47, Math.min(x, 2.12), b.household === "nets" ? 2.1 : 1.57)
      if (b.household === "diver") {
        for (const s of [-1, 1]) drum(f, -left + s * 0.21, 0.04, z, 0.185, 0.982, s === 1 ? gold : lagoon)
      }
      if (b.household === "tide") {
        hoop(f, -left, 2.26, -0.43, 0.52, 0.095, 0xe15d2f)
        for (const a of [0, 1.571, 3.142, 4.712])
          f.box(-left + Math.cos(a) * 0.52, 2.14 + Math.sin(a) * 0.52, -0.44, 0.19, 0.22, 0.22, ivory)
      }
      break
    case "fish":
    case "salt":
      bench()
      if (b.household === "fish")
        for (let i = 0; i < 8; i++)
          fish(f, left + i * 0.22 - 0.79, 0.973, z, 0.89, i % 2 ? 0xacb5ab : 0xb69e73)
      else
        for (const s of [-1, 1]) {
          const u = left + s * 0.42
          basket(f, u, 0.92, z, 0.38)
          f.oval([u, 1.16, z], [0.36, 0.18, 0.36], ivory, 7)
        }
      drum(f, -left, 0.04, z, 0.39, 0.81, 0x417e96)
      break
    case "pump":
      f.box(left, 0.03, z, 0.64, 0.19, 0.79, 0x9b907d, concrete)
      f.box(left - 0.1, 0.21, z, 0.163, 1.07, 0.19, lagoon, metal)
      f.box(left - 0.26, 0.86, z, 0.46, 0.136, 0.139, lagoon)
      f.beam([left - 0.14, 1.24, z], [left + 0.59, 1.56, z], 0.048, charcoal)
      drum(f, left - 0.54, 0.06, z, 0.251, 0.39, 0x3388b6)
      break
    case "repair":
    case "wheels":
    case "pedals":
      for (let i = 0; i < 2; i++) {
        const u = left + (i - 0.5) * 0.95
        hoop(f, u, 0.49, z, 0.458, b.household === "pedals" ? 0.03 : 0.1, charcoal, 12)
        if (b.household === "pedals") {
          for (let j = 0; j < 6; j++)
            f.beam(
              [u, 0.49, z],
              [u + 0.43 * Math.cos(j * 1.047), 0.49 + 0.43 * Math.sin(j * 1.047), z],
              0.009,
              ivory,
            )
          f.beam([u, 0.49, z], [left + 0.17, 0.53, z], 0.041, tint)
          f.beam([u, 0.49, z], [left - 0.15, 1, z], 0.039, scarlet)
        }
      }
      if (b.household === "pedals") {
        f.box(left - 0.15, 1, z, 0.32, 0.062, 0.14, charcoal)
        f.beam([left + 0.47, 0.48, z], [left + 0.41, 1.25, z], 0.03, charcoal)
        f.box(left + 0.41, 1.22, z, 0.067, 0.069, 0.44, charcoal)
      } else {
        f.box(-left, 0.07, z, 0.94, 0.59, 0.435, scarlet, metal)
        for (let i = 0; i < 3; i++) f.box(-left, 0.18 + i * 0.15, z - 0.23, 0.51, 0.026, 0.028, ivory)
      }
      break
    case "radio":
      bench()
      for (const i of [-1, 1]) {
        const u = left + i * 0.381
        f.box(u, 0.92, z, 0.64, 0.89, 0.44, 0x553929)
        for (const j of [1.17, 1.6]) f.oval([u, j, z - 0.225], [0.185, 0.19, 0.034], charcoal, 8)
      }
      f.beam([left + 0.61, 1.82, z], [left + 0.83, 2.86, z], 0.016, ivory)
      break
    case "team":
    case "coach":
      f.box(left, 2.27, -0.23, 1.61, 0.93, 0.085, ivory, plaster)
      f.panel(left, 2.36, -0.283, 0.66, 0.56, scarlet)
      f.panel(left, 2.4, -0.29, 0.57, 0.47, ivory)
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5
        const p = (t: number): [number, number, number] => [
          left + Math.cos(t) * 0.25,
          2.385,
          -0.55 + Math.sin(t) * 0.25,
        ]
        f.beam(p(a), p(a + 0.6283), 0.027, scarlet)
        f.beam(
          p(a),
          [left + 0.16 * Math.cos(a + 0.62), 2.03, -0.55 + 0.16 * Math.sin(a + 0.62)],
          0.012,
          ivory,
        )
      }
      f.oval([-left, 0.241, z], [0.202, 0.23, 0.214], 0xc7662f, 9)
      if (b.household === "coach") chair(f, -left + 0.48, 0.03, z, lagoon)
      break
    case "drums":
      for (let i = 0; i < 2; i++) {
        const u = left + (i - 0.5) * 0.73
        drum(f, u, 0.04, z, 0.34, 0.7, scarlet)
        f.oval([u, 0.743, z], [0.34, 0.022, 0.34], ivory, 9)
        f.beam([u - 0.3, 0.76, z - 0.19], [u + 0.3, 0.8, z + 0.19], 0.021, timber)
      }
      break
    case "class":
    case "scholar":
      bench()
      for (let i = 0; i < 6; i++)
        f.box(
          left - 0.37 + r() * 0.1,
          0.92 + i * 0.066,
          z,
          0.45,
          0.059,
          0.35,
          [0xae3832, ivory, lagoon][i % 3],
          plaster,
        )
      chair(f, left + 0.6, 0, z - 0.4, tint)
      if (b.household === "class") {
        f.box(-left, 1.18, -0.393, 1.69, 1.166, 0.12, timber)
        f.panel(-left, 1.27, -0.46, 1.51, 0.98, 0x29594d)
        for (let i = 0; i < 4; i++)
          f.panel(-left - 0.19, 1.49 + 0.16 * i, -0.47, 0.42 + r() * 0.63, 0.024, ivory)
      } else {
        const u = left + 0.492
        f.box(u, 0.933, z, 0.294, 0.053, 0.247, charcoal)
        f.beam([u, 0.973, z], [u + 0.156, 1.663, z], 0.027, tint)
        f.beam([u + 0.156, 1.663, z], [u - 0.282, 1.779, z], 0.032, tint)
        f.g.tube(f.at(u - 0.289, 1.574, z), f.at(u - 0.282, 1.832, z), 0.207, 0.066, tint, 8)
        f.oval([u - 0.291, 1.574, z], [0.123, 0.062, 0.132], 0xffc881, 7, light)
      }
      break
    case "paint":
    case "signs":
    case "portrait":
      bench()
      for (let i = 0; i < 4; i++)
        paintTin(f, left - 0.55 + i * 0.353, 0.923, z, [ivory, lagoon, gold, scarlet][i])
      if (b.household === "signs") {
        f.box(-left, 1.227, -0.426, 1.88, 0.936, 0.09, timber)
        sign(f, districtSign(roads[b.road].area), -left, 1.265, -0.486, 1.776, 0.859)
      } else if (b.household === "portrait") {
        f.box(-left, 0.84, -0.51, 1.39, 1.64, 0.08, tint)
        f.oval([-left, 1.411, -0.591], [0.521, 0.272, 0.04], 0xeeb849, 9)
        f.oval([-left, 1.939, -0.628], [0.401, 0.466, 0.064], charcoal, 9)
        f.oval([-left, 1.805, -0.686], [0.31, 0.363, 0.051], 0xc28254, 9)
        for (const s of [-1, 1]) f.panel(-left + 0.116 * s, 1.853, -0.74, 0.065, 0.04, charcoal)
        f.panel(-left, 1.652, -0.742, 0.118, 0.026, 0x9f3f30)
      } else {
        const area = roads[b.road].area
        const sea = area === "kites" || area === "port"
        f.panel(-left, 0.84, -0.49, 1.41, 1.66, sea ? 0xee9d60 : 0x66b1bc)
        f.oval([-left + 0.29, 2.04, -0.52], [0.254, 0.254, 0.027], gold, 10, light)
        if (sea) {
          f.panel(-left, 0.844, -0.53, 1.41, 0.556, 0x38818c)
          f.face(
            [
              [-left - 0.51, 1.36, -0.565],
              [-left + 0.131, 1.36, -0.563],
              [-left + 0.076, 1.943, -0.574],
            ],
            [0, 0, -1],
            ivory,
          )
        } else {
          f.face(
            [
              [-left - 0.7, 0.85, -0.578],
              [-left + 0.69, 0.85, -0.578],
              [-left - 0.29, 1.92, -0.584],
            ],
            [0, 0, -1],
            0x357764,
          )
          if (area === "hill")
            for (let i = 0; i < 4; i++)
              f.panel(
                -left - 0.45 + 0.296 * i,
                0.86,
                -0.601,
                0.27,
                0.356 + 0.181 * Math.sin(i * 2),
                [scarlet, gold, lagoon, ivory][i],
              )
        }
      }
      f.box(-left, 0.76, -0.52, 1.57, 0.083, 0.19, timber)
      for (const s of [-1, 1])
        f.beam([-left + s * 0.59, 0.01, -0.49], [-left + s * 0.27, 2.58, -0.43], 0.033, timber)
      break
    case "healer":
    case "herbs":
    case "grove":
      for (let i = 0; i < 3; i++) planter(f, left + (i - 1) * 0.61, 0.03, z + 0.13 * Math.sin(i), r)
      if (b.household === "healer") {
        bench()
        for (const i of [-1, 0, 1]) jar(f, left + 0.39 * i, 0.92, z, 0.442, 0x719749)
      } else flowerBox(f, -left, 1.09, -0.56, 1.41, 0xff9e58)
      break
    case "wash":
    case "lodgers":
      line(f, left, 2.83, z, Math.min(2.46, x), r)
      if (b.household === "wash") drum(f, -left, 0.04, z, 0.347, 0.69, 0x457fab)
      break
    case "rooms":
    case "flats":
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < b.storeys - 1; k++) {
          f.box(left + (j - 1) * 0.33, 0.79 + k * 0.264, -0.224, 0.31, 0.234, 0.193, tint, metal)
          f.panel(left + (j - 1) * 0.33, 0.94 + k * 0.264, -0.332, 0.21, 0.025, charcoal)
        }
      break
    case "choir":
    case "retiree":
    case "captain": {
      const u = -left
      f.box(u, 1.279, -0.269, 0.938, 1.22, 0.5, timber, planks)
      f.panel(u, 1.39, -0.528, 0.75, 1, 0x24666c, glass)
      if (b.household === "captain") {
        hoop(f, u, 1.88, -0.62, 0.311, 0.035, cane, 10)
        for (let i = 0; i < 4; i++)
          f.beam(
            [u + 0.36 * Math.sin(i * 0.785), 1.88 + 0.36 * Math.cos(i * 0.785), -0.64],
            [u - 0.36 * Math.sin(i * 0.785), 1.88 - 0.36 * Math.cos(i * 0.785), -0.64],
            0.024,
            cane,
          )
      } else {
        f.panel(u, 1.53, -0.589, 0.086, 0.694, gold, light)
        f.panel(u, 1.94, -0.59, 0.398, 0.077, gold, light)
      }
      flowerBox(f, u, 0.964, -0.417, 1.05, scarlet)
      break
    }
    case "cradle": {
      const cloth = (i: number, s: number): XYZ => [
        left + i * 0.229,
        1.23 + i * i * 0.046 + s * s * 0.257,
        z + s * 0.34,
      ]
      for (const s of [-1, 1]) {
        f.box(left + s * 1.16, 3.016, z / 2, 0.085, 0.083, -z + 0.12, timber)
        for (const edge of [-1, 1]) f.beam(cloth(s * 4, edge), [left + s * 1.16, 3.05, z], 0.018, cane)
        for (let i = -4; i < 4; i++) {
          f.face(
            [cloth(i, 0), cloth(i, s), cloth(i + 1, s), cloth(i + 1, 0)],
            [0, 1, s],
            i % 2 ? ivory : tint,
            woven,
          )
        }
      }
      break
    }
    case "patio":
      for (const s of [-1, 1]) chair(f, left + 0.37 * s, 0.034, z, s === 1 ? ivory : tint)
      f.oval([-left, 1.394, -0.231], [0.24, 0.246, 0.077], gold, 7)
      f.beam([-left, 1.22, -0.23], [-left, 0.04, z], 0.018, tint)
      break
    case "mason":
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3 - i * 0.54; j++)
          f.box(left + 0.453 * j - 0.45, 0.02 + i * 0.217, z, 0.435, 0.21, 0.245, 0x999588, concrete)
      break
  }
}
