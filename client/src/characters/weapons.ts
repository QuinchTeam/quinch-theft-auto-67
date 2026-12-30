import type { Material } from "@babylonjs/core/Materials/material.js"
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import { fixedMesh, Geometry, type XYZ } from "../rendering/geometry.js"
import type { Character } from "../../../shared/characters.js"
import { rifle, sniperRifle, wand } from "./ranged.js"
import { claymore, grenade } from "./heavy.js"

const steel = 0x8498a4,
  edge = 0xf1f8f7,
  spine = 0x42576a
const brass = 0xcd9a55,
  cord = 0x24232b,
  walnut = 0x75402b,
  hide = 0x51372c,
  russet = 0xc95635
export const bladeTip = 1.13
export const arrowLength = 0.97
export const chargedLength = 1.42

function vane(g: Geometry, angle: number, length: number, color: number, quiver = false) {
  const dx = Math.cos(angle),
    dy = Math.sin(angle)
  const point = (r: number, h: number, c: number) => {
    if (!quiver) r *= 1.47
    const a = r * dx,
      b = r * dy,
      z = h - length
    return quiver ? g.point(a, -z, b, c, -dy, 0, dx) : g.point(a, b, z, c, -dy, dx, 0)
  }
  const k = point(0.008, 0.036, color)
  point(0.045, 0.02, color)
  point(0.038, 0.103, color)
  point(0.008, 0.189, color)
  g.quad(k, k + 1, k + 2, k + 3)
  point(0.043, 0.044, cord)
  point(0.043, 0.058, cord)
  point(0.008, 0.077, cord)
  point(0.008, 0.064, cord)
  g.quad(k + 4, k + 5, k + 6, k + 7)
}

export function arrow(charged = false, blue = false) {
  const g = new Geometry()
  const length = charged ? chargedLength : arrowLength
  const shaft = blue ? 0x265cca : charged ? 0xc92c12 : 0xac7246
  const binding = blue ? 0x6beaff : charged ? 0xff9b27 : brass
  const feather = blue ? 0x25bfff : russet
  // The tip is the collision point. Longer shafts grow back from the same tip.
  g.tube([0, 0, -length], [0, 0, -0.106], 0.025, 0.022, shaft, 8)
  g.tube([0, 0, -length + 0.007], [0, 0, -length + 0.04], 0.027, 0.027, feather, 8)
  for (const z of [-0.263, -0.222, -0.181])
    g.tube([0, 0, z], [0, 0, z + 0.027], 0.026, 0.027, binding, 8)
  g.tube([0, 0, -0.17], [0, 0, 0], 0.037, 0, blue ? edge : charged ? 0xffcc67 : steel, 6)
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3
    const x = Math.cos(a),
      y = Math.sin(a)
    const w = charged ? 0.113 : 0.079
    const tip = g.point(0, 0, 0, edge, -y, x, 0.2)
    g.point(x * w, y * w, -0.195, blue ? binding : charged ? 0xffcb48 : edge, -y, x, 0.2)
    g.point(x * w * 0.65, y * w * 0.65, -0.153, blue ? feather : charged ? 0xfe561a : steel, -y, x, 0.2)
    g.point(0, 0, -0.077, blue ? shaft : charged ? 0xe0270b : spine, -y, x, 0.2)
    g.point(0, 0, -0.14, blue ? shaft : charged ? 0xff3c05 : spine, -y, x, 0.2)
    g.quad(tip, tip + 1, tip + 2, tip + 3)
    g.indices.push(tip + 2, tip + 3, tip + 4)
    vane(g, a, length, i === 0 ? 0xf6ede1 : feather)
  }
  return g
}

