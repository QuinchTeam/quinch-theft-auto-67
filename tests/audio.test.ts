import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync, readdirSync } from "node:fs"
import { test } from "node:test"
import { Boss, Car, Hazard, Player, WorldState } from "../server/state.js"
import { damage } from "../shared/battle.js"
import { bossSpecs } from "../shared/bosses.js"
import { lake } from "../shared/baguio/lake.js"
import { lift } from "../shared/bgc/blocks.js"
import { elevation, paddyLevel } from "../shared/terrain.js"
import { levelY, mallX, mallZ } from "../shared/moa/site.js"
import { rink } from "../shared/moa/retail.js"
import { paddies } from "../shared/province/crops.js"
import { pier } from "../shared/surfaces.js"
import { areaBeds, loops, samples, type Cue } from "../client/src/audio/catalog.js"
import { areaAt, nightAt } from "../client/src/audio/areas.js"
import { SoundBuffers } from "../client/src/audio/buffers.js"
import { impactCue, playAction, swingCue } from "../client/src/audio/combat.js"
import { contact } from "../client/src/audio/contacts.js"
import { bossCue, bossTrack, EncounterSounds } from "../client/src/audio/encounter.js"
import { District } from "../client/src/audio/index.js"
import { nextTake, perspective, type Mixer } from "../client/src/audio/mixer.js"
import { PlayerSounds } from "../client/src/audio/status.js"
import { surfaceAt } from "../client/src/audio/surfaces.js"
import { TransportSounds } from "../client/src/audio/transport.js"
import { worldAddress } from "../client/src/ui/map/address.js"
import { beds, catalog, effects, prompts, score } from "../scripts/audio/plan.js"

const client = new URL("../client/src/audio/", import.meta.url)
const atCamp = {
  name: "Listener", x: 0, z: -3, lift: 0, jump: 0, stance: "stand",
  weapon: 0, sprint: false, climbing: false, aiming: false, yaw: 0, pitch: 0,
}

test("versioned audio recipes, map, instruments, and game files agree", () => {
  const sheet = new URL("../docs/audio/v1/", import.meta.url)
  assert.equal(readFileSync(new URL("catalog.ts", client), "utf8"), catalog())
  assert.equal(readFileSync(new URL("prompts.json", sheet), "utf8"), JSON.stringify(prompts, null, 2) + "\n")
  const edits = JSON.parse(readFileSync(new URL("edits.json", sheet), "utf8"))
  assert.deepEqual(Object.keys(edits.revisions).sort(), Object.keys(prompts).filter(id => id.endsWith(".revision")).sort())
  const rows = readFileSync(new URL("locations.tsv", sheet), "utf8").trim().split("\n").slice(1)
  const places = new Set<string>()
  for (const row of rows) {
    const [, , , , , area, bed] = row.split("\t")
    assert.equal(areaBeds[area as keyof typeof areaBeds], bed, row)
    places.add(area)
  }
  assert.deepEqual([...places].sort(), Object.keys(areaBeds).filter(k => k !== "battle.duel").sort())
  const available = new Set(Object.values(score.instruments))
  const names = new Set<string>()
  for (const [id, p] of Object.entries(prompts)) {
    if (id.startsWith("fx.")) continue
    if (id.startsWith("score.") || id.startsWith("boss.")) {
      assert.ok(p.caption.instruments?.every(instrument => available.has(instrument)))
      if (id.endsWith(".revision")) continue
      assert.equal(p.sections?.length, 2)
      assert.notEqual(p.sections[0].description, p.sections[1].description)
    }
    if (id.endsWith(".revision")) continue
    if (p.sections) for (const part of p.sections) names.add(id + "." + part.label.split(" ")[0].toLowerCase())
    else names.add(id)
  }
  for (const [bank, spec] of Object.entries(effects.banks)) {
    names.add("fx." + bank)
    for (const [i, cue] of Object.keys(spec.cues).entries()) {
      const [key, start, slot, count] = samples[cue as Cue]
      assert.equal(key, bank)
      assert.ok(Math.abs(start - i * slot * count) < 0.001)
      assert.ok(count >= 2)
      const recipe = prompts["fx." + (key === "ground" ? key : cue)]
      assert.equal(recipe.sections?.filter(s => s.label.startsWith(cue + ".")).length, count)
    }
  }
  assert.deepEqual(Object.keys(beds.loops), [...loops])
  const folder = new URL("media/", client)
  assert.deepEqual(readdirSync(folder).sort(), [...names].map(k => k + ".mp3").sort())
  const mix = JSON.parse(readFileSync(new URL("mix.json", sheet), "utf8"))
  assert.deepEqual(Object.keys(mix.files).sort(), [...names].sort())
  for (const name of names) {
    const bytes = readFileSync(new URL(name + ".mp3", folder))
    const file = mix.files[name]
    assert.equal(file.bytes, bytes.length, name)
    assert.equal(file.sha256, createHash("sha256").update(bytes).digest("hex"), name)
    assert.ok(file.dBTP < -1 && file.seconds > 0, name)
  }
})

