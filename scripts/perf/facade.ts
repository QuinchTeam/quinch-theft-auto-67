import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js"
import { Engine } from "@babylonjs/core/Engines/engine.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Scene } from "@babylonjs/core/scene.js"
import { createShards } from "../../client/src/effects/shards.js"
import { daylight } from "../../client/src/rendering/daylight.js"
import { Frame } from "../../client/src/rendering/frame.js"
import { Geometry } from "../../client/src/rendering/geometry.js"
import { architecture } from "../../client/src/rendering/materials/architecture.js"
import { glazing, patterns } from "../../client/src/rendering/materials/fenestration.js"
import { ticksPerDay } from "../../shared/time.js"

// NullEngine can check instance counts but cannot detect a missing shader
// attribute. Confirm that a burst actually lights pixels and then disappears.
export async function sparks() {
  const engine = new Engine(document.querySelector("canvas")!, true)
  try {
    const scene = new Scene(engine)
    scene.clearColor.set(0, 0, 0, 1)
    scene.activeCamera = new FreeCamera("test", new Vector3(0, 0, -5), scene)
    const shards = createShards(scene)
    const side = 256
    const sample = async (time: number) => {
      shards.update(time)
      await scene.whenReadyAsync()
      scene.render()
      const pixels = await engine.readPixels(
        Math.round((engine.getRenderWidth() - side) / 2),
        Math.round((engine.getRenderHeight() - side) / 2),
        side, side,
      ) as Uint8Array
      let count = 0
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > 32) count++
      return count
    }
    shards.burst(Vector3.Zero(), 0xff9c33, 1, 250, false, 10)
    const lit = await sample(10.12)
    const expired = await sample(10.5)
    if (!lit || expired) throw Error("Unexpected spark coverage " + [lit, expired])
    return { run: "sparks", lit, expired }
  } finally {
    engine.dispose()
  }
}

// Isolate a flat wall with no overlapping surfaces. Subpixel translations
// expose temporal aliasing from the actual production window shader.
export async function facade() {
  const engine = new Engine(document.querySelector("canvas")!, true)
  try {
    const scene = new Scene(engine)
    const eye = new FreeCamera("test", new Vector3(900, 110, 1000), scene)
    const material = architecture(scene, 1, 1)
    const empty = RawTexture.CreateRGBATexture(new Uint8Array(4), 1, 1, scene)
    for (const sampler of ["sunMap", "shadeMap", "lampMap", "signMap", "metroSigns"])
      material.setTexture(sampler, empty)
    const g = new Geometry()
    glazing(new Frame(g), 0, -160, 384, 320, 0x6c8296, patterns.office)
    const mesh = g.mesh("tower", material)
    mesh.position.set(900, 110, 1100)
    await scene.whenReadyAsync()
    const side = 96
    const results = []
    for (const hour of [12, 0]) {
      daylight(scene).update(hour * ticksPerDay / 24)
      for (const distance of [35, 250, 650, 1200]) {
        const pixel = 2 * distance * Math.tan(eye.fov / 2) / engine.getRenderHeight()
        let last: Uint8Array | undefined
        let delta = 0, jumps = 0
        const steps = 12
        for (let i = 0; i <= steps; i++) {
          eye.position.set(900 + i * pixel / 8, 110, 1100 - distance)
          scene.render()
          if (!scene.getActiveIndices()) throw new Error("No visible façade")
          const pixels = await engine.readPixels(
            Math.round((engine.getRenderWidth() - side) / 2),
            Math.round((engine.getRenderHeight() - side) / 2),
            side, side,
          ) as Uint8Array
          if (last) for (let j = 0; j < pixels.length; j += 4) {
            const change = Math.abs(pixels[j + 1] - last[j + 1])
            delta += change
            if (change > 32) jumps++
          }
          last = pixels
        }
        const samples = side * side * steps
        results.push({ hour, distance, mean: +(delta / samples).toFixed(2), jumps, samples })
      }
    }
    return { run: "facade", renderer: engine.getGlInfo().renderer, results }
  } finally {
    engine.dispose()
  }
}
