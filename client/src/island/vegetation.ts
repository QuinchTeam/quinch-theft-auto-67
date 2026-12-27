import type { Scene } from "@babylonjs/core/scene.js"
import { fieldEdge, MILL, trailDistance } from "../../../shared/geography.js"
import { villageClearance } from "../../../shared/village.js"
import { bank, elevation, inland, randomSequence, smooth, siteClearance } from "../../../shared/terrain.js"
import { Geometry, TAU } from "./geometry.js"
import { common, shader, surface, vertex } from "./material.js"

const grassVertex =
  common +
  vertex +
  `
uniform vec3 hero;
uniform float range;
void main() {
  vec3 p = position;
  float t = color.a;
  float wind = .48 + .4 * sin(p.x * .66 + p.z * .35 - time * 2.35)
    + .25 * sin(p.x * 1.24 - p.z * 1.8 - time * 3.3);
  p.x += t * t * wind * .19;
  p.z += t * t * .07 * sin(p.z * 2.75 - time * 2.);
  vec2 foot = p.xz - hero.xz;
  float crush = 1. - smoothstep(.12,.7,length(foot));
  p.xz += foot * t * crush;
  // Keep petals out of the lens when looking up from the foot of a landmark.
  float close = 1. - smoothstep(.45,1.3,distance(cameraPosition,p));
  p.y -= t * (.26 * crush + .085 * wind * wind + 1.45 * (close + smoothstep(.6 * range,range,distance(hero,p))));
  vColor = color;
  vNormal = normal;
  vPosition = p;
  gl_Position = viewProjection * vec4(p,1.);
}
`

const grassFragment =
  common +
  surface +
  `
void main() {
  float t = vColor.a;
  float light = (0.76 + 0.21 * t) * groundShade(vPosition);
  vec3 col = sunlight(vColor.rgb, light);
  col *= mix(vec3(.46,.65,.76), vec3(1.18,1.15,.94), t);
  col *= contact(vPosition);
  col += firelight(vPosition) * .54;
  gl_FragColor = vec4(mist(col, vPosition), 1.);
}
`

function flower(g: Geometry, x: number, y: number, z: number, height: number, tint: number) {
  const s = height * 0.18
  const i = g.point(x - 0.012, y, z, 0x58923b)
  g.point(x + 0.012, y, z, 0x58923b)
  g.point(x, y + height, z, 0x9ebb38, 0, 1, 0, 1)
  g.indices.push(i, i + 1, i + 2)
  for (let k = 0; k < 5; k++) {
    const a = (TAU * k) / 5
    const dx = Math.cos(a) * s,
      dz = Math.sin(a) * s
    const j = g.point(x, y + height, z, 0xffb427, 0, 1, 0, 1)
    g.point(x + dx + dz * 0.45, y + height + s * 0.46, z + dz - dx * 0.45, tint, 0, 1, 0, 1)
    g.point(x + dx - dz * 0.45, y + height + s * 0.46, z + dz + dx * 0.45, tint, 0, 1, 0, 1)
    g.indices.push(j, j + 1, j + 2)
  }
}

