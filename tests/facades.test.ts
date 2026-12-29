import assert from "node:assert/strict"
import { test } from "node:test"
import { Frame } from "../client/src/rendering/frame.js"
import { Geometry } from "../client/src/rendering/geometry.js"
import { roomWindow } from "../client/src/rendering/materials/fenestration.js"
import { tilePixels } from "../client/src/rendering/pixels.js"
import { shell } from "../client/src/world/districts/metro/cladding.js"
import { closeGeometry, closeups } from "../client/src/world/districts/metro/closeups.js"
import { grid, glazing, patterns } from "../client/src/world/districts/metro/fenestration.js"
import { finish } from "../client/src/world/districts/metro/material.js"
import { pictures } from "../client/src/world/districts/metro/murals.js"
import { serviceWalls } from "../client/src/world/districts/metro/servicewalls.js"
import { boards } from "../client/src/world/districts/metro/signs.js"
import { towerCloseup } from "../client/src/world/districts/metro/towers.js"
import { finishPixels } from "../client/src/world/districts/metro/weathering.js"
import { hotelSites } from "../client/src/world/districts/palawan/resort.js"
import { checkMesh } from "../scripts/assets/mesh.js"
import { manilaLots } from "../shared/metro/blocks.js"
import { door, stack, stackFootprint } from "../shared/metro/interiors.js"
import { condoNames } from "../shared/metro/residences.js"
import { guestWings } from "../shared/palawan/resort.js"
import { lotDistance, plot, worldPoint } from "../shared/plots.js"

test("Metro tower supports follow every rendered setback, including the rounded corners", () => {
  const contours = new Set<number>()
  for (const lot of manilaLots) {
    if (lot.use === "condo") continue
    for (const level of stack(lot)) {
      const outline = shell(new Geometry(), lot, level)
      const frame = plot(level.x, level.z, level.w, level.d, level.angle)
      const supports = stackFootprint(lot, level).map((p) => {
        assert.equal(p.start, level.start)
        assert.equal(p.end, level.end)
        return plot(p.x, p.z, p.w, p.d, p.angle)
      })
      contours.add(outline.walls.length)
      for (const wall of outline.walls) {
        for (const along of [-0.42, 0, 0.42]) {
          // Probe a centimetre either side of the actual rendered face.
          for (const depth of [-0.01, 0.01]) {
            const [u, , v] = wall.f.at(wall.x + along * wall.width, 0, depth)
            const point = worldPoint(frame, u, v)
            const solid = supports.some((p) => lotDistance(p, point.x, point.z) <= 0)
            assert.equal(solid, depth > 0, lot.name + " at " + level.start + "m")
          }
        }
      }
    }
  }
  assert.ok(contours.has(8), "chamfered shaft")
  assert.ok(
    [...contours].some((n) => n >= 16),
    "curved curtain wall",
  )
})

test("Metro facade apertures preserve whole panes and exact paint colours on the GPU", () => {
  for (const skin of Object.values(patterns)) {
    const g = new Geometry()
    const paint = 0xe6d6b1
    glazing(new Frame(g, 0.41), 0.17, 4.5, 16.11, 48.9, paint, skin)
    const { across, rows, pitch, floor } = grid(skin, 16.11, 48.9)
    assert.ok(Math.abs(across * pitch - 16.11) < 0.00001)
    assert.ok(Math.abs(rows * floor - 48.9) < 0.00001)
    assert.ok(skin.centre >= skin.height / 2 && skin.centre + skin.height / 2 <= 1)
    const floats = new Float32Array(g.colors)
    const corners = [
      [0, 0],
      [across, 0],
      [across, rows],
      [0, rows],
    ]
    for (const [i, [u, v]] of corners.entries()) {
      assert.equal(floats[4 * i] * 256, u)
      assert.equal(floats[4 * i + 1] * 256, v)
      assert.equal(floats[4 * i + 2] * 16777216, paint)
      assert.equal(floats[4 * i + 3], skin.kind)
    }
  }
})

test("a framed pane keeps a single room address across its entire surface", () => {
  for (const skin of Object.values(patterns)) {
    const g = new Geometry()
    roomWindow(new Frame(g, 1), 4, 2, -0.06, 2, 1.5, 0x346087, 19, 3, skin)
    const colors = new Float32Array(g.colors)
    assert.equal(colors.length, 16)
    for (let i = 0; i < colors.length; i += 4) {
      assert.equal(Math.floor(colors[i] * 256), 19)
      assert.equal(Math.floor(colors[i + 1] * 256), 3)
      assert.equal(colors[i + 3], skin.kind)
    }
  }
})

