import assert from "node:assert/strict"
import { test } from "node:test"
import { Battle } from "../server/battle.js"
import { Encounters, type BossHooks } from "../server/bosses/index.js"
import { muzzle } from "../server/combat.js"
import { move, push } from "../server/movement.js"
import { Simulation } from "../server/simulation.js"
import { Player, WorldState } from "../server/state.js"
import { damage, maxHealth } from "../shared/battle.js"
import {
  bossCooldownMs,
  bossKinds,
  bossSpecs,
  inBossZone,
  type BossKind,
  type BossMove,
} from "../shared/bosses.js"

const epoch = 1_800_000_000_000

function arena(kind: BossKind, range = 6, onDamage?: BossHooks["damage"]) {
  const site = bossSpecs[kind]
  const world = new WorldState()
  const hits: Parameters<BossHooks["damage"]>[] = []
  const kills: Parameters<BossHooks["defeated"]>[] = []
  const effects: Parameters<BossHooks["emit"]>[0][] = []
  const encounters = new Encounters(world, {
    damage(...args) {
      hits.push(args)
      onDamage?.(...args)
    },
    defeated: (...args) => kills.push(args),
    emit: (event) => effects.push(event),
  })
  let now = epoch
  encounters.start({}, now)
  const boss = world.bosses.get(kind)!
  function join(id: string, x: number, z: number) {
    const p = new Player({
      name: id,
      x,
      z,
      jump: 0,
      lift: 0,
      stance: "stand",
      sprint: false,
      climbing: false,
      weapon: 0,
      aiming: false,
      yaw: 0,
      pitch: 0,
    })
    world.players.set(id, p)
    return p
  }
  const player = join("a", site.x, site.z + range)
  function step(ms = 50) {
    for (let left = ms; left > 0; left -= 50) {
      const dt = Math.min(50, left)
      now += dt
      encounters.step(dt, now)
      assert.ok(inBossZone(site, boss), "leash applies even during jumps and rushes")
    }
  }
  function until(check: () => boolean) {
    const limit = now + 20000
    while (!check() && now < limit) step()
    assert.ok(check(), "timed out during " + boss.move)
  }
  const wait = (move: BossMove) => until(() => boss.move === move)
  const target = () => [...encounters.targets()].find((body) => body.id === kind)!
  const hit = (id = "a") => encounters.hit(id, target(), "bullet")
  const hazard = (kind: string) => [...world.hazards.values()].find((h) => h.kind === kind)
  return {
    site,
    world,
    boss,
    player,
    encounters,
    hits,
    kills,
    effects,
    join,
    step,
    until,
    wait,
    hit,
    target,
    hazard,
    now: () => now,
  }
}

test("the notice radius is smaller than the leash and a late arrival inherits the ongoing fight", () => {
  const t = arena("ogre", bossSpecs.ogre.notice + 1)
  const { site, boss, player } = t
  t.step(250)
  assert.equal(boss.move, "idle")
  player.z = site.z + site.zone + 1
  assert.equal(t.hit(), 0)
  player.z = site.z + 5
  player.lift = 50
  assert.equal(t.hit(), 0)
  player.lift = 0
  t.wait("smash")
  const aim = [boss.tx, boss.ty, boss.tz, boss.yaw]
  const late = t.join("b", site.x + 13, site.z)
  assert.equal(t.hit("b"), damage.bullet)
  player.z = site.z + site.zone + 1
  t.step(1000)
  assert.equal(boss.target, "a")
  assert.deepEqual([boss.tx, boss.ty, boss.tz, boss.yaw], aim)
  t.until(() => boss.target === "b")
  assert.equal(t.hits.length, 0)
  assert.equal(boss.health, site.maxHealth - damage.bullet)
  late.x = site.x + site.notice + 2
  t.step()
  assert.notEqual(boss.move, "idle")
  late.x = site.x + site.zone + 1
  t.step()
  assert.equal(boss.move, "idle")
  assert.equal(boss.health, site.maxHealth)
  assert.deepEqual([boss.x, boss.y, boss.z], [site.x, site.y, site.z])
})

