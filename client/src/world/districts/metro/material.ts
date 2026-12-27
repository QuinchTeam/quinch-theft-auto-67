import type { Scene } from "@babylonjs/core/scene.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import { common, shader, vertex } from "../../../rendering/shaders.js"
import { pixelGrain, pixelOrigin, pixelProjection, tilePixels } from "../../../rendering/pixels.js"
import { surface } from "../../../rendering/lighting.js"
import { foliage, blossom } from "../../../rendering/frame.js"
import { bendGardenLeaf, paintGardenLeaf } from "../../../rendering/materials/garden.js"
import { signAtlas, signColumns, signRows } from "./signs.js"

// The fourth component carries a finish, as in the shared architecture
// material. Signs carry their atlas coordinates in RGB. Smoke carries age.
export const finish = {
  sheet: 6,
  louvers: 9,
  apartment: 14,
  workshop: 15,
  tiles: 16,
  screen: 18,
  vent: 19,
  asphalt: 20,
  panel: 21,
  offices: 22,
  tint: 23,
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
  copper: 37,
  gallery: 38,
  smoke: 42,
}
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
  if(color.a>=42.) {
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
  local=position-${pixelOrigin};
  lifespan=age;
  float slot=floor(color.b*255.+.5)+(color.a==17.?256.:0.);
  vec2 atlas=vec2(${signColumns}.,${signRows}.);
  boardUV=(vec2(mod(slot,atlas.x),floor(slot/atlas.x))+.011+.978*color.rg)/atlas;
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
  float id=floor(bearing*12.);
  float block=hash(vec2(id,52.));
  float top=block*.54-.12-clamp(p.y*.0022,0.,.64);
  float show=smoothstep(top-.04,top+.06,ray.y);
  vec3 skyline=mix(vec3(.043,.058,.107),vec3(.186,.204,.279),block);
  vec3 sky=mix(vec3(.23,.43,.54),vec3(.65,.42,.565),.14+.8*noise(ray.xz*3.2+time*.008));
  return mix(skyline,sky,show)+vec3(1.,.83,.52)*pow(max(0.,dot(ray,sun)),87.)*.84;
}

