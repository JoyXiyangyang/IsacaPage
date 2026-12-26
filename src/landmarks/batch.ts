import * as THREE from 'three'

export const TAU = Math.PI * 2
export const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export type Point = THREE.Vector3

export const timber = 0x895237
export const cut = 0xc3814f
export const bark = 0x523432
export const iron = 0x34404b
export const brass = 0xe8a94e
export const bronze = 0x9e6032
export const hemp = 0xe2b574
export const ivory = 0xfff0ca
export const indigo = 0x244869
export const coral = 0xdc4c31
export const teal = 0x26807d
export const cream = 0xfff8e5
export const stone = 0xbda994

// Values travel with each vertex until paint() packs them into fiber.z.
export const finish = {
  lime: 0.02,
  wood: 0.91,
  plank: 1.25,
  canvas: 2,
  tile: 3,
  brass: 4,
  rope: 5,
  stone: 6,
  leaf: 7,
} as const

const up = v(0, 1, 0)
const unit = v(1, 1, 1)
const identity = new THREE.Quaternion()
const box = new THREE.BoxGeometry()
// An indexed surface for pebbles, fruit and moss. Larger boulders have a worn irregular profile.
const rock = new THREE.SphereGeometry(1, 8, 6)
const granite = new THREE.SphereGeometry(1, 16, 11)
const vertices = granite.getAttribute('position')
for (let i = 0; i < vertices.count; i++) {
  const x = vertices.getX(i),
    y = vertices.getY(i),
    z = vertices.getZ(i)
  const soften = (a: number) => Math.sign(a) * Math.pow(Math.abs(a), 0.76)
  const drift = 1 + 0.08 * Math.sin(6 * x + 2 * y) * Math.cos(z * 4 + y) + 0.046 * Math.cos(7 * y - 4 * z)
  vertices.setXYZ(i, soften(x) * drift, soften(y) * (0.48 + 0.52 * drift), soften(z) * drift)
}
granite.computeVertexNormals()
const bubble = new THREE.SphereGeometry(1, 10, 6)
// Tangent planes at each beveled corner. Only the narrow band interpolates
// between face normals. No subdivisions across the broad inset faces.
function chamfer(w: number, h: number, d: number, r: number) {
  const half = [w / 2, h / 2, d / 2],
    pos: number[] = [],
    norm: number[] = [],
    tri: number[] = []
  const idx = (c: number, a: number) => c * 3 + a
  for (let c = 0; c < 8; c++)
    for (let a = 0; a < 3; a++)
      for (let k = 0; k < 3; k++) {
        const sign = c & (1 << k) ? 1 : -1
        pos.push(sign * (half[k] - (k === a ? 0 : r)))
        norm.push(k === a ? sign : 0)
      }
  const get = (i: number) => v().fromArray(pos, 3 * i)
  function face(a: number, b: number, c: number, d?: number) {
    const p = get(a),
      q = get(b),
      m = get(c)
    if (q.sub(p).cross(m.sub(p)).dot(p) < 0) {
      tri.push(c, b, a)
      if (d !== undefined) tri.push(d, c, a)
    } else {
      tri.push(a, b, c)
      if (d !== undefined) tri.push(a, c, d)
    }
  }
  for (let i = 0; i < 8; i++) {
    face(idx(i, 0), idx(i, 1), idx(i, 2))
    for (let k = 0; k < 3; k++) {
      const a = (k + 1) % 3,
        b = (k + 2) % 3
      if (!(i & (1 << k))) {
        const j = i | (1 << k)
        face(idx(i, a), idx(j, a), idx(j, b), idx(i, b))
      }
      if (!(i & ((1 << a) | (1 << b))))
        face(idx(i, k), idx(i | (1 << a), k), idx(i | (1 << a) | (1 << b), k), idx(i | (1 << b), k))
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3))
  g.setIndex(tri)
  return g
}
const caps = new THREE.SphereGeometry(1, 16, 10)
// A smooth pollen disk is just a few pixels across. Keep its vertices indexed.
const hub = new THREE.SphereGeometry(1, 5, 3)
const pollen = new THREE.SphereGeometry(1, 6, 4)
// A cupped petal, narrow at the stem and rounded at the free end. Both
// faces use the same sheet. The rim and midrib share their normals.
function petal() {
  const p = [-1, 0, 0],
    tri: number[] = []
  const ribs = [
    [-0.62, 0.45, -0.29],
    [-0.08, 0.89, -0.38],
    [0.46, 1, -0.22],
    [0.86, 0.64, 0.09],
  ]
  for (const [x, w, z] of ribs) {
    const i = p.length / 3
    p.push(x, -w, z + 0.78 * w, x, 0, z, x, w, z + 0.78 * w)
    if (i === 1) tri.push(0, i, i + 1, 0, i + 1, i + 2)
    else for (let j = i; j < i + 2; j++) tri.push(j - 3, j, j + 1, j - 3, j + 1, j - 2)
  }
  const end = p.length / 3
  p.push(1, 0, 0.46)
  tri.push(end - 3, end, end - 2, end - 2, end, end - 1)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setIndex(tri)
  g.computeVertexNormals()
  return g
}
const petals = petal()

