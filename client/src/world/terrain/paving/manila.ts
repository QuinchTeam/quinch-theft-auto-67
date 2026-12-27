import type { Scene } from "@babylonjs/core/scene.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import { manilaLots, manilaTrees } from "../../../../../shared/metro/blocks.js"
import { canalWidth, canalZ, culvert, floodway } from "../../../../../shared/metro/estero.js"
import {
  avenueX,
  manilaAvenues,
  manilaBounds,
  manilaRoads,
  manilaStreets,
  parcels,
  plazas,
  streetZ,
} from "../../../../../shared/metro/roads.js"
import { skyways } from "../../../../../shared/metro/skyways.js"
import { lineZ, stations } from "../../../../../shared/metro/transit.js"

type Brush = CanvasRenderingContext2D
type Mark = { x: number; z: number }
function line(c: Brush, points: Mark[], width: number, color: string, offset = 0) {
  c.beginPath()
  for (let i = 0; i < points.length; i++) {
    const p = points[i],
      a = points[Math.max(0, i - 1)],
      b = points[Math.min(points.length - 1, i + 1)]
    const s = offset / Math.hypot(b.x - a.x, b.z - a.z)
    const x = p.x - s * (b.z - a.z),
      z = p.z + s * (b.x - a.x)
    if (i === 0) c.moveTo(x, z)
    else c.lineTo(x, z)
  }
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}
function box(c: Brush, x: number, z: number, w: number, d: number, color: string) {
  c.fillStyle = color
  c.fillRect(x - w / 2, z - d / 2, w, d)
}

function paintCrossings(c: Brush) {
  for (const [i, x] of avenueX.entries())
    for (const [j, z] of streetZ.entries()) {
      const w = manilaAvenues[i].width,
        d = manilaStreets[j].width
      box(c, x, z, w + 0.38, d + 0.38, "#3c414c")
      for (const s of [-1, 1]) {
        if (manilaAvenues[i + s])
          for (let n = 1; n < d - 1; n += 1.12)
            box(c, x + s * (w * 0.5 + 2.15), z + n - d * 0.5, 3.65, 0.7, "#c5bba8")
        if (manilaStreets[j + s])
          for (let n = 1; n < w - 1; n += 1.12)
            box(c, x + n - w * 0.5, z + s * (d * 0.5 + 2.15), 0.7, 3.65, "#c5bba8")
      }
    }
}

function elevated(c: Brush) {
  const spine = [
    { x: -1491, z: lineZ },
    { x: -70, z: lineZ },
  ]
  line(c, spine, 6.2, "#2b2539")
  c.setLineDash([3.1, 3.5])
  line(c, spine, 2.85, "#fcacc7")
  c.setLineDash([])
  for (const s of stations) {
    box(c, s.x, lineZ, 47, 16, "#3c2c4b")
    box(c, s.x, lineZ, 42, 11, "#cc86aa")
    box(c, s.x, lineZ, 35, 3, "#fff1dc")
  }
  const paths = skyways
    .slice()
    .sort((a, b) => a.points[~~(a.points.length / 2)].y - b.points[~~(b.points.length / 2)].y)
  for (const r of paths) {
    const w = r.width * 0.8
    const ink = "#" + r.color.toString(16).padStart(6, "0")
    line(c, r.points, w + 2.7, "#3d354b")
    line(c, r.points, w, ink)
    line(c, r.points, w - 2.8, "#424353")
    c.setLineDash([4.3, 4.4])
    line(c, r.points, 1.06, "#ffe1a7")
    c.setLineDash([])
  }
}

