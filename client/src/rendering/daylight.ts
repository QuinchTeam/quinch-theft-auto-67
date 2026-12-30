import { Vector3, Vector4 } from "@babylonjs/core/Maths/math.vector.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { smooth } from "../../../shared/geography.js"
import { ticksPerDay } from "../../../shared/time.js"

const tilt = (28 * Math.PI) / 180
const noonY = Math.cos(tilt)
const noonZ = Math.sin(tilt)

// Keep the preview studio at its original afternoon setting. In the world,
// every shader holds the same vectors and the room advances them once per tick.
export class Daylight {
  readonly solar = new Vector3(-0.56, 0.732, 0.388)
  readonly sun = this.solar.clone()
  readonly haze = new Vector3(0.8, 0.927, 0.957)
  readonly cycle = new Vector4(1, 0, 0, 0)
  readonly fillTone = new Vector3(0.41, 0.59, 0.76)
  readonly keyTone = new Vector3(1.21, 1.12, 0.88)
  readonly shadowGrade = Vector3.Zero()
  readonly highlightGrade = Vector3.Zero()
  private tick = -1

  update(tick: number) {
    if (tick === this.tick) return
    this.tick = tick
    const angle = (tick * Math.PI * 2) / ticksPerDay
    const x = Math.sin(angle)
    const arc = -Math.cos(angle)
    const y = arc * noonY
    this.solar.set(x, y, arc * noonZ)
    // Crossfade to the opposite moon during blue hour. Ground projection
    // divides by the key light's height, even while the sun is on the horizon.
    const direction = 2 * smooth(-0.22, -0.035, y) - 1
    this.sun.set(direction * x, Math.max(0.24, Math.abs(y)), direction * arc * noonZ).normalize()

    const day = smooth(-0.18, 0.28, y)
    const twilight = smooth(-0.26, -0.025, y) * (1 - smooth(0.03, 0.38, y))
    const lamps = 1 - smooth(-0.09, 0.13, y)
    const dawn = smooth(-0.48, 0.48, x)
    this.cycle.set(day, twilight, lamps, dawn)

    // Shade, direct light and the horizon change separately. Keep blue
    // detail in shadows as the last low orange light falls on west faces.
    const blue = (1 - day) * (1 - twilight)
    const warm = twilight * (0.44 + 0.56 * day)
    const noon = day * (1 - twilight)
    this.haze.set(
      0.095 * blue + 0.8 * noon + (0.85 + 0.07 * dawn) * twilight,
      0.145 * blue + 0.927 * noon + (0.44 + 0.12 * dawn) * twilight,
      0.275 * blue + 0.957 * noon + (0.53 + 0.08 * dawn) * twilight,
    )
    this.fillTone.set(
      0.109 * blue + 0.41 * noon + 0.46 * warm,
      0.158 * blue + 0.59 * noon + 0.35 * warm,
      0.302 * blue + 0.76 * noon + 0.64 * warm,
    )
    this.keyTone.set(
      0.274 * blue + 1.21 * noon + 1.47 * warm,
      0.392 * blue + 1.12 * noon + (0.82 + 0.12 * dawn) * warm,
      0.607 * blue + 0.88 * noon + (0.45 + 0.14 * dawn) * warm,
    )

    // Give shaded foliage a cool edge in daylight. Open the lower tones
    // under moonlight so dark clothes and paths stay distinct from black.
    this.shadowGrade.set(
      0.15 * blue - 0.19 * noon - 0.045 * twilight,
      0.24 * blue - 0.045 * noon + 0.036 * twilight,
      0.18 * blue + 0.13 * noon + 0.20 * twilight,
    )
    this.highlightGrade.set(
      0.16 * blue + 0.095 * noon + 0.16 * twilight,
      0.065 * blue + 0.04 * noon + 0.065 * twilight,
      -0.08 * blue - 0.055 * noon - 0.09 * twilight,
    )
  }
}

const scenes = new WeakMap<Scene, Daylight>()

export function daylight(scene: Scene) {
  let light = scenes.get(scene)
  if (!light) {
    light = new Daylight()
    scenes.set(scene, light)
  }
  return light
}
