import * as THREE from 'three';
import type {SewerTextures} from './sewerTextures';

export interface SewerControlRoomBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface ControlBay {
  group: THREE.Group;
  z: number;
  side: number;
  valveWheel: THREE.Mesh;
  meterBar: THREE.Mesh;
  tankPulse: THREE.Mesh;
  phase: number;
}

/**
 * Adds heavy subterranean valve control consoles, illuminated hydraulic telemetry
 * monitors, pressurized emerald accumulator spheres, and braided pipe racks.
 */
export function buildSewerControlRoomAndPipes(
  parent: THREE.Group,
  textures: SewerTextures,
): SewerControlRoomBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const bays: ControlBay[] = [];

  const steelMat = new THREE.MeshStandardMaterial({
    map: textures.rustyPipeMap,
    color: 0x26322b,
    roughness: 0.65,
    metalness: 0.72,
  });

  const hazardMat = new THREE.MeshStandardMaterial({
    map: textures.hazardPlateMap,
    roughness: 0.56,
    metalness: 0.45,
  });

  const redValveMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.42,
    metalness: 0.35,
  });

  const screenGlowMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x16a34a,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  const sphereMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 1.1,
    roughness: 0.22,
    metalness: 0.45,
  });

  const consoleBodyGeo = new THREE.BoxGeometry(1.15, 1.35, 1.95);
  const screenGeo = new THREE.PlaneGeometry(1.25, 0.58);
  const valveRingGeo = new THREE.TorusGeometry(0.42, 0.06, 6, 14);
  valveRingGeo.rotateY(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.06, 0.78, 0.06);
  const sphereGeo = new THREE.SphereGeometry(0.75, 14, 12);
  const legGeo = new THREE.CylinderGeometry(0.08, 0.1, 1.1, 6);
  const rackPipeGeo = new THREE.CylinderGeometry(0.16, 0.16, 8.5, 8);
  rackPipeGeo.rotateX(Math.PI / 2);
  const meterGeo = new THREE.BoxGeometry(0.14, 0.75, 0.22);

  disposables.push(
    steelMat,
    hazardMat,
    redValveMat,
    screenGlowMat,
    sphereMat,
    consoleBodyGeo,
    screenGeo,
    valveRingGeo,
    spokeGeo,
    sphereGeo,
    legGeo,
    rackPipeGeo,
    meterGeo,
  );

  const count = 8;
  const span = 208;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -20 - i * (span / count);
    const group = new THREE.Group();
    const cx = side * 6.85;

    // Control Console Desk
    const consoleMesh = new THREE.Mesh(consoleBodyGeo, steelMat);
    consoleMesh.position.set(cx, 0.68, -1.6);
    const screen = new THREE.Mesh(screenGeo, screenGlowMat);
    screen.position.set(cx - side * 0.6, 1.05, -1.6);
    screen.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;

    const meterBar = new THREE.Mesh(meterGeo, screenGlowMat);
    meterBar.position.set(cx - side * 0.6, 1.1, -0.8);

    // Spinning Red Isolation Valve Wheel
    const valveWheel = new THREE.Mesh(valveRingGeo, redValveMat);
    valveWheel.position.set(cx - side * 0.62, 1.55, 0.6);
    const spA = new THREE.Mesh(spokeGeo, redValveMat);
    const spB = new THREE.Mesh(spokeGeo, redValveMat);
    spB.rotation.x = Math.PI / 2;
    valveWheel.add(spA, spB);

    // Pressurized Accumulator Sphere
    const tankPulse = new THREE.Mesh(sphereGeo, sphereMat);
    tankPulse.position.set(cx + side * 0.25, 1.65, 1.65);
    [-0.4, 0.4].forEach((lx) => {
      const leg = new THREE.Mesh(legGeo, hazardMat);
      leg.position.set(cx + side * 0.25 + lx, 0.55, 1.65);
      group.add(leg);
    });

    // Overhead Braided Horizontal Pipe Rack
    for (let r = 0; r < 3; r++) {
      const pipe = new THREE.Mesh(rackPipeGeo, steelMat);
      pipe.position.set(cx + side * 0.85, 3.2 + r * 0.52, 0);
      group.add(pipe);
    }

    group.add(consoleMesh, screen, meterBar, valveWheel, tankPulse);
    group.position.z = z;
    parent.add(group);

    bays.push({
      group,
      z,
      side,
      valveWheel,
      meterBar,
      tankPulse,
      phase: i * 1.1,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const b of bays) {
        b.z += stepZ;
        if (b.z > 24) b.z -= span;
        b.group.position.z = b.z;

        b.valveWheel.rotation.x += dt * 1.8 * b.side;
        const mScale = 0.55 + Math.abs(Math.sin(elapsed * 3.8 + b.phase)) * 0.85;
        b.meterBar.scale.y = mScale;
        const tPulse = 0.94 + Math.sin(elapsed * 2.8 + b.phase) * 0.08;
        b.tankPulse.scale.setScalar(tPulse);
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