function sword() {
  const g = new Geometry()
  g.tube([0, -0.185, 0], [0, 0.128, 0], 0.029, 0.027, cord, 10)
  // Alternating diagonal cotton wraps over a leather core.
  for (let i = 0; i < 9; i++) {
    for (const s of [-1, 1]) {
      const y = -0.174 + 0.031 * i
      g.tube([-0.027, y, 0], [0, y + 0.015, s * 0.028], 0.007, 0.007, 0x574844, 6)
      g.tube([0, y + 0.015, s * 0.028], [0.027, y + 0.031, 0], 0.007, 0.007, 0x393638, 6)
    }
  }
  g.loft(
    [
      [-0.207, 0, 0],
      [-0.199, 0.036, 0.031],
      [-0.173, 0.034, 0.03],
    ],
    spine,
    10,
  )
  g.loft(
    [
      [-0.18, 0.036, 0.031],
      [-0.169, 0.036, 0.031],
    ],
    brass,
    10,
  )
  g.loft(
    [
      [0.081, 0.034, 0.03],
      [0.105, 0.036, 0.033],
    ],
    brass,
    10,
  )
  g.loft(
    [
      [0.101, 0.044, 0.041],
      [0.113, 0.141, 0.046],
      [0.134, 0.143, 0.043],
      [0.141, 0.047, 0.03],
    ],
    cord,
    12,
  )
  g.loft(
    [
      [0.119, 0.144, 0.047],
      [0.125, 0.144, 0.047],
    ],
    brass,
    12,
  )
  g.loft(
    [
      [0.14, 0.047, 0.025],
      [0.183, 0.044, 0.017],
    ],
    brass,
    8,
  )
  // Slight distal taper, forged ridge and a bright bevel on both sides.
  const profile = [
    [0.173, -0.042, 0.044, 0.015],
    [0.45, -0.041, 0.04, 0.013],
    [0.85, -0.031, 0.044, 0.011],
    [1.012, -0.017, 0.049, 0.009],
    [1.076, 0.007, 0.054, 0.006],
    [bladeTip, 0.055, 0.055, 0],
  ]
  for (const s of [-1, 1]) {
    const rows = [0, 0.16, 0.19, 0.56, 0.77, 0.92, 1]
    const depth = [0.02, 0.77, 0.8, 1, 0.8, 0.85, 0]
    const tint = [edge, edge, steel, 0xacc4ce, spine, steel, 0xdce5e9]
    for (let j = 0; j < profile.length; j++) {
      const [y, left, right, d] = profile[j]
      for (let i = 0; i < rows.length; i++) {
        const k = g.point(
          left + (right - left) * rows[i],
          y,
          d * s * depth[i],
          tint[i],
          i < 2 ? -0.55 : 0.03,
          0,
          s,
        )
        if (i && j) g.quad(k - rows.length - 1, k - rows.length, k, k - 1)
      }
    }
  }
  return g
}

function scabbard() {
  const g = new Geometry()
  g.loft(
    [
      [-1.018, 0, 0],
      [-1.001, 0.04, 0.019],
      [-0.91, 0.052, 0.023],
      [-0.05, 0.057, 0.026],
      [0, 0.06, 0.027],
    ],
    0x29282b,
    12,
  )
  g.loft(
    [
      [-1.02, 0, 0],
      [-1.006, 0.043, 0.023],
      [-0.959, 0.051, 0.025],
    ],
    spine,
    12,
  )
  for (const h of [-0.96, -0.25, -0.065, -0.009]) {
    g.loft(
      [
        [h - 0.01, 0.059, 0.028],
        [h, 0.059, 0.028],
      ],
      brass,
      12,
    )
  }
  g.oval([0, -0.005, 0], [0.053, 0.006, 0.02], 0x131417)
  g.tube([-0.048, -0.03, 0.018], [-0.043, -0.947, 0.017], 0.004, 0.003, hide, 5)
  for (const h of [-0.09, -0.2]) {
    g.loft(
      [
        [h - 0.044, 0.063, 0.035],
        [h, 0.063, 0.035],
      ],
      hide,
      10,
    )
    g.tube([0, h, 0], [0.093, 0.039, 0.005], 0.021, 0.022, hide, 7)
  }
  return g
}

