import * as THREE from 'three';
import type {SewerTextures} from './sewerTextures';

export interface SewerGantriesBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface GantrySpan {
  group: THREE.Group;
  z: number;
  swingLamp: THREE.Group;
  beaconSpinner: THREE.Group;
  geyserPlumeL: THREE.Mesh;
  geyserPlumeR: THREE.Mesh;
  phase: number;
}

/**
 * Constructs overhead steel inspection catwalk gantries spanning the upper sewer vault,
 * complete with industrial railings, dangling chain-hung sodium work lamps, rotating amber
 * hazard strobes, pressurized steam valves, and rhythmic slime floor-grate geyser vents.
 */
export function buildSewerHazardGantries(
  parent: THREE.Group,
  textures: SewerTextures,
): SewerGantriesBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const gantries: GantrySpan[] = [];

  const steelMat = new THREE.MeshStandardMaterial({
    map: textures.rustyPipeMap,
    color: 0x334138,
    roughness: 0.66,
    metalness: 0.68,
  });

  const walkwayDeckMat = new THREE.MeshStandardMaterial({
    map: textures.hazardPlateMap,
    roughness: 0.54,
    metalness: 0.52,
  });

  const amberBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.1,
    roughness: 0.18,
  });

  const sodiumLampMat = new THREE.MeshBasicMaterial({color: 0xfef08a});

  const geyserMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 1.5,
    transparent: true,
    opacity: 0.72,
    roughness: 0.25,
  });

  const bridgeBeamGeo = new THREE.BoxGeometry(16.2, 0.42, 2.2);
  const railPostGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.15, 6);
  const railBarGeo = new THREE.BoxGeometry(16.0, 0.08, 0.08);
  const archBracketGeo = new THREE.BoxGeometry(0.45, 3.6, 0.45);
  const chainGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.45, 6);
  const lampShadeGeo = new THREE.ConeGeometry(0.45, 0.35, 10, 1, true);
  const lampBulbGeo = new THREE.SphereGeometry(0.18, 8, 6);
  const beaconBaseGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.32, 10);
  const beaconLensGeo = new THREE.BoxGeometry(0.38, 0.24, 0.16);
  const ventGrateGeo = new THREE.BoxGeometry(1.5, 0.12, 1.5);
  const geyserConeGeo = new THREE.CylinderGeometry(0.48, 0.14, 3.2, 10);
  geyserConeGeo.translate(0, 1.6, 0);

  disposables.push(
    steelMat,
    walkwayDeckMat,
    amberBeaconMat,
    sodiumLampMat,
    geyserMat,
    bridgeBeamGeo,
    railPostGeo,
    railBarGeo,
    archBracketGeo,
    chainGeo,
    lampShadeGeo,
    lampBulbGeo,
    beaconBaseGeo,
    beaconLensGeo,
    ventGrateGeo,
    geyserConeGeo,
  );

  const count = 6;
  const span = 210;

  for (let i = 0; i < count; i++) {
    const z = -18 - i * (span / count);
    const group = new THREE.Group();
    const bridgeY = 6.95;

    // 1. Overhead Catwalk Bridge Deck & Guardrails
    const deck = new THREE.Mesh(bridgeBeamGeo, walkwayDeckMat);
    deck.position.set(0, bridgeY, 0);
    group.add(deck);

    [-1.02, 1.02].forEach((rz) => {
      const topRail = new THREE.Mesh(railBarGeo, steelMat);
      topRail.position.set(0, bridgeY + 1.15, rz);
      const midRail = new THREE.Mesh(railBarGeo, steelMat);
      midRail.position.set(0, bridgeY + 0.62, rz);
      group.add(topRail, midRail);

      for (let px = -7.2; px <= 7.2; px += 2.4) {
        const post = new THREE.Mesh(railPostGeo, steelMat);
        post.position.set(px, bridgeY + 0.62, rz);
        group.add(post);
      }
    });

    // Diagonal structural support knee-braces anchored into brick vault
    [-6.6, 6.6].forEach((bx) => {
      const brace = new THREE.Mesh(archBracketGeo, steelMat);
      brace.position.set(bx, bridgeY - 1.45, 0);
      brace.rotation.z = bx < 0 ? -0.58 : 0.58;
      group.add(brace);
    });

    // 2. Swinging Chain-Hung Work Lamp beneath catwalk center
    const swingLamp = new THREE.Group();
    swingLamp.position.set(0, bridgeY - 0.2, 0);
    const chain = new THREE.Mesh(chainGeo, steelMat);
    chain.position.y = -0.72;
    const shade = new THREE.Mesh(lampShadeGeo, steelMat);
    shade.position.y = -1.42;
    const bulb = new THREE.Mesh(lampBulbGeo, sodiumLampMat);
    bulb.position.y = -1.52;
    swingLamp.add(chain, shade, bulb);
    group.add(swingLamp);

    // 3. Rotating Amber Hazard Beacon mounted on guardrail
    const beaconSpinner = new THREE.Group();
    beaconSpinner.position.set(i % 2 === 0 ? -4.2 : 4.2, bridgeY + 1.32, 1.02);
    const bBase = new THREE.Mesh(beaconBaseGeo, steelMat);
    const bLens = new THREE.Mesh(beaconLensGeo, amberBeaconMat);
    bLens.position.y = 0.22;
    beaconSpinner.add(bBase, bLens);
    group.add(beaconSpinner);

    // 4. Dual Slime Shoulder Geyser Grates (erupt rhythmically as player passes)
    const grateL = new THREE.Mesh(ventGrateGeo, steelMat);
    grateL.position.set(-5.8, 0.1, 0);
    const geyserPlumeL = new THREE.Mesh(geyserConeGeo, geyserMat);
    geyserPlumeL.position.set(-5.8, 0.12, 0);

    const grateR = new THREE.Mesh(ventGrateGeo, steelMat);
    grateR.position.set(5.8, 0.1, 0);
    const geyserPlumeR = new THREE.Mesh(geyserConeGeo, geyserMat);
    geyserPlumeR.position.set(5.8, 0.12, 0);

    group.add(grateL, geyserPlumeL, grateR, geyserPlumeR);

    group.position.z = z;
    parent.add(group);

    gantries.push({
      group,
      z,
      swingLamp,
      beaconSpinner,
      geyserPlumeL,
      geyserPlumeR,
      phase: i * 1.45,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const g of gantries) {
        g.z += stepZ;
        if (g.z > 24) g.z -= span;
        g.group.position.z = g.z;

        g.swingLamp.rotation.z = Math.sin(elapsed * 2.2 + g.phase) * 0.18;
        g.beaconSpinner.rotation.y += dt * 7.5;

        const burstL = Math.max(
          0.12,
          Math.pow(Math.max(0, Math.sin(elapsed * 1.8 + g.phase)), 2) * 1.25,
        );
        const burstR = Math.max(
          0.12,
          Math.pow(Math.max(0, Math.sin(elapsed * 1.8 + g.phase + Math.PI)), 2) * 1.25,
        );
        g.geyserPlumeL.scale.set(0.85, burstL, 0.85);
        g.geyserPlumeR.scale.set(0.85, burstR, 0.85);
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
