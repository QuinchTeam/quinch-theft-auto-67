import { encodeSample } from "./codec.js"

// The DOM types cover AudioWorkletNode but not its audio-thread counterpart.
declare const sampleRate: number, currentTime: number
declare class AudioWorkletProcessor {
  readonly port: MessagePort
}
declare function registerProcessor(name: string, processor: typeof VoiceCapture): void

class VoiceCapture extends AudioWorkletProcessor {
  private readonly step: number
  private readonly frame: Uint8Array
  private offset = 0
  private phase = 0
  private sum = 0
  private peak = 0
  private tail = 0

  constructor({ processorOptions }: { processorOptions: { rate: number; samples: number } }) {
    super()
    this.step = sampleRate / processorOptions.rate
    this.frame = new Uint8Array(processorOptions.samples)
  }

  process(inputs: Float32Array[][]) {
    const input = inputs[0]?.[0]
    if (!input) return false
    for (let i = 0; i < input.length; i++) {
      // Average over fractional sample boundaries, including 44.1 kHz devices.
      let remaining = 1
      while (remaining > 0) {
        const weight = Math.min(remaining, this.step - this.phase)
        this.sum += input[i] * weight
        this.phase += weight
        remaining -= weight
        if (this.phase < this.step) continue
        const sample = this.sum / this.step
        this.peak = Math.max(this.peak, Math.abs(sample))
        this.frame[this.offset++] = encodeSample(sample)
        this.sum = this.phase = 0
        if (this.offset === this.frame.length) {
          // Keep word endings and short pauses. Skip sustained silence.
          if (this.peak >= 0.003) this.tail = 5
          if (this.tail > 0) {
            this.port.postMessage({ samples: this.frame, time: currentTime })
            this.tail--
          }
          this.offset = this.peak = 0
        }
      }
    }
    return true
  }
}

registerProcessor("voice-capture", VoiceCapture)
