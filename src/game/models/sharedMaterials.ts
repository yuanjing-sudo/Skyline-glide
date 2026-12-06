import * as THREE from 'three';
import {getLiverySpec} from '../systems/boardsCatalog';
import type {DeckLiveryId} from '../types';
import type {CityTextureBundle} from '../textures/cityTextures';
import type {EmblemTextureBundle} from '../textures/emblemTextures';
import type {TrackTextureBundle} from '../textures/trackTextures';

export interface WorldMaterials {
  carbonMat: THREE.MeshStandardMaterial;
  deckSurfaceMat: THREE.MeshStandardMaterial;
  titaniumMat: THREE.MeshStandardMaterial;
  suitMat: THREE.MeshStandardMaterial;
  jacketMat: THREE.MeshStandardMaterial;
  scarfMat: THREE.MeshStandardMaterial;
  visorMat: THREE.MeshPhysicalMaterial;
  boardGlowMat: THREE.MeshStandardMaterial;
  cyanGlowMat: THREE.MeshStandardMaterial;
  amberGlowMat: THREE.MeshStandardMaterial;
  redGlowMat: THREE.MeshStandardMaterial;
  emeraldGlowMat: THREE.MeshStandardMaterial;
  tramBodyMat: THREE.MeshStandardMaterial;
  tramSideMat: THREE.MeshStandardMaterial;
  tramGlassMat: THREE.MeshStandardMaterial;
  chevronMat: THREE.MeshStandardMaterial;
  boostPadMat: THREE.MeshStandardMaterial;
  grindRailMat: THREE.MeshStandardMaterial;
  darkFrameMat: THREE.MeshStandardMaterial;
  droneHullMat: THREE.MeshStandardMaterial;
  shardCoreMat: THREE.MeshStandardMaterial;
  shardCageMat: THREE.MeshStandardMaterial;
  mult2xFaceMat: THREE.MeshStandardMaterial;
  mult3xFaceMat: THREE.MeshStandardMaterial;
  magnetFaceMat: THREE.MeshStandardMaterial;
  shieldFaceMat: THREE.MeshStandardMaterial;
  buildingMats: THREE.MeshStandardMaterial[];
  billboardMats: THREE.MeshStandardMaterial[];
  archSignMats: THREE.MeshStandardMaterial[];
  applyLivery: (liveryId: DeckLiveryId) => void;
  dispose: () => void;
}