test("an obstructed target cannot shield a visible late entrant between casts", () => {
  for (const [kind, x, z] of [
    ["maiden", 834, -43],
    ["cyborg", -704, 1348],
    ["phoenix", 925, 1289],
  ] as const) {
    const t = arena(kind)
    Object.assign(t.player, { x, z })
    t.step(100)
    assert.equal(t.boss.target, "a")
    t.join("b", t.site.x, t.site.z + 3)
    t.step(1500)
    assert.equal(t.boss.target, "b", kind)
    assert.notEqual(t.boss.move, "chase")
  }
})

test("a wipe cancels immediately, including a same-tick respawn inside the arena", () => {
  const t = arena("ogre", 4, () => {
    t.player.deaths++
    t.player.health = maxHealth
  })
  t.hit()
  t.until(() => t.hits.length > 0)
  assert.equal(t.boss.move, "idle")
  assert.equal(t.boss.health, t.site.maxHealth)
  assert.equal(t.kills.length, 0)
  t.step()
  assert.equal(t.boss.move, "chase")
})

test("a rooftop cannot hold aggro, and knockback beyond the leash cancels pending fire", () => {
  for (const kind of ["cyborg", "phoenix"] as const) {
    const t = arena(kind)
    t.player.lift = 30
    t.step(1000)
    assert.equal(t.boss.move, "idle")
    assert.equal(t.hit(), 0)
  }
  const t = arena("phoenix", 8, (_, _id, _amount, effects) => {
    if (effects?.dx || effects?.dz) t.player.x = t.site.x + t.site.zone + 1
  })
  t.hit()
  t.wait("heatwave")
  t.until(() => !inBossZone(t.site, t.player))
  assert.equal(t.boss.move, "idle")
  assert.equal(t.boss.health, t.site.maxHealth)
  assert.equal(t.world.hazards.size, 0)
  assert.equal(t.player.burning, false)
})

test("a returning player can resume a live fight, but a wipe during rebirth restores both phoenix lives", () => {
  const t = arena("phoenix")
  t.hit()
  t.join("b", t.site.x + 10, t.site.z)
  t.step()
  t.player.health = 0
  t.step()
  assert.equal(t.boss.target, "b")
  t.player.health = maxHealth
  t.world.players.delete("b")
  t.step()
  assert.equal(t.boss.health, t.site.maxHealth - damage.bullet)
  t.boss.health = 1
  t.hit()
  t.step(900)
  assert.equal(t.boss.move, "revive")
  t.world.players.clear()
  t.step()
  assert.equal(t.boss.health, t.site.maxHealth)
  assert.equal(t.boss.move, "idle")
  assert.ok(!t.boss.revived && !t.boss.immune)
  assert.equal(t.kills.length, 0)
})

test("the ogre lands on its announced spot and its charge sweeps a line once per player", () => {
  const t = arena("ogre", 18)
  const { boss, player } = t
  t.wait("leap")
  const landing = [boss.tx, boss.tz]
  player.x += 12
  t.step(1400)
  assert.ok(boss.y > t.site.y + 5)
  t.wait("chase")
  assert.deepEqual([boss.x, boss.z], landing)
  assert.equal(t.hits.length, 0)
  t.wait("charge")
  const x = Math.sin(boss.yaw),
    z = Math.cos(boss.yaw)
  t.join("b", boss.x + 9 * x, boss.z + 9 * z)
  t.join("c", boss.x + 15 * x, boss.z + 15 * z)
  t.join("outside", boss.x + 9 * x + z * 7, boss.z + 9 * z - x * 7)
  t.hits.length = 0
  t.wait("chase")
  assert.deepEqual(t.hits.map(([, id]) => id).sort(), ["a", "b", "c"])
})

