import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { Batch, brass, finish, detailPair, v } from '../src/landmarks/batch.ts'
import { sails } from '../src/landmarks/harbor.ts'
import { vergeFlowers, vergeRocks } from '../src/verge.ts'
import { pathDist } from '../src/terrain.ts'
import { village } from '../src/landmarks/village.ts'

test('wall shade stays on the same four plaster faces across village detail levels', () => {
  for (const house of village((mesh) => mesh)) {
    const [near, far] = house.levels.map(({ object }) => object.geometry.attributes)
    const wallVertices = 4 * 15 * 17
    for (const wall of [near, far]) {
      for (let j = 0; j < wallVertices; j++) equal(wall.medium.getX(j), finish.lime)
      assert.notEqual(wall.medium.getX(wallVertices), near.medium.getX(0))
    }
    for (const attr of ['position', 'color']) {
      assert.deepEqual(
        near[attr].array.slice(0, wallVertices * 3),
        far[attr].array.slice(0, wallVertices * 3),
      )
    }
    // Window shadows should vary across the wall at the same height.
    const sill = Array.from({ length: 17 }, (_, j) => j * 15).find((i) => near.position.getY(i) <= 3 + 0.94)
    assert.ok(sill !== undefined)
    const row = Array.from({ length: 15 }, (_, j) => near.color.getX(sill + j))
    assert.ok(Math.max(...row) - Math.min(...row) > 0.03)
  }
})

test('verge flowers and shoulders stay off the path within the shared mesh budget', () => {
  for (const [populate, limit] of [
    [vergeFlowers, 7000],
    [vergeRocks, 3100],
  ]) {
    function generate() {
      const batch = new Batch()
      populate(batch)
      return batch.mesh('test').geometry
    }
    const {
      index,
      attributes: { position },
    } = generate()
    assert.ok(index.count > 0 && index.count <= 3 * limit)
    assert.deepEqual(position.array, generate().attributes.position.array)
    for (let i = 0; i < position.count; i++) {
      assert.ok(Number.isFinite(position.getY(i)))
      assert.ok(pathDist(position.getX(i), position.getZ(i)) > 0)
    }
  }
})

test('cupped blossoms retain a curved rim and cost fewer triangles than closed petals', () => {
  const leaf = new Batch(),
    flower = new Batch()
  const point = v(0, 0, 0)
  leaf.sprig(point, 0.21, undefined, true)
  flower.sprig(point, 0.21, 0xffeecc, true)
  const base = leaf.mesh('foliage').geometry
  const g = flower.mesh('blossom').geometry
  const offset = base.attributes.position.count
  // Six petals and one 6 by 4 sphere in the centre.
  const triangles = (g.index.count - base.index.count) / 3
  assert.ok(triangles >= 6 * 12 + 36 && triangles <= 6 * 18 + 36)
  const { position, normal } = g.attributes
  for (let i = offset; i < position.count; i++) {
    equal(v().fromBufferAttribute(normal, i).length(), 1)
    assert.ok(v().fromBufferAttribute(position, i).distanceTo(point) < 0.36)
  }
  const at = (i) => v().fromBufferAttribute(position, offset + i)
  const rim = at(4).lerp(at(6), 0.5)
  assert.ok(rim.distanceTo(at(5)) > 0.01)
  assert.equal(leaf.random(), flower.random())
})

test('the fabric pattern remains on each of the three puzzle rays', () => {
  const { position, medium, pattern } = sails().geometry.attributes
  const panels = new Set()
  for (let i = 0; i < position.count; i++) {
    if (medium.getX(i) !== finish.canvas) continue
    const t = 20.4 / (position.getZ(i) + 19.4)
    const x = 15 + t * (position.getX(i) - 15)
    const y = 17.45 + t * (position.getY(i) - 17.45)
    const u = pattern.getX(i),
      v = pattern.getY(i)
    const panel = Math.round((x - 14.118 - 4.76 * u) / 5)
    equal(x, 14.118 + 5 * panel + 4.76 * u)
    equal(y, 4.28 + v * (0.28 + ([2.58, 2.19, 2.81][panel] - 0.28) * (1 - u)))
    panels.add(panel)
  }
  assert.deepEqual([...panels], [0, 1, 2])
})

