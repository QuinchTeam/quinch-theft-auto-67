import { grainPixels, tilePixels } from "../../../rendering/pixels.js"

// A packed companion for the four-metre albedo tile. Derive both slope
// channels from the tree grain so dents, flaking paint and highlights land
// on the same world texels. Opposite edges meet even on the coarsest octave.
export function finishPixels() {
  const grain = grainPixels()
  const data = new Uint8Array(grain.length)
  function height(u: number, v: number) {
    const i = 4 * ((u & (tilePixels - 1)) + (v & (tilePixels - 1)) * tilePixels)
    return grain[i] * 0.244 + grain[i + 1] * 0.187 + grain[i + 2] * 0.33 + grain[i + 3] * 0.239
  }
  for (let y = 0; y < tilePixels; y++)
    for (let x = 0; x < tilePixels; x++) {
      const i = 4 * (y * tilePixels + x)
      data[i] = Math.round(127.5 + 0.5 * (height(x - 1, y) - height(x + 1, y)))
      data[i + 1] = Math.round(127.5 + 0.5 * (height(x, y - 1) - height(x, y + 1)))
      data[i + 2] = Math.round(0.28 * grain[i] + 0.72 * grain[i + 2])
      data[i + 3] = Math.round(0.63 * grain[i + 3] + 0.37 * (255 - grain[i + 1]))
    }
  return data
}

export const weathering = `
vec3 masonry(vec3 tint, vec2 uv, vec4 grain, float near) {
  vec2 cell=uv*vec2(2.13,5.36);
  cell.x+=mod(floor(cell.y),2.)*.5;
  vec2 at=fract(cell);
  float tile=hash(floor(cell));
  vec2 gap=abs(at-.5);
  float joint=max(step(.468,gap.x),step(.424,gap.y));
  float edge=step(.847,at.y)-step(at.y,.161);
  vec3 clay=tint*(.863+.257*tile+grain.r*.27+grain.g*.16+.111*edge);
  clay+=vec3(.08,.026,-.008)*step(.79,tile);
  vec3 mortar=vec3(.582,.518,.428)*(.84+.29*grain.b);
  return mix(tint,mix(clay,mortar,joint),near);
}

vec3 stucco(vec3 tint,vec2 uv,vec4 grain,float near) {
  vec3 old=vec3(.47,.386,.318);
  float band=noise(uv*vec2(2.21,.16));
  float blotch=noise(uv*.79);
  float stain=band*.44+blotch*.56;
  float crack=step(.81,blotch+.13*grain.b)*(1.-smoothstep(.004,.013,abs(noise(uv*3.6)-.46)));
  float worn=smoothstep(.71,.82,stain+.22*grain.a+.28*grain.r);
  float chips=step(.856,stain+.23*grain.b+.118*grain.r);
  float dust=dot(grain,vec4(.143,.112,.159,.152));
  tint*=.99+near*(dust-.21*stain*stain-.25*crack);
  return mix(tint,old*(.99+grain.b*.42),near*(.46*worn+.28*chips));
}

vec3 aggregate(vec3 tint, vec2 uv,vec4 grain,float near,float dressed) {
  vec2 slab=uv*mix(vec2(.38,.415),vec2(.71,1.535),dressed);
  slab.x+=mod(floor(slab.y),2.)*.5*dressed;
  vec2 line=abs(fract(slab)-.5);
  float edge=step(.489,max(line.x,line.y));
  float chamfer=step(.47,max(line.x,line.y))-edge;
  float tone=hash(floor(slab));
  float wear=noise(uv*vec2(.67,.42))+.092*grain.w;
  float fissure=abs(noise(uv*1.841)+noise(uv*5.5)*.18+grain.b*.045-.53);
  float crack=step(.674,wear)*step(fissure,.039);
  float spot=step(.462,grain.r)*step(.08,grain.z);
  float spall=smoothstep(.63,.872,wear+.087*grain.y);
  float pits=dot(grain,vec4(.182,.141,.148,.105));
  return tint*(1.+near*(pits+.116*(tone-.5)+.096*chamfer-.26*edge-.183*spall-.27*spot-.42*crack));
}

vec3 planks(vec3 tint, vec2 uv, vec4 grain, float near) {
  vec2 plank=uv*vec2(.51,5.4);
  plank.x+=hash(vec2(floor(plank.y),.58));
  float tree=noise(uv*vec2(.781,18.4));
  float seam=step(.452,abs(fract(plank.y)-.5));
  return tint*(1.+near*(.17*(hash(floor(plank))-.5)+.17*(tree-.5)+.22*grain.r+.213*grain.a-.34*seam));
}
`
