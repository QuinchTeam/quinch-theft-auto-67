import type { Scene } from "@babylonjs/core/scene.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import { common, shader, vertex } from "../../../rendering/shaders.js"
import {
  pixelGrain,
  pixelOrigin,
  pixelProjection,
  pixelsPerMetre,
  surfaceTile,
  tilePixels,
} from "../../../rendering/pixels.js"
import { surface } from "../../../rendering/lighting.js"
import { foliage, blossom } from "../../../rendering/frame.js"
import { bendGardenLeaf, paintGardenLeaf } from "../../../rendering/materials/garden.js"
import { signAtlas, signColumns, signRows } from "./signs.js"
import { facadeFragment, facadeVertex } from "./fenestration.js"
import { finishPixels, weathering } from "./weathering.js"

// The fourth component carries a finish, as in the shared architecture
// material. Signs carry their atlas coordinates in RGB. Smoke carries age.
export const finish = {
  sheet: 6,
  louvers: 9,
  apartment: 14,
  tiles: 16,
  screen: 18,
  vent: 19,
  asphalt: 20,
  panel: 21,
  neon: 24,
  mural: 25,
  pipe: 26,
  warning: 27,
  algae: 28,
  bricks: 29,
  window: 30,
  plaster: 31,
  lane: 32,
  lacquer: 33,
  windshield: 34,
  gallery: 38,
  smoke: 42,
  stucco: 44,
  stone: 45,
  frame: 46,
  boards: 47,
  cement: 48,
  display: 49,
}
const metres = tilePixels / pixelsPerMetre
const vs =
  common +
  vertex +
  bendGardenLeaf +
  `
varying vec2 boardUV;
varying float lifespan;
varying vec3 local;
void main(){
  vec3 p=(world*vec4(position,1.)).xyz;
  float age=0.;
  if(color.a>=42.&&color.a<43.) {
    age=fract(fract(color.a)+time*.047);
    float twist=color.a*12.3+time*.61;
    p+=vec3(18.*age+sin(twist)*3.,age*49.,cos(twist*.71)*age*9.);
  }else if(color.a==10.){
    p.y+=sin(time*3.1+p.x*2.+p.z*3.51)*.041;
    p.x+=cos(time*2.74+p.y*3.)*.069;
  }
  vPosition=p;
  vNormal=normalize(mat3(world)*normal);
  vColor=color;
  vec3 origin=${pixelOrigin};
  local=position-origin;
  if(color.a>=60.){
    // Tangent space is continuous across a 45-degree chamfer. Selecting
    // the dominant derivative there flips projection axes between pixels.
    vec3 tangent=vec3(-normal.z,0.,normal.x);
    local.x=dot(tangent,position)-${metres}.*floor(dot(tangent,origin)/${metres}.);
    local.z=0.;
  }
  lifespan=age;
  float slot=floor(color.b*255.+.5)+(color.a==17.||color.a==52.?256.:0.);
  vec2 atlas=vec2(${signColumns}.,${signRows}.);
  boardUV=(vec2(mod(slot,atlas.x),floor(slot/atlas.x))+.011+.978*color.rg)/atlas;
  ${facadeVertex}
  float finish=floor(color.a+.5);
  if(finish==${foliage}.||finish==${blossom}.)bendGardenLeaf(p,finish,color.a,boardUV);
  gl_Position=viewProjection*vec4(p,1.);
  if(color.a==11.||color.a==17.||color.a==24.)gl_Position.z-=min(.000002*gl_Position.w,.00017);
}
`
const fs =
  common +
  surface +
  pixelProjection +
  paintGardenLeaf +
  `
varying vec2 boardUV;
varying vec3 local;
varying float lifespan;
uniform sampler2D manilaSigns;
uniform sampler2D paint;
uniform sampler2D reliefMap;

vec3 districtAir(vec3 color,vec3 p){
  float farD=length(p-cameraPosition);
  float valley=1.-smoothstep(44.,172.,p.y);
  float industrial=1.-smoothstep(-1340.,-936.,p.x);
  float plume=noise(floor(p.xz*.45)*.076+time*vec2(.042,-.016));
  float gas=industrial*(.66+.33*plume);
  vec3 air=mix(vec3(.32,.34,.49),vec3(.66,.447,.319),gas);
  float d=1.-exp(-(.0021+.0038*gas)*max(0.,farD-8.));
  return mist(mix(color,air,.79*d*valley),p);
}
vec3 portalSky(vec3 p,vec3 n){
  vec3 ray=reflect(normalize(p-cameraPosition),n);
  float bearing=atan(ray.x,ray.z);
  float cluster=bearing*5.2+dot(p.xz,vec2(ray.z,-ray.x))*.0013;
  float id=floor(cluster);
  float block=hash(vec2(id,52.));
  float wing=abs(fract(cluster)-.5);
  float rise=clamp(p.y*.0022,0.,.64);
  float top=block*.47-.12-rise-step(.331,wing)*.056;
  float show=smoothstep(top-.012,top+.012,ray.y);
  vec2 reflected=vec2(cluster*19.,(ray.y+rise)*76.);
  float window=step(.798,hash(floor(reflected)))*step(.32,fract(reflected.y))*step(.163,fract(reflected.x));
  vec3 skyline=mix(vec3(.063,.128,.173),vec3(.246,.369,.421),block);
  skyline*=.839+.167*step(.084,fract(cluster*7.));
  skyline+=window*mix(vec3(.162,.172,.149),vec3(.481,.299,.108),step(.673,block));
  skyline+=vec3(.122,.263,.295)*(1.-smoothstep(.001,.017,abs(ray.y-top+.051)));
  float clouds=noise(ray.xz*4.2+time*.008);
  vec3 sky=mix(vec3(.839,.662,.668),vec3(1.,.677,.558),clouds);
  sky=mix(sky,vec3(.196,.409,.703),smoothstep(-.02,.78,ray.y));
  sky+=vec3(.215,.147,.154)*smoothstep(.57,.8,clouds);
  return mix(skyline,sky,show)+vec3(1.,.86,.586)*pow(max(0.,dot(ray,sun)),97.)*.91;
}
${weathering}
${facadeFragment}
void main(){
  float kind=floor(vColor.a+.5);
  vec2 plane=surfacePlane(local);
  vec4 grain=texture2D(paint,plane/${tilePixels}.)-.5;
  vec2 delta=pixelOffset(plane);
  vec3 p=vPosition+dFdx(vPosition)*delta.x+dFdy(vPosition)*delta.y;
  vec3 n=normalize(vNormal);
  vec2 uv=abs(n.y)>.55?p.xz:abs(n.x)>abs(n.z)+.001?p.zy:p.xy;
  float distanceToEye=distance(vPosition,cameraPosition);
  float near=1.-smoothstep(23.,92.,distanceToEye);
  float marks=dot(grain,vec4(.22,.088,.116,.13));
  float sky=smoothstep(14.,96.,p.y);
  float glow=0.;
  vec3 c=vColor.rgb;
  if(kind>=60.){
    vec2 dx=dFdx(boardUV),dy=dFdy(boardUV);
    vec2 bays=boardUV+dx*delta.x+dy*delta.y;
    vec2 aa=max(vec2(.001),(abs(dx)+abs(dy))*.57);
    paintFacade(kind,p,n,bays,aa,grain,distanceToEye,uv,c,glow);
  }else if(kind==42.||kind==43.){
    // A fine dither lets the station and traffic show through the plume.
    float density=.9*pow(1.-lifespan,1.42)*smoothstep(.008,.17,lifespan);
    if(hash(floor(gl_FragCoord.xy)+floor(vPosition.y*.91))>density)discard;
    c+=.089*grain.b+.123*lifespan;
  }else if(kind==51.||kind==52.){
    if(dot(n,cameraPosition-p)<0.)discard;
    float chip=grain.a*.79+grain.g*.31+grain.r*.19;
    if(chip>.43)discard;
    c=texture2D(manilaSigns,boardUV).rgb;
    c=mix(c,vec3(.792,.69,.551),smoothstep(.176,.434,chip)*.77);
    c*=1.+marks;
  }else if(kind==11.||kind==17.){
    if(dot(n,cameraPosition-p)<0.)discard;
    c=texture2D(manilaSigns,boardUV,-.41).rgb;
    float scan=smoothstep(.45,.49,abs(fract(p.y*.413-time*.22)-.5));
    c*=1.12+.09*scan-.08*near*step(.51,fract(p.y*9.8));
    glow=.966;
  }else if(kind==14.||kind==38.){
    // Distant condominium cores also use the district glass shader.
    vec2 pitch=kind==14.?vec2(2.53,3.14):vec2(4.11,2.64);
    vec2 aa=max(vec2(.001),fwidth(uv/pitch)*.57);
    paintFacade(kind==14.?64.:61.,p,n,uv/pitch,aa,grain,distanceToEye,uv,c,glow);
  }else if(kind==24.||kind==5.||kind==27.){
    glow=kind==5.?.89:1.;
    c*=1.17+marks*.31;
    if(kind==27.)c*=.48+.72*step(.08,sin(time*5.3));
  }else if(kind==18.||kind==25.){
    float t=time*.42;
    float wave=sin(uv.x*.48+cos(uv.y*.37+t)*2.+t);
    float band=cos(t+uv.y*.43+wave);
    c=mix(c*.21,vec3(.115,.019,.225),band*.5+.5);
    c=mix(c,vColor.rgb,smoothstep(.12,.91,wave));
    c+=vec3(.04,.76,.58)*smoothstep(.54,.86,band);
    c*=.91+.08*sin(uv.y*8.12);
    glow=.97;
  }else if(kind==3.||kind==30.||kind==34.||kind==49.){
    vec3 eye=normalize(cameraPosition-p);
    float falloff=pow(1.-min(1.,abs(dot(eye,n))),3.);
    if(kind==49.) {
      // A repeating four-pixel ordered screen holds a thin reflection
      // over the furnished shop. No translucent pass or sorting required.
      vec2 pixel=mod(floor(gl_FragCoord.xy),4.);
      float hi=mod(dot(mod(pixel,2.),vec2(2.,3.)),4.);
      float lo=mod(dot(floor(pixel*.5),vec2(2.,3.)),4.);
      float coverage=.122+.48*falloff+.031*grain.a;
      if((4.*hi+lo+.5)/16.>coverage)discard;
    }
    float face=hash(vec2(floor(dot(p,n)*2.),n.z+11.*n.x));
    float pane=hash(vec2(floor(uv.x*.64),floor(uv.y*.31)+face));
    vec3 tangent=abs(n.y)>.88?vec3(1.,0.,0.):normalize(vec3(-n.z,0.,n.x));
    vec3 colour=portalSky(p,normalize(n+tangent*(pane-.5)*.035));
    float tint=kind==34.?.68:kind==49.?.59:kind==30.?.42:.37;
    c=mix(c*(.94+.093*pane)+grain.a*.029,colour,tint+.15*face+.16*falloff);
    c+=vec3(.097,.13,.161)*falloff;
    glow=.46;
  }else if(kind==${foliage}.||kind==${blossom}.){
    paintGardenLeaf(kind,boardUV,vPosition,delta,grain,n,c,glow);
  }else if(kind==6.||kind==21.||kind==26.||kind==33.){
    float rib=kind==6.?sin(uv.x*36.)*.17:kind==21.?-.25*step(.967,fract(uv.y*.83)):0.;
    float dull=kind==33.?.12:kind==26.?.65:kind==21.?.13:.43;
    vec3 ray=reflect(normalize(p-cameraPosition),n);
    float stain=noise(uv*vec2(2.4,.51))+.42*grain.a;
    c=mix(c,vec3(.54,.236,.109),near*dull*smoothstep(.66,.86,stain));
    c*=1.+marks*.82+rib*near;
    c+=vec3(1.,.75,.52)*pow(max(0.,dot(ray,sun)),34.)*(1.-dull);
  }else if(kind==19.||kind==9.){
    c*=.49+marks+.5*smoothstep(.02,.42,fract(uv.y*6.7));
  }else if(kind==20.||kind==32.){
    float stain=noise(uv*.36)+grain.b*.11;
    float rain=1.-smoothstep(.38,.44,stain);
    c*=1.+marks+.16*noise(uv*3.1);
    c=mix(c,vec3(.14,.253,.29),rain*.56*near);
    float fissure=abs(noise(uv*1.32)+.16*noise(uv*4.13)+grain.r*.068-.62);
    float damage=step(.547,stain)*step(fissure,.037);
    c*=1.-near*damage*.49;
  }else if(kind==44.){
    c=stucco(c,uv,grain,near);
  }else if(kind==45.||kind==48.){
    c=aggregate(c,uv,grain,near,kind==45.?1.:0.);
  }else if(kind==46.){
    c*=1.+.39*marks;
    c=mix(c,portalSky(p,n),.17);
    glow=.17;
  }else if(kind==47.){
    c=planks(c,uv,grain,near);
  }else if(kind==29.){
    c=masonry(c,uv,grain,near);
  }else if(kind==28.){
    float mold=noise(uv*.7)+grain.a*.42;
    c*=.61+marks+.43*mold;
    c=mix(c,vec3(.133,.245,.137),.55*smoothstep(.44,.78,mold));
  }else{
    vec2 scale=kind==16.?vec2(1.26):vec2(.384,.337);
    vec2 joint=abs(fract(uv*scale)-.5);
    float seam=step(.483,max(joint.x,joint.y));
    float streak=noise(uv*vec2(2.23,.233))+grain.a*.34;
    float patina=kind==8.||kind==31.?smoothstep(.56,.86,streak):.18;
    c*=1.+marks*.91-.21*seam*near-.35*patina;
    c+=vec3(.05,.017,.014)*patina;
  }
  if(near>0. && glow<.31) {
    vec4 relief=texture2D(reliefMap,plane/${tilePixels}.);
    vec2 bump=(relief.rg-.5)*near;
    vec3 tangent=abs(n.y)>.55?vec3(1.,0.,0.):normalize(vec3(-n.z,0.,n.x));
    bool metal=kind==6.||kind==19.||kind==21.||kind==26.||kind==46.;
    float gloss=(metal?.94:.24)*(.95-.67*relief.b);
    float specular=metal?(.58+.42*relief.a):.068;
    n=normalize(n+(tangent*bump.x+cross(tangent,n)*bump.y)*(metal?.19:.49));
    vec3 halfVector=normalize(normalize(cameraPosition-p)+sun);
    float shine=pow(max(0.,dot(n,halfVector)),mix(9.,81.,gloss));
    c+=mix(vec3(.92,.831,.62),c,specular*.66)*(shine*specular*gloss*near);
  }
  float shadeValue=1.-(1.-shade(vPosition))*(1.-sky)*.64;
  float key=(.46+.54*dot(n,sun))*shadeValue;
  vec3 lit=sunlight(c,key);
  float street=1.-smoothstep(9.,37.,vPosition.y);
  float sheen=.5+.5*sin(.157*uv.x+cos(p.z*.24));
  vec3 bounce=mix(vec3(.07,.61,.72),vec3(.9,.11,.38),sheen);
  lit=lit*mix(vec3(1.,1.,1.04),vec3(.92,.885,.972),street)+street*bounce*.069;
  vec3 outColor=mix(lit,c,glow);
  if(abs(n.y)>.26&&distanceToEye<20.)outColor*=contact(vPosition);
  gl_FragColor=vec4(districtAir(outColor,vPosition),1.);
}
`

export function manilaMaterial(scene: Scene) {
  const material = shader(scene, "Metro Manila", vs, fs)
  material.setTexture("paint", pixelGrain(scene))
  material.setTexture("reliefMap", surfaceTile(scene, "Metro Manila / relief", finishPixels()))
  return material
}
export function signs(scene: Scene) {
  const atlas = signAtlas()
  const texture = RawTexture.CreateRGBATexture(
    new Uint8Array(atlas.data.buffer),
    atlas.width,
    atlas.height,
    scene,
    true,
    false,
  )
  texture.anisotropicFilteringLevel = 4
  texture.name = "Metro Manila / neon"
  return texture
}
