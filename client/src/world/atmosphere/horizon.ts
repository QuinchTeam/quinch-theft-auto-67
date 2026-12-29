import type { Scene } from "@babylonjs/core/scene.js"
import { Constants } from "@babylonjs/core/Engines/constants.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import { randomSequence } from "../../../../shared/terrain.js"
import { swimBoundary } from "../../../../shared/geography.js"
import { Geometry, TAU } from "../../rendering/geometry.js"
import { common, shader, vertex, landscapeVertex } from "../../rendering/shaders.js"
import { surface } from "../../rendering/lighting.js"
import { pixelSampling } from "../../rendering/pixels.js"
import { cloudHeight, cloudPixels, cloudWidth } from "./clouds.js"
import { cityHaze, skyFragment } from "./sky.js"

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
      `
  varying vec3 bearing;
  void main() {
    vPosition = position;
    vec2 forward = normalize(vec2(viewProjection[0].w,viewProjection[2].w));
    bearing = vec3(forward,atan(forward.x,forward.y));
    gl_Position = viewProjection * vec4(cameraPosition + position, 1.);
  }
  `,
    common + skyFragment,
  )
  const clouds = RawTexture.CreateRGBATexture(cloudPixels(), cloudWidth, cloudHeight, scene, true, false, pixelSampling)
  clouds.name = "cloud layers"
  clouds.wrapU = clouds.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE
  sky.setTexture("cloudMap", clouds)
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
      vec3 col = vColor.rgb * mix(vec3(.13,.18,.35),vec3(1.),cycle.x);
      col += mix(vec3(.024,.03,.067),vec3(.21,.23,.14),cycle.x) * max(0.,dot(n,sun));
      col += .045 * vColor.a * cycle.x;
      float fog = 1. - exp(-.00083 * length(cameraPosition-vPosition));
      fog = mix(fog, 0.88, 0.5 * exp(-max(0.,vPosition.y) * .33));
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
        if (i && j) island.quad(index, index - 1, index - count - 2, index - count - 1)
      }
    }
    island.mesh("outer island", mist).freezeWorldMatrix()
  }
  return sky
}
