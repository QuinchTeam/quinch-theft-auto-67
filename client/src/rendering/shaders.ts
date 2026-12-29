import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js"
import { Vector4 } from "@babylonjs/core/Maths/math.vector.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { summit } from "../../../shared/smokey/route.js"
import { pixelOrigin } from "./pixels.js"

// A single optical medium follows the active camera. Character previews,
// the game and asset audits have independent scenes and share no state.
const media = new WeakMap<Scene, Vector4>()
export function waterFog(scene: Scene) {
  let fog = media.get(scene)
  if (!fog) {
    fog = Vector4.Zero()
    media.set(scene, fog)
  }
  return fog
}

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
      uniforms: ["world", "viewProjection", "cameraPosition", "time", "fireLit", "hero", "carFootprint", "wakes"],
      samplers: name === "architecture" ? ["shadeMap", "signMap", "metroSigns"] : ["shadeMap"],
    },
  )
  material.backFaceCulling = false
  material.setVector4("waterFog", waterFog(scene))
  return material
}

export const common = `
precision highp float;
uniform float time;
uniform vec3 cameraPosition;
uniform vec4 waterFog;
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
  float mountain = 1.-smoothstep(149.,236.,length((cameraPosition.xz-vec2(${summit.x}.,${summit.z}.))*vec2(.81,1.)));
  return mountain*smoothstep(155.,211.,cameraPosition.y)*(1.-smoothstep(271.,314.,cameraPosition.y));
}
vec3 mist(vec3 col, vec3 p) {
  float d = length(p - cameraPosition);
  if (waterFog.w > .0001) {
    // Suspended particles erase distant silhouettes. Red light is absorbed
    // first, so nearby coral keeps its colour while the far wall goes blue.
    vec3 transmission = exp(-d * waterFog.w * vec3(1.53,1.,.87));
    return mix(waterFog.rgb, col, transmission);
  }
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

export const landscapeVertex =
  common +
  vertex +
  `
varying vec3 vRest;
void main() {
  vRest = position - ${pixelOrigin};
  vPosition = position;
  vNormal = normalize(normal);
  vColor = color;
  gl_Position = viewProjection * vec4(position, 1.);
}
`
