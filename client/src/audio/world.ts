import type { WorldState } from "../../../server/state.js"
import { attractions } from "../../../shared/bgc/interiors.js"
import { CAMP_HEIGHT, MILL } from "../../../shared/geography.js"
import { mallX, mallZ } from "../../../shared/moa/site.js"
import { pitch, roofY } from "../../../shared/moa/sky.js"
import { carabaos } from "../../../shared/province/herds.js"
import { areaBeds, type Area, type Cue } from "./catalog.js"
import { perspective, type Mixer } from "./mixer.js"

const camp = { x: 0, y: CAMP_HEIGHT, z: 0 }
const fountain = attractions.find(a => a.key === "fountain")!
const parade = attractions.find(a => a.key === "parade")!

function world(state: WorldState) {
  return {
    fire: state.fireLit, chat: state.chatSequence, show: state.paradeTime > 0,
    u: state.footballU, v: state.footballV, height: state.footballLift,
  }
}

export class WorldSounds {
  private last?: ReturnType<typeof world>
  private readonly modes = new Map<string, number>()
  private nextSpot = 0
  private lastKick = 0

  constructor(private readonly mixer: Mixer) {}

  update(state: WorldState, area: Area, night: boolean, now: number, quiet: boolean) {
    const { play, ear } = this.mixer
    const prev = this.last
    const s = this.last = world(state)
    const fire = s.fire ? perspective(ear, camp, 20).gain : 0
    const jets = perspective(ear, fountain, 30).gain
    this.mixer.layer("fire", fire > 0.03 ? "loop.fire" : undefined, fire * 0.66)
    this.mixer.layer("stream", jets > 0.03 ? "loop.stream" : undefined, jets * 0.65)
    if (prev) {
      if (prev.fire !== s.fire) play(s.fire ? "world.light" : "world.extinguish", 0.7, camp, 27)
      if (s.show && !prev.show) play("exhibit.parade", 0.6, parade, 68)
      if (prev.chat !== s.chat && state.chat.get(String(s.chat))?.kind === "message") play("ui.chat", 0.3)
      if (s.u !== prev.u || s.v !== prev.v) {
        const at = { x: mallX + s.u, z: mallZ + s.v, y: roofY }
        if (Math.abs(s.v) > pitch.halfLength + 0.1) play("world.goal", 0.83, at, 115)
        else if (s.height > prev.height && prev.height < 0.25 && now > this.lastKick + 350) {
          play("world.kick", 0.6, at, 38)
          this.lastKick = now
        }
      }
    } else this.nextSpot = now + 12000
    for (const [key, mode] of state.installations) {
      if (prev && (this.modes.get(key) ?? 0) !== mode) {
        const item = attractions.find(a => a.key === key)
        if (item && item.key !== "lift") play(`exhibit.${item.key}`, 0.59, item, 30)
      }
      this.modes.set(key, mode)
    }
    if (now < this.nextSpot || quiet || !this.mixer.ready) return
    this.nextSpot = now + 17000 + Math.random() * 26000
    const bed = areaBeds[area]
    let cue: Cue | undefined
    if (area.startsWith("province.")) {
      const herd = carabaos.find(p => Math.hypot(p.x - ear.x, p.z - ear.z) < 32)
      if (herd) return play("spot.carabao", 0.49, herd, 46)
      if (Math.hypot(ear.x - MILL.x, ear.z - MILL.z) < 44) return play("spot.mill", 0.45, MILL, 60)
    }
    if (bed === "rail") cue = "spot.train"
    else if (bed === "summit") cue = "spot.ice"
    else if (bed === "city" || bed === "street" || bed === "road") cue = "spot.horn"
    else if (!night && (bed === "harbor" || bed === "surf" || bed === "sea")) cue = "spot.gull"
    else if (!night && (bed === "grove" || bed === "pine" || bed === "meadow" || bed === "park")) cue = "spot.bird"
    else if (bed === "paddy" && state.dayTick >= 5500 && state.dayTick < 8500) cue = "spot.rooster"
    if (cue) {
      const angle = Math.random() * Math.PI * 2
      play(cue, 0.35, { x: ear.x + 10 * Math.sin(angle), z: ear.z + 10 * Math.cos(angle) }, 46)
    }
  }
}
