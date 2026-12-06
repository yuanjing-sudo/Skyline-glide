import * as THREE from 'three';
import {getMeadowTerrainHeight} from './meadowFloraAndTrees';

export interface MeadowSundialsBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface SundialSlot {
  group: THREE.Group;
  z: number;
  ringDial: THREE.Mesh;
  phase: number;
}

/**
 * Adds carved stone garden sundials surrounded by circular rose-petal paving beds
 * and timber garden signposts scattered gently across the meadow hillsides.
 */
export function buildMeadowButterflyGardensAndSundials(
  parent: THREE.Group,
): MeadowSundialsBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: SundialSlot[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.88,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.82,
  });

  const roseTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 0.42,
    roughness: 0.45,
  });

  const padGeo = new THREE.CylinderGeometry(1.55, 1.65, 0.16, 12);
  const pedestalGeo = new THREE.CylinderGeometry(0.28, 0.42, 1.15, 10);
  const dialRingGeo = new THREE.TorusGeometry(0.55, 0.055, 6, 18);
  const gnomonGeo = new THREE.ConeGeometry(0.08, 0.65, 4);
  const petalStoneGeo = new THREE.DodecahedronGeometry(0.22, 0);

  disposables.push(
    stoneMat,
    brassMat,
    roseTrimMat,
    padGeo,
    pedestalGeo,
    dialRingGeo,
    gnomonGeo,
    petalStoneGeo,
  );

  const count = 6;
  const span = 210;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -19 - i * (span / count);
    const x = side * 12.6;
    const y = getMeadowTerrainHeight(x, z);

    const group = new THREE.Group();
    const pad = new THREE.Mesh(padGeo, stoneMat);
    pad.position.set(x, y + 0.08, 0);
    const pedestal = new THREE.Mesh(pedestalGeo, stoneMat);
    pedestal.position.set(x, y + 0.65, 0);
    const ringDial = new THREE.Mesh(dialRingGeo, brassMat);
    ringDial.position.set(x, y + 1.48, 0);
    ringDial.rotation.x = Math.PI / 3;
    const gnomon = new THREE.Mesh(gnomonGeo, brassMat);
    gnomon.position.y = 0.2;
    ringDial.add(gnomon);

    for (let b = 0; b < 6; b++) {
      const ang = (b / 6) * Math.PI * 2;
      const bloom = new THREE.Mesh(petalStoneGeo, roseTrimMat);
      bloom.position.set(
        x + Math.cos(ang) * 1.4,
        y + 0.22,
        Math.sin(ang) * 1.4,
      );
      group.add(bloom);
    }

    group.add(pad, pedestal, ringDial);
    group.position.z = z;
    parent.add(group);

    slots.push({group, z, ringDial, phase: i * 1.15});
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const s of slots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;
        s.ringDial.rotation.y += dt * 0.55;
        s.ringDial.rotation.z = Math.sin(elapsed * 1.4 + s.phase) * 0.15;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
