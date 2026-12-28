import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { baguioLots, baguioMarkings, baguioParks, paintPlots } from "./plots.js"
import {
  highway,
  kisad,
  oval,
  rotunda,
  routes,
  session,
  station,
  type Route,
} from "../../../../../shared/baguio/roads.js"
import type { Site } from "../../../../../shared/streets.js"

type Brush = CanvasRenderingContext2D
const bound = { x: 192, z: -1152, w: 1728, d: 1920 }

function stroke(c: Brush, points: Site[], width: number, color: string) {
  c.beginPath()
  c.moveTo(points[0].x, points[0].z)
  for (const p of points.slice(1)) c.lineTo(p.x, p.z)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
function line(c: Brush, x: number, z: number, u: number, v: number, w: number, tint: string) {
  stroke(
    c,
    [
      { x, z },
      { x: u, z: v },
    ],
    w,
    tint,
  )
}
function ovalFill(c: Brush, x: number, z: number, w: number, d: number, tint: string) {
  c.beginPath()
  c.ellipse(x, z, w, d, 0, 0, 2 * Math.PI)
  c.fillStyle = tint
  c.fill()
}

const drive = routes.filter((r) => r.walk > 0)
const sidewalk = routes.filter((r) => !r.walk)
export function paintRoads(c: Brush, map: boolean) {
  c.lineCap = "round"
  c.lineJoin = "round"
  paintPlots(c, baguioLots, map)
  for (const r of sidewalk) stroke(c, r.points, r.width + 1.3, map ? "#946d45" : "#947650")
  for (const r of sidewalk)
    stroke(
      c,
      r.points,
      r.width,
      r.style === "garden" ? "#dcbe85" : r.style === "steps" ? "#c39677" : "#e7d6b8",
    )
  for (const r of drive) stroke(c, r.points, r.width + 2 * r.walk + 1.4, map ? "#6c5345" : "#827d75")
  for (const r of drive) stroke(c, r.points, r.width + 2 * r.walk, r === session ? "#d59c79" : "#cfbfa5")
  for (const r of drive) stroke(c, r.points, r.width + 0.9, "#e9dbba")
  for (const r of drive)
    stroke(
      c,
      r.points,
      r.width,
      map
        ? r === highway
          ? "#525c60"
          : "#787673"
        : r === session
          ? "#656366"
          : r.style === "lane"
            ? "#898784"
            : "#545961",
    )
  paintPlots(c, baguioParks, map)
  for (const x of [685, 790, 897, 957, 1104]) line(c, x, -279, x + 5, -279, 1.5, "#eed783")
  if (map) return
  c.lineCap = "butt"
  const mid = "#f8db7f",
    white = "#fff3d3"
  const offset = (r: Route, side: number) => {
    const pts = r.points
    return pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)]
      const k = side / Math.hypot(b.x - a.x, b.z - a.z)
      return { x: p.x + (b.z - a.z) * k, z: p.z - (b.x - a.x) * k }
    })
  }
  for (const r of drive) {
    if (r === rotunda) continue
    const dual = r === highway || r === session
    if (dual) {
      for (const side of [-1, 1]) stroke(c, offset(r, side * 0.38), 0.36, mid)
      c.setLineDash([5, 7])
      for (const side of [-1, 1]) stroke(c, offset(r, side * r.width * 0.235), 0.42, white)
      c.setLineDash([])
      for (const side of [-1, 1]) {
        stroke(c, offset(r, side * (r.width / 2 - 0.51)), 0.37, white)
        stroke(c, offset(r, side * (r.width / 2 + 1.2)), 0.37, mid)
      }
    } else {
      c.setLineDash(r.style === "lane" ? [2, 6] : [4, 5])
      stroke(c, r.points, 0.44, r === kisad ? mid : white)
      c.setLineDash([])
    }
  }
  paintHighlandMarks(c)
}

