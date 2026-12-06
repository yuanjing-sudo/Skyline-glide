import * as THREE from 'three';

export interface GalaxyConstellationBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

/**
 * Creates overhead golden constellation arches linking star beacons along the sky-path,
 * pulsating pulsar beacon rings, and cosmic stardust ribbons framing the star-to-star course.
 */
export function buildGalaxyConstellationGates(
  parent: THREE.Group,
): GalaxyConstellationBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const gateSlots: Array<{
    group: THREE.Group;
    z: number;
    beacons: THREE.Mesh[];
  }> = [];

  const lineMat = new THREE.LineBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.48,
  });

  const cyanLineMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.35,
  });

  const starBeaconMat = new THREE.MeshBasicMaterial({color: 0xfef08a});
  const blueBeaconMat = new THREE.MeshBasicMaterial({color: 0x93c5fd});

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const beaconGeo = new THREE.OctahedronGeometry(0.45, 0);
  const haloGeo = new THREE.SphereGeometry(0.95, 10, 8);
  const archLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-8.5, 1.8, 0),
    new THREE.Vector3(-5.8, 6.2, -2),
    new THREE.Vector3(0, 8.8, 0),
    new THREE.Vector3(5.8, 6.2, 2),
    new THREE.Vector3(8.5, 1.8, 0),
  ]);

  const sideConstGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-9.5, 3.2, -8),
    new THREE.Vector3(-12.4, 7.6, 0),
    new THREE.Vector3(-10.2, 11.4, 7),
  ]);

  const sideConstRightGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(9.5, 3.2, -8),
    new THREE.Vector3(12.4, 7.6, 0),
    new THREE.Vector3(10.2, 11.4, 7),
  ]);

  disposables.push(
    lineMat,
    cyanLineMat,
    starBeaconMat,
    blueBeaconMat,
    haloMat,
    beaconGeo,
    haloGeo,
    archLineGeo,
    sideConstGeo,
    sideConstRightGeo,
  );

  const archVertices = [
    new THREE.Vector3(-8.5, 1.8, 0),
    new THREE.Vector3(-5.8, 6.2, -2),
    new THREE.Vector3(0, 8.8, 0),
    new THREE.Vector3(5.8, 6.2, 2),
    new THREE.Vector3(8.5, 1.8, 0),
  ];

  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const z = 8 - i * 34;
    const beacons: THREE.Mesh[] = [];

    const archLine = new THREE.Line(archLineGeo, i % 2 === 0 ? lineMat : cyanLineMat);
    const leftLine = new THREE.Line(sideConstGeo, cyanLineMat);
    const rightLine = new THREE.Line(sideConstRightGeo, cyanLineMat);
    g.add(archLine, leftLine, rightLine);

    archVertices.forEach((pt, idx) => {
      const b = new THREE.Mesh(
        beaconGeo,
        idx === 2 ? starBeaconMat : blueBeaconMat,
      );
      b.position.copy(pt);
      const h = new THREE.Mesh(haloGeo, haloMat);
      h.position.copy(pt);
      g.add(b, h);
      beacons.push(b);
    });

    g.position.z = z;
    parent.add(g);
    gateSlots.push({group: g, z, beacons});
  }

  return {
    update: (dt, elapsed, forwardSpeed) => {
      const stepZ = forwardSpeed * dt;
      const span = 6 * 34;
      for (let i = 0; i < gateSlots.length; i++) {
        const s = gateSlots[i];
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;

        for (let j = 0; j < s.beacons.length; j++) {
          const b = s.beacons[j];
          b.rotation.y += dt * 2.2;
          const sc = 0.85 + Math.sin(elapsed * 4.2 + i + j * 0.7) * 0.25;
          b.scale.setScalar(sc);
        }
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
