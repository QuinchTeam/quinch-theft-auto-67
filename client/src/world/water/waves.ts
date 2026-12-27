import { inland, smooth } from "../../../../shared/terrain.js"
import { PLAYER_LIMIT } from "../../../../shared/world.js"

import { FLOAT_DEPTH, waterLevel } from "../../../../shared/baguio/water.js"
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
export const maxSwell = swells.reduce((sum, wave) => sum + wave.amplitude, 0)

// The shader, floating leaves, hulls and characters use one set of physical
// waves. Only the renderer flattens the distant mesh before switching LOD.
const waveCalls = swells
  .map(
    ({ dx, dz, k, amplitude, frequency }) =>
      `addSwell(plane, vec2(${dx}, ${dz}), ${k}, ${amplitude}, ${frequency}, field);`,
  )
  .join("\n  ")

export const wakeUniforms = `
uniform vec4 wakes[${PLAYER_LIMIT}];
`
export const swellGLSL =
  wakeUniforms +
  `
void addSwell(vec2 plane, vec2 direction, float k, float amplitude, float frequency, inout vec3 field) {
  float phase = dot(direction, plane) * k - frequency * time;
  field.y += amplitude * sin(phase);
  field.xz += direction * (k * amplitude * cos(phase));
}
vec3 swellField(vec2 plane, float depth, float inlandFactor) {
  vec3 field = vec3(0.);
  ${waveCalls}
  float scale = (.22 + .78 * smoothstep(0., 4., depth)) * (1. - .9 * inlandFactor);
  return field * scale * (1. - smoothstep(52., 94., distance(cameraPosition.xz, plane)));
}
vec3 surfaceField(vec3 rest, float depth, float inlandFactor) {
  vec3 field = swellField(rest.xz, depth, inlandFactor);
  for (int i = 0; i < ${PLAYER_LIMIT}; i++) {
    if (wakes[i].w == 0.) break;
    vec3 delta = rest - wakes[i].xyz;
    delta.y += field.y;
    if (abs(delta.y) > .75 || dot(delta.xz, delta.xz) > 16.) continue;
    float d = length(delta.xz);
    float ring = d * 4. - time * 5.2;
    float a = wakes[i].w * (1. - smoothstep(.12, 2.85, d));
    field.y += a * min(.056, max(0., depth) * .13) * sin(ring);
    field.xz += a * .16 * cos(ring) * delta.xz / max(.01, d);
  }
  return field;
}
`

export function surfaceHeight(x: number, z: number, bottom: number, time: number) {
  let y = 0
  for (const wave of swells) {
    const phase = wave.k * (wave.dx * x + wave.dz * z) - wave.frequency * time
    y += wave.amplitude * Math.sin(phase)
  }
  const level = waterLevel(x, z, bottom)
  const attenuation = level > 0 ? 1 : smooth(0, 10, inland(x, z))
  return level + y * (0.22 + 0.78 * smooth(0, 4, level - bottom)) * (1 - 0.9 * attenuation)
}

export function floatHeight(ground: number, surface: number, previous: number, dt: number) {
  const equilibrium = surface - FLOAT_DEPTH
  if (ground >= equilibrium) return ground
  return Math.max(ground, previous + (equilibrium - previous) * (1 - Math.exp(-dt * 8)))
}
