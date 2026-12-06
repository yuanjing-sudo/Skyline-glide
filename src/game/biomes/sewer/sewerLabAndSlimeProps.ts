import * as THREE from 'three';
import type {SewerTextures} from './sewerTextures';

export interface SewerLabAndPropsBundle {
  spawnCatapultAt: (zPos: number) => void;
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface FallingDrop {
  x: number;
  y: number;
  z: number;
  speed: number;
  colorHex: number;
}

/**
 * Adds bubbling glass alchemical potion containment vats along sewer catwalks,
 * moss-draped ceiling stalactites & hanging glowing slime tendrils, falling animated
 * slime droplets, and the Grand Sewer Exit Auto-Catapult launch chamber.
 */
export function buildSewerLabAndSlimeProps(
  parent: THREE.Group,
  textures: SewerTextures,
  isSoftwareGl: boolean,
): SewerLabAndPropsBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const propSlots: Array<{group: THREE.Group; z: number}> = [];
  const vatBubbles: Array<{mesh: THREE.Mesh; baseY: number; phase: number}> = [];
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  const vatCapMat = new THREE.MeshStandardMaterial({
    map: textures.rustyPipeMap,
    roughness: 0.45,
    metalness: 0.72,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd1fae5,
    transparent: true,
    opacity: isSoftwareGl ? 0.38 : 0.42,
    roughness: 0.08,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const stalactiteMat = new THREE.MeshStandardMaterial({
    color: 0x1f3629,
    roughness: 0.88,
  });
  const slimeTendrilMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 1.25,
    roughness: 0.22,
  });

