import { BoundingInfo } from "@babylonjs/core/Culling/boundingInfo.js"
import { Constants } from "@babylonjs/core/Engines/constants.js"
import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js"
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture.js"
import { Color4 } from "@babylonjs/core/Maths/math.color.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { furniture } from "../../../../../shared/baguio/furniture.js"
import { landmarks, properties } from "../../../../../shared/baguio/grade.js"
import { lake, lakeShore } from "../../../../../shared/baguio/lake.js"
import { elevation, smooth } from "../../../../../shared/terrain.js"
import { light } from "../../../rendering/frame.js"
import { Geometry, TAU } from "../../../rendering/geometry.js"
import { common, shader, vertex } from "../../../rendering/shaders.js"
import { at } from "../../props/fixtures.js"
import { conifer, species, woodland } from "../../vegetation/trees/species.js"
import { lakeFeatures } from "./lake.js"
import { furnitureModel } from "./street.js"

// Batch the boats, jetties and promenade lamps with the silhouettes behind
// them. Only the pavilion needs its middle tier to keep the hanging lanterns.
export function* reflectedShore() {
  const g = new Geometry()
  for (const site of lakeFeatures()) {
    if (site.minDetail) continue
    const part = new Geometry()
    site.draw(part, site.name === landmarks.pavilion.name ? 1 : 0)
    g.append(part, site.x, site.y, site.z, site.angle)
    yield
  }
  for (const item of furniture) {
    if (item.kind !== "lamp" || Math.hypot(item.x - lake.x, item.z - lake.z) > 185) continue
    at(g, item.x, item.y, item.z, item.angle, (f) => furnitureModel(f, item, 1))
    yield
  }
  for (const b of properties) {
    if (Math.hypot(b.x - lake.x, b.z - lake.z) > 425) continue
    at(g, b.x, b.y, b.z, b.angle, (f) => f.box(0, 0, 0, b.width, b.height, b.depth, b.paint))
    yield
  }
  for (const { x, y, z, radius, height, type } of woodland) {
    if ((x - lake.x) ** 2 + (z - lake.z) ** 2 > 320 ** 2) continue
    const tree = species[type]
    const r = radius * .86
    const crown = y + height * .39
    g.tube([x, y, z], [x, crown, z], .5, .34, tree.bark, 4)
    g.loft([
      [crown, .5, .5, x, z],
      [y + height * .6, r, r, x, z],
      [y + height * .84, r * .76, r * .76, x, z],
      [y + height, .1, .1, x, z],
    ], tree.tones[conifer(tree) ? 2 : 3], 5)
    yield
  }
  // Keep the centre open. Only the banks and ridges rise above the plane.
  const spokes = 48
  for (const offset of [5, 105, 215, 305, 390, 485, 595, 750]) {
    const first = g.positions.length / 3
    for (let i = 0; i < spokes; i++) {
      const { x, z } = lakeShore(i * TAU / spokes, offset)
      const y = elevation(x, z)
      const k = g.point(x, y, z, y > 135 ? 0xa1acb6 : 0x487763)
      if (offset > 5) {
        const next = first + (i + 1) % spokes
        g.quad(k - spokes, next - spokes, next, k)
      }
      if (i % 8 === 7) yield
    }
  }
  return g
}

function mirror(scene: Scene, geometry: Geometry) {
  const paint = shader(scene, "lake silhouettes", common + vertex + `
    void main() {
      vPosition = position;
      float key = .45 + .47 * max(0., dot(normalize(normal),sun));
      // Sign faces encode atlas coordinates in RGB. Keep their dark backing.
      vec3 ink = color.a == 11. || color.a == 17. ? vec3(.1,.27,.25) : color.rgb;
      vec3 paint = ink * mix(fillTone,keyTone,key);
      if (color.a == ${light}.) paint = mix(paint,ink * (1.+.16*cycle.z),.82+.18*cycle.z);
      vColor = vec4(paint,1.);
      vec3 image = vec3(position.x, ${2 * lake.level}.-position.y, position.z);
      gl_Position = viewProjection * vec4(image,1.);
    }`, common + `
    varying vec3 vPosition;
    varying vec4 vColor;
    void main() {
      if (vPosition.y < ${lake.level}.) discard;
      float distanceFade = 1.-exp(-.0016 * length(vPosition-cameraPosition));
      gl_FragColor = vec4(mix(vColor.rgb,haze,distanceFade),1.);
    }`)
  const shore = geometry.mesh("Burnham Lake / reflection", paint)
  shore.layerMask = 0 // Only the explicit render list sees the inverted shoreline.
  shore.freezeWorldMatrix()
  const target = new RenderTargetTexture("Burnham Lake", { width: 320, height: 192 }, scene, {
    samplingMode: Constants.TEXTURE_NEAREST_SAMPLINGMODE,
  })
  target.renderList = [shore]
  target.renderParticles = false
  target.clearColor = new Color4(0, 0, 0, 0)
  return { shore, target }
}

export function reflectLake(water: ShaderMaterial) {
  const scene = water.getScene()
  const { x, z, rx, rz, level } = lake
  const bounds = new BoundingInfo(
    new Vector3(x - rx, level - .2, z - rz),
    new Vector3(x + rx, level + .2, z + rz),
  )
  const build = reflectedShore()
  let pass: ReturnType<typeof mirror> | undefined
  let active = false
  scene.onBeforeRenderObservable.add(() => {
    const camera = scene.activeCamera
    const eye = camera?.globalPosition
    const distance = eye && eye.y > level
      ? Math.max(Math.abs(eye.x - x) - rx, Math.abs(eye.z - z) - rz, eye.y - level)
      : Infinity
    const visible = distance < 96 && !!camera?.isInFrustum(bounds)
    if (visible && !pass) {
      // Spread the first visit across frames. Other districts never pay for
      // the mesh or target, and returning to the park reuses both.
      const until = performance.now() + 1.5
      let step = build.next()
      while (!step.done && performance.now() < until) step = build.next()
      if (!step.done) return
      pass = mirror(scene, step.value)
      water.setTexture("lakeMap", pass.target)
    }
    if (!pass) return
    if (visible) water.setFloat("lakeReflection", 1 - smooth(42, 96, distance))
    if (visible === active) return
    active = visible
    pass.shore.setEnabled(visible)
    if (visible) {
      scene.customRenderTargets.push(pass.target)
    } else {
      water.setFloat("lakeReflection", 0)
      const index = scene.customRenderTargets.indexOf(pass.target)
      if (index >= 0) scene.customRenderTargets.splice(index, 1)
    }
  })
}
