import * as T from 'three'
import { breathAt } from '../tide'
import { spout } from './spout'
import { breaker, waterHeight } from '../breaker'
import type { Passage } from '../passage'
import { pigment } from '../surfaces'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Part, type Point, TAU, clamp, cos, sin, smooth, surface } from './model'

// From the tail root to the end of the rostrum: x, centerline, top, bottom, beam radii.
const hull = [
  [-15.25, 0.03, 0.17, 0.14, 0.43],
  [-14.3, 0.08, 0.52, 0.45, 0.76],
  [-12, 0.17, 0.93, 0.84, 0.85],
  [-9, 0.18, 1.59, 1.32, 1.13],
  [-6, 0.22, 2.17, 1.94, 1.58],
  [-3, 0.32, 2.66, 2.66, 2.18],
  [0, 0.4, 2.96, 3.44, 2.76],
  [3, 0.45, 3.08, 3.96, 3.22],
  [6, 0.46, 2.98, 4.08, 3.42],
  [9, 0.49, 2.65, 3.84, 3.34],
  [11, 0.57, 2.17, 3.46, 3.01],
  [13.6, 0.81, 1.53, 2.82, 2.62],
  [16, 1.04, 1.02, 1.93, 1.99],
  [17.4, 1.16, 0.61, 1.1, 1.21],
  [17.92, 1.14, 0.26, 0.5, 0.57],
  [18, 1.08, 0.015, 0.015, 0.015],
]

function profile(x: number) {
  let k = 0
  while (k < hull.length - 2 && hull[k + 1][0] < x) k++
  const a = hull[Math.max(0, k - 1)],
    b = hull[k],
    c = hull[k + 1],
    d = hull[Math.min(k + 2, hull.length - 1)]
  const l = c[0] - b[0],
    f = (x - b[0]) / l,
    g = 1 - f
  return b.map(
    (p, i) =>
      p +
      (c[i] - p) * f * f * (1 + 2 * g) +
      l * f * g * ((g * (c[i] - a[i])) / (c[0] - a[0]) - (f * (d[i] - p)) / (d[0] - b[0])),
  )
}

function pointAt(x: number, a: number, spread = 0): Point {
  const [, y, top, bottom, width] = profile(x)
  return [x, y + ((sin(a) > 0 ? top : bottom) + spread) * sin(a), (width + spread) * cos(a)]
}

const blue = new T.Color(0x092d4c),
  ocean = new T.Color(0x15618a)
const pearl = new T.Color(0xfff9e7),
  belly = new T.Color(0xb8dfec)
const scatter = (x: number, y: number, z: number) =>
  0.5 * sin(x * 3 + sin(y * 7)) * cos(y * 5 + z * 6) + 0.3 * cos(x * 7 - y) + 0.2 * sin(z * 9 + x * 13)

