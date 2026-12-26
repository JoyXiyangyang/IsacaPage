import * as T from 'three'
import { randomStream, smooth } from './terrain'
import type { Exploration } from './simulation'

// One stationary instance buffer per stream. The shader carries the drops
// along the current without rebuilding hundreds of matrices on the CPU.
const vertexShader = `
  attribute vec4 seed;
  attribute vec2 flow;
  uniform vec3 origin, destination, head, sun;
  uniform float time, strength, rain, halfHeight;
  varying vec2 uvFilm, lightAxis;
  varying float coverage, tone;
  void main(){
    float f = fract(seed.x + time * flow.x);
    float wave = seed.y + time * (0.72 + flow.y * 0.49) + f * 2.6;
    float sway = sin(wave * 2.3 + seed.x * 8.);
    float life = smoothstep(0.,.083,f) * (1. - smoothstep(.84,1.,f));
    vec3 path = destination - origin;
    vec3 world = origin + path * f;
    world.xz += (seed.z + .08 * sway) * vec2(cos(wave),sin(wave));
    vec4 center = viewMatrix * vec4(world,1.);
    float r = seed.w * (.49 + .51 * sin(3.141593 * f)) * (.5+.5*life);
    float pixels = r * halfHeight * projectionMatrix[1][1] / max(.01,-center.z);
    // Fade the smallest distant drops before rasterization. Keep the
    // larger flecks visible so the direction of travel stays legible.
    coverage = life * strength * smoothstep(.75,2.45,-center.z) * smoothstep(.46,1.05,pixels);
    if (coverage < .004) {
      gl_Position = vec4(2.,2.,2.,1.);
      return;
    }
    vec3 eye = normalize(-center.xyz);
    vec3 player = (viewMatrix * vec4(head,1.)).xyz;
    // Reduce only foreground foam crossing the face, even off center.
    float front = smoothstep(-.25,.35,center.z-player.z);
    float gap = length(center.xy * player.z/min(-.01,center.z) - player.xy);
    coverage *= mix(1.,smoothstep(.18,.72,gap),front);
    vec2 up = (mat3(viewMatrix) * normalize(path)).xy;
    up = normalize(up + vec2(.0001,0.));
    float stretch = .055*sway + rain * (.06 + .58*flow.y*flow.y);
    vec2 quad = position.xy * vec2(1.-stretch*.23,1.+stretch);
    vec2 offset = mat2(up.y,-up.x,up.x,up.y) * quad;
    center.xy += offset * r * 1.08;
    uvFilm = mat2(up.y,-up.x,up.x,up.y) * position.xy * 1.08;
    vec3 key = mat3(viewMatrix) * sun;
    lightAxis = normalize(key.xy + .38*eye.xy + .19*vec2(sway,cos(wave)) + vec2(0.,.35));
    tone = flow.y + .14*sway;
    gl_Position = projectionMatrix * center;
  }`

