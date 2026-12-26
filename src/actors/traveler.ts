import type { Traversal } from '../simulation'
import { reachStone, plantHand } from './reach.ts'
import { strideAt, type GroundGait } from '../gait.ts'
import type { Footing } from '../footing'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Part, type Point, TAU, clamp, cos, sin, smooth, surface } from './model.ts'
import { Outfit, tailor, wardrobe } from './wardrobe.ts'

const amber = 0xf99a17,
  sun = 0xffc125,
  gold = 0xffd683,
  ochre = 0xbe5214
const leather = 0x6e3624,
  dark = 0x39232a,
  brass = 0xe69c45,
  thread = 0xf4c38d
const navy = 0x22334a,
  blue = 0x364d62,
  sea = 0x28999f,
  skin = 0xf0ad78

function rounded(part: Part, p: Point, size: Point, radius: number, tint: number) {
  const raw = new RoundedBoxGeometry(...size, 2, radius)
  raw.setIndex(Array.from({ length: raw.attributes.position.count }, (_, i) => i))
  part.add(raw.translate(...p), tint)
}

function satchel(part: Part) {
  const bag = new Outfit()
  rounded(bag, [0, 0, 0], [0.315, 0.28, 0.144], 0.042, dark)
  rounded(bag, [0, -0.012, -0.012], [0.323, 0.246, 0.146], 0.038, leather)
  rounded(bag, [0, 0.069, -0.068], [0.341, 0.142, 0.057], 0.024, 0x98502e)
  rounded(bag, [0, 0.057, -0.099], [0.301, 0.094, 0.014], 0.006, 0x87422b)
  bag.tube(
    [
      [-0.145, 0.026, -0.106],
      [0, 0.009, -0.107],
      [0.145, 0.026, -0.106],
    ],
    0.004,
    thread,
  )
  for (const sign of [-1, 1]) {
    const x = 0.097 * sign
    rounded(bag, [x, 0.022, -0.106], [0.038, 0.2, 0.018], 0.008, 0x55291d)
    rounded(bag, [x, -0.021, -0.121], [0.052, 0.042, 0.012], 0.006, brass)
    rounded(bag, [x, -0.02, -0.13], [0.033, 0.023, 0.007], 0.003, 0x58392d)
    bag.rod([x, -0.008, -0.136], [x, -0.027, -0.136], 0.003, 0.003, gold, 7)
    bag.tube(
      [
        [sign * 0.147, 0.082, -0.104],
        [sign * 0.148, 0.035, -0.106],
        [sign * 0.127, 0.021, -0.107],
      ],
      0.0025,
      thread,
    )
    bag.oval([x, -0.05, -0.119], [0.007, 0.007, 0.006], gold, undefined, 6)
    for (let j = 0; j < 3; j++)
      bag.oval([x, -0.072 + 0.026 * j, -0.119], [0.0035, 0.004, 0.002], dark, undefined, 6)
    bag.tube(
      [
        [0.15 * sign, 0.06, -0.053],
        [0.151 * sign, -0.073, -0.069],
        [0.13 * sign, -0.116, -0.072],
        [0.087 * sign, -0.122, -0.073],
      ],
      0.003,
      thread,
      5,
      8,
    )
    bag.rod([sign * 0.124, -0.119, 0.019], [sign * 0.124, -0.119, -0.095], 0.021, 0.022, dark)
  }
  // Rolled chart and waxed linen seams.
  bag.rod([-0.196, -0.109, -0.09], [0.196, -0.109, -0.09], 0.031, 0.031, 0xf1ce91, 12)
  for (const sign of [-1, 1]) {
    bag.rod([0.081 * sign, -0.109, -0.09], [0.107 * sign, -0.109, -0.09], 0.034, 0.034, dark)
    bag.rod([0.196 * sign, -0.109, -0.09], [0.197 * sign, -0.109, -0.09], 0.015, 0.015, leather)
  }
  for (let i = 0; i < 13; i++)
    bag.rod([-0.131 + i * 0.021, 0.095, -0.108], [-0.12 + i * 0.021, 0.095, -0.108], 0.002, 0.002, thread, 5)
  // A compass rose and dangling aqua enamel charm read from behind the character.
  bag.rod([0, 0.066, -0.104], [0, 0.066, -0.122], 0.035, 0.035, gold)
  bag.rod([0, 0.066, -0.122], [0, 0.066, -0.125], 0.028, 0.028, sea)
  bag.oval([0, 0.066, -0.127], [0.006, 0.023, 0.005], 0xffedd9, [0, 0, 0.42], 6)
  bag.tube(
    [
      [-0.15, 0.071, -0.059],
      [-0.188, -0.022, -0.104],
      [-0.173, -0.076, -0.107],
    ],
    0.005,
    brass,
  )
  bag.oval([-0.173, -0.094, -0.116], [0.025, 0.038, 0.015], sea, [0, 0, -0.18], 8)
  bag.oval([-0.166, -0.087, -0.127], [0.01, 0.014, 0.005], 0xb4ffff, undefined, 6)
  part.add(bag.geometry().rotateX(0.26).rotateZ(-0.12).translate(0, 0.244, -0.257))
}

