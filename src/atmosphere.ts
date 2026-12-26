import * as T from 'three'
import { v, Batch, brass, ivory, teal, indigo } from './landmarks/batch'
import type { Exploration } from './simulation'
import { randomStream } from './terrain'
import { waterfall } from './waterfall'
import { eclipseAt } from './tide'
import { pigment } from './surfaces'
import { archipelago } from './archipelago'
import { bubbleStream } from './bubbles'

const { cos, sin, PI } = Math
const vertex = `
varying vec3 worldPos;
void main(){
 vec4 world=modelMatrix*vec4(position,1.);
 worldPos=world.xyz;
 gl_Position=projectionMatrix*viewMatrix*world;
}`
const fragment = `
uniform sampler2D mural;
uniform sampler2D clouds;
uniform float dimSun;
uniform float clock;
varying vec3 worldPos;
void main(){
 vec3 d=normalize(worldPos-cameraPosition);
 float u=atan(d.x,max(.00001,abs(d.z)))/3.14159+.5;
 float h=asin(clamp(d.y,-1.,1.));
 vec2 uv=vec2(u,.252+h*.72+.345*smoothstep(.01,.46,h));
 uv+=smoothstep(.63,.9,uv.y)*.004*vec2(sin(u*31.+clock*.53),sin(h*58.-clock*.32));
 vec3 sky=texture2D(mural,vec2(uv.x,clamp(uv.y,.003,.998))).rgb;
 if(h<-.105){
 vec2 cloudPos=(cameraPosition.xz+d.xz*(cameraPosition.y+39.)/max(.2,-d.y))/167.;
 vec3 bank=texture2D(clouds,vec2(.55,.47)+cloudPos+vec2(clock*.0011,0.)).rgb;
 sky=mix(sky,mix(bank,vec3(.71,.86,1.),.22),smoothstep(.105,.365,-h));
 }
 float t=clock*.17;
 if(h>.17){
 // Two world-space strata. The nearer breakers slide over deep silhouettes as the eye moves.
 vec2 p=cameraPosition.xz+d.xz*((39.-cameraPosition.y)/d.y);
 vec2 q=cameraPosition.xz+d.xz*((59.-cameraPosition.y)/d.y);
 vec2 swell=sin(p.yx*vec2(.13,.076)+t*1.6)+.42*cos(p*.29-t*1.4);
 vec2 shelf=p*.006+vec2(.52,.94)+swell*.004;
 vec3 ocean=texture2D(mural,vec2(shelf.x,.917+.073*sin(8.*shelf.y+t*.14))).rgb;
 vec3 deep=texture2D(mural,vec2(.43+.0042*q.y,.918+.072*sin(q.x*.075-t*.14))).rgb;
 float crest=sin(.147*p.y+.056*p.x+1.75*swell.y+1.2*t);
 float rim=smoothstep(.195,.395,h+.02*crest+.013*swell.x);
 float foam=smoothstep(.85,1.,crest)*smoothstep(.16,.63,ocean.g);
 ocean=mix(ocean,deep,.23)*vec3(.62,1.13,1.08);
 ocean+=vec3(.6,1.,1.)*foam*.54;
 sky=mix(sky,ocean,rim*(.39+.61*smoothstep(.39,.54,h)));
 sky+=vec3(.08,.48,.6)*rim*(1.-rim)*(.26+.67*foam);
 }
 float shaft=atan(d.x-.39*d.y,-d.z+.5*d.y);
 float beams=sin(shaft*34.+t*.2)+.75*sin(shaft*92.-t*.25)+.3*sin(shaft*161.);
 float sun=pow(max(0.,dot(d,normalize(vec3(.67,.71,-1.)))),14.);
 sky+=vec3(.49,.88,.9)*sun*(.22+.085*beams)+vec3(.18,.38,.42)*max(0.,beams)*.04*smoothstep(.01,.35,h);
 sky*=mix(vec3(1.),vec3(.35,.56,.81),dimSun);
 gl_FragColor=vec4(sky,1.);
 #include <colorspace_fragment>
}`
function skyDome(scene: T.Scene) {
  const skyTexture = pigment('sky')
  const uniforms = {
    clock: { value: 0 },
    dimSun: { value: 0 },
    mural: { value: skyTexture },
    clouds: { value: pigment('clouds') },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(235, 38, 26),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      depthWrite: false,
      side: T.BackSide,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = 99
  scene.add(sky)
  return uniforms
}
function veil(scene: T.Scene, x: number, y: number, z: number, w: number, h: number) {
  const uniforms = {
    clock: { value: 0 },
    tint: { value: 0 },
    sky: { value: pigment('sky') },
    wake: { value: new T.Vector3(0, 0, -4) },
    shade: { value: 0 },
    waterline: { value: new T.Vector4(x, z, w, h) },
  }
  const water = new T.CircleGeometry(1, 96)
  const edge = water.getAttribute('position')
  for (let i = 1; i < edge.count; i++) {
    const a = ((i - 1) * 2 * PI) / 96
    const r = 1 + 0.058 * sin(a * 5) + 0.034 * cos(a * 9) + 0.042 * sin(a * 3)
    edge.setXY(i, edge.getX(i) * r, edge.getY(i) * r)
  }
  const sheet = new T.Mesh(
    water,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      transparent: true,
      depthWrite: false,
      fragmentShader: `
    varying vec3 worldPos;uniform float clock;uniform float tint;
    uniform vec4 waterline; uniform vec3 wake; uniform float shade;
    uniform sampler2D sky;
    void main(){
      vec2 p=worldPos.xz;
      vec2 uv=(p-waterline.xy)/waterline.zw;
      vec3 eye=normalize(cameraPosition-worldPos);
      float r=length(uv);
      vec2 drift=sin(p*vec2(4.1,5.23)+p.yx*1.97+clock*.49);
      vec2 waves=sin(p*vec2(12.,23.)+sin(p.yx*14.+clock*.9)+clock*.83+.79*drift);
      vec2 n=waves*.014+.009*cos(56.*r-clock*3.);
      vec2 offset=p-wake.xy;
      float d=length(offset);
      float age=clock-wake.z;
      float rings=sin(41.*d-age*52.)*(1.-smoothstep(.0,.38,abs(d-1.3*age)))*(1.-smoothstep(.3,1.48,age));
      n+=offset/max(.01,d)*.038*rings;
      vec3 mirror=texture2D(sky,vec2(.5-.39*eye.x,.39+.53*eye.y)+n).rgb;
      float shine=pow(max(0.,1.-abs(.63*waves.x+.37*waves.y)),9.);
      float wavelet=smoothstep(.945,1.,sin(44.*r-clock*2.+.65*waves.x));
      vec3 deep=mix(vec3(.003,.075,.15),vec3(.05,.63,.78),shine*.43+.25*r);
      float edge=smoothstep(.68,1.,r);
      vec3 c=mix(deep,mirror,.07+.54*tint+.24*edge);
      float rim=smoothstep(.79,.98,r+.041*drift.y);
      c+=vec3(.61,.85,.93)*(.16*shine+wavelet*(.052+.27*edge)+.28*rim*(.64+.36*waves.x));
      c*=mix(vec3(1.),vec3(.35,.63,.83),shade);
      c+=vec3(.36,.84,1.)*(.19*max(0.,rings)+.08*shine);
      gl_FragColor=vec4(c,.87-.53*edge);
      #include <colorspace_fragment>
    }`,
    }),
  )
  sheet.rotation.x = -PI / 2
  sheet.position.set(x, y, z)
  sheet.scale.set(w, h, 1)
  scene.add(sheet)
  return uniforms
}

