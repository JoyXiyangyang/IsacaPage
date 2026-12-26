import * as THREE from 'three'
import {
  Batch,
  finish,
  TAU,
  bark,
  brass,
  bronze,
  coral,
  cream,
  cut,
  hemp,
  indigo,
  iron,
  ivory,
  teal,
  timber,
  v,
  type Point,
} from './batch.ts'

import { bridgeHeight, pierHeight } from '../terrain.ts'
const planks = [0xd49965, 0xd09a6f, 0xbc7853, 0xc98553, 0xcb905f, 0xe5a46b, 0xb87d53]
const railWood = [0x74452e, 0x7a4631, 0x875436, 0x995835]
const nail = 0x46393b

function planking(pier: boolean) {
  const length = pier ? 15 : 19
  const count = Math.round(length / 0.363)
  return { pier, length, count, pitch: length / count, half: pier ? 3 : 2 }
}

// Local +X runs from shore to the end of the deck, local Y=0 is the walking surface.
function deck(b: Batch, pier: boolean) {
  const { length, half, count, pitch: step } = planking(pier)
  const height = pier ? 9.5 : 7.6
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * step
    const edge = half + 0.035 + b.random() * 0.092
    const top = b.random() * 0.018
    const board = b.pick(planks)
    b.tagged(finish.plank, () => b.rim(board, x, top - 0.103, 0, step - 0.019, 0.206, edge * 2, 0.015))
    b.box(0xe8b582, x - 0.5 * step + 0.019, top, 0, 0.014, 0.008, 2 * edge - 0.01)
    for (let j = 0; j < 5; j++) {
      const s = x + (b.random() - 0.5) * 0.26
      const z = -half + b.random() * (2 * half - 1.21)
      const y = top + 0.004
      b.face(
        j % 2 ? 0xa8684b : 0xe1ae79,
        v(s, y, z),
        v(s + 0.016, y, z + 0.17),
        v(s + 0.012, y, z + 0.3 + b.random() * 0.9),
      )
    }
    for (const sign of [-1, 1]) {
      const z = (half - 0.32) * sign
      if (b.fine) {
        b.post(0x74462e, x, top - 0.002, z, 0.009, 0.049, 8, 0.036)
        b.post(nail, x, top + 0.006, z, 0.008, 0.029, 8, 0.022)
      } else b.post(nail, x, top, z, 0.011, 0.028, 6)
    }
  }
  for (const side of [-1, 1]) {
    const z = side * (half - 0.18)
    for (let i = 0; i < count; i++) {
      b.box(timber, step * (i + 0.5), -0.35, z, step + 0.001, 0.37, 0.29)
      b.box(cut, step * (i + 0.5), -0.27, z + side * 0.156, step + 0.001, 0.083, 0.042)
    }
    if (!pier) {
      for (const x of [0, 6, 13.5, 19]) {
        b.post(timber, x, -0.39, z, 2.53, 0.135, 10, 0.099)
        b.post(brass, x, 2.09, z, 0.13, 0.123, 10)
        b.cap(hemp, v(x, 2.25, z), 0.097)
      }
      b.cable(hemp, v(0, 2, z), v(6, 2, z), 0.058, 0.61, 22)
      if (side < 0) b.cable(hemp, v(6, 2, z), v(13.5, 2, z), 0.058, 0.81, 24)
      b.cable(hemp, v(13.5, 2, z), v(19, 2, z), 0.058, 0.59, 20)
    }
    const rail = pier
      ? [0, 2.5, 5, 7.5, 10, 12.12]
      : side === 1
        ? [0, 2, 4, 6, 8.5, 11, 13.5, 16, 19]
        : [0, 2, 4, 6.5, 9, 11.5, 14, 16.5, 19]
    for (let i = 0; i < rail.length; i++) {
      const x = rail[i]
      const h = 1.03 + b.random() * 0.16
      b.post(b.pick(railWood), x, -0.46, z, h + 0.45, 0.118, b.fine ? 16 : 8, 0.097)
      // A chamfered cut, off-centre rings and a split across the end grain.
      b.post(cut, x, h - 0.01, z, 0.03, 0.097, b.fine ? 16 : 8, b.fine ? 0.086 : 0.097)
      if (b.fine) {
        const ring = (a: number, r: number) =>
          v(x + 0.009 + r * Math.cos(a), h + 0.021, z - 0.006 + r * Math.sin(a))
        for (let k = 0; k < 12; k++) {
          const a = (TAU * k) / 12,
            t = (TAU * (k + 1)) / 12
          for (const radius of [0.031, 0.059]) {
            const radiusAt = (u: number) => radius * (1 + 0.065 * Math.cos(3 * u + x))
            const r = radiusAt(a),
              q = radiusAt(t)
            b.face(0x995c35, ring(a, r), ring(t, q), ring(t, q + 0.005), ring(a, r + 0.005))
          }
        }
        b.face(bark, ring(x, 0.009), ring(x + 0.084, 0.074), ring(x - 0.043, 0.072))
        b.post(0x825437, x, 0.391, z, 0.033, 0.119, 12)
      }
      b.post(iron, x, 0.05, z, 0.089, 0.124, b.fine ? 16 : 8)
      if (b.fine) {
        b.post(bark, x, 0.767, z, 0.152, 0.12, 12)
        for (let j = 0; j < 3; j++)
          b.loop(j === 1 ? 0xba8350 : hemp, v(x, 0.789 + j * 0.055, z), 0.119, 0.031, true, 12)
        const dir = i === 0 ? 1 : -1
        b.rod(
          hemp,
          v(x - 0.069 * dir, 0.763, z - side * 0.105),
          v(x + 0.081 * dir, 0.931, z - side * 0.104),
          0.024,
          6,
        )
        b.post(iron, x, 0.022, z, 0.034, 0.143, 12)
      } else b.post(hemp, x, 0.762, z, 0.167, 0.138, 8)
      if (!i || (!pier && side === 1 && x === 8.5)) continue
      b.cable(hemp, v(rail[i - 1], 0.843, z), v(x, 0.843, z), 0.044, 0.22)
      b.cable(0xb07d52, v(rail[i - 1], 0.41, z), v(x, 0.41, z), 0.027, 0.135)
    }
    const piles = pier ? [0.44, 4.04, 7.64, 11.25, 14.58] : [0.5, 4.5, 8.9, 13.42, 18.46]
    for (const x of piles) {
      if (!pier && side === 1 && x > 5 && x < 14) continue
      const p = z * 0.86
      b.box(bark, x, -height / 2 - 0.3, p, 0.33, height, 0.38)
      b.box(iron, x, -0.88, p, 0.361, 0.21, 0.401)
      for (const s of [-1, 1]) {
        if (x + 1.67 * s > 0 && x + 1.67 * s < length) {
          b.beam(timber, v(x, -2.85, p), v(x + 1.67 * s, -0.42, p), 0.231)
        }
      }
      if (side === 1) b.box(timber, x, -0.55, 0, 0.38, 0.33, 2 * half + 0.21)
    }
  }
}

