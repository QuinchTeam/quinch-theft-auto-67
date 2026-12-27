import { ServerError } from "@colyseus/core"
import { createClient } from "@supabase/supabase-js"

export interface Identity {
  id: string
  name: string
}

export type Authenticate = (token: string, headers: Headers) => Promise<Identity>

export function createAuthenticator(url: string, publishableKey: string, friends: Set<string>): Authenticate {
  const { auth } = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })

  return async (token) => {
    if (!token) throw new ServerError(401, "Sign in to enter the world.")
    const { data: { user }, error } = await auth.getUser(token)
    if (error || !user?.email_confirmed_at || !user.email || user.is_anonymous) {
      throw new ServerError(401, "Please sign in with a verified account.")
    }
    if (friends.size && !friends.has(user.email.toLowerCase())) {
      throw new ServerError(403, "This account isn't on the friends list.")
    }
    const name = user.user_metadata.name
    return {
      id: user.id,
      name: typeof name === "string" && name.trim() ? name.trim().slice(0, 20) : "Traveler",
    }
  }
}
