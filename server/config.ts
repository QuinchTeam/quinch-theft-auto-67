import { execFileSync } from "node:child_process"
import { parseEnv } from "node:util"
import { accountConfig } from "./accounts.js"

function localKeys() {
  try {
    const raw = execFileSync("supabase", ["status", "-o", "env"], {
      encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
    })
    return parseEnv(raw)
  } catch {
    throw new Error("Start local Supabase with pnpm db:start or configure Supabase Auth and PostgreSQL in .env.")
  }
}

// Only the public Supabase key can be included in /api/world.
function isPublicKey(key: string) {
  if (key.startsWith("sb_publishable_")) return true
  try {
    // Older Supabase installations use an anon JWT as their public API key.
    const [, payload] = key.split(".")
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")).role === "anon"
  } catch {
    return false
  }
}

export function readConfig(env: NodeJS.ProcessEnv = process.env) {
  if (env.BETTER_AUTH_URL || env.BETTER_AUTH_SECRET) {
    const databaseUrl = env.DATABASE_URL
    if (!databaseUrl || !/^postgres(ql)?:\/\//.test(databaseUrl)) {
      throw new Error("Set DATABASE_URL to a PostgreSQL connection string for accounts and game saves.")
    }
    return { auth: "better-auth" as const, databaseUrl, ...accountConfig(env) }
  }
  const local = !env.SUPABASE_URL && env.NODE_ENV !== "production" ? localKeys() : {}
  const url = env.SUPABASE_URL || local.API_URL
  const publishableKey = env.SUPABASE_PUBLISHABLE_KEY || local.PUBLISHABLE_KEY || local.ANON_KEY
  const databaseUrl = env.DATABASE_URL || local.DB_URL
  if (!url || !/^https?:\/\//.test(url) || !publishableKey || !isPublicKey(publishableKey)) {
    throw new Error("Check SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY for authentication.")
  }
  if (!databaseUrl || !/^postgres(ql)?:\/\//.test(databaseUrl)) {
    throw new Error("Set DATABASE_URL to a PostgreSQL connection string for game saves.")
  }
  const friends = new Set((env.FRIEND_EMAILS ?? "").toLowerCase().split(",").map(s => s.trim()).filter(Boolean))
  if (env.NODE_ENV === "production" && !friends.size) {
    throw new Error("Set FRIEND_EMAILS to the email addresses allowed to join this private world.")
  }
  return { auth: "supabase" as const, url, publishableKey, databaseUrl, friends }
}
