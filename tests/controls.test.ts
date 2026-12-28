import assert from "node:assert/strict"
import { test } from "node:test"
import { cameraReach } from "../client/src/camera/collision.js"
import {
  viewAngles,
  followOrbit,
  orbitFrame,
  INITIAL_ALPHA,
  INITIAL_BETA,
  walkDirection,
} from "../client/src/camera/orbit.js"
import { arrowVelocity } from "../shared/actions.js"
import { atMall, basement } from "../shared/moa/site.js"
import { ceiling } from "../shared/passages.js"
import { elevation, trees } from "../shared/terrain.js"
import { readDirection } from "../server/movement.js"

test("the starting camera preserves movement along the island axes", () => {
  assert.deepEqual(walkDirection(1, 0, INITIAL_ALPHA), { x: 1, z: 0 })
  assert.deepEqual(walkDirection(0, 1, INITIAL_ALPHA), { x: 0, z: 1 })
})

test("the center ray preserves the original view and follows both orbit axes", () => {
  assert.equal(viewAngles(INITIAL_ALPHA, INITIAL_BETA).pitch, INITIAL_BETA - Math.PI / 2)
  for (const alpha of [-1.7, INITIAL_ALPHA, 0.4, 1.8, 5.4])
    for (const beta of [0.018, 0.69, INITIAL_BETA, Math.PI / 2, 1.81, 3.12]) {
      const { yaw, pitch } = viewAngles(alpha, beta)
      const v = arrowVelocity(yaw, pitch, 1)
      assert.ok(Math.abs(v.x + Math.cos(alpha) * Math.sin(beta)) < 1e-8)
      assert.ok(Math.abs(v.z + Math.sin(alpha) * Math.sin(beta)) < 1e-8)
      assert.ok(Math.abs(v.y + Math.cos(beta)) < 1e-8)
    }
})

test("a flick and shot between frames use the new eye, including a retracted camera", () => {
  const [x, z] = trees[0]
  const player = { x, y: elevation(x, z + 2), z: z + 2 }
  const camera = { radius: 5.9, alpha: Math.PI / 2, beta: Math.PI / 2 - 0.108 }
  const old = orbitFrame(player, camera, 0, 1, 16)
  camera.alpha = INITIAL_ALPHA
  const shot = orbitFrame(player, camera, 0, old.reach, 0)
  const next = orbitFrame(player, camera, 0, old.reach, 16)
  assert.ok(old.eye.z > player.z && shot.eye.z < player.z)
  assert.ok(shot.reach < 0.5)
  assert.deepEqual(shot.eye, next.eye)
  for (const beta of [0.018, 1.37, 1.75, 2.9]) {
    const frame = orbitFrame(player, { ...camera, beta }, 0.38, 1, 0)
    const view = viewAngles(camera.alpha, beta)
    const ray = arrowVelocity(view.yaw, view.pitch, camera.radius)
    for (const axis of ["x", "y", "z"] as const) {
      assert.ok(Math.abs(frame.target[axis] - frame.eye[axis] - ray[axis]) < 1e-8)
    }
  }
})

test("the retracted camera stays under the first escalator while walking through B1", () => {
  const camera = { radius: 6.65, alpha: Math.PI, beta: INITIAL_BETA }
  for (const u of [59, 62]) {
    const player = { ...atMall(u, 97), y: basement }
    const { pivotY, boom, eye } = orbitFrame(player, camera, 0, 1, 16)
    assert.ok(eye.x < player.x && eye.y > pivotY)
    assert.ok(eye.y < ceiling(eye.x, eye.z, basement))
    assert.equal(cameraReach(player.x, pivotY, player.z, boom.x, boom.y, boom.z), 1)
  }
})

test("all eight directions rotate with the camera, including the back diagonals", () => {
  for (const yaw of [0, 0.55, -0.75, Math.PI, -2.41]) {
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4
      const dir = walkDirection(Math.round(Math.sin(angle)), Math.round(Math.cos(angle)), INITIAL_ALPHA - yaw)
      assert.ok(Math.abs(dir.x - Math.sin(yaw + angle)) < 1e-8)
      assert.ok(Math.abs(dir.z - Math.cos(yaw + angle)) < 1e-8)
    }
  }
})

test("the camera stays above the island while looking from straight down to nearly straight up", () => {
  for (const radius of [3.5, 6.65, 12]) {
    for (let degrees = 1; degrees <= 179; degrees++) {
      const beta = (degrees * Math.PI) / 180
      const orbit = followOrbit(radius, beta)
      const y = orbit.height + radius * Math.cos(beta)
      assert.ok(y >= 0.6 - 1e-8)
      assert.ok(orbit.distance > 0)
      if (beta > Math.PI / 2) assert.ok(orbit.distance > 3)
    }
  }
})

test("turning right makes forward point east and right point south", () => {
  const alpha = INITIAL_ALPHA - Math.PI / 2
  const forward = walkDirection(0, 1, alpha)
  const right = walkDirection(1, 0, alpha)
  assert.ok(Math.abs(forward.x - 1) < 1e-8 && Math.abs(forward.z) < 1e-8)
  assert.ok(Math.abs(right.x) < 1e-8 && Math.abs(right.z + 1) < 1e-8)
})

test("diagonal movement keeps its speed and stays valid as the camera turns", () => {
  for (let i = 0; i <= 360; i++) {
    const direction = walkDirection(1, 1, (i * Math.PI) / 180)
    assert.ok(readDirection(direction))
    assert.ok(Math.abs(Math.hypot(direction.x, direction.z) - 1) < 1e-8)
  }
})
