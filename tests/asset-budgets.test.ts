import assert from "node:assert/strict"
import { test } from "node:test"
import { districtDetail, lodRanges, validateLodProfile } from "../client/src/rendering/lod.js"
import { treeCatalog } from "../client/src/world/vegetation/trees/catalog.js"
import { auditTreeDesign, auditTrees } from "../scripts/assets/trees.js"

const catalog = treeCatalog()
const bonsai = catalog.find((tree) => tree.name === "bonsai")!

test("district detail switches at the same boundaries on approach and departure", () => {
  // GPU and software distances, followed by the two retention distances.
  const cases = [
    ["pantalan", [68, 187], [53, 137], 8, 12],
    ["baguio", [76, 240], [49, 177], 9, 16],
    ["bgc", [80, 315], [51, 195], 11, 24],
    ["bgcDense", [80, 192], [51, 126], 11, 24],
    ["smokey", [38, 89], [24, 59], 6, 12],
  ] as const
  for (const [name, gpu, cpu, holdNear, holdMiddle] of cases) {
    for (const software of [false, true]) {
      const ranges = lodRanges(name, software)
      const [near, middle] = software ? cpu : gpu
      for (const previous of [-1, 0, 1, 2]) {
        const nearEnd = near + (previous === 2 ? holdNear : 0)
        const middleEnd = middle + (previous >= 1 ? holdMiddle : 0)
        const label = `${name} on ${software ? "software" : "GPU"} from ${previous}`
        assert.equal(districtDetail(ranges, nearEnd - 0.01, previous), 2, label)
        assert.equal(districtDetail(ranges, nearEnd, previous), 1, label)
        assert.equal(districtDetail(ranges, middleEnd - 0.01, previous), 1, label)
        assert.equal(districtDetail(ranges, middleEnd, previous), 0, label)
      }
    }
  }
})

test("LOD profiles reject missing ranges, overlapping levels and invalid retention", () => {
  const profile = {
    gpu: { near: 30, middle: 90 },
    software: { near: 15, middle: 50 },
    retain: { near: 4, middle: 8 },
  }
  const check = (changes: Partial<typeof profile>) =>
    validateLodProfile("fixture", { ...profile, ...changes })
  assert.doesNotThrow(() => check({}))
  assert.throws(() => check({ software: undefined }), /software/)
  assert.throws(() => check({ gpu: { near: 20, middle: 24 } }), /gpu/)
  assert.throws(() => check({ software: { near: 15, middle: Infinity } }), /software/)
  assert.throws(() => check({ retain: { near: -1, middle: 5 } }), /near retention/)
})

test("every catalogued tree variant satisfies its rendering and mesh budgets", () => {
  const totals = auditTrees()
  assert.equal(totals.designs, catalog.length)
  assert.equal(
    totals.variants,
    catalog.reduce((sum, tree) => sum + (tree.variants ?? 1), 0),
  )
  assert.equal(
    totals.meshes,
    catalog.reduce((sum, tree) => sum + (tree.variants ?? 1) * (tree.far ? 4 : 3), 0),
  )
})

test("tree checks reject missing LODs, invalid distant policies and oversized meshes", () => {
  const oak = catalog.find((tree) => tree.name === "oak")!
  const log = catalog.find((tree) => tree.name === "fallen")!
  assert.throws(() => auditTreeDesign({ ...oak, impostor: false }), /impostor policy/)
  assert.throws(() => auditTreeDesign({ ...log, far: undefined }), /far mesh policy/)
  assert.throws(() => auditTreeDesign({ ...bonsai, far: bonsai.middle }), /far mesh policy/)
  assert.throws(() => auditTreeDesign({ ...bonsai, light: bonsai.near }), /light .*triangles/)
  const missing = { ...bonsai }
  Reflect.deleteProperty(missing, "middle")
  assert.throws(() => auditTreeDesign(missing), /middle needs a mesh builder/)
})

test("tree checks identify invalid geometry and changes between builds", () => {
  function invalid(edit: (mesh: ReturnType<typeof bonsai.near>) => void) {
    return () =>
      auditTreeDesign({
        ...bonsai,
        near: () => {
          const mesh = bonsai.near()
          edit(mesh)
          return mesh
        },
      })
  }
  assert.throws(
    invalid((mesh) => mesh.uvs.pop()),
    /UV pair/,
  )
  assert.throws(
    invalid((mesh) => (mesh.indices[0] = -1)),
    /invalid vertex index/,
  )
  assert.throws(
    invalid((mesh) => (mesh.normals[0] = NaN)),
    /non-finite normals/,
  )
  let step = 0
  assert.throws(
    invalid((mesh) => (mesh.positions[0] += step++)),
    /changed positions/,
  )
})
