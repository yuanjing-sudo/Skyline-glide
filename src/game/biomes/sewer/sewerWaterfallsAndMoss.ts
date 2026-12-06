import * as THREE from 'three';
import type {SewerTextures} from './sewerTextures';

export interface SewerWaterfallsBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface WaterfallBay {
  group: THREE.Group;
  z: number;
  side: number;
  splashRings: THREE.Mesh[];
  mossCurtains: THREE.Mesh[];
  crystalClusters: THREE.Mesh[];
  phase: number;
}

/**
 * Adds recessed storm-drain culverts pouring shimmering neon-green slime waterfalls
 * into the side canals—complete with animated falling foam sheets, expanding splash
 * ripples, swaying hanging moss vines, and glowing toxic mineral crystal clusters.
 */
export function buildSewerWaterfallsAndMoss(
  parent: THREE.Group,
  textures: SewerTextures,
): SewerWaterfallsBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const bays: WaterfallBay[] = [];

  const stoneFrameMat = new THREE.MeshStandardMaterial({
    map: textures.brickColorMap,
    normalMap: textures.brickNormalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    color: 0x26382d,
    roughness: 0.85,
  });

  const slimeSheetMat = new THREE.MeshStandardMaterial({
    map: textures.slimeRiverMap,
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveMap: textures.slimeRiverMap,
    emissiveIntensity: 1.35,
    roughness: 0.16,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });

  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0x86efac,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });

  const mossMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    emissive: 0x14532d,
    emissiveIntensity: 0.25,
    roughness: 0.9,
  });

  const crystalMatA = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 1.55,
    roughness: 0.18,
    metalness: 0.2,
  });
  const crystalMatB = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x0d9488,
    emissiveIntensity: 1.55,
    roughness: 0.18,
    metalness: 0.2,
  });

  // Shared Geometries
  const culvertRingGeo = new THREE.TorusGeometry(1.55, 0.36, 8, 16);
  const culvertVoidGeo = new THREE.CircleGeometry(1.42, 16);
  const voidMat = new THREE.MeshBasicMaterial({color: 0x030805});
  const waterfallLipGeo = new THREE.BoxGeometry(0.95, 0.24, 2.2);
  const waterfallCurtainGeo = new THREE.PlaneGeometry(2.05, 5.4, 4, 8);
  const splashRingGeo = new THREE.RingGeometry(0.45, 0.82, 18);
  splashRingGeo.rotateX(-Math.PI / 2);
  const foamMoundGeo = new THREE.SphereGeometry(0.75, 10, 8);
  const mossVineGeo = new THREE.CylinderGeometry(0.05, 0.015, 2.6, 5);
  mossVineGeo.translate(0, -1.3, 0);
  const crystalPrismGeo = new THREE.ConeGeometry(0.26, 1.35, 5);
  crystalPrismGeo.translate(0, 0.675, 0);

  disposables.push(
    stoneFrameMat,
    slimeSheetMat,
    rippleMat,
    mossMat,
    crystalMatA,
    crystalMatB,
    voidMat,
    culvertRingGeo,
    culvertVoidGeo,
    waterfallLipGeo,
    waterfallCurtainGeo,
    splashRingGeo,
    foamMoundGeo,
    mossVineGeo,
    crystalPrismGeo,
  );

  const count = 6;
  const span = 204;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -12 - i * (span / count);
    const group = new THREE.Group();
    const wallX = side * 8.45;
    const culvertY = 4.65;

    // 1. Storm Culvert Mouth & Stone Surround
    const surround = new THREE.Mesh(culvertRingGeo, stoneFrameMat);
    surround.position.set(wallX, culvertY, 0);
    surround.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

    const voidDisc = new THREE.Mesh(culvertVoidGeo, voidMat);
    voidDisc.position.set(wallX + side * 0.08, culvertY, 0);
    voidDisc.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

    const lip = new THREE.Mesh(waterfallLipGeo, stoneFrameMat);
    lip.position.set(wallX - side * 0.45, culvertY - 1.35, 0);

    group.add(surround, voidDisc, lip);

    // 2. Curved Cascading Slime Waterfall Curtain + Base Splash Mound
    const curtain = new THREE.Mesh(waterfallCurtainGeo, slimeSheetMat);
    curtain.position.set(wallX - side * 1.15, culvertY - 2.3, 0);
    curtain.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    curtain.rotation.x = side < 0 ? 0.14 : -0.14;

    const foam = new THREE.Mesh(foamMoundGeo, slimeSheetMat);
    foam.scale.set(1.25, 0.45, 1.55);
    foam.position.set(side * 6.5, 0.14, 0);

    group.add(curtain, foam);

    // Expanding concentric splash ripple rings on the canal surface
    const splashRings: THREE.Mesh[] = [];
    for (let r = 0; r < 2; r++) {
      const ring = new THREE.Mesh(splashRingGeo, rippleMat);
      ring.position.set(side * 6.5, 0.11, 0);
      group.add(ring);
      splashRings.push(ring);
    }

    // 3. Hanging Weeping Sewer Moss Vines along culvert crown & ceiling
    const mossCurtains: THREE.Mesh[] = [];
    for (let m = 0; m < 7; m++) {
      const vine = new THREE.Mesh(mossVineGeo, mossMat);
      const mz = -5.5 + m * 1.85;
      const mx = side * (6.2 + (m % 3) * 0.85);
      const my = 8.4 + (m % 2) * 0.9;
      vine.position.set(mx, my, mz);
      vine.scale.setScalar(0.75 + (m % 3) * 0.35);
      group.add(vine);
      mossCurtains.push(vine);
    }

    // 4. Toxic Mineral Crystal Clusters growing out of damp brick ledges
    const crystalClusters: THREE.Mesh[] = [];
    [-3.6, 3.6].forEach((cz, idx) => {
      const clusterMat = (i + idx) % 2 === 0 ? crystalMatA : crystalMatB;
      for (let k = 0; k < 4; k++) {
        const crystal = new THREE.Mesh(crystalPrismGeo, clusterMat);
        crystal.position.set(side * 7.8, 1.2 + (k % 2) * 0.25, cz + (k - 1.5) * 0.28);
        crystal.rotation.z = side * (0.45 + k * 0.18);
        crystal.rotation.x = (k - 1.5) * 0.22;
        crystal.scale.setScalar(0.65 + (k % 3) * 0.28);
        group.add(crystal);
        crystalClusters.push(crystal);
      }
    });

    group.position.z = z;
    parent.add(group);
    bays.push({
      group,
      z,
      side,
      splashRings,
      mossCurtains,
      crystalClusters,
      phase: i * 1.2,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const b of bays) {
        b.z += stepZ;
        if (b.z > 24) b.z -= span;
        b.group.position.z = b.z;

        for (let r = 0; r < b.splashRings.length; r++) {
          const cycle = ((elapsed * 1.15 + b.phase + r * 0.5) % 1);
          const sc = 0.65 + cycle * 2.1;
          b.splashRings[r].scale.set(sc, 1, sc);
        }

        for (let m = 0; m < b.mossCurtains.length; m++) {
          b.mossCurtains[m].rotation.z =
            Math.sin(elapsed * 2.1 + b.phase + m) * 0.09;
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
