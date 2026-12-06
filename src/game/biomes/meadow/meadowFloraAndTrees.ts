import * as THREE from 'three';
import type {MeadowTextures} from './meadowTextures';

export interface MeadowFloraBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface FlowerSlot {
  x: number;
  y: number;
  z: number;
  scale: number;
  phase: number;
}

interface GrassSlot {
  x: number;
  y: number;
  z: number;
  scale: number;
  phase: number;
}

interface TreeSlot {
  group: THREE.Group;
  z: number;
  lanterns: THREE.Mesh[];
}

export function getMeadowTerrainHeight(x: number, z: number): number {
  const distOut = Math.max(0, Math.abs(x) - 5.8);
  const slope = Math.min(3.6, distOut * 0.14);
  const undulation =
    Math.sin(x * 0.16 + z * 0.05) * 0.45 +
    Math.cos(z * 0.08 - x * 0.1) * 0.35;
  return slope + Math.max(-0.2, undulation * Math.min(1, distOut / 4));
}

/**
 * Generates 1,100+ multi-part swaying flowers across 4 botanical species (layered sakura
 * blossoms, bell tulips, tall lavender spires, and 8-petal moonflowers), 550+ swaying
 * meadow grass tufts, and 20 sculpted multi-part trees with flared roots, curved branches,
 * lush foliage/cherry-blossom crowns, and glowing hanging tree lanterns.
 */
