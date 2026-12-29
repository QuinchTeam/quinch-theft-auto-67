import { voiceFrameMs, voiceGain, voiceRate, voiceSamples, type VoiceFrame } from "../../../shared/voice.js"
import type { WorldConnection } from "../network/room.js"
import { noteSpeech } from "./activity.js"
import { decodeSample } from "./codec.js"

// Give quiet voices 6 dB more gain while keeping the same ceiling for shouts.
const pcm = Float32Array.from({ length: 256 }, (_, code) => 0.5 * Math.tanh(4 * decodeSample(code)))
const frameTime = voiceFrameMs / 1000

function underwater(context: AudioContext, output: AudioNode) {
  const low = context.createBiquadFilter()
  low.type = "lowpass"
  low.frequency.value = 480
  low.Q.value = 5
  const delay = context.createDelay(0.08)
  delay.delayTime.value = 0.03
  low.connect(delay).connect(output)

  // Uneven delay bends pitch like speech through a stream of bubbles.
  function wobble(hz: number, depth: number) {
    const wave = context.createOscillator()
    wave.frequency.value = hz
    const amount = context.createGain()
    amount.gain.value = depth
    wave.connect(amount).connect(delay.delayTime)
    wave.start()
    return wave
  }
  const slow = wobble(4.7, 0.016)
  const fast = wobble(12.3, 0.006)
  return {
    input: low,
    stop() {
      slow.stop()
      fast.stop()
      delay.disconnect()
    },
  }
}

function channel(context: AudioContext, mix: AudioNode, gain: number, submerged: boolean) {
  const level = context.createGain()
  level.gain.value = gain
  level.connect(mix)
  const water = submerged ? underwater(context, level) : undefined
  let end = 0
  return {
    submerged,
    update(volume: number) {
      if (!volume || context.currentTime > end + 0.25) return false
      if (volume !== gain) level.gain.setTargetAtTime(volume, context.currentTime, 0.015)
      gain = volume
      return true
    },
    play(samples: Uint8Array) {
      // Schedule each speaker independently. Bound latency after a stalled frame.
      const now = context.currentTime
      if (end > now + 3 * frameTime) return
      const start = end > now ? end : now + frameTime
      const buffer = context.createBuffer(1, voiceSamples, voiceRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = pcm[samples[i]]
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(water?.input ?? level)
      source.start(start)
      end = start + buffer.duration
    },
    stop() {
      level.disconnect()
      water?.stop()
    },
  }
}

export function listen(room: WorldConnection, context: AudioContext) {
  const channels = new Map<string, ReturnType<typeof channel>>()
  const mix = context.createDynamicsCompressor()
  mix.threshold.value = -10
  mix.knee.value = 6
  mix.ratio.value = 10
  mix.connect(context.destination)

  const off = room.onMessage("voice", ({ speaker, samples }: VoiceFrame) => {
    if (context.state !== "running" || speaker === room.sessionId || samples.length !== voiceSamples) return
    const me = room.state.players.get(room.sessionId)
    const player = room.state.players.get(speaker)
    if (!me || !player) return
    const gain = voiceGain(me, player)
    if (!gain) return
    noteSpeech(player, samples)
    const submerged = player.dive >= 0.4
    let voice = channels.get(speaker)
    if (!voice || voice.submerged !== submerged) {
      voice?.stop()
      voice = channel(context, mix, gain, submerged)
      channels.set(speaker, voice)
    }
    voice.play(samples)
  })
  function update() {
    const me = room.state.players.get(room.sessionId)
    for (const [speaker, voice] of channels) {
      const player = room.state.players.get(speaker)
      if (me && player?.micOn && voice.update(voiceGain(me, player))) continue
      voice.stop()
      channels.delete(speaker)
    }
  }
  room.onStateChange(update)
  return () => {
    off()
    room.onStateChange.remove(update)
    for (const voice of channels.values()) voice.stop()
    mix.disconnect()
  }
}
