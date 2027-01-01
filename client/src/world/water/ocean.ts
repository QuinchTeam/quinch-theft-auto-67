import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { PLAYER_LIMIT } from "../../../../shared/world.js"
import { lake } from "../../../../shared/baguio/lake.js"
import { canalZ, culvert, floodway } from "../../../../shared/metro/estero.js"
import { manilaBounds } from "../../../../shared/metro/roads.js"
import { crater } from "../../../../shared/province/water.js"
import { surface } from "../../rendering/lighting.js"
import { daylight } from "../../rendering/daylight.js"
import {
  pixelGrain,
  pixelOrigin,
  pixelProjection,
  pixelsPerMetre,
  tilePixels,
} from "../../rendering/pixels.js"
import { common, shader, vertex, waterFog } from "../../rendering/shaders.js"
import { cloudTexture } from "../atmosphere/clouds.js"
import { cityHaze, cloudBearing, cloudProjection } from "../atmosphere/sky.js"
import { dyes } from "../palettes/pantalan.js"
import { openSea, seaHorizon, waterDetail, waterGeometry, waterSites } from "./catalog.js"
import { jetGeometry, jetMaterial } from "./jets.js"
import { coastLight, sampleWaterFog } from "./optics.js"
import { createRockSurf, surfGLSL } from "./surf.js"
import { createSplashes, impactsGLSL, splashLife, splashSlots } from "./splashes.js"
import { swellGLSL, wakeUniforms } from "./waves.js"

const waterVertex =
  common +
  vertex +
  cloudBearing +
  swellGLSL +
  `
varying vec2 vJetDelta;
void main() {
  bearing = cameraBearing();
  vec3 p = position;
  vec3 field = surfaceField(p, -color.a, color.r);
  p.y += field.y;
  vPosition = p - ${pixelOrigin};
  vJetDelta = normal.xz;
  vNormal = vec3(-field.x, 1., -field.z);
  vColor = vec4(color.rgb, p.y - position.y - color.a);
  gl_Position = viewProjection * vec4(p, 1.);
}
`

const dyeColors = dyes
  .map((c, i) => {
    const rgb = [c >> 16, (c >> 8) & 255, c & 255].map((v) => (v / 255).toFixed(4)).join(",")
    return `if (finish == ${i + 3}.) water = vec3(${rgb}) * (.78 + .22 * grain.a);`
  })
  .join("\n    ")

