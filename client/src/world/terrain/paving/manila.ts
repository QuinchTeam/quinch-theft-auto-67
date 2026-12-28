import type { Scene } from "@babylonjs/core/scene.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import { baySites } from "../../../../../shared/metro/bay.js"
import { manilaLots, manilaTrees, type Lot } from "../../../../../shared/metro/blocks.js"
import { canalWidth, canalZ, culvert, floodway } from "../../../../../shared/metro/estero.js"
import { gardens, parcelBoundary, parkPath } from "../../../../../shared/metro/gardens.js"
import { stack, towerCorner } from "../../../../../shared/metro/interiors.js"
import { residence, stairWidth } from "../../../../../shared/metro/residences.js"
import {
  avenueX,
  manilaAvenues,
  manilaBounds,
  manilaRoads,
  manilaStreets,
  parcels,
  plazas,
  streetZ,
  surveyPoint,
} from "../../../../../shared/metro/roads.js"
import { skyways } from "../../../../../shared/metro/skyways.js"
import { surveyedPath } from "../../../../../shared/metro/survey.js"
import { lineZ, stations } from "../../../../../shared/metro/transit.js"

type Brush = CanvasRenderingContext2D
type Mark = { x: number; z: number }
const atlas = { x: -1792, z: 480, width: 1856, depth: 1536 }
function fill(c: Brush, points: Mark[], color: string) {
  c.beginPath()
  for (const p of points) c.lineTo(p.x, p.z)
  c.closePath()
  c.fillStyle = color
  c.fill()
}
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

// Draw the actual setbacks in plan. Split towers keep their central gap
// on the local map, and a mint notch marks the stair side of each condo.
function roofPlan(c: Brush, b: Lot) {
  if (b.use === "condo") {
    const { wings, front, end, well, amenity } = residence(b)
    for (const p of wings) box(c, p.x, p.z, p.width, p.depth, p.top === b.height ? "#b3bcb1" : "#698187")
    const shade = { court: "#46727f", trellis: "#588664", solar: "#3c5670", laundry: "#d9cbac" }
    box(c, amenity.x, amenity.back - amenity.depth / 2, amenity.width, amenity.depth, shade[amenity.kind])
    box(c, well, (front + end) / 2, stairWidth, end - front, "#74eed5")
    return
  }
  if (b.podium >= b.height) return
  const tiers = stack(b).sort((a, b) => a.end - b.end)
  for (const p of tiers) {
    c.save()
    c.translate(p.x, p.z)
    c.rotate(p.angle)
    c.beginPath()
    c.roundRect(-p.w / 2, -p.d / 2, p.w, p.d, towerCorner(b, p).radius)
    const top = p.end >= b.height - 0.01
    c.fillStyle = b.landmark ? (top ? "#ffd78e" : "#dc8656") : top ? "#adc6ce" : "#7293a3"
    c.fill()
    c.lineWidth = top ? 1.45 : 0.8
    c.strokeStyle = b.landmark ? "#633e42" : "#405870"
    c.stroke()
    c.restore()
  }
}

