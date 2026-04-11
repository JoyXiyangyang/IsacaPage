"use client";

import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { Environment, Lightformer, Stars, useTexture } from "@react-three/drei";
import {
  Bloom,
  EffectComposer,
  SSAO,
  Vignette,
  wrapEffect,
} from "@react-three/postprocessing";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, Effect } from "postprocessing";
import {
  ClampToEdgeWrapping,
  Color,
  DirectionalLight,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  Object3D,
  SRGBColorSpace,
  SpotLight,
  Uniform,
  Vector2,
  Vector3,
  type Mesh,
  type Texture,
} from "three";

import type { AstronautPointerController } from "@/lib/astronaut-showcase/interaction-controller";
import {
  AstronautShowcaseRig,
  resolveAstronautPortraitCameraDistance,
  type PreparedAstronautAsset,
} from "@/components/three/astronaut-showcase-rig";
import {
  type AstronautShowcaseSceneConfig,
  type MotionConfig,
} from "@/src/config";

type AstronautShowcaseSceneProps = {
  renderActive: boolean;
  motion: MotionConfig["astronautShowcase"];
  pointerController: AstronautPointerController;
  preparedAsset: PreparedAstronautAsset;
  progress: number;
  scene: AstronautShowcaseSceneConfig;
};

const sketchfabViewerFragmentShader = /* glsl */ `
  uniform vec2 distortionCoefficients;
  uniform float distortionStrength;
  uniform float veilFactor;
  uniform float veilOpacity;
  uniform float veilFalloff;
  uniform vec3 veilTint;

  vec2 distortUv(vec2 uv) {
    vec2 centered = uv * 2.0 - 1.0;
    float r2 = dot(centered, centered);
    float radial = distortionCoefficients.x * r2 + distortionCoefficients.y * r2 * r2;
    vec2 warped = centered * (1.0 + radial * distortionStrength);
    return warped * 0.5 + 0.5;
  }

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec2 distortedUv = clamp(distortUv(uv), vec2(0.001), vec2(0.999));
    vec4 distortedColor = texture(inputBuffer, distortedUv);
    float radius = length(uv * 2.0 - 1.0);
    float centerMask = pow(max(0.0, 1.0 - radius), max(0.0001, veilFalloff));
    float luminance = dot(distortedColor.rgb, vec3(0.2126, 0.7152, 0.0722));
    float highlightMask = smoothstep(0.52, 1.0, luminance);
    float veilAmount = veilFactor * veilOpacity * centerMask * highlightMask;
    vec3 veiledColor = distortedColor.rgb + veilTint * veilAmount;

    outputColor = vec4(veiledColor, distortedColor.a);
  }
`;

type AstronautSketchfabViewerEffectOptions = {
  blendFunction?: BlendFunction;
  distortionCoefficients?: [number, number];
  distortionStrength?: number;
  veilFactor?: number;
  veilFalloff?: number;
  veilOpacity?: number;
  veilTint?: string;
};

class AstronautSketchfabViewerEffectImpl extends Effect {
  constructor({
    blendFunction = BlendFunction.NORMAL,
    distortionCoefficients = [0.441, 0.156],
    distortionStrength = 0.01,
    veilFactor = 0.12,
    veilFalloff = 0.68,
    veilOpacity = 0.015,
    veilTint = "#f4efff",
  }: AstronautSketchfabViewerEffectOptions = {}) {
    const uniforms = new Map<
      string,
      Uniform<number | Vector2 | Color>
    >([
      ["distortionCoefficients", new Uniform(new Vector2(...distortionCoefficients))],
      ["distortionStrength", new Uniform(distortionStrength)],
      ["veilFactor", new Uniform(veilFactor)],
      ["veilFalloff", new Uniform(veilFalloff)],
      ["veilOpacity", new Uniform(veilOpacity)],
      ["veilTint", new Uniform(new Color(veilTint))],
    ]);

    super("AstronautSketchfabViewerEffect", sketchfabViewerFragmentShader, {
      blendFunction,
      uniforms,
    });
  }
}

