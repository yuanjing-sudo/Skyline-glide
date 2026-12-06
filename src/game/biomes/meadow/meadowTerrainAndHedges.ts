import * as THREE from 'three';
import {getMeadowTerrainHeight} from './meadowFloraAndTrees';
import type {MeadowTextures} from './meadowTextures';

export interface MeadowTerrainHedgesBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface HedgeSlot {
  group: THREE.Group;
  z: number;
}

/**
 * Adds manicured flowering garden hedgerows studded with pink & purple blooms,
 * low mossy dry-stone garden border walls, distant twilight mountain silhouettes,
 * and floating lavender horizon mist layers to give the Meadow vast panoramic depth.
 */
export function buildMeadowTerrainAndHedges(
  parent: THREE.Group,
  textures: MeadowTextures,
): MeadowTerrainHedgesBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: HedgeSlot[] = [];

  const hedgeMat = new THREE.MeshStandardMaterial({
    map: textures.grassTurfMap,
    color: 0x166534,
    roughness: 0.88,
  });

  const stoneWallMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.92,
  });

  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    emissive: 0x312e81,
    emissiveIntensity: 0.28,
    roughness: 0.9,
  });

  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xe9d5ff,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const rosePinkMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 0.45,
    roughness: 0.45,
  });

  const lavenderMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 0.45,
    roughness: 0.45,
  });

  // Geometries
  const stoneWallGeo = new THREE.BoxGeometry(0.65, 0.72, 16);
  const capStoneGeo = new THREE.BoxGeometry(0.78, 0.14, 16.2);
  const hedgeBushGeo = new THREE.BoxGeometry(1.15, 1.05, 8.5);
  const hedgeTopBloomGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const mountainPeakGeo = new THREE.ConeGeometry(28, 36, 7);
  const mistRibbonGeo = new THREE.PlaneGeometry(42, 4.5);

  disposables.push(
    hedgeMat,
    stoneWallMat,
    mountainMat,
    mistMat,
    rosePinkMat,
    lavenderMat,
    stoneWallGeo,
    capStoneGeo,
    hedgeBushGeo,
    hedgeTopBloomGeo,
    mountainPeakGeo,
    mistRibbonGeo,
  );

  // 1. Distant Twilight Mountain Skyline flanking the Far Horizon
  [-1, 1].forEach((side) => {
    for (let m = 0; m < 6; m++) {
      const peak = new THREE.Mesh(mountainPeakGeo, mountainMat);
      peak.position.set(
        side * (62 + (m % 2) * 14),
        6,
        -20 - m * 34,
      );
      peak.scale.set(1.25, 0.75 + (m % 3) * 0.28, 1.35);
      peak.rotation.y = m * 0.7;
      parent.add(peak);
    }
  });

  // 2. Scrollable Flowering Garden Hedges, Mossy Stone Walls & Meadow Mist
  const slotCount = 8;
  const span = 208;
  for (let i = 0; i < slotCount; i++) {
    const z = -6 - i * (span / slotCount);
    const group = new THREE.Group();

    [-1, 1].forEach((side, sIdx) => {
      const wallX = side * 6.55;
      const wallY = getMeadowTerrainHeight(wallX, z);

      const wall = new THREE.Mesh(stoneWallGeo, stoneWallMat);
      wall.position.set(wallX, wallY + 0.32, 0);
      const cap = new THREE.Mesh(capStoneGeo, stoneWallMat);
      cap.position.set(wallX, wallY + 0.74, 0);
      group.add(wall, cap);

      // Flowering Hedge behind stone wall
      const hx = side * 7.65;
      const hy = getMeadowTerrainHeight(hx, z);
      const hedge = new THREE.Mesh(hedgeBushGeo, hedgeMat);
      hedge.position.set(hx, hy + 0.5, 0);
      group.add(hedge);

      for (let b = 0; b < 5; b++) {
        const bloom = new THREE.Mesh(
          hedgeTopBloomGeo,
          (i + b + sIdx) % 2 === 0 ? rosePinkMat : lavenderMat,
        );
        bloom.position.set(hx, hy + 1.05, -3.4 + b * 1.7);
        group.add(bloom);
      }

      // Low Twilight Lavender Mist Ribbon hovering over outer hillsides
      const mist = new THREE.Mesh(mistRibbonGeo, mistMat);
      mist.position.set(side * 28, 3.6, 0);
      mist.rotation.y = side * 0.35;
      group.add(mist);
    });

    group.position.z = z;
    parent.add(group);
    slots.push({group, z});
  }

  return {
    update: (dt: number, _elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const s of slots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
