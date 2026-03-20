"use client";

import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import {
  Box3,
  Color,
  FrontSide,
  Group,
  NoColorSpace,
  SRGBColorSpace,
  Texture,
  Vector3,
  type Material,
  type Mesh,
} from "three";

export type NormalizedGlbMaterialRepair = {
  fallbackMaterialNames?: readonly string[];
  fallbackNodeNames?: readonly string[];
  hiddenNodeNames?: readonly string[];
  hiddenMaterialNames?: readonly string[];
  preserveNodeNames?: readonly string[];
  transparentMaterialNames?: readonly string[];
  fallbackColor?: string;
  fallbackMap?: Texture;
  fallbackDetailMap?: Texture;
  fallbackMetalness?: number;
  fallbackRoughness?: number;
  fallbackBumpScale?: number;
  alphaTest?: number;
  textureAnisotropy?: number;
};

type MaterialContext = {
  meshName: string;
  nodeName: string;
};

type NormalizedGlbModelProps = {
  url: string;
  targetSize: number;
  position?: readonly [number, number, number];
  rotation?: readonly [number, number, number];
  scale?: number;
  materialMode?: "planet" | "station" | "astronaut";
  materialRepair?: NormalizedGlbMaterialRepair;
};

const preparedSceneCache = new Map<string, Group>();

export function NormalizedGlbModel({
  url,
  targetSize,
  position,
  rotation,
  scale = 1,
  materialMode = "station",
  materialRepair,
}: NormalizedGlbModelProps) {
  const gltf = useGLTF(url) as { scene: Group };
  const model = useMemo(
    () => getPreparedNormalizedScene(gltf.scene, {
      materialMode,
      materialRepair,
      targetSize,
      url,
    }),
    [gltf.scene, materialMode, materialRepair, targetSize, url],
  );

  return <primitive object={model} position={position} rotation={rotation} scale={scale} />;
}

function getPreparedNormalizedScene(
  sourceScene: Group,
  params: {
    materialMode: "planet" | "station" | "astronaut";
    materialRepair?: NormalizedGlbMaterialRepair;
    targetSize: number;
    url: string;
  },
) {
  const cacheKey = createPreparedSceneCacheKey(params);
  const cachedScene = preparedSceneCache.get(cacheKey);

  if (cachedScene) {
    return cachedScene.clone(true);
  }

  const preparedScene = prepareNormalizedScene(sourceScene, params);
  preparedSceneCache.set(cacheKey, preparedScene);
  return preparedScene.clone(true);
}

function createPreparedSceneCacheKey({
  materialMode,
  materialRepair,
  targetSize,
  url,
}: {
  materialMode: "planet" | "station" | "astronaut";
  materialRepair?: NormalizedGlbMaterialRepair;
  targetSize: number;
  url: string;
}) {
  return JSON.stringify({
    materialMode,
    materialRepair: materialRepair
      ? {
          alphaTest: materialRepair.alphaTest ?? null,
          fallbackBumpScale: materialRepair.fallbackBumpScale ?? null,
          fallbackColor: materialRepair.fallbackColor ?? null,
          fallbackDetailMap: getTextureSignature(materialRepair.fallbackDetailMap),
          fallbackMap: getTextureSignature(materialRepair.fallbackMap),
          fallbackMaterialNames: materialRepair.fallbackMaterialNames ?? [],
          fallbackMetalness: materialRepair.fallbackMetalness ?? null,
          fallbackNodeNames: materialRepair.fallbackNodeNames ?? [],
          fallbackRoughness: materialRepair.fallbackRoughness ?? null,
          hiddenMaterialNames: materialRepair.hiddenMaterialNames ?? [],
          hiddenNodeNames: materialRepair.hiddenNodeNames ?? [],
          preserveNodeNames: materialRepair.preserveNodeNames ?? [],
          textureAnisotropy: materialRepair.textureAnisotropy ?? null,
          transparentMaterialNames: materialRepair.transparentMaterialNames ?? [],
        }
      : null,
    targetSize,
    url,
  });
}

function getTextureSignature(texture?: Texture) {
  if (!texture) {
    return null;
  }

  const sourceData = texture.source?.data as
    | { currentSrc?: string; src?: string }
    | undefined;
  return (
    sourceData?.currentSrc ??
    sourceData?.src ??
    texture.name ??
    texture.uuid
  );
}

