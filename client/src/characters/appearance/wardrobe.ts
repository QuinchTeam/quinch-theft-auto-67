import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Geometry as VertexBuffers } from "@babylonjs/core/Meshes/geometry.js"
import { BoundingInfo } from "@babylonjs/core/Culling/boundingInfo.js"
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js"
import { smooth } from "../../../../shared/terrain.js"
import type { Character, Skin } from "../../../../shared/characters.js"
import { type Joint, type TravelerRig } from "../rig.js"
import { headScale, skin as shabuSkin } from "./face.js"
import { porcelain } from "./camie-face.js"
import { Geometry, reuseMesh } from "../../rendering/geometry.js"
import { inkPart } from "../../rendering/character-ink.js"
import { bomber, denimSleeve, cargos, bandana } from "./shabu.js"
import { brokenCovenant, covenantJewelry } from "./broken-covenant.js"
import { bodiceTop, bareArm, stockings, skirt } from "./camie.js"
import { poolParty } from "./pool-party.js"
import { longHair, hairMotion } from "./silver-hair.js"
import { quinchSkin } from "./quinch-face.js"
import { workShirt, workSleeve, workHand, slacks } from "./quinch.js"
import { denielSkin } from "./deniel-face.js"
import { leatherJacket, leatherSleeve, fatigues } from "./deniel.js"
import { quiverSling } from "../weapons.js"

// Socket offsets are measured from the common skeleton. They widen the
// stance and arm path without changing stride timing, reach or travel speed.
const outfits = {
  Shabu: {
    skin: shabuSkin,
    top: bomber,
    sleeve: denimSleeve,
    leg: cargos,
    hand: 1,
    shoulder: 0,
    hip: 0,
    clearance: 0,
    back: 0,
  },
  Camie: {
    skin: porcelain,
    top: bodiceTop,
    sleeve: bareArm,
    leg: stockings,
    hand: 0.88,
    shoulder: 0,
    hip: 0,
    clearance: 0,
    back: 0,
  },
  Quinch: {
    skin: quinchSkin,
    top: workShirt,
    sleeve: workSleeve,
    leg: slacks,
    hand: 1.58,
    shoulder: 0.159,
    hip: 0.071,
    clearance: 0.286,
    back: 0.122,
  },
  Deniel: {
    skin: denielSkin,
    top: leatherJacket,
    sleeve: leatherSleeve,
    leg: fatigues,
    hand: 1.11,
    shoulder: 0.046,
    hip: 0.013,
    clearance: 0.07,
    back: 0.026,
  },
}

type Weights = [Joint, number][]
type Chain = TravelerRig["sides"][number]["arm"]

// The elbows and knees have one continuous surface. Weight the centre ring
// to the half-angle bone so a deep bend preserves the volume of the joint.
function hinge(chain: Chain, y: number): Weights {
  const t = y + chain.length
  const influence = smooth(0, chain.length * 0.26, Math.abs(t))
  return [
    [t < 0 ? chain.lower : chain.upper, influence],
    [chain.fold, 1 - influence],
  ]
}

function waist(rig: TravelerRig, x: number, y: number, z: number, tucked: boolean): Weights {
  const { hips, spine, chest, sides } = rig
  if (y > rig.neck.bind.y) {
    const lean = smooth(rig.neck.bind.y, 0.703, y)
    return [
      [chest, 1 - lean],
      [rig.neck, lean],
    ]
  }
  const low = y < spine.bind.y
  const from = low ? hips : spine
  const to = low ? spine : chest
  const back = smooth(from.bind.y, to.bind.y, y)
  const front = tucked ? 0 : smooth(-0.042, 0.092, z) * (1 - smooth(0, 0.246, y))
  const right = smooth(-0.102, 0.102, x)
  return [
    [from, (1 - back) * (1 - front)],
    [to, back * (1 - front)],
    [sides[0].hem, (1 - right) * front],
    [sides[1].hem, right * front],
  ]
}

function openHand(character: Character, s: number, tone: number) {
  if (character === "Quinch") return workHand(s)
  const open = new Geometry()
  open.oval([0, -0.002, 0], [0.036, 0.068, 0.047], tone, 10)
  const camie = character === "Camie"
  open.tube([0, 0.022, 0.039], [-s * 0.03, -0.038, camie ? 0.075 : 0.053], 0.021, 0.012, tone, 8)
  for (let j = 0; j < 4; j++) {
    const z = 0.029 - j * 0.02
    // Spread the fingertips so the wave still reads at card size.
    const end = (camie ? -0.127 : -0.111) + Math.abs(j - 1) * 0.01
    const knuckle = z * (camie ? 1.18 : 1)
    const tip = z * (camie ? 1.53 : 0.94)
    open.tube([0, -0.037, z], [-s * 0.006, -0.077, knuckle], 0.012, 0.011, tone, 7)
    open.tube([-s * 0.006, -0.077, knuckle], [-s * 0.021, end, tip], 0.011, 0.008, tone, 7)
    if (camie) open.oval([-s * 0.008, end + 0.012, tip * 0.94], [0.004, 0.007, 0.006], 0xc96c76, 6)
  }
  if (character === "Shabu") {
    const z = s < 0 ? 0.029 : -0.011
    open.tube([-s * 0.004, -0.055, z], [-s * 0.005, -0.065, z], 0.013, 0.013, 0xdde3e9, 9)
  }
  return open
}