const AstronautSketchfabViewerEffect = wrapEffect(
  AstronautSketchfabViewerEffectImpl,
  {
    blendFunction: BlendFunction.NORMAL,
  },
);

export function AstronautShowcaseScene({
  renderActive,
  motion,
  pointerController,
  preparedAsset,
  progress,
  scene,
}: AstronautShowcaseSceneProps) {
  const portraitTargetRef = useRef(preparedAsset.portraitState.portraitBaseTarget.clone());
  const frontFillRef = useRef<DirectionalLight | null>(null);
  const keySpotRef = useRef<SpotLight | null>(null);
  const topBackKickerRef = useRef<SpotLight | null>(null);
  const rimWarmRef = useRef<SpotLight | null>(null);
  const rimCoolRef = useRef<SpotLight | null>(null);
  const lightTargetRef = useRef<Object3D | null>(null);

  return (
    <>
      <AstronautShowcaseCameraRig
        motion={motion}
        preparedAsset={preparedAsset}
        portraitTargetRef={portraitTargetRef}
        scene={scene}
      />
      <AstronautShowcaseLightTargetRig
        frontFillRef={frontFillRef}
        keySpotRef={keySpotRef}
        lightTargetRef={lightTargetRef}
        portraitTargetRef={portraitTargetRef}
        topBackKickerRef={topBackKickerRef}
        rimWarmRef={rimWarmRef}
        rimCoolRef={rimCoolRef}
      />
      <object3D ref={lightTargetRef} />
      <AstronautShowcaseBackdropBoundary key={`${scene.sceneLabel}-backdrop`}>
        <Suspense fallback={null}>
          <AstronautShowcaseMaterialBackdrop
            baseTarget={preparedAsset.portraitState.portraitBaseTarget}
            scene={scene}
          />
        </Suspense>
      </AstronautShowcaseBackdropBoundary>

      <Environment
        background={false}
        environmentIntensity={scene.environment.intensity}
        environmentRotation={toVectorTuple(scene.environment.rotation)}
        frames={1}
        resolution={scene.environment.resolution}
      >
        {scene.environment.lightformers.map((lightformer, index) => (
          <Lightformer
            key={`${scene.sceneLabel}-environment-${index}`}
            color={lightformer.color}
            form={lightformer.form}
            intensity={lightformer.intensity}
            position={toVectorTuple(lightformer.position)}
            rotation={
              lightformer.rotation ? toVectorTuple(lightformer.rotation) : undefined
            }
            scale={toLightformerScale(lightformer.scale) as never}
            target={
              typeof lightformer.target === "boolean" || lightformer.target === undefined
                ? lightformer.target
                : toVectorTuple(lightformer.target)
            }
          />
        ))}
      </Environment>

      <ambientLight
        color={scene.lights.ambient.color}
        intensity={scene.lights.ambient.intensity}
      />
      <directionalLight
        ref={frontFillRef}
        color={scene.lights.frontFill.color}
        intensity={scene.lights.frontFill.intensity}
        position={toVectorTuple(scene.lights.frontFill.position)}
      />
      <spotLight
        angle={scene.lights.keySpot.angle}
        castShadow={scene.rendering.shadows.enabled}
        color={scene.lights.keySpot.color}
        decay={scene.lights.keySpot.decay}
        distance={scene.lights.keySpot.distance}
        intensity={scene.lights.keySpot.intensity}
        penumbra={scene.lights.keySpot.penumbra}
        position={toVectorTuple(scene.lights.keySpot.position)}
        ref={keySpotRef}
        shadow-bias={scene.rendering.shadows.bias}
        shadow-mapSize-height={scene.rendering.shadows.mapSize}
        shadow-mapSize-width={scene.rendering.shadows.mapSize}
        shadow-normalBias={scene.rendering.shadows.normalBias}
      />
      <spotLight
        angle={scene.lights.rimWarm.angle}
        color={scene.lights.rimWarm.color}
        decay={scene.lights.rimWarm.decay}
        distance={scene.lights.rimWarm.distance}
        intensity={scene.lights.rimWarm.intensity}
        penumbra={scene.lights.rimWarm.penumbra}
        position={toVectorTuple(scene.lights.rimWarm.position)}
        ref={rimWarmRef}
      />
      <spotLight
        angle={scene.lights.topBackKicker.angle}
        color={scene.lights.topBackKicker.color}
        decay={scene.lights.topBackKicker.decay}
        distance={scene.lights.topBackKicker.distance}
        intensity={scene.lights.topBackKicker.intensity}
        penumbra={scene.lights.topBackKicker.penumbra}
        position={toVectorTuple(scene.lights.topBackKicker.position)}
        ref={topBackKickerRef}
      />
      <spotLight
        angle={scene.lights.rimCool.angle}
        castShadow={scene.rendering.shadows.enabled}
        color={scene.lights.rimCool.color}
        decay={scene.lights.rimCool.decay}
        distance={scene.lights.rimCool.distance}
        intensity={scene.lights.rimCool.intensity}
        penumbra={scene.lights.rimCool.penumbra}
        position={toVectorTuple(scene.lights.rimCool.position)}
        ref={rimCoolRef}
        shadow-bias={scene.rendering.shadows.bias}
        shadow-mapSize-height={scene.rendering.shadows.mapSize}
        shadow-mapSize-width={scene.rendering.shadows.mapSize}
        shadow-normalBias={scene.rendering.shadows.normalBias}
      />

      <Stars
        count={scene.background.starCount}
        depth={scene.background.starDepth}
        factor={0.68}
        fade
        radius={scene.background.starRadius}
        saturation={0.1}
        speed={renderActive ? 0.04 : 0.01}
      />

      <AstronautShowcaseRig
        motion={motion}
        pointerController={pointerController}
        portraitTargetRef={portraitTargetRef}
        preparedAsset={preparedAsset}
        progress={progress}
        scene={scene}
      />

      {renderActive ? (
        <EffectComposer enableNormalPass multisampling={0}>
          <Bloom
            intensity={scene.postprocessing.bloomIntensity}
            luminanceThreshold={scene.postprocessing.bloomLuminanceThreshold}
            mipmapBlur
            radius={scene.postprocessing.bloomRadius}
          />
          <SSAO
            intensity={scene.postprocessing.ssaoIntensity}
            luminanceInfluence={0.08}
            radius={scene.postprocessing.ssaoRadius}
            samples={scene.postprocessing.ssaoSamples}
          />
          <AstronautSketchfabViewerEffect
            distortionCoefficients={scene.rendering.distortion.coefficients}
            distortionStrength={
              scene.rendering.distortion.enabled
                ? scene.rendering.distortion.strength
                : 0
            }
            veilFactor={scene.rendering.veil.enabled ? scene.rendering.veil.factor : 0}
            veilFalloff={scene.rendering.veil.falloff}
            veilOpacity={scene.rendering.veil.opacity}
            veilTint={scene.rendering.veil.tint}
          />
          <Vignette
            darkness={scene.postprocessing.vignetteDarkness}
            eskil={false}
            offset={scene.postprocessing.vignetteOffset}
          />
        </EffectComposer>
      ) : null}
    </>
  );
}

