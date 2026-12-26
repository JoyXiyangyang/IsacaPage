import * as THREE from 'three'
import { finish } from './batch.ts'
import { pigment as texture } from '../surfaces'

export const breeze = { value: new THREE.Vector3() }

// Seamless patches at three scales, plus dry-brush flecks. One tiny linear map is
// shared by all the landmarks. Rotating and stretching its UVs gives timber grain.
function pigment() {
  const size = 256
  let seed = 37289
  const noise = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const samples = Array.from({ length: size * size }, noise)
  const sample = (x: number, y: number, scale: number) => {
    const a = Math.floor(x),
      b = Math.floor(y)
    const at = (i: number, j: number) => samples[(i % scale) + (j % scale) * size]
    const t = x - a
    const lo = at(a, b) * (1 - t) + at(a + 1, b) * t
    const hi = at(a, b + 1) * (1 - t) + at(a + 1, b + 1) * t
    return lo + (hi - lo) * (y - b)
  }
  const data = new Uint8Array(4 * size * size)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = i / size,
        y = j / size
      const smudge = sample(5 * x, 5 * y, 5)
      const stroke = sample(21 * x, 21 * y + 0.7 * smudge, 21)
      const dust = sample(65 * x, 65 * y, 65)
      const t = 166 + 38 * smudge + 22 * stroke + 19 * dust + 10 * noise()
      const c = Math.floor(t - (dust < 0.124 ? 27 : 0))
      data.set([c, c, c, 255], 4 * (j * size + i))
    }
  const map = new THREE.DataTexture(data, size, size)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.generateMipmaps = map.needsUpdate = true
  const result = new THREE.MeshPhongMaterial({
    map,
    color: new THREE.Color(1.19, 1.19, 1.19),
    vertexColors: true,
    side: THREE.DoubleSide,
    specular: 0x252a2c,
    shininess: 18,
  })
  const timber = texture('timber'),
    cliff = texture('basalt')
  result.onBeforeCompile = (shader) => {
    shader.uniforms.timber = { value: timber }
    shader.uniforms.basalt = { value: cliff }
    shader.uniforms.breeze = breeze
    shader.vertexShader =
      'attribute vec3 fiber; varying vec3 vFiber; attribute float flutter; uniform vec3 breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vFiber=fiber;
      if(flutter>0.001){
        float gust=breeze.z*(1.-smoothstep(2.,19.,abs(position.x-breeze.y-.24*position.z)));
        float wind=(.20+gust)*sin(position.x*.84+position.z*1.15-breeze.x*3.67);
        if(flutter<1.5) {
          transformed.xz+=vec2(.089,.044)*wind*flutter;
        } else if(flutter<2.5){
          float hem=1.-smoothstep(5.47,6.12,position.y);
          transformed.y+=hem*wind*.092;
          transformed.xz+=hem*vec2(.069,.051)*wind;
        } else {
          // Stay on the ray used by the three-sail puzzle, including its stitches.
          float loose=sin(3.14159*clamp(mod(position.x-14.,5.)/4.93,0.,1.));
          transformed+=(position-vec3(15.,17.45,-19.4))*(.007*loose*wind);
        }
      }`,
      )
    // On oblique walls the PCF taps reach farther up the sun-facing plane.
    // Bias the receiver for that footprint, without moving any shadow caster.
    shader.vertexShader = shader.vertexShader.replace(
      '#include <shadowmap_vertex>',
      `
      #include <shadowmap_vertex>
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        vec3 sunDir=normalize(mat3(viewMatrix)*vec3(.67,.71,-1.));
        float incidence=abs(dot(normalize(normalMatrix*normal),sunDir));
        float wallBias=.00090*(1.-smoothstep(.32,.87,incidence));
        vDirectionalShadowCoord[0].z-=flutter>2.5 ? .00095 : wallBias;
      #endif
    `,
    )
    shader.fragmentShader =
      'uniform sampler2D timber,basalt; varying vec3 vFiber;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec3 grain=texture2D(timber,vFiber.xy).rgb;
        vec3 lime=texture2D(basalt,mat2(1.53,.32,-.28,1.75)*vMapUv+vec2(.369,.12)).rgb;
        vec3 streak=vec3(.56+1.29*grain.r,.59+1.21*grain.r,.61+1.19*grain.r);
        vec3 plaster=mix(vec3(.888,.92,.952),vec3(1.08,1.04,.976),smoothstep(.06,.50,lime.g));
        float wear=smoothstep(.45,.76,lime.r);
        vec3 clay=mix(vec3(.82,.63,.58),vec3(1.36,1.18,1.09),lime.r*1.95);
        vec3 fabric=vec3(.94,.93,.89)+.24*grain.g;
        float kind=vFiber.z;
        vec3 wash=mix(plaster,streak,min(1.,kind));
        if(kind>1.05 && kind<1.5) {
          // vMapUv contains distances on the plank. The seam and nail stain
          // remain attached to the wood as the walkway curves.
          float joint=abs(fract(vMapUv.y)-.5);
          float along=abs(vMapUv.x);
          float ironSpot=1.-smoothstep(.022,.124,length(vec2(.36*joint,(along-.82)*2.0)));
          float edge=smoothstep(.36,.48,joint);
          float gloss=1.-smoothstep(.12,.71,along+.15*lime.r);
          wash=streak*mix(vec3(.82,.73,.67),vec3(1.21,1.14,1.03),gloss);
          wash*=1.-.25*edge-.43*ironSpot;
        }
        if(kind>1.5) wash=fabric;
        if(kind>2.5) wash=clay;
        if(kind>3.5) wash=mix(vec3(.72,.77,.82),vec3(1.23,1.11,.86),smoothstep(.15,.48,lime.r));
        if(kind>4.5 && kind<5.5){
          float turn=vFiber.x;
          float strand=cos(6.283185*turn)*(1.-smoothstep(.17,.49,fwidth(turn)));
          wash=(vec3(.85,.78,.68)+.61*grain.g)*(1.+.29*strand-.11*strand*strand);
        }
        if(kind>2.1 && kind<2.4){
          vec2 cut=vFiber.xy;
          float pull=(1.-cut.x)*(.48+.52*abs(cut.y));
          float pleat=sin(cut.y*35.+6.*cut.x+1.25*sin(7.*cut.x));
          float hem=smoothstep(.88,.985,abs(cut.y));
          wash*=1.+pull*(.105*pleat+.047*cos(cut.y*16.-cut.x*7.))-.15*hem;
        }
        if(kind>5.5) wash=mix(vec3(.73,.82,.91),vec3(1.26,1.16,1.04),smoothstep(.065,.56,lime.g));
        if(kind>6.5) wash=vec3(.95,1.04,.92);
        diffuseColor.rgb*=wash;
        diffuseColor.rgb+=wear*vec3(.054,.046,.036);
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        float rim=(1.-facing)*(1.-facing);
        if(kind>1.05 && kind<1.5){
          float worn=1.-smoothstep(.13,.75,abs(vMapUv.x));
          outgoingLight+=worn*(vec3(.105,.072,.032)*rim+reflectedLight.directSpecular*vec3(2.4,1.66,.88));
        }
        if(kind>3.5 && kind<4.5) {
          vec3 bounce=normalize(mat3(viewMatrix)*vec3(-.58,.63,.51));
          outgoingLight+=vec3(.46,.23,.049)*pow(max(0.,dot(bounce,normal)),3.);
          outgoingLight+=vec3(.132,.081,.028)*(.62+grain.g);
          outgoingLight+=vec3(1.,.72,.32)*rim*(.31+.76*grain.g);
          outgoingLight+=reflectedLight.directSpecular*vec3(5.,3.,1.3);
        }
        if(kind>5.5 && kind<6.5){
          float polish=smoothstep(.095,.36,lime.g);
          outgoingLight+=polish*(rim*vec3(.10,.16,.2)+reflectedLight.directSpecular*vec3(2.2,2.,1.7));
        }
        if(kind>6.5) outgoingLight+=rim*vec3(.105,.119,.012);
        #include <opaque_fragment>
      `,
        )
  }
  return result
}

