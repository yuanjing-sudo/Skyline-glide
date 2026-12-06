import * as THREE from 'three';
import type {GalaxyTextures} from './galaxyTextures';

export interface GalaxyBridgesBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface AsteroidData {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  scale: number;
}

interface CometSlot {
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  speedX: number;
  speedZ: number;
}

/**
 * Adds sculpted 3D Star-to-Star Stepping Nodes along the track, swirling Spiral Galaxies
 * and cosmic Nebula Ribbons, a dark matte Asteroid Belt floating off-track, and icy
 * shooting Comets streaking across deep space.
 */
export function buildGalaxyStarBridgesAndNebula(
  parent: THREE.Group,
  textures: GalaxyTextures,
): GalaxyBridgesBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const bridgeSlots: Array<{group: THREE.Group; z: number; ring: THREE.Mesh}> = [];
  const spiralGalaxies: THREE.Points[] = [];
  const comets: CometSlot[] = [];
  const dummy = new THREE.Object3D();

  // 1. Sculpted 3D Star-to-Star Stepping Platforms along the Cosmic Track
  const starShape = new THREE.Shape();
  for (let p = 0; p < 10; p++) {
    const rad = p % 2 === 0 ? 4.8 : 2.1;
    const a = (p / 10) * Math.PI * 2 - Math.PI / 2;
    if (p === 0) starShape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else starShape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  starShape.closePath();

  const starPlatformGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSize: 0.06,
    bevelThickness: 0.05,
    bevelSegments: 2,
  });
  starPlatformGeo.rotateX(Math.PI / 2);

  const starNodeMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xfacc15,
    emissiveIntensity: 0.95,
    roughness: 0.25,
    transparent: true,
    opacity: 0.42,
  });

  const bridgeOrbitGeo = new THREE.TorusGeometry(5.1, 0.08, 6, 36);
  bridgeOrbitGeo.rotateX(Math.PI / 2);
  const bridgeOrbitMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.55,
  });

  const microStarGeo = new THREE.OctahedronGeometry(0.24, 0);
  const microStarMat = new THREE.MeshBasicMaterial({color: 0xfef08a});

  disposables.push(
    starPlatformGeo,
    starNodeMat,
    bridgeOrbitGeo,
    bridgeOrbitMat,
    microStarGeo,
    microStarMat,
  );

  for (let i = 0; i < 8; i++) {
    const slot = new THREE.Group();
    const z = 12 - i * 26;

    const starPad = new THREE.Mesh(starPlatformGeo, starNodeMat);
    starPad.position.set(0, -0.04, 0);
    starPad.rotation.y = i * 0.4;
    const orbit = new THREE.Mesh(bridgeOrbitGeo, bridgeOrbitMat);
    orbit.position.set(0, 0.06, 0);
    slot.add(starPad, orbit);

    [-6.5, 6.5].forEach((mx, mIdx) => {
      const ms = new THREE.Mesh(microStarGeo, microStarMat);
      ms.position.set(mx, 2.2 + ((i + mIdx) % 3) * 1.1, (mIdx === 0 ? -4 : 5));
      slot.add(ms);
    });

    slot.position.z = z;
    parent.add(slot);
    bridgeSlots.push({group: slot, z, ring: orbit});
  }

  // 2. Spiral Galaxies rendered with logarithmic spiral Points
  const buildSpiralGalaxy = (
    cx: number,
    cy: number,
    cz: number,
    tiltX: number,
    tiltZ: number,
    coreHex: number,
    armHex: number,
  ) => {
    const count = 900;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const cCore = new THREE.Color(coreHex);
    const cArm = new THREE.Color(armHex);
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const arm = i % 3;
      const dist = Math.pow(Math.random(), 0.75) * 18;
      const angle =
        dist * 0.45 + (arm * Math.PI * 2) / 3 + (Math.random() - 0.5) * 0.48;
      pos[i * 3] = Math.cos(angle) * dist;
      pos[i * 3 + 1] = (Math.random() - 0.5) * (1.2 - dist * 0.04);
      pos[i * 3 + 2] = Math.sin(angle) * dist;

      tmp.copy(cCore).lerp(cArm, Math.min(1, dist / 16));
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.46,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
    });
    disposables.push(geo, mat);

    const pts = new THREE.Points(geo, mat);
    pts.position.set(cx, cy, cz);
    pts.rotation.set(tiltX, 0, tiltZ);
    parent.add(pts);
    spiralGalaxies.push(pts);
  };

  buildSpiralGalaxy(-44, 34, -145, 0.75, 0.3, 0xfef08a, 0x38bdf8);
  buildSpiralGalaxy(48, 28, -172, 0.9, -0.4, 0xfbcfe8, 0xa855f7);

  // 3. Layered Translucent Cosmic Nebula Curtains
  const nebGeo = new THREE.PlaneGeometry(58, 42);
  textures.nebulaMaps.forEach((nMap, idx) => {
    const nMat = new THREE.MeshBasicMaterial({
      map: nMap,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    disposables.push(nMat);
    const mesh = new THREE.Mesh(nebGeo, nMat);
    mesh.position.set(idx === 0 ? -36 : idx === 1 ? 38 : 0, 26 + idx * 8, -150 - idx * 24);
    mesh.rotation.z = idx * 0.55;
    parent.add(mesh);
  });
  disposables.push(nebGeo);

  // 4. Distant Tumbling Dark Asteroid Belt (Matte charcoal boulders, NOT bright!)
  const asteroidCount = 65;
  const astGeo = new THREE.DodecahedronGeometry(0.85, 1);
  const astPos = astGeo.attributes.position;
  for (let i = 0; i < astPos.count; i++) {
    const x = astPos.getX(i);
    const y = astPos.getY(i);
    const z = astPos.getZ(i);
    const crag = 0.75 + 0.28 * Math.sin(x * 3.1 + z * 2.4);
    astPos.setXYZ(i, x * crag, y * crag * 0.85, z * crag);
  }
  astGeo.computeVertexNormals();

  const astMat = new THREE.MeshStandardMaterial({
    map: textures.meteorRockMap,
    color: 0x4b4644,
    roughness: 0.95,
    metalness: 0.04,
    flatShading: true,
  });
  const astInst = new THREE.InstancedMesh(astGeo, astMat, asteroidCount);
  astInst.frustumCulled = false;

  const asteroids: AsteroidData[] = Array.from({length: asteroidCount}, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    return {
      x: side * (9.5 + (i % 7) * 3.2),
      y: 1.5 + ((i * 3.7) % 18),
      z: 10 - ((i * 11) % 200),
      rx: i * 0.6,
      ry: i * 0.9,
      scale: 0.65 + (i % 5) * 0.35,
    };
  });
  parent.add(astInst);

  // 5. Shooting Comets with Glowing Icy Tails
  const cometHeadGeo = new THREE.SphereGeometry(0.42, 10, 8);
  const cometTailGeo = new THREE.ConeGeometry(0.38, 6.2, 10, 1, true);
  cometTailGeo.rotateX(-Math.PI / 2);
  const cometHeadMat = new THREE.MeshBasicMaterial({color: 0xe0f2fe});
  const cometTailMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (let c = 0; c < 3; c++) {
    const cg = new THREE.Group();
    const head = new THREE.Mesh(cometHeadGeo, cometHeadMat);
    const tail = new THREE.Mesh(cometTailGeo, cometTailMat);
    tail.position.z = -3.1;
    cg.add(head, tail);
    const cx = c % 2 === 0 ? -36 : 36;
    const cy = 22 + c * 7;
    const cz = -70 - c * 40;
    cg.position.set(cx, cy, cz);
    cg.rotation.y = c % 2 === 0 ? 0.65 : -0.65;
    parent.add(cg);
    comets.push({
      group: cg,
      x: cx,
      y: cy,
      z: cz,
      speedX: c % 2 === 0 ? 18 : -18,
      speedZ: 24,
    });
  }

  disposables.push(
    astGeo,
    astMat,
    cometHeadGeo,
    cometTailGeo,
    cometHeadMat,
    cometTailMat,
  );

  return {
    update: (dt, elapsed, forwardSpeed) => {
      const stepZ = forwardSpeed * dt;
      const span = 8 * 26;

      for (const s of bridgeSlots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;
        s.ring.rotation.z = elapsed * 0.45;
      }

      for (let i = 0; i < spiralGalaxies.length; i++) {
        spiralGalaxies[i].rotation.y += dt * (i === 0 ? 0.14 : -0.11);
      }

      for (let i = 0; i < asteroidCount; i++) {
        const a = asteroids[i];
        a.z += stepZ * 0.65;
        if (a.z > 18) a.z -= 200;
        a.rx += dt * 0.9;
        a.ry += dt * 1.2;

        dummy.position.set(a.x, a.y, a.z);
        dummy.rotation.set(a.rx, a.ry, 0);
        dummy.scale.setScalar(a.scale);
        dummy.updateMatrix();
        astInst.setMatrixAt(i, dummy.matrix);
      }
      astInst.instanceMatrix.needsUpdate = true;

      for (const c of comets) {
        c.x += c.speedX * dt;
        c.z += c.speedZ * dt;
        if (Math.abs(c.x) > 58 || c.z > 10) {
          c.x = c.speedX > 0 ? -48 : 48;
          c.z = -155 - Math.random() * 40;
        }
        c.group.position.set(c.x, c.y, c.z);
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
