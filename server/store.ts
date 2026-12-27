import { canResume } from "../shared/world.js"
import type { Traveler } from "./generated/prisma/client.js"
import type { Database } from "./database.js"

export type SavedPosition = Pick<Traveler, "x" | "z" | "floorY">

export function createStore(db: Database) {
  async function savePositions(rows: Traveler[]): Promise<void> {
    if (!rows.length) return
    try {
      // Keep the entire room's autosave atomic in one round trip to Postgres.
      await db.$executeRaw`
        INSERT INTO public.travelers (user_id, x, z, floor_y)
        SELECT "userId", x, z, "floorY"
        FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb)
          AS players("userId" uuid, x real, z real, "floorY" real)
        ON CONFLICT (user_id) DO UPDATE SET x = EXCLUDED.x, z = EXCLUDED.z, floor_y = EXCLUDED.floor_y
      `
    } catch (error) {
      // Supabase can cascade-delete an account between a kill and the room's
      // final disconnect save. Isolate that row without reading auth.users.
      // All unrelated failures still reach the room's normal retry queue.
      if (!(error instanceof Error && error.message.includes("23503") && error.message.includes("travelers_user_id_fkey")))
        throw error
      if (rows.length > 1) for (const row of rows) await savePositions([row])
    }
  }
  return {
    async loadPosition(userId: string): Promise<SavedPosition | undefined> {
      const point = await db.traveler.findUnique({
        where: { userId },
        select: { x: true, z: true, floorY: true },
      })
      return point && canResume(point) ? point : undefined
    },

    savePositions,

    async loadFire() {
      const world = await db.world.findUniqueOrThrow({ where: { id: 1 } })
      return world.fireLit
    },

    async saveFire(fireLit: boolean) {
      await db.world.update({ where: { id: 1 }, data: { fireLit } })
    },
  }
}

export type Store = ReturnType<typeof createStore>