function prepareNormalizedScene(
  sourceScene: Group,
  {
    materialMode,
    materialRepair,
    targetSize,
  }: {
    materialMode: "planet" | "station" | "astronaut";
    materialRepair?: NormalizedGlbMaterialRepair;
    targetSize: number;
    url: string;
  },
) {
  const cloned = sourceScene.clone(true);

  cloned.updateMatrixWorld(true);
  const box = new Box3().setFromObject(cloned);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const maxAxis = Math.max(size.x, size.y, size.z) || 1;
  const scaleFactor = targetSize / maxAxis;

  cloned.position.sub(center);
  cloned.scale.setScalar(scaleFactor);

  cloned.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) {
      return;
    }

    const nodeName = typeof node.name === "string" ? node.name : "";
    if (materialRepair?.hiddenNodeNames?.includes(nodeName)) {
      mesh.visible = false;
      return;
    }

    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;

    const context: MaterialContext = {
      meshName: typeof mesh.name === "string" ? mesh.name : "",
      nodeName,
    };
    const sourceMaterials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];
    const tunedMaterials = sourceMaterials.map((material) => {
      const clonedMaterial = material.clone();
      tuneMaterial(clonedMaterial, materialMode, materialRepair, context);
      return clonedMaterial;
    });

    mesh.material = Array.isArray(mesh.material)
      ? tunedMaterials
      : tunedMaterials[0];
  });

  return cloned;
}

function tuneMaterial(
  material: Material,
  materialMode: "planet" | "station" | "astronaut",
  materialRepair: NormalizedGlbMaterialRepair | undefined,
  context: MaterialContext,
) {
  if (!("needsUpdate" in material)) {
    return;
  }

  const colorTextureNames = ["map", "emissiveMap"] as const;
  const dataTextureNames = [
    "normalMap",
    "roughnessMap",
    "metalnessMap",
    "bumpMap",
    "aoMap",
  ] as const;
  const textureAnisotropy = materialRepair?.textureAnisotropy ?? 0;

  colorTextureNames.forEach((name) => {
    const texture = getTexture(material, name);
    if (!texture) {
      return;
    }

    texture.colorSpace = SRGBColorSpace;
    if (textureAnisotropy > 0) {
      texture.anisotropy = textureAnisotropy;
    }
    texture.needsUpdate = true;
  });

  dataTextureNames.forEach((name) => {
    const texture = getTexture(material, name);
    if (!texture) {
      return;
    }

    texture.colorSpace = NoColorSpace;
    if (textureAnisotropy > 0) {
      texture.anisotropy = textureAnisotropy;
    }
    texture.needsUpdate = true;
  });

  const materialName = "name" in material && typeof material.name === "string"
    ? material.name
    : "";
  if (materialRepair?.hiddenMaterialNames?.includes(materialName)) {
    hideMaterial(material);
    material.needsUpdate = true;
    return;
  }

  if (materialMode === "station") {
    repairStationMaterial(material, materialRepair, context);
  }

  if (materialMode === "planet") {
    if ("roughness" in material && typeof material.roughness === "number") {
      material.roughness = Math.min(0.96, Math.max(0.4, material.roughness));
    }
  }

  if (materialMode === "astronaut") {
    const isVisorLike = /visor|glass|helmet|initialshadinggroup/i.test(materialName);

    if (!isVisorLike) {
      if ("transparent" in material) {
        material.transparent = false;
      }
      if ("opacity" in material && typeof material.opacity === "number") {
        material.opacity = 1;
      }
      if ("alphaTest" in material && typeof material.alphaTest === "number") {
        material.alphaTest = 0;
      }
      if ("depthWrite" in material) {
        material.depthWrite = true;
      }
      if ("side" in material) {
        material.side = FrontSide;
      }
      if ("transmission" in material && typeof material.transmission === "number") {
        material.transmission = 0;
      }
      if ("thickness" in material && typeof material.thickness === "number") {
        material.thickness = 0;
      }
      if ("ior" in material && typeof material.ior === "number") {
        material.ior = 1;
      }
      if ("attenuationDistance" in material && typeof material.attenuationDistance === "number") {
        material.attenuationDistance = 1e6;
      }
      if ("color" in material && material.color instanceof Color) {
        const luminance =
          material.color.r * 0.2126 +
          material.color.g * 0.7152 +
          material.color.b * 0.0722;

        if (luminance > 0.72) {
          material.color.lerp(new Color("#eef2f7"), 0.14);
        } else if (luminance > 0.5) {
          material.color.multiplyScalar(1.02);
        }
      }
      if ("metalness" in material && typeof material.metalness === "number") {
        material.metalness = Math.min(0.05, Math.max(material.metalness, 0.01));
      }
      if ("roughness" in material && typeof material.roughness === "number") {
        material.roughness = Math.min(0.64, Math.max(material.roughness, 0.32));
      }
      if ("envMapIntensity" in material && typeof material.envMapIntensity === "number") {
        material.envMapIntensity = Math.min(0.76, Math.max(material.envMapIntensity, 0.22));
      }
      if ("emissiveIntensity" in material && typeof material.emissiveIntensity === "number") {
        material.emissiveIntensity = Math.max(material.emissiveIntensity, 0.02);
      }
    } else {
      if ("transparent" in material) {
        material.transparent = true;
      }
      if ("opacity" in material && typeof material.opacity === "number") {
        material.opacity = Math.min(material.opacity, 0.7);
      }
      if ("transmission" in material && typeof material.transmission === "number") {
        material.transmission = Math.max(material.transmission, 0.72);
      }
      if ("envMapIntensity" in material && typeof material.envMapIntensity === "number") {
        material.envMapIntensity = Math.min(1.35, Math.max(material.envMapIntensity, 1.0));
      }
      if ("roughness" in material && typeof material.roughness === "number") {
        material.roughness = Math.min(0.18, Math.max(material.roughness, 0.02));
      }
    }
  }

  material.needsUpdate = true;
}

