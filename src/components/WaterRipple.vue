<script setup lang="ts">
// Full-width 3D water surface behind the Welcome hero.
//
// A height field is simulated on the GPU (wave equation, ping-pong textures), then drawn
// as a lit, refracting water surface seen at an angle: a perspective tilt makes ripples
// near the bottom of the screen look closer and bigger than those near the top.
// The pointer and random "rain" drops disturb the surface.
//
// Falls back to nothing (the page's plain background) when WebGL2 or float render
// targets are missing, and stays off when the OS asks for reduced motion.
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    /** How strongly the surface leans away from the viewer: 0 = seen from straight above. */
    tilt?: number
    /** Average seconds between random drops. 0 turns them off. */
    rainEvery?: number
  }>(),
  { tilt: 0.9, rainEvery: 0.9 },
)

const canvas = ref<HTMLCanvasElement | null>(null)

// One simulation cell covers this many CSS pixels; wave speed scales with it.
const CELL_PX = 4
const MAX_SIM_CELLS = 480
// Simulation steps per second, whatever the display refresh rate.
const STEPS_PER_SECOND = 60
const MAX_DPR = 1.5

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`

// r = height, g = vertical velocity.
const UPDATE_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uState;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec4 s = texture(uState, vUv);
  float avg = (
    texture(uState, vUv + vec2(uTexel.x, 0.0)).r +
    texture(uState, vUv - vec2(uTexel.x, 0.0)).r +
    texture(uState, vUv + vec2(0.0, uTexel.y)).r +
    texture(uState, vUv - vec2(0.0, uTexel.y)).r
  ) * 0.25;
  s.g += (avg - s.r) * 2.0;
  s.g *= 0.986;
  s.r += s.g;
  s.r *= 0.998;
  outColor = s;
}`

const DROP_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uState;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uStrength;
uniform float uAspect;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec4 s = texture(uState, vUv);
  float d = length((vUv - uCenter) * vec2(uAspect, 1.0));
  float drop = max(0.0, 1.0 - d / uRadius);
  drop = 0.5 - cos(drop * 3.14159265) * 0.5;
  s.r += drop * uStrength;
  outColor = s;
}`

const RENDER_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uState;
uniform vec2 uTexel;
uniform float uAspect;
uniform float uTilt;
in vec2 vUv;
out vec4 outColor;

// Screen -> point on the tilted water plane (both 0..1, y up).
vec2 toPlane(vec2 uv) {
  float t = uTilt;
  float s = uv.y;
  float v = s * (1.0 + t) / (1.0 + t * s);
  float w = (1.0 + t * s) / (1.0 + t);
  return vec2(0.5 + (uv.x - 0.5) * w, v);
}

// Pool floor seen through the water: soft gradient and tile lines.
vec3 poolFloor(vec2 p) {
  vec3 nearCol = vec3(0.78, 0.89, 0.98);
  vec3 farCol = vec3(0.93, 0.965, 0.995);
  vec3 col = mix(nearCol, farCol, smoothstep(0.0, 1.0, p.y));

  vec2 q = p * vec2(uAspect, 1.0) * 6.0;
  vec2 g = abs(fract(q) - 0.5);
  float edge = 0.5 - max(g.x, g.y);
  float aa = fwidth(edge) * 1.5;
  float line = 1.0 - smoothstep(0.0, aa + 0.012, edge);
  col = mix(col, vec3(0.62, 0.79, 0.94), line * 0.35);
  return col;
}

void main() {
  vec2 p = toPlane(vUv);

  float hx = texture(uState, p + vec2(uTexel.x, 0.0)).r - texture(uState, p - vec2(uTexel.x, 0.0)).r;
  float hy = texture(uState, p + vec2(0.0, uTexel.y)).r - texture(uState, p - vec2(0.0, uTexel.y)).r;
  vec3 n = normalize(vec3(-hx * 3.0, -hy * 3.0, 1.0));

  // Bend the view of the floor through the surface.
  vec3 col = poolFloor(p + n.xy * 0.035);

  // Light from the top left: slopes facing it brighten, slopes facing away darken.
  vec3 L = normalize(vec3(-0.35, 0.55, 0.75));
  float shade = dot(n, L) - L.z;
  col += shade * vec3(0.55, 0.6, 0.65);

  // Viewer looks down and into the screen, so highlights sit where waves face back.
  vec3 V = normalize(vec3(0.0, -0.45, 1.0));
  float spec = pow(max(dot(reflect(-L, n), V), 0.0), 70.0);
  col += spec * 0.75;

  // Haze toward the far edge for depth.
  col = mix(col, vec3(0.96, 0.975, 0.99), smoothstep(0.35, 1.0, vUv.y) * 0.45);

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`

