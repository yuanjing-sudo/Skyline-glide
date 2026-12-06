import * as THREE from 'three';
import type {WorldMaterials} from './sharedMaterials';

export interface DroneRig {
  group: THREE.Group;
  leftRotor: THREE.Mesh;
  rightRotor: THREE.Mesh;
}

export class ObstacleFactory {
  private mats: WorldMaterials;
  private disposables: THREE.BufferGeometry[] = [];

  // Shared obstacle geometries for zero-allocation spawning
  private tramHullGeo: THREE.BoxGeometry;
  private tramBogieGeo: THREE.BoxGeometry;
  private tramNoseGeo: THREE.BoxGeometry;
  private tramWindshieldGeo: THREE.BoxGeometry;
  private tramSidePanelGeo: THREE.BoxGeometry;
  private tramRoofGeo: THREE.BoxGeometry;
  private tramRoofTrimGeo: THREE.BoxGeometry;
  private tramHeadlightGeo: THREE.BoxGeometry;
  private tramVentGeo: THREE.BoxGeometry;

  private barrierFootGeo: THREE.BoxGeometry;
  private barrierPostGeo: THREE.BoxGeometry;
  private barrierBeamGeo: THREE.BoxGeometry;
  private barrierLaserGeo: THREE.CylinderGeometry;

  private gatePylonGeo: THREE.BoxGeometry;
  private gateTrussGeo: THREE.BoxGeometry;
  private gateLaserGeo: THREE.BoxGeometry;
  private gateBeaconGeo: THREE.BoxGeometry;

  private rampGeo: THREE.ExtrudeGeometry;
  private rampRailGeo: THREE.BoxGeometry;

  private boostBaseGeo: THREE.BoxGeometry;
  private boostRimGeo: THREE.BoxGeometry;

  private grindPipeGeo: THREE.TubeGeometry;
  private grindPostGeo: THREE.CylinderGeometry;

  private droneBodyGeo: THREE.BoxGeometry;
  private dronePodGeo: THREE.CylinderGeometry;
  private droneRotorGeo: THREE.BoxGeometry;
  private droneBeaconGeo: THREE.OctahedronGeometry;
  private droneScannerGeo: THREE.BoxGeometry;

  private shardCoreGeo: THREE.OctahedronGeometry;
  private shardCageGeo: THREE.OctahedronGeometry;
  private shardRingGeo: THREE.TorusGeometry;

  private pickupTorusGeo: THREE.TorusGeometry;
  private pickupDiscGeo: THREE.CylinderGeometry;
  private pickupStudGeo: THREE.OctahedronGeometry;

