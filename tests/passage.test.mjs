import test from 'node:test'
import assert from 'node:assert/strict'
import { Exploration } from '../src/simulation.ts'
import { createSave, key } from '../src/save.ts'
import { onPier } from '../src/passage.ts'
import { pierHeight } from '../src/terrain.ts'
import { controls, route } from './route.mjs'

function journey(safe) {
  const data = new Map()
  if (safe) data.set(key, JSON.stringify({ version: 1, terrain: 2, ids: [2], muted: true, safe }))
  const s = new Exploration(
    createSave(() => ({ getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) })),
  )
  let last = new Set()
  const stages = new Set()
  const events = []
  const frame = (buttons = '') => {
    const prev = { ...s.whale }
    const keys = new Set([...buttons].map((c) => controls[c]))
    s.step(1 / 60, { keys, pressed: new Set([...keys].filter((k) => !last.has(k))) })
    last = keys
    const w = s.whale
    assert.ok(Math.hypot(w.x - prev.x, w.y - prev.y, w.z - prev.z) < 2.2, 'continuous flight at ' + s.t)
    if (events.at(-1)?.stage !== s.passage.stage) events.push({ stage: s.passage.stage, time: s.t })
    stages.add(s.passage.stage)
  }
  const hold = (n, k) => {
    for (let i = 0; i < n; i++) frame(k)
  }
  return { s, hold, stages, events }
}
for (const [speed, k, count] of [
  ['sprint', 'w!', 259],
  ['run', 'w', 482],
  ['walk', 'w', 983],
]) {
  test('pier first approach and original lift timing at ' + speed, () => {
    const { s, hold, stages, events } = journey()
    if (speed === 'walk') hold(1, 'x')
    hold(count - (speed === 'walk' ? 2 : 1), k)
    assert.equal(s.traversal, null)
    hold(1, k)
    assert.equal(s.traversal?.kind, 'lift')
    assert.ok(stages.has('breach') && stages.has('pass'))
    assert.ok(Math.abs(s.phase - 6 - count / 60) < 0.001)
    hold(600)
    assert.equal(s.passage.stage, 'patrol')
    assert.equal(events.filter((e) => e.stage === 'breach').length, 1)
  })
}
test('only standing on the upper deck counts, and the bell route still has its own clock', () => {
  const { s, hold, events } = journey()
  assert.ok(!onPier({ x: 0, z: -11.8, y: -2.45 }))
  assert.ok(onPier({ x: 0, z: -11.8, y: pierHeight(-11.8) }))
  for (const [n, k, name] of route) {
    hold(n, k)
    if (name === 'below') assert.equal(events.filter((e) => e.stage === 'breach').length, 0)
    if (name === 'pier') {
      assert.equal(s.passage.stage, 'pass')
      assert.ok(s.whale.z < s.player.z && Math.abs(s.whale.x - s.player.x) < 13)
    }
    if (name === 'scope') assert.ok(s.scope && s.book.data.ids.includes(5))
  }
  assert.equal(s.book.data.ids.length, 18)
  assert.equal(events.filter((e) => e.stage === 'breach').length, 2)
})
test('a closed lift, an about turn, lingering, and crossing a seam never extend the lift or farm a pass', () => {
  const { s, hold, events } = journey()
  hold(25 * 60 + 1)
  hold(117, 'w!')
  hold(110, 's!')
  assert.ok(s.passage.age < 0)
  hold(191, 'w!')
  hold(28, 's!')
  hold(28, 'w!')
  assert.equal(s.liftActive, false)
  assert.equal(s.traversal, null)
  hold(2800)
  assert.equal(events.filter((e) => e.stage === 'breach').length, 1)
})
test('reload on the deck gives a continuous approach without granting discoveries', () => {
  const { s, hold, stages } = journey({ x: 0, z: -14, y: pierHeight(-14) })
  hold(300)
  assert.ok(stages.has('pass'))
  assert.deepEqual(s.book.data.ids, [2])
  assert.equal(s.book.data.muted, true)
})
test('east approach never changes the tide', () => {
  const { s, hold, stages } = journey({ x: 11, z: 3, y: 0 })
  hold(144, 'a')
  hold(24)
  hold(170, 'w')
  hold(240)
  assert.ok(stages.has('pass'))
  assert.equal(s.traversal, null)
  assert.ok(Math.abs(s.phase - (6 + s.t)) < 0.001)
})
test('an expiring lift completes even when the encounter is still beginning', () => {
  const { s, hold } = journey({ x: 1, z: -18, y: 1 })
  s.phase = 30.96
  s.liftTime = 0.04
  hold(4)
  assert.equal(s.liftActive, false)
  assert.equal(s.traversal?.kind, 'lift')
  hold(291)
  assert.equal(s.traversal, null)
  assert.equal(s.player.y, 16)
  assert.equal(s.liftActive, false)
})
