import { Geometry, type XYZ } from "../../rendering/geometry.js"
import { seam } from "./embroidery.js"
import { faceProfile, sternEye } from "./sculpt.js"
import { hairStrand, type Knot } from "./strand.js"

export const denielSkin = 0xd5976d
const crease = 0xa15b40
const roots = 0x15151c
const charcoal = 0x222029
const silver = 0x817673
const face = faceProfile(
  [
    [-0.143, 0, 0.074, -0.074],
    [-0.139, 0.041, 0.111, -0.014],
    [-0.12, 0.078, 0.114, 0.034],
    [-0.096, 0.098, 0.111, 0.061],
    [-0.067, 0.101, 0.108, 0.084],
    [-0.041, 0.107, 0.109, 0.098],
    [-0.022, 0.111, 0.111, 0.11],
    [0.006, 0.109, 0.106, 0.116],
    [0.034, 0.11, 0.114, 0.121],
    [0.088, 0.104, 0.105, 0.113],
    [0.119, 0.081, 0.08, 0.091],
    [0.147, 0, 0, 0],
  ],
  denielSkin,
  0xbc7653,
)

function lock(g: Geometry, path: Knot[], angle: number, tint: number) {
  hairStrand(g, path, angle, tint, [roots, 0x26242a, 0x504a4c])
}

function twoBlock(g: Geometry) {
  // Expose the short, greying undercut below a much longer middle part.
  g.oval([0, 0.026, -0.044], [0.118, 0.121, 0.103], charcoal, 28)
  g.oval([0, -0.031, -0.076], [0.103, 0.08, 0.059], 0x28242a, 20)
  const shades = [0x201e26, 0x2a262c, 0x18171e, 0x322d31]
  for (const s of [-1, 1]) {
    g.oval([s * 0.054, 0.094, -0.016], [0.081, 0.071, 0.126], 0x1c1b23, 24)
    for (let i = 0; i < 6; i++) {
      const z = 0.045 - i * 0.01
      g.tube(
        [s * 0.106, -0.029, z],
        [s * 0.116, 0.04, z - 0.008],
        0.003,
        0.008,
        i % 3 === 0 ? silver : 0x3b363a,
        6,
      )
    }
    // Stagger the curtains into distinct waves, with a clean central notch
    // and a few strands curling forward in front of the temples.
    for (let i = 0; i < 8; i++) {
      const t = i / 7
      const end = 0.077 + 0.052 * t
      const drop = 0.043 - 0.088 * t + Math.sin(2.3 * i + s) * 0.009
      lock(
        g,
        [
          [s * 0.007, 0.139, 0.048 - 0.099 * t, 0.011],
          [s * (0.039 + t * 0.022), 0.161 + 0.014 * Math.sin(t * Math.PI), 0.084 - 0.102 * t, 0.026],
          [s * (0.081 + t * 0.04), 0.132, 0.116 - 0.08 * t, 0.032],
          [s * (0.096 + t * 0.046), 0.081, 0.109 - 0.07 * t, 0.023],
          [s * end, drop, 0.104 - 0.074 * t, 0],
        ],
        s * (0.71 + t * 0.66),
        shades[i % 4],
      )
    }
    for (let i = 0; i < 4; i++) {
      const t = i / 3
      lock(
        g,
        [
          [s * 0.006, 0.143, 0.045, 0.007],
          [s * 0.022, 0.141, 0.103 + 0.01 * t, 0.015],
          [s * (0.052 + 0.022 * t), 0.115, 0.13 - 0.01 * t, 0.022],
          [s * (0.074 + 0.033 * t), 0.066, 0.11 - 0.013 * t, 0.013],
          [s * (0.066 + 0.038 * t), 0.041 - 0.044 * t, 0.093 - 0.026 * t, 0],
        ],
        s * 0.51,
        shades[(i + 2) % 4],
      )
    }
    lock(
      g,
      [
        [s * 0.007, 0.145, 0.068, 0.007],
        [s * 0.028, 0.124, 0.119, 0.012],
        [s * 0.062, 0.086, 0.122, 0.011],
        [s * 0.074, 0.057, 0.108, 0.007],
        [s * 0.071, s > 0 ? 0.016 : 0.027, 0.096, 0],
      ],
      s * 0.4,
      0x201d23,
    )
    for (let i = 0; i <= 12; i++) {
      const a = 1.51 + (i * 1.66) / 12
      const x = s * Math.sin(a),
        z = Math.cos(a)
      const height = -0.029 + 0.07 * z + 0.013 * Math.sin(i * 1.78)
      lock(
        g,
        [
          [s * 0.011, 0.151, 0.073 * z, 0.016],
          [x * 0.102, 0.148 + z * 0.023, z * 0.122 - 0.012, 0.031],
          [x * 0.139, 0.077, z * 0.135 - 0.031, 0.028],
          [x * 0.135, 0.008, z * 0.126 - 0.03, 0.024],
          [x * 0.126 + s * 0.008, height, z * 0.143 - 0.015, 0],
        ],
        s * a,
        shades[(i + 1) % 4],
      )
    }
  }
}

