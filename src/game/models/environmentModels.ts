import * as THREE from 'three';
import {createDataCurtainMaterial} from '../shaders/cyberShaders';
import type {WorldMaterials} from './sharedMaterials';

export interface CityEnvironmentRig {
  trackSegments: Array<{
    group: THREE.Group;
    z: number;
    deckMesh: THREE.Mesh;
    cyberScenery: THREE.Group;
    viaductSupports: THREE.Group;
  }>;
  setDeckMaterials: (mats: THREE.MeshStandardMaterial[]) => void;
  forceBiomeVisuals: (
    deckIndex: number,
    showCyberScenery: boolean,
    showViaductSupports: boolean,
  ) => void;
  update: (
    dt: number,
    elapsed: number,
    forwardSpeed: number,
    districtIndex: number,
    trafficDensity: number,
    showCyberScenery?: boolean,
    showViaductSupports?: boolean,
  ) => void;
  spawnDistrictGate: (districtIndex: number, zPos: number) => void;
  dispose: () => void;
}

export const SEGMENT_LENGTH = 24;
export const NUM_SEGMENTS = 9;

export function createCityEnvironment(
  scene: THREE.Scene,
  mats: WorldMaterials,
  initialDeckMaterials: THREE.MeshStandardMaterial[],
  isSoftwareGl: boolean,
): CityEnvironmentRig {
  let deckMaterials = initialDeckMaterials;
  const disposables: Array<{dispose: () => void}> = [];
  const trackSegments: CityEnvironmentRig['trackSegments'] = [];

  const deckGeo = new THREE.BoxGeometry(10.6, 0.5, SEGMENT_LENGTH);
  const underBeamGeo = new THREE.BoxGeometry(2.8, 1.35, SEGMENT_LENGTH);
  const strutGeo = new THREE.BoxGeometry(0.8, 22, 1.1);
  const guardGeo = new THREE.BoxGeometry(0.18, 0.56, SEGMENT_LENGTH);
  const archPillarGeo = new THREE.BoxGeometry(0.48, 7.8, 0.48);
  const archTopGeo = new THREE.BoxGeometry(12.2, 0.45, 0.58);
  const archStripGeo = new THREE.BoxGeometry(11.0, 0.12, 0.62);
  const signBoardGeo = new THREE.PlaneGeometry(7.6, 1.4);
  const billboardFrameGeo = new THREE.BoxGeometry(9.2, 4.6, 0.36);
  const billboardScreenGeo = new THREE.PlaneGeometry(8.6, 4.1);
  const dataCurtainGeo = new THREE.PlaneGeometry(5.8, 28);

  const dataCurtainMatA = createDataCurtainMaterial(0x06b6d4);
  const dataCurtainMatB = createDataCurtainMaterial(0xf59e0b);

  disposables.push(
    deckGeo,
    underBeamGeo,
    strutGeo,
    guardGeo,
    archPillarGeo,
    archTopGeo,
    archStripGeo,
    signBoardGeo,
    billboardFrameGeo,
    billboardScreenGeo,
    dataCurtainGeo,
    dataCurtainMatA,
    dataCurtainMatB,
  );

  for (let i = 0; i < NUM_SEGMENTS; i++) {
    const segGroup = new THREE.Group();
    const cyberScenery = new THREE.Group();
    const viaductSupports = new THREE.Group();
    const z = 14 - i * SEGMENT_LENGTH;
    segGroup.position.z = z;

    const deckMesh = new THREE.Mesh(deckGeo, deckMaterials[0]);
    deckMesh.position.y = -0.25;
    deckMesh.receiveShadow = true;
    segGroup.add(deckMesh);

    const spine = new THREE.Mesh(underBeamGeo, mats.darkFrameMat);
    spine.position.y = -1.15;
    viaductSupports.add(spine);

    // Structural viaduct support column beneath track every segment
    const strut = new THREE.Mesh(strutGeo, mats.darkFrameMat);
    strut.position.set(0, -12.6, 0);
    viaductSupports.add(strut);

    [-5.25, 5.25].forEach((x) => {
      const guard = new THREE.Mesh(guardGeo, mats.titaniumMat);
      guard.position.set(x, 0.25, 0);
      viaductSupports.add(guard);
    });
    segGroup.add(viaductSupports);

    // Overhead Neon Sky-Arch on alternating segments
    if (i % 2 === 0) {
      const leftPillar = new THREE.Mesh(archPillarGeo, mats.darkFrameMat);
      leftPillar.position.set(-5.7, 3.9, 0);
      const rightPillar = new THREE.Mesh(archPillarGeo, mats.darkFrameMat);
      rightPillar.position.set(5.7, 3.9, 0);
      const topBeam = new THREE.Mesh(archTopGeo, mats.darkFrameMat);
      topBeam.position.set(0, 7.8, 0);
      const lightStrip = new THREE.Mesh(
        archStripGeo,
        i % 4 === 0 ? mats.cyanGlowMat : mats.amberGlowMat,
      );
      lightStrip.position.set(0, 7.52, 0);

      const signFace = new THREE.Mesh(
        signBoardGeo,
        mats.archSignMats[i % mats.archSignMats.length],
      );
      signFace.position.set(0, 7.8, 0.32);

      cyberScenery.add(leftPillar, rightPillar, topBeam, lightStrip, signFace);
    }

    // Flanking Multi-Archetype Skyscrapers + Billboards + Data Curtains
    [-1, 1].forEach((side) => {
      for (let b = 0; b < 3; b++) {
        const w = 6.2 + ((i * 5 + b * 3) % 5);
        const h = 26 + ((i * 13 + b * 19 + (side > 0 ? 7 : 0)) % 38);
        const d = 8.2 + ((i + b) % 4) * 2;
        const xDist = 14.2 + b * 10.2 + ((i * 3) % 4);
        const zOff = b === 0 ? -6.5 : b === 1 ? 4.5 : -1.0;

        const bGeo = new THREE.BoxGeometry(w, h, d);
        disposables.push(bGeo);
        const bMat =
          mats.buildingMats[(i + b + (side > 0 ? 2 : 0)) % mats.buildingMats.length];
        const tower = new THREE.Mesh(bGeo, bMat);
        tower.position.set(side * xDist, h * 0.5 - 18, zOff);
        cyberScenery.add(tower);

        // Stepped upper crown for architectural silhouette diversity
        if (b === 0 && (i + (side > 0 ? 1 : 0)) % 2 === 0) {
          const crownGeo = new THREE.BoxGeometry(w * 0.68, 9.5, d * 0.68);
          disposables.push(crownGeo);
          const crown = new THREE.Mesh(crownGeo, mats.darkFrameMat);
          crown.position.set(side * xDist, h - 18 + 4.75, zOff);
          cyberScenery.add(crown);

          // Animated Data Curtain along inner skyscraper wall
          if (!isSoftwareGl && i % 3 === 0) {
            const curtain = new THREE.Mesh(
              dataCurtainGeo,
              side < 0 ? dataCurtainMatA : dataCurtainMatB,
            );
            curtain.position.set(
              side * (xDist - w * 0.52),
              10,
              zOff,
            );
            curtain.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
            cyberScenery.add(curtain);
          }
        }

        // Tall antenna beacon spire
        if (h > 38) {
          const spireGeo = new THREE.CylinderGeometry(0.12, 0.28, 6.5, 6);
          disposables.push(spireGeo);
          const spire = new THREE.Mesh(
            spireGeo,
            b % 2 === 0 ? mats.cyanGlowMat : mats.amberGlowMat,
          );
          spire.position.set(side * xDist, h - 18 + 3.25, zOff);
          cyberScenery.add(spire);
        }

        // Cantilevered Holographic Billboard overlooking the track
        if (b === 0 && i % 3 === 1 && side === (i % 2 === 0 ? -1 : 1)) {
          const frame = new THREE.Mesh(billboardFrameGeo, mats.darkFrameMat);
          frame.position.set(side * 9.8, 8.8, zOff);
          frame.rotation.y = side < 0 ? 0.35 : -0.35;
          const screen = new THREE.Mesh(
            billboardScreenGeo,
            mats.billboardMats[(i + (side > 0 ? 1 : 0)) % mats.billboardMats.length],
          );
          screen.position.set(0, 0, 0.2);
          frame.add(screen);
          cyberScenery.add(frame);
        }
      }
    });

    segGroup.add(cyberScenery);
    scene.add(segGroup);
    trackSegments.push({group: segGroup, z, deckMesh, cyberScenery, viaductSupports});
  }

  // Instanced Distant Flying City Traffic Spinners (56 vehicles)
  const trafficCount = 56;
  const spinnerGeo = new THREE.BoxGeometry(0.85, 0.32, 2.2);
  const spinnerMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.7,
  });
  disposables.push(spinnerGeo, spinnerMat);

  const trafficInstanced = new THREE.InstancedMesh(
    spinnerGeo,
    spinnerMat,
    trafficCount,
  );
  trafficInstanced.frustumCulled = false;

  const trafficData = Array.from({length: trafficCount}, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const laneX = side * (9.5 + (i % 5) * 4.2);
    const y = 6.5 + ((i * 3.7) % 18);
    const z = -((i * 17) % 175);
    const speed = (i % 3 === 0 ? 1 : -1) * (14 + (i % 6) * 4);
    return {x: laneX, y, z, speed};
  });

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < trafficCount; i++) {
    color.setHex(i % 3 === 0 ? 0xf59e0b : i % 3 === 1 ? 0x06b6d4 : 0xef4444);
    trafficInstanced.setColorAt(i, color);
  }
  if (trafficInstanced.instanceColor) {
    trafficInstanced.instanceColor.needsUpdate = true;
  }
  scene.add(trafficInstanced);

  // District Sector Transition Portal (recycled when crossing district milestones)
  const portalGroup = new THREE.Group();
  const pPillarGeo = new THREE.BoxGeometry(0.9, 9.5, 1.2);
  const pTopGeo = new THREE.BoxGeometry(13.4, 1.2, 1.4);
  const pSignGeo = new THREE.PlaneGeometry(11.0, 1.8);
  disposables.push(pPillarGeo, pTopGeo, pSignGeo);

  const pLeft = new THREE.Mesh(pPillarGeo, mats.titaniumMat);
  pLeft.position.set(-6.0, 4.75, 0);
  const pRight = new THREE.Mesh(pPillarGeo, mats.titaniumMat);
  pRight.position.set(6.0, 4.75, 0);
  const pTop = new THREE.Mesh(pTopGeo, mats.darkFrameMat);
  pTop.position.set(0, 9.5, 0);
  const pSign = new THREE.Mesh(pSignGeo, mats.archSignMats[0]);
  pSign.position.set(0, 9.5, 0.72);
  portalGroup.add(pLeft, pRight, pTop, pSign);
  portalGroup.visible = false;
  scene.add(portalGroup);

  let lastDistrictDeckIdx = 0;

  return {
    trackSegments,
    setDeckMaterials: (matsList: THREE.MeshStandardMaterial[]) => {
      deckMaterials = matsList;
    },
    forceBiomeVisuals: (
      deckIndex: number,
      showCyberScenery: boolean,
      showViaductSupports: boolean,
    ) => {
      const mat =
        deckMaterials[Math.min(deckMaterials.length - 1, Math.max(0, deckIndex))] ??
        deckMaterials[0];
      lastDistrictDeckIdx = deckIndex;
      for (const seg of trackSegments) {
        seg.deckMesh.material = mat;
        seg.cyberScenery.visible = showCyberScenery;
        seg.viaductSupports.visible = showViaductSupports;
      }
      trafficInstanced.visible = showCyberScenery;
    },
    spawnDistrictGate: (districtIndex: number, zPos: number) => {
      const signMat =
        mats.archSignMats[Math.min(mats.archSignMats.length - 1, districtIndex - 1)];
      pSign.material = signMat;
      portalGroup.position.set(0, 0, zPos);
      portalGroup.visible = true;
    },
    update: (
      dt,
      elapsed,
      forwardSpeed,
      districtIndex,
      trafficDensity,
      showCyberScenery = true,
      showViaductSupports = true,
    ) => {
      dataCurtainMatA.uniforms.uTime.value = elapsed;
      dataCurtainMatB.uniforms.uTime.value = elapsed;

      const stepZ = forwardSpeed * dt;
      const targetDeckIdx = Math.min(deckMaterials.length - 1, Math.max(0, districtIndex - 1));
      const deckSwapNeeded = targetDeckIdx !== lastDistrictDeckIdx;

      for (const seg of trackSegments) {
        seg.z += stepZ;
        if (seg.z > SEGMENT_LENGTH + 10) {
          seg.z -= NUM_SEGMENTS * SEGMENT_LENGTH;
          if (deckSwapNeeded) {
            seg.deckMesh.material = deckMaterials[targetDeckIdx];
          }
          seg.cyberScenery.visible = showCyberScenery;
          seg.viaductSupports.visible = showViaductSupports;
        }
        if (!showCyberScenery) {
          seg.cyberScenery.visible = false;
        }
        if (!showViaductSupports) {
          seg.viaductSupports.visible = false;
        }
        seg.group.position.z = seg.z;
      }
      if (deckSwapNeeded) {
        lastDistrictDeckIdx = targetDeckIdx;
      }

      if (portalGroup.visible) {
        portalGroup.position.z += stepZ;
        if (portalGroup.position.z > 20) {
          portalGroup.visible = false;
        }
      }

      trafficInstanced.visible = showCyberScenery;
      if (!showCyberScenery) {
        return;
      }

      // Animate distant flying city traffic
      const activeVehicles = Math.max(
        12,
        Math.floor(trafficCount * trafficDensity),
      );
      for (let i = 0; i < trafficCount; i++) {
        const v = trafficData[i];
        if (i >= activeVehicles) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          trafficInstanced.setMatrixAt(i, dummy.matrix);
          continue;
        }
        v.z += (v.speed + forwardSpeed * 0.45) * dt;
        if (v.z > 22) v.z -= 185;
        if (v.z < -175) v.z += 185;

        dummy.position.set(v.x, v.y + Math.sin(elapsed * 2 + i) * 0.25, v.z);
        dummy.rotation.set(0, v.speed < 0 ? Math.PI : 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        trafficInstanced.setMatrixAt(i, dummy.matrix);
      }
      trafficInstanced.instanceMatrix.needsUpdate = true;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