function body(part: Part, calf: boolean) {
  part.add(
    surface(calf ? 54 : 108, calf ? 80 : 160, (u, v) => {
      const x = -15.25 + 33.25 * sin((u * Math.PI) / 2)
      const a = v * TAU,
        h = sin(a)
      const rib = smooth(-4, 3, x) * smooth(18, 15, x) * smooth(-0.2, -0.62, h)
      const arc = a - 1.5 * Math.PI
      const taper = (smooth(-4, 4, x) + smooth(17, 9, x)) * 0.5
      const fold =
        (0.5 +
          0.5 * cos(arc * (calf ? 24 : 35) + sin(arc * 3) * taper * 1.65 + 0.44 * sin(x * 0.53 + arc * 6))) **
        2
      const p = pointAt(x, a, -0.06 * fold * rib)
      const noise = scatter(...p)
      const pattern = h + 0.065 * noise + 0.043 * sin(x * 2.6 + h * 9)
      const skin = blue.clone().lerp(ocean, clamp((calf ? 0.66 : 0.34) + h * 0.4 + noise * 0.21))
      const border = -0.52 + smooth(9, 17.8, x) * 0.45 - 0.12 * sin(0.5 * x)
      const white = belly.clone().lerp(pearl, clamp(-h + noise * 0.16))
      skin.lerp(white, smooth(border + 0.05, border - 0.06, pattern))
      if (pattern > border && h > -0.66) {
        skin.lerp(belly, smooth(0.63, 0.88, noise) * (0.35 + smooth(9, 18, x) * 0.47))
      }
      return [p, skin.multiplyScalar(1 - rib * fold * 0.355)]
    }),
  )

  // The dorsal fin is swept backwards, wider at the base where it meets the hump.
  part.add(
    surface(
      16,
      18,
      (u, v) => {
        const a = v * TAU,
          w = (1 - u) ** 1.6
        return [
          [-6.9 - 1.16 * u + cos(a) * 2.25 * w, 1.85 + u * 1.52 + 0.38 * w * cos(a), sin(a) * 0.49 * w],
          blue.clone().lerp(ocean, 0.28 + u * 0.5),
        ]
      },
      true,
    ),
  )

  for (const sign of [1, -1]) {
    const at = (x: number, a: number, spread = 0): Point => {
      const [px, py, pz] = pointAt(x, a, spread)
      return [px, py, pz * sign]
    }
    const lip = (depth: number) =>
      Array.from({ length: 25 }, (_, i) => {
        const f = i / 24
        return at(10.62 + f * 7.34, -0.034 + 0.3 * sin(f * Math.PI * 0.9) + 0.04 * f + depth, 0.008)
      })
    part.tube(lip(0), 0.046, 0x0b233e)
    part.tube(lip(-0.05), 0.026, 0x8abace)
    const eye = at(9.75, -0.024, 0.005)
    const tilt: Point = [0, 0.128 * sign, 0.045]
    part.oval(eye, [0.58, 0.355, 0.132], 0x0d273e, tilt, 24)
    const lid = (lower: boolean) =>
      Array.from({ length: 13 }, (_, i) => {
        const t = i / 12,
          curve = sin(t * Math.PI)
        return at(9.16 + t * 1.14, -0.029 + 0.012 * t + (lower ? -0.079 : 0.1) * curve, 0.034 + 0.105 * curve)
      })
    part.tube(lid(false), 0.064, 0x27526b)
    part.tube(lid(true), 0.033, 0x77a6b4)
    part.oval(at(9.75, -0.024, 0.075), [0.32, 0.237, 0.11], 0x8aa8aa, tilt, 16)
    part.oval(at(9.79, -0.025, 0.128), [0.269, 0.222, 0.115], 0xcb893c, tilt, 22)
    part.oval(at(9.82, -0.024, 0.175), [0.199, 0.184, 0.11], 0x03162e, tilt, 22)
    part.oval(at(9.73, -0.054, 0.262), [0.035, 0.027, 0.023], 0x8df6ff)
    part.oval(at(9.893, -0.004, 0.272), [0.066, 0.064, 0.05], 0xfffee9)
    part.tube(
      [
        at(8.4, -0.044),
        at(9.37, 0.051, 0.04),
        at(9.76, 0.077, 0.066),
        at(10.25, 0.052, 0.036),
        at(10.56, 0.02),
      ],
      0.074,
      0x2b5a74,
    )
    part.tube(
      [at(8, -0.098), at(9.43, -0.143, 0.026), at(9.9, -0.132, 0.021), at(10.3, -0.096)],
      0.039,
      0x4a788c,
    )
    part.oval(at(10.45, Math.PI / 2 - 0.118), [0.47, 0.093, 0.132], 0x143954, [0, 0.13 * sign, -0.17])

    // Rows of rostral tubercles follow the surface rather than a flat decal.
    for (let i = 0; i < (calf ? 12 : 46); i++) {
      const f = (i % 12) / 12,
        j = Math.floor(i / 12)
      const x = 12.1 + f * 5.67 + 0.075 * sin(i * 5)
      const a = 0.44 + j * 0.31 + 0.084 * sin(x * 0.75 + i * 0.4)
      const r = 0.094 + 0.033 * sin(i * 7)
      part.oval(at(x, a), [r * 1.53, r, r], i % 4 === 0 ? 0x9ac0ce : 0x4a819d, undefined, 7)
    }
  }
}

