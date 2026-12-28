import assert from "node:assert/strict"
import { test } from "node:test"
import { Geometry } from "../client/src/rendering/geometry.js"
import { cinemaExhibits } from "../client/src/world/moa/cinema.js"
import { plates } from "../client/src/world/moa/kit.js"
import {
  auditoriums,
  bowling,
  cinemaLobbies,
  cinemaSolids,
  gameRooms,
  gameStations,
  imaxDome,
  laneOffset,
  seatPlan,
} from "../shared/moa/cinema.js"
import { levelY, mallX, mallZ } from "../shared/moa/site.js"
import { lotDistance } from "../shared/plots.js"

function solid(u: number, v: number, floor: number, padding = 0.34) {
  const y = levelY(floor)
  return cinemaSolids.some(
    (s) => s.y > y && s.bottom < y + 1.82 && lotDistance(s, mallX + u, mallZ + v) < padding,
  )
}

test("six lobbies retain the mall and waterfront routes with clear escalator approaches", () => {
  assert.equal(cinemaLobbies.length, 6)
  for (const { side, floor } of cinemaLobbies) {
    const clear = (u: number, z: number) =>
      assert.ok(!solid(u, side * z, floor), [u, side * z, floor].join(", "))
    for (let u = 166; u <= 200; u++) for (let v = 164; v <= 180; v++) clear(u, v)
    for (let u = 215; u <= 231; u++) for (let v = 154; v <= 181; v++) clear(u, v)
    for (let u = 196; u <= 275; u++) for (let v = 171; v <= 181; v++) clear(u, v)
    for (let u = 164; u <= 274; u++) clear(u, 188)
  }
  for (const s of cinemaSolids) {
    assert.ok(Number.isFinite(s.bottom) && Number.isFinite(s.y) && s.y > s.bottom)
    assert.ok(s.x >= mallX + 156 && s.x <= mallX + 276)
    assert.ok(Math.abs(s.z - mallZ) >= 154 && Math.abs(s.z - mallZ) <= 248)
  }
})

test("each auditorium has a clear central aisle, side aisles and stair-sized row heights", () => {
  assert.equal(auditoriums.filter((a) => a.format === "imax").length, 1)
  assert.equal(auditoriums.filter((a) => a.format === "club").length, 2)
  assert.equal(auditoriums.length, 13)
  for (const hall of auditoriums) {
    const { u, front, depth, floor, side, width } = hall
    const row = seatPlan(hall)
    assert.ok(row.rise > 0 && row.rise < 0.39 && row.pitch > 2.6)
    for (let v = 188; v < front + depth - 4.25; v++) {
      for (const dx of [0, -1.52, 1.52])
        assert.ok(!solid(u + dx, side * v, floor), JSON.stringify({ hall, v, dx }))
      if (v > front + 1)
        for (const s of [-1, 1]) assert.ok(!solid(u + s * (width / 2 - 2.19), side * v, floor))
    }
    for (const s of [-1, 1]) {
      assert.ok(solid(u + s * row.center, side * (front + 6.8), floor))
      assert.ok(solid(u + s * 4, side * (front + 0.2), floor))
    }
  }
})

test("all edges of the double-height IMAX opening are enclosed and the dome clears rooftop circulation", () => {
  for (let u = 166; u <= 212; u++) for (const v of [194, 238]) assert.ok(solid(u, v, 3))
  for (let v = 194; v <= 238; v++) for (const u of [166, 212]) assert.ok(solid(u, v, 3))
  assert.ok(!solid(189, 192, 3))
  assert.ok(solid(189, 192.86, 3))
  const { u, v, height, radius, base } = imaxDome
  assert.ok(v - radius > 172 + 3 + 10 && height > 20 && base === levelY(4))
  for (let x = 161; x <= 205; x++) for (let z = 159; z <= 185; z++) assert.ok(!solid(x, z, 4))
  assert.ok(solid(u, v, 4))
})

test("Game Park lanes and both arcades keep an unobstructed approach for every station", () => {
  for (let i = 0; i < bowling.lanes; i++) {
    const u = bowling.u + laneOffset(i)
    assert.ok(!solid(u, -212, 3))
    assert.ok(!solid(u, -224, 3))
    assert.ok(solid(u, -245, 3))
  }
  for (const room of gameRooms) {
    const stations = gameStations(room)
    assert.equal(new Set(stations.map((p) => p.game)).size, 6)
    for (const { x, z, d } of stations) {
      const u = room.u + x,
        v = room.v + z
      assert.ok(solid(u, v, room.floor))
      assert.ok(!solid(u, v + d / 2 + 1.17, room.floor))
    }
    for (let v = -188; v >= -247; v--) assert.ok(!solid(room.u, v, room.floor))
  }
})

test("cinema interiors and dome have finite mesh data, bounded detail and a shared sign atlas", () => {
  const before = plates.length
  for (const site of cinemaExhibits) {
    let triangles = 0
    for (const d of [0, 1, 2] as const) {
      if (d === 0 && site.zone === "inside") continue
      const g = new Geometry()
      site.draw(g, d)
      const count = g.indices.length / 3
      assert.ok(count > triangles && count <= [1500, 6200, 20000][d], [site.name, d, count].join(" • "))
      triangles = count
      assert.ok(g.positions.every(Number.isFinite) && g.normals.every(Number.isFinite))
      assert.ok(g.colors.every(Number.isFinite) && g.colors.length === (g.positions.length * 4) / 3)
      assert.ok(g.indices.every((i) => i >= 0 && i * 3 < g.positions.length))
      for (let i = 0; i < g.positions.length; i += 3) {
        const u = g.positions[i],
          y = g.positions[i + 1],
          v = g.positions[i + 2]
        assert.ok(Math.hypot(u - site.u, v - site.v) <= site.radius, site.name)
        assert.ok(u >= 155.95 && u <= 276.05 && Math.abs(v) > 153.42 && Math.abs(v) < 248.01, site.name)
        assert.ok(site.zone === "roof" ? y >= levelY(4) : y >= levelY(1) && y <= levelY(4), site.name)
      }
    }
  }
  assert.ok(plates.length - before <= 65)
  for (const title of ["SM CINEMA", "IMAX", "DIRECTORS CLUB", "SM BOWLING", "GAME ZONE"])
    assert.ok(plates.some((p) => p.text === title))
})
