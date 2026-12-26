import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type Point = [number, number, number]
export const TAU = Math.PI * 2
export const { sin, cos } = Math
export const clamp = (n: number) => Math.min(1, Math.max(0, n))
export const smooth = (a: number, b: number, x: number) => {
  const f = clamp((x - a) / (b - a))
  return f * f * (3 - 2 * f)
}

/** Circular profiles share the last edge so the normal remains smooth at the seam. */
export function surface(
  rows: number, columns: number,
  sample: (u: number, v: number) => [Point, T.Color],
  reverse = false, loop = true,
) {
  const g = new T.BufferGeometry()
  const vertices: number[] = [], colors: number[] = [], indices: number[] = []
  const stride = loop ? columns : columns + 1
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j < stride; j++) {
      const [p, c] = sample(i / rows, j / columns)
      vertices.push(...p)
      colors.push(c.r, c.g, c.b)
      if (i === rows || j === columns) continue
      const a = i * stride + j, b = i * stride + ((j + 1) % stride)
      if (reverse) indices.push(a, b, a + stride, b, b + stride, a + stride)
      else indices.push(a, a + stride, b, b, a + stride, b + stride)
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

/** Bake all rigid details into one vertex-colored mesh per joint. */
export class Part {
  readonly pieces: T.BufferGeometry[] = []

  add(g: T.BufferGeometry, color?: number) {
    if (color !== undefined) {
      const tint = new T.Color(color)
      const a = new T.BufferAttribute(new Float32Array(g.getAttribute('position').count * 3), 3)
      for (let i = 0; i < a.count; i++) a.setXYZ(i, tint.r, tint.g, tint.b)
      g.setAttribute('color', a)
    }
    g.deleteAttribute('uv')
    this.pieces.push(g)
  }

  oval(center: Point, radii: Point, tint: number, tilt?: Point, n = 12) {
    const g = new T.SphereGeometry(1, n, Math.max(5, Math.floor(n * .65)))
    g.scale(...radii)
    if (tilt) g.rotateX(tilt[0]).rotateY(tilt[1]).rotateZ(tilt[2])
    this.add(g.translate(...center), tint)
  }

  tube(points: Point[], r: number, tint: number, n = 5, steps = points.length * 3) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    this.add(new T.TubeGeometry(curve, steps, r, n), tint)
  }

  rod(start: Point, end: Point, r0: number, r1: number, tint: number, n = 10) {
    const p = new T.Vector3(...start), q = new T.Vector3(...end)
    const g = new T.CylinderGeometry(r1, r0, p.distanceTo(q), n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize()))
    p.lerp(q, .5)
    this.add(g.translate(p.x, p.y, p.z), tint)
  }

  geometry() {
    return mergeGeometries(this.pieces)
  }

  mesh(material: T.Material) {
    const mesh = new T.Mesh(this.geometry(), material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    return mesh
  }
}
