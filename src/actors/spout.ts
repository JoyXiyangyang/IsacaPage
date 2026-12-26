import * as T from 'three'
import { randomStream } from '../terrain'

export function spout(parent: T.Object3D) {
  const age = { value: 0 }
  const water = new T.BufferGeometry()
  const random = randomStream(772)
  water.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 3 * 740 }, () => random()),
      3,
    ),
  )
  const mist = new T.Points(
    water,
    new T.ShaderMaterial({
      uniforms: { age },
      depthWrite: false,
      transparent: true,
      vertexShader: `
      uniform float age;
      varying float opacity;
      void main(){
        float a=position.y*6.283;
        float r=position.x;
        float life=clamp((age-position.z*.84)/(1.01+.54*r),0.,1.);
        float height=life*(1.-life)*4.;
        float spread=(.12+life*r*3.)*(.22+life);
        vec3 p=vec3(spread*cos(a)-life*3.4,height*(1.8+2.55*r),spread*sin(a));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((56.+position.z*196.)/max(1.,-eye.z),1.,22.);
        opacity=smoothstep(.01,.1,life)*(1.-smoothstep(.45,.99,life))*(.25+.51*r);
      }`,
      fragmentShader: `
      varying float opacity;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float a=1.-smoothstep(.005,.25,dot(p,p));
        gl_FragColor=vec4(.71,.95,1.,a*opacity);
        #include <colorspace_fragment>
      }`,
    }),
  )
  mist.position.set(9.6, 3.01, 0)
  mist.name = '鲸息'
  mist.frustumCulled = false
  parent.add(mist)
  let initial = true
  return (phase: number) => {
    age.value = phase - 7.14
    mist.visible = initial || (age.value >= 0 && age.value < 2.4)
    initial = false
  }
}
