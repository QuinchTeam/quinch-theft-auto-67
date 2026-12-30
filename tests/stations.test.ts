import assert from "node:assert/strict"
import { test } from "node:test"
import { INITIAL_ALPHA, INITIAL_BETA, orbitFrame } from "../client/src/camera/orbit.js"
import { placesByName, stationStops } from "../client/src/ui/map/map-destinations.js"
import { camera, markersInView, maxZoom, pickMarker, project, screenPoint } from "../client/src/ui/map/map-view.js"
import { fishmongers, stationSites } from "../client/src/world/districts/stations.js"
import { balcony } from "../shared/baguio/balconies.js"
import { hillsideHomes } from "../shared/baguio/homes.js"
import { waterLevel } from "../shared/baguio/water.js"
import { estates } from "../shared/bgc/estates.js"
import { manilaLots } from "../shared/metro/blocks.js"
import { nearbyStructures } from "../shared/passages.js"
import { localPoint, overlaps, worldPoint } from "../shared/plots.js"
import { orbitRadius } from "../shared/preferences.js"
import { homesteads } from "../shared/province/villages.js"
import { yardParts } from "../shared/smokey/sites.js"
import { mallCasino, nearbyStation, stationApproach, stations, stationSolids } from "../shared/stations.js"
import { footing } from "../shared/surfaces.js"
import { canStep, SPAWN } from "../shared/world.js"

test("each fixture has a dry, unobstructed interaction point on its own floor", () => {
  assert.equal(new Set(stations.map((s) => s.id)).size, stations.length)
  for (const s of stations) {
    assert.ok([s.x, s.y, s.z, s.angle].every(Number.isFinite), s.id)
    const { x, z } = stationApproach(s)
    const y = footing(x, z, undefined, s.y)
    assert.ok(canStep(x, z, y), s.id)
    assert.ok(y > waterLevel(x, z), s.id)
    assert.equal(nearbyStation(x, y, z), s, s.id)
    assert.notEqual(nearbyStation(x, y + 3, z), s, s.id)
    assert.notEqual(nearbyStation(x, y - 3, z), s, s.id)
  }
  assert.equal(nearbyStation(SPAWN.x, footing(SPAWN.x, SPAWN.z), SPAWN.z)?.id, "camp")
  assert.equal(nearbyStation(0, NaN, -2), undefined)
  for (const body of stationSolids) {
    const hit = nearbyStructures(body.x, body.z).find((other) =>
      body !== other && other.y > body.bottom + 0.39 && other.bottom < body.y && overlaps(other, body, 0.015))
    assert.ok(!hit, "occupied at " + body.x + ", " + body.z)
  }
})

test("residential kitchens cover every open house and leave the central approach clear", () => {
  const stoves = stations.filter((s) => s.kind === "stove")
  const ids = new Set(stoves.map((s) => s.id))
  for (const lot of manilaLots) {
    if (lot.use === "condo" || (lot.open && (lot.shop === "home" || lot.use === "shophouse")))
      assert.ok(ids.has("metro-" + lot.id), lot.label)
  }
  for (const s of stoves) {
    if (s.id.startsWith("patio-")) {
      const b = hillsideHomes[Number(s.id.slice(6))]
      assert.ok(localPoint(b, s.x, s.z).x * balcony(b).side < 0, s.id + " needs a clear view past the stairs")
    }
    if (!s.id.startsWith("metro-")) continue
    const room = s.room!
    const p = stationApproach(s)
    const dest = localPoint(room, p.x, p.z)
    for (let i = 0; i < 10; i++) {
      const { x, z } = worldPoint(room, dest.x * i / 10, dest.z)
      assert.ok(canStep(x, z, s.y), s.id)
    }
    const outside = worldPoint(room, Math.sign(dest.x) * (room.width / 2 + 0.3), dest.z)
    assert.notEqual(nearbyStation(outside.x, s.y, outside.z), s, s.id)
  }
  for (const [i, lot] of homesteads.entries())
    if (["kubo", "bungalow", "silong"].includes(lot.kind)) assert.ok(ids.has("farm-" + i))
  for (const { p } of estates) assert.ok(ids.has("villa-" + p.id))
  for (const [i, hut] of yardParts.entries()) if (hut.kind === "hut") assert.ok(ids.has("hut-" + i))
  assert.ok(stoves.some((s) => s.variant === "hearth" && !s.room))
  assert.ok(stoves.some((s) => s.variant === "induction"))
  assert.ok(stoves.some((s) => s.variant === "gas"))
  assert.ok(stoves.some((s) => s.variant === "range"))
})

test("fish buyers, casino cabinets and campfires are selectable at the customer side", () => {
  const landmarks = stations.filter((s) => s.kind !== "stove" && s.id !== "camp")
  assert.equal(stationStops.length, landmarks.length)
  assert.ok(landmarks.some((s) => s.kind === "fishery"))
  assert.ok(landmarks.some((s) => s.kind === "fire"))
  for (const s of landmarks) {
    const marker = placesByName.get(s.name)!
    assert.equal(marker.kind, s.kind)
    const { x, z } = stationApproach(s)
    assert.equal(marker.x, x)
    assert.equal(marker.z, z)
    const view = project({ width: 820, height: 540 }, camera(marker, maxZoom))
    const floor = s.floor ?? 1
    const markers = markersInView(view, floor)
    assert.equal(pickMarker(view, floor, markers, screenPoint(view, marker)), s.name)
    if (s === mallCasino) assert.ok(!markersInView(view, 1).some((m) => m.destination === marker))
  }
})

test("world meshes cover every new fixture and staffed stalls face their customers", () => {
  assert.equal(stationSites.length, stations.length - 1)
  const counters = stations.filter((s) => s.variant === "stall")
  assert.equal(fishmongers.length, counters.length)
  for (const [i, clerk] of fishmongers.entries()) {
    const customer = stationApproach(counters[i])
    const { x, z, yaw } = clerk.position(0)
    assert.ok((customer.x - x) * Math.sin(yaw) + (customer.z - z) * Math.cos(yaw) > 2)
  }
})

test("merchant waypoints give the camera room to see the player and counter", () => {
  for (const s of stations) {
    if (s.kind !== "fishery" && s.kind !== "casino") continue
    const { x, z } = stationApproach(s)
    const y = footing(x, z, undefined, s.y)
    // Check both a new player's default view and a direct look at the clerk.
    for (const alpha of [INITIAL_ALPHA, INITIAL_ALPHA + s.angle]) {
      const camera = { alpha, beta: INITIAL_BETA, radius: orbitRadius.default }
      const { reach } = orbitFrame({ x, y, z }, camera, 0, 1, 16)
      assert.ok(reach > 0.8, s.id + " limits camera to " + reach)
    }
  }
})
