import * as THREE from 'three';
import type {NightCityTextures} from './nightCityTextures';

export interface NightCityMarketPropsBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

/**
 * Builds sidewalk night-market fruit stalls with crates of produce, glowing beverage
 * vending machines, wrought-iron twin-globe streetlamps, steam chimney vents, and a
 * distant golden full moon + skyline backdrop.
 */
export function buildNightCityMarketProps(
  parent: THREE.Group,
  textures: NightCityTextures,
): NightCityMarketPropsBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const propSlots: Array<{group: THREE.Group; z: number}> = [];
  const steamPuffs: Array<{mesh: THREE.Mesh; baseY: number; phase: number}> = [];

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.85,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.72,
  });
  const warmBulbMat = new THREE.MeshBasicMaterial({color: 0xfef08a});
  const bulbHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const vendingMat = new THREE.MeshStandardMaterial({
    map: textures.vendingMap,
    emissive: 0xffffff,
    emissiveMap: textures.vendingMap,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    metalness: 0.4,
  });
  const fruitCrateRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.4,
  });
  const fruitCrateYellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.4,
  });
  const fruitCrateGreenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.45,
  });
  const awningMat = new THREE.MeshStandardMaterial({
    map: textures.awningMaps[0],
    roughness: 0.85,
  });
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });

  // 1. Distant Moon & Night Horizon Silhouette
  const moonGeo = new THREE.CircleGeometry(14, 32);
  const moonMat = new THREE.MeshBasicMaterial({
    map: textures.moonMap,
    transparent: true,
    opacity: 0.92,
  });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonMesh.position.set(28, 36, -155);
  parent.add(moonMesh);

  // Shared stall & streetlamp geometries
  const lampPostGeo = new THREE.CylinderGeometry(0.11, 0.17, 6.2, 8);
  const lampArmGeo = new THREE.BoxGeometry(1.5, 0.12, 0.12);
  const lampBulbGeo = new THREE.SphereGeometry(0.28, 10, 8);
  const lampHaloGeo = new THREE.SphereGeometry(0.65, 10, 8);
  const stallCounterGeo = new THREE.BoxGeometry(1.4, 1.0, 3.2);
  const stallPoleGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6);
  const stallRoofGeo = new THREE.BoxGeometry(1.8, 0.12, 3.5);
  const crateGeo = new THREE.BoxGeometry(0.62, 0.34, 0.82);
  const fruitBallGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const vendingGeo = new THREE.BoxGeometry(0.95, 2.15, 1.15);
  const steamGeo = new THREE.SphereGeometry(0.42, 8, 6);
  const bollardGeo = new THREE.CylinderGeometry(0.12, 0.14, 0.85, 8);

  disposables.push(
    woodMat,
    ironMat,
    warmBulbMat,
    bulbHaloMat,
    vendingMat,
    fruitCrateRedMat,
    fruitCrateYellowMat,
    fruitCrateGreenMat,
    awningMat,
    steamMat,
    moonGeo,
    moonMat,
    lampPostGeo,
    lampArmGeo,
    lampBulbGeo,
    lampHaloGeo,
    stallCounterGeo,
    stallPoleGeo,
    stallRoofGeo,
    crateGeo,
    fruitBallGeo,
    vendingGeo,
    steamGeo,
    bollardGeo,
  );

  for (let i = 0; i < 8; i++) {
    const slot = new THREE.Group();
    const z = 12 - i * 26;

    [-1, 1].forEach((side) => {
      // Classic Twin-Globe Streetlamp
      const post = new THREE.Mesh(lampPostGeo, ironMat);
      post.position.set(side * 6.0, 3.1, 0);
      const arm = new THREE.Mesh(lampArmGeo, ironMat);
      arm.position.set(side * 5.35, 6.1, 0);
      const bulb = new THREE.Mesh(lampBulbGeo, warmBulbMat);
      bulb.position.set(side * 4.75, 5.9, 0);
      const halo = new THREE.Mesh(lampHaloGeo, bulbHaloMat);
      halo.position.copy(bulb.position);
      slot.add(post, arm, bulb, halo);

      // Market Fruit Stand on sidewalk
      if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
        const stall = new THREE.Group();
        const counter = new THREE.Mesh(stallCounterGeo, woodMat);
        counter.position.y = 0.5;
        const roof = new THREE.Mesh(stallRoofGeo, awningMat);
        roof.position.y = 2.65;
        roof.rotation.z = side * 0.18;
        stall.add(counter, roof);

        [
          [-0.65, -1.45],
          [0.65, -1.45],
          [-0.65, 1.45],
          [0.65, 1.45],
        ].forEach(([px, pz]) => {
          const p = new THREE.Mesh(stallPoleGeo, woodMat);
          p.position.set(px, 1.35, pz);
          stall.add(p);
        });

        // Three wooden crates piled with colorful fruits (strawberries, bananas, melons)
        [-0.95, 0, 0.95].forEach((cz, cIdx) => {
          const crate = new THREE.Mesh(crateGeo, woodMat);
          crate.position.set(-side * 0.15, 1.12, cz);
          stall.add(crate);

          const fMat =
            cIdx === 0
              ? fruitCrateRedMat
              : cIdx === 1
                ? fruitCrateYellowMat
                : fruitCrateGreenMat;
          for (let f = 0; f < 4; f++) {
            const fruit = new THREE.Mesh(fruitBallGeo, fMat);
            fruit.position.set(
              -side * 0.15 + ((f % 2) - 0.5) * 0.24,
              1.32,
              cz + (f < 2 ? -0.18 : 0.18),
            );
            stall.add(fruit);
          }
        });

        // Glowing canopy light under stall roof
        const sBulb = new THREE.Mesh(lampBulbGeo, warmBulbMat);
        sBulb.scale.setScalar(0.55);
        sBulb.position.set(0, 2.45, 0);
        stall.add(sBulb);

        stall.position.set(side * 6.95, 0, -5.5);
        slot.add(stall);
      } else {
        // Illuminated 24H Beverage Vending Machine + Steaming Street Vent
        const vend = new THREE.Mesh(vendingGeo, vendingMat);
        vend.position.set(side * 6.75, 1.08, -5.5);
        vend.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        slot.add(vend);

        const puff = new THREE.Mesh(steamGeo, steamMat);
        puff.position.set(side * 6.3, 0.4, 4.5);
        slot.add(puff);
        steamPuffs.push({mesh: puff, baseY: 0.4, phase: i * 1.4 + side});
      }

      // Curbside iron sidewalk bollards
      [-8, 6].forEach((bz) => {
        const bol = new THREE.Mesh(bollardGeo, ironMat);
        bol.position.set(side * 5.4, 0.42, bz);
        slot.add(bol);
      });
    });

    slot.position.z = z;
    parent.add(slot);
    propSlots.push({group: slot, z});
  }

  return {
    update: (dt, elapsed, forwardSpeed) => {
      const stepZ = forwardSpeed * dt;
      const span = 8 * 26;
      for (const s of propSlots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;
      }

      for (const st of steamPuffs) {
        const cycle = ((elapsed * 0.55 + st.phase) % 1 + 1) % 1;
        st.mesh.position.y = st.baseY + cycle * 3.2;
        st.mesh.scale.setScalar(0.75 + cycle * 1.65);
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
