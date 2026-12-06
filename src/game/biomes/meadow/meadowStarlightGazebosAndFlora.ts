import * as THREE from 'three';
import {getMeadowTerrainHeight} from './meadowFloraAndTrees';
import type {MeadowTextures} from './meadowTextures';

export interface MeadowConservatoriesBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface ConservatorySlot {
  group: THREE.Group;
  z: number;
  trellisVines: THREE.Mesh[];
  glowStatues: THREE.Mesh[];
  phase: number;
}

/**
 * Expands the Starry Blossom Meadow with luminous twilight glass-arch conservatory
 * greenhouses, terraced rose-and-lavender flowerbeds, glowing woodland stone owl/fox
 * lanterns, and wooden rail trellises draped in flowering morning-glory garlands.
 */
export function buildMeadowStarlightGazebosAndFlora(
  parent: THREE.Group,
  textures: MeadowTextures,
): MeadowConservatoriesBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: ConservatorySlot[] = [];

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.35,
    metalness: 0.45,
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.42,
    roughness: 0.14,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.barkColorMap,
    color: 0x7c2d12,
    roughness: 0.84,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.9,
  });

  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 1.6,
    roughness: 0.25,
  });

  const vineMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.78,
  });

  const pinkRoseMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });
  const purpleIrisMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });

  // Geometries
  const ghBaseGeo = new THREE.BoxGeometry(5.6, 0.85, 8.2);
  const ghRoofGeo = new THREE.CylinderGeometry(2.75, 2.75, 8.0, 12, 1, false, 0, Math.PI);
  ghRoofGeo.rotateZ(Math.PI / 2);
  ghRoofGeo.rotateY(Math.PI / 2);
  const ghRibGeo = new THREE.TorusGeometry(2.8, 0.08, 6, 18, Math.PI);
  const pedGeo = new THREE.CylinderGeometry(0.45, 0.55, 0.95, 8);
  const owlBodyGeo = new THREE.CylinderGeometry(0.28, 0.36, 0.72, 10);
  const owlHeadGeo = new THREE.SphereGeometry(0.26, 10, 8);
  const earGeo = new THREE.ConeGeometry(0.08, 0.22, 4);
  const eyeGeo = new THREE.SphereGeometry(0.06, 6, 6);
  const trellisPostGeo = new THREE.CylinderGeometry(0.07, 0.09, 2.6, 6);
  const trellisBarGeo = new THREE.BoxGeometry(0.12, 0.12, 6.2);
  const garlandGeo = new THREE.TorusGeometry(0.85, 0.12, 6, 12, Math.PI);
  const flowerBedGeo = new THREE.BoxGeometry(2.4, 0.36, 4.8);
  const blossomHeadGeo = new THREE.DodecahedronGeometry(0.26, 0);

  disposables.push(
    frameMat,
    glassMat,
    woodMat,
    stoneMat,
    eyeGlowMat,
    vineMat,
    pinkRoseMat,
    purpleIrisMat,
    ghBaseGeo,
    ghRoofGeo,
    ghRibGeo,
    pedGeo,
    owlBodyGeo,
    owlHeadGeo,
    earGeo,
    eyeGeo,
    trellisPostGeo,
    trellisBarGeo,
    garlandGeo,
    flowerBedGeo,
    blossomHeadGeo,
  );

  const count = 6;
  const span = 210;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -12 - i * (span / count);
    const group = new THREE.Group();
    const trellisVines: THREE.Mesh[] = [];
    const glowStatues: THREE.Mesh[] = [];

    // 1. Glass Botanical Conservatory Greenhouse on Outer Hillside
    const ghX = side * 22.8;
    const ghY = getMeadowTerrainHeight(ghX, z);
    const gh = new THREE.Group();
    gh.position.set(ghX, ghY, 0);

    const base = new THREE.Mesh(ghBaseGeo, stoneMat);
    base.position.y = 0.42;
    const dome = new THREE.Mesh(ghRoofGeo, glassMat);
    dome.position.y = 0.85;
    gh.add(base, dome);

    for (let r = -3.8; r <= 3.8; r += 1.9) {
      const rib = new THREE.Mesh(ghRibGeo, frameMat);
      rib.position.set(0, 0.85, r);
      gh.add(rib);
    }
    const innerLamp = new THREE.Mesh(blossomHeadGeo, eyeGlowMat);
    innerLamp.scale.setScalar(1.6);
    innerLamp.position.y = 2.2;
    gh.add(innerLamp);
    group.add(gh);

    // 2. Mossy Stone Woodland Owl Lantern Statue flanking Walkway
    const stX = side * 7.15;
    const stY = getMeadowTerrainHeight(stX, z + 3.2);
    const statue = new THREE.Group();
    statue.position.set(stX, stY, 3.2);
    statue.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

    const ped = new THREE.Mesh(pedGeo, stoneMat);
    ped.position.y = 0.48;
    const oBody = new THREE.Mesh(owlBodyGeo, stoneMat);
    oBody.position.y = 1.3;
    const oHead = new THREE.Mesh(owlHeadGeo, stoneMat);
    oHead.position.y = 1.78;
    [-0.14, 0.14].forEach((ex) => {
      const ear = new THREE.Mesh(earGeo, stoneMat);
      ear.position.set(ex, 2.02, 0);
      const eye = new THREE.Mesh(eyeGeo, eyeGlowMat);
      eye.position.set(ex * 0.72, 1.82, 0.22);
      statue.add(ear, eye);
      glowStatues.push(eye);
    });
    statue.add(ped, oBody, oHead);
    group.add(statue);

    // 3. Raised Timber Flowerbed & Morning-Glory Vine Trellis
    const trX = -side * 8.2;
    const trY = getMeadowTerrainHeight(trX, z - 2.4);
    const bed = new THREE.Mesh(flowerBedGeo, woodMat);
    bed.position.set(trX, trY + 0.18, -2.4);
    group.add(bed);

    for (let f = 0; f < 8; f++) {
      const fl = new THREE.Mesh(
        blossomHeadGeo,
        (f + i) % 2 === 0 ? pinkRoseMat : purpleIrisMat,
      );
      fl.position.set(
        trX + (f % 2 === 0 ? -0.55 : 0.55),
        trY + 0.52,
        -4.2 + f * 0.5,
      );
      group.add(fl);
    }

    [-5.4, 0.6].forEach((pz) => {
      const post = new THREE.Mesh(trellisPostGeo, woodMat);
      post.position.set(trX, trY + 1.3, pz);
      group.add(post);
    });
    const topBar = new THREE.Mesh(trellisBarGeo, woodMat);
    topBar.position.set(trX, trY + 2.55, -2.4);
    group.add(topBar);

    for (let v = 0; v < 3; v++) {
      const swag = new THREE.Mesh(garlandGeo, vineMat);
      swag.position.set(trX, trY + 2.52, -4.4 + v * 2.0);
      swag.rotation.x = Math.PI;
      swag.rotation.y = Math.PI / 2;
      group.add(swag);
      trellisVines.push(swag);
    }

    group.position.z = z;
    parent.add(group);
    slots.push({
      group,
      z,
      trellisVines,
      glowStatues,
      phase: i * 1.15,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const s of slots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;

        for (let v = 0; v < s.trellisVines.length; v++) {
          s.trellisVines[v].rotation.z =
            Math.sin(elapsed * 2.1 + s.phase + v) * 0.08;
        }
        const blink = 0.88 + Math.sin(elapsed * 3.4 + s.phase) * 0.16;
        for (const e of s.glowStatues) {
          e.scale.setScalar(blink);
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
