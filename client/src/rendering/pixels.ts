import { Constants } from "@babylonjs/core/Engines/constants.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { randomSequence } from "../../../shared/random.js"

// Repeat surface detail every four metres. Atlas views and UI artwork have
// their own dimensions and do not represent a four-metre patch of material.
export const tilePixels = 128
export const pixelsPerMetre = tilePixels / 4
export const pixelSampling = Constants.TEXTURE_NEAREST_NEAREST_MIPLINEAR

// District paint follows surveyed bounds, so many atlases have irregular
// dimensions. WebGL 1 samples them as black with a mipmapped min filter.
export function atlasTexture(scene: Scene, pixels: Uint8Array, width: number, height: number) {
  const powerOfTwo = (width & (width - 1)) === 0 && (height & (height - 1)) === 0
  const mips = !scene.getEngine().needPOTTextures || powerOfTwo
  const sampling = mips ? Constants.TEXTURE_TRILINEAR_SAMPLINGMODE : Constants.TEXTURE_BILINEAR_SAMPLINGMODE
  const texture = RawTexture.CreateRGBATexture(pixels, width, height, scene, mips, false, sampling)
  texture.wrapU = texture.wrapV = Constants.TEXTURE_CLAMP_ADDRESSMODE
  return texture
}

export function surfaceTile(scene: Scene, name: string, rgba: Uint8Array) {
  if (rgba.length !== tilePixels * tilePixels * 4) {
    throw new Error(`${name} needs a ${tilePixels} × ${tilePixels} RGBA tile`)
  }
  const texture = RawTexture.CreateRGBATexture(
    rgba,
    tilePixels,
    tilePixels,
    scene,
    true,
    false,
    pixelSampling,
  )
  texture.name = name
  texture.wrapU = texture.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE
  return texture
}

// Grain, clusters of flecks and broad patches. Each octave wraps exactly
// and belongs to the model, so the pattern stays put when a branch moves.
export function grainPixels() {
  const random = randomSequence(0x67ba1e7e)
  const data = new Uint8Array(tilePixels * tilePixels * 4)
  for (const [channel, step] of [1, 2, 4, 8].entries()) {
    for (let y = 0; y < tilePixels; y += step) {
      for (let x = 0; x < tilePixels; x += step) {
        const value = Math.floor(random() * 256)
        for (let v = y; v < y + step; v++)
          for (let u = x; u < x + step; u++) data[4 * (v * tilePixels + u) + channel] = value
      }
    }
  }
  // Lay down short, tapered strokes in the two fine channels. Keep the
  // coarse washes independent, so surfaces still vary when the marks recede.
  // Each row is a span of the brush, with the last bristle split at the tip.
  const tips = [
    [[0, 2], [1, 5], [3, 7], [5, 6], [7, 7]],
    [[0, 3], [1, 6], [3, 8]],
    [[1, 2], [0, 4], [2, 4], [4, 5]],
    [[0, 1], [1, 3], [3, 5], [5, 5]],
  ]
  const dab = randomSequence(0x74b257)
  for (const [channel, step] of [1, 2].entries()) {
    const size = tilePixels / step
    for (let i = 0; i < size * size / 12; i++) {
      const x = Math.floor(dab() * size), y = Math.floor(dab() * size)
      const tip = tips[Math.floor(dab() * tips.length)]
      const sideways = dab() < .29
      const tilt = dab() < .35 ? -1 : 1
      const tone = Math.floor(dab() * 256)
      for (let row = 0; row < tip.length; row++) {
        const [start, end] = tip[row]
        for (let col = start; col <= end; col++) {
          const u = ((x + (sideways ? row : col)) & (size - 1)) * step
          const v = ((y + tilt * (sideways ? col : row)) & (size - 1)) * step
          const offset = 4 * (u + v * tilePixels) + channel
          const value = Math.round(.22 * data[offset] + .78 * tone)
          for (let j = 0; j < step; j++)
            for (let k = 0; k < step; k++) data[offset + 4 * (k + j * tilePixels)] = value
        }
      }
    }
  }
  return data
}

// Upload the original tree paint just once per scene. All landscape materials
// use the same texels, including software and distant meshes.
const grain = new WeakMap<Scene, RawTexture>()
export function pixelGrain(scene: Scene) {
  let texture = grain.get(scene)
  if (!texture?.getInternalTexture()) {
    texture = surfaceTile(scene, "tree pixels", grainPixels())
    grain.set(scene, texture)
  }
  return texture
}

// Interpolate relative to a nearby tile corner. Otherwise steep, metre-sized
// details far from the map origin lose precision and flicker between faces.
// Moving by whole tiles leaves the projected texels anchored to the world.
const tileMetres = tilePixels / pixelsPerMetre
export const pixelOrigin = `(floor(cameraPosition/${tileMetres}.)*${tileMetres}.)`

export const pixelProjection = `
// Project onto the largest face of the resting triangle. Move the samples
// for its veins, grain and light to the same texel centre. A screen-space
// grid would slide across a trunk when the player walks past it.
vec2 surfacePlane(vec3 rest) {
  vec3 face=abs(cross(dFdx(rest),dFdy(rest)));
  return (face.y>max(face.x,face.z) ? rest.xz : face.x>face.z ? rest.zy : rest.xy)*${pixelsPerMetre}.;
}
vec2 pixelOffset(vec2 plane) {
  vec2 dx=dFdx(plane),dy=dFdy(plane);
  vec2 d=floor(plane)+.5-plane;
  float det=dx.x*dy.y-dy.x*dx.y;
  if(abs(det)<.000001) return vec2(0.);
  return vec2(d.x*dy.y-d.y*dy.x,d.y*dx.x-d.x*dx.y)/det;
}
`