const surface = pigment()

export function paint(mesh: THREE.Mesh, grain?: 'east' | 'north' | 'upright') {
  const geometry = mesh.geometry
  const p = geometry.getAttribute('position')
  const normal = geometry.getAttribute('normal')
  const color = geometry.getAttribute('color')
  const fiber = new Float32Array(p.count * 3)
  const uv = new Float32Array(p.count * 2)
  const medium = geometry.getAttribute('medium')
  const flutter = geometry.getAttribute('flutter')
  const lay = geometry.getAttribute('lay')
  const pattern = geometry.getAttribute('pattern')
  const planks = mesh.userData.planking
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    let u = x * 0.242 + z * 0.267,
      t = y * 0.264 + (z - x) * 0.083
    if (grain === 'upright') {
      u = y * 0.248
      t = (x + z) * 1.36
    } else if (grain) {
      u = (grain === 'east' ? x : z) * 0.241 + y * 0.168
      t = (grain === 'east' ? z : x) * 1.63 + y * 0.721
    }
    const top = Math.abs(normal.getY(i)) > 0.58
    const across = Math.abs(normal.getX(i)) > 0.54 ? z : x
    const r = color.getX(i),
      g = color.getY(i),
      blue = color.getZ(i)
    const isWood =
      (r > g * 1.37 && g > blue * 1.31 && g > r * 0.16 && r < 0.92) ||
      (g > r * 1.63 && g > 0.084 && blue > 0.1 && blue > g * 0.67)
    const tower = mesh.name === 'Inverted lighthouse'
    if (!grain || grain === 'upright' || (!isWood && !top)) {
      u = (top ? x : across) * 0.29 + z * 0.042
      t = (top ? z : y) * 0.31 + x * 0.017
    }
    fiber[3 * i] = top ? (grain === 'east' ? x : z) * 0.33 : y * 0.34
    fiber[3 * i + 1] = top ? (grain === 'east' ? z : x) * 0.61 + 0.35 : across * 0.6
    const fired = mesh.name === 'Limewashed cottages' && y > 6.8 && r > g * 3.4 && r > 0.33
    fiber[3 * i + 2] =
      medium?.getX(i) ||
      (fired ? 3 : flutter && flutter.getX(i) > 1 ? 2 : isWood && !(tower && y > 2.7) ? 0.91 : 0.02)
    if (medium?.getX(i) === finish.plank && planks) {
      const along = planks.pier ? x : z - 3
      const row = (planks.pier ? -z - 6 : x - 10) / planks.pitch
      const board = Math.floor(row)
      // Each board gets a different origin. Use one mapping through the bevel.
      fiber[3 * i] = along * 0.21 + board * 0.731
      fiber[3 * i + 1] = row * 0.295 + board * 0.367
      u = (along * 0.82) / (planks.half - 0.32)
      t = row
    } else if (medium?.getX(i) === finish.rope && lay) {
      fiber[i * 3] = lay.getX(i)
      fiber[i * 3 + 1] = 0.34 * y
    } else if (medium?.getX(i) === finish.canvas && pattern) {
      fiber[3 * i] = pattern.getX(i)
      fiber[3 * i + 1] = pattern.getY(i)
      fiber[3 * i + 2] = 2.25
    }
    uv[i * 2] = u
    uv[i * 2 + 1] = t
  }
  geometry.deleteAttribute('lay')
  geometry.deleteAttribute('pattern')
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  if (!geometry.hasAttribute('flutter'))
    geometry.setAttribute('flutter', new THREE.BufferAttribute(new Float32Array(p.count), 1))
  geometry.setAttribute('fiber', new THREE.BufferAttribute(fiber, 3))
  mesh.material = surface
  return mesh
}
