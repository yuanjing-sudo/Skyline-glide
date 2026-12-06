import * as THREE from 'three';
import type {NightCityTextures} from './nightCityTextures';

export interface NightCityAlleyDetailsBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

/**
 * Adds hanging vertical neon market signboards, catenary rooftop laundry banners swaying
 * in the night breeze, brick chimney stacks puffing soft smoke, and illuminated rooftop
 * glass greenhouse pergolas above Night City shophouses.
 */
export function buildNightCityAlleyDetails(
  parent: THREE.Group,
  textures: NightCityTextures,
): NightCityAlleyDetailsBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slots: Array<{group: THREE.Group; z: number}> = [];
  const flutteringBanners: Array<{mesh: THREE.Mesh; phase: number}> = [];
  const chimneySmoke: Array<{mesh: THREE.Mesh; baseY: number; phase: number}> = [];

  const signMats = textures.shopSignMaps.map((m) => {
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

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.58,
    metalness: 0.72,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    color: 0x3b2824,
    roughness: 0.88,
  });
  const greenhouseMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.78,
    roughness: 0.2,
  });
  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const fabricColors = [0xf472b6, 0x38bdf8, 0xfbbf24, 0xa7f3d0, 0xc084fc];
  const fabricMats = fabricColors.map((hex) => {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    disposables.push(m);
    return m;
  });

  // Vertical Neon Marquee Box Sign + Bracket
  const vertSignGeo = new THREE.BoxGeometry(0.28, 3.6, 1.05);
  const bracketGeo = new THREE.BoxGeometry(1.1, 0.14, 0.14);
  const lineWireGeo = new THREE.CylinderGeometry(0.02, 0.02, 16.4, 6);
  lineWireGeo.rotateZ(Math.PI / 2);
  const bannerGeo = new THREE.PlaneGeometry(0.85, 1.15);
  const chimneyGeo = new THREE.BoxGeometry(0.85, 2.4, 0.85);
  const smokeGeo = new THREE.SphereGeometry(0.55, 8, 6);
  const greenhouseBaseGeo = new THREE.BoxGeometry(3.4, 1.8, 4.4);
  const greenhouseRoofGeo = new THREE.ConeGeometry(2.6, 1.3, 4);
  greenhouseRoofGeo.rotateY(Math.PI / 4);

  disposables.push(
    ironMat,
    brickMat,
    greenhouseMat,
    smokeMat,
    vertSignGeo,
    bracketGeo,
    lineWireGeo,
    bannerGeo,
    chimneyGeo,
    smokeGeo,
    greenhouseBaseGeo,
    greenhouseRoofGeo,
  );

  for (let i = 0; i < 8; i++) {
    const slot = new THREE.Group();
    const z = 12 - i * 26;

    [-1, 1].forEach((side, sIdx) => {
      // Projecting vertical neon market sign
      const vSign = new THREE.Mesh(
        vertSignGeo,
        signMats[(i + sIdx * 2) % signMats.length],
      );
      vSign.position.set(side * 7.85, 6.2 + (i % 3) * 1.4, -4);
      const b1 = new THREE.Mesh(bracketGeo, ironMat);
      b1.position.set(side * 8.35, vSign.position.y + 1.2, -4);
      const b2 = new THREE.Mesh(bracketGeo, ironMat);
      b2.position.set(side * 8.35, vSign.position.y - 1.2, -4);
      slot.add(vSign, b1, b2);

      // Rooftop Brick Chimney with Puffing Smoke OR Glowing Rooftop Greenhouse
      const roofY = 14.2 + ((i * 5 + (side > 0 ? 3 : 0)) % 9);
      if ((i + sIdx) % 2 === 0) {
        const chim = new THREE.Mesh(chimneyGeo, brickMat);
        chim.position.set(side * 12.2, roofY + 1.2, -4);
        const puff = new THREE.Mesh(smokeGeo, smokeMat);
        puff.position.set(side * 12.2, roofY + 2.6, -4);
        slot.add(chim, puff);
        chimneySmoke.push({mesh: puff, baseY: roofY + 2.6, phase: i * 0.9 + sIdx});
      } else {
        const ghBase = new THREE.Mesh(greenhouseBaseGeo, greenhouseMat);
        ghBase.position.set(side * 12.2, roofY + 0.9, -4);
        const ghRoof = new THREE.Mesh(greenhouseRoofGeo, greenhouseMat);
        ghRoof.position.set(side * 12.2, roofY + 2.45, -4);
        slot.add(ghBase, ghRoof);
      }
    });

    // High overhead festival banner wire with fluttering cloth flags
    if (i % 2 === 1) {
      const wire = new THREE.Mesh(lineWireGeo, ironMat);
      wire.position.set(0, 10.6, 5);
      slot.add(wire);

      for (let f = -2; f <= 2; f++) {
        const flag = new THREE.Mesh(
          bannerGeo,
          fabricMats[(Math.abs(f) + i) % fabricMats.length],
        );
        flag.position.set(f * 2.7, 9.95, 5);
        slot.add(flag);
        flutteringBanners.push({mesh: flag, phase: i * 1.1 + f * 0.6});
      }
    }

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

      for (const fl of flutteringBanners) {
        fl.mesh.rotation.x = Math.sin(elapsed * 3.4 + fl.phase) * 0.28;
        fl.mesh.rotation.z = Math.cos(elapsed * 2.1 + fl.phase) * 0.1;
      }

      for (const sm of chimneySmoke) {
        const cyc = ((elapsed * 0.4 + sm.phase) % 1 + 1) % 1;
        sm.mesh.position.y = sm.baseY + cyc * 4.5;
        sm.mesh.scale.setScalar(0.75 + cyc * 2.1);
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
