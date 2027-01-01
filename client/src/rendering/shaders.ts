import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js"
import { Vector4 } from "@babylonjs/core/Maths/math.vector.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { summit } from "../../../shared/smokey/route.js"
import { daylight } from "./daylight.js"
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

export function bindEnvironment(material: ShaderMaterial) {
  const scene = material.getScene()
  const light = daylight(scene)
  material.setVector4("waterFog", waterFog(scene))
  material.setVector4("cycle", light.cycle)
  material.setVector3("solar", light.solar)
  material.setVector3("sun", light.sun)
  material.setVector3("haze", light.haze)
  material.setVector3("keyTone", light.keyTone)
  material.setVector3("fillTone", light.fillTone)
  material.setVector3("shadowGrade", light.shadowGrade)
  material.setVector3("highlightGrade", light.highlightGrade)
  material.setVector3("film", light.film)
}

export function shader(
  scene: Scene,
  name: string,
  vertexSource: string,
  fragmentSource: string,
  attributes: string[] = [],
  effectOwner: "mesh" | "material" = "mesh",
) {
  // GLSL ES 1.00 exposes the pixel and normal derivatives via an extension.
  if (scene.getEngine().version === 1 && scene.getEngine().getCaps().standardDerivatives)
    fragmentSource = "#extension GL_OES_standard_derivatives : enable\n" + fragmentSource
  const material = new ShaderMaterial(
    name,
    scene,
    { vertexSource, fragmentSource },
    {
      attributes: ["position", "normal", "color", ...attributes],
      uniforms: ["world", "viewProjection", "cameraPosition", "time", "fireLit", "hero", "carFootprint", "wakes"],
      samplers: name === "architecture" ? ["shadeMap", "signMap", "metroSigns"] : ["shadeMap"],
    },
    effectOwner === "mesh",
  )
  material.backFaceCulling = false
  bindEnvironment(material)
  return material
}

export const common = `
precision highp float;
uniform float time;
uniform vec3 cameraPosition;
uniform vec4 waterFog;
// Daylight, twilight, artificial lights and morning (versus evening).
uniform vec4 cycle;
uniform vec3 solar, sun, haze, keyTone, fillTone;
uniform vec3 shadowGrade, highlightGrade, film;

// The same short chisel strokes read as a glint on slate, a lifted patch of
// pigment on plaster or a dark notch under a leaf. Mipmaps average the marks
// back to neutral before they become smaller than a screen pixel.
vec3 brushPaint(vec3 base, vec4 flecks, float strength) {
  float mark = dot(flecks,vec4(.61,.83,.32,.17));
  float light = smoothstep(.19,.44,mark);
  float dark = smoothstep(.19,.44,-mark);
  vec3 dry = vec3(.97,.85,.59) * (.034 + .108*base);
  vec3 ink = vec3(.18,.151,.106) * base;
  return base + strength * (light*dry - dark*ink);
}

// Split-tone the lit paint before the air hides it. Weight each channel by
// its headroom so ink, white glints and fully saturated pixels stay pinned.
vec3 grade(vec3 col) {
  vec3 paint = clamp(col,0.,1.);
  float value = dot(paint,vec3(.25,.625,.125));
  vec3 shift = mix(shadowGrade,highlightGrade,smoothstep(.14,.79,value));
  col += paint * (1.-paint) * (shift + film.x * (2.*value-1.));
  // A slightly blue toe opens dark fabric and foliage. Compress bright
  // paint gradually so the last few stops keep their hues in direct sun.
  col += film.z * vec3(.66,.73,1.) * (1.-smoothstep(.0,.35,value));
  vec3 bright = max(vec3(0.),col-.823);
  return col - film.y * bright * bright / (.216 + bright);
}

vec3 horizonHaze(vec3 ray) {
  float facing = dot(ray, solar);
  vec3 gold = mix(vec3(1.,.603,.235),vec3(1.,.804,.489),cycle.w);
  vec3 violet = mix(vec3(.419,.335,.621),vec3(.531,.53,.741),cycle.w);
  vec3 tint = mix(violet,haze,smoothstep(-.75,.55,facing));
  tint = mix(tint,gold,smoothstep(.54,1.,facing));
  return mix(haze,tint,cycle.y);
}
vec3 highMist() {
  return mix(haze,vec3(.78,.824,.86),cycle.x*(1.-cycle.y));
}
vec3 ambientTint() {
  return mix(vec3(.27,.37,.62),vec3(1.),cycle.x) + cycle.y*vec3(.25,.015,-.07);
}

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
    return mix(waterFog.rgb, grade(col), transmission);
  }
  float height = smoothstep(136.,315.,cameraPosition.y);
  float fog = 1. - exp(-mix(.00118,.00053,height)*max(d-18.,0.));
  float belt=mountainCloud();
  if(belt>.001){
    float drift=noise(p.xz*.031+time*vec2(.09,.035));
    fog += (1.-fog)*belt*(1.-exp(-(.018+.013*drift)*max(d-2.,0.)));
  }
  vec3 air = horizonHaze((p-cameraPosition)/max(.001,d));
  // A cool middle distance keeps the slopes and skyline distinct. Leave
  // the furthest silhouettes in the sky's own horizon colour.
  air += fog * (1.-fog) * mix(vec3(-.084,-.008,.15),vec3(-.33,-.21,.045),cycle.x);
  return mix(grade(col),mix(air,highMist(),belt),fog);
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
