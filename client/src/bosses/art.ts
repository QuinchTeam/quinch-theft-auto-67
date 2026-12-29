import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Scene } from "@babylonjs/core/scene.js"
import type { Boss } from "../../../server/state.js"
import { smooth } from "../../../shared/geography.js"
import { Geometry, TAU, type XYZ } from "../rendering/geometry.js"
import { pixelGrain, pixelProjection, tilePixels } from "../rendering/pixels.js"
import { common, shader, vertex } from "../rendering/shaders.js"
import { bindHitFlash, hitTint } from "../rendering/hit-flash.js"

export const sides = [-1, 1] as const
export type Pose = (boss: Boss, time: number, dt: number, speed: number) => void

// The paint stays in each joint's bind coordinates as it moves. The fourth
// channel selects luminous inlays, so the eyes stay bright in silhouette.
export function bossPaint(scene: Scene) {
  const material = shader(
    scene,
    "boss paint",
    common +
      vertex +
      `
    varying vec3 rest;
    void main() {
      rest = position * length(world[0].xyz);
      vec4 p = world * vec4(position,1.);
      vPosition = p.xyz;
      vNormal = normalize(mat3(world)*normal);
      vColor = color;
      gl_Position = viewProjection*p;
    }
  `,
    common +
      pixelProjection +
      hitTint +
      `
    varying vec3 rest, vPosition, vNormal;
    varying vec4 vColor;
    uniform sampler2D paint;
    uniform vec3 phase;
    void main() {
      vec2 plane = surfacePlane(rest);
      vec4 grain = texture2D(paint, plane/${tilePixels}.)-.5;
      float fleck = dot(grain, vec4(.13,.13,.105,.11));
      vec2 d = pixelOffset(plane);
      vec3 n = normalize(vNormal + clamp(dFdx(vNormal)*d.x+dFdy(vNormal)*d.y,vec3(-.16),vec3(.16)));
      float key = dot(n,sun);
      float rim = pow(1.-min(1.,abs(dot(n,normalize(cameraPosition-vPosition)))),3.);
      float band = .14 + .5*smoothstep(-.16,-.08,key+fleck*.3) + .36*smoothstep(.58,.66,key);
      float ember = vColor.a;
      vec3 ink = vColor.rgb * (1.+fleck);
      vec3 col = ink * mix(vec3(.51,.54,.73),vec3(1.19,1.11,1.),band);
      col *= mix(vec3(1.),ambientTint(),.67);
      col += vec3(.09,.14,.22)*rim;
      col = mix(col,ink*(1.16+.09*sin(5.*time)),ember);
      // Overdrive scorches cool armor and skin. The spirit turns opalescent
      // while immune. Rebirth shifts scarlet feathers to a hot gold core.
      col = mix(col,col*vec3(1.12,.51,.53)+vec3(1.,.23,.025)*(.24+rim*.53+ember*.53),phase.x*.87);
      col = mix(col,col*.52+vec3(.32,.86,1.)*(.51+.75*rim+.08*sin(14.*rest.y-5.*time)),phase.y);
      col = mix(col,col*vec3(1.,.92,.63)+vec3(.47,.55,.18)*(ink.r+rim+.42*ember),phase.z);
      col = tintHit(col, rim);
      gl_FragColor = vec4(mist(col,vPosition),1.);
    }
  `,
  )
  material.setTexture("paint", pixelGrain(scene))
  bindHitFlash(material)
  const phase = new Vector3()
  return {
    material,
    update(boss: Boss, time: number) {
      phase.set(+boss.enraged, +(boss.kind === "maiden" && boss.immune), +boss.revived)
      material.setVector3("phase", phase)
      material.setFloat("time", time)
      if (scene.activeCamera) material.setVector3("cameraPosition", scene.activeCamera.globalPosition)
    },
  }
}

type Knot = [x: number, y: number, z: number, radius: number, color?: number]

export class Sculpture extends Geometry {
  // Carry the cross section around a bend without a visible joint or a
  // twist. A change of color at a knot paints a band around the whole form.
  curve(knots: Knot[], color: number, segments = 7, light = 0) {
    let radial: Vector3 | undefined
    for (let i = 0; i < knots.length; i++) {
      const [x, y, z, r, c = color] = knots[i]
      const a = knots[Math.max(0, i - 1)],
        b = knots[Math.min(knots.length - 1, i + 1)]
      const axis = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
      radial ??= Math.abs(axis.y) > 0.92 ? Vector3.Right() : Vector3.Up()
      const tangent = Vector3.Cross(axis, radial).normalize()
      radial = Vector3.Cross(tangent, axis)
      for (let j = 0; j <= segments; j++) {
        const t = (TAU * j) / segments
        const n = radial.scale(Math.cos(t)).addInPlace(tangent.scale(Math.sin(t)))
        const k = this.point(x + r * n.x, y + r * n.y, z + r * n.z, c, n.x, n.y, n.z, light)
        if (i && j) this.quad(k - segments - 2, k - segments - 1, k, k - 1)
      }
    }
  }

  // Circular settings for a rivet, eye, jewel or exhaust facing forward.
  disc(x: number, y: number, z: number, r: number, tint: number, light = 0, sides = 12) {
    this.tube([x, y, z], [x, y, z + 0.012], r, 0, tint, sides, light, light)
  }

  // Flat-faced armor with a short bevel along the perimeter.
  plate(contour: [number, number][], z: number, depth: number, color: number, edge: number, light = 0) {
    const x = contour.reduce((v, p) => v + p[0], 0) / contour.length
    const y = contour.reduce((v, p) => v + p[1], 0) / contour.length
    const center = this.point(x, y, z, color, 0, 0.18, 1, light)
    const back = this.point(x, y, z - depth, edge, 0, 0, -1)
    for (let i = 0; i <= contour.length; i++) {
      const [u, v] = contour[i % contour.length]
      const k = this.point(x + (u - x) * 0.89, y + (v - y) * 0.89, z, color, 0, 0.18, 1, light)
      this.point(u, v, z - depth * 0.22, edge, u - x, v - y, 0.35, light)
      this.point(u, v, z - depth, edge, u - x, v - y, 0)
      if (i) {
        this.indices.push(center, k - 3, k, back, k + 2, k - 1)
        this.quad(k - 3, k - 2, k + 1, k)
        this.quad(k - 2, k - 1, k + 2, k + 1)
      }
    }
  }
}

export function sculpt(material: Material) {
  return (parent: TransformNode, name: string, at: XYZ, build: (g: Sculpture) => void) => {
    const g = new Sculpture()
    build(g)
    const mesh = g.mesh(name, material, parent)
    mesh.position.set(...at)
    return mesh
  }
}
export type Part = ReturnType<typeof sculpt>

export function timing(boss: Boss) {
  const start = boss.windup
  const t = boss.progress
  return {
    load: start > 0 ? smooth(0, start * 0.8, t) : 1,
    fire: start < 1 ? Math.max(0, (t - start) / (1 - start)) : 0,
    hold: 1 - smooth(start + (1 - start) * 0.58, 1, t),
  }
}

// Two equal segments solve the knee bend in the sagittal plane. Feed the
// foot a linear stance path and an arcing recovery as the hip moves over it.
export function plant(
  thigh: TransformNode,
  calf: TransformNode,
  foot: TransformNode,
  height: number,
  reach: number,
) {
  const bend = Math.acos(Math.min(1, Math.hypot(height, reach) / (-2 * calf.position.y)))
  thigh.rotation.x = -Math.atan2(reach, height) - bend
  calf.rotation.x = bend * 2
  foot.rotation.x = -thigh.rotation.x - calf.rotation.x
}
