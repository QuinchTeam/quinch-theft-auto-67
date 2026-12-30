import { Constants } from "@babylonjs/core/Engines/constants.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { randomSequence } from "../../../../shared/random.js"
import { pixelSampling } from "../../rendering/pixels.js"

// One turn of cloud banks at about three screen pixels per texel.
// Both axes wrap so the high layers can also be projected overhead.
export const cloudWidth = 2048
export const cloudHeight = 256

// The sky and its reflection share one mip chain, whichever is built first.
const layers = new WeakMap<Scene, RawTexture>()
export function cloudTexture(scene: Scene) {
  let texture = layers.get(scene)
  if (!texture?.getInternalTexture()) {
    texture = RawTexture.CreateRGBATexture(cloudPixels(), cloudWidth, cloudHeight, scene, true, false, pixelSampling)
    texture.name = "cloud layers"
    texture.wrapU = texture.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE
    layers.set(scene, texture)
  }
  return texture
}

export function cloudPixels() {
  const random = randomSequence(0x67c10d)
  const rgba = new Uint8Array(cloudWidth * cloudHeight * 4)
  // R is cumulus coverage, G is light on the individual lobes. B and A
  // hold independent veils of cirrus and the smaller cirrocumulus scales.
  function dab(channel: 0 | 2 | 3, x: number, y: number, rx: number, ry: number, light: number, curl = 0) {
    for (let i = Math.ceil(x - rx); i <= x + rx; i++) {
      const u = (i - x) / rx
      const wave = channel === 2 ? Math.sin(i * 0.029 + curl) * 9 + Math.sin(i * 0.064 + curl) * 2 : 0
      const mid = y + wave + curl * u * (1 - 0.55 * u) + (random() - 0.5) * 0.95
      const extent = ry * Math.sqrt(Math.max(0, 1 - u * u))
      for (let j = Math.ceil(mid - extent); j <= mid + extent; j++) {
        const v = (j - mid) / ry
        const k = 4 * ((j & (cloudHeight - 1)) * cloudWidth + (i & (cloudWidth - 1)))
        const grain = (random() - 0.5) * 0.09
        if (channel === 0) {
          const tone = light + 0.33 * v - 0.13 * u + grain
          rgba[k] = 255
          rgba[k + 1] = Math.round(Math.max(0, Math.min(1, tone)) * 255)
        } else {
          const strength = light * (1 - u * u - v * v) + grain
          rgba[k + channel] = Math.max(rgba[k + channel], Math.round(strength * 255))
        }
      }
    }
  }

  // Stack rounded, sunlit towers above a common flat base. Paint smaller
  // lobes over the large ones, then trail off into broken horizontal wisps.
  for (let group = 0; group < 20; group++) {
    const x = (group * cloudWidth) / 20 + random() * 65
    const base = 28 + random() * 60 + (group % 3 === 1 ? 55 : 0)
    const span = 45 + random() * 79
    const height = span * (0.29 + random() * 0.49)
    const peak = (random() - 0.5) * 0.7
    const shelf = (u: number) => base + 3 * Math.sin(4.1 * u + x) + 1.2 * Math.cos(9 * u)
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 14; i++) {
        const u = (i + random()) / 7 - 1
        const rise = (1 - Math.abs(u - peak) * 0.92) * (1 - row * 0.33)
        const top = height * Math.max(0.09, rise) * (0.57 + random() * 0.43)
        const width = (0.065 + random() * 0.17) * span * (1 - 0.56 * u * u)
        dab(0, x + span * u, shelf(u) + top * 0.42, width, top * 0.61, 0.42 + rise * 0.29)
      }
    }
    for (let i = 0; i < 23; i++) {
      const u = (random() - 0.5) * 2.74
      const width = (0.05 + random() * 0.26) * span * (1 - 0.35 * Math.abs(u))
      const y = shelf(u) + (random() - 0.57) * (6 + 8 * Math.abs(u))
      dab(0, x + span * u, y, width, 0.72 + width * 0.14, 0.23 + random() * 0.28)
    }
  }

  for (let group = 0; group < 28; group++) {
    const x = random() * cloudWidth
    const y = random() * cloudHeight
    const curl = (random() - 0.4) * 28
    for (let i = 0; i < 14; i++) {
      const width = 28 + random() * 96
      dab(2, x + random() * 65, y + random() * 18, width, 1 + random() * 4, 0.28 + random() * 0.5, curl)
    }
  }
  for (let group = 0; group < 22; group++) {
    const x = random() * cloudWidth
    const y = random() * cloudHeight
    for (let i = 0; i < 125; i++) {
      const u = random() * 2 - 1
      const v = random() * 2 - 1
      const scale = 1 - u * u - v * v
      if (scale > 0)
        dab(3, x + 84 * u, y + 44 * v - 26 * u, 2 + 8 * scale, 1.2 + random() * 4, 0.3 + 0.65 * scale)
    }
  }
  return rgba
}