function beard(g: Geometry) {
  // The lower edge runs horizontally across the chin, then angles up to
  // the hinges of the jaw. Leave a small gap for the lower lip.
  for (const s of [-1, 1]) {
    g.oval([s * 0.086, -0.076, 0.043], [0.023, 0.047, 0.037], charcoal, 14)
    g.oval([s * 0.099, -0.047, 0.034], [0.012, 0.046, 0.013], charcoal, 12)
    const rows = [
      [-0.163, 0.042, 0.093, 0.006],
      [-0.154, 0.065, 0.119, 0.014],
      [-0.131, 0.091, 0.125, 0.035],
      [-0.108, 0.106, 0.122, 0.04],
    ]
    for (let j = 0; j <= 22; j++) {
      const a = (j * 1.85) / 22
      const dx = Math.sin(a),
        dz = Math.cos(a)
      const first = g.positions.length / 3
      for (const [i, [y, w, f, b]] of rows.entries()) {
        const z = b + (f - b) * Math.sign(dz) * Math.abs(dz) ** 0.63
        g.point(s * dx * w, y + (1 - dz) * 0.028, z, i === 0 ? roots : charcoal, s * dx, -0.25, dz)
      }
      g.point(s * dx * 0.109, -0.085 + dx ** 3 * 0.029, 0.038 + 0.08 * dz, charcoal, s * dx, 0, dz)
      const x = dx * 0.107
      const top = -0.104 + 0.062 * dx + 0.036 * dx ** 15
      g.point(s * x, top, face.surface(x, top) + 0.003, 0x302931, s * dx, 0.26, dz)
      if (j) for (let i = first; i < first + 5; i++) g.quad(i - 6, i - 5, i + 1, i)
    }
    for (let i = 0; i < 13; i++) {
      const t = i / 12
      const a = t * 1.46
      const dx = Math.sin(a),
        dz = Math.cos(a)
      const lower = -0.157 + 0.052 * (1 - dz)
      const shade = i === 8 || i === 11 ? 0x786c63 : i % 2 ? 0x29252c : 0x1c1b21
      lock(
        g,
        [
          [s * dx * 0.102, -0.101 + 0.05 * t, 0.041 + dz * 0.072, 0.008],
          [s * dx * 0.106, -0.119 + 0.035 * t, 0.039 + 0.084 * dz ** 0.7, 0.012],
          [s * dx * 0.09, lower + 0.012, 0.021 + 0.101 * dz ** 0.64, 0.009],
          [s * dx * 0.081, lower - 0.008 * Math.sin(i * 1.23), 0.019 + 0.098 * dz, 0],
        ],
        s * a,
        shade,
      )
    }
    for (let i = 0; i < 4; i++) {
      const dy = 0.004 * i
      lock(
        g,
        [
          [s * 0.001, -0.069 + dy, 0.119, 0.008],
          [s * 0.024, -0.071 + dy, 0.126 - dy * 0.4, 0.01],
          [s * 0.046, -0.078 + dy, 0.111, 0.012],
          [s * (0.057 + 0.004 * i), -0.097 + dy, 0.109 - dy, 0],
        ],
        s * 0.58,
        i === 3 ? 0x332d31 : roots,
      )
    }
  }
  g.oval([0, -0.124, 0.031], [0.076, 0.032, 0.079], roots, 20)
  g.oval([0, -0.109, 0.113], [0.017, 0.014, 0.009], charcoal, 10)
}

