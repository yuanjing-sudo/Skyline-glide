import * as THREE from 'three';
import type {SewerTextures} from './sewerTextures';

export interface SewerCatwalkPipesBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface PipeGallerySlot {
  group: THREE.Group;
  z: number;
  valves: THREE.Mesh[];
  vortexRings: THREE.Mesh[];
  phase: number;
}

/**
 * Adds heavy arched overhead header pipes with bolted flange rings, animated red
 * hand-wheel shutoff valves, and swirling slime canal drain whirlpools.
 */
export function buildSewerCatwalkPipesAndValves(
  parent: THREE.Group,
  textures: SewerTextures,
): SewerCatwalkPipesBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: PipeGallerySlot[] = [];

  const pipeMat = new THREE.MeshStandardMaterial({
    map: textures.rustyPipeMap,
    color: 0x3f4e45,
    roughness: 0.58,
    metalness: 0.72,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.35,
    metalness: 0.82,
  });

  const redValveMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.4,
    metalness: 0.35,
  });

  const whirlpoolMat = new THREE.MeshBasicMaterial({
    color: 0x86efac,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });

  const archPipeGeo = new THREE.TorusGeometry(8.2, 0.32, 8, 22, Math.PI);
  const flangeRingGeo = new THREE.TorusGeometry(0.42, 0.08, 6, 12);
  const valveWheelGeo = new THREE.TorusGeometry(0.38, 0.06, 6, 14);
  const spokeGeo = new THREE.BoxGeometry(0.72, 0.06, 0.06);
  const vortexRingGeo = new THREE.RingGeometry(0.42, 0.72, 16);
  vortexRingGeo.rotateX(-Math.PI / 2);

  disposables.push(
    pipeMat,
    brassMat,
    redValveMat,
    whirlpoolMat,
    archPipeGeo,
    flangeRingGeo,
    valveWheelGeo,
    spokeGeo,
    vortexRingGeo,
  );

  const count = 6;
  const span = 210;

  for (let i = 0; i < count; i++) {
    const z = -8 - i * (span / count);
    const group = new THREE.Group();
    const valves: THREE.Mesh[] = [];
    const vortexRings: THREE.Mesh[] = [];

    // Dual arched header pipes hugging ceiling ribs
    [-0.9, 0.9].forEach((pz) => {
      const arch = new THREE.Mesh(archPipeGeo, pipeMat);
      arch.position.set(0, 1.4, pz);
      group.add(arch);

      [-0.6, 0.6].forEach((angOff) => {
        const flange = new THREE.Mesh(flangeRingGeo, brassMat);
        const a = Math.PI / 2 + angOff;
        flange.position.set(Math.cos(a) * 8.2, 1.4 + Math.sin(a) * 8.2, pz);
        flange.rotation.z = a;
        group.add(flange);
      });
    });

    // Hanging red valve wheels along shoulders
    [-6.2, 6.2].forEach((vx) => {
      const wheel = new THREE.Mesh(valveWheelGeo, redValveMat);
      wheel.position.set(vx, 3.2, 0);
      const sp = new THREE.Mesh(spokeGeo, redValveMat);
      wheel.add(sp);
      group.add(wheel);
      valves.push(wheel);

      // Swirling Slime Canal Drain Whirlpool
      const vortex = new THREE.Mesh(vortexRingGeo, whirlpoolMat);
      vortex.position.set(vx < 0 ? -5.8 : 5.8, 0.11, 2.5);
      group.add(vortex);
      vortexRings.push(vortex);
    });

    group.position.z = z;
    parent.add(group);
    slots.push({group, z, valves, vortexRings, phase: i * 1.15});
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const s of slots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;
        for (const v of s.valves) {
          v.rotation.z += dt * 1.9;
        }
        for (let r = 0; r < s.vortexRings.length; r++) {
          const ring = s.vortexRings[r];
          ring.rotation.y += dt * 3.8;
          const sc = 0.8 + Math.sin(elapsed * 3.2 + s.phase + r) * 0.25;
          ring.scale.set(sc, 1, sc);
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
