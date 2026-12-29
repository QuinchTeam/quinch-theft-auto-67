import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Player } from "../../../server/state.js"
import type { Position } from "../../../shared/actions.js"
import { healHeight, healRadius, maxHealth, recallMs, type BeaconView } from "../../../shared/battle.js"
import { footing } from "../../../shared/surfaces.js"
import { Frame } from "../rendering/frame.js"
import { Geometry, TAU } from "../rendering/geometry.js"
import { timed } from "./ranged.js"

const mint = 0x58ffa6,
  ice = 0xebfff5,
  blue = 0x45ccff,
  gold = 0xffdb83

// Sample once per beacon. Follow sloping streets and leave gaps over drops
// instead of projecting the recovery zone onto the floor below a balcony.
function perimeter(home: Position, glow: Material) {
  const g = new Geometry()
  const count = 64
  for (let i = 0; i < count; i++) {
    const a = (TAU * i) / count
    const x = Math.cos(a),
      z = Math.sin(a)
    const px = home.x + x * healRadius,
      pz = home.z + z * healRadius
    const y = footing(px, pz, undefined, home.y)
    if (Math.abs(y - home.y) > healHeight) continue
    const k = g.positions.length / 3
    const length = i % 4 ? 0.14 : 0.22
    for (const t of [-length, length]) {
      const u = px - z * t,
        v = pz + x * t
      g.point(u, y + 0.085, v, ice, 0, 1, 0, -0.95)
      g.point(u - x * 0.075, y + 0.085, v - z * 0.075, mint, 0, 1, 0, -0.88)
      g.point(u - x * 0.24, y + 0.085, v - z * 0.24, mint, 0, 1, 0, -0.01)
    }
    g.quad(k, k + 1, k + 4, k + 3)
    g.quad(k + 1, k + 2, k + 5, k + 4)
  }
  return g.indices.length ? g.mesh("healing range", glow) : undefined
}

// One draw for each rising group. The pixels stay square from any heading.
function crosses() {
  const g = new Geometry()
  const f = new Frame(g)
  for (let i = 0; i < 6; i++) {
    const x = (i % 2 ? 1 : -1) * (0.37 + 0.086 * i)
    const y = 0.06 + ((i * 0.47) % 0.76)
    const z = ((i % 3) - 1) * 0.34
    const s = i === 1 || i === 4 ? 0.074 : 0.047
    f.panel(x, y - 0.5 * s, z, 3 * s, s, mint, -1)
    f.panel(x, y - 1.5 * s, z, s, 3 * s, mint, -1)
    f.panel(x, y - 0.5 * s, z - 0.004, s, s, ice, -1)
    f.panel(x * 1.2, y + 0.25, z, s / 2, s / 2, ice, -0.8)
  }
  return g
}

// Broken bands leave sightlines open during the windup. The floor markings
// and the upward spirals counter-rotate around the same vertical axis.
function circle(color: number) {
  const g = new Geometry()
  for (let i = 0; i < 12; i++) {
    const start = (i * TAU) / 12
    for (let j = 0; j <= 7; j++) {
      const a = start + j * 0.063,
        x = Math.cos(a),
        z = Math.sin(a)
      const spike = j === 3 && i % 3 === 0 ? 0.18 : 0
      const k = g.point(x, 0, z, color, 0, 1, 0, -0.14)
      g.point(x * 0.95, 0.012, z * 0.95, ice, 0, 1, 0, -0.92)
      g.point(x * (0.9 - spike), 0, z * (0.9 - spike), color, 0, 1, 0, -0.67)
      g.point(x * 0.65, 0, z * 0.65, color, 0, 1, 0, -0.015)
      if (j) for (let p = 0; p < 3; p++) g.quad(k - 4 + p, k - 3 + p, k + 1 + p, k + p)
    }
  }
  return g
}

function helix() {
  const g = new Geometry()
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j <= 32; j++) {
      const t = j / 32,
        a = TAU * (i / 3 + t * 0.74)
      const r = 0.63 + 0.2 * Math.cos(t * TAU)
      const x = r * Math.cos(a),
        z = r * Math.sin(a),
        y = t * 2.65
      const w = Math.sin(Math.PI * t)
      const k = g.point(x, y, z, mint, 0, 1, 0, -0.025)
      g.point(x, y + 0.153 * w, z, blue, 0, 1, 0, -0.72)
      g.point(x, y + 0.19 * w, z, ice, 0, 1, 0, -0.94)
      if (j) {
        g.quad(k - 3, k - 2, k + 1, k)
        g.quad(k - 2, k - 1, k + 2, k + 1)
      }
      if (j % 4 === 2) g.oval([x, y + 0.24, z], [0.04, 0.084, 0.04], gold, 4, -0.99)
    }
  }
  for (let i = 0; i < 18; i++) {
    const x = Math.cos(i * 2.4) * 0.78,
      z = Math.sin(i * 2.4) * 0.78
    g.tube([x, 0, z], [x, 1.2 + (1.75 * (i % 5)) / 4, z], 0.025, 0.005, blue, 4, -0.01, -0.87)
  }
  return g
}

