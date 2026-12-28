import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { trails } from "../../../../../shared/geography.js"
import { crops, isRice, paddies } from "../../../../../shared/province/crops.js"
import { viewpoints, waitingSheds } from "../../../../../shared/province/laybys.js"
import { highways, spans } from "../../../../../shared/province/roads.js"
import { paddyDatum, terraceRise } from "../../../../../shared/province/terraces.js"
import { homesteads } from "../../../../../shared/province/villages.js"
import type { Site } from "../../../../../shared/streets.js"

type Brush = CanvasRenderingContext2D
// The survey uses 25 cm and 190 cm steps. Encoding just the remainder
// in 5 cm units fits all of them in 38 alpha values of the existing map.
const waterCode = 178
const unitsPerMetre = 20
export function line(c: Brush, path: Site[], width: number, tint: string, offset = 0) {
  c.beginPath()
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(path.length - 1, i + 1)]
    const shift = offset / Math.hypot(b.x - a.x, b.z - a.z)
    const x = path[i].x + (b.z - a.z) * shift,
      z = path[i].z - (b.x - a.x) * shift
    if (i) c.lineTo(x, z)
    else c.moveTo(x, z)
  }
  c.strokeStyle = tint
  c.lineWidth = width
  c.stroke()
}

export function paintFields(c: Brush, map = false) {
  c.save()
  c.lineJoin = "round"
  for (const field of paddies.toReversed()) {
    const { loop, x, z, cos, sin, crop } = field
    c.beginPath()
    for (let i = 0; i < loop.length; i++) {
      const p = loop[i]
      if (i) c.lineTo(p.x, p.z)
      else c.moveTo(p.x, p.z)
    }
    c.closePath()
    const flooded = isRice(crop)
    // Draw bank, furrow and canopy colours without changing the datum.
    c.save()
    c.fillStyle = field.fallow ? "#739687" : crops[crop].soil
    if (flooded && !map) {
      c.clip()
      // Keep the alpha code intact where two surveys overlap.
      const r = field.radius + 1
      c.clearRect(x - r, z - r, 2 * r, 2 * r)
      const phase = paddyDatum(field) % terraceRise
      c.globalAlpha = (waterCode + Math.round(phase * unitsPerMetre)) / 255
    }
    c.fill()
    if (flooded && !map) {
      c.globalAlpha = 1
      c.globalCompositeOperation = "source-atop"
      // The channel stays visible around the gates from the overlook.
      c.lineWidth = 7.68
      c.strokeStyle = "#547e70"
      c.stroke()
    }
    // The dyke is a little higher than the surrounding planting. The
    // inner margin is a damp water furrow, the outer a dry footpath.
    c.lineWidth = map ? 2.2 : flooded ? 5.1 : 3.3
    c.strokeStyle = map ? "#505f37" : flooded ? "#61733d" : "#4d683f"
    c.stroke()
    c.lineWidth = map ? 0.85 : 1.48
    c.strokeStyle = crop === "taro" ? "#84924b" : flooded ? "#94834c" : "#b6a561"
    c.stroke()
    if (field.fallow) {
      c.restore()
      continue
    }
    if (!flooded || map) c.clip()
    c.translate(x, z)
    c.rotate(Math.atan2(sin, cos))
    c.beginPath()
    const spacing = crops[crop].spacing * (map ? 6 : 2)
    for (let j = -Math.floor(80 / spacing); j * spacing < 80; j++) {
      c.moveTo(j * spacing, -82)
      c.lineTo(j * spacing, 82)
    }
    c.strokeStyle = map ? "#36491845" : flooded ? "#29433519" : "#2c41175a"
    c.lineWidth = map ? 0.92 : 0.48
    c.stroke()
    c.restore()
  }
  // Existing footpaths cross the fields. On the map they are drawn above
  // the crop layer, on the ground they live in a separate lighting atlas.
  if (!map) {
    c.globalCompositeOperation = "destination-out"
    for (const path of trails) if (path.some((p) => p.x < 0)) line(c, path, 6, "black")
  }
  c.restore()
}

