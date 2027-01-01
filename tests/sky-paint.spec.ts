import { expect, test } from "@playwright/test"
import { common } from "../client/src/rendering/shaders.js"
import { skyFragment } from "../client/src/world/atmosphere/sky.js"

test("production sky shader renders meteors, cloud occlusion, twinkle and dawn/evening paint", async ({
  page,
}) => {
  const frames = await page.evaluate(
    ({ common, fragment }) => {
      const canvas = document.createElement("canvas")
      canvas.width = 128
      canvas.height = 64
      const gl = canvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: true })!
      if (!gl) throw Error("WebGL unavailable")
      const program = gl.createProgram()!
      function attach(kind: number, source: string) {
        const shader = gl.createShader(kind)!
        gl.shaderSource(shader, source)
        gl.compileShader(shader)
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader)!)
        gl.attachShader(program, shader)
      }
      attach(
        gl.VERTEX_SHADER,
        `
      attribute vec2 position;
      varying vec3 vPosition;
      varying vec3 bearing;
      void main() {
        vPosition = normalize(vec3(position.x*.62, position.y*.62+.12, 1.));
        bearing = vec3(0.,1.,0.);
        gl_Position = vec4(position,0.,1.);
      }`,
      )
      attach(gl.FRAGMENT_SHADER, `${common}\n${fragment}`)
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program)!)
      gl.useProgram(program)
      const buffer = gl.createBuffer()!
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
      const position = gl.getAttribLocation(program, "position")
      gl.enableVertexAttribArray(position)
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

      const texture = gl.createTexture()!
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
      gl.uniform1i(gl.getUniformLocation(program, "cloudMap"), 0)

      function uniform1(name: string, value: number) {
        gl.uniform1f(gl.getUniformLocation(program, name), value)
      }
      function uniform3(name: string, value: number[]) {
        gl.uniform3fv(gl.getUniformLocation(program, name), value)
      }
      function uniform4(name: string, value: number[]) {
        gl.uniform4fv(gl.getUniformLocation(program, name), value)
      }
      function cloud(covered: boolean) {
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          1,
          1,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          new Uint8Array(covered ? [255, 220, 0, 0] : [0, 0, 0, 0]),
        )
      }
      uniform3("cameraPosition", [90000, 5, 90000])
      uniform4("waterFog", [0, 0, 0, 0])
      uniform3("solar", [0.8, 0.3, 0.52])
      uniform3("sun", [0.8, 0.3, 0.52])
      uniform3("haze", [0.55, 0.56, 0.7])
      uniform3("keyTone", [1, 1, 1])
      uniform3("fillTone", [1, 1, 1])
      uniform3("shadowGrade", [0, 0, 0])
      uniform3("highlightGrade", [0, 0, 0])
      uniform3("film", [0, 0, 0])
      // Aim a real rendered head/tail at the central pixel's production ray.
      const head = [0, 0.1191, 0.9929]
      const tail = [0, 0.9929, -0.1191]
      function draw(cycle: number[], time: number, meteor: boolean, covered: boolean) {
        uniform4("cycle", cycle)
        uniform1("time", time)
        uniform4("meteorHead", [...head, meteor ? 1 : 0])
        uniform4("meteorTrail", [...tail, 0.34])
        cloud(covered)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        const data = new Uint8Array(canvas.width * canvas.height * 4)
        gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, data)
        return data
      }
      const night = [0, 0, 1, 0]
      const meteorOff = draw(night, 4.2, false, false)
      const meteorOn = draw(night, 4.2, true, false)
      const coveredOff = draw(night, 4.2, false, true)
      const coveredOn = draw(night, 4.2, true, true)
      const twinkleA = draw(night, 2.1, false, false)
      const twinkleB = draw(night, 3.4, false, false)
      const daytimeOff = draw([1, 0, 0, 0], 4.2, false, false)
      const daytimeOn = draw([1, 0, 0, 0], 4.2, true, false)
      const dawn = draw([0, 1, 0, 1], 1, false, true)
      const evening = draw([0, 1, 0, 0], 1, false, true)
      function difference(a: Uint8Array, b: Uint8Array) {
        let changed = 0,
          energy = 0
        for (let i = 0; i < a.length; i += 4) {
          const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])
          if (d > 3) changed++
          energy += d
        }
        return { changed, energy }
      }
      return {
        meteor: difference(meteorOff, meteorOn),
        cloudedMeteor: difference(coveredOff, coveredOn),
        twinkle: difference(twinkleA, twinkleB),
        dayMeteor: difference(daytimeOff, daytimeOn),
        twilight: difference(dawn, evening),
      }
    },
    { common, fragment: skyFragment },
  )

  expect(frames.meteor.changed).toBeGreaterThan(0)
  expect(frames.cloudedMeteor.energy).toBeLessThan(frames.meteor.energy * 0.25)
  expect(frames.twinkle.changed).toBeGreaterThan(0)
  expect(frames.dayMeteor.energy).toBe(0)
  expect(frames.twilight.energy).toBeGreaterThan(1000)
})