const waterFragment =
  common +
  surface +
  cityHaze +
  cloudProjection +
  coastLight +
  surfGLSL +
  pixelProjection +
  wakeUniforms +
  impactsGLSL +
  `
varying vec2 vJetDelta;
uniform sampler2D waterPixels;
uniform sampler2D lakeMap;
uniform float lakeReflection;
uniform mat4 viewProjection;
uniform vec4 propWash[${PLAYER_LIMIT}];

// The open sea is visible for kilometres from the mountain and roof decks.
// Replace subpixel foam with longer cobalt strokes and the reflection of
// the low sun. The outer edge has to meet the *same* air as the sky dome.
vec3 offshoreWash(vec3 at, vec3 view, float d, float depth) {
  vec3 ray=vec3(-view.x,view.y,-view.z);
  vec3 air=cityHaze(horizonHaze(-view),0.,citySmoke());
  air=mix(air,highMist(),mountainCloud()*.935);
  float clear=1.-smoothstep(1680.,${seaHorizon}.,d);
  if(clear<=0.) return air;
  vec2 p=floor(at.xz*.5)*2.;
  vec2 uv=vec2(.016*p.x-.007*p.y,.043*p.y+.023*p.x);
  float band=noise(uv*.21+time*vec2(-.009,.017));
  float wave=noise(uv+time*vec2(.027,.055));
  float brush=smoothstep(.58,.76,wave+.21*(band-.5));
  float fleck=smoothstep(.76,.95,wave)*smoothstep(.36,.67,band);
  vec3 paint=mix(vec3(.049,.286,.467),vec3(.198,.602,.728),.44*band+.26*brush);
  paint=mix(vec3(.135,.655,.71),paint,smoothstep(.5,8.,depth));
  paint+=vec3(.195,.249,.203)*fleck;
  paint*=mix(vec3(.163,.214,.376),vec3(1.),cycle.x);
  paint=mix(paint,horizonHaze(ray),cycle.y*.52);
  float facing=dot(ray,solar);
  vec3 glint=mix(vec3(.409,.689,.927),vec3(1.,.739,.413),step(.0,facing));
  paint+=glint*smoothstep(.941,.998,abs(facing))*(.052+.147*brush+.43*fleck);
  float hazeAmount=.22+.44*smoothstep(320.,1790.,d)+.12*(1.-smoothstep(.0,.19,view.y));
  return mix(air,grade(paint),clear*(1.-hazeAmount)*(1.-mountainCloud()));
}

// Use the resting world grid for depth, shadow, reflection, wakes, caustics
// and foam. Animation moves the water through this grid, never the camera.
void main() {
  vec2 plane = vPosition.xz * ${pixelsPerMetre}.;
  vec4 grain = texture2D(waterPixels, plane / ${tilePixels}.) - .5;
  vec2 delta = pixelOffset(plane);
  vec2 p = (floor(plane) + .5) / ${pixelsPerMetre}.;
  float y = vPosition.y + dFdx(vPosition.y) * delta.x + dFdy(vPosition.y) * delta.y;
  vec3 at = vec3(p.x, y, p.y) + ${pixelOrigin};
  p = at.xz;
  vec4 data = vColor + dFdx(vColor) * delta.x + dFdy(vColor) * delta.y;
  vec2 jetDelta = vJetDelta + dFdx(vJetDelta) * delta.x + dFdy(vJetDelta) * delta.y;
  vec3 n = vNormal + clamp(dFdx(vNormal) * delta.x + dFdy(vNormal) * delta.y, vec3(-.18), vec3(.18));
  float d = distance(at, cameraPosition);
  float near = 1. - smoothstep(22., 103., d);
  float finish = floor((vColor.g * 255. + .1) / 16.);
  float edge = clamp(data.g * 255. - finish * 16., 0., 15.) / ${pixelsPerMetre}.;
  float depth = max(0., data.a);
  // Convert depth to distance along the bed. Otherwise a centimetre of
  // foam blankets metres of gently sloping ground at the ends of the lake.
  vec2 dx = dFdx(vPosition.xz), dz = dFdy(vPosition.xz);
  vec2 rise = vec2(dFdx(vColor.a), dFdy(vColor.a));
  float area = max(.0000001, abs(dx.x * dz.y - dx.y * dz.x));
  float slope = length(dx * rise.y - dz * rise.x) / area;
  // A sheltered sea lagoon keeps the clear water of the outer reef.
  float inland = clamp(data.r, 0., 1.) * (1.-tropicalShelf(p));
  bool paddy = vColor.g < -.001;
  float falls = finish < .5 && !paddy ? clamp(data.b,0.,1.) : 0.;
  vec3 face = cross(dFdx(vPosition), dFdy(vPosition));
  // A coarse tile can span both sides of a riser. Never draw water up
  // its face or connect the higher pond to the next flooded terrace.
  if (paddy && (d > 51. || data.g > -.985 || abs(face.y) < mix(.9997,.993,near) * length(face))) discard;
  float drop = falls * (1.-smoothstep(.38,.94,abs(face.y)/max(.000001,length(face))));
  float offshore = finish == 0. && !paddy && waterFog.w<=.0001
    ? smoothstep(218.,620.,d)*(1.-smoothstep(.01,.46,inland)) : 0.;
  vec3 deepSea = vec3(0.);
  if (offshore > .0) {
    deepSea = offshoreWash(at, normalize(cameraPosition-at), d, depth);
    if (offshore >= 1.) {
      gl_FragColor=vec4(deepSea,1.);
      return;
    }
  }
  float streaks = 0.;
  float wind = noise(p * vec2(1.45, 5.28) - time * vec2(.81, 1.17)) - .5;
  float crossWind = noise(vec2(p.x + p.y, p.x - p.y) * 3.52 - time * .87) - .5;
  float riffle = (.61 * wind + .39 * crossWind + .21 * grain.g + .09 * grain.r) * near;
  n.xz += vec2(wind, crossWind) * (.042 + .22 * near);

  // Moving swimmers and wheels darken the water at contact. The trail of
  // individual impacts stretches the ripples behind a moving swimmer.
  float wake = 0., shadeAtFeet = 0., churned = 0.;
  if (d < 91.) {
    for (int i = 0; i < ${PLAYER_LIMIT}; i++) {
      if (wakes[i].w == 0.) break;
      vec3 q = at - wakes[i].xyz;
      vec4 wash = propWash[i];
      if (wash.w > .01 && abs(q.y) < 2. && dot(q.xz, q.xz) < 420.) {
        // Resolve the two diverging stern waves and the aerated centre
        // in water coordinates, including when a driver reverses.
        float behind = -dot(q.xz, wash.xy);
        float motor = smoothstep(.45, .88, wash.w);
        if (behind > -.5 - 3.9 * motor && behind < wash.z) {
          float across = dot(q.xz, vec2(wash.y, -wash.x));
          float crossTrack = abs(across);
          float stern = max(0., behind);
          float turbulence = noise(vec2(across * 1.55, behind * .59 - time * 2.8)) - .5;
          float spread = mix(.38, 1.33, motor) + .27 * stern + min(0., behind) * .14;
          float edgeWave = abs(crossTrack - spread + .58 * riffle + .37 * turbulence);
          float edgeFoam = 1. - smoothstep(.035, .29 + .045 * stern, edgeWave);
          float churn = (1. - smoothstep(.03, .67 + .154 * stern, crossTrack))
            * (.65 + riffle + .83 * turbulence) * smoothstep(-.5, .13, behind);
          float fade = (1. - smoothstep(wash.z * .29, wash.z, behind))
            * smoothstep(-.5 - 3.9 * motor, .13 - 2.6 * motor, behind);
          float flecks = clamp(.83 + 1.13 * riffle + .58 * grain.g + turbulence, .12, 1.);
          wake = max(wake, wash.w * fade * (churn + edgeFoam * flecks));
          // Spray still flies at the bow, but fast-moving water breaks
          // concentric impact rings into separate streaks of foam.
          churned = max(churned, motor * (1.-smoothstep(spread + .81, spread + 1.82, crossTrack)));
        }
      }
      if (abs(q.y) > .75 || dot(q.xz, q.xz) > 16.) continue;
      float r = length(q.xz);
      float gain = wakes[i].w * (1. - smoothstep(.24, 2.27, r)) * (1. - .89 * smoothstep(.05,.6,wash.w));
      shadeAtFeet = max(shadeAtFeet, 1. - smoothstep(.03, .83, r));
      wake = max(wake, gain * smoothstep(.43, .96, sin(r * 15. - time * 7. + 2. * riffle)));
    }
    for (int i = 0; i < ${splashSlots}; i++) {
      float age = impacts[i].w;
      if (age < 0.) break;
      vec3 q = at - impacts[i].xyz;
      if (abs(q.y) > .82 || dot(q.xz, q.xz) > 16.) continue;
      float r = length(q.xz);
      float front = r - age * (1.35 + .72 * strengths[i]);
      float gain = strengths[i] * (1. - smoothstep(.06, ${splashLife}, age));
      float rim = 1. - smoothstep(.018, .124, abs(front + .115 * riffle));
      float tail = 1. - smoothstep(.04, .47, abs(front + .28));
      n.xz += gain * tail * .18 * sin(17. * front) * q.xz / max(.01, r);
      wake = max(wake, gain * (rim + .4 * tail) * (1. - .91 * churned));
    }
  }

  // Falling streams agitate the same surface as footsteps and bow shots.
  if (finish > .5) {
    // Across a triangle where two jets meet, the interpolated displacement
    // vectors can cancel. Bound the correction by the local mesh spacing.
    float splash = max(clamp(data.b, 0., 1.) * 1.6 - .19, length(jetDelta));
    float ring = sin(splash * 18. - time * 6.4 + .9 * riffle);
    float foam = 1. - smoothstep(.03, .34, splash + .14 * riffle);
    wake = max(wake, foam + .57 * step(.82, ring) * (1. - smoothstep(.15, 1.32, splash)));
    n.xz += .14 * ring * (1. - smoothstep(.16, 1.39, splash)) * jetDelta / max(.04, splash);
  }
  n = normalize(n);
  vec3 view = normalize(cameraPosition - at);
  float fresnel = pow(1. - clamp(dot(n, view), 0., 1.), 3.);
  float lagoon = tropicalShelf(p) * (1.-inland);
  vec3 shallows = mix(vec3(.111,.704,.706),vec3(.085,.856,.8),lagoon);
  vec3 channel = mix(vec3(.014,.463,.613),vec3(.021,.601,.698),lagoon);
  vec3 water = mix(shallows, channel, smoothstep(.33, 3.8, depth));
  water = mix(water, vec3(.012,.211,.393), smoothstep(2.85, 10.9, depth));
  water = mix(water, vec3(.009,.103,.229), smoothstep(9., 17., depth));
  vec3 jade = mix(vec3(.367, .675, .477), vec3(.052, .385, .402), smoothstep(0., 2.53, depth));
  float estuary = smoothstep(510., 690., -p.y);
  vec3 silt = mix(vec3(.51, .512, .32), vec3(.095, .337, .315), smoothstep(0., 1.81, depth));
  water = mix(water, mix(jade, silt, estuary * .74), inland);
  if (p.x < -385. && p.y < 470. && at.y > .08 && finish == 0.) {
    vec3 spring = mix(vec3(.32,.81,.73),vec3(.026,.423,.462),smoothstep(.13,3.2,depth));
    float mineral = smoothstep(26.,33.,at.y)*(1.-smoothstep(20.,40.,length(p-vec2(${crater.x}.,${crater.z}.))));
    water = mix(spring,vec3(.259,.75,.59)+.09*grain.a,mineral);
    if(falls>.005){
      float across = p.y>0.?p.y:p.x;
      float height = floor(at.y*${pixelsPerMetre}.)/${pixelsPerMetre}.;
      float streak = noise(vec2(across*2.93,height*.21+time*2.45));
      float curtain = noise(vec2(across*.83+.031*height,height*.081+time*.53));
      float rush = noise(vec2(across*6.4,height*1.25+time*10.+wind));
      streaks = clamp(.66*streak+.72*curtain+.38*rush+.11*grain.b-.39,0.,1.);
      float churning = .21+.62*streaks+.17*wind;
      wake = max(wake,(falls-.62*drop)*churning);
      water = mix(water,vec3(.63,.905,.915),falls*(.19+.57*streaks));
    }
  }
  if (finish > .5) {
    water = finish == 2. ? mix(vec3(.23,.735,.627), vec3(.045,.42,.409), smoothstep(.04,.53,depth))
                        : mix(vec3(.22,.675,.718), vec3(.042,.431,.537), smoothstep(.02,.36,depth));
    ${dyeColors}
    water *= .71 + .29 * smoothstep(.016, .38, edge);
  }
  // Broken sky highlights and cool reflections of the trees on sheltered water.
  vec3 ray = reflect(-view,n);
  vec3 horizon = horizonHaze(ray);
  vec3 reflection = mix(vec3(.165,.547,.772), vec3(.702,.898,.955), fresnel);
  float tree = smoothstep(.33, .71, noise(p * .103 + vec2(.12 * wind, .26 * crossWind)));
  if (inland>.01 && (p.x<444. || p.y<800.)) {
    vec2 reflected = vec2(.73*p.x+.68*p.y,.68*p.x-.73*p.y);
    vec2 breeze = vec2(wind,crossWind) * (1.32+.93*near);
    float foliage = .62*noise(reflected*vec2(.052,.171)+breeze)
      + .38*noise(p*vec2(.316,.84)+breeze*.45);
    tree = .46+.72*(foliage-.5)+.12*near*wind;
  }
  reflection = mix(reflection, vec3(.064,.283,.268), tree * inland * .75);
  if (paddy) {
    float siltBeds = .62*noise(p*.61) + .38*noise(p*2.17) + .16*grain.g;
    vec3 mud = mix(vec3(.31,.222,.14),vec3(.585,.497,.318),siltBeds);
    water = mix(mud,vec3(.279,.414,.343),smoothstep(.066,.263,depth));
    reflection = mix(reflection,vec3(.447,.557,.472),.32);
    water = mix(water,reflection,.19 + .16*riffle);
  }
  water = mix(water, reflection, .08 + .66 * fresnel);
  // The actual disc can be below the horizon while ground shadows still
  // use a raised key light. Let its trail follow the visible sun or moon.
  float facing = dot(ray,solar);
  float setting = smoothstep(-.06,.035,solar.y);
  float moon = (1.-smoothstep(-.04,.055,solar.y)) * .64;
  float alignment = max(0.,abs(facing));
  float shine = facing > 0. ? setting : moon;
  float glint = smoothstep(.987,.9998,alignment) * (.75+.43*grain.g) * shine;
  float caustic = abs(wind + .76 * crossWind + .09 * grain.b);
  float filaments = (1. - smoothstep(.018, .052, caustic)) * (1. - smoothstep(.2, 2.15, depth));
  // Brush across the lee of each ripple, using the same wind that bends
  // the normal. Keep the trough and the glint together as the swell moves.
  float curlPaint = wind + .13*crossWind + .118*grain.g;
  float stroke = smoothstep(.221,.324,curlPaint);
  float lip = smoothstep(.327,.393,curlPaint) * smoothstep(-.04,.24,crossWind+.18*grain.a);
  float trough = smoothstep(.158,.243,-curlPaint);
  float rake = near*(1.-.81*inland)*(1.-drop);
  water += vec3(.086, .144, .134) * (riffle + .65 * filaments * near);
  water += rake*(vec3(.061,.091,.101)*stroke - vec3(.018,.061,.054)*trough);
  water = brushPaint(water,grain,.39*near);
  water *= (.69 + .31 * groundShade(at)) * (1. - .32 * shadeAtFeet);
  float flash = step(.353, riffle + .12 * grain.r) * smoothstep(.075, .22, n.z + .43 * n.x);
  flash += .32*lip*rake*smoothstep(.09,.86,depth);
  // The camera sees through thin ribbons into the dark face. Only the
  // fastest strand tips and broken bubbles approach white.
  vec3 sheet = mix(vec3(.09,.435,.501),vec3(.718,.941,.924),streaks);
  sheet += vec3(.158,.113,.095)*smoothstep(.67,.85,streaks);
  water = mix(water,sheet,.92*drop);

  // Oily refuse collects in thin folds down the Smokey bend. Keep the
  // waterline, near-shore bubbles, impacts and swimmer wakes legible.
  float runoff = finish == 0. ? clamp(-data.b,0.,1.) : 0.;
  float sediment = runoff;
  if(runoff > .001) {
    float film = noise(p*vec2(.33,.127)+vec2(.043*time,.21*time)) + .091*riffle;
    float eddy = noise(p*.86+film*3.1+vec2(.016*time,.085*time));
    float vein = abs(fract(film*3.3+eddy*.54+.068*grain.g)-.5);
    // Suspended brown silt with a faint olive cast, darker in midstream.
    vec3 mud=mix(vec3(.459,.428,.31),vec3(.261,.292,.227),smoothstep(.06,2.6,depth));
    mud+=.082*(film-.5)+.038*(eddy-.5)+.024*grain.a;
    mud+=vec3(.05,.043,.064)*(1.-smoothstep(.013,.083,vein))*smoothstep(.51,.86,film);
    mud=mix(mud,reflection,.09+.46*fresnel);
    water=mix(water,mud,runoff*.94);
  }

  // The estero carries a muted brown-green film. The buried section
  // reflects a much darker roof below the avenue.
  if(finish == 0. && p.x < 0. && p.x > ${manilaBounds.west - 36}. && p.y > ${canalZ - 36}. && p.y < ${floodway.z + 12}.) {
    float tidal = smoothstep(${manilaBounds.west - 36}.,${manilaBounds.west}.,p.x) * (1. - smoothstep(-104.,0.,p.x));
    float tunnel = smoothstep(${culvert.west - 5}.,${culvert.west + 5}.,p.x) * (1. - smoothstep(${culvert.east - 5}.,${culvert.east + 5}.,p.x));
    float slick = noise(p*.39 + vec2(.08*time,-.12*time)) + .17*riffle;
    vec3 oil = mix(vec3(.312,.296,.243),vec3(.205,.303,.256),smoothstep(.26,.62,slick));
    vec3 drain = mix(water,oil,.7)*(.95-.62*tunnel);
    vec3 signal = mix(vec3(.16,.213,.204),vec3(.241,.166,.113),step(.61,slick));
    drain += signal * step(.24,n.z+.32*n.x+.28*riffle) * (.07+.28*fresnel);
    water = mix(water,drain,tidal);
    sediment = max(sediment,.68*tidal);
  }

  // A broken line of single-texel bubbles, then a broader, retreating wash.
  // All bodies get a rim, including the calm pond and the mountain lake.
  float shore = finish > .5 ? edge : abs(data.a) / clamp(slope, .032, .62);
  // Still pools collect a few bubbles between the rocks. Keep the stronger
  // white caps for falling water, tire impacts and open-sea breakers.
  float calm = step(1.5, finish);
  shore *= 1. + .54 * calm;
  float swash = sin(shore * 8.6 + time * 2.13 + crossWind * 2.1 + .51 * grain.a);
  float bubbles = grain.r * .53 + grain.g * .26 + grain.b * .31 + .39 * riffle;
  float fringe = 1. - smoothstep(.014, .17, shore + .067 * swash + .087 * grain.g);
  float crest = step(.78, swash + .42 * wind) * (1. - smoothstep(.15, 1.63, shore));
  float wash = fringe * (.78 - .32 * calm + .47 * riffle) + crest * (finish > .5 ? .12 : .57 - .25 * inland);
  if (paddy) wash = 0.;
  // A receding breaker leaves broken bands of white between the sea stacks.
  float headland = smoothstep(748.,848.,p.x)*(1.-smoothstep(682.,814.,p.y))*(1.-inland)*(1.-lagoon);
  float surge = sin(1.83*shore + time*1.72 + 1.8*wind + .61*crossWind);
  float spume = 1.-smoothstep(.26,3.85,shore + .84*surge + grain.r*.53);
  wash += headland * spume * (.46 + .29*surge + .31*riffle);
  // Each advancing comb is followed by a broken veil of bubbles. The
  // leading edge winds between pebbles as its distance to shore changes.
  if (!paddy && finish == 0. && inland < .99 && d < 124.) {
    float surgeLine = 2.76*shore + time*2.33 + .72*strandPulse(p) + .64*crossWind;
    float curl = .5+.5*sin(surgeLine);
    float runup = 1.-smoothstep(.27,3.4,shore+.47*wind+.41*grain.a);
    float lace = smoothstep(.37,.82,curl+.24*wind+.26*grain.g);
    float washBack = smoothstep(.48,.89,noise(.93*p+.31*time)+.29*grain.b);
    wash += (1.-inland)*runup*(.51*lace+.29*washBack+.26*step(.93,curl));
    float whitecap = smoothstep(.44,.75,at.y+.17*riffle)*smoothstep(4.,12.,depth);
    wash += whitecap*(.54+.49*bubbles+.24*wind);
    wash = max(wash,rockWash(p,at.y,wind,grain.r));
  }
  float foam = max(wake, wash) * max(near,.58*falls*(1.-smoothstep(65.,217.,d)));
  float froth = .46 * smoothstep(.1, .9, foam) + .53 * step(.52, foam + bubbles) * step(.08, foam);
  froth *= .9 + .23*grain.a + .12*wind;
  vec3 foamTint=mix(vec3(.924,.996,.978),vec3(.754,.742,.621),sediment);
  if (waterFog.w > .0001 && cameraPosition.y < at.y) {
    // Only the cone directly above a diver transmits the bright sky.
    // At grazing angles the underside reflects the water around them.
    float window = smoothstep(.585,.762,-dot(n,view)+.057*riffle);
    vec3 ceiling = mix(waterFog.rgb*1.24, vec3(.57,.909,.941)*ambientTint(), window);
    ceiling += (.18*riffle + .13*filaments + .22*froth)*ambientTint();
    gl_FragColor = vec4(mist(ceiling,at),1.);
    return;
  }
  water = mix(water, foamTint, min(1., froth)*(1.-.67*drop));
  water *= mix(vec3(.145,.214,.396),vec3(1.),cycle.x);
  // Low sun warms the mirrored sky and leaves dark troughs between crests.
  float mirror = (.23+.62*fresnel+.12*wind)*(1.-.79*inland)*(1.-.58*sediment)*(1.-drop);
  water = mix(water,horizon,cycle.y*mirror*(.67+.26*ray.y));
  // Keep the broad cloud silhouettes readable through the smaller ripples.
  // Use the same bank, wind and light as the sky, without a second scene pass.
  if (finish == 0. && !paddy && d < 260. && waterFog.w <= .0001) {
    vec3 skyRay = mix(vec3(-view.x,view.y,-view.z),ray,.26);
    float band = cumulusBand(skyRay.y);
    if (band > 0.) {
      vec2 bank = texture2D(cloudMap,cumulusField(cloudBank(skyRay)),1.).rg;
      vec3 base, top;
      float warm = smoothstep(-.34,1.,dot(skyRay,solar));
      cloudPalette(warm,citySmoke(),base,top);
      float clear = (1.-clamp(froth+drop+shadeAtFeet,0.,1.)) * (1.-smoothstep(.04,.64,sediment));
      float weight = band * clear * (.16+.32*fresnel) * (1.-.52*inland) * (1.-smoothstep(104.,260.,d));
      water = mix(water, cloudBody(base,top,cloudLight(bank),warm),bank.r*weight);
    }
  }
  // The mirrored shoreline uses the same camera projection as the lake.
  // Break the silhouette into short horizontal strokes along the ripples.
  if (lakeReflection > 0. && abs(at.y-${lake.level}.) < .3 && finish == 0. && waterFog.w <= .0001) {
    vec4 clip = viewProjection * vec4(at,1.);
    vec2 uv = .5 + .5 * clip.xy / clip.w;
    uv += vec2(.008 * crossWind,.044 * wind + .013 * riffle) * (.36+.64*near);
    vec4 image = texture2D(lakeMap,uv);
    vec2 frame = smoothstep(vec2(0.),vec2(.023),min(uv,1.-uv));
    float clear = 1.-clamp(froth+shadeAtFeet,0.,1.);
    float amount = lakeReflection * clear * image.a * frame.x * frame.y;
    water = mix(water,image.rgb*vec3(.82,.95,.99),amount*(.25+.53*fresnel));
    glint *= 1.-amount;
    mirror *= 1.-amount;
  }
  vec3 gleam = mix(vec3(1.,.985,.808),vec3(1.,.642,.197)+vec3(0.,.17,.28)*cycle.w,cycle.y);
  if (facing < 0.) gleam=vec3(.577,.782,1.);
  float pathLight = smoothstep(.945,.999,alignment)*shine*mirror;
  water += gleam * (glint*.81 + pathLight*(.18+.43*cycle.y+.21*wind)) * (1.-.69*sediment);
  water += vec3(1.,.985,.808) * flash * .78 * ambientTint();
  water += lamplight(at) * (.19+.27*fresnel+.08*wind);
  water = floor(grade(water) * 47. + .5) / 47.;
  water = mix(water, horizon, .86 * smoothstep(132., 1100., d));
  water = mix(water, deepSea, offshore);
  // The line of sight through a shallow lagoon is much longer at grazing
  // angles. Extinction also increases gradually with sediment and depth.
  float path = depth / max(.32, dot(view,n));
  float extinction = .158 - .057*lagoon + .118*inland + .427*sediment;
  float alpha = 1. - (.841 - .136*sediment) * exp(-extinction*path);
  alpha += .58*fresnel + .71*froth + .52*glint + .16*shadeAtFeet;
  alpha = mix(alpha, 1., smoothstep(5.7+2.4*lagoon,10.5+3.2*lagoon,depth));
  alpha = mix(alpha, 1., smoothstep(68.,132.,d));
  alpha = max(alpha,drop*.85);
  if (finish > .5) alpha = max(alpha,.52);
  if (finish > 2.5) alpha = .95;
  if (paddy) {
    // Let the replacement canopy show through as the blades recede.
    // The finest ripples and sun glints linger over the open channels.
    alpha = (.56 + .32*fresnel + .37*wake) * (1.-smoothstep(16.,39.,d));
    alpha += (.38*glint + .13*filaments) * (1.-smoothstep(18.,51.,d));
  }
  gl_FragColor = vec4(water, min(1., alpha));
}
`

