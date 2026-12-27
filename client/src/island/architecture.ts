import type { Scene } from "@babylonjs/core/scene.js"
import { Geometry, type XYZ } from "./geometry.js"
import { common, shader, surface, vertex } from "./material.js"
import { signColumns, signRows, storefronts } from "./signs.js"
import { citySigns } from "./bgc/signs.js"

// Static meshes can use the wind channel to select a finish. Keep patterns in
// building space so planks, mortar and roof tiles follow the rotation of each lot.
export const plaster = 0,
  wood = 1,
  masonry = 2,
  glass = 3,
  tile = 4,
  light = 5,
  metal = 6,
  planks = 7,
  concrete = 8,
  jalousie = 9,
  fabric = 10,
  sawali = 12,
  thatch = 13,
  springWater = 14,
  woven = 15,
  parolLamp = 16,
  flight = 40
export function architecture(scene: Scene) {
  const material = shader(
    scene,
    "architecture",
    common +
      vertex +
      `
  varying vec2 uv;
  void main(){
    vec4 p = world*vec4(position,1.);
    if(color.a==10.) {
      p.z+=.11*sin(p.x*2.6+p.z*1.5+p.y*3.2+time*2.8);
      p.x+=.045*cos(p.y*3.8+p.z+time*2.);
    } else if(color.a>=${flight}.){
      // The tether is fixed at the spool and follows the tip in the same gust.
      float phase=floor(color.a)-${flight}.;
      float pull=fract(color.a)*4.;
      float gust=time*(.69+phase*.03)+phase*1.83;
      p.xyz+=pull*vec3(.42*sin(gust),.39*sin(1.3*gust),1.18*cos(.93*gust));
    }
    vPosition=p.xyz;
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
    gl_Position=viewProjection*p;
    if(color.a==21.||color.a==26.)gl_Position.z-=min(.000002*gl_Position.w,.00018);
  }
  `,
    common +
      surface +
      `
  varying vec2 uv;
  uniform sampler2D signMap;
  uniform sampler2D metroSigns;
  void main(){
    float kind = floor(vColor.a+.5);
    vec3 n = normalize(vNormal);
    vec3 p = vPosition;
    vec3 col = vColor.rgb;
    float close = 1.-smoothstep(27.,105.,length(p-cameraPosition));
    vec2 pixel=floor(uv*23.)/23.;
    float grain=hash(pixel*23.)-.5;
    float glow=0.;
    if (kind==${tile}. || kind==${masonry}.) {
      bool roof = kind==${tile}.;
      vec2 blocks = uv * (roof ? vec2(2.8,3.6) : vec2(1.64,3.15));
      blocks.x += .5 * mod(floor(blocks.y),2.);
      vec2 line = abs(fract(blocks)-.5);
      float joint = smoothstep(.425,.496,max(line.x,line.y));
      float tint = hash(floor(blocks))-.5;
      col *= 1.+close*(tint*.17+grain*.07-joint*.24);
      if(roof) col *= 1.+close*(.13-.24*fract(blocks.y));
    } else if(kind==${wood}.) {
      float knot = noise(pixel * vec2(13.,2.));
      col *= .9+close*(.22*knot+.14*grain);
    } else if(kind==${glass}.) {
      col += vec3(.14,.22,.24)*smoothstep(.70,.84,fract((uv.y-uv.x*.62)*1.25))*close;
      col += vec3(.08,.12,.13)*max(0.,reflect(normalize(p-cameraPosition),n).y);
    } else if(kind==${light}.) {
      glow = .82;
    } else if(kind==6.) {
      float rib=.5+.5*sin(uv.x*34.);
      float seam=step(.942,fract(uv.x*1.12));
      float rust=noise(pixel*vec2(3.,1.4))+.33*grain+.15*seam;
      col=mix(col,vec3(.48,.232,.117),close*.63*smoothstep(.65,.99,rust));
      col*=1.+close*(.28*rib-.15-.25*seam+.106*grain);
    } else if(kind==7.) {
      float plank=floor(uv.x*3.86);
      float crack=smoothstep(.91,.99,fract(uv.x*3.86));
      col*=.9+close*(.22*noise(pixel*vec2(23.,2.))+.34*(hash(vec2(plank,7.))-.5)-.47*crack+.12*grain);
    } else if(kind==8.) {
      float stain=noise(pixel*vec2(2.2,.61))*.86+.22*noise(pixel*6.2)+.16*grain;
      col=mix(col,vec3(.495,.461,.413),.64*close*smoothstep(.71,.846,stain));
      col*=.93+close*(.13*grain+.12*stain);
    } else if(kind==9.) {
      float louvre=fract(uv.y*5.4);
      col+=close*(.074*louvre+.15*step(.84,louvre))*vec3(.67,.86,.91);
      col*=1.-.36*step(.93,louvre)*close;
    } else if(kind==10. || kind==${woven}.) {
      col*=.89+.15*sin(uv.x*19.+uv.y*2.1)+.09*grain;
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
    } else if(kind==14.) {
      vec2 water=floor(uv*21.)/21.;
      float wave=noise(water*vec2(.63,2.)+vec2(.26*time,.17*time));
      float ripple=sin(length(water-vec2(2.,1.)) * 8. - time * 1.6 + wave*3.);
      col *= .83+.28*wave+.05*ripple;
      col += vec3(.37,.48,.39)*smoothstep(.76,.89,wave+.057*ripple);
      glow=.54;
    } else if(kind==21.||kind==26.){
      if(dot(n,cameraPosition-p)<0.)discard;
      col=texture2D(metroSigns,uv,-.5).rgb;
      glow=kind==26.?.24:.72;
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
      blue=mix(blue,vec3(.085,.156,.22)+facade*vec3(.22,.28,.29),silhouette*.88);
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
      col+=vec3(.96,.84,.63)*pow(max(0.,dot(ray,sun)),140.)*.69;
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
      float glint=pow(max(0.,dot(ray,sun)),28.);
      col+=.28*pow(1.-abs(dot(n,normalize(p-cameraPosition))),2.)+.47*glint;
      glow=.26;
    } else if(kind==34.){
      vec3 ray=reflect(normalize(p-cameraPosition),n);
      float shine=smoothstep(.02,.21,ray.y);
      col*=.78+.36*shine+.20*close*grain;
      col+=.24*pow(abs(dot(ray,sun)),9.)+.12*exp(-abs(ray.y)*12.);
      glow=.31;
    } else if(kind==11. || kind==17.) {
      if(dot(n,cameraPosition-p)<0.) discard;
      col=texture2D(signMap,uv).rgb;
      glow=.34;
    } else {
      col *= .98+close*(.12*grain+.065*(noise(pixel*1.8)-.4));
    }
    float lux=.21+.58*smoothstep(-.28,.34,dot(n,sun))+.21*smoothstep(.41,.92,dot(n,sun));
    float shadow=mix(1.,shade(p),.33*close);
    vec3 lit=sunlight(col, lux*shadow);
    float underfoot=abs(p.y-hero.y)<.34 && n.y>.55 ? contact(p) : 1.;
    gl_FragColor=vec4(mist(mix(lit,col,glow)*underfoot,p),1.);
  }
  `,
  )
  material.setTexture("signMap", storefronts(scene))
  material.setTexture("metroSigns", citySigns(scene))
  return material
}

