import { Room, ServerError, type AuthContext, type Client } from "@colyseus/core"
import { nearFire, PLAYER_LIMIT, SPAWN, spawns } from "../shared/world.js"
import { defaultCharacter, defaultSkin, isCharacter, isSkin, readAppearance } from "../shared/characters.js"
import { idleCloseCode } from "../shared/social.js"
import { voiceFrameMs, voiceGain, type VoiceFrame } from "../shared/voice.js"
import { dayTick, tickMs } from "../shared/time.js"
import { beaconHealth, controlVersion } from "../shared/battle.js"
import { bossSpecs, bossZone, type BossKind } from "../shared/bosses.js"
import { isBoat } from "../shared/driving.js"
import { PlayerSession, post, singleLine } from "./social.js"
import { Simulation } from "./simulation.js"
import { equipRunes } from "./runes.js"
import { Battle } from "./battle.js"
import { Encounters } from "./bosses/index.js"
import { populate } from "./driving.js"
import { populateBoats } from "./watercraft.js"
import { liftAt } from "../shared/surfaces.js"
import { Player, WorldState } from "./state.js"
import { feet } from "./movement.js"
import type { Authenticate, Identity } from "./auth.js"
import type { Store, TravelerSave } from "./store.js"

type Traveler = Client<{ auth: Identity }>

export type BossTimers = Partial<Record<BossKind, number>>

