import * as THREE from 'three';
import {
  createHoloShieldMaterial,
  createPlasmaExhaustMaterial,
} from '../shaders/cyberShaders';
import {getChassisSpec} from '../systems/boardsCatalog';
import type {EmblemTextureBundle} from '../textures/emblemTextures';
import type {DeckChassisId} from '../types';
import type {WorldMaterials} from './sharedMaterials';

export interface SkaterRig {
  root: THREE.Group;
  boardGroup: THREE.Group;
  deckMount: THREE.Group;
  riderGroup: THREE.Group;
  torsoGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  legsGroup: THREE.Group;
  scarfSegments: THREE.Mesh[];
  thrusterCones: THREE.Mesh[];
  plasmaMaterial: THREE.ShaderMaterial;
  shieldMesh: THREE.Mesh;
  shieldMaterial: THREE.ShaderMaterial;
  magnetRingMesh: THREE.Mesh;
  contactShadow: THREE.Mesh;
  rebuildChassis: (chassisId: DeckChassisId) => void;
  dispose: () => void;
}

function buildDeckChassisGroup(
  chassisId: DeckChassisId,
  mats: WorldMaterials,
  plasmaMaterial: THREE.ShaderMaterial,
): {
  group: THREE.Group;
  thrusterCones: THREE.Mesh[];
  disposables: THREE.BufferGeometry[];
} {
  const spec = getChassisSpec(chassisId);
  const group = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];
  const thrusterCones: THREE.Mesh[] = [];

  const halfW = spec.deckWidth * 0.5;
  const halfL = spec.deckLength * 0.5;

  // Custom beveled deck silhouette per chassis type
  const shape = new THREE.Shape();
  if (spec.finStyle === 'split') {
    // Forked twin-nose stealth silhouette
    shape.moveTo(-halfW * 0.85, -halfL);
    shape.lineTo(-halfW * 0.25, -halfL * 0.72);
    shape.lineTo(0, -halfL * 0.9);
    shape.lineTo(halfW * 0.25, -halfL * 0.72);
    shape.lineTo(halfW * 0.85, -halfL);
    shape.lineTo(halfW, 0);
    shape.lineTo(halfW * 0.85, halfL * 0.82);
    shape.quadraticCurveTo(0, halfL * 1.06, -halfW * 0.85, halfL * 0.82);
    shape.lineTo(-halfW, 0);
    shape.closePath();
  } else if (spec.finStyle === 'delta' || spec.finStyle === 'blade') {
    // Aggressive angled wedge deck
    shape.moveTo(-halfW * 0.72, -halfL);
    shape.quadraticCurveTo(0, -halfL * 1.12, halfW * 0.72, -halfL);
    shape.lineTo(halfW * 1.04, 0.15);
    shape.lineTo(halfW * 0.88, halfL * 0.9);
    shape.quadraticCurveTo(0, halfL * 1.02, -halfW * 0.88, halfL * 0.9);
    shape.lineTo(-halfW * 1.04, 0.15);
    shape.closePath();
  } else {
    // Classic curved high-speed hover deck
    shape.moveTo(-halfW * 0.82, -halfL * 0.85);
    shape.quadraticCurveTo(0, -halfL * 1.08, halfW * 0.82, -halfL * 0.85);
    shape.lineTo(halfW, 0);
    shape.lineTo(halfW * 0.84, halfL * 0.85);
    shape.quadraticCurveTo(0, halfL * 1.08, -halfW * 0.84, halfL * 0.85);
    shape.lineTo(-halfW, 0);
    shape.closePath();
  }

  const deckGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  deckGeo.rotateX(Math.PI / 2);
  disposables.push(deckGeo);

  const deckMesh = new THREE.Mesh(deckGeo, mats.carbonMat);
  deckMesh.castShadow = true;
  group.add(deckMesh);

  // Top Livery Graphic Plate
  const topPlateGeo = new THREE.PlaneGeometry(spec.deckWidth * 0.82, spec.deckLength * 0.82);
  topPlateGeo.rotateX(-Math.PI / 2);
  disposables.push(topPlateGeo);
  const topPlate = new THREE.Mesh(topPlateGeo, mats.deckSurfaceMat);
  topPlate.position.y = 0.022;
  group.add(topPlate);

  // Titanium side armor rails
  const railGeo = new THREE.BoxGeometry(0.05, 0.05, spec.deckLength * 0.76);
  disposables.push(railGeo);
  [-halfW - 0.01, halfW + 0.01].forEach((rx) => {
    const rail = new THREE.Mesh(railGeo, mats.titaniumMat);
    rail.position.set(rx, -0.02, 0);
    group.add(rail);
  });

  // Glowing neon underglow trim strips
  const glowRailGeo = new THREE.BoxGeometry(0.03, 0.028, spec.deckLength * 0.7);
  disposables.push(glowRailGeo);
  [-halfW * 0.78, halfW * 0.78].forEach((gx) => {
    const strip = new THREE.Mesh(glowRailGeo, mats.boardGlowMat);
    strip.position.set(gx, -0.065, 0);
    group.add(strip);
  });

  // Front LED Headlight bar
  const noseLightGeo = new THREE.BoxGeometry(spec.deckWidth * 0.56, 0.036, 0.065);
  disposables.push(noseLightGeo);
  const noseLight = new THREE.Mesh(noseLightGeo, mats.boardGlowMat);
  noseLight.position.set(0, -0.02, -halfL + 0.04);
  group.add(noseLight);

  // Underside anti-gravity repulsor discs
  const discGeo = new THREE.CylinderGeometry(0.16, 0.19, 0.045, 16);
  disposables.push(discGeo);
  [-halfL * 0.5, halfL * 0.45].forEach((dz) => {
    const disc = new THREE.Mesh(discGeo, mats.titaniumMat);
    disc.position.set(0, -0.085, dz);
    group.add(disc);
    const coilGeo = new THREE.TorusGeometry(0.14, 0.018, 6, 16);
    coilGeo.rotateX(Math.PI / 2);
    disposables.push(coilGeo);
    const coil = new THREE.Mesh(coilGeo, mats.boardGlowMat);
    coil.position.set(0, -0.105, dz);
    group.add(coil);
  });

  // Stabilizer tail fins
  const finGeo = new THREE.BoxGeometry(0.035, 0.14, 0.34);
  disposables.push(finGeo);
  if (spec.finStyle === 'orbital') {
    const haloGeo = new THREE.TorusGeometry(0.28, 0.022, 8, 22);
    haloGeo.rotateX(Math.PI / 2);
    disposables.push(haloGeo);
    const halo = new THREE.Mesh(haloGeo, mats.boardGlowMat);
    halo.position.set(0, -0.04, halfL * 0.68);
    group.add(halo);
  } else {
    [-halfW * 0.65, halfW * 0.65].forEach((fx, idx) => {
      const fin = new THREE.Mesh(finGeo, mats.titaniumMat);
      fin.position.set(fx, -0.04, halfL * 0.55);
      fin.rotation.z = idx === 0 ? 0.35 : -0.35;
      group.add(fin);
    });
  }

  // Thruster Pods + Plasma Cones (2, 3, or 4 thrusters)
  const podGeo = new THREE.CylinderGeometry(0.075, 0.095, 0.28, 12);
  podGeo.rotateX(Math.PI / 2);
  const coneGeo = new THREE.ConeGeometry(0.078, 0.62, 12, 1, true);
  coneGeo.rotateX(Math.PI / 2);
  disposables.push(podGeo, coneGeo);

  const offsets =
    spec.thrusterCount === 2
      ? [-0.14, 0.14]
      : spec.thrusterCount === 3
        ? [-0.18, 0, 0.18]
        : [-0.21, -0.07, 0.07, 0.21];

  offsets.forEach((tx, idx) => {
    const pod = new THREE.Mesh(podGeo, mats.titaniumMat);
    const yOff = spec.thrusterCount === 3 && idx === 1 ? -0.13 : -0.09;
    pod.position.set(tx, yOff, halfL * 0.72);
    group.add(pod);

    const cone = new THREE.Mesh(coneGeo, plasmaMaterial);
    cone.position.set(tx, yOff, halfL * 0.72 + 0.42);
    group.add(cone);
    thrusterCones.push(cone);
  });

  return {group, thrusterCones, disposables};
}

