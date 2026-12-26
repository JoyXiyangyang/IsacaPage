export const clamp = (x: number, l: number, h: number) => Math.max(l, Math.min(h, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export function smooth(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
export const distance = (x: number, z: number, a: number, b: number) => Math.hypot(x - a, z - b)
export function randomStream(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}
export type Point = { x: number; y: number; z: number }
export const home = { x: 0, y: 0, z: 19 }
export const tower = { x: 14, y: 16, z: -23 }
export type Block = {
  x: number
  z: number
  w: number
  d: number
  base: number
  h: number
  kind: 'wall' | 'vault' | 'climb'
}
export const blocks: Block[] = [
  ...[-11, -3, 5, 11].map((z) => ({ x: -24, z, w: 6, d: 6, base: 3, h: 7, kind: 'wall' as const })),
  ...[
    [-14, -13],
    [-15, 6],
  ].map(([x, z]) => ({ x, z, w: 5, d: 5, base: 3, h: 6, kind: 'wall' as const })),
  { x: -18, z: 3.3, w: 4, d: 0.58, base: 3, h: 1.05, kind: 'vault' },
  { x: -9, z: 3.4, w: 3.3, d: 3.1, base: 1, h: 2.45, kind: 'climb' },
  { x: 34, z: -11, w: 6, d: 3.5, base: 0, h: 2.1, kind: 'climb' },
  { x: 14, z: -23, w: 3.1, d: 3.1, base: 12, h: 25, kind: 'wall' },
  { x: -1.65, z: -17, w: 0.55, d: 0.55, base: 1, h: 1.35, kind: 'wall' },
  { x: 21, z: 4.15, w: 3.96, d: 0.36, base: -3, h: 2.7, kind: 'wall' },
  ...[-11.45, -6.55].map((x) => ({ x, z: 1.25, w: 0.8, d: 0.8, base: 0.8, h: 3.8, kind: 'wall' as const })),
  ...[-20.24, -15.76].flatMap((x) =>
    [-9.08, -4.92].map((z) => ({ x, z, w: 0.8, d: 0.8, base: 3, h: 7, kind: 'wall' as const })),
  ),
]
export const inside = (x: number, z: number, b: Block, r = 0) =>
  Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r
export const between = (x: number, a: number, b: number) => x >= a && x <= b
export const stairCount = 17
export const streetZ = (x: number) => 10 + (Math.max(x + 9, 0) * 4) / 9
// Rendered treads and shoe contacts share these measurements. Gameplay retains
// the original discrete stone steps and the continuous below-deck access ramp.
export const steps = Array.from({ length: stairCount }, (_, i) => {
  const x = -4.25 - i * 0.5
  return { x, z: streetZ(x), y: (3 * (i + 1)) / stairCount, cap: 0.011, width: 3.92, run: 0.5 }
})
export const boards = Array.from({ length: 13 }, (_, i) => ({
  x: 17.23,
  z: 5.13 + i * 0.25,
  y: (-3 * i) / 13,
  cap: -0.04,
  width: 2.5,
  run: 0.25,
}))
export function stoneAt(x: number, z: number) {
  const slab = steps[Math.ceil((-4 - x) * 2) - 1]
  return slab && Math.abs(z - slab.z) <= slab.width / 2 ? slab : undefined
}
export function woodAt(x: number, z: number) {
  if (x < 16 || x > 18.5 || z < 5 || z > 8.25) return
  return boards[Math.min(12, Math.floor((z - 5) * 4))]
}
const stairBand = (x: number, z: number) => 1 - smooth(2.1, 4.1, Math.abs(z - streetZ(x)))
export function bridgeHeight(x: number) {
  return -0.48 * smooth(10, 13, x) * smooth(16, 13, x) + 1.32 * smooth(19, 25, x) * smooth(29, 26, x)
}
export function pierHeight(z: number) {
  return 1 + 0.94 * smooth(-6, -10, z) * smooth(-15, -12.9, z)
}
export function overheadDeck(x: number, z: number) {
  if (between(x, 10, 29) && between(z, 1, 5)) return bridgeHeight(x)
  if (Math.abs(x) <= 3 && between(z, -21, -6)) return pierHeight(z)
  return Infinity
}
export function natural(x: number, z: number, legacy = false) {
  // A single height field for mesh vertices and character contact.
  const village = Math.max(Math.abs(x + 20) - 10, Math.abs(z + 1) - 17)
  const coast = Math.min(
    village,
    distance(x, z, -3, 14) - 13,
    distance(x, z, 0, 5) - 11,
    distance(x, z, -10, 5) - 12,
    distance(x, z, 31, 0) - 7.3,
    distance(x, z, 34, -7) - 8.4,
    distance(x, z, -4, -8) - 5,
    distance(x, z, -0.5, -12) - 3.9,
    distance(x, z, 0, -5) - 4.4,
  )
  const edge = coast + 0.46 * Math.sin(z * 0.88 + x * 0.31) + 0.35 * Math.cos(x * 1.1 - z * 0.24)
  const hill = 3 * smooth(-3, -14, x)
  const cut = smooth(-6, -10.5, z) * smooth(-11, -5, x)
  const ramp = smooth(-1, -6, z) * (1 - smooth(2.8, 4.8, Math.abs(x)))
  let height = x > 15 ? 0 : mix(hill + ramp, -2.45, cut)
  if (!legacy && x > 15) {
    // A spur emerging above the grotto follows the last span into the cliff.
    height =
      bridgeHeight(x) * smooth(-4, 1, z) + 0.85 * smooth(29, 31, x) * smooth(34, 31, x) * smooth(2, 5, z)
  } else if (!legacy) {
    const terrace = 3 * clamp((-4 - x) / (0.5 * stairCount), 0, 1)
    height = mix(height, terrace, stairBand(x, z) * smooth(-1, -4, x))
    // A grassy saddle between the junction and the lookout. Keep the tidal pool level.
    const ridge = smooth(13, 6, z) * smooth(-1, 6, z) * smooth(6, 1, Math.abs(x))
    height += ridge * (1.07 + 0.14 * Math.cos(z * 0.87 + x * 0.71))
    const bank =
      smooth(1.8, 4.6, Math.abs(x)) * smooth(8, 5, Math.abs(x)) * smooth(-6, 0, z) * smooth(13, 6, z)
    height += bank * (0.59 + 0.25 * Math.sin(x * 1.2 + z * 0.86)) * (1 - stairBand(x, z))
  }
  return { edge, height }
}
export const gallery = (x: number, z: number) =>
  distance(x, z, 14, -23) <= 5 || (between(x, 18, 22) && between(z, -25, -21))
export const cabinFloor = (x: number, z: number) => between(x, 16, 23) && between(z, 2.8, 9)
export function floors(x: number, z: number, y: number, legacy = false) {
  let floor = -60
  const { edge, height } = natural(x, z, legacy)
  if (edge <= 0) {
    floor = height
    if (!legacy && x < -4 && x >= -12.5) floor = stoneAt(x, z)?.y ?? floor
  }
  const pier = legacy ? 1 : pierHeight(z),
    bridge = legacy ? 0 : bridgeHeight(x)
  if (Math.abs(x) <= 3 && between(z, -21, -6) && y >= pier - 0.45) floor = pier
  if (cabinFloor(x, z)) floor = Math.max(floor, -3)
  if (between(x, 10, 29) && between(z, 1, 5) && y >= bridge - 0.49) floor = bridge
  // Leave a level landing across the lower deck, so the last step is reachable from either side.
  if (between(x, 16, 18.5) && between(z, 5, 8.25)) floor = Math.max(floor, (-3 * (z - 5)) / 3.25)
  if (gallery(x, z) && y >= 15.5) floor = 16
  for (const b of blocks)
    if (b.kind !== 'wall' && inside(x, z, b, 0.12) && y >= b.base + b.h - 0.36) floor = b.base + b.h
  return floor
}
export function zone(p: Point) {
  if (p.y > 9) return '倒悬灯塔'
  if (p.x > 10) return p.x > 27 ? '潮洞' : '白帆栈道'
  if (p.z < 0 && p.x > -7) return '观鲸台'
  if (p.x < -7) return '钟楼村'
  return '风铃岬'
}
export const roadSegments = [
  [0, 25, 0, 14, 2.15],
  [0, 14, 0, 2, 1.65],
  [0, 2, 0, -6, 1.5],
  [0, 14, -9, 10, 1.65],
  [-9, 10, -18, 10, 1.65],
  [-18, 10, -18, -10, 1.8],
  [-18, -6, -10, -4, 1.5],
  [-10, -4, -3, 0, 1.35],
  [-4, 0, -4, -10, 0.88],
  [0, 14, 8, 7, 1.5],
  [8, 7, 10, 3, 1.55],
  [10, 3, 13, 3, 1.8],
  [27, 3, 31, 2, 1.66],
  [31, 2, 34, -9, 1.6],
]
export function pathDist(x: number, z: number) {
  let d = 100
  for (const [a, b, c, e, w] of roadSegments) {
    const dx = c - a,
      dz = e - b
    const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1)
    d = Math.min(d, distance(x, z, a + t * dx, b + t * dz) - w)
  }
  return d
}
