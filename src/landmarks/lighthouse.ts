import * as THREE from 'three'
import {
  Batch,
  TAU,
  bark,
  brass,
  bronze,
  coral,
  cream,
  indigo,
  iron,
  ivory,
  stone,
  timber,
  v,
} from './batch.ts'

const around = (angle: number, radius: number, y: number) =>
  v(radius * Math.sin(angle), y, radius * Math.cos(angle))
const galleryR = 5
const floor = 16

function balcony(b: Batch) {
  const sectors = 40
  b.post(iron, 0, -0.38, 0, 0.32, galleryR, sectors)
  b.post(bronze, 0, -0.21, 0, 0.104, galleryR + 0.044, sectors)
  b.post(brass, 0, -0.355, 0, 0.062, galleryR + 0.015, sectors)
  for (let i = 0; i < sectors; i++) {
    const a = (i * TAU) / sectors
    const d = ((i + 1) * TAU) / sectors
    const wood = b.pick([0xb1764b, 0xcf9360, 0xbb7649, 0xc28860, 0xd29e6f])
    b.face(wood, around(a, 1.5, 0), around(a, 5, 0), around(d - 0.003, 5, 0), around(d - 0.003, 1.5, 0))
    b.face(timber, around(a, 5, -0.11), around(a, 5, 0), around(d - 0.003, 5, 0), around(d - 0.003, 5, -0.11))
    if (i % 2 === 0) {
      b.beam(iron, around(a, 1.5, -1.37), around(a, 4.76, -0.37), 0.14)
      b.beam(bronze, around(a, 1.53, -0.49), around(a, 4.86, -0.412), 0.14)
    }

    // Keep three broad openings to the updraft, return current and eastern platform.
    const gap = (i >= 8 && i < 12) || (i >= 27 && i < 33) || i >= 36 || i < 3
    if (!gap) {
      for (const h of [0.39, 0.856])
        b.rod(h < 0.5 ? iron : brass, around(a, 4.915, h), around(d, 4.915, h), 0.048)
      b.post(iron, Math.sin(a) * 4.915, -0.166, Math.cos(a) * 4.915, 1.08, 0.057)
      if (i % 2 === 0) b.oval(brass, around(a, 4.915, 0.91), 0.073)
    }
    if (i === 7 || i === 26 || i === 35) b.rod(iron, around(d, 4.915, -0.166), around(d, 4.915, 0.915), 0.065)
  }

  for (const r of [1.878, 2.1, 3.448, 3.589, 4.65]) b.loop(brass, v(0, 0.005), r, 0.023, true, sectors)
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16
    const reach = i % 4 === 0 ? 4.39 : i % 2 === 0 ? 3.3 : 2.7
    const tip = around(a, reach, 0.015)
    b.face(indigo, around(a - 0.102, 2.133, 0.014), around(a, 2.133, 0.014), tip)
    b.face(ivory, around(a + 0.102, 2.133, 0.014), around(a, 2.133, 0.014), tip)
    b.post(brass, tip.x, 0, tip.z, 0.028, 0.06)
  }
  b.box(iron, 6, -0.235, 0, 4, 0.354, 4)
  for (let i = 0; i < 12; i++) {
    b.box(i % 2 ? 0xc38c58 : 0xaa6e46, 4.171 + i / 3, -0.026, 0, 0.315, 0.075, 4)
  }
  for (const side of [-1, 1]) {
    const z = 1.942 * side
    b.rod(brass, v(4.632, 0.846, z), v(7.871, 0.846, z), 0.055)
    b.rod(iron, v(4.632, 0.388, z), v(7.871, 0.388, z), 0.039)
    for (let j = 0; j < 5; j++) b.post(iron, 4.632 + j * 0.81, -0.11, z, 1.022, 0.06)
    b.beam(iron, v(3.658, -0.43, z), v(5.784, -1.094, z), 0.195)
    b.beam(iron, v(5.784, -1.094, z), v(7.773, -0.43, z), 0.195)
  }
}