function hideMaterial(material: Material) {
  if ("transparent" in material) {
    material.transparent = true;
  }
  if ("opacity" in material && typeof material.opacity === "number") {
    material.opacity = 0;
  }
  if ("depthWrite" in material) {
    material.depthWrite = false;
  }
  if ("depthTest" in material) {
    material.depthTest = false;
  }
  if ("colorWrite" in material) {
    material.colorWrite = false;
  }
  if ("alphaTest" in material && typeof material.alphaTest === "number") {
    material.alphaTest = 1;
  }
}

function repairStationMaterial(
  material: Material,
  materialRepair: NormalizedGlbMaterialRepair | undefined,
  context: MaterialContext,
) {
  const name = "name" in material && typeof material.name === "string"
    ? material.name
    : "";
  const hasBaseMap = Boolean(getTexture(material, "map"));
  const preserveNode = Boolean(
    materialRepair?.preserveNodeNames?.includes(context.nodeName),
  );
  const shouldUseFallback = Boolean(
    materialRepair && (
      materialRepair.fallbackMaterialNames?.includes(name) ||
      materialRepair.fallbackNodeNames?.includes(context.nodeName) ||
      (!hasBaseMap && !preserveNode)
    ),
  );

  if (shouldUseFallback && materialRepair?.fallbackMap && materialRepair.fallbackDetailMap) {
    if ("map" in material) {
      material.map = materialRepair.fallbackMap;
    }
    if ("roughnessMap" in material) {
      material.roughnessMap = materialRepair.fallbackDetailMap;
    }
    if ("bumpMap" in material) {
      material.bumpMap = materialRepair.fallbackDetailMap;
    }
    if ("bumpScale" in material && typeof materialRepair.fallbackBumpScale === "number") {
      material.bumpScale = materialRepair.fallbackBumpScale;
    }
    if ("color" in material && materialRepair.fallbackColor) {
      material.color = new Color(materialRepair.fallbackColor);
    }
    if ("metalness" in material && typeof materialRepair.fallbackMetalness === "number") {
      material.metalness = materialRepair.fallbackMetalness;
    }
    if ("roughness" in material && typeof materialRepair.fallbackRoughness === "number") {
      material.roughness = materialRepair.fallbackRoughness;
    }
  } else {
    if ("metalness" in material && typeof material.metalness === "number") {
      material.metalness = Math.min(1, Math.max(material.metalness, 0.38));
    }
    if ("roughness" in material && typeof material.roughness === "number") {
      material.roughness = Math.min(0.78, Math.max(0.18, material.roughness));
    }
  }

  const shouldForceTransparent = Boolean(
    materialRepair?.transparentMaterialNames?.includes(name),
  );

  if (shouldForceTransparent) {
    if ("transparent" in material) {
      material.transparent = true;
    }
    if ("alphaTest" in material && typeof materialRepair?.alphaTest === "number") {
      material.alphaTest = materialRepair.alphaTest;
    }
    if ("depthWrite" in material) {
      material.depthWrite = true;
    }
  }

  if ("envMapIntensity" in material && typeof material.envMapIntensity === "number") {
    material.envMapIntensity = Math.max(material.envMapIntensity, 0.9);
  }
}

function getTexture(
  material: Material,
  key:
    | "map"
    | "emissiveMap"
    | "normalMap"
    | "roughnessMap"
    | "metalnessMap"
    | "bumpMap"
    | "aoMap",
) {
  const candidate = (material as unknown as Record<string, unknown>)[key];
  return candidate instanceof Texture ? candidate : null;
}
