import type { Scene } from "@babylonjs/core/scene.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Boss, Hazard } from "../../../server/state.js"
import { bossSpecs, type BossEffect } from "../../../shared/bosses.js"
import { Geometry, TAU, type XYZ } from "../rendering/geometry.js"
import { shader, vertex } from "../rendering/shaders.js"
import { Sculpture, sides, timing } from "./art.js"
import { accents, cyclone, discharge, floor, halo, ray, shade, spinAngle, warning } from "./telegraphs.js"

const white = 0xfff8dc,
  fire = 0xff5b12,
  gold = 0xffc143,
  blue = 0x47faff
const burstSeconds = 0.59

// One translucent pass for projectiles, warnings and impact particles. A
// negative weight stores a particle's birth time, its normal the displacement.
// Static areas use the unit interval above 1 for a travelling pulse.
export function glowMaterial(scene: Scene) {
  const glow = shader(
    scene,
    "boss light",
    "precision highp float;" +
      vertex +
      `
    uniform float time;
    void main() {
      vec3 p=position;
      float alpha=color.a==0. ? .96 : color.a;
      if (color.a<0.) {
        float t=clamp((time+color.a+2.)/${burstSeconds},0.,1.);
        p+=normal*t*(2.-t);
        p.y-=.52*t*t;
        alpha=.92*(1.-smoothstep(.27,1.,t));
      } else if(color.a>1.) {
        alpha=(color.a-1.)*(.83+.17*sin(17.*normal.x-10.*time));
      }
      vColor=vec4(color.rgb,alpha);
      gl_Position=viewProjection*world*vec4(p,1.);
    }
  `,
    `precision highp float;
    varying vec4 vColor;
    void main(){ gl_FragColor=vColor; }
  `,
  )
  glow.alpha = 0.99
  return glow
}
type Glow = ReturnType<typeof glowMaterial>

function sparks(g: Geometry, r: number, h: number, count: number, tint: number, now: number) {
  for (let i = 0; i < count; i++) {
    const a = 2.4 * i,
      d = r * (0.39 + 0.61 * ((i * 0.161) % 1))
    const x = Math.sin(a) * d,
      z = Math.cos(a) * d,
      y = h * (0.25 + 0.75 * ((i * 0.532) % 1))
    const k = g.positions.length / 3
    const w = Math.max(0.016, Math.min(0.141, r * 0.041))
    const c = i % 3 ? tint : white
    g.tube([0, 0, 0], [x * 0.23, y * 0.28, z * 0.23], w, 0, c, 4)
    g.tube([0, 0, 0], [-x * 0.094, -y * 0.19, -z * 0.094], w, 0, c, 4)
    for (let p = k; p < g.positions.length / 3; p++) {
      g.normals[p * 3] = x
      g.normals[p * 3 + 1] = y
      g.normals[p * 3 + 2] = z
      g.colors[p * 4 + 3] = -now - 2
    }
  }
}

function wave(g: Geometry, event: BossEffect, now: number) {
  const r = event.radius,
    c = accents[event.boss]
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i <= 96; i++) {
      const a = (i * TAU) / 96,
        x = Math.sin(a),
        z = Math.cos(a)
      const d = r * (j ? 0.772 : 1)
      const h = 0.52 + 0.214 * Math.sin(i * 1.76)
      const point = (v: number, y: number, tint: number) =>
        g.point(x * v * 0.23, 0, z * v * 0.23, tint, x * v * 0.77, y, z * v * 0.77, -now - 2)
      const k = point(d - 1.1, h - 0.259, c)
      point(d - 0.31, h, white)
      point(d, h + 0.114, c)
      if (i) {
        g.quad(k - 3, k - 2, k + 1, k)
        g.quad(k - 2, k - 1, k + 2, k + 1)
      }
    }
  }
}