function shaft(b: Batch) {
  const radius = (y: number) => 1.53 + 0.078 * y
  for (const [bottom, top, paint] of [
    [-0.38, 0.31, stone],
    [0.31, 3.2, cream],
    [3.2, 6.77, coral],
    [6.77, 19.44, 0xf4ebd7],
  ])
    b.post(paint, 0, bottom, 0, top - bottom, radius(bottom), 36, radius(top))
  for (const [y, width, thickness, paint] of [
    [0.072, 0.224, 0.105, iron],
    [0.305, 0.099, 0.113, brass],
    [3.15, 0.062, 0.044, bronze],
    [6.71, 0.088, 0.046, 0xad382c],
    [18.56, 0.224, 0.28, stone],
    [18.83, 0.22, 0.48, ivory],
    [19.07, 0.296, 0.689, bronze],
    [19.41, 0.618, 0.987, 0x9c8b7f],
  ])
    b.post(paint, 0, y, 0, width, radius(y) + thickness, 36)

  for (let i = 0; i < 12; i++) {
    const angle = (i * TAU) / 12
    b.local(v(), angle, () => {
      b.beam(stone, v(0, 17.62, 2.83), v(0, 18.81, 3.44), 0.335)
      if (i % 2 === 0) {
        const y = i % 4 === 0 ? 12.608 : 9.548
        const z = radius(y)
        b.box(stone, 0, y, z, 0.941, 1.879, 0.328)
        b.box(indigo, 0, y, z + 0.181, 0.656, 1.608, 0.05)
        b.box(brass, 0, y - 0.146, z + 0.24, 0.709, 0.063, 0.067)
        b.box(brass, 0, y, z + 0.24, 0.048, 1.595, 0.067)
        b.box(cream, 0, y + 1.007, z + 0.03, 1.14, 0.169, 0.54)
      }
    })
  }
  for (let i = 0; i < 155; i++) {
    const a = b.random() * TAU
    const y = 1.11 + 16.28 * b.random()
    const color = y > 3.2 && y < 6.71 ? 0xbf3927 : 0xe0d2b6
    const h = 0.087 + b.random() * 0.168,
      w = 0.046 + b.random() * 0.085
    b.face(
      color,
      around(a, radius(y) + 0.012, y),
      around(a + w, radius(y) + 0.012, y),
      around(a + w, radius(y + h) + 0.012, y + h),
      around(a, radius(y + h) + 0.012, y + h),
    )
  }

  b.box(bark, 0, 1.312, 1.569, 1.23, 2.21, 0.204)
  for (let i = -2; i <= 2; i++) b.box(0x23526a, i * 0.208, 1.32, 1.709, 0.198, 2.024, 0.088)
  b.loop(brass, v(0, 1.74, 1.772), 0.256, 0.045, false)
  b.rod(0x70c5c4, v(0, 1.74, 1.758), v(0, 1.74, 1.777), 0.223, 16)
  b.oval(brass, v(0.365, 1.071, 1.806), 0.072)
  b.box(iron, 0, 2.542, 1.591, 1.431, 0.197, 0.563)
}

function lantern(b: Batch) {
  for (const [y, h, r, s, paint] of [
    [-0.784, 0.411, 1.588, 2.157, bronze],
    [-0.95, 0.174, 1.74, 1.757, brass],
    [-1.122, 0.172, 1.55, 1.55, iron],
    [-2.104, 0.092, 1.45, 1.45, bronze],
    [-3.094, 0.134, 1.529, 1.529, brass],
    [-3.182, 0.096, 1.448, 1.448, iron],
    [-3.69, 0.51, 0.254, 1.44, bronze],
    [-4, 0.416, 0.018, 0.287, iron],
  ])
    b.post(paint, 0, y, 0, h, r, 16, s)
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    b.rod(iron, around(a, 1.415, -3.044), around(a, 1.512, -1.068), 0.074)
    b.rod(brass, around(a, 1.394, -3.171), around(a, 0.23, -3.677), 0.036)
  }

  const light = new Batch()
  light.post(0xffdc79, 0, -3.026, 0, 1.96, 1.362, 12, 1.446)
  for (let i = 0; i < 8; i++) light.post(0xfff4a5, 0, -2.823 + i * 0.22, 0, 0.136, 1.39 + i * 0.011, 12)
  const window = light.mesh(
    'Lantern panes',
    new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  )
  window.castShadow = window.receiveShadow = false
  return window
}

function glow() {
  const size = 64
  const bytes = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - 31.5, y - 31.5) / 32
      bytes.set([255, 177, 71, Math.round(207 * Math.max(0, 1 - d) ** 2)], 4 * (y * size + x))
    }
  const tex = new THREE.DataTexture(bytes, size, size)
  tex.magFilter = tex.minFilter = THREE.LinearFilter
  tex.needsUpdate = true
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  )
  sprite.position.set(0, -2.43, 0)
  sprite.scale.setScalar(9)
  const direction = new THREE.Vector3()
  const lanternCenter = new THREE.Vector3(14, floor - 2.43, -23)
  sprite.onBeforeRender = (_renderer, _scene, camera) => {
    // Place the luminous halo just in front of the lantern instead of inside its opaque panes.
    direction.copy(camera.position).sub(lanternCenter).setLength(1.82)
    sprite.position.copy(direction)
    sprite.position.y -= 2.43
    sprite.updateMatrixWorld()
  }
  return sprite
}

export function lighthouse() {
  const b = new Batch()
  balcony(b)
  shaft(b)
  const light = lantern(b)
  const tower = b.mesh('Inverted lighthouse')
  tower.position.set(14, floor, -23)
  tower.add(light, glow())
  return tower
}
