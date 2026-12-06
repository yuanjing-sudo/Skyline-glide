import * as THREE from 'three';
import type {GalaxyTextures} from './galaxyTextures';

export interface GalaxyNebulaArchesBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface FloatingObelisk {
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  baseX: number;
  baseY: number;
  z: number;
  phase: number;
}

/**
 * Adds a breathtaking colossal spiral galaxy whirlpool made of 1,500 multi-colored
 * spiral-arm particles rotating slowly in the upper cosmic horizon, paired with
 * illuminated ancient cosmic rune obelisks and floating nebula gas monoliths.
 */
export function buildGalaxyNebulaArchesAndRings(
  parent: THREE.Group,
  textures: GalaxyTextures,
): GalaxyNebulaArchesBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const obelisks: FloatingObelisk[] = [];

  // 1. Massive 1,500-Star Logarithmic Spiral Galaxy Disk floating at High Horizon
  const spiralCount = 1500;
  const spiralGeo = new THREE.BufferGeometry();
  const sPos = new Float32Array(spiralCount * 3);
  const sCol = new Float32Array(spiralCount * 3);
  const armColors = [
    new THREE.Color(0xfef08a),
    new THREE.Color(0x60a5fa),
    new THREE.Color(0xe879f9),
    new THREE.Color(0xfca5a5),
  ];

  for (let i = 0; i < spiralCount; i++) {
    const t = i / spiralCount;
    const arm = i % 3;
    const radius = 3.5 + Math.pow(t, 0.72) * 52;
    const angle = arm * ((Math.PI * 2) / 3) + radius * 0.24 + (Math.random() - 0.5) * 0.65;
    const thickness = (1 - t) * 3.4 + 0.6;

    sPos[i * 3] = Math.cos(angle) * radius;
    sPos[i * 3 + 1] = (Math.random() - 0.5) * thickness;
    sPos[i * 3 + 2] = Math.sin(angle) * radius;

    const c = armColors[i % armColors.length];
    sCol[i * 3] = c.r;
    sCol[i * 3 + 1] = c.g;
    sCol[i * 3 + 2] = c.b;
  }

  spiralGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  spiralGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));

  const spiralMat = new THREE.PointsMaterial({
    size: 0.95,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const spiralCoreGeo = new THREE.SphereGeometry(4.2, 20, 16);
  const spiralCoreMat = new THREE.MeshBasicMaterial({color: 0xfef9c3});
  const spiralGroup = new THREE.Group();
  spiralGroup.add(
    new THREE.Points(spiralGeo, spiralMat),
    new THREE.Mesh(spiralCoreGeo, spiralCoreMat),
  );
  spiralGroup.position.set(14, 48, -172);
  spiralGroup.rotation.set(0.75, 0.18, -0.28);
  parent.add(spiralGroup);

  // 2. Ancient Cosmic Rune Obelisks & Orbital Halo Rings Flanking the Star Bridge
  const obeliskBodyGeo = new THREE.ConeGeometry(0.85, 5.2, 4);
  const obeliskBaseGeo = new THREE.ConeGeometry(0.85, 1.8, 4);
  obeliskBaseGeo.rotateX(Math.PI);
  const obeliskRingGeo = new THREE.TorusGeometry(1.55, 0.1, 8, 24);
  const obeliskGemGeo = new THREE.OctahedronGeometry(0.55, 0);

  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    emissive: 0x312e81,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.72,
  });

  const goldGemMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xfacc15,
    emissiveIntensity: 1.85,
    roughness: 0.15,
  });

  const haloMat = new THREE.MeshBasicMaterial({
    map: textures.ringMaps[0],
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.78,
  });

  disposables.push(
    spiralGeo,
    spiralMat,
    spiralCoreGeo,
    spiralCoreMat,
    obeliskBodyGeo,
    obeliskBaseGeo,
    obeliskRingGeo,
    obeliskGemGeo,
    slateMat,
    goldGemMat,
    haloMat,
  );

  const count = 8;
  const span = 208;
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -10 - i * (span / count);
    const baseX = side * (9.8 + (i % 3) * 1.8);
    const baseY = 2.6 + (i % 3) * 1.4;

    const g = new THREE.Group();
    const topCone = new THREE.Mesh(obeliskBodyGeo, slateMat);
    topCone.position.y = 2.6;
    const botCone = new THREE.Mesh(obeliskBaseGeo, slateMat);
    botCone.position.y = -0.9;
    const core = new THREE.Mesh(obeliskGemGeo, goldGemMat);
    core.position.y = 6.1;
    const ring = new THREE.Mesh(obeliskRingGeo, haloMat);
    ring.position.y = 2.6;
    ring.rotation.x = Math.PI / 2.2;

    g.add(topCone, botCone, core, ring);
    g.position.set(baseX, baseY, z);
    parent.add(g);

    obelisks.push({
      group: g,
      core,
      ring,
      baseX,
      baseY,
      z,
      phase: i * 1.15,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      spiralGroup.rotation.y += dt * 0.12;
      const stepZ = forwardSpeed * dt;
      for (const ob of obelisks) {
        ob.z += stepZ * 0.85;
        if (ob.z > 22) ob.z -= span;
        ob.group.position.set(
          ob.baseX,
          ob.baseY + Math.sin(elapsed * 1.8 + ob.phase) * 0.45,
          ob.z,
        );
        ob.core.rotation.y += dt * 2.1;
        ob.ring.rotation.z += dt * 1.3;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