function garment(material: Material, rig: TravelerRig) {
  const fabric = new Geometry()
  const indices: number[] = [],
    weights: number[] = []

  function stitch(part: Geometry, anchor: Joint, map: (x: number, y: number, z: number) => Weights) {
    const p = part.positions
    fabric.append(part, anchor.bind.x, anchor.bind.y, anchor.bind.z)
    for (let i = 0; i < p.length; i += 3) {
      const influences = map(p[i], p[i + 1], p[i + 2])
      for (let n = 0; n < 4; n++) {
        const weight = influences[n]
        indices.push(weight?.[0].index ?? 0)
        weights.push(weight?.[1] ?? 0)
      }
    }
  }

  function mesh(name: string) {
    const piece = fabric.mesh(name, material, rig.pivot)
    piece.setVerticesData("matricesIndices", new Float32Array(indices), false, 4)
    piece.setVerticesData("matricesWeights", new Float32Array(weights), false, 4)
    return piece
  }

  return { stitch, mesh }
}

// The bone indices and bind weights are identical across all travelers.
// Cache buffers only, never a node, pose, skeleton or animation callback.
type Wardrobe = {
  clothes: VertexBuffers
  sling: VertexBuffers
  limbs: { boot: VertexBuffers; fist: VertexBuffers; palm: VertexBuffers }[]
}
const wardrobe = new WeakMap<Material, Map<string, Wardrobe>>()