export function buildMeadowFloraAndTrees(
  parent: THREE.Group,
  textures: MeadowTextures,
): MeadowFloraBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const treeSlots: TreeSlot[] = [];
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  // 1. Sculpted 4-Species Multi-Part Procedural Flower Geometries (Total: 1,120 flowers!)
  const stemGeo = new THREE.CylinderGeometry(0.032, 0.048, 0.62, 6);
  stemGeo.translate(0, 0.31, 0);

  // Leaf pair mounted halfway up stem
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.16, 0.12, 0.24, 0.02);
  leafShape.quadraticCurveTo(0.14, -0.06, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.015,
    bevelEnabled: false,
  });
  leafGeo.rotateX(-0.35);

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.72,
  });

  // Species A: Layered 5-Petal Sakura / Rose Peony Blossom (400 flowers)
  const petalShape5 = new THREE.Shape();
  for (let p = 0; p < 5; p++) {
    const a0 = (p / 5) * Math.PI * 2;
    const aMid = a0 + (Math.PI * 2) / 10;
    const a1 = ((p + 1) / 5) * Math.PI * 2;
    if (p === 0) petalShape5.moveTo(Math.cos(a0) * 0.09, Math.sin(a0) * 0.09);
    petalShape5.quadraticCurveTo(
      Math.cos(aMid) * 0.36,
      Math.sin(aMid) * 0.36,
      Math.cos(a1) * 0.09,
      Math.sin(a1) * 0.09,
    );
  }
  const sakuraGeo = new THREE.ExtrudeGeometry(petalShape5, {
    depth: 0.045,
    bevelEnabled: true,
    bevelSize: 0.018,
    bevelThickness: 0.018,
    bevelSegments: 2,
  });
  sakuraGeo.rotateX(-Math.PI / 2);

  // Species B: Bell Tulip Corolla via LatheGeometry (240 flowers)
  const tulipPts = [
    new THREE.Vector2(0.02, 0),
    new THREE.Vector2(0.14, 0.08),
    new THREE.Vector2(0.22, 0.24),
    new THREE.Vector2(0.18, 0.36),
    new THREE.Vector2(0.11, 0.32),
  ];
  const tulipGeo = new THREE.LatheGeometry(tulipPts, 8);

  // Species C: Tall Lavender & Bluebell Spire Cluster (240 flowers)
  const lavenderGeo = new THREE.ConeGeometry(0.16, 0.56, 7);
  lavenderGeo.translate(0, 0.22, 0);

  // Species D: 8-Petal Starry Moon-Daisy (240 flowers)
  const daisyShape = new THREE.Shape();
  for (let p = 0; p < 8; p++) {
    const a0 = (p / 8) * Math.PI * 2;
    const aMid = a0 + Math.PI / 8;
    const a1 = ((p + 1) / 8) * Math.PI * 2;
    if (p === 0) daisyShape.moveTo(Math.cos(a0) * 0.07, Math.sin(a0) * 0.07);
    daisyShape.quadraticCurveTo(
      Math.cos(aMid) * 0.38,
      Math.sin(aMid) * 0.38,
      Math.cos(a1) * 0.07,
      Math.sin(a1) * 0.07,
    );
  }
  const daisyGeo = new THREE.ExtrudeGeometry(daisyShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 1,
  });
  daisyGeo.rotateX(-Math.PI / 2);

  const blossomMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.42,
    emissive: 0x4c1d95,
    emissiveIntensity: 0.28,
  });
  const stamenGeo = new THREE.SphereGeometry(0.085, 8, 6);
  const stamenMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    roughness: 0.32,
  });

  const sakuraCount = 400;
  const tulipCount = 240;
  const lavenderCount = 240;
  const daisyCount = 240;
  const totalFlowers = sakuraCount + tulipCount + lavenderCount + daisyCount;

  const stemInst = new THREE.InstancedMesh(stemGeo, stemMat, totalFlowers);
  const leafInst = new THREE.InstancedMesh(leafGeo, stemMat, totalFlowers);
  const sakuraInst = new THREE.InstancedMesh(sakuraGeo, blossomMat, sakuraCount);
  const tulipInst = new THREE.InstancedMesh(tulipGeo, blossomMat, tulipCount);
  const lavenderInst = new THREE.InstancedMesh(lavenderGeo, blossomMat, lavenderCount);
  const daisyInst = new THREE.InstancedMesh(daisyGeo, blossomMat, daisyCount);
  const stamenInst = new THREE.InstancedMesh(stamenGeo, stamenMat, sakuraCount + daisyCount);

  [stemInst, leafInst, sakuraInst, tulipInst, lavenderInst, daisyInst, stamenInst].forEach(
    (m) => {
      m.frustumCulled = false;
      parent.add(m);
    },
  );

  const paletteSakura = [0xf472b6, 0xf9a8d4, 0xc084fc, 0xe879f9, 0xfda4af];
  const paletteTulip = [0xec4899, 0xa855f7, 0xfb7185, 0xfde047];
  const paletteLavender = [0xa855f7, 0x818cf8, 0xc084fc, 0x60a5fa];
  const paletteDaisy = [0xfef08a, 0xfbcfe8, 0x93c5fd, 0xe9d5ff];

  const flowerSlots: FlowerSlot[] = [];
  for (let i = 0; i < totalFlowers; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (5.7 + Math.random() * 26);
    const z = 14 - Math.random() * 204;
    const y = getMeadowTerrainHeight(x, z);
    const scale = 0.72 + Math.random() * 0.68;
    flowerSlots.push({
      x,
      y,
      z,
      scale,
      phase: Math.random() * Math.PI * 2,
    });

    if (i < sakuraCount) {
      sakuraInst.setColorAt(i, tmpColor.setHex(paletteSakura[i % paletteSakura.length]));
    } else if (i < sakuraCount + tulipCount) {
      const ti = i - sakuraCount;
      tulipInst.setColorAt(ti, tmpColor.setHex(paletteTulip[ti % paletteTulip.length]));
    } else if (i < sakuraCount + tulipCount + lavenderCount) {
      const li = i - sakuraCount - tulipCount;
      lavenderInst.setColorAt(li, tmpColor.setHex(paletteLavender[li % paletteLavender.length]));
    } else {
      const di = i - sakuraCount - tulipCount - lavenderCount;
      daisyInst.setColorAt(di, tmpColor.setHex(paletteDaisy[di % paletteDaisy.length]));
    }
  }
  [sakuraInst, tulipInst, lavenderInst, daisyInst].forEach((m) => {
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  // 2. Lush Swaying Grass Blade Tufts (560 tufts framing the trail & hills)
  const grassCount = 560;
  const grassGeo = new THREE.ConeGeometry(0.18, 0.55, 5);
  grassGeo.translate(0, 0.275, 0);
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.82,
  });
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  grassInst.frustumCulled = false;
  const grassSlots: GrassSlot[] = [];
  const grassShades = [0x16a34a, 0x22c55e, 0x34d399, 0x15803d];
  for (let i = 0; i < grassCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (5.5 + Math.random() * 25);
    const z = 14 - Math.random() * 204;
    grassSlots.push({
      x,
      y: getMeadowTerrainHeight(x, z),
      z,
      scale: 0.75 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
    });
    grassInst.setColorAt(i, tmpColor.setHex(grassShades[i % grassShades.length]));
  }
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  parent.add(grassInst);

  // 3. Sculpted 8-12 Part Meadow Trees (20 distinct oak & cherry-blossom trees)
  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.barkColorMap,
    normalMap: textures.barkNormalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.9,
  });
  const greenCrownA = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.78,
  });
  const greenCrownB = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    roughness: 0.75,
  });
  const sakuraCrownMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0x9d174d,
    emissiveIntensity: 0.3,
    roughness: 0.65,
  });
  const lavenderCrownMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x6b21a8,
    emissiveIntensity: 0.3,
    roughness: 0.65,
  });
  const lanternGlowMat = new THREE.MeshBasicMaterial({color: 0xfef08a});

  const trunkGeo = new THREE.CylinderGeometry(0.42, 0.78, 5.6, 10);
  trunkGeo.translate(0, 2.8, 0);
  const rootGeo = new THREE.ConeGeometry(0.45, 1.3, 6);
  rootGeo.rotateZ(Math.PI / 3);
  const branchCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 3.8, 0),
    new THREE.Vector3(-1.2, 4.9, 0.35),
    new THREE.Vector3(-2.3, 5.6, 0.55),
  ]);
  const branchCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 4.1, 0),
    new THREE.Vector3(1.1, 5.1, -0.3),
    new THREE.Vector3(2.2, 5.8, -0.45),
  ]);
  const branchLGeo = new THREE.TubeGeometry(branchCurveL, 10, 0.19, 8, false);
  const branchRGeo = new THREE.TubeGeometry(branchCurveR, 10, 0.18, 8, false);
  const canopyGeo = new THREE.IcosahedronGeometry(2.35, 1);
  const treeLanternGeo = new THREE.SphereGeometry(0.22, 8, 6);
  const boulderGeo = new THREE.DodecahedronGeometry(0.75, 0);

  disposables.push(
    stemGeo,
    leafGeo,
    stemMat,
    sakuraGeo,
    tulipGeo,
    lavenderGeo,
    daisyGeo,
    blossomMat,
    stamenGeo,
    stamenMat,
    grassGeo,
    grassMat,
    barkMat,
    greenCrownA,
    greenCrownB,
    sakuraCrownMat,
    lavenderCrownMat,
    lanternGlowMat,
    trunkGeo,
    rootGeo,
    branchLGeo,
    branchRGeo,
    canopyGeo,
    treeLanternGeo,
    boulderGeo,
  );

  for (let i = 0; i < 20; i++) {
    const tGroup = new THREE.Group();
    const side = i % 2 === 0 ? -1 : 1;
    const z = 12 - i * 10.5;
    const treeX = side * (10.5 + (i % 5) * 3.8);
    const baseY = getMeadowTerrainHeight(treeX, z);

    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    const bLeft = new THREE.Mesh(branchLGeo, barkMat);
    const bRight = new THREE.Mesh(branchRGeo, barkMat);
    tGroup.add(trunk, bLeft, bRight);

    // 3 Flared buttress roots anchoring tree into meadow turf
    for (let r = 0; r < 3; r++) {
      const ang = (r / 3) * Math.PI * 2 + i * 0.5;
      const rootMesh = new THREE.Mesh(rootGeo, barkMat);
      rootMesh.position.set(Math.cos(ang) * 0.55, 0.35, Math.sin(ang) * 0.55);
      rootMesh.rotation.y = -ang;
      tGroup.add(rootMesh);
    }

    // Layered 5-Cluster Blossom or Emerald Foliage Canopy
    const cMat =
      i % 4 === 0
        ? sakuraCrownMat
        : i % 4 === 2
          ? lavenderCrownMat
          : i % 2 === 0
            ? greenCrownA
            : greenCrownB;

    const cOffsets = [
      {x: 0, y: 6.7, z: 0, s: 1.08},
      {x: -1.9, y: 5.7, z: 0.55, s: 0.82},
      {x: 1.85, y: 5.9, z: -0.45, s: 0.84},
      {x: 0.2, y: 6.1, z: 1.65, s: 0.72},
      {x: -0.3, y: 6.2, z: -1.55, s: 0.7},
    ];
    for (const co of cOffsets) {
      const puff = new THREE.Mesh(canopyGeo, cMat);
      puff.position.set(co.x, co.y, co.z);
      puff.scale.setScalar(co.s);
      tGroup.add(puff);
    }

    // Hanging glowing fairy lantern suspended from lower bough
    const lanterns: THREE.Mesh[] = [];
    const lMesh = new THREE.Mesh(treeLanternGeo, lanternGlowMat);
    lMesh.position.set(-side * 1.9, 4.4, 0.3);
    tGroup.add(lMesh);
    lanterns.push(lMesh);

    // Mossy boulder beside root base
    if (i % 2 === 0) {
      const rock = new THREE.Mesh(boulderGeo, greenCrownA);
      rock.position.set(-side * 1.1, 0.28, 0.9);
      rock.scale.set(1.1, 0.65, 0.9);
      tGroup.add(rock);
    }

    tGroup.position.set(treeX, baseY - 0.1, z);
    tGroup.rotation.y = i * 0.85;
    parent.add(tGroup);
    treeSlots.push({group: tGroup, z, lanterns});
  }

  return {
    update: (dt, elapsed, forwardSpeed) => {
      const stepZ = forwardSpeed * dt;

      for (const ts of treeSlots) {
        ts.z += stepZ;
        if (ts.z > 22) ts.z -= 20 * 10.5;
        ts.group.position.z = ts.z;
        ts.group.position.y = getMeadowTerrainHeight(ts.group.position.x, ts.z) - 0.1;
        for (const lan of ts.lanterns) {
          lan.position.y = 4.4 + Math.sin(elapsed * 2.4 + ts.z) * 0.12;
        }
      }

      for (let i = 0; i < grassCount; i++) {
        const g = grassSlots[i];
        g.z += stepZ;
        if (g.z > 16) g.z -= 204;
        const sway = Math.sin(elapsed * 2.8 + g.phase) * 0.18;
        dummy.position.set(g.x, g.y, g.z);
        dummy.rotation.set(sway, g.phase, sway * 0.6);
        dummy.scale.setScalar(g.scale);
        dummy.updateMatrix();
        grassInst.setMatrixAt(i, dummy.matrix);
      }
      grassInst.instanceMatrix.needsUpdate = true;

      let stamenIdx = 0;
      for (let i = 0; i < totalFlowers; i++) {
        const fl = flowerSlots[i];
        fl.z += stepZ;
        if (fl.z > 16) fl.z -= 204;

        const sway = Math.sin(elapsed * 2.5 + fl.phase) * 0.13;
        dummy.position.set(fl.x, fl.y, fl.z);
        dummy.rotation.set(sway, fl.phase, sway * 0.8);
        dummy.scale.setScalar(fl.scale);
        dummy.updateMatrix();
        stemInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(fl.x, fl.y + 0.25 * fl.scale, fl.z);
        dummy.updateMatrix();
        leafInst.setMatrixAt(i, dummy.matrix);

        const headX = fl.x + sway * 0.16;
        const headY = fl.y + 0.61 * fl.scale;
        dummy.position.set(headX, headY, fl.z);
        dummy.rotation.set(sway, elapsed * 0.35 + fl.phase, sway * 0.8);
        dummy.scale.setScalar(fl.scale * 1.06);
        dummy.updateMatrix();

        if (i < sakuraCount) {
          sakuraInst.setMatrixAt(i, dummy.matrix);
          stamenInst.setMatrixAt(stamenIdx++, dummy.matrix);
        } else if (i < sakuraCount + tulipCount) {
          tulipInst.setMatrixAt(i - sakuraCount, dummy.matrix);
        } else if (i < sakuraCount + tulipCount + lavenderCount) {
          lavenderInst.setMatrixAt(i - sakuraCount - tulipCount, dummy.matrix);
        } else {
          daisyInst.setMatrixAt(
            i - sakuraCount - tulipCount - lavenderCount,
            dummy.matrix,
          );
          stamenInst.setMatrixAt(stamenIdx++, dummy.matrix);
        }
      }

      stemInst.instanceMatrix.needsUpdate = true;
      leafInst.instanceMatrix.needsUpdate = true;
      sakuraInst.instanceMatrix.needsUpdate = true;
      tulipInst.instanceMatrix.needsUpdate = true;
      lavenderInst.instanceMatrix.needsUpdate = true;
      daisyInst.instanceMatrix.needsUpdate = true;
      stamenInst.instanceMatrix.needsUpdate = true;
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
