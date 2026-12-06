import * as THREE from 'three';
import type {NightCityTextures} from './nightCityTextures';

export interface NightCityCanalBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface SampanBoat {
  group: THREE.Group;
  baseX: number;
  z: number;
  speed: number;
  phase: number;
}

interface BridgeSlot {
  group: THREE.Group;
  z: number;
}

/**
 * Adds a moonlit urban canal flanking the Night City market promenade with carved stone
 * quay embankments, cast-iron balustrade railings, arched timber footbridges adorned
 * with glowing lanterns, moored wooden mooring pilings, and gliding sampan lantern boats.
 */
export function buildNightCityCanalAndBridges(
  parent: THREE.Group,
  textures: NightCityTextures,
): NightCityCanalBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const boats: SampanBoat[] = [];
  const bridges: BridgeSlot[] = [];

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x071426,
    emissive: 0x0c2442,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.82,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    normalMap: textures.brickNormalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    color: 0x334155,
    roughness: 0.88,
    metalness: 0.08,
  });

  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x5c3419,
    roughness: 0.84,
    metalness: 0.05,
  });

  const ironRailMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.5,
    metalness: 0.78,
  });

  const lanternGlowMat = new THREE.MeshStandardMaterial({
    map: textures.lanternMap,
    emissive: 0xf97316,
    emissiveMap: textures.lanternMap,
    emissiveIntensity: 1.75,
    roughness: 0.4,
  });

  const boatLightMat = new THREE.MeshBasicMaterial({color: 0xfef08a});

  // 1. Continuous Moonlit Canal Surface & Quay Walls flanking x = ±16.8
  const waterGeo = new THREE.PlaneGeometry(8.5, 224);
  waterGeo.rotateX(-Math.PI / 2);
  const quayWallGeo = new THREE.BoxGeometry(1.4, 2.2, 224);
  const quayRailGeo = new THREE.BoxGeometry(0.14, 0.85, 224);

  // 2. Bridge & Mooring Geometries
  const bridgeDeckGeo = new THREE.BoxGeometry(9.2, 0.38, 3.6);
  const bridgeArchGeo = new THREE.TorusGeometry(4.4, 0.26, 8, 16, Math.PI);
  const bridgePostGeo = new THREE.BoxGeometry(0.24, 1.35, 0.24);
  const bridgeLanternGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.44, 8);
  const mooringPilingGeo = new THREE.CylinderGeometry(0.18, 0.2, 1.75, 8);

  // 3. Sampan Boat Geometries
  const hullPoints = [
    new THREE.Vector2(0.01, -2.0),
    new THREE.Vector2(0.55, -1.2),
    new THREE.Vector2(0.75, 0),
    new THREE.Vector2(0.55, 1.2),
    new THREE.Vector2(0.01, 2.0),
  ];
  const boatHullGeo = new THREE.LatheGeometry(hullPoints, 8);
  boatHullGeo.scale(1.0, 1.0, 0.45);
  boatHullGeo.rotateX(Math.PI / 2);

  const canopyGeo = new THREE.CylinderGeometry(0.72, 0.72, 1.75, 10, 1, true, 0, Math.PI);
  canopyGeo.rotateZ(Math.PI / 2);
  canopyGeo.rotateY(Math.PI / 2);
  const poleGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6);
  const boatLanternGeo = new THREE.SphereGeometry(0.22, 8, 6);

  disposables.push(
    waterMat,
    stoneMat,
    timberMat,
    ironRailMat,
    lanternGlowMat,
    boatLightMat,
    waterGeo,
    quayWallGeo,
    quayRailGeo,
    bridgeDeckGeo,
    bridgeArchGeo,
    bridgePostGeo,
    bridgeLanternGeo,
    mooringPilingGeo,
    boatHullGeo,
    canopyGeo,
    poleGeo,
    boatLanternGeo,
  );

  [-1, 1].forEach((side) => {
    const canalX = side * 16.5;
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.set(canalX, -0.82, -88);
    parent.add(water);

    const innerQuay = new THREE.Mesh(quayWallGeo, stoneMat);
    innerQuay.position.set(canalX - side * 4.5, -0.95, -88);
    const outerQuay = new THREE.Mesh(quayWallGeo, stoneMat);
    outerQuay.position.set(canalX + side * 4.5, -0.95, -88);
    const innerRail = new THREE.Mesh(quayRailGeo, ironRailMat);
    innerRail.position.set(canalX - side * 4.1, 0.55, -88);
    parent.add(innerQuay, outerQuay, innerRail);
  });

  // Scrollable Footbridges + Mooring Pilings
  const bridgeCount = 6;
  const bridgeSpan = 210;
  for (let i = 0; i < bridgeCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -10 - i * (bridgeSpan / bridgeCount);
    const group = new THREE.Group();
    const cx = side * 16.5;

    const deck = new THREE.Mesh(bridgeDeckGeo, timberMat);
    deck.position.set(cx, 1.15, 0);
    const archF = new THREE.Mesh(bridgeArchGeo, timberMat);
    archF.position.set(cx, -0.35, 1.55);
    const archB = new THREE.Mesh(bridgeArchGeo, timberMat);
    archB.position.set(cx, -0.35, -1.55);
    group.add(deck, archF, archB);

    [-3.8, 0, 3.8].forEach((bx) => {
      [-1.5, 1.5].forEach((bz) => {
        const post = new THREE.Mesh(bridgePostGeo, timberMat);
        post.position.set(cx + bx, 1.75, bz);
        group.add(post);

        if (bx === 0) {
          const lantern = new THREE.Mesh(bridgeLanternGeo, lanternGlowMat);
          lantern.position.set(cx + bx, 2.55, bz);
          group.add(lantern);
        }
      });
    });

    // Mooring timber pilings sticking out of the canal water
    [-6.5, 7.2].forEach((pz) => {
      const piling = new THREE.Mesh(mooringPilingGeo, timberMat);
      piling.position.set(cx - side * 2.8, -0.15, pz);
      const capGlow = new THREE.Mesh(boatLanternGeo, lanternGlowMat);
      capGlow.scale.setScalar(0.65);
      capGlow.position.set(cx - side * 2.8, 0.85, pz);
      group.add(piling, capGlow);
    });

    group.position.z = z;
    parent.add(group);
    bridges.push({group, z});
  }

  // Drifting Wooden Lantern Sampan Boats
  const boatCount = 8;
  for (let i = 0; i < boatCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const bx = side * (16.5 + (i % 2 === 0 ? -1.1 : 1.1));
    const bz = -14 - i * 24;
    const boat = new THREE.Group();

    const hull = new THREE.Mesh(boatHullGeo, timberMat);
    hull.rotation.x = Math.PI;
    const canopy = new THREE.Mesh(canopyGeo, lanternGlowMat);
    canopy.position.set(0, 0.35, 0);
    const pole = new THREE.Mesh(poleGeo, timberMat);
    pole.position.set(0, 0.85, 1.45);
    const bowLight = new THREE.Mesh(boatLanternGeo, boatLightMat);
    bowLight.position.set(0, 1.48, 1.45);
    const sternPole = new THREE.Mesh(poleGeo, timberMat);
    sternPole.position.set(0, 0.72, -1.4);

    boat.add(hull, canopy, pole, bowLight, sternPole);
    boat.position.set(bx, -0.68, bz);
    parent.add(boat);

    boats.push({
      group: boat,
      baseX: bx,
      z: bz,
      speed: i % 2 === 0 ? 4.2 : -3.4,
      phase: i * 1.4,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const br of bridges) {
        br.z += stepZ;
        if (br.z > 22) br.z -= bridgeSpan;
        br.group.position.z = br.z;
      }

      for (const bt of boats) {
        bt.z += (forwardSpeed * 0.72 + bt.speed) * dt;
        if (bt.z > 22) bt.z -= 216;
        if (bt.z < -196) bt.z += 216;
        bt.group.position.set(
          bt.baseX + Math.sin(elapsed * 0.9 + bt.phase) * 0.16,
          -0.68 + Math.sin(elapsed * 2.2 + bt.phase) * 0.08,
          bt.z,
        );
        bt.group.rotation.z = Math.sin(elapsed * 1.9 + bt.phase) * 0.055;
        bt.group.rotation.x = Math.cos(elapsed * 1.5 + bt.phase) * 0.035;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
