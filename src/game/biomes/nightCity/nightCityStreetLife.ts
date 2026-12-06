import * as THREE from 'three';
import type {NightCityTextures} from './nightCityTextures';

export interface NightCityStreetLifeBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

/**
 * Adds lively Night City Market street props: parked delivery scooters with glowing
 * headlamps & rear storage boxes, steaming ramen noodle cart stalls with counter stools,
 * illuminated curbside arcade/gacha kiosks, stacked wooden fruit crates, and phone booths.
 */
export function buildNightCityStreetLife(
  parent: THREE.Group,
  textures: NightCityTextures,
): NightCityStreetLifeBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: Array<{group: THREE.Group; z: number}> = [];
  const ramenSteam: Array<{mesh: THREE.Mesh; baseY: number; phase: number}> = [];

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.5,
    metalness: 0.72,
  });
  const scooterRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.35,
    metalness: 0.4,
  });
  const scooterTealMat = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    roughness: 0.35,
    metalness: 0.4,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.9,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.85,
  });
  const warmGlowMat = new THREE.MeshBasicMaterial({color: 0xfef08a});
  const neonPinkMat = new THREE.MeshBasicMaterial({color: 0xf472b6});
  const curtainMat = new THREE.MeshStandardMaterial({
    map: textures.awningMaps[0],
    roughness: 0.85,
  });
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });

  // Scooter composite parts
  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.14, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const chassisGeo = new THREE.BoxGeometry(0.42, 0.32, 1.35);
  const handlePostGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.78, 6);
  const cargoBoxGeo = new THREE.BoxGeometry(0.46, 0.42, 0.48);
  const headBulbGeo = new THREE.SphereGeometry(0.09, 8, 6);

  // Ramen Cart Stall composite parts
  const cartCounterGeo = new THREE.BoxGeometry(1.15, 1.0, 2.4);
  const cartCanopyGeo = new THREE.BoxGeometry(1.45, 0.14, 2.7);
  const cartPoleGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6);
  const stoolSeatGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.08, 10);
  const stoolLegGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.52, 6);
  const steamGeo = new THREE.SphereGeometry(0.28, 8, 6);
  const bannerGeo = new THREE.BoxGeometry(0.06, 0.55, 2.2);

  // Retro Curbside Arcade / Phone Kiosk
  const kioskBodyGeo = new THREE.BoxGeometry(0.82, 2.1, 0.82);
  const kioskGlassGeo = new THREE.BoxGeometry(0.68, 1.35, 0.68);
  const crateGeo = new THREE.BoxGeometry(0.48, 0.38, 0.54);

  disposables.push(
    frameMat,
    scooterRedMat,
    scooterTealMat,
    rubberMat,
    woodMat,
    warmGlowMat,
    neonPinkMat,
    curtainMat,
    steamMat,
    wheelGeo,
    chassisGeo,
    handlePostGeo,
    cargoBoxGeo,
    headBulbGeo,
    cartCounterGeo,
    cartCanopyGeo,
    cartPoleGeo,
    stoolSeatGeo,
    stoolLegGeo,
    steamGeo,
    bannerGeo,
    kioskBodyGeo,
    kioskGlassGeo,
    crateGeo,
  );

  const buildScooter = (variant: number): THREE.Group => {
    const g = new THREE.Group();
    const paintMat = variant % 2 === 0 ? scooterRedMat : scooterTealMat;
    const wFront = new THREE.Mesh(wheelGeo, rubberMat);
    wFront.position.set(0, 0.24, 0.48);
    const wRear = new THREE.Mesh(wheelGeo, rubberMat);
    wRear.position.set(0, 0.24, -0.48);
    const body = new THREE.Mesh(chassisGeo, paintMat);
    body.position.set(0, 0.5, 0);
    const stem = new THREE.Mesh(handlePostGeo, frameMat);
    stem.position.set(0, 0.85, 0.42);
    stem.rotation.x = -0.22;
    const cargo = new THREE.Mesh(cargoBoxGeo, woodMat);
    cargo.position.set(0, 0.85, -0.45);
    const lamp = new THREE.Mesh(headBulbGeo, warmGlowMat);
    lamp.position.set(0, 0.92, 0.52);
    g.add(wFront, wRear, body, stem, cargo, lamp);
    return g;
  };

  for (let i = 0; i < 8; i++) {
    const slot = new THREE.Group();
    const z = 12 - i * 26;

    [-1, 1].forEach((side, sIdx) => {
      // Parked delivery scooter beside curb
      const scooter = buildScooter(i + sIdx);
      scooter.position.set(side * 5.85, 0, 8.5);
      scooter.rotation.y = side * 0.28;
      slot.add(scooter);

      // Steaming Midnight Ramen Noodle Cart on alternating sidewalks
      if ((i + sIdx) % 2 === 1) {
        const cart = new THREE.Group();
        const counter = new THREE.Mesh(cartCounterGeo, woodMat);
        counter.position.y = 0.5;
        const canopy = new THREE.Mesh(cartCanopyGeo, curtainMat);
        canopy.position.y = 2.4;
        const noren = new THREE.Mesh(bannerGeo, curtainMat);
        noren.position.set(-side * 0.65, 1.98, 0);
        cart.add(counter, canopy, noren);

        [-1.1, 1.1].forEach((pz) => {
          [-0.5, 0.5].forEach((px) => {
            const p = new THREE.Mesh(cartPoleGeo, woodMat);
            p.position.set(px, 1.7, pz);
            cart.add(p);
          });
        });

        // 2 counter stools in front of cart
        [-0.55, 0.55].forEach((sz) => {
          const sSeat = new THREE.Mesh(stoolSeatGeo, scooterRedMat);
          sSeat.position.set(-side * 0.88, 0.54, sz);
          const sLeg = new THREE.Mesh(stoolLegGeo, frameMat);
          sLeg.position.set(-side * 0.88, 0.26, sz);
          cart.add(sSeat, sLeg);
        });

        // Glowing cart bulb + rising ramen steam puff
        const cBulb = new THREE.Mesh(headBulbGeo, warmGlowMat);
        cBulb.scale.setScalar(1.6);
        cBulb.position.set(0, 2.22, 0);
        const puff = new THREE.Mesh(steamGeo, steamMat);
        puff.position.set(0, 1.15, 0.2);
        cart.add(cBulb, puff);
        ramenSteam.push({mesh: puff, baseY: 1.15, phase: i * 1.3 + sIdx});

        cart.position.set(side * 6.9, 0, -5.5);
        slot.add(cart);
      } else {
        // Illuminated Curbside Kiosk + Stacked Crates
        const kBox = new THREE.Mesh(kioskBodyGeo, frameMat);
        kBox.position.set(side * 6.65, 1.05, 1.5);
        const kGlass = new THREE.Mesh(
          kioskGlassGeo,
          i % 3 === 0 ? neonPinkMat : warmGlowMat,
        );
        kGlass.position.set(side * 6.65, 1.15, 1.5);
        slot.add(kBox, kGlass);

        for (let c = 0; c < 3; c++) {
          const crate = new THREE.Mesh(crateGeo, woodMat);
          crate.position.set(
            side * (6.7 + (c === 2 ? 0.1 : 0)),
            c === 2 ? 0.57 : 0.19,
            3.2 + (c % 2) * 0.62,
          );
          slot.add(crate);
        }
      }
    });

    slot.position.z = z;
    parent.add(slot);
    slots.push({group: slot, z});
  }

  return {
    update: (dt, elapsed, forwardSpeed) => {
      const stepZ = forwardSpeed * dt;
      const span = 8 * 26;
      for (const s of slots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;
      }

      for (const st of ramenSteam) {
        const cyc = ((elapsed * 0.65 + st.phase) % 1 + 1) % 1;
        st.mesh.position.y = st.baseY + cyc * 1.45;
        st.mesh.scale.setScalar(0.65 + cyc * 1.35);
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
