import type { Scene } from "@babylonjs/core/scene.js"
import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import { avenues, cityY, highStreet } from "../../../../shared/bgc/roads.js"
import { venues, type Venue } from "../../../../shared/bgc/blocks.js"
import { worldPoint } from "../../../../shared/plots.js"
import { Geometry } from "../geometry.js"
import { Frame } from "../architecture.js"
import { common, shader, surface, vertex } from "../material.js"
import { colours, textiles } from "./furniture.js"
import { ink, marble, brass } from "./towers.js"

// Ambient figures stay in the pedestrian precinct. A single mesh per person
// stores a joint number, walking speed and phase in its fourth colour channel.
// Foot contact tracks actual distance along the path. Knees solve from the
// ankle targets, including the lifted foot on the return swing.
export function crowdMaterial(scene: Scene) {
  return shader(
    scene,
    "High Street • pedestrians",
    common +
      vertex +
      `
  void main(){
    float stride=floor(color.a/10.);
    float part=mod(floor(color.a),10.);
    float seed=fract(color.a);
    float speed=stride*.01;
    float walking=step(.1,speed);
    float pace=mix(1.5,2.,step(2.,speed));
    float clock=time*speed/pace+seed;
    float pulse=cos(6.2831853*clock);
    float idle=sin(time*2.08+seed*22.);
    vec3 p=position,n=normal;
    float up=walking*(-.032*cos(clock*12.56637)-.017)+.006*idle;
    float side=mod(part,2.)<.5?1.:-1.;
    if(part>0.&&part<7.){
      float swing=fract(clock+step(0.,side)*.5);
      float planted=mix(.56,.46,step(2.,speed));
      float recover=clamp((swing-planted)/(1.-planted),0.,1.);
      float footZ=mix(.5*planted-swing,-.5*planted+planted*smoothstep(0.,1.,recover),step(planted,swing))*pace*walking;
      float footY=.09+sin(3.141593*recover)*(.104+.29*step(2.,speed))*walking;
      vec2 hip=vec2(.93+up,0.);
      vec2 ankle=vec2(footY,footZ);
      vec2 delta=ankle-hip;
      vec2 bend=normalize(vec2(delta.y,-delta.x));
      vec2 knee=(hip+ankle)*.5+bend*sqrt(max(.00001,.1998-dot(delta,delta)*.25));
      if(part<5.){
        bool thigh=part<3.;
        vec2 base=thigh?hip:knee;
        vec2 bone=(thigh?knee:ankle)-base;
        vec2 axis=normalize(bone);
        vec2 front=vec2(axis.y,-axis.x);
        p.yz=base+bone*((thigh?.93:.51)-p.y)/.42+front*p.z;
        n.yz=-axis*n.y+front*n.z;
      }else p.yz+=vec2(footY-.09,footZ);
    }else{
      if(part>=7.&&part<9.){
        float a=side*(.46*walking*pulse+.044*idle);
        mat2 arm=mat2(cos(a),sin(a),-sin(a),cos(a));
        p.yz=arm*(p.yz-vec2(1.39,0.))+vec2(1.39,0.);
        n.yz=arm*n.yz;
      }
      if(part==9.){
        float a=.21*sin(time*.72+seed*9.);
        mat2 head=mat2(cos(a),sin(a),-sin(a),cos(a));
        p.xz=head*p.xz;
        n.xz=head*n.xz;
      }
      p.y+=up;
      p.x+=.019*pulse*walking;
    }
    vColor=color;
    vNormal=normalize(mat3(world)*n);
    vPosition=(world*vec4(p,1.)).xyz;
    gl_Position=viewProjection*vec4(vPosition,1.);
  }
 `,
    common +
      surface +
      `
  void main(){
    vec3 n=normalize(vNormal);
    float lighting=.38+.44*smoothstep(-.25,.4,dot(n,sun))+.18*smoothstep(.3,.9,dot(n,sun));
    vec3 skin=sunlight(vColor.rgb,lighting*mix(.64,1.,shade(vPosition)));
    gl_FragColor=vec4(mist(skin,vPosition),1.);
  }
 `,
  )
}

type Pose = { x: number; z: number; yaw: number }
type Resident = {
  look: number
  phase: number
  speed: number
  venue?: Venue
  position: (time: number) => Pose
}

