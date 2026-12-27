import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { randomSequence } from "../../../../../shared/random.js"
import { haulLength, onRoad, summit } from "../../../../../shared/smokey/route.js"
import { fires, mounds } from "../../../../../shared/smokey/sites.js"

const span = 400
const size = 1024

// A local texture keeps wheel ruts and stains flush with both terrain grids.
// R is the loaded truck's track, G the returning wheels, B the spoil shadow,
// and A the burn zone around the active embers.
export function spoilMap(scene: Scene) {
  const data = new Uint8Array(size * size * 4)
  const scale = size / span
  function stamp(x: number, z: number, r: number, channel: number, strength: number) {
    const u = size * 0.5 + (x - summit.x) * scale - 0.5,
      v = size * 0.5 + (z - summit.z) * scale - 0.5
    const radius = r * scale
    for (let j = Math.ceil(v - radius); j <= v + radius; j++) {
      for (let i = Math.ceil(u - radius); i <= u + radius; i++) {
        const d = ((i - u) ** 2 + (j - v) ** 2) / (radius * radius)
        if (d >= 1) continue
        const k = (j * size + i) * 4 + channel
        data[k] = Math.max(data[k], strength * (1 - d) * (1 - d))
      }
    }
  }
  const random = randomSequence(9127)
  for (let m = -10; m < haulLength - 27; m += 0.19) {
    const p = onRoad(m)
    if (m < 0) p.z += m
    const drift = 0.24 * Math.sin(m * 0.107) + 0.18 * Math.sin(m * 0.249)
    const dx = Math.sin(p.angle),
      dz = -Math.cos(p.angle)
    const wear = 0.78 + 0.16 * Math.cos(m * 0.06) + 0.06 * Math.sin(m * 0.7)
    for (const side of [-1, 1]) {
      const a = drift + side * 0.97,
        b = 1.43 - drift + side * 1.02
      stamp(p.x + dx * a, p.z + dz * a, 0.47, 0, (196 + random() * 59) * wear)
      stamp(p.x + dx * b, p.z + dz * b, 0.53, 1, (132 + random() * 92) * wear)
    }
    if (random() < 0.046) {
      const s = (random() - 0.5) * 6
      stamp(p.x + s * dx, p.z + s * dz, 0.38 + random() * 1.37, 2, 110 + random() * 92)
    }
  }
  for (const h of mounds) stamp(h.x, h.z, h.r * 2.05, 2, h.y > 204 ? 96 : 226)
  for (const f of fires) stamp(f.x, f.z, 4.41 * f.size, 3, 245)
  return RawTexture.CreateRGBATexture(data, size, size, scene, true, false)
}

export const haulSurface = `
uniform sampler2D spoilMap;
vec3 wornTracks(vec3 col,vec2 p,float grain) {
 vec2 uv=(p-vec2(${summit.x}.,${summit.z}.))/${span}.;
 if(max(abs(uv.x),abs(uv.y))>.499)return col;
 vec4 wear=texture2D(spoilMap,uv+.5);
 float rut=min(1.,wear.r+wear.g*.65);
 float stain=wear.b*(.73+.33*grain);
 col*=1.-(.32+.26*grain)*rut-.32*stain;
 col+=vec3(.36,.129,.032)*wear.a*(.79+.09*sin(time*6.1+p.x*.31)+.12*sin(time*9.7));
 return col;
}
`
