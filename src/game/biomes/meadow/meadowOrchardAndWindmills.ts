import * as THREE from 'three';
import {getMeadowTerrainHeight} from './meadowFloraAndTrees';
import type {MeadowTextures} from './meadowTextures';

export interface MeadowOrchardBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface WindmillSlot {
  group: THREE.Group;
  z: number;
  sailRotor: THREE.Group;
  buntingRibbons: THREE.Mesh[];
  phase: number;
}

/**
 * Adds storybook wooden meadow windmills with rotating fabric-ribbed sails, glowing
 * fairy mushroom rings around meadow clearings, and suspended cherry-blossom bunting
 * garlands fluttering gently between garden posts.
 */
export function buildMeadowOrchardAndWindmills(
  parent: THREE.Group,
  textures: MeadowTextures,
): MeadowOrchardBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: WindmillSlot[] = [];

  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.85,
  });

  const timberMat = new THREE.MeshStandardMaterial({
    map: textures.barkColorMap,
    color: 0x7c2d12,
    roughness: 0.84,
  });

  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x4c1d95,
    roughness: 0.72,
  });

  const sailClothMat = new THREE.MeshStandardMaterial({
    color: 0xfdf2f8,
    emissive: 0xfbcfe8,
    emissiveIntensity: 0.25,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });

  const mushroomCapMatA = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 0.75,
    roughness: 0.4,
  });
  const mushroomCapMatB = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 0.75,
    roughness: 0.4,
  });
  const mushroomStemMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    roughness: 0.7,
  });

  const millTowerGeo = new THREE.CylinderGeometry(1.45, 2.25, 6.2, 8);
  const millRoofGeo = new THREE.ConeGeometry(1.95, 2.1, 8);
  const millWinGeo = new THREE.BoxGeometry(0.55, 0.82, 0.18);
  const sailArmGeo = new THREE.BoxGeometry(0.16, 4.4, 0.16);
  const sailCanvasGeo = new THREE.PlaneGeometry(0.85, 3.6);
  const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 2.5, 6);
  const pennantGeo = new THREE.ConeGeometry(0.18, 0.36, 4);
  pennantGeo.rotateX(Math.PI);
  const mushStemGeo = new THREE.CylinderGeometry(0.1, 0.14, 0.42, 7);
  const mushCapGeo = new THREE.SphereGeometry(0.32, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);

  disposables.push(
    plasterMat,
    timberMat,
    roofMat,
    sailClothMat,
    windowGlowMat,
    mushroomCapMatA,
    mushroomCapMatB,
    mushroomStemMat,
    millTowerGeo,
    millRoofGeo,
    millWinGeo,
    sailArmGeo,
    sailCanvasGeo,
    postGeo,
    pennantGeo,
    mushStemGeo,
    mushCapGeo,
  );

  const count = 4;
  const span = 208;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -22 - i * (span / count);
    const group = new THREE.Group();

    // 1. Storybook Meadow Windmill set back on hillside
    const mx = side * 24.5;
    const my = getMeadowTerrainHeight(mx, z);
    const mill = new THREE.Group();
    mill.position.set(mx, my, 0);
    mill.rotation.y = side * -0.45;

    const tower = new THREE.Mesh(millTowerGeo, plasterMat);
    tower.position.y = 3.1;
    const roof = new THREE.Mesh(millRoofGeo, roofMat);
    roof.position.y = 7.2;
    const winA = new THREE.Mesh(millWinGeo, windowGlowMat);
    winA.position.set(0, 2.2, 1.92);
    const winB = new THREE.Mesh(millWinGeo, windowGlowMat);
    winB.position.set(0, 4.1, 1.65);
    mill.add(tower, roof, winA, winB);

    const sailRotor = new THREE.Group();
    sailRotor.position.set(0, 5.4, 1.75);
    for (let s = 0; s < 4; s++) {
      const bladeHolder = new THREE.Group();
      bladeHolder.rotation.z = (s / 4) * Math.PI * 2;
      const arm = new THREE.Mesh(sailArmGeo, timberMat);
      arm.position.y = 2.2;
      const cloth = new THREE.Mesh(sailCanvasGeo, sailClothMat);
      cloth.position.set(0.46, 2.5, 0.04);
      bladeHolder.add(arm, cloth);
      sailRotor.add(bladeHolder);
    }
    mill.add(sailRotor);
    group.add(mill);

    // 2. Fairy Mushroom Ring in Meadow Clearing
    const ringX = -side * 10.2;
    const ringY = getMeadowTerrainHeight(ringX, z + 8);
    for (let m = 0; m < 6; m++) {
      const ang = (m / 6) * Math.PI * 2;
      const rx = ringX + Math.cos(ang) * 1.45;
      const rz = 8 + Math.sin(ang) * 1.45;
      const mStem = new THREE.Mesh(mushStemGeo, mushroomStemMat);
      mStem.position.set(rx, ringY + 0.21, rz);
      const mCap = new THREE.Mesh(
        mushCapGeo,
        m % 2 === 0 ? mushroomCapMatA : mushroomCapMatB,
      );
      mCap.position.set(rx, ringY + 0.42, rz);
      group.add(mStem, mCap);
    }

    // 3. Blossom Bunting Garland between Garden Posts
    const buntingRibbons: THREE.Mesh[] = [];
    const postX = side * 6.8;
    const postY = getMeadowTerrainHeight(postX, z);
    const postA = new THREE.Mesh(postGeo, timberMat);
    postA.position.set(postX, postY + 1.25, -4);
    const postB = new THREE.Mesh(postGeo, timberMat);
    postB.position.set(postX, postY + 1.25, 4);
    group.add(postA, postB);

    for (let f = 0; f < 7; f++) {
      const fz = -3.2 + (f / 6) * 6.4;
      const sag = Math.sin((f / 6) * Math.PI) * 0.48;
      const pen = new THREE.Mesh(
        pennantGeo,
        f % 2 === 0 ? mushroomCapMatA : mushroomCapMatB,
      );
      pen.position.set(postX, postY + 2.35 - sag, fz);
      group.add(pen);
      buntingRibbons.push(pen);
    }

    group.position.z = z;
    parent.add(group);
    slots.push({
      group,
      z,
      sailRotor,
      buntingRibbons,
      phase: i * 1.1,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const s of slots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;
        s.sailRotor.rotation.z += dt * 0.85;

        for (let f = 0; f < s.buntingRibbons.length; f++) {
          s.buntingRibbons[f].rotation.z =
            Math.sin(elapsed * 2.8 + s.phase + f * 0.5) * 0.16;
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