function telescope(b: Batch) {
  b.local(v(-1.65, 1, -17), -0.36, () => {
    for (let i = 0; i < 3; i++) {
      b.local(v(), (i * TAU) / 3, () => {
        const foot = v(0, 0.014, 0.628)
        const top = v(0, 1.243, 0.108)
        b.beam(timber, foot, top, 0.108, 0.12)
        b.rod(brass, foot, foot.clone().lerp(top, 0.134), 0.067)
        b.rod(iron, top, foot.clone().lerp(top, 0.8), 0.089)
        b.rod(bronze, v(0, 0.7, 0.345), v(0, 0.655, 0), 0.026)
      })
    }
    b.post(iron, 0, 0.619, 0, 0.76, 0.058)
    b.post(brass, 0, 1.158, 0, 0.14, 0.218, 14)
    b.post(bronze, 0, 1.298, 0, 0.21, 0.122)
    b.rod(iron, v(-0.242, 1.472), v(0.242, 1.472), 0.164, 14)
    for (const x of [-0.24, 0.24]) b.oval(brass, v(x, 1.478), 0.061, 0.154, 0.154, true)
    const focus = (t: number) => v(0, 1.625 + t * 0.38, -t * 0.92)
    const tube = (from: number, to: number, radius: number, c: number) =>
      b.rod(c, focus(from), focus(to), radius, 18)
    if (b.fine) {
      // Raised focusing rings and a rolled rim catch light under the passing whale.
      for (const t of [-0.459, -0.429, -0.399, -0.369, -0.339, -0.309, -0.279, -0.249])
        tube(t, t + 0.009, 0.134, brass)
      tube(-0.764, -0.721, 0.099, bronze)
      tube(0.79, 0.816, 0.237, 0xffd387)
      tube(0.918, 0.946, 0.236, 0xffd987)
      b.loop(brass, v(0, 1.224, 0), 0.216, 0.017, true, 20)
    }
    tube(-0.76, -0.59, 0.086, iron)
    tube(-0.68, 0.024, 0.105, brass)
    tube(-0.473, -0.16, 0.127, bronze)
    tube(-0.22, 0.847, 0.168, brass)
    tube(-0.08, 0.073, 0.183, iron)
    tube(0.27, 0.621, 0.173, 0xe69a40)
    for (const k of [0.27, 0.38, 0.58]) tube(k, k + 0.02, 0.18, 0xffdb80)
    tube(0.68, 0.923, 0.22, bronze)
    tube(0.812, 0.94, 0.229, brass)
    tube(0.94, 0.953, 0.18, iron)
    tube(0.953, 0.959, 0.138, 0x389eae)
    b.oval(cream, focus(0.959).add(v(0.049, 0.05)), 0.044)
  })
}