function model(m: Material, p: Resident) {
  const g = new Geometry(),
    f = new Frame(g),
    i = p.look
  const complexion = [0xb4704e, 0xe9a97b, 0xad6b4c, 0xce8f62, 0xf3ba8a, 0xc88455][i % 6]
  const hair = [0x201a1b, 0x151b24, 0x4a2c27, 0x353035, 0x33242b][(i * 3) % 5]
  const shirt = p.venue
    ? textiles[p.venue]
    : [0xcd543a, 0xefc75e, 0x4a9284, 0xedeae0, 0x306b91, 0xeb897a, 0x365c49, 0x5d5187][i % 8]
  const trousers = [0x253544, 0x3e524f, 0x292330, 0xa47b56, 0x254658][i % 5]
  const short = p.speed > 2
  let first = 0
  function joint(number: number) {
    const code = 10 * Math.round(p.speed * 100) + number + p.phase
    for (let k = first + 3; k < g.colors.length; k += 4) g.colors[k] = code
    first = g.colors.length
  }
  g.loft(
    [
      [0.821, 0.166, 0.133],
      [0.92, 0.172, 0.144],
      [1.06, 0.149, 0.116],
      [1.32, 0.194, 0.137],
      [1.417, 0.212, 0.121],
      [1.469, 0.116, 0.086],
    ],
    shirt,
    9,
  )
  f.oval([0, 0.894, 0], [0.177, 0.116, 0.132], trousers, 7)
  g.tube([0, 1.43, 0], [0, 1.596, 0], 0.075, 0.072, complexion, 7)
  if (p.venue) {
    f.box(0, 0.834, 0.135, 0.296, 0.41, 0.028, p.venue === "noodle" ? 0x392427 : ink)
    f.beam([-0.067, 1.45, 0.071], [-0.121, 1.23, 0.131], 0.021, marble)
    f.beam([0.067, 1.45, 0.071], [0.121, 1.23, 0.131], 0.021, marble)
    f.box(0.093, 1.321, 0.142, 0.082, 0.048, 0.021, brass)
  } else if (i % 3 === 0) {
    for (const s of [-1, 1]) f.beam([s * 0.124, 1.421, 0.074], [s * 0.106, 1.07, 0.121], 0.031, ink)
    f.box(0, 0.98, -0.169, 0.32, 0.456, 0.206, 0x2a3a4a)
    f.box(0, 1.02, -0.277, 0.257, 0.213, 0.074, colours[(i + 1) % 8])
  } else if (i % 3 === 1) {
    for (let j = 0; j < 3; j++) f.box(0, 1.21 + j * 0.074, 0.124, 0.317, 0.027, 0.033, marble)
  } else f.box(0, 1.21, 0.14, 0.174, 0.136, 0.018, 0xfce2a2)
  joint(0)
  for (const s of [-1, 1]) {
    const n = s === 1 ? 2 : 1,
      x = s * 0.099
    g.tube([x, 0.93, 0], [x, 0.486, 0], 0.092, 0.069, trousers, 7)
    joint(n)
    g.tube([x, 0.541, 0], [x, 0.089, 0], 0.07, 0.055, short ? complexion : trousers, 7)
    joint(n + 2)
    f.oval([x, 0.091, 0.041], [0.078, 0.085, 0.148], i % 3 === 0 ? ink : marble, 6)
    f.box(x, 0.004, 0.041, 0.148, 0.046, 0.263, short ? lemon : ink)
    joint(n + 4)
    g.tube([s * 0.184, 1.403, 0], [s * 0.254, 1.17, -0.012], 0.086, 0.073, shirt, 7)
    g.oval([1.03 * s * 0.186, 1.391, 0], [0.079, 0.061, 0.082], shirt, 6)
    const ahead = p.venue || short ? 0.235 : 0.088
    const end = p.venue || short ? 1.053 : 0.822
    f.beam([s * 0.254, 1.214, -0.013], [s * 0.259, 1.102, -0.04], 0.061, complexion)
    f.beam([s * 0.259, 1.102, -0.04], [s * 0.251, end, ahead], 0.054, complexion)
    f.oval([s * 0.251, end, ahead], [0.061, 0.082, 0.073], complexion, 6)
    joint(n + 6)
  }
  g.loft(
    [
      [1.494, 0.03, 0.041, 0, 0.052],
      [1.54, 0.094, 0.093, 0, 0.023],
      [1.62, 0.116, 0.116, 0, 0.015],
      [1.72, 0.115, 0.113],
      [1.79, 0.03, 0.04],
    ],
    complexion,
    10,
  )
  for (const s of [-1, 1]) {
    f.oval([s * 0.111, 1.605, 0], [0.025, 0.036, 0.025], complexion, 6)
    f.oval([s * 0.045, 1.624, 0.122], [0.013, 0.018, 0.006], hair, 5)
    f.beam([s * 0.024, 1.655, 0.125], [s * 0.068, 1.65, 0.11], 0.006, hair)
  }
  f.oval([0, 1.588, 0.126], [0.017, 0.023, 0.019], complexion, 5)
  f.beam([-0.026, 1.559, 0.118], [0.026, 1.559, 0.118], 0.006, 0x9d583e)
  f.oval([0, 1.716, -0.013], [0.133, 0.106, 0.137], hair, 8)
  f.oval([0, 1.654, -0.068], [0.124, 0.127, 0.092], hair, 8)
  if (i % 4 === 1 || i % 4 === 3) {
    f.oval([0, 1.53, -0.102], [0.157, 0.278, 0.091], hair, 8)
    if (i % 4 === 1) f.oval([0, 1.761, -0.126], [0.084, 0.099, 0.083], hair, 7)
  } else f.oval([-0.051, 1.705, 0.083], [0.084, 0.041, 0.062], hair, 7)
  if (short || i % 5 === 0) {
    f.oval([0, 1.77, 0], [0.141, 0.091, 0.144], shirt, 8)
    f.oval([0, 1.729, 0.114], [0.142, 0.019, 0.129], shirt, 7)
  }
  if (p.venue === "noodle") {
    f.oval([0, 1.818, 0], [0.16, 0.14, 0.18], marble, 9)
    f.box(0, 1.714, 0, 0.28, 0.07, 0.26, marble)
  }
  joint(9)
  const mesh = g.mesh("Bonifacio • " + (p.venue ?? "pedestrian"), m)
  mesh.scaling.setAll(0.921 + (i % 6) * 0.019)
  return mesh
}
const lemon = 0xffc649

