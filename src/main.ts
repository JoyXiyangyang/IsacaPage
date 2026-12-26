import { createJournal, titles } from './journal'
import { plate } from './journal/plates'
import { createSave } from './save'
import { Exploration } from './simulation'
import { createView } from './view'
import { surfacesReady } from './surfaces'
import { CoveAudio } from './audio'
import { clamp } from './terrain'

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const canvas = byId<HTMLCanvasElement>('view')
const menu = byId('menu'),
  tools = byId('tools'),
  panel = byId('panel'),
  hud = byId('hud')
const begin = byId<HTMLButtonElement>('start-btn'),
  notice = byId('notice'),
  clue = byId('clue')
const memory = byId('flash')
// Rasterize the watercolor on the title screen. During the glide only fade the cached surface.
function prepareMemory() {
  const painting = new Image()
  const bitmap = document.createElement('canvas')
  bitmap.width = 630
  bitmap.height = 378
  painting.onload = () => {
    const ctx = bitmap.getContext('2d')
    if (!ctx) return
    ctx.drawImage(painting, 0, 0)
    memory.append(bitmap)
  }
  const svg = plate(17).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="630" height="378" ')
  painting.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}
const save = createSave(),
  sim = new Exploration(save),
  sound = new CoveAudio()
sim.sound = (key) => sound.cue(key)
let view: ReturnType<typeof createView>
type Mode = 'title' | 'play' | 'paused' | 'help' | 'journal'
let mode: Mode = 'title',
  low = false,
  manual = false,
  drag = false,
  lastInput = 0
const keys = new Set<string>(),
  pressed = new Set<string>(),
  input = { keys, pressed }
const journal = createJournal(() => switchTo('play'))
const lock = () => {
  try {
    canvas.requestPointerLock?.()?.catch(() => {})
  } catch {
    /* drag to look remains available */
  }
}
const write = (node: HTMLElement, text: string) => {
  if (node.textContent !== text) node.textContent = text
}
function audio() {
  byId('slash').style.display = save.data.muted ? '' : 'none'
  sound.volume(!save.data.muted && mode === 'play')
}
function storage() {
  const box = byId('storage')
  box.hidden = !save.problem
  write(box, save.problem)
}
function switchTo(next: Mode) {
  if (mode === 'play') sim.checkpoint(true)
  if (mode === 'journal') journal.close()
  mode = next
  lastInput = sim.t
  keys.clear()
  pressed.clear()
  drag = false
  menu.hidden = mode !== 'title' && mode !== 'help'
  tools.hidden = mode !== 'title'
  panel.hidden = mode !== 'paused' && mode !== 'help'
  hud.hidden = mode !== 'play'
  if (mode === 'play') {
    ;(document.activeElement as HTMLElement)?.blur()
    sound.start()
    lock()
  } else {
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    if (mode === 'journal') journal.open(save.data.ids)
    if (!panel.hidden) {
      byId('panel-title').textContent = mode === 'help' ? '操作指南' : '旅途小憩'
      byId('resume').textContent = mode === 'help' ? '返回' : '继续探索'
      byId('quit').hidden = byId('return').hidden = mode === 'help'
      byId('resume').focus()
    }
    if (mode === 'title' && !begin.disabled && byId('error').hidden) {
      byId('begin').textContent = '继续探索'
      begin.focus()
    }
  }
  last = performance.now()
  audio()
  storage()
}
function full() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void document.documentElement.requestFullscreen?.().catch(() => sim.say('浏览器未允许全屏'))
}
function mute() {
  save.data.muted = !save.data.muted
  save.persist()
  audio()
  storage()
  if (mode === 'play') sim.say(save.data.muted ? '声音已关闭' : '声音已开启')
}
begin.onclick = () => switchTo('play')
byId('help-btn').onclick = () => switchTo('help')
byId('resume').onclick = () => switchTo(mode === 'help' ? 'title' : 'play')
byId('return').onclick = () => {
  sim.resetPosition(true)
  sim.checkpoint(true)
  switchTo('play')
}
byId('quit').onclick = () => switchTo('title')
byId('sound').onclick = mute
byId('full').onclick = full
let wide = true
function toggleFraming() {
  wide = !wide
  view?.setWide(wide)
  byId('framing').textContent = wide ? '岬角 · 全景 (C)' : '岬角 · 近景 (C)'
}
byId('framing').onclick = toggleFraming
byId('quality').onclick = () => {
  low = !low
  view?.setLow(low)
  byId('quality').textContent = low ? '画质 · 轻盈' : '画质 · 精细'
}
window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  lastInput = sim.t
  const k = event.code
  if (event.repeat) {
    if (mode === 'play' && k === 'Space') event.preventDefault()
    return
  }
  if (k === 'KeyM') mute()
  if (k === 'KeyF') full()
  if (k === 'KeyC' && (mode === 'play' || mode === 'paused' || mode === 'help')) {
    toggleFraming()
    return
  }
  if (k === 'Escape') {
    if (mode === 'play') switchTo('paused')
    else if (mode === 'help') switchTo('title')
    else if (mode === 'journal' || mode === 'paused') switchTo('play')
    return
  }
  if (k === 'KeyJ' && (mode === 'play' || mode === 'journal')) {
    switchTo(mode === 'play' ? 'journal' : 'play')
    return
  }
  if (mode === 'title' && k === 'Enter' && !begin.disabled && document.activeElement === document.body) {
    event.preventDefault()
    begin.click()
    return
  }
  if (mode !== 'play') return
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) event.preventDefault()
  keys.add(k)
  pressed.add(k)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => {
  if (mode === 'play') switchTo('paused')
})
window.addEventListener('pagehide', () => {
  if (mode === 'play') sim.checkpoint(true)
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') switchTo('paused')
})
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && mode === 'play') switchTo('paused')
})
canvas.addEventListener('pointerdown', () => {
  if (mode === 'play') {
    drag = true
    lock()
  }
})
window.addEventListener('pointerup', () => {
  drag = false
})
window.addEventListener('mousemove', (e) => {
  if (mode !== 'play' || sim.scope || (!document.pointerLockElement && !drag)) return
  lastInput = sim.t
  sim.yaw += e.movementX * 0.0026
  sim.pitch = clamp(sim.pitch - e.movementY * 0.0024, -1.36, 1.25)
})

