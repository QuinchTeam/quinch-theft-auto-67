import assert from "node:assert/strict"
import { test } from "node:test"
import { setTimeout as wait } from "node:timers/promises"
import type { WorldConnection } from "../client/src/network/room.js"
import { joinPreferences, preferenceWriter, receivePreferences } from "../client/src/preferences/profile.js"
import { isMapDestination, mapDestinations, vehiclePins } from "../client/src/ui/map/map-destinations.js"
import { importPreferences, readPreferences, restorePreferences, updateControls, updateLoadout } from "../server/preferences.js"
import { Player } from "../server/state.js"
import { fullPage } from "../shared/bgc/interiors.js"
import { defaultMix, orbitRadius, type PreferencePatch } from "../shared/preferences.js"
import { emptyRunes } from "../shared/runes.js"

test("old browser saves import once by account, including inactive outfits and legacy keys", (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage")
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, "localStorage", descriptor)
    else Reflect.deleteProperty(globalThis, "localStorage")
  })
  const runes = { mini: "arcane", superRune: "arcane", extra: "jester" }
  const entries = new Map([
    ["quinchtale:character:a", "Camie"],
    ["quinchtale-stamps-a", "69"],
    ["quinch-theft-auto-67:skin:Camie:a", "Pool Party"],
    ["quinch-theft-auto-67:skin:Shabu:a", "Broken Covenant"],
    ["quinch-theft-auto-67:runes:a", JSON.stringify(runes)],
    ["quinch-theft-auto-67:audio:a", JSON.stringify({ muted: true, music: 0, ambience: 78.75, effects: 500 })],
    ["quinch-theft-auto-67:runes:b", "{invalid json"],
    ["quinch-theft-auto-67:audio:b", "{invalid json"],
  ])
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { ...Object.fromEntries(entries), getItem: (key: string) => entries.get(key) ?? null },
  })
  const defaults = readPreferences({})
  assert.deepEqual(importPreferences(joinPreferences("a")), {
    ...defaults, character: "Camie", stamps: 69, runes,
    skins: { ...defaults.skins, Camie: "Pool Party", Shabu: "Broken Covenant" },
    mix: { muted: true, music: 0, ambience: 79, effects: 100 },
  })
  // A tab loaded before the release already sent the active outfit. The
  // original browser still has a different mix, inactive skin and older stamps.
  const legacy = restorePreferences(undefined, { character: "Camie", skin: "Default", runes })
  const progress = readPreferences({ ...legacy, weapon: 5, stamps: 2 })
  const upgraded = restorePreferences(progress, joinPreferences("a"))
  assert.deepEqual(upgraded, {
    ...defaults, character: "Camie", runes, weapon: 5, stamps: 71,
    skins: { ...defaults.skins, Shabu: "Broken Covenant" },
    mix: { muted: true, music: 0, ambience: 79, effects: 100 },
  })
  assert.equal(restorePreferences(upgraded, joinPreferences("b")), upgraded)
  assert.deepEqual(importPreferences(joinPreferences("b")), defaults)
  Object.defineProperty(globalThis, "localStorage", { get() { throw new Error("Storage blocked") } })
  assert.deepEqual(importPreferences(joinPreferences("a")), defaults)
  assert.deepEqual(importPreferences({ character: "Camie", skin: "Pool Party", runes }), {
    ...defaults, character: "Camie", skins: { ...defaults.skins, Camie: "Pool Party" }, runes,
  })
})

test("a previously selected default skin survives an upgrade even after becoming inactive", () => {
  const legacy = restorePreferences(undefined, { character: "Deniel", skin: "Default" })
  const player = Object.assign(new Player(), { character: "Camie", skin: "Default", weapon: 6 })
  const changed = updateLoadout(legacy, player)
  player.character = "Quinch"
  const away = updateLoadout(changed, player)
  const upgraded = restorePreferences(readPreferences(away), {
    character: "Camie", skin: "Pool Party", preferences: {
      skins: { Camie: "Pool Party", Shabu: "Broken Covenant" }, unimportedSkins: ["Camie"],
    },
  })
  assert.equal(upgraded.character, "Quinch")
  assert.equal(upgraded.weapon, 6)
  assert.equal(upgraded.skins.Camie, "Default")
  assert.equal(upgraded.skins.Shabu, "Broken Covenant")
  assert.equal("unimportedSkins" in upgraded, false)
})

