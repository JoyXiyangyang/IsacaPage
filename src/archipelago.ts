import * as T from 'three'
import { Batch, v } from './landmarks/batch'
import { pigment } from './surfaces'
import { randomStream } from './terrain'
const { sin, cos, PI } = Math

// Eroded ledges have a recessed joint under the lip. All instances share six cuts.
function ledge(seed: number, distant = false) {
  const pts: number[] = [],
    faces: number[] = []
  const n = distant ? 12 : 22
  const beds = [
    [0.96, 0.012],
    [0.96, 0.71],
    [0.88, 0.94],
    [0.72, 1],
    [0.16, 0.95],
    [0.09, 0.87],
    [-0.04, 0.87],
    [-0.09, 0.97],
    [-0.58, 0.91],
    [-0.92, 0.76],
    [-1, 0.01],
  ]
  // Distant columns and the deep, mist-covered foot of the coast keep
  // their lip but don't need the full succession of recessed seams.
  const rings = distant ? [beds[0], beds[2], beds[3], beds[4], beds[8], beds[9], beds[10]] : beds
  for (const [k, [y, r]] of rings.entries())
    for (let i = 0; i < n; i++) {
      const a = (2 * PI * i) / n
      const jitter =
        1 + 0.096 * sin(a * 5 + seed) + 0.047 * sin(a * 9 + seed * 0.4) + 0.039 * cos(3 * a + y * 2)
      const f = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), 0.63)
      const x = f(cos(a)) * r * jitter,
        z = f(sin(a)) * r * jitter
      pts.push(x + 0.12 * y, y + 0.076 * x + 0.049 * z + 0.045 * sin(a * 4 + seed) * r, z)
      if (k) {
        const p = k * n + i,
          q = k * n + ((i + 1) % n)
        faces.push(p - n, q - n, p, q - n, q, p)
      }
    }
  const g = new T.BufferGeometry()
  g.setIndex(faces)
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  g.computeVertexNormals()
  return g
}
const stones = Array.from({ length: 6 }, (_, i) => ledge(i * 2.38))
const distantStones = Array.from({ length: 6 }, (_, i) => ledge(i * 2.38, true))
export function outcrop(b: Batch, c: number, center: T.Vector3, x: number, y: number, z: number, turn = 0) {
  const idx = Math.floor(Math.abs(17 * center.x + 9 * center.y + center.z) * 7) % stones.length
  b.shape(
    (center.y <= -8 || !b.fine ? distantStones : stones)[idx],
    c,
    center,
    new T.Quaternion().setFromAxisAngle(v(0, 1, 0), turn),
    v(x, y, z),
    0.39,
  )
}

