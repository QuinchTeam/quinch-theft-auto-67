import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Material } from "@babylonjs/core/Materials/material.js"
import { Vector3, Quaternion } from "@babylonjs/core/Maths/math.vector.js"
import { smooth } from "../../../shared/terrain.js"
import { holdDistance } from "../../../shared/climbing.js"
import { rideRail } from "../../../shared/by-the-bay/layout.js"
import { head } from "./appearance/face.js"
import { outfit } from "./appearance/wardrobe.js"
import { createRig, armLength, legLength } from "./rig.js"
import type { Player } from "../../../server/state.js"
import { recallMs } from "../../../shared/battle.js"
import { activeSuper, bladeRate, channelMs, drawMs } from "../../../shared/runes.js"
import { defaultCharacter, defaultSkin, type Character, type Skin } from "../../../shared/characters.js"
import {
  BOMB_CHARGE_MS,
  BOMB_THROW_MS,
  GRAVITY,
  strikeTiming,
  type Strike,
} from "../../../shared/actions.js"
import { bladeTip, weapons } from "./weapons.js"
import { createTackle } from "./tackle.js"
import { fishing, foodGrip, rodGrip, seatBearing, type ItemPose } from "../animation/fishing.js"
import { damp, facing, mix, pulse, Spring, stepCycle, turn } from "../animation/motion.js"
import { boxing, swordForm } from "../animation/combat-motion.js"
import { aimBomb, aimRifle, aimWand, braceClaymore } from "../animation/ranged-motion.js"
import { heavyStrike, throwForm } from "../animation/heavy-motion.js"
import { FLOAT_DEPTH, floatHeight } from "../world/water/waves.js"
import { crawlSlope, FootPlant, sole } from "../animation/footwork.js"
import { ArmSwing, footPath, gaitTiming } from "../animation/gait.js"
import type { PaddleStroke } from "../animation/paddling.js"
import { SwimStroke, type SwimContact } from "../animation/swimming.js"

type PoseState = Pick<
  Player,
  "character" | "stance" | "sprint" | "jump" | "lift" | "climbing" | "weapon" | "aiming" | "yaw" | "pitch"
> & ItemPose & {
  skin?: Skin
  superRune?: Player["superRune"]
  buff?: Player["buff"]
  greeting?: number
  dive?: number
  spinning?: boolean
  stunned?: boolean
  recallMs?: number
}

