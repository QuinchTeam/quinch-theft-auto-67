import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture.js"
import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js"
import { Vector2 } from "@babylonjs/core/Maths/math.vector.js"
import type { Scene } from "@babylonjs/core/scene.js"
import {
  highway,
  kisad,
  rotunda,
  routes,
  scenicRoutes,
  session,
  type Route,
} from "../../../../../shared/baguio/roads.js"
import { avenuesNS, boulevards, campDrive, highStreet, skyline } from "../../../../../shared/bgc/roads.js"
import { villageLanes } from "../../../../../shared/curbs.js"
import { manilaRoads } from "../../../../../shared/metro/roads.js"
import { highways } from "../../../../../shared/province/roads.js"
import { hasPavedBed } from "../../../../../shared/streets.js"
import { paintHighlandMarks } from "./baguio.js"
import { baguioMarkings } from "./plots.js"
import { clearSpans, farmPaving, line } from "./province.js"

type Brush = CanvasRenderingContext2D
const radius = 96
const span = radius * 2
// Encode the two kinds of traffic paint separately from the grey pavement.
// The blue excess is a coverage mask, the red excess selects yellow paint.
const chalk = "#1010ff"
const ochre = "#ff10ff"

// The district atlases cover kilometres. Repaint only the ground within
// walking distance at 8–11 samples per metre, using the original surveys.
// Whole paths keep dash spacing and bends stable as the window advances.
type Finish = { rural?: boolean; concrete?: boolean; markings?: boolean }
function strip(route: Route, tint: string, finish?: Finish) {
  const x = route.points.map((p) => p.x)
  const z = route.points.map((p) => p.z)
  const reach = radius + route.width / 2 + route.walk + 1
  return {
    route, tint, ...finish,
    left: Math.min(...x) - reach, right: Math.max(...x) + reach,
    bottom: Math.min(...z) - reach, top: Math.max(...z) + reach,
  }
}
const streets = [
  ...highways.map((r) => strip(r, farmPaving(r.width), { rural: true, concrete: r.width <= 8.6, markings: true })),
  ...routes.filter((r) => r.walk).map((r) => {
    const concrete = r.style === "lane"
    const tint = concrete ? "#96948a" : r === session ? "#656366" : "#505760"
    return strip(r, tint, { rural: scenicRoutes.some((road) => road === r), concrete, markings: true })
  }),
  ...boulevards.filter((r) => r.walk).map((r) =>
    strip(r, "#454f58", { rural: r === campDrive, markings: skyline.roads.some((road) => road === r) })),
  ...manilaRoads.map((r) => strip(r, r.width >= 9 ? "#393d46" : "#515158")),
  ...villageLanes.filter(hasPavedBed).map((l) =>
    l.type === "lane" ? strip(l.route, "#a29d90", { concrete: true }) : strip(l.route, "#656768")),
].sort((a, b) => a.route.width - b.route.width)

// Leave a clear approach at zebra crossings and at the shared ends of
// provincial roads. Adjacent pieces of the same highway keep their lines.
const junctions = new Map<string, { x: number; z: number; reach: number }>()
for (const r of highways) {
  for (const { x, z } of [r.points[0], r.points.at(-1)!]) {
    const branch = highways.some((s) =>
      s.name !== r.name && [s.points[0], s.points.at(-1)!].some((p) => p.x === x && p.z === z),
    )
    if (!branch) continue
    const id = x + "," + z
    junctions.set(id, { x, z, reach: Math.max(r.width * 0.74, junctions.get(id)?.reach ?? 0) })
  }
}
function stripeArea(x: number, z: number) {
  const clip = new Path2D()
  clip.rect(x - radius, z - radius, span, span)
  for (const p of junctions.values()) {
    if (Math.abs(x - p.x) > radius + p.reach || Math.abs(z - p.z) > radius + p.reach) continue
    clip.moveTo(p.x + p.reach, p.z)
    clip.arc(p.x, p.z, p.reach, 0, 2 * Math.PI)
  }
  for (const p of baguioMarkings) {
    if (!p.crosswalk || Math.abs(x - p.x) > radius + 10 || Math.abs(z - p.z) > radius + 10) continue
    const w = p.sin ? p.depth + 3 : p.width
    const d = p.sin ? p.width : p.depth + 3
    clip.rect(p.x - w / 2, p.z - d / 2, w, d)
  }
  return clip
}