export function paintProvince(c: Brush, map = false) {
  c.save()
  c.lineCap = c.lineJoin = "round"
  for (const h of homesteads) {
    line(c, h.path, map ? 3.3 : 2.8, "#bda079")
    c.save()
    c.translate(h.x, h.z)
    c.rotate(h.angle)
    if (map) {
      c.fillStyle = "#563e35"
      c.fillRect(-h.width / 2 + 1, -h.depth / 2 + 2, h.width, h.depth - 3)
      c.fillStyle = h.kind === "kubo" ? "#d8b76e" : h.kind === "tindahan" ? "#d37655" : "#a5bbba"
      c.fillRect(-h.width / 2, -h.depth / 2 + 3, h.width, h.depth - 3)
      c.fillStyle = "#5b38373f"
      c.fillRect(-h.width / 2, 1, h.width, h.depth * 0.42)
    } else {
      c.fillStyle = "#b9a07a"
      c.fillRect(-h.width / 2, -h.depth / 2, h.width, h.depth)
      c.fillStyle = "#91934f"
      c.fillRect(-h.width / 2, -h.depth / 2, 1.34, h.depth)
      c.fillRect(h.width / 2 - 1.34, -h.depth / 2, 1.34, h.depth)
      c.fillStyle = "#695644"
      c.fillRect(-h.width / 2 + 2, -h.depth / 2 + 4, h.width - 4, h.depth - 5)
    }
    c.restore()
  }
  for (const h of highways) {
    line(c, h.points, h.width + 2 * h.walk + 0.92, map ? "#65563c" : "#987d54")
    line(c, h.points, h.width + 2 * h.walk - 0.14, map ? "#e2d099" : "#b5a482")
  }
  for (const h of highways)
    line(c, h.points, h.width, h.width >= 11 ? "#454c50" : map ? "#656660" : farmPaving(h.width))
  c.lineCap = "butt"
  for (const h of highways) {
    const main = h.width >= 11
    if (!map && h.width > 8.6) {
      for (const sign of [-1, 1]) {
        line(c, h.points, 0.31, "#edebd8", sign * (h.width / 2 - 0.53))
        for (const r of [-0.9, 0.9]) line(c, h.points, 0.66, "#25282c40", sign * (h.width * 0.25 + r))
      }
    }
    if (main || h.width > 8.6) {
      if (!main || map) c.setLineDash([5.1, 5.8])
      if (main && !map) {
        line(c, h.points, 0.23, "#f1bd52", -0.26)
        line(c, h.points, 0.23, "#edcb6c", 0.26)
      } else line(c, h.points, map ? 1.02 : 0.31, main ? "#f6d590" : "#ecd991")
      c.setLineDash([])
    }
  }
  if (!map) {
    clearSpans(c)
  } else {
    for (const s of [...spans, ...viewpoints, ...waitingSheds]) {
      c.save()
      c.translate(s.x, s.z)
      c.rotate(s.angle)
      c.fillStyle = "#e5c788"
      c.fillRect(-s.width / 2, -s.depth / 2, s.width, s.depth)
      c.fillStyle = s.width > 40 ? "#545d61" : "#8e5943"
      c.fillRect(-s.width / 2, -s.depth / 2 + 1.75, s.width, s.depth - 3.5)
      c.restore()
    }
  }
  c.restore()
}

export function farmPaving(width: number) {
  return width <= 8.6 ? "#aca89c" : width >= 11 ? "#454c50" : "#535755"
}

// The bridge model carries the roadway. Keep the riverbed and banks
// underneath free of asphalt, even when seen from a shallow angle.
export function clearSpans(c: Brush) {
  for (const s of spans) {
    c.save()
    c.translate(s.x, s.z)
    c.rotate(s.angle)
    c.clearRect(-s.width / 2 + 0.34, -s.depth / 2 - 1, s.width - 0.68, s.depth + 2)
    c.restore()
  }
}

