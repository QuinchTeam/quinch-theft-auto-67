import { flight, tile, masonry, wood, glass, light, woven, parolLamp, foliage, blossom, roofDeck, campFlame } from "../frame.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { Constants } from "@babylonjs/core/Engines/constants.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import { common, shader, vertex } from "../shaders.js"
import { surface } from "../lighting.js"
import { pixelGrain, pixelOrigin, pixelProjection, pixelSampling, tilePixels } from "../pixels.js"
import { bendGardenLeaf, paintGardenLeaf } from "./garden.js"
import { displayGlass, facadeFragment, facadeVertex } from "./fenestration.js"
import { courseNormals, courseRelief, courseSize } from "./relief.js"
import { weathering } from "./weathering.js"

export function architecture(scene: Scene, signColumns: number, signRows: number) {
  const material = shader(
    scene,
    "architecture",
    common +
      vertex +
      bendGardenLeaf +
      `
  varying vec2 uv;
  varying float facadeFace;
  void main(){
    vec4 p = world*vec4(position,1.);
    if(color.a==10.) {
      p.z+=.11*sin(p.x*2.6+p.z*1.5+p.y*3.2+time*2.8);
      p.x+=.045*cos(p.y*3.8+p.z+time*2.);
    } else if(color.a==${campFlame}.){
      float flicker=time*8.+position.x*7.+position.z*4.;
      float tip=position.y*position.y;
      p.xyz+=vec3(.1*cos(flicker),.13*sin(flicker*1.6),.09*sin(flicker))*tip;
    } else if(color.a>=${flight}.&&color.a<60.){
      // The tether is fixed at the spool and follows the tip in the same gust.
      float phase=floor(color.a)-${flight}.;
      float pull=fract(color.a)*4.;
      float gust=time*(.69+phase*.03)+phase*1.83;
      p.xyz+=pull*vec3(.42*sin(gust),.39*sin(1.3*gust),1.18*cos(.93*gust));
    }
    vPosition=p.xyz-${pixelOrigin};
    vNormal=normalize(mat3(world)*normal);
    vColor=color;
    bool end=abs(normal.x)>abs(normal.z);
    uv=vec2(end ? position.z : position.x, position.y);
    if(color.a==${tile}. || abs(normal.y)>.59) uv.y=end ? position.x : position.z;
    if(color.a==11. || color.a==17.) {
      float board=floor(color.b*255.+.5) + (color.a==17. ? 256. : 0.);
      uv=(vec2(mod(board,${signColumns}.),floor(board/${signColumns}.))+.012+.976*color.rg)/vec2(${signColumns}.,${signRows}.);
    }
    if(color.a==21.){
      float slot=floor(color.b*255.+.5);
      uv=(vec2(mod(slot,8.),floor(slot/8.))+.015+.97*color.rg)/vec2(8.,32.);
    }
    if(color.a==26.)uv=vec2(.005+.99*color.r,.876+.12*color.g);
    vec2 boardUV=uv;
    ${facadeVertex}
    uv=boardUV;
    float finish=floor(color.a+.5);
    if(finish==${foliage}.||finish==${blossom}.){
      bendGardenLeaf(p.xyz,finish,color.a,uv);
    }
    gl_Position=viewProjection*p;
    if(color.a==21.||color.a==26.)gl_Position.z-=min(.000002*gl_Position.w,.00018);
  }
  `,
    common +
      surface +
      pixelProjection +
      courseRelief +
      paintGardenLeaf +
      weathering +
      facadeFragment +
      `
  varying vec2 uv;
  uniform sampler2D signMap;
  uniform sampler2D metroSigns;
  uniform sampler2D gardenPixels;
  void main(){
    float kind = floor(vColor.a+.5);
    vec3 n = normalize(vNormal);
    vec3 p = vPosition+${pixelOrigin};
    vec3 col = vColor.rgb;
    float range=length(p-cameraPosition);
    float close = 1.-smoothstep(27.,105.,range);
    // Facades encode bays, leaves encode their veins. The other finishes
    // have metre UVs that follow their model, including moving flags and cars.
    vec2 plane=surfacePlane(vPosition);
    bool leaf=kind==${foliage}.||kind==${blossom}.;
    vec2 paintUV=(kind>=60.||leaf)?plane/${tilePixels}.:uv*.25;
    // Sweep wider marks across tower roofs. World coordinates keep the
    // marks in place while individual buildings join a skyline tile.
    if(kind==${roofDeck}.) paintUV=p.xz*vec2(.009,.017);
    vec4 flecks=texture2D(gardenPixels,paintUV)-.5;
    vec2 pixel=(floor(uv*32.)+.5)/32.;
    float grain=dot(flecks,vec4(.61,.34,.19,.09));
    float glow=0.;
    if(kind>=60.){
      vec2 delta=facadeOffset(plane,pixelOffset(plane));
      vec2 dx=dFdx(uv),dy=dFdy(uv);
      vec2 bays=uv+dx*delta.x+dy*delta.y;
      vec2 aa=max(vec2(.001),(abs(dx)+abs(dy))*.57);
      vec3 wall=p+dFdx(vPosition)*delta.x+dFdy(vPosition)*delta.y;
      vec2 metres=abs(n.x)>abs(n.z)?wall.zy:wall.xy;
      paintFacade(kind,wall,n,bays,aa,flecks,range,metres,col,glow);
    } else if(kind==${roofDeck}.){
      col=brushPaint(col*(.96+.27*grain),flecks,1.24);
    } else if(kind==${displayGlass}.){
      float rim=pow(1.-min(1.,abs(dot(normalize(cameraPosition-p),n))),3.);
      // One lit pixel in sixteen head-on keeps the street displays clear.
      screenGlass(.063,rim,grain);
      col=mix(col*(1.-.61*cycle.z),portalSky(p,n),.61+.23*rim)+vec3(.07,.12,.17)*rim;
      glow=.56;
    } else if (kind==${tile}. || kind==${masonry}.) {
      bool roof = kind==${tile}.;
      vec2 blocks = uv * (roof ? vec2(2.8,3.6) : vec2(1.64,3.15));
      n = courseNormal(n,vPosition,uv,blocks,roof);
      blocks.x += .5 * mod(floor(blocks.y),2.);
      vec2 at=fract(blocks);
      vec2 line = abs(at-.5);
      float joint = smoothstep(.425,.496,max(line.x,line.y));
      float tint = hash(floor(blocks))-.5;
      // A broken lip of ochre sits immediately below each cool recessed course.
      float lip=step(.064,at.y)*step(at.y,.16)*step(-.12,grain);
      col *= 1.+close*(tint*.18+grain*.07);
      col=mix(col,col*vec3(.59,.61,.72),joint*close);
      col+=vec3(.091,.068,.042)*lip*close;
      if(roof) col *= 1.+close*(.13-.24*at.y);
    } else if(kind==${wood}.) {
      float knot = noise(pixel * vec2(13.,2.));
      float fibre=smoothstep(.62,.68,knot+.12*flecks.g);
      col *= .94+close*(.14*knot+.13*grain-.17*fibre);
    } else if(kind==${glass}.) {
      vec3 ray=reflect(normalize(p-cameraPosition),n);
      col += vec3(.14,.22,.24)*smoothstep(.70,.84,fract((uv.y-uv.x*.62)*1.25))*close;
      col += vec3(.08,.12,.13)*max(0.,ray.y);
      col=mix(col,skyReflection(col,ray),.46);
    } else if(kind==${campFlame}.) {
      glow=1.;
      col.g*=1.+.18*sin(time*9.+uv.y*6.);
    } else if(kind==${light}.) {
      glow=.82+.18*cycle.z;
      col*=1.+.16*cycle.z;
    } else if(kind==6.) {
      float rib=.5+.5*sin(uv.x*34.);
      float seam=step(.942,fract(uv.x*1.12));
      float rust=noise(pixel*vec2(3.,1.4))+.33*grain+.15*seam;
      col=mix(col,vec3(.48,.232,.117),close*.63*smoothstep(.65,.99,rust));
      col*=1.+close*(.28*rib-.15-.25*seam+.106*grain);
    } else if(kind==7.) {
      float plank=floor(uv.x*3.86);
      float crack=smoothstep(.91,.99,fract(uv.x*3.86));
      float edge=step(fract(uv.x*3.86),.079)*step(-.09,flecks.g);
      col*=.9+close*(.22*noise(pixel*vec2(23.,2.))+.34*(hash(vec2(plank,7.))-.5)-.47*crack+.12*grain);
      col+=vec3(.084,.063,.035)*edge*close;
    } else if(kind==8.) {
      float stain=noise(pixel*vec2(2.2,.61))*.86+.22*noise(pixel*6.2)+.16*grain;
      col=mix(col,vec3(.495,.461,.413),.64*close*smoothstep(.71,.846,stain));
      col*=.93+close*(.13*grain+.12*stain);
    } else if(kind==9.) {
      float louvre=fract(uv.y*5.4);
      col+=close*(.074*louvre+.15*step(.84,louvre))*vec3(.67,.86,.91);
      col*=1.-.36*step(.93,louvre)*close;
    } else if(kind==10. || kind==${woven}.) {
      col*=.91+close*(.15*sin(uv.x*19.+uv.y*2.1)+.09*grain);
    } else if(kind==${parolLamp}.) {
      vec2 d=uv-vec2(-3.,6.28);
      float glowBand=.5+.5*cos(atan(d.y,d.x)*4.-time*1.85);
      glow=.45+.54*glowBand;
      col*=.83+.32*glowBand;
    } else if(kind==12.) {
      vec2 weave = vec2(uv.x+uv.y, uv.x-uv.y)*7.4;
      float strip = mix(fract(weave.x),fract(weave.y),mod(floor(weave.x)+floor(weave.y),2.));
      col *= 1.+close*(grain*.1+.27*strip-.3*step(.81,strip)-.083);
    } else if(kind==13.) {
      float blade = hash(floor(uv*vec2(18.,2.3)));
      float layer = fract(uv.y*2.3+blade*.26);
      col *= 1.+close*(.28*blade-.18+.23*layer-.26*step(.91,layer)+.14*grain);
    } else if(leaf){
      vec2 delta=pixelOffset(plane);
      paintGardenLeaf(kind,uv,p,delta,flecks,n,col,glow);
    } else if(kind==21.||kind==26.){
      if(dot(n,cameraPosition-p)<0.)discard;
      col=texture2D(metroSigns,uv,-.5).rgb;
      glow=kind==26.?.24:mix(.72,.94,cycle.z);
    } else if(kind==22.||kind==23.){
      // Glass reflects the sky and the broken silhouette of the far street.
      // The mullions stay locked to each façade while reflections follow the eye.
      vec3 view=normalize(cameraPosition-p);
      vec3 ray=reflect(-view,n);
      float angle=atan(ray.x,ray.z);
      float paneWidth=kind==23.?2.84:2.28;
      vec2 cell=uv/vec2(paneWidth,kind==23.?5.8:3.95);
      vec2 glassId=floor(cell);
      float tilt=hash(glassId+2.)-.5;
      vec2 reflected=vec2(angle*6.5,ray.y*5.)+tilt*.048;
      float sky=noise(reflected*.7+time*.007)+noise(reflected*2.1)*.31;
      vec3 blue=mix(vec3(.26,.56,.72),vec3(.81,.914,.96),.33*sky+.64*smoothstep(-.3,.52,ray.y));
      float block=floor(reflected.x*1.57);
      float facade=hash(vec2(block,9.));
      float silhouette=1.-smoothstep(.02,.075,ray.y+clamp((p.y-32.)/260.,-.2,.83)-facade*.46);
      blue=mix(skyReflection(blue,ray),(vec3(.085,.156,.22)+facade*vec3(.22,.28,.29))*(1.-.68*cycle.z),silhouette*.88);
      float rim=pow(1.-abs(dot(n,view)),2.);
      col=mix(col,blue,.41+.315*rim);
      // Resolve window frames by their size on screen. A telescope can see
      // individual floors well past the street camera's normal range.
      vec2 pixel=max(fwidth(cell),vec2(.008));
      vec2 visible=1.-smoothstep(vec2(.23),vec2(.76),pixel);
      col+=(.18*tilt+.035*step(.84,hash(glassId+91.)))*min(visible.x,visible.y);
      vec2 line=abs(fract(cell)-.5);
      vec2 beam=vec2(.481,.415);
      vec2 width=max(vec2(.014),pixel*.51);
      vec2 frame=visible*smoothstep(beam-width,beam+width,line);
      float spandrel=smoothstep(.76-width.y,.76+width.y,fract(cell.y));
      col*=1.-.41*max(frame.x,frame.y)-.16*visible.y*spandrel;
      col+=skyGlint(ray,140.)*.69;
      if(kind==23.)col*=.77;
      glow=.4;
    } else if(kind==24.){
      vec2 pixel=fract(uv*6.);
      col*=.96+.04*sin(uv.y*31.4)-.13*close*step(.86,max(pixel.x,pixel.y));
      glow=.98;
    } else if(kind==25.){
      float t=time*.43;
      vec2 u=uv*vec2(.095,.13);
      float a=sin(u.x*2.+sin(u.y*2.7+t)*2.+t);
      float b=cos(u.y*3.-sin(u.x*3.1-t)*1.4-t);
      col=mix(vec3(.102,.087,.248),vec3(.68,.21,.76),smoothstep(-.57,.89,a));
      col=mix(col,vec3(.21,.95,.84),smoothstep(.12,.22,b+.5*a));
      col=mix(col,vec3(1.,.56,.38),smoothstep(.64,.71,b-.6*a));
      col+=.17*smoothstep(.8,1.,a)*b;
      col*=.92+.08*sin(uv.y*20.);
      glow=.94;
    } else if(kind>=27. && kind<=32.){
      float clock=mod(time+step(29.5,kind)*11.,22.);
      float litIndex=clock<9.?2.:(clock<10.5?1.:0.);
      float bulb=mod(kind,3.);
      glow=1.-step(.3,abs(bulb-litIndex));
      col*=.095+1.09*glow;
    } else if(kind==33.){
      // Ceramic vehicle paint with a broad highlight along the shoulder.
      vec3 ray=reflect(normalize(p-cameraPosition),n);
      float rim=pow(1.-abs(dot(n,normalize(p-cameraPosition))),2.);
      float shoulder=smoothstep(.11,.18,ray.y+.069*grain);
      col*=.91+.12*shoulder;
      col+=(.24*rim+.06*shoulder)*skyReflection(vec3(1.),ray)+.47*skyGlint(ray,28.);
      glow=mix(.26,.08,cycle.z);
    } else if(kind==34.){
      vec3 ray=reflect(normalize(p-cameraPosition),n);
      float shine=smoothstep(.02,.21,ray.y);
      col*=.78+.36*shine+.20*close*grain;
      col+=.24*skyGlint(ray,9.)+.12*exp(-abs(ray.y)*12.);
      glow=.31;
    } else if(kind==11. || kind==17.) {
      if(dot(n,cameraPosition-p)<0.) discard;
      col=texture2D(signMap,uv).rgb;
      glow=mix(.34,.86,cycle.z);
    } else {
      col *= .98+close*(.12*grain+.065*(noise(pixel*1.8)-.4));
    }
    // Keep lettering, lit bulbs and the animated signs crisp.
    if(close>0. && ((kind<=15. && kind!=11. && kind!=5.) || kind==33. || kind==34. || (kind>=40. && kind<60.)))
      col=brushPaint(col,flecks,close*(kind==3.||kind>=33.?.51:1.07));
    float lux=.21+.58*smoothstep(-.28,.34,dot(n,sun))+.21*smoothstep(.41,.92,dot(n,sun));
    float shadow=close>0.?mix(1.,shade(p),.33*close):1.;
    vec3 lit=litSurface(col,lux*shadow,p);
    float underfoot=abs(p.y-hero.y)<.34 && n.y>.55 ? contact(p) : 1.;
    gl_FragColor=vec4(mist(mix(lit,col,glow)*underfoot,p),1.);
  }
  `,
  )
  material.setTexture("gardenPixels", pixelGrain(scene))
  const normals = RawTexture.CreateRGBATexture(courseNormals(), courseSize, courseSize, scene, true, false, pixelSampling)
  normals.name = "masonry and tile normals"
  normals.wrapU = normals.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE
  material.setTexture("courseMap", normals)
  return material
}