let gl: WebGL2RenderingContext | null = null
let raf = 0
let cleanup: (() => void) | null = null

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const el = canvas.value
  if (!el) return
  cleanup = start(el)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  cleanup?.()
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  gl = null
})

function start(el: HTMLCanvasElement): (() => void) | null {
  gl = el.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false })
  if (!gl) return null
  const g = gl
  if (!g.getExtension('EXT_color_buffer_float') && !g.getExtension('EXT_color_buffer_half_float')) {
    return null
  }

  const quad = g.createBuffer()
  g.bindBuffer(g.ARRAY_BUFFER, quad)
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)

  const update = program(g, UPDATE_FRAG)
  const drop = program(g, DROP_FRAG)
  const render = program(g, RENDER_FRAG)
  if (!update || !drop || !render) return null

  // ---------- Sizing: span the whole viewport width, not just the centred column ----------

  const host = el.parentElement!
  let simW = 0
  let simH = 0
  let targets: { tex: WebGLTexture; fb: WebGLFramebuffer }[] = []
  let front = 0

  function layout() {
    const hostRect = host.getBoundingClientRect()
    const vw = document.documentElement.clientWidth
    el.style.left = `${-hostRect.left}px`
    el.style.width = `${vw}px`

    const cssW = vw
    const cssH = host.clientHeight
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
    el.width = Math.max(1, Math.round(cssW * dpr))
    el.height = Math.max(1, Math.round(cssH * dpr))

    const scale = Math.max(CELL_PX, cssW / MAX_SIM_CELLS)
    const w = Math.max(16, Math.round(cssW / scale))
    const h = Math.max(16, Math.round(cssH / scale))
    if (w !== simW || h !== simH) {
      simW = w
      simH = h
      for (const t of targets) {
        g.deleteTexture(t.tex)
        g.deleteFramebuffer(t.fb)
      }
      targets = [makeTarget(g, w, h), makeTarget(g, w, h)]
      front = 0
    }
  }

  layout()
  if (targets.some((t) => !t.fb)) return null
  g.bindFramebuffer(g.FRAMEBUFFER, targets[0]!.fb)
  if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) return null
  el.classList.add('is-ready')

  const resizeObserver = new ResizeObserver(layout)
  resizeObserver.observe(host)
  resizeObserver.observe(document.documentElement)

  // ---------- Passes ----------

  function bindQuad(p: WebGLProgram) {
    g.useProgram(p)
    const loc = g.getAttribLocation(p, 'aPos')
    g.bindBuffer(g.ARRAY_BUFFER, quad)
    g.enableVertexAttribArray(loc)
    g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0)
  }

  function simPass(p: WebGLProgram, setUniforms: () => void) {
    const src = targets[front]!
    const dst = targets[1 - front]!
    bindQuad(p)
    g.bindFramebuffer(g.FRAMEBUFFER, dst.fb)
    g.viewport(0, 0, simW, simH)
    g.activeTexture(g.TEXTURE0)
    g.bindTexture(g.TEXTURE_2D, src.tex)
    g.uniform1i(g.getUniformLocation(p, 'uState'), 0)
    setUniforms()
    g.drawArrays(g.TRIANGLES, 0, 3)
    front = 1 - front
  }

  function addDrop(x: number, y: number, radius: number, strength: number) {
    simPass(drop!, () => {
      g.uniform2f(g.getUniformLocation(drop!, 'uCenter'), x, y)
      g.uniform1f(g.getUniformLocation(drop!, 'uRadius'), radius)
      g.uniform1f(g.getUniformLocation(drop!, 'uStrength'), strength)
      g.uniform1f(g.getUniformLocation(drop!, 'uAspect'), simW / simH)
    })
  }

  function step() {
    simPass(update!, () => {
      g.uniform2f(g.getUniformLocation(update!, 'uTexel'), 1 / simW, 1 / simH)
    })
  }

  function draw() {
    bindQuad(render!)
    g.bindFramebuffer(g.FRAMEBUFFER, null)
    g.viewport(0, 0, el.width, el.height)
    g.activeTexture(g.TEXTURE0)
    g.bindTexture(g.TEXTURE_2D, targets[front]!.tex)
    g.uniform1i(g.getUniformLocation(render!, 'uState'), 0)
    g.uniform2f(g.getUniformLocation(render!, 'uTexel'), 1 / simW, 1 / simH)
    g.uniform1f(g.getUniformLocation(render!, 'uAspect'), simW / simH)
    g.uniform1f(g.getUniformLocation(render!, 'uTilt'), props.tilt)
    g.drawArrays(g.TRIANGLES, 0, 3)
  }

  // ---------- Input: screen point -> point on the tilted plane (same maths as the shader) ----------

  function toPlane(clientX: number, clientY: number): [number, number] | null {
    const r = el.getBoundingClientRect()
    const u = (clientX - r.left) / r.width
    const s = 1 - (clientY - r.top) / r.height
    if (u < 0 || u > 1 || s < 0 || s > 1) return null
    const t = props.tilt
    const v = (s * (1 + t)) / (1 + t * s)
    const w = (1 + t * s) / (1 + t)
    return [0.5 + (u - 0.5) * w, v]
  }

  let lastX = -1e9
  let lastY = -1e9
  function onPointerMove(e: PointerEvent) {
    if (Math.hypot(e.clientX - lastX, e.clientY - lastY) < 10) return
    lastX = e.clientX
    lastY = e.clientY
    const p = toPlane(e.clientX, e.clientY)
    if (p) addDrop(p[0], p[1], 0.025, 0.02)
  }
  function onPointerDown(e: PointerEvent) {
    const p = toPlane(e.clientX, e.clientY)
    if (p) addDrop(p[0], p[1], 0.05, 0.12)
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerdown', onPointerDown, { passive: true })

  // Only animate while the hero is on screen.
  let visible = true
  const io = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    if (visible && !raf) {
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
  })
  io.observe(el)

  // ---------- Loop ----------

  let last = performance.now()
  let acc = 0
  let nextRain = 0.3

  function frame(now: number) {
    raf = 0
    if (!visible) return
    const dt = Math.min((now - last) / 1000, 0.1)
    last = now

    if (props.rainEvery > 0) {
      nextRain -= dt
      if (nextRain <= 0) {
        nextRain = props.rainEvery * (0.4 + Math.random() * 1.2)
        addDrop(Math.random(), Math.random(), 0.02 + Math.random() * 0.03, 0.06 + Math.random() * 0.08)
      }
    }

    acc += dt * STEPS_PER_SECOND
    while (acc >= 1) {
      step()
      acc -= 1
    }
    draw()
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)

  return () => {
    resizeObserver.disconnect()
    io.disconnect()
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerdown', onPointerDown)
  }
}

