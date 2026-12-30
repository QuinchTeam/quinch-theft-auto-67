import { Constants } from "@babylonjs/core/Engines/constants.js"
import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import { Vector2, type Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { Geometry } from "../../rendering/geometry.js"
import { headlampPairs, lampSpan } from "../../rendering/lighting.js"
import { common, shader, vertex } from "../../rendering/shaders.js"
import type { CarView } from "../../vehicles/cars.js"
import { streetLights, type Lamp } from "../infrastructure/lamps.js"

// One texel per square metre. Store the strongest pool's floor in alpha so
// street lighting falls off up a wall and cannot leak onto a high roof.
export function bakeLamps(pixels: Uint8Array, lamps: Lamp[], x: number, z: number) {
  pixels.fill(0)
  for (const lamp of lamps) {
    const r = 2.5 + 1.55 * lamp.height
    const u = lamp.x - x + lampSpan / 2 - 0.5
    const v = lamp.z - z + lampSpan / 2 - 0.5
    if (u < -r || u > lampSpan + r || v < -r || v > lampSpan + r) continue
    const red = lamp.color >> 16, green = (lamp.color >> 8) & 255, blue = lamp.color & 255
    const height = Math.round(lamp.floor) + 8
    for (let j = Math.max(0, Math.ceil(v - r)); j <= Math.min(lampSpan - 1, v + r); j++) {
      for (let i = Math.max(0, Math.ceil(u - r)); i <= Math.min(lampSpan - 1, u + r); i++) {
        const distance = ((i - u) ** 2 + (j - v) ** 2) / (r * r)
        if (distance >= 1) continue
        const weight = (1 - distance) ** 2 / (1 + 1.64 * distance)
        const k = (j * lampSpan + i) * 4
        const previous = Math.max(pixels[k], pixels[k + 1], pixels[k + 2])
        if (weight * 255 > previous) pixels[k + 3] = height
        pixels[k] = Math.max(pixels[k], weight * red)
        pixels[k + 1] = Math.max(pixels[k + 1], weight * green)
        pixels[k + 2] = Math.max(pixels[k + 2], weight * blue)
      }
    }
  }
}

// Draw all the small halos in one pass. Depth testing hides them behind
// walls, and the fade ends before streets switch to distant geometry.
function lampHalos(scene: Scene, lamps: Lamp[]) {
  const material = shader(
    scene, "lamp halos",
    common + vertex + `
      uniform mat4 view;
      void main() {
        vec3 eye = cameraPosition - position;
        float d = length(eye);
        float across = length(eye.xz);
        float fade = normal.z > 0.
          ? smoothstep(2.5,7.,across) * (1.-smoothstep(36.,64.,d))
          : smoothstep(.7,2.,d) * (1.-smoothstep(54.,92.,d));
        if (fade <= 0. || waterFog.w > .001) {
          gl_Position = vec4(2.,2.,2.,1.);
          return;
        }
        vColor = vec4(color.rgb, cycle.z * fade);
        vNormal = normal;
        vec3 corner;
        if (normal.z > 0.) {
          // Turn the shaft around its vertical axis, keeping its foot on the deck.
          corner = vec3(eye.z,0.,-eye.x) * (normal.x / across);
          corner.y = -normal.y * color.a;
        } else {
          corner = vec3(normal.xy * color.a,0.) * mat3(view) + .19*eye/d;
        }
        gl_Position = viewProjection * vec4(position + corner,1.);
      }
    `,
    common + `
      varying vec4 vColor;
      varying vec3 vNormal;
      void main() {
        if (vNormal.z > 0.) {
          // Interpolate distance and half-width separately so the two triangles
          // agree on the centre of the widening shaft. Fade into the light map.
          float side = abs(vNormal.x) / vNormal.z;
          float drop = vNormal.y;
          float air = (1.-smoothstep(.04,1.,side)) * (1.-smoothstep(.3,1.,drop));
          float scatter = air / (1.+1.4*drop);
          gl_FragColor = vec4(vColor.rgb, vColor.a * .14 * floor(16.*scatter+.5)/16.);
          return;
        }
        float r = length(vNormal.xy);
        float falloff = max(0.,1.-r);
        float halo = falloff * falloff * (.33 + .44 * falloff * falloff);
        gl_FragColor = vec4(vColor.rgb, halo * vColor.a);
      }
    `,
  )
  material.options.uniforms.push("view")
  material.options.needAlphaBlending = true
  material.alphaMode = Constants.ALPHA_ADD
  const g = new Geometry()
  for (const { x, z, height, floor, color } of lamps) {
    const y = floor + height
    const radius = Math.min(2.6, .65 + height * .26)
    const a = g.point(x, y, z, color, -1, -1, 0, radius)
    g.point(x, y, z, color, 1, -1, 0, radius)
    g.point(x, y, z, color, 1, 1, 0, radius)
    g.point(x, y, z, color, -1, 1, 0, radius)
    g.quad(a, a + 1, a + 2, a + 3)
    // Low lanterns keep their small radial glow. A tall lamp gets one more
    // quad in this same depth-tested draw, with its height in the alpha slot.
    if (height < 5.5) continue
    const spread = height * .52
    const b = g.point(x, y, z, color, -.32, 0, .32, height)
    g.point(x, y, z, color, .32, 0, .32, height)
    g.point(x, y, z, color, spread, 1, spread, height)
    g.point(x, y, z, color, -spread, 1, spread, height)
    g.quad(b, b + 1, b + 2, b + 3)
  }
  const mesh = g.mesh("lamp halos", material)
  mesh.freezeWorldMatrix()
  return mesh
}

export function localLights(scene: Scene, receivers: ShaderMaterial[]) {
  const lamps = streetLights()
  const halos = lampHalos(scene, lamps)
  const pixels = new Uint8Array(lampSpan * lampSpan * 4)
  const texture = RawTexture.CreateRGBATexture(
    pixels, lampSpan, lampSpan, scene, false, false, Constants.TEXTURE_BILINEAR_SAMPLINGMODE,
  )
  texture.name = "street lights"
  const center = Vector2.Zero()
  const beams = new Array<number>(headlampPairs * 8).fill(0)
  for (const material of receivers) {
    material.setTexture("lampMap", texture)
    material.setVector2("lampCenter", center)
    material.setArray4("beams", beams)
  }
  const driving: CarView[] = []
  let ready = false
  return (hero: Vector3, cars: Map<string, CarView>, night: number) => {
    halos.isVisible = night > 0
    if (!night) return
    // Align with the same world grid each time. The extra 64 m margin
    // keeps the shader's fade inside the patch even on a fast road.
    if (!ready || Math.abs(hero.x - center.x) > 64 || Math.abs(hero.z - center.y) > 64) {
      center.set(Math.round(hero.x), Math.round(hero.z))
      bakeLamps(pixels, lamps, center.x, center.y)
      texture.update(pixels)
      ready = true
    }
    driving.length = 0
    for (const car of cars.values()) if (car.kind === "car" && car.occupied && !car.flying) driving.push(car)
    if (driving.length > headlampPairs) {
      const distance = (c: CarView) => (c.root.position.x - hero.x) ** 2 + (c.root.position.z - hero.z) ** 2
      driving.sort((a, b) => distance(a) - distance(b))
    }
    beams.fill(0)
    for (let i = 0; i < Math.min(driving.length, headlampPairs); i++) {
      const { position, rotation } = driving[i].root
      const offset = i * 8
      position.toArray(beams, offset)
      beams[offset + 4] = Math.sin(rotation.y)
      beams[offset + 5] = Math.cos(rotation.y)
      beams[offset + 6] = -Math.tan(rotation.x)
      beams[offset + 7] = 1
    }
  }
}
