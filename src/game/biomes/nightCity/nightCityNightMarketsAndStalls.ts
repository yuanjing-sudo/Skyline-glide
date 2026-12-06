import * as THREE from 'three';
import type {NightCityTextures} from './nightCityTextures';

export interface NightCityBazaarBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface BazaarBay {
  group: THREE.Group;
  z: number;
  side: number;
  steamerPuffs: THREE.Mesh[];
  menuSign: THREE.Mesh;
  hangingGoods: THREE.Mesh[];
  phase: number;
}

/**
 * Adds lively Night City midnight bazaar market pavilions flanking the sidewalks:
 * striped fabric stalls, glowing neon kanji menu totems, stacked bamboo dumpling
 * steamer towers venting warm steam puffs, wooden counter stools, and drying racks.
 */
export function buildNightCityNightMarketsAndStalls(
  parent: THREE.Group,
  textures: NightCityTextures,
): NightCityBazaarBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const bays: BazaarBay[] = [];

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d12,
    roughness: 0.84,
  });

  const bambooMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.78,
  });

  const counterMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.65,
    metalness: 0.25,
  });

  const awningMats = textures.awningMaps.map((m) => {
    const mat = new THREE.MeshStandardMaterial({
      map: m,
      roughness: 0.76,
    });
    disposables.push(mat);
    return mat;
  });

  const signMats = textures.shopSignMaps.map((m) => {
    const mat = new THREE.MeshStandardMaterial({
      map: m,
      emissive: 0xffffff,
      emissiveMap: m,
      emissiveIntensity: 1.0,
      roughness: 0.28,
    });
    disposables.push(mat);
    return mat;
  });

  const warmLampMat = new THREE.MeshStandardMaterial({
    map: textures.lanternMap,
    emissive: 0xf97316,
    emissiveMap: textures.lanternMap,
    emissiveIntensity: 1.55,
    roughness: 0.35,
  });

  const steamPuffMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });

  const driedGoodsMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0x991b1b,
    emissiveIntensity: 0.25,
    roughness: 0.68,
  });

  const counterGeo = new THREE.BoxGeometry(1.45, 1.05, 4.8);
  const roofFrameGeo = new THREE.BoxGeometry(2.4, 0.18, 5.2);
  const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 2.75, 6);
  const steamerGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.22, 10);
  const puffGeo = new THREE.SphereGeometry(0.24, 8, 6);
  const stoolLegGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.58, 6);
  const stoolSeatGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.08, 10);
  const signBoardGeo = new THREE.BoxGeometry(0.18, 2.1, 0.85);
  const signFaceGeo = new THREE.PlaneGeometry(0.76, 1.9);
  const goodClusterGeo = new THREE.ConeGeometry(0.14, 0.55, 6);
  goodClusterGeo.rotateX(Math.PI);

  disposables.push(
    woodMat,
    bambooMat,
    counterMat,
    warmLampMat,
    steamPuffMat,
    driedGoodsMat,
    counterGeo,
    roofFrameGeo,
    postGeo,
    steamerGeo,
    puffGeo,
    stoolLegGeo,
    stoolSeatGeo,
    signBoardGeo,
    signFaceGeo,
    goodClusterGeo,
  );

  const count = 8;
  const span = 208;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -8 - i * (span / count);
    const group = new THREE.Group();
    const sx = side * 7.25;

    // 1. Timber Food Stall Counter & Striped Canopy
    const counter = new THREE.Mesh(counterGeo, counterMat);
    counter.position.set(sx, 0.52, 0);
    const roof = new THREE.Mesh(
      roofFrameGeo,
      awningMats[i % awningMats.length],
    );
    roof.position.set(sx - side * 0.2, 2.85, 0);
    roof.rotation.z = side * 0.16;
    group.add(counter, roof);

    [
      [-0.65, -2.2],
      [0.65, -2.2],
      [-0.65, 2.2],
      [0.65, 2.2],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(sx + px, 1.38, pz);
      group.add(post);
    });

    // 2. Stacked Bamboo Steamer Towers + Rising Steam Puffs
    const steamerPuffs: THREE.Mesh[] = [];
    for (let st = 0; st < 4; st++) {
      const tier = new THREE.Mesh(steamerGeo, bambooMat);
      tier.position.set(sx - side * 0.35, 1.15 + st * 0.22, -1.25);
      group.add(tier);
    }
    for (let p = 0; p < 3; p++) {
      const puff = new THREE.Mesh(puffGeo, steamPuffMat);
      puff.position.set(sx - side * 0.35, 2.15 + p * 0.38, -1.25);
      group.add(puff);
      steamerPuffs.push(puff);
    }

    // 3. Three Counter Dining Stools along Front Shoulder
    [-1.4, 0, 1.4].forEach((sz) => {
      const leg = new THREE.Mesh(stoolLegGeo, woodMat);
      leg.position.set(sx - side * 1.15, 0.29, sz);
      const seat = new THREE.Mesh(stoolSeatGeo, bambooMat);
      seat.position.set(sx - side * 1.15, 0.6, sz);
      group.add(leg, seat);
    });

    // 4. Illuminated Standing Neon Menu Totem
    const menuX = sx - side * 1.15;
    const menuSign = new THREE.Mesh(signBoardGeo, woodMat);
    menuSign.position.set(menuX, 1.1, 2.45);
    const face = new THREE.Mesh(signFaceGeo, signMats[i % signMats.length]);
    face.position.set(-side * 0.11, 0, 0);
    face.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    menuSign.add(face);
    group.add(menuSign);

    // 5. Swaying Hanging Chili/Herb Racks & Stall Lanterns
    const hangingGoods: THREE.Mesh[] = [];
    for (let g = 0; g < 4; g++) {
      const gz = -1.6 + g * 1.05;
      const item = new THREE.Mesh(
        goodClusterGeo,
        g % 2 === 0 ? driedGoodsMat : warmLampMat,
      );
      item.position.set(sx - side * 1.15, 2.45, gz);
      group.add(item);
      hangingGoods.push(item);
    }

    group.position.z = z;
    parent.add(group);
    bays.push({
      group,
      z,
      side,
      steamerPuffs,
      menuSign,
      hangingGoods,
      phase: i * 1.25,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const b of bays) {
        b.z += stepZ;
        if (b.z > 24) b.z -= span;
        b.group.position.z = b.z;

        for (let p = 0; p < b.steamerPuffs.length; p++) {
          const cycle = ((elapsed * 0.85 + b.phase + p * 0.35) % 1);
          b.steamerPuffs[p].position.y = 2.05 + cycle * 1.35;
          const sc = 0.65 + cycle * 0.95;
          b.steamerPuffs[p].scale.setScalar(sc);
        }

        for (let h = 0; h < b.hangingGoods.length; h++) {
          b.hangingGoods[h].rotation.z =
            Math.sin(elapsed * 2.4 + b.phase + h) * 0.16;
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