function jacket(part: Part) {
  part.rod([0, 0.018, 0], [0, 0.49, 0], 0.166, 0.206, amber, 15)
  part.oval([0, 0.417, 0], [0.241, 0.158, 0.16], sun)
  part.rod([0, -0.073, 0], [0, 0.17, 0], 0.228, 0.163, 0xe28319)
  part.rod([0, 0.071, 0], [0, 0.122, 0], 0.21, 0.204, dark)
  part.rod([0, 0.52, 0], [0, 0.68, 0.01], 0.097, 0.09, skin)
  for (const s of [-1, 1]) {
    part.tube(
      [
        [0.12 * s, 0.118, -0.26],
        [0.148 * s, 0.422, -0.21],
        [0.172 * s, 0.524, -0.003],
        [0.13 * s, 0.45, 0.16],
        [0.147 * s, 0.229, 0.127],
      ],
      0.026,
      leather,
    )
    part.oval([s * 0.148, 0.427, -0.223], [0.023, 0.032, 0.017], brass)
    part.oval([s * 0.215, 0.063, -0.03], [0.047, 0.089, 0.074], leather)
    part.oval([s * 0.217, 0.084, -0.082], [0.025, 0.046, 0.034], brass)
  }
  for (let i = 0; i < 3; i++) part.oval([0, 0.212 + i * 0.08, 0.188 + i * 0.007], [0.014, 0.014, 0.01], gold)
  // Collapsed rain hood and folded scarf.
  part.oval([0, 0.526, -0.061], [0.261, 0.104, 0.264], ochre, [-0.17, 0, 0], 19)
  part.oval([0, 0.549, -0.07], [0.284, 0.105, 0.26], sun, [-0.16, 0, 0], 22)
  part.oval([0, 0.511, -0.21], [0.211, 0.098, 0.097], 0xffb119, [-0.1, 0, 0.06], 20)
  part.tube(
    [
      [-0.207, 0.533, -0.234],
      [-0.043, 0.467, -0.308],
      [0.162, 0.521, -0.272],
    ],
    0.008,
    gold,
  )
  part.tube(
    [
      [-0.207, 0.547, 0.041],
      [0, 0.479, 0.204],
      [0.195, 0.55, 0.081],
    ],
    0.035,
    0x1a6172,
  )
  part.oval([0.1, 0.511, 0.194], [0.039, 0.045, 0.03], gold)
  for (const side of [-1, 1]) {
    part.tube(
      [
        [0.035 * side, 0.458, -0.296],
        [0.221 * side, 0.501, -0.245],
        [0.268 * side, 0.529, -0.149],
      ],
      0.013,
      amber,
    )
    part.tube(
      [
        [0.031 * side, 0.478, -0.305],
        [0.18 * side, 0.51, -0.276],
        [0.25 * side, 0.551, -0.188],
      ],
      0.007,
      thread,
    )
  }
  satchel(part)
}

