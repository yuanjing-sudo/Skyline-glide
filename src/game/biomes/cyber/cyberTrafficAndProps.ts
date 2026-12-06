import * as THREE from 'three';
import type {CyberBiomeTextures} from './cyberTextures';

export interface CyberTrafficAndPropsBundle {
  update: (
    dt: number,
    elapsed: number,
    forwardSpeed: number,
    trafficDensity: number,
  ) => void;
  dispose: () => void;
}

interface SpinnerUnit {
  x: number;
  y: number;
  z: number;
  speed: number;
  rollPhase: number;
}

interface TrackSideUnit {
  group: THREE.Group;
  turbine: THREE.Mesh;
  z: number;
}

/**
 * Multi-part hover traffic spinners, roadside transformer substations, rotating cooling turbines,
 * and holographic lane projector pylons for Cyber Skyscrapers.
 */
export function buildCyberTrafficAndProps(
  parent: THREE.Group,
  textures: CyberBiomeTextures,
): CyberTrafficAndPropsBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  // 1. Multi-Part Hover-Traffic Spinners (3 coordinated instanced meshes: hull, canopy, thruster glow)
  const spinnerCount = 48;
  const hullGeo = new THREE.BoxGeometry(1.15, 0.36, 2.7);
  const canopyGeo = new THREE.BoxGeometry(0.82, 0.24, 1.35);
  const jetGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.32, 8);
  jetGeo.rotateX(Math.PI / 2);

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.28,
    metalness: 0.75,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.12,
    metalness: 0.9,
  });
  const jetMat = new THREE.MeshBasicMaterial({color: 0xffffff});

  const hullInst = new THREE.InstancedMesh(hullGeo, hullMat, spinnerCount);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, spinnerCount);
  const jetInst = new THREE.InstancedMesh(jetGeo, jetMat, spinnerCount);

  hullInst.frustumCulled = false;
  canopyInst.frustumCulled = false;
  jetInst.frustumCulled = false;

  const spinnerData: SpinnerUnit[] = Array.from({length: spinnerCount}, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    return {
      x: side * (8.4 + (i % 5) * 3.6),
      y: 5.5 + ((i * 2.9) % 16),
      z: -((i * 15) % 185),
      speed: (i % 3 === 0 ? 1 : -1) * (16 + (i % 5) * 4.5),
      rollPhase: i * 0.9,
    };
  });

  for (let i = 0; i < spinnerCount; i++) {
    tmpColor.setHex(
      i % 4 === 0
        ? 0x1e293b
        : i % 4 === 1
          ? 0x0f172a
          : i % 4 === 2
            ? 0x334155
            : 0x475569,
    );
    hullInst.setColorAt(i, tmpColor);

    tmpColor.setHex(
      i % 3 === 0 ? 0x22d3ee : i % 3 === 1 ? 0xf59e0b : 0xf43f5e,
    );
    jetInst.setColorAt(i, tmpColor);
  }
  if (hullInst.instanceColor) hullInst.instanceColor.needsUpdate = true;
  if (jetInst.instanceColor) jetInst.instanceColor.needsUpdate = true;

  parent.add(hullInst, canopyInst, jetInst);

  // 2. Trackside Substation Cabinets, Cooling Turbines & Neon Conduit Bollards
  const trackUnits: TrackSideUnit[] = [];
  const cabinetGeo = new THREE.BoxGeometry(1.1, 1.85, 2.2);
  const turbineHousingGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.55, 14);
  turbineHousingGeo.rotateZ(Math.PI / 2);
  const bladeGeo = new THREE.BoxGeometry(0.08, 1.05, 0.22);
  const pylonGeo = new THREE.CylinderGeometry(0.14, 0.22, 3.6, 8);
  const haloRingGeo = new THREE.TorusGeometry(0.45, 0.06, 8, 16);

  const metalMat = new THREE.MeshStandardMaterial({
    map: textures.metalCladdingMap,
    roughnessMap: textures.metalRoughnessMap,
    roughness: 0.45,
    metalness: 0.78,
  });
  const conduitGlowMat = new THREE.MeshStandardMaterial({
    map: textures.conduitStripMap,
    emissive: 0x22d3ee,
    emissiveMap: textures.conduitStripMap,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const pylonAmberMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.6,
    roughness: 0.25,
  });

  disposables.push(
    hullGeo,
    canopyGeo,
    jetGeo,
    hullMat,
    canopyMat,
    jetMat,
    cabinetGeo,
    turbineHousingGeo,
    bladeGeo,
    pylonGeo,
    haloRingGeo,
    metalMat,
    conduitGlowMat,
    pylonAmberMat,
  );

  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group();
    const side = i % 2 === 0 ? -1 : 1;
    const z = 8 - i * 17;

    // Power Substation Unit sitting outside track guardrails
    const cab = new THREE.Mesh(cabinetGeo, metalMat);
    cab.position.set(side * 6.4, 0.9, 0);
    g.add(cab);

    const housing = new THREE.Mesh(turbineHousingGeo, metalMat);
    housing.position.set(side * 5.85, 1.0, 0);
    g.add(housing);

    const turbine = new THREE.Mesh(bladeGeo, conduitGlowMat);
    turbine.position.set(side * 5.58, 1.0, 0);
    g.add(turbine);

    // Tall Holographic Relay Pylon
    const pylon = new THREE.Mesh(pylonGeo, metalMat);
    pylon.position.set(side * 6.5, 1.8, -2.6);
    const ring = new THREE.Mesh(
      haloRingGeo,
      i % 2 === 0 ? conduitGlowMat : pylonAmberMat,
    );
    ring.position.set(side * 6.5, 3.65, -2.6);
    g.add(pylon, ring);

    g.position.z = z;
    parent.add(g);
    trackUnits.push({group: g, turbine, z});
  }

  return {
    update: (dt, elapsed, forwardSpeed, trafficDensity) => {
      const stepZ = forwardSpeed * dt;
      const span = 12 * 17;

      for (const u of trackUnits) {
        u.z += stepZ;
        if (u.z > 20) u.z -= span;
        u.group.position.z = u.z;
        u.turbine.rotation.x += dt * 7.5;
      }

      const active = Math.max(12, Math.floor(spinnerCount * trafficDensity));
      for (let i = 0; i < spinnerCount; i++) {
        const s = spinnerData[i];
        if (i >= active) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          hullInst.setMatrixAt(i, dummy.matrix);
          canopyInst.setMatrixAt(i, dummy.matrix);
          jetInst.setMatrixAt(i, dummy.matrix);
          continue;
        }

        s.z += (s.speed + forwardSpeed * 0.48) * dt;
        if (s.z > 22) s.z -= 195;
        if (s.z < -180) s.z += 195;

        const bobY = s.y + Math.sin(elapsed * 2.4 + s.rollPhase) * 0.35;
        const yaw = s.speed < 0 ? Math.PI : 0;
        const bank = Math.sin(elapsed * 1.4 + s.rollPhase) * 0.14;

        dummy.position.set(s.x, bobY, s.z);
        dummy.rotation.set(0, yaw, bank);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        hullInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(s.x, bobY + 0.24, s.z);
        dummy.updateMatrix();
        canopyInst.setMatrixAt(i, dummy.matrix);

        const dirSign = s.speed < 0 ? -1 : 1;
        dummy.position.set(s.x, bobY - 0.02, s.z - dirSign * 1.42);
        dummy.updateMatrix();
        jetInst.setMatrixAt(i, dummy.matrix);
      }

      hullInst.instanceMatrix.needsUpdate = true;
      canopyInst.instanceMatrix.needsUpdate = true;
      jetInst.instanceMatrix.needsUpdate = true;
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
