import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir, writeFile, appendFile } from 'node:fs/promises'
import { cpus, platform } from 'node:os'
import assert from 'node:assert/strict'
import { controls, route } from './route.mjs'

// The fixture is a fresh Chrome profile. The video pass runs independently of the timing passes.
const record = process.argv.includes('--record')
const foreground = process.argv.includes('--foreground')
assert.ok(!(foreground && record), 'Record separately from foreground measurement')
const folder = process.env.CHECK_DIR ?? 'plans/checks'
await mkdir(folder, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4188 } })
const url = server.resolvedUrls.local[0]
const width = 1920,
  height = 1080
const browser = await chromium.launch({
  channel: process.env.BROWSER ?? 'chrome',
  headless: !foreground,
  args: foreground ? ['--mute-audio'] : [],
})
const result = {
  machine: cpus()[0].model,
  platform: platform(),
  browser: browser.version(),
  width,
  height,
  source:
    'Production build. ' +
    (foreground ? 'Windowed' : 'Headless') +
    ' Chrome, native rAF, deterministic key input at 60 simulation ticks/s.',
  runs: [],
}
const errors = []
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(() => localStorage.removeItem('ocean-above:fieldbook:v1'))
  if (foreground) {
    // Exercise the normal drag fallback without taking control of the desktop pointer.
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.requestPointerLock = undefined
    })
  }
  if (record) {
    await writeFile(folder + '/tour.webm', Buffer.alloc(0))
    await page.exposeFunction('saveChunk', (data) =>
      appendFile(folder + '/tour.webm', Buffer.from(data, 'base64')),
    )
  }
  for (let pass = 0; pass < (record || foreground ? 1 : 4); pass++) {
    const start = performance.now()
    await page.goto(url, { waitUntil: 'load' })
    await page.waitForSelector('#start-btn:enabled')
    const readyMs = Math.round(performance.now() - start)
    const build = await page.locator('script[type="module"][src]').first().getAttribute('src')
    if (pass === 0) result.build = build
    assert.equal(build, result.build, 'The production build changed during measurement')
    await page.evaluate(() =>
      document
        .querySelector('#start-btn')
        .addEventListener('click', () => window.advanceTime(0), { once: true }),
    )
    await page.click('#start-btn')
    const data = await page.evaluate(
      async ({ route, controls, record }) => {
        let visible = !document.hidden,
          focused = document.hasFocus()
        window.addEventListener('blur', () => {
          focused = false
        })
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) visible = false
        })
        const canvas = document.getElementById('view')
        const gl = canvas.getContext('webgl2')
        const ext = gl.getExtension('WEBGL_debug_renderer_info')
        const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
        const state = () => JSON.parse(window.render_game_to_text())
        const intervals = [],
          stalls = [],
          marks = {}
        let recorder,
          pending = Promise.resolve()
        if (record) {
          recorder = new MediaRecorder(canvas.captureStream(30), {
            mimeType: 'video/webm;codecs=vp8',
            videoBitsPerSecond: 8500000,
          })
          recorder.ondataavailable = (e) => {
            pending = pending.then(async () => {
              const data = new Uint8Array(await e.data.arrayBuffer())
              let str = ''
              for (let offset = 0; offset < data.length; offset += 16384)
                str += String.fromCharCode(...data.subarray(offset, offset + 16384))
              await window.saveChunk(btoa(str))
            })
          }
          recorder.start(1000)
        }
        let prev = new Set()
        function apply(chord) {
          const next = new Set([...chord].map((c) => controls[c]))
          for (const code of prev)
            if (!next.has(code)) window.dispatchEvent(new KeyboardEvent('keyup', { code }))
          for (const code of next)
            if (!prev.has(code)) window.dispatchEvent(new KeyboardEvent('keydown', { code }))
          prev = next
        }
        let segment = 0,
          done = 0,
          boundary = route[0][0]
        const duration = route.reduce((sum, [ticks]) => sum + ticks, 0)
        const initialFrames = state().render.frames
        // Sample after each nonzero simulation batch. A zero-step callback
        // reuses the previous image, while some boundaries submit twice.
        const drawTimes = []
        let last = performance.now()
        const start = last
        while (done < duration) {
          await new Promise(requestAnimationFrame)
          const now = performance.now(),
            interval = now - last
          intervals.push(interval)
          if (interval > 50)
            stalls.push({
              ms: +interval.toFixed(1),
              atSeconds: +((last - start) / 1000).toFixed(2),
              region: state().region,
            })
          last = now
          const target = Math.min(Math.floor((now - start) * 0.06), duration)
          if (target === done) window.advanceTime(0)
          while (done < target) {
            apply(route[segment][1])
            const ticks = Math.min(target, boundary) - done
            window.advanceTime((ticks * 1000) / 60)
            drawTimes.push(performance.now() - start)
            done += ticks
            if (done === boundary) {
              const mark = route[segment++][2]
              if (mark) marks[mark] = state().journal.length
              if (segment < route.length) boundary += route[segment][0]
            }
          }
        }
        if (record) {
          const finished = new Promise((resolve) => (recorder.onstop = resolve))
          recorder.stop()
          await finished
          await pending
        }
        const elapsed = (last - start) / 1000
        // Keep complete one-second windows so brief busy scenes remain visible in the report.
        const perSecond = Array(Math.floor(elapsed)).fill(0)
        let frameTime = 0
        for (const interval of intervals) {
          frameTime += interval
          const second = Math.floor(frameTime / 1000)
          if (second < perSecond.length) perSecond[second]++
        }
        intervals.sort((a, b) => a - b)
        const percentile = (q) => +intervals[Math.ceil(intervals.length * q) - 1].toFixed(2)
        const gaps = drawTimes
          .slice(1)
          .map((t, i) => t - drawTimes[i])
          .sort((a, b) => a - b)
        const drawPercentile = (q) => +gaps[Math.ceil(gaps.length * q) - 1].toFixed(2)
        const drawsBySecond = Array(perSecond.length).fill(0)
        for (const t of drawTimes) {
          const second = Math.floor(t / 1000)
          if (second < drawsBySecond.length) drawsBySecond[second]++
        }
        return {
          gpu,
          visible,
          focused,
          worstMs: percentile(1),
          elapsed: +elapsed.toFixed(3),
          frames: intervals.length,
          submissions: state().render.frames - initialFrames,
          drawTiming: {
            count: drawTimes.length,
            submittedMs: drawTimes.map((ms) => +ms.toFixed(2)),
            p95ms: drawPercentile(0.95),
            p99ms: drawPercentile(0.99),
            maxMs: drawPercentile(1),
            drawsBySecond,
          },
          drawsPerSecond: +((state().render.frames - initialFrames) / elapsed).toFixed(2),
          averageFps: +(intervals.length / elapsed).toFixed(2),
          p95ms: percentile(0.95),
          p99ms: percentile(0.99),
          minSecondFps: Math.min(...perSecond),
          perSecond,
          stalls,
          marks,
          end: state(),
        }
      },
      { route, controls, record },
    )
    result.runs.push({ pass, readyMs, ...data })
    await writeFile(
      folder + (record ? '/tour.json' : foreground ? '/foreground.json' : '/benchmark.json'),
      JSON.stringify(result, null, 2),
    )
    assert.equal(data.end.render.width, width)
    assert.equal(data.end.render.height, height)
    assert.equal(data.submissions, data.drawTiming.count, 'Unexpected duplicate or skipped render')
    assert.equal(data.end.journal.length, 18)
    assert.equal(data.end.player.x, 8)
    assert.deepEqual(errors, [])
    console.log({
      pass,
      readyMs,
      gpu: data.gpu,
      averageFps: data.averageFps,
      drawsPerSecond: data.drawsPerSecond,
      p95: data.p95ms,
      slowestSecond: data.minSecondFps,
      stalls: data.stalls.length,
    })
  }
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
  server.httpServer.close()
}
