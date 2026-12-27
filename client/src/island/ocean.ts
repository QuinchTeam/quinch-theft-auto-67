import type { Scene } from "@babylonjs/core/scene.js"
import { LAND_RADIUS } from "../../../shared/terrain.js"
import { PLAYER_LIMIT } from "../../../shared/world.js"
import { Geometry } from "./geometry.js"
import { common, shader, vertex } from "./material.js"
import { swells } from "./waves.js"
import { lake, lakeBed } from "../../../shared/baguio/water.js"

const waveCalls = swells
  .map(
    ({ dx, dz, k, amplitude, frequency }) =>
      `wave(vec2(${dx},${dz}), ${k}, ${amplitude}, ${frequency}, depth, p, slope);`,
  )
  .join("\n")

const waterVertex =
  common +
  vertex +
  `
uniform vec4 wakes[${PLAYER_LIMIT}];

void wave(vec2 direction, float k, float amplitude, float frequency, float depth,
          inout vec3 p, inout vec2 slope) {
  float phase = dot(direction, position.xz) * k - frequency * time;
  float a = amplitude * depth;
  p.y += a * sin(phase);
  p.xz += direction * 0.52 * a * cos(phase);
  slope += direction * (k * a * cos(phase));
}
void main() {
  vec3 p = position;
  vec2 slope = vec2(0.);
  float depth = (.22 + .78 * smoothstep(0., 4., -color.a)) *
    (1. - smoothstep(52., 94., length(cameraPosition.xz - position.xz))) *
    (1. - color.r * .90);
  ${waveCalls}
  float wake = 0.;
  float shadow = 0.;
  if (color.a > -6.) {
    for (int i = 0; i < ${PLAYER_LIMIT}; i++) {
      if (wakes[i].z == 0.) break;
      vec2 delta = p.xz - wakes[i].xy;
      if (dot(delta,delta) < 25.) {
        shadow = max(shadow, 1. - smoothstep(.0, .94, length(delta)));
        // Stretch the ripples behind a moving swimmer.
        vec2 heading = vec2(sin(wakes[i].w), cos(wakes[i].w));
        delta -= heading * min(0., dot(delta, heading)) * wakes[i].z * .48;
        float d = length(delta);
        float ring = d * 3.7 - time * 5.2;
        float a = wakes[i].z * (1. - smoothstep(0.2, 2.6, d));
        slope += a * .24 * cos(ring) * delta / max(.01,d);
        p.y += a * .06 * sin(ring);
        wake += a * smoothstep(-.1,.82,sin(ring));
      }
    }
  }
  vPosition = p;
  vNormal = vec3(-slope.x, 1., -slope.y);
  vColor = vec4(wake,shadow,color.r,p.y - position.y - color.a);
  gl_Position = viewProjection * vec4(p,1.);
}
`

