import { Constants } from "@babylonjs/core/Engines/constants.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import type { Scene } from "@babylonjs/core/scene.js"
import type { Position } from "../../../../../shared/actions.js"
import type { Batch } from "./litter.js"

// A 32 m square contains the entire grass batch, including the overlap
// between movement steps. Align texels to the world so shadows stay put.
const resolution = 64
const span = 32
const scale = resolution / span

export function stampRoots(pixels: Uint8ClampedArray, matrices: number[], x: number, z: number) {
  for (let i = 0; i < matrices.length; i += 16) {
    const u = (matrices[i + 12] - x) * scale + resolution / 2 - 0.5
    const v = (matrices[i + 14] - z) * scale + resolution / 2 - 0.5
    const col = Math.floor(u), row = Math.floor(v)
    if (col < 0 || row < 0 || col >= resolution - 1 || row >= resolution - 1) continue
    const k = row * resolution + col
    const dx = u - col, dz = v - row
    // The upright axis contains blade height. A clipped lawn admits more
    // light than a stand of wild grass. Overlapping roots share the shade.
    const weight = 138 * matrices[i + 5]
    pixels[k] += weight * (1 - dx) * (1 - dz)
    pixels[k + 1] += weight * dx * (1 - dz)
    pixels[k + resolution] += weight * (1 - dx) * dz
    pixels[k + resolution + 1] += weight * dx * dz
  }
}

export function grassShade(scene: Scene, range: number) {
  const pixels = new Uint8ClampedArray(resolution ** 2)
  const data = new Uint8Array(pixels.buffer)
  const create = scene.getEngine().version === 1 ? RawTexture.CreateLuminanceTexture : RawTexture.CreateRTexture
  const texture = create(data, resolution, resolution, scene, false, false,
    Constants.TEXTURE_BILINEAR_SAMPLINGMODE, Constants.TEXTURETYPE_UNSIGNED_BYTE)
  texture.name = "grass root shade"
  const area = Vector3.Zero()
  // Use the surveyed roots, before per-tuft distance culling. The shade
  // stays stable as short blades drop out and fades continuously in GLSL.
  function update(tiles: ReadonlyMap<number, { grass: Batch }>, focus: Position, changed: boolean) {
    if (!changed && Math.abs(focus.x - area.x) < 2 && Math.abs(focus.z - area.y) < 2) return
    area.set(Math.round(focus.x), Math.round(focus.z), 0)
    pixels.fill(0)
    for (const { grass } of tiles.values()) {
      if (!grass.matrices.length) continue
      stampRoots(pixels, grass.matrices, area.x, area.y)
      area.z = range
    }
    if (area.z) texture.update(data)
  }
  return { area, texture, update }
}

export const rootShade = `
uniform sampler2D grassShadeMap;
uniform vec3 grassArea;
vec3 shadeRoots(vec3 paint, vec3 p) {
  float d=distance(p,hero);
  if(d>=grassArea.z) return paint;
  float roots=texture2D(grassShadeMap,(p.xz-grassArea.xy)/${span}.+.5).r;
  float shade=smoothstep(.15,.92,roots)*(1.-smoothstep(.37,.91,d/grassArea.z));
  return paint*mix(vec3(1.),vec3(.56,.68,.64),shade);
}
`
