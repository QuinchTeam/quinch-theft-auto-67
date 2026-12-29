import assert from "node:assert/strict"
import { test } from "node:test"
import {
  preferredCharacter,
  preferredSkin,
  preferredSkins,
  rememberCharacter,
} from "../client/src/preferences/character-preference.js"
import { writePlayerSetting } from "../client/src/preferences/player-storage.js"
import { defaultCharacter, defaultSkin } from "../shared/characters.js"

test("skin choices survive character switches and stay separate by account", (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage")
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original)
    else Reflect.deleteProperty(globalThis, "localStorage")
  })
  const values = new Map<string, string>()
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
  })
  rememberCharacter("one", "Shabu", "Broken Covenant")
  rememberCharacter("one", "Camie", "Pool Party")
  assert.equal(preferredCharacter("one"), "Camie")
  assert.deepEqual(preferredSkins("one"), {
    Shabu: "Broken Covenant", Camie: "Pool Party", Quinch: defaultSkin, Deniel: defaultSkin,
  })
  assert.equal(preferredCharacter("two"), defaultCharacter)
  assert.deepEqual(preferredSkins("two"), preferredSkins())

  rememberCharacter("one", "Shabu", defaultSkin)
  assert.equal(preferredSkin("one", "Shabu"), defaultSkin)
  assert.equal(preferredSkin("one", "Camie"), "Pool Party")
  writePlayerSetting("one", "skin:Camie", "Broken Covenant")
  assert.equal(preferredSkin("one", "Camie"), defaultSkin)

  Object.defineProperty(globalThis, "localStorage", {
    get() { throw new Error("Storage blocked") },
  })
  rememberCharacter("one", "Camie", "Pool Party")
  assert.equal(preferredCharacter("one"), defaultCharacter)
  assert.deepEqual(preferredSkins("one"), preferredSkins())
})