function program(g: WebGL2RenderingContext, fragSrc: string): WebGLProgram | null {
  const vs = shader(g, g.VERTEX_SHADER, VERT)
  const fs = shader(g, g.FRAGMENT_SHADER, fragSrc)
  if (!vs || !fs) return null
  const p = g.createProgram()
  g.attachShader(p, vs)
  g.attachShader(p, fs)
  g.linkProgram(p)
  if (!g.getProgramParameter(p, g.LINK_STATUS)) {
    console.warn('WaterRipple: link failed', g.getProgramInfoLog(p))
    return null
  }
  return p
}

function shader(g: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const s = g.createShader(type)!
  g.shaderSource(s, src)
  g.compileShader(s)
  if (!g.getShaderParameter(s, g.COMPILE_STATUS)) {
    console.warn('WaterRipple: compile failed', g.getShaderInfoLog(s))
    return null
  }
  return s
}

function makeTarget(g: WebGL2RenderingContext, w: number, h: number) {
  const tex = g.createTexture()
  g.bindTexture(g.TEXTURE_2D, tex)
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.HALF_FLOAT, null)
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR)
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
  const fb = g.createFramebuffer()
  g.bindFramebuffer(g.FRAMEBUFFER, fb)
  g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0)
  g.clearColor(0, 0, 0, 0)
  g.clear(g.COLOR_BUFFER_BIT)
  return { tex, fb }
}
</script>

<template>
  <canvas ref="canvas" class="water" aria-hidden="true"></canvas>
</template>

<style scoped>
.water {
  position: absolute;
  top: 0;
  height: 100%;
  z-index: -1;
  display: block;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.8s ease;
  /* Melt into the page background below the hero. */
  -webkit-mask-image: linear-gradient(to bottom, #000 75%, transparent);
  mask-image: linear-gradient(to bottom, #000 75%, transparent);
}

.water.is-ready {
  opacity: 1;
}
</style>
