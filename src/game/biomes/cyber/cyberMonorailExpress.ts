import * as THREE from 'three';
import type {CyberBiomeTextures} from './cyberTextures';

export interface CyberMonorailBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface MonorailTrain {
  group: THREE.Group;
  z: number;
  speed: number;
  side: number;
}

/**
 * Builds elevated flanking maglev monorail viaducts with Y-shaped concrete/titanium pylons,
 * electrified third-rail beams, illuminated transit station canopies, signal gantries,
 * and articulated multi-car passenger monorail trains gliding past on both flanks.
 */
export function buildCyberMonorailExpress(
  parent: THREE.Group,
  textures: CyberBiomeTextures,
): CyberMonorailBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const pylonSlots: Array<{group: THREE.Group; z: number}> = [];
  const trains: MonorailTrain[] = [];
  const signalBulbs: THREE.Mesh[] = [];

  const steelMat = new THREE.MeshStandardMaterial({
    map: textures.metalCladdingMap,
    roughnessMap: textures.metalRoughnessMap,
    roughness: 0.45,
    metalness: 0.78,
  });

  const trainBodyMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.65,
  });

  const trainGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.85,
    roughness: 0.12,
    metalness: 0.85,
  });

  const cyanRailMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });

  const amberSignalMat = new THREE.MeshBasicMaterial({color: 0xfbbf24});
  const emeraldSignalMat = new THREE.MeshBasicMaterial({color: 0x34d399});
  const canopyGlassMat = new THREE.MeshStandardMaterial({
    map: textures.skybridgeTubeMap,
    emissive: 0x0ea5e9,
    emissiveMap: textures.skybridgeTubeMap,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.55,
    transparent: true,
    opacity: 0.84,
  });

  // Shared Geometries for Viaducts, Stations & Multi-Car Trains
  const railDeckGeo = new THREE.BoxGeometry(2.1, 0.75, 26);
  const sideFenceGeo = new THREE.BoxGeometry(0.14, 0.55, 26);
  const powerStripGeo = new THREE.BoxGeometry(0.16, 0.14, 26);
  const pylonStemGeo = new THREE.BoxGeometry(1.1, 18.5, 1.3);
  const pylonBaseGeo = new THREE.BoxGeometry(2.2, 1.8, 2.4);
  const pylonBranchGeo = new THREE.BoxGeometry(0.75, 3.8, 1.0);
  const crossTieGeo = new THREE.BoxGeometry(2.3, 0.18, 0.35);

  const stationDeckGeo = new THREE.BoxGeometry(4.2, 0.45, 16);
  const stationRoofGeo = new THREE.BoxGeometry(4.8, 0.28, 16.5);
  const stationPillarGeo = new THREE.CylinderGeometry(0.14, 0.16, 3.4, 8);
  const infoTotemGeo = new THREE.BoxGeometry(0.32, 2.4, 1.1);

  const signalMastGeo = new THREE.CylinderGeometry(0.1, 0.14, 3.6, 6);
  const signalBoxGeo = new THREE.BoxGeometry(0.36, 0.95, 0.36);
  const signalBulbGeo = new THREE.SphereGeometry(0.13, 8, 6);

  const trainNoseGeo = new THREE.ConeGeometry(0.95, 2.6, 8);
  trainNoseGeo.rotateX(Math.PI / 2);
  const trainCarGeo = new THREE.BoxGeometry(1.75, 1.85, 8.8);
  const trainWindowBandGeo = new THREE.BoxGeometry(1.82, 0.68, 7.8);
  const trainTrimGeo = new THREE.BoxGeometry(1.84, 0.18, 8.6);
  const trainCouplerGeo = new THREE.CylinderGeometry(0.36, 0.36, 1.2, 8);
  trainCouplerGeo.rotateX(Math.PI / 2);

  disposables.push(
    steelMat,
    trainBodyMat,
    trainGlassMat,
    cyanRailMat,
    amberSignalMat,
    emeraldSignalMat,
    canopyGlassMat,
    railDeckGeo,
    sideFenceGeo,
    powerStripGeo,
    pylonStemGeo,
    pylonBaseGeo,
    pylonBranchGeo,
    crossTieGeo,
    stationDeckGeo,
    stationRoofGeo,
    stationPillarGeo,
    infoTotemGeo,
    signalMastGeo,
    signalBoxGeo,
    signalBulbGeo,
    trainNoseGeo,
    trainCarGeo,
    trainWindowBandGeo,
    trainTrimGeo,
    trainCouplerGeo,
  );

  // Build scrolling monorail track segments on left & right shoulders
  for (let i = 0; i < 8; i++) {
    const slot = new THREE.Group();
    const z = 12 - i * 26;

    [-1, 1].forEach((side, sIdx) => {
      const mx = side * 10.6;
      const my = side < 0 ? 11.4 : 13.8;

      const beam = new THREE.Mesh(railDeckGeo, steelMat);
      beam.position.set(mx, my, 0);
      slot.add(beam);

      const power = new THREE.Mesh(powerStripGeo, cyanRailMat);
      power.position.set(mx - side * 0.95, my + 0.45, 0);
      slot.add(power);

      [-0.98, 0.98].forEach((ox) => {
        const fence = new THREE.Mesh(sideFenceGeo, steelMat);
        fence.position.set(mx + ox, my + 0.65, 0);
        slot.add(fence);
      });

      for (let tz = -11; tz <= 11; tz += 3.6) {
        const tie = new THREE.Mesh(crossTieGeo, steelMat);
        tie.position.set(mx, my + 0.44, tz);
        slot.add(tie);
      }

      // Y-Shaped Support Pylon descending to city foundations
      const stem = new THREE.Mesh(pylonStemGeo, steelMat);
      stem.position.set(mx, my - 9.8, 0);
      const base = new THREE.Mesh(pylonBaseGeo, steelMat);
      base.position.set(mx, my - 18.2, 0);
      slot.add(stem, base);

      [-0.65, 0.65].forEach((bx) => {
        const branch = new THREE.Mesh(pylonBranchGeo, steelMat);
        branch.position.set(mx + bx, my - 1.6, 0);
        branch.rotation.z = -Math.sign(bx) * 0.28;
        slot.add(branch);
      });

      // Elevated Sky-Station Platform every 4th slot
      if ((i + sIdx) % 4 === 1) {
        const sx = mx + side * 2.8;
        const pDeck = new THREE.Mesh(stationDeckGeo, steelMat);
        pDeck.position.set(sx, my + 0.35, 0);
        const pRoof = new THREE.Mesh(stationRoofGeo, canopyGlassMat);
        pRoof.position.set(sx, my + 3.9, 0);
        slot.add(pDeck, pRoof);

        [-6, 0, 6].forEach((pz) => {
          const col = new THREE.Mesh(stationPillarGeo, steelMat);
          col.position.set(sx + side * 1.6, my + 2.1, pz);
          slot.add(col);
        });

        const totem = new THREE.Mesh(infoTotemGeo, cyanRailMat);
        totem.position.set(sx - side * 1.1, my + 1.5, -3);
        slot.add(totem);
      }

      // Trackside Block Signal Mast
      const mast = new THREE.Mesh(signalMastGeo, steelMat);
      mast.position.set(mx - side * 1.35, my + 2.1, 8);
      const sBox = new THREE.Mesh(signalBoxGeo, steelMat);
      sBox.position.set(mx - side * 1.35, my + 3.6, 8);
      const sBulb = new THREE.Mesh(
        signalBulbGeo,
        (i + sIdx) % 2 === 0 ? emeraldSignalMat : amberSignalMat,
      );
      sBulb.position.set(mx - side * 1.35, my + 3.72, 8.22);
      slot.add(mast, sBox, sBulb);
      signalBulbs.push(sBulb);
    });

    slot.position.z = z;
    parent.add(slot);
    pylonSlots.push({group: slot, z});
  }

  // Build 4 Articulated 3-Car Maglev Monorail Trains gliding along both tracks
  const buildTrainUnit = (side: number, idx: number) => {
    const trainGroup = new THREE.Group();
    const my = side < 0 ? 12.75 : 15.15;
    const mx = side * 10.6;
    const dir = side < 0 ? 1 : -1;

    for (let c = -1; c <= 1; c++) {
      const cz = c * 9.8;
      const body = new THREE.Mesh(trainCarGeo, trainBodyMat);
      body.position.z = cz;
      const windows = new THREE.Mesh(trainWindowBandGeo, trainGlassMat);
      windows.position.set(0, 0.22, cz);
      const trim = new THREE.Mesh(trainTrimGeo, cyanRailMat);
      trim.position.set(0, -0.58, cz);
      trainGroup.add(body, windows, trim);

      if (c < 1) {
        const coupler = new THREE.Mesh(trainCouplerGeo, steelMat);
        coupler.position.set(0, -0.2, cz + 4.9);
        trainGroup.add(coupler);
      }
    }

    const frontNose = new THREE.Mesh(trainNoseGeo, trainBodyMat);
    frontNose.position.set(0, -0.1, dir * 15.4);
    if (dir < 0) frontNose.rotation.y = Math.PI;
    const tailNose = new THREE.Mesh(trainNoseGeo, trainBodyMat);
    tailNose.position.set(0, -0.1, -dir * 15.4);
    if (dir > 0) tailNose.rotation.y = Math.PI;

    const headLamp = new THREE.Mesh(signalBulbGeo, amberSignalMat);
    headLamp.scale.setScalar(1.8);
    headLamp.position.set(0, -0.2, dir * 16.4);
    trainGroup.add(frontNose, tailNose, headLamp);

    const startZ = -idx * 55;
    trainGroup.position.set(mx, my, startZ);
    parent.add(trainGroup);
    trains.push({
      group: trainGroup,
      z: startZ,
      speed: dir * (28 + idx * 4),
      side,
    });
  };

  buildTrainUnit(-1, 0);
  buildTrainUnit(-1, 2);
  buildTrainUnit(1, 1);
  buildTrainUnit(1, 3);

  return {
    update: (dt, elapsed, forwardSpeed) => {
      const stepZ = forwardSpeed * dt;
      const span = 8 * 26;

      for (const p of pylonSlots) {
        p.z += stepZ;
        if (p.z > 24) p.z -= span;
        p.group.position.z = p.z;
      }

      for (const tr of trains) {
        tr.z += (tr.speed + forwardSpeed * 0.4) * dt;
        if (tr.z > 36) tr.z -= 230;
        if (tr.z < -194) tr.z += 230;
        tr.group.position.z = tr.z;
      }

      const blink = Math.sin(elapsed * 3.8) > 0 ? 1.15 : 0.6;
      for (let i = 0; i < signalBulbs.length; i++) {
        signalBulbs[i].scale.setScalar(blink);
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