test("both sides of every Palawan wing keep the same guest room light map at each detail level", () => {
  for (const [i, wing] of guestWings.entries()) {
    const hotel = hotelSites[i + 1]
    const panes = ([0, 1, 2] as const).map((detail) => {
      const { colors } = hotel.model(detail)
      const corners = []
      for (let j = 0; j < colors.length; j += 4)
        if (colors[j + 3] === patterns.balcony.kind) corners.push([colors[j] * 256, colors[j + 1] * 256])
      return corners
    })
    assert.deepEqual(panes[1], panes[0])
    assert.deepEqual(panes[2], panes[0])
    assert.equal(panes[0].length, 8)
    for (const start of [0, 4]) {
      const [u, v] = panes[0][start]
      assert.deepEqual(panes[0][start + 2], [u + wing.rooms, v + wing.floors])
    }
  }
})

test("Metro close details are deterministic and disappear outside the height band", () => {
  for (const use of ["tower", "office", "shophouse", "factory", "house"]) {
    const b = manilaLots.find((p) => p.use === use && p.open && !p.landmark)
    assert.ok(b)
    const build = (low: number, high: number) => {
      const g = new Geometry()
      towerCloseup(g, b, low, high)
      return g
    }
    checkMesh(use + " front", () => build(0, 15), 13000, "projection")
    const g = build(0, 15)
    assert.ok(g.colors.some((c, i) => i % 4 === 3 && c === finish.frame))
    assert.equal(build(b.height + 20, b.height + 35).indices.length, 0)
    if (b.height > 40) {
      const upper = build(b.height - 9, b.height + 6)
      assert.ok(upper.indices.length > 0)
      assert.ok(
        upper.positions.every((v, i) => i % 3 !== 1 || v > 5),
        "ground floor leaked into the crown",
      )
    }
  }
})

test("a condo keeps its last detail mesh until the next flight is ready and releases it on departure", () => {
  const b = manilaLots.find((lot) => lot.use === "condo" && lot.height > 50)!
  assert.equal(closeGeometry(b, -16).indices.length, 0)
  assert.equal(closeGeometry(b, b.height + 24).indices.length, 0)
  for (const software of [false, true]) {
    const stream = closeups(software)
    const events: string[] = []
    function draw(end = Infinity, jump = false) {
      stream.draw(end, jump, (lot, center) => {
        assert.equal(lot, b)
        events.push("build " + center)
        return {
          dispose() {
            events.push("dispose " + center)
          },
        }
      })
    }
    const at = (h: number) => stream.survey(b.x, b.z, b.y + h, [[b]])
    at(0)
    draw(0, true)
    at(5)
    draw()
    at(8)
    draw(0)
    assert.deepEqual(events, ["build 0"])
    draw()
    assert.deepEqual(events, ["build 0", "build 8", "dispose 0"])
    at(16)
    stream.survey(b.x + 120, b.z, b.y, [])
    draw()
    assert.deepEqual(events, ["build 0", "build 8", "dispose 0", "dispose 8"])
  }
})

test("Service doors, vents and murals keep through-shop exits clear", () => {
  const paintings = new Set<string>()
  for (const lot of manilaLots) {
    if (!lot.through || lot.use === "condo") continue
    const g = new Geometry()
    serviceWalls(g, lot, 2)
    serviceWalls(g, lot, "near")
    for (let i = 0; i < g.positions.length / 3; i++) {
      assert.ok(Math.abs(g.positions[i * 3]) >= door(lot) / 2 || g.positions[i * 3 + 2] < lot.depth / 2 - 0.2)
      const finish = g.colors[i * 4 + 3]
      if (finish === 51 || finish === 52) {
        const slot = Math.round(g.colors[i * 4 + 2] * 255) + (finish === 52 ? 256 : 0)
        paintings.add(boards[slot].title)
      }
    }
  }
  for (const picture of pictures) assert.ok(paintings.has(picture))
})

test("Metro paint relief and commercial lettering fit their texture slots", () => {
  const pixels = finishPixels()
  assert.deepEqual(pixels, finishPixels())
  assert.equal(pixels.length, 4 * tilePixels * tilePixels)
  for (let i = 0; i < 4; i++) {
    const tones = new Set(pixels.filter((_, n) => n % 4 === i))
    assert.ok(tones.size > 80)
  }
  assert.ok(boards.length <= 512)
  const signs = new Set(boards.map((b) => b.title))
  for (const name of ["7-Eleven", "Jollibee", "MANILA BAY", "EXIT", ...condoNames]) assert.ok(signs.has(name))
})
