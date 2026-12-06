import * as THREE from 'three';

export interface GalaxyConstellationArtBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface ConstellationFigure {
  group: THREE.Group;
  stars: THREE.Mesh[];
  baseX: number;
  baseY: number;
  z: number;
  phase: number;
}

/**
 * Draws expansive illuminated celestial star-chart constellations high across the
 * cosmic sky using glowing golden/sapphire node stars linked by crisp LineSegments.
 */
export function buildGalaxyAstralConstellations(
  parent: THREE.Group,
): GalaxyConstellationArtBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const figures: ConstellationFigure[] = [];

  const lineMat = new THREE.LineBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.42,
  });

  const starMatGold = new THREE.MeshBasicMaterial({color: 0xfef08a});
  const starMatCyan = new THREE.MeshBasicMaterial({color: 0x67e8f9});
  const nodeGeo = new THREE.OctahedronGeometry(0.45, 0);

  disposables.push(lineMat, starMatGold, starMatCyan, nodeGeo);

  const patterns: Array<Array<[number, number, number]>> = [
    // Phoenix Wing
    [
      [-6, 0, 0],
      [-2, 3, -2],
      [0, 5, 0],
      [2, 3, 2],
      [6, 0, 0],
      [0, -4, 0],
    ],
    // Crown Jewel
    [
      [-5, 2, 0],
      [-3, -2, 1],
      [0, 0, -1],
      [3, -2, 1],
      [5, 2, 0],
    ],
    // Starry Compass
    [
      [0, 6, 0],
      [4, 0, 1],
      [0, -6, 0],
      [-4, 0, -1],
      [0, 6, 0],
    ],
    // Cosmic Dipper
    [
      [-7, 3, 0],
      [-4, 4, 1],
      [-1, 2, 0],
      [2, 0, -1],
      [5, 1, 0],
      [6, -3, 1],
      [2, -3, 0],
    ],
  ];

  const count = 8;
  const span = 216;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const pts = patterns[i % patterns.length];
    const group = new THREE.Group();
    const stars: THREE.Mesh[] = [];

    const linePts: THREE.Vector3[] = [];
    for (let k = 0; k < pts.length - 1; k++) {
      linePts.push(new THREE.Vector3(...pts[k]), new THREE.Vector3(...pts[k + 1]));
    }
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
    disposables.push(lineGeo);
    group.add(new THREE.LineSegments(lineGeo, lineMat));

    pts.forEach((p, idx) => {
      const star = new THREE.Mesh(
        nodeGeo,
        idx % 2 === 0 ? starMatGold : starMatCyan,
      );
      star.position.set(...p);
      group.add(star);
      stars.push(star);
    });

    const baseX = side * (22 + (i % 3) * 8);
    const baseY = 22 + (i % 3) * 6;
    const z = -15 - i * (span / count);
    group.position.set(baseX, baseY, z);
    group.rotation.y = side * -0.35;
    parent.add(group);

    figures.push({
      group,
      stars,
      baseX,
      baseY,
      z,
      phase: i * 1.3,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const f of figures) {
        f.z += stepZ * 0.25;
        if (f.z > 24) f.z -= span;
        f.group.position.set(f.baseX, f.baseY, f.z);
        for (let s = 0; s < f.stars.length; s++) {
          const twinkle = 0.8 + Math.sin(elapsed * 4.2 + f.phase + s) * 0.35;
          f.stars[s].scale.setScalar(twinkle);
          f.stars[s].rotation.y += dt * 1.8;
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
