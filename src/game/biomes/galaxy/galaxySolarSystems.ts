import * as THREE from 'three';
import type {GalaxyTextures} from './galaxyTextures';

export interface GalaxySolarSystemsBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface OrbitingPlanet {
  mesh: THREE.Mesh;
  ring?: THREE.Mesh;
  moon?: THREE.Mesh;
  orbitRadius: number;
  orbitSpeed: number;
  orbitPhase: number;
  tiltY: number;
}

interface SolarSystemRig {
  group: THREE.Group;
  starCore: THREE.Mesh;
  pulsarJets?: THREE.Group;
  planets: OrbitingPlanet[];
  baseX: number;
  baseY: number;
  z: number;
}

/**
 * Constructs miniature Keplerian orbital solar systems and relativistic pulsars floating
 * in deep space alongside the star track—complete with glowing orbital LineLoop trajectories,
 * orbiting exoplanets with tiny moons, Saturnian ice rings, and spinning polar pulsar jets.
 */
export function buildGalaxySolarSystems(
  parent: THREE.Group,
  textures: GalaxyTextures,
): GalaxySolarSystemsBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const systems: SolarSystemRig[] = [];

  const sphereGeo = new THREE.SphereGeometry(1, 22, 18);
  const ringGeo = new THREE.RingGeometry(1.38, 2.25, 36);
  ringGeo.rotateX(Math.PI / 2.2);
  const coronaGeo = new THREE.SphereGeometry(1.32, 16, 12);
  const jetConeGeo = new THREE.ConeGeometry(0.45, 11.5, 12, 1, true);
  jetConeGeo.translate(0, 5.75, 0);

  const ringMat = new THREE.MeshBasicMaterial({
    map: textures.ringMaps[0],
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });

  const orbitLineMat = new THREE.LineBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.34,
  });

  const jetMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  disposables.push(
    sphereGeo,
    ringGeo,
    coronaGeo,
    jetConeGeo,
    ringMat,
    orbitLineMat,
    jetMat,
  );

  function buildOrbitLoopGeometry(radius: number): THREE.BufferGeometry {
    const pts: THREE.Vector3[] = [];
    const segs = 48;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    disposables.push(geo);
    return geo;
  }

  const systemSpecs = [
    {x: -38, y: 18, z: -55, starTex: 0, starR: 3.1, isPulsar: false, tiltZ: 0.24},
    {x: 42, y: 24, z: -98, starTex: 1, starR: 2.6, isPulsar: true, tiltZ: -0.36},
    {x: -44, y: 14, z: -145, starTex: 2, starR: 3.4, isPulsar: false, tiltZ: 0.18},
    {x: 38, y: 16, z: -182, starTex: 3, starR: 2.8, isPulsar: true, tiltZ: -0.22},
  ];

  systemSpecs.forEach((spec, sIdx) => {
    const group = new THREE.Group();
    const sMap = textures.starMaps[spec.starTex % textures.starMaps.length];
    const starMat = new THREE.MeshStandardMaterial({
      map: sMap,
      emissive: 0xffffff,
      emissiveMap: sMap,
      emissiveIntensity: 1.4,
      roughness: 0.18,
    });
    const coronaMat = new THREE.MeshBasicMaterial({
      color: spec.isPulsar ? 0x38bdf8 : 0xfde047,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(starMat, coronaMat);

    const starCore = new THREE.Mesh(sphereGeo, starMat);
    starCore.scale.setScalar(spec.starR);
    const corona = new THREE.Mesh(coronaGeo, coronaMat);
    corona.scale.setScalar(spec.starR);
    group.add(starCore, corona);

    let pulsarJets: THREE.Group | undefined;
    if (spec.isPulsar) {
      pulsarJets = new THREE.Group();
      const topJet = new THREE.Mesh(jetConeGeo, jetMat);
      const botJet = new THREE.Mesh(jetConeGeo, jetMat);
      botJet.rotation.z = Math.PI;
      pulsarJets.add(topJet, botJet);
      pulsarJets.rotation.z = 0.42;
      group.add(pulsarJets);
    }

    const planets: OrbitingPlanet[] = [];
    for (let p = 0; p < 3; p++) {
      const orbitR = spec.starR * (2.2 + p * 1.45);
      const orbitLoop = new THREE.LineLoop(
        buildOrbitLoopGeometry(orbitR),
        orbitLineMat,
      );
      group.add(orbitLoop);

      const pMap = textures.planetMaps[(sIdx + p) % textures.planetMaps.length];
      const pMat = new THREE.MeshStandardMaterial({
        map: pMap,
        roughness: 0.62,
        metalness: 0.08,
      });
      disposables.push(pMat);

      const planet = new THREE.Mesh(sphereGeo, pMat);
      const pRadius = 0.65 + (p % 2) * 0.42;
      planet.scale.setScalar(pRadius);
      group.add(planet);

      let ring: THREE.Mesh | undefined;
      if (p === 1) {
        ring = new THREE.Mesh(ringGeo, ringMat);
        ring.scale.setScalar(pRadius);
        group.add(ring);
      }

      let moon: THREE.Mesh | undefined;
      if (p === 2) {
        moon = new THREE.Mesh(sphereGeo, pMat);
        moon.scale.setScalar(0.24);
        group.add(moon);
      }

      planets.push({
        mesh: planet,
        ring,
        moon,
        orbitRadius: orbitR,
        orbitSpeed: (0.75 - p * 0.18) * (sIdx % 2 === 0 ? 1 : -1),
        orbitPhase: p * 2.1 + sIdx,
        tiltY: (p - 1) * 0.25,
      });
    }

    group.rotation.z = spec.tiltZ;
    group.position.set(spec.x, spec.y, spec.z);
    parent.add(group);
    systems.push({
      group,
      starCore,
      pulsarJets,
      planets,
      baseX: spec.x,
      baseY: spec.y,
      z: spec.z,
    });
  });

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      for (const sys of systems) {
        sys.z += forwardSpeed * 0.16 * dt;
        if (sys.z > 20) sys.z -= 210;
        sys.group.position.set(sys.baseX, sys.baseY, sys.z);
        sys.starCore.rotation.y += dt * 0.35;

        if (sys.pulsarJets) {
          sys.pulsarJets.rotation.y += dt * 3.8;
        }

        for (const pl of sys.planets) {
          const ang = elapsed * pl.orbitSpeed + pl.orbitPhase;
          const px = Math.cos(ang) * pl.orbitRadius;
          const pz = Math.sin(ang) * pl.orbitRadius;
          const py = Math.sin(ang) * pl.tiltY;
          pl.mesh.position.set(px, py, pz);
          pl.mesh.rotation.y += dt * 0.85;
          if (pl.ring) {
            pl.ring.position.set(px, py, pz);
          }
          if (pl.moon) {
            const mAng = elapsed * 2.6 + pl.orbitPhase;
            pl.moon.position.set(
              px + Math.cos(mAng) * 1.45,
              py + 0.25,
              pz + Math.sin(mAng) * 1.45,
            );
          }
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
