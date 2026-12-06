import * as THREE from 'three';
import type {SewerTextures} from './sewerTextures';

export interface SewerTunnelBundle {
  slotGroups: Array<{group: THREE.Group; z: number}>;
  slimeRiverMat: THREE.MeshStandardMaterial;
  valveWheels: THREE.Mesh[];
  sluiceTurbines: THREE.Mesh[];
  cageLamps: THREE.Mesh[];
  dispose: () => void;
}

/**
 * Builds an enclosed subterranean sewer catacomb tunnel featuring ribbed brickwork vaults,
 * cast-iron keystone arches, raised catwalk ledges with railings, iron-barred floodgate alcoves,
 * multi-diameter flanged pipes with red handwheel valves, spinning sluice turbines, caged bulkhead
 * lamps, and flowing glowing slime canals.
 */
export function buildSewerTunnelArchitecture(
  parent: THREE.Group,
  textures: SewerTextures,
  isSoftwareGl: boolean,
): SewerTunnelBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const slotGroups: Array<{group: THREE.Group; z: number}> = [];
  const valveWheels: THREE.Mesh[] = [];
  const sluiceTurbines: THREE.Mesh[] = [];
  const cageLamps: THREE.Mesh[] = [];

  const brickMat = new THREE.MeshStandardMaterial({
    map: textures.brickColorMap,
    normalMap: textures.brickNormalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.72,
    metalness: 0.14,
    side: THREE.BackSide,
  });

  const ironRibMat = new THREE.MeshStandardMaterial({
    color: 0x1e2c24,
    roughness: 0.56,
    metalness: 0.68,
  });

  const pipeMat = new THREE.MeshStandardMaterial({
    map: textures.rustyPipeMap,
    roughness: 0.52,
    metalness: 0.62,
  });

  const valveRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.45,
    metalness: 0.4,
  });

  const slimeRiverMat = new THREE.MeshStandardMaterial({
    map: textures.slimeRiverMap,
    emissive: 0x22c55e,
    emissiveMap: textures.slimeRiverMap,
    emissiveIntensity: 1.15,
    roughness: 0.16,
    metalness: 0.12,
    transparent: true,
    opacity: isSoftwareGl ? 0.88 : 0.92,
  });

  const bulkheadGlowMat = new THREE.MeshBasicMaterial({color: 0xd9f99d});
  const catwalkMat = new THREE.MeshStandardMaterial({
    color: 0x25332c,
    roughness: 0.68,
    metalness: 0.48,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    map: textures.hazardPlateMap,
    roughness: 0.6,
  });

  // Tunnel vault shell & cast-iron rib arches
  const vaultGeo = new THREE.CylinderGeometry(
    10.4,
    10.4,
    26,
    24,
    1,
    true,
    -Math.PI * 0.56,
    Math.PI * 1.12,
  );
  vaultGeo.rotateX(Math.PI / 2);

  const ribGeo = new THREE.TorusGeometry(9.95, 0.44, 10, 26, Math.PI * 1.08);
  const catwalkDeckGeo = new THREE.BoxGeometry(2.1, 0.42, 26);
  const railPostGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.05, 6);
  const railBarGeo = new THREE.CylinderGeometry(0.04, 0.04, 26, 6);
  railBarGeo.rotateX(Math.PI / 2);

  // Pipe networks + bolted flange collars + elbow bends + handwheels
  const mainPipeGeo = new THREE.CylinderGeometry(0.46, 0.46, 26, 12);
  mainPipeGeo.rotateX(Math.PI / 2);
  const secondaryPipeGeo = new THREE.CylinderGeometry(0.28, 0.28, 26, 10);
  secondaryPipeGeo.rotateX(Math.PI / 2);
  const flangeGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.18, 12);
  flangeGeo.rotateX(Math.PI / 2);
  const branchPipeGeo = new THREE.CylinderGeometry(0.26, 0.26, 3.8, 10);
  const valveWheelGeo = new THREE.TorusGeometry(0.32, 0.06, 6, 14);

  // Recessed barred floodgate alcove
  const grateFrameGeo = new THREE.BoxGeometry(0.45, 3.2, 3.8);
  const grateBarGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6);
  const turbineBladeGeo = new THREE.BoxGeometry(0.14, 2.2, 0.32);

  // Bulkhead cage lamp
  const lampHousingGeo = new THREE.CylinderGeometry(0.26, 0.3, 0.48, 10);
  const lampBulbGeo = new THREE.SphereGeometry(0.24, 10, 8);

  // Slime river strips flanking left & right catwalks
  const slimeRiverGeo = new THREE.PlaneGeometry(3.4, 26);
  slimeRiverGeo.rotateX(-Math.PI / 2);
  const curbHazardGeo = new THREE.BoxGeometry(0.22, 0.46, 26);

  disposables.push(
    brickMat,
    ironRibMat,
    pipeMat,
    valveRedMat,
    slimeRiverMat,
    bulkheadGlowMat,
    catwalkMat,
    hazardMat,
    vaultGeo,
    ribGeo,
    catwalkDeckGeo,
    railPostGeo,
    railBarGeo,
    mainPipeGeo,
    secondaryPipeGeo,
    flangeGeo,
    branchPipeGeo,
    valveWheelGeo,
    grateFrameGeo,
    grateBarGeo,
    turbineBladeGeo,
    lampHousingGeo,
    lampBulbGeo,
    slimeRiverGeo,
    curbHazardGeo,
  );

  for (let i = 0; i < 8; i++) {
    const slot = new THREE.Group();
    const z = 12 - i * 26;

    // 1. Brick vaulted ceiling & walls
    const vault = new THREE.Mesh(vaultGeo, brickMat);
    vault.position.set(0, 1.5, 0);
    slot.add(vault);

    // 2. Twin riveted iron structural arch ribs per 26m slot
    [-6.5, 6.5].forEach((rz) => {
      const rib = new THREE.Mesh(ribGeo, ironRibMat);
      rib.position.set(0, 1.5, rz);
      slot.add(rib);
    });

    // 3. Left & Right Slime Canals + Catwalk Galleries + Pipework
    [-1, 1].forEach((side) => {
      // Glowing slime canal running beside the skate track
      const river = new THREE.Mesh(slimeRiverGeo, slimeRiverMat);
      river.position.set(side * 7.0, 0.06, 0);
      slot.add(river);

      // Track-side hazard stripe curb separating skate deck from slime moat
      const curb = new THREE.Mesh(curbHazardGeo, hazardMat);
      curb.position.set(side * 5.38, 0.22, 0);
      slot.add(curb);

      // Raised maintenance catwalk ledge hugging the brick wall
      const catwalk = new THREE.Mesh(catwalkDeckGeo, catwalkMat);
      catwalk.position.set(side * 9.3, 1.3, 0);
      slot.add(catwalk);

      const railTop = new THREE.Mesh(railBarGeo, ironRibMat);
      railTop.position.set(side * 8.35, 2.35, 0);
      slot.add(railTop);

      for (let pz = -10; pz <= 10; pz += 6.5) {
        const post = new THREE.Mesh(railPostGeo, ironRibMat);
        post.position.set(side * 8.35, 1.85, pz);
        slot.add(post);
      }

      // Main overhead & mid-wall flanged sewer pipes
      const pipeMain = new THREE.Mesh(mainPipeGeo, pipeMat);
      pipeMain.position.set(side * 4.6, 8.2, 0);
      const pipeSide = new THREE.Mesh(secondaryPipeGeo, pipeMat);
      pipeSide.position.set(side * 7.9, 5.4, 0);
      slot.add(pipeMain, pipeSide);

      [-7, 5].forEach((fz) => {
        const flange = new THREE.Mesh(flangeGeo, ironRibMat);
        flange.position.set(side * 4.6, 8.2, fz);
        slot.add(flange);
      });

      // Vertical drop-pipe branch + Red Handwheel Valve
      if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
        const branch = new THREE.Mesh(branchPipeGeo, pipeMat);
        branch.position.set(side * 8.1, 3.6, 2);
        const wheel = new THREE.Mesh(valveWheelGeo, valveRedMat);
        wheel.position.set(side * 7.7, 3.3, 2);
        wheel.rotation.y = Math.PI / 2;
        slot.add(branch, wheel);
        valveWheels.push(wheel);
      }

      // Recessed Barred Floodgate Alcove with Spinning Sluice Turbine
      if (i % 2 === 1) {
        const frame = new THREE.Mesh(grateFrameGeo, ironRibMat);
        frame.position.set(side * 9.8, 3.1, -3);
        slot.add(frame);

        for (let b = -1.4; b <= 1.4; b += 0.56) {
          const bar = new THREE.Mesh(grateBarGeo, ironRibMat);
          bar.position.set(side * 9.5, 3.1, -3 + b);
          slot.add(bar);
        }

        const turb = new THREE.Mesh(turbineBladeGeo, pipeMat);
        turb.position.set(side * 9.2, 3.1, -3);
        slot.add(turb);
        sluiceTurbines.push(turb);
      }

      // Industrial Caged Bulkhead Lamp illuminating the slime
      const lHouse = new THREE.Mesh(lampHousingGeo, ironRibMat);
      lHouse.position.set(side * 7.4, 6.2, -1);
      lHouse.rotation.z = side * 0.6;
      const lBulb = new THREE.Mesh(lampBulbGeo, bulkheadGlowMat);
      lBulb.position.set(side * 7.1, 6.0, -1);
      slot.add(lHouse, lBulb);
      cageLamps.push(lBulb);
    });

    slot.position.z = z;
    parent.add(slot);
    slotGroups.push({group: slot, z});
  }

  return {
    slotGroups,
    slimeRiverMat,
    valveWheels,
    sluiceTurbines,
    cageLamps,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
