import type { Player } from "../../../server/state.js"
import type { Effect } from "../../../shared/actions.js"
import { afloat } from "../../../shared/baguio/water.js"
import type { BattleEvent } from "../../../shared/battle.js"
import type { BossEffect } from "../../../shared/bosses.js"
import type { WorldConnection } from "../network/room.js"
import type { Address } from "../ui/map/address.js"
import { voiceStatus } from "../voice/activity.js"
import { areaAt, nightAt } from "./areas.js"
import { areaBeds, bedGains, type Area, type Cue } from "./catalog.js"
import { playAction } from "./combat.js"
import { contact, type Contact } from "./contacts.js"
import { EncounterSounds } from "./encounter.js"
import { FishingSounds } from "./fishing.js"
import { Mixer } from "./mixer.js"
import type { Mix } from "./settings.js"
import { PlayerSounds } from "./status.js"
import { surfaceAt } from "./surfaces.js"
import { TransportSounds } from "./transport.js"
import { WorldSounds } from "./world.js"

const weapons: readonly Cue[] = ["punch.jab", "bow.draw", "sword.cut", "gun.bullet", "wand.draw", "sword.cleave", "bomb.draw"]

// Hold the last stable neighborhood across short boundary crossings.
export class District {
  area?: Area
  private candidate?: Area
  private since = 0

  visit(area: Area, now: number, driving: boolean) {
    if (!this.area) this.area = area
    if (this.candidate !== area) {
      this.candidate = area
      this.since = now
    }
    if (now - this.since >= (driving ? 3600 : 1850)) this.area = area
    return this.area
  }
}

export function gameAudio(room: WorldConnection, mixer: Mixer) {
  const { play, ear } = mixer
  const district = new District()
  const status = new PlayerSounds(play)
  const encounter = new EncounterSounds(play)
  const fishing = new FishingSounds(mixer)
  const transport = new TransportSounds(mixer)
  const world = new WorldSounds(mixer)
  const id = room.sessionId
  const subscriptions = [
    room.onMessage("effect", (event: Effect) => playAction(play, event, key => room.state.players.get(key))),
    room.onMessage("boss", (event: BossEffect) => encounter.effect(event, performance.now())),
    room.onMessage("battle", (event: BattleEvent) => status.battle(event, performance.now())),
    room.onMessage("notice", () => play("ui.warning", 0.44)),
  ]
  let warmWeapon = -1
  let warmArea: Area | undefined
  let entered = false
  let target: Area = "camp.home"
  let nextSurvey = 0
  let lastScore = ""
  let combatUntil = 0

  return {
    play,
    configure(mix: Mix) {
      mixer.configure(mix)
      warmWeapon = -1
      warmArea = undefined
    },
    contact(local: boolean, p: Player, floor: number, water: number, event: Contact) {
      contact(mixer, target, local, p, floor, water, event)
    },
    update(me: Player, address: Address, floor: number, heading: number) {
      const now = performance.now()
      const state = room.state
      ear.x = me.x
      ear.y = afloat(me.x, me.z, floor + me.jump, me.dive)
      ear.z = me.z
      ear.heading = heading
      if (now >= nextSurvey) {
        target = areaAt(me.x, me.z, floor, me.dive, address)
        nextSurvey = now + 200
      }
      const area = district.visit(target, now, !!me.car)
      const night = nightAt(state.dayTick)
      const phase = night ? "night" : "day"
      let speaking = false
      for (const p of state.players.values()) {
        if (voiceStatus(p, now) === "speaking") {
          speaking = true
          break
        }
      }
      const underwater = me.dive > 0.38
      mixer.environment(speaking, underwater)
      status.update(me, floor, now)
      fishing.update(me, now)
      transport.update(me, state, now)
      const boss = encounter.update(state, id, me, now)
      if (boss) {
        status.duelUntil = 0
        combatUntil = now + 700
      }
      const duel = !boss && status.duelUntil > now
      const battle = !!boss || duel
      world.update(state, area, night, now, battle || speaking || underwater)
      if (!mixer.ready) return
      if (!entered) {
        play("ui.enter", 0.42)
        mixer.warm("move.jump")
        entered = true
      }
      if (warmArea !== area) {
        warmArea = area
        mixer.warm(surfaceAt(me.x, me.z, floor, area))
        if (area === "palawan.resort" || area === "baguio.landing" || area === "pantalan.harbor") mixer.warm("boat.ferry")
        if (areaBeds[area] === "lake" || area === "palawan.sea" || area === "palawan.dive") mixer.warm("water.enter")
      }
      if (warmWeapon !== me.weapon) {
        warmWeapon = me.weapon
        mixer.warm(weapons[me.weapon] ?? "punch.jab")
      }
      mixer.layer("water", underwater ? "loop.submerged" : undefined, 0.93, 1, 0.55)
      const bed = `bed.${areaBeds[area]}.${phase}`
      const level = underwater ? 0.21 : battle ? 0.58 : 0.86
      mixer.layer("land", bed, level * (bedGains[bed] ?? 1), 1, 1.7)
      // A jump can put the player outside the fighting floor for one patch.
      if (!boss && now < combatUntil) return
      const score = boss ?? `score.${duel ? "battle.duel" : area}.${phase}`
      const outdoors = /^(camp|province|palawan|smokey)\./.test(area)
      const rest = battle ? 0 : (outdoors ? 17 : 8) + (night ? 5 : 0)
      const fade = battle ? 0.75 : lastScore.startsWith("boss.") ? 1.35 : 2.2
      mixer.layer("music", score, battle ? 1.04 : night ? 0.85 : 0.94, 1, fade, rest)
      lastScore = score
    },
    dispose() {
      for (const remove of subscriptions) remove()
      mixer.dispose()
    },
  }
}

export type GameAudio = ReturnType<typeof gameAudio>

export async function connectSound(room: WorldConnection, mix: Mix, signal: AbortSignal) {
  if (typeof AudioContext === "undefined") return null
  let ctx: AudioContext | undefined
  try {
    // In development, avoid asking Vite for every single URL module.
    const resolve = import.meta.env.DEV
      ? (id: string) => `/src/audio/media/${id}.mp3`
      : (await import("./media.js")).mediaURL
    if (signal.aborted) return null
    ctx = new AudioContext({ latencyHint: "interactive" })
    return gameAudio(room, new Mixer(ctx, mix, resolve))
  } catch {
    void ctx?.close().catch(() => {})
    return null
  }
}