// Construct all four façades in the same coordinates. Y is the lower edge,
// negative Z projects out of the wall and positive X runs along the frontage.
export class Frame {
  private readonly cos: number
  private readonly sin: number
  constructor(
    readonly g: Geometry,
    side = 0,
    private readonly offset = 0,
  ) {
    this.cos = Math.cos((side * Math.PI) / 2)
    this.sin = Math.sin((side * Math.PI) / 2)
  }

  at(x: number, y: number, z: number): XYZ {
    const depth = z - this.offset
    return [x * this.cos - depth * this.sin, y, x * this.sin + depth * this.cos]
  }

  face(points: XYZ[], [nx, ny, nz]: XYZ, tint: number, finish = plaster) {
    const i = this.g.positions.length / 3
    for (const p of points)
      this.g.point(
        ...this.at(...p),
        tint,
        nx * this.cos - nz * this.sin,
        ny,
        nx * this.sin + nz * this.cos,
        finish,
      )
    if (points.length === 3) this.g.indices.push(i, i + 1, i + 2)
    else this.g.quad(i, i + 1, i + 2, i + 3)
  }

  panel(x: number, y: number, z: number, w: number, h: number, tint: number, finish = plaster) {
    const l = x - w / 2,
      r = x + w / 2
    this.face(
      [
        [l, y, z],
        [r, y, z],
        [r, y + h, z],
        [l, y + h, z],
      ],
      [0, 0, -1],
      tint,
      finish,
    )
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, tint: number, finish = wood) {
    const left = x - w / 2,
      right = x + w / 2,
      front = z - d / 2,
      back = z + d / 2,
      top = y + h
    for (const s of [-1, 1]) {
      const u = s < 0 ? left : right,
        v = s < 0 ? front : back,
        t = s < 0 ? y : top
      this.face(
        [
          [left, y, v],
          [right, y, v],
          [right, top, v],
          [left, top, v],
        ],
        [0, 0, s],
        tint,
        finish,
      )
      this.face(
        [
          [u, y, front],
          [u, y, back],
          [u, top, back],
          [u, top, front],
        ],
        [s, 0, 0],
        tint,
        finish,
      )
      this.face(
        [
          [left, t, front],
          [right, t, front],
          [right, t, back],
          [left, t, back],
        ],
        [0, s, 0],
        tint,
        finish,
      )
    }
  }

  beam(a: XYZ, b: XYZ, r: number, tint: number) {
    this.g.tube(this.at(...a), this.at(...b), r, r, tint, 6, wood)
  }

  oval(p: XYZ, size: XYZ, tint: number, sides = 6, finish = plaster) {
    const [a, b, c] = size
    this.g.oval(this.at(...p), Math.abs(this.sin) > 0.5 ? [c, b, a] : size, tint, sides, finish)
  }
}
