import type { Material } from "@babylonjs/core/Materials/material.js"
import { Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import type { WorldState } from "../../../../server/state.js"
import { mallX, mallZ } from "../../../../shared/moa/site.js"
import { ballRadius, roofY } from "../../../../shared/moa/sky.js"
import { Geometry } from "../../rendering/geometry.js"

// Truncating the twelve vertices of an icosahedron gives a stitched ball
// with twenty white hexagons and twelve navy pentagons.
export function footballGeometry() {
  const g = new Geometry()
  const roots: Vector3[] = []
  const phi = (1 + Math.sqrt(5)) / 2
  for (const x of [-1, 1])
    for (const y of [-phi, phi]) {
      roots.push(new Vector3(x, y, 0), new Vector3(0, x, y), new Vector3(y, 0, x))
    }
  function neighbors(i: number, j: number) {
    return i !== j && Vector3.DistanceSquared(roots[i], roots[j]) < 4.01
  }
  function cut(i: number, j: number) {
    return roots[i].scale(2).add(roots[j]).normalize()
  }
  function panel(ring: Vector3[], color: number) {
    const center = ring.reduce((sum, p) => sum.addInPlace(p), Vector3.Zero()).normalize()
    const normal = Vector3.Cross(ring[0].subtract(center), ring[1].subtract(center))
    if (Vector3.Dot(normal, center) > 0) ring.reverse()
    function vertex(n: Vector3, r: number) {
      return g.point(n.x * r, n.y * r, n.z * r, color, n.x, n.y, n.z)
    }
    const k = vertex(center, ballRadius)
    for (const n of ring) vertex(n, ballRadius * 0.96)
    for (let i = 0; i < ring.length; i++) g.indices.push(k, k + 1 + i, k + 1 + ((i + 1) % ring.length))
  }
  for (const i of roots.keys()) {
    const adjacent = Array.from(roots.keys()).filter((j) => neighbors(i, j))
    const order = [adjacent[0]]
    while (order.length < 5) {
      const next = adjacent.find((j) => neighbors(order.at(-1)!, j) && !order.includes(j))
      if (next === undefined) throw new Error("Disconnected football panel")
      order.push(next)
    }
    panel(
      order.map((j) => cut(i, j)),
      0x101e35,
    )
    for (const j of adjacent)
      for (const k of adjacent) {
        if (i < j && j < k && neighbors(j, k))
          panel([cut(i, j), cut(j, i), cut(j, k), cut(k, j), cut(k, i), cut(i, k)], 0xfffdf4)
      }
  }
  return g
}

export function createFootball(material: Material) {
  const ball = footballGeometry().mesh("Sky football", material)
  const g = new Geometry()
  g.oval([0, 0, 0], [ballRadius, 0.009, ballRadius], 0x1c5534, 9)
  const shadow = g.mesh("Sky football shadow", material)
  const floor = roofY + 0.082
  let active = false
  ball.setEnabled(false)
  shadow.setEnabled(false)
  ball.rotationQuaternion = Quaternion.Identity()
  return (x: number, z: number, state: WorldState, blend: number) => {
    const { footballU: u, footballV: v, footballLift: h } = state
    const visible = Math.abs(x - mallX) < 178 && Math.abs(z - mallZ) < 198
    if (!visible && !active) return
    if (visible !== active) {
      ball.setEnabled(visible)
      shadow.setEnabled(visible)
      active = visible
      if (!visible) return
      ball.position.set(mallX + u, floor + ballRadius + h, mallZ + v)
    }
    const deltaX = mallX + u - ball.position.x,
      deltaZ = mallZ + v - ball.position.z
    const distance = Math.hypot(deltaX, deltaZ)
    if (distance > 5 || (!u && !v && !h)) {
      ball.position.set(mallX + u, floor + ballRadius + h, mallZ + v)
    } else if (distance > 0.0001 || Math.abs(ball.position.y - floor - ballRadius - h) > 0.0001) {
      ball.position.x += blend * deltaX
      ball.position.z += blend * deltaZ
      ball.position.y += blend * (floor + ballRadius + h - ball.position.y)
      if (distance > 0.0001) {
        const spin = Quaternion.RotationAxis(
          new Vector3(deltaZ, 0, -deltaX).normalize(),
          (blend * distance) / ballRadius,
        )
        ball.rotationQuaternion = spin.multiply(ball.rotationQuaternion!).normalize()
      }
    }
    shadow.position.set(ball.position.x, floor, ball.position.z)
    shadow.scaling.setAll(1 / (1 + h))
  }
}
