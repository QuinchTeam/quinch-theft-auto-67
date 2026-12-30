import { manilaBounds } from "../../../../shared/metro/roads.js"
import { cloudHeight, cloudWidth } from "./clouds.js"

const { west, east, south, north } = manilaBounds

// Carry the same local haze across the skyline and the islands behind it.
export const cityHaze = `
float citySmoke() {
  vec2 bound = min(cameraPosition.xz - vec2(${west}.,${south}.),vec2(${east}.,${north}.) - cameraPosition.xz);
  return smoothstep(-52.,105.,min(bound.x,bound.y)) * (1.-smoothstep(75.,418.,cameraPosition.y));
}
vec3 cityHaze(vec3 col, float h, float smoke) {
  float mill = 1.-smoothstep(-1330.,-945.,cameraPosition.x);
  vec3 smog = mix(vec3(.819,.486,.554),vec3(.937,.581,.275),mill);
  smog = mix(smog,vec3(.25,.233,.48),smoothstep(.045,.53,h));
  smog = mix(smog,vec3(.052,.177,.302),smoothstep(.51,.94,h));
  col = mix(col,smog,smoke*.54*cycle.x*(1.-cycle.y));
  return col + vec3(.189,.078,.05) * smoke * cycle.z * (1.-smoothstep(.0,.27,h));
}
`

export const cloudBearing = `
varying vec3 bearing;
vec3 cameraBearing() {
  vec2 forward = normalize(vec2(viewProjection[0].w,viewProjection[2].w));
  return vec3(forward,atan(forward.x,forward.y));
}
`

export const cloudProjection = `
varying vec3 bearing;
uniform sampler2D cloudMap;

vec2 cloudBank(vec3 ray) {
  // Measure longitude from the camera heading. atan's discontinuity then
  // stays behind the camera, away from visible pixels and mip gradients.
  vec2 view = ray.xz + cameraPosition.xz*.00009;
  float angle = atan(dot(view,vec2(bearing.y,-bearing.x)),dot(view,bearing.xy)) + bearing.z;
  return vec2(angle / 6.28318531, ray.y * 1.28);
}
vec2 cumulusField(vec2 bank) {
  return bank + vec2(time*.000415,0.);
}
float cumulusBand(float h) {
  return smoothstep(.024,.108,h) * (1.-smoothstep(.61,.75,h));
}
void cloudPalette(float warm, float smoke, out vec3 base, out vec3 top) {
  base = mix(vec3(.068,.089,.195),vec3(.50,.717,.897),cycle.x);
  top = mix(vec3(.202,.286,.472),vec3(1.,.998,.929),cycle.x);
  vec3 shade = mix(vec3(.246,.19,.456),vec3(.622,.255,.373),warm);
  vec3 rim = mix(vec3(.923,.53,.69),vec3(1.,.749,.33),warm);
  base = mix(base,shade,cycle.y);
  top = mix(top,rim,cycle.y);
  base = mix(base,vec3(.18,.174,.339),smoke*cycle.x*.66);
  top = mix(top,vec3(.857,.625,.543),smoke*cycle.x*.45);
}
`