export function denielFace(g: Geometry, lids: Geometry) {
  face.sculpt(g)
  for (const s of [-1, 1]) {
    const line = (path: XYZ[], tint: number, depth = 0.003) =>
      face.stroke(
        g,
        path.map(([x, y, r]) => [s * x, y, r]),
        tint,
        depth,
      )
    g.oval([s * 0.108, -0.032, -0.01], [0.018, 0.036, 0.02], denielSkin, 12)
    g.oval([s * 0.119, -0.028, -0.002], [0.008, 0.024, 0.016], crease, 10)
    sternEye(lids, face, s, 0.047, 0.063, 0.0093, 0x74442a)
    line(
      [
        [0.009, 0.014, 0.003],
        [0.027, 0.019, 0.007],
        [0.06, 0.034, 0.008],
        [0.075, 0.032, 0.006],
        [0.09, 0.022, 0.0004],
      ],
      roots,
      0.006,
    )
    line(
      [
        [0.012, 0.005, 0.001],
        [0.039, 0.011, 0.0016],
        [0.065, 0.017, 0.002],
        [0.081, 0.012, 0.0002],
      ],
      crease,
    )
    line(
      [
        [0.023, -0.015, 0.0002],
        [0.046, -0.018, 0.0016],
        [0.069, -0.014, 0.001],
        [0.085, -0.008, 0.0001],
      ],
      crease,
    )
    line(
      [
        [0.059, -0.027, 0.0003],
        [0.083, -0.019, 0.001],
        [0.098, -0.017, 0.0001],
      ],
      0xb57857,
    )
    line(
      [
        [0.079, -0.001, 0.0002],
        [0.092, 0.003, 0.001],
        [0.101, 0.002, 0.0002],
      ],
      crease,
    )
    line(
      [
        [0.033, -0.05, 0.0003],
        [0.046, -0.056, 0.001],
        [0.059, -0.073, 0.0006],
      ],
      crease,
    )
    line(
      [
        [0.006, 0.02, 0.0001],
        [0.009, 0.036, 0.001],
        [0.018, 0.049, 0.0003],
      ],
      crease,
    )
    g.oval([0.016 * s, -0.048, 0.113], [0.013, 0.009, 0.011], 0xc88058, 12)
    g.oval([0.016 * s, -0.052, 0.122], [0.007, 0.003, 0.004], 0x723d2e, 8)
  }
  face.stroke(
    g,
    [
      [-0.048, 0.065, 0.0002],
      [-0.027, 0.063, 0.001],
      [0, 0.065, 0.0007],
      [0.023, 0.063, 0.001],
      [0.045, 0.066, 0.0002],
    ],
    0xc6865d,
    0.003,
  )
  // A nick through one eyebrow and two old cheek scars.
  seam(
    g,
    [
      [-0.069, 0.042, 0.103],
      [-0.06, 0.022, 0.11],
      [-0.056, 0.015, 0.11],
    ],
    0.0023,
    0xe7aa82,
  )
  for (const offset of [0, 0.008])
    face.stroke(
      g,
      [
        [-0.087 + offset, -0.012, 0.0002],
        [-0.077 + offset, -0.028, 0.0013],
        [-0.066 + offset, -0.047, 0.0002],
      ],
      0xf2b58a,
      0.004,
    )
  g.loft(
    [
      [-0.061, 0.006, 0.006, 0, 0.117],
      [-0.051, 0.019, 0.018, 0, 0.117],
      [-0.04, 0.018, 0.022, 0, 0.116],
      [-0.023, 0.012, 0.015, 0, 0.109],
      [0.011, 0.011, 0.007, 0, 0.105],
      [0.02, 0.013, 0.005, 0, 0.105],
    ],
    denielSkin,
    12,
  )
  face.stroke(
    g,
    [
      [-0.039, -0.086, 0.0003],
      [-0.019, -0.081, 0.0025],
      [0, -0.082, 0.0027],
      [0.019, -0.081, 0.0025],
      [0.039, -0.086, 0.0003],
    ],
    0x612f2a,
    0.005,
  )
  face.stroke(
    g,
    [
      [-0.027, -0.088, 0.0003],
      [0, -0.091, 0.003],
      [0.027, -0.088, 0.0003],
    ],
    0xb26753,
    0.004,
  )
  beard(g)
  twoBlock(g)
}
