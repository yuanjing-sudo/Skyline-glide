import * as THREE from 'three';
import type {SewerTextures} from './sewerTextures';

export interface SewerCavernBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface CisternBay {
  group: THREE.Group;
  z: number;
  side: number;
  raft: THREE.Group;
  steamJets: THREE.Mesh[];
  phase: number;
}

/**
 * Expands the Slimy Sewer perimeter with deep recessed brick cistern chambers,
 * stone support colonnades, bobbing wooden maintenance rafts loaded with glowing
 * chemical drums, and hissing pressurized steam pipe jets venting across the vault.
 */
export function buildSewerCavernExpansion(
  parent: THREE.Group,
  textures: SewerTextures,
): SewerCavernBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const bays: CisternBay[] = [];

  const brickMat = new THREE.MeshStandardMaterial({
    map: textures.brickColorMap,
    normalMap: textures.brickNormalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    color: 0x354a3c,
    roughness: 0.82,
    metalness: 0.08,
  });

  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    roughness: 0.9,
  });

  const drumMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    emissive: 0x15803d,
    emissiveIntensity: 0.55,
    roughness: 0.42,
    metalness: 0.55,
  });

  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xdcfce7,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });

  const grateFloorMat = new THREE.MeshStandardMaterial({
    map: textures.hazardPlateMap,
    roughness: 0.55,
    metalness: 0.58,
  });

  const columnGeo = new THREE.CylinderGeometry(0.62, 0.78, 8.8, 10);
  const plinthGeo = new THREE.BoxGeometry(1.9, 0.8, 1.9);
  const archRibGeo = new THREE.TorusGeometry(4.2, 0.42, 8, 14, Math.PI);
  const walkwayGeo = new THREE.BoxGeometry(1.65, 0.24, 16);
  const raftPlankGeo = new THREE.BoxGeometry(1.85, 0.18, 2.8);
  const drumGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.88, 12);
  const lanternGeo = new THREE.SphereGeometry(0.18, 8, 6);
  const lanternMat = new THREE.MeshBasicMaterial({color: 0xa3e635});
  const steamConeGeo = new THREE.ConeGeometry(0.58, 3.4, 8, 1, true);
  steamConeGeo.rotateZ(Math.PI / 2);

  disposables.push(
    brickMat,
    timberMat,
    drumMat,
    steamMat,
    grateFloorMat,
    lanternMat,
    columnGeo,
    plinthGeo,
    archRibGeo,
    walkwayGeo,
    raftPlankGeo,
    drumGeo,
    lanternGeo,
    steamConeGeo,
  );

  const count = 8;
  const span = 208;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -4 - i * (span / count);
    const group = new THREE.Group();

    // 1. Heavy Stone Vault Colonade & Flanking Recessed Maintenance Ledge
    const colX = side * 8.6;
    const plinth = new THREE.Mesh(plinthGeo, brickMat);
    plinth.position.set(colX, 0.4, 0);
    const column = new THREE.Mesh(columnGeo, brickMat);
    column.position.set(colX, 4.4, 0);
    const sideWalk = new THREE.Mesh(walkwayGeo, grateFloorMat);
    sideWalk.position.set(side * 6.85, 0.22, 0);

    // Side Alcove Groin Arch
    const arch = new THREE.Mesh(archRibGeo, brickMat);
    arch.position.set(side * 9.8, 3.8, 0);
    arch.rotation.y = Math.PI / 2;

    group.add(plinth, column, sideWalk, arch);

    // 2. Floating Wooden Maintenance Raft in the Slime Canal
    const raft = new THREE.Group();
    raft.position.set(side * 5.8, 0.18, 3.8);
    const deck = new THREE.Mesh(raftPlankGeo, timberMat);
    const drumA = new THREE.Mesh(drumGeo, drumMat);
    drumA.position.set(-0.32, 0.52, -0.45);
    const drumB = new THREE.Mesh(drumGeo, drumMat);
    drumB.position.set(0.35, 0.52, 0.35);
    const lamp = new THREE.Mesh(lanternGeo, lanternMat);
    lamp.position.set(0, 0.45, 1.15);
    raft.add(deck, drumA, drumB, lamp);
    group.add(raft);

    // 3. Pressurized Steam Leak Jets erupting from wall pipes
    const steamJets: THREE.Mesh[] = [];
    [-4.2, 4.2].forEach((sz) => {
      const jet = new THREE.Mesh(steamConeGeo, steamMat);
      jet.position.set(side * 7.2, 4.6, sz);
      if (side < 0) jet.rotation.y = Math.PI;
      group.add(jet);
      steamJets.push(jet);
    });

    group.position.z = z;
    parent.add(group);
    bays.push({
      group,
      z,
      side,
      raft,
      steamJets,
      phase: i * 1.1,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const b of bays) {
        b.z += stepZ;
        if (b.z > 24) b.z -= span;
        b.group.position.z = b.z;

        b.raft.position.y = 0.16 + Math.sin(elapsed * 2.4 + b.phase) * 0.07;
        b.raft.rotation.z = Math.sin(elapsed * 1.8 + b.phase) * 0.06;

        for (let k = 0; k < b.steamJets.length; k++) {
          const puff = 0.75 + Math.sin(elapsed * 6.5 + b.phase + k) * 0.38;
          b.steamJets[k].scale.set(puff, 0.8 + puff * 0.25, 0.8 + puff * 0.25);
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
