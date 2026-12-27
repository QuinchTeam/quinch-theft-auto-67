import { execFileSync } from "node:child_process"
import { parseEnv } from "node:util"

function localKeys() {
  try {
    const raw = execFileSync("supabase", ["status", "-o", "env"], {
      encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
    })
    return parseEnv(raw)
  } catch {
    throw new Error("Start the local database with pnpm db:start or configure Supabase in .env.")
  }
}

export function readConfig() {
  const env = process.env
  const local = !env.SUPABASE_URL && env.NODE_ENV !== "production" ? localKeys() : {}
  const url = env.SUPABASE_URL || local.API_URL
  const publishableKey = env.SUPABASE_PUBLISHABLE_KEY || local.PUBLISHABLE_KEY || local.ANON_KEY
  const secretKey = env.SUPABASE_SECRET_KEY || local.SECRET_KEY || local.SERVICE_ROLE_KEY
  if (!url || !publishableKey || !secretKey || secretKey === publishableKey || publishableKey.startsWith("sb_secret_")) {
    throw new Error("Check the three Supabase settings in .env.example.")
  }
  const friends = new Set((env.FRIEND_EMAILS ?? "").toLowerCase().split(",").map(s => s.trim()).filter(Boolean))
  if (env.NODE_ENV === "production" && !friends.size) {
    throw new Error("Set FRIEND_EMAILS to the email addresses allowed to join this private world.")
  }
  return { url, publishableKey, secretKey, friends }
}
