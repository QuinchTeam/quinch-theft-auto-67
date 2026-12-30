import { test, expect, type Page } from "@playwright/test"
import { ports } from "../shared/palawan/ports.js"
import { leave, play, visit } from "./visitors.js"

declare global {
  interface Window {
    gameSounds: { file: string; offset: number; duration: number }[]
    gameContext?: AudioContext
    peakLevel: number
    gameHidden: (hidden: boolean) => void
  }
}

// Trace the files decoded by the real browser and measure the output bus.
// No game hooks, microphone access or external audio device required.
async function trace(page: Page) {
  await page.addInitScript(() => {
    window.gameSounds = []
    window.peakLevel = 0
    const bytes = new WeakMap<ArrayBuffer, string>()
    const names = new WeakMap<AudioBuffer, string>()
    const get = Response.prototype.arrayBuffer
    Response.prototype.arrayBuffer = async function () {
      const array = await get.call(this)
      // A release build fingerprints media in /assets. Keep the same
      // source name for checks of the decoded files in either build.
      const url = this.url.split("?")[0]
      if (url.endsWith(".mp3")) {
        const file = url.split("/").pop()!
        bytes.set(array, url.includes("/assets/") ? file.replace(/-[\w-]{8}\.mp3$/, ".mp3") : file)
      }
      return array
    }
    const decode = AudioContext.prototype.decodeAudioData
    AudioContext.prototype.decodeAudioData = async function (array, ok, fail) {
      const name = bytes.get(array)
      const buffer = await decode.call(this, array, ok, fail)
      if (name) {
        names.set(buffer, name)
        window.gameContext = this
      }
      return buffer
    }
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (at, offset, duration) {
      const file = this.buffer && names.get(this.buffer)
      if (file) window.gameSounds.push({ file, offset: offset ?? 0, duration: duration ?? 0 })
      return start.call(this, at, offset, duration)
    }
    const connect = AudioNode.prototype.connect
    Object.defineProperty(AudioNode.prototype, "connect", {
      value(this: AudioNode, target: AudioNode | AudioParam, ...args: number[]) {
        if (target instanceof AudioDestinationNode) {
          const meter = this.context.createAnalyser()
          const pcm = new Float32Array(meter.fftSize)
          this.connect(meter)
          const timer = setInterval(() => {
            if (meter.context.state === "closed") return clearInterval(timer)
            if (window.gameContext !== meter.context) return
            meter.getFloatTimeDomainData(pcm)
            for (const n of pcm) window.peakLevel = Math.max(window.peakLevel, Math.abs(n))
          }, 50)
        }
        return Reflect.apply(connect, this, [target, ...args])
      },
    })
    window.gameHidden = hidden => {
      Object.defineProperty(document, "hidden", { configurable: true, value: hidden })
      document.dispatchEvent(new Event("visibilitychange"))
    }
  })
}

