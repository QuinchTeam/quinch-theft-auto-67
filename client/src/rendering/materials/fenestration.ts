import type { Frame } from "../frame.js"

// Width, height and centre are fractions of a bay. The CPU builds reveals
// against exactly the same aperture the GPU uses for glazing and blinds.
export const patterns = {
  office: { kind: 60, pitch: 2.15, floor: 3.74, width: 0.946, height: 0.773, centre: 0.49 },
  ribbon: { kind: 61, pitch: 3.47, floor: 3.52, width: 0.962, height: 0.603, centre: 0.51 },
  bronze: { kind: 62, pitch: 1.81, floor: 4.05, width: 0.648, height: 0.857, centre: 0.49 },
  crystal: { kind: 63, pitch: 3.28, floor: 4.24, width: 0.966, height: 0.959, centre: 0.5 },
  home: { kind: 64, pitch: 3.26, floor: 3.14, width: 0.622, height: 0.542, centre: 0.53 },
  shutters: { kind: 65, pitch: 2.62, floor: 3.15, width: 0.671, height: 0.601, centre: 0.55 },
  mill: { kind: 66, pitch: 4.28, floor: 5.21, width: 0.862, height: 0.367, centre: 0.63 },
  balcony: { kind: 67, pitch: 3.21, floor: 3.23, width: 0.714, height: 0.741, centre: 0.425 },
  brick: { kind: 68, pitch: 2.35, floor: 3.33, width: 0.573, height: 0.615, centre: 0.51 },
} as const
export type Pattern = (typeof patterns)[keyof typeof patterns]

export function grid(skin: Pattern, width: number, height: number) {
  const across = Math.max(1, Math.round(width / skin.pitch))
  const rows = Math.max(1, Math.round(height / skin.floor))
  return { across, rows, pitch: width / across, floor: height / rows }
}

// The facade shares the district's vertex layout with signs and plants.
// Red and green hold lot-local bay coordinates. Blue holds RGB8 as a
// single exactly representable float, decoded before interpolation.
export function glazing(
  f: Frame,
  x: number,
  y: number,
  width: number,
  height: number,
  tint: number,
  skin: Pattern,
) {
  const { across, rows } = grid(skin, width, height)
  const first = f.g.colors.length
  f.panel(x, y, 0, width, height, tint, skin.kind)
  glazingCoordinates(f, first, tint, 0, 0, across, rows)
}

export function glazingCoordinates(
  f: Frame,
  first: number,
  tint: number,
  u: number,
  v: number,
  across: number,
  rows: number,
) {
  for (let i = 0; i < 4; i++) {
    const at = first + i * 4
    f.g.colors[at] = (u + (i === 1 || i === 2 ? across : 0)) / 256
    f.g.colors[at + 1] = (v + (i > 1 ? rows : 0)) / 256
    f.g.colors[at + 2] = tint / 16777216
  }
}

// Crop to one aperture when a building supplies its own walls and frames.
// Unit and storey identify the same light switch at every mesh detail.
export function roomWindow(
  f: Frame,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  tint: number,
  unit: number,
  storey: number,
  skin: Pattern = patterns.home,
) {
  const first = f.g.colors.length
  f.panel(x, y, z, width, height, tint, skin.kind)
  glazingCoordinates(
    f,
    first,
    tint,
    unit + (1 - skin.width) / 2,
    storey + skin.centre - skin.height / 2,
    skin.width,
    skin.height,
  )
}

export const facadeVertex = `
  // Pick the wall's light pattern before perspective interpolation. The
  // same plane can otherwise round to either side of a cell as the eye pans.
  facadeFace=floor(dot(vNormal,p.xyz)*.8+.5);
  if (color.a >= 60.) {
    boardUV = color.rg * 256.;
    vColor.rgb = mod(floor(color.b * vec3(256.,65536.,16777216.)), 256.) / 255.;
  }`

const dimensions = Object.values(patterns)
  .map((s) => "if(kind==" + s.kind + ".) return vec3(" + s.width + "," + s.height + "," + s.centre + ");")
  .join("\n  ")