test('the clay roll has continuous normals and a closed curved end', () => {
  const b = new Batch()
  b.barrel(0xb34a31, v(), v(0.48, -0.23, 0), 0.15)
  const {
    attributes: { normal, position },
    index,
  } = b.mesh('test').geometry
  const point = (i) => v().fromBufferAttribute(position, i)
  for (let i = 0; i < position.count; i++) equal(v().fromBufferAttribute(normal, i).length(), 1)
  for (let i = 0; i < index.count; i += 3) {
    const a = point(index.getX(i))
    const n = point(index.getX(i + 1))
      .sub(a)
      .cross(point(index.getX(i + 2)).sub(a))
    assert.ok(n.lengthSq() > 1e-12)
    assert.ok(n.dot(v().fromBufferAttribute(normal, index.getX(i))) > 0)
  }
})

const equal = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + ' vs ' + b)
function rail(fine) {
  const b = new Batch()
  b.fine = fine
  b.tagged(finish.stone, () => b.rim(0xba9984, -8, 1.2, 11, 0.5, 0.26, 1))
  const split = b.cursor
  b.cap(brass, v(-8, 2, 11), 0.1)
  b.cable(0xd19732, v(-8, 2, 11), v(-6, 2, 11), 0.04)
  return { mesh: b.mesh('test'), split }
}
test('stone bevels keep exact tread bounds, valid triangles and material boundaries', () => {
  for (const fine of [false, true]) {
    const { mesh, split } = rail(fine)
    const { position, normal, medium, flutter } = mesh.geometry.attributes
    const index = mesh.geometry.index
    const min = new Vector3(Infinity, Infinity, Infinity)
    const max = min.clone().negate()
    for (const attr of [normal, medium, flutter]) assert.equal(attr.count, position.count)
    for (let i = 0; i < position.count; i++) {
      equal(new Vector3().fromBufferAttribute(normal, i).length(), 1)
      if (i < split) {
        const p = new Vector3().fromBufferAttribute(position, i)
        min.min(p)
        max.max(p)
        equal(medium.getX(i), finish.stone)
      }
    }
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i),
        b = index.getX(i + 1),
        c = index.getX(i + 2)
      assert.ok(a < position.count && b < position.count && c < position.count)
      if (a >= split) continue
      const point = (j) => v().fromBufferAttribute(position, j)
      const n = point(b)
        .sub(point(a))
        .cross(point(c).sub(point(a)))
      assert.ok(n.dot(point(a).sub(v(-8, 1.2, 11))) > 0)
    }
    equal(max.y, 1.33)
    equal(min.y, 1.07)
    equal(min.x, -8.25)
    equal(max.x, -7.75)
    equal(max.z - min.z, 1)
    equal(medium.getX(split), finish.brass)
    equal(medium.getX(position.count - 1), finish.rope)
    equal(flutter.getX(position.count - 1), 0)
  }
})

test('landmark LOD preserves world placement and resists oscillations near the cutoff', () => {
  const near = rail(true).mesh,
    far = rail(false).mesh
  assert.ok(near.geometry.index.count > far.geometry.index.count)
  const center = v(-8, 1.2, 11)
  const pair = detailPair(near, far, center, 10)
  pair.updateMatrixWorld()
  for (const mesh of [near, far]) equal(mesh.localToWorld(center.clone()).distanceTo(center), 0)
  const cam = new PerspectiveCamera()
  // Enter the band from a known side. At first render, Three uses the far
  // mesh if the initial distance already lies inside the hysteresis band.
  for (const [distance, high] of [
    [9, false],
    [8, true],
    [9, true],
    [10.1, false],
    [9.6, false],
    [8.7, true],
    [9.7, true],
  ]) {
    cam.position.copy(center).add(v(0, 0, distance))
    cam.updateMatrixWorld()
    pair.update(cam)
    assert.equal(near.visible, high)
    assert.equal(far.visible, !high)
  }
})