function fluke(part: Part, sign: number) {
  part.add(
    surface(
      60,
      22,
      (u, v) => {
        const a = v * TAU
        const center = -14.58 - 3.42 * Math.pow(u, 1.81) + 0.54 * smooth(0.13, 0, u)
        const width = (0.6 + 0.34 * sin(Math.PI * u)) * (1 - u ** 3) * 2.25
        const x = center + cos(a) * width + 0.1 * cos(u * 52) * (1 - u) * Math.max(0, -cos(a))
        const y = 0.04 + 0.49 * u ** 3 + (1 - u) ** 0.65 * sin(a) * 0.42 - 0.14 * u * cos(a)
        const z = u * 5.85 * sign
        const p: Point = [x, y, z]
        const skin = blue.clone().lerp(ocean, 0.43 + 0.29 * scatter(...p))
        return [p, skin.lerp(belly, smooth(-0.06, -0.27, sin(a) + 0.28 * scatter(...p)))]
      },
      sign > 0,
    ),
  )
}

function flipper(part: Part, sign: number) {
  part.add(
    surface(
      84,
      28,
      (u, v) => {
        const a = v * TAU,
          edge = cos(a)
        const bump =
          sin(66 * u - 2 * cos(u * 8)) *
          (0.084 + 0.025 * sin(19 * u)) *
          smooth(0, 0.4, u) *
          smooth(1, 0.93, u)
        const w = (0.85 + 1.02 * sin(Math.PI * u) ** 0.62) * Math.sqrt(1 - u * u) + bump * Math.max(0, edge)
        const x = 7.62 - 8.1 * u ** 1.44 + w * edge
        const y =
          -0.31 -
          4.65 * u -
          0.42 * sin(u * 3.7) +
          w * (sin(a) * (0.34 - 0.18 * u + 0.138 * smooth(0.38, 0, u)) - 0.12 * edge)
        const z = (2.69 + 7.5 * u - 0.59 * sin(u * TAU) - 0.5 * (1 - smooth(0, 0.18, u))) * sign
        const p: Point = [x, y, z]
        const n = scatter(...p)
        const white = smooth(0.13, 0.52, u * 0.6 + 0.29 * n + 0.52 * edge - 0.48 * sin(a))
        return [
          p,
          blue
            .clone()
            .lerp(ocean, 0.63 + n * 0.35)
            .lerp(pearl, white),
        ]
      },
      sign > 0,
    ),
  )
}

function clockworkBoat(part: Part) {
  // An upturned brass skiff nestles in the folds. The mast points towards the observer below.
  const brass = 0xb17638,
    gold = 0xffcd6d,
    cherry = 0xb94728
  part.oval([3, -3.54, 0], [0.96, 0.25, 0.38], 0x604033, undefined, 26)
  part.oval([3, -3.66, 0], [0.98, 0.126, 0.401], brass, undefined, 28)
  part.rod([3, -3.56, 0], [3, -4.61, 0], 0.039, 0.024, gold)
  part.add(
    surface(
      12,
      14,
      (u, v) => [
        [3.04 + 0.68 * (1 - u) * v, -3.82 - u * 0.68, sin(Math.PI * v) * 0.22 * (1 - u)],
        new T.Color(u > 0.7 ? cherry : 0xffebb8),
      ],
      false,
      false,
    ),
  )
  for (const sign of [-1, 1]) {
    const g = new T.TorusGeometry(0.25, 0.037, 9, 36)
    part.add(g.translate(2.48, -3.79, sign * 0.27), gold)
    for (let k = 0; k < 8; k++) {
      const a = (TAU * k) / 8
      part.rod(
        [2.48, -3.79, sign * 0.27],
        [2.48 + 0.29 * cos(a), -3.79 + 0.29 * sin(a), sign * 0.27],
        0.021,
        0.026,
        brass,
        5,
      )
    }
    for (let i = 0; i < 28; i++) {
      const a = i * 2.4,
        r = 0.044 + (0.069 * (1 + sin(i * 9))) / 2
      const p = pointAt(3.5 + cos(a) * (1 + 0.032 * i), Math.PI * 1.5 + sign * (0.18 + 0.14 * sin(a * 6.17)))
      part.rod(p, [p[0], p[1] - r * 1.5, p[2]], r, r * 0.56, i % 3 ? 0x9eaba3 : 0xe9dbac, 6)
    }
  }
}