function chartDesk(b: Batch) {
  for (const x of [-2.76, -1.09]) {
    for (const z of [-10.16, -12.86]) b.post(timber, x, 1, z, 3.32, 0.069)
  }
  for (let i = 0; i < 10; i++) {
    const arch = (t: number, z: number) => v(-2.76 + 1.67 * t, 4.26 - 0.39 * Math.sin(t * Math.PI), z)
    const a = i / 10,
      e = a + 0.1
    b.face(
      i === 0 || i === 9 ? 0xffca6f : ivory,
      arch(a, -12.86),
      arch(a, -10.16),
      arch(e, -10.16),
      arch(e, -12.86),
    )
  }
  for (const z of [-10.16, -12.86]) {
    b.cable(bronze, v(-2.76, 4.27, z), v(-1.09, 4.27, z), 0.023, 0.39)
    for (const x of [-2.49, -1.43]) b.box(timber, x, 1.438, z + (z > -11 ? -0.47 : 0.47), 0.107, 0.89, 0.17)
  }
  b.box(cut, -1.96, 1.896, -11.5, 1.35, 0.12, 1.984)
  b.box(ivory, -1.93, 1.965, -11.47, 1, 0.015, 1.382)
  for (let i = 0; i < 3; i++) b.loop(bronze, v(-1.969, 1.977, -11.68), 0.085 + i * 0.093, 0.009)
  for (let i = 0; i < 4; i++)
    b.oval(teal, v(-2.16 + i * 0.16, 1.975, -11.11 + 0.084 * Math.cos(i)), 0.095, 0.01, 0.07)
  for (const z of [-12.18, -10.756]) b.rod(hemp, v(-2.483, 2.021, z), v(-1.398, 2.021, z), 0.067)
}

