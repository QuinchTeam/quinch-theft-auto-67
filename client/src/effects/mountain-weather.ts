import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { randomSequence } from "../../../shared/random.js"
import { fires } from "../../../shared/smokey/sites.js"
import { slopeRadius } from "../../../shared/smokey/route.js"
import { mayon } from "../../../shared/province/relief.js"
import { crater, falls, hotSpring } from "../../../shared/province/water.js"
import { Geometry } from "../rendering/geometry.js"
import { bindEnvironment, common, vertex } from "../rendering/shaders.js"

// The colour's fourth component stores an effect id followed by a phase.
// The CPU never walks the particles. The vertex shader advects each plume
// above its barrel and recycles the flakes in a volume around the camera.
const vertexSource =
  common +
  vertex +
  `
uniform mat4 view;
varying float fade;
void main(){
 vec3 p=position;
 vec2 q=normal.xy;
 float size=normal.z;
 float layer=floor(color.a);
 float seed=fract(color.a);
 vec3 right=vec3(view[0][0],view[1][0],view[2][0]);
 vec3 up=vec3(view[0][1],view[1][1],view[2][1]);
 fade=1.;
 float n=hash(position.xz);
 if(layer<.5){
   float age=fract(time*(.091+n*.048)+seed);
   float t=age*(1.+.25*n);
   float curl=time*.87+seed*11.;
   vec2 wind=vec2(3.41,1.23)*t*t+vec2(sin(curl),cos(curl))*(.22+t*.71);
   p.xz+=size*wind;
   p.y+=size*(.91+12.1*t);
   p+=size*(.78+t*2.57)*(q.x*right+q.y*up);
   fade=smoothstep(.0,.13,age)*(.98-smoothstep(.24,1.,age))*.69;
 }else if(layer<1.5){
   float a=time*4.76+n*36.+seed*9.8;
   float h=.94+.234*sin(a)+.15*sin(a*2.18);
   p.y+=size*(q.y+1.)*.93*h-.11;
   p+=right*size*(q.x*.57+(.22+sin(a*1.49)*.21)*q.y+seed-.48);
 }else if(layer<2.5){
   p.y+=size*.45;
   p+=size*1.69*(q.x*right+q.y*up);
   fade=.67+.19*sin(time*8.+n*36.);
 }else if(layer<3.5){
   float age=fract(time*(.42+n*.22)+seed);
   p.y+=size*(.57+age*3.7);
   p.xz+=vec2(age*age*.89,0.)+vec2(sin(seed*132.+time),cos(seed*78.+time))*.62;
   p+=size*.032*(q.x*right+q.y*up*1.7);
   fade=1.-smoothstep(.52,.91,age);
 }else if(layer<4.5){
   vec3 wind=vec3(.72,-1.24-seed*.67,.22)*time;
   wind.x+=.22*sin(time*1.5);
   vec3 span=vec3(34.,18.,34.);
   vec3 f=mod(position+wind-cameraPosition,span)-.5*span;
   f.x+=.34*sin(time*1.48+seed*88.);
   f.z+=.27*cos(time+.34*seed*88.);
   p=cameraPosition+f+size*(q.x*right+q.y*up);
   fade=smoothstep(.7,2.1,length(f))*(1.-smoothstep(10.,16.9,length(f)));
   fade*=smoothstep(193.,224.,cameraPosition.y)*(1.-smoothstep(7.,9.,abs(f.y)));
 }else{
   bool vent=layer<5.5;
   bool cascade=layer>6.5;
   float rate=vent?.051:cascade?.51:.189;
   float age=fract(time*rate*(.81+.39*n)+seed);
   float twist=seed*47.+age*4.7+time*(vent?.13:.59);
   float height=vent?94.:cascade?4.6:6.9;
   float h=age*(.79+.29*n);
   p.y+=height*h;
   p.xz+=size*vec2(sin(twist),cos(twist*.86))*(.15+h);
   p.xz+=vec2(.81,.37)*height*h*h*(vent?.86:.54);
   float width=size*(.7+age*(vent?2.17:1.13));
   p+=width*(q.x*right+q.y*up);
   fade=smoothstep(.0,.13,age)*(1.-smoothstep(.45,.98,age))*(vent?.41:cascade?.48:.32);
   fade*=smoothstep(.7,3.,distance(position,cameraPosition));
 }
 vPosition=p;
 vNormal=normal;
 vColor=color;
 gl_Position=viewProjection*vec4(p,1.);
}
`

const fragmentSource =
  common +
  `
varying vec3 vPosition;
varying vec3 vNormal;
varying vec4 vColor;
varying float fade;
void main(){
 vec2 p=vNormal.xy;
 float r=length(p);
 float layer=floor(vColor.a);
 float seed=fract(vColor.a);
 if(r>1.||fade<.002)discard;
 vec3 tint=vColor.rgb;
 float alpha=1.;
 if(layer<.5){
   vec2 flow=p*2.9+vec2(seed*13.+time*.32,seed*49.-time*.37);
   float density=noise(flow)*.72+noise(flow*1.78)*.28;
   float edge=r+.46*density;
   alpha=(1.-smoothstep(.61,1.02,edge))*(.7+density*.42);
   tint+=vec3(.19,.19,.185)*max(0.,p.y+.37-density*.64);
 }else if(layer<1.5){
   float a=time*6.+seed*21.;
   float h=p.y*.5+.5;
   float swirl=sin(p.y*7.-a)*.119+sin(p.y*17.-a*1.6)*.04;
   float heat=1.-abs(p.x+swirl)*1.32-h*1.09;
   heat+=.51*(noise(vec2(p.x*4.+a,p.y*6.-a*1.72))-.37);
   tint=mix(vec3(1.,.19,.01),vec3(1.,.79,.12),smoothstep(.04,.56,heat));
   tint=mix(tint,vec3(1.,.97,.71),smoothstep(.44,.98,heat));
   alpha=smoothstep(-.11,.12,heat)*smoothstep(0.,.09,h);
 }else if(layer<2.5){
   alpha=.47*pow(1.-r,1.83);
 }else if(layer<4.5){
   alpha=(1.-smoothstep(.57,1.,r))*.88;
 }else{
   vec2 grain=floor(p*36.)/36.;
   vec2 wind=vec2(seed*13.+.27*time,seed*17.-.32*time);
   float density=noise(grain*2.72+wind)*.64+noise(grain*6.35-wind)*.36;
   alpha=(1.-smoothstep(.33,.95,length(grain)+.43*(density-.41)))*(.49+.64*density);
   tint+=.115*(density-.45)+.047*grain.y;
   tint=mist(tint*ambientTint(),vPosition);
 }
 if(layer<3.5){
   float d=length(vPosition-cameraPosition);
   alpha*=1.-smoothstep(212.,453.,d);
   tint=mist(tint,vPosition);
 }
 gl_FragColor=vec4(tint,alpha*fade);
}
`

