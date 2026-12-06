import * as THREE from 'three';
import type {GalaxyTextures} from './galaxyTextures';

export interface GalaxyMeteorsAuroraBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface MeteorItem {
  x: number;
  y: number;
  z: number;
  scale: number;
  rx: number;
  ry: number;
  spin: number;
}

/**
 * Populates outer deep-space flanks with dull, non-bright cratered meteoroid streams
 * (keeping meteors distinctly matte charcoal-brown so luminous yellow and multi-spectral
 * stars remain crisp and brilliant), plus sweeping cosmic solar-wind ribbons.
 */
export function buildGalaxyMeteorFieldsAndAurora(
  parent: THREE.Group,
  textures: GalaxyTextures,
): GalaxyMeteorsAuroraBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const dummy = new THREE.Object3D();

  // 1. Craggy, Cratered Non-Bright Dull Meteor Geometry & Matte Rock Material
  const rockGeo = new THREE.IcosahedronGeometry(1.1, 1);
  const posAttr = rockGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const dent =
      0.76 +
      0.22 * Math.sin(x * 3.4 + y * 2.3) +
      0.14 * Math.cos(z * 4.1 - x * 1.8);
    posAttr.setXYZ(i, x * dent, y * dent * 0.85, z * dent);
  }
  rockGeo.computeVertexNormals();

  // Explicitly dull, rough non-bright charcoal/iron-slate material (zero emissive!)
  const dullMeteorMat = new THREE.MeshStandardMaterial({
    map: textures.meteorRockMap,
    color: 0x3b3634,
    roughness: 0.96,
    metalness: 0.04,
    flatShading: true,
  });

  const meteorCount = 110;
  const meteorMesh = new THREE.InstancedMesh(rockGeo, dullMeteorMat, meteorCount);
  meteorMesh.frustumCulled = false;

  const meteors: MeteorItem[] = Array.from({length: meteorCount}, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    return {
      x: side * (11.5 + (i % 7) * 4.5 + Math.random() * 6),
      y: -4 + (i % 9) * 3.2 + Math.random() * 3,
      z: 16 - (i / meteorCount) * 212,
      scale: 0.55 + (i % 5) * 0.36,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      spin: (i % 2 === 0 ? 1 : -1) * (0.4 + (i % 4) * 0.25),
    };
  });
  parent.add(meteorMesh);

  // 2. Flowing Cosmic Solar-Wind Aurora Ribbons soaring overhead
  const ribbonGeo = new THREE.PlaneGeometry(7.5, 195, 6, 36);
  ribbonGeo.rotateX(-Math.PI / 2);
  const rPos = ribbonGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const z = rPos.getZ(i);
    const x = rPos.getX(i);
    rPos.setY(i, Math.sin(z * 0.065) * 2.8 + Math.cos(x * 0.5) * 0.65);
  }
  ribbonGeo.computeVertexNormals();

  const ribbonMatA = new THREE.MeshBasicMaterial({
    map: textures.nebulaMaps[0],
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ribbonMatB = new THREE.MeshBasicMaterial({
    map: textures.nebulaMaps[1 % textures.nebulaMaps.length],
    color: 0xc084fc,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const ribbonL = new THREE.Mesh(ribbonGeo, ribbonMatA);
  ribbonL.position.set(-22, 24, -85);
  ribbonL.rotation.z = 0.26;
  const ribbonR = new THREE.Mesh(ribbonGeo, ribbonMatB);
  ribbonR.position.set(22, 26, -85);
  ribbonR.rotation.z = -0.24;
  parent.add(ribbonL, ribbonR);

  // 3. Distant Supernova Shockwave Shell
  const shockGeo = new THREE.TorusGeometry(18, 0.65, 10, 48);
  const shockMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shockShell = new THREE.Mesh(shockGeo, shockMat);
  shockShell.position.set(16, 38, -195);
  shockShell.rotation.set(0.35, -0.25, 0);
  parent.add(shockShell);

  disposables.push(
    rockGeo,
    dullMeteorMat,
    meteorMesh,
    ribbonGeo,
    ribbonMatA,
    ribbonMatB,
    shockGeo,
    shockMat,
  );

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (let i = 0; i < meteorCount; i++) {
        const m = meteors[i];
        m.z += stepZ * 0.78;
        if (m.z > 20) m.z -= 212;
        m.rx += dt * m.spin;
        m.ry += dt * m.spin * 0.7;

        dummy.position.set(m.x, m.y, m.z);
        dummy.rotation.set(m.rx, m.ry, 0);
        dummy.scale.setScalar(m.scale);
        dummy.updateMatrix();
        meteorMesh.setMatrixAt(i, dummy.matrix);
      }
      meteorMesh.instanceMatrix.needsUpdate = true;

      ribbonL.position.y = 24 + Math.sin(elapsed * 0.9) * 1.4;
      ribbonR.position.y = 26 + Math.cos(elapsed * 0.8) * 1.4;
      textures.nebulaMaps[0].offset.y -= dt * 0.04;
      shockShell.rotation.z += dt * 0.14;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