type AstronautShowcaseBackdropBoundaryProps = {
  children: ReactNode;
};

type AstronautShowcaseBackdropBoundaryState = {
  hasError: boolean;
};

class AstronautShowcaseBackdropBoundary extends Component<
  AstronautShowcaseBackdropBoundaryProps,
  AstronautShowcaseBackdropBoundaryState
> {
  override state: AstronautShowcaseBackdropBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError() {
    return {
      hasError: true,
    };
  }

  override componentDidCatch(error: unknown) {
    if (process.env.NODE_ENV === "production") {
      return;
    }

    console.warn("Astronaut showcase backdrop failed to mount, falling back to haze-only background", {
      error,
    });
  }

  override render() {
    if (this.state.hasError) {
      return null;
    }

    return this.props.children;
  }
}

function AstronautShowcaseMaterialBackdrop({
  baseTarget,
  scene,
}: {
  baseTarget: Vector3;
  scene: AstronautShowcaseSceneConfig;
}) {
  const backdrop = scene.background.materialBackdrop;
  const texture = useAstronautShowcaseMaterialBackdropTexture(backdrop.textureUrl);
  const { camera, size } = useThree();
  const meshRef = useRef<Mesh | null>(null);
  const anchorOffset = useMemo(
    () => new Vector3(...backdrop.anchorOffset),
    [backdrop.anchorOffset],
  );
  const anchorPosition = useMemo(() => new Vector3(), []);
  const cameraDirection = useMemo(() => new Vector3(), []);
  const backdropPosition = useMemo(() => new Vector3(), []);

  useEffect(() => {
    const image = texture.image as { height?: number; width?: number } | undefined;
    const imageAspect =
      image && image.width && image.height ? image.width / image.height : 2;
    const viewportAspect =
      Math.max(size.width / Math.max(size.height, 1), 0.1) *
      (backdrop.overscan[0] / backdrop.overscan[1]);

    if (viewportAspect > imageAspect) {
      const repeatY = imageAspect / viewportAspect;
      texture.repeat.set(1, repeatY);
      texture.offset.set(0, (1 - repeatY) * 0.5);
    } else {
      const repeatX = viewportAspect / imageAspect;
      texture.repeat.set(repeatX, 1);
      texture.offset.set((1 - repeatX) * 0.5, 0);
    }

    texture.needsUpdate = true;
  }, [backdrop.overscan, size.height, size.width, texture]);

  useFrame(() => {
    const mesh = meshRef.current;

    if (!mesh || !("fov" in camera)) {
      return;
    }

    anchorPosition.copy(baseTarget).add(anchorOffset);
    cameraDirection.subVectors(camera.position, anchorPosition).normalize();
    backdropPosition
      .copy(anchorPosition)
      .addScaledVector(cameraDirection, -backdrop.depthOffset);

    mesh.position.copy(backdropPosition);
    mesh.quaternion.copy(camera.quaternion);

    const viewportAspect = Math.max(size.width / Math.max(size.height, 1), 0.1);
    const distanceToCamera = camera.position.distanceTo(backdropPosition);
    const visibleHeight =
      2 * Math.tan(MathUtils.degToRad(camera.fov) * 0.5) * distanceToCamera;
    const visibleWidth = visibleHeight * viewportAspect;

    mesh.scale.set(
      visibleWidth * backdrop.overscan[0],
      visibleHeight * backdrop.overscan[1],
      1,
    );
  });

  return (
    <mesh
      frustumCulled={false}
      renderOrder={-20}
      ref={meshRef}
    >
      <planeGeometry args={[1, 1, 1, 1]} />
      <meshBasicMaterial
        color={backdrop.tint}
        depthWrite={false}
        map={texture}
        opacity={backdrop.opacity}
        toneMapped={false}
        transparent
      />
    </mesh>
  );
}

