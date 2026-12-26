import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createTraveler } from '../src/actors/traveler.ts'
import { GroundGait, strideAt } from '../src/gait.ts'
import { blocks, smooth } from '../src/terrain.ts'

for (const [pose, speed] of [
  ['walk', 2.25],
  ['run', 4.6],
  ['sprint', 8.6],
]) {
  test(pose + ' keeps both boots still during support and sounds each heel strike', () => {
    const actor = createTraveler(),
      gait = new GroundGait()
    const { support } = strideAt(speed)
    const planted = [null, null]
    let steps = 0
    for (let i = 1; i < 246; i++) {
      const t = i / 60,
        old = gait.phase
      const step = gait.update(1 / 60, speed, 0, 0)
      actor.root.position.set(0, 0.012, speed * t)
      actor.update(t, speed, pose, 0, 0, () => 0, undefined, null, gait)
      if (i < 60) continue
      let landed = false
      for (const [k, { foot }] of actor.sides.entries()) {
        const phase = (gait.phase + (k === 0 ? 0.5 : 0)) % 1
        if (phase >= support) {
          planted[k] = null
          continue
        }
        if (phase < (old + (k === 0 ? 0.5 : 0)) % 1) landed = true
        const sole = foot.localToWorld(new Vector3(0, -0.108, 0.047))
        assert.ok(Math.abs(sole.y) < 0.018)
        if (planted[k]) assert.ok(Math.abs(sole.z - planted[k].z) < 0.012)
        planted[k] ??= sole
      }
      assert.equal(step, landed)
      steps += Number(step)
    }
    assert.ok(steps > 6)
  })
}

test('both palms hold the cap across offsets, approaches and different start times', () => {
  const actor = createTraveler()
  for (const wall of blocks.filter((b) => b.kind === 'climb')) {
    const sign = wall.x > 0 ? 1 : -1
    for (const [delay, distance, offset] of [
      [0, 0.3, 0],
      [1.03, 0.75, 0],
      [4.5, 1.16, 0.32],
      [6.8, 0.72, -0.43],
    ]) {
      const a = { x: wall.x, z: wall.z + sign * (wall.d / 2 + distance), y: wall.base }
      const b = { x: a.x + offset, z: wall.z + sign * (wall.d / 2 - 0.45), y: wall.base + wall.h }
      const route = { wall, a, b, duration: 0.79, elapsed: 0, kind: 'climb' }
      actor.root.rotation.y = Math.atan2(b.x - a.x, b.z - a.z)
      const anchors = []
      for (let i = 0; i <= 22; i++) {
        route.elapsed = i / 60
        const f = route.elapsed / route.duration
        const h = smooth(0.4, 1, f)
        actor.root.position.set(
          a.x + h * offset,
          a.y + wall.h * smooth(0, 0.74, f) + 0.36 * Math.sin(Math.PI * f) + 0.012,
          a.z + (b.z - a.z) * h,
        )
        actor.update(delay + route.elapsed, 0, 'climb', 0, 0, undefined, undefined, route)
        if (f < 0.25 || f > 0.42) continue
        for (const [k, { forearm }] of actor.sides.entries()) {
          const p = forearm.localToWorld(new Vector3(0, -0.266, 0.01))
          const gap = Math.hypot(p.y - b.y - 0.01, p.z - wall.z - (sign * (wall.d + 0.19)) / 2)
          assert.ok(gap < 0.082, 'grip distance ' + gap)
          anchors[k] ??= p
          assert.ok(anchors[k].distanceTo(p) < 0.024, 'sliding palm')
        }
      }
    }
  }
})
