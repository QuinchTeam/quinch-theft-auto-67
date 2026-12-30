import type { Material } from "@babylonjs/core/Materials/material.js"
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js"
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js"
import type { Player } from "../../../server/state.js"
import { fishById, type Fish } from "../../../shared/fish.js"
import { fishing, type ItemPose } from "../animation/fishing.js"
import { createFloat } from "../effects/fishing.js"
import { fixedMesh, Geometry, type XYZ } from "../rendering/geometry.js"

const tip: XYZ = [0, 2.36, 0.105]
const graphite = 0x21414c, brass = 0xf2b853, lacquer = 0xe94e32

export function fishingRod() {
  const g = new Geometry()
  g.loft([
    [-0.317, 0, 0], [-0.315, 0.038, 0.038], [-0.28, 0.041, 0.041], [0.235, 0.029, 0.029],
  ], 0xb07641, 9)
  for (const y of [-0.31, -0.246, -0.22, 0.181, 0.223])
    g.tube([0, y, 0], [0, y + 0.022, 0], 0.042, 0.042, y === -0.31 ? graphite : brass, 9)
  // Spool, flanges, handle and crank below the first guide.
  g.tube([0, 0.118, 0], [-0.081, 0.118, 0.058], 0.028, 0.027, graphite, 7)
  g.tube([-0.043, 0.118, 0.058], [-0.115, 0.118, 0.058], 0.066, 0.066, 0xc5e5d3, 10)
  for (const x of [-0.12, -0.056]) {
    g.tube([x, 0.118, 0.058], [x + 0.014, 0.118, 0.058], 0.079, 0.079, brass, 10)
    g.oval([x, 0.118, 0.058], [0.013, 0.076, 0.076], graphite, 8)
  }
  g.tube([-0.132, 0.118, 0.058], [-0.14, 0.056, 0.093], 0.014, 0.013, brass, 6)
  g.tube([-0.14, 0.056, 0.093], [-0.194, 0.056, 0.093], 0.018, 0.018, graphite, 6)
  let line: XYZ = [-0.08, 0.153, 0.105]
  for (let i = 0; i < 6; i++) {
    const t = i / 6, u = (i + 1) / 6
    const point = (k: number): XYZ => [0, 0.24 + k * (tip[1] - 0.24), 0.075 * k ** 3]
    const a = point(t), b = point(u)
    const radius = 0.031 - 0.02 * t
    g.tube(a, b, radius, radius - 0.003, i % 2 ? 0x287f80 : graphite, 8)
    g.tube(point(u - 0.034), b, radius + 0.003, radius, lacquer, 8)
    const guide: XYZ = [0, b[1], b[2] + 0.03]
    g.tube(b, guide, 0.01, 0.012, brass, 5)
    g.tube(line, guide, 0.004, 0.004, 0xffefc0, 4)
    line = guide
  }
  return g
}

export function catchModel(fish: Fish, cooked: boolean) {
  const g = new Geometry()
  const tint = cooked ? 0xe18d44 : Number.parseInt(fish.color.slice(1), 16)
  const fin = cooked ? 0x9c4724 : 0x345973
  const broad = ["angelfish", "sergeant", "tilapia", "gourami"].includes(fish.id)
  const w = fish.id === "eel" ? 0.038 : broad ? 0.12 : 0.082
  const d = w * 0.64
  g.loft([
    [-0.03, 0, 0], [0, w * 0.33, d * 0.42], [0.076, w * 0.72, d * 0.71],
    [0.176, w, d], [0.235, w * 0.92, d * 0.87], [0.3, w * 0.56, d * 0.69], [0.346, 0, 0],
  ], tint, 10)
  for (const sign of [-1, 1]) {
    g.tube([0, 0.005, 0], [sign * w, -0.114, 0], 0.022, 0.005, fin, 6)
    g.oval([sign * w * 0.29, 0.27, sign * d * 0.73], [0.019, 0.02, 0.011], 0xffebae, 6)
    g.oval([sign * w * 0.29, 0.273, sign * (d * 0.73 + 0.009)], [0.011, 0.012, 0.006], 0x1d2739, 6)
    g.tube([0, 0.201, sign * d * 0.91], [0.021, 0.126, sign * (d + 0.04)], 0.026, 0.002, fin, 6)
    if (cooked) {
      for (const y of [0.089, 0.141, 0.193])
        g.tube([-w * 0.62, y, sign * d * 0.71], [w * 0.62, y + 0.035, sign * d * 0.77], 0.009, 0.009, fin, 6)
    }
  }
  g.tube([w * 0.77, 0.165, 0], [w + (fish.id === "sailfish" ? 0.12 : 0.043), 0.084, 0], 0.035, 0.002, fin, 6)
  if (fish.id === "marlin" || fish.id === "sailfish")
    g.tube([0, 0.316, 0], [0, 0.46, 0], 0.019, 0.002, fin, 6)
  return g
}

const rodMesh = fixedMesh("Fishing rod", fishingRod)

// Build props only on demand. All world-space line effects leave with
// their owner, including on respawn, disconnection and distance culling.
export function createTackle(material: Material, hand: TransformNode, root: TransformNode) {
  let rod: Mesh | undefined, meal: Mesh | undefined, float: ReturnType<typeof createFloat> | undefined
  let item = "", activity: ItemPose["activity"] = ""
  let castAt = Infinity, biteAt = Infinity, eatAt = Infinity
  root.onDisposeObservable.addOnce(() => float?.dispose())
  return {
    get item() { return item },
    get castAt() { return castAt },
    get biteAt() { return biteAt },
    get eatAt() { return eatAt },
    show(p: ItemPose, now: number, visible: boolean) {
      const next = visible ? p.held ?? "" : ""
      if (next !== item) {
        item = next
        if (rod) rod.isVisible = false
        meal?.dispose()
        meal = undefined
        if (item === "rod") {
          rod ??= rodMesh(material, hand)
          rod.isVisible = true
        } else if (item) {
          const [preparation, id] = item.split(":")
          const fish = fishById(id)
          if (fish) {
            meal = catchModel(fish, preparation === "cooked").mesh("Held fish", material, hand)
            meal.position.z = 0.053
          }
        }
      }
      const action = visible ? p.activity : ""
      if (activity !== action) {
        if (action === "fishing") castAt = now
        else if (action !== "bite") castAt = Infinity
        if (action === "bite" && !Number.isFinite(castAt)) castAt = now - 1
        biteAt = action === "bite" ? now : Infinity
        eatAt = action === "eating" ? now : Infinity
        activity = action
      }
    },
    updateFloat(p: Player, now: number, seaTime: number) {
      if (!rod?.isVisible || !root.isEnabled() || !fishing(p)) {
        float?.hide()
        return
      }
      float ??= createFloat(material, tip)
      float.update(rod, p, now - castAt, now - biteAt, seaTime)
    },
  }
}
