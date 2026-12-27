import type { Geometry, XYZ } from "../../rendering/geometry.js"
import { pixelsPerMetre } from "../../rendering/pixels.js"

// A single quad per drop. Normals carry the billboard corner and its launch
// phase. Both fountain mist and impact spray travel in metre/second units.
export function drop(g: Geometry, at: XYZ, phase: number) {
  const first = g.point(...at, 0xffffff, -1, -1, phase, -1)
  g.point(...at, 0xffffff, 1, -1, phase, -1)
  g.point(...at, 0xffffff, 1, 1, phase, -1)
  g.point(...at, 0xffffff, -1, 1, phase, -1)
  g.quad(first, first + 1, first + 2, first + 3)
}

export const sprayGLSL = `
vec3 droplet(vec3 source, float age, float seed, float power, vec2 corner) {
  float angle = seed * 137.431;
  float speed = 1.11 + 1.84 * fract(seed * 39.27);
  vec3 velocity = vec3(cos(angle), speed, sin(angle)) * power;
  vec3 p = source + velocity * age;
  p.y -= 4.905 * age * age;
  vec3 view = normalize(cameraPosition - p);
  vec3 right = normalize(vec3(view.z + .0001, 0., -view.x));
  float pixels = 1. + floor(2.8 * fract(seed * 21.896));
  float size = .5 * pixels / ${pixelsPerMetre}.;
  return p + (right * corner.x + cross(view, right) * corner.y) * size;
}
`
