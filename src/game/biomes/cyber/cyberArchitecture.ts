import * as THREE from 'three';
import type {CyberBiomeTextures} from './cyberTextures';

export interface CyberArchitectureBundle {
  slotGroups: Array<{group: THREE.Group; z: number}>;
  animatedRings: THREE.Mesh[];
  animatedRadars: THREE.Mesh[];
  animatedBeacons: THREE.Mesh[];
  skybridgePods: Array<{mesh: THREE.Mesh; baseZ: number; dir: number; phase: number}>;
  dispose: () => void;
}

/**
 * Builds rich 6-12 part composite skyscrapers, cantilevered holographic billboards,
 * suspended glass skybridges with moving pods, rooftop helipads, spinning reactor rings,
 * and rotating comms radar dishes flanking the cyber viaduct.
 */
export function buildCyberArchitecture(
  parent: THREE.Group,
  textures: CyberBiomeTextures,
  isSoftwareGl: boolean,
): CyberArchitectureBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slotGroups: Array<{group: THREE.Group; z: number}> = [];
  const animatedRings: THREE.Mesh[] = [];
  const animatedRadars: THREE.Mesh[] = [];
  const animatedBeacons: THREE.Mesh[] = [];
  const skybridgePods: Array<{
    mesh: THREE.Mesh;
    baseZ: number;
    dir: number;
    phase: number;
  }> = [];

  const facadeMats = textures.facadeMaps.map((map, idx) => {
    const m = new THREE.MeshStandardMaterial({
      map,
      emissive: 0xffffff,
      emissiveMap: textures.facadeEmissiveMaps[idx],
      emissiveIntensity: 0.95,
      normalMap: textures.facadeNormalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.36,
      metalness: 0.55,
    });
    disposables.push(m);
    return m;
  });

  const claddingMat = new THREE.MeshStandardMaterial({
    map: textures.metalCladdingMap,
    roughnessMap: textures.metalRoughnessMap,
    roughness: 0.52,
    metalness: 0.78,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0b101b,
    roughness: 0.65,
    metalness: 0.65,
  });

  const cyanNeonMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 2.1,
    roughness: 0.15,
  });

  const amberNeonMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });

  const magentaNeonMat = new THREE.MeshStandardMaterial({
    color: 0xf0abfc,
    emissive: 0xd946ef,
    emissiveIntensity: 1.9,
    roughness: 0.15,
  });

  const beaconRedMat = new THREE.MeshBasicMaterial({color: 0xf43f5e});

  const helipadMat = new THREE.MeshStandardMaterial({
    map: textures.helipadMap,
    roughness: 0.7,
    metalness: 0.2,
  });

  const skybridgeMat = new THREE.MeshStandardMaterial({
    map: textures.skybridgeTubeMap,
    emissive: 0x38bdf8,
    emissiveMap: textures.skybridgeTubeMap,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.6,
    transparent: true,
    opacity: isSoftwareGl ? 0.92 : 0.88,
  });

  const billboardMats = textures.holoBillboardMaps.map((m) => {
    const mat = new THREE.MeshBasicMaterial({map: m});
    disposables.push(mat);
    return mat;
  });

  // Shared mechanical geometries
  const hvacGeo = new THREE.BoxGeometry(2.4, 1.8, 2.4);
  const louverGeo = new THREE.BoxGeometry(0.18, 1.4, 2.0);
  const beaconGeo = new THREE.SphereGeometry(0.28, 10, 8);
  const spireGeo = new THREE.CylinderGeometry(0.08, 0.34, 8.5, 8);
  const finGeo = new THREE.BoxGeometry(0.22, 1.0, 0.45);
  const ringGeo = new THREE.TorusGeometry(4.4, 0.28, 10, 32);
  ringGeo.rotateX(Math.PI / 2);
  const radarDishGeo = new THREE.ConeGeometry(1.15, 0.65, 14, 1, true);
  radarDishGeo.rotateX(-Math.PI / 3);
  const radarMastGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.8, 8);
  const helipadDeckGeo = new THREE.CylinderGeometry(3.2, 3.4, 0.35, 16);
  const helipadFaceGeo = new THREE.CircleGeometry(2.9, 20);
  helipadFaceGeo.rotateX(-Math.PI / 2);

  const bridgeBodyGeo = new THREE.BoxGeometry(36, 2.4, 2.8);
  const bridgeRibGeo = new THREE.BoxGeometry(0.45, 2.7, 3.1);
  const bridgePodGeo = new THREE.BoxGeometry(3.2, 1.1, 1.2);
  const strutBarGeo = new THREE.BoxGeometry(4.2, 0.32, 0.32);
  const billboardFrameGeo = new THREE.BoxGeometry(10.6, 5.2, 0.42);
  const billboardFaceGeo = new THREE.PlaneGeometry(9.8, 4.5);

  disposables.push(
    claddingMat,
    darkTrimMat,
    cyanNeonMat,
    amberNeonMat,
    magentaNeonMat,
    beaconRedMat,
    helipadMat,
    skybridgeMat,
    hvacGeo,
    louverGeo,
    beaconGeo,
    spireGeo,
    finGeo,
    ringGeo,
    radarDishGeo,
    radarMastGeo,
    helipadDeckGeo,
    helipadFaceGeo,
    bridgeBodyGeo,
    bridgeRibGeo,
    bridgePodGeo,
    strutBarGeo,
    billboardFrameGeo,
    billboardFaceGeo,
  );

  const buildCompositeTower = (
    slotIdx: number,
    side: number,
    layerIdx: number,
  ): THREE.Group => {
    const towerGroup = new THREE.Group();

    const w = 7.2 + ((slotIdx * 3 + layerIdx * 2) % 4);
    const d = 8.8 + ((slotIdx + layerIdx) % 3) * 1.8;
    const shaftH = 26 + ((slotIdx * 11 + layerIdx * 17 + (side > 0 ? 5 : 0)) % 34);
    const podiumH = 7.5;
    const crownH = 5.5 + ((slotIdx + layerIdx) % 4) * 1.8;

    const facadeMat =
      facadeMats[(slotIdx + layerIdx * 2 + (side > 0 ? 1 : 0)) % facadeMats.length];
    const accentMat =
      (slotIdx + layerIdx) % 3 === 0
        ? cyanNeonMat
        : (slotIdx + layerIdx) % 3 === 1
          ? amberNeonMat
          : magentaNeonMat;

    // 1. Grounded Heavy Armoured Podium Base
    const podiumGeo = new THREE.BoxGeometry(w + 1.4, podiumH, d + 1.4);
    disposables.push(podiumGeo);
    const podium = new THREE.Mesh(podiumGeo, claddingMat);
    podium.position.y = podiumH * 0.5;
    towerGroup.add(podium);

    // 2. Podium Belt Neon Collar
    const collarGeo = new THREE.BoxGeometry(w + 1.65, 0.45, d + 1.65);
    disposables.push(collarGeo);
    const collar = new THREE.Mesh(collarGeo, accentMat);
    collar.position.y = podiumH + 0.2;
    towerGroup.add(collar);

    // 3. Primary Glazed Tower Shaft
    const shaftGeo = new THREE.BoxGeometry(w, shaftH, d);
    disposables.push(shaftGeo);
    const shaft = new THREE.Mesh(shaftGeo, facadeMat);
    shaft.position.y = podiumH + shaftH * 0.5;
    towerGroup.add(shaft);

    // 4. Corner Structural Exoskeleton Buttresses (4 pillars)
    const buttressGeo = new THREE.BoxGeometry(0.62, shaftH + 1.2, 0.62);
    disposables.push(buttressGeo);
    const bx = w * 0.5;
    const bz = d * 0.5;
    [
      [-bx, -bz],
      [bx, -bz],
      [-bx, bz],
      [bx, bz],
    ].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(buttressGeo, darkTrimMat);
      col.position.set(cx, podiumH + shaftH * 0.5, cz);
      towerGroup.add(col);
    });

    // 5. Glowing Track-Facing Vertical Spine Fins
    const spineFin = new THREE.Mesh(finGeo, accentMat);
    spineFin.scale.set(1, shaftH * 0.88, 1);
    spineFin.position.set(-side * (w * 0.5 + 0.18), podiumH + shaftH * 0.5, 0);
    towerGroup.add(spineFin);

    // 6. Mid-Shaft Cantilevered Sky-Terrace / Mechanical Plant Band
    if (shaftH > 32) {
      const bandGeo = new THREE.BoxGeometry(w + 1.1, 2.2, d + 1.1);
      disposables.push(bandGeo);
      const midBand = new THREE.Mesh(bandGeo, claddingMat);
      midBand.position.y = podiumH + shaftH * 0.55;
      towerGroup.add(midBand);

      const stripGeo = new THREE.BoxGeometry(w + 1.25, 0.25, d + 1.25);
      disposables.push(stripGeo);
      const midGlow = new THREE.Mesh(stripGeo, accentMat);
      midGlow.position.y = podiumH + shaftH * 0.55;
      towerGroup.add(midGlow);
    }

    // 7. Stepped Penthouse Crown
    const crownGeo = new THREE.BoxGeometry(w * 0.66, crownH, d * 0.66);
    disposables.push(crownGeo);
    const crown = new THREE.Mesh(crownGeo, claddingMat);
    const roofY = podiumH + shaftH;
    crown.position.y = roofY + crownH * 0.5;
    towerGroup.add(crown);

    const crownRoofY = roofY + crownH;

    // 8. Crown Roof Neon Perimeter Frame
    const crownRimGeo = new THREE.BoxGeometry(w * 0.7, 0.3, d * 0.7);
    disposables.push(crownRimGeo);
    const crownRim = new THREE.Mesh(crownRimGeo, accentMat);
    crownRim.position.y = crownRoofY;
    towerGroup.add(crownRim);

    // 9. Rooftop Details: HVAC Louvers, Helipad, Reactor Ring, Radar, or Twin Spire
    const roofStyle = (slotIdx + layerIdx + (side > 0 ? 1 : 0)) % 4;
    if (roofStyle === 0) {
      // Twin Spire + Blinking Aviation Beacon + Rotating Reactor Ring
      const spire = new THREE.Mesh(spireGeo, darkTrimMat);
      spire.position.set(0, crownRoofY + 4.25, 0);
      towerGroup.add(spire);

      const beacon = new THREE.Mesh(beaconGeo, beaconRedMat);
      beacon.position.set(0, crownRoofY + 8.6, 0);
      towerGroup.add(beacon);
      animatedBeacons.push(beacon);

      const ring = new THREE.Mesh(ringGeo, accentMat);
      ring.position.set(0, crownRoofY + 3.2, 0);
      ring.scale.setScalar(0.55);
      towerGroup.add(ring);
      animatedRings.push(ring);
    } else if (roofStyle === 1) {
      // Rooftop Helipad + Flanking HVAC Cooling Units
      const pad = new THREE.Mesh(helipadDeckGeo, darkTrimMat);
      pad.position.set(0, crownRoofY + 0.18, 0);
      const padFace = new THREE.Mesh(helipadFaceGeo, helipadMat);
      padFace.position.set(0, crownRoofY + 0.37, 0);
      towerGroup.add(pad, padFace);

      const hvac = new THREE.Mesh(hvacGeo, claddingMat);
      hvac.position.set(w * 0.22, roofY + 0.9, d * 0.25);
      towerGroup.add(hvac);
    } else if (roofStyle === 2) {
      // Rotating Satellite Radar Dish + Comms Rack
      const mast = new THREE.Mesh(radarMastGeo, darkTrimMat);
      mast.position.set(0, crownRoofY + 0.9, 0);
      const dish = new THREE.Mesh(radarDishGeo, claddingMat);
      dish.position.set(0, crownRoofY + 1.85, 0);
      towerGroup.add(mast, dish);
      animatedRadars.push(dish);
    } else {
      // Twin Asymmetric Antenna Masts + Cooling Louver Bank
      [-1.1, 1.1].forEach((ox, idx) => {
        const ant = new THREE.Mesh(spireGeo, idx === 0 ? accentMat : darkTrimMat);
        ant.scale.set(0.65, 0.72, 0.65);
        ant.position.set(ox, crownRoofY + 2.9, 0);
        towerGroup.add(ant);
      });
      for (let l = -1; l <= 1; l++) {
        const luv = new THREE.Mesh(louverGeo, darkTrimMat);
        luv.position.set(l * 0.7, roofY + 0.7, d * 0.38);
        towerGroup.add(luv);
      }
    }

    // 10. Cantilevered Holographic Billboard on inner track-side towers
    if (layerIdx === 0 && (slotIdx + (side > 0 ? 1 : 0)) % 2 === 0) {
      const boardGroup = new THREE.Group();
      const frame = new THREE.Mesh(billboardFrameGeo, darkTrimMat);
      const screen = new THREE.Mesh(
        billboardFaceGeo,
        billboardMats[(slotIdx + (side > 0 ? 2 : 0)) % billboardMats.length],
      );
      screen.position.z = 0.24;
      const strut = new THREE.Mesh(strutBarGeo, darkTrimMat);
      strut.position.set(side * 2.2, 0, -1.2);
      frame.add(screen);
      boardGroup.add(frame, strut);
      boardGroup.position.set(-side * (w * 0.5 + 2.4), podiumH + 9.5, 1.2);
      boardGroup.rotation.y = side < 0 ? 0.38 : -0.38;
      towerGroup.add(boardGroup);
    }

    return towerGroup;
  };

  for (let i = 0; i < 8; i++) {
    const slot = new THREE.Group();
    const z = 12 - i * 26;

    [-1, 1].forEach((side) => {
      // Two detailed depth layers per side (16 multi-part skyscrapers per loop)
      const frontTower = buildCompositeTower(i, side, 0);
      frontTower.position.set(side * (14.4 + (i % 3) * 1.1), -16, -3.5);
      slot.add(frontTower);

      const backTower = buildCompositeTower(i, side, 1);
      backTower.position.set(side * (26.5 + ((i + 1) % 3) * 2.2), -20, 7.5);
      slot.add(backTower);
    });

    // Overhead Enclosed Glass Skybridge with Transit Pods every 3rd slot
    if (i % 3 === 1) {
      const bridgeY = 16.5 + (i % 2) * 3.5;
      const body = new THREE.Mesh(bridgeBodyGeo, skybridgeMat);
      body.position.set(0, bridgeY, 0);
      slot.add(body);

      for (let r = -14; r <= 14; r += 7) {
        const rib = new THREE.Mesh(bridgeRibGeo, darkTrimMat);
        rib.position.set(r, bridgeY, 0);
        slot.add(rib);
      }

      const pod = new THREE.Mesh(
        bridgePodGeo,
        i % 2 === 0 ? cyanNeonMat : amberNeonMat,
      );
      pod.position.set(0, bridgeY - 0.1, 0);
      slot.add(pod);
      skybridgePods.push({
        mesh: pod,
        baseZ: z,
        dir: i % 2 === 0 ? 1 : -1,
        phase: i * 1.7,
      });
    }

    slot.position.z = z;
    parent.add(slot);
    slotGroups.push({group: slot, z});
  }

  return {
    slotGroups,
    animatedRings,
    animatedRadars,
    animatedBeacons,
    skybridgePods,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
