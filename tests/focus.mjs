// Focused 1080p frame pacing checks. Reach each viewpoint using the regular input route.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { controls, route } from './route.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const quick = process.argv.includes('--quick')
const folder = process.env.CHECK_DIR ?? 'plans/checks'
await mkdir(folder, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4174 } })
const b = await chromium.launch({ channel: 'chrome' })
const result = {}
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  // Only staircase segments seed a checkpoint. Each approach and reversal uses game input.
  await p.addInitScript(() => {
    const key = 'ocean-above:fieldbook:v1'
    localStorage.removeItem(key)
    const test = location.search.slice(1)
    if (test.startsWith('stone') || test.startsWith('wood')) {
      const safe = test.startsWith('wood') ? { x: 17.25, y: 0, z: 3.5 } : { x: -2, y: 0, z: 11.2 }
      localStorage.setItem(key, JSON.stringify({ version: 1, terrain: 2, safe, ids: [], muted: false }))
    }
  })
  const path = (k) => route.slice(0, route.findIndex((r) => r[2] === k) + 1)
  const checks = [
    ['village', [], path('vault')],
    ['eclipse', [], [[300, '']]],
    [
      'breach',
      [[138, 'w!']],
      [
        [126, 'w!'],
        [202, ''],
      ],
    ],
    ['stop', [[181, 'w!']], [[337, '']]],
    [
      'beneath',
      path('below'),
      [
        [192, '>'],
        [55, ''],
      ],
    ],
    [
      'falls',
      [
        [191, 'w!'],
        [32, ''],
        [55, '>'],
        [1960, ''],
      ],
      [[410, '']],
    ],
    [
      'fish',
      path('cave'),
      [
        [32, 'wd!'],
        [18, ''],
        [47, '-'],
        [196, ''],
      ],
    ],
    [
      'lift',
      [
        [2480, ''],
        [262, 'w!'],
        [1, ''],
      ],
      [[252, '']],
    ],
    [
      'stoneUp',
      [
        [382, ''],
        [1, 'x'],
        [40, 'a'],
      ],
      [
        [272, 'a'],
        [33, ''],
      ],
    ],
    [
      'stoneDown',
      [
        [382, ''],
        [1, 'x'],
        [311, 'a'],
        [25, ''],
      ],
      [
        [310, 'd'],
        [28, ''],
      ],
    ],
    [
      'woodDown',
      [
        [382, ''],
        [48, '<'],
        [1, 'x'],
        [24, ''],
      ],
      [
        [133, 'a'],
        [52, ''],
      ],
    ],
    [
      'woodUp',
      [
        [382, ''],
        [48, '<'],
        [1, 'x'],
        [133, 'a'],
        [25, ''],
      ],
      [
        [133, 'd'],
        [52, ''],
      ],
    ],
    [
      'stoneTurn',
      [
        [382, ''],
        [82, 'a'],
        [18, ''],
      ],
      [
        [193, '>'],
        [192, '<'],
      ],
    ],
  ]
  for (const [name, prepare, track] of quick
    ? checks.slice(0, 1)
    : process.argv.includes('--pass')
      ? checks.slice(1, 4)
      : process.argv.includes('--stairs')
        ? checks.slice(-5)
        : checks) {
    await p.goto(server.resolvedUrls.local[0] + '?' + name)
    await p.waitForSelector('#start-btn:enabled')
    result.build = await p.locator('script[type="module"][src]').first().getAttribute('src')
    const data = await p.evaluate(
      async ({ controls, prepare, track }) => {
        document.querySelector('#start-btn').click()
        window.advanceTime(0)
        const state = () => JSON.parse(window.render_game_to_text())
        let keys = []
        const input = (k, n) => {
          const next = [...k].map((a) => controls[a])
          for (const code of keys)
            if (!next.includes(code)) window.dispatchEvent(new KeyboardEvent('keyup', { code }))
          for (const code of next)
            if (!keys.includes(code)) window.dispatchEvent(new KeyboardEvent('keydown', { code }))
          keys = next
          window.advanceTime((n * 1000) / 60)
        }
        for (const [n, k] of prepare) input(k, n)
        input('', 0)
        for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame)
        const initial = state(),
          times = [],
          submittedMs = [],
          perSecond = [],
          stalls = []
        let index = 0,
          done = 0,
          end = track[0][0],
          last = performance.now()
        const start = last
        while (index < track.length) {
          await new Promise(requestAnimationFrame)
          const now = performance.now()
          times.push(now - last)
          if (now - last > 50)
            stalls.push({ ms: now - last, at: (last - start) / 1e3, phase: state().tidePhase })
          last = now
          const second = Math.floor((now - start) / 1000)
          perSecond[second] = (perSecond[second] ?? 0) + 1
          const target = Math.floor(0.06 * (now - start))
          if (done === target) window.advanceTime(0)
          while (done < target && index < track.length) {
            const n = Math.min(target, end) - done
            input(track[index][1], n)
            submittedMs.push(+(performance.now() - start).toFixed(2))
            done += n
            if (done === end && ++index < track.length) end += track[index][0]
          }
        }
        perSecond.pop()
        times.sort((a, b) => a - b)
        const pct = (q) => +times[Math.ceil(q * times.length) - 1].toFixed(2)
        const gaps = submittedMs
          .slice(1)
          .map((ms, i) => ms - submittedMs[i])
          .sort((a, b) => a - b)
        const gap = (q) => +gaps[Math.ceil(q * gaps.length) - 1].toFixed(2)
        return {
          perSecond,
          drawTiming: { submittedMs, p95ms: gap(0.95), p99ms: gap(0.99), maxMs: gap(1) },
          average: +((times.length * 1000) / (last - start)).toFixed(2),
          submissions: state().render.frames - initial.render.frames,
          drawsPerSecond: +(
            ((state().render.frames - initial.render.frames) * 1000) /
            (last - start)
          ).toFixed(2),
          p95: pct(0.95),
          p99: pct(0.99),
          worst: pct(1),
          stalls,
          initial,
          final: state(),
        }
      },
      { prepare, track, controls },
    )
    if (name === 'lift') assert.equal(data.initial.player.pose, 'lift')
    if (name === 'fish') assert.ok(data.final.journal.length > data.initial.journal.length)
    if (name === 'falls') assert.ok(data.initial.waterfall < 0 && data.final.waterfall > 0)
    if (name.endsWith('Up')) assert.ok(data.final.player.y - data.initial.player.y > 2.8, name)
    if (name.endsWith('Down')) assert.ok(data.initial.player.y - data.final.player.y > 2.8, name)
    if (name === 'stoneTurn') assert.ok(data.final.player.y > 1 && data.final.player.y < 2)
    result[name] = data
    console.log(
      name,
      data.perSecond,
      data.p95,
      data.worst,
      data.initial.tidePhase,
      data.final.tidePhase,
      data.final.region,
      data.final.player.pose,
    )
    assert.equal(data.final.render.width, 1920)
    assert.equal(data.final.render.height, 1080)
    assert.equal(data.submissions, data.drawTiming.submittedMs.length)
    assert.deepEqual(errors, [])
    await writeFile(
      folder +
        '/' +
        (quick ? 'village' : process.argv.includes('--stairs') ? 'stairs-focus' : 'focus') +
        '.json',
      JSON.stringify(result, null, 2),
    )
  }
} finally {
  await b.close()
  server.httpServer.close()
}
