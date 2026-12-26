import * as T from 'three'
import { Batch, v } from './landmarks/batch'
import { outcrop } from './archipelago'
import { randomStream } from './terrain'
const { sin, cos, PI } = Math

// An unbroken vaulted bed of stone. Uneven longitudinal sections erode the mouth
// more than the ceiling and keep the original ground and tunnel clearance.
export function vault(b: Batch) {
  const r = randomStream(7184)
  const g = new T.BufferGeometry(),
    pos: number[] = [],
    faces: number[] = []
  const steps = 64,
    bands = 40
  const bend = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), 0.62)
  for (let i = 0; i <= steps; i++) {
    const a = PI * ((i / steps) * 1.29 - 0.145)
    for (let j = 0; j < bands; j++) {
      const t = (2 * PI * j) / bands,
        h = bend(cos(t)),
        z = bend(sin(t))
      const chip = 0.14 * sin(a * 8 + 2 * z) + 0.07 * sin(a * 19 - z) + 0.082 * cos(t * 6 + 4 * a)
      // Most weathering is on the seaward lip. Keep the inner span clear.
      const lip = Math.max(0, z) ** 3
      const ledge = lip * (0.28 * sin(3 * a + 0.61) + 0.18 * sin(13 * a - 3 * z))
      const dx = 3.76 + 1.36 * h + chip + Math.max(0, ledge)
      const x = dx * cos(a),
        y = (4.94 + 1.18 * h + chip) * sin(a)
      pos.push(
        31.5 + x,
        y + 0.12 + 0.15 * cos(x * 2.1) + 0.5 * ledge,
        -2.64 + ledge + z * (2.38 + 0.31 * sin(a * 7)) + 0.13 * sin(y * 3.4 + x * 0.7),
      )
      if (i) {
        const p = i * bands + j,
          q = i * bands + ((j + 1) % bands)
        faces.push(p - bands, p, q, q, q - bands, p - bands)
      }
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  b.shape(g, 0x638189, v())
  for (let i = 0; i < 13; i++) {
    const a = 0.13 + i * 0.244 + 0.051 * sin(2.7 * i)
    const x = 31.5 + cos(a) * 4.46,
      y = sin(a) * 5.4
    const scatter = sin(i * 2.34),
      tuft = 0.66 + 0.27 * cos(i * 4.37)
    const lip = 0.17 * scatter + 0.18 * sin(3 * a)
    outcrop(
      b,
      b.pick([0x658583, 0x83928c, 0x718079]),
      v(x, y, -1.56 + lip),
      0.55 + 0.68 * r(),
      0.84 + 0.13 * scatter,
      1.93,
      0.08,
    )
    if (i % 3 !== 0) {
      outcrop(
        b,
        0x527681,
        v(x + 0.13 * scatter, y - 0.18, -0.22 + lip),
        0.55,
        0.16 + 0.08 * scatter,
        0.81,
        0.21 * scatter,
      )
      b.oval(0x698c53, v(x - 0.16, y - 0.07, 0.33 + lip), 0.38, 0.096, 0.23)
    }
    const moss = v(x + 0.23 * scatter, y + 0.6 + 0.13 * scatter, 0.029 + lip)
    b.oval(b.pick([0x82a840, 0x99a638, 0x678f49]), moss, tuft, 0.21 + 0.073 * scatter, 0.48)
    const n = (i % 3 === 1 ? 4 : 1) + r() * 4
    for (let k = 0; k < n; k++)
      b.sprig(
        v(moss.x + 0.13 * cos(k * 2), moss.y + 0.08 - k * 0.227, moss.z + 0.402),
        0.26 - k * 0.012,
        k % 4 === 0 ? 0xffde71 : undefined,
      )
  }
  // Deep blue cracks and a ledge that forks around the mouth of the reversible stream.
  for (const z of [-7.08, -2.46]) {
    outcrop(b, 0x52707b, v(27.8, 2.38, z), 1.55, 2.48, 1.04)
    outcrop(b, 0x70906c, v(28.12, 4.88, z), 1.37, 0.29, 0.93)
  }
  for (let i = 0; i < 82; i++) {
    const a = PI * 2 * r(),
      x = 34 + cos(a) * (3.12 + r() * 0.39),
      z = -6 + sin(a) * (2.54 + 0.32 * r())
    if ((x < 33 && z > -5) || z < -8.51) continue
    const s = 0.08 + r() * 0.18
    b.oval(b.pick([0x548088, 0x86a595, 0x57858c]), v(x, 0.035, z), s, s * 0.43, s * 0.78, true)
    if (i % 4 === 0) b.sprig(v(x, 0.082, z), s, 0x80ffdf)
  }
}
