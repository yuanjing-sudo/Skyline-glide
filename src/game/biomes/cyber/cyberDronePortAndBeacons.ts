import * as THREE from 'three';
import type {CyberBiomeTextures} from './cyberTextures';

export interface CyberDronePortBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface CargoDockSlot {
  group: THREE.Group;
  z: number;
  side: number;
  craneTrolley: THREE.Mesh;
  cargoContainer: THREE.Mesh;
  laserRelay: THREE.Mesh;
  phase: number;
}

/**
 * Adds cantilevered high-altitude cyber cargo-drone ports with animated magnetic
 * gantry cranes hoisting glowing memory-core containers and skyward orbital relay beams.
 */
export function buildCyberDronePortAndBeacons(
  parent: THREE.Group,
  textures: CyberBiomeTextures,
): CyberDronePortBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: CargoDockSlot[] = [];

  const frameMat = new THREE.MeshStandardMaterial({
    map: textures.metalCladdingMap,
    roughnessMap: textures.metalRoughnessMap,
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.8,
  });

  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  const amberGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });

  const padMat = new THREE.MeshStandardMaterial({
    map: textures.helipadMap,
    roughness: 0.65,
    metalness: 0.35,
  });

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const dockDeckGeo = new THREE.BoxGeometry(6.4, 0.52, 9.6);
  const gantryPillarGeo = new THREE.BoxGeometry(0.45, 5.8, 0.45);
  const gantryBridgeGeo = new THREE.BoxGeometry(6.8, 0.48, 0.55);
  const trolleyGeo = new THREE.BoxGeometry(1.1, 0.45, 0.9);
  const cableGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6);
  const containerGeo = new THREE.BoxGeometry(1.85, 1.35, 3.2);
  const beaconConeGeo = new THREE.ConeGeometry(0.9, 32, 12, 1, true);
  beaconConeGeo.translate(0, 16, 0);
  const chevronGeo = new THREE.BoxGeometry(0.8, 0.12, 0.3);

  disposables.push(
    frameMat,
    cyanGlowMat,
    amberGlowMat,
    padMat,
    beamMat,
    dockDeckGeo,
    gantryPillarGeo,
    gantryBridgeGeo,
    trolleyGeo,
    cableGeo,
    containerGeo,
    beaconConeGeo,
    chevronGeo,
  );

  const count = 6;
  const span = 210;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -16 - i * (span / count);
    const group = new THREE.Group();
    const dx = side * 14.5;
    const dy = 14.2 + (i % 2) * 3.4;

    const deck = new THREE.Mesh(dockDeckGeo, padMat);
    deck.position.set(dx, dy, 0);
    group.add(deck);

    // 4 Corner Crane Pillars & Overhead Crossbeam
    [
      [-2.8, -4.2],
      [2.8, -4.2],
      [-2.8, 4.2],
      [2.8, 4.2],
    ].forEach(([px, pz]) => {
      const pil = new THREE.Mesh(gantryPillarGeo, frameMat);
      pil.position.set(dx + px, dy + 3.1, pz);
      group.add(pil);
    });

    [-4.2, 4.2].forEach((bz) => {
      const bridge = new THREE.Mesh(gantryBridgeGeo, frameMat);
      bridge.position.set(dx, dy + 6.1, bz);
      group.add(bridge);
    });

    // Animated Magnetic Hoist Trolley & Cargo Pod
    const craneTrolley = new THREE.Mesh(trolleyGeo, amberGlowMat);
    craneTrolley.position.set(dx, dy + 5.75, 0);
    const cable = new THREE.Mesh(cableGeo, frameMat);
    cable.position.set(0, -1.25, 0);
    craneTrolley.add(cable);

    const cargoContainer = new THREE.Mesh(
      containerGeo,
      i % 2 === 0 ? cyanGlowMat : amberGlowMat,
    );
    cargoContainer.position.set(dx, dy + 2.6, 0);

    // Landing Guide Chevrons along Deck Rim
    for (let c = -3; c <= 3; c += 1.5) {
      const chev = new THREE.Mesh(chevronGeo, cyanGlowMat);
      chev.position.set(dx - side * 3.1, dy + 0.3, c);
      group.add(chev);
    }

    // Skyward Orbital Laser Relay Beam
    const laserRelay = new THREE.Mesh(beaconConeGeo, beamMat);
    laserRelay.position.set(dx + side * 2.4, dy + 0.3, 0);

    group.add(craneTrolley, cargoContainer, laserRelay);
    group.position.z = z;
    parent.add(group);

    slots.push({
      group,
      z,
      side,
      craneTrolley,
      cargoContainer,
      laserRelay,
      phase: i * 1.25,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const s of slots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;

        const slide = Math.sin(elapsed * 1.2 + s.phase) * 2.4;
        const baseZ = s.craneTrolley.position.z;
        s.craneTrolley.position.z = slide;
        s.cargoContainer.position.z = slide;
        s.cargoContainer.position.y =
          14.2 + (s.phase % 2) * 0.4 + Math.cos(elapsed * 1.8 + s.phase) * 0.45 + 2.4;
        void baseZ;
        s.laserRelay.rotation.y += dt * 0.8;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
