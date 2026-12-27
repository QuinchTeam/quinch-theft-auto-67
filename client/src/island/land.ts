import type { Scene } from "@babylonjs/core/scene.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import { woodland, species, conifer } from "./trees.js"
import { buildings, LAND_RADIUS, randomSequence, smooth } from "../../../shared/terrain.js"
import { lotDistance, parking, walks, walkWidth } from "../../../shared/village.js"
import { places } from "../../../shared/places.js"
import { grove, structures } from "../../../shared/passages.js"
import { roads, type Road } from "../../../shared/streets.js"
import { MILL, TOWER, monuments, trails, trailWidth } from "../../../shared/geography.js"
import { projection, segments, type Segment } from "../../../shared/paths.js"
import { Geometry, TAU } from "./geometry.js"
import { common, shader, surface, townMask, vertex } from "./material.js"
import { landmarks as baguio, properties } from "../../../shared/baguio/grade.js"
import { paving, streetShader } from "./baguio/paving.js"
import { haulRoad, summit } from "../../../shared/smokey/route.js"
import { mounds, treesOnTip, yardParts, lookDeck } from "../../../shared/smokey/sites.js"
import { haulSurface, spoilMap } from "./smokey/surface.js"
import { buildingsBGC } from "../../../shared/bgc/blocks.js"
import { streetItems } from "../../../shared/bgc/streetscape.js"
import { metroShader, metroTexture } from "./bgc/paving.js"

const landscapeVertex =
  common +
  vertex +
  `
void main() {
  vPosition = position;
  vNormal = normal;
  vColor = color;
  gl_Position = viewProjection * vec4(position, 1.);
}
`

const ground =
  common +
  surface +
  `
uniform sampler2D pavingMap;
${streetShader}
${metroShader}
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
  vec2 p = vPosition.xz;
  vec2 pixel = floor(p * 14.) / 14.;
  float grain = hash(pixel * 14.) - 0.5;
  float patches = noise(pixel * 0.23) + 0.42 * noise(pixel * 1.2) + grain * 0.13;
  float grass = smoothstep(8.2, 14.7, vColor.a + (patches - 0.6) * 3.1);
  vec3 meadow = mix(vec3(.185,.435,.243), vec3(.68,.805,.24), patches * 0.83);
  meadow *= 0.86 + 0.23 * noise(pixel * 4.) + 0.11 * grain;
  float ring = length(p) + patches * 0.75 + grain * 0.22;
  float worn = 1. - smoothstep(1.5, 3.7, ring);
  meadow = mix(meadow, vec3(0.68,0.485,0.285) * (0.85 + 0.22 * patches + 0.13 * grain), worn);
  meadow *= 0.45 + 0.55 * smoothstep(.78, 1.5, length(p));
  float wet = smoothstep(0.04, 0.36, vPosition.y + grain * .04);
  vec3 sand = mix(vec3(.66,.55,.38), vec3(.935,.838,.644), wet);
  sand += (0.055 * sin(patches * 8. + pixel.y * 2.) + grain) * 0.082;
  sand += (noise(pixel * 1.7) - .5) * .065;
  float altitude = vPosition.y + 8. * (patches - .65);
  float steep = 1. - smoothstep(.64,.96,normalize(vNormal).y + .11*(patches-.62));
  vec3 rock = mix(vec3(.32,.36,.38), vec3(.59,.56,.48), patches);
  float strata = sin(floor(altitude * .62) * 1.7 + noise(pixel*.13));
  rock *= .89 + .09 * strata + .15 * grain;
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
  meadow = mix(meadow,vec3(.80,.89,.954) * (.92+.075*patches+.04*grain),snow);
  vec3 col = mix(sand, meadow, grass);
  float bank = 1. - smoothstep(.22, .97, vPosition.y);
  col = mix(col, mix(vec3(.45,.40,.26), vec3(.69,.72,.36), patches), bank * grass);
  float trail = country(vPosition).y + .24 * (patches - .7) + .085 * grain;
  vec3 earth = mix(vec3(.53,.341,.175), vec3(.825,.672,.419), patches * .85 + .12);
  earth=mix(earth,vec3(.457,.35,.255)*(.92+.23*patches),waste*.83);
  earth = mix(earth, vec3(.59,.65,.69)*(.88+.18*patches), snow);
  col = mix(col, earth * (1.+.11*grain), smoothstep(.41,.68,trail)*smoothstep(-.10,.38,vPosition.y));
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
  col = wornTracks(col,p,grain);
  float diffuse = dot(normalize(vNormal), sun);
  float light = smoothstep(-.25, 1., diffuse);
  col = sunlight(col, light * groundShade(vPosition)) * contact(vPosition);
  col += firelight(vPosition) * 0.42;
  gl_FragColor = vec4(mist(col, vPosition), 1.);
}
`

