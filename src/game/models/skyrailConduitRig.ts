import * as THREE from 'three';
import type {WorldMaterials} from './sharedMaterials';

interface PylonUnit {
  group: THREE.Group;
  z: number;
  beaconMesh: THREE.Mesh;
  sideBarLeft: THREE.Mesh;
  sideBarRight: THREE.Mesh;
}

const PYLON_SPACING = 22;
const PYLON_COUNT = 10;

export class SkyrailConduitRig {
  private disposables: Array<{dispose: () => void}> = [];
  private root = new THREE.Group();
  private pylons: PylonUnit[] = [];
  private beaconMat: THREE.MeshBasicMaterial;
  private pulseRailMat: THREE.MeshBasicMaterial;
  private railLeftMesh: THREE.Mesh;
  private railRightMesh: THREE.Mesh;
  private tmpColor = new THREE.Color();

  constructor(scene: THREE.Scene, mats: WorldMaterials) {
    this.beaconMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.78,
    });
    this.pulseRailMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.62,
    });

    const conduitGeo = new THREE.BoxGeometry(0.14, 0.12, 220);
    const pylonPostGeo = new THREE.BoxGeometry(0.32, 3.6, 0.36);
    const pylonArmGeo = new THREE.BoxGeometry(1.15, 0.22, 0.28);
    const beaconGeo = new THREE.BoxGeometry(0.28, 0.72, 0.28);
    const edgeLightGeo = new THREE.BoxGeometry(0.08, 0.1, 4.4);

    this.disposables.push(
      this.beaconMat,
      this.pulseRailMat,
      conduitGeo,
      pylonPostGeo,
      pylonArmGeo,
      beaconGeo,
      edgeLightGeo,
    );

    // Continuous glowing track-edge fiber conduits
    this.railLeftMesh = new THREE.Mesh(conduitGeo, this.pulseRailMat);
    this.railLeftMesh.position.set(-5.05, 0.42, -92);
    this.railRightMesh = new THREE.Mesh(conduitGeo, this.pulseRailMat);
    this.railRightMesh.position.set(5.05, 0.42, -92);
    this.root.add(this.railLeftMesh, this.railRightMesh);

    // Trackside Telemetry Pylons with animated energy nodes
    for (let i = 0; i < PYLON_COUNT; i++) {
      const z = 12 - i * PYLON_SPACING;
      const group = new THREE.Group();

      const leftPost = new THREE.Mesh(pylonPostGeo, mats.darkFrameMat);
      leftPost.position.set(-5.55, 1.8, 0);
      const rightPost = new THREE.Mesh(pylonPostGeo, mats.darkFrameMat);
      rightPost.position.set(5.55, 1.8, 0);

      const leftArm = new THREE.Mesh(pylonArmGeo, mats.titaniumMat);
      leftArm.position.set(-5.15, 3.55, 0);
      leftArm.rotation.z = -0.25;
      const rightArm = new THREE.Mesh(pylonArmGeo, mats.titaniumMat);
      rightArm.position.set(5.15, 3.55, 0);
      rightArm.rotation.z = 0.25;

      const beaconMesh = new THREE.Mesh(beaconGeo, this.beaconMat);
      beaconMesh.position.set(-4.65, 3.35, 0);
      const mirrorBeacon = new THREE.Mesh(beaconGeo, this.beaconMat);
      mirrorBeacon.position.set(4.65, 3.35, 0);

      const sideBarLeft = new THREE.Mesh(edgeLightGeo, this.pulseRailMat);
      sideBarLeft.position.set(-4.85, 0.2, 0);
      const sideBarRight = new THREE.Mesh(edgeLightGeo, this.pulseRailMat);
      sideBarRight.position.set(4.85, 0.2, 0);

      group.add(
        leftPost,
        rightPost,
        leftArm,
        rightArm,
        beaconMesh,
        mirrorBeacon,
        sideBarLeft,
        sideBarRight,
      );
      group.position.z = z;
      this.root.add(group);

      this.pylons.push({
        group,
        z,
        beaconMesh,
        sideBarLeft,
        sideBarRight,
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
    speedTier: number,
    multiplier: number,
    accentHex: number,
  ) {
    if (!this.root.visible) return;
    const activeHex =
      multiplier >= 3
        ? 0xef4444
        : multiplier === 2
          ? 0xf59e0b
          : accentHex;

    this.tmpColor.setHex(activeHex);
    this.beaconMat.color.lerp(this.tmpColor, 1 - Math.exp(-6 * dt));
    this.pulseRailMat.color.lerp(this.tmpColor, 1 - Math.exp(-6 * dt));

    this.pulseRailMat.opacity =
      0.42 + (speedTier - 1) * 0.1 + Math.sin(elapsed * 8) * 0.08;

    const stepZ = forwardSpeed * dt;
    const totalSpan = PYLON_COUNT * PYLON_SPACING;

    for (let i = 0; i < this.pylons.length; i++) {
      const p = this.pylons[i];
      p.z += stepZ;
      if (p.z > 16) {
        p.z -= totalSpan;
      }
      p.group.position.z = p.z;

      const wave = 0.78 + Math.sin(elapsed * 7 - i * 0.65) * 0.22;
      p.beaconMesh.scale.y = wave + (speedTier - 1) * 0.14;
      const barStretch = 0.8 + (speedTier - 1) * 0.22;
      p.sideBarLeft.scale.z = barStretch;
      p.sideBarRight.scale.z = barStretch;
    }
  }

  public dispose() {
    this.disposables.forEach((d) => d.dispose());
  }
}
