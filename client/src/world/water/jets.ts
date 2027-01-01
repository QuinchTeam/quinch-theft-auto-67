import type { Scene } from "@babylonjs/core/scene.js"
import { Geometry, type XYZ } from "../../rendering/geometry.js"
import type { Detail } from "../../rendering/lod.js"
import { pixelGrain, pixelOrigin, pixelProjection, tilePixels } from "../../rendering/pixels.js"
import { common, shader, vertex } from "../../rendering/shaders.js"
import type { Jet, WaterSite } from "./catalog.js"
import { drop, sprayGLSL } from "./spray.js"

export function jetPoint({ from, to, rise }: Jet, t: number): XYZ {
  return [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t + 4 * rise * t * (1 - t),
    from[2] + (to[2] - from[2]) * t,
  ]
}

export function jetGeometry(site: WaterSite, detail: Detail) {
  const g = new Geometry()
  const steps = [4, 8, 14][detail]
  for (const [i, jet] of site.jets.entries()) {
    const show = jet.show === undefined ? 0 : jet.show + 1
    const packed = (show << 16) + (Math.round(jet.rise * 40) << 8) + i
    for (let j = 0; j < steps; j++) {
      const a = j / steps,
        b = (j + 1) / steps
      const width = (t: number) => jet.radius * (1 - 0.36 * t)
      g.tube(jetPoint(jet, a), jetPoint(jet, b), width(a), width(b), packed, 3 + detail, b, a)
    }
    const count = [0, 3, 9][detail]
    for (let j = 0; j < count; j++) drop(g, jet.to, (j + ((i * 0.618) % 1)) / count)
  }
  return g
}

const jetVertex =
  common +
  vertex +
  sprayGLSL +
  `
uniform float fountainMode;
// Preserve High Street's three player-controlled programs. Scale only the
// arch so nozzles and impact points stay attached to the splash pad.
float program(float i) {
  if (fountainMode < .5) return 1.69 + .71 * sin(i * .898 - time * 1.72);
  if (fountainMode < 1.5) {
    float a = .5 + .5 * sin(i * 1.346 + time * 2.83);
    return 1.63 + 3.89 * a * a;
  }
  return 2.39 + 2.09 * cos(i * 3.14159265 + time * 2.08);
}
void main() {
  vec3 p = position;
  vNormal = normal;
  vColor = color;
  if (color.a < 0.) {
    float age = .46 * fract(time * 2.17 + normal.z);
    p = droplet(p, age, normal.z, .92, normal.xy);
    vColor.a = p.y - position.y - 2.;
  } else {
    float arch = 4. * color.a * (1. - color.a);
    float phase = color.b * 255.;
    float rise = color.g * 255. / 40.;
    float height = color.r > 0. ? program(color.r * 255. - 1.) : 1. + .034 * sin(time * 3.14 + phase);
    p.y += arch * rise * (height - 1.);
    p.xz += arch * vec2(.036, .029) * sin(phase + color.a * 8. - 5. * time);
  }
  vPosition = p - ${pixelOrigin};
  gl_Position = viewProjection * vec4(p, 1.);
}
`

const jetFragment =
  common +
  pixelProjection +
  `
uniform sampler2D waterPixels;
varying vec3 vNormal;
varying vec3 vPosition;
varying vec4 vColor;
void main() {
  if (vColor.a < -2.) discard;
  vec2 plane = surfacePlane(vPosition);
  vec4 grain = texture2D(waterPixels, plane / ${tilePixels}.) - .5;
  vec2 delta = pixelOffset(plane);
  float t = vColor.a + dFdx(vColor.a) * delta.x + dFdy(vColor.a) * delta.y;
  vec3 n = normalize(vNormal + clamp(dFdx(vNormal) * delta.x + dFdy(vNormal) * delta.y, vec3(-.25), vec3(.25)));
  float run = sin(56. * t - time * 26. + vColor.b * 191.);
  float glint = step(.63, .46 * run + grain.g + .49 * grain.r);
  vec3 col = mix(vec3(.22, .67, .76), vec3(.74, .96, .99), .53 + .38 * dot(n, sun) + .17 * run);
  col = brushPaint(col,grain,.83);
  col += vec3(.15,.058,.001)*cycle.y*step(.36,run);
  if (vColor.a < 0. || glint > .5) col = vec3(.92, 1., .99);
  gl_FragColor = vec4(mist(col*mix(ambientTint(),vec3(1.),.22), vPosition + ${pixelOrigin}), 1.);
}
`

export function jetMaterial(scene: Scene) {
  const material = shader(scene, "fountain jets", jetVertex, jetFragment)
  material.setTexture("waterPixels", pixelGrain(scene))
  material.setFloat("fountainMode", 0)
  return material
}