test("world clock uses the same dawn and dusk on both sides of midnight", () => {
  assert.equal(nightAt(5999), true)
  assert.equal(nightAt(6000), false)
  assert.equal(nightAt(17999), false)
  assert.equal(nightAt(18000), true)
  assert.equal(nightAt(23999), true)
  assert.equal(nightAt(0), true)
  const district = new District()
  assert.equal(district.visit("camp.home", 0, false), "camp.home")
  assert.equal(district.visit("camp.path", 100, true), "camp.home")
  assert.equal(district.visit("camp.path", 3000, true), "camp.home")
  assert.equal(district.visit("camp.water", 3200, false), "camp.home")
  assert.equal(district.visit("camp.water", 5200, false), "camp.water")
})

test("geography distinguishes urban floors, islands and rural water", () => {
  const here = (x: number, z: number, y = elevation(x, z), dive = 0) =>
    areaAt(x, z, y, dive, worldAddress(x, z, y, y - elevation(x, z), dive))
  assert.equal(here(0, -3), "camp.home")
  assert.equal(here(lake.x, lake.z), "baguio.lake")
  assert.equal(here(mallX, mallZ, levelY(4)), "bay.sky")
  assert.equal(here(mallX, mallZ, levelY(0)), "bay.lower")
  const lobby = here(lift.x, lift.landZ, lift.base)
  const sky = here(lift.x, lift.landZ, lift.base + lift.rise)
  assert.equal(lobby, "bgc.rooms")
  assert.equal(sky, "bgc.sky")
  assert.equal(surfaceAt(lift.x, lift.landZ, lift.base, lobby), "step.tile")
  assert.equal(surfaceAt(lift.x, lift.landZ, lift.base + lift.rise, sky), "step.roof")
  assert.equal(here(0, -3, 24, 2), "camp.home")
  assert.equal(surfaceAt(mallX + rink.u, mallZ, levelY(3), "bay.games"), "step.ice")
  assert.equal(surfaceAt(mallX + rink.u, mallZ, levelY(2), "bay.hall"), "step.tile")
  assert.equal(surfaceAt(mallX, mallZ, levelY(4), "bay.sky"), "step.roof")
  assert.equal(surfaceAt(lake.x, lake.z, lake.level - 0.32, "baguio.lake"), "step.shallow")
  assert.equal(surfaceAt(pier[0].x, pier[0].z, pier[0].y, "pantalan.harbor"), "step.wood")
  const paddy = paddies.find(p => (paddyLevel(p.x, p.z) ?? -Infinity) > elevation(p.x, p.z) + 0.03)
  assert.ok(paddy)
  assert.equal(surfaceAt(paddy.x, paddy.z, elevation(paddy.x, paddy.z), "province.fields"), "step.mud")
})

test("nearby effects attenuate in 3D and pan with the camera, takes never repeat", () => {
  const ear = { x: 0, z: 0, y: 10, heading: 0 }
  assert.equal(perspective(ear).gain, 1)
  assert.equal(perspective(ear, { x: 0, y: 60, z: 0 }).gain, 0)
  const right = { x: 10, z: 0 }
  assert.ok(perspective(ear, right).gain < 1)
  assert.ok(perspective(ear, right).pan > 0)
  assert.ok(perspective({ ...ear, heading: Math.PI }, right).pan < 0)
  for (const count of [2, 3, 4]) {
    let index = nextTake(count)
    for (let i = 0; i < 100; i++) {
      const next = nextTake(count, index, i / 100)
      assert.ok(next !== index && next >= 0 && next < count)
      index = next
    }
  }
})