export function beaconEffects(glow: Material) {
  let zone: { key: number; mesh?: Mesh } | undefined
  const returns = new WeakMap<TransformNode, { floor: Mesh; strands: Mesh }>()
  const nextHeal = new WeakMap<TransformNode, number>()
  const pulses = new Set<{
    mesh: Mesh
    start: number
    life: number
    animate: (mesh: Mesh, t: number) => void
  }>()

  function pulse(
    g: Geometry,
    name: string,
    start: number,
    life: number,
    animate: (mesh: Mesh, t: number) => void,
    parent?: TransformNode,
  ) {
    const mesh = timed(g, start, life, 0.38).mesh(name, glow, parent)
    pulses.add({ mesh, start, life, animate })
    return mesh
  }

  function range(visible: BeaconView[], hero: Position, health: number, capacity = maxHealth) {
    const home = visible.find((b) => b.mine)
    if (zone && zone.key !== home?.key) {
      zone.mesh?.dispose()
      zone = undefined
    }
    const show =
      home &&
      health < capacity &&
      Math.abs(hero.y - home.y) <= healHeight &&
      Math.hypot(hero.x - home.x, hero.z - home.z) < healRadius * 2.5
    if (!zone && show) zone = { key: home.key, mesh: perimeter(home, glow) }
    if (zone?.mesh) zone.mesh.isVisible = !!show
  }

  function follow(root: TransformNode, p: Pick<Player, "healing" | "recallMs">, now: number) {
    if (p.healing && now >= (nextHeal.get(root) ?? 0)) {
      nextHeal.set(root, now + 0.43)
      pulse(
        crosses(),
        "healing pixels",
        now,
        0.9,
        (mesh, t) => {
          const eye = root.getScene().activeCamera?.globalPosition
          if (eye)
            mesh.rotation.y = Math.atan2(root.position.x - eye.x, root.position.z - eye.z) - root.rotation.y
          mesh.position.y = 0.12 + 1.67 * t
          mesh.scaling.setAll(0.85 + 0.16 * Math.sin(t * Math.PI))
        },
        root,
      )
      pulse(
        circle(mint),
        "healing pulse",
        now,
        0.72,
        (mesh, t) => {
          mesh.scaling.setAll(0.35 + 1.13 * t)
          mesh.rotation.y = -t
          mesh.position.y = 0.085 + 0.16 * t
        },
        root,
      )
    }
    let gate = returns.get(root)
    if (!p.recallMs) {
      if (gate) {
        gate.floor.dispose()
        gate.strands.dispose()
        returns.delete(root)
      }
      return
    }
    if (!gate) {
      gate = {
        floor: circle(blue).mesh("recall circle", glow, root),
        strands: helix().mesh("recall strands", glow, root),
      }
      returns.set(root, gate)
    }
    const t = 1 - p.recallMs / recallMs
    const spin = now * 2.1 + 4.7 * t * t
    gate.floor.position.y = 0.09
    gate.floor.scaling.setAll(1.32 - 0.46 * t)
    gate.floor.rotation.y = spin
    gate.strands.rotation.y = -spin
    gate.strands.scaling.set(1.1 - t * 0.44, 0.16 + 0.94 * t, 1.1 - t * 0.44)
  }

  function flash(at: Position, now: number, arriving: boolean) {
    // A world-space afterimage stays at the origin while the traveler and
    // camera snap to the destination. No trail joins the two locations.
    const ring = pulse(circle(arriving ? gold : blue), "recall ripple", now, 0.68, (mesh, t) => {
      mesh.rotation.y = t * 1.3
      mesh.scaling.setAll(0.47 + 2.06 * (1 - (1 - t) ** 3))
    })
    ring.position.set(at.x, at.y + 0.11, at.z)
    const light = pulse(helix(), "recall flash", now, 0.52, (mesh, t) => {
      const width = arriving ? 0.35 + 1.1 * t : 0.91 - 0.9 * t
      mesh.rotation.y = 3.7 * t
      mesh.scaling.set(width, arriving ? 1.2 - t : 1 + 0.7 * t, width)
    })
    light.position.set(at.x, at.y, at.z)
  }

  function update(now: number) {
    for (const pulse of pulses) {
      const t = (now - pulse.start) / pulse.life
      if (t >= 1 || pulse.mesh.isDisposed()) {
        pulse.mesh.dispose()
        pulses.delete(pulse)
      } else pulse.animate(pulse.mesh, t)
    }
  }
  return { range, follow, flash, update }
}
