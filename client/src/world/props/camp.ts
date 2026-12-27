import type { Scene } from "@babylonjs/core/scene.js"
import type { Material } from "@babylonjs/core/Materials/material.js"
import { CAMP_HEIGHT, randomSequence } from "../../../../shared/terrain.js"
import { Geometry, TAU } from "../../rendering/geometry.js"
import { common, shader, vertex } from "../../rendering/shaders.js"

export function createCamp(scene: Scene, stone: Material) {
  const random = randomSequence(7)
  const g = new Geometry()
  for (let i = 0; i < 14; i++) {
    const a = (TAU * i) / 14
    g.oval(
      [0.88 * Math.sin(a), CAMP_HEIGHT + 0.1, 0.88 * Math.cos(a)],
      [0.193 + random() * 0.12, 0.18 + random() * 0.13, 0.225],
      i % 3 === 0 ? 0x7c7263 : 0x554b46,
      7,
    )
  }
  for (let i = 0; i < 7; i++) {
    const a = (TAU * i) / 7
    const x = Math.cos(a),
      z = Math.sin(a)
    g.tube(
      [x * 0.65, CAMP_HEIGHT + 0.09, z * 0.65],
      [-x * 0.23, CAMP_HEIGHT + 0.57, -z * 0.23],
      0.133,
      0.104,
      0x3c2726,
    )
  }
  g.mesh("stones and logs", stone)

  const glow = shader(
    scene,
    "embers",
    common +
      vertex +
      `
    void main() {
      vec3 p = position;
      float t = p.y;
      if (color.a > .5) {
        float age = fract(time * .52 + color.a);
        p.y += age * 2.12;
        p.x += age * (.47 + .36 * sin(time * 3. + p.z*32.));
      } else {
        p.x += t * t * (.16 * sin(time * 6. + t * 4.) + .08);
        p.y *= .93 + .13 * sin(time * 9. + p.x * 13.);
      }
      vColor = color;
      vPosition = p;
      p.y += ${CAMP_HEIGHT.toFixed(1)};
      gl_Position = viewProjection * vec4(p,1.);
    }
  `,
    common +
      `
    varying vec4 vColor;
    varying vec3 vPosition;
    void main() {
      float c = length(vPosition.xz) + vPosition.y * .32;
      gl_FragColor = vec4(mix(vec3(1.,.97,.44),vec3(1.,.24,.018),smoothstep(.28,.72,c)),1.);
    }
  `,
  )
  const flames = new Geometry()
  for (let i = 0; i < 8; i++) {
    const x = Math.sin(i * 2.4) * 0.29,
      z = Math.cos(i * 2.4) * 0.29
    const h = 0.83 + random() * 0.72
    flames.loft(
      [
        [0.18, 0.18, 0.18, x, z],
        [0.51, 0.24, 0.24, x, z],
        [h * 0.75, 0.135, 0.137, x * 0.78, z],
        [h, 0, 0, x + 0.04, z * 0.6],
      ],
      0xffa811,
      6,
    )
  }
  for (let i = 0; i < 16; i++) {
    flames.oval([random() - 0.5, 0.44, random() - 0.5], [0.015, 0.032, 0.015], 0xffd137, 4, 1 + random())
  }
  const fire = flames.mesh("campfire", glow)
  fire.alwaysSelectAsActiveMesh = true
  return { fire, glow }
}
