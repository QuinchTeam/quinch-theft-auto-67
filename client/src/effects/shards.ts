import "@babylonjs/core/Meshes/thinInstanceMesh.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import type { Scene } from "@babylonjs/core/scene.js"
import type { Position } from "../../../shared/actions.js"
import { Geometry } from "../rendering/geometry.js"
import { shader, vertex } from "../rendering/shaders.js"
import { pixelLight } from "./strokes.js"

const lifetime = 0.43
export const shardLimit = 2048
const stride = 16

// The two four-sided cones share a waist and both tips. Velocity, basis,
// birth, length and paint fit in Babylon's four instance attributes.
function diamond() {
  const g = new Geometry()
  for (const s of [1, -1]) {
    g.point(s, 0, 0, 0)
    g.point(0, s, 0, 0)
  }
  g.point(0, 0, 1, 0)
  g.point(0, 0, -0.56, 0)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    g.indices.push(i, j, 4, j, i, 5)
  }
  return g
}

function shardPaint(scene: Scene) {
  const material = shader(scene, "impact shards", "precision highp float;" + vertex + `
#ifdef THIN_INSTANCES
  attribute vec4 world0, world1, world2, world3;
#endif
  uniform float time;
  void main() {
#ifdef THIN_INSTANCES
    float t=clamp((time-world0.w)/${lifetime},0.,1.);
    vec3 c=mod(floor(world1.w/vec3(65536.,256.,1.)),256.)/255.;
    vec3 p;
    if(world2.w<0.){
      // Three short, stationary rays form the impact star. It clears
      // before the flying sparks so the struck target stays readable.
      t=min(t*2.72,1.);
      p=position*vec3(.135,.135,position.z<0. ? 1.65 : 1.);
      if(world3.w==1.) p=p.yzx;
      if(world3.w==2.) p=p.zxy;
      p=world3.xyz-p*world2.w*(1.-t*t);
      c=mix(vec3(1.),c,min(1.,abs(position.z)*2.));
    } else {
      p=world0.xyz*position.x+world1.xyz*position.y+world2.xyz*position.z*world2.w;
      p=world3.xyz+p*(1.-t*t)+world2.xyz*t*(2.-t);
      p.y-=.36*t*t;
      if(world2.w>.05) c=mix(c,vec3(1.),position.z>0. ? .82 : 0.);
    }
    vColor=vec4(c,1.-smoothstep(.22,.98,t));
    gl_Position=viewProjection*vec4(p,1.);
#else
    gl_Position=vec4(2.,2.,2.,1.);
#endif
  }
  `, pixelLight)
  material.alpha = 0.99
  return material
}

export function createShards(scene: Scene) {
  const particles = new Float32Array(stride * shardLimit)
  let mesh: Mesh | undefined, paint: ReturnType<typeof shardPaint> | undefined
  let count = 0, dirty = false

  function drop(n: number) {
    particles.copyWithin(0, n * stride, count * stride)
    count -= n
    dirty = true
  }

  // Each shard uses one velocity shared by its vertices. Short dust flakes and
  // long diamond flashes are animated in the same draw call.
  function burst(at: Position, color: number, size: number, amount: number, dust: boolean, time: number) {
    amount = Math.min(amount, shardLimit)
    if (count + amount > shardLimit) drop(count + amount - shardLimit)
    const width = Math.sqrt(size)
    for (let i = 0; i < amount; i++) {
      const a = i * 2.4, sin = Math.sin(a), cos = Math.cos(a)
      const radius = size * (0.38 + 0.69 * Math.random())
      const y = dust ? 0.36 + Math.random() * 0.4 : (Math.random() - 0.27) * size
      const w = ((dust ? 0.009 : 0.014) + 0.021 * Math.random()) * width
      const side = w / Math.sqrt(radius * radius + y * y)
      const p = count++ * stride
      particles[p] = cos * w
      particles[p + 2] = -sin * w
      particles[p + 3] = time
      particles[p + 4] = -sin * y * side
      particles[p + 5] = radius * side
      particles[p + 6] = -cos * y * side
      const ray = !dust && i < 3
      particles[p + 7] = !ray && i % 3 === 0 ? 0xfffce0 : color
      particles[p + 8] = sin * radius
      particles[p + 9] = y
      particles[p + 10] = cos * radius
      particles[p + 11] = ray ? -0.46 * width : dust ? 0.045 : i % 3 === 0 ? 0.41 : 0.155
      particles[p + 12] = at.x
      particles[p + 13] = at.y
      particles[p + 14] = at.z
      particles[p + 15] = ray ? i : 1
    }
    dirty = true
  }

  function update(time: number) {
    let expired = 0
    while (expired < count && time - particles[expired * stride + 3] >= lifetime) expired++
    if (expired) drop(expired)
    if (!count) {
      mesh?.dispose()
      mesh = undefined
      return
    }
    paint ??= shardPaint(scene)
    paint.setFloat("time", time)
    if (!dirty) return
    if (!mesh) {
      mesh = diamond().mesh("shards", paint)
      mesh.alwaysSelectAsActiveMesh = true
      mesh.doNotSyncBoundingInfo = true
      mesh.freezeWorldMatrix()
      mesh.thinInstanceSetBuffer("matrix", particles, stride, false)
      mesh.thinInstanceCount = count
    } else {
      mesh.thinInstanceCount = count
      mesh.thinInstanceBufferUpdated("matrix")
    }
    dirty = false
  }
  return { burst, update }
}
