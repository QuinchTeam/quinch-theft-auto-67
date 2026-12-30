import type { Player } from "../../../server/state.js"
import type { Rarity } from "../../../shared/fish.js"
import { randomSequence } from "../../../shared/random.js"
import type { Mixer } from "./mixer.js"

export const biteRate = 24000

// Build each short effect on demand, so a cold network cache can never
// swallow a timed bite. Normal is a single water plop, rare a double snap,
// legendary a three-strike brass reel alarm with a longer ringing tail.
export function biteSamples(rarity: Rarity) {
  const legendary = rarity === "legendary"
  const strikes = legendary ? 3 : rarity === "rare" ? 2 : 1
  const spacing = legendary ? 0.154 : 0.174
  const duration = legendary ? 0.67 : 0.37
  const samples = new Float32Array(Math.ceil((duration + (strikes - 1) * spacing) * biteRate))
  const random = randomSequence(693 + strikes)
  for (let n = 0; n < strikes; n++) {
    const offset = Math.floor(n * spacing * biteRate)
    let hiss = 0
    for (let i = 0; i < duration * biteRate; i++) {
      const t = i / biteRate, phase = t * 2 * Math.PI
      const attack = Math.min(1, t * 320)
      hiss += (random() * 2 - 1 - hiss) * 0.68
      const spray = (0.39 * hiss + 0.12 * Math.sin(phase * 86)) * Math.exp(-t * 24)
      const plop = 0.42 * Math.sin(phase * (275 + strikes * 95 + 1570 * t)) * Math.exp(-t * 21)
      const click = strikes > 1 ? 0.25 * Math.sin(phase * 1572) * Math.exp(-t * 37) : 0
      const brass = legendary
        ? (0.17 * Math.sin(phase * 1050) + 0.074 * Math.sin(phase * 2627)) * Math.exp(-t * 9)
        : 0
      samples[offset + i] += attack * (spray + plop + click + brass) * 0.76
    }
  }
  return samples
}

// Only the owner hears the rarity signal. Other rods on a busy pier must
// never prompt the player to pull early.
export class FishingSounds {
  private last: Player["activity"] = ""
  private landAt = Infinity
  private bubbling = false
  private sounded = false

  constructor(private readonly mixer: Pick<Mixer, "play" | "warm" | "bite">) {}

  update(p: Pick<Player, "activity" | "approach" | "biteRarity">, now: number) {
    if (p.activity === "fishing") {
      if (this.last !== "fishing") {
        this.landAt = now + 500
        this.bubbling = false
        this.mixer.warm("water.enter")
      }
      if (now >= this.landAt) {
        this.landAt = Infinity
        this.mixer.play("water.enter", 0.4, undefined, undefined, 1.48)
      }
      if (p.approach > 0 && !this.bubbling) {
        this.bubbling = true
        this.mixer.play("water.rise", 0.42, undefined, undefined, 1.28)
      }
    }
    if (p.activity !== "bite") this.sounded = false
    else if (p.biteRarity && !this.sounded) {
      this.sounded = true
      this.mixer.bite(p.biteRarity)
    }
    this.last = p.activity
  }
}
