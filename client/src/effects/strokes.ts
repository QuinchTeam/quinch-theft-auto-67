import { Geometry, TAU, type XYZ } from "../rendering/geometry.js"

type Stop = [offset: number, color: number, alpha: number]

// The dark lip separates the white cutting edge from bright sky. Keep the
// second highlight narrow enough to read as a separate strand at close zoom.
function paint(rim: number, body: number, light: number, core = 0xf4ffff) {
  const blade: Stop[] = [
    [-0.15, body, 0.015],
    [-0.06, rim, 0.54],
    [-0.04, rim, 0.91],
    [0.01, light, 1],
    [0.065, core, 1],
    [0.19, core, 1],
    [0.24, light, 1],
    [0.5, body, 0.95],
    [0.54, rim, 0.74],
    [0.63, body, 0.8],
    [0.7, light, 0.81],
    [0.75, body, 0.42],
    [1, rim, 0.02],
  ]
  const thread: Stop[] = [
    [0, rim, 0.48],
    [0.18, body, 0.91],
    [0.38, core, 1],
    [0.64, light, 0.96],
    [1, body, 0.03],
  ]
  return { rim, body, light, core, blade, thread }
}

export const surf = paint(0x1936b0, 0x087cff, 0x36f9ff)
export const tide = paint(0x026296, 0x00dbc5, 0x86ffdc)
export const flame = paint(0xa71548, 0xff3d19, 0xffac1f, 0xffffbf)
export const sun = paint(0xbb302e, 0xff7516, 0xffd531, 0xffffcf)
export const storm = paint(0x5215ba, 0x864dff, 0x3aeeff)
export type Paint = ReturnType<typeof paint>

// Add one row to a curved brush stroke. The caller controls the path and
// width in local space. Every band shares the same mesh and draw call.
export function stroke(
  g: Geometry,
  row: number,
  profile: Stop[],
  [x, y, z]: XYZ,
  [dx, dy, dz]: XYZ,
  opacity = 1,
) {
  const n = profile.length
  for (let j = 0; j < n; j++) {
    const [offset, tint, alpha] = profile[j]
    const k = g.point(x + dx * offset, y + dy * offset, z + dz * offset, tint, 0, 1, 0, -alpha * opacity)
    if (j && row) g.quad(k - n - 1, k - n, k, k - 1)
  }
}

// Small square embers belong to the same mesh as the brush stroke. Eight
// shared corners give each one a lit edge at any camera angle.
export function chips(g: Geometry, [x, y, z]: XYZ, size: number, ink: Paint, flip: number) {
  for (let i = 0; i < 3; i++) {
    const half = size * (i === 0 ? 0.5 : i === 1 ? 0.345 : 0.218)
    const cx = x + i * size * flip
    const cy = y + (i === 0 ? 0 : i === 1 ? 0.43 : 1.91) * size
    const cz = z - i * size
    const k = g.positions.length / 3
    for (const side of [-1, 1]) {
      const tint = side > 0 ? (i === 1 ? ink.core : ink.light) : ink.body
      const h = cy + half * side
      g.point(cx - half, h, cz - half, tint, 0, 1, 0, -0.94)
      g.point(cx - half, h, cz + half, tint, 0, 1, 0, -0.94)
      g.point(cx + half, h, cz + half, tint, 0, 1, 0, -0.94)
      g.point(cx + half, h, cz - half, tint, 0, 1, 0, -0.94)
    }
    for (let j = 0; j < 4; j++) {
      const n = (j + 1) % 4
      g.quad(k + j, k + n, k + n + 4, k + j + 4)
    }
    g.quad(k, k + 1, k + 2, k + 3)
    g.quad(k + 4, k + 5, k + 6, k + 7)
  }
}

// Four tapered points and a bright diamond. Crossed planes keep the glint
// visible as the camera orbits the weapon, including down the barrel.
export function glint(g: Geometry, [x, y, z]: XYZ, size: number, ink: Paint) {
  const w = size * 0.18
  for (const axis of [0, 1]) {
    const k = g.point(x, y, z, ink.core, 0, 1, 0, -1)
    for (const s of [1, -1]) {
      g.point(x, y + s * size, z, ink.light, 0, 1, 0, -0.52)
      g.point(x + (1 - axis) * s * w, y + s * w, z + axis * s * w, ink.core, 0, 1, 0, -1)
      g.point(x + (1 - axis) * s * size, y, z + axis * s * size, ink.body, 0, 1, 0, -0.45)
      g.point(x + (1 - axis) * s * w, y - s * w, z + axis * s * w, ink.core, 0, 1, 0, -1)
    }
    for (let i = 0; i < 8; i++) g.indices.push(k, k + 1 + i, k + 1 + ((i + 1) % 8))
  }
}

// Concentric broken crests open around the travel axis. Store their opacity,
// initial scale and drift in the normal slot for the shared expansion shader.
export function wave(ink: Paint, start: number, radius: number, drift: number, petals: number) {
  const g = new Geometry()
  const span = TAU / petals
  for (let i = 0; i < petals; i++) {
    for (let band = 0; band < 3; band++) {
      const outer = band === 1
      const length = outer ? 0.61 : band === 2 ? 0.87 : 0.96
      for (let j = 0; j <= 14; j++) {
        const t = j / 14
        const a = (i + t * length + band * 0.27) * span
        const x = Math.cos(a), y = Math.sin(a)
        const peak = Math.sin(Math.PI * t)
        const r = radius * (band === 2 ? 0.77 : (outer ? 1.07 : 0.96) - t * 0.14)
        const width = radius * peak * (outer ? 0.078 : band === 2 ? 0.13 : 0.25)
        const curl = (i % 2 ? 0.54 : 0.88) * t * t
        stroke(g, j, band ? ink.thread : ink.blade,
          [x * r, y * r, radius * (band === 2 ? -0.24 : -curl)],
          [-x * width, -y * width, -width * (band === 2 ? 0.13 : 0.9)])
      }
    }
    const a = (i + 0.38) * span
    glint(g, [Math.cos(a) * radius, Math.sin(a) * radius, -0.11 * radius], radius * 0.113, ink)
    chips(g, [Math.cos(a + 0.4) * radius, Math.sin(a + 0.4) * radius, -0.67 * radius],
      radius * 0.06, ink, i % 2 ? -1 : 1)
  }
  for (let i = 0; i < g.positions.length / 3; i++) {
    g.normals[i * 3] = -g.colors[i * 4 + 3]
    g.normals[i * 3 + 1] = 0.17
    g.normals[i * 3 + 2] = drift
    g.colors[i * 4 + 3] = Math.max(0.00001, start)
  }
  return g
}

// Work on the game's native pixel grid. Ordered coverage only breaks up
// translucent fringes. Opaque cores stay solid, even on narrow projectiles.
export const pixelLight = `precision highp float;
  varying vec4 vColor;
  void main() {
    vec2 cell = mod(floor(gl_FragCoord.xy), 2.);
    float dither = .5 * abs(cell.x - cell.y) + .25 * cell.y - .375;
    float alpha = clamp(vColor.a, 0., 1.);
    float coverage = floor(alpha * 5. + .5 + dither * (1. - alpha)) / 5.;
    vec3 color = floor(clamp(vColor.rgb * 1.1 - .035, 0., 1.) * 7. + .5) / 7.;
    gl_FragColor = vec4(color, coverage);
  }
`