test("camp music and movement decode on demand, settings survive leave and rejoin", async ({ page, request }) => {
  test.setTimeout(180_000)
  const files: string[] = []
  const failures: string[] = []
  page.on("request", r => { if (r.url().endsWith(".mp3")) files.push(r.url()) })
  page.on("response", r => { if (r.url().endsWith(".mp3") && !r.ok()) failures.push(r.url()) })
  await trace(page)
  const menu = page.getByRole("button", { name: "Game audio" })
  const state = () => page.evaluate(() => window.gameContext?.state)
  const sounds = () => page.evaluate(() => window.gameSounds.map(s => s.file).join(" "))
  await visit(page, request, { x: 0, z: -3 }, async () => {
    await page.keyboard.press("Shift")
    await expect.poll(sounds).toMatch(/score\.camp\.home\.(day|night)\.mp3/)
    await expect.poll(sounds).toMatch(/bed\.meadow\.(day|night)\.mp3/)
    await expect.poll(() => page.evaluate(() => window.peakLevel)).toBeGreaterThan(0.001)
    expect(files.length).toBeLessThan(12)
    expect(files.some(f => f.includes("palawan") || f.includes("boss."))).toBe(false)
    await page.keyboard.down("w")
    try {
      await expect.poll(sounds).toMatch(/fx\.(ground|street)\.mp3/)
    } finally {
      await page.keyboard.up("w")
    }
    await page.keyboard.press("Space")
    await expect.poll(sounds).toContain("fx.body.mp3")
    await page.evaluate(() => window.gameHidden(true))
    await expect.poll(state).toBe("suspended")
    await page.evaluate(() => window.gameHidden(false))
    await expect.poll(state).toBe("running")
    await expect(page.getByRole("button", { name: "Leave world" })).toBeInViewport()
    await menu.click()
    const music = page.getByRole("slider", { name: "Music" })
    await music.press("End")
    await music.press("ArrowLeft")
    await expect(music).toHaveValue("99")
    await page.setViewportSize({ width: 375, height: 620 })
    await expect(page.getByRole("button", { name: "Reset levels" })).toBeInViewport()
    await expect(page.getByRole("button", { name: "Back to menu" })).toBeInViewport()
    await page.setViewportSize({ width: 1100, height: 720 })
    await page.getByRole("button", { name: "Mute game", exact: true }).click()
    await expect.poll(state).toBe("suspended")
    await page.getByRole("button", { name: "Back to menu" }).click()
    await page.getByRole("button", { name: "Leave world" }).click()
    await expect.poll(state).toBe("closed")
    const before = files.length
    await play(page)
    await page.keyboard.press("Escape")
    await menu.click()
    await expect(music).toHaveValue("99")
    await expect(page.getByRole("slider", { name: "Effects" })).toHaveValue("80")
    await expect(page.getByRole("slider", { name: "Ambience" })).toHaveValue("60")
    expect(files.length).toBe(before)
    await page.getByRole("button", { name: "Reset levels" }).click()
    await expect(music).toHaveValue("55")
    await page.getByRole("button", { name: "Unmute game" }).click()
    await expect.poll(state).toBe("running")
    await page.keyboard.press("Escape")
    await leave(page)
    expect(failures).toEqual([])
    expect(await page.evaluate(() => window.peakLevel)).toBeLessThan(0.99)
  })
})

test("the ferry moves the listener from Pantalan's harbor to Palawan's resort and surf", async ({ page, request }) => {
  test.setTimeout(160_000)
  await trace(page)
  const pier = ports[0]
  const heard = () => page.evaluate(() => window.gameSounds.map(s => s.file).join(" "))
  await visit(page, request, { x: pier.x, z: pier.z, floorY: pier.y }, async () => {
    await page.keyboard.press("Shift")
    await expect.poll(heard).toMatch(/score\.pantalan\.harbor\.(day|night)\.mp3/)
    await expect.poll(heard).toContain("bed.harbor.")
    await page.keyboard.press("g")
    await expect.poll(heard).toMatch(/score\.palawan\.resort\.(day|night)\.mp3/)
    await expect.poll(heard).toContain("bed.surf.")
    const ferry = await page.evaluate(() => window.gameSounds.filter(s => s.file === "fx.transit.mp3" && s.offset >= 24))
    expect(ferry).toHaveLength(1)
  })
})

