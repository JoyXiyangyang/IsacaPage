import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type P = [number, number, number]
export const V = (...p: P) => new T.Vector3(...p)
export const { sin, cos, PI, pow } = Math
export const tau = PI * 2
export const color = (hex: number) => new T.Color(hex)
export function place<M extends T.Object3D>(parent: T.Object3D, obj: M, x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
export function solid(parent: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
  const mesh = place(parent, new T.Mesh(g, m), x, y, z)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
export function pipe(points: P[], r: number, n = 6, steps = points.length * 3) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => V(...p))), steps, r, n)
}
export function sheet(
  rows: number,
  cols: number,
  sample: (u: number, v: number) => P,
  loop = false,
  paint?: (u: number, v: number) => T.Color,
) {
  const pos = [],
    uv = [],
    rgb = [],
    index = [],
    stride = cols + (loop ? 0 : 1)
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j < stride; j++) {
      const u = i / rows,
        v = j / cols
      pos.push(...sample(u, v))
      uv.push(u, v)
      if (paint) rgb.push(...paint(u, v).toArray())
      if (i === rows || j === cols) continue
      const a = i * stride + j,
        b = i * stride + ((j + 1) % stride)
      index.push(a, a + stride, b, b, a + stride, b + stride)
    }
  const g = new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  if (paint) g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.computeVertexNormals()
  return g
}
export function join(parts: T.BufferGeometry[]) {
  const merged = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  return merged
}
export function instances(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  material: T.Material,
  items: number[][],
  shadow = false,
) {
  const mesh = new T.InstancedMesh(geometry, material, items.length)
  const obj = new T.Object3D()
  items.forEach(([x, y, z, w, h, d, rot, c, pitch = 0, roll = 0], i) => {
    obj.position.set(x, y, z)
    obj.rotation.set(pitch, rot, roll, 'YXZ')
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    mesh.setMatrixAt(i, obj.matrix)
    if (c !== undefined) mesh.setColorAt(i, color(c))
  })
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
