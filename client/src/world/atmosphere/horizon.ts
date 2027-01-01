import type { Scene } from "@babylonjs/core/scene.js"
import { randomSequence } from "../../../../shared/terrain.js"
import { swimBoundary } from "../../../../shared/geography.js"
import { maxSwell } from "../../../../shared/waves.js"
import { Geometry, TAU } from "../../rendering/geometry.js"
import { common, shader, vertex, landscapeVertex } from "../../rendering/shaders.js"
import { surface } from "../../rendering/lighting.js"
import { cloudTexture } from "./clouds.js"
import { cityHaze, cloudBearing, skyFragment } from "./sky.js"

// Even the near corners of the painted islands must stay offshore. Measure
// the full angular footprint so a long headland can't pierce either flank.
function offshore(angle: number, size: number, initial: number) {
  const depth = 1 - size * 0.55
  const arc = Math.atan(size / depth)
  let range = initial
  for (let sample = -64; sample <= 64; sample++) {
    const a = angle + (arc * sample) / 64
    const { x, z } = swimBoundary(a)
    range = Math.max(range, (Math.hypot(x, z) + 185) / depth)
  }
  return range
}

export function createHorizon(scene: Scene) {
  const sky = shader(
    scene,
    "daylight",
    common +
      vertex +
      cloudBearing +
      `
  void main() {
    vPosition = position;
    bearing = cameraBearing();
    gl_Position = viewProjection * vec4(cameraPosition + position, 1.);
  }
  `,
    common + skyFragment,
  )
  sky.setTexture("cloudMap", cloudTexture(scene))
  const dome = new Geometry()
  dome.oval([0, 0, 0], [5400, 5400, 5400], 0xffffff, 24)
  dome.mesh("sky", sky).alwaysSelectAsActiveMesh = true

  const mist = shader(
    scene,
    "sea mist",
    landscapeVertex,
    common +
      cityHaze +
      surface +
      `
    void main() {
      if (waterFog.w > .0001) discard;
      vec3 n = normalize(cross(dFdx(vPosition),dFdy(vPosition)));
      if(n.y < 0.) n = -n;
      vec3 ray = normalize(vPosition-cameraPosition);
      // Two planes of jade and indigo cut through the air. Use the island's
      // own ridges for the marks, so they stay fixed when the boat turns.
      float light=dot(n,sun)+.14*(vColor.a-.5);
      float edge=smoothstep(.38,.46,light)+smoothstep(.72,.81,light);
      float ridge=smoothstep(.47,.59,vColor.a+.002*vPosition.y);
      vec3 col=vColor.rgb*mix(vec3(.11,.13,.3),vec3(.77,.86,1.),cycle.x);
      col+=vec3(.083,.109,.061)*(edge+.46*ridge)*cycle.x;
      col+=vec3(.27,.119,.073)*cycle.y*edge;
      col+=vec3(.019,.034,.067)*edge*(1.-cycle.x);
      float fog = 1. - exp(-.00072 * length(cameraPosition-vPosition));
      fog = mix(fog, .88, .5 * exp(-max(0.,vPosition.y) * .19));
      vec3 island = mix(col,cityHaze(horizonHaze(ray),ray.y,citySmoke()),fog);
      gl_FragColor = vec4(mix(island,highMist(),mountainCloud()*.935),1.);
    }
  `,
  )
  const random = randomSequence(1578)
  for (let k = 0; k < 14; k++) {
    const island = new Geometry()
    const angle = (k * TAU) / 14 + (random() - 0.6) * 0.28
    const initial =
      (k % 2 ? 2240 + random() * 350 : 1690 + random() * 180) + (angle > -0.18 && angle < 1.97 ? 1180 : 0)
    const size = 0.082 + random() * 0.135
    const range = offshore(angle, size, initial)
    const width = range * size
    const rise = range * (0.053 + random() * 0.061)
    const count = 34
    for (let j = 0; j <= count; j++) {
      for (let i = 0; i <= count; i++) {
        const u = (i * 2) / count - 1,
          v = (j * 2) / count - 1
        const ridge = 0.65 + 0.22 * Math.sin(u * 8 + k) + 0.14 * Math.sin(u * 19 + k - v * 3)
        const shape = 1 - u * u - v * v + 0.1 * Math.sin(u * 7.5 + v * 6 + k)
        const y = rise * (ridge * Math.max(0, shape) ** 1.4 - 0.05 + random() * 0.047)
        const x = u * width,
          z = range + v * width * 0.55
        const t = Math.min(1, y / rise)
        const index = island.point(
          x * Math.cos(angle) + z * Math.sin(angle),
          y,
          z * Math.cos(angle) - x * Math.sin(angle),
          t > 0.6 ? 0x547795 : 0x236474,
          0,
          1,
          0,
          random(),
        )
        if (i && j) {
          const above = index - count - 1
          const p = island.positions
          // Keep the whole shoreline, including the troughs between swells.
          if (Math.max(y, p[3 * index - 2], p[3 * above + 1], p[3 * above - 2]) >= -maxSwell)
            island.quad(index, index - 1, above - 1, above)
        }
      }
    }
    island.mesh("outer island", mist).freezeWorldMatrix()
  }
  return sky
}