  constructor(mats: WorldMaterials) {
    this.mats = mats;

    // Tram geometries
    this.tramHullGeo = new THREE.BoxGeometry(2.3, 2.25, 11.4);
    this.tramBogieGeo = new THREE.BoxGeometry(2.05, 0.28, 10.8);
    this.tramNoseGeo = new THREE.BoxGeometry(2.26, 1.32, 1.15);
    this.tramWindshieldGeo = new THREE.BoxGeometry(2.04, 0.72, 0.16);
    this.tramSidePanelGeo = new THREE.BoxGeometry(2.34, 1.35, 9.8);
    this.tramRoofGeo = new THREE.BoxGeometry(2.12, 0.14, 11.0);
    this.tramRoofTrimGeo = new THREE.BoxGeometry(0.12, 0.08, 10.6);
    this.tramHeadlightGeo = new THREE.BoxGeometry(0.45, 0.14, 0.12);
    this.tramVentGeo = new THREE.BoxGeometry(1.1, 0.16, 1.8);

    // Low barrier geometries
    this.barrierFootGeo = new THREE.BoxGeometry(0.24, 0.12, 0.65);
    this.barrierPostGeo = new THREE.BoxGeometry(0.14, 0.95, 0.14);
    this.barrierBeamGeo = new THREE.BoxGeometry(2.35, 0.42, 0.18);
    this.barrierLaserGeo = new THREE.CylinderGeometry(0.045, 0.045, 2.25, 10);
    this.barrierLaserGeo.rotateZ(Math.PI / 2);

    // Overhead gate geometries
    this.gatePylonGeo = new THREE.BoxGeometry(0.22, 2.75, 0.28);
    this.gateTrussGeo = new THREE.BoxGeometry(2.55, 0.72, 0.34);
    this.gateLaserGeo = new THREE.BoxGeometry(2.22, 0.14, 0.12);
    this.gateBeaconGeo = new THREE.BoxGeometry(1.6, 0.14, 0.24);

    // Launch ramp geometry
    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(5.6, 0);
    rampShape.lineTo(5.6, 2.52);
    rampShape.closePath();
    this.rampGeo = new THREE.ExtrudeGeometry(rampShape, {
      depth: 2.15,
      bevelEnabled: false,
    });
    this.rampGeo.translate(-2.8, 0, -1.075);
    this.rampGeo.rotateY(Math.PI / 2);
    this.rampRailGeo = new THREE.BoxGeometry(0.1, 0.08, 6.1);

    // Boost pad geometry
    this.boostBaseGeo = new THREE.BoxGeometry(2.15, 0.05, 4.4);
    this.boostRimGeo = new THREE.BoxGeometry(2.32, 0.07, 4.55);

    // Grind rail pipe geometry (16m long elevated tubular rail at y = 1.18)
    const railCurve = new THREE.LineCurve3(
      new THREE.Vector3(0, 1.18, 8.0),
      new THREE.Vector3(0, 1.18, -8.0),
    );
    this.grindPipeGeo = new THREE.TubeGeometry(railCurve, 8, 0.13, 10, false);
    this.grindPostGeo = new THREE.CylinderGeometry(0.09, 0.13, 1.18, 8);

    // Patrolling Drone geometries
    this.droneBodyGeo = new THREE.BoxGeometry(1.25, 0.42, 1.05);
    this.dronePodGeo = new THREE.CylinderGeometry(0.26, 0.22, 0.22, 12);
    this.droneRotorGeo = new THREE.BoxGeometry(0.95, 0.03, 0.11);
    this.droneBeaconGeo = new THREE.OctahedronGeometry(0.18, 0);
    this.droneScannerGeo = new THREE.BoxGeometry(1.65, 0.1, 0.14);

    // Digital Memory Shard geometries
    this.shardCoreGeo = new THREE.OctahedronGeometry(0.32, 0);
    this.shardCoreGeo.scale(0.78, 1.38, 0.78);
    this.shardCageGeo = new THREE.OctahedronGeometry(0.46, 0);
    this.shardCageGeo.scale(0.85, 1.48, 0.85);
    this.shardRingGeo = new THREE.TorusGeometry(0.42, 0.025, 8, 20);

    // Multiplier / Powerup geometries
    this.pickupTorusGeo = new THREE.TorusGeometry(0.55, 0.075, 10, 28);
    this.pickupDiscGeo = new THREE.CylinderGeometry(0.49, 0.49, 0.09, 24);
    this.pickupDiscGeo.rotateX(Math.PI / 2);
    this.pickupStudGeo = new THREE.OctahedronGeometry(0.11, 0);

    this.disposables.push(
      this.tramHullGeo,
      this.tramBogieGeo,
      this.tramNoseGeo,
      this.tramWindshieldGeo,
      this.tramSidePanelGeo,
      this.tramRoofGeo,
      this.tramRoofTrimGeo,
      this.tramHeadlightGeo,
      this.tramVentGeo,
      this.barrierFootGeo,
      this.barrierPostGeo,
      this.barrierBeamGeo,
      this.barrierLaserGeo,
      this.gatePylonGeo,
      this.gateTrussGeo,
      this.gateLaserGeo,
      this.gateBeaconGeo,
      this.rampGeo,
      this.rampRailGeo,
      this.boostBaseGeo,
      this.boostRimGeo,
      this.grindPipeGeo,
      this.grindPostGeo,
      this.droneBodyGeo,
      this.dronePodGeo,
      this.droneRotorGeo,
      this.droneBeaconGeo,
      this.droneScannerGeo,
      this.shardCoreGeo,
      this.shardCageGeo,
      this.shardRingGeo,
      this.pickupTorusGeo,
      this.pickupDiscGeo,
      this.pickupStudGeo,
    );
  }