  const potionLiquidColors = [0xa855f7, 0x22c55e, 0x3b82f6, 0xef4444, 0xf59e0b];
  const liquidMats = potionLiquidColors.map((hex) => {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 1.4,
      roughness: 0.18,
    });
    disposables.push(m);
    return m;
  });

  // Vat & stalactite shared geometries
  const vatBaseGeo = new THREE.CylinderGeometry(0.68, 0.75, 0.45, 12);
  const vatGlassGeo = new THREE.CylinderGeometry(0.58, 0.58, 2.2, 12);
  const vatFluidGeo = new THREE.CylinderGeometry(0.5, 0.5, 1.85, 12);
  const vatBubbleGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const stalactiteGeo = new THREE.ConeGeometry(0.45, 2.6, 7);
  stalactiteGeo.rotateX(Math.PI);
  const tendrilGeo = new THREE.CylinderGeometry(0.12, 0.04, 2.2, 8);

  // Falling slime droplets (InstancedMesh, 48 active drops)
  const dropCount = 48;
  const dropGeo = new THREE.SphereGeometry(0.14, 8, 6);
  dropGeo.scale(0.85, 1.45, 0.85);
  const dropMat = new THREE.MeshBasicMaterial({color: 0xffffff});
  const dropInst = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  dropInst.frustumCulled = false;

  const drops: FallingDrop[] = Array.from({length: dropCount}, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    return {
      x: side * (4.4 + (i % 4) * 1.1),
      y: 2 + Math.random() * 6,
      z: 10 - (i * 4.1) % 190,
      speed: 4.5 + (i % 5) * 1.2,
      colorHex: i % 5 === 0 ? 0xa855f7 : i % 3 === 0 ? 0xa3e635 : 0x4ade80,
    };
  });
  for (let i = 0; i < dropCount; i++) {
    dropInst.setColorAt(i, tmpColor.setHex(drops[i].colorHex));
  }
  if (dropInst.instanceColor) dropInst.instanceColor.needsUpdate = true;
  parent.add(dropInst);

  // Grand Sewer Exit Auto-Catapult Launch Mechanism
  const catapultGroup = new THREE.Group();
  const catBaseGeo = new THREE.CylinderGeometry(4.1, 4.7, 0.6, 18);
  const catCoilGeo = new THREE.TorusGeometry(2.6, 0.28, 10, 24);
  catCoilGeo.rotateX(Math.PI / 2);
  const catPistonGeo = new THREE.BoxGeometry(0.45, 2.2, 0.45);
  const catPlateGeo = new THREE.CylinderGeometry(3.4, 3.4, 0.32, 18);
  const catChevronGeo = new THREE.ConeGeometry(0.9, 1.4, 4);
  catChevronGeo.rotateX(-Math.PI / 2);

  const catSpringMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const catPadGlowMat = new THREE.MeshBasicMaterial({color: 0xfacc15});

  const cBase = new THREE.Mesh(catBaseGeo, vatCapMat);
  cBase.position.y = 0.3;
  const cCoil1 = new THREE.Mesh(catCoilGeo, catSpringMat);
  cCoil1.position.y = 0.72;
  const cCoil2 = new THREE.Mesh(catCoilGeo, catSpringMat);
  cCoil2.scale.setScalar(0.75);
  cCoil2.position.y = 1.05;
  const cPlate = new THREE.Mesh(catPlateGeo, catPadGlowMat);
  cPlate.position.y = 1.25;
  catapultGroup.add(cBase, cCoil1, cCoil2, cPlate);

  [-2.6, 2.6].forEach((px) => {
    const pArm = new THREE.Mesh(catPistonGeo, vatCapMat);
    pArm.position.set(px, 1.1, 0);
    pArm.rotation.z = Math.sign(px) * 0.25;
    catapultGroup.add(pArm);
  });

  const cArrow = new THREE.Mesh(catChevronGeo, catPadGlowMat);
  cArrow.position.set(0, 1.7, -1.8);
  catapultGroup.add(cArrow);
  catapultGroup.visible = false;
  parent.add(catapultGroup);

  let catapultActiveZ = -999;

  disposables.push(
    vatCapMat,
    glassMat,
    stalactiteMat,
    slimeTendrilMat,
    vatBaseGeo,
    vatGlassGeo,
    vatFluidGeo,
    vatBubbleGeo,
    stalactiteGeo,
    tendrilGeo,
    dropGeo,
    dropMat,
    catBaseGeo,
    catCoilGeo,
    catPistonGeo,
    catPlateGeo,
    catChevronGeo,
    catSpringMat,
    catPadGlowMat,
  );

  for (let i = 0; i < 8; i++) {
    const slot = new THREE.Group();
    const z = 12 - i * 26;

    [-1, 1].forEach((side, sIdx) => {
      // Glowing Alchemical Potion Vat along catwalk edge
      const vatGroup = new THREE.Group();
      const vBot = new THREE.Mesh(vatBaseGeo, vatCapMat);
      vBot.position.y = 0.22;
      const vTop = new THREE.Mesh(vatBaseGeo, vatCapMat);
      vTop.position.y = 2.68;
      const vFluid = new THREE.Mesh(
        vatFluidGeo,
        liquidMats[(i + sIdx * 2) % liquidMats.length],
      );
      vFluid.position.y = 1.45;
      const vGlass = new THREE.Mesh(vatGlassGeo, glassMat);
      vGlass.position.y = 1.45;
      vatGroup.add(vBot, vTop, vFluid, vGlass);

      for (let b = 0; b < 3; b++) {
        const bub = new THREE.Mesh(vatBubbleGeo, slimeTendrilMat);
        bub.position.set((b - 1) * 0.16, 0.7 + b * 0.45, 0.22);
        vatGroup.add(bub);
        vatBubbles.push({
          mesh: bub,
          baseY: 0.7,
          phase: i * 1.1 + b * 0.8 + sIdx,
        });
      }

      vatGroup.position.set(side * 8.9, 1.5, 4.5);
      slot.add(vatGroup);

      // Ceiling Stalactites & Hanging Glowing Slime Tendrils
      [-6, 3].forEach((sz, tIdx) => {
        const stal = new THREE.Mesh(stalactiteGeo, stalactiteMat);
        stal.position.set(side * (3.2 + tIdx * 1.4), 9.4, sz);
        slot.add(stal);

        const tendril = new THREE.Mesh(tendrilGeo, slimeTendrilMat);
        tendril.position.set(side * (4.6 - tIdx * 0.6), 7.1, sz);
        slot.add(tendril);
      });
    });

    slot.position.z = z;
    parent.add(slot);
    propSlots.push({group: slot, z});
  }

  return {
    spawnCatapultAt: (zPos) => {
      catapultActiveZ = zPos;
      catapultGroup.position.set(0, 0, zPos);
      catapultGroup.visible = true;
    },
    update: (dt, elapsed, forwardSpeed) => {
      const stepZ = forwardSpeed * dt;
      const span = 8 * 26;

      for (const s of propSlots) {
        s.z += stepZ;
        if (s.z > 24) s.z -= span;
        s.group.position.z = s.z;
      }

      for (const vb of vatBubbles) {
        const t = ((elapsed * 0.8 + vb.phase) % 1 + 1) % 1;
        vb.mesh.position.y = vb.baseY + t * 1.55;
        vb.mesh.scale.setScalar(0.65 + Math.sin(t * Math.PI) * 0.55);
      }

      for (let i = 0; i < dropCount; i++) {
        const d = drops[i];
        d.y -= d.speed * dt;
        d.z += stepZ;
        if (d.y < 0.08) d.y = 7.6 + Math.random() * 1.2;
        if (d.z > 18) d.z -= 195;

        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        dropInst.setMatrixAt(i, dummy.matrix);
      }
      dropInst.instanceMatrix.needsUpdate = true;

      if (catapultGroup.visible) {
        catapultActiveZ += stepZ;
        catapultGroup.position.z = catapultActiveZ;
        cCoil1.position.y = 0.72 + Math.sin(elapsed * 8) * 0.12;
        cPlate.rotation.y += dt * 3.5;
        if (catapultActiveZ > 24) {
          catapultGroup.visible = false;
        }
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
