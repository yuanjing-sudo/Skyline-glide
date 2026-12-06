import * as THREE from 'three';
import type {WorldMaterials} from '../models/sharedMaterials';

interface CrossTrain {
  group: THREE.Group;
  x: number;
  speed: number;
  dir: 1 | -1;
}

interface SkyBlimp {
  group: THREE.Group;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  rotors: THREE.Mesh[];
}

export class BackgroundCityRig {
  private disposables: Array<{dispose: () => void}> = [];
  private root = new THREE.Group();
  private crossTrains: CrossTrain[] = [];
  private blimps: SkyBlimp[] = [];
  private orbitalRing: THREE.Mesh;

  constructor(scene: THREE.Scene, mats: WorldMaterials) {
    // 1. Elevated Cross-City Monorail Bridges & Background Express Trains
    const bridgeBeamGeo = new THREE.BoxGeometry(190, 1.4, 2.2);
    const bridgeRailGeo = new THREE.BoxGeometry(190, 0.14, 0.18);
    const trainCarGeo = new THREE.BoxGeometry(11.5, 1.9, 1.85);
    const trainWindowGeo = new THREE.BoxGeometry(9.8, 0.65, 1.92);
    const trainHeadGeo = new THREE.BoxGeometry(0.45, 0.45, 1.94);

    this.disposables.push(
      bridgeBeamGeo,
      bridgeRailGeo,
      trainCarGeo,
      trainWindowGeo,
      trainHeadGeo,
    );

    const bridgeConfigs = [
      {y: 16.5, z: -78, dir: 1 as const, speed: 28},
      {y: 23.0, z: -124, dir: -1 as const, speed: 34},
    ];

    bridgeConfigs.forEach((cfg, idx) => {
      const bridge = new THREE.Group();
      bridge.position.set(0, cfg.y, cfg.z);

      const beam = new THREE.Mesh(bridgeBeamGeo, mats.darkFrameMat);
      const railGlow = new THREE.Mesh(
        bridgeRailGeo,
        idx === 0 ? mats.cyanGlowMat : mats.amberGlowMat,
      );
      railGlow.position.set(0, 0.78, 1.0);
      bridge.add(beam, railGlow);
      this.root.add(bridge);

      // Multi-car illuminated monorail train crossing the skyline
      const trainGroup = new THREE.Group();
      for (let c = 0; c < 3; c++) {
        const car = new THREE.Group();
        car.position.x = (c - 1) * 12.6;
        const hull = new THREE.Mesh(trainCarGeo, mats.tramBodyMat);
        const win = new THREE.Mesh(trainWindowGeo, mats.tramGlassMat);
        win.position.y = 0.25;
        car.add(hull, win);
        if (c === (cfg.dir > 0 ? 2 : 0)) {
          const noseLight = new THREE.Mesh(
            trainHeadGeo,
            idx === 0 ? mats.cyanGlowMat : mats.amberGlowMat,
          );
          noseLight.position.set(cfg.dir * 5.6, -0.2, 0);
          car.add(noseLight);
        }
        trainGroup.add(car);
      }

      const startX = cfg.dir > 0 ? -95 : 95;
      trainGroup.position.set(startX, cfg.y + 1.75, cfg.z);
      this.root.add(trainGroup);
      this.crossTrains.push({
        group: trainGroup,
        x: startX,
        speed: cfg.speed,
        dir: cfg.dir,
      });
    });

    // 2. Overhead Advertising Cyber-Blimps
    const hullGeo = new THREE.CapsuleGeometry(1.7, 7.5, 8, 14);
    hullGeo.rotateZ(Math.PI / 2);
    const gondolaGeo = new THREE.BoxGeometry(3.4, 0.8, 1.1);
    const finGeo = new THREE.BoxGeometry(1.6, 1.6, 0.12);
    const bannerGeo = new THREE.PlaneGeometry(5.8, 2.2);
    const rotorGeo = new THREE.BoxGeometry(0.9, 0.1, 0.18);

    this.disposables.push(
      hullGeo,
      gondolaGeo,
      finGeo,
      bannerGeo,
      rotorGeo,
    );

    [
      {x: -24, y: 26, z: -68, phase: 0.4},
      {x: 26, y: 31, z: -105, phase: 2.1},
    ].forEach((cfg, idx) => {
      const blimp = new THREE.Group();
      const hull = new THREE.Mesh(hullGeo, mats.titaniumMat);
      const gondola = new THREE.Mesh(gondolaGeo, mats.darkFrameMat);
      gondola.position.y = -1.9;

      const topFin = new THREE.Mesh(finGeo, mats.darkFrameMat);
      topFin.position.set(-3.4, 1.5, 0);
      const sideBand = new THREE.Mesh(
        bannerGeo,
        mats.billboardMats[(idx + 1) % mats.billboardMats.length],
      );
      sideBand.position.set(0, -1.9, 0.62);

      const rotors: THREE.Mesh[] = [];
      [-1.4, 1.4].forEach((rz) => {
        const rot = new THREE.Mesh(rotorGeo, mats.cyanGlowMat);
        rot.position.set(0, -1.7, rz);
        blimp.add(rot);
        rotors.push(rot);
      });

      blimp.add(hull, gondola, topFin, sideBand);
      blimp.position.set(cfg.x, cfg.y, cfg.z);
      this.root.add(blimp);
      this.blimps.push({
        group: blimp,
        baseX: cfg.x,
        baseY: cfg.y,
        baseZ: cfg.z,
        phase: cfg.phase,
        rotors,
      });
    });

    // 3. Distant Megastructure Orbital Ring Arch on Horizon
    const ringGeo = new THREE.TorusGeometry(92, 0.85, 8, 64, Math.PI);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.22,
    });
    this.disposables.push(ringGeo, ringMat);
    this.orbitalRing = new THREE.Mesh(ringGeo, ringMat);
    this.orbitalRing.position.set(0, -14, -155);
    this.orbitalRing.rotation.y = 0.14;
    this.orbitalRing.rotation.x = -0.12;
    this.root.add(this.orbitalRing);
    scene.add(this.root);
  }

  public setVisible(visible: boolean) {
    this.root.visible = visible;
  }

  public update(dt: number, elapsed: number, accentHex: number) {
    if (!this.root.visible) return;
    for (const train of this.crossTrains) {
      train.x += train.dir * train.speed * dt;
      if (train.dir > 0 && train.x > 110) train.x = -110;
      if (train.dir < 0 && train.x < -110) train.x = 110;
      train.group.position.x = train.x;
    }

    for (const b of this.blimps) {
      b.group.position.x = b.baseX + Math.sin(elapsed * 0.28 + b.phase) * 4.5;
      b.group.position.y = b.baseY + Math.cos(elapsed * 0.55 + b.phase) * 1.1;
      for (const r of b.rotors) {
        r.rotation.y += dt * 16;
      }
    }

    const ringMat = this.orbitalRing.material as THREE.MeshBasicMaterial;
    ringMat.color.setHex(accentHex);
  }

  public dispose() {
    this.disposables.forEach((d) => d.dispose());
  }
}
