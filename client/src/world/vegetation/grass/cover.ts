import "@babylonjs/core/Meshes/thinInstanceMesh.js"
import type { Scene } from "@babylonjs/core/scene.js"
import type { Position } from "../../../../../shared/actions.js"
import { surface } from "../../../rendering/lighting.js"
import { lodRanges } from "../../../rendering/lod.js"
import { pixelGrain, pixelOrigin, pixelProjection, tilePixels } from "../../../rendering/pixels.js"
import { common, shader, vertex } from "../../../rendering/shaders.js"
import type { PatchSampler } from "../../terrain/grid.js"
import {
  coverForms, coverPatch, coverSize, cropPatch, scrubPatch, tuftPatch, tuftSize, type Batch, type CoverKind,
} from "./litter.js"
import { meadowPaint } from "./paint.js"
import { grassShade } from "./shade.js"
import { thicketSize } from "./thickets.js"
import { plantRadius, PlantView } from "./view.js"

const coverVertex =
  common +
  vertex +
  `
#ifdef THIN_INSTANCES
attribute vec4 world0, world1, world2, world3;
attribute vec4 instanceColor;
#endif
attribute vec2 uv;
varying vec2 vBlade;
uniform float coverRange;
uniform float tuftRange;
uniform vec3 hero;
varying vec3 vRest;
void main() {
#ifdef THIN_INSTANCES
  vec3 root=world3.xyz;
  mat3 basis=mat3(world0.xyz,world1.xyz,world2.xyz);
  vec3 offset=basis*position;
  vRest=root-${pixelOrigin}+offset;
  vBlade=uv;
  // Smaller specimens disappear first, thinning each cluster gradually.
  // A negative range weight marks grass. Keep it around the player's
  // feet even when the camera zooms back or orbits to the other side.
  bool grass=instanceColor.a<0.;
  float range=grass ? -tuftRange*instanceColor.a : coverRange*instanceColor.a;
  float away=distance(grass ? hero : cameraPosition,root);
  float scale=1.-smoothstep(.72*range,range,away);
  // The outer rings rise while the finer tufts inside them sink.
  if(grass && range>tuftRange) scale*=smoothstep(.2*range,.42*range,away);
  vec3 p=root+scale*offset;
  p.y+=dot(vec2(world0.w,world2.w),(p.xz-root.xz)*(p.xz-root.xz));
  float gust=sin(dot(root.xz,vec2(.66,.35))-time*2.35);
  float sway=color.a*scale*(grass ? basis[1].y : 1.);
  p.x+=.068*sway*gust;
  // Bend short tips away from the foot without burying the whole tuft.
  vec2 foot=root.xz-hero.xz;
  float press=sway*(1.-smoothstep(.12,.57,length(foot)));
  if(grass) p.xz+=.28*foot*press;
  p.y-=(grass ? min(.14,.57*position.y) : .17)*press;
  vPosition=p;
  vColor=vec4(color.rgb*instanceColor.rgb,color.a);
  // Inverse transpose for the sheared terrain basis, up to normalization.
  vNormal=normalize(cross(basis[1],basis[2])*normal.x+
    cross(basis[2],basis[0])*normal.y+cross(basis[0],basis[1])*normal.z);
  gl_Position=viewProjection*vec4(p,1.);
#else
  gl_Position=vec4(2.,2.,2.,1.);
#endif
}
`

const coverFragment =
  common +
  surface +
  pixelProjection +
  meadowPaint +
  `
varying vec3 vRest;
varying vec2 vBlade;
uniform sampler2D coverPixels;
void main() {
  vec2 plane=surfacePlane(vRest);
  vec4 grain=texture2D(coverPixels,plane/${tilePixels}.)-.5;
  vec2 delta=pixelOffset(plane);
  vec3 pigment=vColor.rgb+clamp(dFdx(vColor.rgb)*delta.x+dFdy(vColor.rgb)*delta.y,vec3(-.1),vec3(.1));
  float t=vColor.a;
  float edge=bladeInk(vBlade.x,t);
  if(abs(vBlade.y)>.5) {
    vec2 p=vRest.xz+${pixelOrigin}.xz;
    float field=pasture(p,grain);
    float grass=1.-step(1.5,abs(vBlade.y));
    // Keep the planted rows' own colour. Short grass borrows more of the
    // ground wash at its foot and catches a broken stroke across its tips.
    pigment=mix(pigment,vec3(.417,.568,.21),grass*(.6+.13*(1.-smoothstep(.06,.59,t))));
    pigment=mix(pigment,fieldColour(pigment,field),.36+.64*grass);
    pigment+=vec3(.047,.041,.012)*smoothstep(.56,.67,t+.14*grain.g);
    vec3 ink=pigment*vec3(.29,.39,.56)+vec3(.01,.018,.061);
    pigment=mix(pigment,ink,(.81-.28*field)*edge*step(.5,vBlade.y));
  }
  pigment*=1.+dot(grain,vec4(.09,.084,.062,.05));
  pigment=brushPaint(pigment,grain,.75);
  float light=(.65+.185*max(0.,dot(normalize(vNormal),sun))+.109*t)*groundShade(vPosition);
  vec3 color=litSurface(pigment,light,vPosition)*contact(vPosition)+firelight(vPosition)*.42;
  gl_FragColor=vec4(mist(color,vPosition),1.);
}
`

