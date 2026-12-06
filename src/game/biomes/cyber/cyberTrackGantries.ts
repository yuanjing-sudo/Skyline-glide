import * as THREE from 'three';
import type {CyberBiomeTextures} from './cyberTextures';

export interface CyberTrackGantriesBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

/**
 * Adds track-level cyberpunk gantry arches, animated holographic directional chevrons,
 * overhead power busway trays, neon conduit rail clamps, and cyber maintenance drones
 * flanking the player highway in Biome 01.
 */
export function buildCyberTrackGantries(
  parent: THREE.Group,
  textures: CyberBiomeTextures,
): CyberTrackGantriesBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const gantrySlots: Array<{
    group: THREE.Group;
    z: number;
    chevrons: THREE.Mesh[];
    patrolDrone: THREE.Group;
  }> = [];

  const frameMat = new THREE.MeshStandardMaterial({
    map: textures.metalCladdingMap,
    roughnessMap: textures.metalRoughnessMap,
    roughness: 0.44,
    metalness: 0.8,
  });

  const cyanHoloMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });

  const amberHoloMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });

  const conduitMat = new THREE.MeshStandardMaterial({
    map: textures.conduitStripMap,
    emissive: 0x38bdf8,
    emissiveMap: textures.conduitStripMap,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });

  // Multi-part cantilevered gantry truss pieces
  const legGeo = new THREE.BoxGeometry(0.55, 8.6, 0.75);
  const footGeo = new THREE.BoxGeometry(1.15, 0.9, 1.35);
  const trussArmGeo = new THREE.BoxGeometry(13.2, 0.62, 0.72);
  const braceGeo = new THREE.BoxGeometry(2.6, 0.28, 0.28);
  const buswayGeo = new THREE.CylinderGeometry(0.16, 0.16, 26, 8);
  buswayGeo.rotateX(Math.PI / 2);

  // Holographic Chevron Shape
  const chevronShape = new THREE.Shape();
  chevronShape.moveTo(-0.55, -0.25);
  chevronShape.lineTo(0, 0.35);
  chevronShape.lineTo(0.55, -0.25);
  chevronShape.lineTo(0.35, -0.25);
  chevronShape.lineTo(0, 0.12);
  chevronShape.lineTo(-0.35, -0.25);
  chevronShape.closePath();
  const chevronGeo = new THREE.ExtrudeGeometry(chevronShape, {
    depth: 0.06,
    bevelEnabled: false,
  });
  chevronGeo.center();

  // Trackside maintenance drone geometry parts
  const droneBodyGeo = new THREE.OctahedronGeometry(0.42, 0);
  const droneRingGeo = new THREE.TorusGeometry(0.58, 0.06, 6, 16);
  droneRingGeo.rotateX(Math.PI / 2);
  const droneLensGeo = new THREE.SphereGeometry(0.16, 8, 8);

  // Neon rail-clamp brackets along the track outer curb
  const clampGeo = new THREE.BoxGeometry(0.32, 0.78, 0.42);

  disposables.push(
    frameMat,
    cyanHoloMat,
    amberHoloMat,
    conduitMat,
    legGeo,
    footGeo,
    trussArmGeo,
    braceGeo,
    buswayGeo,
    chevronGeo,
    droneBodyGeo,
    droneRingGeo,
    droneLensGeo,
    clampGeo,
  );

  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group();
    const z = 12 - i * 26;
    const chevrons: THREE.Mesh[] = [];

    // Left & right gantry support legs + heavy bolted footings
    [-6.2, 6.2].forEach((lx) => {
      const leg = new THREE.Mesh(legGeo, frameMat);
      leg.position.set(lx, 4.3, 0);
      const foot = new THREE.Mesh(footGeo, frameMat);
      foot.position.set(lx, 0.45, 0);

      const brace = new THREE.Mesh(braceGeo, frameMat);
      brace.position.set(lx - Math.sign(lx) * 0.9, 7.2, 0);
      brace.rotation.z = Math.sign(lx) * 0.72;

      const busway = new THREE.Mesh(buswayGeo, conduitMat);
      busway.position.set(lx - Math.sign(lx) * 0.6, 8.15, 0);

      g.add(leg, foot, brace, busway);

      // Rail-clamp light posts every 6.5m
      for (let cz = -9; cz <= 9; cz += 6.5) {
        const clamp = new THREE.Mesh(clampGeo, frameMat);
        clamp.position.set(Math.sign(lx) * 5.45, 0.39, cz);
        g.add(clamp);
      }
    });

    // Overhead structural truss beam
    const topTruss = new THREE.Mesh(trussArmGeo, frameMat);
    topTruss.position.set(0, 8.6, 0);
    g.add(topTruss);

    // 3 Holographic Lane Chevrons suspended under gantry
    [-3.0, 0, 3.0].forEach((cx, cIdx) => {
      const chev = new THREE.Mesh(
        chevronGeo,
        (i + cIdx) % 2 === 0 ? cyanHoloMat : amberHoloMat,
      );
      chev.position.set(cx, 7.65, 0.42);
      g.add(chev);
      chevrons.push(chev);
    });

    // Roadside hovering utility drone hovering above right/left shoulder
    const droneGroup = new THREE.Group();
    const dBody = new THREE.Mesh(droneBodyGeo, frameMat);
    const dRing = new THREE.Mesh(
      droneRingGeo,
      i % 2 === 0 ? cyanHoloMat : amberHoloMat,
    );
    const dLens = new THREE.Mesh(droneLensGeo, amberHoloMat);
    dLens.position.z = 0.34;
    droneGroup.add(dBody, dRing, dLens);
    const dSide = i % 2 === 0 ? -1 : 1;
    droneGroup.position.set(dSide * 7.6, 4.8 + (i % 3) * 0.9, -8);
    g.add(droneGroup);

    g.position.z = z;
    parent.add(g);
    gantrySlots.push({
      group: g,
      z,
      chevrons,
      patrolDrone: droneGroup,
    });
  }

  return {
    update: (dt, elapsed, forwardSpeed) => {
      const stepZ = forwardSpeed * dt;
      const span = 8 * 26;
      for (let i = 0; i < gantrySlots.length; i++) {
        const s = gantrySlots[i];
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;

        for (let c = 0; c < s.chevrons.length; c++) {
          const pulse = 0.88 + Math.sin(elapsed * 5 + i + c * 0.9) * 0.16;
          s.chevrons[c].scale.setScalar(pulse);
        }

        s.patrolDrone.position.y =
          4.8 + (i % 3) * 0.9 + Math.sin(elapsed * 2.8 + i) * 0.42;
        s.patrolDrone.rotation.y = elapsed * 1.4 + i;
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
