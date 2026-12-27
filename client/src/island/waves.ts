import { inland, smooth } from "../../../shared/terrain.js"

import { FLOAT_DEPTH, waterLevel } from "../../../shared/baguio/water.js"
export { FLOAT_DEPTH }

// Direction in radians, wavelength in metres, amplitude in metres. Deep-water
// dispersion makes the longer swells outrun the short crosswind ripples.
export const swells = [
  [0.59, 12.6, 0.235],
  [1.02, 7.3, 0.141],
  [-0.28, 4.8, 0.078],
  [2.34, 3.2, 0.043],
].map(([angle, wavelength, amplitude]) => {
  const k = (2 * Math.PI) / wavelength
  return { dx: Math.cos(angle), dz: Math.sin(angle), k, amplitude, frequency: Math.sqrt(9.81 * k) }
})

export function surfaceHeight(x: number, z: number, bottom: number, time: number) {
  let y = 0
  for (const wave of swells) {
    const phase = wave.k * (wave.dx * x + wave.dz * z) - wave.frequency * time
    y += wave.amplitude * Math.sin(phase)
  }
  const level = waterLevel(x, z)
  return level + y * (0.22 + 0.78 * smooth(0, 4, level - bottom)) * (1 - 0.9 * smooth(0, 10, inland(x, z)))
}

export function floatHeight(ground: number, surface: number, previous: number, dt: number) {
  const equilibrium = surface - FLOAT_DEPTH
  if (ground >= equilibrium) return ground
  return Math.max(ground, previous + (equilibrium - previous) * (1 - Math.exp(-dt * 8)))
}