// Cast slabs follow the road centre even in a hairpin. Keep the station
// across survey chords, with fine dark saw cuts and a sunlit lip.
function joints(c: Brush, r: Route) {
  let at = 0
  const half = r.width / 2 - 0.05
  c.beginPath()
  for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1], b = r.points[i]
    const d = Math.hypot(b.x - a.x, b.z - a.z)
    const u = (b.x - a.x) / d, v = (b.z - a.z) / d
    for (; at < d; at += 4.6) {
      const x = a.x + u * at, z = a.z + v * at
      c.moveTo(x - v * half, z + u * half)
      c.lineTo(x + v * half, z - u * half)
    }
    at -= d
  }
  c.strokeStyle = "#fff6e044"
  c.lineWidth = 0.17
  c.stroke()
  c.strokeStyle = "#373834ba"
  c.lineWidth = 0.073
  c.stroke()
  if (r.width >= 5.2) line(c, r.points, 0.06, "#29282882")
}

function paint(c: Brush, r: Route) {
  const dual = r === highway || r === session || r.style === "highway"
  if (r === rotunda || r.width < 7.5) return
  if (dual || r.width >= 8.7) {
    for (const s of [-1, 1]) line(c, r.points, 0.17, chalk, s * (r.width / 2 - 0.39))
  }
  if (dual) {
    for (const s of [-1, 1]) line(c, r.points, 0.17, ochre, s * 0.22)
    c.setLineDash([4.2, 6.6])
    for (const s of [-1, 1]) line(c, r.points, 0.17, chalk, s * r.width * 0.235)
  } else {
    c.setLineDash([3.9, 5.25])
    line(c, r.points, 0.18, r === kisad || r.width >= 9 ? ochre : chalk)
  }
  c.setLineDash([])
}

function draw(c: Brush, x: number, z: number) {
  const nearby = streets.filter((s) => x > s.left && x < s.right && z > s.bottom && z < s.top)
  const scale = c.canvas.width / span
  c.clearRect(0, 0, c.canvas.width, c.canvas.height)
  if (!nearby.length) return
  c.save()
  c.setTransform(scale, 0, 0, scale, (radius - x) * scale, (radius - z) * scale)
  c.lineCap = c.lineJoin = "round"
  const clip = stripeArea(x, z)
  for (const { route: r, rural } of nearby) {
    if (rural) {
      line(c, r.points, r.width + 2 * r.walk + 0.84, "#907449")
      line(c, r.points, r.width + 2 * r.walk - 0.07, "#b8a27b")
      line(c, r.points, r.width + 0.83, "#8c785d")
    }
    line(c, r.points, r.width + 0.34, "#373938")
  }
  for (const { route: r, tint, concrete, markings } of nearby) {
    line(c, r.points, r.width, tint)
    c.lineCap = "butt"
    for (const lane of r.width < 5.2 ? [0] : [-1, 1]) {
      for (const u of [-0.79, 0.79])
        line(c, r.points, 0.48, "#1d202416", lane * r.width * 0.25 + u)
    }
    for (const side of [-1, 1]) line(c, r.points, 0.13, "#1b1c1e64", side * (r.width / 2 - 0.07))
    if (concrete) joints(c, r)
    else if (markings) {
      c.save()
      c.clip(clip, "evenodd")
      paint(c, r)
      c.restore()
    }
    c.lineCap = "round"
  }
  if (x > 430 && x < 1750 && z < 344 && z > -530) paintHighlandMarks(c)
  if (Math.abs(z - highStreet) < radius + 8) {
    c.fillStyle = "#bfab96"
    for (const r of avenuesNS.slice(2))
      c.fillRect(r.points[0].x - r.width / 2 - 0.5, highStreet - 8, r.width + 1, 16)
  }
  clearSpans(c)
  c.restore()
}

