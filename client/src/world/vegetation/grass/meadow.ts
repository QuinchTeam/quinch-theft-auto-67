import type { Scene } from "@babylonjs/core/scene.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { common, shader, vertex } from "../../../rendering/shaders.js"
import { surface } from "../../../rendering/lighting.js"
import { districtDetail, lodRanges, type Detail } from "../../../rendering/lod.js"
import { pixelGrain, pixelOrigin, pixelProjection, tilePixels } from "../../../rendering/pixels.js"
import { meadowPatch, patchSize } from "./clumps.js"

const grassVertex =
  common +
  vertex +
  `
attribute vec2 uv;
varying vec2 vDetail;
varying vec3 vRest;
uniform vec3 hero;
uniform float range;
void main() {
  vec3 p = position;
  float t = color.a;
  // Short mown turf bends less than a wild tuft, even in the same gust.
  float trim = step(uv.y,-.9);
  float bend = mix(1.,.31,trim);
  float wind = .48 + .4 * sin(p.x * .66 + p.z * .35 - time * 2.35)
    + .25 * sin(p.x * 1.24 - p.z * 1.8 - time * 3.3);
  p.x += t * t * wind * .19 * bend;
  p.z += t * t * .07 * sin(p.z * 2.75 - time * 2.) * bend;
  vec2 foot = p.xz - hero.xz;
  float crush = 1. - smoothstep(.12,.7,length(foot));
  p.xz += foot * t * crush;
  // Keep petals out of the lens when looking up from the foot of a landmark.
  float close = 1. - smoothstep(.45,1.3,distance(cameraPosition,p));
  float fade = smoothstep(.62 * range,range,distance(hero,p));
  p.y -= t * (.26 * crush + .085 * wind * wind * bend + 1.75 * close + mix(1.75,.5,trim) * fade);
  vRest=position-${pixelOrigin};
  vDetail=vec2(uv.x,mix(uv.y,-1.-uv.y,trim));
  vColor = color;
  vNormal = normalize(normal);
  vPosition = p;
  gl_Position = viewProjection * vec4(p,1.);
}
`

const grassFragment =
  common +
  surface +
  pixelProjection +
  `
varying vec2 vDetail;
varying vec3 vRest;
uniform sampler2D grassPixels;
void main() {
  vec2 plane=surfacePlane(vRest);
  vec4 tile=texture2D(grassPixels,plane/${tilePixels}.)-.5;
  vec2 delta=pixelOffset(plane);
  vec2 uv=vDetail+dFdx(vDetail)*delta.x+dFdy(vDetail)*delta.y;
  vec3 n=normalize(vNormal+clamp(dFdx(vNormal)*delta.x+dFdy(vNormal)*delta.y,vec3(-.18),vec3(.18)));
  vec3 col=vColor.rgb+clamp(dFdx(vColor.rgb)*delta.x+dFdy(vColor.rgb)*delta.y,vec3(-.09),vec3(.09));
  float t=clamp(vColor.a+dFdx(vColor.a)*delta.x+dFdy(vColor.a)*delta.y,0.,1.);
  float diffuse=dot(n,sun);
  float light=(.52+.22*t+.21*max(0.,diffuse))*groundShade(vPosition);
  float grain=dot(tile,vec4(.16,.18,.14,.055));
  float close=1.-smoothstep(7.,20.,distance(cameraPosition,vPosition));
  float ridge=1.-smoothstep(.08,.29,abs(uv.x));
  if(vDetail.y>1.5){
    float pollen=1.-smoothstep(2.16,2.41,uv.y);
    col=mix(col,vec3(1.,.61,.12),.32*pollen);
    col+=vec3(.113,.079,.035)*ridge*close;
    light=.32+.67*light;
  } else {
    float tip=smoothstep(.51,1.,t);
    float veins=1.-smoothstep(.03,.15,abs(fract((uv.y-.19*abs(uv.x))*4.)-.5));
    col*=mix(vec3(.42,.62,.74),vec3(1.13,1.09,.94),t);
    col+=vec3(.162,.153,.051)*close*(.62*ridge+.25*veins+.49*tip);
    float back=pow(max(0.,-dot(normalize(cameraPosition-vPosition),sun)),3.);
    col+=vec3(.22,.163,.045)*back*t;
  }
  col=sunlight(col*(1.+grain),light)*contact(vPosition);
  col+=firelight(vPosition)*.54;
  gl_FragColor=vec4(mist(col,vPosition),1.);
}
`

type Patch = { detail: Detail; mesh?: Mesh }
type Job = { key: number; x: number; z: number; distance: number; detail: Detail }

export function createMeadow(scene: Scene, software: boolean) {
  const material = shader(scene, "meadow breeze", grassVertex, grassFragment, ["uv"])
  const ranges = lodRanges("meadow", software)
  material.setFloat("range", ranges.middle)
  material.setTexture("grassPixels", pixelGrain(scene))
  const size = patchSize
  // Stream only the meadow around the local traveler. Seeds keep every return visit identical.
  const tiles = new Map<number, Patch>()
  const reach = Math.ceil((ranges.middle + ranges.retain.middle) / size) + 1
  const pending: Job[] = []
  let lastX = Infinity,
    lastZ = Infinity
  function update(x: number, z: number) {
    const first = lastX === Infinity
    if (Math.hypot(x - lastX, z - lastZ) > 1) {
      lastX = x
      lastZ = z
      const col = Math.floor(x / size),
        row = Math.floor(z / size)
      pending.length = 0
      const visible = new Set<number>()
      for (let i = col - reach; i <= col + reach; i++)
        for (let j = row - reach; j <= row + reach; j++) {
          const px = (i + 0.5) * size,
            pz = (j + 0.5) * size
          const distance = Math.hypot(
            Math.max(0, Math.abs(x - px) - size / 2),
            Math.max(0, Math.abs(z - pz) - size / 2),
          )
          const key = i * 512 + j
          const previous = tiles.get(key)?.detail ?? 0
          const detail = districtDetail(ranges, distance, previous)
          if (!detail) continue
          visible.add(key)
          if (detail !== previous) pending.push({ key, x: px, z: pz, distance, detail })
        }
      for (const [key, tile] of tiles)
        if (!visible.has(key)) {
          tile.mesh?.dispose()
          tiles.delete(key)
        }
      pending.sort((a, b) => b.distance - a.distance)
    }
    // Build the first view immediately. Later strips arrive one patch per frame
    // while still outside the visible grass, keeping the cost of a crossing bounded.
    while (pending.length) {
      const job = pending.pop()!
      const level = job.detail === 2 ? (software ? "light" : "near") : "middle"
      const g = meadowPatch(job.x, job.z, level, software)
      const mesh = g.indices.length ? g.mesh("wild grass " + level, material) : undefined
      mesh?.freezeWorldMatrix()
      tiles.get(job.key)?.mesh?.dispose()
      tiles.set(job.key, { detail: job.detail, mesh })
      if (!first) break
    }
  }
  return { material, update }
}
