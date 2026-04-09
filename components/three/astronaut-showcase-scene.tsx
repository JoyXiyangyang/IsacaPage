"use client";

import { useMemo, useRef, type MutableRefObject } from "react";
import { Environment, Lightformer, Stars } from "@react-three/drei";
import { Bloom, EffectComposer, SSAO, Vignette } from "@react-three/postprocessing";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";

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
  active: boolean;
  motion: MotionConfig["astronautShowcase"];
  preparedAsset: PreparedAstronautAsset;
  progress: number;
  scene: AstronautShowcaseSceneConfig;
};

export function AstronautShowcaseScene({
  active,
  motion,
  preparedAsset,
  progress,
  scene,
}: AstronautShowcaseSceneProps) {
  const portraitTargetRef = useRef(preparedAsset.portraitState.portraitBaseTarget.clone());

  return (
    <>
      <AstronautShowcaseCameraRig
        motion={motion}
        preparedAsset={preparedAsset}
        portraitTargetRef={portraitTargetRef}
        scene={scene}
      />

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
        color={scene.lights.frontFill.color}
        intensity={scene.lights.frontFill.intensity}
        position={toVectorTuple(scene.lights.frontFill.position)}
      />
      <spotLight
        angle={scene.lights.keySpot.angle}
        color={scene.lights.keySpot.color}
        decay={scene.lights.keySpot.decay}
        distance={scene.lights.keySpot.distance}
        intensity={scene.lights.keySpot.intensity}
        penumbra={scene.lights.keySpot.penumbra}
        position={toVectorTuple(scene.lights.keySpot.position)}
      />
      <spotLight
        angle={scene.lights.rimWarm.angle}
        color={scene.lights.rimWarm.color}
        decay={scene.lights.rimWarm.decay}
        distance={scene.lights.rimWarm.distance}
        intensity={scene.lights.rimWarm.intensity}
        penumbra={scene.lights.rimWarm.penumbra}
        position={toVectorTuple(scene.lights.rimWarm.position)}
      />
      <spotLight
        angle={scene.lights.rimCool.angle}
        color={scene.lights.rimCool.color}
        decay={scene.lights.rimCool.decay}
        distance={scene.lights.rimCool.distance}
        intensity={scene.lights.rimCool.intensity}
        penumbra={scene.lights.rimCool.penumbra}
        position={toVectorTuple(scene.lights.rimCool.position)}
      />

      <Stars
        count={scene.background.starCount}
        depth={scene.background.starDepth}
        factor={0.68}
        fade
        radius={scene.background.starRadius}
        saturation={0.1}
        speed={active ? 0.04 : 0.01}
      />

      <AstronautShowcaseRig
        motion={motion}
        portraitTargetRef={portraitTargetRef}
        preparedAsset={preparedAsset}
        progress={progress}
        scene={scene}
      />

      {active ? (
        <EffectComposer enableNormalPass multisampling={0}>
          <Bloom
            intensity={scene.postprocessing.bloomIntensity}
            luminanceThreshold={scene.postprocessing.bloomLuminanceThreshold}
            mipmapBlur
            radius={scene.postprocessing.bloomRadius}
          />
          <SSAO
            intensity={scene.postprocessing.ssaoIntensity}
            luminanceInfluence={0.16}
            radius={scene.postprocessing.ssaoRadius}
            samples={scene.postprocessing.ssaoSamples}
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