function paintCrossings(c: Brush) {
  for (const [i, u] of avenueX.entries())
    for (const [j, v] of streetZ.entries()) {
      // Work in the two street tangents. A skew junction has a longer
      // crossing than a right angle between the same two streets.
      const { x, z } = surveyPoint(u, v)
      const a = surveyPoint(u + 1, v),
        b = surveyPoint(u, v + 1)
      const h = Math.atan2(a.z - z, a.x - x),
        k = Math.atan2(b.z - z, b.x - x)
      const stretch = 1 / Math.sin(k - h)
      c.save()
      c.translate(x, z)
      c.transform(Math.cos(h), Math.sin(h), Math.cos(k), Math.sin(k), 0, 0)
      c.translate(-x, -z)
      const w = manilaAvenues[i].width * stretch,
        d = manilaStreets[j].width * stretch
      box(c, x, z, w + 0.38, d + 0.38, "#3c414c")
      for (const s of [-1, 1]) {
        if (manilaAvenues[i + s])
          for (let n = 1; n < d - 1; n += 1.12)
            box(c, x + s * (w * 0.5 + 2.15), z + n - d * 0.5, 3.65, 0.7, "#c5bba8")
        if (manilaStreets[j + s])
          for (let n = 1; n < w - 1; n += 1.12)
            box(c, x + n - w * 0.5, z + s * (d * 0.5 + 2.15), 0.7, 3.65, "#c5bba8")
      }
      c.restore()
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
  c.lineJoin = "round"
  const edge = surveyedPath([
    { x: west, z: south },
    { x: east, z: south },
    { x: east, z: north },
    { x: west, z: north },
    { x: west, z: south },
  ])
  fill(c, edge, map ? "#85868b" : "#817b78")
  line(c, edge, 2.3, "#968b7d")
  box(c, -1673, 1362, 54, 126, "#897d72")
  for (const p of parcels) {
    fill(c, parcelBoundary(p), ["#847c73", "#a0998c", "#8f8d88", "#897d79", "#8f8580", "#948a85"][p.id % 6])
  }
  for (const g of gardens) {
    fill(c, g.outline, map ? "#68a36e" : "#639555")
    line(c, g.outline, 1, "#aa9c87")
    for (const path of g.trails) {
      line(c, path, parkPath + 0.8, "#7c7664")
      line(c, path, parkPath, map ? "#e5cd96" : "#c4ad8d")
    }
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
  c.lineCap = "round"
  for (const r of manilaRoads) {
    line(c, r.points, r.width + r.walk * 2, "#a6a095")
    line(c, r.points, r.width + 1.3, "#5c595b")
  }
  for (const r of manilaRoads) {
    const main = r.style === "avenue" || r.width >= 9
    line(c, r.points, r.width, map ? (main ? "#3a414b" : "#545561") : main ? "#353945" : "#515158")
    if (!main || map) continue
    c.globalAlpha = 0.78
    for (const side of [-1, 1]) {
      // Discoloured gutters and paired wheel tracks follow each lane.
      line(c, r.points, 0.62, "#272c35", side * (r.width / 2 - 0.7))
      for (let track = 1.1; track < r.width / 2 - 1.2; track += 1.7)
        line(c, r.points, 0.64, "#30353e", side * track)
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
      roofPlan(c, b)
      if (b.open || b.use === "condo")
        box(c, 0, -0.5 * b.depth + 1, Math.min(5, b.width * 0.4), 2.65, "#f2d49e")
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
    for (const s of baySites) {
      c.save()
      c.translate(s.x, s.z)
      c.rotate(s.angle)
      if (s.kind === "walk" || s.kind === "landing" || s.kind === "quay" || s.kind === "market") {
        box(c, 0, 0, s.width, s.depth, "#a39c8b")
        box(c, 0, 0, s.width, s.depth - 2.8, s.kind === "quay" ? "#65686d" : "#d8bd86")
      } else if (
        s.kind === "freighter" ||
        s.kind === "ferry" ||
        s.kind === "sailboat" ||
        s.kind === "banca"
      ) {
        const w = s.width / 2,
          d = s.depth / 2
        fill(
          c,
          [
            { x: -w, z: -d },
            { x: w * 0.58, z: -d },
            { x: w, z: 0 },
            { x: w * 0.58, z: d },
            { x: -w, z: d },
          ],
          "#e5d9bd",
        )
        box(c, -w * 0.3, 0, w, d, "#506378")
      } else if (s.kind === "gantry") {
        box(c, 0, 0, 11, 11, "#d4582d")
        box(c, 0, 10, 4, 34, "#f4bd5d")
      } else if (s.kind === "cargo" || s.kind === "fishmonger") box(c, 0, 0, s.width, s.depth, "#d37c56")
      c.restore()
    }
    elevated(c)
  }
  c.restore()
}

export function manilaTexture(scene: Scene) {
  const canvas = document.createElement("canvas")
  canvas.width = atlas.width * 1.5
  canvas.height = atlas.depth * 1.5
  const c = canvas.getContext("2d", { willReadFrequently: true })!
  c.scale(1.5, 1.5)
  c.translate(-atlas.x, -atlas.z)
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
  vec2 uv=(p-vec2(${atlas.x}.,${atlas.z}.))/vec2(${atlas.width}.,${atlas.depth}.);
  if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return color;
  vec4 paving=texture2D(manilaMap,uv,-.86);
  if(paving.a<.012)return color;
  // Preserve the meadow's pixel clusters inside the planted islands.
  float lawn=smoothstep(.065,.175,paving.g-max(paving.r,paving.b));
  float near=1.-smoothstep(26.,104.,distance(cameraPosition,vPosition));
  float street=smoothstep(.5,6.7,vPosition.y);
  vec2 grid=p*vec2(.71,.96);
  float border=max(abs(fract(grid.x)-.5),abs(fract(grid.y)-.5));
  float joint=smoothstep(.474,.496,border);
  float slab=smoothstep(.35,.56,paving.r)*(1.-smoothstep(.68,.77,paving.r));
  float chip=noise(p*.23+vec2(.15,1.))*1.2+grain*.28;
  float crack=1.-smoothstep(.001,.025,abs(noise(p*1.45+noise(p*.25)*2.)-.53));
  crack*=smoothstep(.34,.78,chip);
  float wet=(1.-smoothstep(.36,.47,chip))*(1.-smoothstep(.47,.62,paving.r));
  vec3 glass=mix(vec3(.16,.33,.42),vec3(.42,.27,.30),noise(p*.23+13.));
  vec3 c=mix(vec3(.19,.24,.265),paving.rgb,street);
  float rim=smoothstep(.45,.47,border)*(1.-joint);
  float grit=step(.89,hash(floor(p*9.)))-.11;
  float paint=smoothstep(.62,.78,paving.r);
  c*=.9+grain*.37+.12*chip+.11*hash(floor(grid))*slab;
  c*=1.+near*(grit*.14+(.058*rim-.24*joint)*slab-.49*crack-.28*paint*step(.68,chip));
  c=mix(c,c*.56+glass*.29,wet*near);
  c+=vec3(.16,.19,.25)*wet*.34*(1.-abs(normalize(cameraPosition-vPosition).y));
  return mix(color,mix(c,mix(color,paving.rgb*(.92+grain*.29+.19*chip),.44),lawn),paving.a);
}
`
