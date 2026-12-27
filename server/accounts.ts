import { prismaAdapter } from "@better-auth/prisma-adapter"
import { ServerError } from "@colyseus/core"
import { betterAuth } from "better-auth/minimal"
import type { Database } from "./database.js"
import type { Authenticate } from "./auth.js"

export interface AccountConfig {
  baseURL: string
  secret: string
}

export function accountConfig(env: { BETTER_AUTH_URL?: string; BETTER_AUTH_SECRET?: string }): AccountConfig {
  const baseURL = env.BETTER_AUTH_URL
  const secret = env.BETTER_AUTH_SECRET
  if (!baseURL || !URL.canParse(baseURL) || new URL(baseURL).origin !== baseURL ||
      !/^https:\/\//.test(baseURL) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(baseURL)) {
    throw new Error("Set BETTER_AUTH_URL to the public HTTPS origin or a local development origin.")
  }
  if (!secret || secret.trim().length < 32) throw new Error("Set a random BETTER_AUTH_SECRET of at least 32 characters.")
  return { baseURL, secret }
}

export function createAccounts(db: Database, config: AccountConfig, cloudflare = false) {
  const auth = betterAuth({
    appName: "Quinch Theft Auto 67",
    baseURL: config.baseURL,
    secret: config.secret,
    database: prismaAdapter(db, { provider: "postgresql", transaction: true }),
    emailAndPassword: { enabled: true },
    advanced: {
      database: { generateId: "uuid" },
      ...(cloudflare && { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } }),
    },
    rateLimit: { enabled: true },
    telemetry: { enabled: false },
  })

  const authenticate: Authenticate = async (_, headers) => {
    if (headers.get("origin") !== config.baseURL) throw new ServerError(403, "Use the game's own sign-in page.")
    const session = await auth.api.getSession({ headers })
    if (!session) throw new ServerError(401, "Please sign in again.")
    return { id: session.user.id, name: session.user.name.trim().slice(0, 20) || "Traveler" }
  }
  return { handler: auth.handler, authenticate }
}
