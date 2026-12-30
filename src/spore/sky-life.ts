import * as T from 'three'
import { randomStream, smooth } from '../terrain'
import { place, V, sheet, pipe, PI, tau, sin, cos, color, type P, join } from './forms'
import type { Bay } from './bay'

// All parts share the same travelling wave, including their roots and trailing tips.
function leviathan(scene: T.Scene) {
  const whale = place(scene, new T.Group())
  const clock = { value: 0 }
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    fog: false,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.beat = clock
    s.vertexShader =
      'uniform float beat;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 float wing=abs(position.z);
 float tail=smoothstep(.0,7.,-position.x);
 transformed.y+=.92*tail*sin(beat*1.45+position.x*.68)+wing*.36*sin(beat*.84-wing*.61);
 transformed.z+=.24*tail*cos(beat*1.08+position.x*.66);
 `,
      )
  }
  const shape = new T.CatmullRomCurve3([
    V(-5, 0.41, 0.06),
    V(-3.7, 0.19, 0.13),
    V(-2, 0.04, 0.33),
    V(0.09, 0, 0.66),
    V(1.7, 0.08, 0.78),
    V(2.97, 0.23, 0.54),
    V(3.46, 0.32, 0.11),
    V(3.47, 0.32, 0),
  ])
  const skin = sheet(
    94,
    144,
    (u, v) => {
      const q = shape.getPoint(u)
      return [q.x, q.y + q.z * sin(v * tau) * 0.82, q.z * cos(v * tau)]
    },
    true,
    (u, v) => {
      const a = v * tau
      const belly = smooth(0.15, -0.48, sin(a))
      const rib = (0.5 + 0.5 * sin(24 * a + sin(u * 9))) ** 5
      return color(0x244486)
        .lerp(color(0x73c8ff), belly * 0.62 + rib * 0.14)
        .add(color(0x65e5ff).multiplyScalar(belly * rib * 0.37 + smooth(0.84, 1, sin(a)) * 0.41))
    },
  )
  place(whale, new T.Mesh(skin, mat))
  const sails = []
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const wing = sheet(
        38,
        28,
        (u, v) => {
          const w = sin(u * PI) ** 0.72
          const tail = k === 2
          return [
            (tail ? -4.4 : 1.68 - k * 1.6) - (tail ? 2.4 : 5.37 - k) * u + w * (v - 0.5) * (tail ? 1.3 : 2.1),
            0.11 + (tail ? 0.26 : 0.06) + sin(4 * u) * 0.21 + v * w * 0.33 + u * u * 0.45,
            (tail ? 0.07 : 0.38) + (tail ? 2.3 : 3.21 - k * 1.24) * u ** 0.86,
          ]
        },
        false,
        (u, v) => {
          const l = Math.min(v, 1 - v)
          const vein = 0.5 + 0.5 * sin(36 * v + u * 3)
          return color(0x445da7)
            .multiplyScalar(0.75 + vein ** 7 * 0.86)
            .add(color(0x96dcff).multiplyScalar(l < 0.04 ? 1.14 : 0.14))
        },
      )
      wing.scale(1, 1, side)
      sails.push(wing)
    }
  }
  const membrane = mat.clone()
  membrane.onBeforeCompile = mat.onBeforeCompile
  membrane.opacity = 0.67
  membrane.depthWrite = false
  place(whale, new T.Mesh(join(sails), membrane))
  const lines = []
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1
    const points: P[] = []
    for (let j = 0; j <= 15; j++) {
      const f = j / 15
      points.push([
        -0.3 - f * (5.9 + i * 0.22),
        0.11 + sin(f * 6.4 + i) * 0.52 * f + f * f * 0.52,
        0.34 * side + side * (1.43 + 0.24 * cos(f * 8 + i)) * f,
      ])
    }
    lines.push(pipe(points, 0.011 + 0.008 * sin(i) ** 2, 4, 32))
  }
  const veins = join(lines)
  const dots = new T.BufferAttribute(new Float32Array(veins.getAttribute('position').count * 3), 3)
  for (let i = 0; i < dots.count; i++) dots.setXYZ(i, 0.31, 0.86, 1.67)
  veins.setAttribute('color', dots)
  place(whale, new T.Mesh(veins, mat))
  for (const side of [-1, 1])
    place(
      whale,
      new T.Mesh(
        new T.SphereGeometry(0.063, 12, 10),
        new T.MeshBasicMaterial({ color: color(0xffdf98).multiplyScalar(3), fog: false }),
      ),
      2.48,
      0.153,
      0.679 * side,
    )
  return (t: number) => {
    clock.value = t
    const a = t * 0.038
    whale.position.set(3.7 + 26 * sin(a), 11.87 + 0.59 * sin(a * 3.1), -23 * cos(a))
    whale.rotation.set(0.28 * cos(a * 2) - 0.47, -a, 0.071 * sin(a * 4), 'YXZ')
  }
}

export function wildlife(scene: T.Scene) {
  const fly = leviathan(scene),
    rand = randomStream(56601),
    clock = { value: 0 }
  const pos = [],
    attrs = []
  for (let i = 0; i < 2250; i++) {
    pos.push(rand() * 36 - 18, rand() ** 1.8 * 9 + 0.12, rand() * 35 - 18)
    attrs.push(rand() * tau, rand(), rand())
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('phase', new T.Float32BufferAttribute(attrs, 3))
  const spore = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { clock },
    vertexShader: `
 uniform float clock;attribute vec3 phase;varying vec3 shade;
 void main(){
 float t=clock*.48+phase.x;
 vec3 p=position+vec3(sin(t+position.y)*.48,cos(t*.67)*.48,sin(t*.62+phase.y)*.28);
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp((18.+46.*phase.y)/-v.z,2.,23.);
 shade=mix(vec3(.23,.56,1.),vec3(1.,.64,.19),step(.47,phase.z))*(.49+.47*sin(t*2.14))*smoothstep(.82,3.,-v.z);
 }`,
    fragmentShader: `varying vec3 shade;
 void main(){
 float d=length(gl_PointCoord-.5);
 gl_FragColor=vec4(shade*(.37*exp(-d*d*18.)+2.7*exp(-d*d*128.)),1.);
 }`,
  })
  place(scene, new T.Points(g, spore))
  // Scattered light fades towards both ends of each volume. Opaque plants occlude it.
  for (let i = 0; i < 15; i++) {
    const shaft = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { strength: { value: 0.019 + rand() * 0.029 } },
      vertexShader: `varying float h;varying float m;
 void main(){
 h=uv.y;
 vec3 transformed=position+vec3((1.-h)*3.,0.,(1.-h)*2.);
 vec4 v=modelViewMatrix*vec4(transformed,1.);
 m=abs(dot(normalMatrix*normal,normalize(v.xyz)))*smoothstep(1.,4.,-v.z);
 gl_Position=projectionMatrix*v;
 }`,
      fragmentShader: `varying float h;varying float m;uniform float strength;
 void main(){gl_FragColor=vec4(vec3(.45,.65,1.2)*m*m*sin(h*3.14159)*strength,1.);}`,
    })
    const w = 0.11 + rand() ** 2 * 1.37
    const beam = place(
      scene,
      new T.Mesh(new T.CylinderGeometry(w * 0.64, w, 8, 24, 1, true), shaft),
      -5.1 + rand() * 4.11,
      3.81,
      rand() * 13 - 9,
    )
    beam.rotation.y = 0.035 * i
  }
  return (s: Bay) => {
    fly(s.time)
    clock.value = s.time
  }
}