function drape(mesh: THREE.Mesh, pier: boolean) {
  mesh.renderOrder = -1
  const height = pier ? pierHeight : bridgeHeight
  // The longitudinal and cross-board axes trade places on the pier.
  mesh.userData.planking = planking(pier)
  const normals = mesh.geometry.getAttribute('normal'),
    n = v()
  const g = mesh.geometry,
    p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const along = pier ? p.getZ(i) : p.getX(i)
    p.setY(i, p.getY(i) + height(along) - (pier ? 1 : 0))
    // Inverse transpose of the deck's shear preserves the rounded rim normals.
    const slope = (height(along + 0.01) - height(along - 0.01)) * 50
    n.fromBufferAttribute(normals, i)
    if (pier) n.z -= n.y * slope
    else n.x -= n.y * slope
    n.normalize()
    normals.setXYZ(i, n.x, n.y, n.z)
  }
  return mesh
}
export function lookout(fine = true) {
  const b = new Batch()
  b.fine = fine
  b.local(v(0, 1, -6), Math.PI / 2, () => deck(b, true))
  chartDesk(b)
  telescope(b)
  b.post(timber, -2.75, 1, -10.16, 4.868, 0.112, 9, 0.078)
  b.post(brass, -2.75, 5.83, -10.16, 0.078, 0.117)
  b.oval(brass, v(-2.75, 5.945, -10.16), 0.092)
  return drape(b.mesh('Whalewatch pier'), true)
}

export function pennant() {
  const b = new Batch()
  for (let i = 0; i < 18; i++) {
    const point = (j: number, h: number) => v(j * 0.19, h * (1 - j * 0.035) + 0.19 * Math.sin(0.46 * j), 0)
    for (const s of [-1, 1]) {
      const y = s > 0 ? -0.035 : -0.362
      const k = s > 0 ? 0.35 : -0.151
      b.face(s > 0 ? coral : 0xd53b2b, point(i, y), point(i, k), point(i + 1, k), point(i + 1, y))
    }
  }
  const flag = b.mesh('Wind streamers')
  flag.position.set(-2.72, 4.45 + pierHeight(-10.16), -10.16)
  flag.castShadow = false
  const p = flag.geometry.getAttribute('position')
  const wave = (time: number, gust: number) => {
    flag.rotation.y = -0.49 - 0.88 * gust
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j)
      p.setZ(j, x * (0.128 * Math.sin(x * 3.12 - time * 3.75) + 0.053 * Math.sin(x * 4.71 - time * 1.81)))
    }
    p.needsUpdate = true
    flag.geometry.computeVertexNormals()
  }
  return { flag, wave }
}

const eye = v(15, 17.45, -19.4)
const sailWidth = 4.76
const seamHeight = 4.28

