import * as THREE from 'three';
import type {GalaxyTextures} from './galaxyTextures';

export interface GalaxyBinaryNebulaBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface BinaryPair {
  group: THREE.Group;
  starA: THREE.Mesh;
  starB: THREE.Mesh;
  bridge: THREE.Mesh;
  orbitR: number;
  baseX: number;
  baseY: number;
  z: number;
  speed: number;
  phase: number;
}

/**
 * Adds orbiting binary star pairs linked by glowing stellar mass-transfer plasma
 * streams, iridescent star-nursery cocoons, and twinkling foreground parallax stardust.
 */
export function buildGalaxyBinaryNebulaeAndDwarfs(
  parent: THREE.Group,
  textures: GalaxyTextures,
): GalaxyBinaryNebulaBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const pairs: BinaryPair[] = [];

  const sphereGeo = new THREE.SphereGeometry(1, 20, 16);
  const coronaGeo = new THREE.SphereGeometry(1.36, 16, 12);
  const bridgeGeo = new THREE.CylinderGeometry(0.18, 0.48, 1, 10);
  bridgeGeo.rotateZ(Math.PI / 2);

  const bridgeMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  disposables.push(sphereGeo, coronaGeo, bridgeGeo, bridgeMat);

  const binarySpecs = [
    {x: -28, y: 26, z: -72, rA: 2.8, rB: 1.4, orbitR: 5.2, texA: 0, texB: 1},
    {x: 32, y: 20, z: -128, rA: 3.1, rB: 1.6, orbitR: 5.8, texA: 4, texB: 2},
    {x: -36, y: 15, z: -175, rA: 2.5, rB: 1.5, orbitR: 4.8, texA: 1, texB: 3},
  ];

  binarySpecs.forEach((sp, idx) => {
    const group = new THREE.Group();
    const mapA = textures.starMaps[sp.texA % textures.starMaps.length];
    const mapB = textures.starMaps[sp.texB % textures.starMaps.length];

    const matA = new THREE.MeshStandardMaterial({
      map: mapA,
      emissive: 0xffffff,
      emissiveMap: mapA,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const matB = new THREE.MeshStandardMaterial({
      map: mapB,
      emissive: 0xffffff,
      emissiveMap: mapB,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const coronaMat = new THREE.MeshBasicMaterial({
      color: idx === 1 ? 0xfb7185 : 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    disposables.push(matA, matB, coronaMat);

    const starA = new THREE.Mesh(sphereGeo, matA);
    starA.scale.setScalar(sp.rA);
    const cA = new THREE.Mesh(coronaGeo, coronaMat);
    starA.add(cA);

    const starB = new THREE.Mesh(sphereGeo, matB);
    starB.scale.setScalar(sp.rB);
    const cB = new THREE.Mesh(coronaGeo, coronaMat);
    starB.add(cB);

    const bridge = new THREE.Mesh(bridgeGeo, bridgeMat);
    bridge.scale.x = sp.orbitR * 1.4;

    group.add(starA, starB, bridge);
    group.position.set(sp.x, sp.y, sp.z);
    group.rotation.z = idx % 2 === 0 ? 0.25 : -0.32;
    parent.add(group);

    pairs.push({
      group,
      starA,
      starB,
      bridge,
      orbitR: sp.orbitR,
      baseX: sp.x,
      baseY: sp.y,
      z: sp.z,
      speed: 0.72 + idx * 0.16,
      phase: idx * 1.8,
    });
  });

  // Translucent Iridescent Stellar Nursery Dust Cloud Sprites (18 clouds)
  const cloudGeo = new THREE.PlaneGeometry(14, 14);
  const cloudMat = new THREE.MeshBasicMaterial({
    map: textures.nebulaMaps[0],
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposables.push(cloudGeo, cloudMat);

  const cloudSlots: Array<{mesh: THREE.Mesh; z: number}> = [];
  for (let i = 0; i < 18; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -6 - i * 11;
    const cloud = new THREE.Mesh(cloudGeo, cloudMat);
    cloud.position.set(
      side * (18 + (i % 4) * 5.2),
      6 + (i % 5) * 4.5,
      z,
    );
    cloud.rotation.z = i * 0.7;
    parent.add(cloud);
    cloudSlots.push({mesh: cloud, z});
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      for (const p of pairs) {
        p.z += forwardSpeed * 0.14 * dt;
        if (p.z > 20) p.z -= 210;
        p.group.position.set(p.baseX, p.baseY, p.z);

        const ang = elapsed * p.speed + p.phase;
        const rA = p.orbitR * 0.38;
        const rB = p.orbitR * 0.92;
        p.starA.position.set(Math.cos(ang) * rA, 0, Math.sin(ang) * rA);
        p.starB.position.set(-Math.cos(ang) * rB, 0, -Math.sin(ang) * rB);
        p.bridge.position.set(
          (p.starA.position.x + p.starB.position.x) * 0.5,
          0,
          (p.starA.position.z + p.starB.position.z) * 0.5,
        );
        p.bridge.rotation.y = -ang;
      }

      for (const c of cloudSlots) {
        c.z += forwardSpeed * 0.35 * dt;
        if (c.z > 24) c.z -= 198;
        c.mesh.position.z = c.z;
        c.mesh.rotation.z += dt * 0.12;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
