import type { Scene } from "@babylonjs/core/scene.js"
import { common, shader, vertex } from "../../rendering/shaders.js"
import { surface } from "../../rendering/lighting.js"
import { pixelGrain, pixelOrigin, pixelProjection, tilePixels } from "../../rendering/pixels.js"
import { swellGLSL } from "../water/waves.js"
import { coastLight } from "../water/optics.js"
import { finish, marine, mineral } from "./scenery.js"
import { grottoLight } from "./grotto.js"

const sceneryVertex =
  common +
  vertex +
  `
attribute vec2 uv;
varying vec2 vDetail;
varying vec3 vRest;
${swellGLSL}
void main() {
  vRest=position-${pixelOrigin};
  vPosition=position;
  if(color.a>=${finish.pad}. && color.a<${marine.blade}.)
    vPosition.y+=surfaceField(position,fract(color.a)*10.,1.).y;
  if(color.a==${marine.blade}.){
    float current=sin(1.17*time+.71*position.x+.39*position.z+1.4*uv.y);
    vPosition.xz+=uv.y*uv.y*(vec2(.116,.037)*current+vec2(.035,.024)*sin(.78*time+position.z));
  }
  vDetail=uv;
  vNormal=normalize(normal);
  vColor=color;
  gl_Position=viewProjection*vec4(vPosition,1.);
}
`

