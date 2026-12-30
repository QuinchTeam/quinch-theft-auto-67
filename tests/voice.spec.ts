import { expect, test, type Page } from "@playwright/test"
import { leave, play, visit } from "./visitors.js"

declare global {
  interface Window {
    micRequests: number
    micTrack: MediaStreamTrack
    micLevel: AudioParam
    grantMic: () => void
    levels: () => { low: number; high: number }
  }
}

// Feed two steady tones through a real MediaStream, AudioWorklet and room socket.
// Resolve the first permission request manually to exercise cancellation.
async function microphone(page: Page) {
  await page.addInitScript(() => {
    window.micRequests = 0
    navigator.mediaDevices.getUserMedia = async () => {
      if (++window.micRequests === 1) await new Promise<void>((resolve) => { window.grantMic = resolve })
      const context = new AudioContext()
      const destination = context.createMediaStreamDestination()
      const gain = context.createGain()
      gain.gain.value = 0.12
      window.micLevel = gain.gain
      gain.connect(destination)
      for (const hz of [300, 1800]) {
        const oscillator = context.createOscillator()
        oscillator.frequency.value = hz
        oscillator.connect(gain)
        oscillator.start()
      }
      window.micTrack = destination.stream.getAudioTracks()[0]
      return destination.stream
    }
  })
}

async function listener(page: Page) {
  await page.addInitScript(() => {
    window.micRequests = 0
    navigator.mediaDevices.getUserMedia = async () => {
      window.micRequests++
      throw new DOMException("Blocked", "NotAllowedError")
    }
    const connect = AudioNode.prototype.connect
    Object.defineProperty(AudioNode.prototype, "connect", {
      value(this: AudioNode, target: AudioNode | AudioParam, ...args: number[]) {
        // Voice connects first. Keep the analyser on it when the scene
        // later opens an independent output for music and effects.
        if (target instanceof AudioDestinationNode && !window.levels) {
          const analyser = this.context.createAnalyser()
          analyser.smoothingTimeConstant = 0
          this.connect(analyser)
          const bins = new Float32Array(analyser.frequencyBinCount)
          const index = (hz: number) => Math.round(hz * analyser.fftSize / this.context.sampleRate)
          window.levels = () => {
            analyser.getFloatFrequencyData(bins)
            return {
              low: Math.max(...bins.subarray(index(80), index(700))),
              high: Math.max(...bins.subarray(index(1650), index(1950))),
            }
          }
        }
        return Reflect.apply(connect, this, [target, ...args])
      },
    })
  })
}

test("chat, device loss and hiding the game cannot reopen a muted microphone", async ({ page, request }) => {
  await microphone(page)
  const muted = page.getByRole("button", { name: "Unmute microphone", exact: true })
  const live = page.getByRole("button", { name: "Mute microphone", exact: true })
  const badge = page.locator(".player-names .local .voice-icon")
  const track = () => page.evaluate(() => window.micTrack.readyState)
  await visit(page, request, { x: -2, z: -3 }, async () => {
    await expect(badge).toBeVisible()
    await expect(badge).toHaveAccessibleName("Muted")
    await page.keyboard.press("t")
    await expect(badge).toHaveAccessibleName("Muted")
    await page.evaluate(() => window.grantMic())
    await expect(live).toBeVisible()
    await expect(badge).toHaveAccessibleName("Speaking")
    await expect(live).toContainText("Speaking")
    await expect(page.locator(".kill-list .me .voice-icon")).toHaveAccessibleName("Speaking")
    await page.evaluate(() => { window.micLevel.value = 0 })
    await expect(badge).toHaveAccessibleName("Microphone on")
    await expect(live).toContainText("Mic on")
    await page.keyboard.press("Enter")
    await page.keyboard.type("t")
    await expect(page.getByLabel("Message everyone")).toHaveValue("t")
    await live.click()
    await expect.poll(track).toBe("ended")
    await expect(badge).toHaveAccessibleName("Muted")
    await page.keyboard.press("Escape")
    await expect(muted).toBeVisible()
    await page.keyboard.press("t")
    await expect(live).toBeVisible()
    await page.evaluate(() => window.micTrack.dispatchEvent(new Event("ended")))
    await expect(muted).toBeVisible()
    await expect(badge).toHaveAccessibleName("Muted")
    await expect.poll(track).toBe("ended")
    await page.keyboard.press("t")
    await expect(live).toBeVisible()
    await page.evaluate(() => {
      for (const hidden of [true, false]) {
        Object.defineProperty(document, "hidden", { configurable: true, value: hidden })
        document.dispatchEvent(new Event("visibilitychange"))
      }
    })
    await expect.poll(track).toBe("ended")
    await expect(muted).toBeVisible()
    await expect(badge).toHaveAccessibleName("Muted")
    expect(await page.evaluate(() => window.micRequests)).toBe(3)
  })
})

