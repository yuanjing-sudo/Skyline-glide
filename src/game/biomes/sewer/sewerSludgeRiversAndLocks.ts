import * as THREE from 'three';
import type {SewerTextures} from './sewerTextures';

export interface SewerSludgeLocksBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface SluiceLockSlot {
  group: THREE.Group;
  z: number;
  gateShutter: THREE.Mesh;
  stalactiteDrops: Array<{mesh: THREE.Mesh; topY: number; phase: number}>;
  phase: number;
}

/**
 * Adds mechanized canal sluice lock gates along the side channels, swaying dripping
 * slime stalactites with falling droplets, glowing algae scum mats drifting down the
 * canal, and bioluminescent spore motes suspended inside the damp brick tunnel vault.
 */
export function buildSewerSludgeRiversAndLocks(
  parent: THREE.Group,
  textures: SewerTextures,
): SewerSludgeLocksBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const lockSlots: SluiceLockSlot[] = [];

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1e2923,
    roughness: 0.72,
    metalness: 0.62,
  });

  const shutterMat = new THREE.MeshStandardMaterial({
    map: textures.hazardPlateMap,
    roughness: 0.55,
    metalness: 0.5,
  });

  const stalactiteMat = new THREE.MeshStandardMaterial({
    map: textures.brickColorMap,
    color: 0x3f5747,
    roughness: 0.86,
  });

  const slimeDripMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 1.55,
    roughness: 0.16,
  });

  const algaeMat = new THREE.MeshStandardMaterial({
    color: 0x84cc16,
    emissive: 0x4d7c0f,
    emissiveIntensity: 0.85,
    roughness: 0.35,
  });

  const sporeMat = new THREE.MeshBasicMaterial({
    color: 0x86efac,
    transparent: true,
    opacity: 0.72,
  });

  const pillarGeo = new THREE.BoxGeometry(0.42, 4.4, 0.42);
  const lintelGeo = new THREE.BoxGeometry(3.2, 0.48, 0.56);
  const shutterGeo = new THREE.BoxGeometry(2.35, 2.2, 0.18);
  const screwShaftGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8);
  const stalactiteGeo = new THREE.ConeGeometry(0.28, 2.1, 7);
  stalactiteGeo.rotateX(Math.PI);
  stalactiteGeo.translate(0, -1.05, 0);
  const dropletGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const algaeGeo = new THREE.CylinderGeometry(0.68, 0.75, 0.1, 10);
  const sporeGeo = new THREE.SphereGeometry(0.065, 6, 5);

  disposables.push(
    frameMat,
    shutterMat,
    stalactiteMat,
    slimeDripMat,
    algaeMat,
    sporeMat,
    pillarGeo,
    lintelGeo,
    shutterGeo,
    screwShaftGeo,
    stalactiteGeo,
    dropletGeo,
    algaeGeo,
    sporeGeo,
  );

  // 1. Sluice Lock Gates & Ceiling Stalactite Clusters
  const lockCount = 6;
  const span = 210;
  for (let i = 0; i < lockCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -16 - i * (span / lockCount);
    const group = new THREE.Group();
    const cx = side * 5.85;

    // Canal Sluice Gate Frame + Animated Vertical Shutter
    const pIn = new THREE.Mesh(pillarGeo, frameMat);
    pIn.position.set(cx - side * 1.25, 2.0, 0);
    const pOut = new THREE.Mesh(pillarGeo, frameMat);
    pOut.position.set(cx + side * 1.25, 2.0, 0);
    const lintel = new THREE.Mesh(lintelGeo, frameMat);
    lintel.position.set(cx, 4.15, 0);
    const screw = new THREE.Mesh(screwShaftGeo, frameMat);
    screw.position.set(cx, 3.25, 0);

    const gateShutter = new THREE.Mesh(shutterGeo, shutterMat);
    gateShutter.position.set(cx, 1.35, 0);
    group.add(pIn, pOut, lintel, screw, gateShutter);

    // Ceiling Stalactite Icicles + Falling Glowing Slime Droplets
    const stalactiteDrops: SluiceLockSlot['stalactiteDrops'] = [];
    for (let s = 0; s < 5; s++) {
      const sx = -5.6 + s * 2.8;
      const sz = ((s * 3) % 7) - 3;
      const topY = 9.4 - Math.abs(sx) * 0.14;
      const cone = new THREE.Mesh(stalactiteGeo, stalactiteMat);
      cone.position.set(sx, topY, sz);
      cone.scale.setScalar(0.75 + (s % 3) * 0.32);

      const slimeTip = new THREE.Mesh(dropletGeo, slimeDripMat);
      slimeTip.position.set(sx, topY - 1.95 * cone.scale.y, sz);

      const drop = new THREE.Mesh(dropletGeo, slimeDripMat);
      drop.position.set(sx, topY - 2.1, sz);

      group.add(cone, slimeTip, drop);
      stalactiteDrops.push({
        mesh: drop,
        topY: topY - 2.0,
        phase: s * 0.9 + i * 0.7,
      });
    }

    group.position.z = z;
    parent.add(group);
    lockSlots.push({
      group,
      z,
      gateShutter,
      stalactiteDrops,
      phase: i * 1.35,
    });
  }

  // 2. Instanced Drifting Toxic Algae Scum Mats along Both Side Canals (72 mats)
  const algaeCount = 72;
  const algaeMesh = new THREE.InstancedMesh(algaeGeo, algaeMat, algaeCount);
  algaeMesh.frustumCulled = false;
  const algaeData = Array.from({length: algaeCount}, (_, i) => ({
    x: (i % 2 === 0 ? -1 : 1) * (5.35 + (i % 3) * 0.45),
    z: 14 - (i / algaeCount) * 212,
    scale: 0.65 + (i % 4) * 0.24,
    phase: i * 0.85,
  }));
  parent.add(algaeMesh);

  // 3. Instanced Floating Bioluminescent Spore Motes throughout Tunnel Air (160 spores)
  const sporeCount = 160;
  const sporeMesh = new THREE.InstancedMesh(sporeGeo, sporeMat, sporeCount);
  sporeMesh.frustumCulled = false;
  const sporeData = Array.from({length: sporeCount}, (_, i) => ({
    x: (Math.random() - 0.5) * 14,
    y: 1.4 + Math.random() * 6.8,
    z: 14 - Math.random() * 204,
    phase: i * 0.55,
  }));
  parent.add(sporeMesh);

  const dummy = new THREE.Object3D();

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const ls of lockSlots) {
        ls.z += stepZ;
        if (ls.z > 24) ls.z -= span;
        ls.group.position.z = ls.z;

        ls.gateShutter.position.y =
          1.45 + Math.sin(elapsed * 0.85 + ls.phase) * 0.75;

        for (const d of ls.stalactiteDrops) {
          const cycle = ((elapsed * 0.95 + d.phase) % 1.4) / 1.4;
          d.mesh.position.y = d.topY - cycle * cycle * 7.2;
          const fade = cycle > 0.9 ? (1 - cycle) * 10 : 1;
          d.mesh.scale.setScalar(Math.max(0.05, fade));
        }
      }

      for (let i = 0; i < algaeCount; i++) {
        const a = algaeData[i];
        a.z += (forwardSpeed + 3.2) * dt;
        if (a.z > 20) a.z -= 212;
        dummy.position.set(
          a.x + Math.sin(elapsed * 1.4 + a.phase) * 0.14,
          0.11,
          a.z,
        );
        dummy.rotation.set(0, elapsed * 0.25 + a.phase, 0);
        dummy.scale.set(a.scale, 1, a.scale * 1.25);
        dummy.updateMatrix();
        algaeMesh.setMatrixAt(i, dummy.matrix);
      }
      algaeMesh.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < sporeCount; i++) {
        const sp = sporeData[i];
        sp.z += stepZ * 0.9;
        if (sp.z > 16) sp.z -= 206;
        dummy.position.set(
          sp.x + Math.sin(elapsed * 1.2 + sp.phase) * 0.35,
          sp.y + Math.cos(elapsed * 1.6 + sp.phase) * 0.28,
          sp.z,
        );
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.8 + Math.sin(elapsed * 3.5 + sp.phase) * 0.35);
        dummy.updateMatrix();
        sporeMesh.setMatrixAt(i, dummy.matrix);
      }
      sporeMesh.instanceMatrix.needsUpdate = true;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      algaeMesh.dispose();
      sporeMesh.dispose();
    },
  };
}