const sceneryFragment =
  common +
  surface +
  coastLight +
  grottoLight +
  pixelProjection +
  `
varying vec2 vDetail;
varying vec3 vRest;
uniform sampler2D paint;

// Thin bands of quartz split along the bedding planes. Broken pieces have
// fresh exposed faces. Lichen and moss colonise only the older outcrops.
vec3 stone(vec3 col,vec3 p,vec3 normal,vec2 uv,vec4 fleck,float close,bool outcrop){
  vec2 q=p.xz+p.y*vec2(.73,.47);
  float streak=noise(q*1.35);
  float fault=abs(noise(q*1.9+noise(q*3.4)*.22)-.48);
  float chip=(1.-smoothstep(.01,.054,fault))*(.6+.4*fleck.g);
  float seam=fract(p.y*2.43+dot(p.xz,vec2(.35,.21))+streak*.64+uv.x);
  float vein=1.-smoothstep(.02,.113,abs(seam-.4+fleck.r*.075));
  float glint=step(.34,fleck.r)*step(.13,fleck.b);
  col*=.89+.19*streak+.13*fleck.a+close*(.11*seam-.21*chip);
  col+=vec3(.21,.18,.14)*(vein*.69+glint*.44)*close;
  if(outcrop){
    float wet=noise(q*.93)+.49*fleck.b+.24*fleck.a;
    float ledge=smoothstep(.14,.88,normal.y);
    float moss=smoothstep(.51,.75,wet+.55*ledge+.23*uv.y-.41);
    float lichen=step(.69,wet)*step(-.26,normal.y)*close;
    vec3 green=mix(vec3(.19,.29,.17),vec3(.61,.67,.28),.54+.58*fleck.a+.67*fleck.g);
    col=mix(col,green,.89*moss);
    col+=vec3(.136,.14,.075)*lichen*step(.09,fleck.r);
    col*=.66+.34*smoothstep(-.15,.43,uv.y);
  }
  return col;
}

void main(){
  vec2 plane=surfacePlane(vRest);
  vec4 fleck=texture2D(paint,plane/${tilePixels}.)-.5;
  vec2 delta=pixelOffset(plane);
  vec2 uv=vDetail+dFdx(vDetail)*delta.x+dFdy(vDetail)*delta.y;
  vec3 p=vRest+${pixelOrigin}+dFdx(vRest)*delta.x+dFdy(vRest)*delta.y;
  vec3 n=normalize(vNormal+clamp(dFdx(vNormal)*delta.x+dFdy(vNormal)*delta.y,vec3(-.18),vec3(.18)));
  vec3 col=vColor.rgb+clamp(dFdx(vColor.rgb)*delta.x+dFdy(vColor.rgb)*delta.y,vec3(-.085),vec3(.085));
  float kind=floor(vColor.a+.5);
  float near=1.-smoothstep(9.,29.,distance(cameraPosition,vPosition));
  float grain=dot(fleck,vec4(.16,.11,.09,.055));
  float diffuse=dot(n,sun);
  float light=.35+.29*smoothstep(-.14,.09,diffuse)+.23*max(0.,diffuse)+.13*smoothstep(.56,.72,diffuse);
  if(kind<=${finish.slab}.){
    col=stone(col,p,n,uv,fleck,near,kind==${finish.boulder}.);
    float slick=kind==${finish.slab}. ? 1.-smoothstep(.0,.118,uv.y+.047*grain)
                                     : 1.-smoothstep(.06,.31,p.y+grain*.27);
    vec3 eye=normalize(cameraPosition-vPosition);
    col=col*(1.-.26*slick)+vec3(.34,.43,.49)*slick*pow(max(0.,dot(n,normalize(sun+eye))),19.);
  } else if(kind==${finish.shell}.){
    float rib=cos(uv.x*56.55);
    float band=step(.69,fract(uv.y*3.2+fleck.g*.21));
    col=mix(col,vec3(.96,.54,.39),near*.35*band);
    col+=vec3(.073,.11,.14)*near*rib;
  } else if(kind==${finish.star}.){
    float spots=1.-smoothstep(.11,.32,length(vec2(uv.x,fract(uv.y*3.9)-.5)));
    col=mix(col,vec3(1.,.91,.66),near*spots);
    col*=1.-.19*uv.x;
  } else if(kind==${finish.driftwood}.){
    float scuff=step(.49,noise(p.xz*7.+fleck.b*.7));
    col*=.87+.16*scuff+.19*fleck.g;
  } else if(kind==${finish.kelp}.){
    col*=.82+.24*uv.y+.19*step(abs(uv.x),.24);
  } else if(kind==${finish.pad}.){
    float r=length(uv);
    float ray=fract(atan(uv.x,uv.y)*1.91+.5+.09*fleck.r);
    float veins=(1.-smoothstep(0.,.086,abs(ray-.5)))*smoothstep(.0,.25,r);
    col+=near*vec3(.23,.17,.045)*(veins+.73*smoothstep(.82,.96,r));
    col*=.94+.18*fleck.a;
    col*=1.-.32*near*smoothstep(.89,.97,r)*step(uv.y,-.16);
  } else if(kind==${finish.flower}.){
    col+=near*vec3(.08,.16,.096)*(1.-smoothstep(.01,.24,abs(uv.x)));
    light=.56+.4*max(0.,diffuse);
  } else if(kind==${marine.blade}.){
    col*=.64+.44*uv.y+.14*(1.-abs(uv.x));
    light=.67+.26*abs(diffuse);
  } else if(kind==${marine.coral}.){
    float polyps=step(.23,fleck.r)*step(.08,fleck.a);
    col+=vec3(.21,.138,.078)*polyps*near;
    light=.58+.41*max(0.,diffuse);
  } else if(kind==${marine.clam}.){
    col*=.86+.19*cos(uv.x*43.98)+.12*uv.y;
    light=.61+.39*max(0.,diffuse);
  }
  col=brushPaint(col,fleck,.93*near);
  col=dapple(col,p,-p.y,.85,near);
  col=litSurface(col*(1.+.78*grain),light*(.64+.36*shade(p)),p);
  col+=firelight(p)*.47;
  if(kind==${mineral}.){
    vec3 eye=normalize(cameraPosition-p);
    float shine=pow(max(0.,dot(n,normalize(sun+eye))),13.);
    col=brushPaint(vColor.rgb,fleck,.59*near)*(.92+.31*uv.x+.18*abs(dot(n,eye)))+shine*.66;
  } else if(p.y<-.65)col=grotto(col,p);
  gl_FragColor=vec4(mist(col*contact(p),vPosition),1.);
}
`

export function sceneryMaterial(scene: Scene) {
  const material = shader(scene, "shore and stone", sceneryVertex, sceneryFragment, ["uv"])
  material.setTexture("paint", pixelGrain(scene))
  return material
}
