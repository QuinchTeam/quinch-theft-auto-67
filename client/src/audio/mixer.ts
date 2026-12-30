import { samples, type Cue } from "./catalog.js"
import { SoundBuffers } from "./buffers.js"
import { biteRate, biteSamples } from "./fishing.js"
import type { Rarity } from "../../../shared/fish.js"
import type { Bus, Mix } from "./settings.js"

type Sound = { source: AudioBufferSourceNode; gain: GainNode; panner?: StereoPannerNode }
type Shot = Sound & { priority: number; cue: Cue }
type Layer = {
  id: string
  level: number
  rate: number
  pan: number
  pending?: boolean
  buffer?: AudioBuffer
  playing?: Sound
  next?: number
}
export type Position = { x: number; z: number; y?: number }
export type Listener = Position & { heading: number; y: number }
export type Play = (cue: Cue, level?: number, at?: Position, range?: number, speed?: number) => void

export function perspective(ear: Listener, at?: Position, range = 40) {
  if (!at) return { gain: 1, pan: 0 }
  const dx = at.x - ear.x
  const dz = at.z - ear.z
  const d = Math.hypot(dx, dz, (at.y ?? ear.y) - ear.y)
  const side = dx * Math.cos(ear.heading) - dz * Math.sin(ear.heading)
  return {
    gain: d <= 2 ? 1 : Math.max(0, 1 - (d - 2) / (range - 2)) ** 2,
    pan: 0.85 * side / Math.max(3, d),
  }
}

export function nextTake(count: number, previous?: number, random = Math.random()) {
  if (count < 2) return 0
  if (previous === undefined) return Math.floor(random * count)
  return (previous + 1 + Math.floor(random * (count - 1))) % count
}

function priority(cue: Cue) {
  if (cue === "hazard.lock" || cue.startsWith("status.") || cue.endsWith(".wake")) return 3
  if (cue.startsWith("step.") || cue.startsWith("spot.") || cue === "chick.flap") return 0
  return cue.startsWith("ui.") || cue.startsWith("move.") ? 1 : 2
}

export class Mixer {
  readonly ear: Listener = { x: 0, y: 0, z: 0, heading: 0 }
  private readonly buffers: SoundBuffers
  private readonly buses: Record<Bus, GainNode>
  private readonly master: GainNode
  private readonly musicDuck: GainNode
  private readonly filter: BiquadFilterNode
  private readonly layers = new Map<string, Layer>()
  private readonly active = new Set<Shot>()
  private readonly biteBuffers = new Map<Rarity, AudioBuffer>()
  private biteSource?: AudioBufferSourceNode
  private readonly takes = new Map<Cue, number>()
  private readonly recent = new Map<string, number>()
  private readonly lifetime = new AbortController()
  private speaking = false
  private submerged = false
  private duckUntil = 0
  private ducked = false
  private generation = 0

  constructor(
    private readonly ctx: AudioContext,
    private mix: Mix,
    url: (id: string) => string | undefined,
  ) {
    this.buffers = new SoundBuffers(ctx, url)
    this.master = ctx.createGain()
    this.musicDuck = ctx.createGain()
    this.filter = ctx.createBiquadFilter()
    this.filter.type = "lowpass"
    this.filter.frequency.value = 20000
    this.filter.Q.value = -3
    const limit = ctx.createDynamicsCompressor()
    limit.threshold.value = -8
    limit.knee.value = 5
    limit.ratio.value = 14
    limit.attack.value = 0.003
    limit.release.value = 0.18
    this.buses = { music: ctx.createGain(), effects: ctx.createGain(), ambience: ctx.createGain() }
    this.buses.music.connect(this.musicDuck).connect(this.filter)
    this.buses.effects.connect(this.filter)
    this.buses.ambience.connect(this.filter)
    this.filter.connect(this.master).connect(limit).connect(ctx.destination)
    this.master.gain.value = 0
    const { signal } = this.lifetime
    const unlock = () => {
      if (!this.mix.muted && !document.hidden && ctx.state === "suspended") void ctx.resume().catch(() => {})
    }
    for (const type of ["pointerdown", "touchend", "keydown"]) {
      window.addEventListener(type, unlock, { signal, capture: true })
    }
    document.addEventListener("visibilitychange", () => this.configure(this.mix), { signal })
    window.addEventListener("pagehide", () => this.silence(), { signal })
    window.addEventListener("pageshow", () => this.configure(this.mix), { signal })
    this.configure(mix)
  }

