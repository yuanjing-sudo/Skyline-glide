import * as THREE from 'three';
import {getMeadowTerrainHeight} from './meadowFloraAndTrees';
import type {MeadowTextures} from './meadowTextures';

export interface MeadowAtmosphereBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface ButterflyUnit {
  x: number;
  y: number;
  z: number;
  phase: number;
  flapSpeed: number;
  scale: number;
}

interface FireflyUnit {
  x: number;
  y: number;
  z: number;
  phase: number;
}

/**
 * Adds undulating sculpted meadow hills, overhead starry twilight canopy & aurora veil,
 * rustic wooden garden fences & stone lantern cairns, 48 animated flapping butterflies,
 * and 120 glowing fireflies dancing above the flowers.
 */
export function buildMeadowAtmosphereAndFauna(
  parent: THREE.Group,
  textures: MeadowTextures,
): MeadowAtmosphereBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const fenceSlots: Array<{group: THREE.Group; z: number}> = [];
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  // 1. Undulating Vertex-Displaced Meadow Hillside Terrain Banks
  const hillGeo = new THREE.PlaneGeometry(70, 230, 22, 24);
  hillGeo.rotateX(-Math.PI / 2);

  const buildHillSide = (side: number) => {
    const geo = hillGeo.clone();
    const pos = geo.attributes.position;
    const xCenter = side * 40.5;
    for (let i = 0; i < pos.count; i++) {
      const worldX = xCenter + pos.getX(i);
      const worldZ = pos.getZ(i) - 90;
      const h = getMeadowTerrainHeight(worldX, worldZ);
      pos.setY(i, h);
    }
    geo.computeVertexNormals();
    disposables.push(geo);
    return geo;
  };

  const hillMat = new THREE.MeshStandardMaterial({
    map: textures.grassTurfMap,
    roughness: 0.9,
    metalness: 0.0,
  });
  disposables.push(hillGeo, hillMat);

  [-1, 1].forEach((side) => {
    const mesh = new THREE.Mesh(buildHillSide(side), hillMat);
    mesh.position.set(side * 40.5, -0.05, -90);
    parent.add(mesh);
  });

  // 2. Overhead Starry Twilight Canopy (1,200 twinkling meadow sky stars) + Aurora Ribbon
  const starCount = 1200;
  const starGeo = new THREE.BufferGeometry();
  const sPos = new Float32Array(starCount * 3);
  const sCol = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color(0xfef9c3),
    new THREE.Color(0xfbcfe8),
    new THREE.Color(0xddd6fe),
    new THREE.Color(0xbae6fd),
  ];
  for (let i = 0; i < starCount; i++) {
    sPos[i * 3] = (Math.random() - 0.5) * 240;
    sPos[i * 3 + 1] = 24 + Math.random() * 85;
    sPos[i * 3 + 2] = -Math.random() * 210 + 20;
    const c = starPalette[i % starPalette.length];
    sCol[i * 3] = c.r;
    sCol[i * 3 + 1] = c.g;
    sCol[i * 3 + 2] = c.b;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.68,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  parent.add(starPoints);

  const auroraGeo = new THREE.PlaneGeometry(160, 28, 16, 1);
  const aPos = auroraGeo.attributes.position;
  for (let i = 0; i < aPos.count; i++) {
    const x = aPos.getX(i);
    aPos.setZ(i, Math.sin(x * 0.04) * 14);
  }
  auroraGeo.computeVertexNormals();
  const auroraMat = new THREE.MeshBasicMaterial({
    map: textures.auroraMap,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
  auroraMesh.position.set(0, 42, -165);
  parent.add(auroraMesh);

  // 3. Rustic Wooden Garden Fence Posts & Mossy Stone Lantern Cairns
  const woodFenceMat = new THREE.MeshStandardMaterial({
    map: textures.barkColorMap,
    roughness: 0.9,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.85,
  });
  const cairnLightMat = new THREE.MeshBasicMaterial({color: 0xfde047});

  const postGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.15, 7);
  const railGeo = new THREE.BoxGeometry(0.08, 0.11, 13.0);
  const stoneBaseGeo = new THREE.CylinderGeometry(0.42, 0.52, 0.55, 8);
  const stoneCapGeo = new THREE.ConeGeometry(0.55, 0.42, 4);
  stoneCapGeo.rotateY(Math.PI / 4);
  const cairnGlowGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);

  disposables.push(
    starGeo,
    starMat,
    auroraGeo,
    auroraMat,
    woodFenceMat,
    stoneMat,
    cairnLightMat,
    postGeo,
    railGeo,
    stoneBaseGeo,
    stoneCapGeo,
    cairnGlowGeo,
  );

  for (let i = 0; i < 8; i++) {
    const slot = new THREE.Group();
    const z = 12 - i * 26;

    [-1, 1].forEach((side) => {
      const fx = side * 5.6;
      [-6.5, 0, 6.5].forEach((fz) => {
        const post = new THREE.Mesh(postGeo, woodFenceMat);
        post.position.set(fx, 0.56, fz);
        slot.add(post);
      });
      [0.42, 0.88].forEach((ry) => {
        const rail = new THREE.Mesh(railGeo, woodFenceMat);
        rail.position.set(fx, ry, 0);
        slot.add(rail);
      });

      // Traditional Stone Garden Lantern every 2nd slot
      if (i % 2 === 0) {
        const sx = side * 6.4;
        const sBase = new THREE.Mesh(stoneBaseGeo, stoneMat);
        sBase.position.set(sx, 0.28, -9);
        const sGlow = new THREE.Mesh(cairnGlowGeo, cairnLightMat);
        sGlow.position.set(sx, 0.72, -9);
        const sCap = new THREE.Mesh(stoneCapGeo, stoneMat);
        sCap.position.set(sx, 1.05, -9);
        slot.add(sBase, sGlow, sCap);
      }
    });

    slot.position.z = z;
    parent.add(slot);
    fenceSlots.push({group: slot, z});
  }

  // 4. 48 Animated Flapping Butterflies (Pink, Lavender, Gold & Sky Blue)
  const butterflyCount = 48;
  const wingGeo = new THREE.PlaneGeometry(0.32, 0.32);
  wingGeo.translate(0.16, 0, 0);
  const wingMat = new THREE.MeshBasicMaterial({
    map: textures.butterflyWingMap,
    side: THREE.DoubleSide,
    transparent: true,
    alphaTest: 0.2,
  });

  const leftWingInst = new THREE.InstancedMesh(wingGeo, wingMat, butterflyCount);
  const rightWingInst = new THREE.InstancedMesh(wingGeo, wingMat, butterflyCount);
  leftWingInst.frustumCulled = false;
  rightWingInst.frustumCulled = false;

  const wingColors = [0xf472b6, 0xc084fc, 0xfde047, 0x93c5fd];
  const butterflies: ButterflyUnit[] = Array.from({length: butterflyCount}, (_, i) => {
    const c = tmpColor.setHex(wingColors[i % wingColors.length]);
    leftWingInst.setColorAt(i, c);
    rightWingInst.setColorAt(i, c);
    return {
      x: (i % 2 === 0 ? -1 : 1) * (4.2 + (i % 6) * 2.4),
      y: 1.4 + (i % 5) * 0.65,
      z: 10 - (i * 4.2) % 195,
      phase: i * 0.85,
      flapSpeed: 9.5 + (i % 4) * 2.2,
      scale: 0.85 + (i % 3) * 0.22,
    };
  });
  if (leftWingInst.instanceColor) leftWingInst.instanceColor.needsUpdate = true;
  if (rightWingInst.instanceColor) rightWingInst.instanceColor.needsUpdate = true;
  parent.add(leftWingInst, rightWingInst);

  // 5. 120 Glowing Fireflies Bobbing Across the Meadow
  const fireflyCount = 120;
  const fireflyGeo = new THREE.SphereGeometry(0.08, 6, 6);
  const fireflyMat = new THREE.MeshBasicMaterial({color: 0xfef08a});
  const fireflyInst = new THREE.InstancedMesh(fireflyGeo, fireflyMat, fireflyCount);
  fireflyInst.frustumCulled = false;

  const fireflies: FireflyUnit[] = Array.from({length: fireflyCount}, (_, i) => ({
    x: (i % 2 === 0 ? -1 : 1) * (5.2 + Math.random() * 20),
    y: 0.8 + Math.random() * 3.4,
    z: 14 - Math.random() * 200,
    phase: Math.random() * Math.PI * 2,
  }));
  parent.add(fireflyInst);

  disposables.push(wingGeo, wingMat, fireflyGeo, fireflyMat);

  return {
    update: (dt, elapsed, forwardSpeed) => {
      const stepZ = forwardSpeed * dt;
      const span = 8 * 26;

      starPoints.rotation.y += dt * 0.008;
      textures.auroraMap.offset.x += dt * 0.03;

      for (const s of fenceSlots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;
      }

      for (let i = 0; i < butterflyCount; i++) {
        const bf = butterflies[i];
        bf.z += stepZ * 0.72;
        if (bf.z > 16) bf.z -= 195;

        const bx = bf.x + Math.sin(elapsed * 1.6 + bf.phase) * 1.1;
        const by = bf.y + Math.cos(elapsed * 2.2 + bf.phase) * 0.45;
        const flap = Math.sin(elapsed * bf.flapSpeed + bf.phase) * 1.05;

        dummy.position.set(bx, by, bf.z);
        dummy.rotation.set(-Math.PI / 2 + 0.35, 0, flap);
        dummy.scale.setScalar(bf.scale);
        dummy.updateMatrix();
        rightWingInst.setMatrixAt(i, dummy.matrix);

        dummy.rotation.set(-Math.PI / 2 + 0.35, Math.PI, -flap);
        dummy.updateMatrix();
        leftWingInst.setMatrixAt(i, dummy.matrix);
      }
      leftWingInst.instanceMatrix.needsUpdate = true;
      rightWingInst.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < fireflyCount; i++) {
        const ff = fireflies[i];
        ff.z += stepZ * 0.85;
        if (ff.z > 16) ff.z -= 200;

        dummy.position.set(
          ff.x + Math.sin(elapsed * 1.3 + ff.phase) * 0.55,
          ff.y + Math.sin(elapsed * 2.1 + ff.phase) * 0.35,
          ff.z,
        );
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.65 + Math.sin(elapsed * 4.5 + ff.phase) * 0.45);
        dummy.updateMatrix();
        fireflyInst.setMatrixAt(i, dummy.matrix);
      }
      fireflyInst.instanceMatrix.needsUpdate = true;
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