// Keep small airborne motes separate from the liquid shader.
function cascade(scene: T.Scene, a: T.Vector3, b: T.Vector3, radius: number, n: number, color: number) {
  const seed = randomStream(n + 12)
  const dots = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { tint: { value: new T.Color(color) } },
      vertexShader: `
        varying vec2 local;
        varying float fade;
        void main(){
          vec4 center=modelViewMatrix*instanceMatrix[3];
          local=position.xy;
          fade=smoothstep(.55,2.2,-center.z);
          center.xy+=local*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
          gl_Position=projectionMatrix*center;
        }`,
      fragmentShader: `
        varying vec2 local;
        varying float fade;
        uniform vec3 tint;
        void main(){
          float r=length(local);
          float rim=smoothstep(.48,.81,r);
          float spark=1.-smoothstep(.05,.36,length(local-vec2(.33,.47)));
          float alpha=(1.-smoothstep(.12,1.,r))*.78+spark;
          vec3 c=mix(tint,vec3(1.,.92,.72),max(spark,rim*.65));
          gl_FragColor=vec4(c,fade*min(1.,alpha));
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
    }),
    n,
  )
  dots.frustumCulled = false
  const item = new T.Object3D()
  const starts = Array.from({ length: n }, () => [
    seed(),
    seed() * PI * 2,
    seed() * radius,
    0.012 + seed() ** 3 * 0.046,
    seed() * 0.18 + 0.08,
  ])
  scene.add(dots)
  return (t: number, on: boolean) => {
    dots.visible = on
    if (!on) return
    starts.forEach(([u, phi, r, s, rate], i) => {
      const f = (u + t * rate) % 1,
        l = phi + t * 0.65 + f * 2.5
      item.position.lerpVectors(a, b, f)
      item.position.x += r * cos(l)
      item.position.z += r * sin(l)
      const size = s * (0.35 + 0.65 * sin(f * PI))
      item.scale.set(size, size * (i % 6 ? 1.12 : 2.3), size)
      item.updateMatrix()
      dots.setMatrixAt(i, item.matrix)
    })
    dots.instanceMatrix.needsUpdate = true
  }
}

function silhouette(scene: T.Scene, size: number, clock?: { value: number }) {
  const outline = new T.Shape()
  outline.moveTo(1.48, 0)
  outline.bezierCurveTo(1.48, 0.22, 1.17, 0.39, 0.59, 0.38)
  outline.bezierCurveTo(0.35, 0.49, -0.14, 1.16, -0.67, 1.06)
  outline.bezierCurveTo(-0.38, 0.94, -0.2, 0.55, -0.04, 0.37)
  outline.bezierCurveTo(-0.6, 0.34, -1.06, 0.1, -1.43, 0.09)
  outline.bezierCurveTo(-1.6, 0.45, -1.83, 0.51, -2.16, 0.55)
  outline.bezierCurveTo(-1.94, 0.34, -2, 0.16, -1.81, 0)
  outline.bezierCurveTo(-2, -0.16, -1.94, -0.34, -2.16, -0.55)
  outline.bezierCurveTo(-1.83, -0.51, -1.6, -0.45, -1.43, -0.09)
  outline.bezierCurveTo(-1.06, -0.1, -0.6, -0.34, -0.04, -0.37)
  outline.bezierCurveTo(-0.2, -0.55, -0.38, -0.94, -0.67, -1.06)
  outline.bezierCurveTo(-0.14, -1.16, 0.35, -0.49, 0.59, -0.38)
  outline.bezierCurveTo(1.17, -0.39, 1.48, -0.22, 1.48, 0)
  const geometry = new T.ShapeGeometry(outline, 20).rotateX(-PI / 2)
  const material = clock
    ? new T.ShaderMaterial({
        uniforms: { clock },
        transparent: true,
        depthWrite: false,
        vertexShader: `
      varying vec2 p;
      uniform float clock;
      void main(){
        p=position.xz;
        vec3 q=position;
        q.z+=.024*sin(p.x*13.+clock*2.)+.065*sin(p.x*3.-clock*2.1);
        q.x+=.021*cos(p.y*17.+clock*1.6);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
      }`,
        fragmentShader: `
      varying vec2 p;
      uniform float clock;
      void main(){
        float glint=pow(.5+.5*sin(18.*p.x+3.*cos(p.y*11.+clock)+clock*1.7),9.);
        vec3 blue=mix(vec3(.003,.02,.085),vec3(.05,.4,.57),smoothstep(.14,.65,abs(p.y))+.18*glint);
        gl_FragColor=vec4(blue,.76-.26*glint);
        #include <colorspace_fragment>
      }`,
      })
    : new T.MeshBasicMaterial({ color: 0xffedaf })
  const m = new T.Mesh(geometry, material)
  m.renderOrder = 1
  m.scale.setScalar(size)
  scene.add(m)
  return m
}
function smallLife(scene: T.Scene) {
  const birds = new Batch()
  for (let i = 0; i < 18; i++) {
    const x = birds.random() * 42 - 21,
      y = birds.random() * 6,
      z = birds.random() * 14 - 7
    for (const dir of [1, -1])
      birds.face(
        ivory,
        v(x, y, z),
        v(x + 0.4 * dir, y + 0.17, z),
        v(x + 0.7 * dir, y + 0.16, z + 0.1),
        v(x, y, z + 0.19),
      )
  }
  const flock = birds.mesh('海鸥')
  const school = new Batch()
  for (let i = 0; i < 65; i++) {
    const u = school.random(),
      x = u * 28 - 19,
      y = 2.6 * sin(5 * u) + school.random() * 4
    const z = school.random() * 9,
      r = 0.45 + school.random() * 0.73
    school.oval(teal, v(x, y, z), r, r * 0.255, r * 0.21, true)
    for (const side of [-1, 1]) {
      school.face(teal, v(x - r * 0.65, y, z), v(x - r * 1.55, y + side * r * 0.39, z), v(x - r * 1.21, y, z))
    }
  }
  const herring = school.mesh(
    '悬海 · 青鲱',
    new T.MeshBasicMaterial({
      color: 0x005076,
      transparent: true,
      opacity: 0.46,
      side: T.DoubleSide,
      depthWrite: false,
      fog: false,
    }),
  )
  herring.castShadow = false
  scene.add(herring)
  scene.add(flock)
  const wing = flock.geometry.getAttribute('position')
  const rest = wing.clone()
  flock.castShadow = false
  const b = new Batch()
  for (let i = 0; i < 4; i++) {
    const x = -19.45 + i * 0.95,
      z = 1.1 + 0.4 * sin(i * 3.8)
    b.oval(0xf27937, v(x, 3.24, z), 0.19, 0.16, 0.14, true)
    b.oval(0xf3ae68, v(x, 3.3, z - 0.08), 0.18, 0.21, 0.13)
    for (const s of [1, -1]) {
      b.oval(indigo, v(x + 0.066 * s, 3.35, z + 0.108), 0.031)
      b.rod(0xd65b29, v(x + s * 0.12, 3.25, z), v(x + s * 0.22, 3.46, z), 0.027)
      b.oval(0xf7913c, v(x + s * 0.22, 3.47, z), 0.07)
      for (let j = 0; j < 3; j++)
        b.rod(0xf7784b, v(x + s * 0.12, 3.2, z), v(x + s * (0.21 + 0.055 * j), 3.04, z + 0.08 * j), 0.021)
    }
    b.oval(0x85faff, v(x, 3.58, z), 0.183, 0.183, 0.183, true)
    b.loop(brass, v(x, 3.57, z), 0.178, 0.016)
  }
  const crabs = b.mesh('提灯的小客')
  scene.add(crabs)
  const fish = new Batch()
  for (let i = 0; i < 13; i++) {
    const x = fish.random() * 3 - 1.5,
      z = fish.random() * 2 - 1,
      y = fish.random() * 0.2
    fish.oval(0x8dffe8, v(x, y, z), 0.174, 0.057, 0.047, true)
    fish.oval(0x29878b, v(x, y + 0.04, z), 0.122, 0.018, 0.023)
    for (const d of [-1, 1]) {
      fish.oval(0x093553, v(x + 0.103, y + 0.02, z + d * 0.031), 0.012)
      const tail = (u: number) =>
        v(x - 0.15 - 0.092 * u, y + d * (0.018 + 0.066 * u * u), z + 0.012 * sin(u * PI))
      const fin = (u: number) =>
        v(x + 0.042 - 0.132 * u, y - 0.048 * u, z + d * (0.035 + 0.057 * sin(u * 1.8)))
      for (let j = 0; j < 8; j++) {
        const u = j / 8,
          next = (j + 1) / 8
        fish.face(0xffed90, tail(u), tail(next), v(x - 0.19, y, z))
        fish.face(0x52c2d1, fin(u), fin(next), v(x - 0.06, y, z))
      }
    }
  }
  const shoal = fish.mesh(
    '玻璃鱼',
    new T.MeshPhongMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.87,
      shininess: 78,
      specular: 0x80eeff,
    }),
  )
  shoal.castShadow = false
  shoal.renderOrder = 2
  scene.add(shoal)
  // The first draw is under the title. Submit the transparent fish once there
  // so the driver can prepare both sides of this material before discovery.
  let firstDraw = true
  return (s: Exploration) => {
    herring.position.set(-38 + 26 * sin(s.t * 0.063), 35 + 1.4 * sin(s.t * 0.41), -52 - 26 * cos(s.t * 0.063))
    herring.rotation.y = -s.t * 0.063
    flock.position.set(21 * sin(s.t * 0.062), 6 + sin(s.t * 0.6), -34 + 7 * cos(s.t * 0.1))
    const scatter = s.passage.swell * (1 - s.passage.shade * 0.36)
    flock.position.y += scatter * 5.3
    flock.scale.x = 1 + scatter * 0.69
    flock.rotation.y = s.t * 0.119 + scatter * 0.32
    for (let j = 0; j < wing.count; j += 4) {
      const flap = sin(s.t * 5.7 + Math.floor(j / 8) * 2.19)
      wing.setY(j + 1, rest.getY(j + 1) + flap * 0.123)
      wing.setY(j + 2, rest.getY(j + 2) + flap * 0.36)
    }
    wing.needsUpdate = true
    crabs.position.y = 0.035 * sin(s.t * 4)
    shoal.position.set(34, 0.22 + 0.12 * sin(s.t), -6)
    shoal.rotation.y = s.t * 0.62
    shoal.frustumCulled = !firstDraw
    shoal.visible = firstDraw || s.book.data.ids.includes(9)
    shoal.material.opacity = firstDraw ? 0 : 0.87
    firstDraw = false
  }
}
function windFeather(scene: T.Scene) {
  const shape = new Batch()
  const spine = (u: number) => v(1.58 * (u - 0.5), 0.18 * sin(PI * u) + 0.08 * u, 0.09 * sin(PI * 2 * u))
  const vane = (u: number, side: number) => {
    const w = Math.pow(Math.max(0, sin(PI * u)), 0.68) * (0.26 - 0.095 * u)
    return spine(u).add(v(0.44 * w, side * w * (side > 0 ? 1 : 0.76), -0.31 * w))
  }
  for (let j = 0; j < 28; j++) {
    const a = j / 28,
      b = (j + 1) / 28
    const start = spine(a),
      tip = spine(b)
    shape.rod(0xffcd77, start, tip, 0.016 - 0.011 * a, 5, 0.016 - 0.011 * b)
    for (const side of [-1, 1]) {
      const notch = (j === 8 && side === 1) || (j === 18 && side === -1) || j === 22
      const color = side === 1 ? (j % 3 ? 0xfff5ce : 0xffebad) : j % 3 ? 0x97e8eb : 0xcaf8ed
      shape.face(color, start, tip, vane(b, side), vane(a + (notch ? 0.027 : 0.002), side))
    }
  }
  shape.rod(brass, spine(0).add(v(-0.24, -0.105, 0)), spine(0), 0.013)
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  })
  const mesh = shape.mesh('风羽', material)
  mesh.castShadow = mesh.receiveShadow = false
  scene.add(mesh)
  let last = 0
  material.opacity = 0
  return (s: Exploration) => {
    const t = s.t,
      dt = Math.max(0, t - last)
    last = t
    material.opacity = T.MathUtils.clamp(material.opacity + dt * (s.windFeather ? 4 : -3), 0, 1)
    mesh.visible = material.opacity > 0
    mesh.position.set(10.7 + 0.67 * sin(t), 11.25 + 0.33 * sin(t * 1.4), -21.4 + 0.28 * cos(t))
    mesh.rotation.set(0.25 * sin(2.7 * t), 0.34 * sin(t * 1.63), 0.28 + 0.14 * sin(2.1 * t))
  }
}

export function ambience(scene: T.Scene) {
  scene.background = new T.Color(0x8ed7f7)
  scene.fog = new T.FogExp2(0xa4dcf5, 0.0108)
  const hemisphere = new T.HemisphereLight(0xedf6ff, 0xb6bed8, 1.66)
  const sunlight = new T.DirectionalLight(0xffebc9, 3.48)
  sunlight.position.set(33.5, 35.5, -50)
  const bounce = new T.DirectionalLight(0xffdebb, 0.69)
  bounce.position.set(-17, 14, 30)
  scene.add(bounce)
  sunlight.target.position.set(0, 0, 0)
  sunlight.castShadow = true
  Object.assign(sunlight.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 115 })
  sunlight.shadow.mapSize.set(2048, 2048)
  sunlight.shadow.normalBias = 0.027
  sunlight.shadow.bias = -0.00028
  const blue = new T.PointLight(0x30e9ff, 31, 14)
  blue.position.set(34, 2.9, -5)
  scene.add(hemisphere, sunlight, sunlight.target, blue)
  const { clock, dimSun: skyShade } = skyDome(scene),
    puddle = veil(scene, 0, 0.059, 15, 1.56, 1.04),
    pond = veil(scene, 34, 0.07, -6, 3.1, 2.45)
  const ripple = silhouette(scene, 0.59, clock),
    mother = silhouette(scene, 0.75, clock),
    calf = silhouette(scene, 0.31, clock)
  const fall = waterfall(scene)
  const islands = archipelago(scene)
  const life = smallLife(scene)
  const drops = bubbleStream(scene, v(1, 1, -19), v(11.8, 16, -20.1), 1.52, 430, true)
  const foam = bubbleStream(scene, v(31, 0, -2), v(31, 4.5, -2), 2, 98)
  const rain = bubbleStream(scene, v(16, 8, -11), v(16, 16, -11), 2.6, 225, true)
  const below = bubbleStream(scene, v(0, -2.6, -11.7), v(0, 2, -11.7), 1.4, 60)
  const pollen = cascade(scene, v(-7, 1, -3.5), v(-10, 4, -1), 2, 82, 0xffdf58)
  const mote = cascade(scene, v(0, 0, 10), v(-1, 6, 13), 14, 240, 0xfffacc)
  const shells = cascade(scene, v(34, 0.3, -8), v(34, 3, -10), 1.35, 26, 0xffec97)
  const rings = new T.Mesh(
    new T.RingGeometry(0.95, 1, 100),
    new T.MeshBasicMaterial({ color: 0xffeda8, side: T.DoubleSide, transparent: true }),
  )
  rings.rotation.x = PI * 0.5
  rings.position.set(-18, 32, -7)
  scene.add(rings)
  const feather = windFeather(scene)
  const seal = silhouette(scene, 0.33)
  seal.position.set(-19.25, 3.08, -7.88)
  const petals = cascade(scene, v(-9, 3.52, 3.4), v(-2, 1.2, 3.2), 0.64, 64, 0xffce6c)
  return (s: Exploration) => {
    const t = s.t
    clock.value = puddle.clock.value = pond.clock.value = t
    blue.intensity = 28 + 4 * sin(t * 2)
    ripple.position.set(0.76 * Math.tanh(s.whale.x / 17), 0.092, 15)
    ripple.visible = s.phase > 2 && s.phase < 13
    mother.position.set(34 + 0.36 * sin(0.82 * t), 0.11, -6.75 + 0.18 * cos(t))
    calf.position.set(34.5 + 0.42 * sin(0.82 * t - 0.54), 0.11, -5.32 + 0.21 * cos(t - 0.7))
    mother.visible = calf.visible = s.tide > 0
    puddle.tint.value = 0.68 + 0.16 * sin(t)
    life(s)
    drops(s, s.liftActive || s.traversal?.kind === 'lift')
    foam(s)
    rain(s)
    below(s)
    pollen(t, true)
    mote(t, true)
    shells(t, true)
    rings.visible = s.halo > 0
    rings.scale.setScalar(1 + (6 - s.halo) * 4)
    rings.material.opacity = s.halo / 6
    feather(s)
    fall(s)
    const eclipse = Math.max(eclipseAt(s.phase), s.passage.shade * 0.91)
    for (const pool of [puddle, pond]) {
      pool.shade.value = eclipse
      const { x, z } = s.player,
        bounds = pool.waterline.value
      if (
        s.grounded &&
        s.speed > 0.16 &&
        t - pool.wake.value.z > 0.42 &&
        Math.hypot((x - bounds.x) / bounds.z, (z - bounds.y) / bounds.w) < 1.1
      )
        pool.wake.value.set(x, z, t)
    }
    sunlight.intensity = 3.48 - 2.34 * eclipse
    bounce.intensity = 0.66 - 0.39 * eclipse
    hemisphere.intensity = 1.55 - 0.27 * eclipse
    hemisphere.color.setRGB(0.73 - 0.36 * eclipse, 0.88 - 0.24 * eclipse, 1)
    skyShade.value = eclipse
    islands(t, eclipse)
    seal.visible = s.near(-20, -8, 2.5, 3) && s.see(14, -23)
    petals(t, s.near(-9, 3.4, 7, 3) && s.book.data.ids.includes(11))
  }
}
