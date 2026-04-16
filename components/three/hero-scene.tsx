"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { PerspectiveCamera, useGLTF, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import {
  AdditiveBlending,
  ClampToEdgeWrapping,
  Color,
  MathUtils,
  NormalBlending,
  SRGBColorSpace,
  Vector3,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
  type Points,
  type Texture,
} from "three";

import { PlanetBackdrop } from "@/components/three/planet-backdrop";
import { StationHeroRig } from "@/components/three/station-hero-rig";
import type { HeroAssetReadinessCallbacks } from "@/hooks/use-hero-asset-readiness";
import type { HeroSceneConfig } from "@/src/config";

const DEFAULT_HERO_STATION_MODEL_URL = "/optimized/models/hero/gateway-core.gltf";
const DEFAULT_HERO_ASTRONAUT_MODEL_URL =
  "/optimized/models/hero/astronaut-eva-realistic.glb";

useGLTF.preload(DEFAULT_HERO_STATION_MODEL_URL);
useGLTF.preload(DEFAULT_HERO_ASTRONAUT_MODEL_URL);

type HeroSceneProps = {
  assetReadinessCallbacks: HeroAssetReadinessCallbacks;
  astronautMounted?: boolean;
  astronautVisible?: boolean;
  effectsEnabled?: boolean;
  progressiveIntro?: boolean;
  scene: HeroSceneConfig;
  stationVisible?: boolean;
};

type BackgroundSpriteTextures = {
  starSprite: Texture;
  trafficSprite: Texture;
};

export function HeroScene({
  assetReadinessCallbacks,
  astronautMounted = false,
  astronautVisible = false,
  effectsEnabled = false,
  progressiveIntro = false,
  scene,
  stationVisible = false,
}: HeroSceneProps) {
  return (
    <>
      <color attach="background" args={[scene.palette.background]} />
      <fog attach="fog" args={[scene.palette.fog, 22, 56]} />
      <PerspectiveCamera
        makeDefault
        fov={scene.camera.fov}
        position={scene.camera.position}
      />
      <CameraRig progressiveIntro={progressiveIntro} scene={scene} />
      <HeroSceneLights scene={scene} />
      <Suspense fallback={null}>
        <BackgroundLayerStack
          onReady={assetReadinessCallbacks.onBackgroundReady}
          scene={scene}
        />
      </Suspense>
      <PlanetBackdrop
        onTexturedReady={assetReadinessCallbacks.onPlanetReady}
        scene={scene}
      />
      <HeroFleetLayout
        astronautMounted={astronautMounted}
        astronautVisible={astronautVisible}
        onAstronautReady={assetReadinessCallbacks.onAstronautPrepared}
        onStationHiddenMountReady={assetReadinessCallbacks.onStationPrepared}
        scene={scene}
        stationVisible={stationVisible}
      />
      {effectsEnabled && scene.resources.full.bloom ? (
        <EffectComposer multisampling={0}>
          <Bloom
            intensity={0.52}
            luminanceSmoothing={0.58}
            luminanceThreshold={0.22}
            mipmapBlur
            radius={0.72}
          />
        </EffectComposer>
      ) : null}
    </>
  );
}

function BackgroundLayerStack({
  onReady,
  scene,
}: {
  onReady?: () => void;
  scene: HeroSceneConfig;
}) {
  const sprites = useBackgroundSpriteTextures(scene);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <>
      <BackgroundTextureLayers scene={scene} />
      <PrimaryStarfield scene={scene} sprite={sprites.starSprite} />
      <ClusterStarfield scene={scene} sprite={sprites.starSprite} />
      <BackgroundMotionDetails scene={scene} trafficSprite={sprites.trafficSprite} />
    </>
  );
}