function hairLock(part: Part, a: Point, b: Point, width: number, tint: number) {
  const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
  const tangent = new T.Vector3(0, 0, 1).cross(axis).normalize()
  const normal = axis.clone().cross(tangent)
  part.add(
    surface(
      11,
      14,
      (f, v) => {
        const r = width * (0.44 + 0.74 * sin(0.37 + f * 2.76)) * (1 - f * f) ** 1.25
        const p = new T.Vector3(...a).lerp(new T.Vector3(...b), f)
        const fringe = b[2] > 0.085
        p.z += (fringe ? 0.051 : -0.047) * sin(f * Math.PI)
        p.addScaledVector(tangent, 0.028 * f * f * sin(b[0] * 48 + b[2] * 31))
        p.addScaledVector(tangent, cos(TAU * v) * r).addScaledVector(normal, sin(TAU * v) * r * 0.71)
        return [
          [p.x, p.y, p.z],
          new T.Color(tint).multiplyScalar(
            0.85 +
              0.5 * sin(f * Math.PI) +
              1.08 * Math.exp(-(((f - 0.41 - 0.063 * cos(TAU * v)) / 0.095) ** 2)) +
              0.18 * cos(TAU * 5 * v + 2 * f),
          ),
        ]
      },
      true,
    ),
  )
}

function head(part: Part) {
  part.oval([0, 0.133, 0.021], [0.158, 0.183, 0.153], skin, undefined, 22)
  part.oval([0, 0.15, -0.033], [0.19, 0.193, 0.185], 0x291e26, undefined, 22)
  part.oval([0, 0.098, 0.169], [0.013, 0.013, 0.012], 0xdf9363)
  part.tube(
    [
      [-0.025, 0.052, 0.151],
      [0, 0.047, 0.157],
      [0.026, 0.052, 0.151],
    ],
    0.004,
    0x9f4836,
  )
  for (const s of [-1, 1]) {
    part.oval([s * 0.146, 0.099, 0.035], [0.032, 0.047, 0.037], skin)
    part.oval([s * 0.064, 0.123, 0.159], [0.021, 0.03, 0.011], 0x342431)
    part.oval([s * 0.062, 0.133, 0.167], [0.0065, 0.008, 0.005], 0xfff5de)
    part.oval([s * 0.068, 0.167, 0.16], [0.034, 0.007, 0.011], dark, [0, s * 0.38, s * -0.074])
    part.oval([s * 0.096, 0.085, 0.135], [0.027, 0.009, 0.009], 0xf39873)
    hairLock(part, [s * 0.101, 0.283, 0.101], [s * 0.143, 0.057, 0.094], 0.06, 0x342431)
  }
  for (let n = -4; n <= 4; n++) {
    const x = n * 0.033
    hairLock(
      part,
      [x, 0.265, -0.135],
      [x - 0.064, 0.064 + 0.03 * cos(n * 2.43), -0.185 + 0.038 * Math.abs(n / 4)],
      0.023,
      n % 3 ? 0x492d2c : 0x603d34,
    )
  }
  const tints = [0x3d2930, 0x30232b, 0x28202b, 0x392832, 0x4f3232]
  for (let i = 0; i < 33; i++) {
    const a = (i * TAU) / 33
    const length = 0.234 + 0.032 * sin(i * 2.19)
    hairLock(
      part,
      [0.044 * cos(a), 0.276, -0.051 + 0.067 * sin(a)],
      [length * cos(a) - 0.053, 0.101 + 0.062 * sin(a) + 0.048 * cos(i * 2.19), -0.045 + sin(a) * length],
      0.055,
      tints[(i * 3) % 5],
    )
  }
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10
    hairLock(
      part,
      [0.042, 0.314, 0.014],
      [0.206 * cos(a) - 0.088, 0.211 + 0.039 * cos(i * 2.1), -0.051 + sin(a) * 0.221],
      0.065,
      tints[(i + 1) % 5],
    )
  }
  hairLock(part, [0.069, 0.296, 0], [-0.185, 0.373, -0.107], 0.042, 0x35232a)
  hairLock(part, [0.073, 0.315, 0], [-0.063, 0.397, -0.067], 0.031, 0x412b2b)
  for (let i = 0; i < 5; i++) {
    hairLock(
      part,
      [0.055, 0.292, 0.082],
      [-0.142 + 0.064 * i, 0.179 + 0.018 * cos(3 * i), 0.196 - 0.025 * Math.abs(i - 2)],
      0.051,
      tints[i],
    )
  }
}

