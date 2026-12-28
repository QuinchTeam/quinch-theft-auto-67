import assert from "node:assert/strict"
import { test, type TestContext } from "node:test"
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import { Material } from "@babylonjs/core/Materials/material.js"
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import { Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { Scene } from "@babylonjs/core/scene.js"
import { painted } from "../client/src/rendering/materials/painted.js"
import { armLength, legLength } from "../client/src/characters/rig.js"
import { createTraveler } from "../client/src/characters/traveler.js"
import { createEffects } from "../client/src/effects/combat.js"
import { bladeTip, arrowLength, chargedLength } from "../client/src/characters/weapons.js"
import { crystalTip, foregrip } from "../client/src/characters/ranged.js"
import { Player } from "../server/state.js"
import { CUT_COUNT, DRAW_MS, PUNCHES, strikeTiming, type Weapon } from "../shared/actions.js"
import { characters, defaultCharacter, isCharacter, type Character } from "../shared/characters.js"
import { elevation } from "../shared/terrain.js"
import { SPAWN } from "../shared/world.js"
import { carSeats } from "../shared/driving.js"

function rig(t: TestContext, weapon: Weapon, character: Character = defaultCharacter) {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const avatar = createTraveler(new Material("test", scene), true, character)
  const player = new Player({
    ...SPAWN,
    character,
    weapon,
    stance: "stand",
    name: "Test",
    yaw: 0,
    pitch: 0,
    aiming: false,
    jump: 0,
    lift: 0,
    climbing: false,
    sprint: false,
  })
  const ground = elevation(player.x, player.z)
  avatar.root.position.set(player.x, ground, player.z)
  function pose(now: number, speed = 0, localDraw?: number | null) {
    avatar.pose(now, 1 / 60, 0, speed / 60, ground, 0, player, localDraw)
  }
  for (let i = 0; i < 60; i++) pose(1 + i / 60)
  const mesh = (name: string) => scene.getMeshByName(name)!
  const tip = () =>
    Vector3.TransformCoordinates(
      new Vector3(0.055, bladeTip, 0),
      avatar.blade.computeWorldMatrix(true),
    ).subtract(avatar.root.position)
  const at = (node: TransformNode) =>
    node.computeWorldMatrix(true).getTranslation().subtract(avatar.root.position)
  const torso = () =>
    Quaternion.FromRotationMatrix(
      scene.getTransformNodeByName("chest")!.computeWorldMatrix(true),
    ).toEulerAngles()
  return { avatar, player, pose, mesh, scene, tip, at, torso }
}

function poseTest(description: string, run: (equip: (weapon: Weapon) => ReturnType<typeof rig>) => void) {
  for (const character of characters) {
    test(character + " — " + description, (t) => run((weapon) => rig(t, weapon, character)))
  }
}

test("all characters fit the GT, holster their gear and recover their standing pose", (t) => {
  const { avatar, player, at, pose } = rig(t, 3)
  const standing = at(avatar.head).y
  assert.ok(avatar.gun.isVisible)
  for (const character of characters) {
    for (const { x, z, key } of carSeats) {
      for (let frame = 0; frame < 8; frame++)
        avatar.sit(3 + frame / 60, 1 / 60, character, x, z, key === "driver" ? 0.24 : undefined)
      const head = at(avatar.head)
      assert.equal(avatar.character, character)
      assert.ok(Math.abs(head.x - x) < 0.09 && Math.abs(head.z - z) < 0.11)
      assert.ok(head.y > 1.17 && head.y < 1.28)
      assert.ok(!avatar.gun.isVisible && !avatar.staff.isVisible && !avatar.stave.isVisible)
      for (const hand of avatar.hands) {
        const point = at(hand)
        assert.ok(point.z > z + 0.23 && Math.abs(point.x - x) < 0.24)
      }
    }
    player.character = character
    pose(4)
    assert.ok(Math.abs(at(avatar.head).y - standing) < 0.09)
    assert.ok(avatar.gun.isVisible)
  }
})

test("the roster accepts only exact character names and defaults older players to Shabu", () => {
  assert.equal(new Player().character, "Shabu")
  assert.deepEqual(characters, ["Shabu", "Camie", "Quinch", "Deniel"])
  assert.ok(characters.every(isCharacter))
  for (const invalid of [null, undefined, 2, "", "Camie ", "camie", ["Shabu"], { name: "Camie" }])
    assert.equal(isCharacter(invalid), false)
})

test("changing character replaces only the outfit and face, even partway through a cut", (t) => {
  const { avatar, player, pose, mesh, scene } = rig(t, 2)
  const skeleton = mesh("streetwear").skeleton
  const weapons = [avatar.blade, mesh("hip scabbard"), mesh("recurve bow")]
  const count = scene.meshes.length
  avatar.strike("cut", 0, 1, 2)
  for (let i = 0; i < 8; i++) {
    const previous = [mesh("streetwear"), mesh("traveler"), mesh("almond eyes")]
    player.character = characters[(i + 1) % characters.length]
    pose(2 + i / 60)
    assert.equal(avatar.character, player.character)
    assert.ok(avatar.striking(2))
    assert.ok(avatar.blade.isVisible)
    assert.ok(weapons.every((weapon) => !weapon.isDisposed()))
    assert.ok(previous.every((part) => part.isDisposed()))
    assert.equal(mesh("streetwear").skeleton, skeleton)
    assert.equal(scene.skeletons.length, 1)
    assert.equal(scene.meshes.filter((m) => m.name === "streetwear").length, 1)
    if (player.character === "Shabu") assert.equal(scene.meshes.length, count)
  }
  avatar.root.dispose()
  assert.equal(scene.skeletons.length, 0)
  assert.equal(scene.meshes.length, 0)
})

poseTest("face and skinned clothing stay attached through a climb and a crouch", (equip) => {
  const { avatar, player, pose, mesh } = equip(0)
  const body = mesh("streetwear")
  const skeleton = body.skeleton!
  const weights = body.getVerticesData("matricesWeights")!
  const indices = body.getVerticesData("matricesIndices")!
  if (avatar.character === "Camie") {
    const hair = skeleton.getBoneIndexByName("hair")
    assert.ok(hair >= 0 && indices.some((bone, i) => bone === hair && weights[i] > 0))
  }
  assert.equal(mesh("traveler").parent, avatar.head)
  for (const part of avatar.root.getChildMeshes()) {
    for (const attribute of ["position", "normal"]) {
      const data = part.getVerticesData(attribute)
      assert.ok(data?.every(Number.isFinite), part.name + " " + attribute)
    }
  }
  for (let i = 0; i < weights.length; i += 4)
    assert.ok(Math.abs(weights[i] + weights[i + 1] + weights[i + 2] + weights[i + 3] - 1) < 1e-5)
  for (let frame = 0; frame < 120; frame++) {
    player.climbing = frame < 60
    player.stance = frame < 60 ? "stand" : "crouch"
    pose(2 + frame / 60, frame < 60 ? 0 : 2.5)
    if (frame % 15 === 0) {
      skeleton.prepare(true)
      assert.ok(body.getPositionData(true)!.every(Number.isFinite))
    }
  }
})

test("Quinch and Deniel stand squarely even when the menu plays a greeting", (t) => {
  for (const character of ["Quinch", "Deniel"] as const) {
    const { avatar, scene, at, torso, mesh } = rig(t, 0, character)
    const ground = avatar.root.position.y
    const idle = {
      character,
      stance: "stand",
      weapon: 0,
      jump: 0,
      lift: 1,
      sprint: false,
      aiming: false,
      climbing: false,
      pitch: 0,
      yaw: 0,
      greeting: 0,
    }
    for (let frame = 0; frame < 180; frame++) {
      idle.greeting = frame < 90 ? 1 : 0
      avatar.pose(2 + frame / 60, 1 / 60, 0, 0, ground, -2, idle)
      if (frame < 30 || frame % 10) continue
      assert.ok(torso().length() < 0.001, character + " leans")
      const left = at(scene.getTransformNodeByName("left ankle")!)
      const right = at(scene.getTransformNodeByName("right ankle")!)
      assert.ok(Math.abs(left.z - right.z) < 0.001, character + " staggers the feet")
      assert.ok(
        avatar.hands.every((hand) => at(hand).y < 0.9),
        character + " raises a hand",
      )
      const head = mesh("traveler")
      head.computeWorldMatrix(true)
      const bounds = head.getBoundingInfo().boundingBox
      assert.ok(bounds.maximumWorld.y < ground + at(avatar.head).y + 0.3, character + " obscures the name")
      if (character === "Quinch") assert.ok(bounds.maximum.z > 0.35, "blade projects beyond the nose")
    }
  }
})

test("Quinch and Deniel keep Shabu's stride timing while Camie takes shorter steps", (t) => {
  function walk(character: Character) {
    const { scene, pose, at } = rig(t, 0, character)
    const left = scene.getTransformNodeByName("left ankle")!
    const right = scene.getTransformNodeByName("right ankle")!
    const stance = at(right).x - at(left).x
    const landings: number[] = []
    let high = false
    for (let frame = 0; frame < 270; frame++) {
      pose(2 + frame / 60, 2.3)
      const raised = at(right).y > 0.15
      if (frame > 30 && high && !raised) landings.push(frame)
      high = raised
    }
    assert.ok(landings.length >= 3)
    const period = (landings.at(-1)! - landings[0]) / (landings.length - 1)
    return { stance, period }
  }
  const shabu = walk("Shabu")
  assert.equal(walk("Quinch").period, shabu.period)
  assert.equal(walk("Deniel").period, shabu.period)
  const camie = walk("Camie")
  assert.ok(camie.stance < shabu.stance - 0.04)
  assert.ok(camie.period < shabu.period * 0.96)
})

test("all characters reach the same punch, sword and drawn arrow contact points", (t) => {
  for (const weapon of [0, 1, 2] as const) {
    const cast = characters.map((name) => rig(t, weapon, name))
    const kind = weapon === 0 ? "punch" : "cut"
    const count = weapon === 0 ? PUNCHES.length : weapon === 1 ? 1 : CUT_COUNT
    for (let i = 0; i < count; i++) {
      const { seconds, contact } = strikeTiming(kind, i)
      const start = 2 + i
      const positions = cast.map(({ avatar, player, pose, mesh, tip, at }) => {
        if (weapon === 1) player.aiming = true
        else avatar.strike(kind, 0, i, start)
        const duration = weapon === 1 ? DRAW_MS / 1000 + 0.1 : seconds * contact
        for (let frame = 0; frame <= 30; frame++) pose(start + (frame * duration) / 30)
        if (weapon === 0) return at(avatar.hands[PUNCHES[i].side === -1 ? 0 : 1])
        if (weapon === 1) return at(mesh("nocked arrow"))
        return tip()
      })
      for (const [j, point] of positions.entries()) {
        const distance = Vector3.Distance(positions[0], point)
        assert.ok(
          distance < 0.005,
          characters[j] + " weapon " + weapon + " variant " + i + " offset " + distance,
        )
      }
    }
  }
})

poseTest(
  "the resting sword points down, stays clear on low cuts and leaves both hands free on the wall",
  (equip) => {
    const { avatar, player, pose, mesh, tip, at } = equip(2)
    assert.ok(mesh("hip scabbard").isVisible)
    assert.equal(mesh("back quiver").isVisible, false)
    assert.ok(tip().y > 0 && tip().y < at(avatar.hands[1]).y - 0.45)
    let now = 2
    for (const stance of ["stand", "crouch", "crawl"]) {
      player.stance = stance
      for (let i = 0; i < 45; i++) pose((now += 1 / 60))
      for (let i = 0; i < CUT_COUNT; i++) {
        avatar.strike("cut", 0, i, now)
        for (let j = 0; j < 32; j++) {
          pose((now += 1 / 60))
          assert.ok(tip().y > 0, stance + " cut " + i)
        }
      }
    }
    player.climbing = true
    pose(now + 0.1)
    assert.equal(avatar.blade.isVisible, false)
    assert.equal(mesh("recurve bow").isVisible, false)
  },
)

poseTest(
  "the swinging arm clears the scabbard and carried weapons stay above ground while crawling",
  (equip) => {
    const { player, scene, mesh, avatar, pose } = equip(2)
    const sheath = mesh("hip scabbard")
    const elbow = scene.getTransformNodeByName("left elbow")!
    let now = 2
    player.sprint = true
    for (let i = 0; i < 90; i++) {
      pose((now += 1 / 60), 8.9)
      const inverse = sheath.computeWorldMatrix(true).clone().invert()
      const wrist = avatar.hands[0].computeWorldMatrix(true).getTranslation()
      const forearm = Vector3.Lerp(wrist, elbow.computeWorldMatrix(true).getTranslation(), 1 / 3)
      for (const point of [wrist, forearm]) {
        const local = Vector3.TransformCoordinates(point, inverse)
        const closest = new Vector3(0, Math.max(-1.02, Math.min(0, local.y)), 0)
        assert.ok(Vector3.Distance(local, closest) > 0.11)
      }
    }
    player.stance = "crawl"
    player.sprint = false
    for (const weapon of [1, 2] as const) {
      player.weapon = weapon
      const props = weapon === 1 ? [mesh("recurve bow")] : [sheath, avatar.blade]
      for (let i = 0; i < 120; i++) {
        pose((now += 1 / 60), 1.25)
        if (i < 40) continue
        for (const prop of props) {
          const positions = prop.getVerticesData("position")!
          const world = prop.computeWorldMatrix(true)
          for (let j = 0; j < positions.length; j += 3) {
            const vertex = Vector3.TransformCoordinates(Vector3.FromArray(positions, j), world)
            assert.ok(vertex.y > avatar.root.position.y, prop.name)
          }
        }
      }
    }
  },
)

poseTest(
  "each punch reaches the shared contact height and its forward foot lands ahead of the rear heel",
  (equip) => {
    const { avatar, pose, scene, at } = equip(0)
    const [front, rear] = scene.meshes.filter((m) => m.name === "boot")
    for (const [i, punch] of PUNCHES.entries()) {
      const start = 2 + i
      avatar.strike("punch", 0, i, start)
      for (let j = 0; j <= 12; j++) pose(start + (punch.seconds * punch.contact * j) / 12)
      const hand = at(avatar.hands[punch.side === -1 ? 0 : 1])
      assert.ok(Math.abs(hand.y - punch.height) < 0.04, punch.name)
      assert.ok(hand.z > punch.reach - 0.56, punch.name)
      assert.ok(at(front).z > at(rear).z + 0.35, punch.name)
      assert.ok(at(front).y < at(rear).y, punch.name)
    }
  },
)

poseTest("a spin extends the point before dropping into one complete turn", (equip) => {
  const { avatar, pose, scene, tip, torso } = equip(2)
  const pivot = scene.getTransformNodeByName("footwork")!
  const timing = strikeTiming("spin", 0)
  const at = (fraction: number) => pose(2 + fraction * timing.seconds)
  avatar.strike("spin", 0, 0, 2)
  at(0.12)
  const load = tip().z
  at(timing.contact)
  assert.ok(tip().z > load + 1.3 && tip().z > 2)
  assert.equal(Math.abs(pivot.rotation.y), 0)
  const lean = torso().x
  at(0.64)
  assert.ok(torso().x > lean + 0.25)
  assert.ok(Math.abs(pivot.rotation.y + Math.PI) < 1e-6)
  assert.ok(Math.abs(avatar.heading + Math.PI) < 1e-6)
  at(0.89)
  assert.ok(Math.abs(pivot.rotation.y + 2 * Math.PI) < 1e-6)
  assert.ok(Math.cos(avatar.heading) > 0.999)
  assert.equal(avatar.root.rotation.y, 0)
})

poseTest("the bow rests down and draws with the string at the hand, even at steep aim", (equip) => {
  const { avatar, player, pose, mesh } = equip(1)
  assert.ok(mesh("back quiver").isVisible && mesh("quiver sling").isVisible)
  assert.equal(mesh("hip scabbard").isVisible, false)
  const bow = mesh("recurve bow")
  const shaft = mesh("nocked arrow")
  assert.ok(Vector3.TransformNormal(Vector3.Forward(), bow.computeWorldMatrix(true)).y < -0.72)
  assert.equal(shaft.isVisible, false)
  // Render timing follows elapsed time, including on a slow client.
  pose(2, 0, 2)
  pose(2 + (DRAW_MS - 1) / 1000, 0, 2)
  assert.ok(shaft.isVisible)
  assert.equal(shaft.scaling.z, 1)
  pose(2 + (DRAW_MS + 1) / 1000, 0, 2)
  assert.equal(shaft.scaling.z, chargedLength / arrowLength)
  player.aiming = true
  const draws = [
    [-1.4, 0, "stand"],
    [0, 2.6, "stand"],
    [0.87, 8.9, "stand"],
    [1.4, 8.9, "jump"],
    [0, 2.7, "crouch"],
    [0, 1.25, "crawl"],
  ] as const
  for (const [i, [pitch, speed, mode]] of draws.entries()) {
    player.pitch = pitch
    player.stance = mode === "jump" ? "stand" : mode
    player.sprint = speed > 7
    for (let frame = 0; frame < 60; frame++) {
      player.jump = mode === "jump" && frame >= 42 ? 1.5 : 0
      pose(3 + i + frame / 60, speed)
    }
    const cord = mesh("bowstring")
    const nock = Vector3.TransformCoordinates(new Vector3(0.024, 0.049, -0.48), cord.computeWorldMatrix(true))
    const arrowEnd = Vector3.TransformCoordinates(
      new Vector3(0, 0, -arrowLength),
      shaft.computeWorldMatrix(true),
    )
    avatar.hands[1].computeWorldMatrix(true)
    assert.ok(Vector3.Distance(avatar.hands[1].absolutePosition, nock) < 0.07)
    assert.ok(Vector3.Distance(nock, arrowEnd) < 0.007)
    assert.ok(
      Math.abs(Vector3.TransformNormal(Vector3.Forward(), bow.getWorldMatrix()).y - Math.sin(pitch)) < 0.01,
    )
  }
})

poseTest("the ground lunge plants a foot and the diving lunge banks with both feet tucked back", (equip) => {
  for (const kind of ["dash", "airDash"] as const) {
    const { avatar, player, scene, pose, tip, at, torso } = equip(2)
    player.sprint = true
    for (let i = 0; i < 60; i++) pose(2 + i / 60, 8.9)
    if (kind === "airDash") player.jump = 1.6
    avatar.strike(kind, 0, 0, 3)
    for (let i = 0; i <= 16; i++) pose(3 + i / 60, 8.9)
    const feet = scene.meshes.filter((m) => m.name === "boot")
    assert.ok(tip().z > 2)
    if (kind === "airDash") {
      assert.ok(Math.abs(torso().z) > 0.4)
      assert.ok(feet.every((m) => at(m).y > 0.55 && at(m).z < -0.35))
    } else {
      assert.ok(Math.abs(torso().z) < 0.3)
      assert.ok(feet.some((m) => at(m).y < 0.15 && at(m).z > 0.4))
    }
  }
})

poseTest(
  "switching grips and releasing a partial draw move the hands through intermediate poses",
  (equip) => {
    const { avatar, player, pose, at } = equip(0)
    const [bow, draw] = avatar.hands
    const rest = at(bow)
    player.weapon = 1
    pose(2)
    const first = at(bow)
    assert.ok(Vector3.Distance(first, rest) < 0.035)
    for (let i = 1; i <= 20; i++) pose(2 + i / 60)
    assert.ok(Vector3.Distance(at(bow), first) > 0.1)
    player.aiming = true
    for (let i = 21; i <= 40; i++) pose(2 + i / 60)
    const before = at(draw)
    player.aiming = false
    avatar.loose(false, 0, 0, 2 + 40 / 60)
    pose(2 + 41 / 60)
    assert.ok(Vector3.Distance(at(draw), before) < 0.12)
    for (let i = 42; i <= 46; i++) pose(2 + i / 60)
    assert.ok(at(draw).z < before.z - 0.2)
  },
)

poseTest("a tap between snapshots still raises the bow, releases once, then returns it to rest", (equip) => {
  const { avatar, player, pose, mesh, at } = equip(0)
  avatar.loose(false, 0, 0, 2)
  pose(2.01)
  player.weapon = 1
  pose(2.04)
  const grip = at(avatar.hands[0])
  assert.ok(grip.y > 1.4 && grip.z > 0.46)
  assert.equal(mesh("nocked arrow").isVisible, false)
  pose(2.5)
  assert.ok(at(avatar.hands[0]).y < 1.05)
  player.weapon = 0
  pose(2.51)
  assert.equal(mesh("back quiver").isVisible, false)
  assert.equal(mesh("recurve bow").isVisible, false)
})

poseTest(
  "switching weapons, grabbing a wall and leaving all cancel a dash before its contact flash",
  (equip) => {
    for (const interruption of ["equip", "wall", "leave"]) {
      const { avatar, player, scene, pose } = equip(2)
      const fx = createEffects(avatar.blade.material!)
      const count = scene.meshes.length
      fx.play({ kind: "airDash", id: "a", yaw: 0, variant: 0 }, avatar, 2)
      pose(2.1)
      fx.update(2.1)
      assert.ok(scene.getMeshByName("slipstream")?.isVisible)
      if (interruption === "leave") avatar.root.dispose()
      else {
        if (interruption === "equip") player.weapon = 1
        else player.climbing = true
        pose(2.11)
      }
      fx.update(2.25)
      assert.equal(scene.meshes.length, interruption === "leave" ? 0 : count)
    }
  },
)

poseTest("a charged projectile keeps flying through a player and sticks at its solid impact", (equip) => {
  const { avatar, scene, mesh } = equip(1)
  const fx = createEffects(avatar.blade.material!)
  const count = scene.meshes.length
  const id = "shot"
  const at = (z: number) => ({ x: 0, y: 1.55, z })
  fx.play(
    { kind: "arrow", charged: true, id, owner: "a", origin: at(0), velocity: { x: 0, y: 0, z: 52 } },
    avatar,
    2,
  )
  fx.play({ kind: "impact", id, through: true, at: at(5.2), hit: true, age: 0.1 }, undefined, 2.1)
  fx.play({ kind: "impact", id, at: at(13), hit: false, age: 0.25 }, undefined, 2.2)
  fx.update(2.2)
  const missile = mesh("flying arrow")
  assert.ok(missile.position.z > 10 && missile.position.z < 11)
  assert.equal(missile.position.y, 1.55)
  fx.update(2.35)
  assert.equal(missile.position.z, 13)
  assert.equal(scene.getMeshByName("arrow trail"), null)
  fx.update(7)
  assert.equal(scene.meshes.length, count)
})

poseTest("the rifle stays in both hands while aiming uphill, downhill and prone", (equip) => {
  const { avatar, player, pose } = equip(3)
  let now = 2
  player.aiming = true
  assert.ok(avatar.gun.isVisible && !avatar.staff.isVisible && !avatar.stave.isVisible)
  for (const stance of ["stand", "crouch", "crawl"]) {
    player.stance = stance
    for (const pitch of [0, -0.3, 0.05, 1.31, -1.1]) {
      player.pitch = pitch
      for (let i = 0; i < 70; i++) pose((now += 1 / 60))
      const transform = avatar.gun.computeWorldMatrix(true)
      const palm = avatar.hands[0].computeWorldMatrix(true).getTranslation()
      const grip = Vector3.TransformCoordinates(new Vector3(...foregrip), transform)
      assert.ok(Vector3.Distance(grip, palm) < 0.01, stance + " " + pitch)
      const bore = Vector3.TransformNormal(new Vector3(0, 0, 1), transform).normalize()
      assert.ok(Math.abs(bore.y - Math.sin(pitch)) < 0.01)
    }
  }
})

poseTest("tracers, muzzle flash, brass and a tapped orb expire after impact", (equip) => {
  for (const kind of ["bullet", "orb"] as const) {
    const { avatar, scene, pose, mesh } = equip(kind === "bullet" ? 3 : 4)
    const fx = createEffects(avatar.blade.material!)
    const count = scene.meshes.length
    const id = "shot"
    const origin = { x: 0, y: 1.4, z: 1 }
    const velocity = { x: 0, y: 0, z: kind === "bullet" ? 165 : 31 }
    fx.play({ kind, id, owner: "a", origin, velocity }, avatar, 2)
    const at = { ...origin, z: origin.z + velocity.z * 0.05 }
    fx.play({ kind: "impact", attack: kind, id, at, hit: true, age: 0.05 }, undefined, 2)
    pose(2.035)
    fx.update(2.035)
    assert.ok(mesh(kind + " trail").isVisible)
    if (kind === "bullet") {
      assert.equal(mesh("muzzle flare").parent, avatar.gun)
      assert.ok(mesh("spent brass").position.y > 0)
    } else assert.ok(mesh("energy orb").isVisible)
    fx.update(2.13)
    if (kind === "orb") assert.ok(mesh("spell shockwave").isVisible)
    assert.equal(scene.getMeshByName(kind + " trail"), null)
    fx.update(3)
    assert.equal(scene.meshes.length, count)
  }
})

test("a short tracer survives a slow first frame and never stretches behind its shooter", (t) => {
  const { avatar, scene, mesh } = rig(t, 3)
  const fx = createEffects(avatar.gun.material!)
  const origin = { x: 0, y: 1.4, z: 0 }
  const velocity = { x: 0, y: 0, z: 165 }
  const id = "near"
  fx.play({ kind: "bullet", id, owner: "a", origin, velocity }, undefined, 2)
  fx.play({ kind: "impact", attack: "bullet", id, at: { ...origin, z: 1.65 }, hit: true, age: 0.01 }, undefined, 2.05)
  fx.update(2.14)
  const bullet = mesh("hot round"), trail = mesh("bullet trail")
  assert.ok(bullet.position.z > 0 && bullet.position.z < 1.65)
  const back = Vector3.TransformCoordinates(new Vector3(0, 0, -4.56), trail.computeWorldMatrix(true))
  assert.ok(back.z > -0.001)
  fx.update(2.24)
  assert.equal(scene.getMeshByName("hot round"), null)
})

poseTest("a beam links the raised crystal to the server endpoint, then the cast fades", (equip) => {
  const { avatar, player, pose, scene, mesh } = equip(4)
  const fx = createEffects(avatar.blade.material!)
  const count = scene.meshes.length
  player.aiming = true
  for (let i = 0; i <= 60; i++) {
    const time = 2 + i / 60
    pose(time, 0, 2)
    fx.charge(avatar)
    fx.update(time)
  }
  assert.equal(avatar.focus, 1)
  assert.equal(mesh("channel").parent, avatar.staff)
  const origin = { x: 0, y: 1.5, z: 1 }
  const end = { x: 2, y: 4, z: 30 }
  fx.play({ kind: "beam", owner: "a", id: "line", origin, end }, avatar, 3)
  player.aiming = false
  pose(3.1, 0, null)
  fx.update(3.1)
  assert.equal(scene.getMeshByName("channel"), null)
  const beam = mesh("piercing beam")
  const tip = Vector3.TransformCoordinates(new Vector3(0, 0, crystalTip), avatar.staff.computeWorldMatrix(true))
  assert.ok(Vector3.Distance(beam.position, tip) < 1e-5)
  const stop = Vector3.TransformCoordinates(new Vector3(0, 0, 1), beam.computeWorldMatrix(true))
  assert.ok(Vector3.Distance(stop, new Vector3(end.x, end.y, end.z)) < 1e-5)
  fx.update(3.56)
  assert.equal(scene.meshes.length, count)
})

poseTest("drawing and attacking never turn a standing traveler back toward the camera", (equip) => {
  for (const weapon of [0, 1, 2] as const) {
    const { avatar, player, pose } = equip(weapon)
    let time = 2
    for (let i = 1; i <= 8; i++) {
      const yaw = (i * Math.PI) / 4
      player.yaw = yaw
      for (let frame = 0; frame < 35; frame++) pose((time += 1 / 60))
      if (weapon === 1) player.aiming = true
      else avatar.strike(weapon === 0 ? "punch" : "cut", yaw, 0, time)
      for (let frame = 0; frame < 36; frame++) {
        if (weapon === 1 && frame === 16) {
          player.aiming = false
          avatar.loose(true, yaw, 0, time)
        }
        pose((time += 1 / 60))
        assert.ok(Math.cos(avatar.root.rotation.y - yaw) > 0.999)
      }
    }
  }
})

poseTest(
  "clothes and extremities follow one skeleton through running, jumping and grabbing a wall",
  (equip) => {
    const { avatar, player, scene, at, mesh, pose } = equip(0)
    const clothing = mesh("streetwear")
    const skeleton = clothing.skeleton!
    const weights = clothing.getVerticesData("matricesWeights")!
    const indices = clothing.getVerticesData("matricesIndices")!
    assert.equal(weights.length, 4 * clothing.getTotalVertices())
    for (let i = 0; i < weights.length; i += 4) {
      assert.ok(Math.abs(weights[i] + weights[i + 1] + weights[i + 2] + weights[i + 3] - 1) < 1e-5)
    }

    const segments = ["left ", "right "].flatMap((side) =>
      [
        ["shoulder", "elbow", "wrist", "sleeve fold", armLength],
        ["hip", "knee", "ankle", "knee fold", legLength],
      ].map(([base, middle, tip, crease, length]) => {
        const nodes = [base, middle, tip].map((name) => scene.getTransformNodeByName(side + name)!)
        assert.equal(nodes[1].parent, nodes[0])
        assert.equal(nodes[2].parent, nodes[1])
        const fold = skeleton.getBoneIndexByName(side + crease)
        const ring: number[] = []
        for (let i = 0; i < weights.length; i += 4) {
          if (indices[i + 1] === fold && weights[i + 1] === 1) ring.push(i / 4)
        }
        assert.ok(ring.length >= 12)
        const limits = {
          Shabu: [0.07, 0.09],
          Camie: length === armLength ? [0.042, 0.045] : [0.056, 0.066],
          Quinch: length === armLength ? [0.112, 0.116] : [0.148, 0.156],
          Deniel: length === armLength ? [0.081, 0.085] : [0.091, 0.097],
        }[player.character]
        return { nodes, ring, length: Number(length), limits }
      }),
    )
    player.sprint = true
    for (let frame = 0; frame < 115; frame++) {
      player.jump = frame >= 57 && frame < 80 ? 1.3 : 0
      player.climbing = frame >= 80
      pose(2 + frame / 60, player.climbing ? 0 : 8.9)
      if (frame % 3) continue
      skeleton.prepare(true)
      const positions = clothing.getPositionData(true)!
      for (const { nodes, ring, length, limits } of segments) {
        const [base, joint, tip] = nodes.map(at)
        assert.ok(Math.abs(Vector3.Distance(base, joint) - length) < 0.0001)
        assert.ok(Math.abs(Vector3.Distance(joint, tip) - length) < 0.0001)
        // Read the deformed vertices, including the strong bend at toe-off.
        for (const index of ring) {
          const radius = Vector3.Distance(Vector3.FromArray(positions, index * 3), joint)
          assert.ok(radius > limits[0] && radius < limits[1], nodes[1].name + " radius " + radius)
        }
      }
    }
    avatar.root.dispose()
    assert.equal(scene.skeletons.length, 0)
  },
)

test("back-to-back outfit draws bind each player's own skeleton", async (t) => {
  const engine = new NullEngine()
  t.after(() => engine.dispose())
  const scene = new Scene(engine)
  const camera = new FreeCamera("test", new Vector3(0, 1, 5), scene)
  camera.setTarget(new Vector3(0, 1, 0))
  const material = painted(scene, "character")
  createTraveler(material, true)
  createTraveler(material, false, "Camie")
  const hips = scene.transformNodes.filter((node) => node.name === "hips")
  hips[0].position.y = 1
  hips[1].position.y = 0.57
  for (const mesh of scene.meshes) mesh.isVisible = mesh.name === "streetwear"
  // The initial draw binds both meshes. Reuse the shader to catch stale matrices on later frames.
  scene.render()
  await scene.whenReadyAsync()
  const uploads = t.mock.method(engine, "setMatrices")
  scene.render()
  const poses = uploads.mock.calls
    .map((call) => call.arguments[1])
    .filter((data) => data.length > 16)
    .map((data) => Math.round(data[13] * 100))
  assert.deepEqual(
    poses.sort((a, b) => a - b),
    [57, 100],
  )
})

poseTest("each sprinting knee drives the opposite shoulder and arm forward", (equip) => {
  const { player, scene, pose, at } = equip(0)
  player.sprint = true
  const depth = (name: string) => at(scene.getTransformNodeByName(name)!).z
  const lead = (joint: string) => depth("right " + joint) - depth("left " + joint)
  const sides = new Set<number>()
  for (let frame = 0; frame < 120; frame++) {
    pose(2 + frame / 60, 8.9)
    if (frame < 60 || Math.abs(lead("knee")) < 0.4) continue
    const side = Math.sign(lead("knee"))
    sides.add(side)
    assert.ok(lead("hip") * side > 0.01)
    assert.ok(lead("shoulder") * side < -0.04)
    assert.ok(lead("elbow") * side < -0.25)
    assert.ok(lead("wrist") * side < -0.35)
  }
  assert.equal(sides.size, 2)
})

poseTest(
  "a sprint unfolds both arms and legs, with a trailing heel and a forward reach in flight",
  (equip) => {
    const { player, scene, pose, at } = equip(0)
    player.sprint = true
    const point = (name: string) => at(scene.getTransformNodeByName(name)!)
    for (const [i, side] of ["left ", "right "].entries()) {
      const arms: number[] = []
      const legs: number[] = []
      let reaches = false
      let trails = false
      for (let frame = 0; frame < 90; frame++) {
        pose(2 + i * 1.5 + frame / 60, 8.9)
        if (frame < 30) continue
        const ankle = point(side + "ankle")
        const leg = Vector3.Distance(point(side + "hip"), ankle)
        legs.push(leg)
        arms.push(Vector3.Distance(point(side + "shoulder"), point(side + "wrist")))
        if (ankle.z > 0.42 && ankle.y > 0.14 && leg > legLength * 1.93) reaches = true
        if (ankle.z < -0.54 && ankle.y > 0.3 && leg > legLength * 1.9) trails = true
      }
      // Shoulder-to-wrist reach spans a bent drive and an open backswing.
      assert.ok(Math.min(...arms) < armLength * 1.35 && Math.max(...arms) > armLength * 1.75)
      assert.ok(Math.min(...legs) < legLength && Math.max(...legs) > legLength * 1.96)
      assert.ok(reaches && trails)
    }
  },
)

poseTest("heel strikes do not snap the pelvis between multiplayer snapshots", (equip) => {
  const { player, scene, avatar, at } = equip(0)
  const hips = scene.getTransformNodeByName("hips")!
  player.sprint = true
  const ground = avatar.root.position.y
  for (const fps of [30, 120, 240]) {
    let z = 0
    let previous = 0
    for (let i = 0; i < fps * 2; i++) {
      const target = (8.9 * Math.floor((i * 20) / fps)) / 20
      const dz = (target - z) * (1 - Math.exp(-1 / (fps * 0.065)))
      z += dz
      avatar.pose(2 + i / fps, 1 / fps, 0, dz, ground, 0, player)
      const height = at(hips).y
      if (i > fps / 2) assert.ok(Math.abs(height - previous) * fps < 1.5)
      previous = height
    }
  }
})

poseTest("the lowered stance clears the knees and a crawl keeps a supporting hand on the ground", (equip) => {
  const { player, scene, avatar, pose, at } = equip(0)
  const knees = ["left knee", "right knee"].map((name) => scene.getTransformNodeByName(name)!)
  let now = 2
  for (const stance of ["crouch", "crawl"]) {
    player.stance = stance
    const supports = new Set<number>()
    for (let frame = 0; frame < 120; frame++) {
      pose((now += 1 / 60), stance === "crawl" ? 1.25 : 2.7)
      if (frame < 40) continue
      const hands = avatar.hands.map(at)
      for (const [i, knee] of knees.entries()) {
        assert.ok(at(knee).y > 0.08)
        assert.ok(Vector3.Distance(hands[i], at(knee)) > 0.14)
      }
      if (stance === "crawl") {
        assert.ok(hands.some((hand) => hand.y < 0.055))
        for (const [i, hand] of hands.entries()) if (hand.y > 0.11) supports.add(1 - i)
      }
    }
    if (stance === "crawl") assert.equal(supports.size, 2)
  }
})

poseTest("a crawl follows a hillside in every direction without tipping the bow sight", (equip) => {
  const { avatar, player, at, mesh } = equip(0)
  const x = 5,
    z = 12
  const ground = elevation(x, z)
  avatar.root.position.set(x, ground, z)
  player.stance = "crawl"
  const dt = 1 / 60
  let now = 2
  for (let i = 0; i < 8; i++) {
    player.yaw = (i * Math.PI) / 4
    const dx = Math.sin(player.yaw) * 1.25 * dt
    const dz = Math.cos(player.yaw) * 1.25 * dt
    for (let frame = 0; frame < 80; frame++) {
      avatar.pose((now += dt), dt, dx, dz, ground, 0, player)
      if (frame < 35) continue
      const palms = avatar.hands.map(at).map((hand) => ground + hand.y - elevation(x + hand.x, z + hand.z))
      const support = Math.min(...palms)
      assert.ok(support > 0.025 && support < 0.07)
    }
  }
  player.weapon = 1
  player.aiming = true
  const shaft = mesh("nocked arrow")
  for (const pitch of [0, 0.4, -0.35]) {
    player.pitch = pitch
    for (let frame = 0; frame < 50; frame++) avatar.pose((now += dt), dt, 0, 0, ground, 0, player)
    const aim = Vector3.TransformNormal(Vector3.Forward(), shaft.computeWorldMatrix(true)).normalize()
    assert.ok(Math.abs(aim.y - Math.sin(pitch)) < 0.001)
    assert.ok(Math.abs(Math.atan2(aim.x, aim.z) + Math.PI / 4) < 0.001)
  }
})

poseTest("reversing a sprint keeps the pelvis loaded through zero velocity", (equip) => {
  const { player, scene, avatar, at } = equip(0)
  const hips = scene.getTransformNodeByName("hips")!
  const elbow = scene.getTransformNodeByName("left elbow")!
  const dt = 1 / 120
  const ground = avatar.root.position.y
  player.sprint = true
  for (let frame = 0; frame < 120; frame++) {
    avatar.pose(2 + frame * dt, dt, 0, 8.9 * dt, ground, 0, player)
  }
  player.yaw = Math.PI
  for (let frame = 0; frame < 60; frame++) {
    const height = at(hips).y
    const arm = at(elbow)
    avatar.pose(3 + frame * dt, dt, 0, -8.9 * dt, ground, 0, player)
    assert.ok(Math.abs(at(hips).y - height) < 0.025)
    assert.ok(Vector3.Distance(at(elbow), arm) < 0.15)
  }
  assert.ok(Math.cos(avatar.heading) < -0.999)
})

poseTest("the recovering guard and sleeves stay outside the rib cage during sprints and punches", (equip) => {
  const { avatar, player, scene, pose } = equip(0)
  const chest = scene.getTransformNodeByName("chest")!
  const elbows = ["left elbow", "right elbow"].map((name) => scene.getTransformNodeByName(name)!)
  let now = 2
  for (const speed of [0, 8.9]) {
    player.sprint = speed > 0
    for (let k = 0; k < 50; k++) pose((now += 1 / 60), speed)
    for (let i = -1; i < PUNCHES.length; i++) {
      if (i >= 0) avatar.strike("punch", 0, i, now)
      const frames = i < 0 ? 42 : Math.ceil(PUNCHES[i].seconds * 60)
      for (let k = 0; k < frames; k++) {
        pose((now += 1 / 60), speed)
        const inverse = chest.computeWorldMatrix(true).clone().invert()
        for (const [side, elbow] of elbows.entries()) {
          const local = (node: TransformNode) =>
            Vector3.TransformCoordinates(node.computeWorldMatrix(true).getTranslation(), inverse)
          const joint = local(elbow),
            hand = local(avatar.hands[side])
          for (const p of [joint, Vector3.Lerp(joint, hand, 0.5), hand]) {
            const height = Math.max(0, p.y - 0.18, -0.19 - p.y)
            // The fitted sash is narrower than the jacket below the ribs.
            const width = player.character === "Camie" && p.y < -0.13 ? 0.19 : 0.243
            assert.ok(Math.hypot(p.x / width, p.z / 0.155, height / 0.106) > 1, elbow.name + " punch " + i)
          }
        }
      }
    }
  }
})

poseTest(
  "a sprint landing plants the lead shoe before the hips rebound, including between network updates",
  (equip) => {
    for (const fps of [20, 60, 120]) {
      const { avatar, player, scene, at } = equip(0)
      const ground = elevation(player.x, player.z)
      const lead = scene.getTransformNodeByName("right ankle")!
      const hips = scene.getTransformNodeByName("hips")!
      player.sprint = true
      let lands = 0,
        low = Infinity
      for (let k = -fps; k <= fps * 1.55; k++) {
        const time = Math.floor((k / fps) * 20) / 20
        player.jump = Math.max(0, 8.35 * time - 8.5 * time * time)
        const step = avatar.pose(4 + k / fps, 1 / fps, 0, 8.9 / fps, ground, 0, player)
        if (step === "land") {
          lands++
          assert.ok(Math.abs(avatar.root.position.y - ground) < 0.001)
          assert.ok(Math.abs(at(lead).y - 0.105) < 0.012)
          assert.ok(at(lead).z > 0.25)
        }
        if (lands) low = Math.min(low, at(hips).y)
      }
      assert.equal(lands, 1)
      assert.ok(low > 0.69 && low < 0.845)
      assert.ok(at(hips).y > low + 0.055)
    }
  },
)

poseTest("the hands stay planted at different heights when hanging and free the wall on a drop", (equip) => {
  const { avatar, player, pose, at } = equip(2)
  player.climbing = true
  for (let frame = 0; frame < 60; frame++) pose(2 + frame / 60)
  const hands = avatar.hands.map(at)
  for (const wrist of hands) assert.ok(Math.abs(wrist.z - 0.423) < 0.01)
  assert.ok(Math.abs(hands[0].y - hands[1].y) > 0.2)
  for (let frame = 0; frame < 60; frame++) pose(3 + frame / 60)
  for (const [i, hand] of avatar.hands.entries()) assert.ok(Vector3.Distance(at(hand), hands[i]) < 0.001)
  player.climbing = false
  for (let frame = 0; frame < 30; frame++) pose(4 + frame / 60)
  assert.ok(avatar.blade.isVisible)
  assert.ok(at(avatar.hands[1]).y < 1)
})
