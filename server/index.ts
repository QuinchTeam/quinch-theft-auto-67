import { matchMaker, Server } from "@colyseus/core"
import { WebSocketTransport } from "@colyseus/ws-transport"
import express from "express"
import type { PublicConfig } from "../shared/world.js"
import { readConfig } from "./config.js"
import { worldRoom } from "./room.js"
import { createStore } from "./store.js"

const config = readConfig()
const store = createStore(config)
const port = Number(process.env.PORT ?? 2567)
const host = process.env.HOST ?? "127.0.0.1"
let roomId = ""

const server = new Server({
  greet: false,
  transport: new WebSocketTransport({ maxPayload: 16_384 }),
  express(app) {
    app.disable("x-powered-by")
    app.get("/health", (_, res) => {
      res.sendStatus(matchMaker.getLocalRoomById(roomId) ? 200 : 503)
    })
    app.get("/api/world", (_, res) => {
      const room = matchMaker.getLocalRoomById(roomId)
      if (!room) return res.sendStatus(503)
      const { url, publishableKey } = config
      res.set("Cache-Control", "no-store").json({
        url, publishableKey, online: room.clients.length,
      } satisfies PublicConfig)
    })
    app.use(express.static("dist/client"))
  },
})

// Only this process may create the world. Full rooms must never split into copies.
matchMaker.controller.exposedMethods = ["join"]
matchMaker.controller.standardHttpStatus = true
server.define("world", worldRoom(store))
await server.listen(port, host)
try {
  const world = await matchMaker.createRoom("world", {})
  roomId = world.roomId
  console.log(`Quinch Theft Auto 67 is listening on http://${host}:${port}`)
} catch (error) {
  await server.gracefullyShutdown(false)
  throw error
}
