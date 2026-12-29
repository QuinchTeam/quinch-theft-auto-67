import { CAMP_HEIGHT, LAND_RADIUS } from "../../../shared/terrain.js"

export const townMask = { x: 189, z: -850, radius: 664 }
export const lampSpan = 512
export const headlampPairs = 3

export const surface = `
varying vec3 vPosition;
varying vec3 vNormal;
varying vec4 vColor;
uniform float fireLit;
uniform vec3 hero;
uniform vec4 carFootprint;
uniform sampler2D shadeMap;
uniform sampler2D sunMap;
uniform sampler2D lampMap;
uniform vec2 lampCenter;
uniform vec4 beams[${headlampPairs * 2}];

vec2 country(vec3 p) {
  return texture2D(shadeMap, p.xz / ${2 * LAND_RADIUS}. + 0.5).ra;
}
vec2 village(vec3 p) {
  vec2 tile = (p.xz - vec2(${townMask.x}.,${townMask.z}.)) / ${2 * townMask.radius}. + .5;
  if(any(lessThan(tile,vec2(.0))) || any(greaterThan(tile,vec2(1.)))) return vec2(0.);
  return texture2D(shadeMap,tile).gb;
}
float castShade(float afternoon, vec2 early) {
  // All three projections share the same feet. Fade the long directional
  // shadows into their common footprint as the moon takes over.
  float east = clamp(solar.x * 1.78, -1., 1.);
  float projection = mix(early.y, east > 0. ? early.x : afternoon, abs(east));
  float foot = min(afternoon, min(early.x,early.y));
  return mix(foot*.68, projection, smoothstep(-.12,.15,solar.y));
}
float shade(vec3 p) {
  // Stable world-space pixels keep the penumbra flat across roads and grass.
  p.xz = (floor(p.xz * 12.) + .5) / 12.;
  vec2 tile = p.xz / ${2 * LAND_RADIUS}. + .5;
  float shadow = castShade(country(p).x,texture2D(sunMap,tile).rg);
  return 1. - .82 * floor(shadow * 24. + .5) / 24.;
}
float groundShade(vec3 p) {
  float cover = shade(p);
  vec2 tile = (p.xz - vec2(${townMask.x}.,${townMask.z}.)) / ${2 * townMask.radius}. + .5;
  if(any(lessThan(tile,vec2(.0))) || any(greaterThan(tile,vec2(1.)))) return cover;
  float roof = castShade(texture2D(shadeMap,tile).b,texture2D(sunMap,tile).ba);
  return cover * (1.0 - roof * 0.78);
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
  vec2 axis = -sun.xz / max(.001,length(sun.xz));
  float t = clamp(dot(d,axis), 0., min(2.7,1.4*length(sun.xz)/sun.y));
  vec2 offset = d - t * axis;
  return 1.0 - 0.38 * (1.0 - smoothstep(0.12, 0.48, length(offset))) - 0.23 * (1.0 - smoothstep(0.0, 0.55, length(d)));
}
vec3 sunlight(vec3 c, float light) {
  return c * mix(fillTone,keyTone,light);
}
vec3 lamplight(vec3 p) {
  if (cycle.z <= 0.) return vec3(0.);
  vec2 d = abs(p.xz-hero.xz);
  float range = max(d.x,d.y);
  if (range >= 188.) return vec3(0.);
  vec4 lamp = texture2D(lampMap,(p.xz-lampCenter)/${lampSpan}.+.5);
  // The alpha channel stores the street or deck height. Keep the next
  // floor and the viaduct above a lit street out of the pool of light.
  float height = p.y - (lamp.a * 255. - 8.);
  vec3 glow = lamp.rgb * (1.-smoothstep(1.2,6.2,abs(height))) * (1.-smoothstep(138.,188.,range));
  for (int i = 0; i < ${headlampPairs}; i++) {
    vec4 car = beams[2*i], forward = beams[2*i+1];
    if (forward.w == 0.) break;
    vec3 q = p-car.xyz;
    float run = dot(q.xz,forward.xy)-2.28;
    if (run <= 0. || run > 33.) continue;
    float across = abs(dot(q.xz,vec2(forward.y,-forward.x)));
    float side = abs(across-.59-.047*run);
    float reach = smoothstep(.0,1.6,run)*(1.-smoothstep(5.,33.,run));
    float beam = 1.-smoothstep(.18+.06*run,.65+.26*run,side);
    float rise = abs(q.y-.46-(run+2.28)*forward.z);
    glow += vec3(1.,.924,.745) * beam * reach * forward.w * (1.-smoothstep(.58,1.6+.09*run,rise));
  }
  return glow * cycle.z;
}
vec3 litSurface(vec3 c, float light, vec3 p) {
  return sunlight(c,light) + (c+.07)*lamplight(p);
}
vec3 firelight(vec3 p) {
  return fireLit * vec3(1., 0.34, 0.06) * (0.8 + .59*cycle.z + 0.08 * sin(time * 13.))
    * max(0., 1.0 - length(p - vec3(0., ${CAMP_HEIGHT + 0.7}, 0.)) / (4.2+2.1*cycle.z));
}
`