export function transient(event: BossEffect, glow: Glow, now: number) {
  const { at, kind, radius, boss, end } = event
  const tint = accents[boss]
  if (kind === "beam" && end) {
    const dx = end.x - at.x,
      dz = end.z - at.z
    const mesh = ray(Math.hypot(dx, dz), radius).mesh("lake beam", glow)
    mesh.position.set(at.x, at.y, at.z)
    mesh.rotation.y = Math.atan2(dx, dz)
    return { mesh, until: now + 0.33 }
  }
  const g = new Geometry()
  if (kind === "burn") sparks(g, 0.42, 1.18, 17, fire, now)
  else if (kind === "hit") sparks(g, radius, radius * 1.25, 11, white, now)
  else if (kind === "strike" || kind === "blast") {
    if (radius > 1) wave(g, event, now)
    sparks(g, Math.max(0.42, radius), Math.max(0.31, radius * 0.44), radius > 1 ? 48 : 9, tint, now)
  } else {
    const height = radius < 1 ? 1.63 : bossSpecs[boss].height
    sparks(g, radius * 1.63, height, 76, kind === "rage" ? fire : kind === "revive" ? gold : tint, now)
    wave(g, event, now)
  }
  const mesh = g.mesh("boss " + kind, glow)
  mesh.position.set(at.x, at.y, at.z)
  // GPU-driven shards can be metres away from the initial geometry.
  mesh.alwaysSelectAsActiveMesh = true
  return { mesh, until: now + burstSeconds }
}

export function projectile(hazard: Hazard, glow: Glow) {
  const g = new Sculpture()
  if (hazard.kind === "bullet") {
    g.tube([0, 0, 0.202], [0, 0, -3.1], 0.086, 0, white, 5, 0.04, 0.987)
    g.tube([0, 0, 0.089], [0, 0, -2.087], 0.128, 0, gold, 5, 0.018, 0.638)
  } else if (hazard.kind === "missile") {
    g.tube([0, 0, -0.58], [0, 0, 0.469], 0.183, 0.208, 0x364655, 10)
    g.tube([0, 0, 0.409], [0, 0, 0.894], 0.218, 0, fire, 10)
    g.tube([0, 0, -0.56], [0, 0, -2.25], 0.239, 0, fire, 8, 0.025, 0.877)
    g.tube([0, 0, -0.52], [0, 0, -1.428], 0.154, 0, white, 8)
    for (const s of sides) {
      g.tube([0, 0, -0.146], [s * 0.404, 0, -0.692], 0.126, 0, gold, 4)
      g.tube([0, 0, -0.146], [0, s * 0.404, -0.692], 0.126, 0, gold, 4)
    }
  } else {
    const bolt = hazard.kind === "bolt"
    g.oval([0, 0, 0], [0.533, 0.533, 0.571], bolt ? blue : gold, 10, 0.56)
    for (let j = 0; j < 7; j++) {
      const a = (j * TAU) / 7,
        x = 0.423 * Math.sin(a),
        y = 0.423 * Math.cos(a)
      g.curve(
        [
          [x * 0.45, y * 0.45, 0.282, 0.126],
          [x, y, -0.316, 0.175],
          [x - y * 0.52, y + x * 0.52, -1.067, 0.119],
          [0.63 * x - y, 0.63 * y + x, -1.66 - 0.284 * (j % 3), 0],
        ],
        bolt ? 0x71afff : fire,
        5,
        0.832,
      )
    }
    g.oval([0, 0, 0.221], [0.264, 0.264, 0.331], white, 9, 0.846)
  }
  return g.mesh("hostile " + hazard.kind, glow)
}

// Drape the shadow over the local surface, including the bank of the lake.
// Cache its relief until the boss moves or changes heading. Vertical motion
// stays independent, so a leap never pulls the shadow off the field.
function contactShadow(root: TransformNode, kind: Boss["kind"], glow: Glow) {
  const g = shade(kind)
  const mesh = g.mesh("boss shadow", glow, root)
  const vertices = new Float32Array(g.positions)
  mesh.setVerticesData("position", vertices, true)
  let lastX = Infinity,
    lastZ = Infinity,
    lastYaw = Infinity,
    ground = 0
  return () => {
    const { x, y, z } = root.position,
      yaw = root.rotation.y
    if (Math.abs(x - lastX) + Math.abs(z - lastZ) > 0.62 || Math.abs(lastYaw - yaw) > 0.22) {
      const c = Math.cos(yaw),
        s = Math.sin(yaw)
      ground = floor(kind, x, z)
      for (let i = 0; i < vertices.length; i += 3) {
        const u = x + c * vertices[i] + s * vertices[i + 2]
        const v = z - s * vertices[i] + c * vertices[i + 2]
        const rise = floor(kind, u, v) - ground
        // Avoid throwing fragments of a street shadow onto adjacent roofs.
        vertices[i + 1] = Math.abs(rise) > 1.21 ? 0 : rise
      }
      mesh.updateVerticesData("position", vertices, true)
      lastX = x
      lastZ = z
      lastYaw = yaw
    }
    mesh.position.y = ground - y + (kind === "maiden" ? 0.184 : 0.103)
  }
}

