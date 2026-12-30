import { useEffect, useState, type FormEvent } from "react"
import { connectAccounts, type Accounts, type Session } from "./network/accounts.js"
import type { WorldConnection } from "./network/room.js"
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Play, UserRound, UsersRound } from "lucide-react"
import { PLAYER_LIMIT } from "../../shared/world-info.js"
import type { PublicConfig } from "../../shared/world.js"
import { idleCloseCode } from "../../shared/social.js"
import type { WorldState } from "../../server/state.js"
import type { PlayerPreferences } from "../../shared/preferences.js"
import { joinPreferences, preferenceWriter, receivePreferences } from "./preferences/profile.js"
import { rememberRunes } from "./preferences/rune-preference.js"
import { WorldLoading, type LoadingStage } from "./ui/WorldLoading.js"

type GameSession = {
  room: WorldConnection
  Game: typeof import("./ui/Game.js").default
  account: string
  preferences: PlayerPreferences
  savePreferences: ReturnType<typeof preferenceWriter>
}

export function App() {
  const [auth, setAuth] = useState<Accounts>()
  const [session, setSession] = useState<Session | null>(null)
  const [online, setOnline] = useState<number | null>()
  const [register, setRegister] = useState(false)
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [game, setGame] = useState<GameSession>()
  const [stage, setStage] = useState<LoadingStage>()

  useEffect(() => {
    let disposed = false
    let client: Accounts | undefined
    let refreshing = false
    async function refresh() {
      if (refreshing) return
      refreshing = true
      try {
        const response = await fetch("/api/world")
        if (!response.ok) throw new Error("Offline")
        const config: PublicConfig = await response.json()
        if (disposed) return
        if (!client) {
          client = await connectAccounts(config, (next) => { if (!disposed) setSession(next) })
          if (disposed) return client.dispose()
          setAuth(client)
        }
        setOnline(config.online)
      } catch {
        if (!disposed) setOnline(null)
      } finally {
        refreshing = false
      }
    }
    void refresh()
    const interval = window.setInterval(refresh, 15_000)
    return () => {
      disposed = true
      client?.dispose()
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
        current = await auth.enter(email, password, register ? String(data.get("name")).trim() : undefined)
        if (!current) {
          setRegister(false)
          setMessage("Check your inbox to confirm your account, then sign in.")
          return
        }
      }
      setStage("game")
      const [{ Client, CloseCode }, { default: Game }] = await Promise.all([
        import("@colyseus/sdk"),
        import("./ui/Game.js"),
      ])
      setStage("room")
      // Better Auth uses an HttpOnly cookie. Legacy bearer tokens are sent only on matchmaking.
      const client = new Client(import.meta.env.DEV ? "http://127.0.0.1:2567" : location.origin, {
        headers: current.access_token ? { Authorization: `Bearer ${current.access_token}` } : {},
      })
      const account = current.user.id
      const connection = await client.join<WorldState>("world", joinPreferences(account))
      connection.reconnection.enabled = false
      const preferences = await receivePreferences(connection)
      connection.onMessage("runes", (selection) => rememberRunes(account, selection))
      connection.onLeave(code => {
        setGame(undefined)
        setStage(undefined)
        if (code === idleCloseCode) setMessage("Disconnected for inactivity. Enter again to resume.")
        else if (code !== CloseCode.CONSENTED && code !== 1000) setMessage("Connection lost. Enter again to resume.")
      })
      setGame({ room: connection, Game, account, preferences, savePreferences: preferenceWriter(connection) })
    } catch (error) {
      setStage(undefined)
      if (error && typeof error === "object" && "code" in error && error.code === 401) setSession(null)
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
      {game && (
        <game.Game
          room={game.room}
          account={game.account}
          preferences={game.preferences}
          savePreferences={game.savePreferences}
          loading={!!stage}
          onStage={setStage}
          onError={setMessage}
        />
      )}
      {(!game || stage) && (
        <section
          className={stage ? "entrance world-loading" : "entrance"}
          aria-label={stage ? "World loading" : "Account"}
        >
          <h1 className="wordmark">
            <img src="/assets/ui/quinch-theft-auto-67.webp" width="960" height="692" alt="Quinch Theft Auto 67" />
          </h1>
          {stage ? <WorldLoading stage={stage} /> : <>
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
              {session && <button className="sign-out" type="button" disabled={busy} onClick={async () => {
                setBusy(true)
                try {
                  await auth?.signOut()
                  switchTab(false)
                } catch {
                  setMessage("Couldn't sign out. Please try again.")
                } finally {
                  setBusy(false)
                }
              }}>Sign out</button>}
            </form>
          </>}
        </section>
      )}
      {!game && !stage && (
        <footer>
          <div className="status">
            <i className={online != null ? "live" : ""} />
            {online === undefined ? "Connecting to world…" : online === null ? "World offline · retrying…" : "World online"}
            {online != null && <span><UsersRound />{online} / {PLAYER_LIMIT} players</span>}
          </div>
          <small>v0.1.0</small>
        </footer>
      )}
    </main>
  )
}
