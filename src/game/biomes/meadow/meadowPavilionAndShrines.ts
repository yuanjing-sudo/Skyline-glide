import * as THREE from 'three';
import {getMeadowTerrainHeight} from './meadowFloraAndTrees';
import type {MeadowTextures} from './meadowTextures';

export interface MeadowPavilionBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface ShrineSlot {
  group: THREE.Group;
  z: number;
  lantern: THREE.Mesh;
  heartCrown: THREE.Mesh;
  phase: number;
}

/**
 * Builds romantic twilight meadow architecture along the flower slopes: curved-roof
 * wooden garden pavilions with glowing hanging lanterns, mossy stone torii garden
 * arches, blossom-covered purple & pink heart topiary gates, and stone wishing wells.
 */
export function buildMeadowPavilionAndShrines(
  parent: THREE.Group,
  textures: MeadowTextures,
): MeadowPavilionBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: ShrineSlot[] = [];

  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.barkColorMap,
    color: 0x7c2d12,
    roughness: 0.82,
  });

  const shingleMat = new THREE.MeshStandardMaterial({
    color: 0x312e81,
    roughness: 0.72,
    metalness: 0.15,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.88,
  });

  const vineMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.75,
  });

  const pinkBlossomMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 0.55,
    roughness: 0.45,
  });

  const purpleBlossomMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 0.55,
    roughness: 0.45,
  });

  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.55,
    roughness: 0.3,
  });

  // Gazebo Pavilion Geometries
  const pavBaseGeo = new THREE.CylinderGeometry(2.6, 2.8, 0.45, 8);
  const pavPillarGeo = new THREE.CylinderGeometry(0.11, 0.13, 3.1, 8);
  const pavRoofLowerGeo = new THREE.ConeGeometry(3.2, 1.45, 8);
  const pavRoofUpperGeo = new THREE.ConeGeometry(2.1, 1.25, 8);
  const finialGeo = new THREE.OctahedronGeometry(0.32, 0);
  const lanternGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.48, 8);

  // Heart Topiary Arch Geometries
  const archTorGeo = new THREE.TorusGeometry(2.1, 0.22, 8, 22, Math.PI);
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.35);
  heartShape.bezierCurveTo(0.45, -0.05, 0.45, 0.38, 0.2, 0.4);
  heartShape.bezierCurveTo(0.05, 0.42, 0, 0.28, 0, 0.22);
  heartShape.bezierCurveTo(0, 0.28, -0.05, 0.42, -0.2, 0.4);
  heartShape.bezierCurveTo(-0.45, 0.38, -0.45, -0.05, 0, -0.35);
  const heartCrownGeo = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    bevelSegments: 2,
  });
  heartCrownGeo.center();

  // Wishing Well Geometries
  const wellRimGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.95, 12);
  const wellPostGeo = new THREE.CylinderGeometry(0.07, 0.07, 1.45, 6);
  const wellRoofGeo = new THREE.ConeGeometry(1.18, 0.72, 6);

  disposables.push(
    woodMat,
    shingleMat,
    stoneMat,
    vineMat,
    pinkBlossomMat,
    purpleBlossomMat,
    lanternGlowMat,
    pavBaseGeo,
    pavPillarGeo,
    pavRoofLowerGeo,
    pavRoofUpperGeo,
    finialGeo,
    lanternGeo,
    archTorGeo,
    heartCrownGeo,
    wellRimGeo,
    wellPostGeo,
    wellRoofGeo,
  );

  const count = 6;
  const span = 210;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -14 - i * (span / count);
    const group = new THREE.Group();

    // 1. Curved-Roof Twilight Garden Pavilion on mid-slope
    const pavX = side * 17.5;
    const pavY = getMeadowTerrainHeight(pavX, z);
    const pav = new THREE.Group();
    pav.position.set(pavX, pavY, 0);

    const pBase = new THREE.Mesh(pavBaseGeo, stoneMat);
    pBase.position.y = 0.22;
    pav.add(pBase);

    for (let p = 0; p < 6; p++) {
      const ang = (p / 6) * Math.PI * 2;
      const pil = new THREE.Mesh(pavPillarGeo, woodMat);
      pil.position.set(Math.cos(ang) * 2.1, 1.8, Math.sin(ang) * 2.1);
      pav.add(pil);
    }

    const rLow = new THREE.Mesh(pavRoofLowerGeo, shingleMat);
    rLow.position.y = 3.9;
    const rHigh = new THREE.Mesh(pavRoofUpperGeo, shingleMat);
    rHigh.position.y = 4.95;
    const finial = new THREE.Mesh(finialGeo, lanternGlowMat);
    finial.position.y = 5.75;
    const lantern = new THREE.Mesh(lanternGeo, lanternGlowMat);
    lantern.position.y = 2.65;
    pav.add(rLow, rHigh, finial, lantern);
    group.add(pav);

    // 2. Flower-Covered Purple/Pink Heart Topiary Arch beside walkway
    const archX = side * 7.8;
    const archY = getMeadowTerrainHeight(archX, z + 6.5);
    const archGroup = new THREE.Group();
    archGroup.position.set(archX, archY, 6.5);
    archGroup.rotation.y = side * 0.35;

    const vineArch = new THREE.Mesh(archTorGeo, vineMat);
    vineArch.position.y = 1.4;
    const postL = new THREE.Mesh(pavPillarGeo, woodMat);
    postL.scale.set(1, 0.5, 1);
    postL.position.set(-2.1, 0.72, 0);
    const postR = new THREE.Mesh(pavPillarGeo, woodMat);
    postR.scale.set(1, 0.5, 1);
    postR.position.set(2.1, 0.72, 0);

    const heartCrown = new THREE.Mesh(
      heartCrownGeo,
      i % 2 === 0 ? pinkBlossomMat : purpleBlossomMat,
    );
    heartCrown.scale.setScalar(1.35);
    heartCrown.position.y = 3.65;

    archGroup.add(vineArch, postL, postR, heartCrown);
    group.add(archGroup);

    // 3. Charming Mossy Stone Wishing Well
    const wellX = -side * 15.2;
    const wellY = getMeadowTerrainHeight(wellX, z - 5.5);
    const well = new THREE.Group();
    well.position.set(wellX, wellY, -5.5);
    const wRim = new THREE.Mesh(wellRimGeo, stoneMat);
    wRim.position.y = 0.48;
    const wPostL = new THREE.Mesh(wellPostGeo, woodMat);
    wPostL.position.set(-0.78, 1.45, 0);
    const wPostR = new THREE.Mesh(wellPostGeo, woodMat);
    wPostR.position.set(0.78, 1.45, 0);
    const wRoof = new THREE.Mesh(wellRoofGeo, shingleMat);
    wRoof.position.y = 2.38;
    well.add(wRim, wPostL, wPostR, wRoof);
    group.add(well);

    group.position.z = z;
    parent.add(group);
    slots.push({
      group,
      z,
      lantern,
      heartCrown,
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

        s.lantern.rotation.z = Math.sin(elapsed * 2.1 + s.phase) * 0.14;
        s.heartCrown.rotation.y += dt * 1.4;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
