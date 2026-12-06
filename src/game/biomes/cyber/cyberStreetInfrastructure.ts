import * as THREE from 'three';
import type {CyberBiomeTextures} from './cyberTextures';

export interface CyberStreetInfraBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

/**
 * Adds track-level cyberpunk infrastructure: illuminated LED curb runners, armored power
 * cable ducts, articulated robotic security sensor arms tracking the player, elevated
 * drone charging pads, and illuminated speed-chevron light posts.
 */
export function buildCyberStreetInfrastructure(
  parent: THREE.Group,
  textures: CyberBiomeTextures,
): CyberStreetInfraBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: Array<{
    group: THREE.Group;
    z: number;
    sensorHeads: THREE.Mesh[];
    beaconDiscs: THREE.Mesh[];
  }> = [];

  const metalMat = new THREE.MeshStandardMaterial({
    map: textures.metalCladdingMap,
    roughnessMap: textures.metalRoughnessMap,
    roughness: 0.42,
    metalness: 0.8,
  });

  const cyanStripMat = new THREE.MeshBasicMaterial({color: 0x22d3ee});
  const amberStripMat = new THREE.MeshBasicMaterial({color: 0xf59e0b});
  const lensRedMat = new THREE.MeshBasicMaterial({color: 0xf43f5e});
  const darkHousingMat = new THREE.MeshStandardMaterial({
    color: 0x0b101d,
    roughness: 0.5,
    metalness: 0.72,
  });

  const ductGeo = new THREE.BoxGeometry(0.45, 0.35, 26);
  const ledStripGeo = new THREE.BoxGeometry(0.08, 0.12, 26);
  const bollardPoleGeo = new THREE.CylinderGeometry(0.08, 0.12, 1.35, 8);
  const bollardCapGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.16, 8);
  const armBaseGeo = new THREE.BoxGeometry(0.85, 2.2, 0.85);
  const sensorHeadGeo = new THREE.BoxGeometry(0.48, 0.34, 0.78);
  const lensGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const dockPadGeo = new THREE.CylinderGeometry(1.1, 1.25, 0.24, 12);
  const dockRingGeo = new THREE.TorusGeometry(0.82, 0.06, 6, 18);
  dockRingGeo.rotateX(Math.PI / 2);

  disposables.push(
    metalMat,
    cyanStripMat,
    amberStripMat,
    lensRedMat,
    darkHousingMat,
    ductGeo,
    ledStripGeo,
    bollardPoleGeo,
    bollardCapGeo,
    armBaseGeo,
    sensorHeadGeo,
    lensGeo,
    dockPadGeo,
    dockRingGeo,
  );

  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group();
    const z = 12 - i * 26;
    const sensorHeads: THREE.Mesh[] = [];
    const beaconDiscs: THREE.Mesh[] = [];

    [-1, 1].forEach((side, sIdx) => {
      // Trackside armored conduit cable duct + glowing edge LED ribbon
      const duct = new THREE.Mesh(ductGeo, darkHousingMat);
      duct.position.set(side * 5.65, 0.18, 0);
      const led = new THREE.Mesh(
        ledStripGeo,
        (i + sIdx) % 2 === 0 ? cyanStripMat : amberStripMat,
      );
      led.position.set(side * 5.4, 0.28, 0);
      g.add(duct, led);

      // Spaced Cyber Bollards with Illuminated Rings
      for (let bz = -10; bz <= 10; bz += 5) {
        const pole = new THREE.Mesh(bollardPoleGeo, metalMat);
        pole.position.set(side * 5.65, 0.85, bz);
        const cap = new THREE.Mesh(
          bollardCapGeo,
          (i + bz) % 2 === 0 ? cyanStripMat : amberStripMat,
        );
        cap.position.set(side * 5.65, 1.56, bz);
        g.add(pole, cap);
      }

      // Robotic Security Sensor Tower tracking toward track centerline
      const base = new THREE.Mesh(armBaseGeo, metalMat);
      base.position.set(side * 6.8, 1.1, 4);
      const head = new THREE.Mesh(sensorHeadGeo, darkHousingMat);
      head.position.set(side * 6.65, 2.35, 4);
      const lens = new THREE.Mesh(lensGeo, lensRedMat);
      lens.position.set(0, 0, 0.39);
      head.add(lens);
      g.add(base, head);
      sensorHeads.push(head);

      // Drone Landing & Recharge Pad cantilevered off shoulder
      if ((i + sIdx) % 2 === 0) {
        const pad = new THREE.Mesh(dockPadGeo, metalMat);
        pad.position.set(side * 7.8, 2.4, -7);
        const ring = new THREE.Mesh(dockRingGeo, cyanStripMat);
        ring.position.set(side * 7.8, 2.55, -7);
        g.add(pad, ring);
        beaconDiscs.push(ring);
      }
    });

    g.position.z = z;
    parent.add(g);
    slots.push({group: g, z, sensorHeads, beaconDiscs});
  }

  return {
    update: (dt, elapsed, forwardSpeed) => {
      const stepZ = forwardSpeed * dt;
      const span = 8 * 26;
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i];
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;

        for (let h = 0; h < s.sensorHeads.length; h++) {
          s.sensorHeads[h].rotation.y =
            (h === 0 ? 1.1 : -1.1) + Math.sin(elapsed * 1.9 + i) * 0.45;
        }
        const pulse = 0.85 + Math.sin(elapsed * 4.5 + i) * 0.18;
        for (const d of s.beaconDiscs) {
          d.scale.setScalar(pulse);
        }
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
