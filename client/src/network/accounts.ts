import type { PublicConfig } from "../../../shared/world.js"

export type Session = { user: { id: string; email?: string }; access_token?: string }
export interface Accounts {
  enter(email: string, password: string, name?: string): Promise<Session | null>
  signOut(): Promise<void>
  dispose(): void
}

export async function connectAccounts(config: PublicConfig, changed: (session: Session | null) => void): Promise<Accounts> {
  if ("auth" in config) {
    const { createAuthClient } = await import("better-auth/client")
    const client = createAuthClient()
    const { data, error } = await client.getSession()
    if (error) throw new Error(error.message || "Couldn't check your session.")
    changed(data ? { user: data.user } : null)
    return {
      async enter(email, password, name) {
        const result = name === undefined
          ? await client.signIn.email({ email, password })
          : await client.signUp.email({ name, email, password })
        if (result.error) throw new Error(result.error.message || "Couldn't sign in.")
        const session = { user: result.data.user }
        changed(session)
        return session
      },
      async signOut() {
        const result = await client.signOut()
        if (result.error) throw new Error("Couldn't sign out. Please try again.")
        changed(null)
      },
      dispose() {},
    }
  }

  // Existing local Supabase accounts keep their original UUIDs and saved positions.
  const { createClient } = await import("@supabase/supabase-js")
  const { auth } = createClient(config.url, config.publishableKey)
  const { data } = auth.onAuthStateChange((_, session) => changed(session))
  return {
    async enter(email, password, name) {
      const result = name === undefined
        ? await auth.signInWithPassword({ email, password })
        : await auth.signUp({ email, password, options: { data: { name } } })
      if (result.error) throw result.error
      return result.data.session
    },
    async signOut() {
      const { error } = await auth.signOut({ scope: "local" })
      if (error) throw error
    },
    dispose: () => data.subscription.unsubscribe(),
  }
}