  private silence() {
    this.generation++
    this.recent.clear()
    this.duckUntil = 0
    this.master.gain.cancelScheduledValues(this.ctx.currentTime)
    this.master.gain.value = 0
    for (const shot of this.active) shot.source.stop()
    this.biteSource?.stop()
    if (this.ctx.state === "running") {
      // Mute and unmute can both arrive before the audio thread suspends.
      void this.ctx.suspend().then(() => {
        if (!this.lifetime.signal.aborted && !this.mix.muted && !document.hidden) this.configure(this.mix)
      }).catch(() => {})
    }
  }

  configure(mix: Mix) {
    this.mix = mix
    if (document.hidden || mix.muted) return this.silence()
    const t = this.ctx.currentTime
    this.master.gain.setTargetAtTime(0.82, t, 0.03)
    for (const bus of ["music", "ambience", "effects"] as const) {
      const ceiling = { music: 0.54, ambience: 0.65, effects: 0.88 }[bus]
      this.buses[bus].gain.setTargetAtTime(ceiling * (mix[bus] / 100) ** 1.35, t, 0.025)
    }
    if (this.ctx.state === "suspended") void this.ctx.resume().catch(() => {})
  }

  get ready() {
    return !this.lifetime.signal.aborted && !this.mix.muted && !document.hidden && this.ctx.state === "running"
  }

  environment(speaking: boolean, submerged: boolean) {
    const t = this.ctx.currentTime
    const ducked = t < this.duckUntil
    if (speaking !== this.speaking || ducked !== this.ducked) {
      this.speaking = speaking
      this.ducked = ducked
      this.musicDuck.gain.setTargetAtTime(speaking ? 0.38 : ducked ? 0.62 : 1, t, speaking || ducked ? 0.045 : 0.42)
    }
    if (submerged !== this.submerged) {
      this.submerged = submerged
      this.filter.frequency.setTargetAtTime(submerged ? 850 : 20000, t, 0.085)
    }
  }

  warm(...cues: Cue[]) {
    if (!this.ready || !this.mix.effects) return
    for (const cue of cues) void this.buffers.load("fx." + samples[cue][0])
  }

  bite(rarity: Rarity) {
    if (!this.ready || !this.mix.effects) return
    let buffer = this.biteBuffers.get(rarity)
    if (!buffer) {
      const samples = biteSamples(rarity)
      buffer = this.ctx.createBuffer(1, samples.length, biteRate)
      buffer.copyToChannel(samples, 0)
      this.biteBuffers.set(rarity, buffer)
    }
    this.biteSource?.stop()
    const source = this.ctx.createBufferSource()
    this.biteSource = source
    source.buffer = buffer
    source.connect(this.buses.effects)
    source.onended = () => {
      source.disconnect()
      if (this.biteSource === source) this.biteSource = undefined
    }
    this.duckUntil = this.ctx.currentTime + 0.52
    source.start()
  }

  play: Play = (cue, level = 1, at, range, speed = 1) => {
    const bus = cue.startsWith("spot.") ? "ambience" : "effects"
    if (!this.ready || !this.mix[bus]) return
    const { gain, pan } = perspective(this.ear, at, range)
    if (gain * level < 0.018) return
    const [bank, offset, slot, count] = samples[cue]
    const now = this.ctx.currentTime
    const tag = cue + (at ? ".world" : ".local")
    if (now - (this.recent.get(tag) ?? -1) < (cue.startsWith("spot.") ? 0.8 : 0.055)) return
    this.recent.set(tag, now)
    const rank = priority(cue)
    const generation = this.generation
    const expires = performance.now() + (rank === 3 ? 450 : 200)
    const start = (buffer?: AudioBuffer) => {
      if (!buffer || generation !== this.generation || !this.ready || !this.mix[bus] || performance.now() > expires) return
      const same = [...this.active].filter(shot => shot.cue === cue)
      if (same.length >= 3) this.retire(same[0])
      if (this.active.size >= 20) {
        const weakest = [...this.active].reduce((a, b) => a.priority <= b.priority ? a : b)
        if (weakest.priority > rank) return
        this.retire(weakest)
      }
      const take = nextTake(count, this.takes.get(cue))
      this.takes.set(cue, take)
      const source = this.ctx.createBufferSource()
      source.buffer = buffer
      source.playbackRate.value = speed * (0.975 + Math.random() * 0.05)
      const volume = this.ctx.createGain()
      volume.gain.value = level * gain * (0.92 + Math.random() * 0.08)
      source.connect(volume)
      const panner = pan && this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : undefined
      if (panner) {
        panner.pan.value = pan
        volume.connect(panner).connect(this.buses[bus])
      } else volume.connect(this.buses[bus])
      const shot = { source, gain: volume, priority: rank, cue }
      this.active.add(shot)
      source.onended = () => {
        this.active.delete(shot)
        panner?.disconnect()
        volume.disconnect()
        source.disconnect()
      }
      source.start(0, offset + take * slot, slot - 0.006)
      if (rank === 3 || cue === "hit.bomb" || cue === "hit.superBomb") this.duckUntil = this.ctx.currentTime + 0.48
    }
    const id = "fx." + bank
    const cached = this.buffers.get(id)
    if (cached) start(cached)
    else void this.buffers.load(id).then(start)
  }