  public createCyberTram(isMoving: boolean): THREE.Group {
    const group = new THREE.Group();

    const hull = new THREE.Mesh(this.tramHullGeo, this.mats.tramBodyMat);
    hull.position.y = 1.28;
    hull.castShadow = true;
    hull.receiveShadow = true;
    group.add(hull);

    const bogie = new THREE.Mesh(this.tramBogieGeo, this.mats.darkFrameMat);
    bogie.position.y = 0.15;
    group.add(bogie);

    const nose = new THREE.Mesh(this.tramNoseGeo, this.mats.darkFrameMat);
    nose.position.set(0, 1.0, 5.75);
    nose.rotation.x = 0.22;
    group.add(nose);

    const windshield = new THREE.Mesh(this.tramWindshieldGeo, this.mats.tramGlassMat);
    windshield.position.set(0, 1.82, 5.78);
    windshield.rotation.x = -0.28;
    group.add(windshield);

    const sidePanel = new THREE.Mesh(this.tramSidePanelGeo, this.mats.tramSideMat);
    sidePanel.position.y = 1.38;
    group.add(sidePanel);

    const roof = new THREE.Mesh(this.tramRoofGeo, this.mats.titaniumMat);
    roof.position.y = 2.45;
    roof.receiveShadow = true;
    group.add(roof);

    const vent1 = new THREE.Mesh(this.tramVentGeo, this.mats.darkFrameMat);
    vent1.position.set(0, 2.55, -2.8);
    const vent2 = new THREE.Mesh(this.tramVentGeo, this.mats.darkFrameMat);
    vent2.position.set(0, 2.55, 2.8);
    group.add(vent1, vent2);

    const trimMat = isMoving ? this.mats.redGlowMat : this.mats.cyanGlowMat;
    const leftTrim = new THREE.Mesh(this.tramRoofTrimGeo, trimMat);
    leftTrim.position.set(-0.98, 2.52, 0);
    const rightTrim = new THREE.Mesh(this.tramRoofTrimGeo, trimMat);
    rightTrim.position.set(0.98, 2.52, 0);
    group.add(leftTrim, rightTrim);

    const hlMat = isMoving ? this.mats.redGlowMat : this.mats.amberGlowMat;
    const hlLeft = new THREE.Mesh(this.tramHeadlightGeo, hlMat);
    hlLeft.position.set(-0.72, 0.72, 6.26);
    const hlRight = new THREE.Mesh(this.tramHeadlightGeo, hlMat);
    hlRight.position.set(0.72, 0.72, 6.26);
    group.add(hlLeft, hlRight);

    return group;
  }

  public createLowBarrier(): THREE.Group {
    const group = new THREE.Group();

    const leftFoot = new THREE.Mesh(this.barrierFootGeo, this.mats.darkFrameMat);
    leftFoot.position.set(-1.05, 0.06, 0);
    const rightFoot = new THREE.Mesh(this.barrierFootGeo, this.mats.darkFrameMat);
    rightFoot.position.set(1.05, 0.06, 0);

    const leftPost = new THREE.Mesh(this.barrierPostGeo, this.mats.titaniumMat);
    leftPost.position.set(-1.05, 0.5, 0);
    const rightPost = new THREE.Mesh(this.barrierPostGeo, this.mats.titaniumMat);
    rightPost.position.set(1.05, 0.5, 0);

    const beam = new THREE.Mesh(this.barrierBeamGeo, this.mats.chevronMat);
    beam.position.set(0, 0.55, 0);
    beam.castShadow = true;

    const laser = new THREE.Mesh(this.barrierLaserGeo, this.mats.redGlowMat);
    laser.position.set(0, 0.92, 0);

    group.add(leftFoot, rightFoot, leftPost, rightPost, beam, laser);
    return group;
  }

  public createOverheadGate(): THREE.Group {
    const group = new THREE.Group();

    const leftPylon = new THREE.Mesh(this.gatePylonGeo, this.mats.darkFrameMat);
    leftPylon.position.set(-1.18, 1.375, 0);
    const rightPylon = new THREE.Mesh(this.gatePylonGeo, this.mats.darkFrameMat);
    rightPylon.position.set(1.18, 1.375, 0);

    const truss = new THREE.Mesh(this.gateTrussGeo, this.mats.chevronMat);
    truss.position.set(0, 2.05, 0);
    truss.castShadow = true;

    const laserBar = new THREE.Mesh(this.gateLaserGeo, this.mats.redGlowMat);
    laserBar.position.set(0, 1.48, 0);

    const beacon = new THREE.Mesh(this.gateBeaconGeo, this.mats.amberGlowMat);
    beacon.position.set(0, 2.52, 0);

    group.add(leftPylon, rightPylon, truss, laserBar, beacon);
    return group;
  }

