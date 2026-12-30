import { DurableObject } from "cloudflare:workers"
import {
  connectClientToRoom, createAuthContext, LocalDriver, LocalPresence, matchMaker, ServerError,
} from "@colyseus/core"
import { PrismaPg } from "@prisma/adapter-pg"
import { accountConfig, createAccounts } from "../server/accounts.js"
import { PrismaClient } from "../server/generated/worker/client.js"
import { GameClock, GameSocket } from "./socket.js"
import type { BossTimers, Traveler } from "../server/room.js"
import type { JoinOptions } from "../server/preferences.js"

interface Env {
  WORLD: DurableObjectNamespace<World>
  ACCOUNTS: DurableObjectNamespace<Accounts>
  DATABASE_URL: string
  BETTER_AUTH_URL: string
  BETTER_AUTH_SECRET: string
}

const island = "island"
const matchPath = "/matchmake/join/world"
const noCache = { "cache-control": "no-store" }

function failure(status: number, message: string) {
  return Response.json({ code: status, error: message, message }, { status, headers: noCache })
}

function database(env: Env) {
  if (!env.DATABASE_URL) throw new Error("Missing DATABASE_URL")
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: env.DATABASE_URL, max: 3, connectionTimeoutMillis: 10_000 }),
  })
}

// Keep password hashing separate from the real-time simulation.
export class Accounts extends DurableObject<Env> {
  private accounts = createAccounts(database(this.env), accountConfig(this.env), true)

  override fetch(request: Request) {
    return this.accounts.handler(request)
  }
}

export class World extends DurableObject<Env> {
  private readonly sockets = new Map<WebSocket, GameSocket>()
  private creating?: Promise<unknown>

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    const db = database(env)
    const { authenticate } = createAccounts(db, accountConfig(env), true)
    ctx.blockConcurrencyWhile(async () => {
      // Both modules build the island through shared/world. Only the World
      // object needs it, and Worker startup has a one-second CPU budget.
      const [{ worldRoom }, { createStore }, timers] = await Promise.all([
        import("../server/room.js"),
        import("../server/store.js"),
        ctx.storage.get<BossTimers>("boss-respawns"),
      ])
      // Only successful kills write to storage. Four absolute deadlines
      // survive an empty room or a sleeping island without a ticking alarm.
      const Room = worldRoom(createStore(db), authenticate, true, timers, (updated) => {
        ctx.waitUntil(ctx.storage.put("boss-respawns", updated))
      })
      await matchMaker.setup(new LocalPresence(), new LocalDriver())
      matchMaker.defineRoomType("world", class extends Room {
        override clock = new GameClock()
        override onLeave(client: Traveler) {
          const leaving = super.onLeave(client)
          ctx.waitUntil(leaving)
          return leaving
        }
        override onDispose() {
          const closing = super.onDispose()
          ctx.waitUntil(closing)
          return closing
        }
      })
    })
  }

  override async fetch(request: Request) {
    const url = new URL(request.url)
    const room = matchMaker.getLocalRoomById(island)
    if (url.pathname === "/api/world") {
      return Response.json({ auth: "better-auth", online: room?.clients.length ?? 0 }, { headers: noCache })
    }

    if (url.pathname === matchPath) {
      if (!request.headers.get("cookie")) return failure(401, "Please sign in again.")
      const options = await request.json<JoinOptions>().catch(() => null)
      if (!options) return failure(400, "Invalid join request.")
      try {
        // A room disposes its timers when the last player leaves. Create at most
        // one replacement, even if several players arrive at the same time.
        if (!room) {
          this.creating ??= matchMaker.handleCreateRoom("world", {}, undefined, island)
            .finally(() => { this.creating = undefined })
          await this.creating
        }
        const seat = await matchMaker.join(
          "world",
          { character: options.character, skin: options.skin, runes: options.runes, preferences: options.preferences },
          createAuthContext({ headers: request.headers }),
        )
        return Response.json(seat, { headers: noCache })
      } catch (error) {
        if (error instanceof ServerError) {
          if (error.code === 401 || error.code === 403) return failure(error.code, error.message)
          if (error.message.includes("no rooms found")) return failure(409, "The world is full. Try again later.")
        }
        console.error("World reservation failed", error instanceof Error ? error.name : "unknown")
        return failure(503, "Couldn't join the world. Try again.")
      }
    }

    const sessionId = url.searchParams.get("sessionId")
    if (!room || !sessionId || url.pathname !== `/${matchMaker.processId}/${island}` || !room.hasReservedSeat(sessionId)) {
      return failure(409, "This seat has expired.")
    }
    const [browser, server] = Object.values(new WebSocketPair())
    const socket = new GameSocket(server, sessionId)
    this.sockets.set(server, socket)
    this.ctx.acceptWebSocket(server)
    this.ctx.waitUntil(
      connectClientToRoom(room, socket.client, createAuthContext({ headers: request.headers }), {})
        .catch((error) => {
          const duplicate = error instanceof ServerError && error.code === 409
          socket.client.error(duplicate ? 409 : 503, duplicate ? error.message : "Couldn't enter the world.")
          socket.close(4001, "Join failed")
        }),
    )
    return new Response(null, { status: 101, webSocket: browser })
  }

  override webSocketMessage(socket: WebSocket, data: string | ArrayBuffer) {
    const connection = this.sockets.get(socket)
    if (!connection) return socket.close(1012, "World restarted")
    connection.receive(data)
  }

  override webSocketClose(socket: WebSocket, code: number, reason: string) {
    this.sockets.get(socket)?.disconnected(code, reason)
    this.sockets.delete(socket)
  }

  override webSocketError(socket: WebSocket) {
    this.webSocketClose(socket, 1011, "Socket error")
  }
}

const authPaths = new Set(["/api/auth/sign-in/email", "/api/auth/sign-up/email", "/api/auth/sign-out"])
export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url)
    const post = request.method === "POST"
    const socket = request.headers.get("upgrade")?.toLowerCase() === "websocket"
    const origin = request.headers.get("origin")
    if ((post || socket) && origin !== env.BETTER_AUTH_URL) return failure(403, "Invalid origin.")
    if (post && Number(request.headers.get("content-length") ?? Infinity) > 16_384) return failure(413, "Request too large.")
    const hint = { locationHint: "apac" } as const
    if ((post && authPaths.has(pathname)) || (request.method === "GET" && pathname === "/api/auth/get-session")) {
      return env.ACCOUNTS.getByName("accounts", hint).fetch(request)
    }
    if ((post && pathname === matchPath) || (request.method === "GET" && (pathname === "/api/world" || socket))) {
      return env.WORLD.getByName(island, hint).fetch(request)
    }
    if (pathname === "/health" && request.method === "GET") return new Response("OK", { headers: noCache })
    return failure(404, "Not found.")
  },
} satisfies ExportedHandler<Env>