test("the enraged Ogre's larger landing still allows a sprint after the warning", () => {
  for (const dodge of [false, true]) {
    const t = arena("ogre", 18)
    t.boss.health = t.site.maxHealth / 4 + damage.bullet
    t.hit()
    t.wait("leap")
    const { tx, tz, radius } = t.boss
    assert.ok(t.boss.enraged && radius > 7.2)
    // Allow a quarter of a second for the warning and the player's input.
    t.step(250)
    while (t.boss.move === "leap") {
      if (dodge) move(t.player, { x: 1, z: 0 }, 50, "stand", true)
      t.step()
    }
    assert.equal(t.boss.x, tx)
    assert.equal(t.boss.z, tz)
    assert.deepEqual(
      t.hits.map(([, , points]) => points),
      dodge ? [] : [335],
    )
  }
})

test("only the last quarter triggers rage, once, and a wipe clears it", () => {
  for (const kind of ["ogre", "cyborg"] as const) {
    const t = arena(kind)
    t.boss.health = t.site.maxHealth / 4 + 2 * damage.bullet
    t.hit()
    assert.ok(!t.boss.enraged)
    t.hit()
    assert.ok(t.boss.enraged)
    t.hit()
    assert.ok(t.boss.enraged)
    assert.equal(t.effects.filter((e) => e.kind === "rage").length, 1)
    if (kind === "cyborg") {
      assert.equal(t.boss.move, "dodge")
      t.wait("chase")
      assert.ok(Math.abs(t.boss.x - t.site.x) > 5)
    }
    t.world.players.clear()
    t.step()
    assert.ok(!t.boss.enraged)
    assert.equal(t.boss.health, t.site.maxHealth)
  }
})

test("the maiden fires through her shield and sweeps all bearings except beyond the tip or underwater", () => {
  const t = arena("maiden", 12)
  const { boss } = t
  t.wait("beam")
  t.until(() => t.effects.some((e) => e.kind === "beam"))
  assert.ok(t.hits.some(([, , n]) => n >= 250))
  t.until(() => boss.immune && !!t.hazard("bolt"))
  assert.equal(t.hit(), 0)
  t.wait("sweep")
  const yaw = boss.yaw
  t.join("east", boss.x + 18, boss.z)
  t.join("west", boss.x - 18, boss.z)
  t.join("north", boss.x, boss.z + 18)
  t.join("south", boss.x, boss.z - 18)
  t.join("far", boss.x + 40, boss.z)
  t.join("diving", boss.x + 12, boss.z).stance = "crawl"
  t.hits.length = 0
  t.step(1800)
  assert.equal(t.hits.length, 0, "charging is harmless")
  assert.equal(t.hit(), damage.bullet)
  t.wait("chase")
  assert.ok(Math.abs(boss.yaw - yaw - Math.PI * 2) < 0.001)
  assert.deepEqual(t.hits.map(([, id]) => id).sort(), ["a", "east", "north", "south", "west"])
})

test("arm fire is a burst, missile guidance stops for a late sidestep and the blade pierces the line", () => {
  const t = arena("cyborg", 40)
  const { boss, player } = t
  t.until(() => !!t.hazard("missile"))
  assert.equal(t.hits.length, 9)
  t.hits.length = 0
  const missile = t.hazard("missile")!
  assert.equal(missile.target, "a")
  const yaw = missile.yaw
  player.x += 3
  t.step(100)
  assert.notEqual(missile.yaw, yaw)
  t.until(() => Math.hypot(player.x - missile.x, player.z - missile.z) < 9)
  for (let i = 0; i < 12; i++) {
    move(player, { x: 1, z: 0 }, 50, "stand", true)
    t.step()
  }
  t.until(() => !t.hazard("missile"))
  assert.equal(t.hits.length, 0)
  t.wait("pierce")
  t.join("b", (boss.x + boss.tx) / 2, (boss.z + boss.tz) / 2)
  t.join("c", (3 * boss.x + boss.tx) / 4, (3 * boss.z + boss.tz) / 4)
  t.wait("chase")
  // The same sprint also cleared the just-announced blade lane.
  assert.deepEqual(t.hits.map(([, id]) => id).sort(), ["b", "c"])
  t.wait("pulse")
  t.until(() => t.hits.some(([, , , options]) => options?.stunMs === 1000))
  t.wait("spin")
  t.hits.length = 0
  t.wait("chase")
  assert.deepEqual(
    t.hits.map(([, id]) => id),
    ["a"],
  )
})