test("all footstep banks have reachable ground, with no dry steps while riding or swimming", () => {
  const entries = readFileSync(new URL("../docs/audio/v1/locations.tsv", import.meta.url), "utf8")
  const heard = new Set<Cue>()
  for (const row of entries.trim().split("\n").slice(1)) {
    const [, , x, z, floor, area] = row.split("\t")
    heard.add(surfaceAt(+x, +z, +floor, area as keyof typeof areaBeds))
  }
  // A path through the waste field and one through a wet rice field, away from guide pins.
  heard.add(surfaceAt(360, 400, elevation(360, 400), "smokey.press"))
  const wet = paddies.find(p => (paddyLevel(p.x, p.z) ?? -Infinity) > elevation(p.x, p.z) + 0.03)!
  heard.add(surfaceAt(wet.x, wet.z, elevation(wet.x, wet.z), "province.fields"))
  assert.deepEqual([...heard].sort(), Object.keys(samples).filter(cue => cue.startsWith("step.")).sort())

  const sounds: Cue[] = []
  const mixer = { ready: true, play: (cue: Cue) => sounds.push(cue) } as unknown as Mixer
  const me = new Player(atCamp)
  me.car = "one"
  contact(mixer, "camp.home", true, me, 24, 0, "step")
  me.car = ""
  contact(mixer, "camp.water", true, me, -3, 0, "step")
  contact(mixer, "camp.water", true, me, -3, 0, "stroke")
  contact(mixer, "camp.home", true, me, 24, 0, "hard")
  assert.deepEqual(sounds, ["water.stroke", "move.hard", "step.earth"])
})

test("all attacks have both world and player impacts, and elemental bow releases differ", () => {
  for (const k of Object.keys(damage) as (keyof typeof damage)[]) {
    for (const hit of [true, false]) assert.ok(impactCue(k, hit) in samples)
  }
  const forms = (n: number, move: "cut" | "punch") => new Set(Array.from({ length: n }, (_, i) => swingCue(move, i)))
  assert.equal(forms(4, "cut").size, 4)
  assert.equal(forms(6, "punch").size, 6)
  const cues = new Set<Cue>()
  const origin = { x: 0, z: 1, y: 1 }
  for (const blue of [true, false]) for (const charged of [true, false]) {
    playAction(cue => cues.add(cue), { kind: "arrow", id: "a", owner: "p", origin, velocity: origin, charged, blue }, () => undefined)
  }
  assert.equal(cues.size, 4)
})

test("regeneration, burn and shield edges stay quiet between changes, death precedes respawn", () => {
  const cues: Cue[] = []
  const s = new PlayerSounds(cue => cues.push(cue))
  const me = new Player({ ...atCamp, health: 540, shield: 23 })
  s.update(me, 24, 100)
  me.health = 541
  s.update(me, 24, 150)
  assert.deepEqual(cues.splice(0), [])
  Object.assign(me, { shield: 0, shieldHit: true, hitsTaken: 1, burning: true })
  s.update(me, 24, 200)
  assert.deepEqual(cues.splice(0), ["status.break", "status.burn"])
  Object.assign(me, { hitsTaken: 2, shieldHit: false })
  s.update(me, 24, 900)
  assert.deepEqual(cues.splice(0), [])
  assert.equal(s.duelUntil, 0)
  Object.assign(me, { burning: false, stacks: 5 })
  s.update(me, 24, 950)
  assert.deepEqual(cues.splice(0), ["status.max", "status.clear"])
  me.deaths++
  s.update(me, 24, 1000)
  assert.deepEqual(cues.splice(0), ["status.death"])
  s.update(me, 24, 1750)
  assert.deepEqual(cues.splice(0), ["status.respawn"])
})

test("cast completion cannot sound like an interruption or a rejoin", () => {
  const cues: Cue[] = []
  const s = new PlayerSounds(cue => cues.push(cue))
  const me = new Player(atCamp)
  const beacon = { x: 0, y: 24, z: -3, mine: true, key: 1, health: 2000 }
  s.update(me, 24, 0)
  s.battle({ kind: "beacons", nearby: [beacon] }, 0)
  s.battle({ kind: "cast", active: true }, 50)
  s.battle({ kind: "cast", active: false }, 3100)
  s.battle({ kind: "beacons", nearby: [{ ...beacon, key: 2 }] }, 3130)
  s.update(me, 24, 3500)
  assert.deepEqual(cues.splice(0), ["beacon.cast", "beacon.place"])
  s.battle({ kind: "cast", active: true }, 3900)
  s.battle({ kind: "cast", active: false }, 4000)
  s.update(me, 24, 4370)
  assert.deepEqual(cues, ["beacon.cast", "beacon.cancel"])
})

