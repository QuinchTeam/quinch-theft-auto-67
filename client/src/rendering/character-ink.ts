import type { Camera } from "@babylonjs/core/Cameras/camera.js"
import { Constants } from "@babylonjs/core/Engines/constants.js"
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js"
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture.js"
import { Color4 } from "@babylonjs/core/Maths/math.color.js"
import { Vector2 } from "@babylonjs/core/Maths/math.vector.js"
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh.js"
import type { Scene } from "@babylonjs/core/scene.js"
import { Geometry } from "./geometry.js"

// Only dress and face meshes belong to the ink pass. Weapons, sparks and
// projectiles share their paint material but still draw directly into the world.
const layers = new WeakMap<Scene, Set<AbstractMesh>>()
const parts = new WeakMap<AbstractMesh, number>()

export function inkPart(mesh: AbstractMesh, fine = false) {
  parts.set(mesh, fine ? 2 : 1)
  const layer = layers.get(mesh.getScene())
  if (!layer) return
  mesh.layerMask = 0
  layer.add(mesh)
  mesh.onDisposeObservable.addOnce(() => layer.delete(mesh))
}

export function bindInk(material: ShaderMaterial) {
  material.setFloat("inkPart", 0)
  material.onBindObservable.add((mesh) => {
    material.getEffect().setFloat("inkPart", parts.get(mesh) ?? 0)
  })
}

const vertex = `
  precision highp float;
  attribute vec3 position;
  varying vec2 uv;
  void main() {
    uv = .5 + .5 * position.xy;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`

// A single depth-aware contour around the assembled, posed model. A shell
// per mesh would put heavy black rings around every button and strand of hair.
const fragment = `
  precision highp float;
  varying vec2 uv;
  uniform sampler2D paint, depthMap;
  uniform vec2 texel, clip;
  uniform float studio, stroke;

  float depthAt(vec2 p) {
    return texture2D(depthMap, p).r;
  }
  float metres(float d) {
    if (studio > .5) return mix(clip.x, clip.y, d);
    return clip.x * clip.y / (clip.y - d * (clip.y - clip.x));
  }
  float nearestDepth(vec2 p, vec2 r) {
    return min(min(depthAt(p + vec2(r.x, 0.)), depthAt(p - vec2(r.x, 0.))),
               min(depthAt(p + vec2(0., r.y)), depthAt(p - vec2(0., r.y))));
  }
  void probe(vec2 p, inout vec2 closest, inout float depth) {
    float sampleDepth = depthAt(p);
    if (sampleDepth < depth) {
      closest = p;
      depth = sampleDepth;
    }
  }
  float value(vec3 c) { return dot(c, vec3(.25,.55,.2)); }
  float neighborLight(vec2 p) {
    return value(texture2D(paint, p).rgb);
  }
  // Each bilinear alpha lookup covers a 2x2 block. Four blocks cover all
  // twelve possible stroke neighbors, cheaply rejecting empty scenery.
  bool emptyNeighborhood(vec2 p) {
    vec2 a = texel * vec2(.5, 1.5), b = texel * vec2(1.5, -.5);
    return texture2D(paint, p+a).a + texture2D(paint, p-a).a
         + texture2D(paint, p+b).a + texture2D(paint, p-b).a == 0.;
  }
  void main() {
    // Sample the face at twice the cloth resolution. The world already has
    // a low-resolution drawing buffer, so keep every available pixel there.
    vec2 p = uv;
    vec2 cell = texel;
    if (studio > .5) {
      vec2 coarse = (floor(uv / (2. * texel)) * 2. + .5) * texel;
      float part = texture2D(paint, coarse).a;
      if (part < .25 || part > .75) {
        cell *= 2.;
        p = coarse;
      }
    }
    float d = depthAt(p);
    vec3 ink = vec3(.036, .032, .089);
    if (d >= 1.) {
      if (studio < .5 && emptyNeighborhood(p)) discard;
      // Extend a filled pixel's depth into the outline. Foreground scenery
      // can occlude even the ink on the far side of a wall.
      vec2 closest = p;
      float nearEdge = 1.;
      vec2 x = vec2(cell.x,0.), y = vec2(0.,cell.y);
      probe(p+x, closest, nearEdge);
      probe(p-x, closest, nearEdge);
      probe(p+y, closest, nearEdge);
      probe(p-y, closest, nearEdge);
      if (nearEdge >= 1.) {
        probe(p+x+y, closest, nearEdge);
        probe(p+x-y, closest, nearEdge);
        probe(p-x+y, closest, nearEdge);
        probe(p-x-y, closest, nearEdge);
        probe(p+2.*x, closest, nearEdge);
        probe(p-2.*x, closest, nearEdge);
        probe(p+2.*y, closest, nearEdge);
        probe(p-2.*y, closest, nearEdge);
        if (nearEdge >= 1. || (studio < .5 && metres(nearEdge) > stroke)) discard;
      }
      gl_FragDepthEXT = nearEdge;
      vec4 neighbor = texture2D(paint, closest);
      float fade = studio > .5 ? 0. : smoothstep(12., 50., metres(nearEdge));
      gl_FragColor = vec4(mix(ink, neighbor.rgb, fade), studio > .5 ? 1. : neighbor.a);
      return;
    }
    gl_FragDepthEXT = d;
    vec4 sampleColor = texture2D(paint, p);
    float a = studio > .5 ? 1. : sampleColor.a;
    vec3 color = sampleColor.rgb / max(.05, a);
    float lightest = value(color);
    if (studio > .5 && cell.x > texel.x) {
      // Group four cloth samples per cell. A single point would make chains
      // and piping alternate between solid lines and gaps on every turn.
      vec4 right = texture2D(paint, p + vec2(texel.x,0.));
      vec4 up = texture2D(paint, p + vec2(0.,texel.y));
      vec4 corner = texture2D(paint, p + texel);
      vec3 mean = (color + right.rgb + up.rgb + corner.rgb) * .25;
      vec3 glint = max(max(color, right.rgb), max(up.rgb, corner.rgb));
      lightest = value(glint);
      color = mix(mean, glint, smoothstep(.55,.85,lightest) * .58);
      color = floor(color * 44. + .5) / 44.;
    }
    // Stroke the far side of a depth break only, leaving the leading edge
    // of the closer arm, jaw or lock of hair intact.
    float gap = metres(d) - metres(nearestDepth(p, cell));
    float edge = smoothstep(.024, .064, gap);
    float light = max(max(neighborLight(p + vec2(cell.x,0.)),neighborLight(p - vec2(cell.x,0.))),
                      max(neighborLight(p + vec2(0.,cell.y)),neighborLight(p - vec2(0.,cell.y))));
    float seam = smoothstep(.14, .36, light - lightest);
    color = mix(color, ink, max(.8 * edge, .45 * seam));
    gl_FragColor = vec4(color, a);
  }
`

