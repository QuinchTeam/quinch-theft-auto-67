import type { Scene } from "@babylonjs/core/scene.js"
import { MILL, SUMMIT } from "../../../../shared/geography.js"
import { strandWidth } from "../../../../shared/palawan/survey.js"
import { common, shader, landscapeVertex } from "../../rendering/shaders.js"
import { surface, townMask } from "../../rendering/lighting.js"
import { pixelGrain, pixelOrigin, pixelProjection, tilePixels } from "../../rendering/pixels.js"
import { beach } from "../shoreline/beach.js"
import { coastLight } from "../water/optics.js"
import { rootShade } from "../vegetation/grass/shade.js"
import { meadowPaint } from "../vegetation/grass/paint.js"
import { geology } from "./geology.js"
import { grottoLight } from "./grotto.js"
import { terrainOcclusion } from "./occlusion.js"
import { paving, streetShader } from "./paving/baguio.js"
import { haulSurface, spoilMap } from "./paving/smokey-mountain.js"
import { waterfrontShader } from "./paving/waterfront.js"
import { metroShader, metroTexture } from "./paving/bgc.js"
import { manilaShader, manilaTexture } from "./paving/manila.js"
import { provinceShader, provinceTexture } from "./paving/province.js"
import { bindRoadDetail, roadShader } from "./paving/detail.js"
import { pavingMap } from "./masks.js"

