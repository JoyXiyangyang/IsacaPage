import * as T from 'three'
import { Part } from './model.ts'

const brass = new Set([0xe69c45, 0xffd683])
const hide = new Set([0x6e3624, 0x39232a, 0x975731, 0x914728, 0x98502e, 0x87422b, 0x55291d, 0x58392d])

// Tag the original pieces before merging, so one draw per joint can contain
// cloth, burnished leather, brass and hair. The bag already carries its tags.
export class Outfit extends Part {
  override add(g: T.BufferGeometry, color?: number) {
    if (!g.hasAttribute('fiberTag')) {
      const tag = color === undefined ? 3 : brass.has(color) ? 2 : hide.has(color) ? 1 : 0
      const data = new Float32Array(3 * g.getAttribute('position').count)
      for (let i = 0; i < data.length; i += 3) data[i] = tag
      g.setAttribute('fiberTag', new T.BufferAttribute(data, 3))
    }
    super.add(g, color)
  }
}

// Coordinates stay on the woven cut even as the cape unfurls.
export function tailor(g: T.BufferGeometry, rows: number, columns: number) {
  const data = new Float32Array((rows + 1) * (columns + 1) * 3)
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= columns; j++) {
      const k = 3 * (i * (columns + 1) + j)
      data[k] = 4
      data[k + 1] = (2 * j) / columns - 1
      data[k + 2] = i / rows
    }
  g.setAttribute('fiberTag', new T.BufferAttribute(data, 3))
}

export function wardrobe() {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec3 fiberTag; varying vec3 vFiberTag; varying vec3 vThread;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vFiberTag=fiberTag;vThread=position;',
      )
    shader.fragmentShader =
      'varying vec3 vFiberTag; varying vec3 vThread;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 V=normalize(vViewPosition);
      vec3 L=normalize(mat3(viewMatrix)*vec3(.67,.71,-1.));
      float grazing=1.-abs(dot(normal,V));
      float rim=pow(clamp(grazing,0.,1.),3.)*max(0.,dot(normal,L)+.21);
      float sheen=max(0.,dot(normal,normalize(L+V)));
      float kind=vFiberTag.x;
      vec3 fabric=pow(max(outgoingLight,vec3(0.)),vec3(1.06));
      if(kind>3.5){
        float x=abs(vFiberTag.y), u=vFiberTag.z;
        float arc=u-.83+.13*x-.065*x*x;
        float seam=min(abs(u-.946),abs(arc));
        float aa=clamp(fwidth(seam)*.5,.001,.037);
        float piping=1.-smoothstep(.003,.007+aa,seam);
        float border=smoothstep(.86,.88,u)*(1.-smoothstep(.913,.928,u));
        float badge=abs(x-.72)+abs(arc+.072)*2.1;
        float corner=1.-smoothstep(.048,.061+aa,badge);
        float goldEdge=1.-smoothstep(.002,.009+aa,abs(badge-.091));
        float dart=sin(39.*vFiberTag.y+u*5.);
        float fold=.93+.067*dart+.086*sin(18.*vFiberTag.y-u*3.);
        float shade=(1.-smoothstep(.155,.30,abs(vThread.x+.016))) *
          (1.-smoothstep(.12,.27,abs(vThread.y-.234)));
        fabric*=fold*(1.-.42*shade);
        fabric=mix(fabric,fabric*vec3(.54,.33,.35),border);
        fabric=mix(fabric,vec3(.018,.34,.38)*(.67+.32*sheen),corner);
        fabric=mix(fabric,vec3(1.,.76,.34)*(.86+.22*sheen),max(piping,goldEdge));
      } else if(kind>2.5){
        fabric+=vec3(.18,.085,.047)*pow(sheen,10.);
      } else if(kind>1.5){
        fabric+=vec3(1.,.80,.43)*(.86*pow(sheen,41.)+.19*pow(sheen,6.)+.24*grazing);
      } else if(kind>.5){
        float grain=.97+.045*sin(vThread.y*154.+2.*sin(vThread.x*63.));
        fabric=fabric*grain+vec3(.16,.073,.041)*pow(sheen,12.);
      }
      outgoingLight=fabric+vec3(1.,.74,.38)*rim*.81;
      if(!gl_FrontFacing)outgoingLight*=vec3(.94,.76,.59);
      #include <opaque_fragment>
    `,
      )
  }
  return mat
}
