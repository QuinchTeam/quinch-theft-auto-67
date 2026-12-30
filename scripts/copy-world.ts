import { createDatabase } from "../server/database.js"

// A host change copies game state only. Player UUIDs must still identify the same accounts.
const { SOURCE_DATABASE_URL: from, TARGET_DATABASE_URL: to } = process.env
if (!from || !to || from === to) {
  throw new Error("Set different SOURCE_DATABASE_URL and TARGET_DATABASE_URL values.")
}

const source = createDatabase(from)
const target = createDatabase(to)
try {
  const [travelers, world] = await source.$transaction([
    source.traveler.findMany(),
    source.world.findUniqueOrThrow({ where: { id: 1 } }),
  ], { isolationLevel: "RepeatableRead" })

  await target.$transaction(async (db) => {
    const destination = await db.world.findUniqueOrThrow({ where: { id: 1 } })
    if (!destination.fireLit || await db.traveler.count()) {
      throw new Error("The target already contains game state. Use a freshly migrated database.")
    }
    // Prisma distinguishes a database NULL from the JSON value null. Omit
    // legacy profiles so the destination still imports them on first join.
    if (travelers.length) await db.traveler.createMany({
      data: travelers.map((row) => ({ ...row, preferences: row.preferences ?? undefined })),
    })
    await db.world.update({ where: { id: 1 }, data: { fireLit: world.fireLit } })
  }, { isolationLevel: "Serializable" })
  console.log(`Copied ${travelers.length} traveler saves and the shared campfire.`)
} finally {
  await Promise.all([source.$disconnect(), target.$disconnect()])
}
