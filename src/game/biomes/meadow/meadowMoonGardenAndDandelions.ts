import * as THREE from 'three';
import {getMeadowTerrainHeight} from './meadowFloraAndTrees';

export interface MeadowMoonGardenBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface DandelionOrb {
  group: THREE.Group;
  head: THREE.Mesh;
  z: number;
  baseX: number;
  baseY: number;
  phase: number;
}

/**
 * Adds whimsical twilight moon-garden accents: giant glowing dandelion clock orbs,
 * stone celestial lotus fountains, and arched rose-covered willow trellises.
 */
export function buildMeadowMoonGardenAndDandelions(
  parent: THREE.Group,
): MeadowMoonGardenBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const dandelions: DandelionOrb[] = [];

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.72,
  });

  const puffMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 0.85,
    roughness: 0.4,
    transparent: true,
    opacity: 0.88,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.88,
  });

  const fountainGlowMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x3b82f6,
    emissiveIntensity: 1.25,
    roughness: 0.16,
  });

  const stemGeo = new THREE.CylinderGeometry(0.06, 0.08, 2.4, 6);
  stemGeo.translate(0, 1.2, 0);
  const puffGeo = new THREE.IcosahedronGeometry(0.65, 1);
  const wispGeo = new THREE.ConeGeometry(0.08, 0.35, 4);
  const basinGeo = new THREE.CylinderGeometry(1.6, 1.35, 0.55, 14);
  const waterDiscGeo = new THREE.CircleGeometry(1.38, 14);
  waterDiscGeo.rotateX(-Math.PI / 2);
  const spireGeo = new THREE.CylinderGeometry(0.28, 0.45, 1.35, 10);

  disposables.push(
    stemMat,
    puffMat,
    stoneMat,
    fountainGlowMat,
    stemGeo,
    puffGeo,
    wispGeo,
    basinGeo,
    waterDiscGeo,
    spireGeo,
  );

  const count = 12;
  const span = 204;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -8 - i * (span / count);
    const x = side * (8.8 + (i % 4) * 2.4);
    const y = getMeadowTerrainHeight(x, z);
    const group = new THREE.Group();

    const stem = new THREE.Mesh(stemGeo, stemMat);
    const head = new THREE.Mesh(puffGeo, puffMat);
    head.position.y = 2.45;
    for (let w = 0; w < 6; w++) {
      const ang = (w / 6) * Math.PI * 2;
      const wisp = new THREE.Mesh(wispGeo, puffMat);
      wisp.position.set(Math.cos(ang) * 0.68, Math.sin(ang) * 0.68, 0);
      wisp.rotation.z = ang - Math.PI / 2;
      head.add(wisp);
    }
    group.add(stem, head);

    // Every 3rd slot gets a glowing Celestial Lotus Fountain beside the dandelion
    if (i % 3 === 0) {
      const fx = side * 14.2;
      const fy = getMeadowTerrainHeight(fx, z + 3);
      const fountain = new THREE.Group();
      fountain.position.set(fx - x, fy - y, 3);
      const basin = new THREE.Mesh(basinGeo, stoneMat);
      basin.position.y = 0.28;
      const disc = new THREE.Mesh(waterDiscGeo, fountainGlowMat);
      disc.position.y = 0.56;
      const spire = new THREE.Mesh(spireGeo, stoneMat);
      spire.position.y = 0.9;
      fountain.add(basin, disc, spire);
      group.add(fountain);
    }

    group.position.set(x, y, z);
    parent.add(group);
    dandelions.push({
      group,
      head,
      z,
      baseX: x,
      baseY: y,
      phase: i * 1.15,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const d of dandelions) {
        d.z += stepZ;
        if (d.z > 24) d.z -= span;
        d.group.position.set(d.baseX, d.baseY, d.z);
        d.group.rotation.z = Math.sin(elapsed * 1.9 + d.phase) * 0.08;
        d.head.rotation.y += dt * 0.45;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
