import { voiceFrameMs, voiceGain, voiceRate, voiceSamples } from "../../../shared/voice.js"
import type { WorldConnection } from "../network/room.js"
import captureUrl from "./capture.worklet.ts?worker&url"
import { noteSpeech, setLocalMic } from "./activity.js"
import { listen } from "./playback.js"

export type MicState = "muted" | "pending" | "live" | "blocked" | "unavailable"

export function connectVoice(room: WorldConnection, show: (state: MicState) => void) {
  const lifetime = new AbortController()
  const { signal } = lifetime
  let context: AudioContext
  try {
    context = new AudioContext({ latencyHint: "interactive" })
  } catch {
    // Voice is optional. A missing output device should never prevent entry.
    const off = room.onMessage("voice", () => {})
    return { toggle: () => show("unavailable"), dispose: off }
  }
  const stopListening = listen(room, context)
  let worklet: Promise<void> | undefined
  let mic: AbortController | undefined

  function resume() {
    if (context.state !== "running") void context.resume().catch(() => {})
  }
  // Listen-only players can unlock playback without granting microphone access.
  for (const event of ["keydown", "pointerdown", "touchend"]) {
    window.addEventListener(event, resume, { capture: true, signal })
  }
  function mute(state: MicState = "muted") {
    mic?.abort()
    mic = undefined
    show(state)
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && mic) mute()
  }, { signal })
  window.addEventListener("pagehide", () => mute(), { signal })

  async function toggle() {
    if (mic) return mute()
    if (signal.aborted || document.hidden) return
    if (!navigator.mediaDevices?.getUserMedia || !context.audioWorklet) return show("unavailable")
    resume()
    mic = new AbortController()
    const request = mic.signal
    show("pending")
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
      const stop = () => stream.getTracks().forEach((track) => track.stop())
      // Permission can arrive after a second toggle, a tab switch or leaving the room.
      if (request.aborted) return stop()
      request.addEventListener("abort", stop, { once: true })
      const track = stream.getAudioTracks()[0]
      if (track?.readyState !== "live") return mute("unavailable")
      track.addEventListener("ended", () => mute("unavailable"), { signal: request })
      worklet ??= context.audioWorklet.addModule(captureUrl).catch((error) => {
        worklet = undefined
        throw error
      })
      await worklet
      if (request.aborted) return
      const me = room.state.players.get(room.sessionId)
      if (!me || !room.connection.isOpen) return mute()
      const source = context.createMediaStreamSource(stream)
      const lowpass = context.createBiquadFilter()
      lowpass.type = "lowpass"
      lowpass.frequency.value = voiceRate * 0.42
      lowpass.Q.value = -3
      const capture = new AudioWorkletNode(context, "voice-capture", {
        channelCount: 1,
        channelCountMode: "explicit",
        numberOfOutputs: 0,
        processorOptions: { rate: voiceRate, samples: voiceSamples },
      })
      request.addEventListener("abort", () => {
        source.disconnect()
        lowpass.disconnect()
        capture.port.close()
      }, { once: true })
      capture.addEventListener("processorerror", () => mute("unavailable"), { signal: request })
      capture.port.onmessage = ({ data }: MessageEvent<{ samples: Uint8Array; time: number }>) => {
        if (request.aborted || !room.connection.isOpen || document.hidden) return
        // A slow frame must never replay a backlog of old microphone audio.
        if (context.currentTime - data.time > (3 * voiceFrameMs) / 1000) return
        noteSpeech(me, data.samples)
        for (const [id, player] of room.state.players) {
          if (id !== room.sessionId && voiceGain(me, player) > 0) return room.sendBytes("voice", data.samples)
        }
      }
      source.connect(lowpass).connect(capture)
      room.send("mic", true)
      setLocalMic(me, true)
      request.addEventListener("abort", () => {
        setLocalMic(me, false)
        if (room.connection.isOpen) room.send("mic", false)
      }, { once: true })
      show("live")
    } catch (error) {
      if (request.aborted) return
      mute(error instanceof DOMException && error.name === "NotAllowedError" ? "blocked" : "unavailable")
    }
  }
  function dispose() {
    if (signal.aborted) return
    lifetime.abort()
    mic?.abort()
    stopListening()
    void context.close()
  }
  return { toggle, dispose }
}
