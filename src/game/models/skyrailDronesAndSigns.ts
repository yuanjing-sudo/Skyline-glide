import * as THREE from 'three';
import {DISTRICTS} from '../systems/districts';
import type {WorldMaterials} from './sharedMaterials';

interface OverheadSignGantry {
  group: THREE.Group;
  z: number;
  holoRings: THREE.Mesh[];
  sideScannerL: THREE.Mesh;
  sideScannerR: THREE.Mesh;
}

interface PatrolInterceptor {
  group: THREE.Group;
  orbitRadius: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
  rotors: THREE.Mesh[];
}

const GANTRY_SPACING = 54;
const GANTRY_COUNT = 4;

export class SkyrailDronesAndSignsRig {
  private disposables: Array<{dispose: () => void}> = [];
  private root = new THREE.Group();
  private gantries: OverheadSignGantry[] = [];
  private interceptors: PatrolInterceptor[] = [];
  private accentMat: THREE.MeshBasicMaterial;
  private scannerMat: THREE.MeshBasicMaterial;
  private beaconLightMat: THREE.MeshBasicMaterial;
  private tmpColor = new THREE.Color();

  constructor(scene: THREE.Scene, mats: WorldMaterials, isSoftwareGl: boolean) {
    this.accentMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 0.78,
    });
    this.scannerMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.beaconLightMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.85,
    });

    const mastGeo = new THREE.BoxGeometry(0.42, 11.2, 0.52);
    const trussGeo = new THREE.BoxGeometry(14.8, 0.55, 0.65);
    const ringGeo = new THREE.TorusGeometry(0.62, 0.08, 8, 18);
    const scannerGeo = new THREE.ConeGeometry(1.4, 5.2, 10, 1, true);
    const screenBoxGeo = new THREE.BoxGeometry(8.8, 1.9, 0.32);
    const screenFaceGeo = new THREE.PlaneGeometry(8.4, 1.55);

    this.disposables.push(
      this.accentMat,
      this.scannerMat,
      this.beaconLightMat,
      mastGeo,
      trussGeo,
      ringGeo,
      scannerGeo,
      screenBoxGeo,
      screenFaceGeo,
    );

    // 1. Overhead Sector Hologram Gantries with Scanning Traffic Sensors
    for (let i = 0; i < GANTRY_COUNT; i++) {
      const group = new THREE.Group();
      const z = -26 - i * GANTRY_SPACING;

      const leftMast = new THREE.Mesh(mastGeo, mats.darkFrameMat);
      leftMast.position.set(-7.1, 5.6, 0);
      const rightMast = new THREE.Mesh(mastGeo, mats.darkFrameMat);
      rightMast.position.set(7.1, 5.6, 0);

      const truss = new THREE.Mesh(trussGeo, mats.titaniumMat);
      truss.position.set(0, 10.8, 0);

      const screenFrame = new THREE.Mesh(screenBoxGeo, mats.darkFrameMat);
      screenFrame.position.set(0, 9.7, 0);
      const screenFace = new THREE.Mesh(
        screenFaceGeo,
        mats.archSignMats[i % mats.archSignMats.length],
      );
      screenFace.position.set(0, 9.7, 0.18);

      const holoRings: THREE.Mesh[] = [];
      [-4.8, 4.8].forEach((rx) => {
        const ring = new THREE.Mesh(ringGeo, this.accentMat);
        ring.position.set(rx, 9.4, 0.35);
        group.add(ring);
        holoRings.push(ring);
      });

      const sideScannerL = new THREE.Mesh(scannerGeo, this.scannerMat);
      sideScannerL.position.set(-5.2, 6.9, 0);
      const sideScannerR = new THREE.Mesh(scannerGeo, this.scannerMat);
      sideScannerR.position.set(5.2, 6.9, 0);

      group.add(
        leftMast,
        rightMast,
        truss,
        screenFrame,
        screenFace,
        sideScannerL,
        sideScannerR,
      );
      group.position.z = z;
      this.root.add(group);

      this.gantries.push({
        group,
        z,
        holoRings,
        sideScannerL,
        sideScannerR,
      });
    }

    // 2. Ambient High-Altitude Skyline Patrol Interceptors
    const bodyGeo = new THREE.BoxGeometry(1.15, 0.36, 1.9);
    const wingGeo = new THREE.BoxGeometry(2.6, 0.08, 0.65);
    const rotorGeo = new THREE.BoxGeometry(0.95, 0.06, 0.14);
    const tailLampGeo = new THREE.BoxGeometry(0.45, 0.12, 0.12);

    this.disposables.push(bodyGeo, wingGeo, rotorGeo, tailLampGeo);

    for (let i = 0; i < 6; i++) {
      const group = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, mats.darkFrameMat);
      const wing = new THREE.Mesh(wingGeo, mats.titaniumMat);
      wing.position.y = 0.06;
      const tailLamp = new THREE.Mesh(tailLampGeo, this.beaconLightMat);
      tailLamp.position.set(0, 0.05, 0.98);

      const rotors: THREE.Mesh[] = [];
      [-1.15, 1.15].forEach((rx) => {
        const r = new THREE.Mesh(rotorGeo, this.accentMat);
        r.position.set(rx, 0.14, 0);
        group.add(r);
        rotors.push(r);
      });

      group.add(body, wing, tailLamp);
      const orbitRadius = 11.5 + (i % 3) * 3.8;
      const baseY = 12.5 + (i % 4) * 3.2;
      const baseZ = -24 - i * 24;
      group.position.set(orbitRadius, baseY, baseZ);
      this.root.add(group);

      this.interceptors.push({
        group,
        orbitRadius,
        baseY,
        baseZ,
        phase: i * 1.15,
        speed: 0.75 + (i % 3) * 0.25,
        rotors,
      });
    }

    scene.add(this.root);
  }

  public setVisible(visible: boolean) {
    this.root.visible = visible;
  }

  public update(
    dt: number,
    elapsed: number,
    forwardSpeed: number,
    distance: number,
    districtIndex: number,
    accentHex: number,
  ) {
    if (!this.root.visible) return;
    this.tmpColor.setHex(accentHex);
    this.accentMat.color.lerp(this.tmpColor, 1 - Math.exp(-5 * dt));
    this.scannerMat.color.lerp(this.tmpColor, 1 - Math.exp(-5 * dt));

    const districtColor =
      DISTRICTS[Math.min(DISTRICTS.length - 1, Math.max(0, districtIndex - 1))]
        ?.accentHex ?? accentHex;
    this.beaconLightMat.color.setHex(
      Math.floor(distance / 250) % 2 === 0 ? districtColor : 0xf59e0b,
    );

    const stepZ = forwardSpeed * dt;
    const totalSpan = GANTRY_COUNT * GANTRY_SPACING;

    for (let i = 0; i < this.gantries.length; i++) {
      const g = this.gantries[i];
      g.z += stepZ;
      if (g.z > 20) {
        g.z -= totalSpan;
      }
      g.group.position.z = g.z;

      for (let r = 0; r < g.holoRings.length; r++) {
        g.holoRings[r].rotation.y += dt * (r === 0 ? 2.1 : -2.1);
      }

      const sweep = Math.sin(elapsed * 2.2 + i) * 0.28;
      g.sideScannerL.rotation.z = sweep;
      g.sideScannerR.rotation.z = -sweep;
    }

    for (let i = 0; i < this.interceptors.length; i++) {
      const drone = this.interceptors[i];
      const theta = elapsed * drone.speed + drone.phase;
      const x = Math.cos(theta) * drone.orbitRadius;
      const y = drone.baseY + Math.sin(theta * 1.7) * 1.15;
      drone.group.position.set(x, y, drone.baseZ);
      drone.group.rotation.z = -Math.sin(theta) * 0.24;
      drone.group.rotation.y = Math.sin(theta) * 0.35;

      for (const rotor of drone.rotors) {
        rotor.rotation.y += dt * 26;
      }
    }
  }

  public dispose() {
    this.disposables.forEach((d) => d.dispose());
  }
}