export function archipelago(scene: T.Scene) {
  const b = new Batch(),
    r = randomStream(9926)
  b.fine = false
  const sectors: T.Mesh[] = []
  // Entirely beyond the playable shore. A winding aqueduct provides a human scale.
  for (const [cx, cy, cz, w, arches] of [
    [-41, 3, -94, 14, 3],
    [18, -1, -101, 10, 2],
    [81, 7, -83, 13, 0],
    [-99, 1, -9, 14, 1],
    [108, 3, 16, 15, 0],
    [-42, -3, 100, 16, 2],
    [28, 1, 108, 9, 0],
  ]) {
    b.local(v(cx, cy, cz), Math.atan2(-cx, -cz), () => {
      outcrop(b, 0x57728a, v(0, -13, 0), w, 13, w * 0.65)
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6
        const x = cos(a) * w * 0.87,
          z = sin(a) * w * 0.56,
          top = r() * 3.8 - 2.1
        outcrop(b, b.pick([0x637e8f, 0x839399, 0x7d8c85]), v(x, top - 11, z), w * 0.235, 11, w * 0.18, a)
        outcrop(b, 0x97a84a, v(x, top + 0.09, z), w * 0.234, 0.58, w * 0.18, a)
        for (let k = 0; k < 4; k++) {
          const h = 0.38 + r() ** 3 * 2.28
          b.oval(
            b.pick([0x38675a, 0x5e8840, 0x7e9929]),
            v(x + 1.8 * r() - 1, top + 0.41 + h * 0.5, z + r() - 0.5),
            0.37,
            h,
            0.43,
          )
        }
      }
      outcrop(b, 0xb2b854, v(0, 0.48, 0), w * 0.94, 0.95, w * 0.57)
      for (let i = 0; i < (arches ? 11 : 3); i++) {
        const x = (r() - 0.5) * w * 1.24,
          z = (r() - 0.5) * w * 0.45,
          h = i ? 1 + r() * 1.68 : 3.15 + arches * 0.97 + 0.85 * cos(cx)
        const eaves = 1.32 + h
        if (!i && !(arches % 2)) {
          // Round watchtowers with an open lantern above the parapet.
          b.post(0xf7d4a1, x, 0.8, z, h + 0.52, 1.12, 9, 0.82)
          b.post(0x945b3f, x, eaves, z, 0.32, 1.14)
          b.post(0x315474, x, eaves + 0.32, z, 1.07, 0.77)
          b.post(0x38827e, x, eaves + 1.39, z, 1.24, 1.16, 9, 0.12)
          b.post(0xe5af44, x, eaves + 2.63, z, 0.81, 0.1)
          continue
        }
        const roof = (i + arches) % 4 === 0 ? 0x456974 : 0xb55b37
        const width = i ? 1.5 + 0.32 * sin(i * 3.71 + cx) : 1.82
        b.box(0xf7d4a1, x, 0.8 + (h + 0.52) * 0.5, z, width, h + 0.52, 1.67)
        b.post(roof, x, eaves, z, i ? 0.82 : 2.24, 0.4 + width * 0.55, 6, 0.045)
        b.box(0x956444, x, eaves - 0.05, z, width + 0.18, 0.18, 1.83)
        if (!i) b.post(0xe5af44, x, eaves + 2.23, z, 0.69, 0.075)
        b.box(0x315474, x, eaves - (i ? 0.58 : 0.86), z + 0.841, i ? 0.38 : 0.74, i ? 0.63 : 1.24, 0.05)
      }
      let x = w - 1
      for (let i = 0; i < arches; i++) {
        const span = 5.22 + 0.86 * sin(cx + 2 * i)
        const half = span * 0.5
        b.box(0xbba995, x + half, -0.32, 0, span, 0.73, 1.38)
        b.box(0x917e69, x + span, -8, 0, 1.4, 15, 1.48)
        for (let k = 0; k < 11; k++) {
          const at = (j: number, d: number) =>
            v(
              x + half + (half + d) * cos((j * PI) / 11),
              -half - 0.89 + (half + d) * sin((j * PI) / 11),
              0.73,
            )
          b.face(0xdec59f, at(k, -0.6), at(k + 1, -0.6), at(k + 1, 0.29), at(k, 0.29))
        }
        x += span
      }
      if (arches) {
        b.box(0xab9382, x + 1.08, -0.31, 0, 2.15, 0.7, 1.36)
        b.box(0xdebd91, x + 2.49, -0.16, -0.18, 0.67, 0.39, 0.99)
      }
      for (const x of [-w * 0.29, -w * 0.29 + 0.53]) {
        b.beam(0xb7efff, v(x, 0.18, w * 0.77), v(x + 0.48, -17, w * 0.93), 0.29, 0.17)
      }
    })
    sectors.push(b.mesh('云隙 · 断桥与远岛'))
  }
  const stone = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  stone.onBeforeCompile = (shader) => {
    shader.uniforms.basalt = { value: pigment('basalt') }
    shader.uniforms.banks = { value: pigment('clouds') }
    shader.vertexShader =
      'varying vec3 isle;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nisle=position;')
    shader.fragmentShader =
      'varying vec3 isle;uniform sampler2D basalt,banks;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
       #include <color_fragment>
       vec2 cliff=vec2(isle.x+.65*isle.z,isle.y);
       vec3 grit=texture2D(basalt,cliff*vec2(.13,.067)).rgb;
       diffuseColor.rgb*=.33+2.28*grit;
       diffuseColor.rgb+=.23*grit*vec3(1.,.94,.45)*smoothstep(-1.,2.,isle.y);
     `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
       vec3 mist=texture2D(banks,.009*cliff).rgb;
       float vapor=1.-smoothstep(-19.,-2.,isle.y-6.*(mist.r-.4));
       float depth=smoothstep(55.,127.,distance(isle,cameraPosition));
       float band=smoothstep(-6.,4.5,isle.y+3.*mist.r);
       vec3 highland=outgoingLight*mix(vec3(.55,.79,1.09),vec3(1.16,1.09,.95),band);
       vec3 veil=mix(vec3(.22,.54,.82),mist,.38+.35*band);
       outgoingLight=mix(mix(highland,veil,depth*(.43-.30*band)),mist,vapor);
       #include <opaque_fragment>`,
        )
  }
  for (const island of sectors) {
    island.material = stone
    island.castShadow = island.receiveShadow = false
    island.renderOrder = 4
    scene.add(island)
  }
  const clock = { value: 0 },
    dim = { value: 0 }
  const centers: number[] = [],
    billow: number[] = [],
    index: number[] = []
  for (let i = 0; i < 32; i++) {
    const angle = i * 2.4,
      radius = 48 + r() * 29
    const x = radius * sin(angle),
      z = radius * cos(angle)
    const w = 11 + r() * 13,
      y = -9 - r() * 7,
      h = w * 0.71
    const base = centers.length / 3
    for (const [u, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      centers.push(x, y, z)
      billow.push(u * w, j * h, u, j)
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position', new T.Float32BufferAttribute(centers, 3))
  geo.setAttribute('billow', new T.Float32BufferAttribute(billow, 4))
  const banks = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { paint: { value: pigment('clouds') }, clock, dim },
      transparent: true,
      depthWrite: false,
      vertexShader: `
      uniform float clock;
      attribute vec4 billow;
      varying vec4 brush;
      void main(){
        vec3 center=position;
        center.x+=sin(.061*clock+position.z)*5.;
        center.y+=sin(.13*clock+position.x)*.62;
        vec4 eye=viewMatrix*vec4(center,1.);
        eye.xy+=billow.xy;
        brush=vec4(billow.zw,billow.xy*.0103+position.xz*.047+vec2(.0009*clock,0.));
        gl_Position=projectionMatrix*eye;
      }`,
      fragmentShader: `
      uniform sampler2D paint;
      uniform float dim;
      varying vec4 brush;
      void main(){
        vec3 ink=texture2D(paint,brush.zw).rgb;
        float d=dot(brush.xy,brush.xy)+.46*(.48-ink.r);
        float veil=(1.-smoothstep(.13,.93,d))*.9;
        vec3 color=mix(ink,vec3(.59,.83,1.),.16)*mix(vec3(1.),vec3(.39,.59,.81),dim);
        gl_FragColor=vec4(color,veil);
        #include <colorspace_fragment>
      }`,
    }),
  )
  banks.name = '山脚流云'
  scene.add(banks)
  return (t: number, shade: number) => {
    clock.value = t
    dim.value = shade
  }
}
