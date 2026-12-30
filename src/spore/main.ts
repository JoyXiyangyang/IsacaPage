import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { Bay, bloom, ledge, notebook, ground, trunks, onRock, discovery, type Cue } from './bay'
import { scientist } from './scientist'
import { forest } from './forest'
import { wildlife } from './sky-life'
import { world } from './world'
import { clamp, distance } from '../terrain'
import { V } from './forms'

const $ = (id: string) => document.getElementById(id)!
const canvas = $('bay') as HTMLCanvasElement
const book = notebook(),
  s = new Bay(book)
const keys = new Set<string>(),
  press = new Set<string>()
let mode: 'play' | 'pause' | 'journal' = 'play'
let manual = false,
  hidden = false,
  drag = false,
  zoom = 4.5,
  ready = false
let time = performance.now(),
  frames = 0,
  acc = 0
let context: AudioContext | undefined
function audio() {
  if (!book.data.muted && window.AudioContext) {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume()
  }
}
function sound(name: Cue) {
  if (!context || book.data.muted) return
  const ctx = context,
    t = ctx.currentTime,
    step = name === 'land' || name === 'step'
  const node = ctx.createOscillator(),
    amp = ctx.createGain()
  node.frequency.value = step ? 113 : name === 'brush' ? 1060 : name === 'touch' ? 490 : 735
  node.frequency.exponentialRampToValueAtTime(
    step ? 36 : name === 'brush' ? 1870 : name === 'touch' ? 630 : 410,
    t + (step ? 0.082 : 1.2),
  )
  amp.gain.setValueAtTime(0, t)
  amp.gain.linearRampToValueAtTime(step ? 0.025 : 0.039, t + (step ? 0.008 : 0.12))
  amp.gain.exponentialRampToValueAtTime(0.00001, t + (step ? 0.11 : 1.52))
  node.connect(amp)
  amp.connect(ctx.destination)
  node.start()
  node.stop(t + 1.6)
}
s.cue = sound
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(51, 1, 0.035, 230)
let renderer: T.WebGLRenderer, composer: EffectComposer
const update: ((s: Bay) => void)[] = []
function resize() {
  if (!composer) return
  const w = innerWidth,
    h = innerHeight
  renderer.setPixelRatio(devicePixelRatio)
  renderer.setSize(w, h, false)
  composer.setPixelRatio(devicePixelRatio)
  composer.setSize(w, h)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  if (ready && mode !== 'play') draw()
}
const anchor = V(0, 0, 0),
  back = V(0, 0, 0)
let followHeight = s.y,
  followTime = 0,
  armLength = zoom
