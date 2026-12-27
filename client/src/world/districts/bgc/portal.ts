import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js"
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Frustum } from "@babylonjs/core/Maths/math.frustum.js"
import type { Material } from "@babylonjs/core/Materials/material.js"
import { portal, rooftopPortal } from "../../../../../shared/bgc/blocks.js"
import { Geometry, TAU } from "../../../rendering/geometry.js"
import { Frame, light, plaster } from "../../../rendering/frame.js"
import { shader } from "../../../rendering/shaders.js"
import { board } from "../../props/signs/bgc.js"
import { brass, ink, marble, zinc } from "../../palettes/bgc.js"

const centre = 3.88,
  radius = 2.95
const mint = 0x6ef9ea

// Build the brushed metal bezel as concentric, slightly bevelled annuli.
function bezel() {
  const g = new Geometry(),
    f = new Frame(g)
  for (const [r1, r2, d1, d2, tint] of [
    [2.93, 3.02, -0.46, -0.59, ink],
    [3.02, 3.088, -0.59, -0.6, mint],
    [3.088, 3.21, -0.6, -0.61, ink],
    [3.21, 3.52, -0.61, -0.34, marble],
    [3.52, 3.57, -0.34, -0.22, zinc],
    [3.57, 3.57, -0.22, 0.42, ink],
    [3.57, 3.46, 0.42, 0.51, zinc],
    [3.46, 0, 0.51, 0.51, ink],
  ]) {
    const n = 72
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        b = ((i + 1) * TAU) / n
      const k = g.positions.length / 3
      for (const [angle, r, z] of [
        [a, r1, d1],
        [b, r1, d1],
        [b, r2, d2],
        [a, r2, d2],
      ]) {
        const x = Math.cos(angle),
          y = Math.sin(angle)
        const s = Math.atan2(d2 - d1, r2 - r1)
        g.point(
          r * x,
          centre + r * y,
          z,
          tint,
          x * Math.sin(s),
          y * Math.sin(s),
          r2 === 0 ? 1 : -Math.cos(s),
          tint === mint ? light : plaster,
        )
      }
      g.quad(k, k + 1, k + 2, k + 3)
    }
  }
  for (const side of [-1, 1]) {
    f.box(side * 1.71, 0.22, 0, 0.39, 0.96, 1.07, zinc, plaster)
    f.box(side * 2.56, 0.1, 0, 1.62, 0.36, 1.41, ink, plaster)
    f.box(side * 2.61, 0.32, -0.714, 1.15, 0.065, 0.038, mint, light)
  }
  f.box(0, 0.04, 0, 7.72, 0.19, 1.49, zinc, plaster)
  f.box(0, 0.21, 0, 4.7, 0.68, 1.42, ink, plaster)
  board(f, "The Portal", 0, 0.261, -0.731, 3.9, 0.58)
  board(new Frame(g, 2), "The Portal", 0, 3.29, -0.52, 4.8, 1.34)
  f.oval([0, 7.14, -0.62], [0.087, 0.087, 0.041], brass, 8)
  return g
}

function screen() {
  const g = new Geometry(),
    n = 72
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n
    g.point(radius * Math.cos(a), centre + radius * Math.sin(a), -0.452, 0xffffff)
    if (i >= 2) g.indices.push(0, i - 1, i)
  }
  return g
}

export function createPortal(m: Material, software: boolean) {
  const scene = m.getScene()
  const camera = new FreeCamera("Portal • live camera", new Vector3(), scene)
  camera.minZ = 0.13
  camera.maxZ = 4500
  const window = new RenderTargetTexture("High Street • relay", software ? 192 : 400, scene, false, false)
  window.activeCamera = camera
  window.refreshRate = software ? 7 : 4
  const live = shader(
    scene,
    "Portal • live view",
    `
  precision highp float;
  attribute vec3 position;
  uniform mat4 world,viewProjection;
  varying vec2 uv;
  void main(){
    uv=vec2(position.x,position.y-${centre})/${2 * radius}+.5;
    gl_Position=viewProjection*world*vec4(position,1.);
  }`,
    `
  precision highp float;
  varying vec2 uv;
  uniform sampler2D shadeMap;
  void main(){
    vec3 feed=texture2D(shadeMap,uv).rgb;
    float rim=smoothstep(.38,.51,distance(uv,vec2(.5)));
    gl_FragColor=vec4(feed*(1.-.18*rim)+vec3(.02,.15,.15)*rim,1.);
  }`,
  )
  live.setTexture("shadeMap", window)
  const lenses = [portal, rooftopPortal].map((p) => {
    const glass = screen().mesh("The Portal • screen", live)
    const shell = bezel().mesh("The Portal • surround", m)
    for (const mesh of [glass, shell]) {
      mesh.position.set(p.x, p.y, p.z)
      mesh.rotation.y = p === portal ? Math.PI / 2 : 0
      mesh.freezeWorldMatrix()
    }
    return glass
  })
  // The relay needs a different set of visible meshes from the main camera.
  // Excluding both screens prevents a texture feedback loop.
  window.getCustomRenderList = () => {
    const planes = Frustum.GetPlanes(camera.getTransformationMatrix())
    return scene.meshes.filter(
      (mesh) =>
        mesh.material !== live &&
        mesh.isVisible &&
        mesh.isEnabled() &&
        (mesh.alwaysSelectAsActiveMesh || mesh.isInFrustum(planes)),
    )
  }
  let showing = -1,
    program = -1
  return (x: number, y: number, z: number, feed: number) => {
    const side = [portal, rooftopPortal].findIndex(
      (p) => Math.abs(y - p.y) < 20 && Math.hypot(p.x - x, p.z - z) < (software ? 39 : 92),
    )
    if (side === showing && feed === program) return
    for (const [i, lens] of lenses.entries()) lens.setEnabled(i === side)
    if (side < 0) {
      const index = scene.customRenderTargets.indexOf(window)
      if (index >= 0) scene.customRenderTargets.splice(index, 1)
    } else {
      if (showing < 0) scene.customRenderTargets.push(window)
      let view: number[]
      if (feed === 0)
        view = side === 0 ? [875, 325, 1460, 875, 219, 1100, 0.87] : [1005, 12, 1331, 940, 19, 1304, 1.12]
      else if (feed === 1)
        view = side === 0 ? [964, 14, 1320, 927, 24, 1291, 0.89] : [875, 324, 1469, 870, 322, 1465, 1.24]
      else view = [1079, 158, 1394, 961, 21, 1320, 1.04]
      const [cx, cy, cz, tx, ty, tz, fov] = view
      camera.position.set(cx, cy, cz)
      camera.setTarget(new Vector3(tx, ty, tz))
      camera.fov = fov
      camera.getViewMatrix(true)
      camera.getProjectionMatrix(true)
      window.resetRefreshCounter()
    }
    showing = side
    program = feed
  }
}