function AstronautShowcaseCameraRig({
  motion,
  preparedAsset,
  portraitTargetRef,
  scene,
}: {
  motion: MotionConfig["astronautShowcase"];
  preparedAsset: PreparedAstronautAsset;
  portraitTargetRef: MutableRefObject<Vector3>;
  scene: AstronautShowcaseSceneConfig;
}) {
  const { camera, size } = useThree();
  const lookTarget = useMemo(() => new Vector3(), []);
  const baseTarget = useMemo(
    () => preparedAsset.portraitState.portraitBaseTarget.clone(),
    [preparedAsset.portraitState.portraitBaseTarget],
  );

  useFrame((state, delta) => {
    const elapsed = state.clock.elapsedTime;
    const driftX = Math.sin(elapsed * motion.cameraDrift.speed) * motion.cameraDrift.amplitudeX;
    const driftY =
      Math.cos(elapsed * (motion.cameraDrift.speed * 0.78) + 0.8) *
      motion.cameraDrift.amplitudeY;
    const targetVector = portraitTargetRef.current;
    const targetX = Number.isFinite(targetVector.x) ? targetVector.x : baseTarget.x;
    const targetY = Number.isFinite(targetVector.y) ? targetVector.y : baseTarget.y;
    const targetZ = Number.isFinite(targetVector.z) ? targetVector.z : baseTarget.z;
    const basePositionX = targetX + scene.camera.lateralOffset;
    const basePositionY = targetY + scene.camera.verticalOffset;
    const aspect = Math.max(size.width / Math.max(size.height, 1), 0.1);
    const fitDistance = resolveAstronautPortraitCameraDistance(
      preparedAsset.portraitState,
      scene,
      aspect,
    );
    const basePositionZ = targetZ + fitDistance;

    camera.position.x = MathUtils.damp(
      camera.position.x,
      basePositionX + driftX,
      3.6,
      delta,
    );
    camera.position.y = MathUtils.damp(
      camera.position.y,
      basePositionY + driftY,
      3.6,
      delta,
    );
    camera.position.z = MathUtils.damp(camera.position.z, basePositionZ, 3.6, delta);

    lookTarget.set(targetX + driftX * 0.15, targetY + driftY * 0.12, targetZ);
    camera.lookAt(lookTarget);
  });

  return null;
}

