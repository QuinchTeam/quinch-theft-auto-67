import { PLAYER_LIMIT } from "../../../../shared/world.js"
import { FLOAT_DEPTH } from "../../../../shared/baguio/water.js"
import { openDepth, shelfDepth, swells } from "../../../../shared/waves.js"
export { maxSwell, surfaceHeight, swells } from "../../../../shared/waves.js"
export { FLOAT_DEPTH }

// The shader, floating leaves, hulls and characters use one set of physical
// waves. Only the renderer flattens the distant mesh before switching LOD.
const waveCalls = swells
  .map(
    ({ dx, dz, k, amplitude, frequency, offshore }) =>
      `addSwell(plane, vec2(${dx}, ${dz}), ${k}, ${amplitude} * ${offshore ? "rollers" : "chop"}, ${frequency}, field);`,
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
  float lod = 1. - smoothstep(52., 119., distance(cameraPosition.xz, plane));
  if (lod <= 0.) return field;
  float chop = (.22 + .78 * smoothstep(0., 4., depth)) * (1. - .9 * inlandFactor);
  float rollers = smoothstep(${shelfDepth}., ${openDepth}., depth) * (1. - inlandFactor);
  ${waveCalls}
  return field * lod;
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

export function floatHeight(ground: number, surface: number, previous: number, dt: number) {
  const equilibrium = surface - FLOAT_DEPTH
  if (ground >= equilibrium) return ground
  return Math.max(ground, previous + (equilibrium - previous) * (1 - Math.exp(-dt * 8)))
}