// Windows, polished panels and windscreens use the same moving horizon as
// the sky dome. Keep each material's original daytime cloud and tint detail.
export const glassReflections = `
vec3 skyReflection(vec3 day,vec3 ray){
  if(cycle.x==1. && cycle.y==0.)return day;
  float up=smoothstep(-.07,.69,ray.y);
  vec3 horizon=horizonHaze(ray);
  vec3 night=mix(horizon,vec3(.035,.056,.135),up);
  vec3 dusk=mix(horizon,vec3(.237,.158,.417),up);
  return mix(mix(night,day,cycle.x),dusk,cycle.y);
}
vec3 skyGlint(vec3 ray,float power){
  float d=dot(ray,solar);
  vec3 tint=d>0.?vec3(1.,.86,.586):vec3(.28,.39,.64);
  tint*=smoothstep(-.062,.03,sign(d)*solar.y);
  return tint*pow(min(1.,abs(d)),power);
}
`

export const facadeFragment = glassReflections + `
varying float facadeFace;
// Keep close-up paint aligned to the pixel tile. Once its texels are
// smaller than a screen pixel, snapping the pane shifts its whole frame.
vec2 facadeOffset(vec2 plane,vec2 delta) {
  vec2 span=fwidth(plane);
  return delta*(1.-smoothstep(.8,2.,max(span.x,span.y)));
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
  skyline*=1.-.73*cycle.z;
  skyline+=window*mix(vec3(.162,.172,.149),vec3(.481,.299,.108),step(.673,block));
  skyline+=vec3(.122,.263,.295)*(1.-smoothstep(.001,.017,abs(ray.y-top+.051)));
  float clouds=noise(ray.xz*4.2+time*.008);
  vec3 sky=mix(vec3(.839,.662,.668),vec3(1.,.677,.558),clouds);
  sky=mix(sky,vec3(.196,.409,.703),smoothstep(-.02,.78,ray.y));
  sky+=vec3(.215,.147,.154)*smoothstep(.57,.8,clouds);
  return mix(skyline,skyReflection(sky,ray),show)+skyGlint(ray,97.)*.91;
}
void screenGlass(float base,float falloff,float fleck) {
  // A repeating four-pixel ordered screen holds a thin reflection
  // over the furnished shop. No translucent pass or sorting required.
  vec2 pixel=mod(floor(gl_FragCoord.xy),4.);
  float hi=mod(dot(mod(pixel,2.),vec2(2.,3.)),4.);
  float lo=mod(dot(floor(pixel*.5),vec2(2.,3.)),4.);
  float coverage=base+.48*falloff+.031*fleck;
  if((4.*hi+lo+.5)/16.>coverage)discard;
}

vec3 aperture(float kind) {
  ${dimensions}
  return vec3(1.,1.,.5);
}

// A room is a unit box behind the glass. Trace to its first interior face.
// Side walls and ceilings become visible as the eye crosses a window.
vec3 roomInterior(vec2 pane, vec3 eye, vec3 tint, vec3 lamp, float random, float home, float occupied) {
  vec3 origin=vec3(pane*2.-1.,-1.);
  vec3 dir=vec3(eye.xy,max(.02,eye.z));
  vec3 side=step(vec3(0.),dir)*2.-1.;
  vec3 times=(1.-side*origin)/max(abs(dir),vec3(.001));
  float depth=min(times.x,min(times.y,times.z));
  vec3 pt=origin+dir*depth;
  vec2 face=vec2(times.x<depth+.001?pt.z:pt.x,pt.y);
  float ceiling=step(.9999,pt.y);
  float floorPlane=step(pt.y,-.9999);
  float back=step(.9999,pt.z);
  float centreLight=1.-smoothstep(.13,.21,abs(pt.x+random*.35-.16));
  float ceilingLight=ceiling*centreLight*(1.-smoothstep(.69,.78,abs(pt.z)));
  float strip=1.-smoothstep(.026,.061,abs(face.y-.66));
  float rim=1.-smoothstep(.024,.052,abs(face.y+.68));
  float shelf=step(.48,random)*step(abs(face.x-.37),.46)*step(.11,face.y)*step(face.y,.47)*back;
  float desk=step(face.y,-.31)*step(.21+random*.51,fract(face.x*1.24+random));
  float lampBank=ceiling*step(.42,fract(pt.z*1.66))*step(.12,abs(pt.x))*step(abs(pt.x),.72);
  ceilingLight=mix(max(lampBank*.53,ceilingLight),ceilingLight,home);
  float bright=.36+.18*back+.14*ceiling-.14*floorPlane-.064*rim+.16*strip;
  bright+=.084*face.y-.22*desk-.21*shelf;
  bright*=.91+.09*step(.05,fract((pt.x+pt.z)*2.2));
  vec3 paint=mix(vec3(.093,.158,.208),tint,.22);
  vec3 lit=mix(paint,lamp,occupied);
  return lit*bright+lamp*(ceilingLight*.69+back*strip*.3)*(.21+occupied);
}

void paintFacade(float kind, vec3 p, vec3 normal, vec2 cellUV, vec2 aa, vec4 grain,
                 float distanceToEye, vec2 uv, inout vec3 base, out float glow) {
  bool home=kind>=64.&&kind!=66.;
  bool clear=kind==63.;
  bool brass=kind==62.;
  bool mill=kind==66.;
  bool ribbon=kind==61.;
  vec3 apertureSize=aperture(kind);
  vec2 cell=floor(cellUV);
  vec2 at=fract(cellUV);
  vec2 pane=(at-vec2(.5,apertureSize.z))/apertureSize.xy+.5;
  vec2 edge=.5-abs(pane-.5);
  vec2 inGlass=smoothstep(-aa*1.45,aa*1.45,edge);
  float alpha=inGlass.x*inGlass.y;
  float shadeBand=min(edge.x,edge.y);
  float footprint=max(aa.x,aa.y);
  float face=floor(facadeFace+.5);
  // Paint long diagonal reflections across multiple floors. The thin edge
  // dissolves before the broad wash when the tower recedes into the haze.
  vec3 tangent=vec3(-normal.z,0.,normal.x);
  float diagonal=dot(p.xz,tangent.xz)*.017+p.y*.013+face*.31;
  float streak=abs(fract(diagonal)-.5);
  float spread=min(.19,.009+footprint*.092);
  float wash=1.-smoothstep(.19-spread,.19+spread,streak);
  float ribbonLight=1.-smoothstep(.018,.018+spread,abs(streak-.248));
  float washStep=.52*wash+.48*(1.-smoothstep(.06-spread,.06+spread,streak));
  // Only switch to the cheaper grouping when the *projected* windows are
  // tiny. Zooming through the telescope can resolve distant rooms again.
  float distant=smoothstep(147.,303.,distanceToEye)*smoothstep(.067,.154,footprint);
  vec3 skyline=vec3(0.);
  float farGlow=0.;
  if(distant>0.){
    vec2 bank=cellUV*vec2(.333333,.5);
    vec2 panel=abs(fract(bank)-.5);
    vec2 coverage=1.-smoothstep(vec2(.406,.37)-aa*.34,vec2(.406,.37)+aa*.34,panel);
    float visible=1.-smoothstep(.22,.58,footprint);
    float group=coverage.x*coverage.y*visible;
    float pigment=hash(floor(bank)+face*.13);
    float light=step(home?.49:mill?.83:.61,pigment);
    float lit=mix(home?.52:mill?.12:.38,light,group);
    vec3 view=normalize(p-cameraPosition);
    vec3 ray=reflect(view,normal);
    vec3 day=mix(vec3(.29,.44,.55),vec3(.57,.74,.86),smoothstep(-.13,.57,ray.y));
    vec3 sky=skyReflection(day,ray);
    vec3 paneTint=mix(vec3(.106,.23,.326),base,.37);
    if(brass)paneTint*=vec3(1.18,.74,.52);
    vec3 glass=mix(paneTint*(1.-.79*cycle.z),sky,.49+.17*washStep);
    glass+=vec3(.115,.134,.15)*(ribbonLight*(1.-spread*5.)*.76+(pigment-.5)*group)*(1.-cycle.z);
    glass+=lit*cycle.z*mix(vec3(.68,.427,.227),vec3(.54,.51,.442),home?0.:.56);
    float sill=1.-smoothstep(.0,.16+aa.y,min(at.y,1.-at.y));
    glass*=1.-.26*sill*(1.-smoothstep(.12,.32,aa.y));
    float fill=mix(apertureSize.x*apertureSize.y,alpha,1.-smoothstep(.068,.211,footprint));
    skyline=mix(base,glass,fill);
    farGlow=fill*mix(.68,.31+.66*lit,cycle.z);
    if(distant>=1.){
      base=skyline;
      glow=farGlow;
      return;
    }
  }
  float clearDetail=1.-smoothstep(.032,.205,footprint);
  float relief=(1.-smoothstep(36.,165.,distanceToEye))*clearDetail;
  float along=hash(vec2(face,cell.y));
  float seed=hash(cell+face*.071);
  float row=hash(vec2(face+37.1,cell.y));
  float warm=hash(vec2(cell.x+face,25.91));
  // A stable light map in room coordinates. Groups of three offices share
  // a switch time, but individual rooms can stay dark.
  float suite=hash(vec2(floor(cell.x/3.)+face,cell.y+(home?64.:kind)));
  float score=seed*.625+row*.375;
  float dayLit=step(home?.57:mill?.84:clear?.676:.625,score);
  float nightLit=step(home?.444:mill?.73:.532,score*.78+suite*.22);
  float bright=step(.74,fract(seed*7.3+suite*1.8));
  float cool=step(.656,seed);
  // Filter the lighting as well as the frame. A hard switch between
  // adjacent random rooms can make a single pixel flash during a slow pan.
  // Use projected cell size so optical zoom brings back individual lights.
  vec2 boundary=smoothstep(vec2(0.),aa,min(at,1.-at));
  float variation=min(boundary.x,boundary.y)*(1.-smoothstep(.025,.28,footprint));
  dayLit=mix(home?.39:mill?.05:clear?.22:.30,dayLit,variation);
  nightLit=mix(home?.60:mill?.12:.44,nightLit,variation);
  bright=mix(.26,bright,variation);
  cool=mix(.344,cool,variation);
  seed=mix(.5,seed,variation);
  warm=mix(.5,warm,variation);
  row=mix(.5,row,variation);
  along=mix(.5,along,variation);
  suite=mix(.5,suite,variation);
  float dusk=smoothstep(.035+.37*suite,.59+.41*suite,cycle.z);
  float lit=mix(dayLit,nightLit,dusk);
  vec3 lamp=mix(vec3(1.,.741,.438),vec3(.55,.892,1.),home?0.:cool);
  vec3 bulb=mix(vec3(1.,.51,.163),vec3(1.,.815,.463),warm);
  if(!home)bulb=mix(bulb,vec3(.51,.826,1.),smoothstep(.58,.77,along*.69+suite*.31));
  lamp=mix(lamp,bulb,dusk);
  float occupied=mix(.053,1.,lit);
  float fleck=dot(grain,vec4(.15,.093,.102,.123));
  // Concrete infill, porcelain spandrels or a weathered brick surround.
  vec3 trim=base;
  if(kind==68.)trim=masonry(trim,uv,grain,relief);
  else if(home||mill)trim=stucco(trim,uv,grain,relief);
  else {
    float seam=1.-step(.032,min(at.x,1.-at.x));
    trim*=1.05+fleck*.49-seam*.24*clearDetail-.13*mix(.2,step(.8,at.y),clearDetail);
    if(brass)trim=mix(trim,vec3(.74,.431,.243),.29+.15*warm);
    else if(clear)trim=mix(trim,vec3(.16,.213,.253),.6);
    else if(ribbon)trim*=.86+.19*mix(.87,step(.13,at.y),clearDetail);
  }
  vec3 view=normalize(p-cameraPosition);
  vec3 eye=vec3(dot(tangent,view),view.y,-dot(view,normal));
  float glancing=pow(1.-clamp(eye.z,0.,1.),3.);
  vec3 glassTint=home?vec3(.15,.257,.295):brass?vec3(.396,.293,.232):mix(vec3(.064,.298,.355),vec3(.171,.224,.398),along);
  glassTint*=1.-.68*cycle.z;
  // Keep a few bright ceiling strips legible after the parallax room fades.
  float ceiling=smoothstep(.48,.88,pane.y)*clearDetail;
  float intensity=.87+.27*row+.39*bright+.17*ceiling;
  vec3 room=glassTint*(.44+.47*seed)+lit*mix(vec3(.36,.282,.14),lamp*intensity,dusk);
  if(relief>.01 && alpha>.001){
    vec2 bounded=clamp(pane,.001,.999);
    vec3 inside=roomInterior(bounded,eye,glassTint,lamp,seed,home?1.:0.,occupied);
    float blind=step(mix(.46,.91,along),seed)*step(1.-mix(.14,.78,warm),bounded.y);
    float pleat=step(.24,fract(bounded.x*17.+warm));
    float curtain=step(.36,seed)*step(bounded.x,.052+.21*along);
    float slats=.68+.25*step(.3,fract(bounded.y*19.));
    vec3 canvas=mix(vec3(.584,.538,.493),vec3(.273,.359,.421),step(.4,warm));
    inside=mix(inside,canvas*slats,blind*.94);
    if(home)inside=mix(inside,vec3(.808,.676,.441)*(.56+.31*pleat),curtain*.95);
    inside*=mix(1.,.23+(1.35+.32*bright)*lit,dusk);
    room=mix(room,inside,relief);
  }
  vec3 sky=portalSky(p,normalize(normal+.032*(seed-.5)*tangent));
  vec3 glass=mix(glassTint,sky,.48+.24*seed+.15*washStep);
  glass+=vec3(.093,.115,.14)*(.48*washStep+.83*ribbonLight)*(1.-cycle.z);
  if(!home&&!mill)glass*=mix(vec3(.817,.94,1.147),vec3(1.18,.94,.897),smoothstep(-.063,.129,base.r-base.b));
  if(brass)glass*=vec3(1.18,.86,.714);
  float reflectivity=(home?.33:clear?.676:.528)+glancing*.32;
  glass=mix(room,glass,clamp(reflectivity-lit*((clear?.35:.226)+.24*dusk),.09,.97));
  glass+=vec3(.065,.095,.126)*mix(.5,smoothstep(.09,.95,pane.y),clearDetail)*(1.-.8*cycle.z);
  glass*=.91+.12*along+grain.b*.056;
  // Broken, single-pane sun flecks sit over the continuous broad reflection.
  float glintChip=step(.72,hash(cell+vec2(face*3.1,17.)))*variation;
  glass+=skyGlint(reflect(view,normal),44.)*(glancing*glintChip*.38);
  vec2 glint=abs(pane-vec2(.5,home?.765:.84));
  float bar=1.-smoothstep(.007-aa.x,.026+aa.x,glint.x);
  if(clear||brass)bar=0.;
  if(mill)bar=1.-smoothstep(.023-aa.x,.052+aa.x,abs(fract(pane.x*4.)-.5));
  float vent=1.-smoothstep(.012-aa.y,.026+aa.y,glint.y);
  if(ribbon)vent=0.;
  if(kind==65.||mill)
    vent=1.-smoothstep(.029-aa.y,.113+aa.y,abs(fract(pane.y*(mill?3.:6.))-.5));
  // Dark inset behind the mullion, then a narrow lit metal edge.
  glass*=1.-.55*clearDetail*(1.-smoothstep(.001,.087,shadeBand));
  float frame=1.-smoothstep(.017-max(aa.x,aa.y),.043+max(aa.x,aa.y),shadeBand);
  float detail=max(frame,max(bar,vent))*clearDetail;
  float sunEdge=max(0.,dot(normal,sun));
  vec3 ink=mix(vec3(.045,.102,.147),vec3(.12,.19,.21),washStep);
  vec3 edgeLight=mix(vec3(.32,.53,.57),vec3(.86,.62,.37),smoothstep(.08,.82,sunEdge)*(home?0.:.72));
  vec3 frameColor=mix(ink,edgeLight,smoothstep(.5-aa.x,.5+aa.x,at.x)*(.34+.2*sunEdge));
  glass=mix(glass,frameColor,detail);
  float fill=mix(apertureSize.x*apertureSize.y,alpha,clearDetail);
  // Depth under a lintel and grime deposited below upper sills.
  float runoff=smoothstep(-.286,-.01,edge.y)*step(.023,edge.x);
  trim*=1.-.16*runoff*relief;
  // Broad, soft brush flecks remain visible as sparse colour at skyline scale.
  trim=brushPaint(trim,grain,mix(.18,.89,relief));
  float spill=dusk*lit*smoothstep(-.24,.0,shadeBand)*clearDetail;
  trim+=lamp*.21*spill;
  base=mix(trim,glass,fill);
  glow=fill*(.48+.25*occupied+.115*glancing)*(1.-.58*detail);
  if(!home&&!mill)glow+=.093;
  glow=mix(glow,fill*(.29+.71*lit)*(1.-.92*detail)+(1.-fill)*.16*spill,cycle.z);
  base=mix(base,skyline,distant);
  glow=mix(glow,farGlow,distant);
}
`

export const displayGlass = 37