function HeroFleetLayout({
  astronautMounted,
  astronautVisible,
  onAstronautReady,
  onStationHiddenMountReady,
  scene,
  stationVisible,
}: {
  astronautMounted: boolean;
  astronautVisible: boolean;
  onAstronautReady?: () => void;
  onStationHiddenMountReady?: () => void;
  scene: HeroSceneConfig;
  stationVisible: boolean;
}) {
  const groupRef = useRef<Group>(null);

  useFrame((state, delta) => {
    if (!groupRef.current) {
      return;
    }

    const width = state.size.width;
    const height = Math.max(1, state.size.height);
    const aspect = width / height;
    const widthCompact = MathUtils.clamp((1660 - width) / 620, 0, 1);
    const aspectCompact = MathUtils.clamp((1.72 - aspect) / 0.38, 0, 1);
    const compact = Math.max(widthCompact, aspectCompact);
    const targetScale = 0.74 - compact * 0.03;
    const targetX = 0.82 - compact * 0.05;
    const targetY = 0.10 + compact * 0.03;

    groupRef.current.position.x = MathUtils.damp(
      groupRef.current.position.x,
      targetX,
      4.2,
      delta,
    );
    groupRef.current.position.y = MathUtils.damp(
      groupRef.current.position.y,
      targetY,
      4.2,
      delta,
    );
    groupRef.current.scale.setScalar(
      MathUtils.damp(groupRef.current.scale.x, targetScale, 4.2, delta),
    );
  });

  return (
    <group ref={groupRef} position={[0.82, 0.10, 0]}>
      <StationHeroRig
        astronautMounted={astronautMounted}
        astronautVisible={astronautVisible}
        onAstronautReady={onAstronautReady}
        onHiddenMountReady={onStationHiddenMountReady}
        scene={scene}
        visible={stationVisible}
      />
    </group>
  );
}

function HeroSceneLights({ scene }: { scene: HeroSceneConfig }) {
  return (
    <>
      <ambientLight
        color={scene.lights.ambient.color}
        intensity={scene.lights.ambient.intensity}
      />
      <directionalLight
        color={scene.lights.key.color}
        intensity={scene.lights.key.intensity}
        position={scene.lights.key.position}
      />
      <pointLight
        color={scene.lights.fill.color}
        distance={scene.lights.fill.distance}
        intensity={scene.lights.fill.intensity}
        position={scene.lights.fill.position}
      />
      <pointLight
        color={scene.lights.rim.color}
        distance={scene.lights.rim.distance}
        intensity={scene.lights.rim.intensity}
        position={scene.lights.rim.position}
      />
      <pointLight
        color={scene.lights.warm.color}
        distance={scene.lights.warm.distance}
        intensity={scene.lights.warm.intensity}
        position={scene.lights.warm.position}
      />
      <pointLight
        color={scene.lights.cameraFill.color}
        distance={scene.lights.cameraFill.distance}
        intensity={scene.lights.cameraFill.intensity}
        position={scene.lights.cameraFill.position}
      />
    </>
  );
}

function CameraRig({
  progressiveIntro,
  scene,
}: {
  progressiveIntro: boolean;
  scene: HeroSceneConfig;
}) {
  const lookTarget = useRef(new Vector3(...scene.camera.target));

  useFrame((state, delta) => {
    const elapsed = state.clock.elapsedTime;
    const intro = MathUtils.smoothstep(elapsed, 0.04, scene.intro.duration);
    const stationFocus = MathUtils.smoothstep(
      Math.max(0, elapsed - scene.intro.stationReveal),
      0.04,
      scene.assets.station.introDuration,
    );
    const width = state.size.width;
    const height = Math.max(1, state.size.height);
    const aspect = width / height;
    const compactWidth = MathUtils.clamp((1600 - width) / 560, 0, 1);
    const aspectCompact = MathUtils.clamp((1.7 - aspect) / 0.34, 0, 1);
    const compact = Math.max(compactWidth, aspectCompact);
    const introTargetX = scene.camera.target[0] - 0.08;
    const introTargetY = scene.camera.target[1] + 0.1;
    const introTargetZ = scene.camera.target[2] - 0.16;

    const targetX =
      MathUtils.lerp(
        scene.camera.position[0] - 0.24,
        scene.camera.position[0] + compact * 0.06,
        intro,
      ) +
      state.pointer.x * scene.camera.driftIntensity * 0.66 +
      Math.sin(elapsed * 0.14) * 0.032;
    const targetY =
      MathUtils.lerp(
        scene.camera.position[1] - 0.06,
        scene.camera.position[1] + compact * 0.02,
        intro,
      ) +
      state.pointer.y * scene.camera.driftIntensity * 0.14 +
      Math.cos(elapsed * 0.18) * 0.026;
    const targetZ = MathUtils.lerp(
      scene.camera.position[2] + (progressiveIntro ? 0.42 : 0.08),
      scene.camera.position[2] + compact * 0.22,
      intro,
    );

    state.camera.position.x = MathUtils.damp(state.camera.position.x, targetX, 4.2, delta);
    state.camera.position.y = MathUtils.damp(state.camera.position.y, targetY, 4.2, delta);
    state.camera.position.z = MathUtils.damp(state.camera.position.z, targetZ, 4.2, delta);

    const settledTargetX =
      scene.camera.target[0] - compact * 0.05 + state.pointer.x * 0.04;
    const settledTargetY =
      scene.camera.target[1] + compact * 0.012 + state.pointer.y * 0.025;

    lookTarget.current.x = MathUtils.damp(
      lookTarget.current.x,
      MathUtils.lerp(introTargetX, settledTargetX, stationFocus),
      4.2,
      delta,
    );
    lookTarget.current.y = MathUtils.damp(
      lookTarget.current.y,
      MathUtils.lerp(introTargetY, settledTargetY, stationFocus),
      4.2,
      delta,
    );
    lookTarget.current.z = MathUtils.damp(
      lookTarget.current.z,
      MathUtils.lerp(introTargetZ, scene.camera.target[2], stationFocus),
      4.2,
      delta,
    );

    state.camera.lookAt(lookTarget.current);
  });

  return null;
}

