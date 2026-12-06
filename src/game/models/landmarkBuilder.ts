import * as THREE from 'three';
import type {WorldMaterials} from './sharedMaterials';

interface LandmarkInstance {
  group: THREE.Group;
  z: number;
  side: -1 | 1;
  sectorAffinity: number;
  spinners: THREE.Object3D[];
  pulsers: THREE.Mesh[];
}

const LANDMARK_SPAN = 220;

export class LandmarkBuilder {
  private disposables: Array<{dispose: () => void}> = [];
  private root = new THREE.Group();
  private landmarks: LandmarkInstance[] = [];

  private coreMatCyan: THREE.MeshBasicMaterial;
  private coreMatAmber: THREE.MeshBasicMaterial;
  private coreMatCrimson: THREE.MeshBasicMaterial;
  private coreMatEmerald: THREE.MeshBasicMaterial;

  constructor(scene: THREE.Scene, mats: WorldMaterials, isSoftwareGl: boolean) {
    this.coreMatCyan = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 0.72,
    });
    this.coreMatAmber = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 0.72,
    });
    this.coreMatCrimson = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 0.72,
    });
    this.coreMatEmerald = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 0.72,
    });

    this.disposables.push(
      this.coreMatCyan,
      this.coreMatAmber,
      this.coreMatCrimson,
      this.coreMatEmerald,
    );

    // Shared structural geometries across skyline megastructures
    const towerBaseGeo = new THREE.BoxGeometry(8.5, 42, 8.5);
    const pylonGeo = new THREE.BoxGeometry(2.4, 68, 2.4);
    const crossBeamGeo = new THREE.BoxGeometry(14, 1.8, 2.6);
    const coolingDrumGeo = new THREE.CylinderGeometry(3.8, 4.8, 28, 12);
    const heatRingGeo = new THREE.TorusGeometry(4.9, 0.32, 8, 24);
    heatRingGeo.rotateX(Math.PI / 2);

    const gyroOuterGeo = new THREE.TorusGeometry(6.8, 0.28, 8, 28);
    const gyroInnerGeo = new THREE.TorusGeometry(4.6, 0.22, 8, 24);
    const prismCrystalGeo = new THREE.OctahedronGeometry(3.4, 0);
    const antennaNeedleGeo = new THREE.CylinderGeometry(0.14, 0.55, 16, 6);
    const holoHaloGeo = new THREE.RingGeometry(5.5, 6.2, 24);
    holoHaloGeo.rotateX(Math.PI / 2);

    this.disposables.push(
      towerBaseGeo,
      pylonGeo,
      crossBeamGeo,
      coolingDrumGeo,
      heatRingGeo,
      gyroOuterGeo,
      gyroInnerGeo,
      prismCrystalGeo,
      antennaNeedleGeo,
      holoHaloGeo,
    );

    const slots: Array<{z: number; side: -1 | 1; archetype: number}> = [
      {z: -38, side: -1, archetype: 0},
      {z: -66, side: 1, archetype: 1},
      {z: -98, side: -1, archetype: 2},
      {z: -130, side: 1, archetype: 3},
      {z: -162, side: -1, archetype: 1},
      {z: -194, side: 1, archetype: 0},
      {z: -224, side: -1, archetype: 3},
    ];

    slots.forEach((slot, idx) => {
      const group = new THREE.Group();
      const spinners: THREE.Object3D[] = [];
      const pulsers: THREE.Mesh[] = [];
      const xOffset = slot.side * (27 + (idx % 2) * 5.5);

      if (slot.archetype === 0) {
        // Archetype 0: Neon Transit Cantilevered Sky-Gantry
        const towerA = new THREE.Mesh(towerBaseGeo, mats.darkFrameMat);
        towerA.position.set(0, 6, 0);
        const cantilever = new THREE.Mesh(crossBeamGeo, mats.titaniumMat);
        cantilever.position.set(-slot.side * 5.2, 24, 0);

        const needle = new THREE.Mesh(antennaNeedleGeo, mats.titaniumMat);
        needle.position.set(0, 35, 0);

        const beaconStrip = new THREE.Mesh(
          new THREE.BoxGeometry(11.5, 0.35, 0.45),
          this.coreMatCyan,
        );
        this.disposables.push(beaconStrip.geometry);
        beaconStrip.position.set(-slot.side * 5.2, 23.1, 1.3);

        const halo = new THREE.Mesh(holoHaloGeo, this.coreMatCyan);
        halo.position.set(0, 29, 0);
        spinners.push(halo);
        pulsers.push(beaconStrip);

        group.add(towerA, cantilever, needle, beaconStrip, halo);
      } else if (slot.archetype === 1) {
        // Archetype 1: Data Foundry Dual Cooling Reactors
        [-4.2, 4.2].forEach((zOff, cIdx) => {
          const drum = new THREE.Mesh(coolingDrumGeo, mats.darkFrameMat);
          drum.position.set(0, 2, zOff);
          group.add(drum);

          for (let r = 0; r < 3; r++) {
            const ring = new THREE.Mesh(
              heatRingGeo,
              cIdx === 0 ? this.coreMatAmber : this.coreMatCyan,
            );
            ring.position.set(0, -4 + r * 6.5, zOff);
            pulsers.push(ring);
            group.add(ring);
          }
        });
      } else if (slot.archetype === 2) {
        // Archetype 2: Orbital Spire Space-Elevator Pylon + Gyroscopes
        const pylon = new THREE.Mesh(pylonGeo, mats.titaniumMat);
        pylon.position.set(0, 18, 0);
        group.add(pylon);

        const outerGyro = new THREE.Mesh(gyroOuterGeo, this.coreMatEmerald);
        outerGyro.position.set(-slot.side * 1.8, 25, 0);
        const innerGyro = new THREE.Mesh(gyroInnerGeo, this.coreMatCyan);
        innerGyro.position.set(-slot.side * 1.8, 25, 0);
        spinners.push(outerGyro, innerGyro);

        const node = new THREE.Mesh(prismCrystalGeo, this.coreMatEmerald);
        node.position.set(-slot.side * 1.8, 25, 0);
        spinners.push(node);

        group.add(outerGyro, innerGyro, node);
      } else {
        // Archetype 3: Quantum Abyss Void Monolith & Suspended Containment Rings
        const base = new THREE.Mesh(towerBaseGeo, mats.darkFrameMat);
        base.position.set(0, 0, 0);
        const crystal = new THREE.Mesh(prismCrystalGeo, this.coreMatCrimson);
        crystal.position.set(0, 27, 0);
        spinners.push(crystal);

        const ringA = new THREE.Mesh(gyroOuterGeo, this.coreMatCrimson);
        ringA.position.set(0, 27, 0);
        ringA.rotation.x = 0.65;
        const ringB = new THREE.Mesh(gyroInnerGeo, this.coreMatAmber);
        ringB.position.set(0, 27, 0);
        ringB.rotation.y = 0.8;
        spinners.push(ringA, ringB);

        group.add(base, crystal, ringA, ringB);
      }

      group.position.set(xOffset, 0, slot.z);
      this.root.add(group);
      this.landmarks.push({
        group,
        z: slot.z,
        side: slot.side,
        sectorAffinity: slot.archetype + 1,
        spinners,
        pulsers,
      });
    });

    scene.add(this.root);
  }

  public setVisible(visible: boolean) {
    this.root.visible = visible;
  }

  public update(
    dt: number,
    elapsed: number,
    forwardSpeed: number,
    districtIndex: number,
    accentHex: number,
  ) {
    if (!this.root.visible) return;
    const scrollZ = forwardSpeed * 0.68 * dt;
    this.coreMatCyan.color.setHex(accentHex);

    for (let i = 0; i < this.landmarks.length; i++) {
      const lm = this.landmarks[i];
      lm.z += scrollZ;
      if (lm.z > 28) {
        lm.z -= LANDMARK_SPAN;
      }
      lm.group.position.z = lm.z;

      for (let s = 0; s < lm.spinners.length; s++) {
        const obj = lm.spinners[s];
        obj.rotation.y += dt * (s % 2 === 0 ? 0.9 : -1.35);
        obj.rotation.z += dt * 0.42 * (s % 2 === 0 ? 1 : -1);
      }

      for (let p = 0; p < lm.pulsers.length; p++) {
        const pulse = 0.85 + Math.sin(elapsed * 3.4 + i + p * 0.8) * 0.15;
        lm.pulsers[p].scale.setScalar(pulse);
      }

      // Slightly accentuate structures aligned with the active sector
      const activeScale = lm.sectorAffinity === districtIndex ? 1.08 : 0.96;
      lm.group.scale.y = THREE.MathUtils.lerp(lm.group.scale.y, activeScale, 0.08);
    }
  }

  public dispose() {
    this.disposables.forEach((d) => d.dispose());
  }
}