export function paintHighlandMarks(c: Brush) {
  const white = "#fff3d3"
  stroke(c, oval(1220, -350, 26, 26), 0.36, white)
  paintPlots(c, baguioMarkings, false)
  function arrow(x: number, z: number, angle: number) {
    c.save()
    c.translate(x, z)
    c.rotate(angle)
    c.fillStyle = white
    c.beginPath()
    c.moveTo(4, 0)
    for (const [u, v] of [
      [0.67, 1.52],
      [1.57, 0.42],
      [-4, 0.42],
      [-4, -0.42],
      [1.57, -0.42],
      [0.67, -1.52],
    ])
      c.lineTo(u, v)
    c.fill()
    c.restore()
  }
  for (const distance of [53, 181, 271, 419, 547, 711, 891, 1081, 1241, 1351, 1461, 1532]) {
    for (const side of [-1, 1]) {
      const p = station(distance, side * 2.26)
      arrow(p.x, p.z, p.angle + (side === 1 ? 0 : Math.PI))
    }
  }
  for (const z of [-242, -109, 53, 132, 199])
    for (const side of [-1, 1]) arrow(1220 + side * 2.1, z, (side * Math.PI) / 2)
  // Hand-painted chalk medallions on the pedestrian stretch, each with a different flower.
  for (const [i, z] of [27, -19, -84, -127].entries()) {
    c.save()
    c.translate(1220, z)
    const petals = 6 + i
    for (let j = 0; j < petals; j++) {
      c.rotate((2 * Math.PI) / petals)
      stroke(c, oval(0, 2.45, 1, 1.86, 24), 0.45, ["#f7cf68", "#df99ae", "#9bd3c8", "#d1baec"][i])
    }
    stroke(c, oval(0, 0, 5.3, 5.3), 0.46, "#f2d8b4")
    ovalFill(c, 0, 0, 0.84, 0.84, "#ffe497")
    c.restore()
  }
  for (let i = 0; i <= 5; i++) stroke(c, oval(802, -246, 51 + i * 1.8, 15 + i * 1.6), 0.3, "#f4dbae")
  for (const r of [9, 19, 26]) stroke(c, oval(972, -203, r, r * 0.56), 0.45, white)
  line(c, 972, -219, 972, -187, 0.48, white)
  for (const x of [1052, 1070, 1093, 1111]) line(c, x, -414, x + 4, -394, 0.65, white)
}
export function paving(scene: Scene) {
  const canvas = document.createElement("canvas")
  canvas.width = bound.w * 2
  canvas.height = bound.d * 2
  const c = canvas.getContext("2d", { willReadFrequently: true })!
  c.scale(2, 2)
  c.translate(-bound.x, -bound.z)
  paintRoads(c, false)
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height).data
  const texture = RawTexture.CreateRGBATexture(
    new Uint8Array(pixels.buffer),
    canvas.width,
    canvas.height,
    scene,
    true,
    false,
  )
  texture.anisotropicFilteringLevel = 8
  return texture
}
export const streetShader = `
uniform sampler2D cityMap;
vec3 highland(vec3 col,vec2 p,float grain,float patches){
  vec2 uv=(p-vec2(${bound.x}.,${bound.z}.))/vec2(${bound.w}.,${bound.d}.);
  if(any(lessThan(uv,vec2(.0)))||any(greaterThan(uv,vec2(1.))))return col;
  vec4 map=texture2D(cityMap,uv,-1.45);
  vec3 stone=map.rgb;
  float turf=smoothstep(.04,.1,stone.g-max(stone.r,stone.b));
  float pave=smoothstep(.48,.62,stone.r)*(1.-smoothstep(.86,.97,stone.r))*(1.-turf);
  vec2 slab=p*vec2(.57,.86);
  slab.x+=.5*mod(floor(slab.y),2.);
  vec2 seam=abs(fract(slab)-.5);
  float close=1.-smoothstep(17.,66.,distance(cameraPosition,vPosition));
  float grainTint=.91+grain*.185+.12*patches;
  stone*=grainTint + close*pave*((hash(floor(slab))-.5)*.12-.16*smoothstep(.451,.5,max(seam.x,seam.y)));
  return mix(col,mix(stone,col,.18*turf),smoothstep(.08,.94,map.a));
}
`
