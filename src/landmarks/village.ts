import * as THREE from 'three'
import {
  Batch,
  finish,
  detailPair,
  TAU,
  bark,
  brass,
  bronze,
  coral,
  cut,
  gilded,
  hemp,
  indigo,
  iron,
  ivory,
  stone,
  timber,
  v,
} from './batch.ts'

const tiles = [0xb84e30, 0xde6337, 0xc2522b, 0xe57a3e, 0xb3442a, 0xd46435, 0xe6824d]
const shutters = [0x367e85, 0x35746a, 0x395777, 0x68a097, 0x9e4534, 0x28736e]
const petals = [0xffb726, 0xf45162, 0xffe4bd, 0xff7298, 0xee7032, 0xb597fe]
const leaves = [0x669138, 0x778e2a, 0x3c7130, 0x95ac3c, 0x456a32]
const plaster = [0xffebca, 0xfff2d5, 0xffe1b8, 0xf8e9d7, 0xfff4dd, 0xffe7c7]

// A dark continuous substrate closes the roof even when viewed through the open belfry.
// The outer roll of each overlapping clay tile projects a little beyond the fascia.
function roof(b: Batch, y: number, half: number, depth: number, pitch: number) {
  const rows = Math.ceil(half / 0.49)
  const cols = Math.ceil(depth / 0.39)
  const pitchWidth = depth / cols
  for (const sign of [-1, 1]) {
    const onRoof = (r: number, z: number, lift = 0) =>
      v((sign * half * r) / rows, y + pitch * (1 - r / rows) + lift, z)
    const front = depth / 2
    // Sun-bleached barrel tile ends over the exposed rafters.
    for (let j = 0; j < cols; j++) {
      const z = (j + 0.5) * pitchWidth - front
      b.rod(
        tiles[(j + 1) % tiles.length],
        onRoof(rows - 0.5, z, 0.05),
        onRoof(rows + 0.28, z, 0.038),
        0.091,
        8,
      )
      b.rod(0x783925, onRoof(rows + 0.28, z, 0.038), onRoof(rows + 0.29, z, 0.038), 0.065, 8)
    }
    b.face(bark, onRoof(0, -front), onRoof(rows, -front), onRoof(rows, front), onRoof(0, front))
    b.beam(timber, onRoof(rows, -front, -0.07), onRoof(rows, front, -0.07), 0.18)
    for (const z of [-front, front]) {
      b.beam(timber, onRoof(0, z, -0.08), onRoof(rows + 0.1, z, -0.08), 0.24, 0.18)
      b.beam(cut, onRoof(0, z, 0.05), onRoof(rows + 0.18, z, 0.05), 0.075, 0.19)
    }
    for (let k = 0; k < cols; k++) {
      const z = k * pitchWidth - front
      if (k % 2 === 0) b.beam(timber, onRoof(0, z, -0.13), onRoof(rows, z, -0.13), 0.135, 0.115)
      for (let r = 0; r < rows; r++) {
        const c =
          tiles[
            (Math.floor((0.5 + 0.49 * Math.sin(k * 0.52 + r * 0.75)) * tiles.length) +
              Math.floor(b.random() * 3)) %
              tiles.length
          ]
        const top = r,
          foot = r + 1.06 + b.random() * 0.06
        const a = onRoof(top, z, 0.07),
          d = onRoof(foot, z, 0.09)
        const e = onRoof(top, z + pitchWidth, 0.07),
          f = onRoof(foot, z + pitchWidth, 0.09)
        b.face(c, a, d, f, e)
        b.face(0x843629, d, onRoof(foot, z, 0.025), onRoof(foot, z + pitchWidth, 0.025), f)
        if (b.fine) {
          b.barrel(c, a, d, 0.15)
          continue
        }
        const s = onRoof(top, z + 0.075, 0.165),
          t = onRoof(foot, z + 0.075, 0.205)
        b.face(c, a, d, t, s, 1.14)
        b.face(c, s, t, onRoof(foot, z + 0.15, 0.09), onRoof(top, z + 0.15, 0.07), 0.92)
        b.face(bronze, d, t, onRoof(foot, z + 0.15, 0.09))
      }
    }
  }
  for (let i = 0; i < cols; i++) {
    const z = i * pitchWidth - depth / 2
    b.rod(
      b.pick(tiles),
      v(0, y + pitch + 0.14, z),
      v(0, y + pitch + 0.14, z + pitchWidth + 0.01),
      0.19,
      b.fine ? 15 : 9,
      0.16,
    )
  }
}

