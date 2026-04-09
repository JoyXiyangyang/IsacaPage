"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BackSide,
  ClampToEdgeWrapping,
  MathUtils,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
  type Group,
  type MeshBasicMaterial,
  type MeshPhysicalMaterial,
  type MeshStandardMaterial,
  type Texture,
} from "three";

import { markHeroProfile } from "@/lib/hero-profiler";
import type { HeroSceneConfig } from "@/src/config";

type PlanetBackdropProps = {
  onTexturedReady?: () => void;
  scene: HeroSceneConfig;
};

type PlanetTextures = {
  albedo: Texture;
  clouds: Texture;
  normal: Texture;
  roughness: Texture;
  emissive: Texture;
};

const SURFACE_NORMAL_SCALE = new Vector2(0.42, 0.42);

export function PlanetBackdrop({ onTexturedReady, scene }: PlanetBackdropProps) {
  const groupRef = useRef<Group>(null);
  const blendRef = useRef(0);
  const placeholderSurfaceRef = useRef<MeshBasicMaterial>(null);
  const placeholderAtmosphereRef = useRef<MeshBasicMaterial>(null);
  const texturedSurfaceRef = useRef<MeshPhysicalMaterial>(null);
  const texturedCloudRef = useRef<MeshStandardMaterial>(null);
  const texturedAtmosphereRef = useRef<MeshBasicMaterial>(null);
  const [texturedMounted, setTexturedMounted] = useState(false);
  const radius = scene.assets.planet.full.targetSize * 0.5;
  const atmosphereOpacity = 0.05 * scene.assets.planet.rimStrength;

  useEffect(() => {
    setTexturedMounted(false);
  }, [scene.sceneLabel]);

  const handleTexturedReady = useCallback(() => {
    setTexturedMounted(true);
    onTexturedReady?.();
  }, [onTexturedReady]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * scene.assets.planet.spinSpeed;
    }

    blendRef.current = MathUtils.damp(blendRef.current, texturedMounted ? 1 : 0, 4.6, delta);
    const placeholderOpacity = 1 - blendRef.current;
    const texturedOpacity = blendRef.current;

    if (placeholderSurfaceRef.current) {
      placeholderSurfaceRef.current.opacity = placeholderOpacity * 0.14;
    }
    if (placeholderAtmosphereRef.current) {
      placeholderAtmosphereRef.current.opacity = placeholderOpacity * atmosphereOpacity * 0.18;
    }
    if (texturedSurfaceRef.current) {
      texturedSurfaceRef.current.opacity = texturedOpacity;
    }
    if (texturedCloudRef.current) {
      texturedCloudRef.current.opacity = scene.assets.planet.cloudOpacity * texturedOpacity;
    }
    if (texturedAtmosphereRef.current) {
      texturedAtmosphereRef.current.opacity = atmosphereOpacity * texturedOpacity;
    }
  });

  return (
    <group
      ref={groupRef}
      position={scene.assets.planet.full.position}
      rotation={scene.assets.planet.full.rotation}
    >
      <mesh>
        <sphereGeometry args={[radius * 0.992, 56, 56]} />
        <meshBasicMaterial
          ref={placeholderSurfaceRef}
          color="#08131f"
          opacity={0.14}
          transparent
        />
      </mesh>
      <mesh scale={scene.assets.planet.atmosphereScale}>
        <sphereGeometry args={[radius, 48, 48]} />
        <meshBasicMaterial
          ref={placeholderAtmosphereRef}
          blending={AdditiveBlending}
          color={scene.palette.atmosphere}
          depthWrite={false}
          opacity={atmosphereOpacity * 0.18}
          side={BackSide}
          transparent
        />
      </mesh>

      <Suspense fallback={null}>
        <PlanetTexturedLayers
          atmosphereOpacity={atmosphereOpacity}
          atmosphereRef={texturedAtmosphereRef}
          cloudRef={texturedCloudRef}
          onReady={handleTexturedReady}
          radius={radius}
          scene={scene}
          surfaceRef={texturedSurfaceRef}
        />
      </Suspense>
    </group>
  );
}

function PlanetTexturedLayers({
  atmosphereOpacity,
  atmosphereRef,
  cloudRef,
  onReady,
  radius,
  scene,
  surfaceRef,
}: {
  atmosphereOpacity: number;
  atmosphereRef: RefObject<MeshBasicMaterial | null>;
  cloudRef: RefObject<MeshStandardMaterial | null>;
  onReady?: () => void;
  radius: number;
  scene: HeroSceneConfig;
  surfaceRef: RefObject<MeshPhysicalMaterial | null>;
}) {
  const textures = usePlanetTextures(scene);

  useEffect(() => {
    markHeroProfile("planet:ready");
    onReady?.();
  }, [onReady]);

  return (
    <>
      <mesh>
        <sphereGeometry
          args={[
            radius,
            scene.assets.planet.surfaceSegments,
            scene.assets.planet.surfaceSegments,
          ]}
        />
        <meshPhysicalMaterial
          ref={surfaceRef}
          clearcoat={0.16}
          clearcoatRoughness={0.5}
          emissive={scene.palette.planetGlow}
          emissiveIntensity={0.16}
          emissiveMap={textures.emissive}
          ior={1.18}
          map={textures.albedo}
          metalness={0}
          normalMap={textures.normal}
          normalScale={SURFACE_NORMAL_SCALE}
          opacity={0}
          reflectivity={0.26}
          roughness={0.76}
          roughnessMap={textures.roughness}
          sheen={0.08}
          sheenRoughness={0.7}
          transparent
        />
      </mesh>
      <mesh scale={scene.assets.planet.cloudScale}>
        <sphereGeometry
          args={[
            radius,
            scene.assets.planet.cloudSegments,
            scene.assets.planet.cloudSegments,
          ]}
        />
        <meshStandardMaterial
          ref={cloudRef}
          alphaMap={textures.clouds}
          color="#f4fbff"
          depthWrite={false}
          emissive="#dfefff"
          emissiveIntensity={0.04}
          map={textures.clouds}
          metalness={0}
          opacity={0}
          roughness={0.56}
          transparent
        />
      </mesh>
      <mesh scale={scene.assets.planet.atmosphereScale}>
        <sphereGeometry args={[radius, 72, 72]} />
        <meshBasicMaterial
          ref={atmosphereRef}
          blending={AdditiveBlending}
          color={scene.palette.atmosphere}
          depthWrite={false}
          opacity={atmosphereOpacity}
          side={BackSide}
          transparent
        />
      </mesh>
    </>
  );
}

function usePlanetTextures(scene: HeroSceneConfig): PlanetTextures {
  const [albedo, clouds, normal, roughness, emissive] = useTexture([
    scene.assets.planet.textures.albedoUrl,
    scene.assets.planet.textures.cloudUrl,
    scene.assets.planet.textures.normalUrl,
    scene.assets.planet.textures.roughnessUrl,
    scene.assets.planet.textures.emissiveUrl,
  ]);

  return useMemo(() => {
    configureTexture(albedo, true);
    configureTexture(clouds, true);
    configureTexture(normal, false);
    configureTexture(roughness, false);
    configureTexture(emissive, true);

    return {
      albedo,
      clouds,
      normal,
      roughness,
      emissive,
    };
  }, [albedo, clouds, emissive, normal, roughness]);
}

function configureTexture(texture: Texture, isColor: boolean) {
  texture.wrapS = RepeatWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.colorSpace = isColor ? SRGBColorSpace : NoColorSpace;
  texture.anisotropy = Math.max(texture.anisotropy, 8);
  texture.needsUpdate = true;
}
