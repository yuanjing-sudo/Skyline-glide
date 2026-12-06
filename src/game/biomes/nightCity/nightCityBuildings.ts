import * as THREE from 'three';
import type {NightCityTextures} from './nightCityTextures';

export interface NightCityBuildingsBundle {
  slotGroups: Array<{group: THREE.Group; z: number}>;
  lanternGroups: Array<{group: THREE.Group; phase: number}>;
  acFans: THREE.Mesh[];
  neonSigns: THREE.Mesh[];
  dispose: () => void;
}

/**
 * Constructs detailed Night City apartment & shophouse blocks with striped shop awnings,
 * projecting fire escapes & potted balconies, rooftop water towers, spinning AC units,
 * TV aerials, and overhead catenary cables strung with glowing paper lanterns.
 */
export function buildNightCityBuildings(
  parent: THREE.Group,
  textures: NightCityTextures,
): NightCityBuildingsBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slotGroups: Array<{group: THREE.Group; z: number}> = [];
  const lanternGroups: Array<{group: THREE.Group; phase: number}> = [];
  const acFans: THREE.Mesh[] = [];
  const neonSigns: THREE.Mesh[] = [];

  const aptMats = textures.apartmentMaps.map((map, idx) => {
    const m = new THREE.MeshStandardMaterial({
      map,
      emissive: 0xffffff,
      emissiveMap: textures.apartmentEmissiveMaps[idx],
      emissiveIntensity: 0.72,
      normalMap: textures.brickNormalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.76,
      metalness: 0.12,
    });
    disposables.push(m);
    return m;
  });

  const awningMats = textures.awningMaps.map((m) => {
    const mat = new THREE.MeshStandardMaterial({
      map: m,
      roughness: 0.85,
      metalness: 0.05,
    });
    disposables.push(mat);
    return mat;
  });

  const signMats = textures.shopSignMaps.map((m) => {
    const mat = new THREE.MeshStandardMaterial({
      map: m,
      emissive: 0xffffff,
      emissiveMap: m,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    });
    disposables.push(mat);
    return mat;
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.72,
  });
  const woodTankMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.88,
    metalness: 0.05,
  });
  const concreteCapMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.85,
  });
  const acBoxMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.55,
    metalness: 0.35,
  });
  const plantPotMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.8,
  });
  const plantLeafMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.75,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    map: textures.lanternMap,
    emissive: 0xf97316,
    emissiveMap: textures.lanternMap,
    emissiveIntensity: 1.55,
    roughness: 0.45,
  });
  const cableMat = new THREE.MeshBasicMaterial({color: 0x0f172a});

  // Shared geometries
  const awningGeo = new THREE.BoxGeometry(1.8, 0.16, 7.6);
  const awningPoleGeo = new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6);
  const balconyDeckGeo = new THREE.BoxGeometry(1.3, 0.14, 3.2);
  const balconyRailGeo = new THREE.BoxGeometry(0.08, 0.65, 3.2);
  const fireStairGeo = new THREE.BoxGeometry(0.65, 0.12, 3.4);
  const potGeo = new THREE.CylinderGeometry(0.16, 0.12, 0.24, 8);
  const bushGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const acBoxGeo = new THREE.BoxGeometry(0.65, 0.55, 0.85);
  const fanBladeGeo = new THREE.BoxGeometry(0.06, 0.36, 0.12);
  const tankBodyGeo = new THREE.CylinderGeometry(1.15, 1.25, 2.4, 12);
  const tankRoofGeo = new THREE.ConeGeometry(1.3, 0.9, 12);
  const tankLegGeo = new THREE.CylinderGeometry(0.09, 0.11, 2.2, 6);
  const antennaMastGeo = new THREE.CylinderGeometry(0.04, 0.07, 3.4, 6);
  const antennaCrossGeo = new THREE.BoxGeometry(1.4, 0.05, 0.05);
  const parapetGeo = new THREE.BoxGeometry(0.45, 0.85, 1.0);
  const signGeo = new THREE.BoxGeometry(0.22, 1.15, 3.4);

  // Ribbed paper lantern via LatheGeometry
  const lanternPoints = [
    new THREE.Vector2(0.02, -0.36),
    new THREE.Vector2(0.26, -0.22),
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.26, 0.22),
    new THREE.Vector2(0.02, 0.36),
  ];
  const lanternGeo = new THREE.LatheGeometry(lanternPoints, 12);
  const lanternCapGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10);

  // Catenary lantern wire arching across the street
  const wirePoints: THREE.Vector3[] = [];
  for (let s = 0; s <= 12; s++) {
    const t = s / 12;
    const x = THREE.MathUtils.lerp(-8.2, 8.2, t);
    const sag = Math.sin(t * Math.PI) * 1.35;
    wirePoints.push(new THREE.Vector3(x, 7.6 - sag, 0));
  }
  const wireCurve = new THREE.CatmullRomCurve3(wirePoints);
  const wireGeo = new THREE.TubeGeometry(wireCurve, 16, 0.035, 6, false);

  disposables.push(
    ironMat,
    woodTankMat,
    concreteCapMat,
    acBoxMat,
    plantPotMat,
    plantLeafMat,
    lanternMat,
    cableMat,
    awningGeo,
    awningPoleGeo,
    balconyDeckGeo,
    balconyRailGeo,
    fireStairGeo,
    potGeo,
    bushGeo,
    acBoxGeo,
    fanBladeGeo,
    tankBodyGeo,
    tankRoofGeo,
    tankLegGeo,
    antennaMastGeo,
    antennaCrossGeo,
    parapetGeo,
    signGeo,
    lanternGeo,
    lanternCapGeo,
    wireGeo,
  );

  const buildShophouse = (
    slotIdx: number,
    side: number,
    depthIdx: number,
  ): THREE.Group => {
    const g = new THREE.Group();
    const w = 7.4 + ((slotIdx + depthIdx) % 3) * 1.2;
    const h = 15.5 + ((slotIdx * 5 + depthIdx * 7 + (side > 0 ? 3 : 0)) % 13);
    const d = 10.6;

    const aptGeo = new THREE.BoxGeometry(w, h, d);
    disposables.push(aptGeo);
    const body = new THREE.Mesh(
      aptGeo,
      aptMats[(slotIdx + depthIdx * 2 + (side > 0 ? 1 : 0)) % aptMats.length],
    );
    body.position.y = h * 0.5;
    g.add(body);

    // Rooftop Concrete Cornice Coping
    const roofTrimGeo = new THREE.BoxGeometry(w + 0.5, 0.55, d + 0.5);
    disposables.push(roofTrimGeo);
    const trim = new THREE.Mesh(roofTrimGeo, concreteCapMat);
    trim.position.y = h + 0.25;
    g.add(trim);

    // Front shophouse details on street-facing row
    if (depthIdx === 0) {
      const frontX = -side * (w * 0.5);

      // Sloped striped market awning + support poles
      const awning = new THREE.Mesh(
        awningGeo,
        awningMats[(slotIdx + (side > 0 ? 1 : 0)) % awningMats.length],
      );
      awning.position.set(frontX - side * 0.8, 3.65, 0);
      awning.rotation.z = side * 0.28;
      g.add(awning);

      [-3.3, 3.3].forEach((pz) => {
        const pole = new THREE.Mesh(awningPoleGeo, ironMat);
        pole.position.set(frontX - side * 1.55, 1.8, pz);
        g.add(pole);
      });

      // Glowing overhanging market shop sign
      const sign = new THREE.Mesh(
        signGeo,
        signMats[(slotIdx * 2 + (side > 0 ? 1 : 0)) % signMats.length],
      );
      sign.position.set(frontX - side * 0.85, 5.1, (slotIdx % 2 === 0 ? 1 : -1) * 2.2);
      g.add(sign);
      neonSigns.push(sign);

      // Multi-story projecting balconies + potted plants + fire escapes
      const floors = Math.floor((h - 5) / 3.4);
      for (let fl = 0; fl < Math.min(3, floors); fl++) {
        const by = 6.2 + fl * 3.4;
        const bz = fl % 2 === 0 ? -2.2 : 2.1;

        const bDeck = new THREE.Mesh(balconyDeckGeo, ironMat);
        bDeck.position.set(frontX - side * 0.58, by, bz);
        const bRail = new THREE.Mesh(balconyRailGeo, ironMat);
        bRail.position.set(frontX - side * 1.18, by + 0.35, bz);
        g.add(bDeck, bRail);

        // Diagonal fire-escape stair connecting floors
        if (fl < 2) {
          const stair = new THREE.Mesh(fireStairGeo, ironMat);
          stair.position.set(frontX - side * 0.55, by + 1.7, 0);
          stair.rotation.x = fl % 2 === 0 ? 0.65 : -0.65;
          g.add(stair);
        }

        // Potted greenery on alternating balconies
        if ((fl + slotIdx) % 2 === 0) {
          const pot = new THREE.Mesh(potGeo, plantPotMat);
          pot.position.set(frontX - side * 0.72, by + 0.2, bz + 0.8);
          const bush = new THREE.Mesh(bushGeo, plantLeafMat);
          bush.position.set(frontX - side * 0.72, by + 0.45, bz + 0.8);
          g.add(pot, bush);
        }

        // Wall-mounted AC condenser + spinning exhaust fan
        const ac = new THREE.Mesh(acBoxGeo, acBoxMat);
        ac.position.set(frontX - side * 0.32, by + 0.5, -bz);
        const fan = new THREE.Mesh(fanBladeGeo, ironMat);
        fan.position.set(frontX - side * 0.68, by + 0.5, -bz);
        g.add(ac, fan);
        acFans.push(fan);
      }
    }

    // Rooftop Structures: Wooden Water Tower OR Twin TV Aerials
    if ((slotIdx + depthIdx + (side > 0 ? 1 : 0)) % 2 === 0) {
      const tankGroup = new THREE.Group();
      const bodyT = new THREE.Mesh(tankBodyGeo, woodTankMat);
      bodyT.position.y = 2.6;
      const roofT = new THREE.Mesh(tankRoofGeo, ironMat);
      roofT.position.y = 4.25;
      tankGroup.add(bodyT, roofT);
      [
        [-0.7, -0.7],
        [0.7, -0.7],
        [-0.7, 0.7],
        [0.7, 0.7],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(tankLegGeo, ironMat);
        leg.position.set(lx, 1.1, lz);
        tankGroup.add(leg);
      });
      tankGroup.position.set(0, h + 0.45, 0);
      g.add(tankGroup);
    } else {
      const mast = new THREE.Mesh(antennaMastGeo, ironMat);
      mast.position.set(0, h + 2.1, 0);
      const crossA = new THREE.Mesh(antennaCrossGeo, ironMat);
      crossA.position.set(0, h + 3.4, 0);
      const crossB = new THREE.Mesh(antennaCrossGeo, ironMat);
      crossB.position.set(0, h + 2.8, 0.4);
      crossB.rotation.y = Math.PI / 2;
      g.add(mast, crossA, crossB);
    }

    return g;
  };

  for (let i = 0; i < 8; i++) {
    const slot = new THREE.Group();
    const z = 12 - i * 26;

    [-1, 1].forEach((side) => {
      const frontApt = buildShophouse(i, side, 0);
      frontApt.position.set(side * 12.2, -1.5, -4);
      slot.add(frontApt);

      const backApt = buildShophouse(i, side, 1);
      backApt.position.set(side * 22.4, -2.5, 6);
      slot.add(backApt);
    });

    // Overhead Festival Lantern Cable stretched across the midnight alley
    if (i % 2 === 0) {
      const cable = new THREE.Mesh(wireGeo, cableMat);
      cable.position.z = -1.5;
      slot.add(cable);

      for (let l = 0; l < 5; l++) {
        const t = (l + 1) / 6;
        const x = THREE.MathUtils.lerp(-8.2, 8.2, t);
        const sag = Math.sin(t * Math.PI) * 1.35;
        const lGroup = new THREE.Group();
        const bulb = new THREE.Mesh(lanternGeo, lanternMat);
        const capTop = new THREE.Mesh(lanternCapGeo, ironMat);
        capTop.position.y = 0.36;
        const capBot = new THREE.Mesh(lanternCapGeo, ironMat);
        capBot.position.y = -0.36;
        lGroup.add(bulb, capTop, capBot);
        lGroup.position.set(x, 7.2 - sag, -1.5);
        slot.add(lGroup);
        lanternGroups.push({group: lGroup, phase: i * 0.9 + l * 0.7});
      }
    }

    slot.position.z = z;
    parent.add(slot);
    slotGroups.push({group: slot, z});
  }

  return {
    slotGroups,
    lanternGroups,
    acFans,
    neonSigns,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
