import * as THREE from 'three';
import type {SewerTextures} from './sewerTextures';

export interface SewerReactorsBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface ReactorStation {
  group: THREE.Group;
  z: number;
  side: number;
  rotorHelix: THREE.Group;
  gaugeNeedle: THREE.Mesh;
  coilArcs: THREE.Mesh[];
  bubbles: Array<{mesh: THREE.Mesh; baseY: number; speed: number; phase: number}>;
  phase: number;
}

/**
 * Constructs alchemical potion centrifuges and bubbling slime distillation reactors
 * set along the sewer walkway shoulders—complete with copper pressure manifolds,
 * oscillating pressure dial gauges, spinning internal agitators, and rising bubbles.
 */
export function buildSewerAlchemicalReactors(
  parent: THREE.Group,
  textures: SewerTextures,
  isSoftwareGl: boolean,
): SewerReactorsBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const stations: ReactorStation[] = [];

  const copperMat = new THREE.MeshStandardMaterial({
    map: textures.rustyPipeMap,
    color: 0xb45309,
    roughness: 0.48,
    metalness: 0.72,
  });

  const castIronMat = new THREE.MeshStandardMaterial({
    color: 0x1e2923,
    roughness: 0.72,
    metalness: 0.65,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcffafe,
    transparent: true,
    opacity: isSoftwareGl ? 0.44 : 0.36,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 0.85,
  });

  const dialFaceMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });

  const hazardMat = new THREE.MeshStandardMaterial({
    map: textures.hazardPlateMap,
    roughness: 0.58,
    metalness: 0.45,
  });

  const potionHexes = [0x10b981, 0xa855f7, 0x3b82f6, 0xef4444, 0xf59e0b];
  const liquidMats = potionHexes.map((hex) => {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 1.45,
      roughness: 0.18,
    });
    disposables.push(m);
    return m;
  });

  const plinthGeo = new THREE.BoxGeometry(2.8, 0.75, 3.2);
  const tankCapGeo = new THREE.CylinderGeometry(1.18, 1.24, 0.45, 16);
  const glassDrumGeo = new THREE.CylinderGeometry(1.06, 1.06, 3.6, 16);
  const liquidCoreGeo = new THREE.CylinderGeometry(0.84, 0.84, 3.1, 14);
  const rodGeo = new THREE.CylinderGeometry(0.09, 0.09, 3.4, 8);
  const paddleGeo = new THREE.BoxGeometry(1.35, 0.18, 0.22);
  const ringCoilGeo = new THREE.TorusGeometry(1.22, 0.075, 8, 22);
  ringCoilGeo.rotateX(Math.PI / 2);
  const conduitPipeGeo = new THREE.CylinderGeometry(0.18, 0.18, 4.4, 8);
  const elbowGeo = new THREE.TorusGeometry(0.45, 0.18, 8, 12, Math.PI / 2);
  const gaugeDrumGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.16, 14);
  gaugeDrumGeo.rotateZ(Math.PI / 2);
  const gaugeFaceGeo = new THREE.CircleGeometry(0.3, 14);
  const needleGeo = new THREE.BoxGeometry(0.04, 0.24, 0.04);
  const bubbleGeo = new THREE.SphereGeometry(0.14, 8, 6);

  disposables.push(
    copperMat,
    castIronMat,
    glassMat,
    dialFaceMat,
    hazardMat,
    plinthGeo,
    tankCapGeo,
    glassDrumGeo,
    liquidCoreGeo,
    rodGeo,
    paddleGeo,
    ringCoilGeo,
    conduitPipeGeo,
    elbowGeo,
    gaugeDrumGeo,
    gaugeFaceGeo,
    needleGeo,
    bubbleGeo,
  );

  const count = 8;
  const span = 208;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -6 - i * (span / count);
    const group = new THREE.Group();
    const rx = side * 7.25;
    const lMat = liquidMats[i % liquidMats.length];

    // Plinth & Reactor Base
    const plinth = new THREE.Mesh(plinthGeo, hazardMat);
    plinth.position.set(rx, 0.38, 0);
    const botCap = new THREE.Mesh(tankCapGeo, castIronMat);
    botCap.position.set(rx, 0.96, 0);
    const topCap = new THREE.Mesh(tankCapGeo, castIronMat);
    topCap.position.set(rx, 4.95, 0);

    // Glass Vat & Swirling Potion Column
    const glassDrum = new THREE.Mesh(glassDrumGeo, glassMat);
    glassDrum.position.set(rx, 2.95, 0);
    const liquidCore = new THREE.Mesh(liquidCoreGeo, lMat);
    liquidCore.position.set(rx, 2.85, 0);

    group.add(plinth, botCap, topCap, glassDrum, liquidCore);

    // Spinning Internal Helix Agitator
    const rotorHelix = new THREE.Group();
    rotorHelix.position.set(rx, 2.95, 0);
    const shaft = new THREE.Mesh(rodGeo, copperMat);
    rotorHelix.add(shaft);
    for (let p = 0; p < 4; p++) {
      const paddle = new THREE.Mesh(paddleGeo, copperMat);
      paddle.position.y = -1.1 + p * 0.72;
      paddle.rotation.y = (p * Math.PI) / 4;
      rotorHelix.add(paddle);
    }
    group.add(rotorHelix);

    // External Energized Induction Coils
    const coilArcs: THREE.Mesh[] = [];
    for (let c = 0; c < 3; c++) {
      const coil = new THREE.Mesh(ringCoilGeo, lMat);
      coil.position.set(rx, 1.85 + c * 1.1, 0);
      group.add(coil);
      coilArcs.push(coil);
    }

    // Copper Intake & Exhaust Manifolds + Valve Elbows
    [-1.15, 1.15].forEach((pz) => {
      const pipe = new THREE.Mesh(conduitPipeGeo, copperMat);
      pipe.position.set(rx + side * 0.9, 2.9, pz);
      const elbow = new THREE.Mesh(elbowGeo, copperMat);
      elbow.position.set(rx + side * 0.45, 5.1, pz);
      group.add(pipe, elbow);
    });

    // Analog Pressure Dial Gauge facing track
    const gX = rx - side * 1.25;
    const gY = 1.95;
    const gDrum = new THREE.Mesh(gaugeDrumGeo, copperMat);
    gDrum.position.set(gX, gY, 0.85);
    const gFace = new THREE.Mesh(gaugeFaceGeo, dialFaceMat);
    gFace.position.set(gX - side * 0.09, gY, 0.85);
    gFace.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

    const gaugeNeedle = new THREE.Mesh(needleGeo, castIronMat);
    gaugeNeedle.position.set(gX - side * 0.11, gY, 0.85);
    group.add(gDrum, gFace, gaugeNeedle);

    // Rising Bubbles inside Vat
    const bubbles: ReactorStation['bubbles'] = [];
    for (let b = 0; b < 5; b++) {
      const bubble = new THREE.Mesh(bubbleGeo, lMat);
      const ang = (b / 5) * Math.PI * 2;
      const baseY = 1.45 + b * 0.55;
      bubble.position.set(
        rx + Math.cos(ang) * 0.62,
        baseY,
        Math.sin(ang) * 0.62,
      );
      group.add(bubble);
      bubbles.push({
        mesh: bubble,
        baseY,
        speed: 1.1 + (b % 3) * 0.45,
        phase: b * 1.1,
      });
    }

    group.position.z = z;
    parent.add(group);
    stations.push({
      group,
      z,
      side,
      rotorHelix,
      gaugeNeedle,
      coilArcs,
      bubbles,
      phase: i * 1.15,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const s of stations) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;

        s.rotorHelix.rotation.y += dt * 3.8 * s.side;
        s.gaugeNeedle.rotation.x =
          Math.sin(elapsed * 5.2 + s.phase) * 0.95;

        for (let c = 0; c < s.coilArcs.length; c++) {
          const pulse = 0.96 + Math.sin(elapsed * 4.5 + s.phase + c) * 0.06;
          s.coilArcs[c].scale.set(pulse, pulse, 1);
        }

        for (const bub of s.bubbles) {
          const cycle = ((elapsed * bub.speed + bub.phase) % 2.9) / 2.9;
          bub.mesh.position.y = 1.4 + cycle * 3.1;
          const bScale = Math.sin(cycle * Math.PI) * 1.15;
          bub.mesh.scale.setScalar(Math.max(0.15, bScale));
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