function limb(parent: T.Object3D, pos: Point, mat: T.Material, build: (part: Part) => void) {
  const part = new Outfit()
  build(part)
  const m = part.mesh(mat)
  m.position.set(...pos)
  parent.add(m)
  return m
}

function limbs(root: T.Group, torso: T.Object3D, s: number, mat: T.Material) {
  const thigh = limb(root, [0.105 * s, 0, 0], mat, (p) => {
    p.oval([0, -0.148, 0.001], [0.111, 0.254, 0.131], navy)
    p.rod([0, -0.251, 0], [0, -0.376, 0], 0.099, 0.084, navy)
    p.oval([0, -0.358, 0.009], [0.089, 0.084, 0.093], navy)
    p.tube(
      [
        [0.084 * s, -0.052, 0],
        [0.111 * s, -0.168, 0.027],
        [0.089 * s, -0.304, 0.009],
      ],
      0.006,
      blue,
    )
  })
  const shin = limb(thigh, [0, -0.376, 0], mat, (p) => {
    p.rod([0, -0.028, 0], [0, -0.316, 0.002], 0.073, 0.044, skin)
    p.rod([0, 0, 0], [0, -0.125, -0.001], 0.092, 0.084, navy)
    p.rod([0, -0.097, 0], [0, -0.147, 0], 0.092, 0.083, blue)
    p.rod([0, -0.24, 0], [0, -0.349, 0], 0.058, 0.055, dark)
    p.rod([0, -0.254, 0], [0, -0.302, 0], 0.068, 0.067, leather)
    p.rod([0, -0.263, 0], [0, -0.275, 0], 0.069, 0.069, brass)
  })
  const foot = limb(shin, [0, -0.341, 0], mat, (p) => {
    p.oval([0, -0.037, 0.048], [0.079, 0.071, 0.145], leather)
    p.oval([0, -0.079, 0.047], [0.082, 0.029, 0.158], dark)
    p.oval([0, -0.055, 0.133], [0.073, 0.037, 0.072], 0x975731)
    p.rod([0, 0.028, 0], [0, -0.04, 0.011], 0.065, 0.081, dark, 16)
    p.rod([0, 0.028, 0], [0, 0.013, 0], 0.073, 0.072, 0x914728, 16)
    p.tube(
      [
        [-0.057, -0.018, 0.085],
        [0, 0.008, 0.095],
        [0.057, -0.018, 0.085],
      ],
      0.0065,
      thread,
    )
  })
  const arm = limb(torso, [s * 0.206, 0.424, 0.003], mat, (p) => {
    p.oval([0, -0.111, 0], [0.103, 0.183, 0.115], sun)
    p.rod([0, -0.111, 0], [0, -0.28, 0], 0.103, 0.082, amber)
    p.oval([0, -0.264, 0], [0.085, 0.088, 0.084], amber)
    p.oval([s * 0.094, -0.116, 0], [0.013, 0.048, 0.046], leather)
    p.oval([s * 0.103, -0.116, 0], [0.009, 0.038, 0.036], sea)
    p.oval([s * 0.112, -0.116, 0], [0.006, 0.03, 0.009], thread, [0.7, 0, 0])
  })
  const forearm = limb(arm, [0, -0.268, 0], mat, (p) => {
    p.rod([0, 0, 0], [0, -0.197, 0], 0.082, 0.07, amber)
    p.rod([0, -0.136, 0], [0, -0.197, 0], 0.086, 0.076, sun)
    p.rod([0, -0.19, 0], [0, -0.221, 0], 0.068, 0.069, leather)
    p.rod([0, -0.202, 0], [0, -0.214, 0], 0.07, 0.07, brass)
    p.rod([0, -0.133, 0], [0, -0.142, 0], 0.087, 0.088, ochre, 16)
    p.rod([0, -0.186, 0], [0, -0.192, 0], 0.079, 0.079, thread, 16)
    p.oval([0, -0.258, 0.01], [0.049, 0.056, 0.057], skin, undefined, 16)
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * 0.023 + 0.012
      p.oval(
        [-0.01 * s, -0.298 + 0.006 * Math.abs(i - 1.7), z],
        [0.025, 0.038 + 0.007 * cos(i - 2), 0.016],
        i === 0 ? 0xdd8954 : skin,
        [0, 0, -0.23 * s],
        9,
      )
    }
    p.oval([-0.029 * s, -0.25, 0.049], [0.027, 0.041, 0.029], skin)
  })
  return { thigh, shin, foot, arm, forearm, s }
}

