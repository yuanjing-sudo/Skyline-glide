import * as THREE from 'three';

export class BoardUnderLightRig {
  private underGlowLight: THREE.PointLight | null = null;
  private wingLeftMat: THREE.MeshBasicMaterial;
  private wingRightMat: THREE.MeshBasicMaterial;
  private wingGeo: THREE.BoxGeometry;
  private wingLeft: THREE.Mesh;
  private wingRight: THREE.Mesh;
  private tmpColor = new THREE.Color();

  constructor(
    scene: THREE.Scene,
    boardGroup: THREE.Group,
    isSoftwareGl: boolean,
  ) {
    if (!isSoftwareGl) {
      this.underGlowLight = new THREE.PointLight(0x06b6d4, 2.2, 8.5, 1.8);
      this.underGlowLight.position.set(0, 0.35, 0);
      scene.add(this.underGlowLight);
    }

    // Lateral plasma wing streaks attached to the hover-deck sides during high speed/boost
    this.wingGeo = new THREE.BoxGeometry(0.03, 0.04, 1.35);
    this.wingLeftMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.wingRightMat = this.wingLeftMat.clone();

    this.wingLeft = new THREE.Mesh(this.wingGeo, this.wingLeftMat);
    this.wingLeft.position.set(-0.24, 0.06, 0.12);
    this.wingRight = new THREE.Mesh(this.wingGeo, this.wingRightMat);
    this.wingRight.position.set(0.24, 0.06, 0.12);

    boardGroup.add(this.wingLeft, this.wingRight);
  }

  public update(
    dt: number,
    elapsed: number,
    playerX: number,
    playerY: number,
    speedTier: number,
    multiplier: number,
    boostActive: boolean,
    liveryHex: number,
  ) {
    const activeHex = boostActive
      ? 0xf59e0b
      : multiplier >= 3
        ? 0xef4444
        : multiplier === 2
          ? 0xf59e0b
          : liveryHex;

    if (this.underGlowLight) {
      this.underGlowLight.position.set(playerX, playerY + 0.36, 0.1);
      this.tmpColor.setHex(activeHex);
      this.underGlowLight.color.lerp(this.tmpColor, 1 - Math.exp(-10 * dt));
      const baseIntensity = 1.6 + (speedTier - 1) * 0.55 + (boostActive ? 1.8 : 0);
      this.underGlowLight.intensity =
        baseIntensity + Math.sin(elapsed * 14) * 0.22;
    }

    const streakOpacity = boostActive
      ? 0.85
      : speedTier >= 3
        ? 0.35 + (speedTier - 2) * 0.18
        : 0.0;

    this.wingLeftMat.color.setHex(activeHex);
    this.wingRightMat.color.setHex(activeHex);
    this.wingLeftMat.opacity = streakOpacity;
    this.wingRightMat.opacity = streakOpacity;

    const stretchZ = 0.8 + (speedTier - 1) * 0.35 + (boostActive ? 0.65 : 0);
    this.wingLeft.scale.z = stretchZ;
    this.wingRight.scale.z = stretchZ;
  }

  public dispose() {
    this.wingGeo.dispose();
    this.wingLeftMat.dispose();
    this.wingRightMat.dispose();
  }
}
