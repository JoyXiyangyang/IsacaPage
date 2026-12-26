import * as T from 'three'
import { blocks, natural, pathDist, smooth } from './terrain'

const loaded = new Map<string, T.Texture>()
const manager = new T.LoadingManager()
const loader = new T.TextureLoader(manager)
export const surfacesReady = new Promise<void>((resolve, reject) => {
  manager.onLoad = resolve
  manager.onError = (url) => reject(new Error('Unable to load ' + url))
})
export function pigment(name: string) {
  const cached = loaded.get(name)
  if (cached) return cached
  const tex = loader.load('/' + name + '.png')
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping
  tex.anisotropy = name === 'sky' || name === 'clouds' ? 1 : name === 'basalt' ? 2 : 4
  loaded.set(name, tex)
  return tex
}

// Pack the path edge and contact shading into the ground vertices. They stay fixed as the camera moves.
export function pathSurface(geometry: T.BufferGeometry) {
  const pos = geometry.getAttribute('position')
  const normals = geometry.getAttribute('normal')
  const mask = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i)
    const d = pathDist(x, z)
    let ao = 1
    for (const b of blocks) {
      if (b.base > 6 || b.base < 0) continue
      const dx = Math.abs(x - b.x) - b.w * 0.5,
        dz = Math.abs(z - b.z) - b.d * 0.5
      ao = Math.min(ao, 0.42 + 0.58 * smooth(-0.08, 1.12, Math.max(dx, dz)))
    }
    if (Math.abs(x) < 3.5 && z < -6.3) ao *= 0.5
    const cave = smooth(25, 30, x) * smooth(1, -3, z)
    mask.set([d, ao, cave], 3 * i)
    const dx = natural(x - 0.1, z).height - natural(x + 0.1, z).height
    const dz = natural(x, z - 0.1).height - natural(x, z + 0.1).height
    const s = 1 / Math.hypot(dx, 0.2, dz)
    normals.setXYZ(i, dx * s, 0.2 * s, dz * s)
  }
  geometry.setAttribute('trail', new T.BufferAttribute(mask, 3))
  const mat = new T.MeshLambertMaterial()
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.pavers = { value: pigment('flagstone') }
    shader.uniforms.sward = { value: pigment('meadow') }
    shader.uniforms.mineral = { value: pigment('basalt') }
    shader.uniforms.mural = { value: pigment('sky') }
    shader.vertexShader =
      'varying vec3 vGround,vTrail;attribute vec3 trail;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvGround=position;vTrail=trail;',
      )
    shader.fragmentShader =
      'varying vec3 vGround,vTrail; uniform sampler2D pavers,sward,mineral,mural;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        vec2 p=vGround.xz;
        vec2 turfUV=p*.287;
        vec3 grass=texture2D(sward,turfUV).rgb;
        vec3 cliff=texture2D(mineral,p*.23).rgb;
        vec2 pavingUV=(p+.029*sin(p.yx*2.7)+.12*sin(p.yx*.83))/4.4+vec2(.497,.35);
        vec3 rock=texture2D(pavers,pavingUV).rgb;
        float tile=dot(rock,vec3(.3,.55,.15));
        float border=vTrail.x+.26*(grass.g-.4)+.33*(.4-tile)+.062*sin(p.x*9.+p.y*12.);
        float path=1.-smoothstep(-.24,.12,border);
        vec3 eye=normalize(cameraPosition-vGround);
        float pools=sin(p.x*1.91+.9*cos(p.y*1.71))+sin(p.y*3.3+sin(p.x*4.6))+cliff.r*2.;
        float channel=1.-smoothstep(.13,.37,tile);
        float wet=path*smoothstep(1.36,2.31,pools+.44*channel)*smoothstep(.052,.36,tile);
        float film=path*channel*smoothstep(.41,1.65,pools);
        float lichen=smoothstep(-.86,.03,border+grass.g*.33)*smoothstep(.17,.53,grass.g+channel*.13)*channel;
        vec3 paving=rock*mix(vec3(.64,.76,.94),vec3(1.22,1.06,.96),cliff.r);
        // Darken joints but leave a narrow sunlit bevel on their uphill side.
        float seam=1.-smoothstep(.063,.21,tile);
        paving*=mix(vec3(.82,.89,1.),vec3(1.13,1.045,.976),smoothstep(.12,.54,tile));
        paving*=mix(vec3(1.),vec3(.41,.51,.62),seam);
        paving*=mix(vec3(1.),vec3(.49,.69,.87),film);
        grass=grass*mix(vec3(.38,.36,.66),vec3(1.29,.92,.85),cliff.r)+vec3(.011,.014,.021);
        paving=mix(paving,grass*vec3(1.22,.96,.62),lichen*.79);
        wet*=1.-lichen;
        diffuseColor.rgb=mix(grass,paving,path)*mix(.64,1.,smoothstep(0.,.47,abs(border+.1)));
        diffuseColor.rgb=mix(diffuseColor.rgb,cliff*vec3(.23,.50,.66),vTrail.z);
        diffuseColor.rgb*=mix(vec3(.79,.91,1.),vec3(1.),vTrail.y)*vTrail.y;
        diffuseColor.rgb*=mix(vec3(.73,.83,.93),vec3(1.),max(path,smoothstep(.08,.4,grass.g)));
        vec2 slope=vec2(dFdx(tile),dFdy(tile));
        float bevel=clamp(dot(slope,vec2(.82,.58))*3.2,-.31,.32)*path;
        diffuseColor.rgb*=1.+bevel*(1.-smoothstep(9.,23.,length(cameraPosition-vGround)));
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        vec2 refl=vec2(.5-eye.x*.42,.32+eye.y*.76)+.042*(rock.gr-.5);
        vec3 sky=texture2D(mural,refl).rgb;
        float glare=smoothstep(.52,.8,tile);
        outgoingLight=mix(outgoingLight,sky*vec3(.72,.81,.87),wet*(.23+.41*pow(1.-abs(eye.y),2.)));
        vec3 halfLight=normalize(eye+normalize(vec3(.67,.71,-1.)));
        float glint=pow(max(0.,halfLight.y),29.)*(.32+.68*cliff.g);
        float wetLip=smoothstep(.05,.33,bevel)*(1.-glare)*wet*(1.-smoothstep(6.,16.,length(vViewPosition)));
        outgoingLight+=vec3(.57,.39,.17)*wetLip;
        outgoingLight+=vec3(1.,.93,.62)*wet*(glare*.36+glint*.56);
        outgoingLight+=sky*vec3(.072,.14,.19)*film*(1.-abs(eye.y));
        #include <opaque_fragment>
      `,
        )
  }
  // Request the images at scene creation, before the first shader program is compiled.
  for (const name of ['meadow', 'flagstone', 'basalt', 'sky']) pigment(name)
  return mat
}

// Project rock strata in three planes. A cliff seen from above has the same scale as its side.
export function rockSurface() {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const rock = pigment('basalt')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.mineral = { value: rock }
    shader.vertexShader =
      'varying vec3 wall,weights;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nwall=position; weights=normal*normal;',
      )
    shader.fragmentShader =
      'varying vec3 wall,weights; uniform sampler2D mineral;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec3 p=wall*.21+vec3(.32,.21,.13);
        p+=.038*sin(wall.yzx*2.3+wall.zxy*.86);
        vec3 ratio=weights/max(.01,weights.x+weights.y+weights.z);
        vec3 stone=texture2D(mineral,p.zy).rgb*ratio.x
          +texture2D(mineral,p.xz).rgb*ratio.y+texture2D(mineral,p.xy).rgb*ratio.z;
        float seam=wall.y+.17*wall.x+.23*wall.z+.28*stone.g+.08*sin(wall.x*3.7+wall.z);
        float split=smoothstep(.84,1.,sin(seam*5.3+.55*sin(2.3*seam)+.81*stone.r))*smoothstep(.1,.37,stone.g);
        float mineralLine=smoothstep(.76,.98,sin(6.1*seam+1.8*stone.b));
        float damp=smoothstep(25.,29.,wall.x)*(1.-smoothstep(-2.,2.,wall.z));
        damp*=1.-smoothstep(.16,4.9,wall.y+stone.g*1.71-.4*sin(wall.x*5.3+wall.z));
        diffuseColor.rgb*=.17+stone*2.72;
        diffuseColor.rgb*=mix(vec3(1.02,.97,.87),vec3(.53,.76,.95),damp);
        float tideEdge=abs(wall.y-.44+.24*stone.r+.06*sin(wall.x*5.6+wall.z));
        float salt=damp*(1.-smoothstep(.022,.19,tideEdge));
        diffuseColor.rgb*=1.-.31*split+.125*mineralLine;
        diffuseColor.rgb+=salt*vec3(.052,.108,.095)*(.5+stone.g);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.75,1.),smoothstep(4.,20.,-wall.y));
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        float bounceFromPool=1.-smoothstep(2.,7.,length(wall.xz-vec2(33.,-5.)));
        float edge=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
        float waterline=1.-smoothstep(.19,1.38,abs(wall.y+.3*stone.r-.27));
        float sheen=damp*mineralLine*edge*edge*(1.-split);
        outgoingLight+=sheen*vec3(.19,.31,.39);
        outgoingLight+=damp*bounceFromPool*vec3(.014,.208,.235)*(.32+mineralLine*.75+split*.44);
        outgoingLight+=damp*vec3(.093,.23,.24)*(.26+edge*edge)*waterline*(.5+1.9*stone.g);
        #include <opaque_fragment>`,
        )
  }
  return mat
}
