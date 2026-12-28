import { canResume } from "../shared/world.js"
import { inland, SWIM_LIMIT } from "../shared/terrain.js"
import { estateEdge } from "../shared/moa/site.js"
import { footing } from "../shared/surfaces.js"
import type { Traveler } from "./generated/prisma/client.js"
import type { Database } from "./database.js"

export type SavedPosition = Pick<Traveler, "x" | "z" | "floorY">

// A save from the former beach may now be inside a newly built wall. Keep
// those players near their last location if a clear spot is within a few steps.
export function restorePosition(point: SavedPosition) {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.z)) return
  if (canResume(point.floorY == null ? { ...point, floorY: footing(point.x, point.z) } : point)) return point
  // A Postgres real can round a swimmer a fraction of a millimetre across
  // the limit. Restore just inside it without widening the movement bounds.
  const coast = inland(point.x, point.z)
  if (Math.abs(coast + SWIM_LIMIT) < 0.001) {
    const k = 1 - 0.01 / Math.hypot(point.x, point.z)
    const back = { x: Math.fround(point.x * k), z: Math.fround(point.z * k), floorY: point.floorY }
    if (canResume(back)) return back
  }
  if (estateEdge(point.x, point.z) > 0) return
  for (const radius of [1, 2, 4, 8, 16]) {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      const x = Math.fround(point.x + radius * Math.cos(a))
      const z = Math.fround(point.z + radius * Math.sin(a))
      const floorY = Math.fround(footing(x, z, undefined, point.floorY ?? undefined))
      if (canResume({ x, z, floorY })) return { x, z, floorY }
    }
  }
}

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
      return point ? restorePosition(point) : undefined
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
