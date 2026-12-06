import * as THREE from 'three';
import type {SewerTextures} from './sewerTextures';

export interface SewerPumpStationsBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface PumpStationRig {
  group: THREE.Group;
  z: number;
  side: number;
  gears: THREE.Group[];
  pistons: Array<{mesh: THREE.Mesh; baseY: number; phase: number}>;
  flywheel: THREE.Group;
  portholeCore: THREE.Mesh;
  phase: number;
}

/**
 * Builds heavy Victorian-cybernetic slime pump stations recessed along both sewer walls,
 * featuring synchronized rotating brass gear trains, reciprocating hydraulic pistons,
 * spoked cast-iron flywheels, illuminated fluid sight-portholes, and riveted manifolds.
 */
export function buildSewerPumpStations(
  parent: THREE.Group,
  textures: SewerTextures,
): SewerPumpStationsBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const stations: PumpStationRig[] = [];

  const castIronMat = new THREE.MeshStandardMaterial({
    map: textures.rustyPipeMap,
    color: 0x1f2924,
    roughness: 0.68,
    metalness: 0.72,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.34,
    metalness: 0.85,
  });

  const steelShaftMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.28,
    metalness: 0.88,
  });

  const warningMat = new THREE.MeshStandardMaterial({
    map: textures.hazardPlateMap,
    roughness: 0.56,
    metalness: 0.42,
  });

  const slimeCoreMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 1.75,
    roughness: 0.16,
  });

  const casingGeo = new THREE.BoxGeometry(2.4, 3.2, 4.6);
  const cylinderJacketGeo = new THREE.CylinderGeometry(0.55, 0.55, 2.2, 12);
  const pistonRodGeo = new THREE.CylinderGeometry(0.16, 0.16, 2.6, 10);
  const pistonHeadGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.42, 12);
  const gearHubGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.24, 16);
  gearHubGeo.rotateZ(Math.PI / 2);
  const gearToothGeo = new THREE.BoxGeometry(0.26, 0.26, 0.26);
  const flywheelRimGeo = new THREE.TorusGeometry(1.35, 0.14, 8, 22);
  flywheelRimGeo.rotateY(Math.PI / 2);
  const flywheelSpokeGeo = new THREE.BoxGeometry(0.12, 2.6, 0.12);
  const chimneyGeo = new THREE.CylinderGeometry(0.32, 0.45, 4.8, 10);
  const portholeRingGeo = new THREE.TorusGeometry(0.62, 0.12, 8, 18);
  portholeRingGeo.rotateY(Math.PI / 2);
  const portholeLensGeo = new THREE.SphereGeometry(0.54, 12, 10);
  const boltGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.12, 6);
  boltGeo.rotateZ(Math.PI / 2);

  disposables.push(
    castIronMat,
    brassMat,
    steelShaftMat,
    warningMat,
    slimeCoreMat,
    casingGeo,
    cylinderJacketGeo,
    pistonRodGeo,
    pistonHeadGeo,
    gearHubGeo,
    gearToothGeo,
    flywheelRimGeo,
    flywheelSpokeGeo,
    chimneyGeo,
    portholeRingGeo,
    portholeLensGeo,
    boltGeo,
  );

  const count = 8;
  const span = 212;

  function makeGear(radiusScale: number, mat: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    const hub = new THREE.Mesh(gearHubGeo, mat);
    hub.scale.set(1, radiusScale, radiusScale);
    g.add(hub);
    const toothCount = 10;
    for (let t = 0; t < toothCount; t++) {
      const ang = (t / toothCount) * Math.PI * 2;
      const tooth = new THREE.Mesh(gearToothGeo, mat);
      tooth.position.set(
        0,
        Math.cos(ang) * radiusScale * 1.02,
        Math.sin(ang) * radiusScale * 1.02,
      );
      tooth.rotation.x = ang;
      g.add(tooth);
    }
    return g;
  }

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -10 - i * (span / count);
    const group = new THREE.Group();
    const px = side * 7.6;

    // 1. Main Armored Pump Housing & Hazard Skirt
    const casing = new THREE.Mesh(casingGeo, castIronMat);
    casing.position.set(px, 1.85, 0);
    const skirt = new THREE.Mesh(casingGeo, warningMat);
    skirt.scale.set(1.06, 0.18, 1.04);
    skirt.position.set(px, 0.28, 0);
    group.add(casing, skirt);

    // 2. Twin Reciprocating Hydraulic Pistons along top deck
    const pistons: PumpStationRig['pistons'] = [];
    [-1.25, 1.25].forEach((pz, pIdx) => {
      const jacket = new THREE.Mesh(cylinderJacketGeo, brassMat);
      jacket.position.set(px - side * 0.25, 3.85, pz);
      const rod = new THREE.Mesh(pistonRodGeo, steelShaftMat);
      const head = new THREE.Mesh(pistonHeadGeo, castIronMat);
      head.position.y = 1.1;
      const pistonGroup = new THREE.Mesh(pistonRodGeo, steelShaftMat);
      pistonGroup.add(head);
      const baseY = 4.25;
      pistonGroup.position.set(px - side * 0.25, baseY, pz);
      group.add(jacket, rod, pistonGroup);
      pistons.push({
        mesh: pistonGroup,
        baseY,
        phase: pIdx * Math.PI + i * 0.7,
      });
    });

    // 3. Exhaust Stack Chimney venting up into vault ceiling
    const chimney = new THREE.Mesh(chimneyGeo, castIronMat);
    chimney.position.set(px + side * 0.45, 5.6, 0);
    group.add(chimney);

    // 4. Interlocking Brass & Iron Gear Train facing track
    const gears: THREE.Group[] = [];
    const bigGear = makeGear(1.0, brassMat);
    bigGear.position.set(px - side * 1.32, 2.0, -1.1);
    const smallGear = makeGear(0.68, steelShaftMat);
    smallGear.position.set(px - side * 1.32, 2.8, 0.35);
    group.add(bigGear, smallGear);
    gears.push(bigGear, smallGear);

    // 5. Heavy Spoked Flywheel
    const flywheel = new THREE.Group();
    flywheel.position.set(px - side * 1.38, 1.8, 1.55);
    const rim = new THREE.Mesh(flywheelRimGeo, castIronMat);
    flywheel.add(rim);
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(flywheelSpokeGeo, brassMat);
      spoke.rotation.x = (s / 3) * Math.PI;
      flywheel.add(spoke);
    }
    group.add(flywheel);

    // 6. Glowing Bolted Fluid Sight-Porthole
    const pX = px - side * 1.24;
    const pY = 1.65;
    const portholeRing = new THREE.Mesh(portholeRingGeo, brassMat);
    portholeRing.position.set(pX, pY, 0);
    const portholeCore = new THREE.Mesh(portholeLensGeo, slimeCoreMat);
    portholeCore.scale.set(0.32, 1, 1);
    portholeCore.position.set(pX + side * 0.08, pY, 0);
    group.add(portholeRing, portholeCore);

    for (let b = 0; b < 6; b++) {
      const ang = (b / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(boltGeo, steelShaftMat);
      bolt.position.set(
        pX - side * 0.05,
        pY + Math.cos(ang) * 0.62,
        Math.sin(ang) * 0.62,
      );
      group.add(bolt);
    }

    group.position.z = z;
    parent.add(group);
    stations.push({
      group,
      z,
      side,
      gears,
      pistons,
      flywheel,
      portholeCore,
      phase: i * 0.95,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const st of stations) {
        st.z += stepZ;
        if (st.z > 24) st.z -= span;
        st.group.position.z = st.z;

        st.gears[0].rotation.x += dt * 1.8 * st.side;
        st.gears[1].rotation.x -= dt * 2.65 * st.side;
        st.flywheel.rotation.x += dt * 3.2 * st.side;

        for (const p of st.pistons) {
          p.mesh.position.y = p.baseY + Math.sin(elapsed * 5.2 + p.phase) * 0.55;
        }
        const glowPulse = 0.85 + Math.sin(elapsed * 4.2 + st.phase) * 0.18;
        st.portholeCore.scale.set(0.32, glowPulse, glowPulse);
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