void main(){
  float kind=floor(vColor.a+.5);
  vec2 plane=surfacePlane(local);
  vec4 grain=texture2D(paint,plane/${tilePixels}.)-.5;
  vec2 delta=pixelOffset(plane);
  vec3 p=vPosition+dFdx(vPosition)*delta.x+dFdy(vPosition)*delta.y;
  vec3 n=normalize(vNormal);
  vec2 uv=abs(n.y)>.55?p.xz:abs(n.x)>abs(n.z)?p.zy:p.xy;
  float distanceToEye=distance(vPosition,cameraPosition);
  float near=1.-smoothstep(23.,92.,distanceToEye);
  float marks=dot(grain,vec4(.22,.088,.116,.13));
  float sky=smoothstep(14.,96.,p.y);
  float glow=0.;
  vec3 c=vColor.rgb;
  if(kind>=42.){
    // A fine dither lets the station and traffic show through the plume.
    float density=.9*pow(1.-lifespan,1.42)*smoothstep(.008,.17,lifespan);
    if(hash(floor(gl_FragCoord.xy)+floor(vPosition.y*.91))>density)discard;
    c+=.089*grain.b+.123*lifespan;
  }else if(kind==11.||kind==17.){
    if(dot(n,cameraPosition-p)<0.)discard;
    c=texture2D(manilaSigns,boardUV,-.41).rgb;
    float scan=smoothstep(.45,.49,abs(fract(p.y*.413-time*.22)-.5));
    c*=1.12+.09*scan-.08*near*step(.51,fract(p.y*9.8));
    glow=.966;
  }else if(kind==22.||kind==14.||kind==15.||kind==23.||kind==37.||kind==38.){
    bool home=kind==14.;
    bool works=kind==15.;
    bool mirrored=kind==23.;
    bool copper=kind==37.;
    bool gallery=kind==38.;
    vec2 pitch=home?vec2(2.53,3.14):works?vec2(2.03,3.8):mirrored?vec2(3.4,5.1):
      copper?vec2(1.86,5.73):gallery?vec2(4.11,2.64):vec2(2.26,3.55);
    vec2 id=uv/pitch;
    vec2 cell=floor(id);
    vec2 at=fract(id);
    float facade=floor((abs(n.x)>abs(n.z)?p.x:p.z)*.4+.5);
    float variance=hash(cell+facade*.071);
    float level=hash(vec2(facade,cell.y));
    vec2 gap=abs(at-.5);
    vec2 aa=max(vec2(.01),fwidth(id)*.45);
    vec2 width=home?vec2(.329,.282):works?vec2(.404,.18):copper?vec2(.316,.467):
      gallery?vec2(.492,.241):mirrored?vec2(.483,.486):vec2(.47,.413);
    vec2 frame=1.-smoothstep(width-aa,width+aa,gap);
    float pane=frame.x*frame.y;
    float shine=step(home?.54:works?.8:mirrored?.93:gallery?.71:.69,variance);
    vec3 light=mix(vec3(.94,.581,.291),vec3(.216,.947,1.),step(.58,level));
    light=mix(light,vec3(.872,.258,.499),step(.87,level));
    float edges=1.-smoothstep(.21,.68,max(aa.x,aa.y));
    vec3 glass=mix(c*.54,portalSky(p,n),.49)+grain.a*.035;
    if(mirrored){
      glass=mix(vec3(.019,.081,.13)+c*.128,portalSky(p,n),.76);
      light=vec3(.28,.813,.94);
    }
    if(copper){
      glass*=vec3(.74,.62,.61);
      light=vec3(1.,.49,.144);
    }
    if(gallery)light=mix(vec3(.611,.433,1.),vec3(.161,1.,.94),step(.51,level));
    glass=mix(glass,light*(.51+.32*variance),shine*(.43+.34*edges));
    vec3 trim=c*(.77+marks*.6+level*.18);
    if(copper)trim=mix(c,vec3(.534,.26,.167),.59)*(.91+.19*at.x);
    else if(gallery)trim*=.52+.188*step(.221,at.y);
    else if(!home&&!works)trim*=.64;
    c=mix(trim,glass,mix(.53,pane,edges));
    c*=1.-.14*near*step(.96,fract(at.x*2.));
    c+=vec3(.08,.15,.166)*smoothstep(.34,.42,at.y)*pane*.33;
    glow=pane*(.3+.42*shine)+.086*sky;
    if(mirrored||gallery){
      float ribbon=smoothstep(.447,.474,gap.y)*step(.53,level);
      c+=light*ribbon*.48*edges;
      glow+=ribbon*.19;
    }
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
  }else if(kind==3.||kind==30.||kind==34.){
    c=mix(c,portalSky(p,n),kind==34.?.79:.54);
    float highlight=step(.91,fract((uv.y+uv.x*.62)*.78));
    c+=vec3(.25,.41,.5)*highlight*near;
    glow=.48;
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
  }else if(kind==28.){
    float mold=noise(uv*.7)+grain.a*.42;
    c*=.61+marks+.43*mold;
    c=mix(c,vec3(.133,.245,.137),.55*smoothstep(.44,.78,mold));
  }else{
    vec2 scale=kind==29.?vec2(2.,3.4):kind==16.?vec2(1.26):vec2(.384,.337);
    vec2 joint=abs(fract(uv*scale)-.5);
    float seam=step(.483,max(joint.x,joint.y));
    float streak=noise(uv*vec2(2.23,.233))+grain.a*.34;
    float patina=kind==8.||kind==31.?smoothstep(.56,.86,streak):.18;
    c*=1.+marks*.91-.21*seam*near-.35*patina;
    c+=vec3(.05,.017,.014)*patina;
  }
  float shadeValue=1.-(1.-shade(vPosition))*(1.-sky)*.64;
  float key=(.46+.54*dot(n,sun))*shadeValue;
  vec3 lit=sunlight(c,key);
  float street=1.-smoothstep(9.,37.,vPosition.y);
  float sheen=.5+.5*sin(.157*uv.x+cos(p.z*.24));
  vec3 bounce=mix(vec3(.07,.61,.72),vec3(.9,.11,.38),sheen);
  lit=lit*mix(vec3(.96,.94,1.04),vec3(.77,.71,.85),street)+street*bounce*.088;
  vec3 outColor=mix(lit,c,glow);
  if(abs(n.y)>.26&&distanceToEye<20.)outColor*=contact(vPosition);
  gl_FragColor=vec4(districtAir(outColor,vPosition),1.);
}
`

export function manilaMaterial(scene: Scene) {
  const material = shader(scene, "Metro Manila", vs, fs)
  material.setTexture("paint", pixelGrain(scene))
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
