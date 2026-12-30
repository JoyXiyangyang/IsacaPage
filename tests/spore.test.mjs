import test from 'node:test'
import assert from 'node:assert/strict'
import { Bay, notebook, saveKey, start, ground, legal } from '../src/spore/bay.ts'
import { key as previous } from '../src/save.ts'

function fixture(raw = null) {
  const map = new Map([[previous, '{"version":1,"ids":[1,2,3],"safe":{"x":7,"y":1,"z":2}}']])
  if (raw !== null) map.set(saveKey, raw)
  const io = () => ({ getItem: (key) => map.get(key) ?? null, setItem: (key, v) => map.set(key, v) })
  const s = new Bay(notebook(io))
  const go = (ticks, ...codes) => {
    const held = new Set(codes)
    for (let i = 0; i < ticks; i++) s.step(1 / 60, held, i ? new Set() : held)
  }
  return { s, map, io, go }
}

test('bay: a light wave is not a discovery, one full reply unlocks one page', () => {
  const { s, go, map, io } = fixture()
  const old = map.get(previous)
  assert.deepEqual(s.book.data.ids, [])
  go(60, 'KeyW')
  assert.ok(s.wave > 0)
  go(1, 'KeyE')
  go(95, 'KeyW')
  assert.equal(s.action, '轻触花苞')
  assert.deepEqual(s.book.data.ids, [])
  go(20, 'KeyE')
  go(55, 'KeyE')
  assert.deepEqual(s.book.data.ids, [])
  go(30)
  assert.deepEqual(s.book.data.ids, [1])
  go(200)
  assert.equal(s.action, '再次轻触')
  go(120, 'KeyE')
  const next = new Bay(notebook(io))
  assert.deepEqual(next.book.data.ids, [1])
  assert.equal(s.x, next.x)
  assert.equal(s.z, next.z)
  assert.equal(map.get(previous), old)
})

test('bay: the western loop, vault and reverse path remain accessible', () => {
  const { s, go } = fixture()
  go(186, 'KeyW')
  assert.ok(s.z < -6.6)
  go(54, 'KeyA')
  go(74, 'KeyS')
  assert.ok(s.lowRock)
  go(18, 'Space')
  assert.ok(s.vault)
  assert.ok(s.y > 1.45)
  go(32)
  assert.equal(s.vault, null)
  assert.equal(s.y, ground(s.x, s.z))
  assert.equal(s.z, 1.26)
  go(45, 'Space')
  assert.equal(s.z, -1.26)
  go(72, 'KeyW')
  go(54, 'KeyD')
  go(26, 'KeyS')
  assert.ok(s.near)
  go(1, 'Space')
  assert.ok(!s.action)
  go(84)
  assert.equal(s.state, 'idle')
  go(600, 'KeyD', 'ShiftLeft')
  assert.ok(legal(s.x, s.z))
  s.home()
  assert.equal(s.z, start.z)
})
test('bay: corrupt, blocked and stale stores protect the original progress', () => {
  const { s, map } = fixture('{')
  s.home()
  assert.ok(s.book.problem)
  assert.equal(map.get(saveKey), '{')
  const { s: lost } = fixture(JSON.stringify({ version: 1, ids: [1], safe: { x: 300, z: 3 } }))
  assert.equal(lost.x, start.x)
  assert.deepEqual(lost.book.data.ids, [1])
  assert.ok(
    notebook(() => {
      throw Error('disabled')
    }).problem,
  )
  const denied = notebook(() => ({
    getItem: () => null,
    setItem: () => {
      throw Error('full')
    },
  }))
  denied.persist()
  assert.ok(denied.problem)
})
