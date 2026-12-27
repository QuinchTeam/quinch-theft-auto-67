import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import type { Position } from "../../../../shared/actions.js"
import { beaconHealth, beaconRange, type BeaconView } from "../../../../shared/battle.js"
import { smooth } from "../../../../shared/geography.js"
import { Geometry, TAU, type XYZ } from "../../rendering/geometry.js"
import { light, metal } from "../../rendering/frame.js"

function relay(m: Material, mine: boolean) {
  const stone = new Geometry(),
    glass = new Geometry()
  const brass = 0xc79252,
    iron = 0x17303b,
    enamel = 0x2d5866
  const glow = mine ? 0x42ffe2 : 0xff7450
  stone.loft(
    [
      [-0.26, 0.42, 0.42],
      [0.06, 0.54, 0.54],
      [0.16, 0.49, 0.49],
      [0.19, 0.4, 0.4],
    ],
    iron,
    12,
    metal,
  )
  stone.loft(
    [
      [0.085, 0.538, 0.538],
      [0.12, 0.524, 0.524],
    ],
    brass,
    12,
    metal,
  )
  stone.loft(
    [
      [0.18, 0.34, 0.34],
      [0.31, 0.29, 0.29],
      [0.35, 0.13, 0.13],
    ],
    enamel,
    8,
    metal,
  )
  stone.loft(
    [
      [0.32, 0.265, 0.265],
      [0.36, 0.22, 0.22],
    ],
    glow,
    8,
    light,
  )
  for (let i = 0; i < 6; i++) {
    const angle = (TAU * i) / 6
    const at = (r: number, y: number): XYZ => [r * Math.cos(angle), y, r * Math.sin(angle)]
    stone.tube(at(0.39, 0.16), at(0.43, 0.37), 0.081, 0.062, brass, 5, metal, metal)
    stone.tube(at(0.43, 0.37), at(0.32, 0.64), 0.064, 0.03, iron, 5, metal, metal)
    stone.tube(at(0.32, 0.64), at(0.31, 0.68), 0.032, 0.022, glow, 5, light, light)
    glass.tube(at(0.33, 0.87), at(0.33, 0.99), 0.013, 0.024, glow, 4, light, light)
  }
  // A bright core between two faceted caps. The rotor spins independently
  // of the six feet so the deployed relay stays anchored on a hillside.
  glass.loft(
    [
      [0.49, 0.009, 0.009],
      [0.88, 0.235, 0.235],
      [0.95, 0.235, 0.235],
      [1.46, 0.009, 0.009],
    ],
    glow,
    6,
    light,
  )
  glass.loft(
    [
      [0.85, 0.242, 0.242],
      [0.906, 0.267, 0.267],
      [0.962, 0.242, 0.242],
    ],
    brass,
    6,
    metal,
  )
  glass.loft(
    [
      [1.09, 0.2, 0.2],
      [1.16, 0.154, 0.154],
      [1.27, 0.111, 0.111],
    ],
    enamel,
    6,
    metal,
  )
  const base = stone.mesh("spawn relay", m)
  const crystal = glass.mesh("locator crystal", m, base)
  return { base, crystal }
}

export function beacons(material: Material) {
  const active = new Map<number, { base: Mesh; crystal: Mesh }>()
  return (visible: BeaconView[], hero: Position, time: number) => {
    const distance = (p: Position) => Math.hypot(p.x - hero.x, p.y - hero.y, p.z - hero.z)
    for (const [key, model] of active) {
      if (visible.some((b) => b.key === key && distance(b) < beaconRange + 7)) continue
      model.base.dispose()
      active.delete(key)
    }
    for (const point of visible) {
      const gap = distance(point)
      if (gap >= beaconRange + 7) continue
      let model = active.get(point.key)
      if (!model) {
        model = relay(material, point.mine)
        model.base.position.set(point.x, point.y, point.z)
        active.set(point.key, model)
      }
      // Keep the owner's feet clear on respawn. Opponents always see
      // the whole target, even when someone stands right on top of it.
      const rise = point.mine ? smooth(0.18, 0.96, gap) : 1
      model.base.scaling.y = 0.1 + 0.9 * rise
      model.crystal.setEnabled(rise > 0.1)
      const damaged = 1 - point.health / beaconHealth
      model.crystal.position.y = 0.05 * Math.sin(time * 3) - 0.14 * damaged
      model.crystal.rotation.y = time * 1.8
      model.crystal.rotation.z = damaged * 0.16 * Math.sin(time * 6)
    }
  }
}