function quiver() {
  const g = new Geometry()
  g.loft(
    [
      [-0.044, 0, 0],
      [-0.032, 0.071, 0.061],
      [0.048, 0.075, 0.065],
      [0.467, 0.095, 0.074],
      [0.555, 0.097, 0.079],
      [0.564, 0.086, 0.066],
    ],
    hide,
    14,
  )
  g.oval([0, 0.553, 0], [0.089, 0.009, 0.064], cord, 12)
  for (const y of [0.012, 0.389, 0.529]) {
    const r = 0.078 + 0.042 * y
    g.loft(
      [
        [y - 0.02, r, r * 0.824],
        [y + 0.024, r, r * 0.824],
      ],
      cord,
      14,
    )
    g.loft(
      [
        [y + 0.012, r + 0.002, r * 0.84],
        [y + 0.021, r + 0.002, r * 0.84],
      ],
      brass,
      14,
    )
  }
  for (const s of [-1, 1])
    g.tube([s * 0.055, 0.037, -0.047], [s * 0.067, 0.506, -0.055], 0.006, 0.006, 0xa47149, 6)
  for (let j = 0; j < 6; j++) {
    const a = 2.4 * j
    const x = 0.063 * Math.cos(a),
      z = 0.048 * Math.sin(a)
    const shaft = new Geometry()
    const length = 0.819 + 0.047 * Math.sin(5.1 * j)
    shaft.tube([0, 0.523, 0], [0, length, 0], 0.009, 0.009, 0xb88154, 7)
    shaft.tube([0, length - 0.027, 0], [0, length, 0], 0.012, 0.012, 0xeee3c3, 6)
    for (let i = 0; i < 3; i++)
      vane(shaft, (i * 2 * Math.PI) / 3 + a, length, i === 0 ? 0xeee3c3 : russet, true)
    for (let k = 0; k < shaft.positions.length; k += 3) {
      const t = (shaft.positions[k + 1] - 0.52) * 4.8 + 0.86
      shaft.positions[k] += t * x
      shaft.positions[k + 2] += t * z
    }
    g.append(shaft, 0, 0, 0)
  }
  return g
}

function bow() {
  const g = new Geometry()
  const path = [
    [0.082, 0, 0.024, 0.024],
    [0.143, 0.012, 0.029, 0.045],
    [0.199, 0.038, 0.03, 0.042],
    [0.258, 0.048, 0.028, 0.033],
    [0.331, 0.038, 0.029, 0.024],
    [0.43, 0.011, 0.028, 0.02],
    [0.526, -0.04, 0.026, 0.018],
    [0.621, -0.108, 0.024, 0.016],
    [0.704, -0.168, 0.02, 0.014],
    [0.764, -0.191, 0.014, 0.012],
    [0.808, -0.195, 0.012, 0.011],
    [0.841, -0.181, 0.008, 0.008],
  ]
  for (const s of [-1, 1]) {
    for (let i = 1; i < path.length; i++) {
      const [y, z, w, d] = path[i - 1],
        [y1, z1, w1, d1] = path[i]
      const start: XYZ = [0, s * y, z],
        end: XYZ = [0, s * y1, z1]
      const rings: [number, number, number, number, number][] = [
        [start[1], w, d, 0, z],
        [end[1], w1, d1, 0, z1],
      ]
      g.loft(
        s > 0 ? rings : rings.reverse(),
        i <= 3 ? walnut : i === 4 || i === 9 ? brass : i > 9 ? cord : 0x47342e,
        10,
      )
      g.tube([0, s * y, z + d * 0.79], [0, s * y1, z1 + d1 * 0.79], w * 0.28, w1 * 0.28, 0xdaac75, 6)
      for (const j of [-1, 1]) {
        g.tube([j * w * 0.91, s * y, z], [j * w1 * 0.91, s * y1, z1], 0.0038, 0.0038, 0xcca674, 5)
      }
    }
    g.oval([0, s * 0.808, -0.195], [0.015, 0.01, 0.014], brass, 7)
  }
  g.tube([0, -0.112, 0], [0, 0.115, 0], 0.027, 0.025, cord, 10)
  for (let i = 0; i < 8; i++) {
    const y = -0.112 + i * 0.029
    g.loft(
      [
        [y, 0.028, 0.028],
        [y + 0.007, 0.028, 0.028],
      ],
      walnut,
      10,
    )
  }
  g.tube([0, 0.057, 0], [0.051, 0.057, 0], 0.01, 0.007, brass, 8)
  return g
}