// Reuse one offscreen surface for the four consecutive portrait viewports.
// In the world its dimensions match the camera, including the sight fade.
export function characterInk(scene: Scene, studio = false) {
  const engine = scene.getEngine()
  const caps = engine.getCaps()
  // Babylon 9 requests a sized DEPTH_COMPONENT16 texture on WebGL 1.
  // Even with WEBGL_depth_texture, that leaves the ink target incomplete.
  // Keep the meshes in the normal scene pass on those devices.
  if (engine.version === 1 || !caps.depthTextureExtension || !caps.fragmentDepthSupported) return
  const members = new Set<AbstractMesh>()
  layers.set(scene, members)
  const target = new RenderTargetTexture("character paint", 1, scene, {
    // World samples fall exactly on texel centers except for the coverage
    // check. The portrait target scales to its card and needs hard edges.
    samplingMode: studio ? Constants.TEXTURE_NEAREST_SAMPLINGMODE : Constants.TEXTURE_BILINEAR_SAMPLINGMODE,
  })
  target.clearColor = new Color4(0, 0, 0, 0)
  target.ignoreCameraViewport = true
  target.wrapU = target.wrapV = Constants.TEXTURE_CLAMP_ADDRESSMODE
  target.renderParticles = false
  const visible: AbstractMesh[] = []
  target.getCustomRenderList = () => {
    visible.length = 0
    const camera = scene.activeCamera!
    for (const mesh of members) {
      if (mesh.isVisible && mesh.isEnabled() && camera.isInFrustum(mesh)) visible.push(mesh)
    }
    return visible
  }
  const material = new ShaderMaterial("character ink", scene, { vertexSource: vertex, fragmentSource: fragment }, {
    attributes: ["position"],
    uniforms: ["texel", "clip", "studio", "stroke"],
    samplers: ["paint", "depthMap"],
  })
  material.setTexture("paint", target)
  material.setFloat("studio", Number(studio))
  const clip = Vector2.Zero()
  material.setVector2("clip", clip)
  material.setVector2("texel", Vector2.One())
  material.onBindObservable.add(() => material.getEffect().setDepthStencilTexture("depthMap", target))
  material.backFaceCulling = false
  material.forceDepthWrite = true
  const g = new Geometry()
  g.point(-1, -1, 0, 0)
  g.point(3, -1, 0, 0)
  g.point(-1, 3, 0, 0)
  g.indices.push(0, 1, 2)
  const screen = g.mesh("character ink", material)
  screen.alwaysSelectAsActiveMesh = true
  screen.alphaIndex = -1
  screen.isVisible = false
  scene.onBeforeCameraRenderObservable.add((camera) => {
    screen.isVisible = camera.customRenderTargets.includes(target)
    clip.set(camera.minZ, camera.maxZ)
    // Drop to one pixel once the projected figure is under 180 pixels tall.
    material.setFloat("stroke", engine.getRenderHeight() / (180 * Math.tan(camera.fov / 2)))
  })
  scene.onAfterCameraRenderObservable.add(() => { screen.isVisible = false })
  return {
    attach(camera: Camera) {
      camera.customRenderTargets.push(target)
    },
    resize(width: number, height: number) {
      if (width < 1 || height < 1) return
      const size = target.getSize()
      if (size.width === width && size.height === height && target.depthStencilTexture) return
      target.resize({ width, height })
      target.createDepthStencilTexture(0, false)
      material.setVector2("texel", new Vector2(1 / width, 1 / height))
    },
    fade(active: boolean) {
      material.alpha = active ? .99 : 1
    },
  }
}
