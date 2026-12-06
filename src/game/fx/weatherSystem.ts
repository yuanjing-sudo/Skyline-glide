import * as THREE from 'three';

const RAIN_STREAK_COUNT = 220;
const SEARCHLIGHT_COUNT = 6;
const SPEED_WARP_COUNT = 48;

interface RainDrop {
  x: number;
  y: number;
  z: number;
  speed: number;
  length: number;
}

interface SearchlightBeam {
  mesh: THREE.Mesh;
  baseAngle: number;
  phase: number;
  speed: number;
}

interface SpeedWarpLine {
  x: number;
  y: number;
  z: number;
  speed: number;
}

export class CyberWeatherSystem {
  private rainMesh: THREE.InstancedMesh;
  private rainGeo: THREE.BoxGeometry;
  private rainMat: THREE.MeshBasicMaterial;
  private rainDrops: RainDrop[];

  private warpMesh: THREE.InstancedMesh;
  private warpGeo: THREE.BoxGeometry;
  private warpMat: THREE.MeshBasicMaterial;
  private warpLines: SpeedWarpLine[];

  private beamGeo: THREE.ConeGeometry;
  private beamMat: THREE.MeshBasicMaterial;
  private beams: SearchlightBeam[] = [];

  private dummy = new THREE.Object3D();
  private color = new THREE.Color();

  constructor(scene: THREE.Scene, isSoftwareGl: boolean) {
    // 1. Angled Cyber-Rain / Quantum Embers
    this.rainGeo = new THREE.BoxGeometry(0.025, 0.85, 0.025);
    this.rainMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.rainMesh = new THREE.InstancedMesh(
      this.rainGeo,
      this.rainMat,
      RAIN_STREAK_COUNT,
    );
    this.rainMesh.frustumCulled = false;

    this.rainDrops = Array.from({length: RAIN_STREAK_COUNT}, () => ({
      x: (Math.random() - 0.5) * 34,
      y: Math.random() * 24,
      z: -Math.random() * 90 + 8,
      speed: 24 + Math.random() * 14,
      length: 0.8 + Math.random() * 0.9,
    }));

    for (let i = 0; i < RAIN_STREAK_COUNT; i++) {
      this.rainMesh.setColorAt(
        i,
        this.color.setHex(i % 4 === 0 ? 0x38bdf8 : 0x94a3b8),
      );
    }
    if (this.rainMesh.instanceColor) this.rainMesh.instanceColor.needsUpdate = true;
    scene.add(this.rainMesh);

    // 2. High-Speed Edge Warp Streaks (visible at Speed Tier 2+)
    this.warpGeo = new THREE.BoxGeometry(0.035, 0.035, 3.6);
    this.warpMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.warpMesh = new THREE.InstancedMesh(
      this.warpGeo,
      this.warpMat,
      SPEED_WARP_COUNT,
    );
    this.warpMesh.frustumCulled = false;

    this.warpLines = Array.from({length: SPEED_WARP_COUNT}, (_, i) => {
      const angle = (i / SPEED_WARP_COUNT) * Math.PI * 2;
      const radius = 5.4 + (i % 4) * 1.1;
      return {
        x: Math.cos(angle) * radius,
        y: 2.8 + Math.sin(angle) * (radius * 0.55),
        z: -Math.random() * 65,
        speed: 45 + Math.random() * 25,
      };
    });
    scene.add(this.warpMesh);

    // 3. Distant Skyline Volumetric Searchlights
    this.beamGeo = new THREE.ConeGeometry(4.5, 68, 12, 1, true);
    this.beamGeo.translate(0, 34, 0);
    this.beamMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: isSoftwareGl ? 0.035 : 0.055,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    for (let i = 0; i < SEARCHLIGHT_COUNT; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const beam = new THREE.Mesh(this.beamGeo, this.beamMat);
      beam.position.set(side * (20 + (i % 3) * 8), -8, -45 - i * 22);
      const baseAngle = side * -0.22;
      beam.rotation.z = baseAngle;
      scene.add(beam);
      this.beams.push({
        mesh: beam,
        baseAngle,
        phase: i * 1.4,
        speed: 0.35 + (i % 3) * 0.14,
      });
    }
  }