export function createSkaterRig(
  mats: WorldMaterials,
  emblemTex: EmblemTextureBundle,
  initialChassis: DeckChassisId,
): SkaterRig {
  const root = new THREE.Group();
  const rigDisposables: Array<{dispose: () => void}> = [];

  // Ground contact shadow
  const shadowGeo = new THREE.PlaneGeometry(2.1, 3.0);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: emblemTex.contactShadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });
  rigDisposables.push(shadowGeo, shadowMat);
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  // Hover-Skateboard container
  const boardGroup = new THREE.Group();
  boardGroup.position.y = 0.25;
  root.add(boardGroup);

  const deckMount = new THREE.Group();
  boardGroup.add(deckMount);

  const plasmaMaterial = createPlasmaExhaustMaterial();
  rigDisposables.push(plasmaMaterial);

  let chassisDisposables: THREE.BufferGeometry[] = [];
  let thrusterCones: THREE.Mesh[] = [];

  const mountChassis = (chassisId: DeckChassisId) => {
    while (deckMount.children.length > 0) {
      deckMount.remove(deckMount.children[0]);
    }
    chassisDisposables.forEach((g) => g.dispose());
    const built = buildDeckChassisGroup(chassisId, mats, plasmaMaterial);
    deckMount.add(built.group);
    thrusterCones = built.thrusterCones;
    chassisDisposables = built.disposables;
  };

  mountChassis(initialChassis);

  // Articulated Cyber Skater
  const riderGroup = new THREE.Group();
  riderGroup.position.y = 0.04;
  boardGroup.add(riderGroup);

  const legsGroup = new THREE.Group();
  riderGroup.add(legsGroup);

  const thighGeo = new THREE.CapsuleGeometry(0.085, 0.26, 6, 10);
  const shinGeo = new THREE.CapsuleGeometry(0.072, 0.24, 6, 10);
  const kneePadGeo = new THREE.BoxGeometry(0.14, 0.11, 0.14);
  const bootGeo = new THREE.BoxGeometry(0.16, 0.12, 0.3);
  rigDisposables.push(thighGeo, shinGeo, kneePadGeo, bootGeo);

  // Front & back articulated legs in athletic skate stance
  [
    {x: -0.07, z: -0.34, rotZ: -0.09, yaw: 0.32, tilt: -0.22},
    {x: 0.08, z: 0.33, rotZ: 0.09, yaw: 0.48, tilt: 0.24},
  ].forEach((leg) => {
    const legAssembly = new THREE.Group();
    legAssembly.position.set(leg.x, 0, leg.z);

    const boot = new THREE.Mesh(bootGeo, mats.titaniumMat);
    boot.position.set(0, 0.07, 0);
    boot.rotation.y = leg.yaw;
    boot.castShadow = true;

    const shin = new THREE.Mesh(shinGeo, mats.suitMat);
    shin.position.set(0, 0.25, 0);
    shin.rotation.set(leg.tilt * 0.5, 0, leg.rotZ);
    shin.castShadow = true;

    const kneePad = new THREE.Mesh(kneePadGeo, mats.titaniumMat);
    kneePad.position.set(0, 0.4, leg.tilt * 0.15);

    const thigh = new THREE.Mesh(thighGeo, mats.suitMat);
    thigh.position.set(0, 0.55, -leg.tilt * 0.12);
    thigh.rotation.set(-leg.tilt * 0.6, 0, -leg.rotZ * 0.4);
    thigh.castShadow = true;

    legAssembly.add(boot, shin, kneePad, thigh);
    legsGroup.add(legAssembly);
  });

  // Torso, Armor Jacket, Spine Core, Helmet & Scarf
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.65, 0);
  torsoGroup.rotation.y = 0.36;
  riderGroup.add(torsoGroup);

  const torsoGeo = new THREE.BoxGeometry(0.42, 0.56, 0.24);
  const shoulderGeo = new THREE.BoxGeometry(0.54, 0.14, 0.26);
  const packGeo = new THREE.BoxGeometry(0.22, 0.34, 0.13);
  const packGlowGeo = new THREE.BoxGeometry(0.08, 0.24, 0.05);
  const helmetGeo = new THREE.SphereGeometry(0.19, 16, 14);
  const crestGeo = new THREE.BoxGeometry(0.06, 0.09, 0.28);
  const visorGeo = new THREE.CylinderGeometry(
    0.196,
    0.196,
    0.12,
    16,
    1,
    true,
    Math.PI * 0.68,
    Math.PI * 0.64,
  );
  rigDisposables.push(
    torsoGeo,
    shoulderGeo,
    packGeo,
    packGlowGeo,
    helmetGeo,
    crestGeo,
    visorGeo,
  );

  const torsoMesh = new THREE.Mesh(torsoGeo, mats.jacketMat);
  torsoMesh.position.y = 0.28;
  torsoMesh.castShadow = true;

  const shoulders = new THREE.Mesh(shoulderGeo, mats.titaniumMat);
  shoulders.position.y = 0.5;
  shoulders.castShadow = true;

  const packMesh = new THREE.Mesh(packGeo, mats.titaniumMat);
  packMesh.position.set(0, 0.3, 0.17);
  const packGlow = new THREE.Mesh(packGlowGeo, mats.boardGlowMat);
  packGlow.position.set(0, 0.3, 0.23);

  const helmetMesh = new THREE.Mesh(helmetGeo, mats.titaniumMat);
  helmetMesh.position.set(0, 0.74, -0.02);
  helmetMesh.castShadow = true;

  const crestMesh = new THREE.Mesh(crestGeo, mats.boardGlowMat);
  crestMesh.position.set(0, 0.91, 0.01);

  const visorMesh = new THREE.Mesh(visorGeo, mats.visorMat);
  visorMesh.position.set(0, 0.74, -0.02);
  visorMesh.rotation.y = Math.PI;

  torsoGroup.add(
    torsoMesh,
    shoulders,
    packMesh,
    packGlow,
    helmetMesh,
    crestMesh,
    visorMesh,
  );

  // Flowing 5-segment Cyber Scarf trailing behind rider
  const scarfSegments: THREE.Mesh[] = [];
  const scarfSegGeo = new THREE.BoxGeometry(0.18, 0.03, 0.24);
  rigDisposables.push(scarfSegGeo);
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(scarfSegGeo, mats.scarfMat);
    seg.position.set(0, 0.56 - i * 0.03, 0.22 + i * 0.22);
    torsoGroup.add(seg);
    scarfSegments.push(seg);
  }

  // Articulated Arms
  const upperArmGeo = new THREE.CapsuleGeometry(0.064, 0.24, 6, 8);
  const forearmGeo = new THREE.CapsuleGeometry(0.056, 0.22, 6, 8);
  const wristGlowGeo = new THREE.TorusGeometry(0.062, 0.014, 6, 12);
  wristGlowGeo.rotateX(Math.PI / 2);
  rigDisposables.push(upperArmGeo, forearmGeo, wristGlowGeo);

  const buildArm = (xOffset: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 0.5, 0);
    const upper = new THREE.Mesh(upperArmGeo, mats.suitMat);
    upper.position.y = -0.14;
    const fore = new THREE.Mesh(forearmGeo, mats.jacketMat);
    fore.position.set(0, -0.34, -0.06);
    fore.rotation.x = -0.35;
    const cuff = new THREE.Mesh(wristGlowGeo, mats.boardGlowMat);
    cuff.position.set(0, -0.44, -0.11);
    arm.add(upper, fore, cuff);
    torsoGroup.add(arm);
    return arm;
  };

  const leftArm = buildArm(-0.28);
  leftArm.rotation.z = 0.45;
  const rightArm = buildArm(0.28);
  rightArm.rotation.z = -0.45;

  // Fresnel Shock Shield Dome (active when Shock Shield is charged)
  const shieldGeo = new THREE.SphereGeometry(1.38, 24, 18);
  const shieldMaterial = createHoloShieldMaterial();
  rigDisposables.push(shieldGeo, shieldMaterial);
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMaterial);
  shieldMesh.position.set(0, 0.95, 0);
  shieldMesh.visible = false;
  root.add(shieldMesh);

  // Magnet Pulse Halo Ring around board
  const magRingGeo = new THREE.TorusGeometry(1.15, 0.03, 8, 32);
  magRingGeo.rotateX(Math.PI / 2);
  rigDisposables.push(magRingGeo);
  const magnetRingMesh = new THREE.Mesh(magRingGeo, mats.cyanGlowMat);
  magnetRingMesh.position.set(0, 0.35, 0);
  magnetRingMesh.visible = false;
  root.add(magnetRingMesh);

  return {
    root,
    boardGroup,
    deckMount,
    riderGroup,
    torsoGroup,
    leftArm,
    rightArm,
    legsGroup,
    scarfSegments,
    thrusterCones,
    plasmaMaterial,
    shieldMesh,
    shieldMaterial,
    magnetRingMesh,
    contactShadow,
    rebuildChassis: (chassisId: DeckChassisId) => {
      mountChassis(chassisId);
    },
    dispose: () => {
      chassisDisposables.forEach((g) => g.dispose());
      rigDisposables.forEach((d) => d.dispose());
    },
  };
}
