import type { Scene } from "@babylonjs/core/scene.js"
import type { ThinEngine } from "@babylonjs/core/Engines/thinEngine.js"
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js"
import { Constants } from "@babylonjs/core/Engines/constants.js"
import { columns, plates, rows, type Plate } from "./kit.js"

const width = 192,
  height = 48
function hex(tint: number) {
  return "#" + tint.toString(16).padStart(6, "0")
}

// Lettering gets its own atlas. Each shop contributes only its new sign
// as its district streams in. No external art or fonts are required.
function artwork(c: CanvasRenderingContext2D, p: Plate) {
  const { text, base, ink, style } = p
  c.save()
  c.fillStyle = hex(base)
  c.fillRect(0, 0, width, height)
  c.fillStyle = c.strokeStyle = hex(ink)
  c.lineWidth = 1.3
  c.textAlign = "center"
  c.textBaseline = "middle"
  let x = 96,
    y = 25,
    w = 175,
    h = 33
  let face = "800 33px Arial,sans-serif"
  if (style === "serif") {
    face = "bold 33px Georgia,serif"
    c.strokeRect(4.5, 3.5, width - 9, height - 7)
    w = 166
  } else if (style === "sport") {
    face = "italic 900 36px Arial,sans-serif"
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      const b = 6 + i * 5
      c.moveTo(b + 10, 8)
      c.lineTo(b, 40)
      c.stroke()
    }
    x += 10
    w -= 18
  } else if (style === "neon" || style === "arcade") {
    c.shadowColor = hex(ink)
    c.shadowBlur = 5
    face = style === "arcade" ? "bold 34px monospace" : "italic 32px Arial,sans-serif"
    c.fillRect(3, 4, 40, 1.8)
    c.fillRect(149, 42, 40, 1.8)
  } else if (style === "film") {
    for (let i = 4; i < 192; i += 8) {
      c.fillRect(i, 2, 5, 3)
      c.fillRect(i, 43, 5, 3)
    }
    face = "bold 30px Georgia,serif"
  } else if (style === "menu") {
    c.fillRect(8, 6, 176, 1.6)
    c.fillRect(8, 41, 176, 1.6)
    face = "bold 29px Georgia,serif"
  } else if (style === "monogram") {
    c.beginPath()
    c.ellipse(96, 24, 89, 22, 0, 0, Math.PI * 2)
    c.stroke()
    face = "italic 900 45px Arial,sans-serif"
    w = 140
  } else if (style === "directory") {
    c.fillRect(0, 43, 192, 5)
    c.fillRect(5, 6, 2, 31)
    y = 22
    face = "bold 31px Arial,sans-serif"
  } else if (style === "earth") {
    c.fillStyle = "#1248a1"
    c.fillRect(0, 0, width, height)
    c.fillStyle = hex(ink)
    face = "bold 38px Arial,sans-serif"
  }
  const lines = text.split("\n")
  if (lines.length > 1) {
    h = 38 / lines.length
    face = "bold " + Math.round(h) + "px Arial,sans-serif"
  }
  c.font = face
  lines.forEach((line, i) => {
    const dy = y + (i - (lines.length - 1) * 0.5) * h
    if (line === "SM") {
      c.save()
      c.font = "italic 900 38px Arial,sans-serif"
      c.translate(96, 25)
      c.scale(2.16, 0.85)
      c.fillText("SM", 0, 0)
      c.restore()
    } else if (line === "MALL OF ASIA") {
      c.fillStyle = "#0a3698"
      c.font = "900 32px Arial,sans-serif"
      c.fillText("MALL OF", 58, dy, 104)
      c.fillStyle = "#eb4724"
      c.font = "italic 900 38px Arial,sans-serif"
      c.fillText("ASIA", 147, dy - 1, 72)
    } else if (line === "MOA Sky") {
      c.fillStyle = "#fff8f7"
      c.font = "bold 38px Arial,sans-serif"
      c.fillText("MOA", 58, dy, 92)
      c.fillStyle = "#ffde5b"
      c.font = "italic bold 38px Georgia,serif"
      c.fillText("Sky", 144, dy, 68)
    } else c.fillText(line, x, dy, w)
  })
  c.restore()
}

export function lettering(scene: Scene) {
  const engine = scene.getEngine() as ThinEngine
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext("2d", { willReadFrequently: true })!
  const texture = RawTexture.CreateRGBATexture(
    null,
    width * columns,
    height * rows,
    scene,
    false,
    false,
    Constants.TEXTURE_BILINEAR_SAMPLINGMODE,
  )
  texture.name = "Bay City lettering"
  let last = 0
  const restored = engine.onContextRestoredObservable.add(() => {
    last = 0
  })
  scene.onDisposeObservable.addOnce(() => engine.onContextRestoredObservable.remove(restored))
  function flush() {
    const internal = texture.getInternalTexture()
    if (!internal || last === plates.length) return
    while (last < plates.length) {
      artwork(c, plates[last])
      const data = c.getImageData(0, 0, width, height).data
      engine.updateTextureData(
        internal,
        new Uint8Array(data.buffer),
        width * (last % columns),
        height * Math.floor(last / columns),
        width,
        height,
      )
      last++
    }
  }
  return { texture, flush }
}
