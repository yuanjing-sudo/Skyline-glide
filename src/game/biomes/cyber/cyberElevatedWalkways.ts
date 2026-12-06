import * as THREE from 'three';
import type {CyberBiomeTextures} from './cyberTextures';

export interface CyberElevatedWalkwaysBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface WalkwayBay {
  group: THREE.Group;
  z: number;
  side: number;
  holoBonsaiCrown: THREE.Mesh;
  tickerRing: THREE.Mesh;
  elevatorCab: THREE.Mesh;
  phase: number;
}

/**
 * Builds elevated sky-park plaza decks, glass pedestrian concourse tubes with moving
 * passenger capsules, holographic corner stock-ticker ribbons, and illuminated neo-bonsai
 * garden canopies along the upper mid-tier of the Cyber Skyscrapers biome.
 */
export function buildCyberElevatedWalkways(
  parent: THREE.Group,
  textures: CyberBiomeTextures,
): CyberElevatedWalkwaysBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const bays: WalkwayBay[] = [];

  const frameMat = new THREE.MeshStandardMaterial({
    map: textures.metalCladdingMap,
    roughnessMap: textures.metalRoughnessMap,
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.78,
  });

  const deckFloorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
    metalness: 0.6,
  });

  const tubeGlassMat = new THREE.MeshStandardMaterial({
    map: textures.skybridgeTubeMap,
    emissive: 0x38bdf8,
    emissiveMap: textures.skybridgeTubeMap,
    emissiveIntensity: 0.8,
    roughness: 0.16,
    metalness: 0.45,
    transparent: true,
    opacity: 0.84,
  });

  const cyanStripMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });

  const magentaStripMat = new THREE.MeshStandardMaterial({
    color: 0xf5d0fe,
    emissive: 0xd946ef,
    emissiveIntensity: 1.85,
    roughness: 0.2,
  });

  const bonsaiTrunkMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.72,
    metalness: 0.45,
  });

  const bonsaiCanopyMatA = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 1.35,
    roughness: 0.35,
  });

  const bonsaiCanopyMatB = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 1.35,
    roughness: 0.35,
  });

  const tickerMat = new THREE.MeshStandardMaterial({
    map: textures.conduitStripMap,
    emissive: 0x38bdf8,
    emissiveMap: textures.conduitStripMap,
    emissiveIntensity: 1.4,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });

  const elevatorMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.0,
    roughness: 0.25,
  });

  // Shared geometries
  const platformGeo = new THREE.BoxGeometry(6.8, 0.48, 12.5);
  const parapetGeo = new THREE.BoxGeometry(0.18, 1.05, 12.5);
  const parapetRailGeo = new THREE.BoxGeometry(0.22, 0.08, 12.5);
  const supportStrutGeo = new THREE.CylinderGeometry(0.24, 0.34, 15.5, 8);
  const cantTubeGeo = new THREE.CylinderGeometry(1.15, 1.15, 13.5, 14);
  cantTubeGeo.rotateX(Math.PI / 2);
  const tubeRibGeo = new THREE.TorusGeometry(1.22, 0.08, 8, 18);
  const bonsaiPlanterGeo = new THREE.CylinderGeometry(1.35, 1.1, 0.65, 8);
  const bonsaiTrunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.2, 8);
  const bonsaiBranchGeo = new THREE.CylinderGeometry(0.09, 0.14, 1.35, 6);
  const bonsaiCrownGeo = new THREE.IcosahedronGeometry(1.18, 1);
  const benchBaseGeo = new THREE.BoxGeometry(2.4, 0.42, 0.72);
  const holoTotemGeo = new THREE.BoxGeometry(0.48, 2.6, 0.9);
  const holoScreenGeo = new THREE.PlaneGeometry(0.75, 1.7);
  const tickerCollarGeo = new THREE.CylinderGeometry(2.6, 2.6, 1.1, 16, 1, true);
  const shaftGeo = new THREE.BoxGeometry(1.3, 28, 1.3);
  const cabGeo = new THREE.BoxGeometry(1.05, 1.85, 1.05);
  const gazeboPostGeo = new THREE.CylinderGeometry(0.08, 0.1, 2.8, 6);
  const gazeboRoofGeo = new THREE.BoxGeometry(3.4, 0.16, 3.4);

  disposables.push(
    frameMat,
    deckFloorMat,
    tubeGlassMat,
    cyanStripMat,
    magentaStripMat,
    bonsaiTrunkMat,
    bonsaiCanopyMatA,
    bonsaiCanopyMatB,
    tickerMat,
    elevatorMat,
    platformGeo,
    parapetGeo,
    parapetRailGeo,
    supportStrutGeo,
    cantTubeGeo,
    tubeRibGeo,
    bonsaiPlanterGeo,
    bonsaiTrunkGeo,
    bonsaiBranchGeo,
    bonsaiCrownGeo,
    benchBaseGeo,
    holoTotemGeo,
    holoScreenGeo,
    tickerCollarGeo,
    shaftGeo,
    cabGeo,
    gazeboPostGeo,
    gazeboRoofGeo,
  );

  const bayCount = 10;
  const span = 210;

  for (let i = 0; i < bayCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = 8 - i * (span / bayCount);
    const group = new THREE.Group();

    const deckY = 8.4 + (i % 3) * 2.2;
    const deckX = side * 12.2;

    // 1. Cantilevered Sky-Park Plaza Deck & Angled Struts
    const deck = new THREE.Mesh(platformGeo, deckFloorMat);
    deck.position.set(deckX, deckY, 0);
    group.add(deck);

    const outerParapet = new THREE.Mesh(parapetGeo, frameMat);
    outerParapet.position.set(deckX - side * 3.25, deckY + 0.72, 0);
    const outerRail = new THREE.Mesh(
      parapetRailGeo,
      i % 2 === 0 ? cyanStripMat : magentaStripMat,
    );
    outerRail.position.set(deckX - side * 3.25, deckY + 1.28, 0);
    group.add(outerParapet, outerRail);

    [-4.6, 4.6].forEach((sz) => {
      const strut = new THREE.Mesh(supportStrutGeo, frameMat);
      strut.position.set(deckX + side * 1.4, deckY - 6.8, sz);
      strut.rotation.z = side * 0.28;
      group.add(strut);
    });

    // 2. Elevated Glass Skywalk Tube Running Parallel to Deck
    const tube = new THREE.Mesh(cantTubeGeo, tubeGlassMat);
    tube.position.set(deckX + side * 2.4, deckY + 4.4, 0);
    group.add(tube);

    for (let r = -5; r <= 5; r += 2.5) {
      const rib = new THREE.Mesh(tubeRibGeo, frameMat);
      rib.position.set(deckX + side * 2.4, deckY + 4.4, r);
      group.add(rib);
    }

    // 3. Illuminated Cyber-Bonsai Tree Planter on Plaza
    const planter = new THREE.Mesh(bonsaiPlanterGeo, frameMat);
    planter.position.set(deckX - side * 0.8, deckY + 0.56, -2.6);
    const planterGlow = new THREE.Mesh(
      bonsaiPlanterGeo,
      i % 2 === 0 ? cyanStripMat : magentaStripMat,
    );
    planterGlow.scale.set(1.04, 0.14, 1.04);
    planterGlow.position.set(deckX - side * 0.8, deckY + 0.86, -2.6);

    const trunk = new THREE.Mesh(bonsaiTrunkGeo, bonsaiTrunkMat);
    trunk.position.set(deckX - side * 0.8, deckY + 1.85, -2.6);
    trunk.rotation.z = -side * 0.18;

    const brA = new THREE.Mesh(bonsaiBranchGeo, bonsaiTrunkMat);
    brA.position.set(deckX - side * 1.15, deckY + 2.55, -2.35);
    brA.rotation.set(0.3, 0, side * 0.55);

    const crown = new THREE.Mesh(
      bonsaiCrownGeo,
      i % 2 === 0 ? bonsaiCanopyMatA : bonsaiCanopyMatB,
    );
    crown.scale.set(1.25, 0.72, 1.15);
    crown.position.set(deckX - side * 0.65, deckY + 3.15, -2.6);

    const subCrown = new THREE.Mesh(
      bonsaiCrownGeo,
      i % 2 === 0 ? bonsaiCanopyMatB : bonsaiCanopyMatA,
    );
    subCrown.scale.set(0.75, 0.48, 0.72);
    subCrown.position.set(deckX - side * 1.45, deckY + 2.85, -2.15);

    group.add(planter, planterGlow, trunk, brA, crown, subCrown);

    // 4. Lounge Gazebo Canopy & Holo-Kiosk Totems
    const gazeboZ = 2.8;
    [
      [-1.4, -1.4],
      [1.4, -1.4],
      [-1.4, 1.4],
      [1.4, 1.4],
    ].forEach(([gx, gz]) => {
      const post = new THREE.Mesh(gazeboPostGeo, frameMat);
      post.position.set(deckX - side * 0.6 + gx, deckY + 1.64, gazeboZ + gz);
      group.add(post);
    });
    const roof = new THREE.Mesh(gazeboRoofGeo, frameMat);
    roof.position.set(deckX - side * 0.6, deckY + 3.08, gazeboZ);
    const roofRim = new THREE.Mesh(gazeboRoofGeo, cyanStripMat);
    roofRim.scale.set(1.03, 0.35, 1.03);
    roofRim.position.set(deckX - side * 0.6, deckY + 2.98, gazeboZ);

    const bench = new THREE.Mesh(benchBaseGeo, frameMat);
    bench.position.set(deckX - side * 0.6, deckY + 0.45, gazeboZ);

    const kiosk = new THREE.Mesh(holoTotemGeo, frameMat);
    kiosk.position.set(deckX - side * 2.1, deckY + 1.54, 0.2);
    const kScreen = new THREE.Mesh(holoScreenGeo, tickerMat);
    kScreen.position.set(deckX - side * 2.36, deckY + 1.6, 0.2);
    kScreen.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

    group.add(roof, roofRim, bench, kiosk, kScreen);

    // 5. Rotating Cylindrical Corner Stock-Ticker Ring
    const tickerRing = new THREE.Mesh(tickerCollarGeo, tickerMat);
    tickerRing.position.set(deckX + side * 3.4, deckY + 8.5, -1.5);
    group.add(tickerRing);

    // 6. Vertical Glass Sky-Elevator Shaft + Animated Pod
    const shaft = new THREE.Mesh(shaftGeo, frameMat);
    shaft.position.set(deckX + side * 2.5, 10.5, 4.6);
    const cab = new THREE.Mesh(cabGeo, elevatorMat);
    cab.position.set(deckX + side * 1.85, 8.0, 4.6);
    group.add(shaft, cab);

    group.position.z = z;
    parent.add(group);
    bays.push({
      group,
      z,
      side,
      holoBonsaiCrown: crown,
      tickerRing,
      elevatorCab: cab,
      phase: i * 1.15,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      textures.conduitStripMap.offset.x -= dt * 0.55;

      for (const b of bays) {
        b.z += stepZ;
        if (b.z > 22) {
          b.z -= span;
        }
        b.group.position.z = b.z;
        b.tickerRing.rotation.y += dt * 0.9 * b.side;
        b.holoBonsaiCrown.rotation.y = Math.sin(elapsed * 1.1 + b.phase) * 0.14;
        b.elevatorCab.position.y = 11.5 + Math.sin(elapsed * 0.85 + b.phase) * 9.5;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