function whaleMaterial(clock: { value: number }, water?: ReturnType<typeof breaker>) {
  const mat = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 31,
    specular: 0x254054,
    side: T.DoubleSide,
    emissive: 0x061424,
    transparent: true,
    forceSinglePass: true,
  })
  // Paint with undeformed model coordinates so the mottling stays on the whale as it bends.
  // Share the compiled skin program. The calf has no breaker, and may first
  // enter the frustum much later than the adult, in the middle of a run.
  mat.customProgramCacheKey = () => 'whale-breaker'
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.tide = clock
    shader.uniforms.crown = { value: pigment('sky') }
    shader.uniforms.trough = water?.trough ?? { value: new T.Vector4(0, 0, -1, 0) }
    shader.uniforms.depth = water?.depth ?? { value: 0 }
    shader.vertexShader =
      waterHeight +
      'varying float submerged;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        #include <project_vertex>
        vec3 point=(modelMatrix*vec4(transformed,1.)).xyz;
        submerged=point.y-underside(point.xz);`,
      )
    shader.fragmentShader =
      'varying float submerged;uniform float depth;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float wet=smoothstep(-.15,1.78,submerged);
        float contact=1.-smoothstep(0.,.65,abs(submerged));
        outgoingLight=mix(outgoingLight,vec3(.012,.21,.35),.8*wet);
        outgoingLight+=vec3(.48,.96,1.)*contact;
        diffuseColor.a*=1.-max(depth,smoothstep(2.,7.,submerged));
        if(diffuseColor.a<.015)discard;
        #include <opaque_fragment>`,
      )
    shader.vertexShader =
      'varying vec3 hidePoint;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nhidePoint = position;')
    shader.fragmentShader =
      'varying vec3 hidePoint; uniform float tide; uniform sampler2D crown;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec3 p = hidePoint;
        vec3 mark = sin(p*vec3(7.6,10.2,12.) + 1.85*cos(p.yzx*8.) + sin(p.zxy*16.));
        float spot = smoothstep(2.45,2.97,mark.x + mark.y + mark.z);
        float mottle = sin(p.x*2.7 + p.z*3.9 + 2.2*mark.y + 1.5*cos(p.y*14.));
        float ink = 1.-smoothstep(.29,.66,diffuseColor.r);
        float shade = smoothstep(-2.2,2.9,p.y);
        vec3 lightWave = sin(p*1.6 + 1.25*sin(p.zxy*2.56 + tide*.67) + tide*.89);
        float caustic = pow(1. - abs(dot(lightWave,vec3(.47,.31,.22))), 13.);
          vec2 water=vec2(.52+p.x*.025+.007*sin(p.y*1.6+p.x+tide*.55),.914+.074*sin(p.z*.46+p.y*.49+.06*tide));
          vec3 reflectedOcean=texture2D(crown,water).rgb;
          diffuseColor.rgb *= .953 + mottle*.059;
        diffuseColor.rgb += ink * vec3(.5,.88,1.) *
            (spot*.69 + shade * (.008 + .167*caustic)) + ink*shade*shade*reflectedOcean*vec3(.09,.27,.24);
        `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
          float edge=1.-abs(dot(normal,normalize(vViewPosition)));
          float rim=pow(max(0.,edge),4.);
          outgoingLight+=vec3(.49,.976,1.)*rim*mix(.085,1.33,shade);
          outgoingLight+=vec3(.67,.93,1.)*pow(ink*shade,3.)*caustic*.32;
          #include <opaque_fragment>
        `,
        )
  }
  return mat
}