const ground =
  common +
  surface +
  pixelProjection +
  coastLight +
  beach +
  geology +
  grottoLight +
  terrainOcclusion +
  rootShade +
  meadowPaint +
  `
uniform sampler2D pavingMap;
uniform sampler2D landPixels;
varying vec3 vRest;
${streetShader}
${metroShader}
${manilaShader}
${haulSurface}
${waterfrontShader}
${provinceShader}
${roadShader}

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

vec3 terrainPaint(vec3 paint, vec3 normal, vec4 fleck, float shore, float close, float grain,
                  inout float patches, float island, out float district) {
  vec2 p=paint.xz;
  vec2 pixel=p;
  // Project weathering along the face of tall rock cuts. A top-down
  // sample on a cliff stretches into vertical stripes from across a bay.
  float relief = 1.-smoothstep(.61,.947,normal.y);
  if (relief>.001) {
    vec2 seam = vec2(dot(p,vec2(.789,.614))+.18*paint.y,paint.y-.067*p.y);
    vec2 chips = vec2(dot(p,vec2(-.55,.835)),paint.y+.28*p.x);
    float wear = .64*noise(seam*vec2(.132,.298))
      +.46*noise(chips*vec2(.473,.194))+.32*noise((seam+chips)*.83);
    patches=mix(patches,wear+.17*grain,.83*relief);
  }
  float strand = p.x < 0. ? vColor.b * 63.75 : island * ${strandWidth.toFixed(1)};
  float grass = smoothstep(8.2, 14.7, shore - strand + (patches - 0.6) * 3.1);
  // At a steep lagoon wall even the first few metres inland are exposed
  // rock. Sand only accumulates on flatter shelves below the forest.
  grass = max(grass,island*max(relief,smoothstep(2.4,4.9,paint.y)));
  vec2 town = village(vPosition);
  float pavingMask = town.x;
  district = max(town.y, smoothstep(.018,.23,pavingMask)) * grass;
  // Opaque road paint hides all of the soil and paving layers beneath it.
  // Shoulders, chipped markings and the far fade keep the full blend.
  vec4 road = roadFinish(p,grain,patches,fleck);
  if (road.a >= 1.) return road.rgb;
  vec3 meadow = mix(vec3(.159,.395,.251), vec3(.638,.766,.272), patches * 0.83);
  // Layer cool clover patches, yellow straw and broken leaf shadows. Keep the
  // individual one-pixel strokes local so the hillside stays calm at distance.
  float clover=noise(pixel*1.86)+fleck.a*.27+fleck.b*.16;
  float straw=step(.36,fleck.g)*step(.09,fleck.r)*step(.58,patches);
  float leaf=step(.28,fleck.b)*step(.03,fleck.g);
  meadow=mix(meadow,vec3(.21,.481,.298),.37*smoothstep(.62,.87,clover));
  meadow*=.91+.177*noise(pixel*4.)+.145*grain+.116*fleck.a;
  meadow+=close*(vec3(.189,.125,.032)*straw-vec3(.054,.069,.026)*leaf);
  // Carry a little of the root shade past the last raised blades so a
  // thinning meadow blends back into the painted grass between clumps.
  meadow*=mix(vec3(1.),vec3(.81,.88,.85),close);
  // Shallow rain channels expose patches of reddish loam between clumps.
  float wash=noise(.072*pixel+.016*paint.y)+.48*patches+.11*grain;
  float bare=.81*smoothstep(.82,1.36,wash+.4*(1.-normal.y));
  vec3 loam=mix(vec3(.294,.207,.113),vec3(.656,.497,.253),clover*.73+.25*patches);
  loam*=.9+.14*patches+.23*grain+.15*fleck.b;
  float ring = length(p) + patches * 0.75 + grain * 0.22;
  float worn = 1. - smoothstep(1.5, 3.7, ring);
  meadow = mix(meadow, vec3(0.68,0.485,0.285) * (0.85 + 0.22 * patches + 0.13 * grain), worn);
  meadow *= 0.45 + 0.55 * smoothstep(.78, 1.5, length(p));
  // Inland grass completely hides the tide line. Only the village paving
  // mask can expose sand again on top of a fully grown field.
  vec3 sand = vec3(0.);
  if (grass < 1. || pavingMask > .01) {
    sand = beachSand(paint,fleck,patches,close,island);
    sand += (1.-island) * smoothstep(2.,14.,strand) * smoothstep(.2,1.4,paint.y) * vec3(.092,.101,.149);
  }
  float altitude = paint.y + 8. * (patches - .65);
  float steep = 1. - smoothstep(.64,.96,normal.y + .11*(patches-.62));
  vec3 rock = mix(vec3(.29,.345,.384), vec3(.622,.57,.468), patches);
  float bedding=paint.y*.86+dot(pixel,vec2(.172,.087))+noise(pixel*.59)*.53+.13*fleck.b;
  float strata=sin(floor(bedding)*1.7+noise(pixel*.13));
  // Fold the strata on volcanic faces instead of repeating horizontal
  // stripes across a whole slope. Keep the island's common pixel grid.
  if (relief>.001) {
    vec2 face = vec2(.78*p.x+.6*p.y,paint.y+.23*p.y-.11*p.x);
    float dip = noise(face*.031) + .41*noise(vec2(p.x-p.y,paint.y)*vec2(.061,.119));
    float layer = bedding*.41 + 5.*dip + .37*patches;
    float edge = 1.-smoothstep(.04,.19,abs(fract(layer)-.5));
    float folded = noise(vec2(floor(layer),.075*face.x))-.46*edge;
    strata = mix(strata,1.6*folded-.63,relief);
  }
  float split=1.-smoothstep(.012,.124,fract(bedding));
  float quartz=step(.29,fleck.r)*step(.19,fleck.g);
  rock*=.95+.077*strata+.165*grain+.091*fleck.a+close*(.114*quartz-.22*split);
  vec2 field = abs(p - vec2(${MILL.x}.,${MILL.z}.)) - vec2(69.,47.);
  float farm = 1. - smoothstep(-1.,1.,max(field.x,field.y) + patches);
  float rows = .5 + .5 * cos(pixel.x * 3.4 + pixel.y * .48);
  vec3 wheat = mix(vec3(.514,.335,.118),vec3(.914,.719,.237),.71*patches + rows*.24);
  meadow = mix(meadow,wheat,farm);
  meadow = mix(meadow,vec3(.67,.62,.28) * (.68+.48*patches),
    .61 * (1.-smoothstep(-830.,-600.,p.y)) * grass);
  meadow = mix(meadow,vec3(.25,.46,.38) * (.7+.48*patches),smoothstep(47.,107.,altitude));
  vec3 forest = mix(vec3(.089,.298,.155),vec3(.466,.676,.227),clamp(.61*patches+.34*clover,0.,1.));
  meadow = mix(meadow,forest*(.88+.16*grain+.23*clover),.87*island);
  // Slope and altitude control broad coverage. At the edge of each wash
  // the roughness of each material decides which parts remain visible.
  bare *= (1.-farm)*(1.-worn);
  float outcrop=max(steep,smoothstep(88.,126.,altitude));
  vec3 cover=vec3((1.-bare)*(1.-outcrop),bare*(1.-outcrop),outcrop);
  vec3 height=vec3(.63*clover+.32*patches+.26*fleck.g,
                   .23+.27*wash+.29*fleck.b+.33*grain,
                   .59+.19*strata-.29*split+.22*quartz+.34*fleck.a);
  vec3 blend=layerWeights(cover,height,close);
  vec3 undergrowth = mix(meadow,loam,bare);
  meadow = meadow*blend.r + loam*blend.g + rock*blend.b;
  float waste = smoothstep(.02,.98,vColor.r+vColor.r*(1.-vColor.r)*(patches+grain*.45-.68));
  float snow = smoothstep(119.,135.,altitude-23.*steep)*(1.-island);
  if(p.x < -238.) {
    snow = 0.;
    float ridge = smoothstep(65.,118.,altitude+steep*13.);
    vec3 lava = mix(vec3(.145,.129,.144),vec3(.525,.454,.395),patches*.78+.13*grain+.078*strata);
    float rust = smoothstep(158.,260.,altitude)*smoothstep(.41,.94,noise(pixel*.061+.02*altitude));
    lava = mix(lava, vec3(.559,.286,.177)*(.91+.27*grain+.15*strata),rust);
    meadow = mix(meadow,lava,ridge);
  }
  if (waste > .002) {
    float drift = 46.*(noise(pixel*.031)-.5)+15.*sin(.037*p.x+.067*p.y+.014*paint.y);
    snow = mix(snow,smoothstep(201.,238.,altitude-23.*steep+drift),waste);
    vec3 soot=mix(vec3(.15,.166,.179),vec3(.438,.367,.292),patches+.23*grain+.14*strata);
    vec2 face=vec2(.67*p.x-.746*p.y+.14*paint.y,paint.y+.13*p.x);
    float vein=noise(p*.041+.015*paint.y)+.31*patches;
    float seam=noise(face*vec2(.061,.169)+vec2(1.4,3.7)*vein);
    float rustBand=smoothstep(.67,.88,seam+.19*patches);
    soot*=.69+.5*seam+.23*noise(face*vec2(.367,.83)+.37*patches);
    soot=mix(soot,vec3(.531,.29,.157)*(.82+.36*grain+.18*patches),.52*rustBand);
    // Distinct scraps between larger heaps. Use a world-space grid so
    // fragments stay planted as the camera approaches a cutting.
    vec2 fragment=floor(vec2(face.x+.39*p.y,face.y)*vec2(2.6,4.8));
    float scrap=hash(fragment);
    float scatter=smoothstep(.48,.84,vein)*smoothstep(.89,.965,scrap+.067*grain);
    vec3 debris=mix(vec3(.114,.257,.26),vec3(.63,.216,.12),step(.46,hash(fragment.yx)));
    if(scrap>.982) debris=vec3(.74,.699,.556);
    soot=mix(soot,debris*(.73+.29*grain+.24*patches),scatter*(.27+.48*close));
    meadow=mix(meadow,soot,waste*(.75+.22*smoothstep(79.,139.,paint.y)));
  }
  // Broken beds of shale show through the moss where rain drains out of
  // the old landfill. Small cuts and fan-shaped washes replace a uniform
  // band of bare stone between the valley and the fence.
  vec2 summitOffset = p - vec2(${SUMMIT.x}.,${SUMMIT.z}.);
  float spur = (1.-smoothstep(290.,421.,length(summitOffset)))*(1.-smoothstep(803.,841.,p.y));
  if(spur>.001 && paint.y < 181. && paint.y>9.) {
    vec2 bed=vec2(dot(p,vec2(.034,.021)),paint.y*.044-.017*p.x);
    float gully = noise(bed+.23*patches) + .32*noise(p*.071) + .22*noise(vec2(.17*p.x+.1*p.y,paint.y*.31));
    float moss = smoothstep(.31,.73,normal.y)*smoothstep(.48,.88,gully+.18*grain);
    float shelf = spur*smoothstep(9.,32.,paint.y)*(1.-smoothstep(109.,181.,altitude));
    float seam = abs(fract(.22*paint.y-.073*p.x+.033*p.y+gully*.48)-.54);
    vec3 shale = mix(rock*vec3(.56,.61,.61), rock*vec3(.98,.92,.76),smoothstep(.2,.93,gully));
    shale*=.91+.15*patches+.12*grain-.22*(1.-smoothstep(.03,.11,seam));
    meadow=mix(meadow,shale,shelf*steep*(.72-.42*waste));
    vec3 mossGreen=mix(undergrowth,vec3(.298,.395,.132)*(.68+.55*patches),.62);
    meadow=mix(meadow,mossGreen,shelf*moss*(1.-waste)*(.61+.35*steep));
  }
  if(relief>.001) meadow=rockFace(meadow,paint,normal,relief,grain,patches,waste,island);
  meadow = mix(meadow,vec3(.80,.89,.954) * (.92+.075*patches+.063*grain+.053*quartz*close),snow);
  vec3 col = mix(sand, meadow, grass);
  float bank = 1. - smoothstep(.18,1.09,paint.y+.14*fleck.b);
  vec3 silt=mix(vec3(.32,.29,.195),vec3(.61,.68,.347),patches+.18*fleck.a);
  col=mix(col,silt*(1.+.19*grain+.16*quartz*close),bank*grass*(1.-island));
  // Baguio headlands end in a wave-cut notch and exposed basalt shelves.
  float seaCliff = vColor.g * (1.-smoothstep(12.,44.,shore+7.*(patches-.72)));
  float salt = 1.-smoothstep(.07,.22,abs(paint.y-1.24+.2*grain+.28*patches));
  vec3 basalt = mix(rock*vec3(.49,.57,.63),rock*vec3(.78,.87,.94),smoothstep(.42,2.7,paint.y));
  basalt += vec3(.157,.184,.168)*salt*step(.32,patches+.21*grain);
  col = mix(col,basalt,seaCliff);
  float trail = country(vPosition).y + .24 * (patches - .7) + .085 * grain;
  vec3 earth = mix(vec3(.53,.341,.175), vec3(.825,.672,.419), patches * .85 + .12);
  earth=mix(earth,vec3(.457,.35,.255)*(.92+.23*patches),waste*.83);
  earth = mix(earth, vec3(.59,.65,.69)*(.88+.18*patches), snow);
  float gravel = step(.29,fleck.g)*step(-.1,fleck.a);
  earth *= 1.+.16*grain+.081*fleck.b+close*(.112*quartz-.114*gravel);
  col = mix(col, earth, smoothstep(.41,.68,trail)*smoothstep(-.10,.38,paint.y));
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
  col = province(col,p,grain,patches,fleck,close);
  col = highland(col,p,grain,patches);
  col = lowland(col,p,grain);
  col = waterfrontFinish(col,p,shore,grain,patches,fleck);
  col = metropolis(col,p,grain);
  return mix(col,road.rgb,road.a);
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
  float diffuse = dot(normal, sun);
  float light = smoothstep(-.25, 1., diffuse);
  vec3 blockedSky=fillTone*terrainOcclusion(vRest.xz,vNormal.xz,vPosition.xz-hero.xz);
  vec3 bed = vec3(0.);
  float island = p.x > 0. ? vColor.b : 0.;
  float fresh = smoothstep(2.,16.,shore)*(1.-island);
  if (paint.y < 0.) {
    bed = oceanBed(paint,normal,patches,fleck,close);
    if (fresh > .001) bed = mix(bed,riverBed(paint,patches,fleck,close),fresh);
    bed = brushPaint(bed,fleck,.78*close);
    // Deep beds fill most of the frame while diving. Skip streets, crops
    // and mountain finishes once the wet beach transition is complete.
    if (paint.y < -.63) {
      bed = dapple(bed,paint,-paint.y,1.-.58*fresh,close);
      bed = sunlight(bed,light*groundShade(paint))-bed*blockedSky;
      // Match the light on the tunnel walls before the deep-bed return.
      bed = grotto(bed,paint)*contact(paint);
      gl_FragColor=vec4(mist(bed,vPosition),1.);
      return;
    }
  }
  float district;
  vec3 col=terrainPaint(paint,normal,fleck,shore,close,grain,patches,island,district);
  col = wornTracks(col,p,grain);
  // Carry the same strokes through the shoulders of paths and rock faces.
  // Pavement and lane markings already have their own directional wear.
  col = brushPaint(col,fleck,close*(.62-.34*district));
  if (paint.y < 0.) {
    col = mix(col,bed,smoothstep(.02,.63,-paint.y));
    col = dapple(col,paint,-paint.y,1.-.58*fresh,close);
  }
  // From afar a field shows its blades, not its soil. They catch less of a
  // high sun than a flat floor and more of a low one. Paint and light distant
  // turf that way, so there is no edge where the last ring of tufts ends.
  float away=distance(vPosition,cameraPosition);
  float green=smoothstep(.012,.116,col.g-max(col.r,col.b))*smoothstep(.04,.96,paint.y);
  float turf=green*smoothstep(5.,18.,away)*(1.-smoothstep(142.,264.,away));
  col=mix(col,vec3(.35,.523,.198)*(.76+.36*col.g+.38*(patches-.7)),.59*turf);
  if(green>.001) col=mix(col,fieldColour(col,pasture(p,fleck)),green);
  // Rake short marks through the gaps between the standing clumps. The
  // second projection has a longer stroke and a broken, sunlit end.
  vec2 rake=vec2(.41*p.x-.19*p.y,.128*p.y+.06*p.x);
  vec2 tuft=texture2D(landPixels,rake).rg-.5;
  float dash=tuft.x+.42*tuft.y+.21*fleck.a;
  col+=green*(vec3(.148,.124,.042)*smoothstep(.31,.51,dash)
       -vec3(.105,.112,.032)*smoothstep(.31,.51,-dash));
  light=mix(light,.63+.145*max(0.,diffuse),turf);
  col = shadeRoots(col,paint);
  col = (litSurface(col, light * groundShade(paint), paint) - col * blockedSky) * contact(paint);
  col += firelight(paint) * 0.42;
  gl_FragColor = vec4(mist(col, vPosition), 1.);
}
`

export function terrainMaterial(scene: Scene) {
  const land = shader(scene, "sand and meadow", landscapeVertex, ground)
  land.setTexture("landPixels", pixelGrain(scene))
  return land
}

export function createLand(scene: Scene, software = false) {
  const land = terrainMaterial(scene)
  land.setTexture("pavingMap", pavingMap(scene))
  land.setTexture("spoilMap", spoilMap(scene))
  land.setTexture("cityMap", paving(scene))
  land.setTexture("metroMap", metroTexture(scene))
  land.setTexture("manilaMap", manilaTexture(scene))
  land.setTexture("farmMap", provinceTexture(scene, software))
  bindRoadDetail(scene, land, software)
  return land
}
