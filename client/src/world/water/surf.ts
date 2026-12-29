import { seaStacks } from "../../../../shared/palawan/karst.js"
import { boulders, elevation, inland, smooth } from "../../../../shared/terrain.js"
import { surfaceHeight } from "../../../../shared/waves.js"
import type { WaterContacts } from "./splashes.js"

const slots = 8
export const surfGLSL = `
uniform vec4 surfRocks[${slots}];
float rockWash(vec2 p,float wave,float wind,float grain) {
  float foam=0.;
  for (int i=0;i<${slots};i++) {
    vec4 face=surfRocks[i];
    if (face.z==0.) break;
    vec2 offset=p-face.xy;
    float radius=length(offset);
    float d=radius-face.z;
    if (abs(d)>3.2) continue;
    float windward=.5-.5*dot(offset/max(radius,.01),vec2(.842,.54));
    float breakup=noise(.71*p+.42*wind);
    d+=.56*(breakup-.5);
    float curl=sin(4.5*d+time*2.31+1.4*wind);
    float reach=.74+smoothstep(-.36,.51,wave)+.54*curl;
    float rim=1.-smoothstep(.08,reach+.17,abs(d+grain*.36+wind*.38));
    float lace=1.-smoothstep(.04,.26,abs(d-reach+.28*wind));
    float spray=.22+.63*windward+.46*(breakup-.49)+.12*wave;
    foam=max(foam,face.w*spray*(rim*(.97+.32*wind)+.37*lace));
  }
  return foam;
}
`

type Face = { x: number; z: number; bed: number; above?: boolean }
type Rock = { x: number; z: number; radius: number; faces?: Face[]; last: number }

function faces({ x, z, radius }: Rock) {
  const result: Face[] = []
  // The dominant rollers approach from the southwest. Sample both
  // shoulders as well, so a long wall doesn't spray in just one spot.
  const steps = radius > 5 ? 5 : 3
  for (let i = 0; i < steps; i++) {
    const a = Math.PI + 0.58 + 2.56 * (i / (steps - 1) - 0.5)
    const u = x + Math.cos(a) * (radius + 0.26)
    const v = z + Math.sin(a) * (radius + 0.26)
    const bed = elevation(u, v)
    if (bed < -0.04 && inland(u, v) < 0) result.push({ x: u, z: v, bed })
  }
  return result
}

// The same nearby faces produce surface foam and ballistic drops. Leave
// space in the shared impact buffer for wakes, swimmers and combat.
export function createRockSurf(contacts: Pick<WaterContacts, "splash">) {
  const rocks: Rock[] = seaStacks.map(({ x, z, radius }) => ({ x, z, radius: 0.93 * radius, last: -Infinity }))
  for (const { x, z, radius } of boulders) {
    if (Math.abs(inland(x, z)) > radius + 1.5 || Math.abs(elevation(x, z)) > radius) continue
    rocks.push({ x, z, radius, last: -Infinity })
  }
  const data = new Array<number>(slots * 4).fill(0)
  let lastX = Infinity, lastZ = Infinity, next = 0
  let active: Rock[] = []
  return (x: number, y: number, z: number, time: number) => {
    data.fill(0)
    if (Math.abs(y) > 68) return data
    if (Math.hypot(x - lastX, z - lastZ) > 6) {
      lastX = x
      lastZ = z
      const distance = (r: Rock) => Math.hypot(r.x - x, r.z - z) - r.radius
      active = rocks.filter((rock) => distance(rock) < 78).sort((a, b) => distance(a) - distance(b)).slice(0, slots)
    }
    let k = 0
    for (const rock of active) {
      const gap = Math.hypot(x - rock.x, z - rock.z, y) - rock.radius
      if (gap > 70) continue
      data[k++] = rock.x
      data[k++] = rock.z
      data[k++] = rock.radius
      data[k++] = 1 - smooth(49, 70, gap)
      rock.faces ??= faces(rock)
      for (const face of rock.faces) {
        const crest = surfaceHeight(face.x, face.z, face.bed, time)
        const above = crest > Math.min(0.17, 0.033 - face.bed * 0.021)
        if (above && face.above === false && time >= next && time - rock.last > 0.83) {
          contacts.splash(face.x, crest, face.z, 1.28 + Math.min(0.93, crest * 3.8))
          rock.last = time
          next = time + 0.26
        }
        face.above = above
      }
    }
    return data
  }
}