export function bindRoadDetail(scene: Scene, land: ShaderMaterial, software: boolean) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = software ? 1536 : 2048
  const texture = new DynamicTexture("road markings", canvas, scene, true)
  const c = canvas.getContext("2d")!
  texture.anisotropicFilteringLevel = 8
  const centre = new Vector2(Infinity, Infinity)
  land.setTexture("roadPaint", texture)
  land.setVector2("roadCentre", centre)
  const observer = scene.onBeforeRenderObservable.add(() => {
    const eye = scene.activeCamera?.position
    if (!eye || Math.max(Math.abs(eye.x - centre.x), Math.abs(eye.z - centre.y)) < 22) return
    // Snap by a whole number of texels and allow room for camera bob.
    centre.set(Math.round(eye.x / 36) * 36, Math.round(eye.z / 36) * 36)
    draw(c, centre.x, centre.y)
    texture.update(false)
  })
  land.onDisposeObservable.add(() => {
    observer.remove()
    texture.dispose()
  })
}

export const roadShader = `
uniform sampler2D roadPaint;
uniform vec2 roadCentre;
vec4 roadFinish(vec2 p,float grain,float patches,vec4 fleck){
  float away=distance(cameraPosition,vPosition);
  float fade=1.-smoothstep(51.,72.,away);
  if (fade<=0. || vPosition.y<.4 || (p.x<0. && p.y>1030. && vPosition.y<7.8)) return vec4(0.);
  vec2 uv=(vPosition.xz-roadCentre)/${span}.+.5;
  vec4 mark=texture2D(roadPaint,uv,-.72);
  if (mark.a<.01) return vec4(0.);
  // Recover the vector edge from the filtered stripe, then soften by a
  // screen pixel at distance. No clamped colour leaks into unpainted lanes.
  float mask=clamp((mark.b-mark.g-.028)*1.1,0.,1.);
  if (mask>.005 && mark.g<.5) {
    float yellow=step(mask*.45,mark.r-mark.g);
    vec3 tag=vec3(.063+.937*yellow,.063,1.);
    vec3 substrate=clamp((mark.rgb-mask*tag)/max(.07,1.-mask),.15,.48);
    vec3 paint=mix(vec3(.985,.969,.869),vec3(1.,.724,.225),yellow);
    float aa=smoothstep(6.,38.,away);
    mark.rgb=mix(substrate,paint,smoothstep(.39-.28*aa,.58+.11*aa,mask));
  }
  float gravel=smoothstep(.065,.13,mark.g-mark.b)*(1.-smoothstep(.76,.85,mark.r));
  float aggregate=step(.31,fleck.r)*step(.12,fleck.b)-step(.34,fleck.g)*step(.18,fleck.a);
  float cut=abs(noise(p*1.34+.42*noise(p*3.26))-.36);
  float crack=(1.-smoothstep(.009,.036,cut))*(1.-smoothstep(.46,.68,patches));
  float stripe=smoothstep(.82,.94,mark.r);
  float grit=.89+.14*patches+.219*grain+.135*aggregate-.24*crack;
  grit=mix(grit,.82+.25*patches+.28*grain+.17*aggregate,gravel);
  float flake=step(.39,fleck.g)*step(.14,fleck.r)*.24;
  vec3 top=mark.rgb*mix(grit,.99+.18*grain-flake,stripe);
  // Pull short directional pigment strokes into the worn asphalt, fading
  // them with the road detail before they collapse below a screen pixel.
  top=brushPaint(top,fleck,fade*.28*(1.-.72*stripe));
  return vec4(top,fade*smoothstep(.07,.91,mark.a));
}
`
