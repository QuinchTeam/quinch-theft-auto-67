import { strict as assert } from "node:assert"
import { test, type TestContext } from "node:test"
import { guideSites, shopDoors } from "../client/src/ui/map/baguio-map.js"
import { metroDoors, metroSites } from "../client/src/ui/map/bgc-map.js"
import { bossSites } from "../client/src/ui/map/boss-map.js"
import { mallDestinations, mallDoors, mallEntry, mallSites } from "../client/src/ui/map/mall-directory.js"
import { routeRequest } from "../client/src/ui/map/mall-route.js"
import { manilaDoors, manilaSites } from "../client/src/ui/map/manila-map.js"
import {
  destinationGroups, islandDestinations, isMapDestination, mapDestinations, placesByName, regions, vehiclePins,
} from "../client/src/ui/map/map-destinations.js"
import { boxesOverlap, detailLabels, regionLabels } from "../client/src/ui/map/map-labels.js"
import type { CancelLocal, MapRequest } from "../client/src/ui/map/map-artwork.js"
import { detailArea, mapTerrain } from "../client/src/ui/map/map-terrain.js"
import {
  camera, islandMap, markersInView, maxZoom, overview, pickMarker, project, screenPoint, showsMall,
  transformView, worldPoint, type MapSize,
} from "../client/src/ui/map/map-view.js"
import { dives, palawanSites } from "../client/src/ui/map/palawan-map.js"
import { provinceStops } from "../client/src/ui/map/province-map.js"
import { mountainStops } from "../client/src/ui/map/smokey-map.js"
import { atMall } from "../shared/moa/site.js"

const desktop = { width: 984, height: 491 }
const phone = { width: 280, height: 364 }
const measure = (name: string) => name.length * 7

function legible(size: MapSize, boxes: (MapSize & { x: number; y: number })[]) {
  for (const [i, a] of boxes.entries()) {
    assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.width <= size.width && a.y + a.height <= size.height)
    for (const b of boxes.slice(i + 1)) assert.equal(boxesOverlap(a, b, 0), false)
  }
}

test("the overview has exactly seven non-overlapping regions on wide, narrow and short screens", () => {
  const names = [
    "Metro Manila", "Baguio", "Bonifacio Global City", "Province", "Pantalan", "Smokey Mountain", "Palawan",
  ]
  for (const size of [desktop, phone, { width: 423, height: 136 }, { width: 635, height: 250 }]) {
    const view = project(size, overview)
    const labels = regionLabels(view, measure)
    assert.deepEqual(labels.map((label) => label.region.name).sort(), [...names].sort())
    legible(view, labels)
    assert.deepEqual(markersInView(view, 1), [])
    assert.equal(showsMall(view), false)
  }
})

test("the seven regions retain every pin and only named destinations can be restored", () => {
  const sources = [
    ...guideSites, ...shopDoors, ...metroSites, ...metroDoors, ...manilaSites, ...manilaDoors,
    ...mallSites, ...mallDoors, ...mountainStops, ...provinceStops, ...palawanSites, ...dives,
    ...bossSites, ...islandDestinations,
  ]
  const choices = [...destinationGroups.flatMap((group) => group.stops), ...bossSites]
  const names = new Set(choices.map((p) => p.name))
  assert.equal(names.size, choices.length)
  assert.equal(names.size, mapDestinations.length)
  for (const { name } of sources) {
    assert.ok(names.has(name), name)
    assert.equal(isMapDestination(name), true, name)
  }
  for (const invalid of [undefined, null, "", 1, "__proto__", "Camp ", "unknown", ...Object.values(vehiclePins)])
    assert.equal(isMapDestination(invalid), false)
  for (const stop of provinceStops) assert.equal(placesByName.get(stop.name)?.region, "Province")
  for (const stop of [...mallSites, ...mallDoors]) assert.equal(placesByName.get(stop.name)?.region, "Bonifacio Global City")
})

test("zooming into a region reveals its smaller destinations, with room for labels", () => {
  const landmarks = {
    "Bonifacio Global City": ["SM Mall of Asia", "Skyline Hills"],
    "Metro Manila": ["Metro Manila"],
    "Smokey Mountain": ["Smokey Mountain"],
    Baguio: ["Baguio Landing"],
    Province: ["Mayon"],
    Pantalan: ["Sea Arch", "Pantalan Pier"],
    Palawan: ["Twin Lagoon"],
  }
  for (const region of regions) {
    for (const size of [desktop, phone]) {
      const view = project(size, camera(region, region.zoom))
      const places = markersInView(view, 1)
      const labels = detailLabels(view, places, "", measure)
      legible(view, labels)
      for (const name of landmarks[region.name]) {
        assert.equal(placesByName.get(name)?.region, region.name)
        assert.ok(labels.some((label) => label.marker.destination.name === name), region.name + " / " + name + " at " + size.width)
      }
    }
  }
})

