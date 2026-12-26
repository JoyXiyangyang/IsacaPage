import { test } from 'node:test'
import assert from 'node:assert/strict'
import { floors, stoneAt, woodAt, steps, boards } from '../src/terrain.ts'
import { Exploration } from '../src/simulation.ts'
import { createSave } from '../src/save.ts'

function fixture(x, z, y = 0) {
  const store = new Map()
  const save = () =>
    createSave(() => ({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }))
  const s = new Exploration(save())
  s.player = { x, z, y: floors(x, z, y) }
  let before = new Set(),
    taps = 0
  s.sound = (n) => {
    if (n === 'step') taps++
  }
  function tick(...buttons) {
    const keys = new Set(buttons)
    const count = taps
    s.step(1 / 60, { keys, pressed: new Set(buttons.filter((k) => !before.has(k))) })
    if (s.footing.active) assert.equal(taps - count, s.footing.feet.filter((f) => f.contact).length)
    before = keys
  }
  return { s, tick, load: () => new Exploration(save()) }
}
for (const wood of [true, false])
  for (const speed of [2.25, 4.6, 8.6]) {
    test((wood ? 'cabin' : 'village') + ' foot locks, camera guide and contacts at ' + speed, () => {
      const { s, tick } = wood ? fixture(17.25, 3.5) : fixture(-2, 11.2)
      if (wood) s.yaw = -Math.PI / 2
      if (speed === 2.25) tick('KeyX')
      const stride = Math.round(((wood ? 4.99 : 11.65) * 60) / speed)
      for (const key of ['KeyA', 'KeyD']) {
        let previous,
          locks = [null, null],
          contacts = 0
        for (let i = 0; i < stride; i++) {
          tick(key, ...(speed > 5 ? ['ShiftLeft'] : []))
          const g = s.footing
          if (!g.active || g.weight < 0.99) continue
          assert.ok(s.grounded)
          if (previous !== undefined) assert.ok(Math.abs(g.height - previous) < (wood ? 0.145 : 0.064))
          previous = g.height
          for (const [j, f] of g.feet.entries()) {
            if (f.contact) contacts++
            if (!f.planted) {
              locks[j] = null
              continue
            }
            const slab = (wood ? woodAt : stoneAt)(f.x, f.z)
            if (slab) assert.ok(Math.abs(f.y - slab.y - slab.cap) < 1e-6)
            const pos = [f.x, f.y, f.z]
            if (locks[j]) assert.deepEqual(pos, locks[j])
            locks[j] = pos
          }
        }
        assert.ok(contacts >= 2)
        for (let i = 0; i < 28; i++) tick()
      }
    })
  }
test('a stop, reversal, jump and reset release the old feet; saves keep collision height', () => {
  for (const { x, y, z } of [steps[7], boards[6]]) {
    const { s, tick, load } = fixture(x, z, y)
    tick()
    assert.ok(s.footing.active)
    s.checkpoint(true)
    assert.deepEqual(load().player, s.player)
    const dir = x > 0 ? 'KeyS' : 'KeyA'
    for (let i = 0; i < 10; i++) tick(dir)
    for (let i = 0; i < 25; i++) tick()
    assert.ok(s.footing.feet.every((f) => f.planted))
    for (let i = 0; i < 10; i++) tick(x > 0 ? 'KeyW' : 'KeyD')
    tick('Space')
    assert.ok(!s.grounded && !s.footing.active)
    s.resetPosition(true)
    assert.ok(!s.footing.active)
  }
})
test('lower level under the bridge ignores the steps above', () => {
  const { s, tick } = fixture(17.25, 4.7, -3)
  tick()
  assert.equal(s.player.y, -3)
  assert.ok(!s.footing.active)
})

test('diagonal approaches keep contact until stepping out of a flight', () => {
  for (const { x, y, z } of [steps[7], boards[6]]) {
    const { s, tick } = fixture(x, z, y)
    const wood = x > 0
    for (let i = 0; i < 10; i++) {
      tick('KeyA', 'KeyS')
      assert.ok(s.grounded && s.footing.active)
      for (const f of s.footing.feet) {
        assert.ok([f.x, f.y, f.z].every(Number.isFinite))
        const slab = wood ? woodAt(f.x, f.z) : stoneAt(f.x, f.z)
        if (f.planted && slab) assert.ok(Math.abs(f.y - slab.y - slab.cap) < 1e-6)
      }
    }
    for (let i = 0; i < 36; i++) tick(wood ? 'KeyA' : 'KeyS')
    assert.ok(!s.footing.active)
    assert.ok(s.footing.feet.every((f) => !f.planted && !f.contact))
  }
})