function flowerBox(b: Batch, x: number, y: number, z: number) {
  b.rim(0xaf5030, x, y - 0.09, z, 1.24, 0.25, 0.31)
  b.rim(0xda794e, x, y + 0.02, z, 1.32, 0.085, 0.37)
  const petalsColor = b.pick(petals)
  for (let i = 0; i < 13; i++) {
    const dx = x + b.random() * 1.26 - 0.63
    const dy = y + b.random() * 0.18
    b.sprig(v(dx, dy + 0.084, z + 0.15), 0.193, i % 4 ? petalsColor : 0xffe688)
    if (i % 4 === 1) b.sprig(v(dx, y - 0.055, z + 0.193), 0.154)
  }
}

function windowBox(b: Batch, x: number, y: number, color: number, flowers: boolean, arched = false) {
  b.local(v(x, y), 0, () => {
    b.box(0xa89688, 0, 0.56, 0.012, 1.22, 1.51, 0.038, 0.3)
    b.rim(stone, 0, 0.61, 0.028, 1.13, 1.38, 0.09, 0.027)
    b.box(bark, 0, 0.63, 0.08, 0.98, 1.28, 0.047)
    b.box(0x28465a, 0, 0.63, 0.11, 0.84, 1.12, 0.034)
    if (b.fine) {
      // A narrow reflected cloud and the warm bevel on the inner edge of the glazing.
      b.face(
        0x88b9b8,
        v(-0.38, 0.93, 0.132),
        v(-0.38, 1.02, 0.132),
        v(-0.21, 1.16, 0.132),
        v(-0.14, 1.16, 0.132),
      )
      b.rim(0xbb8654, 0, 0.067, 0.137, 0.85, 0.043, 0.051, 0.01)
    }
    b.face(0x467689, v(-0.42, 1.18, 0.13), v(0.39, 1.18, 0.13), v(-0.42, 0.21, 0.13))
    b.box(cut, 0, 0.63, 0.135, 0.06, 1.16, 0.06)
    b.box(cut, 0, 0.65, 0.135, 0.88, 0.058, 0.06)
    if (arched) {
      b.rod(stone, v(0, 1.22, -0.03), v(0, 1.22, 0.07), 0.565, 18)
      b.rod(bark, v(0, 1.22, 0.074), v(0, 1.22, 0.106), 0.49, 18)
      b.rod(indigo, v(0, 1.22, 0.106), v(0, 1.22, 0.121), 0.42, 18)
      for (let j = 1; j < 4; j++) {
        b.beam(
          cut,
          v(0, 1.22, 0.14),
          v(0.42 * Math.cos((j * Math.PI) / 4), 1.22 + 0.42 * Math.sin((j * Math.PI) / 4), 0.14),
          0.045,
        )
      }
      b.box(cut, 0, 1.22, 0.135, 0.86, 0.055, 0.055)
    } else {
      b.rim(ivory, 0, 1.34, 0.084, 1.22, 0.11, 0.22, 0.022)
    }
    for (const s of [-1, 1]) {
      const sx = s * 0.78
      b.tagged(finish.wood, () => b.rim(color, sx, 0.63, 0.077, 0.43, 1.26, 0.11))
      for (const h of [0.18, 1.09]) b.rim(color, sx, h, 0.145, 0.43, 0.105, 0.052, 0.012)
      b.box(0x2c4543, sx, 0.63, 0.134, 0.014, 1.21, 0.013)
      b.box(iron, s * 0.65, 0.19, 0.18, 0.15, 0.043, 0.036)
    }
    b.box(0x978570, 0, -0.114, 0.068, 1.35, 0.068, 0.21, 0.32)
    b.rim(0xedcfa7, 0, -0.02, 0.14, 1.41, 0.13, 0.365)
    if (flowers) flowerBox(b, 0, 0.1, 0.29)
  })
}