// Mesh vertices remain in world coordinates for painterly UVs and wind.
// The LOD origin is the landmark, not the scene origin.
export function detailPair(near: THREE.Mesh, far: THREE.Mesh, center: Point, distance: number) {
  const group = new THREE.LOD()
  group.position.copy(center)
  near.position.copy(center).negate()
  far.position.copy(center).negate()
  group.addLevel(near, 0)
  group.addLevel(far, distance, 0.12)
  return group
}
const rods = new Map<number, THREE.CylinderGeometry>()

export const painted = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
export const gilded = new THREE.MeshStandardMaterial({
  vertexColors: true,
  side: THREE.DoubleSide,
  metalness: 0.32,
  roughness: 0.37,
})

/** Collect triangles in local frames, then upload one colored mesh per landmark. */
export class Batch {
  fine = true
  private tags: number[] = []
  private surface = 0
  private material = 0
  private tint(color: number) {
    this.rgb.setHex(color)
    this.material =
      color === brass || color === bronze
        ? finish.brass
        : color === timber || color === cut || color === bark
          ? finish.wood
          : this.surface
  }
  tagged(id: number, fn: () => void) {
    const original = this.surface
    this.surface = id
    fn()
    this.surface = original
  }
  rim(c: number, x: number, y: number, z: number, w: number, h: number, d: number, r = 0.018) {
    if (!this.fine) return this.box(c, x, y, z, w, h, d)
    const g = chamfer(w, h, d, Math.min(r, 0.37 * w, 0.37 * h, 0.37 * d))
    this.shape(g, c, v(x, y, z), identity, unit, 0.23)
  }
  cap(c: number, p: Point, r: number) {
    this.shape(this.fine ? caps : rock, c, p, identity, v(r, r * 0.97, r), 0.31)
  }
  private positions: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private flutter: [number, number, number, number][] = []
  get cursor() {
    return this.positions.length / 3
  }
  fabric(start: number, kind: 1 | 2 | 3, ring = 6) {
    this.flutter.push([start, this.cursor, kind, ring])
  }
  private origin = new THREE.Matrix4()
  private transform = new THREE.Matrix4()
  private normalMatrix = new THREE.Matrix3()
  private seed = 82361
  private rgb = new THREE.Color()
  private tmp = v()

  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }

  pick(palette: number[]) {
    return palette[Math.floor(this.random() * palette.length)]
  }

  local(position: Point, yaw: number, build: () => void) {
    const parent = this.origin
    this.origin = parent.clone().multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(position))
    build()
    this.origin = parent
  }

  private color(multiplier: number) {
    this.tags.push(this.material)
    const c = this.rgb
    this.colors.push(c.r * multiplier, c.g * multiplier, c.b * multiplier)
  }

  // "shade" darkens the foot of an object, including undersides hidden under an eave.
  shape(
    geometry: THREE.BufferGeometry,
    color: number,
    center: Point,
    rotation = identity,
    scale = unit,
    shade = 0,
  ) {
    const g = geometry.attributes
    const p = this.tmp
    const offset = this.positions.length / 3
    const matrix = this.transform.compose(center, rotation, scale).premultiply(this.origin)
    const normal = this.normalMatrix.getNormalMatrix(matrix)
    this.tint(color)
    for (let i = 0; i < g.position.count; i++) {
      p.fromBufferAttribute(g.position, i)
      this.color(1 - shade * Math.min(1, Math.max(0, 0.5 - p.y)))
      p.applyMatrix4(matrix)
      this.positions.push(p.x, p.y, p.z)
      p.fromBufferAttribute(g.normal, i).applyNormalMatrix(normal)
      this.normals.push(p.x, p.y, p.z)
    }
    const index = geometry.index
    if (index) {
      for (let i = 0; i < index.count; i++) this.indices.push(offset + index.getX(i))
    } else {
      for (let i = 0; i < g.position.count; i++) this.indices.push(offset + i)
    }
  }

  face(color: number, a: Point, b: Point, c: Point, d?: Point, brightness = 1) {
    const first = this.positions.length / 3
    const n = v().subVectors(b, a).cross(v().subVectors(c, a)).transformDirection(this.origin)
    this.tint(color)
    for (const point of d ? [a, b, c, d] : [a, b, c]) {
      const p = this.tmp.copy(point).applyMatrix4(this.origin)
      this.positions.push(p.x, p.y, p.z)
      this.normals.push(n.x, n.y, n.z)
      this.color(brightness)
    }
    this.indices.push(first, first + 1, first + 2)
    if (d) this.indices.push(first, first + 2, first + 3)
  }

  box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, shade = 0.14) {
    this.shape(box, c, v(x, y, z), identity, v(w, h, d), shade)
  }

  oval(c: number, p: Point, w: number, h = w, d = w, smooth = false) {
    const boulder = !smooth && Math.max(w, h, d) > 0.92 && p.y > -9
    const twist = boulder ? new THREE.Quaternion().setFromAxisAngle(up, p.x * 4.4 + p.z * 0.71) : identity
    this.shape(smooth ? bubble : boulder ? granite : rock, c, p, twist, v(w, h, d), 0.32)
  }

  // A swept clay roll. Share normals round the curved surface, but keep the lip sharp.
  barrel(c: number, a: Point, b: Point, width: number) {
    const base = this.cursor
    const axis = b.clone().sub(a)
    this.tint(c)
    const segments = 5
    let previous = b
    for (let j = 0; j <= segments; j++) {
      const angle = (Math.PI * j) / segments
      const s = Math.sin(angle),
        t = Math.cos(angle)
      const dz = width * (1 - t) * 0.5
      const p = a.clone().add(v(0, 0.092 * s, dz)),
        q = b.clone().add(v(0, 0.112 * s, dz))
      const normal = axis
        .clone()
        .cross(v(0, 0.102 * t, width * 0.5 * s))
        .transformDirection(this.origin)
      for (const point of [p, q]) {
        const pos = this.tmp.copy(point).applyMatrix4(this.origin)
        this.positions.push(pos.x, pos.y, pos.z)
        this.normals.push(normal.x, normal.y, normal.z)
        this.color(0.8 + 0.29 * s + (point === q ? 0.08 : 0))
      }
      if (j > 0) {
        const i = base + j * 2
        this.indices.push(i - 2, i - 1, i + 1, i - 2, i + 1, i)
      }
    }
    // Recess the dark inner arch under the rim.
    const center = b.clone().add(v(0, 0, width * 0.5))
    for (let j = 1; j <= segments; j++) {
      const angle = (Math.PI * j) / segments
      const q = b.clone().add(v(0, 0.112 * Math.sin(angle), width * 0.5 * (1 - Math.cos(angle))))
      this.face(0x873d2a, center, previous, q, undefined, 0.67 + 0.25 * Math.sin(angle))
      previous = q
    }
  }

  // Fold each half of a foreground leaf about a curved central vein.
  sprig(center: Point, radius: number, bloom?: number, close = false) {
    const shades = [0x475d2c, 0x678334, 0x9faa37, 0x789941, 0x587531, 0x396130]
    for (let i = 0; i < 10; i++) {
      const a = i * 2.39996 + center.y * 3.3
      const length = radius * (0.59 + this.random() * 0.71)
      const at = (t: number, w: number, depth: number) =>
        center
          .clone()
          .add(
            v(
              length * (t * Math.cos(a) - w * Math.sin(a)),
              length * (t * Math.sin(a) + w * Math.cos(a)),
              length * depth,
            ),
          )
      if (!this.fine && i % 2) continue
      const mid = at(0.53, 0, 0.54),
        front = at(1, 0, 0.22)
      const tint = shades[(i * 7 + Math.floor(radius * 100)) % shades.length]
      this.tagged(finish.leaf, () => {
        if (close && this.fine) {
          const curl = Math.sin(a * 3.17 + center.x * 4.1)
          const root = at(0.33, 0.027 * curl, 0.43),
            ridge = at(0.7, 0.076 * curl, 0.49)
          const tip = at(1, 0.12 * curl, 0.24 + 0.13 * curl)
          for (const sign of [-1, 1]) {
            const low = at(0.29, 0.266 * sign, 0.25 - 0.065 * sign * curl)
            const high = at(0.67, 0.216 * sign + 0.06 * curl, 0.35 + 0.071 * sign * curl)
            const tone = sign < 0 ? 1.09 : 0.82
            this.face(tint, center, low, root, undefined, 0.64 * tone)
            this.face(tint, root, low, high, ridge, tone)
            this.face(tint, ridge, high, tip, undefined, tone * 1.2)
          }
          return
        }
        this.face(tint, center, at(0.36, -0.36, 0.29), front, mid)
        this.face(tint, center, mid, front, at(0.36, 0.32, 0.26), 0.73)
      })
    }
    if (!bloom) return
    const base = center.clone().add(v(0.01, 0.032, radius * 0.75))
    const count = 6 + (Math.floor(Math.abs(center.x * 39 + center.y * 11)) % 3)
    for (let j = 0; j < count; j++) {
      const a = (j * TAU) / count + center.x
      if (this.fine) {
        const len = radius * (0.327 + 0.052 * Math.sin(center.y * 7 + j * 1.2))
        const location = base.clone().add(v(Math.cos(a) * len * 0.96, Math.sin(a) * len * 0.96, len * 0.21))
        const rotation = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(0, -0.23 + 0.17 * Math.cos(j * 3.4), a, 'ZYX'),
        )
        this.shape(
          petals,
          bloom,
          location,
          rotation,
          v(len, len * (close ? 0.58 : 0.51), len * (close ? 0.41 : 0.32)),
          0.18,
        )
        continue
      }
      const p = (k: number, l: number) =>
        base.clone().add(v(Math.cos(k) * radius * l, Math.sin(k) * radius * l, radius * 0.19))
      this.face(bloom, base, p(a - 0.57, 0.34), p(a, 0.58), p(a + 0.54, 0.39))
    }
    if (this.fine)
      this.shape(
        close ? pollen : hub,
        0xffb12e,
        base.clone().add(v(0, 0, 0.018)),
        identity,
        v(0.025, 0.025, 0.021),
      )
  }

  beam(c: number, a: Point, b: Point, w: number, d = w) {
    const axis = b.clone().sub(a)
    const scale = v(w, axis.length(), d)
    this.shape(
      box,
      c,
      a.clone().lerp(b, 0.5),
      new THREE.Quaternion().setFromUnitVectors(up, axis.normalize()),
      scale,
      0.12,
    )
  }

  rod(c: number, a: Point, b: Point, radius: number, segments = 7, endRadius = radius) {
    const axis = b.clone().sub(a)
    const scale = v(radius, axis.length(), radius)
    const taper = endRadius / radius
    let geometry = rods.get(segments)
    if (!geometry || taper !== 1) {
      geometry = new THREE.CylinderGeometry(taper, 1, 1, segments)
      if (taper === 1) rods.set(segments, geometry)
    }
    this.shape(
      geometry,
      c,
      a.clone().lerp(b, 0.5),
      new THREE.Quaternion().setFromUnitVectors(up, axis.normalize()),
      scale,
      0.08,
    )
  }

  post(c: number, x: number, y: number, z: number, h: number, r: number, n = 9, endRadius = r) {
    this.rod(c, v(x, y, z), v(x, y + h, z), r, n, endRadius)
  }

  private cloth: number[] = []
  pattern(u: number, t: number, a: number, d: number) {
    const first = (this.cursor - 4) * 2
    while (this.cloth.length < first) this.cloth.push(0)
    this.cloth.push(u, a, t, a, t, d, u, d)
  }
  private lays: [number, number, number, number][] = []
  // The intermediate rings share vertices along the rope for soft edge lighting.
  cable(c: number, a: Point, b: Point, radius: number, sag = 0.18, segments = 8) {
    const mid = a.clone().lerp(b, 0.5)
    mid.y -= 2 * sag
    const start = this.cursor
    const n = this.fine ? 8 : 5
    this.tagged(finish.rope, () =>
      this.shape(
        new THREE.TubeGeometry(
          new THREE.QuadraticBezierCurve3(a, mid, b),
          this.fine ? Math.ceil(segments * 1.4) : segments,
          radius,
          n,
          false,
        ),
        c,
        v(),
      ),
    )
    this.fabric(start, 1, n + 1)
    this.lays.push([start, this.cursor, n, a.distanceTo(b) / (radius * 6.4)])
  }

  loop(c: number, center: Point, radius: number, tube: number, horizontal = true, n = 16) {
    const turn = horizontal ? new THREE.Quaternion().setFromAxisAngle(v(1), Math.PI / 2) : identity
    this.shape(new THREE.TorusGeometry(radius, tube, 5, n), c, center, turn)
  }

  mesh(name: string, material: THREE.Material = painted) {
    const g = new THREE.BufferGeometry()
    g.setIndex(this.indices)
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    if (this.tags.some((x) => x !== 0))
      g.setAttribute('medium', new THREE.Float32BufferAttribute(this.tags, 1))
    this.tags = []
    if (this.flutter.length) {
      const u = new Float32Array(this.cursor)
      for (const [a, b, kind, ring] of this.flutter) {
        for (let i = a; i < b; i++)
          u[i] = kind === 1 ? Math.sin((Math.PI * Math.floor((i - a) / ring)) / ((b - a) / ring - 1)) : kind
      }
      g.setAttribute('flutter', new THREE.BufferAttribute(u, 1))
      this.flutter = []
    }
    if (this.cloth.length) {
      const cut = new Float32Array(this.cursor * 2)
      cut.set(this.cloth)
      g.setAttribute('pattern', new THREE.BufferAttribute(cut, 2))
      this.cloth = []
    }
    if (this.lays.length) {
      // One helical turn per pitch. TubeGeometry duplicates the seam vertex.
      const lay = new Float32Array(this.cursor)
      for (const [start, end, n, turns] of this.lays) {
        const rings = (end - start) / (n + 1) - 1
        for (let j = 0; j < end - start; j++)
          lay[start + j] = 3 * ((j % (n + 1)) / n + (turns * Math.floor(j / (n + 1))) / rings)
      }
      g.setAttribute('lay', new THREE.BufferAttribute(lay, 1))
      this.lays = []
    }
    const result = new THREE.Mesh(g, material)
    result.name = name
    result.receiveShadow = result.castShadow = true
    this.positions = []
    this.normals = []
    this.colors = []
    this.indices = []
    return result
  }
}