export const skyFragment = cityHaze + cloudProjection + `
varying vec3 vPosition;

// One jittered point per occupied cell. Stereographic projection keeps
// stars round even when looking straight up and has no longitude seam.
vec3 stars(vec3 ray) {
  vec2 p = ray.xz * 108. / (1. + ray.y);
  vec2 cell = floor(p);
  float seed = hash(cell);
  vec2 delta = abs(fract(p) - .25 - vec2(hash(cell+35.),hash(cell+72.))*.5);
  float spark = smoothstep(.977,1.,seed);
  float size = .048 + .026*seed + .049*spark;
  float pin = 1.-smoothstep(size*.4,size+.035,max(delta.x,delta.y));
  float crossLight = (1.-smoothstep(.015,.066,min(delta.x,delta.y))) * (1.-smoothstep(.07,.23,max(delta.x,delta.y)));
  float flicker = .79+.21*sin(time*(.7+seed)+hash(cell+3.)*23.);
  vec3 tint = mix(vec3(.53,.77,1.),vec3(1.,.9,.69),hash(cell+58.));
  return tint * flicker * step(.84,seed) * (pin + spark*crossLight);
}

vec3 celestial(vec3 col, vec3 ray, float facing) {
  float day = max(0.,facing);
  float night = max(0.,-facing);
  vec3 glare = mix(vec3(1.,.88,.54),vec3(1.,.54,.16),cycle.y);
  col += glare * (.19*pow(day,12.)+.26*pow(day,117.)+.36*pow(day,700.));
  col += vec3(.47,.63,1.) * (.13*pow(night,24.)+.38*pow(night,280.));
  if (abs(facing) > .998 && ray.y >= 0.) {
    vec3 side = normalize(cross(vec3(0.,0.,1.),solar));
    vec2 pixel = floor(vec2(dot(ray,side),dot(ray,cross(side,solar))) * 329. + .5);
    float radius = length(pixel);
    if (facing > 0. && radius < 15.5) {
      col = mix(vec3(1.,1.,.97), vec3(1.,.982,.675),cycle.y);
      col += vec3(0.,.08,.18)*smoothstep(.0,.088,ray.y);
    }
    if (facing < 0. && radius < 13.5) {
      float maria = noise(pixel*.19) + .21*hash(pixel);
      col = mix(vec3(.98,.98,.91),vec3(.7,.79,.94),step(.63,maria));
      col -= vec3(.11,.08,.04) * step(.81,maria);
      col += vec3(.08,.1,.17) * step(12.,radius);
    }
  }
  return col;
}

vec3 clouds(vec3 col, vec3 ray, float facing, float smoke) {
  float h = ray.y;
  float warm = smoothstep(-.34,1.,facing);
  vec3 base, top;
  cloudPalette(warm,smoke,base,top);

  // Two distant layers cross the zenith on higher, slower planes.
  vec2 sheet = ray.xz / (.48+h);
  vec2 high = (sheet + cameraPosition.xz*.00017) * vec2(.155,1.24);
  float cirrus = texture2D(cloudMap,high + vec2(.000145,.00026)*time).b;
  float scales = texture2D(cloudMap,high*1.34 + vec2(.000255,.00037)*time).a;
  float veil = smoothstep(.049,.34,h) * floor(cirrus*5.+scales*8.)/12.;
  col = mix(col,top,min(.79,veil));
  if (h > .76) return col;

  vec2 bank = cloudBank(ray);
  vec2 field = cumulusField(bank);
  vec2 cumulus = texture2D(cloudMap,field).rg;
  // A flatter bank behind the towers makes narrow stratus layers.
  vec2 stratus = texture2D(cloudMap,bank*vec2(1.,3.5)+vec2(.36+time*.000195,0.)).rg;
  float low = smoothstep(.008,.075,h) * (1.-smoothstep(.136,.21,h));
  col = mix(col,mix(base,top,.19+.79*stratus.g),stratus.r*low*.63);

  float side = dot(vec2(ray.z,-ray.x),sun.xz);
  vec2 texel = vec2(1./${cloudWidth}.,1./${cloudHeight}.);
  float edge = 1.-texture2D(cloudMap,field+vec2(4.*side,3.)*texel).r;
  float light = floor(cumulus.g*6.+.5)/6.;
  vec3 paint = mix(base,top,light);
  paint = mix(paint,top,edge*.83);
  paint += vec3(.34,.19,.04) * cycle.y * warm * (edge+.7*light);
  paint += vec3(.28,.36,.62) * pow(max(0.,-facing),37.) * (.1+.48*edge);
  float cover = cumulus.r * cumulusBand(h);
  return mix(col,paint,cover*(.976-.39*pow(abs(facing),110.)));
}

void main() {
  if (waterFog.w > .0001) {
    gl_FragColor = vec4(waterFog.rgb, 1.);
    return;
  }
  vec3 ray = normalize(vPosition);
  float h = max(.0,ray.y);
  float facing = dot(ray,solar);
  float warm = smoothstep(-.4,1.,facing);
  vec3 horizon = horizonHaze(ray);
  vec3 middle = mix(vec3(.05,.08,.19),vec3(.233,.696,.938),cycle.x);
  vec3 zenith = mix(vec3(.012,.015,.073),vec3(.075,.32,.72),cycle.x);
  vec3 col = mix(horizon,middle,smoothstep(.0,.32,h));
  col = mix(col,zenith,smoothstep(.21,1.,h));

  // Cooler rose at dawn, vermilion at dusk. The amber band hugs the
  // solar horizon, with a lavender counterglow across the opposite sky.
  vec3 ember = mix(vec3(1.,.362,.209),vec3(1.,.602,.409),cycle.w);
  vec3 rose = mix(vec3(.568,.348,.698),ember,warm);
  vec3 violet = mix(vec3(.232,.172,.512),vec3(.52,.202,.528),warm);
  vec3 dusk = mix(horizon,rose,smoothstep(.0,.155,h));
  dusk = mix(dusk,violet,smoothstep(.083,.376,h));
  dusk = mix(dusk,vec3(.079,.078,.298),smoothstep(.315,.868,h));
  col = mix(col,dusk,cycle.y);

  float smoke = citySmoke();
  col = cityHaze(col,h,smoke);

  if (cycle.z > .001 && h > .02) {
    col += stars(ray) * smoothstep(.025,.245,h) * cycle.z * (1.-.86*cycle.y) * (1.-.72*smoke);
  }
  col = mix(col,celestial(col,ray,facing),smoothstep(-.115,.0,ray.y));
  if (h > .006) col = clouds(col,ray,facing,smoke);
  gl_FragColor = vec4(mix(col,highMist(),mountainCloud()*.935),1.);
}
`