// The land under a far tile can still be on its way from the worker.
type DistantSampler = (...at: Parameters<PatchSampler>) => ReturnType<PatchSampler> | undefined
type Tile = { key: number; x: number; z: number; distance: number }
// Litter follows the camera. Everything else fades around the player's feet.
const isPlant = (kind: CoverKind) => !["pebble", "weed", "leaf"].includes(kind)

// One reusable draw per silhouette, independent of the number of active
// tiles. Repack on tile changes or when the camera leaves the padded view.
// The dense grass batches also drop out-of-range roots at each movement step.
function instances<K extends CoverKind>(
  kind: K, material: ReturnType<typeof shader>, range: number, step: number,
) {
  const form = coverForms[kind]()
  const radius = plantRadius(form.positions)
  const mesh = form.mesh("ground cover " + kind, material)
  mesh.freezeWorldMatrix()
  mesh.setEnabled(false)
  // The entire batch follows the camera. Avoid recomputing a bounding box
  // from thousands of matrices on every strip crossing.
  mesh.alwaysSelectAsActiveMesh = true
  mesh.doNotSyncBoundingInfo = true
  let matrices = new Float32Array(0),
    colors = new Float32Array(0)
  return (patches: Map<number, Record<K, Batch>>, focus: Position, view?: PlantView) => {
    let total = 0
    for (const patch of patches.values()) total += patch[kind].matrices.length / 16
    const grow = total * 16 > matrices.length
    if (grow) {
      const capacity = Math.max(128, total, matrices.length / 8)
      matrices = new Float32Array(capacity * 16)
      colors = new Float32Array(capacity * 4)
    }
    let count = 0
    for (const patch of patches.values()) {
      const batch = patch[kind]
      if (!isPlant(kind)) {
        matrices.set(batch.matrices, count * 16)
        colors.set(batch.colors, count * 4)
        count += batch.matrices.length / 16
        continue
      }
      // Skip fans that will stay faded until the next movement update.
      // Keep one step of slack so the shader always finishes the fade.
      for (let m = 0, c = 0; m < batch.matrices.length; m += 16, c += 4) {
        const dx = batch.matrices[m + 12] - focus.x
        const dy = batch.matrices[m + 13] - focus.y
        const dz = batch.matrices[m + 14] - focus.z
        const fade = range * Math.abs(batch.colors[c + 3])
        const outer = fade + step, inner = fade > range ? Math.max(0, 0.2 * fade - step) : 0
        const distance2 = dx * dx + dy * dy + dz * dz
        if (distance2 > outer * outer || distance2 < inner * inner) continue
        if (view && !view.includes(dx, dy, dz, radius(batch.matrices, m))) continue
        for (let j = 0; j < 16; j++) matrices[16 * count + j] = batch.matrices[m + j]
        for (let j = 0; j < 4; j++) colors[4 * count + j] = batch.colors[c + j]
        count++
      }
    }
    if (grow) {
      mesh.thinInstanceSetBuffer("matrix", matrices, 16, false)
      mesh.thinInstanceSetBuffer("color", colors, 4, false)
    }
    mesh.thinInstanceCount = count
    if (count && !grow) {
      mesh.thinInstanceBufferUpdated("matrix")
      mesh.thinInstancePartialBufferUpdate("color", count, 0)
    }
    mesh.setEnabled(count > 0)
  }
}