test("the browser switches time, arena phases, and underwater layers without reloading the whole map", async ({ page }) => {
  await trace(page)
  // A local document isolates the sound graph from scene load and server time.
  await page.route("**/audio-harness", route => route.fulfill({ contentType: "text/html", body: "<button>Start</button>" }))
  await page.goto("/audio-harness")
  await page.getByRole("button").click()
  const observed = await page.evaluate(async () => {
    const load = (url: string) => import(url)
    const { connectSound } = await load("/src/audio/index.ts")
    const me = {
      x: 0, z: -3, dive: 0, lift: 0, jump: 0, health: 750, maxHealth: 750, stance: "stand",
      weapon: 0, ride: "", car: "", rideSeat: -1, hitsTaken: 0, teleports: 0, deaths: 0,
    }
    const state = {
      players: new Map([["local", me]]), chat: new Map(), chatSequence: 0, hazards: new Map(), bosses: new Map(),
      installations: new Map(), cars: new Map(), dayTick: 9000, footballU: 0, footballV: 0, footballLift: 0,
      fireLit: false, liftDoors: 1, liftHeight: 0,
    }
    const handlers = new Map<string, (msg: object) => void>()
    const room = {
      state, sessionId: "local",
      onMessage(name: string, callback: (msg: object) => void) {
        handlers.set(name, callback)
        return () => handlers.delete(name)
      },
    }
    const sound = await connectSound(room, { music: 55, effects: 80, ambience: 60, muted: false }, new AbortController().signal)
    let floor = 24
    const update = () => sound.update(me, undefined, floor, 0)
    const timer = setInterval(update, 50)
    async function hear(file: string, count = 1) {
      const limit = performance.now() + 8000
      while (window.gameSounds.filter(s => s.file === file + ".mp3").length < count) {
        if (performance.now() > limit) throw Error("Missing " + file + " in " + JSON.stringify(window.gameSounds))
        await new Promise(resolve => setTimeout(resolve, 60))
      }
    }
    try {
      await hear("score.camp.home.day")
      await hear("bed.meadow.day")
      const levels = { music: 55, effects: 80, ambience: 60, muted: false }
      // Even if the cold bank decodes within the normal scheduling window,
      // it belongs to the previous listening session and must stay silent.
      sound.play("chick.death")
      sound.configure({ ...levels, muted: true })
      sound.configure(levels)
      state.dayTick = 18000
      await hear("score.camp.home.night")
      await hear("bed.meadow.night")
      me.x = -302
      me.z = -160
      const boss = { kind: "ogre", move: "idle", x: me.x, z: me.z, health: 24_000, enraged: false }
      state.bosses.set("ogre", boss)
      update()
      const idle = window.gameSounds.filter(s => s.file.startsWith("boss.")).length
      boss.move = "chase"
      await hear("boss.ogre.first")
      boss.enraged = true
      await hear("boss.ogre.second")
      boss.move = "dead"
      me.x = 0
      me.z = -3
      await hear("score.camp.home.night", 2)
      me.x = 1475
      me.z = -1497
      floor = -10
      me.dive = 2
      me.teleports++
      await hear("loop.submerged")
      await hear("score.palawan.dive.night")
      await hear("bed.cave.night")
      const bullet = { kind: "bullet", owner: "local", id: "a", origin: { x: me.x, z: me.z, y: -3 } }
      handlers.get("effect")!(bullet)
      await new Promise(resolve => setTimeout(resolve, 450))
      for (let i = 0; i < 6; i++) {
        handlers.get("effect")!(bullet)
        await new Promise(resolve => setTimeout(resolve, 102))
      }
      const shots = window.gameSounds.filter(s => s.file === "fx.firearms.mp3").map(s => s.offset)
      return { idle, shots, peak: window.peakLevel, files: window.gameSounds.map(s => s.file) }
    } finally {
      clearInterval(timer)
      sound.dispose()
    }
  })
  expect(observed.idle).toBe(0)
  expect(observed.shots.length).toBeGreaterThanOrEqual(6)
  for (const [i, offset] of observed.shots.entries()) if (i) expect(offset).not.toBe(observed.shots[i - 1])
  expect(observed.peak).toBeGreaterThan(0.001)
  expect(observed.peak).toBeLessThan(0.99)
  expect(observed.files.every(file => !file.includes("maiden"))).toBe(true)
  expect(observed.files).not.toContain("fx.fledgling.mp3")
})