// Stadium paths have straight, constant-speed footfalls joined by two
// semicircles, so people can turn naturally before reaching traffic.
function circuit(
  x: number,
  z: number,
  half: number,
  r: number,
  reverse: boolean,
  speed: number,
  i: number,
  offset: number,
): Resident {
  const turn = Math.PI * r,
    straight = half * 2,
    length = 2 * (turn + straight)
  return {
    look: i,
    phase: (i * 0.336) % 1,
    speed,
    position(t: number) {
      const s = (offset + t * speed) % length
      let a: number, u: number, v: number
      if (s < straight) {
        a = Math.PI / 2
        u = s - half
        v = -r
      } else if (s < straight + turn) {
        const k = (s - straight) / r
        a = Math.PI / 2 - k
        u = half + r * Math.sin(k)
        v = -r * Math.cos(k)
      } else if (s < straight * 2 + turn) {
        a = -Math.PI / 2
        u = half - (s - straight - turn)
        v = r
      } else {
        const k = (s - straight * 2 - turn) / r
        a = -Math.PI / 2 - k
        u = -half - r * Math.sin(k)
        v = r * Math.cos(k)
      }
      return { x: x + u, z: z + (reverse ? -v : v), yaw: reverse ? Math.PI - a : a }
    },
  }
}

export function promenaders() {
  const people: Resident[] = []
  for (let block = 2; block < 9; block++) {
    const x = (avenues[block] + avenues[block + 1]) / 2
    const half = (avenues[block + 1] - avenues[block]) / 2 - 27
    const count = block >= 3 && block <= 5 ? 7 : 4
    const z = highStreet + (block === 7 ? -2.17 : block === 8 ? 2.17 : 0)
    for (let j = 0; j < count; j++) {
      const i = block * 7 + j
      const lane = j % (block > 6 ? 2 : 3)
      const r = block > 6 ? 1.02 + lane * 0.85 : 0.97 + lane * 1.23
      const travel = 2 * (2 * half + Math.PI * r)
      people.push(
        circuit(x, z, half, r, lane !== 1, [1.24, 1.42, 1.57][lane], i, travel * ((j + 0.38) / count)),
      )
    }
  }
  for (const [x, z] of [
    [1316, 1485],
    [764, 1595],
  ])
    for (let i = 0; i < 3; i++) people.push(circuit(x, z, 9, 19.6 + i * 1.08, false, 2.87, 11 + i, i * 53))
  const counters: Record<Venue, [number, number]> = {
    lift: [-12.57, 5.93],
    gallery: [-13, 6.7],
    light: [0, 30.86],
    brew: [-12.27, 8.47],
    books: [0, 16],
    sneakers: [0, 14.91],
    noodle: [1.67, 9.56],
    garden: [-8.3, 11.6],
    sound: [-0.42, 10.96],
  }
  for (const [i, b] of venues.entries()) {
    const p = worldPoint(b, ...counters[b.open!])
    people.push({
      look: 7 + i,
      phase: i * 0.116,
      speed: 0,
      venue: b.open,
      position: () => ({ ...p, yaw: Math.PI - b.angle }),
    })
  }
  return people
}

export function footTraffic(m: Material, shadows: Material, software: boolean) {
  const actors = promenaders().map((p) => ({
    p,
    mesh: undefined as Mesh | undefined,
    shadow: undefined as Mesh | undefined,
  }))
  return (x: number, y: number, z: number, t: number) => {
    for (const a of actors) {
      const q = a.p.position(t)
      const d = Math.hypot(x - q.x, y - cityY, z - q.z)
      if (d > (software ? 64 : 115) + (a.mesh ? 10 : 0)) {
        if (a.mesh) {
          a.mesh.dispose()
          a.shadow!.dispose()
          a.mesh = a.shadow = undefined
        }
        continue
      }
      if (!a.mesh) {
        a.mesh = model(m, a.p)
        const g = new Geometry()
        g.oval([0, 0, 0], [0.28, 0.012, 0.51], 0x726857, 8)
        a.shadow = g.mesh("Pedestrian shade", shadows)
        a.shadow.rotation.y = -0.98
      }
      const h = cityY + (a.p.venue ? 0.09 : 0.028)
      a.mesh.position.set(q.x, h, q.z)
      a.mesh.rotation.y = q.yaw
      a.shadow!.position.set(q.x + 0.23, h - 0.008, q.z - 0.161)
    }
  }
}
