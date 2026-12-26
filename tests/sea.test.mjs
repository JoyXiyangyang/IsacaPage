import assert from 'node:assert/strict'
import test from 'node:test'
import { Exploration } from '../src/simulation.ts'
import { createSave, key } from '../src/save.ts'
import { floors, home } from '../src/terrain.ts'
import { controls, route } from './route.mjs'

function fixture(store = new Map()) {
  const io = () => ({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) })
  const book = createSave(io)
  const game = new Exploration(book)
  let previous = new Set()
  function step(n, ...keys) {
    const input = { keys: new Set(keys), pressed: new Set(keys.filter((k) => !previous.has(k))) }
    for (let i = 0; i < n; i++) {
      game.step(1 / 60, input)
      input.pressed.clear()
    }
    previous = input.keys
  }
  function at(x, z, y = 0, yaw = 0, pitch = -0.18) {
    game.player = { x, y: floors(x, z, y), z }
    assert.ok(game.player.y >= -3, 'fixture must be on a walkable surface')
    game.yaw = yaw
    game.pitch = pitch
    game.grounded = true
    game.gliding = false
    game.sitting = false
    game.scope = false
    game.vx = game.vy = game.vz = 0
    game.traversal = null
    step(2)
  }
  return { book, game, at, step, reload: () => fixture(store) }
}
test('climb and descend all 17 village steps at three speeds without leaving the ground', () => {
  for (const [frames, chord, slow] of [
    [103, ['ShiftLeft'], false],
    [190, [], false],
    [390, [], true],
  ]) {
    const { at, game: g, step } = fixture()
    at(-2, 11.2)
    if (slow) step(1, 'KeyX')
    for (const dir of ['KeyA', 'KeyD']) {
      const levels = new Set()
      for (let i = 0; i < frames; i++) {
        step(1, dir, ...chord)
        assert.ok(g.grounded)
        if (g.player.x < -4 && g.player.x > -12.5) levels.add(g.player.y)
      }
      assert.equal(levels.size, 17)
      assert.equal(g.player.y, dir === 'KeyA' ? 3 : floors(g.player.x, 11.2, 0))
    }
  }
})
test('traverse the slanted part of the stairway diagonally and turn around mid-flight of steps', () => {
  for (const fast of [true, false]) {
    const { game: g, at, step } = fixture()
    at(-3.9, 12.28)
    g.yaw = Math.atan2(-9, 4)
    const pace = fast ? ['ShiftLeft'] : []
    const ticks = fast ? 36 : 66
    for (const direction of ['KeyW', 'KeyS']) {
      for (let i = 0; i < ticks; i++) {
        const y = g.player.y
        step(1, direction, ...pace)
        assert.ok(Math.abs(g.player.y - y) < 0.18)
        assert.ok(g.grounded)
      }
      if (direction === 'KeyW') assert.ok(g.player.y > 1.3)
      else assert.ok(g.player.y < 0.3)
    }
  }
})
test('legacy safe positions follow the correct deck, cellar, tower and hillside through two reloads', () => {
  for (const [x, z, y, layer] of [
    [20, 3, 0, 2],
    [20, 3, -3, -3],
    [17, 5, 0, 0],
    [17, 8.25, -3, -3],
    [13, 3, 0, 0],
    [24, 3, 0, 2],
    [0, -11.8, 1, 2],
    [0, -11.8, -2.45, -2.45],
    [-8, 10, 1, 2],
    [0, 6, 0, 1],
    [11.8, -20.1, 16, 16],
    [20, -23, 16, 16],
  ]) {
    const safe = { x, z, y: floors(x, z, y, true) }
    assert.ok(safe.y >= -3)
    const data = { version: 1, safe, ids: [9, 2, 16], doubleShadow: true, muted: true }
    const { book, reload } = fixture(new Map([[key, JSON.stringify(data)]]))
    const expected = { ...data, terrain: 2, safe: { x, z, y: floors(x, z, layer) } }
    assert.deepEqual(book.data, expected)
    book.persist()
    assert.deepEqual(reload().book.data, expected)
  }
})
test('jumping beneath the decks cannot carry the player through the planks', () => {
  for (const [x, z, y] of [
    [20, 3, -3],
    [0, -11.8, -2.45],
  ]) {
    const { at, game, step } = fixture()
    at(x, z, y)
    for (let i = 0; i < 100; i++) {
      step(1, 'Space')
      assert.ok(game.player.y + 1.7 < floors(x, z, 3))
    }
    assert.equal(game.player.y, y)
  }
})
test('the falls reverse during the eclipse but never grant lift at the cave', () => {
  const { game: g, at, step } = fixture()
  at(31, -2)
  step(18 * 60)
  assert.ok(Math.abs(g.waterSpeed) < 0.13)
  step(120)
  assert.ok(g.waterSpeed < -0.75)
  step(20 * 60)
  assert.ok(Math.abs(g.waterSpeed) < 0.13)
  step(6 * 60)
  assert.ok(g.waterSpeed > 0.95 && g.liftActive)
  assert.equal(g.grounded, true)
  assert.equal(g.traversal, null)
})
test('the lift finishes after timeout, and a missed current can be summoned again', () => {
  const { game: g, step, at } = fixture()
  step(25 * 60 + 3)
  assert.equal(g.liftActive, false)
  at(-18, -6, 3)
  step(1, 'KeyE')
  step(60 * 8)
  assert.equal(g.liftActive, true)
  step(23 * 60)
  at(1, -19, 1)
  assert.equal(g.state, 'lift')
  step(286)
  assert.ok(!g.liftActive && g.grounded && g.player.y === 16)
})
test('run from spawn via pier to lighthouse, use return wind without falling', () => {
  const { game: g, step } = fixture()
  step(260, 'KeyW', 'ShiftLeft')
  assert.equal(g.state, 'lift')
  step(310)
  assert.deepEqual(g.player, { x: 11.8, y: 16, z: -20.1 })
  step(28, 'KeyD')
  step(15)
  assert.equal(g.action, '乘回程气流')
  step(1, 'KeyE')
  assert.equal(g.state, 'return')
  step(300)
  assert.deepEqual(g.player, { x: 8, y: 0, z: 4 })
  assert.equal(g.grounded, true)
})
test('steering back west exits the side gust and saves the main gallery as a safe landing', () => {
  const { game, step, reload } = fixture()
  step(260, 'KeyW', 'ShiftLeft')
  step(60, 'KeyD')
  step(60, 'KeyA')
  step(190)
  assert.deepEqual(game.player, { x: 11.8, y: 16, z: -20.1 })
  const restored = reload()
  assert.deepEqual(restored.game.player, game.player)
  assert.equal(restored.game.yaw, Math.PI)
  assert.equal(restored.game.facing, 0)
  assert.equal(restored.book.data.ids.includes(12), false)
})
test('lateral gust, sail alignment, glide through sky curtain and cabin stairs', () => {
  const { game: g, book, step, at } = fixture()
  step(260, 'KeyW', 'ShiftLeft')
  step(65, 'KeyD')
  step(260)
  assert.ok(book.data.ids.includes(12))
  assert.deepEqual(g.player, { x: 20, y: 16, z: -23 })
  at(15, -19.4, 16, Math.PI, -0.42)
  assert.ok(book.data.ids.includes(13))
  step(1, 'KeyW', 'Space')
  step(5, 'KeyW')
  step(105, 'KeyW', 'Space')
  assert.equal(g.state, 'glide')
  assert.ok(book.data.ids.includes(17))
  at(17, 3)
  step(70, 'KeyS')
  step(12)
  assert.ok(g.player.y < -2)
  step(42, 'KeyD')
  step(20)
  assert.equal(g.action, '推开暗舱')
  step(1, 'KeyE')
  assert.ok(book.data.ids.includes(14))
  step(1)
  step(1, 'KeyE')
  assert.equal(g.cabin, false)
  step(42, 'KeyA')
  step(12)
  step(65, 'KeyW')
  step(12)
  assert.equal(g.player.y, 0)
})
test('all secrets in one uninterrupted keyboard run without teleporting or loading a fixture', () => {
  const { game, book, step, reload } = fixture()
  const actual = []
  for (const [frames, chord, label] of route) {
    step(frames, ...[...chord].map((k) => controls[k]))
    if (label) actual.push([label, game.state])
    assert.notEqual(game.message, '风把你送回了安全的地方', 'unexpected fall near ' + label)
  }
  const poses = Object.fromEntries(actual)
  assert.equal(poses.wind, 'lift')
  assert.equal(poses.glide, 'glide')
  assert.equal(poses.clouds, 'sit')
  assert.equal(poses.descending, 'return')
  assert.deepEqual(game.player, { x: 8, y: 0, z: 4 })
  assert.deepEqual(book.data.ids, [1, 2, 3, 16, 10, 4, 11, 6, 5, 13, 17, 7, 14, 8, 9, 15, 18, 12])
  assert.deepEqual(reload().book.data.ids, book.data.ids)
})
test('bell feedback survives journal unlocks and does not repeat the discovery on replay', () => {
  const { game, at, step, book } = fixture()
  at(-18, -6, 3)
  step(1, 'KeyE')
  assert.equal(game.discovery, 3)
  assert.match(game.message, /逆雨即将升起/)
  step(150)
  step(1, 'KeyE')
  assert.equal(game.discovery, 16)
  assert.match(game.message, /金色波纹/)
  step(1)
  step(1, 'KeyE')
  assert.equal(game.discovery, 0)
  assert.match(game.message, /金色波纹/)
  step(330)
  assert.ok(game.liftActive)
  step(1, 'KeyE')
  assert.equal(game.discovery, 0)
  assert.match(game.message, /逆雨正在升起/)
  assert.deepEqual(book.data.ids, [3, 16])
})
test('a last-second lift keeps the feather until steering locks, without extending the tide', () => {
  const { game, at, step } = fixture()
  at(1, -19, 1)
  game.phase = 30.95
  game.liftTime = 0.05
  step(1)
  assert.equal(game.state, 'lift')
  step(195)
  assert.equal(game.liftActive, false)
  assert.ok(game.windFeather && game.steeringLift)
  step(1, 'KeyD')
  assert.match(game.remark, /侧风/)
  step(10)
  assert.equal(game.windFeather, false)
  assert.equal(game.remark, '')
  step(71, 'KeyA')
  assert.equal(game.player.x, 20)
  assert.equal(game.player.z, -23)
  assert.equal(game.windFeather, false)
})
test('18 independent unlocks, replay, alternate bell event and cross-session calf hint', () => {
  const { at, step, game: g, book, reload } = fixture()
  at(0, 15)
  at(-18, 1.4, 3)
  at(-18, -6, 3)
  step(1, 'KeyE')
  step(150)
  assert.ok(g.underBell)
  step(1, 'KeyE')
  at(-7, -3.5)
  at(-1.3, -15.8, 1)
  step(1, 'KeyE')
  step(58)
  step(1, 'KeyE')
  at(-1, -11.8, -2, 0, 0.45)
  at(19, 1.75)
  at(31, -2)
  at(34, -6)
  step(180)
  assert.ok(book.data.doubleShadow)
  assert.ok(!book.data.ids.includes(18))
  at(-20, -8, 3, Math.PI / 2)
  at(-9, 3.4, 3.45)
  at(15, -19.4, 16, Math.PI, -0.42)
  at(20, 6, -3)
  step(1, 'KeyE')
  at(34, -11, 2.1)
  step(1, 'KeyE')
  at(1, -19, 1)
  g.liftTime = 10
  step(1)
  step(40, 'KeyD')
  step(285)
  at(15, -19.4, 16, Math.PI, -0.42)
  step(1, 'KeyW', 'Space')
  step(5, 'KeyW')
  step(105, 'KeyW', 'Space')
  const again = reload()
  assert.ok(again.book.data.doubleShadow)
  again.at(0, 15)
  assert.ok(again.game.companion > 0)
  again.at(0, 15)
  again.at(31, -2)
  assert.deepEqual(
    [...again.book.data.ids].sort((a, b) => a - b),
    Array.from({ length: 18 }, (_, i) => i + 1),
  )
  assert.deepEqual(again.reload().book.data.ids, again.book.data.ids)
})
test('discovering the old cabin first never gives away the sail or lighthouse pages', () => {
  const { at, step, book, reload } = fixture()
  at(20, 6, -3)
  step(1, 'KeyE')
  assert.deepEqual(book.data.ids, [14])
  at(15, -19.4, 16, Math.PI, -0.58)
  assert.deepEqual(book.data.ids, [14, 13])
  at(19, 1.75)
  assert.deepEqual(reload().book.data.ids, [14, 13, 7])
})
test('storage denied, invalid or full never locks out play and protects old records', () => {
  const blocked = createSave(() => {
    throw Error('permission denied')
  })
  assert.ok(blocked.problem)
  assert.ok(blocked.discover(1))
  assert.equal(blocked.discover(1), false)
  const old = new Map([[key, '{bad']])
  const broken = fixture(old)
  broken.book.discover(7)
  assert.equal(old.get(key), '{bad')
  const invalid = fixture(
    new Map([[key, JSON.stringify({ version: 1, safe: { x: 100, y: -60, z: 100 }, ids: [4, 4, 9] })]]),
  )
  assert.deepEqual(invalid.game.player, home)
  assert.deepEqual(invalid.book.data.ids, [4, 9])
  let denied = true
  const full = createSave(() => ({
    getItem: () => null,
    setItem: () => {
      if (denied) throw Error('quota')
    },
  }))
  full.discover(2)
  assert.ok(full.problem)
  denied = false
  full.persist()
  assert.equal(full.problem, '')
})
