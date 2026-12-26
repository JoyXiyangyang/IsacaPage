import * as T from 'three'
import { randomStream } from './terrain'
import { falls } from './tide'
import type { Exploration } from './simulation'

// All strands and their spray follow the same curved centerline. A positive
// stream velocity pulls the sheet apart into beads towards the upper ocean.
const course = `
uniform float current, travel, t;
vec3 river(float f,float along,float bank){
 float a=abs(current);
 float lift=max(current,0.);
 float bending=sin(f*3.4+bank*.72);
 float y=current*(f*f*23.+f*7.)+(1.-a)*(.22*sin(t*1.8+along*6.+bank)+.57*f);
 float x=-mix(2.6,5.1,lift)*sin(f*1.67)-1.7*(1.-exp(-17.*f));
 float z=along*(1.83+.32*bending+f*lift)+.48*bank+1.8*f*sin(6.*f+t*.42);
 float wave=sin(f*16.-travel*1.7+along*3.);
 return vec3(x+f*.7*bending+bank*.42+.14*wave,y+.26*wave,z);
}
`
export function waterfall(scene: T.Scene) {
  const t = { value: 0 },
    current = { value: 0 },
    travel = { value: 0 }
  const uniforms = { t, current, travel }
  const group = new T.Group()
  group.position.set(falls.x, falls.y, falls.z)
  group.name = '离潮 · 逆流瀑布'
  const pos: number[] = [],
    indices: number[] = []
  const rows = 96,
    cols = 16
  for (let j = -1; j <= 1; j++) {
    for (let i = 0; i <= rows; i++) {
      for (let k = 0; k <= cols; k++) {
        const n = pos.length / 3
        pos.push(i / rows, ((k / cols) * 2 - 1) * (j === 0 ? 1 : 0.51) + j * 0.67, j)
        if (i < rows && k < cols) indices.push(n, n + 1, n + cols + 1, n + cols + 1, n + 1, n + cols + 2)
      }
    }
  }
  const ribbons = new T.BufferGeometry()
  ribbons.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  ribbons.setIndex(indices)
  const sheet = new T.Mesh(
    ribbons,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader:
        course +
        `
     varying vec3 flow;
     void main(){
       flow=position;
       vec3 p=river(position.x,position.y,position.z);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
      fragmentShader: `
     varying vec3 flow;
     uniform float current,travel,t;
     void main(){
       float f=flow.x, lane=flow.y;
       float u=lane+sin(12.*f+t+lane*9.)*.027+f*.18*sin(7.*f+t*.47+flow.z);
       float v=f*(3.+6.*f)-travel;
       float rim=abs((lane-flow.z*.67)*(1.+.96*abs(flow.z)));
       float line=.5+.5*sin(48.*u+sin(75.*u)+v*.83);
       float thread=smoothstep(.89,.99,line);
       float lip=1.-smoothstep(0.,.164,f);
       float foam=.5+.5*sin(17.*u+sin(v*2.1-11.*u)+v*6.);
       float curl=.5+.5*sin(104.*u+v*9.+sin(37.*f+u*18.));
       float gaps=.47+.28*cos(u*21.+flow.z*7.)+.23*sin(u*52.+v*2.)+.12*foam;
       float fade=1.-smoothstep(.34,.97,f);
       float alpha=smoothstep(.06,.24,gaps-.52*f*max(current,0.))*(1.-smoothstep(.8,1.,rim));
       vec3 c=mix(vec3(.003,.125,.35),vec3(.07,.84,.88),.14+.76*line);
       float white=thread*.74+.19*foam+.39*rim+smoothstep(.79,.99,foam)*.31;
       c=mix(c,vec3(.89,1.,1.),min(1.,white+lip*curl*foam));
       gl_FragColor=vec4(c,fade*alpha*(.73+.24*thread)*(.46+.54*abs(current)));
       #include <colorspace_fragment>
     }`,
    }),
  )
  sheet.frustumCulled = false
  group.add(sheet)
  const random = randomStream(401)
  const particles = new T.BufferGeometry()
  particles.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 3 * 1250 }, () => random()),
      3,
    ),
  )
  const spray = new T.Points(
    particles,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader:
        course +
        `
     varying float alpha,grain;
     void main(){
       float f=fract(position.x+travel*(.064+position.z*.029));
       float s=position.x*465.;
       vec3 p=river(f,position.y*2.8-1.4,position.z*4.-2.);
       p+=vec3(cos(s+f*5.),sin(s*2.+t),sin(s-f*2.))*(.12+f*2.4);
       vec4 eye=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*eye;
       grain=position.z;
       gl_PointSize=clamp((26.+200.*pow(grain,5.))/max(1.,-eye.z),1.1,33.);
       alpha=smoothstep(.0,.06,f)*(1.-smoothstep(.6,1.,f));
     }`,
      fragmentShader: `
     varying float alpha,grain;
     void main(){
       vec2 p=gl_PointCoord-.5;
       float d=dot(p,p);
       float shine=1.-smoothstep(.0,.09,dot(p+vec2(.12,.18),p+vec2(.12,.18)));
       vec3 c=mix(vec3(.17,.75,1.),vec3(1.),min(1.,shine+4.*d+.18));
       gl_FragColor=vec4(c,alpha*(1.-smoothstep(.155,.25,d))*(.87-.39*grain+.33*shine));
       #include <colorspace_fragment>
     }`,
    }),
  )
  spray.frustumCulled = false
  group.add(spray)
  scene.add(group)
  return (s: Exploration) => {
    t.value = s.t
    current.value = s.waterSpeed
    travel.value = s.waterDistance
  }
}
