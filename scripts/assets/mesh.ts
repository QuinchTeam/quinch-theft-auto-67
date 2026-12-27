import assert from "node:assert/strict"
import { Constants } from "@babylonjs/core/Engines/constants.js"
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js"
import type { Material } from "@babylonjs/core/Materials/material.js"
import { Scene } from "@babylonjs/core/scene.js"
import type { Geometry } from "../../client/src/rendering/geometry.js"
import { grainPixels, pixelGrain, pixelsPerMetre, tilePixels } from "../../client/src/rendering/pixels.js"

// Check the live material bindings, not just a sample texture in isolation.
export function checkPaint(create: (scene: Scene) => Material[]) {
  assert.equal(tilePixels, 128, "Surface tile width")
  assert.equal(pixelsPerMetre, 32, "Surface texels per metre")
  const pixels = grainPixels()
  assert.deepEqual(pixels, grainPixels(), "Pixel paint must be repeatable")
  for (const [channel, step] of [1, 2, 4, 8].entries()) {
    const tones = new Set<number>()
    for (let y = 0; y < tilePixels; y++) {
      for (let x = 0; x < tilePixels; x++) {
        const value = pixels[4 * (y * tilePixels + x) + channel]
        const corner = (y - (y % step)) * tilePixels + x - (x % step)
        assert.equal(value, pixels[4 * corner + channel], "Broken " + step + "-pixel paint cluster")
        tones.add(value)
      }
    }
    assert.ok(tones.size > 128, "Pixel paint needs tonal variation in channel " + channel)
  }
  const engine = new NullEngine()
  try {
    const scene = new Scene(engine)
    const materials = create(scene)
    assert.ok(materials.length, "Missing painted materials")
    const texture = pixelGrain(scene)
    for (const material of materials) {
      assert.ok(
        material.getActiveTextures().includes(texture),
        material.name + " needs the shared tree pixels",
      )
    }
    assert.equal(texture.getSize().width, tilePixels)
    assert.equal(texture.getSize().height, tilePixels)
    assert.equal(texture.wrapU, Constants.TEXTURE_WRAP_ADDRESSMODE)
    assert.equal(texture.wrapV, Constants.TEXTURE_WRAP_ADDRESSMODE)
    assert.equal(texture.samplingMode, Constants.TEXTURE_NEAREST_NEAREST_MIPLINEAR, "Pixel sampling mode")
    assert.ok(texture.getInternalTexture()?.generateMipMaps, "Pixel paint requires mipmaps")
  } finally {
    engine.dispose()
  }
}

// Check the actual builder twice, including its material data. Terrain and
// water can project coordinates from XYZ without uploading a second stream.
export function checkMesh(
  label: string,
  build: () => Geometry,
  limit: number,
  uv: "attribute" | "projection" = "attribute",
) {
  const mesh = build()
  const repeat = build()
  const triangles = mesh.indices.length / 3
  const vertices = mesh.positions.length / 3
  assert.ok(Number.isInteger(triangles) && triangles > 0, `${label} needs indexed triangles`)
  assert.ok(triangles <= limit, `${label} has ${triangles} triangles, maximum ${limit}`)
  assert.ok(Number.isInteger(vertices) && vertices > 0, `${label} has invalid positions`)
  assert.equal(mesh.normals.length, vertices * 3, `${label} needs one normal per vertex`)
  assert.equal(mesh.colors.length, vertices * 4, `${label} needs RGBA values per vertex`)
  function compare(key: string, a: number[], b: number[]) {
    assert.equal(a.length, b.length, `${label} changed ${key} length between builds`)
    for (let i = 0; i < a.length; i++) {
      const n = a[i]
      if (!Number.isFinite(n)) throw new Error(`${label} has non-finite ${key}[${i}]`)
      if (key === "indices" && (!Number.isInteger(n) || n < 0 || n >= vertices))
        throw new Error(`${label} has invalid vertex index ${n}`)
      if (n !== b[i]) throw new Error(`${label} changed ${key}[${i}] between builds`)
    }
  }
  if (uv === "attribute" || "uvs" in mesh || "uvs" in repeat) {
    assert.ok(
      "uvs" in mesh && Array.isArray(mesh.uvs) && "uvs" in repeat && Array.isArray(repeat.uvs),
      `${label} needs UV pairs`,
    )
    assert.equal(mesh.uvs.length, vertices * 2, `${label} needs one UV pair per vertex`)
    compare("uvs", mesh.uvs, repeat.uvs)
  }
  for (const key of ["positions", "normals", "colors", "indices"] as const)
    compare(key, mesh[key], repeat[key])
  return triangles
}
