import "@babylonjs/core/Meshes/thinInstanceMesh.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { surface } from "../../../rendering/lighting.js"
import { lodRanges } from "../../../rendering/lod.js"
import { pixelGrain, pixelOrigin, pixelProjection, tilePixels } from "../../../rendering/pixels.js"
import { common, shader, vertex } from "../../../rendering/shaders.js"
import type { PatchSampler } from "../../terrain/grid.js"
import { coverForms, coverPatch, coverSize, type CoverKind } from "./litter.js"

const coverVertex =
  common +
  vertex +
  `
#ifdef THIN_INSTANCES
attribute vec4 world0, world1, world2, world3;
attribute vec4 instanceColor;
#endif
uniform float coverRange;
uniform vec3 hero;
varying vec3 vRest;
void main() {
#ifdef THIN_INSTANCES
  vec3 root=world3.xyz;
  mat3 basis=mat3(world0.xyz,world1.xyz,world2.xyz);
  vec3 offset=basis*position;
  vRest=root-${pixelOrigin}+offset;
  // Smaller specimens disappear first, thinning each cluster gradually.
  float range=coverRange*instanceColor.a;
  float scale=1.-smoothstep(.72*range,range,distance(cameraPosition,root));
  vec3 p=root+scale*offset;
  float gust=sin(dot(root.xz,vec2(.66,.35))-time*2.35);
  p.x+=.068*color.a*scale*gust;
  p.y-=.17*color.a*scale*(1.-smoothstep(.15,.67,distance(hero.xz,root.xz)));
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
  `
varying vec3 vRest;
uniform sampler2D coverPixels;
void main() {
  vec2 plane=surfacePlane(vRest);
  vec4 grain=texture2D(coverPixels,plane/${tilePixels}.)-.5;
  vec2 delta=pixelOffset(plane);
  vec3 pigment=vColor.rgb+clamp(dFdx(vColor.rgb)*delta.x+dFdy(vColor.rgb)*delta.y,vec3(-.1),vec3(.1));
  pigment*=1.+dot(grain,vec4(.21,.18,.1,.05));
  float light=(.52+.32*max(0.,dot(normalize(vNormal),sun))+.12*vColor.a)*groundShade(vPosition);
  vec3 color=litSurface(pigment,light,vPosition)*contact(vPosition)+firelight(vPosition)*.42;
  gl_FragColor=vec4(mist(color,vPosition),1.);
}
`

type Patch = ReturnType<typeof coverPatch>
type Tile = { key: number; x: number; z: number; distance: number }

// One reusable draw per silhouette, independent of the number of active
// tiles. Only upload a new set of transforms when a tile enters or leaves.
function instances(kind: CoverKind, material: ReturnType<typeof shader>) {
  const mesh = coverForms[kind]().mesh("ground cover " + kind, material)
  mesh.freezeWorldMatrix()
  mesh.setEnabled(false)
  // The entire batch follows the camera. Avoid recomputing a bounding box
  // from thousands of matrices on every strip crossing.
  mesh.alwaysSelectAsActiveMesh = true
  mesh.doNotSyncBoundingInfo = true
  let matrices = new Float32Array(0),
    colors = new Float32Array(0)
  return (patches: Map<number, Patch>) => {
    let count = 0
    for (const patch of patches.values()) count += patch[kind].matrices.length / 16
    const grow = count * 16 > matrices.length
    if (grow) {
      const capacity = Math.max(128, count, matrices.length / 8)
      matrices = new Float32Array(capacity * 16)
      colors = new Float32Array(capacity * 4)
    }
    let offset = 0
    for (const patch of patches.values()) {
      const batch = patch[kind]
      matrices.set(batch.matrices, offset * 16)
      colors.set(batch.colors, offset * 4)
      offset += batch.matrices.length / 16
    }
    if (grow) {
      mesh.thinInstanceSetBuffer("matrix", matrices, 16, false)
      mesh.thinInstanceSetBuffer("color", colors, 4, false)
    }
    mesh.thinInstanceCount = count
    if (count && !grow) {
      mesh.thinInstanceBufferUpdated("matrix")
      mesh.thinInstanceBufferUpdated("color")
    }
    mesh.setEnabled(count > 0)
  }
}

export function createGroundCover(scene: Scene, software: boolean) {
  const material = shader(scene, "instanced ground cover", coverVertex, coverFragment)
  const { near, retain } = lodRanges("meadow", software)
  const range = near + retain.near
  material.setFloat("coverRange", range)
  material.setTexture("coverPixels", pixelGrain(scene))
  const draws = (Object.keys(coverForms) as CoverKind[]).map((kind) => instances(kind, material))
  const tiles = new Map<number, Patch>()
  const pending: Tile[] = []
  const reach = Math.ceil((range + 3) / coverSize)
  let lastX = Infinity,
    lastZ = Infinity
  function update(x: number, z: number, sample: PatchSampler) {
    const camera = scene.activeCamera?.position
    if (camera && Math.hypot(camera.x - x, camera.z - z) < 20) {
      x = camera.x
      z = camera.z
    }
    let changed = false
    if (Math.hypot(x - lastX, z - lastZ) > 2.5) {
      lastX = x
      lastZ = z
      pending.length = 0
      const active = new Set<number>()
      const col = Math.floor(x / coverSize),
        row = Math.floor(z / coverSize)
      for (let i = col - reach; i <= col + reach; i++)
        for (let j = row - reach; j <= row + reach; j++) {
          const px = (i + 0.5) * coverSize,
            pz = (j + 0.5) * coverSize
          const distance = Math.hypot(
            Math.max(0, Math.abs(x - px) - coverSize / 2),
            Math.max(0, Math.abs(z - pz) - coverSize / 2),
          )
          if (distance > range + 3) continue
          const key = i * 1024 + j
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
    const tile = pending.pop()
    if (tile) {
      tiles.set(tile.key, coverPatch(tile.x, tile.z, sample(tile.x, tile.z, coverSize / 2 + 0.2)))
      changed = true
    }
    if (changed) for (const draw of draws) draw(tiles)
  }
  return { material, update }
}
