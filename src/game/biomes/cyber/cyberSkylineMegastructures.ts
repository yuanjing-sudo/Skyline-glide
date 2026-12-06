import * as THREE from 'three';
import type {CyberBiomeTextures} from './cyberTextures';

export interface CyberMegastructuresBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

/**
 * Adds distant multi-tiered futuristic megastructures (arcology pyramids,
 * floating orbital torus halos, twin spire needles, and rooftop server farms)
 * along the deep urban horizon of Biome 01.
 */
export function buildCyberMegastructures(
  parent: THREE.Group,
  textures: CyberBiomeTextures,
): CyberMegastructuresBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const megaSlots: Array<{group: THREE.Group; z: number}> = [];
  const orbitalHalos: THREE.Mesh[] = [];
  const floatingElevators: Array<{mesh: THREE.Mesh; baseY: number; phase: number}> = [];
  const scannerBeams: Array<{mesh: THREE.Mesh; phase: number}> = [];

  const shellMat = new THREE.MeshStandardMaterial({
    map: textures.metalCladdingMap,
    roughnessMap: textures.metalRoughnessMap,
    roughness: 0.42,
    metalness: 0.82,
  });

  const towerGlassMat = new THREE.MeshStandardMaterial({
    map: textures.facadeMaps[0],
    emissive: 0xffffff,
    emissiveMap: textures.facadeEmissiveMaps[0],
    emissiveIntensity: 0.8,
    roughness: 0.25,
    metalness: 0.6,
  });

  const towerGoldMat = new THREE.MeshStandardMaterial({
    map: textures.facadeMaps[1],
    emissive: 0xffffff,
    emissiveMap: textures.facadeEmissiveMaps[1],
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.6,
  });

  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  const amberGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });

  const holoHaloMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
  });

  const scanConeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Shared arcology geometry parts
  const pyramidTier1Geo = new THREE.CylinderGeometry(11, 15, 22, 4);
  pyramidTier1Geo.rotateY(Math.PI / 4);
  const pyramidTier2Geo = new THREE.CylinderGeometry(7.2, 10.6, 20, 4);
  pyramidTier2Geo.rotateY(Math.PI / 4);
  const pyramidTier3Geo = new THREE.CylinderGeometry(3.4, 6.8, 18, 4);
  pyramidTier3Geo.rotateY(Math.PI / 4);
  const pyramidCapGeo = new THREE.ConeGeometry(3.4, 14, 4);
  pyramidCapGeo.rotateY(Math.PI / 4);

  const haloGeo = new THREE.TorusGeometry(9.5, 0.36, 10, 40);
  haloGeo.rotateX(Math.PI / 2);
  const ringSliceGeo = new THREE.RingGeometry(10.8, 12.2, 32);
  ringSliceGeo.rotateX(Math.PI / 2);

  const buttressRibGeo = new THREE.BoxGeometry(1.1, 44, 1.8);
  const elevatorCarGeo = new THREE.BoxGeometry(1.6, 2.8, 1.4);
  const serverRackGeo = new THREE.BoxGeometry(1.2, 3.4, 2.2);
  const needleShaftGeo = new THREE.CylinderGeometry(0.8, 2.6, 56, 8);
  const dishRingGeo = new THREE.TorusGeometry(4.2, 0.52, 8, 24);
  dishRingGeo.rotateX(Math.PI / 2);
  const beamGeo = new THREE.ConeGeometry(4.2, 38, 12, 1, true);
  beamGeo.translate(0, 19, 0);

  disposables.push(
    shellMat,
    towerGlassMat,
    towerGoldMat,
    cyanGlowMat,
    amberGlowMat,
    holoHaloMat,
    scanConeMat,
    pyramidTier1Geo,
    pyramidTier2Geo,
    pyramidTier3Geo,
    pyramidCapGeo,
    haloGeo,
    ringSliceGeo,
    buttressRibGeo,
    elevatorCarGeo,
    serverRackGeo,
    needleShaftGeo,
    dishRingGeo,
    beamGeo,
  );

  const buildArcologyPyramid = (side: number, idx: number): THREE.Group => {
    const g = new THREE.Group();
    const glowMat = idx % 2 === 0 ? cyanGlowMat : amberGlowMat;
    const skinMat = idx % 2 === 0 ? towerGlassMat : towerGoldMat;

    const t1 = new THREE.Mesh(pyramidTier1Geo, skinMat);
    t1.position.y = 11;
    const t2 = new THREE.Mesh(pyramidTier2Geo, shellMat);
    t2.position.y = 31;
    const t3 = new THREE.Mesh(pyramidTier3Geo, skinMat);
    t3.position.y = 49;
    const cap = new THREE.Mesh(pyramidCapGeo, glowMat);
    cap.position.y = 65;

    g.add(t1, t2, t3, cap);

    // 4 Corner diagonal flying buttress spines
    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sz) => {
        const rib = new THREE.Mesh(buttressRibGeo, shellMat);
        rib.position.set(sx * 7.8, 22, sz * 7.8);
        rib.rotation.z = sx * 0.16;
        rib.rotation.x = -sz * 0.16;
        g.add(rib);
      });
    });

    // Floating holographic telemetry ring orbiting the summit
    const halo = new THREE.Mesh(haloGeo, glowMat);
    halo.position.y = 56;
    g.add(halo);
    orbitalHalos.push(halo);

    const holoDisc = new THREE.Mesh(ringSliceGeo, holoHaloMat);
    holoDisc.position.y = 56;
    g.add(holoDisc);

    // Exterior glass express elevator capsule
    const car = new THREE.Mesh(elevatorCarGeo, glowMat);
    car.position.set(-side * 8.4, 24, 0);
    g.add(car);
    floatingElevators.push({
      mesh: car,
      baseY: 28,
      phase: idx * 1.3,
    });

    // Rooftop server rack bank on terrace ledge
    for (let r = -2; r <= 2; r++) {
      const rack = new THREE.Mesh(serverRackGeo, shellMat);
      rack.position.set(r * 2.2, 23.7, -side * 7.5);
      g.add(rack);
    }

    return g;
  };

  const buildSpaceNeedleSpire = (idx: number): THREE.Group => {
    const g = new THREE.Group();
    const glowMat = idx % 2 === 0 ? amberGlowMat : cyanGlowMat;

    const shaft = new THREE.Mesh(needleShaftGeo, shellMat);
    shaft.position.y = 28;
    g.add(shaft);

    // Observation saucer pod near upper third
    const saucerOuter = new THREE.Mesh(dishRingGeo, glowMat);
    saucerOuter.position.y = 44;
    const saucerInnerGeo = new THREE.CylinderGeometry(3.8, 2.4, 3.2, 16);
    disposables.push(saucerInnerGeo);
    const saucerInner = new THREE.Mesh(saucerInnerGeo, towerGlassMat);
    saucerInner.position.y = 44;
    g.add(saucerOuter, saucerInner);

    // Upper rotating halo + sky scanner beam
    const halo = new THREE.Mesh(haloGeo, glowMat);
    halo.scale.setScalar(0.65);
    halo.position.y = 52;
    g.add(halo);
    orbitalHalos.push(halo);

    const beam = new THREE.Mesh(beamGeo, scanConeMat);
    beam.position.y = 56;
    beam.rotation.z = 0.25;
    g.add(beam);
    scannerBeams.push({mesh: beam, phase: idx * 2.1});

    return g;
  };

  for (let i = 0; i < 6; i++) {
    const slot = new THREE.Group();
    const z = -10 - i * 38;

    [-1, 1].forEach((side, sIdx) => {
      const x = side * (48 + (i % 3) * 8);
      const structure =
        (i + sIdx) % 2 === 0
          ? buildArcologyPyramid(side, i + sIdx)
          : buildSpaceNeedleSpire(i + sIdx);
      structure.position.set(x, -20, (i % 2 === 0 ? -1 : 1) * 6);
      slot.add(structure);
    });

    slot.position.z = z;
    parent.add(slot);
    megaSlots.push({group: slot, z});
  }

  return {
    update: (dt, elapsed, forwardSpeed) => {
      const stepZ = forwardSpeed * 0.62 * dt;
      const span = 6 * 38;
      for (const s of megaSlots) {
        s.z += stepZ;
        if (s.z > 30) s.z -= span;
        s.group.position.z = s.z;
      }

      for (let i = 0; i < orbitalHalos.length; i++) {
        const h = orbitalHalos[i];
        h.rotation.y += dt * (i % 2 === 0 ? 1.1 : -1.4);
        h.rotation.x = Math.PI / 2 + Math.sin(elapsed * 0.9 + i) * 0.14;
      }

      for (const e of floatingElevators) {
        e.mesh.position.y = e.baseY + Math.sin(elapsed * 0.8 + e.phase) * 16;
      }

      for (const b of scannerBeams) {
        b.mesh.rotation.y = elapsed * 0.9 + b.phase;
        b.mesh.rotation.z = 0.28 + Math.sin(elapsed * 0.7 + b.phase) * 0.18;
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
