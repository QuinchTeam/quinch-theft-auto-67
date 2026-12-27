import type { Scene } from "@babylonjs/core/scene.js"
import { MILL } from "../../../../shared/geography.js"
import { common, shader, landscapeVertex } from "../../rendering/shaders.js"
import { surface, townMask } from "../../rendering/lighting.js"
import { pixelGrain, pixelOrigin, pixelProjection, tilePixels } from "../../rendering/pixels.js"
import { beach } from "../shoreline/beach.js"
import { paving, streetShader } from "./paving/baguio.js"
import { summit } from "../../../../shared/smokey/route.js"
import { haulSurface, spoilMap } from "./paving/smokey-mountain.js"
import { metroShader, metroTexture } from "./paving/bgc.js"
import { manilaShader, manilaTexture } from "./paving/manila.js"
import { pavingMap } from "./masks.js"

const ground =
  common +
  surface +
  pixelProjection +
  beach +
  `
uniform sampler2D pavingMap;
uniform sampler2D landPixels;
varying vec3 vRest;
${streetShader}
${metroShader}
${manilaShader}
${haulSurface}

vec3 streetFinish(vec2 p,vec3 base,vec3 sand,vec3 earth,float grain,float patches){
  vec2 uv=(p-vec2(${townMask.x}.,${townMask.z}.))/vec2(${townMask.radius * 2}.,${townMask.radius}.)+.5;
  vec4 masks=texture2D(pavingMap,uv);
  vec2 block=p*vec2(1.46,2.83);
  block.x+=.5*mod(floor(block.y),2.);
  float variation=hash(floor(block));
  vec2 edge=abs(fract(block)-.5);
  float mortar=smoothstep(.423,.5,max(edge.x,edge.y));
  float close=1.-smoothstep(13.,50.,distance(vPosition,cameraPosition));
  vec3 clay=mix(vec3(.56,.27,.157),vec3(.856,.54,.328),variation);
  vec3 coral=mix(vec3(.592,.521,.396),vec3(.811,.744,.612),variation);
  vec3 brick=mix(coral,clay,masks.r);
  brick=mix(mix(vec3(.71,.643,.523),vec3(.72,.404,.228),masks.r),brick*(1.-.29*mortar),close);
  base=mix(base,brick*(.86+.173*patches+.21*grain),max(masks.r,masks.g));
  base=mix(base,sand*(.838+.128*patches+.225*grain),masks.b);
  base=mix(base,earth*(.814+.19*patches+.197*grain),masks.a);
  return base;
}

void main() {
  vec2 plane=surfacePlane(vRest);
  vec4 fleck=texture2D(landPixels,plane/${tilePixels}.)-.5;
  vec2 delta=pixelOffset(plane);
  vec3 paint=vRest+${pixelOrigin}+dFdx(vRest)*delta.x+dFdy(vRest)*delta.y;
  vec3 normal=normalize(vNormal+clamp(dFdx(vNormal)*delta.x+dFdy(vNormal)*delta.y,vec3(-.18),vec3(.18)));
  float shore=vColor.a+dFdx(vColor.a)*delta.x+dFdy(vColor.a)*delta.y;
  vec2 p=paint.xz;
  vec2 pixel=p;
  float close=1.-smoothstep(12.,38.,distance(vPosition,cameraPosition));
  float grain=dot(fleck,vec4(.76,.37,.24,.17));
  float patches = noise(pixel * 0.23) + 0.42 * noise(pixel * 1.2) + grain * 0.13;
  float grass = smoothstep(8.2, 14.7, shore + (patches - 0.6) * 3.1);
  vec3 meadow = mix(vec3(.159,.395,.251), vec3(.638,.766,.272), patches * 0.83);
  // Layer cool clover patches, yellow straw and broken leaf shadows. Keep the
  // individual one-pixel strokes local so the hillside stays calm at distance.
  float clover=noise(pixel*1.86)+fleck.a*.27+fleck.b*.16;
  float straw=step(.36,fleck.g)*step(.09,fleck.r)*step(.58,patches);
  float leaf=step(.28,fleck.b)*step(.03,fleck.g);
  meadow=mix(meadow,vec3(.21,.481,.298),.37*smoothstep(.62,.87,clover));
  meadow*=.91+.177*noise(pixel*4.)+.145*grain+.116*fleck.a;
  meadow+=close*(vec3(.189,.125,.032)*straw-vec3(.054,.069,.026)*leaf);
  float ring = length(p) + patches * 0.75 + grain * 0.22;
  float worn = 1. - smoothstep(1.5, 3.7, ring);
  meadow = mix(meadow, vec3(0.68,0.485,0.285) * (0.85 + 0.22 * patches + 0.13 * grain), worn);
  meadow *= 0.45 + 0.55 * smoothstep(.78, 1.5, length(p));
  vec3 sand = beachSand(paint,fleck,patches,close);
  float altitude = paint.y + 8. * (patches - .65);
  float steep = 1. - smoothstep(.64,.96,normal.y + .11*(patches-.62));
  vec3 rock = mix(vec3(.29,.345,.384), vec3(.622,.57,.468), patches);
  float bedding=paint.y*.86+dot(pixel,vec2(.172,.087))+noise(pixel*.59)*.53+.13*fleck.b;
  float strata=sin(floor(bedding)*1.7+noise(pixel*.13));
  float split=1.-smoothstep(.012,.124,fract(bedding));
  float quartz=step(.29,fleck.r)*step(.19,fleck.g);
  rock*=.95+.077*strata+.165*grain+.091*fleck.a+close*(.114*quartz-.22*split);
  vec2 field = abs(p - vec2(${MILL.x}.,${MILL.z}.)) - vec2(69.,47.);
  float farm = 1. - smoothstep(-1.,1.,max(field.x,field.y) + patches);
  float rows = .5 + .5 * cos(pixel.x * 3.4 + pixel.y * .48);
  vec3 wheat = mix(vec3(.72,.44,.15),vec3(.96,.78,.28),patches + rows*.13);
  meadow = mix(meadow,wheat,farm);
  meadow = mix(meadow,vec3(.67,.62,.28) * (.68+.48*patches),
    .61 * (1.-smoothstep(-830.,-600.,p.y)) * grass);
  meadow = mix(meadow,vec3(.25,.46,.38) * (.7+.48*patches),smoothstep(47.,107.,altitude));
  meadow = mix(meadow,rock,max(steep,smoothstep(88.,126.,altitude)));
  float waste = 1.-smoothstep(179.,206.,length(p-vec2(${summit.x}.,${summit.z}.))+patches*5.);
  float snow = mix(smoothstep(119.,135.,altitude-23.*steep),smoothstep(190.,226.,altitude-17.*steep),waste);
  vec3 soot=mix(vec3(.18,.174,.177),vec3(.45,.36,.28),patches+.23*grain+.11*strata);
  meadow=mix(meadow,soot,waste*.93);
  meadow = mix(meadow,vec3(.80,.89,.954) * (.92+.075*patches+.063*grain+.053*quartz*close),snow);
  vec3 col = mix(sand, meadow, grass);
  float bank = 1. - smoothstep(.18,1.09,paint.y+.14*fleck.b);
  vec3 silt=mix(vec3(.32,.29,.195),vec3(.61,.68,.347),patches+.18*fleck.a);
  col=mix(col,silt*(1.+.19*grain+.16*quartz*close),bank*grass);
  float trail = country(vPosition).y + .24 * (patches - .7) + .085 * grain;
  vec3 earth = mix(vec3(.53,.341,.175), vec3(.825,.672,.419), patches * .85 + .12);
  earth=mix(earth,vec3(.457,.35,.255)*(.92+.23*patches),waste*.83);
  earth = mix(earth, vec3(.59,.65,.69)*(.88+.18*patches), snow);
  float gravel = step(.29,fleck.g)*step(-.1,fleck.a);
  earth *= 1.+.16*grain+.081*fleck.b+close*(.112*quartz-.114*gravel);
  col = mix(col, earth, smoothstep(.41,.68,trail)*smoothstep(-.10,.38,paint.y));
  vec2 town = village(vPosition);
  float pavingMask = town.x;
  float district = max(town.y, smoothstep(.018,.23,pavingMask)) * grass;
  vec3 yard = mix(vec3(.39,.322,.26),vec3(.74,.68,.55),patches);
  col = mix(col,yard*(.97+.21*grain),district*(.83+.16*town.y));
  if (pavingMask > .01) {
    vec2 slab = (p + .012 * patches) * vec2(.285,.248);
    vec2 edge = abs(fract(slab)-.5);
    float joint = smoothstep(.487,.5,max(edge.x,edge.y));
    float fissure = abs(noise(pixel*1.55 + noise(pixel*3.)*.32)-.41);
    float cracks = (1.-smoothstep(.004,.026,fissure))*(1.-smoothstep(.34,.65,patches));
    float asphalt = smoothstep(.83,.97,pavingMask);
    vec3 paving = mix(vec3(.684,.659,.606),vec3(.437,.445,.451),asphalt);
    paving *= .84 + .15*hash(floor(slab)) + .18*patches + .27*grain - joint*(.2-.16*asphalt) - cracks*.34;
    paving=streetFinish(p,paving,sand,earth,grain,patches);
    float puddle = 1.-smoothstep(.29,.365,patches+.04*grain);
    paving = mix(paving,vec3(.31,.365,.376)+.04*grain,puddle*.7);
    float lane = pavingMask + .18 * (patches - .7) + .09 * grain;
    col = mix(col, paving * (.79 + .21 * smoothstep(.37,.62,lane)), smoothstep(.27,.49,lane));
  }
  col = highland(col,p,grain,patches);
  col = lowland(col,p,grain);
  col = metropolis(col,p,grain);
  col = wornTracks(col,p,grain);
  float diffuse = dot(normal, sun);
  float light = smoothstep(-.25, 1., diffuse);
  col = sunlight(col, light * groundShade(paint)) * contact(paint);
  col += firelight(paint) * 0.42;
  gl_FragColor = vec4(mist(col, vPosition), 1.);
}
`

export function terrainMaterial(scene: Scene) {
  const land = shader(scene, "sand and meadow", landscapeVertex, ground)
  land.setTexture("landPixels", pixelGrain(scene))
  return land
}

export function createLand(scene: Scene) {
  const land = terrainMaterial(scene)
  land.setTexture("pavingMap", pavingMap(scene))
  land.setTexture("spoilMap", spoilMap(scene))
  land.setTexture("cityMap", paving(scene))
  land.setTexture("metroMap", metroTexture(scene))
  land.setTexture("manilaMap", manilaTexture(scene))
  return land
}
