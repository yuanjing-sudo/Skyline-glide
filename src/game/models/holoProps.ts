import * as THREE from 'three';

export interface HoloLaneBeacons {
  update: (elapsed: number, activeLane: number, speedTier: number, multiplier: number) => void;
  dispose: () => void;
}

export function createHoloLaneBeacons(scene: THREE.Scene): HoloLaneBeacons {
  const disposables: Array<{dispose: () => void}> = [];
  const lanePositions = [-3.0, 0, 3.0];

  const stripGeo = new THREE.PlaneGeometry(0.45, 18);
  stripGeo.rotateX(-Math.PI / 2);
  disposables.push(stripGeo);

  const strips: THREE.Mesh[] = [];
  const stripMats: THREE.MeshBasicMaterial[] = [];

  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(mat);
    const mesh = new THREE.Mesh(stripGeo, mat);
    mesh.position.set(lanePositions[i], 0.022, -7.5);
    scene.add(mesh);
    strips.push(mesh);
    stripMats.push(mat);
  }

  // Forward projection chevron frame hovering subtly ahead of active lane
  const chevronShape = new THREE.Shape();
  chevronShape.moveTo(-0.55, 0);
  chevronShape.lineTo(0, 0.35);
  chevronShape.lineTo(0.55, 0);
  chevronShape.lineTo(0.4, -0.08);
  chevronShape.lineTo(0, 0.16);
  chevronShape.lineTo(-0.4, -0.08);
  chevronShape.closePath();

  const chevGeo = new THREE.ShapeGeometry(chevronShape);
  chevGeo.rotateX(-Math.PI / 2);
  const chevMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(chevGeo, chevMat);

  const chevrons: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(chevGeo, chevMat);
    c.position.set(0, 0.03, -4 - i * 3.5);
    scene.add(c);
    chevrons.push(c);
  }

  return {
    update: (elapsed, activeLane, speedTier, multiplier) => {
      const targetColor =
        multiplier >= 3
          ? 0xef4444
          : multiplier === 2
            ? 0xf59e0b
            : speedTier >= 4
              ? 0xf59e0b
              : 0x06b6d4;

      for (let i = 0; i < 3; i++) {
        const isActive = i === activeLane;
        stripMats[i].color.setHex(targetColor);
        stripMats[i].opacity = isActive ? 0.22 : 0.04;
      }

      chevMat.color.setHex(targetColor);
      const targetX = lanePositions[activeLane] ?? 0;
      for (let i = 0; i < chevrons.length; i++) {
        const c = chevrons[i];
        c.position.x = THREE.MathUtils.lerp(c.position.x, targetX, 0.25);
        const pulse = (elapsed * 6 - i * 0.9) % 3;
        c.scale.setScalar(0.85 + Math.sin(pulse) * 0.12);
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
