import type { Scene } from "@babylonjs/core/scene.js"
import { common, shader, surface, vertex } from "./material.js"

// In the forest meshes alpha encodes material. Negative weights are bark
// (-2 for palms), zero is a twig, 0..1 is leaf flex and 2 is fruit.
const treeVertex =
  common +
  vertex +
  `
attribute vec2 uv;
varying vec3 vDetail;
void main() {
  vec4 p = world * vec4(position, 1.);
  float phase = dot(world[3].xz,vec2(.81,-.42));
  float gust = sin(time*1.46+phase+p.z*.32)+.46*sin(time*2.2+phase+p.x*.53);
  float crown = smoothstep(2.,18.,position.y);
  p.xz += vec2(.154,.069) * gust * crown;
  if(color.a > 0. && color.a < 1.5) {
    float flutter = sin(dot(p.xyz,vec3(1.36,2.71,-2.28))+time*4.6);
    p.xyz += vec3(.052*gust,.052*flutter,.036*flutter) * color.a * uv.y;
  }
  vPosition=p.xyz;
  vNormal=normalize(mat3(world)*normal);
  vDetail=vec3(uv,position.y);
  vColor=color;
  if(color.a>0. && color.a<1.5) {
    // Sunward shoots are warmer. Keep the shaded, interior leaves blue-green.
    float facing=dot(p.xz-world[3].xz,sun.xz);
    float glow=smoothstep(-2.6,2.7,facing);
    float tint=sin(phase*5.42);
    vColor.rgb*=mix(vec3(.78,.88,.96),vec3(1.18,1.09,.91),glow)
      +tint*vec3(.105,.027,-.087);
  }
  gl_Position=viewProjection*p;
}
`

const treeFragment =
  common +
  surface +
  `
varying vec3 vDetail;

// Short offset fissures, lighter ridges and knots, all in limb coordinates.
vec3 bark(vec3 base,vec2 uv,float height) {
  vec2 p=uv*vec2(15.,2.62);
  float wash=noise(p*vec2(.43,.59));
  float grain=noise(p*vec2(2.1,1.8));
  p.x+=1.37*wash+.28*grain+.105*sin(p.y*3.7);
  vec2 cell=p*vec2(.33,.27);
  vec2 knot=fract(cell)-.5;
  float ring=length(knot*vec2(1.32,1.));
  float spot=step(.58,hash(floor(cell)));
  float scar=spot*(1.-smoothstep(.097,.247,ring));
  p.x+=smoothstep(-.05,.05,knot.x)*scar-.5*scar;
  float line=fract(p.x);
  float edge=min(line,1.-line);
  float split=noise(vec2(floor(p.x+.5)*17.,p.y*1.63));
  float cut=(1.-smoothstep(.018,.125,edge))*smoothstep(.21,.57,split);
  float light=(1.-smoothstep(.02,.13,abs(line-.145)))*split;
  float grooves=noise(p*vec2(5.9,2.8));
  float scale=.73+.26*grain+.23*wash+.29*(grooves-.5);
  scale+=.095*hash(vec2(floor(p.x),floor(p.y*.73)))-.42*cut+.24*light;
  scale+=scar*(.23*sin(ring*114.)-.3);
  // Pick out warm splinters at the shoulders of the dark grooves.
  float chips=noise(floor(p*vec2(6.,4.))*.79);
  scale+=.17*step(.72,chips)*step(.5,grain)-.22*step(chips,.26)*step(grain,.5);
  vec3 wood=base*max(.27,scale);
  float moss=1.-smoothstep(.06,1.43,height+1.64*(wash-.59)+.32*grain);
  float flecks=smoothstep(.67,.8,wash*.61+grain*.28+grooves*.32+chips*.12);
  return mix(wood,vec3(.52,.61,.29)*scale,.57*moss+.33*flecks);
}

void main(){
  vec3 n=normalize(vNormal);
  vec3 eye=normalize(cameraPosition-vPosition);
  float diffuse=dot(n,sun);
  float d=distance(cameraPosition,vPosition);
  vec3 col=vColor.rgb;
  float tag=vColor.a;
  vec2 uv=vDetail.xy;
  float texel=max(fwidth(uv.x)*15.,fwidth(uv.y)*2.62);
  if(tag<-.5){
    if(tag< -1.5) {
      float cuts=fract(uv.y*3.65+.16*sin(uv.x*12.)+.057*sin(uv.x*47.));
      col*=.74+.24*noise(uv*vec2(43.,3.8))+.18*cuts-.31*(1.-smoothstep(.02,.13,cuts));
    } else if(texel<.40 && d<34.) {
      float fade=max(smoothstep(.068,.40,texel),smoothstep(23.,34.,d));
      col=mix(bark(col,uv,vDetail.z),col,fade);
    }
    float light=.29+.31*smoothstep(-.24,.14,diffuse)+.36*max(0.,diffuse);
    float shadow=shade(vPosition);
    col=sunlight(col,light*(.57+.43*shadow));
    col*=.72+.28*smoothstep(-.1,1.32,vDetail.z);
    col+=vec3(.082,.057,.025)*smoothstep(.57,.87,diffuse);
  } else if(tag>1.5) {
    float glow=smoothstep(-.54,.72,diffuse);
    float shine=pow(max(0.,dot(n,normalize(sun+eye))),28.);
    col=col*mix(vec3(.74,.43,.38),vec3(1.17,1.18,.78),glow);
    col+=vec3(1.,.81,.50)*shine*.71+vec3(.08,.045,.01)*max(0.,n.y);
  } else if(tag>0.) {
    float lit=.35+.32*smoothstep(-.07,.23,diffuse)+.33*max(0.,diffuse);
    float back=pow(max(0.,-dot(eye,sun)),3.);
    float tip=smoothstep(.43,1.,uv.y);
    float ridge=1.-smoothstep(.0,.09,abs(uv.x));
    float vein=fract((uv.y-abs(uv.x)*.17)*4.);
    ridge+=.49*(1.-smoothstep(.04,.12,abs(vein-.5)))*(1.-abs(uv.x));
    col=sunlight(col,lit)*(.83+.18*uv.y+.095*abs(uv.x));
    col+=vec3(.14,.13,.033)*(tip*.50+ridge*.63)*(1.-smoothstep(7.,20.,d));
    col+=vec3(.26,.225,.053)*back*(.42+.58*lit);
  } else {
    col=sunlight(col,.44+.33*max(0.,diffuse));
  }
  gl_FragColor=vec4(mist(col,vPosition),1.);
}
`

export function treeMaterial(scene: Scene) {
  return shader(scene, "trees", treeVertex, treeFragment, ["uv"])
}
