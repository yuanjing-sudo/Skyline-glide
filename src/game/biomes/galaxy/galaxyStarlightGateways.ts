import * as THREE from 'three';
import type {GalaxyTextures} from './galaxyTextures';

export interface GalaxyStarlightGatewaysBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface StarlightGateway {
  group: THREE.Group;
  z: number;
  compass: THREE.Group;
  haloRing: THREE.Mesh;
  phase: number;
}

/**
 * Constructs luminous starlight crystal gateways framing the Galaxy Run route,
 * rotating celestial compass roses overhead, and distant red-giant corona rings.
 */
export function buildGalaxyStarlightGateways(
  parent: THREE.Group,
  textures: GalaxyTextures,
): GalaxyStarlightGatewaysBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const gateways: StarlightGateway[] = [];

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x3b82f6,
    emissiveIntensity: 1.35,
    roughness: 0.15,
    metalness: 0.5,
  });

  const yellowStarMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 1.85,
    roughness: 0.16,
  });

  const haloMat = new THREE.MeshBasicMaterial({
    map: textures.ringMaps[0],
    color: 0xe879f9,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });

  const pillarSpireGeo = new THREE.ConeGeometry(0.62, 6.2, 5);
  const diamondGeo = new THREE.OctahedronGeometry(0.75, 0);
  const spikeGeo = new THREE.ConeGeometry(0.16, 2.2, 4);
  const haloRingGeo = new THREE.TorusGeometry(6.8, 0.14, 8, 36, Math.PI);

  disposables.push(
    crystalMat,
    yellowStarMat,
    haloMat,
    pillarSpireGeo,
    diamondGeo,
    spikeGeo,
    haloRingGeo,
  );

  const count = 6;
  const span = 210;

  for (let i = 0; i < count; i++) {
    const z = -18 - i * (span / count);
    const group = new THREE.Group();

    [-7.8, 7.8].forEach((gx) => {
      const spireUp = new THREE.Mesh(pillarSpireGeo, crystalMat);
      spireUp.position.set(gx, 3.1, 0);
      const spireDown = new THREE.Mesh(pillarSpireGeo, crystalMat);
      spireDown.rotation.x = Math.PI;
      spireDown.scale.setScalar(0.55);
      spireDown.position.set(gx, -1.6, 0);
      group.add(spireUp, spireDown);
    });

    const haloRing = new THREE.Mesh(haloRingGeo, haloMat);
    haloRing.position.set(0, 6.2, 0);
    group.add(haloRing);

    const compass = new THREE.Group();
    compass.position.set(0, 9.8, 0);
    const core = new THREE.Mesh(diamondGeo, yellowStarMat);
    compass.add(core);
    for (let s = 0; s < 4; s++) {
      const spike = new THREE.Mesh(spikeGeo, yellowStarMat);
      spike.rotation.z = (s / 4) * Math.PI * 2;
      compass.add(spike);
    }
    group.add(compass);

    group.position.z = z;
    parent.add(group);
    gateways.push({
      group,
      z,
      compass,
      haloRing,
      phase: i * 1.15,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const gw of gateways) {
        gw.z += stepZ;
        if (gw.z > 24) gw.z -= span;
        gw.group.position.z = gw.z;

        gw.compass.rotation.y += dt * 1.4;
        gw.compass.rotation.z = Math.sin(elapsed * 1.6 + gw.phase) * 0.25;
        gw.haloRing.scale.setScalar(
          0.95 + Math.sin(elapsed * 2.2 + gw.phase) * 0.06,
        );
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
