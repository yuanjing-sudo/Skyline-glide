import * as THREE from 'three';
import type {CyberBiomeTextures} from './cyberTextures';

export interface CyberReactorTowersBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface ReactorRig {
  group: THREE.Group;
  z: number;
  side: number;
  turbineRotor: THREE.Group;
  containmentRings: THREE.Mesh[];
  plasmaCore: THREE.Mesh;
  dockDrone: THREE.Group;
  phase: number;
}

/**
 * Constructs monumental outer-flank cybernetic plasma coolant reactors, spiraling energy
 * transfer manifolds, spinning exhaust turbine rotors, glowing harmonic containment rings,
 * and tethered orbital utility drones flanking the skyline corridor.
 */
export function buildCyberReactorTowers(
  parent: THREE.Group,
  textures: CyberBiomeTextures,
): CyberReactorTowersBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const reactors: ReactorRig[] = [];

  const hullMat = new THREE.MeshStandardMaterial({
    map: textures.metalCladdingMap,
    roughnessMap: textures.metalRoughnessMap,
    color: 0x0f172a,
    roughness: 0.44,
    metalness: 0.84,
  });

  const ribMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.72,
  });

  const cyanPlasmaMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 2.3,
    roughness: 0.14,
  });

  const amberPlasmaMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.2,
    roughness: 0.14,
  });

  const glassContainMat = new THREE.MeshStandardMaterial({
    color: 0x082f49,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.55,
  });

  const coreBaseGeo = new THREE.CylinderGeometry(4.4, 5.6, 12, 12);
  const coreWaistGeo = new THREE.CylinderGeometry(3.2, 4.3, 18, 12);
  const coreCrownGeo = new THREE.CylinderGeometry(4.8, 3.3, 8.5, 12);
  const collarRingGeo = new THREE.TorusGeometry(4.65, 0.34, 10, 24);
  collarRingGeo.rotateX(Math.PI / 2);
  const containRingGeo = new THREE.TorusGeometry(5.15, 0.22, 8, 28);
  containRingGeo.rotateX(Math.PI / 2);
  const glassDrumGeo = new THREE.CylinderGeometry(3.65, 3.65, 14, 16);
  const plasmaPillarGeo = new THREE.CylinderGeometry(1.15, 1.15, 15, 12);
  const buttressGeo = new THREE.BoxGeometry(1.4, 24, 2.2);
  const coolantPipeGeo = new THREE.CylinderGeometry(0.45, 0.45, 22, 8);
  const ventLouverGeo = new THREE.BoxGeometry(2.8, 0.35, 1.2);
  const turbineBladeGeo = new THREE.BoxGeometry(7.2, 0.24, 1.1);
  const dockArmGeo = new THREE.BoxGeometry(6.8, 0.42, 0.65);
  const droneBodyGeo = new THREE.OctahedronGeometry(0.9, 1);
  const droneRingGeo = new THREE.TorusGeometry(1.35, 0.1, 6, 18);
  droneRingGeo.rotateX(Math.PI / 2);

  disposables.push(
    hullMat,
    ribMat,
    cyanPlasmaMat,
    amberPlasmaMat,
    glassContainMat,
    coreBaseGeo,
    coreWaistGeo,
    coreCrownGeo,
    collarRingGeo,
    containRingGeo,
    glassDrumGeo,
    plasmaPillarGeo,
    buttressGeo,
    coolantPipeGeo,
    ventLouverGeo,
    turbineBladeGeo,
    dockArmGeo,
    droneBodyGeo,
    droneRingGeo,
  );

  const count = 8;
  const span = 216;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -10 - i * (span / count);
    const group = new THREE.Group();
    const rx = side * (31 + (i % 3) * 3.8);
    const isCyan = i % 2 === 0;
    const energyMat = isCyan ? cyanPlasmaMat : amberPlasmaMat;

    const tower = new THREE.Group();
    tower.position.set(rx, -14, 0);

    // Tiered cooling reactor silhouette
    const base = new THREE.Mesh(coreBaseGeo, hullMat);
    base.position.y = 6;
    const waist = new THREE.Mesh(coreWaistGeo, ribMat);
    waist.position.y = 21;
    const crown = new THREE.Mesh(coreCrownGeo, hullMat);
    crown.position.y = 34;

    const glassDrum = new THREE.Mesh(glassDrumGeo, glassContainMat);
    glassDrum.position.y = 21;
    const plasmaCore = new THREE.Mesh(plasmaPillarGeo, energyMat);
    plasmaCore.position.y = 21;

    tower.add(base, waist, crown, glassDrum, plasmaCore);

    // 4 heavy radial structural buttresses & coolant manifolds
    for (let b = 0; b < 4; b++) {
      const ang = (b / 4) * Math.PI * 2 + Math.PI / 4;
      const buttress = new THREE.Mesh(buttressGeo, ribMat);
      buttress.position.set(Math.cos(ang) * 4.5, 16, Math.sin(ang) * 4.5);
      buttress.rotation.y = -ang;
      tower.add(buttress);

      const pipe = new THREE.Mesh(coolantPipeGeo, hullMat);
      pipe.position.set(Math.cos(ang) * 5.2, 18, Math.sin(ang) * 5.2);
      tower.add(pipe);

      // Louvered exhaust gills near crown
      for (let v = 0; v < 3; v++) {
        const louver = new THREE.Mesh(ventLouverGeo, energyMat);
        louver.position.set(
          Math.cos(ang) * 4.2,
          31.5 + v * 1.25,
          Math.sin(ang) * 4.2,
        );
        louver.rotation.y = -ang;
        tower.add(louver);
      }
    }

    // Horizontal armored collars & kinetic harmonic rings
    [12, 30, 38].forEach((cy) => {
      const collar = new THREE.Mesh(collarRingGeo, hullMat);
      collar.position.y = cy;
      tower.add(collar);
    });

    const containmentRings: THREE.Mesh[] = [];
    [17, 21, 25].forEach((ry, idx) => {
      const ring = new THREE.Mesh(containRingGeo, energyMat);
      ring.position.y = ry;
      ring.rotation.x = Math.PI / 2 + (idx - 1) * 0.18;
      tower.add(ring);
      containmentRings.push(ring);
    });

    // Top exhaust turbine blades
    const turbineRotor = new THREE.Group();
    turbineRotor.position.y = 38.4;
    for (let t = 0; t < 3; t++) {
      const blade = new THREE.Mesh(turbineBladeGeo, ribMat);
      blade.rotation.y = (t / 3) * Math.PI;
      turbineRotor.add(blade);
    }
    tower.add(turbineRotor);

    // Cantilevered orbital drone dock arm + hovering maintenance drone
    const dockArm = new THREE.Mesh(dockArmGeo, hullMat);
    dockArm.position.set(-side * 5.6, 28, 0);
    tower.add(dockArm);

    const dockDrone = new THREE.Group();
    dockDrone.position.set(-side * 8.4, 29.2, 0);
    const dBody = new THREE.Mesh(droneBodyGeo, ribMat);
    const dRing = new THREE.Mesh(droneRingGeo, energyMat);
    dockDrone.add(dBody, dRing);
    tower.add(dockDrone);

    group.add(tower);
    group.position.z = z;
    parent.add(group);

    reactors.push({
      group,
      z,
      side,
      turbineRotor,
      containmentRings,
      plasmaCore,
      dockDrone,
      phase: i * 0.9,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const r of reactors) {
        r.z += stepZ;
        if (r.z > 24) {
          r.z -= span;
        }
        r.group.position.z = r.z;

        r.turbineRotor.rotation.y += dt * 3.8 * r.side;
        const corePulse = 0.92 + Math.sin(elapsed * 4.5 + r.phase) * 0.14;
        r.plasmaCore.scale.set(corePulse, 1, corePulse);

        for (let k = 0; k < r.containmentRings.length; k++) {
          const ring = r.containmentRings[k];
          ring.rotation.z += dt * (1.2 + k * 0.45) * (k % 2 === 0 ? 1 : -1);
        }

        r.dockDrone.position.y = 29.2 + Math.sin(elapsed * 2.4 + r.phase) * 0.85;
        r.dockDrone.rotation.y += dt * 1.8;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
