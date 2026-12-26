// Record both the actual WebGL image and the projected traveler's pose. A
// successful physics transition alone doesn't imply that the player saw it.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { controls, route } from './route.mjs'

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/'
const out = (process.env.CHECK_DIR ?? 'plans/checks/p23') + '/camera'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
const reports = {}
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(() => localStorage.removeItem('ocean-above:fieldbook:v1'))
  const held = new Set()
  async function start() {
    await page.goto(url)
    await page.waitForSelector('#start-btn:enabled')
    await page.evaluate(() => {
      document.getElementById('start-btn').click()
      window.advanceTime(0)
    })
    held.clear()
  }
  async function play(n, keys, track = false) {
    const next = new Set([...keys].map((k) => controls[k]))
    for (const k of held)
      if (!next.has(k)) {
        await page.keyboard.up(k)
        held.delete(k)
      }
    for (const k of next)
      if (!held.has(k)) {
        await page.keyboard.down(k)
        held.add(k)
      }
    const samples = await page.evaluate(
      ([count, track]) => {
        const rows = []
        if (!track) {
          window.advanceTime((count * 1000) / 60)
          return rows
        }
        const canvas = document.getElementById('view')
        const swatch = document.createElement('canvas')
        swatch.width = swatch.height = 72
        const ctx = swatch.getContext('2d', { willReadFrequently: true })
        for (let i = 0; i < count; i++) {
          window.advanceTime(1000 / 60)
          const s = JSON.parse(window.render_game_to_text())
          const camera = s.render.camera
          const [x, y] = camera.head
          ctx.drawImage(canvas, x * canvas.width - 90, y * canvas.height - 55, 180, 200, 0, 0, 72, 72)
          const pixels = ctx.getImageData(0, 0, 72, 72).data
          let yellow = 0
          for (let i = 0; i < pixels.length; i += 4) {
            if (
              pixels[i] > 108 &&
              pixels[i + 1] > 68 &&
              pixels[i] > pixels[i + 1] * 1.08 &&
              pixels[i + 1] > pixels[i + 2] * 1.65
            )
              yellow++
          }
          rows.push({ time: s.time, pose: s.player.pose, ...camera, yellow })
        }
        return rows
      },
      [n, track],
    )
    return samples
  }
  async function shot(name) {
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 92 })
  }
  let tick = 0
  await start()
  const windows = { vault: [282, 358], arch: [829, 924], landing: [2298, 2367], ledge: [3389, 3484] }
  const photos = {
    299: 'wall',
    313: 'vault',
    335: 'over',
    440: 'ring',
    846: 'before-climb',
    847: 'start-climb',
    861: 'grip',
    865: 'climb',
    900: 'arch',
    2199: 'wing',
    2298: 'descent',
    2324: 'mast',
    2329: 'touchdown',
    2336: 'brace',
    2344: 'returning',
    3335: 'pool',
    3389: 'approach',
    3400: 'approach2',
    3405: 'cave',
    3420: 'under-arch',
    3425: 'support',
    3429: 'rise',
    3460: 'ledge',
  }
  for (const [frames, chord, label] of route) {
    let left = frames
    while (left > 0) {
      const part = Object.keys(windows).find((k) => tick + 1 >= windows[k][0] && tick + 1 <= windows[k][1])
      const boundary = part
        ? windows[part][1]
        : Math.min(...Object.values(windows).map(([a]) => (a > tick ? a - 1 : Infinity)))
      const imageTick = Math.min(
        ...Object.keys(photos)
          .map(Number)
          .filter((k) => k > tick),
      )
      const n = Math.min(left, boundary - tick, imageTick - tick)
      const samples = await play(n, chord, !!part)
      if (part) (reports[part] ??= []).push(...samples)
      tick += n
      left -= n
      if (photos[tick]) await shot(photos[tick])
    }
    if (label === 'clouds') break
  }
  for (const [name, keys] of [
    ['reverse', 's^'],
    ['diagonal', 'wa^'],
    ['turn', 'w^>'],
  ]) {
    await start()
    for (const [n, c, label] of route) {
      if (label === 'vault') break
      await play(n, c)
    }
    if (name === 'reverse') {
      await play(14, 'w!^')
      await play(40, '')
    }
    reports[name] = await play(15, keys, true)
    await shot(name)
    reports[name].push(...(await play(43, name === 'turn' ? '>' : '', true)))
  }
  for (const [name, frames] of Object.entries(reports)) {
    const missing = frames.filter(
      (f) => !f.visible || ![f.head, f.body].some(([x, y]) => x > 0 && x < 1 && y > 0 && y < 1),
    )
    console.log(
      name,
      frames.length,
      'missing',
      missing.length,
      'min distance',
      Math.min(...frames.map((f) => f.distance)),
      'min yellow',
      Math.min(...frames.map((f) => f.yellow)),
    )
    if (missing.length) errors.push(name + ' hidden ' + missing[0].time)
    if (
      !frames.some(
        (f) =>
          f.pose === (name === 'landing' ? 'land' : ['arch', 'ledge'].includes(name) ? 'climb' : 'vault'),
      )
    )
      errors.push('missed ' + name)
    if (frames.some((f) => f.yellow < 20)) errors.push('check occlusion ' + name)
  }
  await writeFile(out + '/frames.json', JSON.stringify({ reports, errors }))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
