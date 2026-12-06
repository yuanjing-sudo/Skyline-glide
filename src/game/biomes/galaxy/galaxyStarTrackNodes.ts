import * as THREE from 'three';

export interface GalaxyStarTrackNodesBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface TrackNodeRig {
  group: THREE.Group;
  z: number;
  astrolabeOuter: THREE.Mesh;
  astrolabeInner: THREE.Mesh;
  lanternStars: THREE.Mesh[];
  phase: number;
}

/**
 * Adds trackside cosmic architecture guiding the player from star to star: golden
 * celestial astrolabe gimbal rings overarching the star route, glowing luminous star
 * pylons hovering beside the track edges, and arched plasma star-tether cables.
 */
export function buildGalaxyStarTrackNodes(
  parent: THREE.Group,
): GalaxyStarTrackNodesBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const nodes: TrackNodeRig[] = [];

  const goldBrassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.75,
    roughness: 0.22,
    metalness: 0.88,
  });

  const starYellowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 1.9,
    roughness: 0.15,
  });

  const cyanTetherMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
  });

  const violetGlowMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });

  const outerGyroGeo = new THREE.TorusGeometry(9.8, 0.16, 8, 42);
  const innerGyroGeo = new THREE.TorusGeometry(8.6, 0.12, 8, 36);
  const runeNodeGeo = new THREE.OctahedronGeometry(0.55, 0);
  const pylonBaseGeo = new THREE.CylinderGeometry(0.45, 0.75, 1.8, 6);
  const starLanternGeo = new THREE.OctahedronGeometry(0.65, 1);
  const tetherArchGeo = new THREE.TorusGeometry(6.8, 0.055, 6, 28, Math.PI);
  const flareSpikeGeo = new THREE.ConeGeometry(0.18, 1.5, 4);

  disposables.push(
    goldBrassMat,
    starYellowMat,
    cyanTetherMat,
    violetGlowMat,
    outerGyroGeo,
    innerGyroGeo,
    runeNodeGeo,
    pylonBaseGeo,
    starLanternGeo,
    tetherArchGeo,
    flareSpikeGeo,
  );

  const count = 6;
  const span = 216;

  for (let i = 0; i < count; i++) {
    const z = -12 - i * (span / count);
    const group = new THREE.Group();

    // 1. Overarching Astrolabe Gimbal Frame above the cosmic route
    const astrolabeOuter = new THREE.Mesh(outerGyroGeo, goldBrassMat);
    astrolabeOuter.position.set(0, 4.2, 0);

    const astrolabeInner = new THREE.Mesh(innerGyroGeo, violetGlowMat);
    astrolabeInner.position.set(0, 4.2, 0);
    astrolabeInner.rotation.y = 0.5;

    // 4 Cardinal Star Jewels studded around Outer Ring
    for (let j = 0; j < 4; j++) {
      const ang = (j / 4) * Math.PI * 2;
      const jewel = new THREE.Mesh(runeNodeGeo, starYellowMat);
      jewel.position.set(Math.cos(ang) * 9.8, Math.sin(ang) * 9.8, 0);
      astrolabeOuter.add(jewel);
    }

    // 2. Luminous Tether Arc connecting left/right star buoys
    const tether = new THREE.Mesh(tetherArchGeo, cyanTetherMat);
    tether.position.set(0, 0.4, 0);
    group.add(astrolabeOuter, astrolabeInner, tether);

    // 3. Flanking Star-Lantern Buoys hovering beside Track Shoulders
    const lanternStars: THREE.Mesh[] = [];
    [-6.6, 6.6].forEach((lx) => {
      const buoy = new THREE.Mesh(pylonBaseGeo, goldBrassMat);
      buoy.position.set(lx, 0.9, 0);
      const starGem = new THREE.Mesh(starLanternGeo, starYellowMat);
      starGem.position.set(lx, 2.55, 0);

      for (let sp = 0; sp < 4; sp++) {
        const spike = new THREE.Mesh(flareSpikeGeo, starYellowMat);
        spike.rotation.z = (sp / 4) * Math.PI * 2;
        starGem.add(spike);
      }

      group.add(buoy, starGem);
      lanternStars.push(starGem);
    });

    group.position.z = z;
    parent.add(group);

    nodes.push({
      group,
      z,
      astrolabeOuter,
      astrolabeInner,
      lanternStars,
      phase: i * 1.1,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const n of nodes) {
        n.z += stepZ;
        if (n.z > 24) n.z -= span;
        n.group.position.z = n.z;

        n.astrolabeOuter.rotation.z += dt * 0.35;
        n.astrolabeInner.rotation.y += dt * 0.72;
        n.astrolabeInner.rotation.x = Math.sin(elapsed * 0.8 + n.phase) * 0.25;

        for (let l = 0; l < n.lanternStars.length; l++) {
          const st = n.lanternStars[l];
          st.rotation.y += dt * 2.1;
          st.position.y = 2.55 + Math.sin(elapsed * 3.1 + n.phase + l) * 0.24;
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