const waterFragment =
  common +
  `
varying vec3 vPosition;
varying vec3 vNormal;
varying vec4 vColor;
void main() {
  float d = length(vPosition-cameraPosition);
  vec2 p = vPosition.xz;
  vec2 small = p * vec2(2.1,6.2) - vec2(time * .95, time * 1.4);
  float ripple = noise(small) - .5;
  float crossWind = noise(vec2(p.x + p.y, p.x - p.y) * 4. - time * .92) - .5;
  vec3 n = normalize(vNormal + vec3(ripple,0.,crossWind) * mix(.26,.04,smoothstep(20.,86.,d)));
  vec3 view = normalize(cameraPosition - vPosition);
  float fresnel = pow(1. - clamp(dot(n, view),0.,1.), 4.);
  float depth = max(0., vColor.a + ripple * .05);
  vec3 sand = vec3(.88,.806,.59) + (noise(floor(p * 10.) * .22) - .5) * .08;
  vec3 water = mix(sand, vec3(.119,.828,.768),smoothstep(-.15, 1.15, depth));
  water = mix(water,vec3(.012,.54,.67), smoothstep(.9,3.5,depth));
  water = mix(water,vec3(.02,.26,.515), smoothstep(3.,12.,depth));
  vec3 reflection = mix(vec3(.196,.58,.81), vec3(.64,.87,.94), fresnel);
  water = mix(water,reflection,.09 + .66 * fresnel);
  water = mix(water, mix(vec3(.46,.68,.51),vec3(.065,.46,.48),smoothstep(.0,1.72,depth)) + vec3(.10*ripple+.07*crossWind) + fresnel*.27,vColor.z*.85);
  float estuary=vColor.z*smoothstep(510.,690.,-p.y);
  vec3 silt=mix(vec3(.53,.52,.33),vec3(.113,.357,.336),smoothstep(.0,1.78,depth));
  water=mix(water,silt+vec3(.082*ripple+.079*crossWind)+fresnel*vec3(.24,.29,.32),estuary*.76);
  if(vPosition.y > 2.) {
    vec3 jade = mix(vec3(.51,.71,.53),vec3(.055,.39,.414),smoothstep(0.,2.5,depth));
    vec3 pine = mix(vec3(.09,.29,.28),vec3(.43,.68,.73),smoothstep(.1,.67,noise(p*.056 + .17*crossWind)));
    water = mix(jade,pine,.24+.61*fresnel) + vec3(.09*ripple+.055*crossWind) + fresnel*vec3(.12,.17,.22);
  }
  water *= 1. - .38 * vColor.y;
  float sunspot = max(dot(reflect(-sun,n),view),0.);
  float flash = smoothstep(.967, .999, sunspot) + .7 * smoothstep(.31,.47,ripple + crossWind*.28)
    * smoothstep(.06,.32,n.z + .35*n.x) * (1. - smoothstep(32.,108.,d));
  water += vec3(1.,.99,.76) * flash;
  float wash = sin(depth * 17. - 1.95 * time + 2.1 * crossWind);
  float rim = 1. - smoothstep(.02, .115 + .095 * ripple, depth);
  rim *= .68 + .32 * smoothstep(-.42,.24,ripple + .44 * wash);
  float crest = smoothstep(.7,1.15,wash + .76 * ripple) * (1. - smoothstep(.1,.86,depth));
  float foam = max(max(rim,crest)*(1. - .91*vColor.z), vColor.x * (1.1 + ripple));
  water = mix(water,vec3(.94,1.,.97),min(1.,foam));
  water = mix(water,haze,.86 * smoothstep(132.,1100.,d));
  gl_FragColor = vec4(water,1.);
}
`

export function createOcean(scene: Scene) {
  // Keep small triangles near the swimming area and stretch the outer rows to the horizon.
  const material = shader(scene, "waves", waterVertex, waterFragment)
  const outer = new Geometry()
  for (const r of [LAND_RADIUS, 3600])
    for (const [x, z] of [
      [-r, -r],
      [r, -r],
      [r, r],
      [-r, r],
    ])
      outer.point(x, 0, z, 0, 0, 1, 0, -15)
  for (let i = 0; i < 4; i++) outer.quad(i, (i + 1) % 4, ((i + 1) % 4) + 4, i + 4)
  outer.mesh("open sea", material).freezeWorldMatrix()
  // A separate grid keeps the raised water plane out of lower terrain tiles.
  const basin = new Geometry()
  const width = lake.rx + 6,
    depth = lake.rz + 6,
    row = width + 1
  for (let j = 0; j <= depth; j++)
    for (let i = 0; i <= width; i++) {
      const x = lake.x - width + 2 * i,
        z = lake.z - depth + 2 * j
      const k = basin.point(x, lake.level, z, 0xff0000, 0, 1, 0, lakeBed(x, z) - lake.level)
      if (i && j) basin.quad(k, k - 1, k - 1 - row, k - row)
    }
  basin.mesh("Burnham Lake", material).freezeWorldMatrix()
  return material
}