  public createLaunchRamp(): THREE.Group {
    const group = new THREE.Group();

    const rampMesh = new THREE.Mesh(this.rampGeo, this.mats.darkFrameMat);
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    group.add(rampMesh);

    const slopeAngle = Math.atan2(2.52, 5.6);
    [-1.02, 1.02].forEach((xOff) => {
      const rail = new THREE.Mesh(this.rampRailGeo, this.mats.cyanGlowMat);
      rail.position.set(xOff, 1.28, 0);
      rail.rotation.x = slopeAngle;
      group.add(rail);
    });

    return group;
  }

  public createBoostPad(): THREE.Group {
    const group = new THREE.Group();
    const rim = new THREE.Mesh(this.boostRimGeo, this.mats.darkFrameMat);
    rim.position.y = 0.025;
    const pad = new THREE.Mesh(this.boostBaseGeo, this.mats.boostPadMat);
    pad.position.y = 0.045;
    group.add(rim, pad);
    return group;
  }

  public createGrindRail(): THREE.Group {
    const group = new THREE.Group();
    const pipe = new THREE.Mesh(this.grindPipeGeo, this.mats.grindRailMat);
    pipe.castShadow = true;
    group.add(pipe);

    [-6.2, 0, 6.2].forEach((zOff) => {
      const post = new THREE.Mesh(this.grindPostGeo, this.mats.darkFrameMat);
      post.position.set(0, 0.59, zOff);
      group.add(post);
    });

    return group;
  }

  public createHoverDrone(): DroneRig {
    const group = new THREE.Group();

    const body = new THREE.Mesh(this.droneBodyGeo, this.mats.droneHullMat);
    body.position.y = 1.08;
    body.castShadow = true;
    group.add(body);

    const leftPod = new THREE.Mesh(this.dronePodGeo, this.mats.titaniumMat);
    leftPod.position.set(-0.78, 1.15, 0);
    const rightPod = new THREE.Mesh(this.dronePodGeo, this.mats.titaniumMat);
    rightPod.position.set(0.78, 1.15, 0);
    group.add(leftPod, rightPod);

    const leftRotor = new THREE.Mesh(this.droneRotorGeo, this.mats.cyanGlowMat);
    leftRotor.position.set(-0.78, 1.3, 0);
    const rightRotor = new THREE.Mesh(this.droneRotorGeo, this.mats.cyanGlowMat);
    rightRotor.position.set(0.78, 1.3, 0);
    group.add(leftRotor, rightRotor);

    const beacon = new THREE.Mesh(this.droneBeaconGeo, this.mats.redGlowMat);
    beacon.position.set(0, 1.42, 0);
    const scanner = new THREE.Mesh(this.droneScannerGeo, this.mats.amberGlowMat);
    scanner.position.set(0, 0.85, 0.48);
    group.add(beacon, scanner);

    return {group, leftRotor, rightRotor};
  }

  public createMemoryShard(): THREE.Group {
    const group = new THREE.Group();
    const core = new THREE.Mesh(this.shardCoreGeo, this.mats.shardCoreMat);
    const cage = new THREE.Mesh(this.shardCageGeo, this.mats.shardCageMat);
    const ring = new THREE.Mesh(this.shardRingGeo, this.mats.cyanGlowMat);
    ring.rotation.x = Math.PI / 2.6;
    group.add(core, cage, ring);
    return group;
  }

  public createPowerMedallion(
    kind: 'mult2' | 'mult3' | 'magnet' | 'shield',
  ): THREE.Group {
    const group = new THREE.Group();
    const ringMat =
      kind === 'mult3'
        ? this.mats.redGlowMat
        : kind === 'mult2'
          ? this.mats.amberGlowMat
          : kind === 'shield'
            ? this.mats.emeraldGlowMat
            : this.mats.cyanGlowMat;

    const faceMat =
      kind === 'mult3'
        ? this.mats.mult3xFaceMat
        : kind === 'mult2'
          ? this.mats.mult2xFaceMat
          : kind === 'shield'
            ? this.mats.shieldFaceMat
            : this.mats.magnetFaceMat;

    const torus = new THREE.Mesh(this.pickupTorusGeo, ringMat);
    const disc = new THREE.Mesh(this.pickupDiscGeo, faceMat);
    group.add(torus, disc);

    [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((ang) => {
      const stud = new THREE.Mesh(this.pickupStudGeo, this.mats.titaniumMat);
      stud.position.set(Math.cos(ang) * 0.7, Math.sin(ang) * 0.7, 0);
      group.add(stud);
    });

    return group;
  }

  public dispose() {
    this.disposables.forEach((g) => g.dispose());
  }
}
