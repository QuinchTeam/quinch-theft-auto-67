import { CAMP_HEIGHT, LAND_RADIUS } from "../../../shared/terrain.js"

export const townMask = { x: 189, z: -850, radius: 664 }

export const surface = `
varying vec3 vPosition;
varying vec3 vNormal;
varying vec4 vColor;
uniform float fireLit;
uniform vec3 hero;
uniform vec4 carFootprint;
uniform sampler2D shadeMap;

vec2 country(vec3 p) {
  return texture2D(shadeMap, p.xz / ${2 * LAND_RADIUS}. + 0.5).ra;
}
vec2 village(vec3 p) {
  vec2 tile = (p.xz - vec2(${townMask.x}.,${townMask.z}.)) / ${2 * townMask.radius}. + .5;
  if(any(lessThan(tile,vec2(.0))) || any(greaterThan(tile,vec2(1.)))) return vec2(0.);
  return texture2D(shadeMap,tile).gb;
}
float shade(vec3 p) {
  // Stable world-space pixels keep the penumbra flat across roads and grass.
  p.xz = (floor(p.xz * 12.) + .5) / 12.;
  return 1. - .82 * floor(country(p).x * 24. + .5) / 24.;
}
float groundShade(vec3 p) {
  return shade(p) * (1.0 - village(p).y * 0.78);
}
float contact(vec3 p) {
  vec2 d = p.xz - hero.xz;
  if (carFootprint.z > 0.) {
    // Project the chassis onto each receiving surface along the sun ray.
    // The shadow softens as the wheels rise away from the road.
    float gap = max(0., hero.y - p.y);
    vec2 ray = d + sun.xz * ((gap + .52) / sun.y);
    vec2 forward = carFootprint.xy;
    vec2 side = vec2(forward.y, -forward.x);
    vec2 box = abs(vec2(dot(ray, side), dot(ray, forward))) - carFootprint.zw + .32;
    float edge = length(max(box, vec2(0.))) + min(max(box.x, box.y), 0.) - .32;
    float blur = .23 + .061 * gap;
    float shade = (1. - smoothstep(-blur, blur, edge)) * (1. - smoothstep(1., 17., gap));
    return 1. - .51 * shade;
  }
  float t = clamp(dot(d, vec2(0.83, -0.56)), 0., 1.3);
  vec2 offset = d - t * vec2(0.83, -0.56);
  return 1.0 - 0.38 * (1.0 - smoothstep(0.12, 0.48, length(offset))) - 0.23 * (1.0 - smoothstep(0.0, 0.55, length(d)));
}
vec3 sunlight(vec3 c, float light) {
  return c * mix(vec3(0.41, 0.59, 0.76), vec3(1.21, 1.12, 0.88), light);
}
vec3 firelight(vec3 p) {
  return fireLit * vec3(1., 0.34, 0.06) * (0.8 + 0.08 * sin(time * 13.))
    * max(0., 1.0 - length(p - vec3(0., ${CAMP_HEIGHT + 0.7}, 0.)) / 4.2);
}
`
