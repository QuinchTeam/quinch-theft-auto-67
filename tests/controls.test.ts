import assert from "node:assert/strict"
import { test } from "node:test"
import { bowAngle, followOrbit, INITIAL_ALPHA, INITIAL_BETA, walkDirection } from "../client/src/controls.js"
import { readDirection } from "../server/movement.js"

test("the starting camera preserves movement along the island axes", () => {
  assert.deepEqual(walkDirection(1, 0, INITIAL_ALPHA), { x: 1, z: 0 })
  assert.deepEqual(walkDirection(0, 1, INITIAL_ALPHA), { x: 0, z: 1 })
})

test("the bow starts level on equip and keeps deliberate aim above and below the horizon", () => {
  assert.equal(bowAngle(INITIAL_BETA), Math.PI / 2)
  for (const pitch of [-1.1, -0.35, 0, 0.22, 1.1]) {
    const beta = Math.PI / 2 + pitch
    assert.equal(bowAngle(beta), beta)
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
