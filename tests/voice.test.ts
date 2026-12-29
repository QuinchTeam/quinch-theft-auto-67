import assert from "node:assert/strict"
import { createServer } from "node:http"
import { test } from "node:test"
import { setTimeout as wait } from "node:timers/promises"
import { matchMaker, Server } from "@colyseus/core"
import { Client } from "@colyseus/sdk"
import { WebSocketTransport } from "@colyseus/ws-transport"
import { noteSpeech, setLocalMic, voiceStatus } from "../client/src/voice/activity.js"
import { decodeSample, encodeSample } from "../client/src/voice/codec.js"
import { worldRoom } from "../server/room.js"
import { PlayerSession } from "../server/social.js"
import type { WorldState } from "../server/state.js"
import { idleTimeoutMs } from "../shared/social.js"
import { voiceFrameMs, voiceGain, voiceSamples, type VoiceFrame } from "../shared/voice.js"

test("conversation fades by three-dimensional distance, including floors and dives", () => {
  const p = { x: 0, z: -3, lift: 0, jump: 0, dive: 0 }
  const above = (lift: number) => voiceGain(p, { ...p, lift })
  assert.equal(above(6), 1)
  for (let metres = 7; metres <= 64; metres++) assert.ok(above(metres) < above(metres - 1))
  assert.ok(above(10) > 0.95)
  assert.ok(above(24) > 0.45 && above(24) < 0.55)
  assert.ok(above(32) > 0.2 && above(32) < 0.3)
  assert.ok(above(48) < 0.05)
  assert.equal(above(64), 0)
  assert.equal(voiceGain(p, { ...p, lift: 61, jump: 3 }), 0)
  assert.equal(voiceGain(p, { ...p, x: 64 }), 0)
  const swimmer = { ...p, x: 1475, z: -1497 }
  const diver = { ...swimmer, dive: 6, x: swimmer.x + 5 }
  assert.equal(voiceGain(swimmer, { ...swimmer, lift: -40 }), 1)
  assert.ok(voiceGain(swimmer, diver) < 1)
  assert.equal(voiceGain(swimmer, diver), voiceGain(diver, swimmer))
})

test("mic indicators distinguish silence, speech, short pauses and muting for each player", () => {
  const me = { micOn: false }
  const friend = { micOn: true }
  const samples = new Uint8Array(voiceSamples)
  assert.equal(voiceStatus(me, 0), "muted")
  me.micOn = true
  noteSpeech(me, samples.fill(encodeSample(0.002)), 0)
  assert.equal(voiceStatus(me, 1), "open")
  noteSpeech(me, samples.fill(encodeSample(-0.05)), 10)
  assert.equal(voiceStatus(me, 10), "speaking")
  assert.equal(voiceStatus(friend, 10), "open")
  noteSpeech(me, samples.fill(0), 200)
  assert.equal(voiceStatus(me, 200), "speaking")
  assert.equal(voiceStatus(me, 400), "open")
  noteSpeech(me, samples.fill(encodeSample(0.05)), 410)
  me.micOn = false
  assert.equal(voiceStatus(me, 411), "muted")
  me.micOn = true
  assert.equal(voiceStatus(me, 412), "open")
})

test("the local microphone follows capture while the room's switch is still in flight", () => {
  const player = { micOn: false }
  setLocalMic(player, true)
  assert.equal(voiceStatus(player, 0), "open")
  noteSpeech(player, new Uint8Array(voiceSamples).fill(encodeSample(0.1)), 1)
  assert.equal(voiceStatus(player, 2), "speaking")
  player.micOn = true
  setLocalMic(player, false)
  assert.equal(voiceStatus(player, 3), "muted")
  setLocalMic(player, true)
  assert.equal(voiceStatus(player, 4), "open")
})

