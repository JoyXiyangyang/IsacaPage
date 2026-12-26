import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { controls, route } from './route.mjs'

const out = (process.env.CHECK_DIR ?? 'plans/checks') + '/route'
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.BROWSER ?? 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
const errors = [],
  prompts = [],
  snapshots = {}
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const shot = async (name) => {
  snapshots[name] = await state()
  await page.screenshot({ path: out + '/' + name + '.jpg', quality: 91 })
}
const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()))
const mode = (mode) =>
  page.waitForFunction((expected) => JSON.parse(window.render_game_to_text()).mode === expected, mode, {
    timeout: 3000,
  })
const step = (n) => page.evaluate((n) => window.advanceTime((n * 1000) / 60), n)
const toggle = async (key, expected) => {
  await page.keyboard.press(key)
  await mode(expected)
}
async function start() {
  await page.evaluate(() =>
    document
      .querySelector('#start-btn')
      .addEventListener('click', () => window.advanceTime(0), { once: true }),
  )
  await page.click('#start-btn')
  await mode('play')
  await page
    .waitForFunction(() => document.pointerLockElement !== null, undefined, { timeout: 1500 })
    .catch(() => {})
}
try {
  await page.goto(url, { waitUntil: 'networkidle' })
  await mode('title')
  await shot('title')
  await page.click('#help-btn')
  await shot('guide')
  await page.click('#resume')
  await page.keyboard.press('f')
  await page.waitForFunction(() => !!document.fullscreenElement)
  await page.keyboard.press('f')
  await page.waitForFunction(() => !document.fullscreenElement)
  await start()
  await toggle('j', 'journal')
  await shot('empty')
  assert.equal(await page.locator('.folio-index nav button').count(), 0)
  await toggle('j', 'play')
  const held = new Set()
  for (const [frames, chord, label] of route) {
    const next = new Set([...chord].map((letter) => controls[letter]))
    if (next.has('KeyE') && !held.has('KeyE')) {
      const { interaction } = await state()
      assert.ok(interaction)
      const clue = page.locator('#clue')
      assert.ok(await clue.isVisible(), interaction)
      assert.equal(await clue.locator('kbd').innerText(), 'E')
      assert.ok((await clue.innerText()).includes(interaction), interaction)
      prompts.push(interaction)
    }
    for (const code of held)
      if (!next.has(code)) {
        await page.keyboard.up(code)
        held.delete(code)
      }
    for (const code of next)
      if (!held.has(code)) {
        await page.keyboard.down(code)
        held.add(code)
      }
    await step(frames)
    if (label) {
      await shot(label)
      if (label === 'start') {
        await page.keyboard.press('m')
        assert.equal((await state()).muted, true)
      }
      const s = snapshots[label]
      if (label === 'shadow' || label === 'silence') {
        const notice = await page.locator('#notice').innerText()
        assert.match(notice, label === 'shadow' ? /回航的钟声/ : /无声的钟/)
        assert.match(notice, label === 'shadow' ? /逆雨/ : /金色波纹/)
      }
      if (label === 'wind' || label === 'sidewind') assert.equal(s.windFeather, true)
      console.log(label, s.mode, s.region, s.player.pose, s.journal.length)
      assert.equal(s.mode, 'play')
    }
  }
  const end = await state()
  for (const action of ['敲钟召鲸', '使用望远镜', '推开暗舱', '坐下观云', '乘回程气流'])
    assert.ok(prompts.includes(action), action)
  assert.equal(end.journal.length, 18)
  assert.equal(new Set(end.journal).size, 18)
  assert.equal(end.player.x, 8)
  assert.equal(end.player.z, 4)
  for (const [label, pose] of Object.entries({
    vault: 'vault',
    wind: 'lift',
    glide: 'glide',
    clouds: 'sit',
    descending: 'return',
  }))
    assert.equal(snapshots[label].player.pose, pose)
  assert.ok(snapshots.scope.scope)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await mode('paused')
  await step(180)
  assert.equal((await state()).time, end.time)
  await shot('pause')
  await page.click('#quality')
  await page.click('#resume')
  await step(2)
  assert.equal((await state()).render.width, 1152)
  await page.reload({ waitUntil: 'networkidle' })
  const reloaded = await state()
  assert.deepEqual(reloaded.journal, end.journal)
  assert.equal(reloaded.muted, true)
  assert.equal(reloaded.player.x, 8)
  await start()
  await toggle('j', 'journal')
  const list = page.locator('.folio-index nav button')
  assert.equal(await list.count(), 18)
  await page.keyboard.press('Home')
  for (const [i, title] of end.journal.entries()) {
    if (i) await page.keyboard.press('ArrowRight')
    assert.equal(await page.locator('.folio-leaf article h3').textContent(), title)
    assert.ok((await page.locator('.folio-leaf article svg').count()) >= 2)
    if (i === 0 || i === 9 || i === 17) await shot('page-' + (i + 1))
  }
  await toggle('j', 'play')
  await toggle('Escape', 'paused')
  await page.click('#return')
  await step(1)
  assert.equal((await state()).player.z, 19)
  assert.deepEqual((await state()).journal, end.journal)
  // Destroy only the test page's context. A reload should re-create the renderer and keep the book.
  await page.evaluate(() =>
    document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(),
  )
  await mode('title')
  await page.waitForSelector('#error:visible')
  await Promise.all([page.waitForEvent('load'), page.click('#start-btn')])
  await mode('title')
  assert.deepEqual((await state()).journal, end.journal)
  assert.equal(await page.locator('#error').isVisible(), false)
  // The player's browser is never opened by this test. Simulate private mode on a new origin storage partition.
  const restricted = await browser.newPage()
  await restricted.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError')
      },
    }),
  )
  await restricted.goto(url, { waitUntil: 'networkidle' })
  assert.ok(await restricted.locator('#storage').isVisible())
  await restricted.click('#start-btn')
  await restricted.keyboard.down('w')
  await restricted.evaluate(() => window.advanceTime(950))
  const temporary = await restricted.evaluate(() => JSON.parse(window.render_game_to_text()))
  assert.equal(temporary.mode, 'play')
  assert.ok(temporary.storage)
  assert.equal(temporary.journal.length, 1)
  await restricted.close()
  // Hold a material request open. The title stays usable, but entry must wait
  // for a complete scene. Then fail it once and verify the retry action.
  const loading = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  const loadingErrors = []
  loading.on('pageerror', (error) => loadingErrors.push(error.message))
  const pending = Promise.withResolvers()
  await loading.route('**/flagstone.png', (route) => pending.resolve(route), { times: 1 })
  await loading.goto(url, { waitUntil: 'domcontentloaded' })
  const request = await pending.promise
  await loading.click('#help-btn')
  await loading.click('#resume')
  assert.equal(await loading.isDisabled('#start-btn'), true)
  await request.abort('failed')
  await loading.waitForSelector('#error:visible')
  assert.match(await loading.textContent('#error'), /画面资源/)
  assert.equal(await loading.textContent('#begin'), '重新加载')
  await Promise.all([loading.waitForEvent('load'), loading.click('#start-btn')])
  await loading.waitForSelector('#start-btn:enabled')
  assert.equal(await loading.isVisible('#error'), false)
  await loading.evaluate(() =>
    document
      .querySelector('#start-btn')
      .addEventListener('click', () => window.advanceTime(0), { once: true }),
  )
  await loading.click('#start-btn')
  const recovered = await loading.evaluate(() => JSON.parse(window.render_game_to_text()))
  assert.equal(recovered.mode, 'play')
  assert.equal(recovered.render.width, 1920)
  assert.equal(recovered.render.height, 1080)
  await loading.screenshot({ path: (process.env.CHECK_DIR ?? 'plans/checks') + '/start-1080p.png' })
  assert.deepEqual(loadingErrors, [])
  await loading.close()
  assert.deepEqual(errors, [])
  console.log(
    'Route, 18 journal pages, pause, full screen, quality, autosave, reload and texture retry passed',
  )
} finally {
  if (errors.length) console.error(errors)
  await writeFile(out + '/report.json', JSON.stringify({ errors, snapshots, prompts }, null, 2))
  await browser.close()
}