test("muted listeners hear live voices, diving warps speech and leaving releases the mic", async ({ browser, request }) => {
  test.setTimeout(180_000)
  const viewport = { width: 480, height: 320 }
  const speaker = await browser.newPage({ viewport })
  const ear = await browser.newPage({ hasTouch: true, isMobile: true, viewport })
  let sent = 0
  let received = 0
  speaker.on("websocket", (socket) => socket.on("framesent", ({ payload }) => {
    if (payload.includes("voice")) sent++
  }))
  ear.on("websocket", (socket) => socket.on("framereceived", ({ payload }) => {
    if (payload.includes("voice")) received++
  }))
  await microphone(speaker)
  await listener(ear)
  const start = { x: 1475, z: -1497 }
  const muted = speaker.getByRole("button", { name: "Unmute microphone", exact: true })
  const live = speaker.getByRole("button", { name: "Mute microphone", exact: true })
  const high = () => ear.evaluate(() => window.levels().high)
  const track = () => speaker.evaluate(() => window.micTrack?.readyState)
  await visit(speaker, request, start, async () => {
    await expect(muted).toBeVisible()
    await speaker.keyboard.press("Enter")
    await speaker.keyboard.type("test")
    await speaker.keyboard.press("Escape")
    expect(await speaker.evaluate(() => window.micRequests)).toBe(0)
    await speaker.keyboard.press("t")
    await expect(speaker.getByRole("button", { name: "Cancel microphone request" })).toBeVisible()
    await speaker.keyboard.press("t")
    await speaker.evaluate(() => window.grantMic())
    await expect.poll(track).toBe("ended")
    await expect(muted).toBeVisible()
    // Give software WebGL time to process live audio while two scenes share one GPU.
    await speaker.keyboard.press("Escape")
    await visit(ear, request, { ...start, x: start.x + 1 }, async () => {
      expect(await ear.evaluate(() => window.micRequests)).toBe(0)
      const other = ear.locator(".player-names span:not(.local) .voice-icon")
      const roster = ear.locator(".roster bdi").filter({ hasText: "Swimmer" }).locator(".voice-icon")
      await expect(other).toHaveAccessibleName("Muted")
      const touch = ear.getByRole("button", { name: "Unmute microphone", exact: true })
      await touch.tap()
      await expect(ear.getByText(/Mic blocked/)).toBeVisible()
      await expect(touch).toBeVisible()
      await expect(ear.locator(".player-names .local .voice-icon")).toHaveAccessibleName("Muted")
      await ear.keyboard.press("Escape")
      await speaker.keyboard.press("Escape")
      await speaker.keyboard.press("t")
      await expect(live).toBeVisible()
      await expect.poll(() => sent).toBeGreaterThan(2)
      await expect.poll(() => received).toBeGreaterThan(2)
      await expect.poll(high).toBeGreaterThan(-34)
      await expect(other).toHaveAccessibleName("Speaking")
      await expect(roster).toHaveAccessibleName("Speaking")
      await speaker.evaluate(() => { window.micLevel.value = 0 })
      await expect(other).toHaveAccessibleName("Microphone on")
      await expect(roster).toHaveAccessibleName("Microphone on")
      await speaker.evaluate(() => { window.micLevel.value = 0.12 })
      await expect(other).toHaveAccessibleName("Speaking")
      await speaker.keyboard.press("z")
      await expect(speaker.getByLabel("Dive depth")).toBeVisible()
      await expect.poll(async () => {
        const { low, high } = await ear.evaluate(() => window.levels())
        return low > -55 && high < -40
      }).toBe(true)
      await speaker.keyboard.press("Space")
      await expect.poll(high).toBeGreaterThan(-34)
      await speaker.keyboard.press("t")
      await expect.poll(track).toBe("ended")
      await expect.poll(high).toBeLessThan(-80)
      await expect(muted).toBeVisible()
      await expect(other).toHaveAccessibleName("Muted")
      await expect(roster).toHaveAccessibleName("Muted")
      await speaker.keyboard.press("t")
      await expect.poll(high).toBeGreaterThan(-34)
      await leave(speaker)
      await expect.poll(track).toBe("ended")
      await play(speaker)
      await expect(muted).toBeVisible()
      await expect(other).toHaveAccessibleName("Muted")
      expect(await speaker.evaluate(() => window.micRequests)).toBe(3)
    }, "Listener")
  }, "Swimmer")
})
