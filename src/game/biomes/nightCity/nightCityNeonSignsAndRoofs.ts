import * as THREE from 'three';
import type {NightCityTextures} from './nightCityTextures';

export interface NightCityNeonRoofsBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface NeonRoofSlot {
  group: THREE.Group;
  z: number;
  barberPole: THREE.Mesh;
  flickerPanel: THREE.Mesh;
  fairyLights: THREE.Mesh[];
  phase: number;
}

/**
 * Adds cozy Night City rooftop café terraces with Edison festoon string bulbs, striped
 * patio umbrellas, potted shrubs, rotating storefront barber poles, glowing arcade clocks,
 * and vibrant multi-layered neon projecting blades.
 */
export function buildNightCityNeonSignsAndRoofs(
  parent: THREE.Group,
  textures: NightCityTextures,
): NightCityNeonRoofsBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: NeonRoofSlot[] = [];

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.55,
    metalness: 0.65,
  });

  const woodDeckMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.85,
  });

  const umbrellaMatA = new THREE.MeshStandardMaterial({
    map: textures.awningMaps[0],
    roughness: 0.72,
  });
  const umbrellaMatB = new THREE.MeshStandardMaterial({
    map: textures.awningMaps[1 % textures.awningMaps.length],
    roughness: 0.72,
  });

  const neonPinkMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xec4899,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });

  const neonAmberMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.85,
    roughness: 0.2,
  });

  const neonTealMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x0d9488,
    emissiveIntensity: 1.85,
    roughness: 0.2,
  });

  const fairyBulbMat = new THREE.MeshBasicMaterial({color: 0xfef08a});

  const signFaceMats = textures.shopSignMaps.map((m) => {
    const mat = new THREE.MeshStandardMaterial({
      map: m,
      emissive: 0xffffff,
      emissiveMap: m,
      emissiveIntensity: 1.05,
      roughness: 0.25,
    });
    disposables.push(mat);
    return mat;
  });

  const clockFaceMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.85,
    roughness: 0.35,
  });

  const bushMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.82,
  });

  // Shared Geometries
  const clockPostGeo = new THREE.CylinderGeometry(0.11, 0.16, 4.4, 8);
  const clockDrumGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.26, 16);
  clockDrumGeo.rotateZ(Math.PI / 2);
  const clockDialGeo = new THREE.CircleGeometry(0.46, 16);
  const bladeFrameGeo = new THREE.BoxGeometry(0.24, 4.2, 1.5);
  const bladeFaceGeo = new THREE.PlaneGeometry(1.3, 3.8);
  const barberDrumGeo = new THREE.CylinderGeometry(0.16, 0.16, 1.15, 12);
  const terraceDeckGeo = new THREE.BoxGeometry(5.6, 0.28, 7.2);
  const umbrellaPoleGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6);
  const umbrellaCanopyGeo = new THREE.ConeGeometry(1.25, 0.58, 10);
  const tableTopGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.08, 10);
  const chairGeo = new THREE.BoxGeometry(0.38, 0.45, 0.38);
  const stringPostGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6);
  const bulbGeo = new THREE.SphereGeometry(0.11, 6, 6);
  const shrubGeo = new THREE.DodecahedronGeometry(0.42, 0);

  disposables.push(
    frameMat,
    woodDeckMat,
    umbrellaMatA,
    umbrellaMatB,
    neonPinkMat,
    neonAmberMat,
    neonTealMat,
    fairyBulbMat,
    clockFaceMat,
    bushMat,
    clockPostGeo,
    clockDrumGeo,
    clockDialGeo,
    bladeFrameGeo,
    bladeFaceGeo,
    barberDrumGeo,
    terraceDeckGeo,
    umbrellaPoleGeo,
    umbrellaCanopyGeo,
    tableTopGeo,
    chairGeo,
    stringPostGeo,
    bulbGeo,
    shrubGeo,
  );

  const count = 8;
  const span = 208;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = 4 - i * (span / count);
    const group = new THREE.Group();

    // 1. Curbside Glowing Vintage Street Clock
    const clockX = side * 5.9;
    const clockPost = new THREE.Mesh(clockPostGeo, frameMat);
    clockPost.position.set(clockX, 2.2, 2.8);
    const clockDrum = new THREE.Mesh(clockDrumGeo, frameMat);
    clockDrum.position.set(clockX, 4.75, 2.8);
    const dialA = new THREE.Mesh(clockDialGeo, clockFaceMat);
    dialA.position.set(clockX - side * 0.14, 4.75, 2.8);
    dialA.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(clockPost, clockDrum, dialA);

    // 2. Projecting Vertical Double-Sided Neon Shop Blade + Barber Pole
    const bladeX = side * 7.5;
    const blade = new THREE.Mesh(bladeFrameGeo, frameMat);
    blade.position.set(bladeX, 6.2, -3.2);
    const faceMat = signFaceMats[i % signFaceMats.length];
    const bladeFront = new THREE.Mesh(bladeFaceGeo, faceMat);
    bladeFront.position.set(bladeX - side * 0.14, 6.2, -3.2);
    bladeFront.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    const flickerPanel = new THREE.Mesh(
      bladeFaceGeo,
      i % 3 === 0 ? neonPinkMat : i % 3 === 1 ? neonAmberMat : neonTealMat,
    );
    flickerPanel.scale.set(0.22, 1.04, 1);
    flickerPanel.position.set(bladeX, 6.2, -2.35);

    const barberPole = new THREE.Mesh(
      barberDrumGeo,
      i % 2 === 0 ? neonPinkMat : neonTealMat,
    );
    barberPole.position.set(side * 6.95, 1.9, -4.6);

    group.add(blade, bladeFront, flickerPanel, barberPole);

    // 3. Elevated Rooftop Terrace Café Deck with Umbrellas, Shrubs & Festoon Bulbs
    const roofY = 12.2 + (i % 2) * 2.5;
    const roofX = side * 10.8;
    const terrace = new THREE.Mesh(terraceDeckGeo, woodDeckMat);
    terrace.position.set(roofX, roofY, 0);
    group.add(terrace);

    [-1.8, 1.8].forEach((tz, idx) => {
      const table = new THREE.Mesh(tableTopGeo, woodDeckMat);
      table.position.set(roofX - side * 0.8, roofY + 0.88, tz);
      const uPole = new THREE.Mesh(umbrellaPoleGeo, frameMat);
      uPole.position.set(roofX - side * 0.8, roofY + 1.25, tz);
      const uCanopy = new THREE.Mesh(
        umbrellaCanopyGeo,
        idx === 0 ? umbrellaMatA : umbrellaMatB,
      );
      uCanopy.position.set(roofX - side * 0.8, roofY + 2.42, tz);

      const chairA = new THREE.Mesh(chairGeo, frameMat);
      chairA.position.set(roofX - side * 0.8, roofY + 0.38, tz - 0.72);
      const chairB = new THREE.Mesh(chairGeo, frameMat);
      chairB.position.set(roofX - side * 0.8, roofY + 0.38, tz + 0.72);

      const shrub = new THREE.Mesh(shrubGeo, bushMat);
      shrub.position.set(roofX - side * 2.3, roofY + 0.48, tz * 1.4);

      group.add(table, uPole, uCanopy, chairA, chairB, shrub);
    });

    // Festoon Edison light poles & warm bulbs overhead
    const fairyLights: THREE.Mesh[] = [];
    [-3.1, 3.1].forEach((pz) => {
      const sPost = new THREE.Mesh(stringPostGeo, frameMat);
      sPost.position.set(roofX - side * 2.4, roofY + 1.25, pz);
      group.add(sPost);
    });
    for (let b = 0; b < 6; b++) {
      const bz = -2.6 + (b / 5) * 5.2;
      const sag = Math.sin((b / 5) * Math.PI) * 0.42;
      const bulb = new THREE.Mesh(bulbGeo, fairyBulbMat);
      bulb.position.set(roofX - side * 2.4, roofY + 2.38 - sag, bz);
      group.add(bulb);
      fairyLights.push(bulb);
    }

    group.position.z = z;
    parent.add(group);
    slots.push({
      group,
      z,
      barberPole,
      flickerPanel,
      fairyLights,
      phase: i * 1.35,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const s of slots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;

        s.barberPole.rotation.y += dt * 3.6;
        s.flickerPanel.visible =
          Math.sin(elapsed * 9.5 + s.phase) > -0.78;
        const glow = 0.88 + Math.sin(elapsed * 3.2 + s.phase) * 0.22;
        for (let f = 0; f < s.fairyLights.length; f++) {
          s.fairyLights[f].scale.setScalar(
            glow + Math.sin(elapsed * 5 + f) * 0.12,
          );
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