export function worldRoom(
  store: Store,
  authenticate: Authenticate,
  disposeWhenEmpty = false,
  timers: BossTimers = {},
  persistTimers?: (timers: BossTimers) => void,
) {
  return class WorldRoom extends Room<{ state: WorldState; client: Traveler }> {
    state = new WorldState()
    maxClients = PLAYER_LIMIT
    // Preserve the controls budget during continuous speech and short network bursts.
    maxMessagesPerSecond = 45 + Math.ceil(1000 / voiceFrameMs) + 2
    autoDispose = disposeWhenEmpty
    private sessions = new Map<string, PlayerSession>()
    private loading = new Set<string>()
    private encounters: Encounters = new Encounters(this.state, {
      ready: (id) => !this.loading.has(id),
      emit: (event) => this.broadcast("boss", event),
      damage: (kind, id, amount, effects) => {
        if (this.battle.damageFromBoss(kind, id, amount) && effects) this.simulation.impact(id, effects)
      },
      defeated: (kind, id, until) => {
        timers[kind] = until
        persistTimers?.({ ...timers })
        const player = this.state.players.get(id)
        if (player) post(this.state, player.name, "boss", bossSpecs[kind].name)
      },
    })
    private battle = new Battle(
      this.state,
      (id, event) => this.clients.find((c) => c.sessionId === id)?.send("battle", event),
      (session, point, reason) => {
        if (reason === "recall") this.simulation.recall(session)
        else this.simulation.respawn(session)
        // A hit can resolve in the input handler between simulation ticks.
        this.remember(session, { position: { x: point.x, z: point.z, floorY: point.y } })
      },
      this.encounters,
      (session, beacon) => {
        this.remember(session, { beacon })
        // Flush placement and destruction promptly. Batch rapid hits with movement.
        if (!beacon || beacon.health === beaconHealth) void this.save()
      },
      (effect) => this.broadcast("effect", effect),
    )
    private simulation = new Simulation(
      this.state.players,
      (effect) => this.broadcast("effect", effect),
      () => this.clock.elapsedTime,
      this.state,
      this.battle,
    )
    private changed = new Map<string, TravelerSave>()
    private saving = Promise.resolve()
    private changingFire = false

    static async onAuth(token: string, _options: unknown, context: AuthContext) {
      return authenticate(token, context.headers)
    }

    async onCreate() {
      populate(this.state)
      populateBoats(this.state)
      this.state.fireLit = await store.loadFire()
      const started = Date.now()
      this.state.dayTick = dayTick(started)
      this.encounters.start(timers, started)
      this.onMessage("ready", ({ sessionId }) => this.loading.delete(sessionId))
      this.onMessage("input", ({ sessionId }, message: unknown) => {
        const player = this.state.players.get(sessionId)
        if (!player || !message || typeof message !== "object") return
        const data = message as Record<string, unknown>
        if (data.life !== controlVersion(player)) return
        this.loading.delete(sessionId)
        if (data.action === "summon") this.battle.summon(sessionId, data.phase, this.clock.elapsedTime)
        else if (data.action === "recall") this.battle.recall(sessionId, this.clock.elapsedTime)
        else {
          const teleports = player.teleports
          this.simulation.input(sessionId, data)
          // Instant crossings finish between simulation ticks. Keep the
          // arrival even if a visitor signs out before taking a step.
          if (player.teleports !== teleports)
            this.remember(sessionId, { position: { x: player.x, z: player.z, floorY: feet(player) } })
        }
      })
      this.onMessage("sightings", ({ sessionId }) => this.battle.refresh(sessionId))
      this.onMessage("activity", ({ sessionId }) => {
        this.sessions.get(sessionId)?.active(this.clock.elapsedTime)
      })
      this.onMessage("mic", ({ sessionId }, enabled: unknown) => {
        const player = this.state.players.get(sessionId)
        if (player && typeof enabled === "boolean") player.micOn = enabled
      })
      this.onMessageBytes("voice", ({ sessionId }, samples: Uint8Array) => {
        const speaker = this.state.players.get(sessionId)
        if (!speaker?.micOn || !this.sessions.get(sessionId)?.acceptVoice(samples, this.clock.elapsedTime)) return
        const frame: VoiceFrame = { speaker: sessionId, samples }
        for (const client of this.clients) {
          if (client.sessionId === sessionId) continue
          const listener = this.state.players.get(client.sessionId)
          if (listener && voiceGain(speaker, listener) > 0) client.send("voice", frame)
        }
      })
      this.onMessage("chat", (client, input: unknown) => {
        const player = this.state.players.get(client.sessionId)
        if (!player) return
        const text = this.sessions.get(client.sessionId)?.message(input, this.clock.elapsedTime)
        if (text) post(this.state, player.name, "message", text)
        else client.send("chat-rejected")
      })
      this.onMessage("character", ({ sessionId }, value: unknown) => {
        const player = this.state.players.get(sessionId)
        const choice = readAppearance(value)
        if (player && choice && (player.character !== choice.character || player.skin !== choice.skin)) {
          player.character = choice.character
          player.skin = choice.skin
          this.sessions.get(sessionId)?.active(this.clock.elapsedTime)
        }
      })
      this.onMessage("runes", (client, value: unknown) => {
        const { sessionId } = client
        const player = this.state.players.get(sessionId)
        if (!player) return
        if (!equipRunes(player, value)) {
          const wait = Math.ceil(Math.max(player.editMs, player.buffMs) / 1000)
          const text = wait ? `Change runes in ${wait} s.` : "Invalid rune path."
          return client.send("battle", { kind: "message", text })
        }
        this.simulation.input(sessionId, { action: "stop" })
        this.sessions.get(sessionId)?.active(this.clock.elapsedTime)
        const { mini, superRune, extra } = player
        client.send("runes", { mini, superRune, extra })
      })
      this.onMessage("fire", async (client) => {
        const player = this.state.players.get(client.sessionId)
        if (!player || player.car || !nearFire(player) || this.changingFire) return
        this.sessions.get(client.sessionId)?.active(this.clock.elapsedTime)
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
          if (!p.climbing && !p.jump && !p.dive && !p.ridingLift && !p.ride) before.set(session, { x: p.x, z: p.z, lift: p.lift })
        }
        this.battle.step(ms, this.clock.elapsedTime)
        this.simulation.step(ms)
        const now = Date.now()
        this.state.dayTick = dayTick(now)
        this.encounters.step(Math.min(ms, 100), now)
        for (const [session, p] of this.state.players) {
          const presence = this.sessions.get(session)
          // Riding as a passenger and bobbing at anchor are both passive.
          const vehicle = p.car ? this.state.cars.get(p.car) : undefined
          const moving = vehicle
            ? vehicle.driver === session && (!isBoat(vehicle) || !!vehicle.speed || !!vehicle.steer)
            : p.ridingLift || this.simulation.traveling(session)
          presence?.observe(p, this.clock.elapsedTime, moving)
          const last = before.get(session)
          // Only save a foothold. Rejoining mid-climb returns to the last safe floor.
          if (
            !p.climbing &&
            !p.jump &&
            !p.dive &&
            !p.ridingLift &&
            !p.car &&
            !p.ride &&
            (last?.x !== p.x || last.z !== p.z || last.lift !== p.lift)
          )
            this.remember(session, { position: { x: p.x, z: p.z, floorY: feet(p) } })
        }
      }, tickMs)
      this.clock.setInterval(() => {
        for (const client of this.clients) {
          const event = this.sessions.get(client.sessionId)?.check(this.clock.elapsedTime)
          if (event === "kick") client.leave(idleCloseCode, "Idle timeout")
          else if (event) client.send("idle", event === "warn")
        }
      }, 1000)
      this.clock.setInterval(() => this.save(), 10_000)
    }

    async onJoin(client: Traveler, options?: { character?: unknown; skin?: unknown; runes?: unknown }) {
      if (!client.auth) throw new ServerError(401, "Sign in first.")
      const { id } = client.auth
      const name = singleLine(client.auth.name) || "Traveler"
      if ([...this.sessions.values()].some((session) => session.userId === id)) {
        throw new ServerError(409, "Your character is already in the world.")
      }
      const session = new PlayerSession(id, this.clock.elapsedTime)
      this.sessions.set(client.sessionId, session)
      try {
        const { position: point, beacon } = this.changed.get(id) ?? (await store.loadTraveler(id))
        const others = [...this.state.players.values()]
        const start =
          point ?? spawns.find((s) => others.every((p) => Math.hypot(p.x - s.x, p.z - s.z) > 1)) ?? SPAWN
        // Shader compilation can outlast an entire attack rotation. Protect
        // only reconnects inside an arena, until first frame or first input.
        if (bossZone(start)) {
          this.loading.add(client.sessionId)
          this.clock.setTimeout(() => this.loading.delete(client.sessionId), 20_000)
        }
        const character = isCharacter(options?.character) ? options.character : defaultCharacter
        this.state.players.set(
          client.sessionId,
          new Player({
            name,
            character,
            skin: isSkin(character, options?.skin) ? options.skin : defaultSkin,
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
        const player = this.state.players.get(client.sessionId)!
        if (options?.runes) equipRunes(player, options.runes)
        session.observe(player, this.clock.elapsedTime)
        session.save = { position: { x: player.x, z: player.z, floorY: feet(player) }, beacon }
        if (beacon && !this.battle.restore(client.sessionId, beacon)) {
          this.remember(client.sessionId, { beacon: undefined })
        }
        post(this.state, name, "joined")
      } catch (error) {
        this.sessions.delete(client.sessionId)
        console.error("Character load failed", error)
        throw new ServerError(503, "Couldn't load your character.")
      }
    }

    async onLeave(client: Traveler) {
      this.loading.delete(client.sessionId)
      const p = this.state.players.get(client.sessionId)
      const safeExit = this.simulation.remove(client.sessionId)
      this.battle.remove(client.sessionId)
      const session = this.sessions.get(client.sessionId)
      if (safeExit && p) this.remember(client.sessionId, { position: { x: p.x, z: p.z, floorY: feet(p) } })
      this.state.players.delete(client.sessionId)
      if (!this.state.players.size) {
        this.state.chat.clear()
        this.state.chatSequence = 0
      } else if (p) post(this.state, p.name, session?.kicked ? "kicked" : "left")
      await this.save()
      this.sessions.delete(client.sessionId)
    }

    // A beacon can take damage while its owner is climbing or driving. Keep
    // the last safe foothold separate from changes to the private spawn point.
    private remember(sessionId: string, update: Partial<TravelerSave>) {
      const session = this.sessions.get(sessionId)
      if (!session?.save) return
      session.save = { ...session.save, ...update }
      this.changed.set(session.userId, session.save)
    }

    // Serialize writes so an older autosave can't overwrite a later disconnect.
    private save() {
      this.saving = this.saving
        .then(async () => {
          const batch = [...this.changed]
          if (!batch.length) return
          await store.saveTravelers(batch.map(([userId, save]) => ({ userId, ...save })))
          for (const [id, save] of batch) {
            if (this.changed.get(id) === save) this.changed.delete(id)
          }
        })
        .catch((error) => console.error("Traveler save failed, retrying on next save", error))
      return this.saving
    }

    onDispose() {
      return this.save()
    }
  }
}
