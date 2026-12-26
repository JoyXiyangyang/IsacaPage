import * as T from 'three'
import { pigment } from './surfaces'
import { randomStream } from './terrain'
import type { Passage } from './passage'

// Shared coordinates for the skinned animal, water membrane and contact spray.
// rx, rz, depression, time. The tide stays above every accessible landing.
export const waterHeight = `
  uniform vec4 trough;
  float underside(vec2 p) {
    if(trough.z<0.)return 100.;
    vec2 d=(p-trough.xy)/vec2(21.,11.);
    float chop=sin(.49*p.x+.32*p.y+trough.w*2.2)+.55*sin(p.y*1.22-.22*p.x-trough.w*1.4);
    return 33.-trough.z*exp(-dot(d,d))+.43*chop;
  }`

export function breaker(mesh: T.SkinnedMesh, finStart: number, finCount: number) {
  const trough = { value: new T.Vector4(-8, -36, 0, 0) },
    depth = { value: 0 }
  const uniforms = { trough, sky: { value: pigment('sky') }, depth }
  const layer = new T.Group()
  layer.name = '悬海 · 破浪'
  const surface = new T.Mesh(
    new T.PlaneGeometry(98, 54, 112, 64),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader:
        waterHeight +
        `
    varying vec3 wave;
    void main(){
      vec2 p=position.xy+trough.xy;
      wave=vec3(p.x,underside(p),p.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(wave,1.);
    }`,
      fragmentShader: `
    varying vec3 wave;
    uniform vec4 trough;
    uniform sampler2D sky;
    void main(){
      vec2 p=wave.xz-trough.xy;
      float r=length(p/vec2(47.,25.));
      float t=trough.w;
      vec2 drift=sin(wave.zx*.53+t*1.2)+.47*cos(wave.xz*1.43-t*2.);
      float ripple=.55*drift.x+.31*drift.y;
      vec3 ink=texture2D(sky,vec2(.53+.013*wave.x,.91+.069*sin(wave.z*.25+t*.22))+.005*drift).rgb;
      float foam=sin(1.37*length(p*vec2(.61,1.))+ripple*2.6-t*5.);
      float lace=smoothstep(.57,1.,foam)*smoothstep(.11,.62,ink.g);
      vec3 N=normalize(cross(dFdx(wave),dFdy(wave)));
      float rim=1.-abs(dot(normalize(cameraPosition-wave),N));
      vec3 color=ink*vec3(.58,.93,1.04)+vec3(.41,.97,1.)*(.85*lace+rim*rim*.52);
      float alpha=(1.-smoothstep(.17,.97,r))*(.69+.22*lace+.21*rim)*min(1.,trough.z*.1);
      gl_FragColor=vec4(color,alpha);
      #include <colorspace_fragment>
    }`,
    }),
  )
  surface.frustumCulled = false
  surface.renderOrder = 1
  layer.add(surface)

  // Sample the animated skin in world space. Released water keeps its own position
  // and momentum when the whale banks, is summoned or dives back into the sea.
  const count = 2400,
    random = randomStream(9321)
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  const launch = new T.BufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
  const g = new T.BufferGeometry()
  g.setAttribute('position', pos)
  g.setAttribute('launch', launch)
  const foam = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      attribute vec4 launch;
      uniform vec4 trough;
      varying float alpha;
      void main(){
        float age=trough.w-launch.w;
        vec3 v=launch.xyz;
        vec3 p=position+v*age;
        p.y-=5.4*age*age;
        vec4 eye=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((22.+abs(v.z)*19.)/max(.1,-eye.z),1.,7.);
        alpha=step(.01,launch.w)*(1.-smoothstep(.31,1.38,age))*smoothstep(.5,3.,-eye.z);
      }`,
      fragmentShader: `
      varying float alpha;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float r=dot(p,p);
        float light=smoothstep(.065,.19,r)+1.-smoothstep(.0,.08,length(p+vec2(.1,.14)));
        gl_FragColor=vec4(mix(vec3(.21,.79,.96),vec3(1.),light),alpha*(1.-smoothstep(.15,.25,r))*(.52+.47*light));
        #include <colorspace_fragment>
      }`,
    }),
  )
  foam.renderOrder = 3
  foam.frustumCulled = false
  layer.add(foam)
  const v = new T.Vector3()
  let cursor = 0,
    last = -1
  function shed(vertex: number, tip: boolean) {
    mesh.getVertexPosition(vertex, v).applyMatrix4(mesh.matrixWorld)
    const w = trough.value
    const dx = (v.x - w.x) / 21,
      dz = (v.z - w.y) / 11
    const h =
      33 -
      w.z * Math.exp(-dx * dx - dz * dz) +
      0.43 *
        (Math.sin(0.49 * v.x + 0.32 * v.z + w.w * 2.2) + 0.55 * Math.sin(v.z * 1.22 - 0.22 * v.x - w.w * 1.4))
    const contact = Math.abs(v.y - h) < 0.93
    if (!contact && (!tip || v.y > h || random() > 0.32)) return
    for (let j = 0; j < (contact ? 4 : 1); j++) {
      const side = Math.sign(v.z - w.y)
      pos.setXYZ(cursor, v.x + random() * 0.4, v.y, v.z + side * random() * 0.54)
      launch.setXYZW(
        cursor,
        random() * 5 + 0.8,
        contact ? random() * 5.4 - 1 : -0.82,
        side * (0.65 + random() * 4.53),
        w.w,
      )
      cursor = (cursor + 1) % count
    }
  }
  let warm = true
  function update(t: number, pass: Passage) {
    const a = Math.max(0, pass.age)
    const strength = pass.swell
    trough.value.set(
      -10 + 5.6 * a,
      -36 - 2.5 * Math.cos(0.86 * a),
      strength * (16 + 1.65 * Math.sin(2.2 * a)),
      t,
    )
    depth.value = pass.veil
    layer.visible = warm || strength > 0 || (last >= 0 && t - last < 1.5)
    warm = false
    if (strength < 0.65 || pass.age < 0 || t - last < 1 / 42 || a > 5.7) return
    last = t
    mesh.parent!.updateMatrixWorld(true)
    for (let i = 0; i <= 108; i += 3) for (let j = 0; j < 160; j += 16) shed(i * 160 + j, false)
    for (const start of [finStart, finStart + finCount]) {
      for (let i = 0; i <= 60; i += 4) shed(start + i * 24, i >= 44)
    }
    pos.needsUpdate = launch.needsUpdate = true
  }
  return { layer, update, trough, depth }
}
