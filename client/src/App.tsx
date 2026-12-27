import { lazy, Suspense, useEffect, useState, type FormEvent } from "react"
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js"
import type { Room } from "@colyseus/sdk"
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Play, UserRound, UsersRound } from "lucide-react"
import { PLAYER_LIMIT, WORLD_NAME, type PublicConfig } from "../../shared/world.js"
import type { WorldState } from "../../server/state.js"
import { preferredCharacter } from "./character-preference.js"

const Game = lazy(() => import("./Game.js"))
export type WorldConnection = Room<unknown, WorldState>

export function App() {
  const [auth, setAuth] = useState<SupabaseClient>()
  const [session, setSession] = useState<Session | null>(null)
  const [online, setOnline] = useState<number | null>()
  const [register, setRegister] = useState(false)
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [room, setRoom] = useState<WorldConnection>()

  useEffect(() => {
    let disposed = false
    let unsubscribe: (() => void) | undefined
    let client: SupabaseClient | undefined
    async function refresh() {
      try {
        const response = await fetch("/api/world")
        if (!response.ok) throw new Error("Offline")
        const config: PublicConfig = await response.json()
        if (disposed) return
        if (!client) {
          client = createClient(config.url, config.publishableKey)
          const { data } = client.auth.onAuthStateChange((_, next) => setSession(next))
          unsubscribe = () => data.subscription.unsubscribe()
          setAuth(client)
        }
        setOnline(config.online)
      } catch {
        if (!disposed) setOnline(null)
      }
    }
    void refresh()
    const interval = window.setInterval(refresh, 15_000)
    return () => {
      disposed = true
      unsubscribe?.()
      clearInterval(interval)
    }
  }, [])

  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!auth || busy) return
    setMessage("")
    setBusy(true)
    try {
      let current = session
      if (!current) {
        const data = new FormData(event.currentTarget)
        const email = String(data.get("email")).trim()
        const password = String(data.get("password"))
        const result = register
          ? await auth.auth.signUp({ email, password, options: { data: { name: String(data.get("name")).trim() } } })
          : await auth.auth.signInWithPassword({ email, password })
        if (result.error) throw result.error
        current = result.data.session
        if (!current) {
          setRegister(false)
          setMessage("Check your inbox to confirm your account, then sign in.")
          return
        }
      }
      const { Client, CloseCode } = await import("@colyseus/sdk")
      const client = new Client(import.meta.env.DEV ? "http://127.0.0.1:2567" : location.origin)
      client.auth.token = current.access_token
      const connection = await client.join<WorldState>("world", { character: preferredCharacter(current.user.id) })
      connection.reconnection.enabled = false
      connection.onLeave(code => {
        setRoom(undefined)
        if (code !== CloseCode.CONSENTED && code !== 1000) setMessage("Connection lost. Enter again to resume.")
      })
      setRoom(connection)
    } catch (error) {
      const text = error instanceof Error ? error.message : "Couldn't enter the world. Try again."
      setMessage(text.includes("no rooms found") ? "The world is full. Try again later." : text)
    } finally {
      setBusy(false)
    }
  }

  function switchTab(signUp: boolean) {
    setRegister(signUp)
    setMessage("")
    setVisible(false)
  }

  return (
    <main className="screen">
      {room ? (
        <Suspense fallback={<p className="loading">Entering {WORLD_NAME}…</p>}>
          <Game room={room} account={session?.user.id} />
        </Suspense>
      ) : (
        <>
          <section className="entrance" aria-label="Account">
            <h1 className="wordmark">
              <img src="/quinch-theft-auto-67.webp" width="960" height="692" alt="Quinch Theft Auto 67" />
            </h1>
            {!session && (
              <nav aria-label="Account options">
                <button aria-pressed={!register} onClick={() => switchTab(false)} disabled={busy}>Sign in</button>
                <button aria-pressed={register} onClick={() => switchTab(true)} disabled={busy}>Create account</button>
              </nav>
            )}
            <form onSubmit={enter}>
              {session ? (
                <p className="welcome">Signed in as <strong>{session.user.email}</strong></p>
              ) : (
                <>
                  {register && (
                    <label>Traveler name
                      <span className="field">
                        <UserRound />
                        <input name="name" autoComplete="nickname" placeholder="Your name in the world" maxLength={20} required pattern=".*\S.*" />
                      </span>
                    </label>
                  )}
                  <label>Email address
                    <span className="field">
                      <Mail />
                      <input name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
                    </span>
                  </label>
                  <label>Password
                    <span className="field">
                      <LockKeyhole />
                      <input name="password" type={visible ? "text" : "password"} autoComplete={register ? "new-password" : "current-password"}
                        placeholder={register ? "At least 8 characters" : "Enter your password"} minLength={register ? 8 : undefined} required />
                      <button type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>
                        {visible ? <EyeOff /> : <Eye />}
                      </button>
                    </span>
                  </label>
                </>
              )}
              {message && <p className="message" role="status">{message}</p>}
              <button className="primary" disabled={busy || !auth || online == null}>
                {busy ? "Connecting…" : !session && register ? (
                  <>Create account <ArrowRight /></>
                ) : (
                  <><Play fill="currentColor" /> Play</>
                )}
              </button>
              {session && <button className="sign-out" type="button" onClick={async () => {
                await auth?.auth.signOut({ scope: "local" })
                switchTab(false)
              }}>Sign out</button>}
            </form>
          </section>
          <footer>
            <div className="status">
              <i className={online != null ? "live" : ""} />
              {online === undefined ? "Connecting to world…" : online === null ? "World offline · retrying…" : "World online"}
              {online != null && <span><UsersRound />{online} / {PLAYER_LIMIT} players</span>}
            </div>
            <small>v0.1.0</small>
          </footer>
        </>
      )}
    </main>
  )
}
