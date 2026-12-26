import { SphereGeometry } from 'three'
import { Batch, v } from './landmarks/batch.ts'
import { blocks, inside, natural, pathDist, randomStream } from './terrain.ts'

// Place flowers and low lenses of rock outside the playable paving. Separate
// seeds let us thin the flowers without moving stones, shrubs or trees.
const banks = [
  [-3.36, 18.4, 1.16],
  [3.08, 17.6, 1.06],
  [-3.23, 15.8, 0.78],
  [3.61, 14.8, 0.89],
  [-5.18, 13.43, 1.23],
  [-8.23, 12.93, 0.91],
  [-2.97, 8.8, 0.86],
  [2.66, 7.35, 1.04],
  [-1.97, 4.16, 0.7],
  [6.2, 5.36, 0.88],
  [-13.85, 12.37, 0.76],
  [-15.08, 8.9, 0.8],
  [-2.95, -2.3, 0.72],
  [2.12, -4.16, 0.72],
  [7.75, 9.42, 0.86],
  [29.6, 4.84, 0.88],
  [32.5, 3.65, 0.94],
]
const hues = [0xfff4d1, 0xffc523, 0xfa8741, 0xb198fa, 0xfff9e8]
const pebble = new SphereGeometry(1, 6, 4)
const stone = [0xb09b81, 0x988e80, 0x7e8582, 0xc1aa8b]
const { sin, cos, PI } = Math
function bankHeight(x: number, z: number, r: number) {
  const p = natural(x, z)
  if (p.edge > -r || pathDist(x, z) < r || blocks.some((b) => inside(x, z, b, r))) return
  return p.height
}

export function vergeRocks(b: Batch) {
  const rng = randomStream(715)
  for (const [x, z, s] of banks) {
    for (let i = 0; i < 6; i++) {
      const r = (i === 0 ? 0.64 : 0.13 + rng() * 0.23) * s
      const a = 2.4 * i + x,
        dx = x + cos(a) * s * 0.91,
        dz = z + sin(a) * s * 0.72
      const y = bankHeight(dx, dz, r)
      if (y === undefined) continue
      const h = r * (0.51 + 0.43 * rng())
      const color = stone[(i + Math.floor(10 * s)) % stone.length]
      const center = v(dx, y - h * 0.26, dz)
      if (i === 0) b.oval(color, center, r, h, r * 0.84)
      else b.shape(pebble, color, center, undefined, v(r, h, r * 0.84), 0.32)
    }
  }
}

// One double-sided cluster in the existing moving meadow. Heads tilt into
// the breeze, with a higher central disk and a fan of scalloped petals.
export function vergeFlowers(b: Batch) {
  const rng = randomStream(5102)
  for (const [k, [x, z, scale]] of banks.entries()) {
    const main = hues[k % hues.length]
    for (let i = 0; i < 17; i++) {
      const a = i * 2.39996,
        d = scale * Math.sqrt(rng())
      const u = x + cos(a) * d,
        w = z + sin(a) * d
      const y = bankHeight(u, w, 0.27)
      if (y === undefined) continue
      const h = scale * (0.3 + rng() * 0.46 + 0.11 * cos(u * 6 + w))
      const radius = scale * (0.054 + 0.057 * rng())
      const c = i % 4 === 0 ? 0xfff7df : i % 5 === 0 ? 0xffb920 : main
      const lean = 0.12 * cos(a)
      const head = v(u + lean, y + h, w + 0.058)
      b.face(0x729233, v(u - 0.011, y - 0.019, w), v(u + 0.011, y - 0.019, w), head)
      const root = v(u + lean * 0.59, y + h * 0.59, w + 0.034)
      b.face(0x95b339, root, root.clone().add(v(0.035, 0.08, 0.046)), root.clone().add(v(0.12, 0.135, 0)))
      const tilt = 0.68 + 0.32 * sin(a * 4)
      const point = (angle: number, length: number, raise: number) => {
        const radial = cos(angle) * radius * length,
          across = sin(angle) * radius * length
        return head
          .clone()
          .add(v(radial, across * cos(tilt) + raise * sin(tilt), -across * sin(tilt) + raise * cos(tilt)))
      }
      for (let j = 0; j < 7; j++) {
        const t = a + (2 * PI * j) / 7
        const lo = point(t - 0.42, 0.7, 0.013),
          hi = point(t + 0.42, 0.7, 0.013)
        const end = radius * (0.25 + 0.14 * sin(t * 2.57))
        b.face(c, head, lo, hi, undefined, 0.81)
        b.face(c, lo, point(t - 0.22, 1, end), point(t + 0.22, 1, end), hi, 1.32)
        b.face(0xffb12c, point(0, 0, 0.028), point(t, 0.33, 0.009), point(t + (2 * PI) / 7, 0.33, 0.009))
      }
    }
  }
}
