import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { TreeGeometry } from "./branches.js"
import { pixelSampling, tilePixels } from "../../../rendering/pixels.js"
import { common, shader, vertex } from "../../../rendering/shaders.js"
import type { TreeSite } from "./species.js"
import type { XYZ } from "../../../rendering/geometry.js"

// Three slices along each local axis retain depth when seen from the side,
// downhill or from above. Bake once from the branch meshes, never per grove.
const pixelsWide = tilePixels,
  pixelsHigh = 192,
  padding = 4
const width = 2048,
  columns = width / pixelsWide

type Slice = { corners: XYZ[]; u: number; v: number }
const axes = [
  [2, 1, 0],
  [0, 1, 2],
  [0, 2, 1],
] as const

export function atlasLayout(models: number, software: boolean, needPowerOfTwo = false) {
  const layers = software ? 1 : 3
  const slices = axes.length * layers * models
  // Reserve the entire last row, even when it only contains one overhead view.
  const requiredHeight = Math.ceil(slices / columns) * pixelsHigh
  const height = needPowerOfTwo ? 2 ** Math.ceil(Math.log2(requiredHeight)) : requiredHeight
  return {
    width,
    height,
    layers,
    slices,
    trianglesPerTree: axes.length * layers * 2,
    capacity: columns * Math.floor(height / pixelsHigh),
    requiredHeight,
  }
}

function project(shape: TreeGeometry, type: number, pixels: Uint8Array, layers: number) {
  const height = pixels.length / (width * 4)
  const p = shape.positions,
    colors = shape.colors,
    indices = shape.indices
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < p.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3], p[i])
    hi[i % 3] = Math.max(hi[i % 3], p[i])
  }
  const size = hi.map((n, i) => n - lo[i])
  const slices: Slice[] = []
  const u = new Float32Array(p.length / 3),
    v = new Float32Array(p.length / 3)
  for (const [horizontal, vertical, depth] of axes) {
    const offsets: number[] = []
    for (let layer = 0; layer < layers; layer++) {
      const cell = type * layers * axes.length + slices.length
      const x = (cell % columns) * pixelsWide,
        y = Math.floor(cell / columns) * pixelsHigh
      offsets.push(y * width + x)
      const corners: XYZ[] = []
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const point: XYZ = [0, 0, 0]
        point[horizontal] =
          lo[horizontal] + (size[horizontal] * (a * pixelsWide - padding)) / (pixelsWide - padding * 2)
        point[vertical] =
          lo[vertical] + (size[vertical] * (b * pixelsHigh - padding)) / (pixelsHigh - padding * 2)
        point[depth] = lo[depth] + (size[depth] * (layer + 0.5)) / layers
        corners.push(point)
      }
      slices.push({ corners, u: x / width, v: y / height })
    }
    for (let i = 0; i < u.length; i++) {
      u[i] =
        padding + ((p[i * 3 + horizontal] - lo[horizontal]) / size[horizontal]) * (pixelsWide - padding * 2)
      v[i] = padding + ((p[i * 3 + vertical] - lo[vertical]) / size[vertical]) * (pixelsHigh - padding * 2)
    }
    // Rasterise each face into the slice containing its centre. Empty pixels
    // stay transparent, including all the space between limbs and leaf tips.
    for (let k = 0; k < indices.length; k += 3) {
      const a = indices[k],
        b = indices[k + 1],
        c = indices[k + 2]
      const centre = (p[a * 3 + depth] + p[b * 3 + depth] + p[c * 3 + depth]) / 3
      const layer = Math.min(layers - 1, Math.floor((layers * (centre - lo[depth])) / size[depth]))
      const dx = u[b] - u[a],
        dy = v[b] - v[a],
        ex = u[c] - u[a],
        ey = v[c] - v[a]
      const det = dx * ey - dy * ex
      if (Math.abs(det) < 0.005) continue
      const left = Math.ceil(Math.min(u[a], u[b], u[c])),
        right = Math.floor(Math.max(u[a], u[b], u[c]))
      const bottom = Math.ceil(Math.min(v[a], v[b], v[c])),
        top = Math.floor(Math.max(v[a], v[b], v[c]))
      const color = a * 4
      for (let y = bottom; y <= top; y++) {
        for (let x = left; x <= right; x++) {
          const s = ((x - u[a]) * ey - (y - v[a]) * ex) / det
          const t = ((y - v[a]) * dx - (x - u[a]) * dy) / det
          if (s < 0 || t < 0 || s + t > 1) continue
          const i = (offsets[layer] + y * width + x) * 4
          pixels[i] = colors[color] * 255
          pixels[i + 1] = colors[color + 1] * 255
          pixels[i + 2] = colors[color + 2] * 255
          pixels[i + 3] = 255
        }
      }
    }
  }
  return slices
}

const forestVertex =
  common +
  vertex +
  `
attribute vec2 uv;
varying vec2 coord;
void main() {
  coord=uv;
  vPosition=position;
  vNormal=normal;
  gl_Position=viewProjection*vec4(position,1.);
}
`
const forestFragment =
  common +
  `
uniform sampler2D woodlandMap;
varying vec2 coord;
varying vec3 vPosition;
varying vec3 vNormal;
void main() {
  vec4 sampleColor=texture2D(woodlandMap,coord);
  float d=length(cameraPosition-vPosition);
  float facing=abs(dot(vNormal,normalize(cameraPosition-vPosition)));
  float angle=1.-smoothstep(.13,.63,facing);
  if(sampleColor.a < mix(.46,.22,smoothstep(90.,840.,d))+.69*angle)discard;
  vec3 canopy=sampleColor.rgb/sampleColor.a;
  gl_FragColor=vec4(mist(canopy*vec3(1.03,1.,.877),vPosition),1.);
}
`

export function distantForest(scene: Scene, shapes: TreeGeometry[], software: boolean) {
  const { layers, height } = atlasLayout(shapes.length, software, scene.getEngine().needPOTTextures)
  const pixels = new Uint8Array(width * height * 4)
  const views = shapes.map((shape, i) => project(shape, i, pixels, layers))
  const texture = RawTexture.CreateRGBATexture(pixels, width, height, scene, true, false, pixelSampling)
  const material = shader(scene, "distant trees", forestVertex, forestFragment, ["uv"])
  material.setTexture("woodlandMap", texture)
  return (sites: Pick<TreeSite, "x" | "y" | "z" | "type" | "width" | "scale" | "rotation">[]) => {
    const g = new TreeGeometry()
    for (const site of sites) {
      const { rotation, width: spread, scale, x, y, z } = site
      const c = Math.cos(rotation),
        s = Math.sin(rotation)
      const normals: XYZ[] = [
        [c, 0, -s],
        [s, 0, c],
        [0, 1, 0],
      ]
      for (const [j, { corners, u, v }] of views[site.type].entries()) {
        const start = g.positions.length / 3
        for (const [k, [dx, dy, dz]] of corners.entries()) {
          g.point(
            x + (dx * c + dz * s) * spread,
            y + dy * scale,
            z + (dz * c - dx * s) * spread,
            0xffffff,
            ...normals[Math.floor(j / layers)],
            0,
            u + (k === 1 || k === 2 ? pixelsWide / width : 0),
            v + (k >= 2 ? pixelsHigh / height : 0),
          )
        }
        g.quad(start, start + 1, start + 2, start + 3)
      }
    }
    const distant = g.mesh("woodland", material)
    distant.freezeWorldMatrix()
    return distant
  }
}
