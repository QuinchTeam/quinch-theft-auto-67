import { waterLevel } from "./baguio/water.js"
import { inland, smooth } from "./geography.js"
import { lagoonShelter } from "./palawan/coast.js"

// Direction in radians, wavelength in metres, amplitude in metres. Deep-water
// dispersion makes the longer swells outrun the short crosswind ripples.
export const swells = [
  [0.59, 12.6, 0.235],
  [1.02, 7.3, 0.141],
  [-0.28, 4.8, 0.078],
  [2.34, 3.2, 0.043],
  [0.51, 25.8, 0.344],
  [1.26, 16.2, 0.196],
].map(([angle, wavelength, amplitude]) => {
  const k = (2 * Math.PI) / wavelength
  const offshore = wavelength > 15
  return { dx: Math.cos(angle), dz: Math.sin(angle), k, amplitude, frequency: Math.sqrt(9.81 * k), offshore }
})

export const maxSwell = swells.reduce((sum, wave) => sum + wave.amplitude, 0)

// Long rollers lose their energy over the reef shelf. Shorter waves run
// all the way up the strand. Sheltered rivers and lakes keep only a ripple.
export const shelfDepth = 3
export const openDepth = 13

export function waveShelter(x: number, z: number, shore: number, level: number) {
  return level > 0 ? 1 : Math.max(smooth(0, 10, shore), lagoonShelter(x, z))
}

// Sample a hull at mean bed elevation, using room time in seconds. The
// derivatives describe the tangent plane at that depth, as in swellGLSL.
export function waveField(x: number, z: number, bottom: number, time: number) {
  const level = waterLevel(x, z, bottom)
  const depth = level - bottom
  const shelter = waveShelter(x, z, inland(x, z), level)
  const near = (0.22 + 0.78 * smooth(0, 4, depth)) * (1 - 0.9 * shelter)
  const open = smooth(shelfDepth, openDepth, depth) * (1 - shelter)
  let y = level, dx = 0, dz = 0
  for (const wave of swells) {
    const amplitude = wave.amplitude * (wave.offshore ? open : near)
    if (!amplitude) continue
    const phase = wave.k * (wave.dx * x + wave.dz * z) - wave.frequency * time
    const slope = amplitude * wave.k * Math.cos(phase)
    y += amplitude * Math.sin(phase)
    dx += wave.dx * slope
    dz += wave.dz * slope
  }
  return { y, dx, dz }
}

export function surfaceHeight(x: number, z: number, bottom: number, time: number) {
  return waveField(x, z, bottom, time).y
}