function cape(parent: T.Object3D, mat: T.Material) {
  const rows = 32,
    columns = 44
  const geo = surface(
    rows,
    columns,
    (u, v) => {
      const x = v * 2 - 1
      const pleat = 0.16 * cos(TAU * (2.8 * x + 0.16 * u)) + 0.11 * cos(43 * x)
      const brighter = clamp(0.7 + pleat + u * 0.06)
      const tint = new T.Color(0xe56b07).lerp(new T.Color(sun), brighter)
      if (Math.abs(x) > 0.97) tint.set(ochre)
      if (u === 1) tint.set(0xffdf88)
      return [[x, -u, 0], tint]
    },
    true,
    false,
  )
  tailor(geo, rows, columns)
  const mesh = new T.Mesh(geo, mat)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.name = '乘风斗篷'
  parent.add(mesh)
  const pos = geo.getAttribute('position')
  return (t: number, wind: number, spread: number, lift: number, sit: number, turn: number) => {
    const tension = spread * (0.78 + 0.22 * wind)
    for (let i = 0; i <= rows; i++) {
      const u = i / rows
      for (let j = 0; j <= columns; j++) {
        const x = (2 * j) / columns - 1,
          d = Math.abs(x)
        const loose = smooth(0.37, 1, u)
        const ragged =
          (0.031 * cos(x * 14 + 0.52) + 0.014 * cos(x * 23) + 0.034 * x + 0.19 * smooth(0.11, 0, d)) *
          (1 - 0.72 * spread)
        const flap = sin(7 * u - t * 6.7 + x * 2.6) * (0.063 + 0.045 * wind)
        const pleat =
          0.028 * cos(17 * x + 1.26 * u - t * 1.8 + turn * u * 1.9) + 0.012 * sin(33 * x - t * 2.1)
        const sx =
          x *
            (0.224 + 0.202 * u + 0.088 * wind * u + tension * 1.23 * sin(u * 2.78) * smooth(0.12, 0.48, u)) +
          loose *
            (-turn * 0.24 +
              0.098 * cos(3.2 * t - u * 2.1) +
              0.045 * wind +
              (0.167 + 0.06 * sin(t * 1.7)) * (1 - spread))
        const sy =
          0.482 -
          u * (0.79 - 0.098 * wind - spread * (0.025 + 0.22 * d)) +
          loose * (flap * (0.45 + 0.21 * spread) + ragged + 0.083 * sit) +
          0.108 * d * u -
          0.086 * lift * loose -
          0.24 * tension * sin(3.33 * d) * u +
          tension *
            loose *
            (0.21 * x * turn + 0.066 * cos(17 * x + 3 * u - t * 2.1) + 0.085 * sin(x * 4 + t * 3.6))
        const sz =
          -0.134 -
          0.167 * u -
          loose * (0.167 + wind * 0.38 + spread * 0.339) +
          d ** 3 * (0.09 + 0.07 * spread) +
          pleat * u * (1 + 0.84 * tension) +
          (flap + 0.044 * turn * x) * loose -
          tension * (0.18 * u + 0.14 * d * smooth(0.09, 0.4, u))
        // Route the cloth beneath the harness, including the upstroke of a jump.
        const underBag =
          (1 - smooth(0.127, 0.21, Math.abs(sx))) * smooth(0.06, 0.15, sy) * (1 - smooth(0.33, 0.42, sy))
        pos.setXYZ(i * (columns + 1) + j, sx, sy, sz + underBag * Math.max(0, -0.23 - sz))
      }
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
}

export function createTraveler() {
  const root = new T.Group()
  root.name = '观鲸员'
  const cloth = wardrobe()
  const hips = new T.Group()
  root.add(hips)
  const torso = limb(hips, [0, 0, 0], cloth, jacket)
  const face = limb(torso, [0, 0.569, 0.018], cloth, head)
  const sides = [-1, 1].map((s) => limbs(hips, torso, s, cloth))
  const billow = cape(torso, cloth)
  const gait = { travel: 0, glide: 0, lift: 0, land: 0, sit: 0, climb: 0, vault: 0, air: 0 }
  let previous = -1,
    phase = 0,
    heading = 0,
    lean = 0,
    drag = 0,
    settle = 0,
    brake = 0,
    wing = 0
  const { lerp, damp } = T.MathUtils

  function update(
    t: number,
    speed: number,
    pose: string,
    verticalSpeed: number,
    lookUp = 0,
    ground?: (side: number, forward: number) => number,
    stairs?: Footing,
    route?: Traversal | null,
    gaitClock?: GroundGait,
    bell = 0,
    handle?: T.Vector3,
  ) {
    const dt = previous === -1 || t < previous ? 1 : Math.min(t - previous, 0.1)
    previous = t
    const walking = ['walk', 'run', 'sprint'].includes(pose)
    if (walking && gaitClock && !stairs) speed = gaitClock.speed
    const moving = Math.min(1, speed / 8)
    const { period, support: contact, length: stride } = strideAt(speed)
    if (stairs) phase = stairs.phase
    else if (gaitClock) phase = gaitClock.phase
    else if (walking) phase = (phase + dt / period) % 1
    gait.travel = damp(gait.travel, walking ? smooth(0, 1, speed) : 0, 16, dt)
    gait.air = damp(gait.air, pose === 'jump' || pose === 'fall' ? 1 : 0, 15, dt)
    for (const key of ['glide', 'lift', 'land', 'sit', 'climb', 'vault'] as const) {
      gait[key] = damp(gait[key], pose === key ? 1 : 0, key === 'land' ? 23 : 12, dt)
    }
    const { travel, glide, lift, land, sit, climb, vault, air } = gait
    const run = travel * moving
    const turn = root.rotation.y - heading
    heading = root.rotation.y
    const target = T.MathUtils.clamp((Math.atan2(sin(turn), cos(turn)) / Math.max(0.001, dt)) * 0.1, -1, 1)
    lean = damp(lean, target * (run + glide), 13, dt)
    drag = damp(drag, lean, 6, dt)
    const across = ground ? Math.min(0, ground(0.14, 0), ground(-0.14, 0)) : 0
    const breath = sin(2.65 * t)
    const step = cos(phase * TAU)
    const action = route?.wall ? clamp(route.elapsed / route.duration) : 1
    const push = smooth(0.2, 0.58, action)
    const gather = sin(Math.PI * action)
    hips.position.x = hips.position.z = 0
    const onFoot = (walking || pose === 'idle' || pose === 'land') && !stairs
    const ring = smooth(0.8, 0, speed) * smooth(3, 2.84, bell) * smooth(2.21, 2.55, bell)
    const pull = smooth(2.83, 2.54, bell)
    brake = damp(brake, onFoot ? (gaitClock?.brake ?? 0) : 0, 22, dt)
    settle = damp(settle, onFoot ? (gaitClock?.impact ?? 0) : 0, 31, dt)
    const supportPhase = phase % 0.5
    const suspension = smooth(0, 0.095, supportPhase - contact) * smooth(0.5, 0.41, supportPhase)
    const standing = onFoot ? travel : 0
    const load = cos(phase * TAU)
    hips.position.x = 0.036 * standing * load + 0.035 * brake * Math.sign(load) + ring * 0.033
    const rise = clamp(verticalSpeed / 6)
    hips.position.y =
      0.793 +
      across +
      0.009 * breath +
      travel * (-0.057 + 0.018 * sin(phase * TAU * 2 - 1.5) + 0.094 * suspension * moving) -
      0.061 * brake -
      Math.max(0.123 * land, 0.174 * settle) -
      0.462 * sit
    if (stairs) {
      const sway = sin(phase * TAU * 2 + 2.2)
      const height = stairs.pelvis
      const crouch = height + 0.017 * travel * sway + 0.004 * breath
      hips.position.y = lerp(hips.position.y, crouch, stairs.weight)
    }
    torso.rotation.x =
      0.082 * (stairs?.incline ?? 0) * travel +
      0.044 +
      0.26 * run +
      0.385 * glide +
      (0.21 + 0.41 * gather) * vault +
      0.126 * land +
      (0.23 + 0.6 * push) * climb +
      0.14 * settle -
      0.11 * brake +
      ring * (0.16 - 0.26 * pull)
    torso.rotation.y = 0.164 * step * travel + 0.034 * sin(1.96 * t)
    torso.rotation.z =
      -0.19 * lean + 0.042 * sin(phase * TAU) * travel + 0.049 * sin(t * 2) * glide + ring * 0.09
    torso.rotation.y += 0.34 * ring + 0.115 * (gaitClock?.bearing ?? 0) * standing
    face.rotation.x =
      -0.5 * torso.rotation.x - 0.13 * lift - 0.055 * cos(t * 1.47) - 0.33 * lookUp * (1 - travel)
    face.rotation.y = -0.58 * torso.rotation.y + 0.09 * cos(t * 1.44) * (1 - travel)
    wing = damp(wing, glide, glide > wing ? 19 : 9, dt)
    billow(t, clamp(run + wing + lift * 0.42 + air * 0.5 + 0.32 * lookUp), wing, lift, sit, drag)

    for (const { thigh, shin, foot, arm, forearm, s } of sides) {
      // Solve the planted foot in hip space. Its contact phase moves at walking speed.
      const f = (phase + (s === -1 ? 0.5 : 0)) % 1
      const recovery = clamp((f - contact) / (1 - contact))
      const kick = sin(recovery * Math.PI)
      const z =
        travel * stride * (f < contact ? 0.5 - f / contact : -0.5 + smooth(0, 1, recovery)) +
        0.083 * brake * s * Math.sign(load)
      const stepHeight = ground ? ground(s * 0.136, z) : 0
      const toe = ground ? ground(s * 0.136, z + 0.13) : 0
      const slope = toe - stepHeight
      const footTilt = Math.abs(slope) < 0.094 ? Math.atan2(slope, 0.13) : 0
      const y = hips.position.y - stepHeight - 0.096 - travel * kick * (0.085 + moving * 0.265)
      const upper = 0.376,
        lower = 0.341
      const knee = Math.acos(
        T.MathUtils.clamp((y * y + z * z - upper ** 2 - lower ** 2) / (2 * upper * lower), -1, 1),
      )
      const hip = -Math.atan2(z, y) - Math.atan2(lower * sin(knee), upper + lower * cos(knee))
      const aerial = clamp(glide + lift + air + vault + climb + sit)
      const swing = s * step * travel
      thigh.rotation.x =
        hip * (1 - aerial) +
        (-0.32 + s * 0.12) * glide -
        (0.21 + s * 0.15) * lift +
        (-0.42 + 0.47 * s - rise * 0.17) * air +
        (-0.55 - 0.92 * gather + 0.59 * s * cos(3.8 * action)) * vault +
        (-0.25 - 0.9 * push - s * 0.58 * sin(6 * action)) * climb -
        1.49 * sit
      thigh.rotation.z = s * (0.065 + glide * 0.25 + lift * 0.195 + sit * 0.145)
      shin.rotation.x =
        knee * (1 - aerial) +
        0.85 * glide +
        (0.43 + 0.15 * s) * lift +
        0.82 * air +
        (0.65 + 0.97 * gather) * vault +
        (0.69 + 0.84 * gather + 0.36 * s * sin(6 * action)) * climb +
        0.59 * sit
      foot.rotation.x =
        -(thigh.rotation.x + shin.rotation.x + footTilt * (1 - kick)) * (1 - aerial) +
        kick * travel * 0.63 +
        0.32 * aerial
      thigh.rotation.order = 'ZXY'
      foot.rotation.order = 'XZY'
      foot.rotation.z = 0
      if (stairs) {
        const leg = stairs.feet[s < 0 ? 0 : 1]
        const xd = leg.x - root.position.x,
          zd = leg.z - root.position.z
        const a = root.rotation.y
        const dx = xd * cos(a) - zd * sin(a) - thigh.position.x
        const dz = zd * cos(a) + xd * sin(a)
        const down = root.position.y + hips.position.y - leg.y - 0.107
        const dist = Math.hypot(dx, down)
        const bend = Math.acos(
          T.MathUtils.clamp(
            (dist * dist + dz * dz - upper * upper - lower * lower) / (2 * upper * lower),
            -1,
            1,
          ),
        )
        const reach = -Math.atan2(dz, dist) - Math.atan2(lower * sin(bend), upper + lower * cos(bend))
        const w = stairs.weight
        thigh.rotation.x = lerp(thigh.rotation.x, reach, w)
        thigh.rotation.z = lerp(thigh.rotation.z, Math.atan2(dx, down), w)
        shin.rotation.x = lerp(shin.rotation.x, bend, w)
        foot.rotation.x = lerp(foot.rotation.x, -reach - bend + leg.roll, w)
        foot.rotation.z = -thigh.rotation.z * w
      }
      const spread = clamp(glide + lift + air * 0.6)
      // The IK pass also writes the other two Euler components.
      arm.rotation.y = -0.21 * s * glide
      forearm.rotation.set(0, 0, 0)
      arm.rotation.z = s * (0.147 + 0.09 * travel + 1.63 * glide + 1.04 * lift + 0.69 * air + 0.14 * climb)
      arm.rotation.x =
        0.186 +
        swing * (0.39 + 0.63 * moving) -
        0.31 * spread -
        (1.83 - 2.24 * push + 0.13 * s) * climb -
        (0.73 + s * 0.6 * cos(action * 4.4)) * vault -
        0.58 * sit
      forearm.rotation.x =
        -0.315 - travel * (0.35 + moving * 0.69) + 0.25 * spread - 0.46 * climb - 0.72 * sit
      if (onFoot) {
        // Keep the supporting boot under its own track during the pelvic shift.
        thigh.rotation.z -= Math.atan2(hips.position.x, 0.64)
        foot.rotation.z = -thigh.rotation.z
        arm.rotation.z += s * (0.22 * settle + 0.25 * brake)
        if (ring > 0) {
          arm.rotation.x += ring * (s === 1 ? -1.82 + 0.87 * pull : 0.35)
          forearm.rotation.x -= ring * (s === 1 ? 0.71 + 0.42 * pull : 0.16)
          arm.rotation.z += s * ring * 0.21
        }
      }
    }
    if (route?.wall) reachStone(root, hips, torso, sides, route, action)
    else if (ring && onFoot && handle) {
      torso.updateWorldMatrix(true, false)
      plantHand(torso, sides[1], handle, ring)
    }
  }
  update(0, 0, 'idle', 0)
  return { root, update, face, torso, sides }
}
