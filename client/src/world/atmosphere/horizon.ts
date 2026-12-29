import type { Scene } from "@babylonjs/core/scene.js"
import { randomSequence } from "../../../../shared/terrain.js"
import { swimBoundary } from "../../../../shared/geography.js"
import { manilaBounds } from "../../../../shared/metro/roads.js"
import { Geometry, TAU } from "../../rendering/geometry.js"
import { common, shader, vertex, landscapeVertex } from "../../rendering/shaders.js"
import { surface } from "../../rendering/lighting.js"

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

const { west, east, south, north } = manilaBounds

export function createHorizon(scene: Scene) {
  const sky = shader(
    scene,
    "daylight",
    common +
      vertex +
      `
  void main() {
    vPosition = position;
    gl_Position = viewProjection * vec4(cameraPosition + position, 1.);
  }
  `,
    common +
      `
  varying vec3 vPosition;
  float cloud(vec2 uv) {
    return noise(uv) * .57 + noise(uv * 2.27) * .24 + noise(uv * 4.71) * .13 + noise(uv * 10.8) * .06;
  }
  void main() {
    vec3 ray = normalize(vPosition);
    if (waterFog.w > .0001) {
      gl_FragColor = vec4(waterFog.rgb, 1.);
      return;
    }
    float h = max(.0, ray.y);
    vec2 bound = min(cameraPosition.xz - vec2(${west}., ${south}.), vec2(${east}., ${north}.) - cameraPosition.xz);
    float smoke = smoothstep(-52.,105.,min(bound.x,bound.y)) * (1. - smoothstep(75.,418.,cameraPosition.y));
    float mill = 1. - smoothstep(-1330.,-945.,cameraPosition.x);
    vec3 col = mix(haze, vec3(.233,.696,.938), smoothstep(0., .30, h));
    col = mix(col, vec3(.075,.32,.72), smoothstep(.24,1.,h));
    float glow = max(0., dot(ray, sun));
    vec3 horizon = mix(vec3(.819,.486,.554),vec3(.937,.581,.275),mill);
    vec3 smog = mix(horizon,vec3(.25,.233,.48),smoothstep(.045,.53,h));
    smog = mix(smog,vec3(.052,.177,.302),smoothstep(.51,.94,h));
    col = mix(col,smog,smoke*.91);
    col += vec3(1., .86, .46) * (0.38 * pow(glow, 13.) + 0.6 * pow(glow, 260.));
    col = mix(col, vec3(1.,1.,.89), smoothstep(.9982,.9986,glow));
    if (h > 0.014) {
      vec2 uv = ray.xz / (h + .105) * 1.65 + vec2(time * .011 + 5., 0.43);
      float field = cloud(uv);
      float cover = smoothstep(.49,.53,field) * smoothstep(.014,.115,h);
      vec3 shade = mix(vec3(.65,.818,.935), vec3(1.,.994,.899), smoothstep(.47,.65,field));
      vec3 soot = mix(vec3(.17,.195,.341),vec3(.487,.353,.434),smoothstep(.47,.76,field));
      soot += horizon * (.41 + .38*mill) * (1.-smoothstep(.04,.61,h));
      shade = mix(shade,soot,smoke*.91);
      float edge = smoothstep(.05, .17, field - cloud(uv + vec2(-.12,.06)));
      shade += vec3(.31,.23,.13) * edge;
      col = mix(col, shade, cover * .96);
      col += .035 * smoothstep(.38,.68,noise(uv * vec2(.41,2.7)+11.));
    }
    gl_FragColor = vec4(mix(col,vec3(.78,.824,.86),mountainCloud()*.935),1.);
  }
  `,
  )
  const dome = new Geometry()
  dome.oval([0, 0, 0], [5400, 5400, 5400], 0xffffff, 24)
  dome.mesh("sky", sky).alwaysSelectAsActiveMesh = true

  const mist = shader(
    scene,
    "sea mist",
    landscapeVertex,
    common +
      surface +
      `
    void main() {
      if (waterFog.w > .0001) discard;
      vec3 n = normalize(cross(dFdx(vPosition),dFdy(vPosition)));
      if(n.y < 0.) n = -n;
      vec3 col = vColor.rgb + vec3(.21,.23,.14) * max(0., dot(n, sun)) + .045 * vColor.a;
      float fog = 1. - exp(-.00083 * length(cameraPosition-vPosition));
      fog = mix(fog, 0.88, 0.5 * exp(-max(0.,vPosition.y) * .33));
      gl_FragColor = vec4(mix(col, haze, fog), 1.);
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