// Trace the sling from the quiver around the waist and over the opposite shoulder.
function slingPath(character: Character): XYZ[] {
  if (character === "Quinch")
    return [
      [-0.148, 0.065, -0.335],
      [-0.313, 0.089, -0.244],
      [-0.431, 0.118, -0.104],
      [-0.465, 0.151, 0.065],
      [-0.424, 0.169, 0.21],
      [-0.342, 0.203, 0.306],
      [-0.231, 0.251, 0.348],
      [-0.125, 0.293, 0.362],
      [-0.021, 0.337, 0.364],
      [0.062, 0.385, 0.349],
      [0.141, 0.436, 0.307],
      [0.213, 0.494, 0.245],
      [0.241, 0.551, 0.163],
      [0.239, 0.603, 0.068],
      [0.228, 0.608, -0.086],
      [0.184, 0.558, -0.197],
      [0.147, 0.476, -0.263],
      [0.147, 0.459, -0.316],
    ]
  if (character === "Deniel")
    return [
      [-0.138, 0.065, -0.224],
      [-0.192, 0.08, -0.102],
      [-0.23, 0.107, -0.037],
      [-0.225, 0.139, 0.046],
      [-0.194, 0.163, 0.097],
      [-0.148, 0.187, 0.141],
      [-0.074, 0.257, 0.181],
      [-0.044, 0.285, 0.19],
      [-0.016, 0.321, 0.199],
      [0.019, 0.369, 0.198],
      [0.059, 0.426, 0.215],
      [0.102, 0.469, 0.215],
      [0.147, 0.515, 0.174],
      [0.177, 0.553, 0.134],
      [0.178, 0.588, 0.06],
      [0.172, 0.599, -0.034],
      [0.158, 0.558, -0.131],
      [0.141, 0.505, -0.183],
    ]
  const camie = character === "Camie"
  return [
    [-0.165, 0.061, -0.154],
    [camie ? -0.198 : -0.206, 0.075, -0.065],
    [camie ? -0.201 : -0.22, 0.093, 0],
    [camie ? -0.143 : -0.17, 0.127, 0.1],
    [-0.068, 0.258, camie ? 0.176 : 0.15],
    [-0.047, 0.285, camie ? 0.205 : 0.154],
    [-0.019, 0.321, camie ? 0.229 : 0.16],
    [0.019, 0.369, camie ? 0.232 : 0.164],
    [0.068, 0.428, camie ? 0.197 : 0.154],
    [0.142, 0.512, camie ? 0.102 : 0.123],
    [0.165, 0.56, 0.058],
    [0.16, 0.573, -0.04],
    [0.142, 0.506, -0.172],
  ]
}

export function quiverSling(character: Character) {
  const strap = new Geometry()
  const path = slingPath(character)
  for (let i = 1; i < path.length; i++) {
    strap.tube(path[i - 1], path[i], 0.02, 0.02, hide, 7)
  }
  strap.tube(path[5], path[6], 0.025, 0.024, brass, 5)
  return strap
}

// The bow itself flexes by rewriting its vertices. Only the rigid pieces
// can be shared by travelers on the same scene.
const bladeMesh = fixedMesh("wrapped steel sword", sword)
const greatswordMesh = fixedMesh("jade claymore", claymore)
const grenadeMesh = fixedMesh("hand grenade", grenade)
const gunMesh = fixedMesh("AK-47", rifle)
const sniperMesh = fixedMesh("Deadeye sniper rifle", sniperRifle)
const staffMesh = fixedMesh("crystal wand", wand)
const sheathMesh = fixedMesh("hip scabbard", scabbard)
const bagMesh = fixedMesh("back quiver", quiver)
const shaftMesh = fixedMesh("nocked arrow", arrow)
const iceMesh = fixedMesh("nocked ice arrow", () => arrow(false, true))

