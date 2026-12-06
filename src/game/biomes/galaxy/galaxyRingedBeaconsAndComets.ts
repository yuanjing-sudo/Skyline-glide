import * as THREE from 'three';
import type {GalaxyTextures} from './galaxyTextures';

export interface GalaxyRingedBeaconsBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface RingedStarNode {
  group: THREE.Group;
  core: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  z: number;
  baseX: number;
  baseY: number;
  phase: number;
}

interface CometStreak {
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
}

/**
 * Populates the Galaxy Run horizon with multi-ringed chromatic dwarf stars flanking
 * both sides of the star bridge, twinkling stardust lane marker orbs, and bright
 * sweeping comets streaking overhead across the dark cosmos.
 */
export function buildGalaxyRingedBeaconsAndComets(
  parent: THREE.Group,
  textures: GalaxyTextures,
): GalaxyRingedBeaconsBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const ringedNodes: RingedStarNode[] = [];
  const comets: CometStreak[] = [];

  const starGeo = new THREE.SphereGeometry(1, 20, 16);
  const ringInnerGeo = new THREE.RingGeometry(1.38, 1.85, 36);
  ringInnerGeo.rotateX(Math.PI / 2.2);
  const ringOuterGeo = new THREE.RingGeometry(2.05, 2.65, 36);
  ringOuterGeo.rotateX(Math.PI / 2.2);

  const ringMatGold = new THREE.MeshBasicMaterial({
    map: textures.ringMaps[0],
    color: 0xfde047,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78,
  });

  const ringMatCyan = new THREE.MeshBasicMaterial({
    map: textures.ringMaps[1 % textures.ringMaps.length],
    color: 0x67e8f9,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.75,
  });

  disposables.push(
    starGeo,
    ringInnerGeo,
    ringOuterGeo,
    ringMatGold,
    ringMatCyan,
  );

  // 1. Chromatic Multi-Ringed Flanking Stars (10 stellar gems)
  const count = 10;
  const span = 210;
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -8 - i * (span / count);
    const baseX = side * (14.5 + (i % 3) * 4.2);
    const baseY = 4.2 + (i % 4) * 2.6;
    const scale = 1.65 + (i % 3) * 0.55;

    const map = textures.starMaps[i % textures.starMaps.length];
    const starMat = new THREE.MeshStandardMaterial({
      map,
      emissive: 0xffffff,
      emissiveMap: map,
      emissiveIntensity: 1.45,
      roughness: 0.18,
    });
    disposables.push(starMat);

    const group = new THREE.Group();
    const core = new THREE.Mesh(starGeo, starMat);
    const ringA = new THREE.Mesh(ringInnerGeo, ringMatGold);
    ringA.rotation.z = side * 0.35;
    const ringB = new THREE.Mesh(ringOuterGeo, ringMatCyan);
    ringB.rotation.z = -side * 0.25;
    ringB.rotation.y = 0.65;

    group.add(core, ringA, ringB);
    group.scale.setScalar(scale);
    group.position.set(baseX, baseY, z);
    parent.add(group);

    ringedNodes.push({
      group,
      core,
      ringA,
      ringB,
      z,
      baseX,
      baseY,
      phase: i * 1.15,
    });
  }

  // 2. Sweeping Bright Comets with Tapered Plasma Tails (6 comets)
  const headGeo = new THREE.SphereGeometry(0.45, 10, 8);
  const tailGeo = new THREE.ConeGeometry(0.42, 9.5, 10, 1, true);
  tailGeo.rotateX(Math.PI / 2);
  tailGeo.translate(0, 0, -4.75);

  const headMat = new THREE.MeshBasicMaterial({color: 0xe0f2fe});
  const tailMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposables.push(headGeo, tailGeo, headMat, tailMat);

  for (let c = 0; c < 6; c++) {
    const g = new THREE.Group();
    const head = new THREE.Mesh(headGeo, headMat);
    const tail = new THREE.Mesh(tailGeo, tailMat);
    g.add(head, tail);

    const x = -55 + c * 22;
    const y = 18 + (c % 3) * 6;
    const z = -25 - c * 32;
    g.position.set(x, y, z);
    g.rotation.y = c % 2 === 0 ? 0.38 : -0.38;
    parent.add(g);

    comets.push({
      group: g,
      x,
      y,
      z,
      vx: c % 2 === 0 ? 14 : -14,
      vz: 24 + (c % 3) * 6,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const r of ringedNodes) {
        r.z += stepZ * 0.48;
        if (r.z > 22) r.z -= span;
        r.group.position.set(
          r.baseX,
          r.baseY + Math.sin(elapsed * 1.6 + r.phase) * 0.45,
          r.z,
        );
        r.core.rotation.y += dt * 0.55;
        r.ringA.rotation.z += dt * 0.45;
        r.ringB.rotation.z -= dt * 0.32;
      }

      for (const cm of comets) {
        cm.x += cm.vx * dt;
        cm.z += (cm.vz + forwardSpeed * 0.35) * dt;
        if (cm.z > 26 || Math.abs(cm.x) > 85) {
          cm.x = cm.vx > 0 ? -65 : 65;
          cm.z = -185 - Math.random() * 25;
        }
        cm.group.position.set(cm.x, cm.y, cm.z);
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