test("malformed preferences recover field by field without restoring temporary effects or arbitrary data", () => {
  const defaults = readPreferences(null)
  for (const corrupted of [undefined, [], 12, "wrong", {
    character: "Unknown", skins: { Camie: "Broken Covenant", Shabu: "Pool Party" }, stamps: fullPage + 1,
    runes: { mini: "arcane", superRune: "brute", extra: "jester" },
    weapon: 7, micOn: true, sprint: true, health: 999999, cameraRadius: Infinity,
    magnification: 3, destination: "Nearest available kayak", mix: { muted: 1, music: NaN },
  }]) assert.deepEqual(readPreferences(corrupted), defaults)
  assert.deepEqual(defaults.runes, emptyRunes)
  assert.equal(defaults.cameraRadius, orbitRadius.default)
  const partlyValid = readPreferences({
    character: "Deniel", stamps: fullPage, weapon: "5", mix: { effects: 0, music: "99" },
    skins: { Camie: "Pool Party", Shabu: "Pool Party" },
    runes: { ...emptyRunes, mini: "jester", buff: "jackpot" },
  })
  assert.deepEqual(partlyValid, {
    ...defaults, character: "Deniel", stamps: fullPage, mix: { ...defaultMix, effects: 0 },
    skins: { ...defaults.skins, Camie: "Pool Party" }, runes: { ...emptyRunes, mini: "jester" },
  })
})

test("control messages change only personal settings, skip repeats and reject unsafe labels", () => {
  const saved = readPreferences({ weapon: 5, stamps: 12, micOn: true, destination: "Pantalan Pier" })
  for (const destination of ["Nearest available speedboat", "Nearest available car", "x".repeat(97),
    "abc\nfoo", "abc\u202Efoo", "\ud800", " foo", {}, null]) {
    assert.equal(updateControls(saved, {
      destination, cameraRadius: 300, magnification: 13, mix: { music: NaN, muted: 1 }, userId: "b",
      stamps: fullPage, weapon: 3, runes: { ...emptyRunes, mini: "arcane" }, character: "Camie",
    }), saved)
  }
  const adjusted = updateControls(saved, {
    cameraRadius: 3.514, magnification: 16, destination: "", mix: { music: 0, muted: true, unknown: 1 },
  })
  assert.deepEqual(adjusted, {
    ...saved, cameraRadius: 3.51, magnification: 16, destination: "", mix: { ...defaultMix, music: 0, muted: true },
  })
  assert.equal(saved.destination, "Pantalan Pier")
  assert.equal(updateControls(adjusted, adjusted), adjusted)
  for (const level of [2, 4, 8, 16]) assert.equal(updateControls(saved, { magnification: level }).magnification, level)
})

test("every map location can be restored, while live vehicle searches stay in the current session", () => {
  assert.ok(mapDestinations.length)
  for (const { name } of mapDestinations) {
    const { destination } = readPreferences({ destination: name })
    assert.equal(destination, name)
    assert.ok(isMapDestination(destination))
  }
  for (const destination of Object.values(vehiclePins)) {
    assert.equal(readPreferences({ destination }).destination, "")
    assert.equal(isMapDestination(destination), false)
  }
})

test("slider drag sends the first value and latest merged controls, then stops after disconnect", async (t) => {
  t.mock.method(performance, "now", () => 0)
  const sent: PreferencePatch[] = []
  let leave = () => {}
  const save = preferenceWriter({
    send(name: string, patch: PreferencePatch) {
      assert.equal(name, "preferences")
      sent.push(patch)
    },
    onLeave(fn: () => void) { leave = fn },
  } as unknown as WorldConnection)
  for (let i = 0; i < 100; i++) save({ mix: { ...defaultMix, music: i } })
  save({ magnification: 8 })
  assert.deepEqual(sent, [{ mix: { ...defaultMix, music: 0 } }])
  await wait(250)
  assert.deepEqual(sent[1], { magnification: 8, mix: { ...defaultMix, music: 99 } })
  save({ destination: "Pantalan Pier" })
  save()
  assert.deepEqual(sent[2], { destination: "Pantalan Pier" })
  save({ cameraRadius: 6.75 })
  leave()
  save({ cameraRadius: 9 })
  save()
  await wait(250)
  assert.equal(sent.length, 3)
})

test("hiding a mobile page flushes the last camera change before timers can be suspended", (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "document")
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, "document", descriptor)
    else Reflect.deleteProperty(globalThis, "document")
  })
  const page = Object.assign(new EventTarget(), { hidden: false })
  Object.defineProperty(globalThis, "document", { configurable: true, value: page })
  t.mock.method(performance, "now", () => 0)
  const sent: PreferencePatch[] = []
  let leave = () => {}
  const save = preferenceWriter({
    send(_name: string, patch: PreferencePatch) { sent.push(patch) },
    onLeave(fn: () => void) { leave = fn },
  } as unknown as WorldConnection)
  save({ cameraRadius: 4 })
  save({ cameraRadius: 6 })
  page.dispatchEvent(new Event("visibilitychange"))
  assert.equal(sent.length, 1)
  page.hidden = true
  page.dispatchEvent(new Event("visibilitychange"))
  assert.deepEqual(sent, [{ cameraRadius: 4 }, { cameraRadius: 6 }])
  leave()
})

test("disconnect during profile handoff releases the pending join instead of starting a blank game", async () => {
  let leave = () => {}
  let cleared = false
  const waiting = receivePreferences({
    onMessage() { return () => { cleared = true } },
    onLeave: Object.assign((fn: () => void) => { leave = fn }, { remove() {} }),
  } as unknown as WorldConnection)
  leave()
  await assert.rejects(waiting, /load your saved settings/)
  assert.equal(cleared, true)
})
