import assert from "node:assert/strict"
import test from "node:test"
import { readConfig } from "../server/config.js"

const env = {
  NODE_ENV: "production",
  SUPABASE_URL: "https://auth.example.com",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
  FRIEND_EMAILS: " Player@Example.Com ",
  DATABASE_URL: "postgresql://game@pooled.example.com/game",
  DIRECT_URL: "postgresql://admin@direct.example.com/game",
}

test("authentication and game storage use independent endpoints", () => {
  const config = readConfig(env)
  assert.equal(config.auth, "supabase")
  assert.equal(config.url, env.SUPABASE_URL)
  assert.equal(config.databaseUrl, env.DATABASE_URL)
  assert.deepEqual([...config.friends], ["player@example.com"])
  const moved = readConfig({ ...env, DATABASE_URL: "postgres://game@another.example.com/game" })
  assert.deepEqual({ ...moved, databaseUrl: config.databaseUrl }, config)
  assert.throws(() => readConfig({ ...env, DATABASE_URL: "" }), /DATABASE_URL/)
  assert.throws(() => readConfig({ ...env, DATABASE_URL: env.SUPABASE_URL }), /DATABASE_URL/)
  assert.throws(() => readConfig({ ...env, FRIEND_EMAILS: "" }), /FRIEND_EMAILS/)
})

test("the public authentication config rejects database URLs and server-only keys", () => {
  const legacy = (role: string) => "header." + Buffer.from(JSON.stringify({ role })).toString("base64url") + ".test"
  assert.throws(() => readConfig({ ...env, SUPABASE_URL: env.DATABASE_URL }), /SUPABASE_URL/)
  for (const key of ["sb_secret_private", legacy("service_role"), env.DATABASE_URL]) {
    assert.throws(() => readConfig({ ...env, SUPABASE_PUBLISHABLE_KEY: key }), /SUPABASE_PUBLISHABLE_KEY/)
  }
  const anon = legacy("anon")
  assert.equal(readConfig({ ...env, SUPABASE_PUBLISHABLE_KEY: anon }).publishableKey, anon)
})

test("Better Auth uses the same PostgreSQL database with open registration and an explicit origin", () => {
  const hosted = {
    NODE_ENV: "production", DATABASE_URL: env.DATABASE_URL,
    BETTER_AUTH_URL: "https://game.example.com", BETTER_AUTH_SECRET: "a".repeat(48),
  }
  const config = readConfig(hosted)
  assert.equal(config.auth, "better-auth")
  assert.equal(config.baseURL, hosted.BETTER_AUTH_URL)
  assert.equal(config.databaseUrl, env.DATABASE_URL)
  assert.throws(() => readConfig({ ...hosted, BETTER_AUTH_SECRET: "short" }), /BETTER_AUTH_SECRET/)
  assert.throws(() => readConfig({ ...hosted, DATABASE_URL: "" }), /DATABASE_URL/)
  for (const url of ["", "http://game.example.com", "not-an-origin", "https://game.example.com/api"]) {
    assert.throws(() => readConfig({ ...hosted, BETTER_AUTH_URL: url }), /BETTER_AUTH_URL/)
  }
})
