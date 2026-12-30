import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
const out = (process.env.CHECK_DIR ?? 'plans/checks') + '/p37/'
await mkdir(out, { recursive: true })
const base = new URL(process.env.GAME_URL ?? 'http://127.0.0.1:5173/')
const browser = await chromium.launch({ channel: process.env.BROWSER ?? 'chrome' })
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text())
})
const state = () => p.evaluate(() => JSON.parse(window.render_game_to_text()))
const wait = () =>
  p.waitForFunction(
    () => window.render_game_to_text && JSON.parse(window.render_game_to_text()).mode === 'play',
  )
const saveKey = 'ocean-above:fieldbook:v1'
const old = JSON.stringify({
  version: 1,
  terrain: 2,
  ids: Array.from({ length: 18 }, (_, i) => i + 1),
  safe: { x: 0, y: 0, z: 19 },
  muted: true,
  doubleShadow: true,
})
const go = async (n, ...keys) => {
  for (const k of keys) await p.keyboard.down(k)
  await p.evaluate((n) => window.advanceTime((n * 1000) / 60), n)
  for (const k of keys) await p.keyboard.up(k)
}
const shot = async (name) => {
  await p.screenshot({ path: out + name + '.jpg', quality: 94 })
  const s = await state()
  console.log(name, s.player.x, s.player.z, s.player.state, s.interaction, s.mode)
}
const pan = async (dx, dy = 0) => {
  await p.mouse.move(dx > 0 ? 25 : 1150, 230)
  await p.mouse.down()
  await p.mouse.move((dx > 0 ? 25 : 1150) + dx, 230 + dy, { steps: 4 })
  await p.mouse.up()
  await go(0)
}
try {
  await p.goto(new URL('spore.html', base).href)
  await wait()
  await p.evaluate(([k, v]) => localStorage.setItem(k, v), [saveKey, old])
  await p.reload()
  await wait()
  await go(0)
  assert.deepEqual((await state()).journal, [])
  await shot('first')
  await go(156, 'w')
  assert.ok((await state()).interaction)
  await go(27, 'e')
  await shot('touch')
  await p.keyboard.press('Escape')
  const pause = await state()
  assert.equal(pause.mode, 'pause')
  await go(225)
  assert.equal((await state()).time, pause.time)
  await shot('pause')
  await p.click('#resume')
  await go(99)
  assert.equal((await state()).journal.length, 1)
  await shot('answer')
  await p.keyboard.press('j')
  await shot('journal')
  await p.keyboard.press('j')
  await p.reload()
  await wait()
  await go(0)
  assert.deepEqual((await state()).journal, ['迟来的回声'])
  assert.equal((await state()).player.z, -4.46)
  assert.equal(await p.evaluate((k) => localStorage.getItem(k), saveKey), old)
  await go(30, 'w')
  await go(54, 'a')
  await pan(785)
  await go(74, 'w')
  await shot('approach')
  await go(1, 'Space')
  await go(19)
  assert.equal((await state()).player.state, 'vault')
  await shot('vault')
  await go(26)
  await shot('land')
  assert.equal((await state()).player.z, 1.26)
  await go(82, 'w')
  await shot('back')
  await pan(-785)
  await go(54, 'd')
  await shot('loop')
  assert.ok(Math.abs((await state()).player.x + 2.87) < 0.1)
  await p.keyboard.press('Escape')
  await p.click('#return')
  await go(0)
  assert.equal((await state()).player.z, 7.5)
  await p.keyboard.press('f')
  await p.waitForFunction(() => !!document.fullscreenElement)
  const full = await p.evaluate(() => !!document.fullscreenElement)
  if (full) await p.keyboard.press('f')
  await p.goto(base.href)
  await p.waitForSelector('#start-btn:enabled')
  await p.click('#start-btn')
  const game = await state()
  assert.equal(game.journal.length, 18)
  assert.deepEqual(errors, [])
  console.log({ full, old: game.journal.length, errors })
  await writeFile(out + 'checks.json', JSON.stringify({ full, old: game.journal.length, errors }))
} finally {
  await browser.close()
}