export function waterMaterial(scene: Scene) {
  const material = shader(scene, "waves", waterVertex, waterFragment)
  material.setTexture("waterPixels", pixelGrain(scene))
  material.alpha = 0.99
  material.forceDepthWrite = true
  return material
}

export function createOcean(scene: Scene, software = false) {
  const material = waterMaterial(scene)
  material.setTexture("cloudMap", cloudTexture(scene))
  material.setTexture("lakeMap", pixelGrain(scene))
  material.setFloat("lakeReflection", 0)
  const jets = jetMaterial(scene)
  const spray = createSplashes(scene, material, software)
  const surf = createRockSurf(spray.contacts)
  const fog = waterFog(scene)
  const light = daylight(scene)
  let seconds = 0
  scene.onBeforeCameraRenderObservable.add((camera) => sampleWaterFog(fog, camera.globalPosition, seconds, light.cycle.x))
  // Keep small triangles near the swimming area and stretch the outer rows to the horizon.
  openSea().mesh("open sea", material).freezeWorldMatrix()
  const sites = waterSites.map((site) => ({
    site,
    detail: waterDetail(site, software),
    level: -1 as number,
    surface: undefined as Mesh | undefined,
    spouts: undefined as Mesh | undefined,
  }))
  return {
    material,
    contacts: spray.contacts,
    update(x: number, y: number, z: number, time: number, mode: number) {
      seconds = time
      material.setFloat("time", time)
      material.setArray4("surfRocks", surf(x, y, z, time))
      jets.setFloat("time", time)
      jets.setFloat("fountainMode", mode)
      for (const state of sites) {
        const { site } = state
        const level = state.detail(x, y, z, state.level)
        if (level === state.level) continue
        state.surface?.dispose()
        state.spouts?.dispose()
        state.surface = state.spouts = undefined
        state.level = level
        if (level === -1) continue
        state.surface = waterGeometry(site, level).mesh("water / " + site.id, material)
        state.surface.freezeWorldMatrix()
        if (site.jets.length) {
          state.spouts = jetGeometry(site, level).mesh("jets / " + site.id, jets)
          state.spouts.freezeWorldMatrix()
        }
      }
      spray.draw()
    },
  }
}