export function createTraveler(
  material: Material,
  local: boolean,
  initial: Character = defaultCharacter,
  initialSkin: Skin = defaultSkin,
) {
  const root = new TransformNode("player", material.getScene())
  const pivot = new TransformNode("footwork", material.getScene())
  pivot.parent = root
  const rig = createRig(pivot)
  const body = { position: rig.hips.node.position, rotation: new Vector3() }
  let appearance = outfit(material, rig, initial, initialSkin, local)
  let features = head(material, rig.crown.node, initial)
  function changeOutfit(character: Character, skin: Skin = defaultSkin) {
    if (appearance.character === character && appearance.skin === skin) return
    if (appearance.character !== character) {
      features.face.dispose()
      features = head(material, rig.crown.node, character)
    }
    appearance.dispose()
    appearance = outfit(material, rig, character, skin, local)
  }
  const [bowHand, swordHand] = rig.sides.map((l) => l.arm.end.node)
  const gear = weapons(material, bowHand, swordHand, rig.torso, rig.hips.node)
  const tackle = createTackle(material, swordHand, root)
  const { blade, greatsword, bomb, stave, string, sheath, bag, staff } = gear
  let gun = gear.firearm(false)
  const up = Vector3.Up()
  const down = Vector3.Down()
  const neutral = Quaternion.Identity()
  const forwardAxis = Vector3.Forward()
  const direction = new Vector3(),
    hipOffset = new Vector3(),
    pole = new Vector3(),
    goal = new Vector3()
  const leftTurn = Quaternion.Identity()
  const rightTurn = Quaternion.Identity()
  const levelAim = Quaternion.Identity()
  const palmTurn = Quaternion.Identity()
  const inverseHips = Quaternion.Identity()
  const inverseChest = Quaternion.Identity()
  const feet = rig.sides.map(() => ({
    goal: new Vector3(),
    rotation: Quaternion.Identity(),
    plant: new FootPlant(),
  }))
  const arms = rig.sides.map(({ side }) => new ArmSwing(side))
  const palms = rig.sides.map(() => new FootPlant())
  const chestTurn = new Spring(41, 0.82)
  const pelvicTilt = new Spring(35, 0.86)
  const impact = new Spring(20, 0.66)
  const suspension = new Spring(52, 0.87)
  const weight = new Spring(32)
  const strideMotor = new Spring(38, 0.96)
  const paceMotor = new Spring(43, 0.95)
  const stanceMotor = new Spring(16, 0.95)
  const diveMotor = new Spring(15, 0.95)
  const swimStroke = new SwimStroke()
  let swimContact: SwimContact | undefined
  let contactEvent: "step" | "climb" | "jump" | "land" | "hard" | "stroke" | undefined
  const drive = new Spring(15)
  const bank = new Spring(16)
  let descent = 0,
    settling = false
  let arrival = -1
  let breakthrough = -1
  const wrists = rig.sides.map(() => new Vector3())
  const elbows = rig.sides.map(() => new Vector3())
  const grip = new Vector3()
  let travelSpeed = 0,
    vx = 0,
    vz = 0,
    phase = 0,
    jump = 0,
    draw = 0,
    airRun = 0
  let sprint = 0,
    lastJump = 0,
    attack: Strike = "cut",
    attackRate = 1,
    attackStart = -10,
    variant = 0,
    attackYaw = 0,
    released = -10
  let releaseYaw = 0,
    releasePitch = 0,
    charged = false,
    guard = 0
  let drawingSince: number | undefined
  let channelSince: number | undefined
  let whirlSince: number | undefined
  let sawSpin = false
  let touchedDown: number | undefined
  let primedSince: number | undefined
  let throwStart: number | undefined
  let focus = 0,
    raise = 0
  let shot: { weapon: 3 | 4; beam: boolean; yaw: number; pitch: number; time: number } | undefined
  let charge = 0
  let equipped: Player["weapon"] | undefined
  let stowed = false
  let gripStart = -1,
    gripEnd = 0,
    waistContact = 0,
    priorContact = 0
  const lastGrip = rig.sides.map(() => new Vector3())
  let lastFacing = 0,
    turnLean = 0,
    flightTime = 0,
    climbing = 0,
    climbPhase = 0.065,
    gripAcross = 0,
    gripRise = 1,
    climbSide = 0,
    climbUp = 0
  function strike(kind: Strike, yaw: number, index: number, start = performance.now() / 1000, rate = 1) {
    if (kind === "whirl") {
      if (whirlSince === undefined) sawSpin = false
      whirlSince ??= start
      // A borrowed Frenzy may expire mid-spin. Preserve the phase at the rate change.
      if (rate !== attackRate) whirlSince = start - ((start - whirlSince) * attackRate) / rate
    } else whirlSince = undefined
    touchedDown = undefined
    attack = kind
    attackRate = rate
    attackYaw = yaw
    variant = index
    attackStart = start
  }
  function changeGrip(start: number, duration: number) {
    gripStart = start
    gripEnd = start + duration
    priorContact = waistContact
    for (const [i, limb] of rig.sides.entries()) lastGrip[i].copyFrom(limb.arm.end.position)
  }
  function loose(full: boolean, yaw: number, pitch: number, start = performance.now() / 1000) {
    // The string springs forward immediately. The drawing hand follows
    // through behind the cheek, even on a partial draw.
    if (equipped === 1 && draw > 0.25) changeGrip(start, 0.097)
    else gripEnd = start
    released = start
    releaseYaw = yaw
    releasePitch = pitch
    charged = full
  }
  function fire(kind: "bullet" | "orb" | "beam", yaw: number, pitch: number, time: number) {
    shot = { weapon: kind === "bullet" ? 3 : 4, beam: kind === "beam", yaw, pitch, time }
  }
  function throwBomb(instant: boolean, time: number) {
    throwStart = instant ? time - BOMB_THROW_MS / 1000 : time
  }

  // Keep the body in the vehicle's local frame. The same rig, outfit and
  // face remain visible through the windows, including after an outfit change.
  function sit(
    time: number,
    dt: number,
    p: Pick<Player, "character" | "skin"> & ItemPose,
    x: number,
    z: number,
    grip?: number | "reins" | "rail" | PaddleStroke,
    lift = 0,
  ) {
    const { character, skin } = p
    changeOutfit(character, skin)
    const casting = lift !== 0 && fishing(p)
    const bearing = casting ? seatBearing(p, root.rotation.y) : 0
    tackle.show(p, time, casting)
    blade.isVisible = sheath.isVisible = stave.isVisible = string.isVisible = false
    gear.nock(false)
    greatsword.isVisible = bomb.isVisible = false
    gun.isVisible = staff.isVisible = bag.isVisible = appearance.sling.isVisible = false
    focus = charge = draw = guard = raise = 0
    breakthrough = -1
    attackStart = released = -10
    shot = drawingSince = channelSince = undefined
    whirlSince = throwStart = primedSince = undefined
    pivot.position.set(x, lift, z)
    pivot.rotation.setAll(0)
    const driving = typeof grip === "number"
    const turn = driving ? grip : 0
    const mounted = grip === "reins"
    const paddle = typeof grip === "object" ? grip : undefined
    const breath = Math.sin(time * 2.8 + x + z)
    // Quinch's jacket extends well below his hip joint. Raise that joint
    // over an open seat so the hem clears the gunwale and the waterline.
    const wideSeat = character === "Quinch" && lift !== 0
    body.position.set(0, 0.483 + 0.004 * breath + (wideSeat ? 0.264 : 0), 0)
    rig.hips.rotate(null, 0, 0, 0)
    body.rotation.set(mounted ? 0.092 : driving ? 0.019 : -0.09, turn * 0.1, -turn * 0.12)
    if (paddle) body.rotation.set(0.074 + 0.07 * paddle.yaw ** 2, paddle.yaw * 0.54, paddle.roll * 0.12)
    if (casting) body.rotation.set(0.115, Math.max(-1.06, Math.min(1.06, bearing)), 0)
    rig.bendSpine(body.rotation)
    if (casting) {
      rig.look(0.052, Math.max(-0.59, Math.min(0.59, bearing - body.rotation.y)), 0, dt)
      rodGrip(wrists, leftTurn, rightTurn, body.position.y, appearance.fit.clearance, time,
        time - tackle.castAt, time - tackle.biteAt, bearing)
    } else rig.look(-body.rotation.x, driving ? turn * 0.72 : 0.14 * Math.sin(time * 0.87 + x), 0, dt)
    features.gaze.scaling.y = 1 - 0.93 * Math.max(0, 1 - Math.abs(((time + x) % 4.7) - 2.55) / 0.085)
    for (const { side, leg, hem, collar, arm, fist, palm } of appearance.limbs) {
      if (mounted) leg.solve(goal.set(side * 0.416, -0.197, 0.217), pole.set(side * 0.95, 0.38, 0.92), dt)
      else if (paddle) leg.solve(goal.set(side * 0.139, 0.368, 0.735), pole.set(side * 0.12, 1, 0.31), dt)
      else leg.solve(goal.set(side * 0.129, 0.21, driving ? 0.63 : 0.49), pole.set(side * 0.07, 1, 1), dt)
      leg.point(neutral)
      hem.node.position.setAll(0)
      hem.rotate(rig.hips, character === "Camie" ? -1.43 : 0, 0, 0)
      collar.node.position.x = collar.bind.x + side * appearance.fit.shoulder
      collar.rotate(rig.chest, 0, -side * 0.1, 0)
      if (casting) goal.copyFrom(wrists[side > 0 ? 1 : 0])
      else if (driving) {
        const a = side * 1.13 + turn * 1.65
        goal.set(Math.sin(a) * 0.169, 0.896 + Math.cos(a) * 0.159, 0.478)
      } else if (paddle) {
        const along = side * 0.31 * Math.cos(paddle.roll)
        goal.set(
          along * Math.cos(paddle.yaw),
          paddle.y + side * 0.31 * Math.sin(paddle.roll),
          paddle.z - along * Math.sin(paddle.yaw),
        )
      } else if (mounted) goal.set(side * 0.18, 0.832, 0.516)
      else if (grip === "rail") goal.set(side * rideRail.x, rideRail.y, rideRail.z)
      else if (wideSeat) goal.set(side * 0.237, 0.749, 0.499)
      else goal.set(side * 0.132, 0.685, 0.29)
      arm.solve(goal, pole.set(side * 0.35, -1, -0.39), dt, rig.chest)
      Quaternion.FromEulerAnglesToRef(grip !== undefined ? 0 : -1.69, -side * 0.22, 0, palmTurn)
      if (paddle) Quaternion.FromEulerAnglesToRef(-0.43, paddle.yaw, paddle.roll, palmTurn)
      arm.point(casting ? side > 0 ? rightTurn : leftTurn : palmTurn)
      fist.isVisible = casting || grip !== undefined
      palm.isVisible = !fist.isVisible
    }
    appearance.follow?.(time, dt, 0, 0, 0, 0, 0, 0, 0)
  }

  function pose(
    time: number,
    dt: number,
    dx: number,
    dz: number,
    ground: number,
    water: number,
    p: PoseState,
    localDraw?: number | null,
  ) {
    // Weapons, planted feet and in-flight attacks belong to the rig, not to an outfit.
    changeOutfit(p.character, p.skin)
    const runes = { superRune: p.superRune ?? "", buff: p.buff ?? "" } as const
    const power = activeSuper(runes)
    pivot.position.setAll(0)
    root.rotation.x = root.rotation.z = 0
    const { limbs, sling, fit, kneeClearance } = appearance
    const { gaze } = features
    const camie = p.character === "Camie"
    const quinch = p.character === "Quinch"
    const straight = quinch || p.character === "Deniel"
    const greeting = straight ? 0 : (p.greeting ?? 0)
    const follow = damp(15, dt)
    const below = p.dive ?? 0
    // Offshore swells lift a swimmer at the surface but fade below the crests.
    const surface = water * (1 - smooth(0, 1.8, below)) - below
    const contact = p.jump
      ? Math.max(ground, surface - FLOAT_DEPTH)
      : floatHeight(ground, surface, root.position.y - jump, dt)
    const launch = p.jump > 0 && lastJump <= 0
    if (launch) {
      airRun = p.stance === "stand" ? Math.max(sprint, Number(p.sprint)) : 0
      flightTime = 0
    }
    const lastY = root.position.y
    const arriving = (lastJump > 0 || settling) && p.jump <= 0 && !p.climbing
    if (arriving) {
      // The rendered body trails the last server sample. Finish the descent
      // at its incoming velocity instead of hovering over the landing point.
      descent = Math.min(15, Math.max(3.5, descent) + GRAVITY * dt)
      root.position.y = Math.max(contact, lastY - descent * dt)
    } else {
      const high = p.lift || p.climbing || p.jump || Math.abs(lastY - contact) > 0.52
      // Jump height is measured from the support, even when the support
      // changes from a jetty to a seabed many metres under the surface.
      root.position.y = high ? mix(lastY, Math.max(contact, ground + p.jump), damp(18, dt)) : contact
      descent =
        p.jump > 0 && !launch ? Math.min(15, Math.max(0, (lastY - root.position.y) / Math.max(dt, 0.001))) : 0
    }
    settling = arriving && root.position.y > contact
    const landed = arriving && !settling
    if (landed) impact.velocity += Math.min(6.3, 1.8 + descent * 0.48)
    const landing = Math.max(-0.16, impact.follow(0, dt) / 0.15)
    flightTime = p.jump > 0 || arriving ? flightTime + dt : 0
    // Drive the knee on takeoff, tuck at the apex, then reach for the landing.
    const tuck = smooth(0, 0.38, flightTime) * (1 - smooth(0.51, 0.86, flightTime))
    const extend = smooth(0.46, 0.86, flightTime)
    lastJump = p.jump
    jump = p.jump > 0 || settling ? Math.max(0, root.position.y - contact) : 0
    climbing = mix(climbing, Number(p.climbing), follow)
    // Animate the distance actually covered along the wall, excluding the swing around an awning.
    const across = p.climbing ? dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw) : 0
    const rise = p.climbing ? root.position.y - lastY : 0
    const distance = Math.hypot(across, rise)
    const strideLength = Math.max(distance, dt * 2.6, 0.001)
    climbSide = mix(climbSide, across / strideLength, follow)
    climbUp = mix(climbUp, rise / strideLength, follow)
    // Keep the last hand and foot offsets when hanging still. Advance
    // the next pair along the wall only when the player actually moves.
    if (distance > 0.0001) {
      const followGrip = damp(9, distance)
      gripAcross = mix(gripAcross, across / distance, followGrip)
      gripRise = mix(gripRise, rise / distance, followGrip)
    }
    const lastClimbPhase = climbPhase
    climbPhase = (climbPhase + distance / 1.4) % 1
    const climbCycle = Math.sin(2 * Math.PI * climbPhase)
    const climbMotion = Math.min(1, Math.hypot(climbSide, climbUp))
    const lastVx = vx,
      lastVz = vz
    const decay = damp(12, dt)
    const seconds = Math.max(dt, 0.001)
    vx = mix(vx, dx / seconds, decay)
    vz = mix(vz, dz / seconds, decay)
    // A reversal cancels velocity for a moment while the feet are still moving.
    // Use distance for effort and the velocity vector for balance and direction.
    travelSpeed = mix(travelSpeed, Math.hypot(dx, dz) / seconds, decay)
    const speed = Math.min(10, travelSpeed)
    const air = smooth(0.01, 0.69, jump)
    const swim = smooth(0.84, 1.47, water - ground) * (1 - air)
    const low = (1 - swim) * (1 - air)
    const stride = strideMotor.follow(smooth(0.075, 1.04, speed), dt)
    const jog = paceMotor.follow(smooth(2.55, 4.95, speed), dt)
    sprint = mix(sprint, Number(p.sprint) * smooth(2.5, 7.6, speed), follow)
    // Pass through a squat on the way to the ground. Reversing halfway
    // through the transition keeps the body's vertical momentum.
    const stance = p.stance === "crawl" ? 2 : p.stance === "crouch" ? 1 : 0
    const depth = Math.min(2, Math.max(0, stanceMotor.follow(stance, dt))) * low
    // In shallow water and raised pools, only the pose changes.
    // Duck beneath the surface without moving the buoyancy and camera anchor.
    // A swimmer dives directly, without the intermediate squat used on land.
    const dive = Math.min(1, Math.max(0, diveMotor.follow(Number(stance === 2 || below > 0.36), dt)))
    const duck = dive * smooth(0.5, 1, swim) * (1 - air) * (1 - climbing)
    const stroke = swim > 0 ? swimStroke.sample(speed, p.sprint, duck, dt) : undefined
    swimContact = swim > 0.6 ? stroke?.contact : undefined
    // Float the rig into the gate, then settle it onto the beacon. Keep
    // the camera and physical collision height fixed throughout.
    const liftOff = p.recallMs ? smooth(0.34, 1, 1 - p.recallMs / recallMs) : 0
    const returnLift = 1 - smooth(0, 0.39, time - arrival)
    pivot.position.y = -0.57 * duck * (1 - smooth(0, 1.1, below)) + 0.36 * Math.max(liftOff, returnLift)
    const lowered = Math.min(1, depth)
    const crawl = depth - lowered
    const crouch = lowered - crawl
    const upright = 1 - crawl
    const run = air * airRun
    const carryItem = !p.weapon && !p.climbing && !p.stunned && swim < 0.55 && crawl < 0.5
    if (equipped !== undefined && tackle.item !== (carryItem ? p.held ?? "" : "")) changeGrip(time - dt, 0.16)
    tackle.show(p, time, carryItem)
    const holdingRod = tackle.item === "rod"
    const casting = holdingRod && fishing(p)
    const eating = !!tackle.item && p.activity === "eating"
    // An effect can reach the client before the equip snapshot in the same tick.
    // Cancel on switching away, never while waiting for the new weapon to arrive.
    const hasClaymore = p.weapon === 5 && !p.climbing
    const hasBomb = p.weapon === 6 && !p.climbing
    const awaitingSpin = !sawSpin && whirlSince !== undefined && time - whirlSince < 0.12
    const spinning = hasClaymore && (!!p.spinning || awaitingSpin) && !p.stunned
    if (spinning && whirlSince === undefined) strike("whirl", p.yaw, 0, time, bladeRate(runes))
    if (p.spinning) sawSpin = true
    const strikeWeapon = attack === "punch" ? 0 : heavyStrike(attack) ? 5 : 2
    if (
      p.climbing ||
      p.stunned ||
      tackle.item ||
      (equipped === strikeWeapon && p.weapon !== equipped) ||
      (attack === "whirl" && !spinning && !awaitingSpin)
    ) {
      attackStart = -10
      whirlSince = undefined
      guard = 0
    }
    if (p.climbing || p.stunned || (equipped === 6 && !hasBomb)) throwStart = undefined
    let throwTime = hasBomb && throwStart !== undefined ? ((time - throwStart) * 1000) / BOMB_THROW_MS : -1
    if (throwTime > 1.47) {
      throwStart = undefined
      throwTime = -1
    }
    const priming =
      hasBomb && !p.stunned && throwTime < 0 && (localDraw === undefined ? p.aiming : localDraw !== null)
    primedSince = priming ? (localDraw ?? primedSince ?? time) : undefined
    if (p.climbing || (equipped === 1 && p.weapon !== 1)) {
      released = -10
      draw = 0
    }
    if (p.climbing || (shot && equipped === shot.weapon && equipped !== p.weapon)) shot = undefined
    const gunReady = p.weapon === 3 && !p.climbing
    const sniping = gunReady && power === "sharpshooter"
    const wandReady = p.weapon === 4 && !p.climbing
    const elapsed = shot && p.weapon === shot.weapon ? time - shot.time : 10
    const flash = 1 - smooth(0.088, sniping ? 0.62 : gunReady ? 0.23 : shot?.beam ? 0.57 : 0.38, elapsed)
    const kick = sniping
      ? 1.85 * pulse(elapsed, 0, 0.04, 0.077, 0.35)
      : gunReady
        ? pulse(elapsed, 0, 0.024, 0.037, 0.102)
        : pulse(elapsed, 0, 0.083, 0.115, shot?.beam ? 0.393 : 0.276)
    const channeling =
      wandReady && (localDraw === undefined ? p.aiming && elapsed > 0.06 : localDraw !== null)
    channelSince = channeling ? (localDraw ?? channelSince ?? time) : undefined
    const shouldRaise = (gunReady && p.aiming) || channeling || priming
    raise = mix(raise, Number(shouldRaise), damp(shouldRaise ? 25 : 12, dt))
    const toss = hasBomb ? throwForm(throwTime, raise) : null
    const aim = gunReady || wandReady ? Math.max(raise, flash) : 0
    const sightYaw = shot && flash > 0.1 ? shot.yaw : p.yaw
    const sightPitch = shot && flash > 0.1 ? shot.pitch : p.pitch
    const since = Math.max(0, time - released)
    // A tap can fall entirely between network snapshots. Give it the same release
    // pose as a held shot, without waiting for the aiming flag to make a round trip.
    const release = p.weapon === 1 ? 1 - smooth(0.087, charged ? 0.47 : 0.32, since) : 0
    if (equipped !== undefined && equipped !== p.weapon && !release && !flash) changeGrip(time - dt, 0.16)
    equipped = p.weapon
    const recoil = charged && p.weapon === 1 ? pulse(since, 0, 0.082, 0.149, 0.46) : 0
    const aiming =
      !p.climbing &&
      p.weapon === 1 &&
      (localDraw === undefined ? p.aiming && since > 0.067 : localDraw !== null)
    drawingSince = aiming ? (localDraw ?? drawingSince ?? time) : undefined
    const drawTime = time - (drawingSince ?? time)
    draw = mix(draw, Number(aiming), damp(aiming ? 18 : 12, dt))
    const bowPose = Math.max(draw, release)
    charge = aiming ? smooth(0, drawMs(runes) / 1000, drawTime) : release ? 0 : charge * Math.exp(-14 * dt)
    focus = aiming
      ? charge
      : channeling
        ? smooth(0, channelMs(runes) / 1000, time - channelSince!)
        : priming
          ? Math.min(1, ((time - primedSince!) * 1000) / BOMB_CHARGE_MS)
          : 0
    const pitch = release > 0 ? releasePitch : p.pitch
    const timing = strikeTiming(attack, variant)
    const duration = timing.seconds / attackRate
    let t = p.weapon === strikeWeapon ? Math.max(0, Math.min(1, (time - attackStart) / duration)) : 1
    // A replicated hold outlives any one event. Never rewind the blade on
    // a late packet or drop it between successive turns.
    if (spinning && whirlSince !== undefined) t = ((time - whirlSince) / duration) % 1
    if (attack === "plunge" && hasClaymore && attackStart >= 0) {
      if (landed || (!jump && t >= timing.contact)) touchedDown ??= time
      t =
        touchedDown === undefined
          ? Math.min(t, timing.contact)
          : Math.min(1, timing.contact + (time - touchedDown) / duration)
    }
    const punch = attack === "punch" && t < 1 ? boxing(variant, t) : null
    const sword = attack !== "punch" && t < 1 ? swordForm(attack, variant, t, sprint, air) : null
    const action = punch ?? sword
    const spin = sword?.sweep ?? 0
    const surge =
      p.stunned || p.climbing ? 0 : pulse(time - breakthrough, 0, 0.05, 0.145, 0.27) * upright * (1 - swim)
    const dash = Math.max(attack === "dash" ? (sword?.drive ?? 0) : 0, surge * (1 - air))
    const flying = attack === "airDash" ? (sword?.drive ?? 0) : 0
    const guardUp =
      p.weapon === 0 &&
      attack === "punch" &&
      time - attackStart < strikeTiming("punch", variant).seconds + 0.34
    guard = mix(guard, Number(guardUp), damp(guardUp ? 33 : 8, dt))
    const striking = !!action && (t < 0.92 || spinning)
    root.rotation.y = facing(
      root.rotation.y,
      striking ? attackYaw : release > 0.02 ? releaseYaw : sightYaw,
      p.climbing || !!striking || aiming || priming || release > 0.02 || aim > 0,
      dt,
    )
    turnLean = mix(
      turnLean,
      Math.max(-1, Math.min(1, turn(root.rotation.y - lastFacing) / Math.max(dt * 6, 0.01))),
      follow,
    )
    lastFacing = root.rotation.y
    // Keep a separate pivot so a full turn never changes camera-relative movement.
    pivot.rotation.y = sword?.pivot ?? 0
    // Roofs and piers are level even when the ground below them slopes.
    const prone = p.lift ? 0 : crawl * (1 - climbing)
    crawlSlope(root.position, root.rotation.y + pivot.rotation.y, prone, pivot.rotation)
    const strideYaw = root.rotation.y + (spinning ? pivot.rotation.y : 0)
    const sy = Math.sin(strideYaw),
      cy = Math.cos(strideYaw)
    const lateral = (vx * cy - vz * sy) / Math.max(0.1, travelSpeed)
    const forward = (vx * sy + vz * cy) / Math.max(0.1, travelSpeed)
    const sideStep = Math.abs(lateral) * lowered
    const grounded = low * (1 - climbing) * upright
    const resistance = grounded * (1 - Math.max(dash, flying, spin, bowPose))
    const ax = (vx - lastVx) / seconds,
      az = (vz - lastVz) / seconds
    const acceleration = drive.follow(Math.max(-1, Math.min(1, (ax * sy + az * cy) / 34)), dt) * resistance
    const banking = bank.follow(Math.max(-1, Math.min(1, (ax * cy - az * sy) / 35)), dt) * resistance
    const breath = Math.sin(time * 2.55)
    const {
      pace,
      running,
      support,
      frequency: cadence,
    } = gaitTiming(speed, jog, sprint, lowered, crawl, breath)
    // Shorten Camie's steps at the same travel speed. Contact paths use this same clock.
    const lightStep = camie && !action ? grounded * (1 - lowered) * (1 - Math.max(guard, bowPose)) : 0
    const frequency = cadence * (1 + lightStep * (0.092 - 0.048 * pace))
    const lastPhase = phase
    phase = (phase + dt * frequency * stride * (1 - air * 0.75) * (1 - swim)) % 1
    // Emit only at the support handoff, on the same clock as the planted feet.
    contactEvent = undefined
    if (p.climbing) {
      if ((lastClimbPhase < 0.5) !== (climbPhase < 0.5)) contactEvent = "climb"
    } else if (launch) contactEvent = "jump"
    else if (landed) contactEvent = descent > 12 ? "hard" : "land"
    else if (swim < 0.2 && !p.jump && !settling && speed > 0.35 && (lastPhase < 0.5) !== (phase < 0.5)) {
      contactEvent = "step"
    }
    // Arrive on the leading foot, irrespective of the stride at takeoff.
    if (landed || (descent > 1 && jump < 0.8 && jump > 0)) phase = 0.5
    const gait = phase * 2 * Math.PI
    const motion =
      stride * (1 - air) * (1 - swim) * (1 - Math.max(spinning ? 0.32 : spin, dash, flying, recoil))
    const sway = Math.sin(gait) * motion
    // The knee leads the ankle in flight. Bring the opposite shoulder
    // through sooner as ground contact gets shorter.
    const armPhase = gait + 0.22 + 0.51 * pace + 0.56 * running
    const swing = Math.cos(armPhase) * motion
    const pelvis = Math.cos(armPhase + 0.19) * motion
    const shoulders = chestTurn.follow(Math.cos(armPhase + 0.25) * motion, dt)
    // Walking rises over the support foot. Running compresses there and
    // reaches its high point in flight.
    const highPoint = (1 - 2 * pace) * Math.cos(gait * 2 - 2 * Math.PI * support + 0.135 * pace) * motion
    const balance = weight.follow(-Math.cos(gait - Math.PI * support + 0.47) * motion, dt)
    const hipDrop = pelvicTilt.follow(Math.sin(gait + 0.17) * motion, dt)
    const stable = (1 - 0.69 * Math.max(bowPose, aim)) * (1 - Math.max(spin, dash, flying))
    const twist = action?.twist ?? toss?.twist ?? 0
    const leadShift = punch?.shift ?? 0
    const baseY = 1.009 - 0.044 * motion + 0.005 * breath + (0.031 + 0.009 * pace) * highPoint * stable
    const squatY = 0.618 + 0.046 * motion + 0.028 * highPoint
    // Keep the deeper torso above the ground while the palms still plant
    // on the same stroke. Spread the extra height across hips and spine.
    const hipsY = mix(mix(baseY, squatY, lowered), (quinch ? 0.444 : 0.245) + 0.016 * highPoint, crawl)
    const compress = 0.157 * landing + (action?.bend ?? 0) + 0.054 * guard + 0.063 * bowPose + 0.052 * recoil
    const rest = (1 - stride) * low * (1 - guard) * (1 - Math.max(bowPose, aim))
    // Quinch and Deniel breathe at rest with the feet even and arms down.
    const idle = straight && !action ? rest * lowered : rest
    const relaxed = !straight && !p.weapon && !tackle.item && !action ? idle * (1 - lowered) * (1 - climbing) : 0
    // Let a free arm hang from its own shoulder. The menu wave still has
    // a hand on the waist, then both wrists settle beside the hips.
    const standing = (1 - lowered) * (1 - climbing) * rest
    const busy = Math.max(sword?.weight ?? 0, punch?.hand.weight ?? 0, toss?.throwing ?? 0, raise, dash)
    const resting = holdingRod || gunReady || hasClaymore ? 0 : Math.max(0, standing * (1 - busy))
    const presenting = camie ? greeting * relaxed : 0
    const shift = Math.sin(time * 1.07 + 0.42 * breath) * idle
    body.position.set(
      (0.052 - 0.023 * pace + 0.025 * crouch) * balance -
        0.033 * sideStep * swing +
        0.023 * turnLean +
        0.048 * banking +
        leadShift +
        0.014 * idle +
        0.018 * shift,
      hipsY + 0.012 * resting - compress * upright * (1 - 0.62 * crouch),
      -0.14 * crouch + (action?.advance ?? 0) - 0.087 * recoil + 0.012 * sway * swing,
    )
    body.rotation.set(
      mix(
        0.016 * (1 - rest + idle) +
          stable *
            (0.035 * motion +
              0.064 * pace +
              0.085 * running -
              0.035 * highPoint +
              0.14 * acceleration +
              (0.08 + 0.28 * tuck - 0.12 * extend) * run) +
          0.476 * lowered +
          0.2 * landing +
          (action?.lean ?? toss?.lean ?? 0) +
          0.21 * surge +
          0.09 * guard -
          0.23 * recoil -
          0.185 * bowPose * Math.sin(pitch) +
          aim * (0.081 - 0.21 * Math.sin(sightPitch)) -
          (gunReady ? 0.048 : 0.146) * kick,
        (quinch ? 1.66 : 1.4) + 0.037 * highPoint - 0.017 * breath,
        crawl,
      ) +
        (stroke?.pitch ?? 0) * swim,
      -(0.137 + 0.088 * pace) * shoulders * stable +
        0.096 * crawl * sway +
        0.964 * bowPose * upright +
        (gunReady ? 0.358 : -0.346) * aim * upright +
        twist +
        0.137 * guard +
        0.042 * idle +
        0.026 * shift,
      -0.074 * balance +
        0.026 * hipDrop -
        0.154 * banking -
        0.09 * turnLean * stride -
        (0.11 + 0.09 * tuck) * run * stable +
        (action?.roll ?? toss?.roll ?? 0) -
        0.075 * sideStep * lateral -
        0.135 * bowPose +
        0.11 * recoil -
        0.016 * shift +
        0.092 * sway * crawl,
    )
    body.position.x = mix(body.position.x, 0.075 * climbSide + 0.038 * climbCycle, climbing)
    body.position.y = mix(body.position.y, 0.865 + 0.028 * climbCycle + breath * 0.009, climbing)
    body.position.z = mix(body.position.z, quinch ? -0.159 : -0.066, climbing)
    body.position.x += lightStep * (0.022 * idle + 0.013 * balance)
    body.rotation.x -= lightStep * (0.025 + 0.027 * pace)
    body.rotation.z += lightStep * (0.044 * idle + 0.021 * balance)
    body.rotation.y += relaxed * (camie ? 0.077 : -0.135)
    body.rotation.z += relaxed * (camie ? 0.006 : -0.05)
    body.rotation.x = mix(body.rotation.x, 0.23, climbing)
    body.rotation.y = mix(body.rotation.y, 0.16 * climbCycle, climbing)
    body.rotation.z = mix(body.rotation.z, 0.07 * climbCycle, climbing)
    if (casting) {
      body.rotation.x += p.activity === "bite" ? 0.16 : 0.085
      body.rotation.y -= 0.119
    }
    if (stroke) {
      body.position.y += stroke.rise * swim
      // Roll about the long axis through the hips. Rotating around the rig's
      // foot origin would send the entire swimmer sideways on every pull.
      const roll = stroke.roll * swim * (1 - Math.max(guard, aim, bowPose, climbing, air, spin))
      pivot.rotation.z += roll
      pivot.position.x += body.position.y * Math.sin(roll)
      pivot.position.y += body.position.y * (1 - Math.cos(roll))
    }
    const swimLimbs = stroke && limbs.map(({ side }) => stroke.limb(side, body.position.y))
    // Hip sockets share the pelvis transform. Split counter-rotation up the
    // spine so the waist follows the legs while the shoulders lead the reach.
    const hipTurn = mix(
      0.34 * twist + 0.21 * bowPose + (0.131 + 0.086 * pace) * pelvis * stable,
      -0.105 * climbCycle,
      climbing,
    )
    const hipLean = body.rotation.x * (0.34 + 0.44 * Math.max(crawl, swim, flying) + 0.16 * spin)
    const hipRoll =
      body.rotation.z * (0.23 + 0.5 * flying) +
      (0.068 * hipDrop - 0.024 * balance) * grounded -
      0.082 * swing * crawl +
      lightStep * (0.045 * hipDrop - 0.056 * idle)
    rig.hips.rotate(null, hipLean, hipTurn, hipRoll)
    gaze.scaling.y = 1 - 0.93 * Math.max(0, 1 - Math.abs(((time + 1) % 4.7) - 2.55) / 0.085)

    let sink = 0
    for (let i = 0; i < limbs.length; i++) {
      const limb = limbs[i],
        s = limb.side
      const ankle = feet[i].goal
      const step = footPath(phase + i * 0.5, speed, frequency, support, pace, running)
      const lift = step.height * motion * (1 + 0.037 * s + 0.027 * breath)
      const travel = step.travel * motion
      const lateralTravel = lateral * travel
      const leftFoot = s < 0
      const footwork = (1 - 0.73 * motion) * low * upright
      const stepIn = action?.step ?? 0
      const width =
        0.136 +
        fit.hip -
        0.034 * motion -
        lightStep * (0.024 - 0.006 * motion) +
        0.117 * crouch +
        0.078 * crawl +
        0.101 * spin +
        (0.054 * guard + 0.071 * bowPose + (casting ? 0.073 : 0)) * footwork
      // Side steps widen first and gather second, without crossing the feet.
      const x = s * width + lateralTravel * (s * lateralTravel > 0 ? 0.77 : 0.25)
      const z =
        travel * forward -
        0.085 * crouch +
        s * (0.134 * crouch * sideStep - (0.064 * idle + 0.158 * guard + 0.162 * bowPose) * footwork) +
        (punch ? (leftFoot ? 1 : -0.33) : -s) * stepIn * footwork +
        (leftFoot ? 0.14 : -0.26) * recoil
      ankle.set(x, 0.105 + lift + 0.015 * spin, z)
      const toeAngle =
        s * (0.12 - (0.061 + 0.051 * motion) * lightStep) + 0.12 * lateral + 0.2 * bowPose + twist * (leftFoot ? 0.21 : 0.46)
      // Don't pin the reaching shoe to the terrain before it touches down.
      const planting =
        jump > 0 || spinning ? 0 : motion * low * (1 - climbing) * smooth(0.58, 0.92, forward) * (1 - guard)
      let progress = step.progress
      let roll = step.pitch * motion * (1 - 0.17 * crouch) * (1 - climbing)
      if (crawl > 0.0001) {
        // Drive off the toes. A low crawl uses a shorter push than the
        // opposite hand's pull, with a bent knee coming around the side.
        const push = stepCycle(phase + i * 0.5, speed, frequency, 0.377)
        ankle.x = mix(x, s * (0.174 + 0.092 * push.lift * motion) + push.travel * lateral, crawl)
        ankle.y = mix(ankle.y, 0.105 + 0.062 * push.lift * motion, crawl)
        ankle.z = mix(z, -0.713 + push.travel * forward + (0.059 * s - 0.105) * idle, crawl)
        roll = mix(roll, 0.739 - 0.296 * push.lift * motion + 0.083 * s * swing, crawl)
        progress = mix(progress, push.progress, crawl)
      }
      feet[i].plant.update(ankle, progress, planting, dx, dz, root.rotation.y)
      const contact = low * (1 - climbing) * (1 - smooth(0.004, 0.072, ankle.y - 0.105))
      const heel =
        roll +
        sole(
          ankle,
          root.position,
          root.rotation.y + pivot.rotation.y,
          toeAngle,
          ground,
          !!p.lift,
          contact * (1 - prone),
          roll,
        )
      const lead = s === 1
      ankle.x += s * run * (lead ? 0.19 : 0.08) * tuck
      ankle.y = mix(
        ankle.y,
        lead
          ? 0.28 + (0.14 + 0.3 * airRun) * tuck - 0.11 * extend
          : 0.22 + (0.13 + 0.21 * airRun) * tuck - 0.085 * extend,
        air,
      )
      ankle.z = mix(
        ankle.z,
        lead ? 0.34 + 0.12 * airRun - 0.15 * tuck - 0.17 * extend : -0.37 - 0.23 * airRun + 0.42 * extend,
        air,
      )
      const toe = (punch ? (leftFoot ? 0.038 : 0.46) * punch.hand.extension : 0) * footwork
      const shuffle = (leftFoot ? pulse(t, 0, 0.13, 0.15, 0.295) : pulse(t, 0.36, 0.58, 0.66, 0.9)) * stepIn
      ankle.y += toe * 0.16 + shuffle * 0.37 * footwork
      ankle.z = mix(ankle.z, leftFoot ? 0.51 : -0.441, dash)
      ankle.y = mix(ankle.y, leftFoot ? 0.108 : 0.248, dash)
      ankle.z = mix(ankle.z, leftFoot ? -0.438 : -0.835, flying)
      ankle.y = mix(ankle.y, leftFoot ? 0.69 : 0.807, flying)
      ankle.x += s * (0.105 * flying + 0.031 * dash)
      // Pivot on one ball of the foot and sweep the other leg through the turn.
      const pass = spinning
        ? Math.max(0, s * Math.sin(2 * Math.PI * t))
        : spin * Math.sin(Math.PI * smooth(0.4, 0.88, t))
      if (!leftFoot) {
        ankle.y += 0.236 * pass
        ankle.z -= 0.224 * pass
      } else ankle.y += (spinning ? 0.172 : 0.038) * pass
      // As the chest tips down, float the heels up behind the hips and
      // keep the alternating kick clear of the lake bed near the shore.
      const kick = swimLimbs?.[i]
      if (kick) {
        ankle.x = mix(ankle.x, kick.ankleX, swim)
        ankle.y = mix(ankle.y, kick.ankleY, swim)
        ankle.z = mix(ankle.z, kick.ankleZ, swim)
      }
      if (climbing > 0.0001) {
        const hold = stepCycle(climbPhase + 0.39 + i * 0.5, 1.4, 1, 0.34)
        ankle.x = mix(ankle.x, s * 0.232 + 0.73 * gripAcross * hold.travel, climbing)
        ankle.y = mix(ankle.y, 0.354 + gripRise * hold.travel, climbing)
        ankle.z = mix(ankle.z, holdDistance - 0.224 - 0.093 * hold.lift * climbMotion, climbing)
      }
      Quaternion.FromEulerAnglesToRef(
        heel +
          air * (lead ? 0.2 : 0.89) +
          swim * (kick?.toe ?? 0) +
          toe +
          (leftFoot ? 0 : 0.71 * dash) +
          0.673 * flying +
          0.26 * pass,
        toeAngle + 0.24 * pass + swim * (kick?.toeOut ?? 0),
        0,
        feet[i].rotation,
      )
      // A support ankle must be reachable even on a slope. Lower the shared
      // pelvis first, then solve both legs against the same corrected origin.
      hipOffset.copyFrom(limb.leg.upper.node.position).applyRotationQuaternionInPlace(rig.hips.orientation)
      const rx = ankle.x - hipOffset.x - body.position.x,
        rz = ankle.z - hipOffset.z - body.position.z
      const reachY = Math.sqrt(Math.max(0, (1.985 * legLength) ** 2 - rx * rx - rz * rz))
      // Only support feet can compress the pelvis. The free leg can
      // straighten in flight without dragging the torso toward the ground.
      sink = Math.max(sink, (body.position.y + hipOffset.y - ankle.y - reachY) * (1 - smooth(0, 0.026, lift)))
    }
    const compression = Math.min(0.13, sink) * grounded
    // Absorb the impact over several frames. Reaching full extension for
    // a moment should not pull the spine down at the speed of the shoe.
    body.position.y -= suspension.follow(compression, dt)
    rig.hips.position.copyFrom(body.position)
    rig.bendSpine(body.rotation)
    rig.look(
      -body.rotation.x * 0.75 -
        0.075 * crawl -
        0.078 * run -
        0.68 * (bowPose * pitch + aim * sightPitch) +
        0.022 * highPoint -
        0.28 * climbUp * climbing +
        (camie ? -0.03 : 0.123) * greeting +
        (casting ? 0.083 : eating ? 0.16 + 0.052 * Math.sin((time - tackle.eatAt) * 17) : 0),
      -body.rotation.y * (0.7 + 0.2 * Math.max(bowPose, aim)) +
        0.77 * swim * (stroke?.inhale ?? 0) +
        0.08 * turnLean +
        0.045 * idle * Math.sin(time * 1.3) -
        0.285 * spin +
        0.48 * climbSide * climbing,
      -body.rotation.z * 0.7 - lightStep * (0.064 * idle + 0.024 * shift) + (camie ? -0.1 : 0.058) * greeting,
      dt,
    )
    rig.chest.orientation.conjugateToRef(inverseChest)
    for (let i = 0; i < limbs.length; i++) {
      const { side: s, leg, collar, arm, hem } = limbs[i]
      const lead = s === 1
      pole.set(s * (0.17 + crouch * 0.34 + crawl * 1.39 + 0.68 * climbing), -crawl * 0.55, 1)
      const pull = swimLimbs?.[i]
      if (pull) {
        pole.x = mix(pole.x, pull.kneeX, swim)
        pole.y = mix(pole.y, pull.kneeY, swim)
      }
      leg.solve(feet[i].goal, pole, dt, undefined, 0.8 * resting)
      leg.point(feet[i].rotation)
      // Lift the front hem over the advancing thigh without pulling up
      // the back of the jacket or rotating the waistband with the chest.
      leg.lower.position.subtractToRef(leg.upper.position, direction)
      direction
        .scaleInPlace(1 / legLength)
        .applyRotationQuaternionInPlace(rig.hips.orientation.conjugateToRef(inverseHips))
      if (camie) {
        // Let pleats hang freely until a thigh pushes them out. Each side
        // pivots at the hip socket, even when the knee is above the belt.
        const push = smooth(0.008, 0.098, 1 + direction.y)
        const tilt = hem.node.rotationQuaternion!
        Quaternion.FromUnitVectorsToRef(down, direction, tilt)
        Quaternion.SlerpToRef(neutral, tilt, push, tilt)
        hipOffset.copyFrom(leg.upper.node.position).applyRotationQuaternionInPlace(tilt)
        leg.upper.node.position.subtractToRef(hipOffset, hem.node.position)
      } else {
        const gather = smooth(0.5, 0.94, direction.z)
        const rise = Math.min(0.127, Math.max(0, 0.106 + 0.162 * direction.y))
        hem.node.position.set(
          0,
          gather * rise * (quinch ? 1.7 : 1),
          0.019 * gather - (quinch ? 0.172 * crawl : 0),
        )
        hem.node.rotationQuaternion!.set(0, 0, 0, 1)
      }

      const { pump, upper, lower } = arms[i].sample(armPhase, motion, pace, running, breath, dt, lightStep)
      // The punching shoulder rolls in to meet the shared contact line.
      const reach = punch?.hand.side === s ? punch.hand.extension : 0
      collar.node.position.x = collar.bind.x + s * fit.shoulder * (1 - reach)
      const protraction =
        reach + (s === 1 ? (sword?.drive ?? (wandReady ? aim : 0)) : gunReady ? aim : bowPose)
      collar.rotate(
        rig.chest,
        0,
        -s * (0.147 * pump + 0.204 * protraction),
        s * (0.032 * motion + 0.064 * pump + 0.121 * climbing + 0.063 * protraction + 0.018 * breath),
      )
      arm.upper.locate(collar)
      const shoulder = arm.upper.position
      const hand = wrists[i]
      elbows[i].set(s * (0.172 - 0.081 * pump), -Math.cos(upper), Math.sin(upper))
      hand.set(
        s *
          (0.297 +
            fit.clearance +
            0.026 * pace -
            0.146 * Math.max(0, pump) * pace -
            0.021 * lightStep * idle) +
          0.029 * banking,
        shoulder.y - armLength * (Math.cos(upper) + Math.cos(lower)) + 0.01,
        shoulder.z + armLength * (Math.sin(upper) + Math.sin(lower)) + 0.024,
      )
      if (resting > 0) {
        // Work out the drop from the lateral and forward offsets, keeping
        // some slack for a soft bend even on the widest shoulders.
        const span = appearance.restSpan + 0.005 * s * breath
        const x = body.position.x + s * span
        const z = body.position.z + 0.06 - s * 0.012 + 0.008 * breath
        const reach = 2 * armLength - 0.011
        const drop = Math.sqrt(Math.max(0, reach ** 2 - (x - shoulder.x) ** 2 - (z - shoulder.z) ** 2))
        goal.set(x, shoulder.y - drop, z)
        Vector3.LerpToRef(hand, goal, resting, hand)
        goal.set(s * (quinch ? 0.68 : 0.18), -0.24, -1)
        Vector3.LerpToRef(elbows[i], goal, resting, elbows[i])
      }
      if (presenting && s < 0) {
        goal.set(-0.183, 0.082, 0.074)
        goal.applyRotationQuaternionInPlace(rig.hips.orientation).addInPlace(body.position)
        Vector3.LerpToRef(hand, goal, presenting, hand)
        goal.set(-0.312, -0.99, -0.43)
        Vector3.LerpToRef(elbows[i], goal, presenting, elbows[i])
      }
      if (greeting && s === (camie ? 1 : -1)) {
        // Camie waves. Shabu reaches for the hinge of his shades as he nods.
        if (camie) goal.set(0.303 + 0.024 * Math.sin(time * 9), -0.14, 0.212)
        else goal.set(-0.188, -0.055, 0.145)
        goal.applyRotationQuaternionInPlace(rig.crown.orientation).addInPlace(rig.crown.position)
        goal.z += 0.285 * (1 - greeting)
        Vector3.LerpToRef(hand, goal, greeting, hand)
        goal.set(s * (camie ? 0.38 : 0.97), -0.87, 0.56)
        Vector3.LerpToRef(elbows[i], goal, greeting, elbows[i])
      }
      // Let the free arm swing around the scabbard as it passes the hip.
      if (p.weapon === 2 && s < 0) {
        const clear = (1 - smooth(0.08, 0.49, hand.z)) * (1 - lowered)
        hand.x -= mix(0.109, 0.019, resting) * clear
        hand.z += 0.041 * resting
        elbows[i].x -= 0.119 * clear * (1 - resting)
      }
      // Pass the advancing knee on the outside. The other hand reaches
      // forward to balance the weight over the planted foot.
      hand.x = mix(hand.x, s * (0.427 + kneeClearance - 0.053 * pump) + 0.066 * lateral, lowered)
      hand.y = mix(hand.y, shoulder.y - 0.454 + 0.091 * pump - 0.049 * s * sway, lowered)
      hand.z = mix(hand.z, shoulder.z + 0.133 + 0.333 * pump - 0.092 * s * idle, lowered)
      if (crawl > 0.0001) {
        const pull = stepCycle(phase + (1 - i) * 0.5, speed, frequency, 0.561)
        hand.x = mix(hand.x, s * (0.31 + 0.092 * pull.lift * motion) + pull.travel * lateral, crawl)
        hand.y = mix(hand.y, 0.044 + pull.lift * 0.116 * motion, crawl)
        hand.z = mix(hand.z, 0.762 + pull.travel * forward - 0.078 * s * idle, crawl)
        palms[i].update(hand, pull.progress, crawl * motion, dx, dz, root.rotation.y)
      }
      if (pull) {
        hand.x = mix(hand.x, pull.handX, swim)
        hand.y = mix(hand.y, shoulder.y + pull.handY, swim)
        hand.z = mix(hand.z, shoulder.z + pull.handZ, swim)
      }
      hand.x = mix(hand.x, s * (0.53 - 0.19 * airRun + 0.3 * extend), air)
      hand.y = mix(hand.y, lead ? 0.91 + 0.22 * tuck : 1.37 + 0.3 * airRun - 0.51 * extend, air)
      hand.z = mix(hand.z, lead ? -0.23 - 0.18 * tuck : 0.51 - 0.28 * extend, air)
      if (guard > 0.001) {
        goal.set(s * (0.166 + 0.04 * sprint), 0.235 + 0.026 * s, 0.29 - s * 0.044 + 0.041 * pump)
        goal.applyRotationQuaternionInPlace(rig.chest.orientation).addInPlace(rig.chest.position)
        Vector3.LerpToRef(hand, goal, guard, hand)
      }
      if (punch?.hand.side === s) {
        const strike = punch.hand
        const level = strike.y + (hipsY - 1.002) * 0.9 - crawl * 0.27 - 0.105 * air + 0.034 * sprint
        hand.x = mix(hand.x, strike.x, strike.weight)
        hand.y = mix(hand.y, level, strike.weight)
        hand.z = mix(hand.z, strike.z + 0.27 * crawl + 0.079 * sprint, strike.weight)
      }
    }

    // Free both arms between attacks. Keep the selected weapon and let a
    // draw, shot or strike interrupt the stroke immediately.
    const swimmingFree = !!p.weapon && swim > (stowed ? 0.38 : 0.72) &&
      !p.aiming && !action && !aiming && !priming && throwTime < 0 && Math.max(aim, bowPose, raise) < 0.04
    if (stowed !== swimmingFree) changeGrip(time - dt, 0.15)
    stowed = swimmingFree
    if (swimContact && ((p.weapon && !stowed) || action || guard > 0.2)) swimContact = "glide"
    if (swimContact && swimContact !== "glide" && !contactEvent) contactEvent = "stroke"
    const hasSword = p.weapon === 2 && !p.climbing && !stowed
    const hasBow = p.weapon === 1 && !p.climbing && !stowed
    // A strike can arrive with the equip snapshot. Give it priority.
    const gripBlend =
      time >= gripEnd || action || p.climbing
        ? 1
        : Math.max(smooth(gripStart, gripEnd, time), aiming ? draw : aim)
    // Ease the wrist away from the waist before restoring jacket clearance.
    waistContact = mix(priorContact, presenting, gripBlend)
    const bowContact = hasBow ? smooth(0.17, 0.61, bowPose) : 0
    // Lift the supporting hand before putting a weapon in it.
    const ready = !stowed && (crawl < 0.5 || gripBlend > 0.78 || aiming || release > 0)
    blade.isVisible = hasSword && ready
    greatsword.isVisible = hasClaymore && ready
    bomb.isVisible = hasBomb && ready && (throwTime < 1 || throwTime >= 1.4)
    const firearm = gear.firearm(sniping)
    if (gun !== firearm) gun.isVisible = false
    gun = firearm
    gun.isVisible = gunReady && ready
    staff.isVisible = wandReady && ready
    if (wandReady) staff.scaling.setAll(power === "arcane" ? 1.35 : 1)
    sheath.isVisible = p.weapon === 2
    bag.isVisible = sling.isVisible = p.weapon === 1
    bag.position.z = -0.208 - fit.back
    stave.isVisible = string.isVisible = hasBow && ready
    const twin = hasBow && power === "sharpshooter"
    gear.nock(aiming, twin)
    if (hasBow) stave.scaling.set(twin ? 1.17 : 1, twin ? 1.1 : 1, 1)
    const [left, right] = wrists
    if (sheath.isVisible) {
      // Roll the scabbard up onto the back of the hip when going prone.
      sheath.position.set(
        -0.233 - 0.88 * fit.clearance + 0.065 * crawl - (camie ? 0.021 : 0) * resting,
        0.063,
        0.033 - 0.19 * crawl - (camie ? 0.075 : 0.122) * resting,
      )
      sheath.rotation.set(
        0.916 + 0.218 * sprint + 0.031 * swing + 0.53 * crawl + 0.25 * crouch + 0.196 * spin - hipLean,
        -0.036 - 0.75 * hipTurn,
        -0.054,
      )
    }
    const trail = running * (1 - air)
    if (hasSword) {
      const weight = sword?.weight ?? 0
      const restHeight = body.position.y - 0.145 + 0.151 * pace + 0.049 * swing + 0.191 * air + 0.163 * crouch
      right.set(
        0.369 + 0.72 * fit.clearance + 0.033 * running + 0.12 * air,
        mix(restHeight - trail * (0.068 + 0.062 * swing), 0.203 + 0.032 * swing, crawl),
        0.184 -
          0.424 * running +
          0.127 * swing +
          trail * (0.094 + 0.064 * swing) +
          0.48 * crawl +
          0.28 * crouch -
          0.152 * run,
      )
      right.x = mix(right.x, body.position.x + 0.326 + fit.clearance * 0.87, resting)
      right.y -= 0.042 * resting
      right.z -= 0.051 * resting
      const carry = 0.451 + 1.77 * running + 0.52 * air + trail * (0.051 * sway - 0.093 * swing) - 0.09 * resting
      const down = -0.627 + 0.209 * running + 0.057 * sway + 0.554 * crawl + 0.226 * crouch - 0.118 * resting
      direction.set(Math.sin(carry) * Math.cos(down), Math.sin(down), Math.cos(carry) * Math.cos(down))
      if (sword) {
        right.x = mix(right.x, sword.x, weight)
        right.y = mix(right.y, body.position.y + sword.y - 0.076 * crawl, weight)
        right.z = mix(right.z, sword.z + 0.31 * crawl + 0.074 * sprint, weight)
        // Route the hilt around the ribs while changing between a trailing
        // sprint carry and a cross-body slash.
        const transit = 4 * weight * (1 - weight)
        const crossing = smooth(-0.08, 0.4, 0.25 - sword.x)
        right.z += transit * (0.087 + 0.34 * Math.max(sprint, air)) * crossing
        right.x += transit * (0.085 + 0.063 * sprint)
        const horizontal = Math.cos(sword.elevation)
        direction.x = mix(direction.x, Math.sin(sword.azimuth) * horizontal, weight)
        direction.y = mix(direction.y, Math.sin(sword.elevation), weight)
        direction.z = mix(direction.z, Math.cos(sword.azimuth) * horizontal, weight)
        // The off hand balances a lunge, tucks during the turn, and takes
        // the bottom of the hilt on the downward two-handed cut.
        if (attack === "cut" && variant === 2) {
          grip.copyFrom(right)
          direction.scaleAndAddToRef(-0.131, grip)
          Vector3.LerpToRef(left, grip, weight, left)
        } else {
          left.x = mix(left.x, -0.442 - 0.23 * flying + 0.285 * spin, weight)
          left.y = mix(left.y, body.position.y + 0.239 + 0.186 * spin - 0.19 * flying, weight)
          left.z = mix(left.z, 0.12 + 0.27 * sword.coil - 0.51 * sword.drive + 0.353 * spin, weight)
          if (attack === "spin") {
            const gather = pulse(t, 0.259, 0.332, 0.361, 0.457)
            left.x -= 0.168 * gather
            left.z += 0.117 * gather
            left.y -= 0.092 * gather
          }
        }
      }
      // Keep the point above the ground on low guards and cross-body finishes.
      direction.normalize()
      const minY = -Math.max(0, right.y - 0.073) / bladeTip
      if (low > 0.5 && direction.y < minY) {
        const angle = Math.atan2(direction.x, direction.z)
        const horizontal = Math.sqrt(1 - minY * minY)
        direction.set(Math.sin(angle) * horizontal, minY, Math.cos(angle) * horizontal)
      }
      Quaternion.FromUnitVectorsToRef(up, direction, rightTurn)
    }
    if (hasBow) {
      const back = gear.flex(charge)
      const tilt = -pitch * bowPose
      const shoulderY = body.position.y + 0.615 - 0.283 * crawl
      const span = 0.709 + 0.12 * charge - 0.102 * release + 0.026 * sprint
      const carryHeight = body.position.y - 0.104 + 0.148 * pace - 0.081 * swing + 0.162 * air
      left.x = mix(-0.416 - 0.69 * fit.clearance - 0.036 * running - 0.066 * air, 0.075, bowPose)
      left.y = mix(
        mix(carryHeight - trail * (0.082 - 0.054 * swing), 0.231 - 0.045 * swing, crawl),
        shoulderY - span * Math.sin(tilt) + 0.093 * recoil,
        bowPose,
      )
      left.z = mix(
        0.113 - 0.167 * swing - 0.18 * running + 0.493 * crawl + 0.19 * fit.clearance * resting,
        span * Math.cos(tilt) + crawl * 0.407,
        bowPose,
      )
      Quaternion.FromEulerAnglesToRef(
        tilt + (1.146 + 0.139 * running + 0.296 * crawl - 0.065 * sway) * (1 - bowPose) - 0.076 * recoil,
        -0.126 * (1 - bowPose),
        (0.19 + 0.12 * sway + 0.128 * air) * (1 - bowPose) -
          bowPose * (0.21 + 0.16 * air + 0.076 * sprint + 1.08 * crawl),
        leftTurn,
      )
      // A prone archer follows the hill. Keep the drawn arrow on the sight line.
      if (prone > 0.0001 && bowPose > 0) {
        Quaternion.FromEulerAnglesToRef(pivot.rotation.x * bowPose, 0, pivot.rotation.z * bowPose, levelAim)
        levelAim.conjugateInPlace()
        levelAim.multiplyToRef(leftTurn, leftTurn)
        direction.set(0, -span * Math.sin(tilt), span * Math.cos(tilt))
        goal.copyFrom(direction).applyRotationQuaternionInPlace(levelAim).subtractInPlace(direction)
        goal.scaleAndAddToRef(bowPose, left)
      }
      // The pulling hand follows the nock in bow space, including when aiming uphill.
      grip.set(0.037, 0.044, back)
      grip.applyRotationQuaternionInPlace(leftTurn).addInPlace(left)
      grip.x = mix(grip.x, 0.185 + 0.137 * recoil, release)
      grip.y = mix(grip.y, shoulderY + 0.044, release)
      grip.z = mix(grip.z, -0.21 - 0.121 * recoil + 0.37 * crawl, release)
      Vector3.LerpToRef(right, grip, bowPose, right)
    }
    if (!stowed && (gunReady || wandReady || hasBomb || hasClaymore)) {
      const grip = {
        wrists,
        leftShoulder: limbs[0].arm.upper.position,
        rightShoulder: limbs[1].arm.upper.position,
        leftTurn,
        rightTurn,
        hips: body.position.y,
        clearance: fit.clearance,
        aim,
        pitch: sightPitch,
        kick,
        swing,
        crawl,
        crouch,
        slope: pivot.rotation,
      }
      if (hasClaymore) braceClaymore(grip, sword)
      else if (toss) aimBomb(grip, toss)
      else if (gunReady) aimRifle(grip, sniping)
      else aimWand(grip)
    }
    if (holdingRod)
      rodGrip(wrists, leftTurn, rightTurn, body.position.y, fit.clearance, time, time - tackle.castAt, time - tackle.biteAt)
    else if (tackle.item)
      foodGrip(right, rightTurn, body.position.y, rig.crown.position, fit.clearance, time, time - tackle.eatAt)
    for (let i = 0; i < limbs.length; i++) {
      const limb = limbs[i],
        s = limb.side
      const holds =
        holdingRod ||
        (!!tackle.item && s === 1) ||
        gun.isVisible ||
        greatsword.isVisible ||
        ((blade.isVisible || staff.isVisible || bomb.isVisible) && s === 1) ||
        (stave.isVisible && s === -1)
      limb.fist.isVisible =
        holds ||
        (s === 1 && bowPose > 0.14) ||
        guard > 0.16 ||
        (s === -1 && variant === 2 && attack === "cut" && t < 0.74) ||
        (pace > 0.58 && !p.climbing && swim < 0.5)
      limb.palm.isVisible = !limb.fist.isVisible
      Vector3.LerpToRef(lastGrip[i], wrists[i], gripBlend, goal)
      if (climbing > 0.0001) {
        const hold = stepCycle(climbPhase + i * 0.5, 1.4, 1, 0.36)
        goal.x = mix(goal.x, s * 0.293 + 0.84 * gripAcross * hold.travel, climbing)
        goal.y = mix(goal.y, 1.61 + gripRise * hold.travel, climbing)
        goal.z = mix(goal.z, holdDistance - 0.037 - 0.086 * hold.lift * climbMotion, climbing)
      }
      const arm = limb.arm
      const hook = punch?.hand.side === s && punch.hook ? punch.hand.weight : 0
      // A forward reach bends down, a low wrist bends back, and a high
      // guard folds forward. Work in the chest frame even during a spin.
      goal.subtractToRef(arm.upper.position, direction)
      direction.applyRotationQuaternionInPlace(inverseChest).normalize()
      pole
        .set(
          s * (0.35 + 0.86 * crawl + 0.43 * climbing + 0.7 * bowPose + 1.44 * hook),
          -Math.max(0.28, direction.z) * (1 - 0.88 * hook),
          Math.min(0.54, direction.y),
        )
        .applyRotationQuaternionInPlace(rig.chest.orientation)
      if (s === 1 && hasBow) {
        direction.set(1.36, -0.51, -0.816)
        Vector3.LerpToRef(pole, direction, bowPose, pole)
        // At steep angles the bow arm can reach its limit first. Anchor the
        // drawing hand to the solved wrist so the string cannot detach.
        const gripPosition = limbs[0].arm.end.position
        const nock = bowPose * (1 - release)
        goal.x += (gripPosition.x - left.x) * nock
        goal.y += (gripPosition.y - left.y) * nock
        goal.z += (gripPosition.z - left.z) * nock
      }
      // Follow the biceps through the backswing. A fixed pole can line up
      // with the wrist there and flip the elbow outward in a single frame.
      const free =
        (1 - Math.max(climbing, lowered, swim, air, guard, bowPose, sword?.weight ?? 0)) * (holds ? 0 : 1)
      Vector3.LerpToRef(pole, elbows[i], free, pole)
      const pull = swimLimbs?.[i]
      if (pull && !holds) {
        direction.set(s * 0.82, pull.elbowY, -0.42)
        Vector3.LerpToRef(pole, direction, swim * (1 - Math.max(guard, bowPose, air, climbing)), pole)
      }
      // Restore jacket clearance gradually as the hand lets go of the string.
      // Camie's bare upper arm can settle closer than a jacket sleeve.
      arm.solve(
        goal,
        pole,
        dt,
        rig.chest,
        !stowed && (gunReady || hasClaymore) ? 1 : s < 0 ? Math.max(waistContact, bowContact) : bowContact,
        camie ? 0.071 * resting : 0,
      )
      if (holds) arm.point(s === 1 ? rightTurn : leftTurn)
      else if (limb.fist.isVisible) {
        arm.end.position.subtractToRef(arm.lower.position, direction)
        Quaternion.FromUnitVectorsToRef(forwardAxis, direction.normalize(), arm.end.orientation)
        Quaternion.FromEulerAnglesToRef(arms[i].wrist * free, 0, 0, palmTurn)
        arm.end.orientation.multiplyInPlace(palmTurn)
        arm.point(arm.end.orientation)
      } else if (climbing > 0.0001) {
        Quaternion.FromEulerAnglesToRef(Math.PI - 0.09, (s * Math.PI) / 2, 0, palmTurn)
        Quaternion.SlerpToRef(arm.lower.orientation, palmTurn, climbing, arm.end.orientation)
        arm.point(arm.end.orientation)
      } else if (crawl > 0.0001) {
        palmTurn.set(-0.5, -0.5 * s, 0.5 * s, 0.5)
        Quaternion.SlerpToRef(arm.lower.orientation, palmTurn, crawl, arm.end.orientation)
        arm.point(arm.end.orientation)
      } else {
        Quaternion.FromEulerAnglesToRef(
          mix(arms[i].wrist, pull?.wrist ?? 0, swim),
          s * 0.21 * lightStep,
          -s * 0.13 * lightStep,
          palmTurn,
        )
        arm.lower.orientation.multiplyToRef(palmTurn, arm.end.orientation)
        if (resting > 0) {
          Quaternion.FromEulerAnglesToRef(-0.09, -s * 0.22, s * 0.09, palmTurn)
          Quaternion.SlerpToRef(arm.end.orientation, palmTurn, resting * (1 - presenting), arm.end.orientation)
        }
        if (greeting && s === (camie ? 1 : -1)) {
          if (camie) {
            Quaternion.FromEulerAnglesToRef(Math.PI - 0.13, Math.PI / 2, 0, palmTurn)
            Quaternion.RotationAxisToRef(forwardAxis, -0.18 + 0.32 * Math.sin(time * 9), levelAim)
            levelAim.multiplyToRef(palmTurn, palmTurn)
          } else {
            Quaternion.FromEulerAnglesToRef(-0.61, 0, 2.27, palmTurn)
            rig.crown.orientation.multiplyToRef(palmTurn, palmTurn)
          }
          Quaternion.SlerpToRef(arm.end.orientation, palmTurn, greeting, arm.end.orientation)
        }
        arm.point(arm.end.orientation)
      }
    }
    appearance.follow?.(time, dt, motion, pace, turnLean, sway, air, crawl, p.weapon)
    if (landed && swim < 0.2) return "land"
    if (launch && airRun > 0.55 && swim < 0.2) return "launch"
  }
  return {
    root,
    head: rig.crown.node,
    get contactEvent() {
      return contactEvent
    },
    get swimContact() {
      return swimContact
    },
    get character() {
      return appearance.character
    },
    get skin() {
      return appearance.skin
    },
    get heading() {
      return root.rotation.y + (whirlSince === undefined ? pivot.rotation.y : 0)
    },
    pose,
    updateFloat: tackle.updateFloat,
    arrive(time: number) {
      arrival = time
    },
    burst(style: "jump" | "dash", time: number) {
      // A second takeoff happens without touching the ground. Drive the
      // knees again without moving the authoritative feet or the camera.
      if (style === "jump") flightTime = 0
      else breakthrough = time
    },
    sit,
    strike,
    loose,
    fire,
    throwBomb,
    get focus() {
      return focus
    },
    get whirling() {
      return whirlSince !== undefined && !root.isDisposed()
    },
    get gun() {
      return gun
    },
    staff,
    stave,
    get nocked() {
      return gear.nocked
    },
    get twin() {
      return gear.twin
    },
    blade,
    greatsword,
    bomb,
    hands: [bowHand, swordHand],
    striking: (start: number) => !root.isDisposed() && start === attackStart,
  }
}