export function createWorldMaterials(
  trackTex: TrackTextureBundle,
  cityTex: CityTextureBundle,
  emblemTex: EmblemTextureBundle,
  isSoftwareGl: boolean,
): WorldMaterials {
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x161d2e,
    roughness: 0.72,
    metalness: 0.18,
  });

  const deckSurfaceMat = new THREE.MeshStandardMaterial({
    map: emblemTex.deckGraphicMaps.obsidian,
    roughness: 0.55,
    metalness: 0.25,
  });

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.22,
    metalness: 0.88,
  });

  const suitMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.68,
    metalness: 0.14,
  });

  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.48,
    metalness: 0.35,
  });

  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x083344,
    emissiveIntensity: 0.65,
    roughness: 0.58,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });

  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    roughness: 0.1,
    metalness: 0.3,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    emissive: 0x083344,
    emissiveIntensity: 0.85,
  });

  const boardGlowMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.75,
    roughness: 0.2,
    metalness: 0.4,
  });

  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.65,
    roughness: 0.2,
    metalness: 0.4,
  });

  const amberGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.22,
    metalness: 0.4,
  });

  const redGlowMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.7,
    roughness: 0.22,
    metalness: 0.35,
  });

  const emeraldGlowMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.55,
    roughness: 0.22,
    metalness: 0.35,
  });

  const tramBodyMat = new THREE.MeshStandardMaterial({
    color: 0x263248,
    roughness: 0.32,
    metalness: 0.78,
  });

  const tramSideMat = new THREE.MeshStandardMaterial({
    map: cityTex.tramSideMap,
    emissive: 0x38bdf8,
    emissiveMap: cityTex.tramSideMap,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.65,
  });

  const tramGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.58,
    roughness: 0.12,
    metalness: 0.25,
    transparent: !isSoftwareGl,
    opacity: isSoftwareGl ? 1 : 0.88,
  });

  const chevronMat = new THREE.MeshStandardMaterial({
    map: trackTex.chevronHazardMap,
    roughness: 0.48,
    metalness: 0.24,
  });

  const boostPadMat = new THREE.MeshStandardMaterial({
    map: trackTex.boostPadMap,
    emissive: 0x06b6d4,
    emissiveMap: trackTex.boostPadMap,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.5,
  });

  const grindRailMat = new THREE.MeshStandardMaterial({
    map: trackTex.railMetalMap,
    emissive: 0x0284c7,
    emissiveIntensity: 0.42,
    roughness: 0.2,
    metalness: 0.9,
  });

  const darkFrameMat = new THREE.MeshStandardMaterial({
    color: 0x131a29,
    roughness: 0.56,
    metalness: 0.64,
  });

  const droneHullMat = new THREE.MeshStandardMaterial({
    color: 0x1e2536,
    roughness: 0.28,
    metalness: 0.82,
  });

  const shardCoreMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.85,
    roughness: 0.14,
    metalness: 0.25,
  });

  const shardCageMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.92,
    wireframe: true,
  });

  const mult2xFaceMat = new THREE.MeshStandardMaterial({
    map: emblemTex.multiplier2xMap,
    emissive: 0xf59e0b,
    emissiveMap: emblemTex.multiplier2xMap,
    emissiveIntensity: 0.72,
    roughness: 0.24,
    metalness: 0.4,
  });

  const mult3xFaceMat = new THREE.MeshStandardMaterial({
    map: emblemTex.multiplier3xMap,
    emissive: 0xef4444,
    emissiveMap: emblemTex.multiplier3xMap,
    emissiveIntensity: 0.82,
    roughness: 0.24,
    metalness: 0.4,
  });

  const magnetFaceMat = new THREE.MeshStandardMaterial({
    map: emblemTex.magnetPulseMap,
    emissive: 0x06b6d4,
    emissiveMap: emblemTex.magnetPulseMap,
    emissiveIntensity: 0.75,
    roughness: 0.24,
    metalness: 0.4,
  });

  const shieldFaceMat = new THREE.MeshStandardMaterial({
    map: emblemTex.shieldCoreMap,
    emissive: 0x10b981,
    emissiveMap: emblemTex.shieldCoreMap,
    emissiveIntensity: 0.75,
    roughness: 0.24,
    metalness: 0.4,
  });

  const buildingMats = cityTex.facadeMaps.map(
    (bMap) =>
      new THREE.MeshStandardMaterial({
        map: bMap,
        emissive: 0xffffff,
        emissiveMap: bMap,
        emissiveIntensity: 0.42,
        roughness: 0.28,
        metalness: 0.65,
      }),
  );

  const billboardMats = cityTex.billboardMaps.map(
    (bbMap) =>
      new THREE.MeshStandardMaterial({
        map: bbMap,
        emissive: 0xffffff,
        emissiveMap: bbMap,
        emissiveIntensity: 0.78,
        roughness: 0.25,
        metalness: 0.2,
      }),
  );

  const archSignMats = cityTex.archSignMaps.map(
    (sMap) =>
      new THREE.MeshStandardMaterial({
        map: sMap,
        emissive: 0xffffff,
        emissiveMap: sMap,
        emissiveIntensity: 0.85,
        roughness: 0.2,
        metalness: 0.2,
      }),
  );

  const applyLivery = (liveryId: DeckLiveryId) => {
    const spec = getLiverySpec(liveryId);
    carbonMat.color.setHex(spec.deckHex);
    titaniumMat.color.setHex(spec.trimHex);
    boardGlowMat.color.setHex(spec.glowHex);
    boardGlowMat.emissive.setHex(spec.glowHex);
    suitMat.color.setHex(spec.suitHex);
    scarfMat.color.setHex(spec.glowHex);
    scarfMat.emissive.setHex(spec.glowHex);
    visorMat.color.setHex(spec.glowHex);
    const tex = emblemTex.deckGraphicMaps[liveryId];
    if (tex) {
      deckSurfaceMat.map = tex;
      deckSurfaceMat.needsUpdate = true;
    }
  };

  const allDisposables = [
    carbonMat,
    deckSurfaceMat,
    titaniumMat,
    suitMat,
    jacketMat,
    scarfMat,
    visorMat,
    boardGlowMat,
    cyanGlowMat,
    amberGlowMat,
    redGlowMat,
    emeraldGlowMat,
    tramBodyMat,
    tramSideMat,
    tramGlassMat,
    chevronMat,
    boostPadMat,
    grindRailMat,
    darkFrameMat,
    droneHullMat,
    shardCoreMat,
    shardCageMat,
    mult2xFaceMat,
    mult3xFaceMat,
    magnetFaceMat,
    shieldFaceMat,
    ...buildingMats,
    ...billboardMats,
    ...archSignMats,
  ];

  return {
    carbonMat,
    deckSurfaceMat,
    titaniumMat,
    suitMat,
    jacketMat,
    scarfMat,
    visorMat,
    boardGlowMat,
    cyanGlowMat,
    amberGlowMat,
    redGlowMat,
    emeraldGlowMat,
    tramBodyMat,
    tramSideMat,
    tramGlassMat,
    chevronMat,
    boostPadMat,
    grindRailMat,
    darkFrameMat,
    droneHullMat,
    shardCoreMat,
    shardCageMat,
    mult2xFaceMat,
    mult3xFaceMat,
    magnetFaceMat,
    shieldFaceMat,
    buildingMats,
    billboardMats,
    archSignMats,
    applyLivery,
    dispose: () => {
      allDisposables.forEach((m) => m.dispose());
    },
  };
}