test("every destination can reveal its label on its own floor, even in crowded blocks", () => {
  for (const pin of mapDestinations) {
    const view = project(phone, camera(pin, maxZoom))
    const markers = markersInView(view, pin.floor ?? 1)
    const labels = detailLabels(view, markers, pin.name, measure)
    assert.equal(labels[0]?.marker.destination, pin, pin.name)
    if (pin.floor !== undefined) {
      assert.ok(showsMall(view), pin.name)
      assert.ok(markers.every((m) => m.destination.floor === undefined || m.destination.floor === pin.floor))
    }
  }
})

test("the map picks the visible store floor, landmark or dive marker at the tapped pixel", () => {
  for (const { name, shop, floor } of mallDoors) {
    const point = atMall(shop.u, shop.v)
    const view = project(desktop, camera(point, 16))
    assert.equal(pickMarker(view, floor, markersInView(view, floor), screenPoint(view, point)), name)
  }
  for (const point of [...dives, ...shopDoors, ...manilaDoors, ...metroDoors, ...mountainStops]) {
    const view = project(desktop, camera(point, 16))
    assert.equal(pickMarker(view, 1, markersInView(view, 1), screenPoint(view, point)), point.name)
  }
  assert.equal(pickMarker(project(desktop, overview), 1, [], { x: 0, y: 0 }), "")
})

test("wheel, drag and pinch keep the same geographical point under the cursor or centroid", () => {
  for (const size of [desktop, phone]) {
    const view = project(size, camera(islandMap, 6))
    const a = { x: size.width * 0.45, y: size.height * 0.63 }
    const b = { x: a.x + 37, y: a.y - 51 }
    const anchor = worldPoint(view, a)
    for (const [to, factor] of [[a, 1.75], [b, 1], [b, 2]] as const) {
      const next = project(size, transformView(view, a, to, factor))
      const result = screenPoint(next, anchor)
      assert.ok(Math.abs(result.x - to.x) < 1e-8)
      assert.ok(Math.abs(result.y - to.y) < 1e-8)
      assert.equal(next.zoom, view.zoom * factor)
    }
    assert.deepEqual(transformView(view, a, a, 0.01), overview)
    assert.equal(transformView(view, a, a, 100).zoom, maxZoom)
    const edge = transformView(view, { x: 50000, y: -50000 }, a, 1)
    assert.ok(Math.abs(edge.x - islandMap.x) < islandMap.radius && Math.abs(edge.z - islandMap.z) < islandMap.radius)
  }
})

test("local terrain is reused for footsteps and refreshed before driving off its edge", () => {
  const focus = { x: 0, z: -3 }
  const first = detailArea("nearby", focus, 185, 1)!
  assert.ok(first.pixels >= 2 * first.radius * 1.8)
  assert.equal(detailArea("nearby", { x: 45, z: 5 }, 185, 1, first), undefined)
  const next = detailArea("nearby", { x: 105, z: 5 }, 185, 1, first)!
  assert.ok(next && next.x !== first.x)
  assert.ok(next.radius - Math.abs(next.x - 105) > 185)
  assert.equal(detailArea("detail", focus, islandMap.radius, 0.25), undefined)
  const zoomed = detailArea("detail", focus, 59, 4)!
  assert.equal(detailArea("detail", focus, 59, 4, zoomed), undefined)
  assert.ok(zoomed.pixels / zoomed.radius > first.pixels / first.radius)
})

function replaceGlobal(t: TestContext, name: string, value: unknown) {
  const original = Object.getOwnPropertyDescriptor(globalThis, name)
  Object.defineProperty(globalThis, name, { configurable: true, value })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, name, original)
    else Reflect.deleteProperty(globalThis, name)
  })
}

// Keep the static images unresolved while exercising the local sheet cache.
class LoadingImage {
  decode() { return new Promise<void>(() => {}) }
}

