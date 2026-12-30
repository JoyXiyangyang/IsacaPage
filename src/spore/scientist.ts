import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ground, type Bay } from './bay'
import { smooth, clamp, mix } from '../terrain'
import { place, solid, pipe, cos, sin, PI, tau, sheet, V, color, type P } from './forms'

const textile = (tint: number, roughness = 0.76, metalness = 0) =>
  new T.MeshStandardMaterial({ color: tint, roughness, metalness, side: T.DoubleSide })
function twill() {
  const a = new Uint8Array(128 * 128)
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++)
      a[y * 128 + x] = 126 + 49 * sin(x * PI * 0.5) + 46 * sin(y * PI * 0.5) + 30 * cos((y + x) * PI * 0.25)
  const t = new T.DataTexture(a, 128, 128, T.RedFormat)
  t.generateMipmaps = true
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(4, 4)
  t.needsUpdate = true
  return t
}

export function scientist(scene: T.Scene, reflection: T.CubeTexture) {
  const root = place(scene, new T.Group()),
    hips = place(root, new T.Group()),
    torso = place(hips, new T.Group())
  const porcelain = new T.MeshPhysicalMaterial({
    color: 0xeee4cc,
    roughness: 0.33,
    clearcoat: 0.52,
    clearcoatRoughness: 0.25,
    side: T.DoubleSide,
  })
  const gold = textile(0xdca251, 0.29, 0.54),
    rubber = textile(0x1a1a28),
    trim = textile(0x424251, 0.41, 0.38),
    canvas = textile(0x756045)
  const suit = textile(0x363340),
    lamp = new T.MeshBasicMaterial({ color: color(0x79f8ff).multiplyScalar(2.8) })
  const fabric = textile(0xffab14),
    weave = twill()
  fabric.bumpMap = weave
  fabric.bumpScale = 0.17
  fabric.emissive.setHex(0x6e2e04)
  suit.bumpMap = weave
  suit.bumpScale = 0.084
  porcelain.envMap = reflection
  porcelain.envMapIntensity = 0.54
  porcelain.clearcoat = 0.84
  porcelain.bumpMap = weave
  porcelain.bumpScale = 0.011
  const glass = new T.MeshPhysicalMaterial({
    color: 0x79a5e3,
    roughness: 0.105,
    metalness: 0.92,
    clearcoat: 1,
    envMap: reflection,
    envMapIntensity: 1.21,
    iridescence: 0.32,
  })
  const group = (p: T.Object3D, x = 0, y = 0, z = 0) => place(p, new T.Group(), x, y, z)
  const oval = (
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => {
    const g = solid(p, new T.SphereGeometry(1, 60, 38), m, x, y, z)
    g.scale.set(w, h, d)
    return g
  }
  const box = (
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.012,
  ) => solid(p, new RoundedBoxGeometry(w, h, d, 4, r), m, x, y, z)
  const seam = (p: T.Object3D, m: T.Material, points: P[], r: number) => solid(p, pipe(points, r, 8), m)
  const band = (p: T.Object3D, m: T.Material, y: number, h: number, r: number, b = r) =>
    solid(p, new T.CylinderGeometry(r, b, h, 40), m, 0, y, 0)
  // Sculpted elliptical cross sections. Rows are height, half-width, half-depth and optional depth offset.
  function profile(p: T.Object3D, m: T.Material, rows: number[][]) {
    const path = new T.CatmullRomCurve3(rows.map(([y, x, z]) => V(x, y, z)))
    const g = sheet(
      28,
      44,
      (u, v) => {
        const q = path.getPoint(u),
          b = Math.min(rows.length - 2, Math.floor(u * (rows.length - 1)))
        const z = mix(rows[b][3] || 0, rows[b + 1][3] || 0, u * (rows.length - 1) - b)
        return [q.x * cos(tau * v), q.y, q.z * sin(tau * v) + z]
      },
      true,
    )
    return solid(p, g, m)
  }
  profile(hips, suit, [
    [-0.116, 0.062, 0.04],
    [-0.072, 0.154, 0.099],
    [0.04, 0.178, 0.108],
    [0.17, 0.12, 0.086],
  ])
  profile(torso, porcelain, [
    [0.08, 0.139, 0.1],
    [0.15, 0.148, 0.106],
    [0.28, 0.16, 0.119],
    [0.39, 0.198, 0.137],
    [0.47, 0.17, 0.101],
    [0.5, 0.08, 0.072],
  ])
  for (let i = 0; i < 3; i++) {
    const b = band(torso, i === 1 ? canvas : rubber, 0.074 + i * 0.02, 0.021, 0.173)
    b.scale.z = 0.72
  }
  box(torso, gold, 0, 0.091, -0.126, 0.082, 0.048, 0.017)
  const neck = group(torso, 0, 0.51)
  band(neck, trim, 0.02, 0.078, 0.108)
  band(neck, gold, 0.05, 0.012, 0.111)
  // Curved glass sits under the white brow and two concentric seals.
  const head = group(neck, 0, 0.17, 0)
  oval(head, rubber, 0, 0, 0, 0.144, 0.158, 0.146)
  oval(head, glass, 0, 0.008, -0.041, 0.154, 0.148, 0.143)
  oval(head, porcelain, 0, 0.024, 0.028, 0.157, 0.16, 0.148)
  const visor = (mat: T.Material, offset: number, r: number) => {
    const curve: P[] = []
    for (let j = 0; j <= 40; j++) {
      const a = (j / 40) * tau
      curve.push([0.154 * cos(a), 0.014 + 0.147 * sin(a), -0.042 - 0.022 * sin(a) + offset])
    }
    seam(head, mat, curve, r)
  }
  visor(gold, 0.004, 0.008)
  visor(rubber, -0.005, 0.005)
  box(head, trim, 0, -0.024, 0.166, 0.114, 0.037, 0.014)
  box(head, lamp, 0, -0.023, 0.175, 0.076, 0.004, 0.006)
  for (const side of [-1, 1]) {
    const arc: P[] = []
    for (let j = 0; j < 32; j++) {
      const w = (j / 31) * PI
      arc.push([side * (0.116 + 0.019 * sin(w)), 0.024 + 0.095 * cos(w), 0.028 + 0.096 * sin(w)])
    }
    seam(head, gold, arc, 0.003)
    for (let j = 0; j < 4; j++)
      box(head, trim, 0.093 * side, -0.035 + j * 0.013, 0.139, 0.019, 0.004, 0.01, 0.002)
  }
  const hood = group(torso, 0, 0.48)
  for (let i = 0; i < 5; i++) {
    const rim = solid(
      hood,
      new T.TorusGeometry(0.136 + i * 0.012, 0.03, 12, 64),
      i === 4 ? gold : fabric,
      0,
      0.04 - i * 0.019,
      0.024,
    )
    rim.scale.set(1, 0.91, 1)
    rim.rotation.set(PI / 2 + 0.12 * i, 0, 0.07 * cos(i))
    if (i === 4) rim.scale.set(0.99, 0.84, 0.36)
  }
  // Reinforced chest harness. Recessed fittings terminate both shoulder straps.
  box(torso, trim, 0, 0.304, -0.119, 0.268, 0.071, 0.034)
  box(torso, porcelain, 0, 0.303, -0.138, 0.124, 0.056, 0.011)
  box(torso, rubber, 0, 0.304, -0.145, 0.091, 0.031, 0.008)
  box(torso, lamp, -0.016, 0.304, -0.151, 0.044, 0.006, 0.003)
  for (const side of [-1, 1]) {
    box(torso, gold, 0.117 * side, 0.304, -0.124, 0.052, 0.052, 0.036)
    box(torso, canvas, 0.117 * side, 0.304, -0.141, 0.031, 0.039, 0.012)
    box(torso, trim, 0.137 * side, 0.205, -0.063, 0.037, 0.105, 0.039).rotation.z = side * 0.23
    const socket = group(torso, 0.123 * side, 0.482, 0.131)
    socket.rotation.x = -0.61
    band(socket, gold, 0, 0.041, 0.023)
    band(socket, trim, -0.024, 0.017, 0.021)
  }
  // Field recorder and pressure plumbing.
  const bag = group(torso, 0, 0.236, 0.161)
  box(bag, rubber, 0, 0, 0, 0.334, 0.36, 0.152, 0.047)
  box(bag, porcelain, 0.002, 0.001, 0.028, 0.295, 0.343, 0.141, 0.037)
  box(bag, canvas, -0.012, 0.008, 0.097, 0.215, 0.282, 0.022)
  box(bag, porcelain, -0.012, 0.033, 0.105, 0.204, 0.218, 0.024)
  box(bag, trim, -0.011, 0.069, 0.119, 0.115, 0.043, 0.01)
  for (let i = 0; i < 4; i++)
    box(bag, i < 3 ? lamp : gold, -0.05 + i * 0.025, 0.071, 0.126, 0.013, 0.012, 0.008)
  for (let i = 0; i < 4; i++) box(bag, rubber, -0.012, -0.027 - i * 0.01, 0.119, 0.117, 0.004, 0.008)
  for (const side of [-1, 1])
    for (const y of [-0.068, 0.128]) {
      oval(bag, trim, side * 0.086 - 0.011, y, 0.118, 0.006, 0.006, 0.004)
    }
  const bottle = group(bag, 0.173, 0, 0.066)
  const crystal = new T.MeshPhysicalMaterial({
    color: 0xc6faff,
    roughness: 0.07,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    metalness: 0.2,
    clearcoat: 1,
  })
  band(bottle, crystal, 0, 0.171, 0.035)
  const vial = textile(0x50dcfa, 0.13, 0.12)
  vial.emissive.setHex(0x1fa4bd)
  band(bottle, vial, -0.036, 0.091, 0.028)
  for (const side of [-1, 1]) {
    band(bottle, trim, 0.097 * side, 0.032, 0.038)
    band(bottle, gold, 0.076 * side, 0.008, 0.037)
    const port = group(head, 0.148 * side, -0.03)
    port.rotation.z = (-side * PI) / 2
    band(port, trim, 0.003, 0.02, 0.048)
    band(port, gold, 0.016, 0.009, 0.042)
    band(port, porcelain, 0.022, 0.006, 0.028)
    seam(
      torso,
      canvas,
      [
        [0.117 * side, 0.304, -0.121],
        [0.127 * side, 0.388, -0.112],
        [0.13 * side, 0.465, -0.086],
        [0.13 * side, 0.492, 0],
        [0.13 * side, 0.446, 0.127],
        [0.125 * side, 0.26, 0.24],
      ],
      0.017,
    )
    box(bag, gold, 0.111 * side, -0.026, 0.102, 0.017, 0.232, 0.022)
    const line: P[] = [
      [0.126 * side, 0.138, 0.063],
      [0.186 * side, 0.152, 0.025],
      [0.184 * side, 0.217, 0.04],
      [0.112 * side, 0.245, -0.042],
    ]
    seam(bag, trim, line, 0.012)
  }
  const mantle = group(torso, -0.091, 0.494, 0.097)
  const cloth = sheet(
    34,
    22,
    () => [0, 0, 0],
    false,
    (_, v) => color(v < 0.05 || v > 0.95 ? 0xffe098 : 0xffbd28),
  )
  const cloak = fabric.clone()
  cloak.color.set(0xffecb9)
  cloak.vertexColors = true
  cloak.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 weaveUV;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 weaveUV=uv;`,
      )
    shader.fragmentShader =
      'varying vec2 weaveUV;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 vec2 st=weaveUV;
 float hem=min(min(st.y,1.-st.y),1.-st.x);
 float lace=(1.-smoothstep(.08,.085,hem))*smoothstep(.052,.055,hem)*step(.48,fract((st.x*45.+st.y*18.)*4.));
 float weave=sin(st.y*491.)*.062+sin(st.x*925.)*.053;
 diffuseColor.rgb*=.84+weave;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.71,.28),.71*lace+.7*step(hem,.017));
 `,
      )
  }
  solid(mantle, cloth, cloak).frustumCulled = false
  const limbs = [-1, 1].map((side) => {
    const thigh = group(hips, 0.094 * side, 0)
    oval(thigh, suit, 0, -0.197, 0, 0.088, 0.244, 0.1)
    profile(thigh, porcelain, [
      [-0.324, 0.063, 0.069],
      [-0.29, 0.078, 0.086],
      [-0.207, 0.09, 0.106],
      [-0.135, 0.091, 0.109],
      [-0.107, 0.074, 0.102],
    ])
    band(thigh, trim, -0.128, 0.019, 0.094).scale.z = 1.17
    box(thigh, canvas, side * 0.083, -0.194, 0.013, 0.045, 0.115, 0.136)
    box(thigh, gold, side * 0.106, -0.173, 0.013, 0.008, 0.014, 0.111)
    const calf = group(thigh, 0, -0.412)
    oval(calf, rubber, 0, 0, 0, 0.069, 0.086, 0.073)
    oval(calf, porcelain, 0, -0.004, -0.061, 0.069, 0.075, 0.043)
    oval(calf, suit, 0, -0.209, 0, 0.064, 0.226, 0.068)
    profile(calf, porcelain, [
      [-0.319, 0.051, 0.052],
      [-0.237, 0.065, 0.066],
      [-0.136, 0.074, 0.083],
      [-0.058, 0.068, 0.069],
    ])
    band(calf, gold, -0.068, 0.012, 0.072).scale.z = 1.12
    for (let j = 0; j < 4; j++) band(calf, trim, -0.318 - j * 0.016, 0.009, 0.061)
    const foot = group(calf, 0, -0.409)
    box(foot, rubber, 0, -0.087, -0.036, 0.145, 0.048, 0.277, 0.02)
    box(foot, porcelain, 0, -0.04, -0.061, 0.14, 0.082, 0.236, 0.034)
    box(foot, trim, 0, -0.012, 0.03, 0.143, 0.14, 0.142, 0.029)
    box(foot, gold, 0, -0.02, 0.101, 0.094, 0.011, 0.006)
    const arm = group(torso, side * 0.206, 0.426, 0)
    oval(arm, suit, 0, -0.122, 0, 0.069, 0.19, 0.074)
    oval(arm, porcelain, 0, -0.017, 0, 0.09, 0.102, 0.104)
    const patch = group(arm, side * 0.089, -0.018, 0)
    patch.rotation.z = (-side * PI) / 2
    band(patch, gold, -0.004, 0.009, 0.044)
    band(patch, trim, 0.001, 0.006, 0.039)
    band(patch, porcelain, 0.005, 0.003, 0.024)
    band(patch, gold, 0.008, 0.003, 0.016)
    band(arm, gold, -0.081, 0.014, 0.078).scale.z = 1.13
    band(arm, trim, -0.16, 0.049, 0.073)
    box(arm, lamp, 0.073 * side, -0.159, 0, 0.01, 0.012, 0.076)
    const elbow = group(arm, 0, -0.29)
    oval(elbow, rubber, 0, -0.004, 0, 0.061, 0.076, 0.064)
    profile(elbow, porcelain, [
      [-0.242, 0.045, 0.046],
      [-0.173, 0.056, 0.059],
      [-0.06, 0.066, 0.066],
      [-0.031, 0.06, 0.061],
    ])
    for (let i = 0; i < 3; i++) band(elbow, i === 1 ? gold : trim, -0.233 - 0.016 * i, 0.016, 0.053)
    const hand = group(elbow, 0, -0.274)
    oval(hand, rubber, 0, -0.039, 0, 0.04, 0.068, 0.05)
    oval(hand, porcelain, 0.024 * side, -0.038, 0, 0.021, 0.048, 0.046)
    for (let i = 0; i < 4; i++)
      oval(hand, suit, 0, -0.098, -0.034 + i * 0.022, 0.016, 0.041 + 0.009 * sin(i), 0.012)
    oval(hand, suit, -0.015 * side, -0.048, -0.044, 0.016, 0.042, 0.018).rotation.x = 0.55
    return { thigh, calf, foot, arm, elbow, side }
  })
  const contact = place(
    scene,
    new T.Mesh(
      new T.PlaneGeometry(1.24, 1.24),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v;void main(){gl_FragColor=vec4(0.,.001,.009,.72*exp(-dot(v-.5,v-.5)*16.));}`,
      }),
    ),
  )
  contact.rotation.x = -PI / 2
  contact.renderOrder = 1
  return (s: Bay) => {
    const t = s.time,
      move = s.grounded ? Math.min(1, s.speed / 3) : 0,
      vault = s.vault ? sin(PI * s.vault.age) : 0,
      reach = smooth(0, 0.35, s.age) * smooth(1.22, 0.54, s.age)
    root.position.set(s.x, s.y, s.z)
    root.rotation.y = -s.facing
    contact.position.set(s.x, ground(s.x, s.z) + 0.037, s.z)
    contact.visible = s.grounded
    hips.position.y = 0.909 + 0.008 * cos(t * 2.1) + move * 0.045 * Math.abs(sin(s.stride)) - vault * 0.19
    torso.rotation.set(
      -move * 0.173 - vault * 0.76 - reach * 0.21,
      move * 0.164 * sin(s.stride),
      0.019 * cos(t * 2.1),
    )
    head.rotation.set(0.034 * sin(t * 1.18) - 0.12 * reach, 0.16 * sin(0.56 * t), 0.021 * sin(t))
    for (const { thigh, calf, foot, arm, elbow, side } of limbs) {
      const phase = s.stride + (side < 0 ? PI : 0),
        swing = sin(phase) * move
      const px = s.x + side * 0.094 * cos(s.facing),
        pz = s.z + side * 0.094 * sin(s.facing)
      const lift = move * Math.max(0, cos(phase)) * 0.19
      const delta = s.grounded ? clamp(ground(px, pz) - s.y, -0.075, 0.093) : 0
      const bend = 2 * Math.acos(clamp((hips.position.y - 0.111 - lift - delta) / 0.821, 0.2, 1))
      calf.rotation.x = -bend - vault * 0.47
      thigh.rotation.x =
        bend * 0.5 + swing * 0.64 + vault * (side > 0 ? 0.92 : 0.29) + (!s.grounded && side === 1 ? 0.37 : 0)
      foot.rotation.x = -calf.rotation.x - thigh.rotation.x + lift * 1.6
      arm.rotation.z = side * (0.143 + 0.025 * sin(t * 1.83) + vault * 0.37)
      arm.rotation.x = -0.135 - swing * 0.62 + (side === 1 ? reach * 1.14 : 0) + vault * 0.21
      elbow.rotation.x = 0.27 + move * 0.63 + vault * 0.34 + reach * 0.31
    }
    const pos = cloth.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      const u = Math.floor(i / 23) / 34,
        v = (i % 23) / 22 - 0.5
      const wave = sin(t * 2.52 - u * 5 + v * 2.4)
      pos.setXYZ(
        i,
        -u * (0.26 + 0.163 * move) + v * (0.162 + 0.26 * u) + 0.076 * u * wave,
        -u * (0.985 - 0.31 * move) + 0.091 * u * wave - 0.107 * v - 0.113 * u * u * cos(4 * v + t * 0.52),
        0.035 +
          0.223 * smooth(0, 0.079, u) +
          u * (0.15 + 0.46 * move) +
          0.039 * cos(v * 15 + u * 4 + 0.51 * sin(t * 2.3)) +
          0.079 * u * wave,
      )
    }
    pos.needsUpdate = true
    cloth.computeVertexNormals()
  }
}
