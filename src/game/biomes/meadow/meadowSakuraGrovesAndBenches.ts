import * as THREE from 'three';
import {getMeadowTerrainHeight} from './meadowFloraAndTrees';
import type {MeadowTextures} from './meadowTextures';

export interface MeadowSakuraGrovesBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface GroveSlot {
  group: THREE.Group;
  z: number;
  lanterns: THREE.Mesh[];
  phase: number;
}

/**
 * Adds sweeping weeping cherry-blossom sakura bowers leaning romantically toward
 * the meadow trail, carved oak garden benches nestled among flowers, and warm
 * stepping-stone lanterns guiding the skater beneath the starry sky.
 */
export function buildMeadowSakuraGrovesAndBenches(
  parent: THREE.Group,
  textures: MeadowTextures,
): MeadowSakuraGrovesBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: GroveSlot[] = [];

  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.barkColorMap,
    normalMap: textures.barkNormalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.88,
  });

  const sakuraPinkMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0x9d174d,
    emissiveIntensity: 0.45,
    roughness: 0.55,
  });

  const wisteriaPurpleMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x6b21a8,
    emissiveIntensity: 0.45,
    roughness: 0.55,
  });

  const benchWoodMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.82,
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.7,
  });

  const stoneLanternMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.88,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.65,
    roughness: 0.25,
  });

  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.52, 4.6, 8);
  trunkGeo.translate(0, 2.3, 0);
  const boughGeo = new THREE.CylinderGeometry(0.16, 0.28, 3.8, 7);
  const blossomCloudGeo = new THREE.IcosahedronGeometry(1.75, 1);
  const wisteriaDropGeo = new THREE.ConeGeometry(0.24, 1.35, 6);
  wisteriaDropGeo.rotateX(Math.PI);

  const benchSeatGeo = new THREE.BoxGeometry(0.55, 0.1, 1.95);
  const benchBackGeo = new THREE.BoxGeometry(0.1, 0.48, 1.95);
  const benchLegGeo = new THREE.BoxGeometry(0.48, 0.42, 0.1);

  const lanternPostGeo = new THREE.CylinderGeometry(0.14, 0.22, 0.95, 6);
  const lanternBoxGeo = new THREE.BoxGeometry(0.34, 0.36, 0.34);
  const lanternCapGeo = new THREE.ConeGeometry(0.42, 0.28, 4);

  disposables.push(
    barkMat,
    sakuraPinkMat,
    wisteriaPurpleMat,
    benchWoodMat,
    ironMat,
    stoneLanternMat,
    glowMat,
    trunkGeo,
    boughGeo,
    blossomCloudGeo,
    wisteriaDropGeo,
    benchSeatGeo,
    benchBackGeo,
    benchLegGeo,
    lanternPostGeo,
    lanternBoxGeo,
    lanternCapGeo,
  );

  const count = 8;
  const span = 208;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -10 - i * (span / count);
    const group = new THREE.Group();
    const lanterns: THREE.Mesh[] = [];

    // 1. Weeping Sakura / Wisteria Tree arching gracefully over walkway edge
    const tx = side * 8.4;
    const ty = getMeadowTerrainHeight(tx, z);
    const tree = new THREE.Group();
    tree.position.set(tx, ty, 0);

    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.rotation.z = side * 0.22;
    const bough = new THREE.Mesh(boughGeo, barkMat);
    bough.position.set(-side * 1.45, 4.4, 0);
    bough.rotation.z = side * 0.92;
    tree.add(trunk, bough);

    const isSakura = i % 2 === 0;
    const bloomMat = isSakura ? sakuraPinkMat : wisteriaPurpleMat;
    const cMain = new THREE.Mesh(blossomCloudGeo, bloomMat);
    cMain.scale.set(1.35, 0.72, 1.25);
    cMain.position.set(-side * 1.8, 5.2, 0);
    const cSub = new THREE.Mesh(blossomCloudGeo, bloomMat);
    cSub.scale.set(0.95, 0.62, 0.95);
    cSub.position.set(-side * 0.5, 5.65, 0.95);
    tree.add(cMain, cSub);

    for (let w = 0; w < 4; w++) {
      const drop = new THREE.Mesh(wisteriaDropGeo, bloomMat);
      drop.position.set(-side * (1.2 + w * 0.45), 4.15, -0.7 + w * 0.45);
      tree.add(drop);
    }
    group.add(tree);

    // 2. Carved Wooden Garden Bench tucked under the Sakura Bower
    const bx = side * 6.45;
    const by = getMeadowTerrainHeight(bx, z + 2.8);
    const bench = new THREE.Group();
    bench.position.set(bx, by, 2.8);
    const seat = new THREE.Mesh(benchSeatGeo, benchWoodMat);
    seat.position.y = 0.45;
    const back = new THREE.Mesh(benchBackGeo, benchWoodMat);
    back.position.set(side * 0.24, 0.72, 0);
    const legA = new THREE.Mesh(benchLegGeo, ironMat);
    legA.position.set(0, 0.22, -0.8);
    const legB = new THREE.Mesh(benchLegGeo, ironMat);
    legB.position.set(0, 0.22, 0.8);
    bench.add(seat, back, legA, legB);
    group.add(bench);

    // 3. Stone Japanese Toro Garden Lantern beside trail edge
    const lx = -side * 6.15;
    const ly = getMeadowTerrainHeight(lx, z - 2.6);
    const toro = new THREE.Group();
    toro.position.set(lx, ly, -2.6);
    const post = new THREE.Mesh(lanternPostGeo, stoneLanternMat);
    post.position.y = 0.48;
    const coreBox = new THREE.Mesh(lanternBoxGeo, glowMat);
    coreBox.position.y = 1.12;
    const cap = new THREE.Mesh(lanternCapGeo, stoneLanternMat);
    cap.position.y = 1.44;
    cap.rotation.y = Math.PI / 4;
    toro.add(post, coreBox, cap);
    lanterns.push(coreBox);
    group.add(toro);

    group.position.z = z;
    parent.add(group);
    slots.push({group, z, lanterns, phase: i * 1.15});
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const s of slots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;
        const pulse = 0.9 + Math.sin(elapsed * 2.8 + s.phase) * 0.14;
        for (const l of s.lanterns) {
          l.scale.setScalar(pulse);
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
