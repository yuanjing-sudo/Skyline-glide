import * as THREE from 'three';
import type {GalaxyTextures} from './galaxyTextures';

export interface GalaxyCosmicPhenomenaBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface CrystalCluster {
  group: THREE.Group;
  z: number;
  rotAxis: number;
}

/**
 * Adds awe-inspiring deep-space cosmic phenomena to the Galaxy Run sky: a luminous
 * accretion-disk Black Hole quasar with tilted gravitational lensing halo and polar beam,
 * dual-lobe Hourglass Planetary Nebulae, and drifting clusters of glowing space-ice crystals.
 */
export function buildGalaxyCosmicPhenomena(
  parent: THREE.Group,
  textures: GalaxyTextures,
): GalaxyCosmicPhenomenaBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const clusters: CrystalCluster[] = [];

  // 1. Swirling Accretion-Disk Black Hole / Quasar Monument
  const quasarGroup = new THREE.Group();
  const eventHorizonGeo = new THREE.SphereGeometry(5.2, 28, 22);
  const horizonMat = new THREE.MeshBasicMaterial({color: 0x020208});

  const photonRingGeo = new THREE.TorusGeometry(5.55, 0.28, 12, 48);
  const photonRingMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.92,
  });

  const accretionGeo = new THREE.RingGeometry(6.2, 16.5, 48);
  accretionGeo.rotateX(Math.PI / 2);
  const accretionMat = new THREE.MeshBasicMaterial({
    map: textures.ringMaps[1 % textures.ringMaps.length],
    color: 0xf59e0b,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const lensingHaloGeo = new THREE.TorusGeometry(9.8, 0.45, 10, 44);
  const lensingHaloMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const quasarBeamGeo = new THREE.ConeGeometry(2.2, 42, 16, 1, true);
  quasarBeamGeo.translate(0, 21, 0);
  const quasarBeamMat = new THREE.MeshBasicMaterial({
    color: 0xc084fc,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  disposables.push(
    eventHorizonGeo,
    horizonMat,
    photonRingGeo,
    photonRingMat,
    accretionGeo,
    accretionMat,
    lensingHaloGeo,
    lensingHaloMat,
    quasarBeamGeo,
    quasarBeamMat,
  );

  const horizonMesh = new THREE.Mesh(eventHorizonGeo, horizonMat);
  const photonRing = new THREE.Mesh(photonRingGeo, photonRingMat);
  const accretionDisk = new THREE.Mesh(accretionGeo, accretionMat);
  const lensingHalo = new THREE.Mesh(lensingHaloGeo, lensingHaloMat);
  const beamTop = new THREE.Mesh(quasarBeamGeo, quasarBeamMat);
  const beamBot = new THREE.Mesh(quasarBeamGeo, quasarBeamMat);
  beamBot.rotation.z = Math.PI;

  quasarGroup.add(
    horizonMesh,
    photonRing,
    accretionDisk,
    lensingHalo,
    beamTop,
    beamBot,
  );
  quasarGroup.position.set(-48, 34, -158);
  quasarGroup.rotation.set(0.28, 0, -0.35);
  parent.add(quasarGroup);

  // 2. Hourglass Planetary Nebula Crown on Opposite Horizon
  const nebulaShellGeo = new THREE.ConeGeometry(11, 18, 22, 1, true);
  const nebulaShellMat = new THREE.MeshBasicMaterial({
    map: textures.nebulaMaps[0],
    color: 0xe879f9,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const whiteDwarfGeo = new THREE.SphereGeometry(1.4, 16, 12);
  const whiteDwarfMat = new THREE.MeshBasicMaterial({color: 0xe0f2fe});
  disposables.push(nebulaShellGeo, nebulaShellMat, whiteDwarfGeo, whiteDwarfMat);

  const hourglassGroup = new THREE.Group();
  const lobeTop = new THREE.Mesh(nebulaShellGeo, nebulaShellMat);
  lobeTop.position.y = -9;
  const lobeBot = new THREE.Mesh(nebulaShellGeo, nebulaShellMat);
  lobeBot.rotation.x = Math.PI;
  lobeBot.position.y = 9;
  const dwarfCore = new THREE.Mesh(whiteDwarfGeo, whiteDwarfMat);
  hourglassGroup.add(lobeTop, lobeBot, dwarfCore);
  hourglassGroup.position.set(46, 29, -142);
  hourglassGroup.rotation.z = 0.48;
  parent.add(hourglassGroup);

  // 3. Drifting Cryogenic Space-Ice Crystal Clusters framing Midground
  const crystalPrismGeo = new THREE.OctahedronGeometry(0.95, 0);
  crystalPrismGeo.scale(0.55, 1.9, 0.55);
  const crystalMatA = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x0284c7,
    emissiveIntensity: 1.1,
    roughness: 0.14,
    metalness: 0.35,
  });
  const crystalMatB = new THREE.MeshStandardMaterial({
    color: 0xd8b4fe,
    emissive: 0x7e22ce,
    emissiveIntensity: 1.0,
    roughness: 0.14,
    metalness: 0.35,
  });
  disposables.push(crystalPrismGeo, crystalMatA, crystalMatB);

  const clusterCount = 10;
  const span = 210;
  for (let i = 0; i < clusterCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -10 - i * (span / clusterCount);
    const group = new THREE.Group();
    const mat = i % 2 === 0 ? crystalMatA : crystalMatB;

    for (let k = 0; k < 5; k++) {
      const shard = new THREE.Mesh(crystalPrismGeo, mat);
      shard.rotation.set(k * 0.55, k * 1.1, k * 0.42);
      shard.scale.setScalar(0.55 + (k % 3) * 0.3);
      group.add(shard);
    }

    group.position.set(
      side * (16.5 + (i % 4) * 3.8),
      3.8 + (i % 5) * 2.2,
      z,
    );
    parent.add(group);
    clusters.push({
      group,
      z,
      rotAxis: (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 3) * 0.2),
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      quasarGroup.position.z += forwardSpeed * 0.08 * dt;
      if (quasarGroup.position.z > 10) quasarGroup.position.z -= 210;
      accretionDisk.rotation.z += dt * 1.25;
      lensingHalo.rotation.y += dt * 0.45;
      const pulse = 1 + Math.sin(elapsed * 2.6) * 0.06;
      photonRing.scale.setScalar(pulse);

      hourglassGroup.position.z += forwardSpeed * 0.1 * dt;
      if (hourglassGroup.position.z > 10) hourglassGroup.position.z -= 200;
      hourglassGroup.rotation.y += dt * 0.28;

      const stepZ = forwardSpeed * dt;
      for (const c of clusters) {
        c.z += stepZ * 0.65;
        if (c.z > 22) c.z -= span;
        c.group.position.z = c.z;
        c.group.rotation.x += dt * c.rotAxis;
        c.group.rotation.y += dt * c.rotAxis * 0.7;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
