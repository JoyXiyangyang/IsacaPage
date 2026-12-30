import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { randomStream, smooth } from '../terrain'
import { bloom, ground, ledge, shore, type Bay } from './bay'
import { color, cos, instances, join, pipe, place, sheet, sin, solid, tau, type P } from './forms'

const noise = `
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float n(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
}
`

function heavens(scene: T.Scene, stars: T.Texture) {
  const mat = new T.ShaderMaterial({
    uniforms: { stars: { value: stars } },
    depthWrite: false,
    side: T.BackSide,
    vertexShader: `varying vec3 ray;
  void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+ray,1.);}`,
    fragmentShader: `varying vec3 ray;uniform sampler2D stars;
  ${noise}
  void main(){
   vec3 d=normalize(ray);
   vec2 uv=vec2(atan(d.x,-d.z)*.3183099+.50,.16+asin(d.y)*.53);
   vec3 sky=texture2D(stars,uv).rgb*1.47+vec3(.007,.009,.025);
   vec3 p=normalize(vec3(.54,.045,-1.));
   float r=.285;
   float dp=dot(d,p);
   float h=dp*dp+r*r-1.;
   vec3 axis=normalize(vec3(.334,.92,.308));
   float t=dot(axis,p)/dot(axis,d);
   float ring=length(t*d-p)/r;
   if(t>0.&&ring>1.22&&ring<2.17){
    float dust=.25+.064*sin(81.*ring)+.027*sin(135.*ring)+.077*sin(49.*ring);
    dust*=(1.-smoothstep(1.96,2.17,ring))*smoothstep(1.22,1.44,ring);
    dust*=1.-.9*(1.-smoothstep(.018,.032,abs(ring-1.76)));
    sky+=vec3(.49,.31,.48)*dust;
   }
   if(dp>0.){
    float edge=abs(sqrt(max(0.,1.-dp*dp))-r);
    if(h>0.){
     vec3 N=(d*(dp-sqrt(h))-p)/r;
     vec2 xy=vec2(N.x*4.,dot(N,axis)*36.);
     float f=n(xy*.38)+.6*n(xy)+.3*n(xy*3.2)+.13*n(xy*10.)+.07*n(xy*23.);
     float sun=clamp(dot(N,normalize(vec3(-.7,.69,-.15))),0.,1.);
     vec3 gas=mix(vec3(.055,.03,.127),vec3(.39,.241,.448),sun*sun);
     sky=gas*(.64+.39*f)+vec3(.08,.07,.155)*pow(1.-sqrt(h)/r,3.);
    }
    sky+=vec3(.58,.51,.94)*(.55*exp(-600.*edge)+.14*exp(-75.*edge));
   }
   float moon=distance(d,normalize(vec3(.287,.355,-1.)));
   sky+=vec3(1.,.44,.56)*(.13*exp(-50.*moon)+3.*(1.-smoothstep(.017,.018,moon))*smoothstep(.017,.018,distance(d,normalize(vec3(.282,.36,-1.)))));
   float haze=exp(-max(d.y,0.)*12.);
   sky=mix(sky,vec3(.225,.238,.492),haze*.95);
   gl_FragColor=vec4(sky,1.);
  }`,
  })
  const sky = place(scene, new T.Mesh(new T.SphereGeometry(176, 64, 36), mat))
  sky.renderOrder = -100
  sky.frustumCulled = false
}
function pool(scene: T.Scene) {
  const water = new Reflector(new T.PlaneGeometry(160, 160), {
    textureWidth: 1280,
    textureHeight: 720,
    multisample: 0,
    clipBias: 0.001,
    shader: {
      uniforms: {
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        color: { value: null },
        time: { value: 0 },
        echo: { value: 0 },
      },
      vertexShader: `uniform mat4 textureMatrix;varying vec4 coord;varying vec3 w;
 void main(){w=(modelMatrix*vec4(position,1.)).xyz;coord=textureMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `
 uniform sampler2D tDiffuse;uniform float time,echo;varying vec4 coord;varying vec3 w;
 ${noise}
 void main(){
 vec2 p=w.xz;
 vec3 eye=normalize(cameraPosition-w);
 float t=time*.48;
 vec2 uv=coord.xy/coord.w;
 vec2 m=p*vec2(2.3,12.);
 float a=n(m+vec2(t,t*2.))-.5;
 float b=n(m*.47-vec2(t,t*1.2))-.5;
 float dist=length(p-vec2(-.65,-4.75));
 float pulse=(sin(dist*13.-echo*16.)+sin(dist*20.-echo*23.))*exp(-pow(abs(dist-echo*1.55)*1.7,2.))*step(echo,6.);
 uv+=vec2(a*.002,(a*.009+b*.013+pulse*.003));
 vec3 reflection=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
 float fresnel=pow(1.-abs(eye.y),3.);
 vec3 c=mix(vec3(.012,.039,.085),reflection*vec3(.83,.85,.97),.54+.44*fresnel);
 c+=vec3(.08,.11,.21)*pow(max(0.,a+b+.05),6.)+.055*abs(pulse);
 gl_FragColor=vec4(c,1.);
 }`,
    },
  })
  water.name = '湾水'
  water.rotation.x = -Math.PI / 2
  scene.add(water)
  const u = (water.material as T.ShaderMaterial).uniforms
  return (s: Bay) => {
    u.time.value = s.time
    u.echo.value = s.age
  }
}

export async function world(scene: T.Scene) {
  const loader = new T.TextureLoader()
  const [stars, slate] = await Promise.all([
    loader.loadAsync(new URL('./cosmos.png', import.meta.url).href),
    loader.loadAsync(new URL('./slate.png', import.meta.url).href),
  ])
  stars.colorSpace = slate.colorSpace = T.SRGBColorSpace
  stars.wrapS = T.RepeatWrapping
  slate.wrapS = slate.wrapT = T.MirroredRepeatWrapping
  slate.anisotropy = 8
  const env = stars.clone()
  env.mapping = T.EquirectangularReflectionMapping
  scene.environment = env
  scene.environmentIntensity = 0.67
  heavens(scene, stars)
  scene.fog = new T.FogExp2(0x606da7, 0.026)
  place(scene, new T.HemisphereLight(0xb0bffc, 0x565393, 1.15))
  const moon = place(scene, new T.DirectionalLight(0xd0dbff, 2.4), -6, 13, -9)
  moon.castShadow = true
  moon.shadow.mapSize.set(2048, 2048)
  Object.assign(moon.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 0.2, far: 45 })
  moon.shadow.normalBias = 0.019
  moon.shadow.bias = -0.00011
  moon.shadow.radius = 2
  place(scene, new T.DirectionalLight(0xf7d3c5, 0.86), 4, 4, 7)
  const wave = pool(scene)
  const rock = new T.MeshStandardMaterial({
    map: slate,
    bumpMap: slate,
    bumpScale: 0.008,
    roughness: 0.43,
    color: 0xbac9f6,
    side: T.DoubleSide,
  })
  // The same local heights control footing and the soft occlusion along the bank.
  const terrain = sheet(306, 460, (u, v) => {
    const x = u * 27 - 22,
      z = 22.5 - v * 45
    return [x, ground(x, z), z]
  })
  const tones = []
  for (let i = 0; i < terrain.attributes.position.count; i++) {
    const a = terrain.attributes.position,
      x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i)
    const slope =
      ground(x + 0.32, z) + ground(x - 0.32, z) + ground(x, z - 0.32) + ground(x, z + 0.32) - 4 * y
    const lichen = smooth(0.08, 0.98, sin(x * 1.1 + z * 0.8) * cos(z * 1.42) + 0.6 * sin(x * 3 - 0.78 * z))
    const v = color(0xb9caff)
      .lerp(color(0x859961), lichen * 0.91)
      .multiplyScalar(Math.max(0.24, 0.74 - slope))
    tones.push(...v.toArray())
  }
  terrain.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  const bank = rock.clone()
  bank.vertexColors = true
  bank.bumpScale = 0.079
  bank.roughness = 0.54
  const uv = terrain.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8.6, uv.getY(i) * 14)
  solid(scene, terrain, bank)
  const slab = new RoundedBoxGeometry(ledge.rx * 2, 0.94, ledge.rz * 2, 9, 0.19)
  const lip = slab.getAttribute('position')
  for (let i = 0; i < lip.count; i++) {
    const x = lip.getX(i),
      y = lip.getY(i),
      z = lip.getZ(i)
    lip.setXYZ(
      i,
      x + 0.038 * sin(7 * y + 3 * z),
      y + 0.026 * sin(4 * x + z) + 0.012 * cos(13 * x),
      z + 0.037 * cos(6 * x - 7 * y),
    )
  }
  slab.computeVertexNormals()
  solid(scene, slab, rock, ledge.x, ledge.top - 0.47, 0)
  const rng = randomStream(328)
  for (let k = 0; k < 4; k++) {
    const g = new T.SphereGeometry(1, 24, 14)
    const a = g.getAttribute('position')
    for (let j = 0; j < a.count; j++) {
      const x = a.getX(j),
        y = a.getY(j),
        z = a.getZ(j)
      const f = 1 + 0.084 * sin(x * 5.8 + z * 3.4 + k) + 0.035 * sin(y * 13 + z * 6.7 + k)
      a.setXYZ(j, x * f, Math.sign(y) * Math.pow(Math.abs(y), 0.55) * f + sin(x * 7 + z) * 0.041, z * f)
    }
    g.computeVertexNormals()
    const stones: number[][] = []
    for (let i = 0; i < 185; i++) {
      const z = rng() * 31 - 16,
        x = i < 90 ? shore(z) + rng() * 0.76 - 0.58 : -1 - rng() * 12
      const w = 0.04 + Math.pow(rng(), 3) * (i < 90 ? 0.6 : 0.39)
      stones.push([
        x,
        ground(x, z) - 0.04,
        z,
        w,
        w * (i < 90 ? 0.56 : 0.24),
        w * (rng() * 0.4 + 0.44),
        rng() * tau,
        0xd8deeb,
      ])
    }
    for (let i = 0; i < 88; i++) {
      const theta = rng() * tau,
        r = 17 + rng() * 36
      const x = sin(theta) * r,
        z = cos(theta) * r
      if (x > 0 && x < 18 && z < 0 && z > -24) continue
      const w = 1.7 + rng() * 6
      stones.push([x, -0.48, z, w, (1.35 + rng() * 3.1) * (r / 32), w * 0.88, theta, 0x8894cf])
    }
    instances(scene, g, rock, stones, true)
  }
  // Interlocking exposed roots spanning the channel.
  const roots: T.BufferGeometry[] = []
  for (let i = 0; i < 17; i++) {
    const path: P[] = []
    for (let j = 0; j <= 20; j++) {
      const u = j / 20
      path.push([
        -2 + u * 24 + cos(i + u * 11) * 1.6,
        -2 + (7.6 + sin(i * 13) * 0.85) * sin(u * Math.PI) ** 0.77 + cos(u * 16 + i) * 0.37,
        -13 + sin(i + u * 8) * 1.55 + 2.8 * u,
      ])
    }
    roots.push(pipe(path, 0.17 + rng() * 0.47, 10, 65))
  }
  const rootMat = rock.clone()
  const bridge = join(roots)
  const tex = bridge.getAttribute('uv')
  for (let i = 0; i < tex.count; i++) tex.setX(i, tex.getX(i) * 5)
  solid(scene, bridge, rootMat)
  const moss: T.BufferGeometry[] = []
  for (let j = 0; j < 93; j++) {
    const u = 0.05 + rng() * 0.84,
      x = -2 + u * 24,
      y = -1.4 + 7.6 * sin(u * Math.PI) ** 0.77,
      z = -12 + u * 2.8
    const length = 1.3 + rng() ** 3 * 4
    moss.push(
      pipe(
        [
          [x, y, z],
          [x + 0.18, y - 0.55 * length, z + 0.1],
          [x + 0.12, y - length, z],
        ],
        0.012 + rng() * 0.044,
        4,
        6,
      ),
    )
  }
  solid(scene, join(moss), new T.MeshStandardMaterial({ color: 0x29364b }))
  const light = place(scene, new T.PointLight(0xffc46b, 2, 5), bloom.x, 1.15, bloom.z)
  return (s: Bay) => {
    wave(s)
    light.intensity = 3.2 + 3 * smooth(0.58, 1.73, s.age) * smooth(4.2, 2.14, s.age)
  }
}
