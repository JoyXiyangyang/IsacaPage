import * as T from 'three'
import { pigment } from './surfaces'
import { randomStream, natural, inside, pathDist, blocks } from './terrain'
import { v, Batch, timber, bark } from './landmarks/batch'
const { sin, cos, PI } = Math

export type SeaWind = { value: number; contact: T.IUniform<T.Vector4>; gust: T.IUniform<T.Vector2> }
export function bend(shader: T.WebGLProgramParametersWithUniforms, wind: SeaWind, instanced: boolean) {
  shader.uniforms.contact = wind.contact
  shader.uniforms.gust = wind.gust
  shader.vertexShader =
    'uniform vec4 contact;uniform vec2 gust;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
    vec3 field=position;
    float strength=1.;
    #ifdef USE_INSTANCING
      field=instanceMatrix[3].xyz;
      strength=uv.y*uv.y;
    #else
      strength=blade;
    #endif
    vec2 delta=field.xz-contact.xz;
    float push=(1.-smoothstep(.15,1.04,dot(delta,delta)+.48*abs(field.y-contact.y)))*contact.w;
    float wake=(1.-smoothstep(1.,15.,abs(field.x-gust.x-.35*field.z)))*gust.y;
    vec2 tilt=delta*.47*push+vec2(.098,.04)*wake;
    vec3 bend=vec3(tilt.x,-push*.123-wake*.016,tilt.y)*strength;
    #ifdef USE_INSTANCING
      transformed+=transpose(mat3(instanceMatrix))*bend/max(.1,dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz));
    #else
      transformed+=bend;
    #endif
    #include <project_vertex>
  `,
    )
  if (!instanced) shader.vertexShader = 'attribute float blade;\n' + shader.vertexShader
}

// Each spray bends across its width. Leaves grow from three-dimensional branches;
// neither the grove nor the meadow rotates to face the camera.
function sprays(scene: T.Scene, kind: 'blooms' | 'leaves', wind: SeaWind) {
  const matrices: T.Matrix4[] = [],
    colors: T.Color[] = []
  const sprig = new T.PlaneGeometry(1, 1, 2, 3).translate(0, 0.5, 0)
  const pos = sprig.getAttribute('position')
  const flower = kind === 'blooms'
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    pos.setZ(i, (flower ? 0.34 : 0.77) * x * x + 0.11 * y * y)
    sprig.getAttribute('normal').setXYZ(i, -x * 0.72, 0.95, 0.25)
  }
  const atlas = pigment(kind)
  atlas.wrapS = atlas.wrapT = T.ClampToEdgeWrapping
  atlas.anisotropy = 2
  const mat = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    map: atlas,
    alphaTest: 0.39,
    alphaToCoverage: true,
    shadowSide: T.DoubleSide,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.wind = wind
    s.vertexShader =
      'uniform float wind;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 home=instanceMatrix[3].xyz;
      float phase=wind*1.79+home.z*.93+home.x*.75;
      transformed.x+=uv.y*uv.y*(.045*sin(phase)+.012*cos(phase*2.47));
    `,
      )
    bend(s, wind, true)
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <normal_fragment_begin>',
        `
      #include <normal_fragment_begin>
      normal=normalize(mix(mat3(viewMatrix)*vec3(0.,1.,0.),normal,.21));
    `,
      )
      .replace(
        '#include <alphatest_fragment>',
        `
      #include <alphatest_fragment>
      if(length(vViewPosition)<.84) discard;
      diffuseColor.rgb *= mix(vec3(.33,.49,.54),vec3(1.23,1.075,.83),smoothstep(.04,.95,vMapUv.y));
    `,
      )
  }
  const o = new T.Object3D()
  function add(p: T.Vector3, w: number, h: number, yaw: number, tilt: number, roll: number, col: T.Color) {
    o.position.copy(p)
    o.rotation.set(tilt, yaw, roll, 'YXZ')
    o.scale.set(w, h, w)
    o.updateMatrix()
    matrices.push(o.matrix.clone())
    colors.push(col)
  }
  function finish() {
    const m = new T.InstancedMesh(sprig, mat, matrices.length)
    for (let i = 0; i < matrices.length; i++) {
      m.setMatrixAt(i, matrices[i])
      m.setColorAt(i, colors[i])
    }
    m.name = flower ? '野雏菊与羽扇豆' : '海风林 · 叶簇'
    // Fill depth with solid roofs and cliffs before sampling alpha-tested leaves.
    m.renderOrder = 5
    m.receiveShadow = true
    m.castShadow = !flower
    scene.add(m)
  }
  return { add, finish }
}