// Persistent casts are rebuilt from replicated state, so joining mid-sweep
// still shows the live beam and arriving mid-leap shows the landing site.
export function bossFx(root: TransformNode, boss: Boss, glow: Glow) {
  const spec = bossSpecs[boss.kind]
  const shadow = contactShadow(root, boss.kind, glow)
  let marker: Mesh | undefined, beam: Mesh | undefined, veil: Mesh | undefined, charge: Mesh | undefined
  let move: Boss["move"] | undefined
  let elapsed = 0
  function update(b: Boss, time: number) {
    shadow()
    if (move !== b.move || elapsed > b.progress) {
      marker?.dispose()
      charge?.dispose()
      beam?.dispose()
      marker = charge = beam = undefined
      move = b.move
    }
    elapsed = b.progress
    const preparing = b.progress < b.windup
    const alert = b.radius > 0 && (preparing || b.move === "leap") && b.move !== "revive"
    if (alert && !marker) {
      const g = warning(b)
      if (g.indices.length) {
        marker = g.mesh(b.move + " warning", glow)
        marker.position.set(b.x, b.y, b.z)
      }
    }
    if (marker && !alert) {
      marker.dispose()
      marker = undefined
    }
    // Grounded fighters telegraph with their arms. Reserve the charged orb
    // for the spirit's low emitter and the fire gathering below the beak.
    if (preparing && (b.kind === "maiden" || b.move === "flame")) {
      if (!charge) {
        const h = b.kind === "maiden" ? 0.47 : 1.78
        const g = new Geometry()
        g.oval([0, 0, 0], [1.11, 1.11, 1.11], accents[b.kind], 10, 0.19)
        for (let i = 0; i < 10; i++) {
          const a = (i * TAU) / 10
          const tip: XYZ = [Math.sin(a) * 1.87, Math.cos(a) * 1.87, 0]
          g.tube([0, 0, 0], tip, 0.211, 0, accents[b.kind], 4, 0.09, 0.934)
        }
        g.oval([0, 0, 0], [0.56, 0.56, 0.56], white, 10, 0.87)
        charge = g.mesh("charged core", glow, root)
        charge.position.set(0, h, spec.radius * 0.72)
      }
      charge.rotation.z = time * 3.683
      charge.scaling.setAll(0.116 + 0.407 * (b.progress / b.windup))
    } else if (charge) {
      charge.dispose()
      charge = undefined
    }
    if (!preparing && b.move === "sweep") {
      beam ??= ray(Math.hypot(b.tx - b.x, b.tz - b.z), b.radius).mesh("rotating beam", glow, root)
      beam.position.y = 0.47
      beam.rotation.y = b.yaw - root.rotation.y
      beam.rotation.z = time * 9.3
    } else if (!preparing && b.move === "spin") {
      const { fire, hold } = timing(b)
      beam ??= cyclone(b.radius).mesh("blade trails", glow, root)
      beam.position.y = 3.14
      beam.rotation.y = spinAngle(fire) - 0.34 * hold
      beam.scaling.setAll(Math.max(0.01, hold))
    } else if (!preparing && b.move === "pulse") {
      beam ??= discharge(b.radius).mesh("electric field", glow, root)
      beam.rotation.y = time * 4.1
      beam.scaling.y = 0.83 + 0.17 * Math.sin(63 * time)
    }
    const aura = b.immune || b.enraged || b.revived
    if (aura) {
      veil ??= halo(
        b.enraged ? fire : b.kind === "phoenix" ? gold : blue,
        spec.radius * 1.031,
        spec.height,
        14,
      ).mesh("boss aura", glow, root)
      veil.rotation.y = time * (b.immune ? 2.13 : 1.143)
      veil.position.y = 0.178 * Math.sin(time * 3.32)
    } else if (veil) {
      veil.dispose()
      veil = undefined
    }
  }
  return { update, dispose: () => marker?.dispose() }
}
