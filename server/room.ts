import { Room, ServerError, type AuthContext, type Client } from "@colyseus/core"
import { nearFire, PLAYER_LIMIT, SPAWN, spawns } from "../shared/world.js"
import { defaultCharacter, isCharacter } from "../shared/characters.js"
import { Simulation } from "./simulation.js"
import { populate } from "./driving.js"
import { liftAt } from "../shared/surfaces.js"
import { Player, WorldState } from "./state.js"
import { feet } from "./movement.js"
import type { Authenticate, Identity } from "./auth.js"
import type { SavedPosition, Store } from "./store.js"

type Traveler = Client<{ auth: Identity }>

export function worldRoom(store: Store, authenticate: Authenticate, disposeWhenEmpty = false) {
  return class WorldRoom extends Room<{ state: WorldState; client: Traveler }> {
    state = new WorldState()
    maxClients = PLAYER_LIMIT
    maxMessagesPerSecond = 45
    autoDispose = disposeWhenEmpty
    private sessions = new Map<string, string>()
    private simulation = new Simulation(
      this.state.players,
      (effect) => this.broadcast("effect", effect),
      () => this.clock.elapsedTime,
      this.state,
    )
    private changed = new Map<string, SavedPosition>()
    private saving = Promise.resolve()
    private changingFire = false

    static async onAuth(token: string, _options: unknown, context: AuthContext) {
      return authenticate(token, context.headers)
    }

    async onCreate() {
      populate(this.state)
      this.state.fireLit = await store.loadFire()
      this.onMessage("input", ({ sessionId }, message: unknown) => this.simulation.input(sessionId, message))
      this.onMessage("character", ({ sessionId }, character: unknown) => {
        const player = this.state.players.get(sessionId)
        if (player && isCharacter(character)) player.character = character
      })
      this.onMessage("fire", async (client) => {
        const player = this.state.players.get(client.sessionId)
        if (!player || !nearFire(player) || this.changingFire) return
        this.changingFire = true
        try {
          const lit = !this.state.fireLit
          await store.saveFire(lit)
          this.state.fireLit = lit
        } catch (error) {
          console.error("Campfire save failed", error)
          client.send("notice", "Couldn't save the campfire. Try again.")
        } finally {
          this.changingFire = false
        }
      })
      this.setSimulationInterval((ms) => {
        const before = new Map<string, Pick<Player, "x" | "z" | "lift">>()
        for (const [session, p] of this.state.players) {
          if (!p.climbing && !p.jump && !p.ridingLift) before.set(session, { x: p.x, z: p.z, lift: p.lift })
        }
        this.simulation.step(ms)
        for (const [session, p] of this.state.players) {
          const id = this.sessions.get(session)
          const last = before.get(session)
          // Only save a foothold. Rejoining mid-climb returns to the last safe floor.
          if (
            id &&
            !p.climbing &&
            !p.jump &&
            !p.ridingLift &&
            !p.car &&
            (last?.x !== p.x || last.z !== p.z || last.lift !== p.lift)
          )
            this.changed.set(id, { x: p.x, z: p.z, floorY: feet(p) })
        }
      }, 50)
      this.clock.setInterval(() => this.save(), 10_000)
    }

    async onJoin(client: Traveler, options?: { character?: unknown }) {
      if (!client.auth) throw new ServerError(401, "Sign in first.")
      const { id, name } = client.auth
      if ([...this.sessions.values()].includes(id)) {
        throw new ServerError(409, "Your character is already in the world.")
      }
      this.sessions.set(client.sessionId, id)
      try {
        const point = this.changed.get(id) ?? (await store.loadPosition(id))
        const others = [...this.state.players.values()]
        const start =
          point ?? spawns.find((s) => others.every((p) => Math.hypot(p.x - s.x, p.z - s.z) > 1)) ?? SPAWN
        this.state.players.set(
          client.sessionId,
          new Player({
            name,
            character: isCharacter(options?.character) ? options.character : defaultCharacter,
            x: start.x,
            z: start.z,
            stance: "stand",
            sprint: false,
            jump: 0,
            lift: liftAt(start.x, start.z, point?.floorY ?? undefined),
            climbing: false,
            weapon: 0,
            aiming: false,
            yaw: 0,
            pitch: 0,
          }),
        )
      } catch (error) {
        this.sessions.delete(client.sessionId)
        console.error("Character load failed", error)
        throw new ServerError(503, "Couldn't load your character.")
      }
    }

    async onLeave(client: Traveler) {
      const p = this.state.players.get(client.sessionId)
      const driving = p?.car
      this.simulation.remove(client.sessionId)
      const id = this.sessions.get(client.sessionId)
      if (id && driving && p) this.changed.set(id, { x: p.x, z: p.z, floorY: feet(p) })
      this.state.players.delete(client.sessionId)
      await this.save()
      this.sessions.delete(client.sessionId)
    }

    // Serialize writes so an older autosave can't overwrite a later disconnect.
    private save() {
      this.saving = this.saving
        .then(async () => {
          const batch = [...this.changed]
          if (!batch.length) return
          await store.savePositions(batch.map(([userId, point]) => ({ userId, ...point })))
          for (const [id, point] of batch) {
            if (this.changed.get(id) === point) this.changed.delete(id)
          }
        })
        .catch((error) => console.error("Position save failed, retrying on next save", error))
      return this.saving
    }

    onDispose() {
      return this.save()
    }
  }
}
