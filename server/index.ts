import { matchMaker, Server } from "@colyseus/core"
import { WebSocketTransport } from "@colyseus/ws-transport"
import express from "express"
import { toNodeHandler } from "better-auth/node"
import type { PublicConfig } from "../shared/world.js"
import { createAccounts } from "./accounts.js"
import { createAuthenticator } from "./auth.js"
import { readConfig } from "./config.js"
import { createDatabase } from "./database.js"
import { worldRoom } from "./room.js"
import { createStore } from "./store.js"

const config = readConfig()
const db = createDatabase(config.databaseUrl)
const accounts = config.auth === "better-auth"
  ? createAccounts(db, config)
  : { authenticate: createAuthenticator(config.url, config.publishableKey, config.friends) }
const store = createStore(db)
const port = Number(process.env.PORT ?? 2567)
const host = process.env.HOST ?? "127.0.0.1"
let roomId = ""

const server = new Server({
  greet: false,
  transport: new WebSocketTransport({ maxPayload: 16_384 }),
  express(app) {
    app.disable("x-powered-by")
    if ("handler" in accounts) app.all("/api/auth/*path", toNodeHandler(accounts.handler))
    app.get("/health", (_, res) => {
      res.sendStatus(matchMaker.getLocalRoomById(roomId) ? 200 : 503)
    })
    app.get("/api/world", (_, res) => {
      const room = matchMaker.getLocalRoomById(roomId)
      if (!room) return res.sendStatus(503)
      const online = room.clients.length
      const data: PublicConfig = config.auth === "better-auth"
        ? { auth: "better-auth", online }
        : { url: config.url, publishableKey: config.publishableKey, online }
      res.set("Cache-Control", "no-store").json(data)
    })
    // Only fingerprinted Vite assets are immutable. Keep the entry page and public art revalidating.
    app.use("/assets/bundle", express.static("dist/client/assets/bundle", { maxAge: "1y", immutable: true }))
    app.use(express.static("dist/client"))
  },
})

// Only this process may create the world. Full rooms must never split into copies.
matchMaker.controller.exposedMethods = ["join"]
matchMaker.controller.standardHttpStatus = true
server.onShutdown(() => db.$disconnect())
server.define("world", worldRoom(store, accounts.authenticate))
await server.listen(port, host)
try {
  const world = await matchMaker.createRoom("world", {})
  roomId = world.roomId
  console.log(`Quinch Theft Auto 67 is listening on http://${host}:${port}`)
} catch (error) {
  await server.gracefullyShutdown(false)
  throw error
}