// Scalloped awnings break up the row of facades without adding posts to the path.
function sunshade(b: Batch, stripe: number) {
  const n = 11
  for (const x of [-1.77, 1.77]) {
    b.beam(timber, v(x, 2.348, 0.031), v(x, 2.614, 0.939), 0.077)
    b.oval(brass, v(x, 2.637, 0.954), 0.061)
  }
  b.beam(iron, v(-1.854, 2.63, 0.92), v(1.854, 2.63, 0.92), 0.067)
  const start = b.cursor
  const cloth = (u: number, t: number) =>
    v((u / n - 0.5) * 3.87, 3.12 - 0.44 * t - Math.sin(t * Math.PI) * 0.079, 0.032 + 0.923 * t)
  for (let i = 0; i < n; i++) {
    const color = i % 2 ? 0xfff7df : stripe
    for (let j = 0; j < 3; j++) {
      const t = j / 3,
        q = (j + 1) / 3
      b.face(color, cloth(i, t), cloth(i + 1, t), cloth(i + 1, q), cloth(i, q))
    }
    const hem = (f: number, border = 0) => {
      const bell = Math.sqrt(Math.max(0, 4 * f * (1 - f)))
      return cloth(i + f, 1).add(v(0, -0.059 - 0.141 * bell + border, 0.047 + 0.026 * bell))
    }
    const pieces = b.fine ? 10 : 4
    for (let j = 0; j < pieces; j++) {
      const t = j / pieces,
        q = (j + 1) / pieces,
        edge = b.fine ? 0.016 : 0
      b.face(
        color,
        cloth(i + t, 1),
        cloth(i + q, 1),
        hem(q, edge),
        hem(t, edge),
        0.79 + 0.23 * Math.sin(Math.PI * q),
      )
      if (b.fine) b.face(0xffdda8, hem(t, edge), hem(q, edge), hem(q), hem(t))
    }
  }
  b.fabric(start, 2)
}
// Subdivide only the plaster faces, where ambient light changes below the
// sills. The baked gradient stays in the house batch at either LOD.
const wallGrid = new THREE.PlaneGeometry(1, 1, 14, 16)
function plasterShade(across: number, y: number, size: number, h: number, front: boolean, awning: boolean) {
  const fade = (x: number) => Math.max(0, Math.min(1, 1 - x))
  const under = (x: number, base: number, w: number, reach: number) =>
    fade((Math.abs(x) - w) / 0.25) * fade((base - y) / reach) * fade((y - base) / 0.17)
  const sunken = front ? size * 0.325 : size * 0.241
  const x = Math.abs(across)
  const window = under(x - sunken, front ? 0.88 : 1.02, 0.64, 0.45)
  const upper = h > 5.75 ? under(x - size * 0.241, h - 2.36, 0.66, 0.5) : 0
  const shade = awning && front ? under(x, 3.03, 1.73, 1.36) : 0
  const door = front ? under(x, 2.39, 0.88, 0.5) : 0
  const damp = fade((y - 0.45 + 0.07 * Math.sin(across * 5)) / 0.58)
  return 0.38 * window + 0.34 * upper + 0.32 * shade + 0.21 * door + 0.18 * damp
}
function cottage(b: Batch, size: number, height: number, id: number) {
  const half = size / 2
  const paint = plaster[id]
  const trim = shutters[id]
  const pitch = size * 0.305
  // The continuous roof closes the upper face. Extend slightly below grade.
  for (let side = 0; side < 4; side++) {
    b.local(v(), (side * Math.PI) / 2, () => {
      b.tagged(finish.lime, () =>
        b.shape(wallGrid, paint, v(0, height / 2 - 0.5, half), undefined, v(size, height + 1, 1), 0.24),
      )
    })
  }
  b.box(0xbba499, 0, height - 0.31, 0, size + 0.033, 0.13, size + 0.033, -0.22)
  b.box(0xb09980, 0, -0.3, 0, size + 0.04, 1.5, size + 0.04)
  b.box(0xc8ab8c, 0, 0.47, 0, size + 0.12, 0.145, size + 0.12)
  b.box(0xd9bda3, 0, height - 0.14, 0, size + 0.12, 0.28, size + 0.12)
  b.box(bark, 0, height - 0.01, 0, size + 0.17, 0.18, size + 0.17)
  if (height > 5.75) b.box(0xeecda9, 0, 3.19, 0, size + 0.15, 0.14, size + 0.15)

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2
    b.local(v(Math.sin(angle) * half, 0, Math.cos(angle) * half), angle, () => {
      const dx = size * 0.241
      for (let row = 0; row < 3; row++) {
        for (let j = 0; j < 8; j++) {
          const len = size / 8
          b.box(
            [0xac9887, 0xc4aa8e, 0xc6b49f, 0xd6c4a7][(j + row + id) % 4],
            (j - 3.5) * len,
            0.24 - row * 0.306,
            0.032,
            len - 0.019,
            0.287,
            0.069,
          )
        }
      }
      for (const side of [-1, 1]) {
        b.beam(
          timber,
          v(side * (half - 0.22), height - 0.77, 0.04),
          v(side * (half - 0.22), height - 0.14, 0.44),
          0.086,
          0.116,
        )
        b.box(cut, side * (half - 0.22), height - 0.166, 0.22, 0.162, 0.16, 0.57)
      }
      if (i % 2 === 0) {
        b.face(paint, v(-half, height), v(half, height), v(0, height + pitch))
        b.rod(0xdbc1a5, v(0, height + 0.38, 0.004), v(0, height + 0.38, 0.09), 0.354, 14)
        b.rod(bark, v(0, height + 0.38, 0.09), v(0, height + 0.38, 0.1), 0.26, 14)
        b.box(cut, 0, height + 0.38, 0.117, 0.054, 0.52, 0.048)
        b.box(cut, 0, height + 0.38, 0.117, 0.52, 0.054, 0.048)
      }
      for (let h = 0; h < 4; h++) {
        b.box(
          b.pick([stone, 0xd8ba95, 0xeccaa3]),
          half - 0.13,
          0.75 + h * 0.375,
          0.015,
          h % 2 ? 0.34 : 0.54,
          0.349,
          0.058,
        )
      }
      for (let j = 0; j < 10; j++) {
        const dx = (b.random() - 0.5) * (size - 0.6)
        const y = 0.65 + b.random() * (height - 1.05)
        b.box(0xe5c5a3, dx, y, 0.002, 0.13 + 0.29 * b.random(), 0.105, 0.012)
      }
      if (i === 0) {
        b.rim(stone, 0, 1.22, 0.067, 1.61, 2.44, 0.2, 0.045)
        b.rim(bark, 0, 1.18, 0.175, 1.37, 2.36, 0.09, 0.026)
        // Recess the leaf into a split stone jamb with a raised lintel.
        if (b.fine) {
          for (const side of [-1, 1]) {
            b.rim(0xd9b793, side * 0.747, 0.39, 0.148, 0.196, 0.41, 0.18, 0.029)
            b.rim(0xf5d6ab, side * 0.747, 2.3, 0.148, 0.198, 0.145, 0.21, 0.02)
            b.rim(cut, side * 0.646, 1.275, 0.223, 0.052, 2.18, 0.058, 0.011)
          }
          b.rim(0xae8260, 0, 2.39, 0.17, 1.74, 0.086, 0.23)
          b.rim(0xf1c583, 0, 2.42, 0.264, 0.23, 0.234, 0.19, 0.024)
          b.rim(bronze, 0.421, 1.057, 0.269, 0.121, 0.272, 0.027)
          b.rod(0x32222a, v(0.421, 0.96, 0.276), v(0.421, 0.96, 0.287), 0.024, 8)
          for (const y of [0.39, 1.96])
            for (const x of [-0.57, -0.27, -0.178]) b.rod(brass, v(x, y, 0.284), v(x, y, 0.303), 0.018, 7)
        }
        b.tagged(finish.wood, () => {
          for (let k = 0; k < 6; k++) b.rim(trim, (k - 2.5) * 0.203, 1.13, 0.228, 0.194, 2.22, 0.065, 0.009)
        })
        for (const y of [0.39, 1.96]) b.box(iron, -0.39, y, 0.27, 0.48, 0.085, 0.04)
        b.oval(brass, v(0.42, 1.06, 0.295), 0.071)
        b.rim(ivory, 0, 2.52, 0.137, 1.87, 0.18, 0.4)
        // Mooring lamps hang from two forged brackets. Keep their light inside the glass.
        for (const s of [-1, 1]) {
          const x = s * 0.96
          b.beam(iron, v(x, 2.18, 0.065), v(x, 2.18, 0.48), 0.04)
          b.beam(bronze, v(x, 2.04, 0.065), v(x, 2.18, 0.34), 0.033)
          b.post(brass, x, 2.02, 0.407, 0.14, 0.032)
          if (b.fine) {
            b.post(brass, x, 1.934, 0.407, 0.021, 0.141, 12)
            b.post(iron, x, 1.644, 0.407, 0.05, 0.048, 12, 0.112)
            b.oval(brass, v(x, 1.63, 0.407), 0.033)
            b.post(0xffedb8, x, 1.775, 0.407, 0.026, 0.105, 12, 0.109)
          }
          b.post(iron, x, 1.94, 0.407, 0.085, 0.146, b.fine ? 14 : 8, 0.046)
          b.post(0xffd98c, x, 1.73, 0.407, 0.212, 0.093, b.fine ? 12 : 8, 0.123)
          b.post(bronze, x, 1.683, 0.407, 0.054, 0.118, 8)
          for (const u of [-1, 1])
            b.rod(iron, v(x + u * 0.078, 1.721, 0.469), v(x + u * 0.091, 1.941, 0.48), 0.014)
        }
        b.rim(stone, 0, 0.096, 0.25, 1.97, 0.21, 0.64)
        for (const s of [-1, 1]) windowBox(b, s * size * 0.325, 0.94, trim, true)
        if (id === 1 || id === 5) b.tagged(finish.canvas, () => sunshade(b, id === 1 ? 0x489190 : 0xe96a45))
        if (id % 2 === 0) {
          b.rod(0x234558, v(0, 1.54, 0.264), v(0, 1.54, 0.279), 0.237, 16)
          b.loop(brass, v(0, 1.54, 0.297), 0.236, 0.036, false)
          b.oval(0xb3eeff, v(0.084, 1.6, 0.289), 0.036)
        }
      } else {
        for (const s of [-1, 1]) windowBox(b, dx * s, 1.08, trim, (i + id + s) % 3 === 0, i % 2 === 1)
      }
      if (height > 5.75) {
        for (const s of [-1, 1]) windowBox(b, dx * s, height - 2.29, trim, i === 0 || s === 1, i % 2 === 0)
      }
    })
  }

  b.tagged(finish.tile, () => roof(b, height + 0.01, half + 0.42, size + 0.75, pitch + 0.24))
  const cx = (id % 2 ? 1 : -1) * half * 0.61
  const top = height + pitch + 0.76
  b.box(paint, cx, top - 1.31, -1.04, 0.69, 2.62, 0.78)
  b.box(0xc4a186, cx, top - 0.13, -1.04, 0.87, 0.18, 0.89)
  b.box(bark, cx, top + 0.03, -1.04, 0.54, 0.19, 0.57)
  b.box(coral, cx, top + 0.16, -1.04, 0.84, 0.15, 0.89)
  for (let i = 0; i < 5; i++) {
    const z = 1.3 - i * 0.43
    b.box(0x9d7355, cx + ((i % 2) - 0.5) * 0.24, top - 0.42 - 0.24 * i, -0.645, 0.24, 0.117, 0.011)
    if (id % 2 === 0 || i % 2) continue
    for (let j = 0; j < 4 + (i % 3); j++)
      b.sprig(
        v(half + 0.41 + 0.067 * Math.cos(j), height - 0.2 - 0.166 * j, z),
        0.172,
        j % 4 === 0 ? 0xffce5c : undefined,
      )
  }

  // A small vine winds down the sunlit corner, punctuating large plaster planes.
  for (let i = 0; i < 17; i++) {
    const x = half - 0.16 + Math.sin(0.65 * i) * 0.175
    const y = height - 0.27 - 0.144 * i
    b.sprig(v(x, y, half + 0.12), 0.23, i % 3 ? undefined : 0xfe8671)
    b.sprig(v(x - 0.25, y + 0.1, half + 0.11), 0.17)
  }
}

