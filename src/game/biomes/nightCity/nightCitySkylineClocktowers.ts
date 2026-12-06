import * as THREE from 'three';
import type {NightCityTextures} from './nightCityTextures';

export interface NightCityClocktowersBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface ClocktowerRig {
  group: THREE.Group;
  z: number;
  minuteHand: THREE.Mesh;
  hourHand: THREE.Mesh;
  beaconOrb: THREE.Mesh;
  phase: number;
}

/**
 * Adds towering brick-and-iron midnight clocktowers behind the Night City market rows,
 * complete with illuminated clock faces, ticking brass hour/minute hands, copper belfry
 * roofs, and warm amber rooftop navigation beacons.
 */
export function buildNightCitySkylineClocktowers(
  parent: THREE.Group,
  textures: NightCityTextures,
): NightCityClocktowersBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const towers: ClocktowerRig[] = [];

  const brickMat = new THREE.MeshStandardMaterial({
    map: textures.apartmentMaps[0],
    normalMap: textures.brickNormalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0x334155,
    roughness: 0.78,
  });

  const roofCopperMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.48,
    metalness: 0.42,
  });

  const dialMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });

  const handMat = new THREE.MeshBasicMaterial({color: 0x0f172a});
  const beaconMat = new THREE.MeshBasicMaterial({color: 0xf97316});

  const shaftGeo = new THREE.BoxGeometry(5.6, 30, 5.6);
  const corniceGeo = new THREE.BoxGeometry(6.4, 1.1, 6.4);
  const belfryGeo = new THREE.BoxGeometry(4.4, 5.2, 4.4);
  const spireGeo = new THREE.ConeGeometry(3.4, 7.5, 4);
  const dialRingGeo = new THREE.CylinderGeometry(1.75, 1.75, 0.35, 18);
  dialRingGeo.rotateZ(Math.PI / 2);
  const dialFaceGeo = new THREE.CircleGeometry(1.55, 18);
  const minuteGeo = new THREE.BoxGeometry(0.1, 1.15, 0.14);
  minuteGeo.translate(0, 0.45, 0);
  const hourGeo = new THREE.BoxGeometry(0.1, 0.78, 0.16);
  hourGeo.translate(0, 0.3, 0);
  const orbGeo = new THREE.SphereGeometry(0.38, 8, 6);

  disposables.push(
    brickMat,
    roofCopperMat,
    dialMat,
    handMat,
    beaconMat,
    shaftGeo,
    corniceGeo,
    belfryGeo,
    spireGeo,
    dialRingGeo,
    dialFaceGeo,
    minuteGeo,
    hourGeo,
    orbGeo,
  );

  const count = 4;
  const span = 208;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -18 - i * (span / count);
    const group = new THREE.Group();
    const tx = side * 26.5;

    const shaft = new THREE.Mesh(shaftGeo, brickMat);
    shaft.position.set(tx, 13, 0);
    const cornice = new THREE.Mesh(corniceGeo, brickMat);
    cornice.position.set(tx, 28.2, 0);
    const belfry = new THREE.Mesh(belfryGeo, brickMat);
    belfry.position.set(tx, 31.2, 0);
    const spire = new THREE.Mesh(spireGeo, roofCopperMat);
    spire.position.set(tx, 37.5, 0);
    spire.rotation.y = Math.PI / 4;

    const dialX = tx - side * 2.85;
    const dialY = 24.5;
    const ring = new THREE.Mesh(dialRingGeo, roofCopperMat);
    ring.position.set(dialX, dialY, 0);
    const face = new THREE.Mesh(dialFaceGeo, dialMat);
    face.position.set(dialX - side * 0.19, dialY, 0);
    face.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

    const minuteHand = new THREE.Mesh(minuteGeo, handMat);
    minuteHand.position.set(dialX - side * 0.24, dialY, 0);
    const hourHand = new THREE.Mesh(hourGeo, handMat);
    hourHand.position.set(dialX - side * 0.24, dialY, 0);

    const beaconOrb = new THREE.Mesh(orbGeo, beaconMat);
    beaconOrb.position.set(tx, 41.5, 0);

    group.add(
      shaft,
      cornice,
      belfry,
      spire,
      ring,
      face,
      minuteHand,
      hourHand,
      beaconOrb,
    );
    group.position.z = z;
    parent.add(group);

    towers.push({
      group,
      z,
      minuteHand,
      hourHand,
      beaconOrb,
      phase: i * 1.4,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const t of towers) {
        t.z += stepZ;
        if (t.z > 26) t.z -= span;
        t.group.position.z = t.z;
        t.minuteHand.rotation.x += dt * 0.85;
        t.hourHand.rotation.x += dt * 0.14;
        t.beaconOrb.scale.setScalar(
          Math.sin(elapsed * 3.5 + t.phase) > 0 ? 1.25 : 0.55,
        );
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