export function paintManila(c: Brush, map = false) {
  c.save()
  const { west, east, north, south } = manilaBounds
  c.beginPath()
  c.roundRect(west, south, east - west, north - south, 23)
  c.clip()
  c.fillStyle = map ? "#85868b" : "#767079"
  c.fillRect(west, south, east - west, north - south)
  for (const p of parcels) {
    c.fillStyle = ["#6c6360", "#888078", "#7a787a", "#776f73", "#787375", "#81797c"][p.id % 6]
    c.fillRect(p.west, p.south, p.east - p.west, p.north - p.south)
  }
  for (const p of plazas) {
    box(c, p.x, p.z, p.width, p.depth, map ? "#ba9a86" : "#95887e")
    box(c, p.x, p.z, p.width - 6, p.depth - 6, p.name === "Dalisay Square" ? "#637976" : "#675963")
    for (let i = -3; i <= 3; i++) {
      box(c, p.x + p.width * i * 0.122, p.z, 1.1, p.depth - 5, "#988780")
      box(c, p.x, p.z + p.depth * i * 0.115, p.width - 6, 0.72, "#aa9682")
    }
    if (map) box(c, p.x, p.z, p.width * 0.6, p.depth * 0.52, "#96786f")
  }
  // Under the bridges the tidal shelf stays free of road paint in 3D.
  for (let x = west; x < east; x += 2) {
    const w = canalWidth(x)
    box(c, x + 1, canalZ, 2.15, w * 2 + 14, map ? "#485560" : "#535963")
    box(c, x + 1, canalZ, 2.15, w * 2 + 5, map ? "#abc6bd" : "#36424a")
    box(c, x + 1, canalZ, 2.15, w * 2, map ? "#246888" : "#36424a")
  }
  box(
    c,
    (culvert.east + culvert.west) * 0.5,
    canalZ,
    culvert.east - culvert.west,
    42,
    map ? "#655f68" : "#555863",
  )
  c.lineCap = "square"
  for (const r of manilaRoads) {
    line(c, r.points, r.width + r.walk * 2, "#948c85")
    line(c, r.points, r.width + 1.3, "#544c52")
  }
  for (const r of manilaRoads) {
    const main = r.style === "avenue" || r.width >= 9
    line(c, r.points, r.width, map ? (main ? "#3a414b" : "#545561") : main ? "#353945" : "#515158")
    if (!main || map) continue
    c.globalAlpha = 0.72
    for (const side of [-1, 1]) {
      line(c, r.points, 0.36, "#e6dfc8", side * (r.width * 0.5 - 0.29))
      line(c, r.points, 0.33, "#cf974b", side * 0.36)
      c.setLineDash([4, 5])
      for (let i = 1; i < Math.max(2, Math.floor(r.width / 7)); i++)
        line(c, r.points, 0.32, "#c5c4b9", side * 3.4 * i)
      c.setLineDash([])
    }
    c.globalAlpha = 1
  }
  if (!map) paintCrossings(c)
  else {
    for (const b of manilaLots) {
      c.save()
      c.translate(b.x, b.z)
      c.rotate(b.angle)
      const paint =
        b.use === "factory"
          ? "#a6775b"
          : b.landmark
            ? "#4f4264"
            : b.height > 39
              ? "#355475"
              : b.use === "house"
                ? "#7f6365"
                : "#656571"
      box(c, 0.86, -1.33, b.width + 1.4, b.depth + 1, "#3f4248")
      box(c, 0, 0, b.width, b.depth, b.landmark ? "#f5c089" : b.open ? "#d6b593" : "#999da5")
      box(c, 0, 0, b.width * 0.82, b.depth * 0.8, paint)
      if (b.open) box(c, 0, -0.41 * b.depth, Math.min(5, b.width * 0.4), 2.65, "#f2d49e")
      if (b.height > 39) box(c, 0, 0, b.width * 0.6, b.depth * 0.54, b.landmark ? "#e49566" : "#83a2ae")
      if (b.height > 95) box(c, 0, 0, b.width * 0.3, b.depth * 0.27, "#45576c")
      c.restore()
    }
    c.setLineDash([4, 6])
    c.lineCap = "round"
    line(
      c,
      [
        { x: culvert.west, z: canalZ },
        { x: culvert.east, z: canalZ },
      ],
      3.45,
      "#6cdee4",
    )
    line(
      c,
      [
        { x: floodway.west, z: canalZ },
        { x: floodway.west, z: floodway.z },
        { x: floodway.east, z: floodway.z },
        { x: floodway.east, z: canalZ },
      ],
      2.9,
      "#6cdee4",
    )
    c.setLineDash([])
    for (const t of manilaTrees) {
      c.fillStyle = "#3e745e"
      c.beginPath()
      c.arc(t.x, t.z, 4, 0, 2 * Math.PI)
      c.fill()
    }
    elevated(c)
  }
  c.restore()
}

export function manilaTexture(scene: Scene) {
  const canvas = document.createElement("canvas")
  canvas.width = 2400
  canvas.height = 1776
  const c = canvas.getContext("2d")!
  c.scale(1.5, 1.5)
  c.translate(1600, -684)
  paintManila(c)
  const image = c.getImageData(0, 0, canvas.width, canvas.height)
  const texture = RawTexture.CreateRGBATexture(
    new Uint8Array(image.data.buffer),
    canvas.width,
    canvas.height,
    scene,
    true,
    false,
  )
  texture.anisotropicFilteringLevel = 4
  return texture
}

export const manilaShader = `
uniform sampler2D manilaMap;
vec3 metropolis(vec3 color,vec2 p,float grain) {
  vec2 uv=(p-vec2(-1600.,684.))/vec2(1600.,1184.);
  if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return color;
  vec4 paving=texture2D(manilaMap,uv,-.86);
  if(paving.a<.012)return color;
  float near=1.-smoothstep(26.,104.,distance(cameraPosition,vPosition));
  float street=smoothstep(.5,6.7,vPosition.y);
  vec2 grid=p*vec2(.71,.96);
  float joint=smoothstep(.474,.496,max(abs(fract(grid.x)-.5),abs(fract(grid.y)-.5)));
  float slab=smoothstep(.35,.56,paving.r)*(1.-smoothstep(.68,.77,paving.r));
  float chip=noise(p*.23+vec2(.15,1.))*1.2+grain*.28;
  float crack=1.-smoothstep(.001,.024,abs(noise(p*1.45+noise(p*.25)*2.)-.53));
  float wet=1.-smoothstep(.36,.47,chip);
  vec3 glass=mix(vec3(.16,.48,.62),vec3(.67,.145,.326),noise(floor(p*.16)+13.));
  vec3 c=mix(vec3(.19,.24,.265),paving.rgb,street);
  c*=.9+grain*.37+.12*chip+.11*hash(floor(grid))*slab-(.24*joint*slab+.35*crack)*near;
  c=mix(c,c*.42+glass*.38,wet*near);
  c+=vec3(.16,.19,.25)*wet*.34*(1.-abs(normalize(cameraPosition-vPosition).y));
  return mix(color,c,paving.a);
}
`
