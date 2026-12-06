import * as THREE from 'three';

export interface CyberHoloLandmarksBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface HoloMonumentSlot {
  group: THREE.Group;
  rotator: THREE.Group;
  z: number;
  phase: number;
}

/**
 * Generates awe-inspiring suspended holographic city monuments between skyscrapers:
 * rotating double-helix data DNA strands, orbital gyroscope astrolabe rings, hovering
 * octahedral cyber crystals, and volumetric holographic pillar displays.
 */
export function buildCyberHoloLandmarks(
  parent: THREE.Group,
): CyberHoloLandmarksBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: HoloMonumentSlot[] = [];

  const cyanWireMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    wireframe: true,
    transparent: true,
    opacity: 0.42,
  });
  const magentaHoloMat = new THREE.MeshBasicMaterial({
    color: 0xe879f9,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const amberHoloMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cyanNodeMat = new THREE.MeshBasicMaterial({color: 0x67e8f9});
  const pedestalMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
    metalness: 0.85,
  });

  const pedGeo = new THREE.CylinderGeometry(1.4, 2.0, 1.2, 8);
  const ringOuterGeo = new THREE.TorusGeometry(2.6, 0.08, 6, 28);
  const ringInnerGeo = new THREE.TorusGeometry(1.8, 0.07, 6, 24);
  const coreCrystalGeo = new THREE.OctahedronGeometry(1.25, 0);
  const coreCageGeo = new THREE.IcosahedronGeometry(2.2, 1);
  const helixNodeGeo = new THREE.SphereGeometry(0.24, 8, 6);
  const helixRungGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.1, 6);
  helixRungGeo.rotateZ(Math.PI / 2);
  const beamPillarGeo = new THREE.CylinderGeometry(0.65, 1.35, 14, 12, 1, true);

  disposables.push(
    cyanWireMat,
    magentaHoloMat,
    amberHoloMat,
    cyanNodeMat,
    pedestalMat,
    pedGeo,
    ringOuterGeo,
    ringInnerGeo,
    coreCrystalGeo,
    coreCageGeo,
    helixNodeGeo,
    helixRungGeo,
    beamPillarGeo,
  );

  for (let i = 0; i < 6; i++) {
    const slot = new THREE.Group();
    const z = -6 - i * 34;

    [-1, 1].forEach((side, sIdx) => {
      const sideX = side * 15.8;
      const basePed = new THREE.Mesh(pedGeo, pedestalMat);
      basePed.position.set(sideX, 11.2, 0);
      slot.add(basePed);

      const beam = new THREE.Mesh(
        beamPillarGeo,
        (i + sIdx) % 2 === 0 ? magentaHoloMat : amberHoloMat,
      );
      beam.position.set(sideX, 18.2, 0);
      slot.add(beam);

      const rotator = new THREE.Group();
      rotator.position.set(sideX, 18.2, 0);

      if ((i + sIdx) % 2 === 0) {
        // Rotating Holographic Gyroscope Monument
        const cage = new THREE.Mesh(coreCageGeo, cyanWireMat);
        const crystal = new THREE.Mesh(coreCrystalGeo, amberHoloMat);
        const r1 = new THREE.Mesh(ringOuterGeo, magentaHoloMat);
        const r2 = new THREE.Mesh(ringInnerGeo, cyanNodeMat);
        r2.rotation.x = Math.PI / 3;
        rotator.add(cage, crystal, r1, r2);
      } else {
        // Vertical Quantum Data Double-Helix
        for (let step = -4; step <= 4; step++) {
          const ang = step * 0.65;
          const r = 1.05;
          const y = step * 0.75;
          const nA = new THREE.Mesh(helixNodeGeo, cyanNodeMat);
          nA.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
          const nB = new THREE.Mesh(helixNodeGeo, amberHoloMat);
          nB.position.set(-Math.cos(ang) * r, y, -Math.sin(ang) * r);
          const rung = new THREE.Mesh(helixRungGeo, magentaHoloMat);
          rung.position.set(0, y, 0);
          rung.rotation.y = -ang;
          rotator.add(nA, nB, rung);
        }
      }

      slot.add(rotator);
      slots.push({
        group: slot,
        rotator,
        z,
        phase: i * 1.2 + sIdx,
      });
    });

    slot.position.z = z;
    parent.add(slot);
  }

  return {
    update: (dt, elapsed, forwardSpeed) => {
      const stepZ = forwardSpeed * dt;
      const span = 6 * 34;

      for (const s of slots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;
        s.rotator.rotation.y += dt * 1.1;
        s.rotator.rotation.z = Math.sin(elapsed * 0.8 + s.phase) * 0.12;
        s.rotator.position.y = 18.2 + Math.sin(elapsed * 1.6 + s.phase) * 0.55;
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
