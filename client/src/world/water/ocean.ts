import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { PLAYER_LIMIT } from "../../../../shared/world.js"
import { canalZ, culvert, floodway } from "../../../../shared/metro/estero.js"
import { manilaBounds } from "../../../../shared/metro/roads.js"
import { crater } from "../../../../shared/province/water.js"
import { surface } from "../../rendering/lighting.js"
import {
  pixelGrain,
  pixelOrigin,
  pixelProjection,
  pixelsPerMetre,
  tilePixels,
} from "../../rendering/pixels.js"
import { common, shader, vertex } from "../../rendering/shaders.js"
import { dyes } from "../palettes/pantalan.js"
import { openSea, waterDetail, waterGeometry, waterSites } from "./catalog.js"
import { jetGeometry, jetMaterial } from "./jets.js"
import { createSplashes, impactsGLSL, splashLife, splashSlots } from "./splashes.js"
import { swellGLSL, wakeUniforms } from "./waves.js"

const waterVertex =
  common +
  vertex +
  swellGLSL +
  `
varying vec2 vJetDelta;
void main() {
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
  pixelProjection +
  wakeUniforms +
  impactsGLSL +
  `
varying vec2 vJetDelta;
uniform sampler2D waterPixels;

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
  float inland = clamp(data.r, 0., 1.);
  bool paddy = vColor.g < -.001;
  float falls = finish < .5 && !paddy ? clamp(data.b,0.,1.) : 0.;
  vec3 face = cross(dFdx(vPosition), dFdy(vPosition));
  // A coarse tile can span both sides of a riser. Never draw water up
  // its face or connect the higher pond to the next flooded terrace.
  if (paddy && (d > 51. || data.g > -.985 || abs(face.y) < mix(.9997,.993,near) * length(face))) discard;
  float drop = falls * (1.-smoothstep(.38,.94,abs(face.y)/max(.000001,length(face))));
  float streaks = 0.;
  float wind = noise(p * vec2(1.45, 5.28) - time * vec2(.81, 1.17)) - .5;
  float crossWind = noise(vec2(p.x + p.y, p.x - p.y) * 3.52 - time * .87) - .5;
  float riffle = (.61 * wind + .39 * crossWind + .21 * grain.g + .09 * grain.r) * near;
  n.xz += vec2(wind, crossWind) * (.042 + .22 * near);

  // Moving swimmers and wheels darken the water at contact. The trail of
  // individual impacts stretches the ripples behind a moving swimmer.
  float wake = 0., shadeAtFeet = 0.;
  if (d < 91.) {
    for (int i = 0; i < ${PLAYER_LIMIT}; i++) {
      if (wakes[i].w == 0.) break;
      vec3 q = at - wakes[i].xyz;
      if (abs(q.y) > .75 || dot(q.xz, q.xz) > 16.) continue;
      float r = length(q.xz);
      float gain = wakes[i].w * (1. - smoothstep(.24, 2.27, r));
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
      wake = max(wake, gain * (rim + .4 * tail));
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
  vec3 sand = vec3(.83, .767, .54) + .078 * grain.a;
  vec3 water = mix(sand, vec3(.083, .786, .76), smoothstep(-.25, 1.02, depth));
  water = mix(water, vec3(.012, .504, .65), smoothstep(.87, 3.4, depth));
  water = mix(water, vec3(.017, .221, .465), smoothstep(3., 13., depth));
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
  float glint = smoothstep(.987, .9998, max(dot(reflect(-sun, n), view), 0.)) * (.75 + .43 * grain.g);
  float caustic = abs(wind + .76 * crossWind + .09 * grain.b);
  float filaments = (1. - smoothstep(.018, .052, caustic)) * (1. - smoothstep(.2, 2.15, depth));
  water += vec3(.122, .19, .155) * (riffle + .52 * filaments * near);
  water *= (.69 + .31 * groundShade(at)) * (1. - .32 * shadeAtFeet);
  float flash = step(.353, riffle + .12 * grain.r) * smoothstep(.075, .22, n.z + .43 * n.x);
  water += vec3(1., .985, .808) * (glint * .81 + flash * .78);
  // The camera sees through thin ribbons into the dark face. Only the
  // fastest strand tips and broken bubbles approach white.
  vec3 sheet = mix(vec3(.09,.435,.501),vec3(.718,.941,.924),streaks);
  sheet += vec3(.158,.113,.095)*smoothstep(.67,.85,streaks);
  water = mix(water,sheet,.92*drop);

  // Oily refuse collects in thin folds down the Smokey bend. Keep the
  // waterline, near-shore bubbles, impacts and swimmer wakes legible.
  float runoff = finish == 0. ? clamp(-data.b,0.,1.) : 0.;
  if(runoff > .001) {
    float film = noise(p*vec2(.33,.127)+vec2(.043*time,.21*time)) + .091*riffle;
    float eddy = noise(p*.86+film*3.1+vec2(.016*time,.085*time));
    float vein = abs(fract(film*3.3+eddy*.54+.068*grain.g)-.5);
    vec3 tar = vec3(.025,.033,.034)+vec3(.041,.046,.029)*film+.012*grain.a;
    tar+=vec3(.047,.067,.081)*fresnel+.31*glint;
    vec3 sheen = mix(vec3(.136,.061,.106),vec3(.043,.148,.127),smoothstep(.36,.67,eddy));
    tar+=sheen*(1.-smoothstep(.013,.083,vein))*(.49+.33*near);
    tar+=vec3(.196,.163,.091)*step(.74,film+.26*grain.b)*step(.67,eddy+.14*grain.r);
    water=mix(water,tar,runoff);
  }

  // Rainbows of fuel on the estero, with a much darker roof reflection in
  // the buried section. Impacts and the rim still use the shared wave field.
  if(finish == 0. && p.x < 0. && p.x > ${manilaBounds.west - 36}. && p.y > ${canalZ - 36}. && p.y < ${floodway.z + 12}.) {
    float tidal = smoothstep(${manilaBounds.west - 36}.,${manilaBounds.west}.,p.x) * (1. - smoothstep(-104.,0.,p.x));
    float tunnel = smoothstep(${culvert.west - 5}.,${culvert.west + 5}.,p.x) * (1. - smoothstep(${culvert.east - 5}.,${culvert.east + 5}.,p.x));
    float slick = noise(p*.39 + vec2(.08*time,-.12*time)) + .17*riffle;
    vec3 oil = mix(vec3(.27,.172,.196),vec3(.093,.226,.132),smoothstep(.26,.62,slick));
    vec3 drain = water * (.61 - .42*tunnel) + oil * (.46 - .21*tunnel);
    vec3 signal = mix(vec3(.09,.57,.52),vec3(.94,.242,.079),step(.61,slick));
    drain += signal * step(.24,n.z+.32*n.x+.28*riffle) * (.18+.54*fresnel);
    water = mix(water,drain,tidal);
  }

  // A broken line of single-texel bubbles, then a broader, retreating wash.
  // All bodies get a rim, including the calm pond and the mountain lake.
  float shore = finish > .5 ? edge : abs(data.a) / clamp(slope, .032, .62);
  // Still pools collect a few bubbles between the rocks. Keep the stronger
  // white caps for falling water, tire impacts and open-sea breakers.
  float calm = step(1.5, finish);
  shore *= 1. + .54 * calm;
  float swash = sin(shore * 8.6 - time * 2.13 + crossWind * 2.1 + .51 * grain.a);
  float bubbles = grain.r * .53 + grain.g * .26 + grain.b * .31 + .39 * riffle;
  float fringe = 1. - smoothstep(.014, .17, shore + .067 * swash + .087 * grain.g);
  float crest = step(.78, swash + .42 * wind) * (1. - smoothstep(.15, 1.63, shore));
  float wash = fringe * (.78 - .32 * calm + .47 * riffle) + crest * (finish > .5 ? .12 : .57 - .25 * inland);
  if (paddy) wash = 0.;
  // A receding breaker leaves broken bands of white between the sea stacks.
  float headland = smoothstep(748.,848.,p.x)*(1.-smoothstep(682.,814.,p.y))*(1.-inland);
  float surge = sin(1.83*shore - time*1.72 + 1.8*wind + .61*crossWind);
  float spume = 1.-smoothstep(.26,3.85,shore + .84*surge + grain.r*.53);
  wash += headland * spume * (.46 + .29*surge + .31*riffle);
  float foam = max(wake, wash) * max(near,.58*falls*(1.-smoothstep(65.,217.,d)));
  float froth = .48 * smoothstep(.1, .9, foam) + .65 * step(.52, foam + bubbles) * step(.08, foam);
  vec3 foamTint=mix(vec3(.894,.994,.961),vec3(.651,.629,.468),runoff);
  water = mix(water, foamTint, min(1., froth)*(1.-.67*drop));
  water = floor(water * 47. + .5) / 47.;
  water = mix(water, haze, .86 * smoothstep(132., 1100., d));
  // The bed remains visible through shallow water. Below the terrain cut-off
  // the surface is fully opaque, including the open sea beyond the island.
  float alpha = mix(.61, 1., smoothstep(0., 1.63, depth));
  alpha += .28 * fresnel + .51 * froth + .38 * glint;
  alpha = max(alpha,.96*runoff);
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
  const jets = jetMaterial(scene)
  const spray = createSplashes(scene, material, software)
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