function BackgroundTextureLayers({ scene }: { scene: HeroSceneConfig }) {
  const textures = useSpaceLayerTextures(scene);
  const layerRefs = useRef<Array<Mesh | null>>([]);
  const materialRefs = useRef<Array<MeshBasicMaterial | null>>([]);

  useFrame((state) => {
    const elapsed = state.clock.elapsedTime;

    layerRefs.current.forEach((mesh, index) => {
      if (!mesh) {
        return;
      }

      const layer = scene.backgroundLayers.texturedLayers[index];
      const pulse = 1 + Math.sin(elapsed * layer.speed + index * 0.5) * layer.pulseAmplitude;
      mesh.position.x = layer.position[0] + Math.sin(elapsed * layer.speed + index) * layer.drift[0];
      mesh.position.y = layer.position[1] + Math.cos(elapsed * (layer.speed * 0.84) + index) * layer.drift[1];
      mesh.position.z = layer.position[2];
      mesh.scale.set(layer.scale[0] * pulse, layer.scale[1] * pulse, layer.scale[2]);

      const material = materialRefs.current[index];
      if (material) {
        material.opacity = layer.opacity * (0.98 + Math.sin(elapsed * (layer.speed * 1.2) + index) * 0.02);
      }
    });
  });

  return (
    <group>
      {scene.backgroundLayers.texturedLayers.map((layer, index) => (
        <mesh
          key={layer.key}
          position={layer.position}
          ref={(mesh) => {
            layerRefs.current[index] = mesh;
          }}
          rotation={layer.rotation}
          scale={layer.scale}
        >
          <planeGeometry args={[1, 1, 1, 1]} />
          <meshBasicMaterial
            ref={(material) => {
              materialRefs.current[index] = material;
            }}
            blending={layer.blendMode === "additive" ? AdditiveBlending : NormalBlending}
            color={layer.color}
            depthWrite={false}
            map={textures[index]}
            opacity={layer.opacity}
            transparent
          />
        </mesh>
      ))}
    </group>
  );
}