function stream<K extends CoverKind>(
  material: ReturnType<typeof shader>,
  kinds: K[],
  size: number,
  range: number,
  build: (x: number, z: number, ground: ReturnType<PatchSampler>) => Record<K, Batch>,
  onSurvey?: (tiles: ReadonlyMap<number, Record<K, Batch>>, focus: Position, changed: boolean) => void,
  tuftRange = range,
) {
  const grass = kinds.some(isPlant)
  const step = grass ? size / 10 : size / 4
  const draws = kinds.map((kind) => instances(kind, material, tuftRange, step))
  const tiles = new Map<number, Record<K, Batch>>()
  const pending: Tile[] = []
  const radius = range + size * 0.3
  const reach = Math.ceil(radius / size)
  let focus: Position = { x: Infinity, y: Infinity, z: Infinity }
  const scene = material.getScene()
  const view = grass ? new PlantView(range + step) : undefined
  let dirty = false
  // Babylon has updated the orbit, the scope FOV and the frustum planes
  // here. Keep the root shadow atlas independent of camera orientation.
  if (view) scene.onBeforeCameraRenderObservable.add(() => {
    if (!Number.isFinite(focus.x) || !view.update(scene.frustumPlanes, focus, dirty)) return
    for (const draw of draws) draw(tiles, focus, view)
    dirty = false
  })
  return ({ x, y, z }: Position, sample: DistantSampler, until?: number) => {
    let changed = false
    const moved = Math.hypot(x - focus.x, grass ? y - focus.y : 0, z - focus.z) > step
    if (moved) {
      focus = { x, y, z }
      pending.length = 0
      const active = new Set<number>()
      const col = Math.floor(x / size),
        row = Math.floor(z / size)
      for (let i = col - reach; i <= col + reach; i++)
        for (let j = row - reach; j <= row + reach; j++) {
          const px = (i + 0.5) * size,
            pz = (j + 0.5) * size
          const distance = Math.hypot(
            Math.max(0, Math.abs(x - px) - size / 2),
            Math.max(0, Math.abs(z - pz) - size / 2),
          )
          if (distance > radius) continue
          const key = i * 2048 + j
          active.add(key)
          if (!tiles.has(key)) pending.push({ key, x: px, z: pz, distance })
        }
      for (const key of tiles.keys())
        if (!active.has(key)) {
          tiles.delete(key)
          changed = true
        }
      pending.sort((a, b) => b.distance - a.distance)
    }
    // Split the initial survey and new strips over frames, closest first.
    while (pending.length && (until === undefined || performance.now() < until)) {
      const tile = pending[pending.length - 1]
      const ground = sample(tile.x, tile.z, size * 0.6 + 1)
      if (!ground) break
      pending.pop()
      tiles.set(tile.key, build(tile.x, tile.z, ground))
      changed = true
      if (until === undefined) break
    }
    if (changed || (grass && moved)) {
      onSurvey?.(tiles, focus, changed)
      dirty = true
      if (!view || !scene.activeCamera) for (const draw of draws) draw(tiles, focus)
    }
  }
}

export function createGroundCover(scene: Scene, software: boolean) {
  const material = shader(scene, "instanced ground cover", coverVertex, coverFragment, ["uv"])
  const { near, middle, retain } = lodRanges("meadow", software)
  const range = near + retain.near
  const tuftRange = software ? 7 : 12
  material.setFloat("coverRange", range)
  material.setFloat("tuftRange", tuftRange)
  material.setTexture("coverPixels", pixelGrain(scene))
  const shade = grassShade(scene, tuftRange)
  const grass = stream(
    material, ["grass"], tuftSize, tuftRange,
    (x, z, ground) => tuftPatch(x, z, ground, software),
    shade.update,
  )
  // Each ring out doubles its tiles, its range and the width of its plants.
  // The same number of them then fills the same share of the screen. Brush
  // and crops rise over the distance where their near plants sink.
  const ring = <K extends CoverKind>(
    kind: K, size: number, range: number, build: (x: number, z: number, ground: ReturnType<PatchSampler>) => Record<K, Batch>,
  ) => ({ range, update: stream(material, [kind], size, range, build, undefined, tuftRange) })
  const thickets = lodRanges("thickets", software).middle / 0.84, rows = middle / 0.84
  const rings = software ? [] : [
    ...[1, 2, 3, 4].map((level) => ring("sward", tuftSize * 2 ** level, tuftRange * 2 ** level,
      (x, z, ground) => ({ sward: tuftPatch(x, z, ground, software, level).grass }))),
    ...[2, 4, 8].flatMap((scale) => [
      ring("scrub", thicketSize * scale, thickets * scale,
        (x, z, ground) => scrubPatch(x, z, ground, scale, (thickets * scale) / tuftRange)),
      ring("crop", 20 * scale, rows * scale,
        (x, z, ground) => cropPatch(x, z, ground, scale, (rows * scale) / tuftRange)),
    ]),
  ].sort((a, b) => a.range - b.range)
  const litter = stream(material, ["pebble", "weed", "leaf"], coverSize, range, coverPatch)
  function update(hero: Position, sample: PatchSampler, distant: DistantSampler = sample) {
    grass(hero, sample)
    // A long strip can enter every ring at once. Share a slice of each frame,
    // nearest ring first.
    // shortcut: at 60 fps the horizon takes up to 5 s to fill after a respawn,
    // raise the slice if that shows.
    const until = performance.now() + 2
    for (const ring of rings) ring.update(hero, distant, until)
    const camera = scene.activeCamera?.position
    litter(camera && Math.hypot(camera.x - hero.x, camera.z - hero.z) < 20 ? camera : hero, sample)
  }
  return { material, update, shade }
}
