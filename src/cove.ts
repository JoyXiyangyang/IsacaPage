import * as T from 'three'
import {
  Batch,
  finish,
  detailPair,
  v,
  brass,
  bark,
  ivory,
  indigo,
  timber,
  cut,
  teal,
} from './landmarks/batch'
import { paint } from './landmarks/paint'
import { pathSurface, rockSurface } from './surfaces'
import { breathAt } from './tide'
import { grow, bend } from './vegetation'
import { outcrop } from './archipelago'
import { vault } from './grotto'
import { vergeFlowers, vergeRocks } from './verge'
import {
  steps as stoneSteps,
  boards,
  blocks,
  inside,
  clamp,
  smooth,
  pathDist,
  natural,
  randomStream,
  distance,
} from './terrain'
import type { Exploration } from './simulation'

const { sin, cos, PI } = Math
const rocks = [0x738790, 0x858e91, 0x9d9e8e, 0xabaa93, 0xb7ac92, 0x828b7c]
const leaf = [0x85ac39, 0x9fc13e, 0x82a637, 0x5c9e52, 0x51924c, 0xccce4d]
const flower = [0xfcd036, 0xffb623, 0xfff6c3, 0xfff7de, 0xff7859, 0x9792ec, 0x9ca7ff]
function ground(scene: T.Scene) {
  const rock = rockSurface()
  const coast = new Map<number, Batch>()
  const skirt = new Batch()
  const tints = new Batch()
  // Separate the deep apron from the playable shoreline so a low camera
  // can reject whole sectors instead of shading the entire island.
  function sector(x: number, z: number, deep: boolean) {
    const key = Math.floor(x / 13) * 100 + Math.floor(z / 13) + (deep ? 1000 : 0)
    if (!coast.has(key)) coast.set(key, new Batch())
    return coast.get(key)!
  }
  const b = new Batch(),
    step = 0.5,
    r = randomStream(75)
  const point = (x: number, z: number) => v(x, natural(x, z).height, z)
  for (let i = -62; i < 88; i++)
    for (let j = -39; j < 56; j++) {
      const x = i * step,
        z = j * step,
        mid = natural(x + 0.25, z + 0.25)
      if (mid.edge > 0) continue
      const pts = [point(x, z), point(x, z + step), point(x + step, z + step), point(x + step, z)]
      b.face(0xffffff, pts[0], pts[1], pts[2], pts[3])
      if (mid.edge > -1)
        for (let l = 0; l < 4; l++) {
          const a = pts[l],
            e = pts[(l + 1) % 4],
            mx = (a.x + e.x) / 2,
            mz = (a.z + e.z) / 2
          if (natural(mx * 2 - x - 0.25, mz * 2 - z - 0.25).edge <= 0) continue
          const low = -24 - r() * 10
          const walls = sector(mx, mz, false),
            deep = sector(mx, mz, true)
          skirt.face(0x667c8e, a, e, v(e.x, low, e.z), v(a.x, low, a.z))
          const q = b.pick(rocks)
          if ((i + j + l) % 3 === 0) {
            const dip = 0.63 * sin(mx * 0.76 + mz * 0.32)
            const lens = sin(mx * 1.71 - mz * 0.49) + 0.43 * cos(mz * 2.17 + mx)
            const depth = 2.43 + 0.48 * lens
            outcrop(
              walls,
              q,
              v(mx, a.y - depth - 0.21 + dip * 0.19, mz),
              1.62 + 0.37 * lens,
              depth,
              1.35 - 0.19 * lens,
              0.32,
            )
            outcrop(deep, 0x617c88, v(mx, -8 + dip, mz), 2.18, 5.4, 1.78, 0.37)
          }
          if (r() < 0.5) {
            const patch = cos(2.3 * mx + 0.73 * mz)
            walls.oval(
              tints.pick(leaf),
              v(mx, a.y - 0.34 + 0.12 * patch, mz),
              0.72 + 0.29 * patch,
              0.24 + 0.067 * patch,
              0.51 - 0.22 * patch,
            )
          }
          if (r() < 0.17) outcrop(deep, 0x617487, v(mx, -17, mz), 2, 11, 2)
        }
    }
  vergeRocks(skirt)
  const mesh = b.mesh('风铃岬 · 石板路')
  mesh.material = pathSurface(mesh.geometry)
  mesh.castShadow = false
  for (const walls of [skirt, ...coast.values()]) {
    const cliff = walls.mesh('海崖', rock)
    // The cliff lies below the path and never shadows a playable surface.
    cliff.castShadow = false
    // Shade strata after the opaque deck, path and cabin have filled depth.
    cliff.renderOrder = 3
    cliff.geometry.computeBoundingBox()
    scene.add(cliff)
  }
  // Individual limestone treads use the same run, depth and rise as foot contact.
  function staircase(fine: boolean) {
    const steps = new Batch()
    steps.fine = fine
    for (let i = 0; i < stoneSteps.length; i++) {
      const { x, y, z, cap, width } = stoneSteps[i]
      const w = width / (3 + (i % 2))
      for (let j = 0; j < 3 + (i % 2); j++) {
        const mid = z - width / 2 + w * (j + 0.5)
        const drift = 0.012 * sin(6.5 * i + j * 31)
        steps.tagged(finish.stone, () =>
          steps.rim(
            steps.pick([0xb6a996, 0xd1bda3, 0xc6b399, 0xe0cdad, 0xbcae9c]),
            x,
            y + cap - 0.13,
            mid,
            0.494 + drift,
            0.26,
            w - 0.014,
            0.021 + drift * 0.42,
          ),
        )
        if (fine) {
          const lip = x + 0.208 + drift * 0.5
          const tread = y + cap + 0.0012
          for (let t = 0; t < 3; t++) {
            const m = mid + w * (t - 1) * 0.29
            steps.face(
              0xf6deb7,
              v(lip, tread, m - 0.064),
              v(lip, tread, m + 0.063),
              v(lip - 0.012 - 0.008 * sin(i + j + t), tread, m - 0.024),
            )
          }
        }
      }
      for (const side of [-1, 1]) {
        const edge = z + side * 2
        steps.rim(i % 3 ? 0xa99c87 : 0x837f73, x, y - 0.116, edge, 0.494, 0.37, 0.23)
        if (i % 4 === 0) {
          if (fine) {
            steps.rim(0x887263, x, y + 0.063, edge, 0.39, 0.084, 0.368, 0.035)
            steps.post(0xdac7a8, x, y + 0.103, edge, 0.062, 0.192, 14, 0.162)
            steps.post(0xaf8651, x, y + 0.39, edge, 0.037, 0.155, 16)
          }
          steps.post(0xb3a38d, x, y - 0.24, edge, 0.75, 0.17, fine ? 16 : 8, 0.14)
          steps.post(0xe8d4ad, x, y + 0.5, edge, 0.1, 0.19, fine ? 16 : 8)
          steps.post(0x866957, x, y + 0.45, edge, 0.05, 0.149, fine ? 16 : 8)
          steps.post(0xf8dfbc, x, y + 0.6, edge, 0.033, 0.19, fine ? 16 : 8, 0.148)
          steps.cap(brass, v(x, y + 0.645, edge), 0.089)
        } else {
          for (let k = 0; k < 4; k++) {
            const r = 0.108 + 0.062 * (1 + sin(i * 7 + k))
            const p = v(
              x + (k - 1.5) * 0.103,
              y + 0.083 + 0.11 * cos(i * 3.6 + k),
              edge + 0.067 * side * cos(k),
            )
            // Break the ruler-straight row along the lawn side of the balustrade.
            p.z += side * (0.05 + 0.12 * sin(i * 3 + k))
            p.y += 0.052 * cos(i + side * k)
            steps.sprig(p, r, steps.pick(flower))
          }
        }
      }
    }
    return paint(steps.mesh('钟楼村 · 海蚀灰岩台阶'))
  }
  scene.add(mesh, detailPair(staircase(true), staircase(false), v(-8, 1.7, 11), 18))
}
function flora(scene: T.Scene) {
  const b = new Batch(),
    r = randomStream(41)
  for (let n = 0; n < 18000; n++) {
    const x = r() * 48 - 30,
      z = r() * 44 - 17
    const { edge, height: y } = natural(x, z)
    if (edge > 0 || pathDist(x, z) < 0.06 || (z < -6 && x > -4) || blocks.some((o) => inside(x, z, o, 0.18)))
      continue
    const h = r() ** 2 * 0.26 + 0.062,
      w = 0.008 + r() * 0.013,
      a = r() * 6.28
    for (let l = 0; l < 3; l++) {
      const dx = cos(a + l * 2.1),
        dz = sin(a + l * 2.1)
      b.face(
        b.pick(leaf),
        v(x - w * dx, y - 0.028, z - w * dz),
        v(x + w * dx, y - 0.028, z + w * dz),
        v(x + 0.12 * dz, y + h * (0.7 + r() * 0.5), z - 0.09 * dx),
      )
    }
    if (r() < 0.042) {
      const col = b.pick(flower),
        size = 0.025 + 0.026 * r()
      const top = v(x + 0.06, y + h + 0.07, z)
      b.face(0x50874a, v(x - 0.02, y, z), v(x + 0.02, y, z), top)
      for (let l = 0; l < 5; l++) {
        const a = l * PI * 0.4
        const tip = (k: number, s: number, dy: number) =>
          top.clone().add(v(cos(k) * size * s, dy, sin(k) * size * s))
        b.face(col, top, tip(a - 0.54, 1, 0.036), tip(a, 1.25, 0.05), tip(a + 0.54, 1, 0.036))
      }
      b.face(
        0xffb924,
        top.clone().add(v(-0.038, 0.036)),
        top.clone().add(v(0, 0.047, 0.032)),
        top.clone().add(v(0.038, 0.036)),
        top.clone().add(v(0, 0.046, -0.032)),
      )
    }
  }
  vergeFlowers(b)
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const wind = { value: 0, contact: { value: new T.Vector4() }, gust: { value: new T.Vector2() } }
  mat.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind
    s.vertexShader =
      'uniform float uWind;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n transformed.x+=.026*sin(uWind*1.85+position.z*1.6+position.x*.72);',
      )
    bend(s, wind, false)
  }
  const meadow = b.mesh('风中花草', mat)
  const vertices = meadow.geometry.getAttribute('position')
  const pigment = meadow.geometry.getAttribute('color')
  const weights = new Float32Array(vertices.count)
  for (let i = 0; i < weights.length; i++) {
    const y = natural(vertices.getX(i), vertices.getZ(i)).height
    const tip = (weights[i] = smooth(0, 0.25, vertices.getY(i) - y))
    pigment.setXYZ(
      i,
      pigment.getX(i) * (0.44 + 0.82 * tip),
      pigment.getY(i) * (0.57 + 0.55 * tip),
      pigment.getZ(i) * (0.77 + 0.16 * tip),
    )
  }
  meadow.geometry.setAttribute('blade', new T.BufferAttribute(weights, 1))
  meadow.castShadow = false
  scene.add(meadow)
  grow(scene, wind)
  return wind
}
function stonework(scene: T.Scene) {
  const b = new Batch(),
    r = randomStream(122)
  for (const block of blocks.filter((o) => o.kind !== 'wall')) {
    const { x, z, base, h, w, d } = block
    b.box(0x7b8177, x, base + h * 0.5 - 0.08, z, w, h, d)
    const layers = Math.ceil(h / 0.5),
      cols = Math.ceil(w / 0.86)
    for (let i = 0; i < layers; i++) {
      const offset = (i % 2) * 0.5
      for (let j = 0; j < cols + offset; j++) {
        const left = Math.max(0, j - offset),
          right = Math.min(cols, j + 1 - offset)
        b.rim(
          b.pick(rocks),
          x + ((left + right - cols) * w) / (2 * cols),
          base + (h * (i + 0.5)) / layers,
          z,
          (w * (right - left)) / cols - 0.032,
          h / layers - 0.035,
          d + 0.04 + r() * 0.13,
        )
      }
    }
    // Match the simulation lip exactly and keep a recessed bed below the joints.
    const pitch = (w + 0.16) / cols
    b.tagged(finish.stone, () => {
      b.box(0x837861, x, base + h - 0.057, z, w + 0.139, 0.069, d + 0.16)
      for (let i = 0; i < cols; i++) {
        const stone = [0xe4d3a7, 0xe5d6b7, 0xd9c6a3, 0xe1ceb0][(i * 3 + cols) % 4]
        b.rim(
          stone,
          x + (i + 0.5 - cols / 2) * pitch,
          base + h - 0.04,
          z,
          pitch - 0.008,
          0.1,
          d + 0.19,
          0.016,
        )
      }
    })
    for (let i = 0; i < 9; i++) {
      const dx = x + (r() - 0.5) * w
      const length = 2 + Math.floor(r() * 11)
      for (let j = 0; j < length; j++)
        b.sprig(
          v(dx + 0.072 * sin(j), base + h - 0.106 * j, z + d / 2 + 0.13),
          0.208 - (0.078 * j) / length,
          j % 4 ? undefined : ivory,
          true,
        )
    }
  }
  // Cut voussoirs, a gilded keystone and trailing ivy above the short path.
  for (let j = 0; j < 15; j++) {
    const a = ((j + 0.02) * PI) / 15,
      end = ((j + 0.98) * PI) / 15
    const point = (theta: number, radius: number, side: number) =>
      v(-9 + cos(theta) * radius, 4.65 + sin(theta) * radius, 1.25 + side * (j === 7 ? 0.55 : 0.46))
    const top = j === 7 ? 3.12 : 2.91 + r() * 0.09
    for (const side of [-1, 1]) {
      const face = (t: number, d: number) => point(t, d, side)
      b.face(
        j === 7 ? brass : b.pick([0xe3d6ad, 0xc6c1a7, 0xb9b298]),
        face(a, 2),
        face(a, top),
        face(end, top),
        face(end, 2),
      )
      b.face(ivory, face(a, 2.72), face(a, 2.8), face(end, 2.8), face(end, 2.72))
    }
    for (const rad of [2, top])
      b.face(0xadad95, point(a, rad, 1), point(end, rad, 1), point(end, rad, -1), point(a, rad, -1))
    if (j === 7 || j % 3 === 1) continue
    const vine = point(a, top, 1)
    for (let k = 0; k < 4 + 9 * sin(a); k++) {
      vine.y -= 0.12
      vine.z = 1.77
      b.sprig(
        vine.clone().add(v(sin(k * 1.42) * 0.14, 0, 0.03)),
        0.21,
        k % 3 === 2 ? b.pick(flower) : undefined,
        true,
      )
      if (k < 6) b.sprig(vine.clone().add(v(-0.21, 0.18, 0.016)), 0.23, k % 2 ? 0xfff1bd : undefined, true)
    }
  }
  for (const x of [-11.45, -6.55]) {
    b.post(0xb9b197, x, 0.8, 1.25, 3.9, 0.45, 20, 0.422)
    b.post(0x89745c, x, 4.07, 1.25, 0.07, 0.438, 20, 0.466)
    b.post(0xe5d0a4, x, 4.14, 1.25, 0.12, 0.466, 20, 0.506)
    b.post(0xc5b691, x, 4.32, 1.25, 0.094, 0.49, 20, 0.55)
    // Anchor each plinth in the slope on its own side of the path.
    const base = natural(x, 1.25).height
    b.rim(0xe8dab7, x, base - 0.07, 1.25, 1.12, 0.59, 1.12, 0.05)
    b.post(0xb29b76, x, base + 0.21, 1.25, 0.18, 0.553, 18, 0.44)
    b.rim(ivory, x, 4.52, 1.25, 1.13, 0.24, 1.12, 0.035)
    b.post(brass, x, 4.25, 1.25, 0.077, 0.498, 20)
  }
  scene.add(paint(b.mesh('花坡 · 岩沿和石拱')))
  // Sparkling basalt grotto. Leave the tunnel mouth and the inner lookout open.
  for (let i = 0; i < 34; i++) {
    const a = i * 0.166 - 0.99,
      x = 34 + cos(a) * 6.35,
      z = -6 - sin(a) * 8.5
    if ((z > -1 && x < 34) || (z < -10 && Math.abs(x - 34) < 4.5)) continue
    const rise = 5.47 + 0.92 * cos(3 * a) + 0.84 * r()
    outcrop(b, b.pick([0x384f6a, 0x3e5667, 0x778993, 0x4d777d]), v(x, 1, z), 1.3 + r(), rise - 1, 1.6, a)
    outcrop(b, 0x6d9257, v(x, rise, z), 1.65, 0.31, 1.53, a)
    for (let j = 0; j < 4; j++)
      b.oval(
        b.pick([0x61e8e0, 0x349fb9, 0x9ffcf4]),
        v(x - 1.55 * cos(a), r() * 2, z + sin(a) * 1.4),
        0.22,
        r() + 0.22,
        0.3,
      )
  }
  vault(b)
  const cave = b.mesh('潮洞', rockSurface())
  cave.renderOrder = 2
  scene.add(cave)
  for (let i = 0; i < 32; i++) {
    const a = i * 0.8,
      rad = 2 + 5 * r()
    outcrop(
      b,
      b.pick(rocks),
      v(14 + cos(a) * rad, 36 + r() * 1.7, -23 + sin(a) * rad),
      3,
      1.35 + r() * 1.65,
      3,
      a,
    )
    for (let k = 0; k < 9; k++)
      b.oval(
        b.pick(leaf),
        v(14 + cos(a) * rad, 35.6 - k * 0.33, -23 + sin(a) * rad),
        0.36 - k * 0.032,
        0.42,
        0.27,
      )
  }
  const grotto = b.mesh('潮洞与悬崖', rockSurface())
  grotto.renderOrder = 2
  scene.add(grotto)
  // Steps to the hidden boat below the south side of the bridge.
  for (let i = 0; i < 16; i++) {
    const board = boards[i]
    if (board)
      b.rim(
        i % 2 ? timber : cut,
        board.x,
        board.y + board.cap - 0.085,
        board.z,
        board.width,
        0.17,
        board.run + 0.02,
      )
    b.box(i % 2 ? cut : timber, 19.5, -3.14, 2.98 + i * 0.39, 7, 0.25, 0.38)
  }
  b.box(bark, 21, -1.86, 4, 3.9, 2.35, 0.18)
  for (const x of [19, 23]) b.post(cut, x, -3, 4, 2.65, 0.11)
  b.box(brass, 21, -1.7, 4.14, 1.78, 1.12, 0.13)
  b.box(ivory, 21, -1.7, 4.22, 1.66, 1, 0.04)
  // Hand-painted postcard of the port before the sky rose.
  b.box(teal, 21, -1.92, 4.25, 1.56, 0.43, 0.025)
  for (let i = 0; i < 6; i++) {
    const x = 20.4 + i * 0.21
    b.box(0xbc835d, x, -1.59, 4.27, 0.18, 0.24, 0.03)
    b.face(0x995241, v(x - 0.12, -1.48, 4.29), v(x, -1.35, 4.29), v(x + 0.12, -1.48, 4.29))
  }
  b.face(ivory, v(21.46, -1.98, 4.28), v(21.63, -1.96, 4.28), v(21.46, -1.66, 4.28))
  for (let i = 0; i < 6; i++) {
    const x = -18.7 + (i % 2) * 0.38,
      z = 5.88 - i * 0.39
    b.oval(0x846c56, v(x, 3.05, z), 0.094, 0.024, 0.151)
  }
  for (const x of [-1.9, 1.9]) {
    for (let i = 0; i < 4; i++) {
      const z = 12.75 + i * 2.41,
        dx = x * 1.34
      b.post(timber, dx, 0, z, 0.93, 0.09, 8)
      b.post(brass, dx, 0.85, z, 0.085, 0.095, 8)
      if (i) b.cable(0xd89e60, v(dx, 0.82, z - 2.41), v(dx, 0.82, z), 0.032, 0.25)
    }
  }
  const boardsAndRails = paint(b.mesh('海岸遗迹'), 'upright')
  boardsAndRails.renderOrder = -1
  scene.add(boardsAndRails)
  const door = new Batch()
  for (let i = 0; i < 9; i++) door.box(i % 2 ? cut : timber, 0.14 + i * 0.25, 0, 0, 0.246, 2.16, 0.12)
  door.box(bark, 1.12, 0.67, 0.08, 2.21, 0.12, 0.08)
  door.box(bark, 1.12, -0.61, 0.08, 2.21, 0.12, 0.08)
  door.oval(brass, v(2, -0.2, 0.16), 0.1)
  const hatch = paint(door.mesh('船舱门'), 'upright')
  hatch.renderOrder = -2
  hatch.position.set(19.79, -1.75, 4.39)
  scene.add(hatch)
  return hatch
}

export function createCove(scene: T.Scene) {
  ground(scene)
  const wind = flora(scene)
  const hatch = stonework(scene)
  return (s: Exploration, dt: number) => {
    wind.value = s.t
    const p = s.player
    const weight = wind.contact.value.w
    wind.contact.value.set(
      p.x,
      p.y,
      p.z,
      weight + ((s.grounded ? clamp(0.44 + s.speed * 0.14, 0, 1) : 0) - weight) * (1 - Math.exp(-dt * 9)),
    )
    wind.gust.value.set(s.whale.x, breathAt(s.phase) * 0.74 + 0.35 + 1.32 * s.passage.swell)
    hatch.rotation.y += ((s.cabin ? -1.58 : 0) - hatch.rotation.y) * (1 - Math.exp(-10 * dt))
  }
}