export function village(paint: (mesh: THREE.Mesh) => THREE.Mesh) {
  const houses = [
    [-24, -11, 6, 7.52],
    [-24, -3, 6, 4.43],
    [-24, 5, 6, 6.54],
    [-24, 11, 6, 4.3],
    [-14, -13, 5, 4.53],
    [-15, 6, 5, 4.07],
  ]
  return houses.map(([x, z, size, h], i) => {
    function build(fine: boolean) {
      const b = new Batch()
      b.fine = fine
      b.local(v(x, 3, z), i < 4 ? Math.PI / 2 : 0, () => cottage(b, size, h, i))
      const house = b.mesh('Limewashed cottages')
      // Bake the occlusion from the two overhangs identically at both detail levels.
      const { position, color } = house.geometry.attributes
      for (let j = 0; j < position.count; j++) {
        const across = Math.abs(i < 4 ? position.getZ(j) - z : position.getX(j) - x)
        const above = position.getY(j) - 3
        const gap = h + Math.max(0, size * 0.5 - across) * 0.61 - above
        const wall = j < 4 * wallGrid.attributes.position.count
        const side = Math.floor(j / wallGrid.attributes.position.count)
        const along = i < 4 ? position.getX(j) - x : position.getZ(j) - z
        const shadow = wall
          ? plasterShade(side % 2 ? along : across, above, size, h, side === 0, i === 1 || i === 5)
          : 0
        const eave = gap > 1.04 || gap < 0.035 ? 0 : (1 - gap / 1.04) ** 2
        const shade = Math.min(1.5, eave + 2 * shadow)
        if (shade === 0) continue
        color.setXYZ(
          j,
          color.getX(j) * (1 - 0.47 * shade),
          color.getY(j) * (1 - 0.38 * shade),
          color.getZ(j) * (1 - 0.19 * shade),
        )
      }
      return paint(house)
    }
    return detailPair(build(true), build(false), v(x, 5, z), 14)
  })
}
const towerCenter = v(-18, 3, -7)
const pivot = 6.54