// Bake soft overlapping tree shadows in world coordinates once. Grass samples
// this map too, so the canopy shade follows the hills under the blades.
export function canopyShade(scene: Scene) {
  const size = 3072
  const density = size / (2 * LAND_RADIUS)
  const pixels = new Uint8Array(size * size * 4)
  const random = randomSequence(643)
  function stamp(x: number, z: number, radius: number, strength: number) {
    const u = (x + LAND_RADIUS) * density - 0.5,
      v = (z + LAND_RADIUS) * density - 0.5,
      r = radius * density
    for (let j = Math.floor(v - r); j <= v + r; j++) {
      for (let i = Math.floor(u - r); i <= u + r; i++) {
        const d = ((i - u) ** 2 + (j - v) ** 2) / (r * r)
        const index = (j * size + i) * 4
        pixels[index] = Math.max(pixels[index], strength * Math.min(1, Math.max(0, (1 - d) * 2)))
      }
    }
  }
  for (const { x, z, type, height, radius } of woodland) {
    const pine = conifer(species[type])
    stamp(x, z, 1.84, 203)
    const crown =
      height *
      (species[type].name === "pine" ? 0.72 : pine ? 0.51 : species[type].name === "palm" ? 0.9 : 0.69)
    for (let j = 1; j <= 6; j++) {
      const h = (crown * j) / 6
      stamp(x + h * 0.76, z - h * 0.53, 1.14, 139)
    }
    for (let j = 0; j < 22; j++) {
      const a = j * 2.4,
        r = radius * Math.sqrt(random()) * 0.76
      const h = crown + (random() - 0.5) * height * (pine ? 0.7 : 0.32)
      stamp(
        x + h * 0.76 + Math.sin(a) * r,
        z - h * 0.53 + Math.cos(a) * r,
        radius * (0.31 + random() * 0.24),
        130 + random() * 98,
      )
    }
  }
  for (const place of ["garden", "plaza", "spring"] as const) {
    const p = places[place]
    for (const [x, z, h] of grove[place]) {
      stamp(p.x + x, p.z + z, 1.76, 190)
      stamp(p.x + x + h * 0.55, p.z + z - h * 0.38, h * 0.53, 194)
    }
  }
  // Project the surveyed blocks along the same afternoon sun as the pines.
  for (const m of mounds) stamp(m.x + m.r * 0.38, m.z - m.r * 0.3, m.r + 1, 183)
  for (const t of treesOnTip) stamp(t.x, t.z, 1.45, 176)
  for (const p of [...yardParts, lookDeck])
    stamp(p.x + 0.5, p.z - 0.3, Math.max(1.2, Math.max(p.width, p.depth) * 0.57), 175)
  for (const f of streetItems) {
    if (f.kind === "grove") {
      stamp(f.x + 5, f.z - 3.7, 8.8, 196)
      for (const d of [-3, 0, 3]) stamp(f.x + d, f.z, 3.62, 166)
    } else if (f.kind === "palm" || f.kind === "rain") {
      stamp(f.x + 4, f.z - 3, f.kind === "rain" ? 5.8 : 4.4, 161)
      stamp(f.x, f.z, 1.6, 138)
    } else if (f.width > 1.6) stamp(f.x + 0.5, f.z - 0.3, Math.min(4, Math.max(f.width, f.depth) * 0.57), 124)
  }
  for (const b of [
    ...properties,
    ...buildingsBGC.map((b) => ({
      ...b,
      width: b.width * 0.89,
      depth: b.depth * 0.88,
      height: Math.min(98, b.height),
    })),
    baguio.cathedral,
    baguio.mansion,
    baguio.cityHall,
    baguio.market,
    baguio.bazaar,
    baguio.terminal,
    baguio.orchids,
    baguio.grandstand,
    baguio.boats,
  ]) {
    const h = "height" in b ? b.height : b === baguio.cathedral ? 29 : b === baguio.cityHall ? 19 : 10
    const r = Math.hypot(b.width, b.depth) / 2 + 2
    for (
      let j = Math.floor((b.z - r - 0.53 * h + LAND_RADIUS) * density);
      j <= (b.z + r + LAND_RADIUS) * density;
      j++
    ) {
      for (
        let i = Math.floor((b.x - r + LAND_RADIUS) * density);
        i <= (b.x + r + 0.76 * h + LAND_RADIUS) * density;
        i++
      ) {
        const x = (i + 0.5) / density - LAND_RADIUS,
          z = (j + 0.5) / density - LAND_RADIUS
        let d = Infinity
        for (let n = 0; n <= 6; n++)
          d = Math.min(d, lotDistance(b, x - (0.76 * n * h) / 6, z + (0.53 * n * h) / 6))
        const k = (j * size + i) * 4
        pixels[k] = Math.max(pixels[k], 218 * (1 - smooth(0.1, 1.85, d)))
      }
    }
  }
  const { spring, garden } = places
  stamp(spring.x + 4, spring.z + 4, 13, 157)
  stamp(spring.x + 13, spring.z - 2, 16, 217)
  for (let i = -4; i <= 4; i++) stamp(garden.x + i * 3.9 + 2, garden.z - 1.5 + Math.abs(i) * 0.45, 3.5, 178)
  for (const m of [TOWER, ...monuments]) {
    const h = "top" in m ? m.top : 11
    stamp(m.x, m.z, m.radius + 1, 216)
    for (let step = 1; step <= 12; step++) {
      const distance = (h * step) / 12
      stamp(m.x + distance * 0.73, m.z - distance * 0.52, m.radius * (1 - step / 30) + 1, 160)
    }
  }
  // Reuse the green and blue channels for street distance and roof shadows.
  // Sampling the ground itself keeps the paving flush on both terrain grids.
  // Country tracks use the full island UVs. Center the denser street mask on the south coast.
  function paint(paths: Segment[], width: number, channel: number, radius: number, blur: number, tone = 255) {
    const scale = size / (2 * radius)
    const cx = channel === 1 ? townMask.x : 0,
      cz = channel === 1 ? townMask.z : 0
    const texel = (n: number) => Math.floor((n + radius) * scale)
    const margin = width / 2 + blur
    for (const s of paths) {
      const left = texel(Math.min(s.x, s.x + s.dx) - margin - cx)
      const right = texel(Math.max(s.x, s.x + s.dx) + margin - cx)
      const bottom = texel(Math.min(s.z, s.z + s.dz) - margin - cz)
      const top = texel(Math.max(s.z, s.z + s.dz) + margin - cz)
      for (let j = bottom; j <= top; j++)
        for (let i = left; i <= right; i++) {
          const x = (i + 0.5) / scale - radius + cx,
            z = (j + 0.5) / scale - radius + cz
          const t = projection(s, x, z)
          const gap = Math.hypot(x - s.x - t * s.dx, z - s.z - t * s.dz) - width / 2
          const k = (j * size + i) * 4 + channel
          pixels[k] = Math.max(pixels[k], tone * smooth(-blur, blur, -gap))
        }
    }
  }
  const { x: cx, z: cz, radius } = townMask
  // The working yards wear down to earth. Their smaller footpaths remain
  // legible above the soft edge of the yard.
  for (const name of ["racks", "kiln", "shipyard", "wreck", "dyers", "ice", "veranda"] as const) {
    const p = places[name]
    const along = p.width >= p.depth
    const width = Math.min(p.width, p.depth)
    const length = Math.max(1, Math.max(p.width, p.depth) - width)
    const dx = along ? length : 0,
      dz = along ? 0 : length
    paint([{ x: p.x - dx / 2, z: p.z - dz / 2, dx, dz, length2: length * length }], width, 1, radius, 4, 60)
  }
  for (const s of roads)
    paint([s], s.width, 1, radius, 0.5, s.type === "avenue" ? 255 : s.type === "alley" ? 158 : 197)
  paint(segments(walks), walkWidth, 1, radius, 0.51, 146)
  paint(segments(trails), trailWidth, 3, LAND_RADIUS, 1.48)
  paint(segments([haulRoad]), 7.6, 3, LAND_RADIUS, 1.45)
  const texel = (n: number) => Math.floor(((n + radius) * size) / (2 * radius))
  const world = (n: number) => ((n + 0.5) * 2 * radius) / size - radius
  const roofs = structures
    .filter((s) => s.width * s.depth > 4)
    .map((s) => ({ ...s, eaves: Math.min(10, s.y - places[s.place].y) }))
  for (const house of [...buildings, ...parking.map((b) => ({ ...b, eaves: 2.43 })), ...roofs]) {
    const r = Math.hypot(house.width, house.depth) / 2 + 1
    const dx = house.eaves * 0.76,
      dz = -house.eaves * 0.53
    for (let j = texel(house.z - r + dz - cz); j <= texel(house.z + r - cz); j++) {
      for (let i = texel(house.x - r - cx); i <= texel(house.x + r + dx - cx); i++) {
        const x = world(i) + cx,
          z = world(j) + cz
        let gap = lotDistance(house, x, z)
        for (let step = 1; step <= 4; step++) {
          gap = Math.min(gap, lotDistance(house, x - (dx * step) / 4, z - (dz * step) / 4))
        }
        const k = (j * size + i) * 4 + 2
        pixels[k] = Math.max(pixels[k], 255 * (1 - smooth(0.05, 0.63, gap)))
      }
    }
  }
  return RawTexture.CreateRGBATexture(pixels, size, size, scene, true, false)
}

