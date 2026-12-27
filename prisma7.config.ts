import { existsSync } from "node:fs"
import { loadEnvFile } from "node:process"
import { defineConfig } from "prisma/config"

if (existsSync(".env")) loadEnvFile(".env")

// Prisma's CLI can use a direct connection while the game uses a pooled endpoint.
const url = process.env.DIRECT_URL || process.env.DATABASE_URL
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: url ? { url } : undefined,
})
