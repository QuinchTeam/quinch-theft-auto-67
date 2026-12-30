import { canResume } from "../shared/world.js"
import { swimClearance } from "../shared/geography.js"
import { estateEdge } from "../shared/moa/site.js"
import { footing } from "../shared/surfaces.js"
import type { Position } from "../shared/actions.js"
import type { Traveler } from "./generated/prisma/client.js"
import type { Database } from "./database.js"
import { readPreferences, type StoredPreferences } from "./preferences.js"

export type SavedPosition = Pick<Traveler, "x" | "z" | "floorY">
export type SavedBeacon = Position & { health: number }
export type TravelerSave = { position: SavedPosition; beacon?: SavedBeacon; preferences?: StoredPreferences }

// A save from the former beach may now be inside a newly built wall. Keep
// those players near their last location if a clear spot is within a few steps.
export function restorePosition(point: SavedPosition) {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.z)) return
  if (canResume(point.floorY == null ? { ...point, floorY: footing(point.x, point.z) } : point)) return point
  // A Postgres real can round a swimmer a fraction of a millimetre across
  // the limit. Restore just inside it without widening the movement bounds.
  if (Math.abs(swimClearance(point.x, point.z)) < 0.001) {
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
  async function saveTravelers(rows: (TravelerSave & { userId: string })[]): Promise<void> {
    if (!rows.length) return
    try {
      // Keep the entire room's autosave atomic in one round trip to Postgres.
      const values = rows.map(({ userId, position, beacon, preferences }) => ({
        userId,
        ...position,
        preferences,
        beaconX: beacon?.x,
        beaconY: beacon?.y,
        beaconZ: beacon?.z,
        beaconHealth: beacon?.health,
      }))
      await db.$executeRaw`
        INSERT INTO public.travelers (user_id, x, z, floor_y, beacon_x, beacon_y, beacon_z, beacon_health, preferences)
        SELECT "userId", x, z, "floorY", "beaconX", "beaconY", "beaconZ", "beaconHealth", preferences
        FROM jsonb_to_recordset(${JSON.stringify(values)}::jsonb)
          AS players("userId" uuid, x real, z real, "floorY" real,
                     "beaconX" float8, "beaconY" float8, "beaconZ" float8, "beaconHealth" integer,
                     preferences jsonb)
        ON CONFLICT (user_id) DO UPDATE SET
          x = EXCLUDED.x, z = EXCLUDED.z, floor_y = EXCLUDED.floor_y,
          beacon_x = EXCLUDED.beacon_x, beacon_y = EXCLUDED.beacon_y,
          beacon_z = EXCLUDED.beacon_z, beacon_health = EXCLUDED.beacon_health,
          preferences = COALESCE(EXCLUDED.preferences, travelers.preferences)
      `
    } catch (error) {
      // Supabase can cascade-delete an account between a kill and the room's
      // final disconnect save. Isolate that row without reading auth.users.
      // All unrelated failures still reach the room's normal retry queue.
      if (!(error instanceof Error && error.message.includes("23503") && error.message.includes("travelers_user_id_fkey")))
        throw error
      if (rows.length > 1) for (const row of rows) await saveTravelers([row])
    }
  }
  return {
    async loadTraveler(userId: string): Promise<Partial<TravelerSave>> {
      const row = await db.traveler.findUnique({ where: { userId } })
      if (!row) return {}
      const { x, z, floorY, beaconX, beaconY, beaconZ, beaconHealth } = row
      const save: Partial<TravelerSave> = { position: restorePosition({ x, z, floorY }) }
      if (row.preferences != null) save.preferences = readPreferences(row.preferences)
      if (beaconX != null && beaconY != null && beaconZ != null && beaconHealth != null)
        save.beacon = { x: beaconX, y: beaconY, z: beaconZ, health: beaconHealth }
      return save
    },

    saveTravelers,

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