// Main roads retain asphalt. The four channels mark the local finishes that
// continue from a particular lane onto the first few metres of its doorsteps.
function finish(s: Road) {
  if (s.type === "avenue" || s.type === "bridge") return
  if (
    s.name === "Ladrilyo" ||
    s.name === "Banga" ||
    s.name === "Pugon" ||
    s.name === "Burda" ||
    s.name === "Kampana"
  )
    return 0
  if (
    s.area === "plaza" ||
    s.area === "terrace" ||
    s.name === "Kape" ||
    s.name === "Sukî" ||
    s.name === "Sine"
  )
    return 1
  if (
    s.area === "drying" ||
    s.name === "Dagat" ||
    s.name === "Sulyap" ||
    s.name === "Katig" ||
    s.name === "Sagwan"
  )
    return 2
  if (
    s.area === "kilns" ||
    s.area === "tree" ||
    s.area === "nursery" ||
    s.name === "Tulay na Lupa" ||
    s.name === "Daungan"
  )
    return 3
}

function pavingMap(scene: Scene) {
  const w = 1024,
    h = 512
  const data = new Uint8Array(w * h * 4)
  const { x, z, radius } = townMask
  const scale = w / (radius * 2)
  for (const road of roads) {
    const channel = finish(road)
    if (channel === undefined) continue
    const r = road.width / 2 + 2.5
    const left = (road.x - x) * scale + w / 2,
      bottom = (road.z - z) * scale + h / 2
    const u = left + road.dx * scale,
      v = bottom + road.dz * scale
    for (let j = Math.floor(Math.min(bottom, v) - r * scale); j <= Math.max(bottom, v) + r * scale; j++)
      for (let i = Math.floor(Math.min(left, u) - r * scale); i <= Math.max(left, u) + r * scale; i++) {
        const dx = (i + 0.5 - left) / scale,
          dz = (j + 0.5 - bottom) / scale
        const t = projection(road, road.x + dx, road.z + dz)
        const d = Math.hypot(dx - t * road.dx, dz - t * road.dz)
        const k = (j * w + i) * 4 + channel
        data[k] = Math.max(data[k], 255 * (1 - smooth(r - 2.1, r, d)))
      }
  }
  return RawTexture.CreateRGBATexture(data, w, h, scene, true, false)
}