test("voice frames preserve soft speech and clamp samples and packet bursts", () => {
  for (const value of [-1, -0.4, -0.001, 0, 0.005, 0.1, 0.8, 1]) {
    assert.ok(Math.abs(decodeSample(encodeSample(value)) - value) < 0.0001 + 0.025 * Math.abs(value))
  }
  assert.equal(encodeSample(4), encodeSample(1))
  const session = new PlayerSession("test", 0)
  const frame = new Uint8Array(voiceSamples)
  assert.ok(!session.acceptVoice(frame.subarray(1), 0))
  assert.ok(!session.acceptVoice(new Uint8Array(voiceSamples + 1), 0))
  for (let i = 0; i < 3; i++) assert.ok(session.acceptVoice(frame, 0))
  assert.ok(!session.acceptVoice(frame, 0))
  for (let i = 1; i <= 50; i++) assert.ok(session.acceptVoice(frame, i * voiceFrameMs))
  assert.ok(session.acceptVoice(frame, idleTimeoutMs - 1000))
  assert.equal(session.check(idleTimeoutMs), undefined)
  assert.equal(session.check(idleTimeoutMs * 2), "kick")
  assert.ok(!session.acceptVoice(frame, idleTimeoutMs * 2))
})

test("the room relays each nearby speaker once, without echo, history or distant recipients", async (t) => {
  const http = createServer()
  const server = new Server({
    greet: false,
    gracefullyShutdown: false,
    transport: new WebSocketTransport({ server: http }),
  })
  const World = worldRoom({
    async loadFire() { return true },
    async saveFire() {},
    async loadTraveler(id) { return { position: { x: id === "Far" ? 80 : 0, z: -3, floorY: null } } },
    async saveTravelers() {},
  }, async (_, headers) => {
    const name = headers.get("x-test-name")!
    return { id: name, name }
  })
  server.define("world", World)
  await server.listen(0, "127.0.0.1")
  t.after(() => server.gracefullyShutdown(false))
  const seat = await matchMaker.createRoom("world", {})
  const world = matchMaker.getLocalRoomById(seat.roomId)
  assert.ok(world instanceof World)
  const address = http.address()
  assert.ok(address && typeof address === "object")
  const url = "http://127.0.0.1:" + address.port
  async function join(name: string) {
    const client = new Client(url, { headers: { "x-test-name": name } })
    const room = await client.join<WorldState>("world")
    room.reconnection.enabled = false
    const heard: VoiceFrame[] = []
    room.onMessage("voice", (voice: VoiceFrame) => heard.push(voice))
    return { room, heard }
  }
  const players = await Promise.all(["One", "Two", "Three", "Far"].map(join))
  const [one, two, three, far] = players
  const sequence = world.state.chatSequence
  assert.ok([...world.state.players.values()].every((player) => !player.micOn))
  one.room.send("mic", "true")
  one.room.sendBytes("voice", new Uint8Array(voiceSamples).fill(99))
  for (const { room } of players) room.send("mic", true)
  one.room.sendBytes("voice", new Uint8Array(voiceSamples - 1))
  for (const [index, { room }] of players.entries()) room.sendBytes("voice", new Uint8Array(voiceSamples).fill(index + 1))
  for (let i = 0; i < 100 && players.slice(0, 3).some((p) => p.heard.length < 2); i++) await wait(20)
  for (const listener of [one, two, three]) {
    assert.equal(listener.heard.length, 2)
    for (const [i, sender] of [one, two, three].entries()) {
      if (sender === listener) continue
      const frame = listener.heard.find(({ speaker }) => sender.room.sessionId === speaker)
      assert.ok(frame?.samples instanceof Uint8Array)
      assert.equal(frame.samples.length, voiceSamples)
      assert.ok(frame.samples.every((value) => value === i + 1))
    }
  }
  assert.equal(far.heard.length, 0)
  assert.equal(world.state.chatSequence, sequence)
  // Both groups are beyond the old 32 m cutoff, but still in earshot.
  world.state.players.get(one.room.sessionId)!.x = 40
  one.room.send("mic", false)
  one.room.sendBytes("voice", new Uint8Array(voiceSamples).fill(99))
  one.room.send("mic", true)
  one.room.sendBytes("voice", new Uint8Array(voiceSamples).fill(5))
  for (let i = 0; i < 100 && (!far.heard.length || two.heard.length < 3); i++) await wait(20)
  assert.equal(far.heard[0]?.speaker, one.room.sessionId)
  assert.equal(far.heard[0]?.samples[0], 5)
  assert.equal(two.heard[2]?.samples[0], 5)
  world.state.players.get(one.room.sessionId)!.x = 79
  one.room.sendBytes("voice", new Uint8Array(voiceSamples).fill(6))
  for (let i = 0; i < 100 && far.heard.length < 2; i++) await wait(20)
  assert.equal(far.heard[1]?.samples[0], 6)
  assert.equal(two.heard.length, 3)
  await Promise.all(players.map(({ room }) => room.leave()))
})