/** Blend along a chain of vertebrae. Both fins have independent shoulder and wrist joints. */
export function createWhale(calf = false) {
  const root = new T.Group()
  root.name = calf ? '幼鲸' : '巡游鲸'
  const torso = new Part()
  body(torso, calf)
  if (!calf) clockworkBoat(torso)
  for (const s of [-1, 1]) fluke(torso, s)
  const pieces = [torso.geometry()]
  const bones: T.Bone[] = []
  const bone = (parent: number, x: number, y: number, z: number) => {
    const joint = new T.Bone()
    joint.position.set(x, y, z)
    bones.push(joint)
    if (parent >= 0) bones[parent].add(joint)
    return joint
  }
  const spine = [bone(-1, 0, 0, 0)]
  for (let i = 0; i < 5; i++) spine.push(bone(i, -2.9, 0, 0))
  for (const sign of [-1, 1]) {
    const fin = new Part()
    flipper(fin, sign)
    pieces.push(fin.geometry())
    bone(0, 7.5, -0.46, 3.15 * sign)
    bone(bones.length - 1, -2.56, -2.4, 4 * sign)
  }
  const geometry = mergeGeometries(pieces)
  const skin: number[] = [],
    weights: number[] = []
  for (const [i, piece] of pieces.entries()) {
    const pos = piece.getAttribute('position')
    for (let j = 0; j < pos.count; j++) {
      const x = pos.getX(j),
        z = Math.abs(pos.getZ(j))
      const index = i === 0 ? Math.min(5, Math.max(0, -x / 2.9)) : 6 + (i - 1) * 2 + smooth(4.5, 9.1, z)
      const b = Math.floor(index),
        f = index - b
      skin.push(b, f === 0 ? b : b + 1, 0, 0)
      weights.push(1 - f, f, 0, 0)
    }
  }
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(skin, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const clock = { value: 0 }
  const mesh = new T.SkinnedMesh(geometry)
  const water = calf
    ? undefined
    : breaker(mesh, pieces[0].getAttribute('position').count, pieces[1].getAttribute('position').count)
  mesh.material = whaleMaterial(clock, water)
  mesh.castShadow = true
  mesh.name = '鲸身与长鳍'
  mesh.add(bones[0])
  mesh.bind(new T.Skeleton(bones))
  mesh.boundingSphere = new T.Sphere(new T.Vector3(), 22)
  root.add(mesh)
  const exhale = calf ? undefined : spout(mesh)
  function update(t: number, phase = 0, pass?: Passage, observing = false) {
    const pulse = pass && pass.age >= 0 ? 6.76 + pass.age : phase
    const breath = calf ? 0 : breathAt(pulse)
    exhale?.(pass?.stage === 'approach' ? 0 : pulse)
    mesh.scale.set(
      1,
      1 + 0.018 * sin(t * 1.4) + 0.026 * breath,
      1 + 0.023 * sin(t * 1.4 - 0.35) + 0.026 * breath,
    )
    clock.value = t
    const cycle = calf ? t * 1.72 + 1.4 : t * 1.13
    mesh.rotation.z = 0.033 * sin(cycle + 0.6) + 0.04 * breath
    const opening = calf ? 0 : 1 - smooth(1, 3, t)
    mesh.rotation.x = 0.048 * cos(cycle * 0.61) + 0.15 * opening
    mesh.rotation.z -= 0.12 * opening
    for (let i = 1; i < spine.length; i++) {
      spine[i].rotation.z = (0.042 + i * 0.029) * sin(cycle - i * 0.51)
      spine[i].rotation.z -= 0.041 * opening
      spine[i].rotation.y = 0.019 * sin(cycle * 0.57 - i * 0.18)
    }
    for (const i of [6, 8]) {
      const sign = i === 6 ? -1 : 1
      const beat = cycle * 0.62 + sign * 0.53
      bones[i].rotation.x = sign * (0.218 * sin(beat) + 0.04 + 0.13 * breath)
      bones[i].rotation.y = sign * 0.048 * cos(beat)
      bones[i].rotation.y += opening * (sign === 1 ? 0.86 : -0.23)
      bones[i].rotation.x -= opening * (sign === 1 ? 0.21 : 0.5)
      bones[i + 1].rotation.x = sign * (0.175 * sin(beat - 0.84) - 0.094 * breath)
      bones[i + 1].rotation.z = 0.115 * cos(beat - 0.89)
      if (pass) {
        bones[i].rotation.x += sign * pass.swell * (0.14 + 0.17 * sin(pass.age * 1.58))
        bones[i].rotation.y += sign * pass.swell * 0.21
      }
    }
    if (pass && water) {
      mesh.castShadow = pass.veil < 0.4 && pass.stage !== 'approach'
      water.update(t, pass)
      // The scope follows the skiff through the membrane, even during the hidden return.
      if (observing) {
        water.layer.visible = false
        water.depth.value = 0
        water.trough.value.z = -100
      }
    }
  }
  return { root, update, water }
}