export function createLand(scene: Scene) {
  const land = shader(scene, "sand and meadow", landscapeVertex, ground)
  land.setTexture("pavingMap", pavingMap(scene))
  land.setTexture("spoilMap", spoilMap(scene))
  land.setTexture("cityMap", paving(scene))
  land.setTexture("metroMap", metroTexture(scene))
  return land
}

export function createHorizon(scene: Scene) {
  const sky = shader(
    scene,
    "daylight",
    common +
      vertex +
      `
  void main() {
    vPosition = position;
    gl_Position = viewProjection * vec4(cameraPosition + position, 1.);
  }
  `,
    common +
      `
  varying vec3 vPosition;
  float cloud(vec2 uv) {
    return noise(uv) * .57 + noise(uv * 2.27) * .24 + noise(uv * 4.71) * .13 + noise(uv * 10.8) * .06;
  }
  void main() {
    vec3 ray = normalize(vPosition);
    float h = max(.0, ray.y);
    vec3 col = mix(haze, vec3(.233,.696,.938), smoothstep(0., .30, h));
    col = mix(col, vec3(.075,.32,.72), smoothstep(.24,1.,h));
    float glow = max(0., dot(ray, sun));
    col += vec3(1., .86, .46) * (0.38 * pow(glow, 13.) + 0.6 * pow(glow, 260.));
    col = mix(col, vec3(1.,1.,.89), smoothstep(.9982,.9986,glow));
    if (h > 0.014) {
      vec2 uv = ray.xz / (h + .105) * 1.65 + vec2(time * .011 + 5., 0.43);
      float field = cloud(uv);
      float cover = smoothstep(.49,.53,field) * smoothstep(.014,.115,h);
      vec3 shade = mix(vec3(.65,.818,.935), vec3(1.,.994,.899), smoothstep(.47,.65,field));
      float edge = smoothstep(.05, .17, field - cloud(uv + vec2(-.12,.06)));
      shade += vec3(.31,.23,.13) * edge;
      col = mix(col, shade, cover * .96);
      col += .035 * smoothstep(.38,.68,noise(uv * vec2(.41,2.7)+11.));
    }
    gl_FragColor = vec4(mix(col,vec3(.78,.824,.86),mountainCloud()*.935),1.);
  }
  `,
  )
  const dome = new Geometry()
  dome.oval([0, 0, 0], [5400, 5400, 5400], 0xffffff, 24)
  dome.mesh("sky", sky).alwaysSelectAsActiveMesh = true

  const mist = shader(
    scene,
    "sea mist",
    landscapeVertex,
    common +
      surface +
      `
    void main() {
      vec3 n = normalize(cross(dFdx(vPosition),dFdy(vPosition)));
      if(n.y < 0.) n = -n;
      vec3 col = vColor.rgb + vec3(.21,.23,.14) * max(0., dot(n, sun)) + .045 * vColor.a;
      float fog = 1. - exp(-.00083 * length(cameraPosition-vPosition));
      fog = mix(fog, 0.88, 0.5 * exp(-max(0.,vPosition.y) * .33));
      gl_FragColor = vec4(mix(col, haze, fog), 1.);
    }
  `,
  )
  const random = randomSequence(1578)
  for (let k = 0; k < 14; k++) {
    const island = new Geometry()
    const angle = (k * TAU) / 14 + (random() - 0.6) * 0.28
    // Keep backdrop silhouettes seaward of both eastern headlands.
    const range =
      (k % 2 ? 2240 + random() * 350 : 1690 + random() * 180) + (angle > -0.18 && angle < 1.97 ? 1180 : 0)
    const width = range * (0.082 + random() * 0.135)
    const rise = range * (0.053 + random() * 0.061)
    const count = 34
    for (let j = 0; j <= count; j++) {
      for (let i = 0; i <= count; i++) {
        const u = (i * 2) / count - 1,
          v = (j * 2) / count - 1
        const ridge = 0.65 + 0.22 * Math.sin(u * 8 + k) + 0.14 * Math.sin(u * 19 + k - v * 3)
        const shape = 1 - u * u - v * v + 0.1 * Math.sin(u * 7.5 + v * 6 + k)
        const y = rise * (ridge * Math.max(0, shape) ** 1.4 - 0.05 + random() * 0.047)
        const x = u * width,
          z = range + v * width * 0.55
        const t = Math.min(1, y / rise)
        const index = island.point(
          x * Math.cos(angle) + z * Math.sin(angle),
          y,
          z * Math.cos(angle) - x * Math.sin(angle),
          t > 0.6 ? 0x547795 : 0x236474,
          0,
          1,
          0,
          random(),
        )
        if (i && j) island.quad(index, index - 1, index - count - 2, index - count - 1)
      }
    }
    island.mesh("outer island", mist).freezeWorldMatrix()
  }
  return sky
}
