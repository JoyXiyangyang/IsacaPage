import * as T from 'three'
import type { Exploration } from './simulation'
import { smooth } from './terrain'

// Preserve the full-resolution sun map. Use a tent-weighted 3x3 kernel on
// opaque scenery so hidden layers and grazing angles cost fewer depth reads.
const coastShadow = T.ShaderChunk.shadowmap_pars_fragment.replace(
  /#if defined\( SHADOWMAP_TYPE_PCF \)[\s\S]*?(?=#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \))/,
  `#if defined( SHADOWMAP_TYPE_PCF )
  vec2 stepUV = vec2(shadowRadius) / shadowMapSize;
  float total = 0.;
  for(int y=-1;y<=1;y++){
    for(int x=-1;x<=1;x++){
      vec2 offset = vec2(float(x),float(y));
      vec2 weight=2.-abs(offset);
      total+=weight.x*weight.y*texture2DCompare(shadowMap,shadowCoord.xy+stepUV*offset,shadowCoord.z);
    }
  }
  shadow=total*.0625;
  `,
)

// A broad penumbra follows the low pass. The skinned whale still casts a
// detailed shadow through Three's directional shadow map. Both use game time.
export function oceanLight(scene: T.Scene) {
  const pass = { value: new T.Vector3() }
  const time = { value: 0 }
  const touched = new Set<T.Material>()
  scene.traverse((object) => {
    if (!(object instanceof T.Mesh) || !object.receiveShadow) return
    const mat = object.material
    if (!(mat instanceof T.MeshLambertMaterial || mat instanceof T.MeshPhongMaterial) || touched.has(mat))
      return
    touched.add(mat)
    // Fine transparent foliage gets its penumbra from the vertices. Keep the
    // caustic linework on solid surfaces instead of shading hidden leaf pixels.
    const foliage = object instanceof T.InstancedMesh
    const previous = mat.onBeforeCompile
    const cacheKey = mat.customProgramCacheKey()
    mat.customProgramCacheKey = () => cacheKey + '-whalelight' + Number(foliage)
    mat.onBeforeCompile = (shader, renderer) => {
      previous.call(mat, shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', coastShadow)
      shader.uniforms.whalePass = pass
      if (foliage) {
        shader.vertexShader =
          'uniform vec3 whalePass; varying float canopyShade;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            `
          #include <project_vertex>
          vec2 sunDelta=instanceMatrix[3].xz-whalePass.xy-vec2(.43,-.64)*instanceMatrix[3].y;
          vec2 radius=vec2(dot(sunDelta,vec2(.92,-.39)),dot(sunDelta,vec2(.39,.92)))*vec2(.054,.097);
          canopyShade=(1.-smoothstep(.24,1.18,dot(radius,radius)))*whalePass.z;
        `,
          )
        shader.fragmentShader =
          'varying float canopyShade;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
          outgoingLight*=mix(vec3(1.06,1.025,.97),vec3(.24,.43,.73),canopyShade);
          #include <opaque_fragment>
        `,
          )
        return
      }
      shader.uniforms.waveClock = time
      shader.vertexShader =
        'varying vec3 shorePoint;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        vec4 shore=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          shore=instanceMatrix*shore;
        #endif
        shorePoint=(modelMatrix*shore).xyz;
      `,
        )
      shader.fragmentShader =
        'varying vec3 shorePoint;uniform vec3 whalePass;uniform float waveClock;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec2 sunDelta=shorePoint.xz-whalePass.xy-vec2(.43,-.64)*shorePoint.y;
        vec2 axes=vec2(dot(sunDelta,vec2(.92,-.39)),dot(sunDelta,vec2(.39,.92)));
        vec2 radius=axes*vec2(.054,.097);
        float umbra=(1.-smoothstep(.24,1.18,dot(radius,radius)))*whalePass.z;
        vec2 patchUV=shorePoint.xz+shorePoint.y*vec2(.43,-.73);
        vec2 shimmer=sin(patchUV*.87+waveClock*.37+sin(patchUV.yx*1.82-waveClock*.42));
        float pool=dot(shimmer,vec2(.55,.45));
        float lace=1.-smoothstep(.0,.13,abs(pool+.08));
        float upLight=clamp(dot(normal,mat3(viewMatrix)*vec3(.23,.93,-.28)),0.,1.);
        outgoingLight*=mix(vec3(1.06,1.025,.97),vec3(.24,.43,.73),umbra);
        outgoingLight+=upLight*(.018+.047*lace)*vec3(.08,.62,.8)*(1.+umbra);
        #include <opaque_fragment>
      `,
        )
    }
  })
  return (s: Exploration) => {
    const q = s.phase
    const shade = smooth(0.1, 2.6, q) * (1 - smooth(10.4, 14.6, q))
    const weight = s.passage.swell
    const { x, z } = s.whale
    // The penumbra falls inland, beyond the moving hull. Keep the clock's bell shadow intact.
    pass.value.set(
      x + 2.1,
      (-2.5 - 0.98 * q) * (1 - weight) + (z + 18) * weight,
      Math.max(shade * (1 - weight), s.passage.shade),
    )
    time.value = s.t
  }
}