export function belfry() {
  const b = new Batch()
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const x = 2.24 * s,
        z = 2.08 * t
      b.box(stone, x, 0.36, z, 0.84, 0.79, 0.81)
      b.box(ivory, x, 0.8, z, 0.95, 0.16, 0.93)
      b.box(timber, x, 4.04, z, 0.46, 6.41, 0.46)
      b.box(cut, x + 0.19, 4.03, z + 0.23, 0.065, 6.35, 0.018)
      for (const y of [1.12, 1.42, 5.11, 6.89]) {
        b.box(iron, x, y, z, 0.487, 0.145, 0.49)
        b.oval(brass, v(x, y, z + 0.23 * t), 0.06)
      }
      b.beam(timber, v(x, 5.18, z), v(0.58 * s, 6.92, z), 0.32, 0.32)
      b.beam(timber, v(x, 5.28, z), v(x, 6.98, 0.51 * t), 0.32, 0.32)
      b.beam(cut, v(x, 7.18, z), v(0, 9.17, z), 0.25, 0.27)
    }
    b.box(timber, 2.24 * s, 7.11, 0, 0.49, 0.36, 5.29)
    b.box(timber, 0, 7.14, 2.08 * s, 5.5, 0.44, 0.41)
    b.box(cut, 0, 7.27, 2.08 * s, 5.55, 0.08, 0.47)
    b.box(timber, 0, 8.14, 2.08 * s, 0.32, 2.12, 0.32)
    b.box(timber, 2.24 * s, pivot, 0, 0.35, 0.42, 0.73)
    b.rod(iron, v(1.89 * s, pivot, 0), v(2.55 * s, pivot, 0), 0.23, 14)
    b.oval(brass, v(2.55 * s, pivot, 0), 0.142)
  }
  b.box(timber, 0, 9.1, 0, 0.31, 0.36, 5.56)
  roof(b, 6.96, 3.01, 5.93, 2.58)
  const booth = b.mesh('Timber belfry')
  booth.position.copy(towerCenter)

  const bell = new Batch()
  bell.rod(bark, v(-2.34), v(2.34), 0.173, 14)
  bell.box(timber, 0, 0, 0, 2.3, 0.34, 0.53)
  for (const x of [-0.83, -0.64, 0.64, 0.83]) bell.box(iron, x, 0, 0, 0.094, 0.41, 0.57)
  bell.loop(brass, v(0, -0.231), 0.311, 0.101, false)
  // Return through the inside of the lip; a player looking up can see the hollow.
  const profile = [
    [0.02, -0.49],
    [0.48, -0.49],
    [0.7, -0.57],
    [0.76, -0.7],
    [0.8, -0.88],
    [0.83, -1.24],
    [0.95, -1.94],
    [1.13, -2.4],
    [1.3, -2.65],
    [1.4, -2.71],
    [1.43, -2.84],
    [1.39, -2.89],
    [1.24, -2.87],
    [1.18, -2.74],
    [0.99, -2.44],
    [0.74, -1.6],
    [0.6, -0.84],
    [0.43, -0.73],
    [0.02, -0.73],
  ]
  const castingGeometry = new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    48,
  )
  bell.shape(castingGeometry, 0xc28743, v())
  for (const [radius, y, width] of [
    [0.712, -0.58, 0.046],
    [0.822, -0.97, 0.031],
    [0.84, -1.1, 0.038],
    [1.09, -2.25, 0.034],
    [1.22, -2.52, 0.035],
    [1.41, -2.77, 0.047],
  ]) {
    bell.loop(brass, v(0, y), radius, width, true, 36)
  }
  for (let i = 0; i < 18; i++) {
    bell.local(v(), (i * TAU) / 18, () => {
      bell.face(0xffc866, v(0, -1.27, 0.85), v(0.126, -1.63, 0.931), v(0, -2, 1), v(-0.126, -1.63, 0.931))
      bell.oval(bronze, v(0, -1.63, 0.93), 0.058, 0.118, 0.041)
    })
  }
  bell.post(0x452e28, 0, -3.02, 0, 2.29, 0.078)
  bell.oval(bronze, v(0, -3.023, 0), 0.234, 0.29, 0.234, true)
  const casting = bell.mesh('Cast bronze tide bell', gilded)
  casting.position.copy(towerCenter).add(v(0, pivot))
  // There is no environment map in the shadow under the rafters. Paint two soft
  // warm reflections on the casting, preserving the darker inside of the lip.
  const pos = casting.geometry.getAttribute('position')
  const col = casting.geometry.getAttribute('color')
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    if (y > -0.47 || y < -2.899 || Math.hypot(pos.getX(i), pos.getZ(i)) < 0.53) continue
    const angle = Math.atan2(pos.getX(i), pos.getZ(i))
    const sky = Math.pow(Math.max(0, Math.cos(angle * 2 - 1.16)), 4)
    const glint = Math.pow(Math.max(0, Math.cos(angle * 2 - 1.16)), 28)
    const strength = 0.94 + sky * 0.81 + glint * 1.05
    col.setXYZ(
      i,
      col.getX(i) * strength,
      col.getY(i) * strength + glint * 0.15,
      col.getZ(i) * strength + glint * 0.09,
    )
  }

  const cord = new Batch()
  cord.cable(hemp, v(), v(0, -1.72, 1.1), 0.043, 0.16, 14)
  cord.post(hemp, 0, -2.17, 1.1, 0.45, 0.07)
  for (let i = 0; i < 4; i++) cord.loop(bronze, v(0, -1.77 - 0.049 * i, 1.1), 0.077, 0.019)
  // Two swept wooden flukes form the pull handle.
  const tail = new THREE.Shape()
  tail.moveTo(-0.07, 0.18)
  tail.lineTo(0.07, 0.18)
  tail.quadraticCurveTo(0.12, 0.03, 0.53, 0.11)
  tail.quadraticCurveTo(0.44, -0.24, 0, -0.094)
  tail.quadraticCurveTo(-0.44, -0.24, -0.53, 0.11)
  tail.quadraticCurveTo(-0.12, 0.03, -0.07, 0.18)
  cord.shape(
    new THREE.ExtrudeGeometry(tail, {
      depth: 0.073,
      bevelThickness: 0.025,
      bevelSize: 0.023,
      bevelSegments: 1,
    }),
    0xd9934b,
    v(0, -2.17, 1.06),
  )
  cord.oval(brass, v(0, -2.15, 1.18), 0.047)
  const handle = cord.mesh('Fluke pull')
  handle.position.copy(towerCenter).add(v(0, pivot - 3.17))
  return { booth, casting, handle }
}