test("the latest view supersedes stale work without evicting a cached sheet or duplicating requests", (t) => {
  const sent: (MapRequest | CancelLocal)[] = []
  const worker = {
    onmessage: (_event: { data: MapRequest & { bitmap: { close(): void } } }) => {},
    postMessage: (message: MapRequest | CancelLocal) => sent.push(message),
    terminate() {},
  }
  replaceGlobal(t, "Image", LoadingImage)
  replaceGlobal(t, "navigator", { hardwareConcurrency: 8 })
  replaceGlobal(t, "OffscreenCanvas", class {})
  replaceGlobal(t, "Worker", class { constructor() { return worker } })
  const controller = new AbortController()
  const terrain = mapTerrain("map.worker.js", controller.signal)
  const pan = (x: number, span = 59) => terrain.update("detail", { x, z: 0 }, span, 4)
  function reply(i: number) {
    const request = sent[i]
    assert.ok(request.kind !== "cancel", "No bitmap for a cancellation")
    const bitmap = { close: t.mock.fn() }
    worker.onmessage({ data: { ...request, bitmap } })
    return bitmap.close.mock
  }

  pan(0)
  pan(8) // Snapped centre changed but the pending sheet still fits.
  assert.equal(sent.length, 1)
  const first = reply(0)
  pan(240)
  pan(0)
  assert.equal(sent[2].kind, "cancel")
  assert.equal(reply(1).callCount(), 1)
  assert.equal(pan(0), 1)
  assert.equal(first.callCount(), 0)
  assert.equal(sent.length, 3)
  pan(240)
  pan(470)
  pan(470, 110) // Zoom needs a different tier.
  assert.equal(sent.length, 6)
  assert.equal(reply(3).callCount(), 1)
  assert.equal(reply(4).callCount(), 1)
  assert.equal(pan(470, 110), 1)
  assert.equal(sent.length, 6)
  const latest = reply(5)
  assert.equal(first.callCount(), 1)
  assert.equal(pan(470, 110), 2)
  controller.abort()
  assert.equal(latest.callCount(), 1)
})

test("a delayed spawn starts a single warm-up and replaces obsolete main-thread work", (t) => {
  replaceGlobal(t, "Image", LoadingImage)
  replaceGlobal(t, "Worker", undefined)
  const images = t.mock.fn((width: number) => ({ data: new Uint8ClampedArray(width * 4) }))
  replaceGlobal(t, "document", {
    createElement: () => ({ getContext: () => ({ createImageData: images }) }),
  })
  let clock = 0, id = 0
  const timers = new Map<number, () => void>()
  t.mock.method(performance, "now", () => clock += 12) // Allow one survey row per turn.
  t.mock.method(globalThis, "setTimeout", (run: () => void) => { timers.set(++id, run); return id })
  t.mock.method(globalThis, "clearTimeout", (key: number) => timers.delete(key))
  function tick() {
    for (const [key, run] of [...timers]) {
      timers.delete(key)
      run()
    }
  }

  const controller = new AbortController()
  const terrain = mapTerrain("map.worker.js", controller.signal)
  tick() // No player in the initial room snapshot.
  terrain.prime({ x: 0, z: 0 })
  terrain.prime({ x: 1, z: 0 })
  assert.equal(timers.size, 1)
  tick()
  assert.equal(images.mock.callCount(), 1)
  terrain.prime({ x: 900, z: 0 })
  assert.equal(timers.size, 1)
  tick()
  assert.equal(images.mock.callCount(), 2)
  terrain.update("detail", islandMap, islandMap.radius, 0.1)
  tick()
  assert.equal(timers.size, 0)
  controller.abort()
})

test("mall directions refresh only on a new cell, floor or target and serialize just a point", () => {
  const target = mallDestinations.get("IMAX")!
  const remote = routeRequest({ x: 0, z: 0 }, 4, target)!
  assert.deepEqual(remote.from, { x: mallEntry.x, z: mallEntry.z })
  assert.equal(remote.floor, 1)
  assert.equal(routeRequest({ x: 73, z: 184 }, 0, target, remote), undefined)
  const person = { ...atMall(0, 0), car: "vehicle", data: () => {} }
  const inside = routeRequest(person, 1, target, remote)!
  assert.deepEqual(inside.from, atMall(0, 0))
  assert.equal(routeRequest(person, 1, target, inside), undefined)
  assert.equal(routeRequest(person, 2, target, inside)?.floor, 2)
  assert.equal(routeRequest(person, 1, mallEntry, inside)?.id, inside.id + 1)
})