function follow() {
  const yaw = s.yaw,
    cs = Math.cos(yaw),
    sn = Math.sin(yaw)
  const elapsed = s.time - followTime
  followTime = s.time
  const blend = 1 - Math.exp(-elapsed * 13)
  const nearRock = onRock(s.x, s.z, 1.64)
  followHeight += (s.y - followHeight) * blend
  const weight = nearRock
    ? clamp((2.11 - Math.abs(s.z)) / 0.76, 0, 1) * clamp((3.18 - Math.abs(s.x - ledge.x)) / 0.85, 0, 1)
    : 0
  const pitch = s.pitch - weight * clamp(0.17 + s.pitch, 0, 0.21)
  back.set(-sn * Math.cos(pitch), -Math.sin(pitch), cs * Math.cos(pitch))
  // Keep the player between the camera and the obstacle. Recenter the shoulder as the boom retracts.
  anchor.set(s.x, followHeight + 1.44, s.z)
  let fit = zoom
  for (let d = 0.15; d <= zoom; d += 0.095) {
    const shift = Math.min(0.93, d * 0.24)
    const x = anchor.x + d * back.x + cs * shift,
      y = anchor.y + d * back.y,
      z = anchor.z + d * back.z + sn * shift
    if (
      ground(x, z) + 0.23 > y ||
      y < 0.18 ||
      (onRock(x, z, 0.2) && y < ledge.top + 0.22) ||
      trunks.some(([a, b, r]) => distance(x, z, a, b) < r + 0.065)
    ) {
      fit = Math.max(0.6, d - 0.22)
      break
    }
  }
  armLength = Math.min(fit, armLength + (fit - armLength) * blend)
  const lean = Math.min(0.93, armLength * 0.24)
  camera.position.copy(anchor).addScaledVector(back, armLength)
  camera.position.x += cs * lean
  camera.position.z += sn * lean
  camera.rotation.set(pitch, -yaw, 0, 'YXZ')
}
function hud() {
  $('storage').textContent = book.problem
  $('hud').hidden = hidden || mode !== 'play'
  const key = (k: string) => '<kbd>' + k + '</kbd>'
  const message = s.action
    ? key('E') + '　' + s.action
    : s.time - s.notice < 4
      ? '发现 · 迟来的回声　' + key('J') + ' 查看手记'
      : s.lowRock
        ? key('Space') + '　翻越低岩'
        : s.time < 9 && distance(s.x, s.z, -2.87, 7.5) < 0.9
          ? 'W A S D　移动　　 拖动鼠标　环视　　 滚轮　拉近'
          : ''
  if ($('prompt').dataset.last !== message) {
    $('prompt').innerHTML = message
    $('prompt').dataset.last = message
  }
}
function draw() {
  if (!ready) return
  for (const f of update) f(s)
  follow()
  hud()
  composer.render(0)
  frames++
}
function step(ms: number) {
  acc += ms
  while (acc >= 1000 / 60 - 1e-7) {
    s.step(1 / 60, keys, press)
    press.clear()
    acc -= 1000 / 60
  }
}
function frame(now: number) {
  if (!manual && ready && mode === 'play' && !document.hidden) {
    step(clamp(now - time, 0, 115))
    draw()
  }
  time = now
  requestAnimationFrame(frame)
}
function menu(next: typeof mode) {
  if (!ready) return
  if (mode === 'play') s.save(true)
  keys.clear()
  press.clear()
  drag = false
  mode = next
  time = performance.now()
  if (next !== 'play' && document.pointerLockElement) document.exitPointerLock()
  $('panel').hidden = next === 'play'
  $('pause').hidden = next !== 'pause'
  $('journal').hidden = next !== 'journal'
  $('empty').hidden = !!book.data.ids.length
  $('page').hidden = !book.data.ids.length
  $('mute').textContent = book.data.muted ? '开启声音' : '静音'
  hud()
}
$('gear').onclick = () => menu('pause')
$('book').onclick = () => menu('journal')
$('close').onclick = $('resume').onclick = () => menu('play')
$('return').onclick = () => {
  s.home()
  zoom = armLength = 4.5
  followHeight = s.y
  menu('play')
  draw()
}
$('mute').onclick = () => {
  book.data.muted = !book.data.muted
  book.persist()
  audio()
  menu('pause')
}
window.addEventListener('keydown', (e) => {
  if (!ready || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  audio()
  if (e.code === 'Escape') {
    menu(mode === 'play' ? 'pause' : 'play')
    return
  }
  if (e.code === 'KeyJ' && mode !== 'pause') {
    menu(mode === 'journal' ? 'play' : 'journal')
    return
  }
  if (e.code === 'KeyF') {
    void (
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    ).catch(() => {})
    return
  }
  if (mode !== 'play') return
  e.preventDefault()
  if (e.code === 'KeyH') {
    hidden = !hidden
    hud()
  }
  keys.add(e.code)
  press.add(e.code)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => {
  keys.clear()
  press.clear()
  drag = false
})
window.addEventListener('pagehide', () => s.save(true))
canvas.onpointerdown = () => {
  drag = true
  audio()
}
window.addEventListener('pointerup', () => {
  drag = false
})
canvas.ondblclick = () => {
  canvas.requestPointerLock?.()?.catch(() => {})
}
window.addEventListener('mousemove', (e) => {
  if (mode !== 'play' || !(drag || document.pointerLockElement === canvas)) return
  s.yaw += e.movementX * 0.004
  s.pitch = clamp(s.pitch - e.movementY * 0.003, -1.16, 1.18)
})
canvas.onwheel = (e) => {
  if (mode === 'play') zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.69, 6.9)
}
window.addEventListener('resize', resize)
window.advanceTime = (ms) => {
  if (!ready) return
  manual = true
  if (mode === 'play') step(clamp(ms, 0, 60000))
  draw()
}
window.render_game_to_text = () =>
  JSON.stringify(
    {
      mode: ready ? mode : 'loading',
      time: s.time,
      axes: 'metres, +x east, +y up, -z north',
      player: { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: s.pitch, state: s.state, speed: s.speed },
      camera: camera.position,
      flower: bloom,
      ledge,
      interaction: s.action,
      wave: s.time - s.wave < 4 ? s.time - s.wave : null,
      response: s.age < 4.4 ? s.age : null,
      journal: book.data.ids.length ? [discovery] : [],
      storage: book.problem,
      frames,
    },
    (_, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v),
  )
function failure() {
  ready = false
  $('loading').hidden = false
  $('loading').textContent = '场景加载失败，请检查 WebGL 2 和硬件加速后刷新重试。'
}
canvas.addEventListener('webglcontextlost', failure)
async function start() {
  renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.17
  composer = new EffectComposer(
    renderer,
    new T.WebGLRenderTarget(innerWidth, innerHeight, { type: T.HalfFloatType, samples: 2 }),
  )
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(new UnrealBloomPass(new T.Vector2(innerWidth, innerHeight), 0.248, 0.365, 0.86))
  composer.addPass(new OutputPass())
  resize()
  update.push(await world(scene), forest(scene), wildlife(scene))
  for (const f of update) f(s)
  // A single local probe for the coat and visor. The lake uses its own live reflection.
  const probe = new T.WebGLCubeRenderTarget(256, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const cube = new T.CubeCamera(0.08, 200, probe)
  cube.position.set(s.x, s.y + 1.55, s.z)
  const water = scene.getObjectByName('湾水')
  if (water) water.visible = false
  cube.update(renderer, scene)
  if (water) water.visible = true
  update.push(scientist(scene, probe.texture))
  ready = true
  draw()
  time = performance.now()
  $('loading').hidden = true
  requestAnimationFrame(frame)
}
void start().catch((e) => {
  console.error(e)
  failure()
})