// One texture carries parcel colour and road paint. Shape detail is
// independent of the terrain tessellation and kept in local metres.
export function provinceTexture(scene: Scene, software = false) {
  const canvas = document.createElement("canvas")
  const scale = software ? 0.8 : 1.6
  canvas.width = 1920 * scale
  canvas.height = 1760 * scale
  const c = canvas.getContext("2d", { willReadFrequently: true })!
  c.scale(scale, scale)
  c.translate(1792, 960)
  paintFields(c)
  paintProvince(c)
  const data = c.getImageData(0, 0, canvas.width, canvas.height)
  const tex = RawTexture.CreateRGBATexture(
    new Uint8Array(data.data.buffer),
    canvas.width,
    canvas.height,
    scene,
    true,
    false,
  )
  tex.anisotropicFilteringLevel = 8
  return tex
}
export const provinceShader = `
uniform sampler2D farmMap;
vec3 riceBed(vec2 p,vec4 mark,float grain,float patches,vec4 fleck){
  vec3 eye = cameraPosition-vPosition;
  float d = length(eye);
  float fine = 1.-smoothstep(48.,114.,d);
  float canopy = smoothstep(16.,37.,d);
  // Flat plots have a local datum. Every stair in a stepped plot shares
  // the same remainder. Coarse terrain interpolates over several stairs,
  // so in the distance the surveyed bank and channel colours take over.
  float datum = (255.*mark.a-${waterCode}.)/${unitsPerMetre}.;
  float height = mod(vPosition.y-datum+.56,${terraceRise})-.56;
  float slope = 1.-normalize(vNormal).y;
  float water = smoothstep(.383,.44,mark.b);
  float planted = (1.-water)*smoothstep(.59,.66,max(mark.r,mark.g));
  float rim = 1.-water-planted;
  float rise = smoothstep(.012,.15,height+.037*grain+.047*fleck.a);
  float face = smoothstep(.04,.213,slope+.017*grain);
  float bank = max(rim,max(fine*rise,(.54+.46*fine)*face));
  float furrow = max(fine*smoothstep(.155,.238,-height),water*(1.-smoothstep(.35,.45,mark.r)));

  // Damp loam breaks through moss on the risers. Use the same grain in
  // the water and at the foot of the bank for an irregular wet margin.
  float clods = noise(vec2(dot(p,vec2(1.4,.76)),p.y*3.6)+.39*patches);
  float soil = clamp(.67*patches+.21*grain+.29*(clods-.5)+.16*fleck.a,0.,1.);
  vec3 silt = mix(vec3(.232,.159,.107),vec3(.515,.381,.252),soil);
  vec3 moss = mix(vec3(.253,.322,.103),vec3(.489,.636,.224),soil);
  float path = rim*smoothstep(-.06,.06,mark.r-mark.g);
  vec3 bund = mix(silt*1.13,moss,smoothstep(.10,.68,soil+.13*fleck.b));
  float damp = 1.-smoothstep(.03,.32,abs(height+.073+.11*(clods-.5)));
  bund *= 1.-.155*fine*damp;
  bund = mix(bund,mark.rgb*(.86+.26*soil),path);
  vec3 bed = silt;
  if (canopy>.001) {
    // The blades recede before the water mesh fades. Keep patches of
    // exposed sky between the shoots and an open pool in fallow plots.
    float grazing = 1.-clamp(eye.y/max(d,.01),0.,1.);
    vec3 sky = mix(vec3(.307,.437,.386),vec3(.502,.639,.625),grazing*grazing);
    vec3 pool = mix(silt,sky,.49+.27*grazing+.19*furrow);
    pool += .105*(clods-.5)+.045*grain+.067*fine*step(.816,clods+.17*fleck.a);
    vec2 roots = vec2(p.x-.39*p.y,p.y+.39*p.x)+.36*vec2(clods,patches);
    float bunch = fine*(.52*(hash(floor(roots*vec2(6.3,8.8)))-.5)+.54*(clods-.5)+.17*fleck.a);
    float ripe = smoothstep(-.12,.06,mark.r-mark.g);
    float stubble = smoothstep(.302,.367,mark.b);
    float cover = .56+.25*ripe-.51*stubble+.41*bunch+.26*(soil-.5);
    vec3 tips = mark.rgb*(.9+.22*soil+.21*bunch+.085*fleck.a);
    tips += vec3(.091,.067,.016)*step(.285,bunch)*ripe;
    bed = mix(silt,mix(pool,tips,planted*(1.-furrow)*clamp(cover,.09,.97)),canopy);
  }
  return mix(bed,bund,bank);
}
vec3 province(vec3 base,vec2 p,float grain,float patches,vec4 fleck,float close){
  if (p.x>116. || p.x< -1776. || p.y>789. || p.y< -924.)return base;
  vec2 uv=(p+vec2(1792.,960.))/vec2(1920.,1760.);
  vec4 mark=texture2D(farmMap,uv,-.85);
  if (mark.a<.015)return base;
  float rice = smoothstep(.649,.694,mark.a)*(1.-smoothstep(.85,.915,mark.a));
  vec3 bed = mark.rgb;
  if (rice>0.) {
    bed = riceBed(p,mark,grain,patches,fleck);
    if (rice>=1.) return bed;
  }
  float asphalt=smoothstep(-.038,.005,mark.b-mark.g)*(1.-smoothstep(.41,.49,mark.g));
  float dust = smoothstep(.12,.22,mark.r-mark.b);
  float roadGrain=.97+.19*grain+.054*fleck.g;
  float seams=smoothstep(.475,.491,abs(fract(.29*p.x+.13*p.y)-.5));
  float fracture=1.-smoothstep(.006,.052,abs(noise(p*1.4+.39*patches)-.36));
  float stones=step(.26,fleck.a)*step(.21,fleck.g);
  float scar=seams*(.08+.11*dust)+.13*fracture-.16*stones;
  float chipped = roadGrain - scar * close;
  float cropLight = .865 + .19*patches + .17*grain + .09*fleck.r;
  vec3 tint=mark.rgb*mix(cropLight,chipped,asphalt);
  return mix(base,mix(tint,bed,rice),max(rice,smoothstep(.16,.91,mark.a)));
}
`
