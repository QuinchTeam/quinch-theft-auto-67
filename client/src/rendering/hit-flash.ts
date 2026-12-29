import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js"
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh.js"
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"

// Players share one paint material, as do the phoenix's fledglings. Bind
// the individual victim's pulse for each mesh without cloning materials.
const pulses = new WeakMap<AbstractMesh, number>()

export function flashHit(root: TransformNode, time: number, shield = false) {
  const until = (time + 0.36) * (shield ? -1 : 1)
  for (const mesh of root.getChildMeshes()) pulses.set(mesh, until)
}

export function bindHitFlash(material: ShaderMaterial) {
  material.setFloat("hitUntil", 0)
  material.onBindObservable.add((mesh) => {
    material.getEffect().setFloat("hitUntil", pulses.get(mesh) ?? 0)
  })
}

export const hitTint = `
  uniform float hitUntil;
  vec3 tintHit(vec3 color, float rim) {
    float fade = smoothstep(0., .30, abs(hitUntil) - time);
    vec3 tint = hitUntil < 0. ? vec3(.55, .90, 1.) : vec3(1., .065, .045);
    return mix(color, tint + color * .26, fade * (.34 + .22 * rim));
  }
`