export function weather(scene: Scene, software: boolean) {
  const material = new ShaderMaterial(
    "Ash, embers and snow",
    scene,
    { vertexSource, fragmentSource },
    {
      attributes: ["position", "normal", "color"],
      uniforms: ["world", "view", "viewProjection", "cameraPosition", "time"],
      needAlphaBlending: true,
    },
  )
  material.backFaceCulling = false
  bindEnvironment(material)
  material.disableDepthWrite = true
  function particle(
    g: Geometry,
    x: number,
    y: number,
    z: number,
    size: number,
    tint: number,
    layer: number,
    phase: number,
  ) {
    const i = g.positions.length / 3
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      g.point(x, y, z, tint, u, v, size, layer + phase)
    g.quad(i, i + 1, i + 2, i + 3)
  }
  const fumes = new Geometry(),
    snow = new Geometry()
  const random = randomSequence(81005)
  for (const { x, y, z, size } of fires) {
    const n = software ? 6 : 11
    for (let j = 0; j < n; j++) particle(fumes, x, y, z, size, j % 2 === 0 ? 0x413c39 : 0x57524e, 0, j / n)
    particle(fumes, x, y, z, size, 0xff751d, 2, 0.01)
    for (let j = 0; j < 3; j++)
      particle(fumes, x, y, z, size * (j === 1 ? 1 : 0.78), 0xff762d, 1, 0.24 + j * 0.25)
    if (!software) for (let j = 0; j < 9; j++) particle(fumes, x, y, z, size, 0xffbb5e, 3, j / 9)
  }
  for (let j = 0; j < (software ? 360 : 1160); j++) {
    particle(
      snow,
      random() * 34,
      random() * 18,
      random() * 34,
      0.013 + random() * 0.031,
      0xf6fbff,
      4,
      random(),
    )
  }
  const ash = fumes.mesh("Smoldering tips", material)
  const flakes = snow.mesh("Summit snowfall", material)
  ash.alwaysSelectAsActiveMesh = flakes.alwaysSelectAsActiveMesh = true
  // Each bank of mist is a single GPU batch on the same weather clock.
  // The cone's fumarole is visible from the lowland roads. Steam from
  // hot water and spray at the base of the falls are local effects.
  const mistBanks = [
    {
      name: "Mayon vent",
      x: mayon.x,
      z: mayon.z,
      y: 252,
      layer: 5,
      size: 10.7,
      radius: 8,
      reach: 1120,
      count: 38,
    },
    {
      name: "Pansol steam",
      ...hotSpring,
      y: hotSpring.level,
      layer: 6,
      size: 1.6,
      radius: 20,
      reach: 226,
      count: 55,
    },
    {
      name: "Crater steam",
      ...crater,
      y: crater.level,
      layer: 6,
      size: 2.86,
      radius: 12,
      reach: 421,
      count: 41,
    },
    ...falls
      .filter((f) => f.drop > 10)
      .map(({ base, drop, stream }) => ({
        name: stream + " spray",
        x: base.x,
        z: base.z,
        y: base.level,
        layer: 7,
        size: drop > 20 ? 2.14 : 1.57,
        radius: base.width * 0.93,
        reach: 262,
        count: 58,
      })),
  ].map((bank) => {
    const g = new Geometry()
    const count = software ? Math.ceil(bank.count * 0.6) : bank.count
    for (let i = 0; i < count; i++) {
      const a = random() * Math.PI * 2,
        d = Math.sqrt(random()) * bank.radius
      const u = bank.x + d * Math.sin(a),
        v = bank.z + d * Math.cos(a)
      const tint = bank.layer === 5 ? (i % 2 ? 0xd7d1c2 : 0xaaa7a1) : i % 2 ? 0xe4f5f1 : 0xc5e5e4
      particle(g, u, bank.y - 0.6, v, bank.size * (0.75 + 0.54 * random()), tint, bank.layer, i / count)
    }
    const mesh = g.mesh(bank.name, material)
    mesh.alwaysSelectAsActiveMesh = true
    return { ...bank, mesh }
  })
  return (x: number, y: number, z: number, now: number) => {
    const distance = slopeRadius(x, z)
    ash.isVisible = distance < 568 && y < 330
    flakes.isVisible = distance < 176 && y > 188
    for (const b of mistBanks)
      b.mesh.isVisible = (x - b.x) ** 2 + (z - b.z) ** 2 + (y - b.y) ** 2 < b.reach ** 2
    material.setFloat("time", now)
  }
}
