import * as THREE from 'three';
import {getMeadowTerrainHeight} from './meadowFloraAndTrees';
import type {MeadowTextures} from './meadowTextures';

export interface MeadowMoonGatesBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface MoonGateSlot {
  group: THREE.Group;
  z: number;
  glowBeads: THREE.Mesh[];
  phase: number;
}

/**
 * Adds circular stone-and-vine moon-gate arches framing side garden paths, glowing
 * bunny garden sculptures, and hanging twilight flower baskets swaying gently overhead.
 */
export function buildMeadowTwilightFirefliesAndArches(
  parent: THREE.Group,
  textures: MeadowTextures,
): MeadowMoonGatesBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: MoonGateSlot[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.88,
  });

  const vineMat = new THREE.MeshStandardMaterial({
    map: textures.grassTurfMap,
    color: 0x16a34a,
    roughness: 0.78,
  });

  const pinkMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });

  const purpleMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });

  const glowOrbMat = new THREE.MeshBasicMaterial({color: 0xfef08a});

  const gateRingGeo = new THREE.TorusGeometry(2.35, 0.28, 10, 26);
  const gatePlinthGeo = new THREE.BoxGeometry(5.2, 0.45, 0.9);
  const bloomClusterGeo = new THREE.DodecahedronGeometry(0.28, 0);
  const bunnyBodyGeo = new THREE.SphereGeometry(0.32, 10, 8);
  const bunnyHeadGeo = new THREE.SphereGeometry(0.22, 10, 8);
  const bunnyEarGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.36, 6);
  const orbGeo = new THREE.SphereGeometry(0.12, 8, 6);

  disposables.push(
    stoneMat,
    vineMat,
    pinkMat,
    purpleMat,
    glowOrbMat,
    gateRingGeo,
    gatePlinthGeo,
    bloomClusterGeo,
    bunnyBodyGeo,
    bunnyHeadGeo,
    bunnyEarGeo,
    orbGeo,
  );

  const count = 6;
  const span = 210;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -16 - i * (span / count);
    const group = new THREE.Group();
    const glowBeads: THREE.Mesh[] = [];

    const mx = side * 13.8;
    const my = getMeadowTerrainHeight(mx, z);

    const gateRing = new THREE.Mesh(gateRingGeo, stoneMat);
    gateRing.position.set(mx, my + 2.35, 0);
    gateRing.rotation.y = side * 0.4;
    const plinth = new THREE.Mesh(gatePlinthGeo, stoneMat);
    plinth.position.set(mx, my + 0.22, 0);
    plinth.rotation.y = side * 0.4;
    group.add(gateRing, plinth);

    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      const bloom = new THREE.Mesh(
        bloomClusterGeo,
        k % 2 === 0 ? pinkMat : purpleMat,
      );
      bloom.position.set(
        Math.cos(ang) * 2.35,
        Math.sin(ang) * 2.35,
        0.24,
      );
      gateRing.add(bloom);

      const orb = new THREE.Mesh(orbGeo, glowOrbMat);
      orb.position.set(Math.cos(ang) * 2.55, Math.sin(ang) * 2.55, 0.28);
      gateRing.add(orb);
      glowBeads.push(orb);
    }

    // Woodland Bunny Sculpture perched beside the Moon Gate
    const bx = side * 7.25;
    const by = getMeadowTerrainHeight(bx, z + 4.5);
    const bunny = new THREE.Group();
    bunny.position.set(bx, by, 4.5);
    const body = new THREE.Mesh(bunnyBodyGeo, stoneMat);
    body.position.y = 0.28;
    const head = new THREE.Mesh(bunnyHeadGeo, stoneMat);
    head.position.set(0, 0.62, 0.12);
    [-0.08, 0.08].forEach((ex) => {
      const ear = new THREE.Mesh(bunnyEarGeo, stoneMat);
      ear.position.set(ex, 0.9, 0.1);
      bunny.add(ear);
    });
    bunny.add(body, head);
    group.add(bunny);

    group.position.z = z;
    parent.add(group);
    slots.push({group, z, glowBeads, phase: i * 1.2});
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const s of slots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;
        for (let b = 0; b < s.glowBeads.length; b++) {
          const sc = 0.8 + Math.sin(elapsed * 3.5 + s.phase + b) * 0.35;
          s.glowBeads[b].scale.setScalar(sc);
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
