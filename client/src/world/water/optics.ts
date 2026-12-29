import type { Vector4 } from "@babylonjs/core/Maths/math.vector.js"
import { waterLevel } from "../../../../shared/baguio/water.js"
import { manilaWaterEdge } from "../../../../shared/metro/estero.js"
import { palawanWater } from "../../../../shared/palawan/survey.js"
import { riverPollution } from "../../../../shared/smokey/river.js"
import { elevation, inland, smooth } from "../../../../shared/terrain.js"
import { maxSwell, surfaceHeight } from "../../../../shared/waves.js"

export function suspendedSilt(x: number, z: number) {
  return Math.max(riverPollution(x, z), manilaWaterEdge(x, z) < 0 && x < 0 ? 0.64 : 0)
}

// The RGB channels hold the colour of water at the visibility limit.
// The fourth is the optical extinction per metre, or zero in air.
export function sampleWaterFog(
  fog: Vector4,
  { x, y, z }: { x: number; y: number; z: number },
  time: number,
  daylight = 1,
) {
  fog.w = 0
  const level = waterLevel(x, z, y)
  if (y >= level + maxSwell) return
  const bottom = elevation(x, z)
  if (bottom >= level || y < bottom - 0.4) return
  const immersion = surfaceHeight(x, z, bottom, time) - y
  if (immersion <= 0) return
  const lagoon = palawanWater(x, z)
  const fresh = level > 0 ? 1 : smooth(1, 18, inland(x, z)) * (1 - lagoon)
  const silt = suspendedSilt(x, z)
  const light = 0.19 + 0.81 * Math.exp(-0.104 * immersion)
  const turbidity = 0.078 - 0.027 * lagoon + 0.065 * fresh + 0.215 * silt
  fog.set(
    (0.025 + 0.065 * fresh + 0.127 * silt) * light * (0.22 + 0.78 * daylight),
    (0.48 + 0.086 * lagoon - 0.084 * fresh - 0.12 * silt) * light * (0.21 + 0.79 * daylight),
    (0.593 + 0.047 * lagoon - 0.23 * fresh - 0.15 * silt) * light * (0.43 + 0.57 * daylight),
    turbidity * smooth(0, 0.18, immersion),
  )
}

// The hillside and surface meet on the same wave cycle. A slow glassy
// backwash overlaps the faster incoming crests in the water material.
export const coastLight = `
float tropicalShelf(vec2 p) {
  return smoothstep(420.,720.,p.x)*smoothstep(730.,930.,-p.y);
}
float strandPulse(vec2 p) {
  return sin(1.71*time + .176*p.x + .13*p.y + 1.27*noise(p*.113));
}
vec3 dapple(vec3 col,vec3 p,float depth,float clarity,float near) {
  if (depth <= 0.) return col;
  // Crossed moving caustics follow the receiving surface, not the camera.
  // Sunlight filters out the reds as the bed drops beyond the reef.
  vec3 tint = exp(-depth * vec3(.126,.048,.038));
  float reach = near * clarity * (1.-smoothstep(4.,14.,depth)) * (.18+.82*cycle.x);
  if (reach > .001) {
    vec2 q = p.xz - p.y * sun.xz / sun.y;
    vec2 drift = vec2(.37,.23)*time;
    float net = noise(q*1.37 + drift);
    float lace = noise(q.yx*1.87 - drift + .6*net);
    float beam = 1.-smoothstep(.014,.067,abs(net-.63*lace-.153));
    col += vec3(.246,.32,.292)*reach*(beam*.68 + .24*(lace-.37));
  }
  return mix(col,col*tint,clarity*.66+.26);
}
`
