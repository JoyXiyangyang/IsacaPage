import * as T from 'three'
import { randomStream, smooth, distance } from '../terrain'
import { trunks, shore, ground, bloom, trail, type Bay } from './bay'
import { V, cos, sin, tau, PI, color, sheet, place, instances, pipe, solid, join, type P } from './forms'

// Fluted bodies run continuously from roots to a pleated underside and rolled lip.
function bell(seed: number, detail: boolean) {
  const seg = detail ? 384 : 112
  const rad = (a: number) =>
    1 + 0.053 * sin(5 * a + seed) + 0.037 * sin(8 * a - 2 * seed) + 0.012 * sin(19 * a)
  const rim = (a: number) =>
    0.041 * sin(5 * a + seed) + 0.035 * cos(3 * a) + 0.017 * cos(8 * a) + 0.016 * cos(19 * a)
  const profile = (u: number, v: number): P => {
    const a = tau * v,
      q = Math.sin(32 * a + 0.9 * sin(a * 5 + u * 6))
    let y, r
    if (u < 0.54) {
      const f = u / 0.54
      r = 0.106 + 0.182 * (1 - f) ** 6 + 0.051 * f * f + 0.014 * q + 0.013 * sin(a * 7 + seed + u * 5)
      y = f * 0.59
    } else if (u < 0.84) {
      const f = (u - 0.54) / 0.3
      r = 0.157 + 0.843 * f ** 1.64 + 0.016 * q * (1 - f)
      y = 0.59 + 0.321 * (1 - (1 - f) ** 1.48) + rim(a) * f + 0.011 * q * f
    } else {
      const f = (u - 0.84) / 0.16
      r = Math.cos((f * PI) / 2)
      y = 0.911 + rim(a) * r + 0.011 * q * r + 0.119 * sin((f * PI) / 2)
    }
    return [r * rad(a) * cos(a) + y * y * 0.206 * cos(seed), y, r * rad(a) * sin(a) + 0.19 * y * sin(seed)]
  }
  const tint = (u: number, v: number) => {
    const a = tau * v
    const q = 0.5 + 0.5 * sin(32 * a + 0.9 * sin(a * 5 + u * 6)),
      fine = 0.5 + 0.5 * cos(96 * a + 2 * sin(a * 5 + u * 6))
    const gill = smooth(0.421, 0.668, u) * smooth(0.888, 0.836, u)
    const line = q ** 6 * 0.68 + fine ** 6 * 0.47
    const c = color(0x202940).lerp(color(0x667ade), 0.26 * q + 0.06 * fine)
    const patch = 0.5 + 0.5 * sin(7 * a - 5 * u + seed) * cos(17 * a + u)
    c.lerp(color(0xfce4c6), gill * (0.43 + 0.095 * patch)).multiplyScalar(0.43 + gill * (line + 0.08))
    c.lerp(color(0x20355e), smooth(0.716, 0.865, u) * 0.67).multiplyScalar(0.89 + patch * 0.31)

    if (u > 0.84) c.lerp(color(0x485aa6), smooth(0.84, 0.9, u)).multiplyScalar(0.68 + q * 0.43)
    return c.add(color(0xabddff).multiplyScalar(1.54 * smooth(0.009, 0.0, Math.abs(u - 0.85))))
  }
  return sheet(detail ? 75 : 32, seg, profile, true, tint)
}