function render() {
  view.draw(sim)
  sound.tide(sim)
  if (keys.size || sim.speed > 0.1 || !sim.grounded) lastInput = sim.t
  hud.classList.toggle('quiet', sim.t - lastInput > 5 && !sim.scope && sim.notice <= 0)
  hud.classList.toggle('watching', sim.passage.swell > 0.12)
  write(byId('region'), sim.region)
  write(byId('compass'), ['北', '东', '南', '西'][((Math.round(sim.yaw / (Math.PI / 2)) % 4) + 4) % 4])
  byId('look').hidden = !sim.scope
  if (sim.glimpse > 0) {
    memory.style.opacity = String(clamp(sim.glimpse / 1.7, 0, 1))
  }
  memory.hidden = sim.glimpse <= 0
  const msg =
    sim.notice <= 0
      ? ''
      : sim.discovery
        ? sim.message
          ? '<small>手记添页　·　' + titles[sim.discovery] + '　·　J</small>' + sim.message
          : '<small>手记添页　·　J</small>' + titles[sim.discovery]
        : sim.message
  if (notice.innerHTML !== msg) notice.innerHTML = msg
  clue.classList.toggle('tutorial', sim.t < 7 && !sim.action && !sim.remark && !sim.hint)
  const cue = sim.action
    ? '<kbd>E</kbd>　' + sim.action
    : sim.remark || sim.hint || (sim.t < 7 ? 'WASD 移动　·　鼠标环顾　·　空格跳跃' : '')
  if (clue.innerHTML !== cue) clue.innerHTML = cue
  storage()
}

const timestep = 1 / 60
let accumulator = 0,
  last = performance.now()
function advance(seconds: number) {
  accumulator += seconds
  while (accumulator >= timestep - 1e-9) {
    sim.step(timestep, input)
    pressed.clear()
    accumulator -= timestep
  }
}
function frame(now: number) {
  if (mode === 'play' && !manual) {
    advance(clamp((now - last) / 1000, 0, 0.12))
    render()
  }
  last = now
  requestAnimationFrame(frame)
}
declare global {
  interface Window {
    advanceTime: (ms: number) => void
    render_game_to_text: () => string
  }
}
window.advanceTime = (ms) => {
  if (!view || mode !== 'play') return
  manual = true
  advance(clamp(ms, 0, 60000) / 1000)
  render()
}
window.render_game_to_text = () =>
  JSON.stringify(
    {
      mode,
      axes: 'm: x east, y up, z south; yaw 0 north, radians',
      time: sim.t,
      region: sim.region,
      player: {
        ...sim.player,
        pose: sim.state,
        grounded: sim.grounded,
        speed: sim.speed,
        vy: sim.vy,
        yaw: sim.yaw,
        pitch: sim.pitch,
      },
      whale: sim.whale,
      encounter: { stage: sim.passage.stage, age: sim.passage.age, swell: sim.passage.swell },
      tidePhase: sim.phase,
      waterfall: sim.waterSpeed,
      liftRemaining: sim.liftTime,
      windFeather: sim.windFeather,
      shadowAtBell: sim.underBell,
      interaction: sim.action,
      hint: sim.remark || sim.hint,
      landmarks: {
        bell: [-18, 3, -6],
        pier: [1, 1, -19],
        boardwalk: [19, 0, 3],
        cave: [34, 0, -6],
        tower: [14, 16, -23],
      },
      journal: save.data.ids.map((id) => titles[id]),
      scope: sim.scope,
      muted: save.data.muted,
      storage: save.problem,
      render: {
        camera: view?.framing,
        width: canvas.width,
        height: canvas.height,
        calls: view?.renderer.info.render.calls,
        frames: view?.submissions,
      },
    },
    (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v),
  )
function failed(message = '无法启动三维场景。请启用浏览器硬件加速和 WebGL 2，然后重试。') {
  byId('error').hidden = false
  write(byId('error'), message)
  write(byId('begin'), '重新加载')
  begin.disabled = false
  begin.onclick = () => location.reload()
}
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  switchTo('title')
  failed()
})
audio()
storage()
async function start() {
  view = createView(canvas)
  view.setWide(wide)
  prepareMemory()
  try {
    await surfacesReady
  } catch (error) {
    console.error(error)
    failed('海湾的部分画面资源未能载入，请检查连接后重试。')
    return
  }
  if (!byId('error').hidden) return
  render()
  byId('begin').textContent = save.data.ids.length ? '继续探索' : '开始探索'
  begin.disabled = false
  requestAnimationFrame(frame)
}
void start().catch((error) => {
  console.error(error)
  failed()
})
