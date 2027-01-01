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
  function dab(channel: 0 | 2 | 3, x: number, y: number, rx: number, ry: number, light: number, curl = 0, front = false) {
    for (let i = Math.ceil(x - rx); i <= x + rx; i++) {
      const u = (i - x) / rx
      // Quantized scallops keep the silhouette hand-cut while the overlapping
      // strokes preserve each cloud as one readable brush mass.
      const scallop = Math.sin(i * (channel === 2 ? 0.029 : 0.083) + curl) * (channel === 2 ? 8 : 1.15)
        + Math.sin(i * 0.19 + curl * 0.7) * (channel === 2 ? 1.8 : 0.52)
      const mid = y + scallop + curl * u * (1 - 0.55 * u)
      const edge = Math.sqrt(Math.max(0, 1 - u * u))
      const extent = ry * edge + (edge > 0.24 ? Math.sin(Math.floor(i / 3) * 2.71 + curl) * .66 : 0)
      for (let j = Math.ceil(mid - extent); j <= mid + extent; j++) {
        const v = (j - mid) / ry
        const k = 4 * ((j & (cloudHeight - 1)) * cloudWidth + (i & (cloudWidth - 1)))
        if (channel === 0) {
          const grain = (random() - 0.5) * 0.069
          const tone = light + 0.32 * v - 0.09 * u + grain
          const value = Math.round(Math.max(0, Math.min(1, tone)) * 255)
          // A nearer roll can lay a cool edge across a sunlit tower.
          const previous = rgba[k + 1]
          rgba[k + 1] = front && rgba[k] ? Math.round(previous * .22 + value * .78) : Math.max(previous, value)
          rgba[k] = 255
        } else {
          const grain = (random() - 0.5) * 0.035
          const strength = light * (1 - u * u - v * v) + grain
          rgba[k + channel] = Math.max(rgba[k + channel], Math.round(strength * 255))
        }
      }
    }
  }

  // Paint twenty connected banks with rounded towers, broad shadow bellies
  // and a few smaller bright lobes grouped along the upper sunward edge.
  const banks = []
  for (let group = 0; group < 20; group++) {
    const x = (group * cloudWidth) / 20 + random() * 65
    const base = 28 + random() * 60 + (group % 3 === 1 ? 55 : 0)
    const span = 45 + random() * 79
    // Keep the tallest top clear of the vertical wrap seam while letting
    // taller banks still grow out of higher bases.
    const height = Math.min(span * (0.37 + random() * 0.51), cloudHeight - base - 18)
    const peak = (random() - 0.5) * 0.48
    const shelf = (u: number) => base + 2.2 * Math.sin(4.1 * u + x) + 0.9 * Math.cos(9 * u)
    banks.push({ x, span, height, peak, shelf })
    // A continuous, low belly binds the lobes into a single mass.
    for (let i = 0; i < 7; i++) {
      const u = (i / 6 - 0.5) * 1.65
      const width = span * (0.16 + random() * 0.055)
      dab(0, x + span * u, shelf(u), width, 5 + random() * 3, 0.30 + random() * 0.08)
    }
    // Large puffs establish the silhouette. Small puffs tuck into their lit rim.
    const puffs = 5 + Math.floor(random() * 3)
    for (let i = 0; i < puffs; i++) {
      const u = (i / (puffs - 1) - 0.5) * 1.46 + (random() - 0.5) * 0.13
      const prominence = Math.max(0.18, 1 - Math.abs(u - peak) * 0.92)
      const radius = span * (0.17 + random() * 0.055) * (0.84 + prominence * 0.25)
      const rise = height * prominence * (0.65 + random() * 0.35)
      // Texture V increases upward on the dome. Keep the belly at the
      // shelf and build the towers away from the horizon.
      const py = shelf(u) + rise * 0.43
      dab(0, x + span * u, py, radius, rise * 0.52, 0.44 + prominence * 0.17)
      if (prominence > 0.53 && random() > 0.18) {
        const small = radius * (0.48 + random() * 0.17)
        dab(0, x + span * u + small * 0.48, py + rise * 0.33, small, rise * 0.31, 0.699 + random() * 0.11)
      }
    }
    // Ribbons in the shadow break up the bases of the bigger lobes.
    for (let i = 0; i < 18; i++) {
      const u = random() * 2.25 - 1.125
      const width = span * (.042 + .21 * random())
      dab(0, x + span * u, shelf(u) - 3 + (random() - .5) * 15, width,
        .51 + width * .097, .19 + random() * .27, (random() - .5) * 1.8)
    }
    // Brush-like stratus tails taper from each side of the same bank.
    for (const side of [-1, 1]) {
      const length = span * (0.65 + random() * 0.55)
      const strokes = 5 + Math.floor(random() * 3)
      for (let i = 0; i < strokes; i++) {
        const t = i / (strokes - 1)
        const taper = 1 - t * 0.76
        const u = side * (0.49 + t * 0.8)
        dab(0, x + span * u, shelf(Math.max(-1, Math.min(1, u))) + 1.5 + t * 1.6,
          length / strokes * taper, 1.2 + taper * 1.2, 0.27 + taper * 0.13, side * 1.2)
      }
    }
  }

  for (let group = 0; group < 18; group++) {
    const x = random() * cloudWidth
    const y = random() * cloudHeight
    const curl = (random() - 0.4) * 28
    const strokes = 6 + Math.floor(random() * 4)
    for (let i = 0; i < strokes; i++) {
      const t = i / (strokes - 1)
      const width = (36 + random() * 92) * (1 - 0.48 * Math.abs(t - 0.42))
      dab(2, x + t * 72 + random() * 8, y + t * 7, width, 1.2 + random() * 2.8, 0.34 + random() * 0.42, curl)
    }
  }
  for (let group = 0; group < 23; group++) {
    const x = random() * cloudWidth
    const y = random() * cloudHeight
    const pearls = 17 + Math.floor(random() * 8)
    for (let i = 0; i < pearls; i++) {
      const u = (i / (pearls - 1) - 0.5) * 1.55
      const v = Math.sin(i * 0.83 + group) * 0.4 + random() * .53
      const scale = 0.6 + random() * 0.4
      const radius = 2 + 6 * scale
      dab(3, x + 87 * u, y + 29 * v - 18 * u, radius, 1.5 + random() * 2.6, 0.39 + 0.39 * scale)
    }
  }
  // Run a shorter row of scallops across the front of each bank. A ragged
  // shoulder, a quiet side and a few detached wisps break the dome shapes.
  // Lay these in last so changing the highlights leaves the sky layout fixed.
  for (const { x, span, height, peak, shelf } of banks) {
    const lean = random() < .5 ? -1 : 1
    for (let i = 0; i < 13; i++) {
      const t = i / 12
      const u = lean * (1.02 - t * 1.74)
      const r = (.065 + random() * .096) * span
      const rise = (.06 + random() * .34) * height * (1 - .7 * Math.abs(u - peak))
      const y = shelf(u) + 1.2 + rise * .58
      dab(0, x + span*u, y, r, 3 + rise * .69, .38 + random() * .19, lean * .75, true)
      if (i >= 6) continue
      const flank = peak + lean * (.16 + random() * .59)
      const h = (.34 + random() * .46) * height * (1 - .62 * Math.abs(flank - peak))
      dab(0, x + span*flank, shelf(flank)+h*.74, r, h*.41, .53+random()*.18, lean * 1.3)
    }
    for (let i = 0; i < 5; i++) {
      const u = lean * (.75 + random() * .56)
      dab(0, x + span*u, shelf(u)+random()*18, (4+random()*16), .8+random()*1.5, .49+random()*.24, lean)
    }
  }
  return rgba
}