function groves(scene: T.Scene) {
  const rand = randomStream(9811)
  const coral = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  // Use local coordinates so fine ribs and spore pockets stay anchored during camera motion.
  coral.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 tissue;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 tissue=position;`,
      )
    s.fragmentShader =
      `
 varying vec3 tissue;
 float pores(vec2 p){
 vec2 i=floor(p);
 float h=fract(52.982*fract(dot(i,vec2(.0671,.00583))));
 float d=length(fract(p)-.21-.46*vec2(h,fract(h*11.3)));
 return smoothstep(.85,.995,h)*(1.-smoothstep(.03,.17,d));
 }
 ` +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 vec3 local=tissue;
 float angle=atan(local.z,local.x);
 float ribs=sin(angle*8.+local.y*9.3);
 float r=angle*97.+21.*local.y+2.*ribs;
 float resolved=1.-smoothstep(.21,1.3,fwidth(r));
 float p=mix(.13,pow(abs(cos(r)),6.),resolved);
 float q=smoothstep(.54,.76,local.y);
 float cap=smoothstep(.81,.96,local.y);
 float vein=(.71+.29*sin(r*.43))*p;
 float dots=pores(local.xz*57.)+.75*pores(vec2(angle*10.,local.y*36.));
 diffuseColor.rgb*=.64+.22*ribs+.046*cos(r*2.)*resolved+.25*vein;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.89,1.33),.44+.33*cos(angle*11.-local.y*15.));
 diffuseColor.rgb+=vec3(.37,.258,.19)*vein*q*(1.-cap);
 diffuseColor.rgb+=vec3(1.31,1.28,.75)*dots*(1.-smoothstep(.21,.84,fwidth(local.y)*48.))*(.044+.96*cap);
 `,
      )
  }
  const groves: number[][] = [
    [-5.8, ground(-5.8, 4.2) - 0.22, 4.2, 3.61, 5.43],
    [-5.55, ground(-5.55, -3.8) - 0.26, -3.8, 2.64, 4.63],
    [-8.9, ground(-8.9, -9.5) - 0.35, -9.5, 3.51, 7.28],
    [-10.1, 0.21, 8, 5.4, 8],
    [-1, ground(-1, -10) - 0.33, -10, 1.7, 3.75],
    [8.6, -1.22, 5, 5.74, 8.37],
    [12.3, -0.79, -4.76, 5.21, 6],
    [20, -1.4, -12, 5.74, 9.21],
    [6, -0.94, 14.8, 6.4, 8.4],
    [-6, 0.82, 16, 5, 7.6],
  ]
  const bodies = Array.from({ length: 4 }, (_, k) => bell(k * 1.41, true))
  for (const [i, [x, y, z, w, h]] of groves.entries()) {
    const b = place(scene, new T.Mesh(bodies[i % 4], coral), x, y, z)
    b.scale.set(w, h, w)
    b.rotation.y = rand() * tau
    const roots = []
    for (let j = 0; j < 13; j++) {
      const a = (j * tau) / 13
      const ray = (f: number, l: number): P => [
        x + w * f * cos(a + l * 0.44),
        y + l * h,
        z + w * f * sin(a + l * 0.44),
      ]
      roots.push(
        pipe(
          [ray(0.08, 0.28), ray(0.121, 0.13), ray(0.185, 0.055), ray(0.33, -0.02), ray(0.51, -0.27)],
          w * (0.021 + rand() * 0.026),
          9,
        ),
      )
    }
    solid(scene, join(roots), new T.MeshStandardMaterial({ color: 0x34304a, roughness: 0.54 }))
    if (i === 0 || i === 1 || i === 3)
      place(scene, new T.PointLight(i % 2 ? 0xffc0a9 : 0xc3cbff, 5, 7), x, y + h * 0.61, z)
  }
  for (let j = 0; j < 3; j++) {
    const trees: number[][] = []
    for (let i = 0; i < 48; i++) {
      const a = rand() * tau,
        r = 25 + rand() * 44,
        x = sin(a) * r,
        z = cos(a) * r,
        w = 1.31 + rand() * 3.36,
        h = w * (1.23 + rand() * 0.72)
      if (z < 0 && x > -7 && x < 16 && r < 38) continue
      trees.push([x, -0.5 + rand() * 2, z, w, h, w, rand() * tau, 0x8291da])
    }
    instances(scene, bell(j, false), coral, trees)
  }
}
function leaves(scene: T.Scene) {
  const rand = randomStream(397)
  // Fade only leaves on the sight line. Keep the stems and leaflets in sync.
  const shoulder = { value: V(0, 0, 0) }
  function clearSight(s: T.WebGLProgramParametersWithUniforms) {
    s.uniforms.focusPoint = shoulder
    s.vertexShader =
      'uniform vec3 focusPoint; varying float occlusion;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
 #include <project_vertex>
 vec3 dir=focusPoint-cameraPosition;
 vec3 offset=transpose(mat3(viewMatrix))*mvPosition.xyz;
 float u=dot(dir,offset)/max(.01,dot(dir,dir));
 float gap=length(offset-dir*clamp(u,0.,1.));
 occlusion=(1.-smoothstep(.36,.75,gap))*(1.-smoothstep(.93,1.08,u));
 `,
      )
    s.fragmentShader =
      'varying float occlusion;\n' +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
 #include <clipping_planes_fragment>
 if(occlusion>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
 `,
      )
  }
  const shader = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.46,
    metalness: 0.12,
    emissive: 0x050419,
  })
  shader.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
 transformed.x+=.038*position.y*position.y*sin(wind+instanceMatrix[3].z*2.+position.x*6.);`,
    )
    clearSight(s)
    s.uniforms.wind = wind
    s.vertexShader = 'uniform float wind;\n' + s.vertexShader
  }
  const wind = { value: 0 }
  const leaf = sheet(
    16,
    8,
    (u, v) => {
      const edge = sin(u * PI) ** 0.74
      return [
        u * 0.6 + 0.015 * sin(8 * u),
        0.82 * sin(u * 2.04) -
          0.07 * (v - 0.5) ** 2 +
          0.06 * Math.abs(v - 0.5) * edge +
          0.012 * sin(17 * u + v * 6),
        0.23 * (v - 0.5) * edge,
      ]
    },
    false,
    (u, v) =>
      color(0x303852)
        .lerp(color(0xbbbceb), 0.62 * u + 0.28 * sin(u * 8) ** 2)
        .multiplyScalar(v === 0.5 || v === 0 || v === 1 ? 1.56 : 1),
  )
  const fern = sheet(
    5,
    4,
    (u, v) => [u, 0.13 * sin(PI * u) + 0.039 * (v - 0.5) ** 2, 0.246 * (v - 0.5) * sin(u * PI) ** 0.67],
    false,
    (u, v) => color(0x848ed7).lerp(color(0xe4dbfe), v === 0.5 ? 0.8 : u * 0.4),
  )
  const rosettes: number[][] = [],
    fronds: number[][] = [],
    grass: number[][] = [],
    blades: number[][] = []
  const stalks: T.BufferGeometry[] = []
  function plant(x: number, y: number, z: number, w: number, f: boolean) {
    const c = [0x9ba6c0, 0xaca6df, 0xdebef6, 0x8bc39c, 0x638cb9][Math.floor(rand() * 5)]
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + rand() * 0.57,
        l = w * (0.52 + rand() * 0.74)
      rosettes.push([x, y - 0.05, z, l * 1.2, l, l, a, c, 0, (rand() - 0.5) * 0.77])
    }
    if (!f) return
    for (let i = 0; i < 5; i++) {
      const a = rand() * tau,
        l = w * (1.24 + rand() * 0.97),
        lift = rand() * 0.61 + 0.32
      const stem = (u: number): P => [
        x + cos(a) * u * l,
        y - 0.025 + lift * l * sin(2.39 * u),
        z - sin(a) * u * l,
      ]
      stalks.push(
        pipe(
          Array.from({ length: 8 }, (_, j) => stem(j / 7)),
          0.009 * l,
          4,
          9,
        ),
      )
      for (let j = 0; j < 12; j++) {
        const u = 0.17 + j * 0.069
        for (const side of [-1, 1]) {
          const size = l * (0.113 + 0.186 * sin(u * PI)) * (1 - 0.55 * u)
          fronds.push([
            ...stem(u),
            size,
            size,
            size * 1.38,
            a + side * (1.07 - 0.35 * u),
            c,
            0,
            0.13 + 0.46 * cos(u * 2.39),
          ])
        }
      }
    }
  }
  for (let i = 0; i < 750; i++) {
    const z = rand() * 30 - 15,
      x = rand() > 0.61 ? shore(z) - rand() * 0.48 : -4.23 - rand() * 11
    if ((x < -6 && x > -8 && Math.abs(z) < 8) || distance(x, z, bloom.x, bloom.z) < 1.2) continue
    const size = (0.18 + 0.56 * rand()) * (x > -4 ? 0.58 : 1.1)
    plant(x, ground(x, z), z, size, i < 127)
  }
  for (const [x, z, w] of [
    [-5.36, 8.44, 0.65],
    [-4.95, 8.76, 0.57],
    [-0.4, 9.32, 0.63],
    [0.63, 9.29, 0.81],
    [0.06, 9.13, 0.62],
    [-4.42, 6.52, 0.57],
  ]) {
    plant(x, ground(x, z), z, w, true)
  }
  for (let i = 0; i < 114; i++) {
    const u = 0.055 + rand() * 0.9,
      x = -2 + u * 24,
      y = -0.99 + 7.6 * sin(u * PI) ** 0.77,
      z = -13 + 2.8 * u
    plant(x, y, z, 0.42 + rand() * 0.68, i % 4 === 1)
  }
  for (let i = 0; i < 340; i++) {
    const z = rand() * 27 - 13.5,
      x = rand() > 0.58 ? shore(z) - rand() * 0.59 : -4 - rand() * 9
    if (x > -3.3 && z < -3.3 && z > -6.4) continue
    const y = ground(x, z),
      h = 0.04 + rand() * 0.21
    for (let j = 0; j < 36; j++) {
      const a = rand() * tau,
        w = h * (0.4 + rand())
      grass.push([
        x + rand() * 0.26,
        y - 0.055,
        z + rand() * 0.24,
        w,
        w * 1.75,
        w * 0.69,
        a,
        rand() < 0.6 ? 0xbdc573 : 0x8fcaac,
      ])
    }
  }
  for (const [x, z, r] of trunks)
    for (let i = 0; i < 24; i++) {
      const a = i * 2.42,
        w = (0.34 + rand()) * r
      blades.push([x + cos(a) * r, ground(x, z), z + sin(a) * r, w, w * 1.7, w * 1.31, -a, 0x8cbfcf])
    }
  instances(scene, leaf, shader, rosettes, true)
  instances(scene, leaf, shader, blades)
  instances(scene, fern, shader, fronds)
  instances(
    scene,
    sheet(
      4,
      2,
      (u, v) => [u * u * 0.38, u, (v - 0.5) * 0.21 * (1 - u)],
      false,
      (u) => color(0x414f59).lerp(color(0xcde1af), u),
    ),
    shader,
    grass,
  )
  const stalkMaterial = new T.MeshLambertMaterial({ color: 0x625898 })
  stalkMaterial.onBeforeCompile = clearSight
  solid(scene, join(stalks), stalkMaterial)
  return (s: Bay) => {
    wind.value = s.time * 1.43
    shoulder.value.set(s.x, s.y + 1.14, s.z)
  }
}
function corolla(scene: T.Scene, x: number, y: number, z: number, w: number) {
  const root = place(scene, new T.Group(), x, y, z)
  root.scale.setScalar(w)
  const petal = sheet(
    28,
    50,
    (u, v) => {
      const a = tau * v
      const r = (0.017 + 0.252 * sin(PI * u) ** 0.52) * cos(a)
      return [
        r,
        0.857 * u + 0.042 * r * sin(23 * u),
        0.084 * sin(4 * u) + 0.33 * u * u + 0.019 * sin(a) + 0.017 * cos(r * 74) * sin(PI * u),
      ]
    },
    true,
    (u, v) => {
      const r = cos(tau * v)
      const vein = Math.abs(sin(17 * r + sin(7 * u) * 0.45))
      return color(0xffbf55)
        .lerp(color(0xab87ef), u * 0.84)
        .multiplyScalar(0.51 + vein ** 8 * 0.54 + (u > 0.93 ? 0.59 : 0))
    },
  )
  const m = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: true,
  })
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 petal;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 petal=vec2(uv.x,position.x);`,
      )
    s.fragmentShader =
      'varying vec2 petal;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 float x=petal.y*152.+sin(petal.x*9.+petal.y*32.)+4.*petal.x;
 float vein=pow(.5+.5*cos(x),6.);
 float filaments=.7+.21*vein+.12*cos(x*.51);
 diffuseColor.rgb*=filaments*(.43+.72*smoothstep(0.,.81,petal.x));
 diffuseColor.rgb+=vec3(.27,.11,.025)*vein+.46*vec3(1.,.82,.5)*smoothstep(.94,1.,petal.x);
 `,
      )
  }
  const petals: T.Mesh[] = []
  for (let j = 0; j < 23; j++) {
    const axis = place(root, new T.Group())
    axis.rotation.y = 2.4 * j
    const p = place(axis, new T.Mesh(petal, m), 0, 0.03, 0.081)
    p.scale.setScalar(1 - 0.019 * j)
    petals.push(p)
  }
  const heart = new T.MeshBasicMaterial({ color: 0xffde84 })
  for (let i = 0; i < 31; i++) {
    const a = i * 2.4,
      b = 0.06 + 0.18 * sin(i * 3) ** 2
    const tip: P = [cos(a) * b, 0.58 + 0.25 * cos(i * 8) ** 2, sin(a) * b]
    place(root, new T.Mesh(pipe([[0, 0.1, 0], [tip[0] * 0.4, 0.5, tip[2] * 0.6], tip], 0.006, 5, 8), heart))
    const bulb = place(root, new T.Mesh(new T.SphereGeometry(0.025, 10, 8), heart), ...tip)
    bulb.scale.y = 1.58
  }
  return (power: number, fold: number, t: number) => {
    m.color.setScalar(0.23 + power * 0.96)
    heart.color.set(0xffcf70).multiplyScalar(0.22 + power * 1.68)
    for (const [i, p] of petals.entries())
      p.rotation.x = 0.765 - i * 0.029 + 0.057 * sin(t * 1.4 + i) - fold * 0.74
  }
}
function luminous(scene: T.Scene) {
  const rand = randomStream(37347)
  const main = corolla(scene, bloom.x, ground(bloom.x, bloom.z) - 0.028, bloom.z, 1.57)
  const others = [
    [1.77, -9.45],
    [3.24, -9.66],
    [4.83, -9.1],
  ].map(([x, z]) => {
    const stone = solid(
      scene,
      new T.SphereGeometry(1, 32, 16),
      new T.MeshStandardMaterial({ color: 0x3f455e, roughness: 0.53 }),
      x,
      -0.568,
      z,
    )
    stone.scale.set(1.84, 0.816, 1.33)
    const growth: number[][] = []
    for (let i = 0; i < 260; i++) {
      const a = rand() * tau,
        r = 0.31 + rand() * 0.661,
        h = 0.13 + rand() * 0.28
      growth.push([
        x + cos(a) * r,
        0.216 - r * r * 0.165,
        z + sin(a) * r,
        h,
        h,
        h,
        a,
        rand() < 0.5 ? 0x7d8dc5 : 0x578177,
      ])
    }
    instances(
      scene,
      sheet(7, 4, (u, v) => [u * u * 0.59, u * 0.78, 0.26 * (v - 0.5) * sin(PI * u)]),
      new T.MeshStandardMaterial({ side: T.DoubleSide }),
      growth,
    )
    const light = place(scene, new T.PointLight(0xffb562, 0, 4), x, 0.97, z)
    const flower = corolla(scene, x, 0.185, z, 0.84 + 0.095 * sin(x * 3))
    return (t: number, start: number) => {
      const a = smooth(0, 0.32, start) * smooth(2.2, 0.8, start)
      flower(a * 2.14 + 0.033, 0.42 * (1 - a), t)
      light.intensity = a * 10
    }
  })
  const hairs: number[][] = []
  for (let j = 0; j < 340; j++) {
    const z = 6.51 - rand() * 11.39,
      x = trail(z) + 0.29 * rand(),
      scale = 0.12 + 0.43 * rand() ** 2
    for (let k = 0; k < 6; k++) {
      const xx = x + rand() * 0.23,
        zz = z + rand() * 0.11,
        w = scale * (0.73 + 0.61 * rand())
      hairs.push([xx, ground(xx, zz) - 0.04, zz, w, w, w, rand() * tau])
    }
  }
  const gold = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const thread = pipe(
    [
      [0, 0, 0],
      [0.06, 0.61, 0],
      [0.27, 0.92, 0],
      [0.46, 1, 0],
    ],
    0.012,
    5,
    8,
  )
  const tip = new T.SphereGeometry(0.037, 10, 8).scale(1.3, 1, 1).translate(0.46, 1, 0)
  for (const [g, c] of [
    [thread, 0xe3973b],
    [tip, 0xffe48e],
  ] as const) {
    const values = []
    for (let i = 0; i < g.getAttribute('position').count; i++)
      values.push(
        ...color(c)
          .multiplyScalar(g === tip ? 3.4 : 1.6)
          .toArray(),
      )
    g.setAttribute('color', new T.Float32BufferAttribute(values, 3))
  }
  const pulse = { value: 0 },
    clock = { value: 0 }
  gold.onBeforeCompile = (s) => {
    s.uniforms.pulse = pulse
    s.uniforms.clock = clock
    s.vertexShader =
      'uniform float pulse,clock;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 float dz=abs(instanceMatrix[3].z-pulse);
 float l=exp(-dz*dz*.49);
 transformed.x+=position.y*position.y*(l*.65+.123*sin(clock*1.97+instanceMatrix[3].x*7.));
 vColor*=.136+1.12*l+.11*sin(clock*1.4+instanceMatrix[3].z*5.);
 `,
      )
  }
  instances(scene, join([thread, tip]), gold, hairs)
  const lamp = place(scene, new T.PointLight(0xffb752, 0, 4))
  return (s: Bay) => {
    const age = s.time - s.wave,
      z = 6.35 - age * 4.21
    pulse.value = z
    clock.value = s.time
    lamp.position.set(trail(z), ground(trail(z), z) + 0.45, z)
    lamp.intensity = age < 3.4 ? 3.7 * smooth(3.4, 2.84, age) : 0
    const close = smooth(0, 0.68, s.age) * smooth(2.41, 1.62, s.age)
    main(
      (0.67 + 0.103 * sin(s.time * 1.7) + 0.31 * smooth(1, 0.1, Math.abs(age - 2.64))) * (1 - close * 0.79),
      close,
      s.time,
    )
    others.forEach((f, j) => f(s.time, s.age - 1.48 - j * 0.32))
  }
}

export function forest(scene: T.Scene) {
  groves(scene)
  const breeze = leaves(scene),
    life = luminous(scene)
  return (s: Bay) => {
    life(s)
    breeze(s)
  }
}
