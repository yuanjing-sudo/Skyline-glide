import * as THREE from 'three';
import type {SewerTextures} from './sewerTextures';

export interface SewerGrottoBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

/**
 * Adds clusters of glowing subterranean fungi mushrooms on damp tunnel ledges,
 * iron service ladders, stacked biohazard drums on catwalks, and drifting
 * toxic spore wisps in Biome 03.
 */
export function buildSewerBioluminescentGrotto(
  parent: THREE.Group,
  textures: SewerTextures,
): SewerGrottoBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: Array<{group: THREE.Group; z: number}> = [];
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0xd1fae5,
    roughness: 0.72,
  });
  const capTealMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x14b8a6,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });
  const capVioletMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });
  const drumMat = new THREE.MeshStandardMaterial({
    color: 0x166534,
    roughness: 0.55,
    metalness: 0.45,
  });
  const drumBandMat = new THREE.MeshStandardMaterial({
    map: textures.hazardPlateMap,
    roughness: 0.5,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.6,
    metalness: 0.75,
  });

  // Mushroom Lathe profile
  const capPoints = [
    new THREE.Vector2(0.01, 0.28),
    new THREE.Vector2(0.24, 0.22),
    new THREE.Vector2(0.38, 0.04),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.05, 0.04),
  ];
  const capGeo = new THREE.LatheGeometry(capPoints, 12);
  const mushStemGeo = new THREE.CylinderGeometry(0.05, 0.08, 0.44, 8);
  const drumBodyGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.05, 12);
  const drumBandGeo = new THREE.CylinderGeometry(0.435, 0.435, 0.22, 12);
  const ladderRailGeo = new THREE.CylinderGeometry(0.035, 0.035, 5.4, 6);
  const ladderRungGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.65, 6);
  ladderRungGeo.rotateZ(Math.PI / 2);

  // Drifting luminescent spore particles (64 instanced glow specks)
  const sporeCount = 64;
  const sporeGeo = new THREE.SphereGeometry(0.075, 6, 6);
  const sporeMat = new THREE.MeshBasicMaterial({color: 0xffffff});
  const sporeInst = new THREE.InstancedMesh(sporeGeo, sporeMat, sporeCount);
  sporeInst.frustumCulled = false;

  const spores = Array.from({length: sporeCount}, (_, i) => ({
    x: (i % 2 === 0 ? -1 : 1) * (3.6 + (i % 5) * 1.15),
    y: 1.2 + (i % 6) * 1.1,
    z: 10 - (i * 3.1) % 195,
    phase: i * 0.75,
  }));
  for (let i = 0; i < sporeCount; i++) {
    tmpColor.setHex(
      i % 3 === 0 ? 0x4ade80 : i % 3 === 1 ? 0xc084fc : 0x2dd4bf,
    );
    sporeInst.setColorAt(i, tmpColor);
  }
  if (sporeInst.instanceColor) sporeInst.instanceColor.needsUpdate = true;
  parent.add(sporeInst);

  disposables.push(
    stemMat,
    capTealMat,
    capVioletMat,
    drumMat,
    drumBandMat,
    ironMat,
    capGeo,
    mushStemGeo,
    drumBodyGeo,
    drumBandGeo,
    ladderRailGeo,
    ladderRungGeo,
    sporeGeo,
    sporeMat,
  );

  for (let i = 0; i < 8; i++) {
    const slot = new THREE.Group();
    const z = 12 - i * 26;

    [-1, 1].forEach((side, sIdx) => {
      // Glowing mushroom colony tucked onto the catwalk edge
      const cluster = new THREE.Group();
      for (let m = 0; m < 4; m++) {
        const sc = 0.65 + (m % 3) * 0.35;
        const mStem = new THREE.Mesh(mushStemGeo, stemMat);
        mStem.scale.setScalar(sc);
        mStem.position.set((m - 1.5) * 0.32, 0.22 * sc, (m % 2) * 0.3);
        const mCap = new THREE.Mesh(
          capGeo,
          (m + i + sIdx) % 2 === 0 ? capTealMat : capVioletMat,
        );
        mCap.scale.setScalar(sc);
        mCap.position.set((m - 1.5) * 0.32, 0.42 * sc, (m % 2) * 0.3);
        cluster.add(mStem, mCap);
      }
      cluster.position.set(side * 8.4, 1.52, -7.5);
      slot.add(cluster);

      // Stacked Biohazard Drums on alternating catwalks
      if ((i + sIdx) % 2 === 0) {
        const drum = new THREE.Mesh(drumBodyGeo, drumMat);
        drum.position.set(side * 9.0, 2.04, 10);
        const band = new THREE.Mesh(drumBandGeo, drumBandMat);
        band.position.set(side * 9.0, 2.04, 10);
        slot.add(drum, band);
      }

      // Iron Maintenance Service Ladder anchored against the brick wall
      if (i % 3 === 0) {
        [-0.32, 0.32].forEach((rz) => {
          const rail = new THREE.Mesh(ladderRailGeo, ironMat);
          rail.position.set(side * 9.9, 4.1, 7 + rz);
          slot.add(rail);
        });
        for (let r = 0; r < 8; r++) {
          const rung = new THREE.Mesh(ladderRungGeo, ironMat);
          rung.position.set(side * 9.9, 1.8 + r * 0.64, 7);
          rung.rotation.y = Math.PI / 2;
          slot.add(rung);
        }
      }
    });

    slot.position.z = z;
    parent.add(slot);
    slots.push({group: slot, z});
  }

  return {
    update: (dt, elapsed, forwardSpeed) => {
      const stepZ = forwardSpeed * dt;
      const span = 8 * 26;
      for (const s of slots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;
      }

      for (let i = 0; i < sporeCount; i++) {
        const sp = spores[i];
        sp.z += stepZ;
        if (sp.z > 18) sp.z -= 195;

        dummy.position.set(
          sp.x + Math.sin(elapsed * 1.4 + sp.phase) * 0.45,
          sp.y + Math.cos(elapsed * 1.8 + sp.phase) * 0.35,
          sp.z,
        );
        dummy.scale.setScalar(0.8 + Math.sin(elapsed * 3.5 + sp.phase) * 0.35);
        dummy.updateMatrix();
        sporeInst.setMatrixAt(i, dummy.matrix);
      }
      sporeInst.instanceMatrix.needsUpdate = true;
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
