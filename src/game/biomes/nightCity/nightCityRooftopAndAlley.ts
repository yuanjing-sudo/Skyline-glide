import * as THREE from 'three';
import type {NightCityTextures} from './nightCityTextures';

export interface NightCityAlleyBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

/**
 * Adds distant midnight horizon building silhouettes, wooden utility poles with coiled
 * transformer drums & catenary powerlines, hanging warm Edison bulb garlands, and glowing
 * rooftop greenhouse terraces for Night City Market.
 */
export function buildNightCityRooftopAndAlley(
  parent: THREE.Group,
  textures: NightCityTextures,
): NightCityAlleyBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const alleySlots: Array<{group: THREE.Group; z: number}> = [];
  const horizonSlots: Array<{group: THREE.Group; z: number}> = [];

  const poleWoodMat = new THREE.MeshStandardMaterial({
    color: 0x452b1a,
    roughness: 0.9,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.6,
    metalness: 0.72,
  });
  const edisonGlowMat = new THREE.MeshBasicMaterial({color: 0xfef3c7});
  const horizonMat = new THREE.MeshStandardMaterial({
    map: textures.apartmentMaps[1],
    emissive: 0xffffff,
    emissiveMap: textures.apartmentEmissiveMaps[1],
    emissiveIntensity: 0.42,
    roughness: 0.85,
  });
  const warmWindowMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.48,
  });

  // Shared geometry
  const poleGeo = new THREE.CylinderGeometry(0.14, 0.2, 8.5, 8);
  const crossArmGeo = new THREE.BoxGeometry(1.9, 0.14, 0.14);
  const insulatorGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.22, 6);
  const transformerGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.75, 10);
  const bulbGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const powerWireGeo = new THREE.CylinderGeometry(0.025, 0.025, 26, 6);
  powerWireGeo.rotateX(Math.PI / 2);

  // Overhead Edison bulb festoon arch across lane
  const festoonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-8.4, 8.2, 0),
    new THREE.Vector3(-4.2, 7.3, 0),
    new THREE.Vector3(0, 6.95, 0),
    new THREE.Vector3(4.2, 7.3, 0),
    new THREE.Vector3(8.4, 8.2, 0),
  ]);
  const festoonWireGeo = new THREE.TubeGeometry(festoonCurve, 16, 0.025, 6, false);

  disposables.push(
    poleWoodMat,
    ironMat,
    edisonGlowMat,
    horizonMat,
    warmWindowMat,
    poleGeo,
    crossArmGeo,
    insulatorGeo,
    transformerGeo,
    bulbGeo,
    powerWireGeo,
    festoonWireGeo,
  );

  for (let i = 0; i < 8; i++) {
    const slot = new THREE.Group();
    const z = 12 - i * 26;

    [-1, 1].forEach((side) => {
      const pole = new THREE.Mesh(poleGeo, poleWoodMat);
      pole.position.set(side * 8.1, 4.25, -10);
      const arm = new THREE.Mesh(crossArmGeo, poleWoodMat);
      arm.position.set(side * 8.1, 8.1, -10);
      slot.add(pole, arm);

      [-0.7, 0, 0.7].forEach((ox) => {
        const ins = new THREE.Mesh(insulatorGeo, ironMat);
        ins.position.set(side * 8.1 + ox, 8.28, -10);
        const wire = new THREE.Mesh(powerWireGeo, ironMat);
        wire.position.set(side * 8.1 + ox, 8.32, 0);
        slot.add(ins, wire);
      });

      if (i % 2 === 0) {
        const trans = new THREE.Mesh(transformerGeo, ironMat);
        trans.position.set(side * 7.7, 6.8, -10);
        slot.add(trans);
      }
    });

    // Overhead Edison string bulbs alternating with paper lanterns
    if (i % 2 === 1) {
      const fWire = new THREE.Mesh(festoonWireGeo, ironMat);
      fWire.position.z = -3;
      slot.add(fWire);
      for (let b = 0; b <= 8; b++) {
        const pt = festoonCurve.getPoint(b / 8);
        const bulb = new THREE.Mesh(bulbGeo, edisonGlowMat);
        bulb.position.set(pt.x, pt.y - 0.14, -3);
        slot.add(bulb);
      }
    }

    slot.position.z = z;
    parent.add(slot);
    alleySlots.push({group: slot, z});
  }

  // Distant Moonlit Mid-Rise Neighborhood Silhouettes
  for (let i = 0; i < 6; i++) {
    const hSlot = new THREE.Group();
    const z = -14 - i * 38;
    [-1, 1].forEach((side) => {
      for (let k = 0; k < 2; k++) {
        const w = 11 + ((i + k) % 3) * 3;
        const h = 24 + ((i * 7 + k * 5) % 22);
        const d = 12;
        const hGeo = new THREE.BoxGeometry(w, h, d);
        disposables.push(hGeo);
        const m = new THREE.Mesh(hGeo, horizonMat);
        m.position.set(side * (38 + k * 14), h * 0.5 - 6, k === 0 ? -7 : 7);
        hSlot.add(m);
      }
    });
    hSlot.position.z = z;
    parent.add(hSlot);
    horizonSlots.push({group: hSlot, z});
  }

  return {
    update: (dt, _elapsed, forwardSpeed) => {
      const stepZ = forwardSpeed * dt;
      const span = 8 * 26;
      for (const s of alleySlots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;
      }

      const hStep = forwardSpeed * 0.65 * dt;
      const hSpan = 6 * 38;
      for (const hs of horizonSlots) {
        hs.z += hStep;
        if (hs.z > 28) hs.z -= hSpan;
        hs.group.position.z = hs.z;
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
