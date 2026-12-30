import { expect, test } from "@playwright/test"
import { terrainOcclusion } from "../client/src/world/terrain/occlusion.js"

test("only nearby concave ground loses skylight, independently of projection", async ({ page }) => {
  // Compile the production function. The null engine cannot evaluate derivatives.
  const samples = await page.evaluate((occlusion) => {
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = 32
    const gl = canvas.getContext("webgl2")!
    const program = gl.createProgram()!
    function attach(kind: number, source: string) {
      const shader = gl.createShader(kind)!
      gl.shaderSource(shader, "#version 300 es\n" + source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader)!)
      gl.attachShader(program, shader)
    }
    attach(gl.VERTEX_SHADER, `
      void main(){
        vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
        gl_Position=vec4(2.*p-1.,0.,1.);
      }`)
    attach(gl.FRAGMENT_SHADER, `
      precision highp float;
      uniform mat2 basis;
      uniform vec2 bend;
      uniform float radius;
      out vec4 result;
      ${occlusion}
      void main(){
        vec2 uv=(gl_FragCoord.xy-16.)*.01;
        vec2 ground=basis*uv/(1.+.6*uv.x);
        vec2 normal=vec2(.4,-.2)-ground*bend;
        result=vec4(terrainOcclusion(ground,normal,vec2(radius,0.)),0.,0.,1.);
      }`)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program)!)
    gl.useProgram(program)
    function sample(x: number, z: number, radius = 0, basis = [1, 0, 0, 1]) {
      gl.uniformMatrix2fv(gl.getUniformLocation(program, "basis"), false, basis)
      gl.uniform2f(gl.getUniformLocation(program, "bend"), x, z)
      gl.uniform1f(gl.getUniformLocation(program, "radius"), radius)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      const pixel = new Uint8Array(4)
      gl.readPixels(16, 16, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      return pixel[0]
    }
    return {
      flat: sample(0, 0), crest: sample(-1, -1), edge: sample(1, 1, 20),
      degenerate: sample(1, 1, 0, [0, 0, 0, 0]),
      bank: sample(.28, 0), tilted: sample(.28, 0, 0, [.6, 2, 4, -.7]),
      deep: sample(1, 1, 10), fading: sample(1, 1, 15),
    }
  }, terrainOcclusion)
  expect([samples.flat, samples.crest, samples.edge, samples.degenerate]).toEqual([0, 0, 0, 0])
  expect(samples.bank).toBeGreaterThan(0)
  expect(Math.abs(samples.bank - samples.tilted)).toBeLessThanOrEqual(1)
  expect(samples.deep).toBeGreaterThan(samples.bank)
  expect(samples.deep).toBeLessThanOrEqual(55)
  expect(Math.abs(samples.deep / 2 - samples.fading)).toBeLessThanOrEqual(1)
})