test("boss phases, staggered warning and fledgling discrimination", () => {
  const b = new Boss({ kind: "phoenix", health: 100 })
  assert.equal(bossTrack(b), undefined)
  b.move = "revive"
  assert.equal(bossTrack(b), "boss.phoenix.first")
  b.revived = true
  b.move = "chase"
  assert.equal(bossTrack(b), "boss.phoenix.second")
  b.move = "dead"
  assert.equal(bossTrack(b), undefined)
  const at = bossSpecs.phoenix
  assert.equal(bossCue({ kind: "death", boss: "phoenix", at, radius: 0.85 }), "chick.death")
  assert.equal(bossCue({ kind: "death", boss: "phoenix", at, radius: 4 }), "phoenix.death")
  const maiden = new Boss({ kind: "maiden", move: "chase", health: bossSpecs.maiden.maxHealth })
  maiden.immune = true
  assert.equal(bossTrack(maiden), "boss.maiden.first")
  maiden.health /= 2
  assert.equal(bossTrack(maiden), "boss.maiden.second")
  const cues: Cue[] = []
  const encounter = new EncounterSounds(cue => cues.push(cue))
  const state = new WorldState()
  const { x, z, y } = bossSpecs.cyborg
  const me = new Player({ ...atCamp, x, z, lift: y - elevation(x, z) })
  const boss = new Boss({ kind: "cyborg", move: "missile", x, z, y, target: "me" })
  state.bosses.set("cyborg", boss)
  const missile = new Hazard({ kind: "missile", boss: "cyborg", x: x + 10, z, y, target: "me" })
  state.hazards.set("one", missile)
  assert.equal(encounter.update(state, "me", me, 0), "boss.cyborg.first")
  missile.x = x + 9
  for (const t of [50, 100, 150]) encounter.update(state, "me", me, t)
  assert.deepEqual(cues, ["cyborg.wake", "cyborg.missile", "hazard.missile", "hazard.lock"])
  me.lift += 40
  assert.equal(encounter.update(state, "me", me, 200), undefined)
})

test("vehicle ignition, brakes and submersion start and stop the engine once", () => {
  const cues: Cue[] = []
  const loops: (string | undefined)[] = []
  const sounds = new TransportSounds({
    play: (cue: Cue) => cues.push(cue), ear: { x: 0, y: 24, z: 0, heading: 0 },
    layer: (slot: string, key?: string) => { if (slot === "vehicle") loops.push(key) },
  } as unknown as Mixer)
  const state = new WorldState()
  const me = new Player(atCamp)
  const car = new Car({ x: 0, z: 0, yaw: 0, speed: 0, steer: 0, driver: "me", paint: 0, braking: false, exiting: false })
  state.cars.set("test", car)
  sounds.update(me, state, 0)
  me.car = "test"
  sounds.update(me, state, 50)
  car.speed = 17
  sounds.update(me, state, 100)
  car.braking = true
  sounds.update(me, state, 150)
  car.submerged = true
  sounds.update(me, state, 200)
  assert.deepEqual(cues, ["car.door", "car.start", "car.brake", "car.water"])
  assert.deepEqual(loops, [undefined, "loop.engine", "loop.engine", "loop.engine", undefined])
})

test("traffic passes across the listener and excludes parked cars and the player's vehicle", () => {
  const heard: [string | undefined, number][] = []
  const sounds = new TransportSounds({
    play: () => {}, ear: { x: 0, y: 24, z: 0, heading: 0 },
    layer(slot: string, key: string | undefined, _gain: number, _rate: number, _fade: number, _rest: number, pan = 0) {
      if (slot === "traffic") heard.push([key, Math.sign(pan)])
    },
  } as unknown as Mixer)
  const state = new WorldState()
  const me = new Player(atCamp)
  const car = new Car({ x: 15, y: 24, z: 0, yaw: 0, speed: 10, steer: 0, driver: "other", paint: 0, braking: false, exiting: false })
  state.cars.set("other", car)
  sounds.update(me, state, 0)
  car.x = -12
  sounds.update(me, state, 300)
  car.speed = 0
  sounds.update(me, state, 600)
  car.speed = 4
  car.kind = "speedboat"
  sounds.update(me, state, 900)
  me.car = "other"
  sounds.update(me, state, 940)
  assert.deepEqual(heard, [
    ["loop.engine", 1], ["loop.engine", -1], [undefined, 0], ["loop.propeller", -1], [undefined, 0],
  ])
})

test("deduplicate decodes, bound the effect cache and free score memory", async () => {
  let count = 0
  const context = {
    async decodeAudioData() {
      count++
      return { numberOfChannels: 1, length: 4 } as AudioBuffer
    },
  } as unknown as BaseAudioContext
  const cache = new SoundBuffers(context, () => "data:audio/mpeg;base64,QQ==", 32)
  await Promise.all([cache.load("fx.a"), cache.load("fx.a")])
  assert.equal(count, 1)
  await cache.load("fx.b")
  assert.ok(cache.get("fx.a"))
  await cache.load("fx.c")
  assert.equal(cache.get("fx.b"), undefined)
  await cache.load("score.camp.home.day")
  assert.equal(cache.get("score.camp.home.day"), undefined)
  cache.dispose()
  assert.equal(cache.get("fx.a"), undefined)
  assert.equal(await cache.load("fx.c"), undefined)
})
