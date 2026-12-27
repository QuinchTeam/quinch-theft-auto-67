import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import type { Scene } from "@babylonjs/core/scene.js"
import {
  avenues,
  avenuesNS,
  boulevards,
  campDrive,
  highStreet,
  parkway,
  promenade,
  streets,
  streetsEW,
} from "../../../../shared/bgc/roads.js"
import { buildingsBGC, parks } from "../../../../shared/bgc/blocks.js"
import { streetItems } from "../../../../shared/bgc/streetscape.js"
import type { Site } from "../../../../shared/streets.js"
import type { Route } from "../../../../shared/baguio/roads.js"

type Brush = CanvasRenderingContext2D
const asphalt = "#454f58",
  chalk = "#f2f0dd",
  stone = "#c7c5ba",
  sand = "#dbccb6"
function line(c: Brush, points: Site[], width: number, tint: string, offset = 0) {
  c.beginPath()
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(points.length - 1, i + 1)]
    const w = offset / Math.hypot(b.x - a.x, b.z - a.z)
    const x = p.x + w * (b.z - a.z),
      z = p.z - w * (b.x - a.x)
    if (i) c.lineTo(x, z)
    else c.moveTo(x, z)
  })
  c.strokeStyle = tint
  c.lineWidth = width
  c.stroke()
}
function road(c: Brush, r: Route, map: boolean) {
  const w = r.width
  line(c, r.points, w, map ? "#536069" : asphalt)
  if (map) {
    c.setLineDash([5, 5])
    line(c, r.points, 1.14, "#d4bb8f")
    c.setLineDash([])
    return
  }
  const rapid = r === parkway
  c.save()
  c.globalAlpha = rapid || r === campDrive ? 0.145 : 0.364
  const main = w >= 16,
    wide = r === avenuesNS[4]
  for (const s of [-1, 1]) {
    if (wide || r === streetsEW[6]) {
      line(c, r.points, 1.8, "#5f9e90", s * (w / 2 - 1.05))
      line(c, r.points, 0.23, chalk, s * (w / 2 - 2.05))
    }
    line(c, r.points, 0.32, "#cbc9b4", s * (w / 2 - 0.27))
    if (main) {
      c.setLineDash([4.3, 5.4])
      for (const offset of wide ? [3.35, 6.25] : [w / 4]) line(c, r.points, 0.33, "#e4e2cf", offset * s)
      c.setLineDash([])
    }
    if (rapid || main) line(c, r.points, 0.24, "#edbe61", s * 0.39)
  }
  if (!main) line(c, r.points, 0.29, "#e8c681")
  c.restore()
}
function pad(c: Brush, x: number, z: number, w: number, d: number, r: number, tint: string) {
  c.fillStyle = tint
  c.beginPath()
  c.roundRect(x - w / 2, z - d / 2, w, d, r)
  c.fill()
}
function ellipse(c: Brush, x: number, z: number, w: number, d: number, tint: string) {
  c.fillStyle = tint
  c.beginPath()
  c.ellipse(x, z, w, d, 0, 0, 2 * Math.PI)
  c.fill()
}
function crossing(c: Brush, x: number, z: number, a: number, half: number, inset: number) {
  c.save()
  c.translate(x, z)
  c.rotate(a)
  c.fillStyle = chalk
  for (let i = -Math.floor(half) + 1; i < half - 0.1; i += 1.04)
    c.fillRect(i - 0.26, inset + 0.95, 0.54, 3.65)
  c.fillRect(0.4, inset + 5.9, half - 1, 0.48)
  // Directional paint in the approach lane.
  const u = (half - 1) * 0.5
  c.fillRect(u - 0.15, inset + 11, 0.34, 4.8)
  c.beginPath()
  c.moveTo(u, inset + 9.2)
  c.lineTo(u + 1.15, inset + 12.3)
  c.lineTo(u - 1.15, inset + 12.3)
  c.fill()
  c.restore()
}
function gardens(c: Brush, map: boolean) {
  // Twin garden spines run behind the front benches. The shop doors and
  // through promenade remain clear from curb to curb.
  for (let block = 2; block < 9; block++) {
    const x = (avenues[block] + avenues[block + 1]) / 2
    const w =
      avenues[block + 1] - avenues[block] - avenuesNS[block].width / 2 - avenuesNS[block + 1].width / 2
    pad(
      c,
      x,
      highStreet,
      w + 8,
      61,
      4,
      ["#d5c4b0", sand, "#e0cfaf", "#bdbab1", "#c6bcae", "#d4c6b8", "#d7bd93"][block - 2],
    )
    for (const s of [-1, 1]) {
      for (const off of [-28, 28]) {
        const p = x + off,
          z = highStreet + s * 15
        pad(c, p, z, 37, 10, 4.5, "#eae2ce")
        pad(c, p, z, 36, 9, 4, block === 4 && s === 1 && off < 0 ? "#a7c4bc" : "#76a85d")
        if (!map) {
          for (let n = -12; n <= 12; n += 6)
            ellipse(c, p + n, z, 2.1, 2.5, n % 12 === 0 ? "#5a954f" : "#85af64")
        }
      }
      pad(c, x, highStreet + s * 6, w - 8, 0.43, 0.15, "#a68056")
      pad(c, x, highStreet + s * 21, w - 8, 0.52, 0.17, "#ae987b")
    }
    if (!map) for (let i = -5; i <= 5; i++) pad(c, x + i * 7.5, highStreet, 0.55, 9, 0.15, "#c3afa0")
  }
  for (const x of [764, 892, 1028, 1172, 1316, 1460, 1596]) {
    for (let j = 0; j < 3; j++)
      ellipse(
        c,
        x,
        1320,
        6.6 - j * 0.32,
        6.6 - j * 0.32,
        ["#ad8755", "#efe6d1", x === 1172 ? "#70adae" : "#d1bca4"][j],
      )
  }
  for (const p of parks) {
    pad(c, p.x, p.z, 99, 81, 8, "#7faf68")
    for (const s of [-1, 1]) pad(c, p.x + s * 36.5, p.z, 4.2, 80, 2, sand)
    if (p.kind === "turf") {
      pad(c, p.x, p.z, 42, 53, 0, chalk)
      for (let j = 0; j < 10; j++)
        pad(c, p.x, p.z - 23.4 + j * 5.2, 40.7, 5.2, 0, j % 2 ? "#5b9c60" : "#52985c")
      pad(c, p.x, p.z, 41, 0.27, 0, chalk)
      ellipse(c, p.x, p.z, 7, 7, chalk)
      ellipse(c, p.x, p.z, 6.58, 6.58, "#50965d")
    } else if (p.kind === "oval" || p.kind === "track") {
      for (let j = 0; j < 8; j++)
        pad(c, p.x, p.z, 65 - j * 1.41, 47 - j * 1.41, 24 - j * 0.71, j % 2 ? "#bd7451" : chalk)
      pad(c, p.x, p.z, 53, 35, 16, "#83b66e")
    } else {
      pad(c, p.x, p.z, 92, 5, 0, sand)
      pad(c, p.x, p.z, 6, 84, 0, sand)
      ellipse(c, p.x, p.z, 18, 18, p.kind === "science" ? "#beaa87" : "#d9cfad")
      ellipse(c, p.x, p.z, 13, 13, p.kind === "play" ? "#df8a62" : "#c7b489")
    }
  }
}
export function paintMetro(c: Brush, map = false) {
  c.save()
  c.lineCap = "round"
  c.lineJoin = "round"
  pad(c, 1052, 1320, 1268, 929, 38, "#a5b08d")
  for (const b of buildingsBGC) {
    c.save()
    c.translate(b.x, b.z)
    c.rotate(b.angle)
    pad(c, 0, 0, b.width + 18, b.depth + 16, 3, stone)
    pad(c, 0, -b.depth / 2 - 7, b.open ? 26 : 17, 22, 2, "#d7cfbf")
    c.restore()
  }
  for (const r of boulevards) {
    if (r === promenade || (!map && r === campDrive)) continue
    line(c, r.points, r.width + r.walk * 2 + 1, "#949692")
    line(c, r.points, r.width + r.walk * 2 - 0.1, r === parkway ? "#a29f96" : stone)
  }
  if (!map) {
    // Pack the southern approach in the unused western strip of the texture.
    c.save()
    c.translate(0, 1200)
    line(c, campDrive.points, 12.3, "#bfa88c")
    road(c, campDrive, false)
    c.restore()
  }
  gardens(c, map)
  for (const r of boulevards) if (r !== promenade && (map || r !== campDrive)) road(c, r, map)
  for (const [i, x] of avenues.entries()) {
    for (const [j, z] of streets.entries()) {
      const w = avenuesNS[i].width,
        d = streetsEW[j].width
      const pedestrian = j === 4 && i >= 2
      if (pedestrian) {
        pad(c, x, z, w + 1, 16, 1, "#bfab96")
        if (!map) {
          c.fillStyle = "#dcccb8"
          for (let k = -4; k <= 4; k++) c.fillRect(x - w / 2, z + k * 1.5, w, 0.43)
          c.fillStyle = "#dad4c3"
          c.fillRect(x - w / 2, z - 8, w, 0.5)
          c.fillRect(x - w / 2, z + 8, w, 0.5)
        }
      } else {
        pad(c, x, z, w + 0.01, d + 0.01, 0, asphalt)
        if (!map) {
          c.globalAlpha = 0.27
          if (j > 0) crossing(c, x, z, Math.PI, w / 2, d / 2)
          if (j < 8) crossing(c, x, z, 0, w / 2, d / 2)
          if (i > 0) crossing(c, x, z, Math.PI / 2, d / 2, w / 2)
          if (i < 9) crossing(c, x, z, -Math.PI / 2, d / 2, w / 2)
          c.globalAlpha = 1
        }
      }
    }
  }
  if (map)
    for (const b of buildingsBGC) {
      c.save()
      c.translate(b.x, b.z)
      c.rotate(b.angle)
      pad(c, 1.4, -2, b.width + 1, b.depth + 1, 1, "#656f70")
      pad(c, 0, 0, b.width, b.depth, 1, b.open ? "#f1cb94" : "#adc1c0")
      const tile = b.open ? "#bd7947" : ["#4b798c", "#538078", "#927769", "#637088"][b.paint % 4]
      const w = b.width * 0.73,
        d = b.depth * 0.73
      pad(c, 0, 0, w, d, 1, tile)
      if (b.form === "portal") {
        pad(c, 0, 0, w * 0.45, d, 0, "#e2d5bb")
        pad(c, 0, 0, w * 1.09, 5, 0, "#36546e")
      } else if (["steps", "terrace", "sail", "grove", "spire"].includes(b.form)) {
        for (let i = 0; i < 3; i++)
          pad(
            c,
            -w * i * 0.06,
            d * 0.04 * i,
            w * (0.84 - i * 0.2),
            d * (0.81 - i * 0.17),
            0,
            i === 1 ? tile : "#d1d4c9",
          )
      } else {
        pad(c, 0, 0, w * 0.82, d * 0.79, 1, "#d1dbd8")
        pad(c, 0, 0, w * 0.71, d * 0.67, 0, tile)
        if (!b.open)
          for (let i = 0; i < 3; i++) pad(c, -w * 0.23, d * (i - 1) * 0.2, w * 0.13, d * 0.129, 0, "#dbe4db")
      }
      c.restore()
    }
  if (map)
    for (const f of streetItems) {
      if (f.kind === "rain" || f.kind === "palm" || f.kind === "grove") {
        ellipse(c, f.x + 1.2, f.z - 0.94, 4, 4, "#21483b")
        ellipse(c, f.x, f.z, 3.55, 3.55, f.kind === "rain" ? "#598d52" : "#76ab5c")
      } else if (f.kind === "kiosk" || f.kind === "stop") {
        pad(c, f.x, f.z, 6, 4, 0.41, "#b46643")
      }
    }
  c.restore()
}
export function metroTexture(scene: Scene) {
  const canvas = document.createElement("canvas")
  canvas.width = 3584
  canvas.height = 2688
  const c = canvas.getContext("2d")!
  c.scale(2, 2)
  c.translate(0, -464)
  paintMetro(c)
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
export const metroShader = `
uniform sampler2D metroMap;
vec3 lowland(vec3 color,vec2 p,float grain){
  if(p.x<0.||p.x>=1792.)return color;
  if(p.x<379.) {
    if(p.y>0.||p.y< -575.)return color;
    p.y+=1200.;
  }else if(p.y<465.||p.y>1807.)return color;
  vec2 uv=vec2(p.x,p.y-464.)/vec2(1792.,1344.);
  vec4 tile=texture2D(metroMap,uv,-1.2);
  if(tile.a<.015)return color;
  float nearFade=1.-smoothstep(25.,96.,distance(cameraPosition,vPosition));
  float joint=smoothstep(.58,.72,tile.r)*(1.-smoothstep(.89,.96,tile.r));
  vec2 slab=p*vec2(.85,.69);
  slab.x+=.5*mod(floor(slab.y),2.);
  float edge=max(abs(.5-fract(slab.x)),abs(.5-fract(slab.y)));
  float seam=smoothstep(.465,.495,edge)*.123;
  float extra=joint*((hash(floor(slab))-.5)*.086-seam);
  vec3 rgb=tile.rgb*(.958+.08*grain+extra*nearFade);
  return mix(color,rgb,smoothstep(.07,.92,tile.a));
}
`