test("a departing target's missile never locks on to a late arrival", () => {
  const t = arena("cyborg", 35)
  t.until(() => !!t.hazard("missile"))
  const missile = t.hazard("missile")!
  const yaw = missile.yaw
  t.player.z = t.site.z + t.site.zone + 1
  t.join("b", t.site.x - 12, t.site.z + 15)
  t.hits.length = 0
  t.step(500)
  assert.equal(missile.yaw, yaw)
  t.until(() => !t.hazard("missile"))
  assert.equal(t.hits.length, 0)
  assert.equal(t.boss.target, "b")
})

test("even an enraged electric pulse leaves a window to evade the spin after paralysis ends", () => {
  const t = arena("cyborg", 10)
  t.boss.health = t.site.maxHealth / 4
  t.hit()
  t.until(() => t.hits.some(([, , , o]) => o?.stunMs === 1000))
  assert.ok(t.boss.enraged)
  t.hits.length = 0
  t.step(1000)
  assert.equal(t.boss.move, "chase")
  t.wait("spin")
  const dx = t.player.x - t.boss.x,
    dz = t.player.z - t.boss.z
  const d = Math.hypot(dx, dz)
  for (let i = 0; i < 20; i++) {
    move(t.player, { x: dx / d, z: dz / d }, 50, "stand", true)
    t.step()
  }
  assert.equal(t.hits.length, 0)
})

test("phoenix burns over time, summons destructible attackers and dives for a knockback", () => {
  const t = arena("phoenix", 10)
  t.until(() => t.player.burning)
  t.until(() => !!t.hazard("minion"))
  const flock = [...t.encounters.targets()].filter((body) => body.kind === "minion")
  assert.equal(flock.length, 3)
  assert.equal(t.encounters.hit("a", flock[0], "beam"), 275)
  assert.ok(!t.world.hazards.has(flock[0].id))
  t.until(() => !!t.hazard("fire"))
  t.wait("heatwave")
  t.until(() => t.boss.y < t.site.y - 5)
  assert.equal(t.effects.filter((e) => e.kind === "burn").length, 4)
  t.until(() => t.hits.some(([, , , o]) => Math.hypot(o?.dx ?? 0, o?.dz ?? 0) > 7))
  assert.ok(t.player.burning)
  t.player.health = 0
  t.step()
  assert.equal(t.world.hazards.size, 0)
  assert.ok(!t.player.burning)
  assert.equal(t.boss.move, "idle")
})

test("the phoenix rises once at half health and only final death starts the shared ten-minute cooldown", () => {
  const t = arena("phoenix")
  t.boss.health = 1
  const stale = t.target()
  assert.equal(t.hit(), 1)
  assert.equal(t.boss.move, "revive")
  assert.equal(t.kills.length, 0)
  assert.equal(t.encounters.hit("a", stale, "spin"), 0)
  t.wait("chase")
  assert.equal(t.boss.health, t.site.maxHealth / 2)
  assert.ok(t.boss.revived && !t.boss.immune)
  t.until(() => !!t.hazard("fire"))
  assert.equal(t.world.hazards.size, 3)
  t.boss.health = 2
  assert.equal(t.hit(), 2)
  const until = t.now() + 600_000
  assert.deepEqual(t.kills, [["phoenix", "a", until]])
  assert.equal(t.world.hazards.size, 0)
  assert.equal(t.boss.respawnAt, until)
  assert.equal(t.encounters.hit("a", stale, "spin"), 0)
  assert.equal(t.kills.length, 1)
  assert.equal(t.target(), undefined)
  t.world.players.clear()
  t.encounters.start({ phoenix: until }, until - bossCooldownMs + 1)
  t.encounters.step(50, until - 1)
  assert.equal(t.target(), undefined)
  t.encounters.step(50, until)
  const restored = t.world.bosses.get("phoenix")!
  assert.equal(restored.health, t.site.maxHealth)
  assert.equal(restored.respawnAt, 0)
  assert.ok(!restored.revived && !restored.enraged)
  assert.equal([...t.encounters.targets()].length, bossKinds.length)
})

