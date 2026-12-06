import * as THREE from 'three';
import {getMeadowTerrainHeight} from './meadowFloraAndTrees';

export interface MeadowWildflowersBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface PetalDrift {
  x: number;
  y: number;
  z: number;
  phase: number;
  speedY: number;
  scale: number;
}

interface Songbird {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  cx: number;
  cy: number;
  cz: number;
  radius: number;
  phase: number;
}

/**
 * Adds 420 fluttering pink & lavender drifting blossom petals, towering golden sunflower
 * clusters along the hillside contours, glowing fern dewdrop pearls, and circling songbirds.
 */
export function buildMeadowWildflowersAndPetals(
  parent: THREE.Group,
): MeadowWildflowersBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // 1. Swirling Instanced Cherry Blossom & Lavender Petals (420 petals)
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, -0.14);
  petalShape.quadraticCurveTo(0.14, 0, 0, 0.18);
  petalShape.quadraticCurveTo(-0.14, 0, 0, -0.14);
  const driftPetalGeo = new THREE.ShapeGeometry(petalShape);
  const driftPetalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x831843,
    emissiveIntensity: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.4,
  });

  const petalCount = 420;
  const petalMesh = new THREE.InstancedMesh(driftPetalGeo, driftPetalMat, petalCount);
  petalMesh.frustumCulled = false;

  const petalPalette = [0xf472b6, 0xfbcfe8, 0xc084fc, 0xe879f9, 0xfda4af];
  const petals: PetalDrift[] = Array.from({length: petalCount}, (_, i) => {
    petalMesh.setColorAt(i, color.setHex(petalPalette[i % petalPalette.length]));
    return {
      x: (Math.random() - 0.5) * 44,
      y: 0.6 + Math.random() * 14,
      z: 14 - Math.random() * 204,
      phase: Math.random() * Math.PI * 2,
      speedY: 0.75 + Math.random() * 0.95,
      scale: 0.75 + Math.random() * 0.75,
    };
  });
  if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
  parent.add(petalMesh);

  // 2. Towering Sunflower & Glowing Dewdrop Fern Clusters (120 clusters)
  const tallStemGeo = new THREE.CylinderGeometry(0.045, 0.065, 1.85, 6);
  tallStemGeo.translate(0, 0.925, 0);
  const sunRingGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.08, 12);
  sunRingGeo.rotateX(Math.PI / 2);
  const sunCoreGeo = new THREE.SphereGeometry(0.24, 8, 6);

  const greenStemMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.78,
  });
  const sunYellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });
  const sunBrownMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    roughness: 0.88,
  });

  const sunCount = 120;
  const sunStems = new THREE.InstancedMesh(tallStemGeo, greenStemMat, sunCount);
  const sunHeads = new THREE.InstancedMesh(sunRingGeo, sunYellowMat, sunCount);
  const sunCores = new THREE.InstancedMesh(sunCoreGeo, sunBrownMat, sunCount);
  sunStems.frustumCulled = false;
  sunHeads.frustumCulled = false;
  sunCores.frustumCulled = false;

  const sunSlots = Array.from({length: sunCount}, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (7.2 + (i % 7) * 2.8);
    const z = 12 - (i / sunCount) * 204;
    const y = getMeadowTerrainHeight(x, z);
    return {x, y, z, scale: 0.78 + (i % 4) * 0.16, phase: i * 0.7};
  });
  parent.add(sunStems, sunHeads, sunCores);

  // 3. Circling Twilight Meadow Songbirds overhead (10 birds)
  const birdBodyGeo = new THREE.ConeGeometry(0.12, 0.46, 6);
  birdBodyGeo.rotateX(Math.PI / 2);
  const birdWingGeo = new THREE.BoxGeometry(0.46, 0.03, 0.18);
  birdWingGeo.translate(0.22, 0, 0);
  const birdMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });

  const songbirds: Songbird[] = [];
  for (let b = 0; b < 10; b++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(birdBodyGeo, birdMat);
    const wingL = new THREE.Mesh(birdWingGeo, birdMat);
    const wingR = new THREE.Mesh(birdWingGeo, birdMat);
    wingR.scale.x = -1;
    g.add(body, wingL, wingR);

    const cx = (b % 2 === 0 ? -1 : 1) * (10 + (b % 3) * 5);
    const cy = 9.5 + (b % 4) * 1.8;
    const cz = -18 - b * 17;
    parent.add(g);

    songbirds.push({
      group: g,
      wingL,
      wingR,
      cx,
      cy,
      cz,
      radius: 4.5 + (b % 3) * 1.8,
      phase: b * 1.3,
    });
  }

  disposables.push(
    driftPetalGeo,
    driftPetalMat,
    petalMesh,
    tallStemGeo,
    sunRingGeo,
    sunCoreGeo,
    greenStemMat,
    sunYellowMat,
    sunBrownMat,
    sunStems,
    sunHeads,
    sunCores,
    birdBodyGeo,
    birdWingGeo,
    birdMat,
  );

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;

      for (let i = 0; i < petalCount; i++) {
        const p = petals[i];
        p.y -= p.speedY * dt;
        p.z += stepZ * 0.85;
        if (p.y < 0.15) p.y = 14.5;
        if (p.z > 16) p.z -= 206;

        dummy.position.set(
          p.x + Math.sin(elapsed * 1.8 + p.phase) * 0.9,
          p.y,
          p.z,
        );
        dummy.rotation.set(
          elapsed * 2.2 + p.phase,
          elapsed * 1.6 + p.phase,
          Math.sin(elapsed * 2.5 + p.phase) * 0.8,
        );
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        petalMesh.setMatrixAt(i, dummy.matrix);
      }
      petalMesh.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < sunCount; i++) {
        const s = sunSlots[i];
        s.z += stepZ;
        if (s.z > 16) s.z -= 204;
        const sway = Math.sin(elapsed * 2.1 + s.phase) * 0.08;

        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(sway, 0, sway * 0.8);
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        sunStems.setMatrixAt(i, dummy.matrix);

        dummy.position.set(s.x + sway * 0.35, s.y + 1.84 * s.scale, s.z);
        dummy.rotation.set(-0.22, s.phase * 0.2, 0);
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        sunHeads.setMatrixAt(i, dummy.matrix);
        sunCores.setMatrixAt(i, dummy.matrix);
      }
      sunStems.instanceMatrix.needsUpdate = true;
      sunHeads.instanceMatrix.needsUpdate = true;
      sunCores.instanceMatrix.needsUpdate = true;

      for (const sb of songbirds) {
        sb.cz += stepZ * 0.4;
        if (sb.cz > 20) sb.cz -= 190;
        const ang = elapsed * 0.95 + sb.phase;
        sb.group.position.set(
          sb.cx + Math.cos(ang) * sb.radius,
          sb.cy + Math.sin(elapsed * 2.2 + sb.phase) * 0.65,
          sb.cz + Math.sin(ang) * sb.radius,
        );
        sb.group.rotation.y = -ang;
        const flap = Math.sin(elapsed * 12 + sb.phase) * 0.68;
        sb.wingL.rotation.z = flap;
        sb.wingR.rotation.z = -flap;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