const fragmentShader = `
  uniform float rain;
  varying vec2 uvFilm, lightAxis;
  varying float coverage, tone;
  void main(){
    vec2 p = uvFilm;
    float r = length(p);
    float aa = max(.009,fwidth(r)*.63);
    float edge = 1. - smoothstep(1.-aa,1.+aa,r);
    float farDrop = smoothstep(.09,.38,aa);
    if (edge*coverage < .004) discard;
    vec3 fleck = mix(vec3(.035,.4,.71), vec3(1.,.99,.88),smoothstep(-.54,.19,p.y));
    if (farDrop >= 1.) {
      gl_FragColor = vec4(fleck,.82 * coverage * edge);
      #include <colorspace_fragment>
      return;
    }
    float nz = sqrt(max(0.,1.-r*r));
    vec2 q = vec2(dot(p,vec2(lightAxis.y,-lightAxis.x)), dot(p,lightAxis));
    // Fragmented, grazing reflections. A warm sun stroke and a cool
    // counter-reflection leave a transparent window through the center.
    float rim = smoothstep(.84-aa,.99,r) * (.28+.68*abs(q.y));
    float band = 1. - smoothstep(.025,.078+aa,abs(r-.78));
    float arc = band * smoothstep(.35,.75,q.y) * (1.-smoothstep(.13,.52,abs(q.x+.12)));
    float glint = 1. - smoothstep(.048,.113+aa,length((q-vec2(.19,.64))*vec2(.75,1.32)));
    float echo = smoothstep(.32,.84,-q.y) * (1.-smoothstep(.015,.11+aa,abs(r-.85)));
    float highlight = min(1.,glint+.87*arc+.58*echo);
    float film = .5+.5*sin(10.*nz+tone*6.+p.y*3.);
    vec3 tint = mix(vec3(.025,.29,.48),vec3(.17,.78,.91),film);
    tint = mix(tint,vec3(.83,.72,1.),.34*film*(1.-nz));
    vec3 col = mix(tint,vec3(.69,.98,1.),rim);
    col = mix(col,mix(vec3(.52,.96,1.),vec3(1.,.96,.76),step(0.,q.y)), highlight);
    float alpha = .052+.137*(1.-nz)+rim*.63+highlight*.88;
    // A cool underside keeps rising rain legible against a bright cloud.
    float underside = rain * smoothstep(.15,.8,-p.y) * (1.-highlight);
    col = mix(col,vec3(.014,.27,.51),.75*underside);
    alpha += .36*underside;
    col = mix(col,fleck,farDrop);
    alpha = mix(min(.97,alpha),.82,farDrop);
    gl_FragColor = vec4(col, coverage * alpha * edge);
    #include <colorspace_fragment>
  }`

export function bubbleStream(
  scene: T.Scene,
  origin: T.Vector3,
  destination: T.Vector3,
  radius: number,
  count: number,
  rain = false,
) {
  const random = randomStream(count + 12)
  const seeds = new Float32Array(count * 4)
  const flow = new Float32Array(count * 2)
  for (let i = 0; i < count; i++) {
    const size = random() ** 2.5
    seeds.set(
      [
        random(),
        random() * Math.PI * 2,
        radius * Math.sqrt(random()),
        (rain ? 0.031 : 0.033) + size * (rain ? 0.085 : 0.106),
      ],
      i * 4,
    )
    flow.set([0.076 + size * 0.061 + random() * 0.107, random()], i * 2)
  }
  const geo = new T.InstancedBufferGeometry()
  geo.setIndex([0, 1, 2, 2, 3, 0])
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4))
  geo.setAttribute('flow', new T.InstancedBufferAttribute(flow, 2))
  geo.instanceCount = count
  geo.boundingSphere = new T.Sphere(
    origin.clone().lerp(destination, 0.5),
    origin.distanceTo(destination) / 2 + radius + 0.45,
  )
  const uniforms = {
    origin: { value: origin },
    destination: { value: destination },
    time: { value: 0 },
    strength: { value: 1 },
    rain: { value: Number(rain) },
    halfHeight: { value: 0 },
    head: { value: new T.Vector3() },
    sun: { value: new T.Vector3(33.5, 35.5, -50).normalize() },
  }
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
    }),
  )
  mesh.onBeforeRender = (renderer) => {
    uniforms.halfHeight.value = renderer.domElement.height / 2
  }
  scene.add(mesh)
  // Submit the ambient streams on the title frame. Otherwise the shader
  // and instance buffers first reach the GPU during the player's first step.
  let last: number | undefined
  let active = 0
  return (s: Exploration, enabled = true) => {
    const dt = Math.max(0, s.t - (last ?? s.t))
    if (last === undefined) active = Number(enabled)
    last = s.t
    active = Math.min(1, Math.max(0, active + dt * (enabled ? 3.2 : -2.5)))
    mesh.visible = active > 0
    if (!mesh.visible) return
    uniforms.strength.value = smooth(0, 1, active)
    uniforms.time.value = s.t
    uniforms.head.value.set(s.player.x, s.player.y + 1.36, s.player.z)
  }
}