export function grow(scene: T.Scene, wind: SeaWind) {
  const r = randomStream(856)
  const meadow = sprays(scene, 'blooms', wind)
  const grove = sprays(scene, 'leaves', wind)
  const wood = new Batch()
  const shades = [0xf4f5ba, 0xfffacd, 0xffdfb3, 0xedffea, 0xd6f5ff].map((c) => new T.Color(c))
  function flowerbed(x: number, z: number, scale: number) {
    const { edge, height } = natural(x, z)
    if (edge > -0.14 || (x > 26 && z < 0) || (z < -6 && x > -5) || blocks.some((b) => inside(x, z, b, 0.04)))
      return
    const path = pathDist(x, z)
    const patch = sin(0.64 * x + 0.4 * z) + cos(z * 1.56 - x * 0.31) + height * 0.15
    const damp = sin(0.45 * x + 0.29 * z) - 0.35 * height
    scale *= (0.83 + 0.14 * patch) * (0.62 + 0.38 * Math.min(1, Math.max(0, path * 2 + 0.32)))
    scale *= 0.94 + 0.15 * sin(x * 2.17 - z * 0.62)
    // Open up gaps between patches without changing the random stream for trees.
    const bank = z > 7 && z < 23 && x > -18 && x < 8
    const pocket = sin(x * 2.43 + z * 0.93) + 0.67 * cos(2.2 * z - x * 0.92)
    if (bank) scale *= 0.88 + 0.34 * pocket
    const width = scale * (0.74 + r() * 0.53)
    const h = scale * (0.53 + r() * 0.42)
    const p = v(x, height - 0.065, z)
    const angle = r() * PI
    const region = damp > 0.45 ? 4 : patch > 0.64 ? 1 : patch < -0.5 ? 3 : 2
    const color = shades[region]
      .clone()
      .lerp(shades[Math.floor(r() * shades.length)], 0.28)
      .multiplyScalar(1.57)
    const tilt = r() * 0.43 - 0.2,
      roll = r() * 0.35 - 0.175,
      second = h * (0.58 + r() * 0.39),
      twist = r() * 0.36 - 0.18
    if (bank && pocket < -0.82) return
    if (bank) color.multiplyScalar(1.15 + 0.17 * pocket)
    meadow.add(p, width, h, angle, tilt, roll, color)
    meadow.add(p, width * 0.85, second, angle + PI * 0.5, 0.27, twist, color)
  }
  for (let i = 0; i < 4900; i++) {
    const x = r() * 48 - 32,
      z = r() * 42 - 16
    const d = pathDist(x, z)
    if (d < 0.05 || (d > 1.55 && r() < 0.82)) continue
    const drift = sin(0.86 * x + z * 0.51) * cos(z * 1.36 - x * 0.31)
    if (drift > -0.36) flowerbed(x, z, (0.4 + r() * 0.66) * (0.96 + drift * 0.42))
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 89; i++) {
      const z = r() * 11 + 10
      const x = sign * ((z > 13.8 ? 2.04 : 1.61) + r() * 1.35)
      if (pathDist(x, z) < -0.18) continue
      flowerbed(x, z, 0.61 + r() * 0.91)
    }
  }
  for (const [x, z, h] of [
    [-13, 15, 4],
    [-7, 7.3, 2.7],
    [-12, -8, 4.8],
    [-22, 15, 6],
    [7, 14, 1.48],
    [9.3, 9, 1.25],
    [-15, 13, 4.8],
    [-21, -8, 4],
    [-27, -16, 5.4],
    [27, 5, 3],
    [-12.5, -0.5, 2.7],
    [4, -3, 1.5],
    [-8, 22, 4.8],
    [7.35, 20.4, 2.13],
    [-20, -14, 5],
    [-9.2, 17.7, 3.3],
    [-11.5, 12.7, 3.2],
  ]) {
    const y = natural(x, z).height
    const cypress = h > 3
    wood.post(bark, x, y - 0.12, z, h * 0.8, h * 0.038, 13, h * 0.014)
    for (let i = 0; i < 14; i++) {
      const a = i * 2.39996
      const reach = (cypress ? 0.141 : 0.24) * (1 - i / 18) * h * (1 + 0.24 * cos(2.8 * i + z))
      const tip = v(x + cos(a) * reach, y + (0.34 + i / 24) * h, z + sin(a) * reach)
      wood.rod(timber, v(x, y + h * (0.12 + i / 28), z), tip, 0.046, 8, 0.008)
      for (let k = 0; k < 4; k++) {
        const radius = h * (cypress ? 0.28 : 0.41) * (1 - i / 23) * (0.86 + r() * 0.42)
        const p = tip.clone().add(v(-0.23 * radius * cos(a), -0.16 * radius, -0.23 * radius * sin(a)))
        const tilt = r() * 0.82 - 0.32,
          roll = r() * 0.96 - 0.48
        if (k === 3) continue
        grove.add(
          p,
          radius * 1.46,
          radius * 1.17,
          a + PI * 0.667 * k,
          tilt,
          roll,
          new T.Color(cypress ? 0xabe2aa : 0xe3fa8f).multiplyScalar(0.72 + (0.76 * i) / 14),
        )
      }
    }
  }
  for (let i = 0; i < 1450; i++) {
    const x = r() * 42 - 30,
      z = r() * 42 - 16
    const ground = natural(x, z)
    if (
      ground.edge > -0.15 ||
      pathDist(x, z) < 0.47 ||
      (z < -6 && x > -5) ||
      blocks.some((b) => inside(x, z, b))
    )
      continue
    const size = (0.36 + r() ** 2 * 0.91) * (0.89 + 0.26 * sin(x * 0.86 + z * 0.89))
    if (sin(0.77 * x + z) + cos(0.34 * z - 0.8 * x) < -1.11) continue
    const p = v(x, ground.height - 0.137, z)
    for (let k = 0; k < 3; k++)
      grove.add(
        p,
        size,
        size * 0.66,
        k * PI * 0.66 + r() * 0.35,
        0.35 + r() * 0.6,
        0,
        new T.Color(sin(x + 0.33 * z) > 0.35 ? 0xf5dd83 : 0x9adaaf),
      )
  }
  meadow.finish()
  grove.finish()
  scene.add(wood.mesh('海风林 · 枝干'))
}