  private retire(shot: Shot) {
    this.active.delete(shot)
    this.fade(shot, 0.012)
  }

  private fade(sound: Sound, duration: number) {
    const now = this.ctx.currentTime
    sound.gain.gain.setTargetAtTime(0, now, duration / 5)
    sound.source.stop(now + duration)
  }

  // Slot identity guards against an earlier fetch winning a fast border
  // crossing. There is no queue of missed sounds after a slow connection.
  layer(slot: string, id: string | undefined, level = 1, rate = 1, fade = 1, rest = 0, pan = 0) {
    const bus = slot === "music" ? "music" : slot === "vehicle" || slot === "traffic" ? "effects" : "ambience"
    const old = this.layers.get(slot)
    if (!this.mix[bus] || !id || old?.id !== id) {
      if (old?.playing) this.fade(old.playing, fade)
      this.layers.delete(slot)
      if (!id || !this.mix[bus]) return
    }
    if (!this.ready) return
    const layer: Layer = this.layers.get(slot) ?? { id, level, rate, pan }
    this.layers.set(slot, layer)
    const now = this.ctx.currentTime
    if (layer.playing) {
      if (level !== layer.level) layer.playing.gain.gain.setTargetAtTime(level, now, 0.12)
      if (rate !== layer.rate) layer.playing.source.playbackRate.setTargetAtTime(rate, now, 0.09)
      if (pan !== layer.pan) layer.playing.panner?.pan.setTargetAtTime(pan, now, 0.07)
    }
    layer.level = level
    layer.rate = rate
    layer.pan = pan
    if (layer.playing || layer.pending || now < (layer.next ?? 0)) return
    layer.pending = true
    const decoded = layer.buffer ? Promise.resolve(layer.buffer) : this.buffers.load(id)
    void decoded.then(buffer => {
      layer.pending = false
      if (this.layers.get(slot) !== layer || !this.ready) return
      if (!buffer) {
        layer.next = this.ctx.currentTime + 30
        return
      }
      if (rest > 0) layer.buffer = buffer
      const source = this.ctx.createBufferSource()
      source.buffer = buffer
      source.loop = rest === 0
      source.playbackRate.value = layer.rate
      const gain = this.ctx.createGain()
      gain.gain.value = 0
      gain.gain.setTargetAtTime(layer.level, this.ctx.currentTime, fade / 4)
      const panner = slot === "traffic" && this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : undefined
      source.connect(gain)
      if (panner) {
        panner.pan.value = layer.pan
        gain.connect(panner).connect(this.buses[bus])
      } else gain.connect(this.buses[bus])
      layer.playing = { source, gain, panner }
      source.onended = () => {
        panner?.disconnect()
        gain.disconnect()
        source.disconnect()
        layer.playing = undefined
        layer.next = this.ctx.currentTime + rest * (0.75 + Math.random() * 0.5)
      }
      source.start()
    })
  }

  dispose() {
    this.lifetime.abort()
    this.buffers.dispose()
    this.layers.clear()
    this.active.clear()
    this.master.disconnect()
    void this.ctx.close().catch(() => {})
  }
}
