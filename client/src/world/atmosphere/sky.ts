import { manilaBounds } from "../../../../shared/metro/roads.js"
import { cloudHeight, cloudWidth } from "./clouds.js"
import { nightSkyEffects } from "./sky-effects.js"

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
  base = mix(vec3(.055,.072,.176),vec3(.394,.564,.81),cycle.x);
  top = mix(vec3(.261,.34,.545),vec3(1.,.992,.872),cycle.x);
  vec3 shade = mix(vec3(.232,.21,.477),vec3(.532,.211,.381),warm);
  vec3 rim = mix(vec3(.977,.601,.716),vec3(1.,.854,.396),warm);
  // Peach and coral before breakfast, saffron and plum at sunset.
  shade = mix(shade, mix(vec3(.285,.326,.602),vec3(.659,.361,.525),warm),cycle.w);
  rim = mix(rim,mix(vec3(.958,.794,.935),vec3(1.,.931,.693),warm),cycle.w);
  base = mix(base,shade,cycle.y);
  top = mix(top,rim,cycle.y);
  base = mix(base,vec3(.18,.174,.339),smoke*cycle.x*.66);
  top = mix(top,vec3(.857,.625,.543),smoke*cycle.x*.45);
}

// Cumulus lobes pick up the colour of the light passing through them.
// The lake and the sea use this same ramp for their broad reflections.
float cloudLight(vec2 bank) {
  float brightness = bank.g/max(bank.r,.001);
  return floor(clamp((brightness-.11)*1.17,.0,1.)*7.+.5)/7.;
}
vec3 cloudBody(vec3 base, vec3 top, float light, float warm) {
  vec3 body = mix(base,top,light);
  vec3 scattering = mix(vec3(.024,.037,.052),vec3(.095,.127,.135),cycle.x);
  vec3 apricot = mix(vec3(.146,.029,.132),vec3(.224,.04,-.075),warm);
  scattering = mix(scattering,apricot+vec3(.0,.027,.052)*cycle.w,cycle.y);
  return body + scattering * (4.*light*(1.-light));
}
`

export const skyFragment = cityHaze + cloudProjection + nightSkyEffects + `
varying vec3 vPosition;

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
  col = mix(col,mix(top,vec3(1.,.601,.48),cycle.y*.36),min(.73,veil));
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
  vec2 toward = vec2(4.*side,1.4+2.2*sun.y-h*warm);
  vec2 neighbour = texture2D(cloudMap,field+toward*texel).rg;
  float edge = 1.-neighbour.r;
  float light = cloudLight(cumulus);
  // Deliberate broken seams between the curved planes of adjacent puffs.
  float fold = smoothstep(.15,.34,neighbour.g-cumulus.g);
  vec3 paint = cloudBody(base,top,light,warm);
  paint = mix(paint,base,.31*fold);
  float sunward = pow(max(0.,facing),5.) * cycle.y;
  vec3 rim = mix(top,vec3(1.,.965,.686),sunward);
  paint = mix(paint,rim,edge*(.68+.29*cycle.y));
  paint += vec3(.171,.085,.006)*sunward*(.27+.61*light);
  paint += vec3(.31,.396,.58) * pow(max(0.,-facing),37.) * (.12+.57*edge);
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
  vec3 middle = mix(vec3(.103,.118,.29),vec3(.228,.685,.913),cycle.x);
  vec3 zenith = mix(vec3(.02,.024,.107),vec3(.113,.266,.655),cycle.x);
  vec3 col = mix(horizon,middle,smoothstep(.0,.39,h));
  col = mix(col,zenith,smoothstep(.205,.965,h));
  col += vec3(-.045,.053,.036) * cycle.x * smoothstep(.02,.19,h)*(1.-smoothstep(.19,.54,h));

  // Cooler rose at dawn, vermilion at dusk. The amber band hugs the
  // solar horizon, with a lavender counterglow across the opposite sky.
  vec3 ember = mix(vec3(1.,.411,.217),vec3(1.,.672,.471),cycle.w);
  vec3 rose = mix(vec3(.655,.387,.671),ember,warm);
  vec3 violet = mix(vec3(.239,.225,.527),vec3(.541,.221,.514),warm);
  violet = mix(violet,mix(vec3(.278,.384,.706),vec3(.708,.433,.667),warm),cycle.w);
  vec3 dusk = mix(horizon,rose,smoothstep(.0,.137,h));
  dusk = mix(dusk,violet,smoothstep(.102,.407,h));
  dusk = mix(dusk,mix(vec3(.085,.075,.299),vec3(.095,.218,.534),cycle.w),smoothstep(.302,.83,h));
  col = mix(col,dusk,cycle.y);

  float smoke = citySmoke();
  col = cityHaze(col,h,smoke);

  // Dither the washes on a fixed angular grid. It turns with the sky,
  // never the display, and dissolves into the ungraded horizon fog.
  vec2 paper = floor(ray.xz * (550. / (1.+h)));
  float tooth = hash(paper);
  vec3 wash = floor(col * 51. + tooth) / 51.;
  col = mix(col,wash,.51*smoothstep(.018,.21,h));
  if (cycle.z > .001 && h > .02) {
    float nightMask = smoothstep(.025,.245,h) * cycle.z * (1.-.86*cycle.y) * (1.-.72*smoke);
    // A faint, ragged band of blue and heather behind the brighter stars.
    float lane = abs(dot(ray,vec3(.59,.48,-.65)));
    float dust = noise(paper*.017) + .43*noise(paper*.048);
    float belt = 1.-smoothstep(.015,.263,lane+.115*(dust-.68));
    vec3 starscape = mix(vec3(.078,.155,.209),vec3(.139,.061,.21),dust*.72);
    col += (starscape*belt*floor(5.*dust+tooth)*.16 + stars(ray) + meteor(ray)) * nightMask;
  }
  col = mix(col,celestial(col,ray,facing),smoothstep(-.115,.0,ray.y));
  if (h > .006) col = clouds(col,ray,facing,smoke);
  gl_FragColor = vec4(mix(col,highMist(),mountainCloud()*.935),1.);
}
`
