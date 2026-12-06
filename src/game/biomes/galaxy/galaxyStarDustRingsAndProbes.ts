import * as THREE from 'three';
import type {GalaxyTextures} from './galaxyTextures';

export interface GalaxyProbesBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface ProbeUnit {
  group: THREE.Group;
  dish: THREE.Mesh;
  beacon: THREE.Mesh;
  z: number;
  baseX: number;
  baseY: number;
  phase: number;
}

/**
 * Adds deep-space astronomical star-mapping probes with golden solar sails and
 * twinkling chromatic dust-ring halos framing the far outer starfield lanes.
 */
export function buildGalaxyStarDustRingsAndProbes(
  parent: THREE.Group,
  textures: GalaxyTextures,
): GalaxyProbesBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const probes: ProbeUnit[] = [];

  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.88,
  });

  const solarSailMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x2563eb,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.72,
  });

  const beaconMat = new THREE.MeshBasicMaterial({color: 0xfef08a});

  const dustRingMat = new THREE.MeshBasicMaterial({
    map: textures.ringMaps[0],
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const coreGeo = new THREE.OctahedronGeometry(0.42, 0);
  const dishGeo = new THREE.ConeGeometry(0.55, 0.28, 12, 1, true);
  dishGeo.rotateX(Math.PI);
  const sailWingGeo = new THREE.BoxGeometry(2.2, 0.04, 0.65);
  const mastGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6);
  const beaconGeo = new THREE.SphereGeometry(0.11, 6, 6);
  const haloRingGeo = new THREE.RingGeometry(12, 15.5, 42);
  haloRingGeo.rotateX(Math.PI / 2.6);

  disposables.push(
    goldFoilMat,
    solarSailMat,
    beaconMat,
    dustRingMat,
    coreGeo,
    dishGeo,
    sailWingGeo,
    mastGeo,
    beaconGeo,
    haloRingGeo,
  );

  // Distant tilted cosmic dust arcs flanking high zenith
  const farHaloL = new THREE.Mesh(haloRingGeo, dustRingMat);
  farHaloL.position.set(-42, 30, -110);
  farHaloL.rotation.z = 0.45;
  const farHaloR = new THREE.Mesh(haloRingGeo, dustRingMat);
  farHaloR.position.set(44, 28, -148);
  farHaloR.rotation.z = -0.38;
  parent.add(farHaloL, farHaloR);

  const count = 6;
  const span = 210;
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -14 - i * (span / count);
    const baseX = side * (11.5 + (i % 3) * 2.4);
    const baseY = 5.4 + (i % 3) * 1.8;

    const group = new THREE.Group();
    const core = new THREE.Mesh(coreGeo, goldFoilMat);
    const sailL = new THREE.Mesh(sailWingGeo, solarSailMat);
    sailL.position.x = -1.3;
    const sailR = new THREE.Mesh(sailWingGeo, solarSailMat);
    sailR.position.x = 1.3;
    const mast = new THREE.Mesh(mastGeo, goldFoilMat);
    mast.position.y = 0.52;
    const dish = new THREE.Mesh(dishGeo, goldFoilMat);
    dish.position.y = -0.42;
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.y = 0.96;

    group.add(core, sailL, sailR, mast, dish, beacon);
    group.position.set(baseX, baseY, z);
    parent.add(group);

    probes.push({
      group,
      dish,
      beacon,
      z,
      baseX,
      baseY,
      phase: i * 1.25,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      farHaloL.rotation.z += dt * 0.08;
      farHaloR.rotation.z -= dt * 0.08;
      const stepZ = forwardSpeed * dt;
      for (const p of probes) {
        p.z += stepZ * 0.72;
        if (p.z > 22) p.z -= span;
        p.group.position.set(
          p.baseX,
          p.baseY + Math.sin(elapsed * 1.9 + p.phase) * 0.38,
          p.z,
        );
        p.group.rotation.y += dt * 0.55;
        p.dish.rotation.z = Math.sin(elapsed * 2.2 + p.phase) * 0.25;
        p.beacon.scale.setScalar(
          Math.sin(elapsed * 5 + p.phase) > 0 ? 1.35 : 0.45,
        );
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