export function weapons(
  material: Material,
  left: TransformNode,
  right: TransformNode,
  body: TransformNode,
  pivot: TransformNode,
) {
  const blade = bladeMesh(material, right)
  const greatsword = greatswordMesh(material, right)
  const bomb = grenadeMesh(material, right)
  bomb.position.set(0, 0.059, 0.078)
  const gun = gunMesh(material, right)
  let sniper: typeof gun | undefined
  function firearm(scoped: boolean) {
    if (!scoped) return gun
    return (sniper ??= sniperMesh(material, right))
  }
  const staff = staffMesh(material, right)
  const sheath = sheathMesh(material, pivot)
  const bag = bagMesh(material, body)
  bag.position.set(-0.121, 0.052, -0.208)
  bag.rotation.z = -0.67
  bag.rotation.x = -0.084
  const oak = bow()
  const stave = oak.mesh("recurve bow", material, left)
  const positions = new Float32Array(oak.positions)
  stave.setVerticesData("position", positions, true, 3)
  const thread = new Geometry()
  for (const s of [-1, 1]) thread.tube([0, 0.808 * s, 0], [0.024, 0.049, -0.48], 0.004, 0.004, 0xe4d9b8, 5)
  const string = thread.mesh("bowstring", material, stave)
  const nocked = shaftMesh(material, stave)
  let pair: (typeof nocked)[] | undefined
  function nock(visible: boolean, blue = false) {
    nocked.isVisible = visible && !blue
    if (visible && blue && !pair) {
      const first = iceMesh(material, stave)
      pair = [first, first.clone("second ice arrow", stave)]
    }
    if (pair) for (const shaft of pair) shaft.isVisible = visible && blue
  }
  let last = -1
  function flex(pull: number) {
    // The limb tips and the string share the same deflection under tension.
    if (Math.abs(pull - last) > 0.0001) {
      for (let i = 0; i < positions.length; i += 3) {
        const y = oak.positions[i + 1]
        const bend = Math.max(0, (Math.abs(y) - 0.2) / 0.608) ** 2 * pull
        positions[i + 1] = y - Math.sign(y) * 0.082 * bend
        positions[i + 2] = oak.positions[i + 2] - 0.12 * bend
      }
      stave.updateVerticesData("position", positions)
      last = pull
    }
    string.position.z = -0.195 - 0.12 * pull
    string.scaling.y = 1 - (0.082 / 0.808) * pull
    string.scaling.z = 0.003 + 0.857 * pull
    const back = string.position.z - 0.48 * string.scaling.z
    const length = pull >= 1 ? chargedLength : arrowLength
    nocked.scaling.z = length / arrowLength
    nocked.position.set(0.024, 0.047, back + length)
    if (pair?.[0].isVisible) {
      // The two shafts spring from one nock, then fly side by side on release.
      const reach = length * 1.2
      const spread = Math.asin(0.17 / (stave.scaling.x * reach))
      for (const [i, shaft] of pair.entries()) {
        const angle = i ? -spread : spread
        shaft.scaling.set(1.32, 1.32, reach / arrowLength)
        shaft.rotation.y = angle
        shaft.position.set(0.024 + Math.sin(angle) * reach, 0.047, back + Math.cos(angle) * reach)
      }
    }
    return back
  }
  return {
    blade, greatsword, bomb, firearm, staff, sheath, stave, string, bag, flex, nock,
    get nocked() {
      return pair?.[0].isVisible ? pair[0] : nocked
    },
    get twin() {
      return pair?.[1].isVisible ? pair[1] : undefined
    },
  }
}
