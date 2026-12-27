import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "./generated/prisma/client.js"
import type { PrismaClient as WorkerClient } from "./generated/worker/client.js"

export type Database = PrismaClient | WorkerClient

export function createDatabase(connectionString: string) {
  const adapter = new PrismaPg({ connectionString, max: 5, connectionTimeoutMillis: 10_000 })
  return new PrismaClient({ adapter })
}
