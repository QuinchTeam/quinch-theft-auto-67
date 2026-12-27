import { ServerError } from "@colyseus/core"
import { createClient } from "@supabase/supabase-js"
import { canResume, type Point } from "../shared/world.js"
import type { readConfig } from "./config.js"

export interface Identity {
  id: string
  name: string
}

export type SavedPosition = Point & { floor_y: number | null }

export function createStore(config: ReturnType<typeof readConfig>) {
  const db = createClient(config.url, config.secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })

  return {
    async authenticate(token: string): Promise<Identity> {
      if (!token) throw new ServerError(401, "Sign in to enter the world.")
      const {
        data: { user },
        error,
      } = await db.auth.getUser(token)
      if (error || !user?.email_confirmed_at || !user.email || user.is_anonymous) {
        throw new ServerError(401, "Please sign in with a verified account.")
      }
      if (config.friends.size && !config.friends.has(user.email.toLowerCase())) {
        throw new ServerError(403, "This account isn't on the friends list.")
      }
      const name = user.user_metadata.name
      return {
        id: user.id,
        name: typeof name === "string" && name.trim() ? name.trim().slice(0, 20) : "Traveler",
      }
    },

    async loadPosition(id: string): Promise<SavedPosition | undefined> {
      const { data, error } = await db.from("travelers").select("x,z,floor_y").eq("user_id", id).maybeSingle()
      if (error) throw error
      return data && canResume(data) ? data : undefined
    },

    async savePositions(rows: (SavedPosition & { user_id: string })[]) {
      if (!rows.length) return
      const { error } = await db.from("travelers").upsert(rows)
      if (error) throw error
    },

    async loadFire(): Promise<boolean> {
      const { data, error } = await db.from("world").select("fire_lit").eq("id", 1).single()
      if (error) throw error
      return data.fire_lit
    },

    async saveFire(lit: boolean) {
      const { error } = await db.from("world").update({ fire_lit: lit }).eq("id", 1)
      if (error) throw error
    },
  }
}

export type Store = ReturnType<typeof createStore>