// A cloth point lies on the ray from the gallery through a flat sewing pattern.
// Vary depth along that ray so the image reassembles despite three different billows.
function sail(b: Batch, index: number) {
  const x = 14 + index * 5
  const size = [2.58, 2.19, 2.81][index]
  const extent = (u: number) => 0.28 + (size - 0.28) * (1 - u)
  const fabric = (u: number, y: number, bias = 0) => {
    const ripple = Math.sin(u * Math.PI) * (0.67 - 0.34 * (y / extent(u)) ** 2)
    const q = 1 - ripple / 20.4
    const p = v(x + 0.118 + sailWidth * u, seamHeight + y, 1)
    p.sub(eye).multiplyScalar(q).add(eye)
    p.z += bias
    return p
  }
  const cloth = (u: number, t: number) => fabric(u, t * extent(u))
  const mastHeight = seamHeight + size + 0.42
  b.post(timber, x, bridgeHeight(x) - 0.31, 1, mastHeight + 0.31 - bridgeHeight(x), 0.142, 9, 0.079)
  b.post(brass, x, mastHeight - 0.073, 1, 0.1, 0.1)
  b.oval(brass, v(x, mastHeight + 0.062, 1), 0.093)
  for (const y of [0.4, 0.93, mastHeight - 0.28]) {
    b.post(bark, x, y - 0.11, 1, 0.22, 0.153)
    for (let j = -1; j <= 1; j++) b.loop(hemp, v(x, y + 0.052 * j, 1), 0.153, 0.03)
  }
  for (const s of [-1, 1]) {
    b.rod(bronze, v(x - 0.16, seamHeight + s * size, 1), cloth(0, s), 0.063)
    b.rod(hemp, cloth(1, s), cloth(0, s), 0.024)
    b.cable(hemp, cloth(1, s), v(x + 4.83, s > 0 && index < 2 ? 4.86 : 0.92, 1), 0.021, 0.055, 6)
  }

  const start = b.cursor
  const cols = 16,
    rows = 12
  for (let j = 0; j < cols; j++) {
    const u = j / cols,
      t = (j + 1) / cols
    for (let k = 0; k < rows; k++) {
      const a = (k * 2) / rows - 1,
        d = ((k + 1) * 2) / rows - 1
      b.tagged(finish.canvas, () =>
        b.face(k % 2 ? 0xfff9eb : 0xfff3dc, cloth(u, a), cloth(t, a), cloth(t, d), cloth(u, d)),
      )
      b.pattern(u, t, a, d)
    }
    for (const sign of [-1, 1]) {
      b.rod(hemp, cloth(u, sign), cloth(t, sign), 0.037, 6)
      b.rod(0xdda66d, cloth(u, sign * 0.935), cloth(t, sign * 0.935), 0.012, 5)
    }
  }
  b.rod(hemp, cloth(0, -1), cloth(0, 1), 0.038)
  b.rod(hemp, cloth(1, -1), cloth(1, 1), 0.041)
  for (const u of [0, 1])
    for (const s of [-1, 1]) {
      b.loop(bronze, cloth(u === 0 ? 0.018 : 0.984, s * (u === 0 ? 0.96 : 0.684)), 0.056, 0.021, false, 10)
    }

  // Split a single whale contour at the three seams. Coordinates are in the flat pattern.
  const stitch = (path: number[][]) => {
    const curve = new THREE.CatmullRomCurve3(path.map(([a, h]) => v(a, h)))
    const points = curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.126))
    const pos = (p: Point, shift: number) => fabric(p.x / sailWidth, p.y, shift)
    for (let j = 1; j < points.length; j++) {
      const a = points[j - 1],
        d = points[j]
      b.rod(indigo, pos(a, -0.068), pos(d, -0.068), 0.05, 6)
      if (j % 2 === 0) {
        b.rod(0xeab651, pos(a, -0.116), pos(d, -0.116), 0.015, 4)
        // Only the return stitches show on the deck-facing side of the canvas.
        b.rod(0xb77a3b, pos(a, 0.042), pos(d, 0.042), 0.023, 4)
      }
    }
  }
  if (index === 0) {
    stitch([
      [4.69, 0.19],
      [3.36, 0.12],
      [2.1, 0.23],
      [1.31, 1.34],
      [0.33, 2.17],
      [0.66, 0.87],
      [1.15, 0],
      [0.52, -0.92],
      [0.27, -2.13],
      [1.24, -1.41],
      [2.17, -0.23],
      [3.4, -0.13],
      [4.69, -0.19],
    ])
  } else if (index === 1) {
    stitch([
      [0.055, 0.19],
      [0.86, 0.43],
      [1.87, 0.56],
      [3.13, 0.43],
      [4.68, 0.185],
    ])
    stitch([
      [0.055, -0.19],
      [1.6, -0.45],
      [2.76, -0.56],
      [3.66, -0.4],
      [4.68, -0.185],
    ])
    stitch([
      [1.44, 0.513],
      [0.95, 1.127],
      [1.71, 0.87],
      [2.02, 0.55],
    ])
  } else {
    stitch([
      [0.055, 0.185],
      [1.47, 0.46],
      [2.68, 0.51],
      [3.69, 0.346],
      [4.42, -0.056],
      [3.96, -0.335],
      [2.86, -0.51],
      [1.68, -0.524],
      [0.068, -0.185],
    ])
    stitch([
      [1.71, -0.32],
      [1.15, -0.98],
      [0.29, -1.61],
      [1.35, -1.35],
      [2.3, -0.61],
    ])
    b.oval(indigo, fabric(0.676, 0.109, -0.106), 0.108, 0.106, 0.042)
  }
  b.fabric(start, 3)
}

export function boardwalk(fine = true) {
  const b = new Batch()
  b.fine = fine
  b.local(v(10, 0, 3), 0, () => deck(b, false))
  return drape(b.mesh('悬索栈道'), false)
}

export function sails() {
  const b = new Batch()
  for (let i = 0; i < 3; i++) sail(b, i)
  return b.mesh('White sail walk')
}
