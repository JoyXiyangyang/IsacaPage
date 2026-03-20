"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, type Group } from "three";

import { markHeroProfile } from "@/lib/hero-profiler";
import type { HeroSceneConfig } from "@/src/config";

type EscortShuttleRigProps = {
  scene: HeroSceneConfig;
};

export function EscortShuttleRig({ scene }: EscortShuttleRigProps) {
  const groupRef = useRef<Group>(null);

  useEffect(() => {
    markHeroProfile("shuttle:ready");
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) {
      return;
    }

    const elapsed = state.clock.elapsedTime;
    const baseY = scene.assets.shuttle.position[1];
    groupRef.current.position.x = MathUtils.damp(groupRef.current.position.x, scene.assets.shuttle.position[0] + Math.sin(elapsed * 0.2) * 0.1, 3.2, delta);
    groupRef.current.position.y = MathUtils.damp(groupRef.current.position.y, baseY + Math.sin(elapsed * scene.assets.shuttle.bobSpeed) * 0.14, 3.6, delta);
    groupRef.current.position.z = MathUtils.damp(groupRef.current.position.z, scene.assets.shuttle.position[2] + Math.cos(elapsed * 0.24) * 0.08, 3.2, delta);
    groupRef.current.rotation.x = scene.assets.shuttle.rotation[0] + Math.sin(elapsed * 0.46) * 0.04;
    groupRef.current.rotation.y = scene.assets.shuttle.rotation[1] + Math.cos(elapsed * 0.3) * 0.06;
    groupRef.current.rotation.z = scene.assets.shuttle.rotation[2] + Math.sin(elapsed * 0.52) * 0.05;
  });

  return (
    <group
      ref={groupRef}
      position={scene.assets.shuttle.position}
      rotation={scene.assets.shuttle.rotation}
      scale={scene.assets.shuttle.scale}
    >
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.28, 0.36, 1.9, 18]} />
        <meshStandardMaterial color={scene.palette.shuttleHull} metalness={0.84} roughness={0.26} />
      </mesh>
      <mesh position={[1.16, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.29, 0.62, 18]} />
        <meshStandardMaterial color="#f3f6fb" metalness={0.68} roughness={0.28} />
      </mesh>
      <mesh position={[0.28, 0.1, 0.18]} scale={[0.62, 0.44, 0.52]}>
        <sphereGeometry args={[0.5, 18, 18]} />
        <meshPhysicalMaterial color="#0f1e33" emissive="#8aa9d2" emissiveIntensity={0.12} metalness={0.04} roughness={0.08} transmission={0.38} />
      </mesh>
      <mesh position={[-0.3, 0.16, 0]} scale={[1.05, 0.06, 0.94]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={scene.palette.shuttleAccent} emissive={scene.palette.shuttleAccent} emissiveIntensity={0.08} metalness={0.5} roughness={0.32} />
      </mesh>
      <mesh position={[-0.04, 0, 0.56]} rotation={[0.12, 0, -0.12]} scale={[0.94, 0.06, 0.44]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={scene.palette.solarFrame} metalness={0.72} roughness={0.3} />
      </mesh>
      <mesh position={[-0.04, 0, -0.56]} rotation={[-0.12, 0, 0.12]} scale={[0.94, 0.06, 0.44]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={scene.palette.solarFrame} metalness={0.72} roughness={0.3} />
      </mesh>
      <mesh position={[-0.34, 0, 0.68]} scale={[0.84, 0.015, 0.3]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={scene.palette.solarCell} emissive={scene.palette.solarCell} emissiveIntensity={0.14} metalness={0.42} roughness={0.3} />
      </mesh>
      <mesh position={[-0.34, 0, -0.68]} scale={[0.84, 0.015, 0.3]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={scene.palette.solarCell} emissive={scene.palette.solarCell} emissiveIntensity={0.14} metalness={0.42} roughness={0.3} />
      </mesh>
      {[-0.86, -1.04].map((x, index) => (
        <group key={x} position={[x, index === 0 ? 0.16 : -0.16, 0.16]} rotation={[0, 0, Math.PI / 2]}>
          <mesh>
            <cylinderGeometry args={[0.12, 0.16, 0.42, 16]} />
            <meshStandardMaterial color="#d7dde6" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[-0.22, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.11, 0.34, 14]} />
            <meshStandardMaterial color="#ccd5df" metalness={0.82} roughness={0.2} />
          </mesh>
          <mesh position={[-0.28, 0, 0]}>
            <sphereGeometry args={[0.12, 14, 14]} />
            <meshBasicMaterial color={scene.palette.engineGlow} opacity={0.8} transparent />
          </mesh>
        </group>
      ))}
    </group>
  );
}