function tailor(material: Material, rig: TravelerRig, character: Character, skin: Skin, local: boolean) {
  const camie = character === "Camie"
  const beachwear = camie && skin === "Pool Party"
  const covenant = character === "Shabu" && skin === "Broken Covenant"
  const fit = covenant
    ? { ...outfits.Shabu, ...brokenCovenant }
    : beachwear
      ? { ...outfits.Camie, ...poolParty }
      : outfits[character]
  const key = character + "/" + skin + (local ? "/local" : "")
  let styles = wardrobe.get(material)
  if (!styles) wardrobe.set(material, styles = new Map())
  const saved = styles.get(key)
  if (saved && !saved.clothes.isDisposed()) {
    const limbs = rig.sides.map((side, i) => ({
      ...side,
      boot: reuseMesh("boot", material, saved.limbs[i].boot, side.leg.end.node),
      fist: reuseMesh("grip", material, saved.limbs[i].fist, side.arm.end.node),
      palm: reuseMesh("relaxed hand", material, saved.limbs[i].palm, side.arm.end.node),
    }))
    const clothes = reuseMesh("streetwear", material, saved.clothes, rig.pivot)
    const sling = reuseMesh("quiver sling", material, saved.sling, rig.pivot)
    return { clothes, limbs, sling, fit, camie, covenant }
  }
  const tone = fit.skin
  const { stitch, mesh } = garment(material, rig)
  const top = fit.top(local)
  stitch(top, rig.hips, (x, y, z) => waist(rig, x, y, z, camie))
  if (covenant || camie) {
    const trim = covenant ? covenantJewelry() : beachwear ? poolParty.hair() : longHair()
    // Scale crown accessories with the face. Ease back to the original
    // shoulder width before the long locks meet the bodice.
    const scale = headScale(character)
    for (let i = 0; i < trim.positions.length; i += 3) {
      const size = 1 + (scale - 1) * smooth(-0.26, -0.1, trim.positions[i + 1])
      for (let k = i; k < i + 3; k++) trim.positions[k] *= size
    }
    stitch(trim, rig.crown, (_x, y, z) => {
      if (covenant) return [[rig.crown, 1]]
      const root = smooth(-0.267, -0.045, y)
      const trailing = (1 - root) * smooth(0.02, 0.13, -z)
      return [
        [rig.crown, root],
        [rig.hair, trailing],
        [rig.chest, 1 - root - trailing],
      ]
    })
  }
  if (camie && !beachwear) {
    // Keep pleats attached to the belt. The cloth below follows both thighs,
    // sharing their motion across the central folds on long strides.
    stitch(skirt(), rig.hips, (x, y) => {
      const thigh = smooth(0, 0.18, -y)
      const right = smooth(-0.109, 0.109, x)
      return [
        [rig.hips, 1 - thigh],
        [rig.sides[0].hem, thigh * (1 - right)],
        [rig.sides[1].hem, thigh * right],
      ]
    })
  }

  const limbs = rig.sides.map((side) => {
    const { side: s, collar, arm, leg } = side
    const { sleeve, fore } = fit.sleeve(s)
    stitch(sleeve, arm.upper, (x, y) => {
      if (y < -0.2) return hinge(arm, y)
      const seam = smooth(-0.15, 0.061, y)
      const inside = smooth(-0.033, 0.094, -s * x)
      const anchored = seam * (0.6 + 0.4 * inside)
      return [
        [arm.upper, 1 - anchored],
        [collar, anchored * (1 - inside)],
        [rig.chest, anchored * inside],
      ]
    })
    stitch(fore, arm.lower, () => [[arm.lower, 1]])
    const hand = arm.end.node
    const clenched = new Geometry()
    clenched.oval([s * 0.012, 0, 0], [0.047, 0.063, 0.054], tone, 10)
    for (let j = 0; j < 4; j++) {
      const y = 0.038 - j * 0.025
      clenched.oval([0, y, 0.041], [0.043 - j * 0.002, 0.016, 0.019], tone, 7)
      clenched.tube([-s * 0.031, y, 0.04], [-s * 0.034, y, 0.004], 0.016, 0.014, tone, 7)
    }
    clenched.oval([-s * 0.044, 0.025, 0.025], [0.017, 0.035, 0.028], tone, 8)
    const open = openHand(character, s, tone)
    const { pants, shin, shoe } = fit.leg(s)
    stitch(pants, leg.upper, (x, y) => {
      if (y < -0.269) return hinge(leg, y)
      const onLeg =
        smooth(0.012, 0.185, -y) *
        Math.max(smooth(0.106, 0.174, -y), smooth(0, 0.051, s * (x + leg.upper.bind.x)))
      return [
        [rig.hips, 1 - onLeg],
        [leg.upper, onLeg],
      ]
    })
    stitch(shin, leg.lower, () => [[leg.lower, 1]])
    const boot = shoe.mesh("boot", material, leg.end.node)
    const fist = clenched.mesh("grip", material, hand)
    const palm = open.mesh("relaxed hand", material, hand)
    return { ...side, boot, fist, palm }
  })

  const clothes = mesh("streetwear")
  // A rigid strap would lift away from the waist when an archer twists.
  const strap = garment(material, rig)
  strap.stitch(quiverSling(character), rig.hips, (x, y, z) => waist(rig, x, y, z, camie))
  const sling = strap.mesh("quiver sling")
  styles.set(key, {
    clothes: clothes.geometry!,
    sling: sling.geometry!,
    limbs: limbs.map(({ boot, fist, palm }) => ({
      boot: boot.geometry!, fist: fist.geometry!, palm: palm.geometry!,
    })),
  })
  return { clothes, limbs, sling, fit, camie, covenant }
}

export function outfit(material: Material, rig: TravelerRig, character: Character, skin: Skin, local: boolean) {
  const { clothes, limbs, sling, fit, camie, covenant } = tailor(material, rig, character, skin, local)
  for (const { leg, side, fist, palm, boot } of limbs) {
    inkPart(boot)
    inkPart(fist)
    inkPart(palm)
    leg.upper.node.position.x = leg.upper.bind.x + side * fit.hip
    fist.scaling.setAll(fit.hand)
    palm.scaling.setAll(fit.hand)
  }
  for (const piece of [clothes, sling]) {
    inkPart(piece)
    piece.skeleton = rig.skeleton
    // Rebind even when two meshes sharing a shader render consecutively.
    piece.onBeforeBindObservable.add((mesh) => mesh.getScene().resetCachedMaterial())
    // Bounds must include outstretched arms, even in the resting bind pose.
    piece.setBoundingInfo(new BoundingInfo(new Vector3(-1.4, -0.4, -1.5), new Vector3(1.4, 2.7, 1.6)))
  }
  const drape = camie ? hairMotion(rig) : character === "Shabu" && !covenant ? bandana(material, rig, local) : null
  if (drape?.mesh) inkPart(drape.mesh)
  return {
    character,
    skin,
    fit,
    // Leave room for the skirt hem, with a closer drape over swim shorts.
    restSpan: camie && skin === "Pool Party" ? 0.287 : 0.316 + fit.clearance,
    // The split coat flares over the knees when Shabu crouches.
    kneeClearance: covenant ? fit.clearance : fit.shoulder,
    limbs,
    sling,
    follow: drape?.follow,
    dispose() {
      clothes.dispose()
      sling.dispose()
      drape?.mesh?.dispose()
      for (const { boot, fist, palm } of limbs) {
        boot.dispose()
        fist.dispose()
        palm.dispose()
      }
    },
  }
}