test("five swimmers defeat a full-health Maiden through normal inputs and share one cooldown", () => {
  const t = arena("maiden", 15, (kind, id, points, effects) => {
    if (battle.damageFromBoss(kind, id, points) && effects) sim.impact(id, effects)
  })
  const { world, site, boss } = t
  const battle = new Battle(
    world,
    () => {},
    (id) => sim.respawn(id),
    t.encounters,
  )
  const sim = new Simulation(world.players, () => {}, t.now, world, battle)
  for (let i = 1; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5
    t.join(String(i), site.x + 15 * Math.sin(a), site.z + 15 * Math.cos(a))
  }
  let shield = false
  for (let ms = 0; ms < 20_000 && !t.kills.length; ms += 50) {
    for (const [id, player] of world.players) {
      if (player.deaths) continue
      const { x, y, z } = muzzle(player, "stand")
      const yaw = Math.atan2(boss.x - x, boss.z - z)
      const pitch = Math.atan2(boss.y + site.height / 2 - y, Math.hypot(boss.x - x, boss.z - z))
      const input = { x: 0, z: 0, weapon: 3, trigger: 1, yaw, pitch }
      if (!ms) {
        sim.input(id, { action: "equip", ...input })
        sim.input(id, { action: "down", ...input })
      }
      sim.input(id, { action: "move", ...input })
    }
    const before = boss.health
    battle.step(50, t.now())
    sim.step(50)
    if (boss.immune) {
      shield = true
      assert.equal(boss.health, before)
    }
    t.step()
  }
  assert.ok(shield)
  assert.equal(boss.move, "dead")
  assert.equal(boss.health, 0)
  assert.equal(t.kills.length, 1)
  assert.ok(boss.respawnAt > t.now() + bossCooldownMs - 100)
  assert.equal(world.hazards.size, 0)
  assert.ok([...world.players.values()].every((player) => player.kills === 0))
})

test("standing exposed is lethal in seconds while an evasive player can survive a minute", () => {
  for (const kind of bossKinds) {
    let health = maxHealth
    const exposed = arena(kind, 12, (_, _id, amount) => {
      health -= amount
    })
    exposed.until(() => health <= 0)
    const elapsed = exposed.now() - epoch
    assert.ok(elapsed >= 9500 && elapsed <= 15000, kind + " lethal after " + elapsed + "ms")

    health = maxHealth
    let stun = 0
    const t = arena(kind, 16, (_, _id, amount, effects) => {
      health -= amount
      if (effects?.stunMs) stun = effects.stunMs
      if (effects?.dx || effects?.dz) push(t.player, effects.dx ?? 0, effects.dz ?? 0)
    })
    // Sprint around the arena, diving under the sweep once the warning is clear.
    const { player, boss, site } = t
    for (let i = 0; i < 1200; i++) {
      const dx = player.x - site.x,
        dz = player.z - site.z
      const yaw = Math.atan2(dx, dz) + Math.PI / 2 + Math.atan2(Math.hypot(dx, dz) - 16, 3)
      const stance = boss.move === "sweep" && boss.progress > 0.3 ? "crawl" : "stand"
      player.stance = stance
      if (stun > 0) stun -= 50
      else move(player, { x: Math.sin(yaw), z: Math.cos(yaw) }, 50, stance, true)
      t.step()
      assert.ok(health > 0 && boss.move !== "idle", kind + " at " + (t.now() - epoch) + "ms")
    }
  }
})
