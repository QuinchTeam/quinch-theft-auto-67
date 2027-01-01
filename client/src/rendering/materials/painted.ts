import { bonesDeclaration } from "@babylonjs/core/Shaders/ShadersInclude/bonesDeclaration.js"
import { bonesVertex } from "@babylonjs/core/Shaders/ShadersInclude/bonesVertex.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { common, shader, vertex } from "../shaders.js"
import { surface } from "../lighting.js"
import { bindHitFlash, hitTint } from "../hit-flash.js"
import { bindInk } from "../character-ink.js"
import { pixelGrain, pixelOrigin, pixelProjection, tilePixels } from "../pixels.js"

const objectVertex =
  common +
  vertex +
  `
${bonesDeclaration.shader}
varying vec3 vRest;
void main() {
  mat4 finalWorld = world;
  ${bonesVertex.shader}
  vec4 p = finalWorld * vec4(position, 1.);
  vRest = p.xyz - ${pixelOrigin};
  float breeze = sin(p.x * 1.35 + p.z * 0.9 - 2.8 * time) + 0.5 * cos(p.y * 2.2 - time * 4.);
  // Positive weights bend in the breeze. Negative weights mark steady
  // luminous paint, such as the stem of a fishing float after dark.
  float wind = max(0., color.a);
  p.x += wind * 0.085 * breeze;
  p.z += wind * 0.044 * sin(p.z * 2.5 - time * 3.5);
  vPosition = p.xyz;
  vColor = color;
  vNormal = normalize(mat3(finalWorld) * normal);
  gl_Position = viewProjection * p;
}
`

// At close zoom the player's own head and shoulders can cover the crosshair.
// Fade just this material near the center, leaving the camera and other players alone.
const clearSight = `
  uniform vec3 sight;
  float opacity() {
    if (sight.z <= 0.) return 1.;
    float r = distance(gl_FragCoord.xy, sight.xy) / sight.z;
    return .057 + .943 * smoothstep(.15, 1., r);
  }
`

export function painted(scene: Scene, kind: "character" | "portrait" | "stone", local = false) {
  const landscape = kind === "stone"
  const fragment =
    common +
    surface +
    (landscape ? pixelProjection : hitTint) +
    (landscape ? "" : "uniform float inkPart;\n") +
    (local ? clearSight : "") +
    `
  varying vec3 vRest;
  uniform sampler2D paint;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 eye = normalize(cameraPosition - vPosition);
    ${
      landscape
        ? `
    vec2 plane = surfacePlane(vRest);
    vec4 grain = texture2D(paint,plane/${tilePixels}.)-.5;
    float fleck = dot(grain,vec4(.16,.11,.09,.055));
    vec2 delta = pixelOffset(plane);
    n = normalize(vNormal+clamp(dFdx(vNormal)*delta.x+dFdy(vNormal)*delta.y,vec3(-.18),vec3(.18)));
    `
        : ""
    }
    float diffuse = dot(n, sun);
    float rim = pow(1.0 - abs(dot(n, eye)), 3.);
    float band = 0.25 + 0.54 * smoothstep(-0.08, 0.01, diffuse)
      + 0.21 * smoothstep(0.66, 0.75, diffuse);
    vec3 col = vColor.rgb;
    ${
      !landscape
        ? `
      float key = mix(band, smoothstep(-.86, .95, diffuse), .34);
      if (inkPart > .5) {
        // Reserve the deepest cool shade for folds. Lit skin stays peach
        // while the shadow planes pick up violet instead of neutral grey.
        float light = diffuse + .14 * n.y;
        float warm = smoothstep(.07,.15,col.r-col.g) * smoothstep(.64,.81,col.r);
        float dark = 1. - smoothstep(.27,.62,max(col.r,max(col.g,col.b)));
        vec3 shadow = mix(vec3(.43,.39,.60),vec3(.73,.44,.48),warm);
        vec3 halfTone = mix(vec3(.71,.66,.82),vec3(.97,.72,.71),warm);
        vec3 tint = mix(shadow, halfTone, step(-.34,light));
        tint = mix(tint, vec3(1.04,.98,1.), step(.03,light));
        tint = mix(tint, vec3(1.15,1.10,1.07), step(.68,light));
        col = col * tint + vec3(.012,.009,.034) * step(light,.03);
        col += dark * vec3(.065,.054,.081) * step(.54,light);
        col += vec3(.16,.15,.20) * step(.28,rim) * step(.06,light);
        col *= 1. - .25 * step(.46,rim) * step(light,.06);
        col = floor(col * 48. + .5) / 48.;
      } else {
        col *= mix(vec3(.51,.55,.71), vec3(1.17,1.09,.98), key);
        col += vec3(.036,.048,.063) * (1.+n.y) * .5;
        col += mix(vec3(.05,.08,.115), vec3(.35,.24,.13), max(0., diffuse)) * rim;
      }
      // A sliver of cool rim light keeps a dark outfit readable at night.
      col *= mix(vec3(1.),ambientTint(),.76);
      col += vec3(.079,.119,.19)*rim*cycle.z;
      ${kind === "portrait" ? "" : "col += lamplight(vPosition)*(vColor.rgb+.04)*.76;"}
      col += firelight(vPosition) * (.25+.16*cycle.z);
      col = mix(col,max(col,vColor.rgb),clamp(-vColor.a,0.,1.)*cycle.z);
      col = tintHit(col, rim);
    `
        : `
      // A chipped edge catches sunlight above the cool side of each stone.
      float chip = smoothstep(.10,.19,grain.g+.44*grain.r);
      col = brushPaint(col*(1.+.72*fleck),grain,1.14);
      col *= 1. - rim * (1.-chip) * vec3(.31,.26,.14);
      col += vec3(.142,.105,.064) * rim * chip * max(0.,diffuse);
      col = litSurface(col, band * shade(vPosition), vPosition);
      col += firelight(vPosition) * 0.55;
    `
    }
    gl_FragColor = vec4(mist(col, vPosition), ${local ? "opacity()" : kind === "portrait" ? "inkPart > 1.5 ? .5 : 1." : "1."});
  }
  `
  const material = shader(scene, kind, objectVertex, fragment)
  if (landscape) material.setTexture("paint", pixelGrain(scene))
  else {
    bindHitFlash(material)
    bindInk(material)
  }
  return material
}