function BackgroundMotionDetails({
  scene,
  trafficSprite,
}: {
  scene: HeroSceneConfig;
  trafficSprite: Texture;
}) {
  const trafficRefs = useRef<Array<Mesh | null>>([]);
  const trafficMaterialRefs = useRef<Array<MeshBasicMaterial | null>>([]);
  const farTraffic = useMemo(
    () =>
      Array.from({ length: scene.backgroundLayers.farTraffic.count }, (_, index) => {
        const warm = Math.random() > 0.46;
        const length = MathUtils.lerp(
          scene.backgroundLayers.farTraffic.lengthRange[0],
          scene.backgroundLayers.farTraffic.lengthRange[1],
          Math.random(),
        );
        const thickness = MathUtils.lerp(
          scene.backgroundLayers.farTraffic.thicknessRange[0],
          scene.backgroundLayers.farTraffic.thicknessRange[1],
          Math.random(),
        );
        const opacity = MathUtils.lerp(
          scene.backgroundLayers.farTraffic.opacityRange[0],
          scene.backgroundLayers.farTraffic.opacityRange[1],
          Math.random(),
        );
        const slot = createDistributedLayoutPoint(
          index,
          scene.backgroundLayers.farTraffic.count,
          scene.backgroundLayers.farTraffic.spread * 2,
          scene.backgroundLayers.farTraffic.spread * 0.9,
          0.42,
        );
        const depthProgress = index / Math.max(1, scene.backgroundLayers.farTraffic.count - 1);
        return {
          color: warm ? scene.palette.starWarm : scene.palette.starCool,
          opacity,
          position: [
            slot.x,
            slot.y,
            -6.4 - depthProgress * scene.backgroundLayers.farTraffic.depth - Math.random() * 0.4,
          ] as const,
          rotation: [0, 0, (Math.random() - 0.5) * 0.28] as const,
          scale: [length, thickness, 1] as const,
          phase: index * 0.37,
          driftX: 0.045 + Math.random() * 0.025,
          driftY: 0.015 + Math.random() * 0.018,
          driftZ: 0.01 + Math.random() * 0.012,
          speed: 0.05 + Math.random() * 0.03,
        };
      }),
    [scene.backgroundLayers.farTraffic, scene.palette.starCool, scene.palette.starWarm],
  );

  useFrame((state) => {
    const elapsed = state.clock.elapsedTime;

    trafficRefs.current.forEach((mesh, index) => {
      if (!mesh) {
        return;
      }

      const item = farTraffic[index];
      mesh.position.x = item.position[0] + Math.sin(elapsed * item.speed + item.phase) * item.driftX;
      mesh.position.y = item.position[1] + Math.cos(elapsed * (item.speed + 0.02) + item.phase) * item.driftY;
      mesh.position.z = item.position[2] + Math.sin(elapsed * 0.04 + item.phase) * item.driftZ;
      mesh.rotation.z = item.rotation[2] + Math.sin(elapsed * 0.08 + item.phase) * 0.03;

      const material = trafficMaterialRefs.current[index];
      if (material) {
        material.opacity = item.opacity * (0.94 + Math.sin(elapsed * 0.45 + item.phase) * 0.04);
      }
    });
  });

  return (
    <group>
      {farTraffic.map((traffic, index) => (
        <mesh
          key={`traffic-${index}`}
          position={traffic.position}
          ref={(mesh) => {
            trafficRefs.current[index] = mesh;
          }}
          rotation={traffic.rotation}
          scale={traffic.scale}
        >
          <planeGeometry args={[1, 1, 1, 1]} />
          <meshBasicMaterial
            ref={(material) => {
              trafficMaterialRefs.current[index] = material;
            }}
            alphaMap={trafficSprite}
            blending={AdditiveBlending}
            color={traffic.color}
            depthWrite={false}
            map={trafficSprite}
            opacity={traffic.opacity}
            transparent
          />
        </mesh>
      ))}
    </group>
  );
}
function PrimaryStarfield({ scene, sprite }: { scene: HeroSceneConfig; sprite: Texture }) {
  const pointsRef = useRef<Points>(null);
  const geometry = useMemo(() => {
    const count = scene.backgroundLayers.starfield.primaryCount;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const cool = new Color(scene.palette.starCool);
    const warm = new Color(scene.palette.starWarm);

    for (let index = 0; index < count; index += 1) {
      const stride = index * 3;
      const spread = scene.backgroundLayers.starfield.spread;
      const slot = createDistributedLayoutPoint(index, count, spread * 2, spread * 1.14, 0.58);
      const depthProgress = index / Math.max(1, count - 1);
      positions[stride] = slot.x;
      positions[stride + 1] = slot.y;
      positions[stride + 2] = -4.8 - depthProgress * scene.backgroundLayers.starfield.depth - Math.random() * 0.8;

      const color = Math.random() > 0.26 ? cool : warm;
      colors[stride] = color.r;
      colors[stride + 1] = color.g;
      colors[stride + 2] = color.b;
    }

    return { colors, positions };
  }, [scene.backgroundLayers.starfield, scene.palette.starCool, scene.palette.starWarm]);

  useFrame((state) => {
    if (!pointsRef.current) {
      return;
    }

    pointsRef.current.rotation.y = state.clock.elapsedTime * 0.0012;
  });

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[geometry.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[geometry.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        alphaMap={sprite}
        blending={AdditiveBlending}
        depthWrite={false}
        map={sprite}
        opacity={scene.backgroundLayers.starfield.primaryOpacity}
        size={scene.backgroundLayers.starfield.size}
        sizeAttenuation
        transparent
        vertexColors
      />
    </points>
  );
}
function ClusterStarfield({ scene, sprite }: { scene: HeroSceneConfig; sprite: Texture }) {
  const pointsRef = useRef<Points>(null);
  const geometry = useMemo(() => {
    const count = scene.backgroundLayers.starfield.clusterCount;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const cool = new Color(scene.palette.starCool);
    const warm = new Color(scene.palette.starWarm);

    for (let index = 0; index < count; index += 1) {
      const stride = index * 3;
      const spread = scene.backgroundLayers.starfield.spread;
      const slot = createDistributedLayoutPoint(index, count, spread * 1.72, spread * 0.92, 0.66);
      const depthProgress = index / Math.max(1, count - 1);
      positions[stride] = slot.x;
      positions[stride + 1] = slot.y;
      positions[stride + 2] =
        -5.4 - depthProgress * scene.backgroundLayers.starfield.depth -
        (Math.random() - 0.5) * scene.backgroundLayers.starfield.clusterRadius * 0.32;

      const color = Math.random() > 0.3 ? cool : warm;
      colors[stride] = color.r;
      colors[stride + 1] = color.g;
      colors[stride + 2] = color.b;
    }

    return { colors, positions };
  }, [scene.backgroundLayers.starfield, scene.palette.starCool, scene.palette.starWarm]);

  useFrame((state) => {
    if (!pointsRef.current) {
      return;
    }

    pointsRef.current.rotation.y = -state.clock.elapsedTime * 0.001;
  });

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[geometry.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[geometry.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        alphaMap={sprite}
        blending={AdditiveBlending}
        depthWrite={false}
        map={sprite}
        opacity={scene.backgroundLayers.starfield.clusterOpacity}
        size={scene.backgroundLayers.starfield.clusterSize}
        sizeAttenuation
        transparent
        vertexColors
      />
    </points>
  );
}
function createDistributedLayoutPoint(
  index: number,
  count: number,
  width: number,
  height: number,
  jitterScale: number,
) {
  const columns = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / columns);
  const cellWidth = width / columns;
  const cellHeight = height / rows;
  const column = index % columns;
  const row = Math.floor(index / columns);

  return {
    x:
      -width * 0.5 +
      cellWidth * (column + 0.5) +
      (Math.random() - 0.5) * cellWidth * jitterScale,
    y:
      height * 0.5 -
      cellHeight * (row + 0.5) +
      (Math.random() - 0.5) * cellHeight * jitterScale,
  };
}
function useSpaceLayerTextures(scene: HeroSceneConfig) {
  const textures = useTexture(
    scene.backgroundLayers.texturedLayers.map((layer) => layer.textureUrl),
  ) as Texture[];

  return useMemo(() => {
    textures.forEach((texture) => {
      texture.colorSpace = SRGBColorSpace;
      texture.wrapS = ClampToEdgeWrapping;
      texture.wrapT = ClampToEdgeWrapping;
      texture.anisotropy = Math.max(texture.anisotropy, 8);
      texture.needsUpdate = true;
    });

    return textures;
  }, [textures]);
}

function useBackgroundSpriteTextures(scene: HeroSceneConfig): BackgroundSpriteTextures {
  const [starSprite, trafficSprite] = useTexture([
    scene.backgroundLayers.starfield.spriteUrl,
    scene.backgroundLayers.farTraffic.spriteUrl,
  ]) as Texture[];

  return useMemo(() => {
    [starSprite, trafficSprite].forEach((texture) => {
      texture.colorSpace = SRGBColorSpace;
      texture.wrapS = ClampToEdgeWrapping;
      texture.wrapT = ClampToEdgeWrapping;
      texture.anisotropy = Math.max(texture.anisotropy, 8);
      texture.needsUpdate = true;
    });

    return {
      starSprite,
      trafficSprite,
    };
  }, [starSprite, trafficSprite]);
}
