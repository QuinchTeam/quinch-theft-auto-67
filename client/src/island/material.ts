import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js"
import { bonesDeclaration } from "@babylonjs/core/Shaders/ShadersInclude/bonesDeclaration.js"
import { bonesVertex } from "@babylonjs/core/Shaders/ShadersInclude/bonesVertex.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { CAMP_HEIGHT, LAND_RADIUS } from "../../../shared/terrain.js"
import { summit } from "../../../shared/smokey/route.js"

export const townMask = { x: 160, z: -850, radius: 640 }

export function shader(
  scene: Scene,
  name: string,
  vertexSource: string,
  fragmentSource: string,
  attributes: string[] = [],
) {
  const material = new ShaderMaterial(
    name,
    scene,
    { vertexSource, fragmentSource },
    {
      attributes: ["position", "normal", "color", ...attributes],
      uniforms: ["world", "viewProjection", "cameraPosition", "time", "fireLit", "hero", "wakes"],
      samplers: name === "architecture" ? ["shadeMap", "signMap", "metroSigns"] : ["shadeMap"],
    },
  )
  material.backFaceCulling = false
  return material
}

export const common = `
precision highp float;
uniform float time;
uniform vec3 cameraPosition;
const vec3 sun = vec3(-0.560, 0.732, 0.388);
const vec3 haze = vec3(0.80, 0.927, 0.957);

float hash(vec2 p) {
  vec3 v = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x),
             mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
float mountainCloud() {
  float mountain = 1.-smoothstep(140.,222.,length(cameraPosition.xz-vec2(${summit.x}.,${summit.z}.)));
  return mountain*smoothstep(155.,211.,cameraPosition.y)*(1.-smoothstep(271.,314.,cameraPosition.y));
}
vec3 mist(vec3 col, vec3 p) {
  float d = length(p - cameraPosition);
  float height = smoothstep(136.,315.,cameraPosition.y);
  float fog = 1. - exp(-mix(.0015,.00049,height)*max(d-18.,0.));
  float belt=mountainCloud();
  if(belt>.001){
    float drift=noise(p.xz*.031+time*vec2(.09,.035));
    fog += (1.-fog)*belt*(1.-exp(-(.018+.013*drift)*max(d-2.,0.)));
  }
  return mix(col,mix(haze,vec3(.78,.824,.86),belt),fog);
}
`

export const vertex = `
attribute vec3 position;
attribute vec3 normal;
attribute vec4 color;
uniform mat4 world;
uniform mat4 viewProjection;
varying vec3 vPosition;
varying vec3 vNormal;
varying vec4 vColor;
`

export const surface = `
varying vec3 vPosition;
varying vec3 vNormal;
varying vec4 vColor;
uniform float fireLit;
uniform vec3 hero;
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
  float shadow = country(p).x;
  float leaves = noise(floor(p.xz * 8.) * 0.38 + time * 0.11);
  return 1.0 - shadow * (0.55 + 0.42 * smoothstep(0.2, 0.54, leaves));
}
float groundShade(vec3 p) {
  return shade(p) * (1.0 - village(p).y * 0.78);
}
float contact(vec3 p) {
  vec2 d = p.xz - hero.xz;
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

const objectVertex =
  common +
  vertex +
  `
${bonesDeclaration.shader}
void main() {
  mat4 finalWorld = world;
  ${bonesVertex.shader}
  vec4 p = finalWorld * vec4(position, 1.);
  float breeze = sin(p.x * 1.35 + p.z * 0.9 - 2.8 * time) + 0.5 * cos(p.y * 2.2 - time * 4.);
  p.x += color.a * 0.085 * breeze;
  p.z += color.a * 0.044 * sin(p.z * 2.5 - time * 3.5);
  vPosition = p.xyz;
  vColor = color;
  vNormal = normalize(mat3(finalWorld) * normal);
  gl_Position = viewProjection * p;
}
`

export function painted(scene: Scene, kind: "leaves" | "character" | "stone") {
  const fragment =
    common +
    surface +
    `
  void main() {
    vec3 n = normalize(vNormal);
    vec3 eye = normalize(cameraPosition - vPosition);
    vec2 grid = floor((vPosition.xz + vPosition.y * vec2(0.62, 0.9)) * 15.);
    float fleck = hash(grid) - 0.5;
    float diffuse = dot(n, sun);
    float rim = pow(1.0 - abs(dot(n, eye)), 3.);
    float band = 0.25 + 0.54 * smoothstep(-0.08, 0.01, diffuse)
      + 0.21 * smoothstep(0.66, 0.75, diffuse);
    vec3 col = vColor.rgb;
    ${
      kind === "leaves"
        ? `
      float lit = mix(band, 0.65 + 0.35 * n.y, 0.45);
      col = sunlight(col, lit) * (1.0 + 0.14 * fleck);
      col += vec3(.14,.14,.02) * rim * max(0., diffuse);
    `
        : kind === "character"
          ? `
      float key = mix(band, smoothstep(-.86, .95, diffuse), .34);
      col *= mix(vec3(.51,.55,.71), vec3(1.17,1.09,.98), key);
      col += vec3(.036,.048,.063) * (1.+n.y) * .5;
      col += mix(vec3(.05,.08,.115), vec3(.35,.24,.13), max(0., diffuse)) * rim;
      col += firelight(vPosition) * 0.25;
    `
          : `
      col = sunlight(col * (1. + fleck * 0.19), band * shade(vPosition));
      col += firelight(vPosition) * 0.55;
    `
    }
    gl_FragColor = vec4(mist(col, vPosition), 1.);
  }
  `
  return shader(scene, kind, objectVertex, fragment)
}
