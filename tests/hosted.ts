import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { setTimeout as wait } from "node:timers/promises"
import { Client, type Room } from "@colyseus/sdk"
import { unstable_dev } from "wrangler"
import type { WorldState } from "../server/state.js"

async function eventually(check: () => boolean | Promise<boolean>) {
  for (let attempt = 0; attempt < 200; attempt++) {
    if (await check()) return
    await wait(50)
  }
  assert.fail("Timed out waiting for the local Worker to synchronize the room.")
}

export async function checkWorker(databaseUrl: string) {
  assert.equal(new URL(databaseUrl).hostname, "127.0.0.1")
  const temp = mkdtempSync(join(tmpdir(), "game-worker-"))
  const config = join(temp, "wrangler.json")
  const origin = "https://game.example.com"
  // Reuse the deployed Worker and bindings, isolating both config and secrets
  // from any local .dev.vars and removing production routes and static files.
  const deployed = JSON.parse(readFileSync("wrangler.jsonc", "utf8"))
  const main = resolve(deployed.main)
  writeFileSync(config, JSON.stringify({
    ...deployed, main, routes: undefined, assets: undefined, secrets: undefined,
    vars: { DATABASE_URL: databaseUrl, BETTER_AUTH_URL: origin, BETTER_AUTH_SECRET: randomUUID() + randomUUID() },
  }), { mode: 0o600 })
  try {
    const worker = await unstable_dev(main, {
      config, local: true, persist: false, logLevel: "error",
      experimental: { forceLocal: true, disableDevRegistry: true, disableExperimentalWarning: true, watch: false },
    })
    const base = `http://127.0.0.1:${worker.port}`
    const rooms = new Set<Room<unknown, WorldState>>()
    try {
      const info = await fetch(base + "/api/world")
      assert.deepEqual(await info.json(), { auth: "better-auth", online: 0 })
      async function register(name: string) {
        const response = await fetch(base + "/api/auth/sign-up/email", {
          method: "POST",
          headers: { origin, "content-type": "application/json" },
          body: JSON.stringify({ name, email: randomUUID() + "@example.com", password: randomUUID() }),
        })
        assert.equal(response.status, 200)
        const cookie = response.headers.getSetCookie().map((item) => item.split(";")[0]).join("; ")
        return new Client(base, { headers: { Origin: origin, Cookie: cookie } })
      }
      async function enter(client: Client) {
        const room = await client.join<WorldState>("world")
        room.reconnection.enabled = false
        rooms.add(room)
        await eventually(() => room.state?.players?.has(room.sessionId))
        return room
      }

      await assert.rejects(new Client(base, { headers: { Origin: origin } }).join("world"), { code: 401 })
      await assert.rejects(new Client(base, { headers: { Origin: "https://other.example.com" } }).join("world"), { code: 403 })
      const first = await register("Luna")
      const second = await register("Sol")
      const [one, two] = await Promise.all([enter(first), enter(second)])
      assert.equal(one.roomId, two.roomId)
      await eventually(() => one.state.players.size === 2 && two.state.players.size === 2)
      assert.equal(two.state.players.get(one.sessionId)?.name, "Luna")
      assert.equal(one.state.bosses.size, 4)
      assert.equal(two.state.bosses.get("ogre")?.move, "idle")
      one.onMessage("effect", () => {})
      two.onMessage("effect", () => {})
      one.send("input", { action: "equip", weapon: 5, life: 0 })
      one.send("input", { action: "down", weapon: 5, life: 0, trigger: 1 })
      const keep = setInterval(() =>
        one.send("input", { action: "move", x: 0, z: 0, weapon: 5, life: 0, trigger: 1 }), 100)
      try {
        await eventually(() => two.state.players.get(one.sessionId)?.spinning === true)
      } finally {
        clearInterval(keep)
      }
      one.send("input", { action: "up", weapon: 5, life: 0, trigger: 1 })
      await eventually(() => two.state.players.get(one.sessionId)?.spinning === false)
      one.send("character", "Quinch")
      two.send("character", "Deniel")
      one.send("chat", "Meet by the fire")
      await eventually(() => two.state.players.get(one.sessionId)?.character === "Quinch")
      await eventually(() => one.state.players.get(two.sessionId)?.character === "Deniel")
      await eventually(() => [...two.state.chat.values()].some((line) =>
        line.kind === "message" && line.name === "Luna" && line.text === "Meet by the fire"))
      const before = one.state.fireLit
      one.send("fire")
      await eventually(() => two.state.fireLit !== before)
      two.send("fire")
      await eventually(() => one.state.fireLit === before)
      const initial = one.state.players.get(one.sessionId)!.z
      one.send("input", { action: "move", x: 0, z: -1, life: 0 })
      await eventually(() => two.state.players.get(one.sessionId)!.z < initial - 0.4)
      one.send("input", { action: "stop", life: 0 })
      await one.leave()
      rooms.delete(one)
      await eventually(() => two.state.players.size === 1)
      assert.equal(two.state.chat.get(String(two.state.chatSequence))?.kind, "left")
      const back = await enter(first)
      assert.ok(back.state.players.get(back.sessionId)!.z < initial - 0.4)
    } finally {
      await Promise.allSettled([...rooms].map((room) => room.leave()))
      await worker.stop()
    }
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}
