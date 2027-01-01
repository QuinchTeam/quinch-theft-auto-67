import type { Plane } from "@babylonjs/core/Maths/math.plane.js"
import type { Position } from "../../../../../shared/actions.js"

// Keep a little extra past each side of the image. A small camera movement
// then costs four plane comparisons, not a walk through thousands of roots.
export class PlantView {
  private sides = new Float64Array(16)
  private pad: number
  private ready = false

  constructor(private reach: number) {
    this.pad = 0.1 * reach
  }

  update(planes: Plane[], focus: Position, dirty: boolean) {
    // Near and far are already bounded by the ring. Measure the other four
    // planes relative to the last survey, so distant map coordinates cancel.
    const s = this.sides
    if (this.ready && !dirty) {
      let covered = true
      for (let i = 0; i < 16; i += 4) {
        const { normal: n, d } = planes[2 + i / 4]
        const shift = n.x * focus.x + n.y * focus.y + n.z * focus.z + d - s[i + 3]
        // On a ball of radius reach, this bounds the increase in signed
        // distance for every omitted root, even while orbiting or zooming.
        const turn = Math.hypot(n.x - s[i], n.y - s[i + 1], n.z - s[i + 2])
        if (shift + this.reach * turn >= this.pad) {
          covered = false
          break
        }
      }
      if (covered) return false
    }
    for (let i = 0; i < 16; i += 4) {
      const { normal: n, d } = planes[2 + i / 4]
      s[i] = n.x
      s[i + 1] = n.y
      s[i + 2] = n.z
      s[i + 3] = n.x * focus.x + n.y * focus.y + n.z * focus.z + d
    }
    this.ready = true
    return true
  }

  includes(x: number, y: number, z: number, radius: number) {
    const s = this.sides
    for (let i = 0; i < 16; i += 4)
      if (s[i] * x + s[i + 1] * y + s[i + 2] * z + s[i + 3] < -this.pad - radius) return false
    return true
  }
}

// The fan can cross an image edge while its root is outside. Bound its
// rotated footprint, slope, quadratic ground bend, wind and foot pressure.
export function plantRadius(positions: number[]) {
  let footprint = 0,
    height = 0
  for (let i = 0; i < positions.length; i += 3) {
    footprint = Math.max(footprint, Math.hypot(positions[i], positions[i + 2]))
    height = Math.max(height, Math.abs(positions[i + 1]))
  }
  return (matrix: number[], i: number) => {
    const width = footprint * (Math.abs(matrix[i]) + Math.abs(matrix[i + 2]))
    const shear = footprint * (Math.abs(matrix[i + 1]) + Math.abs(matrix[i + 9]))
    const bend = width * width * Math.max(Math.abs(matrix[i + 3]), Math.abs(matrix[i + 11]))
    return width + shear + bend + (height + 0.38) * matrix[i + 5]
  }
}
