import { Vector4 } from "@babylonjs/core/Maths/math.vector.js"
import { randomSequence } from "../../../../shared/random.js"
import { smooth } from "../../../../shared/geography.js"

// Each stretch of the shared wave clock has a different launch time and
// bearing. Late joiners see the same streak without a network event.
export class Meteor {
  readonly head = Vector4.Zero()
  readonly trail = Vector4.Zero()
  private slot = -1
  private launch = 0
  private duration = 1
  private bearing = 0
  private altitude = 0
  private sweep = 0
  private fall = 0

  update(seconds: number) {
    const slot = Math.floor(seconds / 12)
    if (slot !== this.slot) {
      this.slot = slot
      const random = randomSequence(Math.imul(slot + 1, 0x7363b5d9))
      this.launch = slot * 12 + 0.4 + random() * 9.9
      this.duration = 0.88 + random() * 0.54
      this.bearing = 2 * Math.PI * random()
      this.altitude = 0.51 + random() * 0.61
      this.sweep = (0.31 + random() * 0.34) * (random() < 0.5 ? -1 : 1)
      this.fall = 0.16 + random() * 0.24
    }
    const age = (seconds - this.launch) / this.duration
    if (age <= 0 || age >= 1) {
      this.head.w = 0
      return
    }
    const angle = this.bearing + this.sweep * age
    const height = this.altitude - this.fall * age
    const x = Math.cos(angle),
      z = Math.sin(angle)
    const up = Math.sin(height),
      span = Math.cos(height)
    const brightness = smooth(0, 0.1, age) * (1 - smooth(0.53, 1, age))
    this.head.set(x * span, up, z * span, brightness)
    // Unit tangent to the descending arc. Length in angular space keeps
    // the tail unbroken across longitude seams, even near the zenith.
    const speed = this.sweep * span
    const length = Math.hypot(speed, this.fall)
    this.trail.set(
      (-z * speed + x * up * this.fall) / length,
      (-span * this.fall) / length,
      (x * speed + z * up * this.fall) / length,
      length * Math.min(0.36, age),
    )
  }
}

export const nightSkyEffects = `
uniform vec4 meteorHead, meteorTrail;

vec3 meteor(vec3 ray) {
  if (meteorHead.w <= 0. || dot(ray,meteorHead.xyz) < .95) return vec3(0.);
  vec3 side = cross(meteorHead.xyz,meteorTrail.xyz);
  vec2 p = vec2(-dot(ray,meteorTrail.xyz),dot(ray,side));
  float end = clamp(1. - p.x / max(.001,meteorTrail.w),0.,1.);
  float star = 1. - smoothstep(.0017,.006,length(p));
  float width = abs(p.y);
  float tail = step(0.,p.x) * end * end;
  float streak = 1. - smoothstep(.0004,.0014+.0012*end,width);
  float halo = 1. - smoothstep(.001,.008,width);
  return meteorHead.w * (vec3(1.,.96,.83)*star +
    tail*(vec3(.66,.88,1.)*streak + vec3(.15,.24,.47)*halo));
}

// One jittered point per occupied cell. Stereographic projection keeps
// stars round even when looking straight up and has no longitude seam.
vec3 stars(vec3 ray) {
  vec2 p = ray.xz * 95. / (1. + ray.y);
  vec2 cell = floor(p);
  float seed = hash(cell);
  if (seed < .86) return vec3(0.);
  vec2 delta = abs(fract(p) - .28 - vec2(hash(cell+35.),hash(cell+72.))*.44);
  float phase = hash(cell+3.);
  float pulse = .5 + .5 * sin(time*(1.19+phase*2.12)+phase*75.);
  float spark = smoothstep(.985,1.,seed) * smoothstep(.33,1.,pulse);
  float size = .049 + .036*phase + .059*spark;
  float r = max(delta.x,delta.y);
  float pin = 1.-smoothstep(.41*size,size+.043,r);
  float crossLight = (1.-smoothstep(.015,.069,min(delta.x,delta.y))) * (1.-smoothstep(.08,.28,r));
  vec3 tint = mix(vec3(.48,.74,1.),vec3(1.,.86,.61),hash(cell+58.));
  return tint * (.41 + .54*pulse) * (pin + spark*(crossLight + .19*(1.-smoothstep(.06,.26,r))));
}
`