  public update(
    dt: number,
    elapsed: number,
    forwardSpeed: number,
    speedTier: number,
    accentHex: number,
    districtIndex: number,
  ) {
    // Update searchlight sweep and color (only visible in Cyber Skyscrapers & Night City)
    const showBeams = districtIndex === 1 || districtIndex === 2;
    this.beamMat.color.lerp(this.color.setHex(accentHex), 1 - Math.exp(-2 * dt));
    for (const b of this.beams) {
      b.mesh.visible = showBeams;
      if (showBeams) {
        b.mesh.rotation.z =
          b.baseAngle + Math.sin(elapsed * b.speed + b.phase) * 0.24;
        b.mesh.rotation.x = Math.cos(elapsed * b.speed * 0.7 + b.phase) * 0.16;
      }
    }

    // Hide outdoor precipitation inside the enclosed sewer tunnel
    if (districtIndex === 3) {
      this.rainMesh.visible = false;
    } else {
      this.rainMesh.visible = true;
      const isGalaxy = districtIndex === 4;
      const isMeadow = districtIndex === 5;
      this.rainMat.opacity = isGalaxy ? 0.5 : isMeadow ? 0.52 : districtIndex === 2 ? 0.2 : 0.34;

      for (let i = 0; i < RAIN_STREAK_COUNT; i++) {
        const drop = this.rainDrops[i];
        if (isGalaxy) {
          drop.y += drop.speed * 0.12 * dt;
        } else if (isMeadow) {
          drop.y -= drop.speed * 0.16 * dt;
        } else {
          drop.y -= drop.speed * dt;
        }
        drop.z += forwardSpeed * 0.88 * dt;

        if (drop.y < -1) drop.y = 22 + Math.random() * 4;
        if (drop.y > 26) drop.y = 0;
        if (drop.z > 10) drop.z -= 96;

        this.dummy.position.set(
          drop.x + (isMeadow ? Math.sin(elapsed * 2 + i) * 0.6 : 0),
          drop.y,
          drop.z,
        );
        this.dummy.rotation.set(
          isGalaxy ? 0.08 : isMeadow ? Math.sin(elapsed + i) * 0.7 : 0.38,
          0,
          isMeadow ? Math.cos(elapsed + i) * 0.6 : 0,
        );
        this.dummy.scale.set(
          isMeadow ? 2.4 : 1,
          isMeadow ? 0.25 : drop.length,
          isMeadow ? 2.4 : 1,
        );
        this.dummy.updateMatrix();
        this.rainMesh.setMatrixAt(i, this.dummy.matrix);

        if (isGalaxy) {
          this.rainMesh.setColorAt(
            i,
            this.color.setHex(i % 2 === 0 ? 0xfde047 : 0x93c5fd),
          );
        } else if (isMeadow) {
          this.rainMesh.setColorAt(
            i,
            this.color.setHex(i % 2 === 0 ? 0xf472b6 : 0xc084fc),
          );
        } else {
          this.rainMesh.setColorAt(
            i,
            this.color.setHex(i % 4 === 0 ? accentHex : 0x94a3b8),
          );
        }
      }
      this.rainMesh.instanceMatrix.needsUpdate = true;
      if (this.rainMesh.instanceColor) this.rainMesh.instanceColor.needsUpdate = true;
    }

    // Speed-warp peripheral lines intensify on Tier 2..4
    const warpActive = speedTier >= 2 || forwardSpeed > 30;
    const warpAlpha = warpActive
      ? Math.min(0.65, 0.16 + (speedTier - 1) * 0.15)
      : 0;
    this.warpMat.opacity = warpAlpha;
    this.warpMat.color.setHex(speedTier >= 4 ? 0xf59e0b : accentHex);

    if (warpAlpha > 0.01) {
      this.warpMesh.visible = true;
      for (let i = 0; i < SPEED_WARP_COUNT; i++) {
        const w = this.warpLines[i];
        w.z += (w.speed + forwardSpeed) * dt;
        if (w.z > 12) {
          w.z = -65 - Math.random() * 25;
        }
        this.dummy.position.set(w.x, w.y, w.z);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1, 1, 0.8 + speedTier * 0.35);
        this.dummy.updateMatrix();
        this.warpMesh.setMatrixAt(i, this.dummy.matrix);
      }
      this.warpMesh.instanceMatrix.needsUpdate = true;
    } else {
      this.warpMesh.visible = false;
    }
  }

  public dispose() {
    this.rainGeo.dispose();
    this.rainMat.dispose();
    this.warpGeo.dispose();
    this.warpMat.dispose();
    this.beamGeo.dispose();
    this.beamMat.dispose();
  }
}
