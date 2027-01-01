import type { Scene } from "@babylonjs/core/scene.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { common, shader, vertex } from "../../../rendering/shaders.js"
import { surface } from "../../../rendering/lighting.js"
import { districtDetail, lodRanges, type Detail } from "../../../rendering/lod.js"
import { pixelGrain, pixelOrigin, pixelProjection, tilePixels } from "../../../rendering/pixels.js"
import { meadowPatch, patchSize } from "./clumps.js"
import { meadowPaint } from "./paint.js"
import { thicketPatch, thicketSize } from "./thickets.js"
import type { PatchSampler } from "../../terrain/grid.js"

const grassVertex =
  common +
  vertex +
  `
attribute vec2 uv;
varying vec2 vDetail;
varying vec3 vRest;
uniform vec3 hero;
uniform float range;
uniform float thicketRange;
void main() {
  vec3 p = position;
  float t = color.a;
  // Short mown turf bends less than a wild tuft, even in the same gust.
  float trim = step(uv.y,-.9);
  float tall = step(3.5,uv.y);
  float bend = 1.-.69*trim-.29*tall;
  float wind = .48 + .4 * sin(p.x * .66 + p.z * .35 - time * 2.35)
    + .25 * sin(p.x * 1.24 - p.z * 1.8 - time * 3.3);
  p.x += t * t * wind * .19 * bend;
  p.z += t * t * .07 * sin(p.z * 2.75 - time * 2.) * bend;
  vec2 foot = p.xz - hero.xz;
  float crush = 1. - smoothstep(.12,.7,length(foot));
  p.xz += foot * t * crush;
  // Lower brush in the first metre around the camera's sight line. Stop
  // short of the player so plants keep their height beside the character.
  vec3 eye = p - cameraPosition;
  vec3 boom = hero + vec3(0.,1.3,0.) - cameraPosition;
  float along = clamp(dot(eye,boom)/max(.01,dot(boom,boom)),0.,.43);
  float lens = length(eye - boom * along * tall);
  float close = (1.-smoothstep(.45+.24*tall,1.3+.4*tall,lens)) * mix(1.,smoothstep(.5,1.5,length(foot)),tall);
  float limit = mix(range,thicketRange,tall);
  float fade = smoothstep(.62 * limit,limit,distance(hero,p));
  float drop = mix(1.75,3.1,tall);
  p.y -= t * ((.26 + 1.3*tall) * crush + .085 * wind * wind * bend + drop * close + mix(drop,.5,trim) * fade);
  vRest=position-${pixelOrigin};
  vDetail=vec2(uv.x,mix(uv.y,-1.-uv.y,trim)-4.*tall);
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
  meadowPaint +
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
  float grain=dot(tile,vec4(.07,.075,.072,.055));
  float close=1.-smoothstep(7.,20.,distance(cameraPosition,vPosition));
  float ridge=1.-smoothstep(.08,.29,abs(uv.x));
  // Folded leaves keep their width to the knee. Leave the sun-facing
  // margin open. Some shaded folds take the same ink as a short tuft.
  float edge=bladeInk(vDetail.x-.56*min(vColor.a/.56,(1.-vColor.a)/.44),vColor.a);
  if(vDetail.y>1.5){
    float pollen=1.-smoothstep(2.16,2.41,uv.y);
    col=mix(col,vec3(1.,.61,.12),.32*pollen);
    col+=vec3(.113,.079,.035)*ridge*close;
    light=.32+.67*light;
  } else {
    float tip=smoothstep(.51,1.,t);
    float veins=1.-smoothstep(.03,.15,abs(fract((uv.y-.19*abs(uv.x))*4.)-.5));
    float field=pasture(vRest.xz+${pixelOrigin}.xz,tile);
    float green=smoothstep(-.02,.13,vColor.g-vColor.r);
    col=mix(col,vec3(.436,.598,.22),.36*green*(1.-smoothstep(.4,.95,t)));
    col*=mix(vec3(.69,.81,.83),vec3(1.045,1.03,.94),t);
    col=mix(col,fieldColour(col,field),.22+.54*green);
    col+=vec3(.131,.114,.043)*close*(.59*ridge+.24*veins+.45*tip);
    col+=vec3(.061,.049,.013)*smoothstep(.53,.61,t+.14*tile.g);
    float shadow=1.-smoothstep(.24,.73,diffuse+.23*tile.a);
    col=mix(col,col*vec3(.36,.49,.64)+vec3(.01,.016,.058),edge*(.136+.56*shadow));
    float back=pow(max(0.,-dot(normalize(cameraPosition-vPosition),sun)),3.);
    col+=vec3(.22,.163,.045)*back*t;
  }
  col=litSurface(brushPaint(col,tile,.69)*(1.+grain),light,vPosition)*contact(vPosition);
  col+=firelight(vPosition)*.54;
  gl_FragColor=vec4(mist(col,vPosition),1.);
}
`

type Patch = { detail: Detail; mesh?: Mesh }
type Job = { key: number; x: number; z: number; distance: number; detail: Detail }

export function createMeadow(scene: Scene, software: boolean) {
  const material = shader(scene, "meadow breeze", grassVertex, grassFragment, ["uv"])
  const ranges = lodRanges("meadow", software)
  const thickets = lodRanges("thickets", software)
  material.setFloat("range", ranges.middle)
  material.setFloat("thicketRange", thickets.middle)
  material.setTexture("grassPixels", pixelGrain(scene))
  const grass = streamPatches("wild grass", material, software, patchSize, ranges, meadowPatch)
  const brush = streamPatches("thicket", material, software, thicketSize, thickets, thicketPatch)
  function update(x: number, z: number, sample?: PatchSampler) {
    grass(x, z, sample)
    brush(x, z, sample)
  }
  return { material, update }
}

function streamPatches(
  name: string,
  material: ReturnType<typeof shader>,
  software: boolean,
  size: number,
  ranges: ReturnType<typeof lodRanges>,
  build: typeof meadowPatch,
) {
  // Stream only the meadow around the local traveler. Seeds keep every return visit identical.
  const tiles = new Map<number, Patch>()
  const reach = Math.ceil((ranges.middle + ranges.retain.middle) / size) + 1
  const pending: Job[] = []
  let lastX = Infinity,
    lastZ = Infinity
  function update(x: number, z: number, sample?: PatchSampler) {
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
    // Start with the plants inside the fade band and one full ring of
    // neighbours. Distant patches and later crossings arrive one per frame.
    const initial = Math.max(ranges.near + size, ranges.middle * 0.62)
    while (pending.length) {
      const job = pending.pop()!
      const level = job.detail === 2 ? (software ? "light" : "near") : "middle"
      const g = build(job.x, job.z, level, software, sample)
      const mesh = g.indices.length ? g.mesh(name + " " + level, material) : undefined
      mesh?.freezeWorldMatrix()
      tiles.get(job.key)?.mesh?.dispose()
      tiles.set(job.key, { detail: job.detail, mesh })
      if (!first || pending[pending.length - 1]?.distance > initial) break
    }
  }
  return update
}
