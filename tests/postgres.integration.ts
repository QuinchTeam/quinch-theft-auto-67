import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { randomUUID } from "node:crypto"
import test from "node:test"
import { setTimeout as wait } from "node:timers/promises"
import { createAccounts } from "../server/accounts.js"
import { createDatabase } from "../server/database.js"
import { readPreferences } from "../server/preferences.js"
import { createStore } from "../server/store.js"
import { PLAYER_LIMIT } from "../shared/world-info.js"
import { newInventory } from "../shared/economy.js"
import { checkWorker } from "./hosted.js"

test("Prisma stores the world on an empty PostgreSQL server without Supabase", async (t) => {
  // Keep all writes in a disposable container even if .env points at production.
  const password = randomUUID()
  const id = execFileSync("docker", [
    "run", "--rm", "-d", "-p", "127.0.0.1::5432", "-e", "POSTGRES_PASSWORD",
    "--tmpfs", "/var/lib/postgresql/data", "postgres:17-alpine",
  ], { encoding: "utf8", env: { ...process.env, POSTGRES_PASSWORD: password } }).trim()

  try {
    const address = execFileSync("docker", ["port", id, "5432/tcp"], { encoding: "utf8" }).trim()
    assert.match(address, /^127\.0\.0\.1:\d+$/)
    const url = `postgresql://postgres:${password}@${address}/postgres`
    for (let attempt = 0; ; attempt++) {
      try {
        execFileSync("docker", ["exec", id, "pg_isready", "-h", "127.0.0.1", "-U", "postgres"], { stdio: "ignore" })
        break
      } catch (error) {
        if (attempt >= 30) throw error
        await wait(500)
      }
    }
    const migrate = (direct = url) => execFileSync("pnpm", ["db:migrate"], {
      env: { ...process.env, DATABASE_URL: url, DIRECT_URL: direct },
    })
    migrate()
    const db = createDatabase(url)
    try {
      const store = createStore(db)
      await t.test("a full room updates all ten profiles and positions in a single batch", async (t) => {
        const ids = Array.from({ length: PLAYER_LIMIT }, () => randomUUID())
        const rows = ids.map((userId, i) => ({
          userId, position: { x: 0, z: -3, floorY: null },
          preferences: readPreferences({ weapon: i % 7, stamps: i, mix: { music: i * 10 } }),
        }))
        await store.saveTravelers(rows)
        const timings: number[] = []
        for (let tick = 1; tick <= 20; tick++) {
          for (const row of rows) {
            row.position.z = -3 - tick / 16
            row.preferences.cameraRadius = 5 + tick / 4
          }
          const start = performance.now()
          await store.saveTravelers(rows)
          timings.push(performance.now() - start)
        }
        timings.sort((a, b) => a - b)
        t.diagnostic(`20 full-room updates in PostgreSQL. p50 ${timings[9].toFixed(2)} ms, p95 ${timings[18].toFixed(2)} ms.`)
        for (const { userId, ...expected } of rows)
          assert.deepEqual(await store.loadTraveler(userId), expected)
        await db.traveler.deleteMany({ where: { userId: { in: ids } } })
      })
      await t.test("an open registration gets a stable save across cookie revocation and login", async () => {
        const baseURL = "https://game.example.com"
        const accounts = createAccounts(db, { baseURL, secret: randomUUID() + randomUUID() }, true)
        const headers = new Headers({ origin: baseURL, "content-type": "application/json", "cf-connecting-ip": "192.0.2.1" })
        async function post(path: string, body: object) {
          const response = await accounts.handler(new Request(baseURL + "/api/auth/" + path, {
            method: "POST", headers, body: JSON.stringify(body),
          }))
          assert.equal(response.status, 200)
          return response.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ")
        }
        const login = { email: randomUUID() + "@example.com", password: randomUUID() }
        const register = await post("sign-up/email", { ...login, name: "Luna" })
        assert.ok(register.includes("session_token"))
        headers.set("cookie", register)
        const player = await accounts.authenticate("", headers)
        assert.equal(player.name, "Luna")
        const point = { x: 0, z: -3, floorY: 0.5 }
        const beacon = { x: -1.2547823671, y: 2.0754321, z: -10.4217653, health: 1121 }
        const preferences = readPreferences({
          character: "Camie", skins: { Camie: "Pool Party", Shabu: "Broken Covenant" },
          runes: { mini: "brute", superRune: "brute", extra: "arcane" },
          weapon: 4, stamps: 89, mix: { muted: true, music: 0, ambience: 32, effects: 91 },
          cameraRadius: 7.25, magnification: 8, destination: "Baguio Landing",
        })
        await store.saveTravelers([{ userId: player.id, position: point, beacon, preferences }])
        // A position-only update from an older caller retains the newer profile.
        await store.saveTravelers([{ userId: player.id, position: point, beacon }])
        const other = new Headers(headers)
        other.set("origin", "https://other.example.com")
        await assert.rejects(accounts.authenticate("", other), { code: 403 })
        await post("sign-out", {})
        await assert.rejects(accounts.authenticate("", headers), { code: 401 })
        headers.delete("cookie")
        headers.set("cookie", await post("sign-in/email", login))
        const rejoined = await accounts.authenticate("", headers)
        assert.deepEqual(rejoined, player)
        assert.deepEqual(await store.loadTraveler(rejoined.id), { position: point, beacon, preferences })
        await db.traveler.delete({ where: { userId: player.id } })
        await db.user.delete({ where: { id: player.id } })
        assert.equal(await db.session.count(), 0)
        assert.equal(await db.account.count(), 0)
      })
      const first = randomUUID(), second = randomUUID()
      assert.equal(await store.loadFire(), true)
      assert.deepEqual(await store.loadTraveler(first), {})
      await store.saveFire(false)
      await store.saveTravelers([])
      await store.saveTravelers([
        { userId: first, position: { x: 0, z: -3, floorY: null } },
        { userId: second, position: { x: 3, z: 0, floorY: 4.25 } },
      ])
      assert.deepEqual(await store.loadTraveler(first), { position: { x: 0, z: -3, floorY: null } })
      const next = { x: 0, z: -4, floorY: 2.5 }
      const beacon = { x: -2, y: 4.765123, z: 1, health: 1260 }
      await store.saveTravelers([{ userId: first, position: next, beacon }])
      await assert.rejects(store.saveTravelers([
        { userId: first, position: { x: 0, z: -5, floorY: 1 } },
        { userId: "invalid", position: next },
      ]))
      await db.$disconnect()
      migrate()
      assert.deepEqual(await store.loadTraveler(first), { position: next, beacon })
      assert.deepEqual(await store.loadTraveler(second), { position: { x: 3, z: 0, floorY: 4.25 } })
      assert.equal(await store.loadFire(), false)

      const third = randomUUID()
      const copied = readPreferences({
        weapon: 6, character: "Deniel", destination: "Pantalan Pier",
        inventory: {
          ...newInventory(), coins: 213, discovered: ["carp", "marlin"], stacks: [{ item: "raw:carp", count: 64 }],
          slots: ["rod", "weapon:3", "weapon:2", "weapon:0", "", "raw:carp"],
        },
      })
      await store.saveTravelers([{ userId: third, position: next, preferences: copied }])
      await assert.rejects(db.traveler.update({ where: { userId: third }, data: { preferences: [] } }))
      execFileSync("docker", ["exec", id, "createdb", "-U", "postgres", "destination"])
      const destination = `postgresql://postgres:${password}@${address}/destination`
      migrate(destination)
      const copy = () => execFileSync("pnpm", ["db:copy"], {
        env: { ...process.env, SOURCE_DATABASE_URL: url, TARGET_DATABASE_URL: destination },
        stdio: "pipe",
      })
      copy()
      const target = createDatabase(destination)
      try {
        assert.throws(copy, /target already contains game state/)
        const orderBy = { userId: "asc" } as const
        assert.deepEqual(await target.traveler.findMany({ orderBy }), await db.traveler.findMany({ orderBy }))
        assert.deepEqual(await createStore(target).loadTraveler(third), { position: next, preferences: copied })
        assert.equal(await createStore(target).loadFire(), false)
      } finally {
        await target.$disconnect()
      }

      await store.saveTravelers([{ userId: first, position: { x: 99999, z: 0, floorY: 0 }, beacon }])
      assert.deepEqual(await store.loadTraveler(first), { position: undefined, beacon })
      await store.saveTravelers([{ userId: first, position: next }])
      assert.deepEqual(await store.loadTraveler(first), { position: next })
      await t.test("Cloudflare admits both accounts to the same world and restores a save", () => checkWorker(url))
      await t.test("an account removed during disconnect cannot block other players' respawn saves", async () => {
        // Reproduce Supabase's foreign key in this disposable database.
        await db.$executeRaw`CREATE SCHEMA auth`
        await db.$executeRaw`CREATE TABLE auth.users (id uuid PRIMARY KEY)`
        await db.$executeRaw`INSERT INTO auth.users SELECT user_id FROM public.travelers`
        await db.$executeRaw`ALTER TABLE public.travelers ADD CONSTRAINT travelers_user_id_fkey
          FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE`
        await db.$executeRaw`DELETE FROM auth.users WHERE id = ${first}::uuid`
        const point = { x: -804.5, z: 1381, floorY: 26.4 }
        await store.saveTravelers([{ userId: first, position: next }, { userId: second, position: point, beacon }])
        const { position: saved, beacon: savedBeacon } = await store.loadTraveler(second)
        assert.deepEqual(savedBeacon, beacon)
        assert.ok(saved && Math.abs(saved.floorY! - point.floorY) < 0.001)
        assert.equal(saved.x, point.x)
        assert.equal(await db.traveler.findUnique({ where: { userId: first } }), null)
      })
    } finally {
      await db.$disconnect()
    }
  } finally {
    execFileSync("docker", ["rm", "-f", id])
  }
})
