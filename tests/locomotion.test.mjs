import assert from 'node:assert/strict'
import test from 'node:test'
import { createSave } from '../src/save.ts'
import { Exploration } from '../src/simulation.ts'
import { floors, home } from '../src/terrain.ts'

// Each call holds an input chord. Only a new key press produces a rising edge.
function visit(start = home) {
  const memory = new Map()
  const storage = () => ({
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
  })
  const book = createSave(storage)
  book.data.safe = { ...start }
  const game = new Exploration(book)
  let previous = new Set()
  function hold(frames, ...keys) {
    const input = {
      keys: new Set(keys),
      pressed: new Set(keys.filter((key) => !previous.has(key))),
    }
    for (let i = 0; i < frames; i++) {
      game.step(1 / 60, input)
      input.pressed.clear()
    }
    previous = input.keys
  }
  return { game, hold, reload: () => new Exploration(createSave(storage)) }
}

test('sprint over the village wall and vault back without duplicating the crab page', () => {
  const { game, hold } = visit({ x: -18, y: 3, z: 8 })
  hold(27, 'KeyW', 'ShiftLeft')
  assert.equal(game.state, 'sprint')
  hold(14, 'KeyW', 'ShiftLeft', 'Space')
  assert.equal(game.state, 'vault')
  assert.ok(game.player.y > 4.05)
  assert.equal(game.grounded, false)
  hold(32)
  assert.equal(game.grounded, true)
  assert.ok(game.player.z < 3)
  assert.deepEqual(game.book.data.ids, [2])
  hold(1, 'KeyS', 'Space')
  assert.equal(game.state, 'vault')
  hold(40)
  assert.ok(game.player.z > 4)
  assert.equal(game.player.y, 3)
  assert.deepEqual(game.book.data.ids, [2])
})

test('a high ledge blocks walking until a directed climb, then allows sitting and leaving', () => {
  const { game, hold } = visit({ x: 34, y: 0, z: -6 })
  hold(60, 'KeyW')
  assert.equal(game.player.y, 0)
  assert.ok(game.player.z > -9.25)
  hold(18, 'KeyW', 'Space')
  assert.equal(game.state, 'climb')
  assert.ok(game.player.y > 0 && game.player.y < 2.1)
  hold(42)
  assert.equal(game.grounded, true)
  assert.equal(game.player.y, 2.1)
  assert.ok(game.player.z < -9.25)
  hold(2, 'KeyE')
  assert.equal(game.state, 'sit')
  assert.deepEqual(game.book.data.ids, [15])
  hold(5, 'KeyS')
  assert.equal(game.sitting, false)
  assert.ok(game.speed > 0)
})

test('holding the original jump does not open the cape; pressing again glides until release', () => {
  const { game, hold } = visit()
  hold(10, 'Space')
  assert.equal(game.state, 'jump')
  assert.ok(game.vy > 0)
  hold(16, 'Space')
  assert.equal(game.state, 'fall')
  assert.equal(game.gliding, false)
  hold(1)
  hold(8, 'Space')
  assert.equal(game.state, 'glide')
  const descent = game.vy
  assert.ok(descent < 0)
  hold(4)
  assert.equal(game.state, 'fall')
  assert.ok(game.vy < descent)
  hold(30)
  assert.equal(game.grounded, true)
  assert.equal(game.player.y, home.y)
  assert.equal(game.gliding, false)
})

test('airborne E cannot freeze the traveler at the telescope or the cave seat', () => {
  for (const pos of [
    { x: 34, y: 2.1, z: -10.34 },
    { x: -1.6, y: 1, z: -15 },
  ]) {
    const { game, hold } = visit(pos)
    hold(13, 'Space')
    hold(1, 'KeyE')
    hold(120)
    assert.ok(game.grounded && !game.sitting && !game.scope)
    assert.equal(game.player.y, pos.y)
  }
})

test('a fall restores the last stable ground and discoveries, including after reload', () => {
  const { game, hold, reload } = visit()
  hold(27, 'KeyW', 'ShiftLeft')
  assert.deepEqual(game.book.data.ids, [1])
  hold(115, 'KeyS', 'ShiftLeft')
  assert.equal(game.state, 'fall')
  assert.ok(game.player.y < 0)
  const safe = { ...game.book.data.safe }
  assert.notDeepEqual(safe, home)
  assert.equal(floors(safe.x, safe.z, safe.y), safe.y)
  game.checkpoint(true)
  assert.deepEqual(game.book.data.safe, safe)
  const resumed = reload()
  assert.deepEqual(resumed.player, safe)
  assert.deepEqual(resumed.book.data.ids, [1])
  hold(60)
  assert.equal(game.state, 'idle')
  assert.equal(game.grounded, true)
  assert.deepEqual(game.player, safe)
  assert.deepEqual(game.book.data.ids, [1])
})
