import * as THREE from 'three';
import type {SewerTextures} from './sewerTextures';

export interface SewerMutationLabsBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface LabAlcove {
  group: THREE.Group;
  z: number;
  side: number;
  specimenBlob: THREE.Mesh;
  sirenRotor: THREE.Group;
  cables: THREE.Mesh[];
  phase: number;
}

/**
 * Adds eerie subterranean bio-mutation observation chambers built into the brick
 * tunnel walls: riveted steel observation bulkheads, glass stasis pods holding
 * bobbing gradient slime specimens, heavy grated drainage bridges over the side
 * canals, spinning red emergency sirens, and swaying overhead sensor cables.
 */
export function buildSewerMutationLabsAndGrates(
  parent: THREE.Group,
  textures: SewerTextures,
  isSoftwareGl: boolean,
): SewerMutationLabsBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const alcoves: LabAlcove[] = [];

  const bulkheadMat = new THREE.MeshStandardMaterial({
    map: textures.rustyPipeMap,
    color: 0x222d27,
    roughness: 0.66,
    metalness: 0.72,
  });

  const hazardMat = new THREE.MeshStandardMaterial({
    map: textures.hazardPlateMap,
    roughness: 0.56,
    metalness: 0.45,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xa7f3d0,
    transparent: true,
    opacity: isSoftwareGl ? 0.42 : 0.34,
    roughness: 0.1,
    metalness: 0.15,
    clearcoat: 0.85,
  });

  const specimenMats = [0xa3e635, 0x22d3ee, 0xe879f9, 0xfacc15].map((hex) => {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 1.45,
      roughness: 0.16,
    });
    disposables.push(m);
    return m;
  });

  const sirenMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  const cableMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.75,
  });

  // Geometries
  const alcoveFrameGeo = new THREE.BoxGeometry(1.4, 4.6, 5.2);
  const podCapGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.38, 14);
  const podGlassGeo = new THREE.CylinderGeometry(0.88, 0.88, 2.8, 14);
  const specimenGeo = new THREE.DodecahedronGeometry(0.55, 1);
  const specimenEyeGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const eyeMat = new THREE.MeshBasicMaterial({color: 0xffffff});
  const grateBridgeGeo = new THREE.BoxGeometry(2.6, 0.14, 3.2);
  const grateBarGeo = new THREE.BoxGeometry(2.5, 0.08, 0.14);
  const sirenBaseGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.22, 8);
  const sirenLensGeo = new THREE.BoxGeometry(0.36, 0.22, 0.14);
  const cableGeo = new THREE.TorusGeometry(2.8, 0.055, 6, 18, Math.PI);
  const conduitBoxGeo = new THREE.BoxGeometry(0.65, 1.25, 0.95);
  const pipeBraceGeo = new THREE.TorusGeometry(0.55, 0.12, 6, 12);

  disposables.push(
    bulkheadMat,
    hazardMat,
    glassMat,
    sirenMat,
    cableMat,
    eyeMat,
    alcoveFrameGeo,
    podCapGeo,
    podGlassGeo,
    specimenGeo,
    specimenEyeGeo,
    grateBridgeGeo,
    grateBarGeo,
    sirenBaseGeo,
    sirenLensGeo,
    cableGeo,
    conduitBoxGeo,
    pipeBraceGeo,
  );

  const count = 8;
  const span = 208;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -14 - i * (span / count);
    const group = new THREE.Group();
    const wx = side * 8.35;

    // 1. Bolted Bio-Observation Chamber Housing
    const backing = new THREE.Mesh(alcoveFrameGeo, bulkheadMat);
    backing.position.set(wx, 2.6, 0);
    const lowerHazard = new THREE.Mesh(alcoveFrameGeo, hazardMat);
    lowerHazard.scale.set(1.08, 0.18, 1.04);
    lowerHazard.position.set(wx, 0.42, 0);
    group.add(backing, lowerHazard);

    // 2. Vertical Stasis Glass Cylinder + Bobbing Mutated Slime Specimen
    const podX = wx - side * 0.72;
    const botCap = new THREE.Mesh(podCapGeo, bulkheadMat);
    botCap.position.set(podX, 0.95, 0);
    const topCap = new THREE.Mesh(podCapGeo, bulkheadMat);
    topCap.position.set(podX, 4.12, 0);
    const glass = new THREE.Mesh(podGlassGeo, glassMat);
    glass.position.set(podX, 2.54, 0);

    const specimenBlob = new THREE.Mesh(
      specimenGeo,
      specimenMats[i % specimenMats.length],
    );
    specimenBlob.position.set(podX, 2.45, 0);
    [-0.18, 0.18].forEach((ez) => {
      const eye = new THREE.Mesh(specimenEyeGeo, eyeMat);
      eye.position.set(-side * 0.42, 0.16, ez);
      specimenBlob.add(eye);
    });

    group.add(botCap, topCap, glass, specimenBlob);

    // 3. Heavy Grated Drainage Maintenance Bridge across Slime Canal
    const grate = new THREE.Mesh(grateBridgeGeo, hazardMat);
    grate.position.set(side * 6.0, 0.24, 0);
    group.add(grate);
    for (let g = -1.2; g <= 1.2; g += 0.48) {
      const bar = new THREE.Mesh(grateBarGeo, bulkheadMat);
      bar.position.set(side * 6.0, 0.32, g);
      group.add(bar);
    }

    // 4. Control Conduit Cabinet & Rotating Emergency Siren
    const cabinet = new THREE.Mesh(conduitBoxGeo, bulkheadMat);
    cabinet.position.set(wx - side * 0.72, 1.5, 1.85);
    const brace = new THREE.Mesh(pipeBraceGeo, bulkheadMat);
    brace.position.set(wx - side * 0.5, 4.4, -1.8);
    group.add(cabinet, brace);

    const sirenRotor = new THREE.Group();
    sirenRotor.position.set(wx - side * 0.9, 4.95, 0);
    const sBase = new THREE.Mesh(sirenBaseGeo, bulkheadMat);
    const sLens = new THREE.Mesh(sirenLensGeo, sirenMat);
    sLens.position.y = 0.2;
    sirenRotor.add(sBase, sLens);
    group.add(sirenRotor);

    // 5. Swaying Overhead Tunnel Sensor Cables
    const cables: THREE.Mesh[] = [];
    for (let c = 0; c < 2; c++) {
      const cab = new THREE.Mesh(cableGeo, cableMat);
      cab.position.set(side * 4.8, 7.8, -1.5 + c * 3.0);
      cab.rotation.x = Math.PI;
      cab.rotation.y = Math.PI / 2;
      group.add(cab);
      cables.push(cab);
    }

    group.position.z = z;
    parent.add(group);
    alcoves.push({
      group,
      z,
      side,
      specimenBlob,
      sirenRotor,
      cables,
      phase: i * 1.15,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const a of alcoves) {
        a.z += stepZ;
        if (a.z > 24) a.z -= span;
        a.group.position.z = a.z;

        a.specimenBlob.position.y =
          2.45 + Math.sin(elapsed * 2.2 + a.phase) * 0.36;
        a.specimenBlob.rotation.y += dt * 1.1;
        const squish = 1 + Math.sin(elapsed * 3.6 + a.phase) * 0.12;
        a.specimenBlob.scale.set(1 / Math.sqrt(squish), squish, 1 / Math.sqrt(squish));

        a.sirenRotor.rotation.y += dt * 8.2;

        for (let c = 0; c < a.cables.length; c++) {
          a.cables[c].rotation.z =
            Math.sin(elapsed * 1.8 + a.phase + c) * 0.08;
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
