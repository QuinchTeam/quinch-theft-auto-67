import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { randomSequence } from "../../../../../shared/random.js"
import { WORLD_NAME } from "../../../../../shared/world.js"
import { bindEnvironment, common, vertex } from "../../../rendering/shaders.js"
import type { Geometry } from "../../../rendering/geometry.js"

const plates = {
  entry: ["SMOKEY MOUNTAIN", "MUNICIPAL LANDFILL   /   SITE 07", "iron"],
  danger: ["KEEP OUT", "DANGER   •   UNSTABLE GROUND", "red"],
  hazard: ["DANGER", "NO UNAUTHORIZED ENTRY", "red"],
  closed: ["CLOSED", "LANDFILL 07   •   TRESPASSING PROHIBITED", "red"],
  gate: ["GATE 03", "WEIGH ALL LOADS", "iron"],
  scale: ["SCALE HOUSE", "REPORT TO ATTENDANT", "yellow"],
  salvage: ["RAZOR YARD", "SCRAP AND SALVAGE", "yellow"],
  press: ["PRESS 03", "KEEP HANDS CLEAR", "red"],
  depot: ["TRANSFER", "LOADING BAY   •   4", "iron"],
  refuge: ["TIN ROOF", "SHELTER   /   WATER", "green"],
  lost: ["LOST ROW", "RESIDENTIAL BLOCK   03", "iron"],
  sink: ["LOWER SINK", "UNSTABLE GROUND", "red"],
  cable: ["CABLE END", "LIFT TERMINAL   01", "yellow"],
  bus: ["LAST STOP", "OUT OF SERVICE", "iron"],
  dangerVolt: ["HIGH VOLTAGE", "RISK OF DEATH", "red"],
  glass: ["GLASS", "SHARP WASTE", "yellow"],
  weather: ["FROST CAMP", "SHELTER   /   271 m", "green"],
  radio: ["DEAD AIR", "RELAY STATION", "iron"],
  peak: ["SUMMIT", "316 m   •   SMOKEY MOUNTAIN", "green"],
  climb: ["LOOKOUT", "F  GRAB LADDER    /    W  CLIMB", "yellow"],
  deck: ["HIGH POINT", `360 m    /    ${WORLD_NAME.toUpperCase()}`, "green"],
  west: ["CAMP", "SOUTHWEST   /   0.83 km", "green"],
  north: ["BGC", "NORTHEAST   /   0.81 km", "green"],
  east: ["BAGUIO", "SOUTHEAST   /   0.71 km", "green"],
  south: ["PANTALAN", "SOUTHWEST   /   1.46 km", "green"],
  descent: ["LADDER", "F  HANG   /   S  DOWN", "yellow"],
  way: ["SUMMIT    ↑", "HAUL ROAD", "yellow"],
  fall: ["ROCKFALL", "DO NOT STOP", "red"],
  ice: ["ICE", "CHAINS REQUIRED", "yellow"],
  bridge: ["ROAD CLOSED", "DANGER AHEAD", "red"],
} as const
export type TextId = keyof typeof plates
const order = Object.keys(plates) as TextId[]
const colours = {
  red: ["#9d261c", "#fff4d9", "#1d211e"],
  iron: ["#18252c", "#edd8ae", "#d88333"],
  yellow: ["#f2b325", "#201f1b", "#2c2523"],
  green: ["#284944", "#f9f2d8", "#d0c493"],
}
const cols = 4,
  rows = 8
function texture(scene: Scene) {
  const canvas = document.createElement("canvas")
  canvas.width = 2048
  canvas.height = 2048
  const c = canvas.getContext("2d", { willReadFrequently: true })!,
    noise = randomSequence(830)
  order.forEach((id, n) => {
    const [title, sub, kind] = plates[id]
    const [base, ink, trim] = colours[kind]
    c.save()
    c.translate((n % cols) * 512, Math.floor(n / cols) * 256)
    c.fillStyle = base
    c.fillRect(0, 0, 512, 256)
    c.lineWidth = 5
    c.strokeStyle = ink
    c.strokeRect(12, 12, 488, 232)
    c.fillStyle = trim
    c.fillRect(22, 161, 468, 6)
    c.textAlign = "center"
    c.fillStyle = ink
    c.font = "1000 124px DejaVu Sans, Arial, sans-serif"
    c.fillText(title, 256, 134, 460)
    c.font = "bold 40px DejaVu Sans, Arial, sans-serif"
    c.fillText(sub, 256, 216, 451)
    for (let k = 0; k < 300; k++) {
      c.fillStyle = noise() > 0.4 ? "#4a211822" : "#fff6df22"
      c.fillRect(noise() * 504, noise() * 241, noise() * 6, noise() * 15)
    }
    if (kind !== "green") {
      for (let k = 0; k < 34; k++) {
        c.fillStyle = "#4d261739"
        c.fillRect(15 + noise() * 478, noise() > 0.5 ? 15 : 167, 1 + noise() * 3, 13 + noise() * 63)
      }
    }
    for (const x of [27, 485])
      for (const y of [27, 229]) {
        c.fillStyle = "#4a4843"
        c.beginPath()
        c.arc(x, y, 5, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = "#cac8c0"
        c.fillRect(x - 3, y - 3, 5, 3)
      }
    c.restore()
  })
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height).data
  const signs = RawTexture.CreateRGBATexture(
    new Uint8Array(pixels.buffer),
    canvas.width,
    canvas.height,
    scene,
    true,
    false,
  )
  signs.anisotropicFilteringLevel = 8
  return signs
}
export function plateMaterial(scene: Scene) {
  const material = new ShaderMaterial(
    "weathered signs",
    scene,
    {
      vertexSource:
        common +
        vertex +
        `
 void main(){
   vec4 p=world*vec4(position,1.);
   vPosition=p.xyz;
   vNormal=mat3(world)*normal;
   vColor=color;
   gl_Position=viewProjection*p;
 }`,
      fragmentSource:
        common +
        `
 varying vec3 vPosition;
 varying vec3 vNormal;
 varying vec4 vColor;
 uniform sampler2D boards;
 void main(){
   if(dot(vNormal,cameraPosition-vPosition)<0.)discard;
   vec3 col=texture2D(boards,vColor.rg).rgb;
   col*=ambientTint()*(.88+.17*max(0.,dot(normalize(vNormal),sun)));
   gl_FragColor=vec4(mist(col,vPosition),1.);
 }`,
    },
    {
      attributes: ["position", "normal", "color"],
      uniforms: ["world", "viewProjection", "cameraPosition", "time"],
      samplers: ["boards"],
    },
  )
  material.backFaceCulling = false
  bindEnvironment(material)
  material.setTexture("boards", texture(scene))
  return material
}
export function addLettering(
  g: Geometry,
  id: TextId,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  back: number,
) {
  const n = order.indexOf(id),
    side = back ? -1 : 1
  const start = g.positions.length / 3
  for (const [u, v] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]) {
    g.positions.push(x + side * (u - 0.5) * w, y + (1 - v) * h, z)
    g.normals.push(0, 0, -side)
    g.colors.push(
      ((n % cols) + 0.01 + 0.98 * u) / cols,
      (Math.floor(n / cols) + 0.01 + 0.98 * v) / rows,
      0,
      0,
    )
  }
  g.quad(start, start + 1, start + 2, start + 3)
}
