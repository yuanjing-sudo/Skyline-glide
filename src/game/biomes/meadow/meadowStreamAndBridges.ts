import * as THREE from 'three';
import type {MeadowTextures} from './meadowTextures';

export interface MeadowStreamBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface BridgeBay {
  group: THREE.Group;
  z: number;
}

interface LilyPadItem {
  group: THREE.Group;
  baseX: number;
  z: number;
  phase: number;
}

/**
 * Adds a twinkling starry twilight brook flowing beside the meadow flower fields,
 * complete with mossy river boulders, arched cedar garden footbridges with paper lanterns,
 * floating lotus water-lilies, and swaying shoreline reed cattails.
 */
export function buildMeadowStreamAndBridges(
  parent: THREE.Group,
  textures: MeadowTextures,
): MeadowStreamBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const bridges: BridgeBay[] = [];
  const lilies: LilyPadItem[] = [];

  const streamMat = new THREE.MeshStandardMaterial({
    color: 0x0e3b5c,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.35,
    roughness: 0.08,
    metalness: 0.85,
  });

  const cedarMat = new THREE.MeshStandardMaterial({
    map: textures.barkColorMap,
    color: 0x8b4513,
    roughness: 0.84,
  });

  const mossRockMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.9,
  });

  const lilyPadMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.55,
  });

  const lotusMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 0.45,
    roughness: 0.38,
  });

  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.45,
    roughness: 0.35,
  });

  const reedMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.78,
  });
  const cattailMat = new THREE.MeshStandardMaterial({
    color: 0x713f12,
    roughness: 0.88,
  });

  // Stream Bed flanking x = -11.2 & +11.2
  const streamGeo = new THREE.PlaneGeometry(4.8, 224);
  streamGeo.rotateX(-Math.PI / 2);
  const bankStoneGeo = new THREE.DodecahedronGeometry(0.55, 0);
  const bridgeDeckGeo = new THREE.BoxGeometry(6.2, 0.24, 2.4);
  const bridgeArchGeo = new THREE.TorusGeometry(2.9, 0.16, 8, 16, Math.PI);
  const bridgePostGeo = new THREE.BoxGeometry(0.18, 1.15, 0.18);
  const lanternGlobeGeo = new THREE.SphereGeometry(0.22, 8, 6);
  const padGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.06, 12, 1, false, 0.3, Math.PI * 1.82);
  const lotusGeo = new THREE.ConeGeometry(0.26, 0.28, 6);
  lotusGeo.rotateX(Math.PI);
  const reedStalkGeo = new THREE.CylinderGeometry(0.03, 0.04, 1.35, 5);
  reedStalkGeo.translate(0, 0.675, 0);
  const cattailTopGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.34, 6);

  disposables.push(
    streamMat,
    cedarMat,
    mossRockMat,
    lilyPadMat,
    lotusMat,
    lanternMat,
    reedMat,
    cattailMat,
    streamGeo,
    bankStoneGeo,
    bridgeDeckGeo,
    bridgeArchGeo,
    bridgePostGeo,
    lanternGlobeGeo,
    padGeo,
    lotusGeo,
    reedStalkGeo,
    cattailTopGeo,
  );

  [-1, 1].forEach((side) => {
    const stream = new THREE.Mesh(streamGeo, streamMat);
    stream.position.set(side * 11.4, 0.04, -90);
    parent.add(stream);
  });

  // Arched Cedar Garden Bridges + Shoreline Boulders & Cattails
  const bridgeCount = 6;
  const span = 204;
  for (let i = 0; i < bridgeCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -10 - i * (span / bridgeCount);
    const group = new THREE.Group();
    const cx = side * 11.4;

    const deck = new THREE.Mesh(bridgeDeckGeo, cedarMat);
    deck.position.set(cx, 0.78, 0);
    const archA = new THREE.Mesh(bridgeArchGeo, cedarMat);
    archA.position.set(cx, -0.05, 1.08);
    const archB = new THREE.Mesh(bridgeArchGeo, cedarMat);
    archB.position.set(cx, -0.05, -1.08);
    group.add(deck, archA, archB);

    [-2.5, 2.5].forEach((bx) => {
      [-1.08, 1.08].forEach((bz) => {
        const post = new THREE.Mesh(bridgePostGeo, cedarMat);
        post.position.set(cx + bx, 1.32, bz);
        const lamp = new THREE.Mesh(lanternGlobeGeo, lanternMat);
        lamp.position.set(cx + bx, 1.98, bz);
        group.add(post, lamp);
      });
    });

    // River stones & cattail reed clumps along banks
    for (let r = 0; r < 6; r++) {
      const rz = -9 + r * 3.6;
      const bankSide = r % 2 === 0 ? -2.4 : 2.4;
      const rock = new THREE.Mesh(bankStoneGeo, mossRockMat);
      rock.scale.set(1.2, 0.55, 0.9);
      rock.position.set(cx + bankSide, 0.14, rz);
      group.add(rock);

      const stalk = new THREE.Mesh(reedStalkGeo, reedMat);
      stalk.position.set(cx + bankSide * 0.95, 0.02, rz + 0.45);
      const top = new THREE.Mesh(cattailTopGeo, cattailMat);
      top.position.set(cx + bankSide * 0.95, 1.15, rz + 0.45);
      group.add(stalk, top);
    }

    group.position.z = z;
    parent.add(group);
    bridges.push({group, z});
  }

  // Floating Blooming Water Lilies on Both Brooks
  for (let i = 0; i < 16; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const lx = side * (10.6 + (i % 3) * 0.75);
    const lz = -6 - i * 12;
    const g = new THREE.Group();
    const pad = new THREE.Mesh(padGeo, lilyPadMat);
    const lotus = new THREE.Mesh(lotusGeo, lotusMat);
    lotus.position.y = 0.18;
    g.add(pad, lotus);
    g.position.set(lx, 0.08, lz);
    parent.add(g);

    lilies.push({group: g, baseX: lx, z: lz, phase: i * 0.9});
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const b of bridges) {
        b.z += stepZ;
        if (b.z > 24) b.z -= span;
        b.group.position.z = b.z;
      }

      for (const l of lilies) {
        l.z += (forwardSpeed * 0.85 + 1.8) * dt;
        if (l.z > 20) l.z -= 196;
        l.group.position.set(
          l.baseX + Math.sin(elapsed * 1.4 + l.phase) * 0.15,
          0.08 + Math.sin(elapsed * 2.5 + l.phase) * 0.03,
          l.z,
        );
        l.group.rotation.y += dt * 0.4;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