function AstronautShowcaseLightTargetRig({
  frontFillRef,
  keySpotRef,
  lightTargetRef,
  portraitTargetRef,
  topBackKickerRef,
  rimWarmRef,
  rimCoolRef,
}: {
  frontFillRef: MutableRefObject<DirectionalLight | null>;
  keySpotRef: MutableRefObject<SpotLight | null>;
  lightTargetRef: MutableRefObject<Object3D | null>;
  portraitTargetRef: MutableRefObject<Vector3>;
  topBackKickerRef: MutableRefObject<SpotLight | null>;
  rimWarmRef: MutableRefObject<SpotLight | null>;
  rimCoolRef: MutableRefObject<SpotLight | null>;
}) {
  useEffect(() => {
    const target = lightTargetRef.current;

    if (!target) {
      return;
    }

    if (frontFillRef.current) {
      frontFillRef.current.target = target;
    }

    if (keySpotRef.current) {
      keySpotRef.current.target = target;
    }

    if (topBackKickerRef.current) {
      topBackKickerRef.current.target = target;
    }

    if (rimWarmRef.current) {
      rimWarmRef.current.target = target;
    }

    if (rimCoolRef.current) {
      rimCoolRef.current.target = target;
    }
  }, [
    frontFillRef,
    keySpotRef,
    lightTargetRef,
    topBackKickerRef,
    rimWarmRef,
    rimCoolRef,
  ]);

  useFrame(() => {
    const target = lightTargetRef.current;

    if (!target) {
      return;
    }

    target.position.copy(portraitTargetRef.current);
    target.updateMatrixWorld();
    frontFillRef.current?.target.updateMatrixWorld();
    keySpotRef.current?.target.updateMatrixWorld();
    topBackKickerRef.current?.target.updateMatrixWorld();
    rimWarmRef.current?.target.updateMatrixWorld();
    rimCoolRef.current?.target.updateMatrixWorld();
  });

  return null;
}

function toVectorTuple(vector: readonly [number, number, number]) {
  return [vector[0], vector[1], vector[2]] as [number, number, number];
}

function toLightformerScale(
  scale: number | readonly [number, number] | readonly [number, number, number],
) {
  if (typeof scale === "number") {
    return scale;
  }

  if (scale.length === 2) {
    return [scale[0], scale[1]] as [number, number];
  }

  return [scale[0], scale[1], scale[2]] as [number, number, number];
}

function useAstronautShowcaseMaterialBackdropTexture(textureUrl: string) {
  const gl = useThree((state) => state.gl);
  const texture = useTexture(textureUrl) as Texture;
  return useMemo(() => {
    const maxAnisotropy = gl.capabilities.getMaxAnisotropy();

    texture.colorSpace = SRGBColorSpace;
    texture.wrapS = ClampToEdgeWrapping;
    texture.wrapT = ClampToEdgeWrapping;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = Math.max(texture.anisotropy, maxAnisotropy);
    texture.needsUpdate = true;

    return texture;
  }, [gl, texture]);
}
