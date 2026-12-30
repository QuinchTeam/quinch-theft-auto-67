import type { Scene } from "@babylonjs/core/scene.js"
import { common, shader, vertex } from "../../rendering/shaders.js"
import { surface } from "../../rendering/lighting.js"
import { glassReflections } from "../../rendering/materials/fenestration.js"
import { pixelGrain, pixelOrigin, pixelProjection, tilePixels } from "../../rendering/pixels.js"
import { columns, rows } from "./kit.js"
import { lettering } from "./signs.js"

export function bayMaterial(scene: Scene) {
  // Each mall batch uses the same vertex layout. Keep both shader programs
  // alive when the last cluster streams out during asynchronous compilation.
  const material = shader(
    scene,
    "Bay City",
    common +
      vertex +
      `
    varying vec3 vLocal;
    varying vec2 vUV;
    void main(){
      vec4 p=world*vec4(position,1.);
      vPosition=p.xyz;
      vLocal=vPosition-${pixelOrigin};
      vNormal=normalize(mat3(world)*normal);
      vColor=color;
      vUV=vec2(0.);
      if(color.a>=30. && color.a<33.) {
        float slot=floor(color.b*255.+.5)+(color.a-30.)*256.;
        vUV=(vec2(mod(slot,${columns}.),floor(slot/${columns}.))+
          vec2(.005+.99*color.r,.975-.95*color.g))/vec2(${columns}.,${rows}.);
      }
      gl_Position=viewProjection*p;
    }
  `,
    common +
      surface +
      glassReflections +
      pixelProjection +
      `
    varying vec3 vLocal;
    varying vec2 vUV;
    uniform sampler2D paintSheet;
    uniform sampler2D signSheet;
    void main(){
      vec3 n=normalize(vNormal);
      vec3 eye=normalize(cameraPosition-vPosition);
      vec3 ray=reflect(-eye,n);
      vec2 grid=surfacePlane(vLocal);
      vec2 ix=floor(grid);
      vec2 offset=pixelOffset(grid);
      vec3 p=vLocal+dFdx(vLocal)*offset.x+dFdy(vLocal)*offset.y+${pixelOrigin};
      vec4 speck=texture2D(paintSheet,(ix+.5)/${tilePixels}.)-.5;
      float close=1.-smoothstep(25.,118.,length(cameraPosition-p));
      float kind=floor(vColor.a+.5);
      float grain=dot(speck,vec4(.54,.31,.19,.14));
      vec3 sheen=skyGlint(ray,18.);
      float side=1.-abs(dot(eye,n));
      float fine=grain*close;
      vec3 color=vColor.rgb;
      vec2 q=(ix+.5)/32.;
      vec2 pos=p.xz-vec2(1996.,1320.);
      float storey=mod(p.y-8.055+.017,8.);
      // Interior spaces use a cooler ceiling bounce and warm shop lights.
      // Roof openings and the streets between buildings receive direct sun.
      bool basement=p.y<7.99;
      bool gallery=abs(pos.x)<132.2 && abs(pos.y)<270.1;
      bool cinema=pos.x>155.8 && pos.x<276.2 && abs(pos.y)<248.2;
      bool garage=gallery && (abs(pos.y)>222. || (abs(pos.y)>154. && p.y>=32.));
      float indoor=(basement || ((gallery||cinema) && p.y<32.) || (garage && p.y<56.))?1.:0.;
      float sky=n.y*.5+.5;
      vec3 bounce=mix(vec3(.62,.68,.72),vec3(.93,.91,.87),sky);
      if(garage||basement) bounce*=vec3(.82,.89,.94);
      if(abs(n.y)<.2)bounce*=.84+.16*smoothstep(.0,1.12,storey);
      vec2 pool=vec2(pos.x+59.,abs(pos.y)-32.);
      float aquariumGlow=1.-smoothstep(3.6,14.,length(pool));
      if(indoor>.5 && !garage && !basement) {
        // Warm coves and cool skylights leave a soft reflection in the malls.
        float spill=pow(abs(cos(pos.x*.15)*cos(pos.y*.198)),4.);
        bounce*=.956+.09*spill;
        bounce+=vec3(-.19,.07,.19)*aquariumGlow;
        bounce+=cycle.z*(vec3(.12,.025,-.1)*spill-vec3(.035,.052,.074));
      }
      float direct=.12+.88*smoothstep(-.59,1.,dot(n,sun));
      float glow=0.;
      if(kind>=30. && kind<33.){
        if(dot(eye,n)<0.)discard;
        color=texture2D(signSheet,vUV).rgb;
        glow=.94;
      } else if(kind==20. || kind==28.) {
        float fresnel=side*side;
        float reflection=smoothstep(-.33,.56,ray.y);
        vec3 skyGlass=skyReflection(mix(vec3(.11,.255,.35),vec3(.79,.91,1.),reflection),ray);
        float stripe=1.-smoothstep(.06,.21,abs(fract(ray.y*2.7+ray.x*.65)-.5));
        if(kind==28.) {
          vec2 panel=abs(fract(q*vec2(2.1,3.))-.5);
          color=mix(color,skyGlass,.17+.33*fresnel);
          color+=.22*close*smoothstep(.43,.49,max(panel.x,panel.y));
        } else color=mix(color,skyGlass,.25+.53*fresnel)+.13*stripe*(1.-.74*cycle.z);
        color+=sheen*.45;
        glow=.56*(1.-.73*cycle.z*step(27.5,kind));
      } else if(kind==18. || kind==19. || kind==4. || kind==27.) {
        vec2 tile=floor(q*.68);
        vec2 joint=abs(fract(q*.68)-.5);
        float grout=smoothstep(.472,.498,max(joint.x,joint.y))*close;
        float mineral=noise(q*3.2+noise(q*1.1)*1.4);
        color*=1.+.052*(hash(tile)-.5)+.074*fine-.135*grout;
        if(kind==19.)color*=.94+.09*mineral+.13*step(.43,speck.g)*close;
        if(kind==18.) {
          float lightStrip=pow(abs(cos((p.x+ray.x*4.)*.78)),18.);
          float edge=pow(abs(cos((p.z+ray.z*3.)*.47)),7.);
          color=mix(color,vec3(.56,.72,.83),.23*side*side);
          color+=vec3(.17,.147,.089)*lightStrip*edge;
          if(indoor>.5 && n.y>.45){
            float reflected=length(pool+ray.xz*4.1/max(.16,ray.y));
            color=mix(color,vec3(.25,.78,.97),.39*(1.-smoothstep(2.,6.,reflected))*aquariumGlow);
          }
          color-=.065*(1.-smoothstep(0.,.048,abs(mineral-.56)))*close;
        }
        if(kind==27.) {
          vec2 rink=abs(pos-vec2(85.,0.));
          float red=1.-smoothstep(.09,.16,min(rink.y,abs(rink.y-26.)));
          float blue=1.-smoothstep(.10,.18,abs(rink.y-8.5));
          float faceOff=abs(length(rink-vec2(7.,19.))-4.3);
          red=max(red,1.-smoothstep(.035,.11,faceOff));
          blue=max(blue,1.-smoothstep(.06,.12,abs(length(rink)-4.6)));
          color=mix(mix(color,vec3(.86,.22,.28),red),vec3(.12,.46,.76),blue);
          color+=.13*side+.17*sheen+.035*sin(q.y*8.+q.x*4.);
        }
      } else if(kind==1. ||kind==7.) {
        float wood=noise(q*vec2(1.45,18.));
        color*=.88+.21*wood+.094*fine;
        if(kind==7.) color*=1.-.21*step(.91,fract(q.y*3.2))*close;
      } else if(kind==5.) {
        glow=1.;
        color*=1.11;
      } else if(kind==6.) color*=.89+.06*fine+.24*side+.4*sheen+.11*ray.y;
      else if(kind==23.) {
        glow=.9;
        color*=.96+.12*sin(q.y*77.+time*4.)+.15*smoothstep(.72,1.,fract((p.x+p.z)*.08-time*.14));
      } else if(kind==22.) {
        // Wrap a single looping reef around each LED column. Measure angle in
        // turns so the caustics, bubbles and fish cross the seam together.
        float a=atan(pool.y,pool.x);
        float h=p.y-9.4;
        float t=h*.28+time*.36;
        float ribbon=sin(t+a*3.)+cos(a*5.-t*.8);
        float foam=pow(noise(q*1.6+time*.5),8.);
        color=mix(vec3(.018,.143,.63),vec3(.14,.93,1.),smoothstep(-1.,1.8,ribbon));
        color+=foam*.8+.21*pow(abs(sin(2.5*t+ribbon)),26.);
        float reef=1.6+.8*sin(8.*a)+.44*cos(19.*a)+noise(q*vec2(4.,1.3))*2.3;
        if(h<reef)color=mix(vec3(.87,.16,.49),vec3(1.,.69,.49),noise(q*2.1));
        for(int j=0;j<3;j++){
          float i=float(j);
          vec2 uv=vec2(a/6.2831853*4.+time*(.14+i*.036)+i*.72,h*.182+i*.31);
          vec2 cell=fract(uv)-.5;
          cell.y+=.11*sin(time*1.46+floor(uv.y)*2.8+i*.93);
          float s=.51+.15*i;
          vec2 fish=cell/s;
          if(length(fish*vec2(3.7,7.))<1. || (fish.x>.154 && fish.x<.387 && abs(fish.y)<(fish.x-.15)*.86)){
            color=i<.5?vec3(1.,.89,.31):i<1.5?vec3(1.,.36,.22):vec3(.02,.21,.53);
            if(abs(fish.x+.034)<.04 || abs(fish.x-.12)<.021)color=vec3(.98,.97,.77);
            if(length(fish-vec2(-.158,.042))<.029)color=vec3(.06,.14,.24);
          }
        }
        float bubble=length(fract(vec2(a*2.864789,h*.45-time*.3+sin(a*8.)))-.5);
        color+=.55*(1.-smoothstep(.005,.024,abs(bubble-.061)));
        color*=.96+.04*sin(p.y*72.);
        glow=.95;
      } else if(kind==25.||kind==8.||kind==2.) {
        vec2 block=q*(kind==2.?vec2(1.34,3.8):vec2(.31,.27));
        if(kind==2.)block.x+=mod(floor(block.y),2.)*.5;
        vec2 j=abs(fract(block)-.5);
        float seam=kind==25.?0.:smoothstep(.48,.497,max(j.x,j.y));
        color*=.94+.117*hash(floor(block))+.24*fine-.18*close*seam;
      } else if(kind==24.||kind==35.) {
        color*=.83+.22*noise(q*3.6)+.35*fine+.085*speck.a;
      } else color*=1.+.062*fine;
      vec3 lit=indoor>.5?color*bounce:litSurface(color,direct,p);
      color=mix(lit,color,glow);
      if(n.y>.35)color*=contact(p);
      gl_FragColor=vec4(mist(color,vPosition),1.);
    }
  `,
    [],
    "material",
  )
  material.setTexture("paintSheet", pixelGrain(scene))
  let atlas: ReturnType<typeof lettering> | undefined
  function flush() {
    if (!atlas) {
      atlas = lettering(scene)
      material.setTexture("signSheet", atlas.texture)
    }
    atlas.flush()
  }
  const glazing = shader(
    scene,
    "Bay glass",
    common +
      vertex +
      `
    void main(){
      vec4 p=world*vec4(position,1.);
      vNormal=normalize(mat3(world)*normal);
      vPosition=p.xyz;
      vColor=color;
      gl_Position=viewProjection*p;
    }
  `,
    common +
      glassReflections +
      `
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec4 vColor;
    void main(){
      vec3 n=normalize(vNormal);
      vec3 eye=normalize(cameraPosition-vPosition);
      vec3 ray=reflect(-eye,n);
      float fresnel=pow(1.-abs(dot(eye,n)),3.);
      vec3 sky=mix(vec3(.09,.235,.32),vec3(.69,.90,1.),smoothstep(-.27,.54,ray.y));
      float stripe=1.-smoothstep(.04,.19,abs(fract(ray.y*3.+ray.x*.45)-.5));
      float farPlane=smoothstep(27.,150.,length(cameraPosition-vPosition));
      vec3 pane=mix(vColor.rgb,skyReflection(sky,ray),.75)+.22*stripe*(1.-.72*cycle.z)+.67*skyGlint(ray,45.);
      gl_FragColor=vec4(mist(pane,vPosition),min(.87,.12+.11*stripe+.42*fresnel+.42*farPlane));
    }
  `,
    [],
    "material",
  )
  glazing.alpha = 0.99
  return { material, glazing, flush }
}
