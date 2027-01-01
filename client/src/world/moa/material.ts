import type { Scene } from "@babylonjs/core/scene.js"
import { common, shader, vertex } from "../../rendering/shaders.js"
import { surface } from "../../rendering/lighting.js"
import { glassReflections } from "../../rendering/materials/fenestration.js"
import { pixelGrain, pixelOrigin, pixelProjection, tilePixels } from "../../rendering/pixels.js"
import { globe, levelY, mallX, mallZ } from "../../../../shared/moa/site.js"
import { pawPark, pitch, sanctuary } from "../../../../shared/moa/sky.js"
import { globeHeight } from "./globe.js"
import { columns, rows, skylineLattice, skylineRecess, skylineShell } from "./kit.js"
import { lettering } from "./signs.js"

// The skyline uses the same paint sheet, without the close-up lettering or interiors.
const mallDistancePaint = `
// Let the wire cage merge into a gilt rim before the lines are subpixel.
vec3 distantGlobe(vec3 paint, vec3 p) {
  vec3 n=normalize(p-vec3(${globe.x}.,${globeHeight},${globe.z}.));
  vec2 wire=vec2(atan(n.z,n.x)*2.865,n.y*5.);
  vec2 span=fwidth(wire);
  vec2 grid=abs(fract(wire+.5)-.5);
  float edge=min(grid.x,grid.y);
  float size=max(span.x,span.y);
  float line=(1.-smoothstep(.035,.096+.33*size,edge))*(1.-smoothstep(.26,.88,size));
  float rim=1.-smoothstep(0.,.54,abs(dot(normalize(cameraPosition-p),n)));
  vec3 brass=sunlight(vec3(.95,.716,.392),.47+.53*max(0.,dot(n,sun)));
  vec3 ocean=paint*(.74+.26*max(0.,n.y))+.075*vec3(.16,.47,.96);
  brass+=cycle.z*vec3(.264,.225,.126);
  return mix(ocean,brass,max(.77*line,.62*rim));
}

vec3 distantMall(vec3 paint, vec3 p, vec3 n, float kind) {
  vec2 plan=p.xz-vec2(${mallX}.,${mallZ}.);
  vec2 uv=abs(n.y)>.55?plan:vec2(abs(n.x)>.5?plan.y:plan.x,p.y);
  // A metre per brush pixel, coarsening with the projected footprint.
  vec4 dab=texture2D(paintSheet,uv/128.)-.5;
  vec2 pixel=fwidth(uv);
  float detail=1.-smoothstep(2.,7.,max(pixel.x,pixel.y));
  float glow=0.;
  if (n.y>.55) {
    if (p.y<11.) {
      float r=length(plan-vec2(${globe.x - mallX}.,0.));
      if (r<44.5) {
        paint=mix(vec3(.385,.573,.275),vec3(.25,.313,.383),smoothstep(23.,25.,r));
        paint+=vec3(.416,.358,.244)*detail*(1.-smoothstep(.3,1.68,abs(r-25.)));
        paint*=.69+.31*smoothstep(6.,22.,r);
      } else if (paint.b>paint.r) {
        // Pale broken lines on the two main approach roads.
        float vertical=abs(plan.x+179.);
        float horizontal=abs(plan.y);
        float middle=min(vertical,horizontal);
        float dash=fract((vertical<horizontal?plan.y:plan.x)*.085);
        paint+=vec3(.38,.35,.27)*step(.42,dash)*detail*(1.-smoothstep(.36,1.4,middle));
      } else {
        vec2 slab=abs(fract(plan/13.)-.5);
        paint*=1.-.115*detail*step(.465,max(slab.x,slab.y));
      }
      // A contact shadow makes the long plinth meet the promenade.
      vec2 wall=max(abs(plan)-vec2(132.,270.),0.);
      paint*=.64+.36*smoothstep(0.,26.,length(wall));
      vec2 walkway=vec2(min(abs(plan.x+191.),abs(plan.x-285.)),mod(plan.y+17.,34.)-17.);
      float lantern=1.-smoothstep(.6,14.,length(walkway));
      float scatter=1.-smoothstep(21.,40.,r);
      glow=cycle.z*(.44*lantern+.19*scatter);
      paint+=vec3(.25,.13,.023)*lantern*cycle.z;
    } else if (abs(p.y-${levelY(4) + 0.7})<.12) {
      float boundary=min(abs(abs(plan.x)-${pitch.halfWidth}.),abs(abs(plan.y)-${pitch.halfLength}));
      float line=min(min(boundary,abs(plan.y)),abs(length(plan)-9.15));
      paint*=.91+.09*step(.5,fract(plan.y*.065));
      paint+=vec3(.54,.49,.42)*detail*(1.-smoothstep(.2,1.24,line));
      glow=cycle.z*.28;
    } else {
      vec2 tile=uv/vec2(18.,31.);
      float seam=1.-smoothstep(.025,.115,abs(fract(tile.x)-.5));
      paint*=1.+(.14*(hash(floor(tile))-.5)-.2*seam)*detail;
      if (abs(p.y-${levelY(4) + 0.1})<.08) {
        // Rooftop gardens keep their surveyed centres and the gaps between them.
        vec2 park=abs(plan-vec2(${pawPark.u}.,${pawPark.v}.))-vec2(${pawPark.w / 2}.,${pawPark.d / 2}.);
        vec2 yard=abs(vec2(mod(plan.x+51.5,103.)-51.5,abs(plan.y)-97.))-vec2(22.,16.);
        vec2 garden=(plan-vec2(${sanctuary.u}.,${sanctuary.v}.))/vec2(${sanctuary.rx}.,${sanctuary.rz}.);
        float d=min(min(max(park.x,park.y),max(yard.x,yard.y)),(length(garden)-1.)*18.);
        float green=1.-smoothstep(-1.,1.8,d+1.8*dab.a);
        paint=mix(paint,vec3(.369,.582,.29)*(.91+.26*dab.b),green);
        float bank=abs(abs(plan.x)-42.);
        if(abs(plan.y)<51.) paint=mix(paint,vec3(.201,.44,.544),1.-smoothstep(2.8,4.5,bank));
        paint*=.67+.33*smoothstep(0.,27.,154.-abs(plan.y));
      }
    }
  } else if (kind==${skylineRecess}.) {
    // Deep slots with an occasional lit bay. Group the lamps before
    // individual parked cars and railings can be distinguished.
    vec2 bay=uv/vec2(13.,8.);
    float lit=step(.57,hash(floor(bay)));
    float end=smoothstep(.28,.49,abs(fract(bay.x)-.5));
    paint*=.8+.17*end*detail+.12*dab.a;
    glow=cycle.z*(.17+.66*lit*(1.-end)*detail);
    paint=mix(paint,vec3(1.,.747,.432),glow);
  } else {
    float gleam=1.-smoothstep(.035,.15,abs(fract(uv.x*.022+uv.y*.018)-.5));
    paint+=vec3(.124,.14,.172)*gleam*(.5+dab.b*.45);
    // Give the dark lettering a lit backing without brightening the roofs.
    if(plan.x< -137. && abs(plan.y)<123. && n.x< -.8)
      glow=cycle.z*(.16+.37*(1.-smoothstep(16.,37.,p.y)));
  }
  paint=brushPaint(paint,dab,1.);
  return mix(sunlight(paint,.18+.82*smoothstep(-.53,.95,dot(n,sun))),paint,glow);
}
`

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
    ${mallDistancePaint}
    void main(){
      vec3 n=normalize(vNormal);
      float kind=floor(vColor.a+.5);
      if(kind==${skylineLattice}.){
        gl_FragColor=vec4(mist(distantGlobe(vColor.rgb,vPosition),vPosition),1.);
        return;
      }
      if(kind==${skylineShell}.||kind==${skylineRecess}.){
        gl_FragColor=vec4(mist(distantMall(vColor.rgb,vPosition,n,kind),vPosition),1.);
        return;
      }
      vec3 eye=normalize(cameraPosition-vPosition);
      vec3 ray=reflect(-eye,n);
      vec2 grid=surfacePlane(vLocal);
      vec2 ix=floor(grid);
      vec2 offset=pixelOffset(grid);
      vec3 p=vLocal+dFdx(vLocal)*offset.x+dFdy(vLocal)*offset.y+${pixelOrigin};
      vec4 speck=texture2D(paintSheet,(ix+.5)/${tilePixels}.)-.5;
      float close=1.-smoothstep(25.,118.,length(cameraPosition-p));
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
        } else {
          color=mix(color,skyGlass,.25+.53*fresnel)+.13*stripe*(1.-.74*cycle.z);
          // Fine cool mullions and a restrained sunlit reveal separate glass
          // from the pale shell without adding geometry at distant LOD.
          float course=p.y*.19;
          float footprint=max(fwidth(course),.001);
          float tier=1.-smoothstep(.035-footprint,.085+footprint,abs(fract(course)-.5));
          color*=1.-.11*tier*(1.-.55*fresnel)*(1.-smoothstep(.07,.24,footprint));
          color=mix(color,vec3(.66,.82,.83),.11*fresnel);
        }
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
      // Let the same light brush skip across the shell, inlaid floors,
      // louvers and furniture. Leave signs and emissive artwork untouched.
      if(close>0. && glow<.8) color=brushPaint(color,speck,close*(kind==20.||kind==28.?.46:.96));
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
  // A distant view can compile this shared effect before any shops load.
  // Reserve the lettering sampler now. The atlas itself stays lazy.
  material.options.samplers.push("signSheet")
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