export function createMeadow(scene: Scene, range: number) {
  const material = shader(scene, "meadow breeze", grassVertex, grassFragment)
  material.setFloat("range", range)
  const size = 12
  function generate(x: number, z: number) {
    const random = randomSequence(192 + (x + 132) * 537 + (z + 132) * 103)
    const g = new Geometry()
    for (let i = 0; i < (range < 24 ? 285 : 410); i++) {
      const px = x + size * (random() - 0.5),
        pz = z + size * (random() - 0.5)
      const shore = inland(px, pz)
      const field = fieldEdge(px, pz) < 0
      const cover =
        smooth(9, 14, shore) *
        smooth(1.75, 3.75, Math.hypot(px, pz)) *
        smooth(0.35, 2.8, bank(px, pz)) *
        (field ? smooth(5, 9, Math.hypot(px - MILL.x, pz - MILL.z)) : smooth(0, 1.7, siteClearance(px, pz))) *
        smooth(0.2, 1.3, trailDistance(px, pz)) *
        smooth(0.22, 1, villageClearance(px, pz))
      if (cover < 0.01) continue
      const y = elevation(px, pz, shore)
      if (y > 116) continue
      const patch = Math.sin(px * 0.53 + Math.sin(pz)) + Math.sin(pz * 0.87 + px * 0.33)
      const h = field ? cover * (0.8 + 0.28 * random()) : cover * (0.27 + random() * 0.27 + patch * 0.063)
      const tint = field
        ? random() > 0.5
          ? 0xe7af32
          : 0xffd95b
        : y > 60
          ? 0x4d886a
          : patch + random() > 1
            ? 0xabc938
            : random() > 0.34
              ? 0x83b836
              : 0x5b9f43
      for (let blade = 0; blade < 5; blade++) {
        const a = random() * TAU
        const dx = Math.cos(a),
          dz = Math.sin(a)
        const bx = px + dx * 0.13,
          bz = pz + dz * 0.13
        const width = 0.027 + random() * 0.045,
          top = h * (0.65 + random() * 0.56)
        const lean = 0.085 + random() * 0.18
        const j = g.point(bx - dz * width, y - 0.085, bz + dx * width, tint)
        g.point(bx + dz * width, y - 0.085, bz - dx * width, tint)
        g.point(
          bx + dz * width * 0.5 + dx * lean * 0.32,
          y + top * 0.58,
          bz - dx * width * 0.5 + dz * lean * 0.32,
          tint,
          0,
          1,
          0,
          0.54,
        )
        g.point(
          bx - dz * width * 0.5 + dx * lean * 0.32,
          y + top * 0.58,
          bz + dx * width * 0.5 + dz * lean * 0.32,
          tint,
          0,
          1,
          0,
          0.54,
        )
        g.point(bx + dx * lean, y + top, bz + dz * lean, tint, 0, 1, 0, 1)
        g.quad(j, j + 1, j + 2, j + 3)
        g.indices.push(j + 3, j + 2, j + 4)
      }
      if (!field && random() < (patch > 1.1 ? 0.32 : 0.036)) {
        const tint = patch > 1.3 ? 0xfff9d4 : patch < -0.5 ? 0xd3baff : 0xffc32f
        flower(g, px, y, pz, h + 0.13, tint)
      }
    }
    if (!g.positions.length) return null
    const mesh = g.mesh("wild grass", material)
    mesh.freezeWorldMatrix()
    return mesh
  }
  // Stream only the meadow around the local traveler. Seeds keep every return visit identical.
  const tiles = new Map<number, ReturnType<typeof generate>>()
  const reach = Math.ceil(range / size) + 1
  const pending: { key: number; x: number; z: number; distance: number }[] = []
  let previous = ""
  function update(x: number, z: number) {
    const col = Math.floor(x / size),
      row = Math.floor(z / size)
    const current = col + "," + row
    const first = !previous
    if (previous !== current) {
      previous = current
      pending.length = 0
      const visible = new Set<number>()
      for (let i = -reach; i <= reach; i++)
        for (let j = -reach; j <= reach; j++) {
          const distance = Math.hypot(i, j) * size
          if (distance > range + size * Math.SQRT2) continue
          const key = (col + i) * 512 + (row + j)
          visible.add(key)
          if (!tiles.has(key))
            pending.push({ key, x: (col + i + 0.5) * size, z: (row + j + 0.5) * size, distance })
        }
      for (const [key, tile] of tiles)
        if (!visible.has(key)) {
          tile?.dispose()
          tiles.delete(key)
        }
      pending.sort((a, b) => b.distance - a.distance)
    }
    // Build the first view immediately. Later strips arrive one patch per frame
    // while still outside the visible grass, keeping the cost of a crossing bounded.
    while (pending.length) {
      const patch = pending.pop()!
      tiles.set(patch.key, generate(patch.x, patch.z))
      if (!first) break
    }
  }
  return { material, update }
}
