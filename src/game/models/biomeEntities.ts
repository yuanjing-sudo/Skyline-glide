import * as THREE from 'three';
import type {BiomeTextureBundle} from '../textures/biomeTextures';
import type {WorldMaterials} from './sharedMaterials';

export type BiomeObstacleKind =
  | 'trash_can'
  | 'trash_dumpster'
  | 'slime_monster'
  | 'galaxy_meteor'
  | 'fallen_trunk';

export type BiomeCollectibleKind =
  | 'fruit_strawberry'
  | 'fruit_banana'
  | 'fruit_watermelon'
  | 'potion_crimson'
  | 'potion_cobalt'
  | 'potion_emerald'
  | 'potion_violet'
  | 'potion_gold'
  | 'galaxy_star'
  | 'meadow_heart_purple'
  | 'meadow_heart_pink';

export interface SlimeMonsterRig {
  group: THREE.Group;
  body: THREE.Mesh;
  basePhase: number;
}

/**
 * Generates an organic deformed dome BufferGeometry with a smooth head-to-toe
 * vertex color gradient (`vertexColors: true`) so slime monsters shift vividly
 * from crown to puddle base.
 */
function createGradientSlimeGeometry(
  topHex: number,
  bottomHex: number,
  lobeFreq: number,
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.88, 24, 18);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cTop = new THREE.Color(topHex);
  const cBot = new THREE.Color(bottomHex);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    if (y < 0) {
      y *= 0.34;
      const angle = Math.atan2(z, x);
      const lobe = 1 + 0.2 * Math.sin(angle * lobeFreq);
      x *= lobe * 1.18;
      z *= lobe * 1.18;
    } else {
      y *= 1.22;
      const crownPinch = 1 - Math.max(0, y - 0.5) * 0.14;
      x *= crownPinch;
      z *= crownPinch;
    }

    pos.setXYZ(i, x, y + 0.62, z);

    // Compute normalized height from toe (0) to crown (1)
    const t = THREE.MathUtils.clamp((y + 0.32) / 1.4, 0, 1);
    tmp.copy(cBot).lerp(cTop, t);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a craggy, matte, cratered dull asteroid rock geometry (non-bright) for
 * Galaxy Run meteor obstacles.
 */
function createCrateredMeteorGeometry(seedOffset: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(0.96, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const crag =
      0.76 +
      0.22 * Math.sin(x * 3.6 + y * 2.2 + seedOffset) +
      0.16 * Math.cos(z * 4.4 - x * 1.9 - seedOffset);
    // Subtle crater indentation pockets
    const crater = Math.max(0, Math.sin(x * 5.2 + z * 4.1 + seedOffset)) * 0.14;
    const scale = crag - crater;
    pos.setXYZ(i, x * scale, y * scale * 0.88, z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

export class BiomeEntityFactory {
  private disposables: Array<{dispose: () => void}> = [];
  private mats: WorldMaterials;

  // Fruit geometries & materials
  private berryBodyGeo: THREE.LatheGeometry;
  private berryLeafGeo: THREE.ConeGeometry;
  private berrySeedGeo: THREE.SphereGeometry;
  private berryStemGeo: THREE.CylinderGeometry;
  private berryMat: THREE.MeshStandardMaterial;
  private seedMat: THREE.MeshStandardMaterial;
  private leafMat: THREE.MeshStandardMaterial;

  private bananaGeo: THREE.TubeGeometry;
  private bananaTipGeo: THREE.ConeGeometry;
  private bananaMat: THREE.MeshStandardMaterial;

  private melonRindGeo: THREE.CylinderGeometry;
  private melonPithGeo: THREE.CylinderGeometry;
  private melonFleshGeo: THREE.CylinderGeometry;
  private melonSeedGeo: THREE.SphereGeometry;
  private melonRindMat: THREE.MeshStandardMaterial;
  private melonPithMat: THREE.MeshStandardMaterial;
  private melonFleshMat: THREE.MeshStandardMaterial;
  private blackSeedMat: THREE.MeshBasicMaterial;

  // Trash obstacles
  private binBodyGeo: THREE.CylinderGeometry;
  private binRibGeo: THREE.TorusGeometry;
  private binLidGeo: THREE.CylinderGeometry;
  private binHandleGeo: THREE.TorusGeometry;
  private trashBagGeo: THREE.DodecahedronGeometry;
  private litterCanGeo: THREE.CylinderGeometry;
  private dumpsterGeo: THREE.BoxGeometry;
  private dumpsterRimGeo: THREE.BoxGeometry;
  private dumpsterWheelGeo: THREE.CylinderGeometry;
  private metalTrashMat: THREE.MeshStandardMaterial;
  private bagMat: THREE.MeshStandardMaterial;
  private dumpsterMat: THREE.MeshStandardMaterial;
  private litterMat: THREE.MeshStandardMaterial;

  // Potions (Varied flasks + brass collar + cork + bubbles)
  private potionFlaskGeos: THREE.LatheGeometry[] = [];
  private potionCoreGeo: THREE.SphereGeometry;
  private potionBubbleGeo: THREE.SphereGeometry;
  private potionCollarGeo: THREE.CylinderGeometry;
  private potionCorkGeo: THREE.CylinderGeometry;
  private potionGlassMat: THREE.MeshPhysicalMaterial;
  private brassCollarMat: THREE.MeshStandardMaterial;
  private corkMat: THREE.MeshStandardMaterial;
  private potionColorMats: Record<string, THREE.MeshStandardMaterial> = {};

  // Slime Monsters (head-to-toe vertex color gradients + horns + fangs + skirt droplets)
  private slimeGeos: THREE.BufferGeometry[] = [];
  private slimeMat: THREE.MeshPhysicalMaterial;
  private slimeEyeGeo: THREE.SphereGeometry;
  private slimePupilGeo: THREE.SphereGeometry;
  private slimeShineGeo: THREE.SphereGeometry;
  private slimeHornGeo: THREE.ConeGeometry;
  private slimeDropGeo: THREE.SphereGeometry;
  private eyeWhiteMat: THREE.MeshBasicMaterial;
  private eyePupilMat: THREE.MeshBasicMaterial;
  private slimeHornMat: THREE.MeshStandardMaterial;

  // Galaxy Yellow Stars & Dull Cratered Meteors
  private starGeo: THREE.ExtrudeGeometry;
  private starCoreGeo: THREE.OctahedronGeometry;
  private starHaloGeo: THREE.TorusGeometry;
  private yellowStarMat: THREE.MeshStandardMaterial;
  private starCoreMat: THREE.MeshBasicMaterial;
  private meteorGeos: THREE.BufferGeometry[] = [];
  private meteorPebbleGeo: THREE.DodecahedronGeometry;
  private meteorMat: THREE.MeshStandardMaterial;
  private meteorDarkMat: THREE.MeshStandardMaterial;

  // Meadow Hearts & Fallen Tree Trunks
  private heartGeo: THREE.ExtrudeGeometry;
  private heartOrbGeo: THREE.OctahedronGeometry;
  private purpleHeartMat: THREE.MeshStandardMaterial;
  private pinkHeartMat: THREE.MeshStandardMaterial;
  private trunkLogGeo: THREE.CylinderGeometry;
  private trunkEndRingGeo: THREE.CircleGeometry;
  private trunkStubGeo: THREE.CylinderGeometry;
  private trunkMossGeo: THREE.DodecahedronGeometry;
  private shelfMushroomGeo: THREE.CylinderGeometry;
  private trunkMat: THREE.MeshStandardMaterial;
  private trunkRingMat: THREE.MeshStandardMaterial;
  private mossMat: THREE.MeshStandardMaterial;
  private shelfMushroomMat: THREE.MeshStandardMaterial;

  constructor(mats: WorldMaterials, biomeTex: BiomeTextureBundle) {
    this.mats = mats;

    // 1. Strawberry (Lathe + 5 sepal leaves + stem + golden achenes seeds)
    const berryPoints = [
      new THREE.Vector2(0.01, -0.38),
      new THREE.Vector2(0.16, -0.24),
      new THREE.Vector2(0.32, 0.04),
      new THREE.Vector2(0.31, 0.24),
      new THREE.Vector2(0.16, 0.34),
      new THREE.Vector2(0.01, 0.36),
    ];
    this.berryBodyGeo = new THREE.LatheGeometry(berryPoints, 14);
    this.berryLeafGeo = new THREE.ConeGeometry(0.14, 0.24, 5);
    this.berryLeafGeo.rotateX(Math.PI / 2.2);
    this.berrySeedGeo = new THREE.SphereGeometry(0.025, 6, 5);
    this.berryStemGeo = new THREE.CylinderGeometry(0.03, 0.04, 0.14, 6);
    this.berryMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.48,
      roughness: 0.32,
    });
    this.seedMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });
    this.leafMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.52,
    });

    // 2. Banana (Curved Tube + tapered brown tips)
    const bananaCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.34, -0.22, 0),
      new THREE.Vector3(0.1, 0.06, 0),
      new THREE.Vector3(-0.18, 0.38, 0),
    );
    this.bananaGeo = new THREE.TubeGeometry(bananaCurve, 14, 0.125, 8, false);
    this.bananaTipGeo = new THREE.ConeGeometry(0.065, 0.16, 7);
    this.bananaMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.42,
      roughness: 0.36,
    });

    // 3. Watermelon Wedge (Outer Rind + Pale Pith + Crimson Flesh + Black Seeds)
    this.melonRindGeo = new THREE.CylinderGeometry(
      0.44,
      0.44,
      0.16,
      14,
      1,
      false,
      0,
      Math.PI * 0.92,
    );
    this.melonRindGeo.rotateZ(Math.PI / 2);
    this.melonPithGeo = new THREE.CylinderGeometry(
      0.39,
      0.39,
      0.17,
      14,
      1,
      false,
      0,
      Math.PI * 0.92,
    );
    this.melonPithGeo.rotateZ(Math.PI / 2);
    this.melonFleshGeo = new THREE.CylinderGeometry(
      0.35,
      0.35,
      0.19,
      14,
      1,
      false,
      0,
      Math.PI * 0.92,
    );
    this.melonFleshGeo.rotateZ(Math.PI / 2);
    this.melonSeedGeo = new THREE.SphereGeometry(0.025, 6, 5);
    this.melonRindMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.42,
    });
    this.melonPithMat = new THREE.MeshStandardMaterial({
      color: 0xbef264,
      roughness: 0.45,
    });
    this.melonFleshMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xbe123c,
      emissiveIntensity: 0.42,
      roughness: 0.28,
    });
    this.blackSeedMat = new THREE.MeshBasicMaterial({color: 0x0f172a});

    // 4. Corrugated Trash Cans, Spilled Litter & Wheeled Industrial Dumpsters
    this.binBodyGeo = new THREE.CylinderGeometry(0.58, 0.48, 1.12, 16);
    this.binRibGeo = new THREE.TorusGeometry(0.54, 0.035, 6, 16);
    this.binRibGeo.rotateX(Math.PI / 2);
    this.binLidGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.12, 16);
    this.binHandleGeo = new THREE.TorusGeometry(0.14, 0.035, 6, 10, Math.PI);
    this.trashBagGeo = new THREE.DodecahedronGeometry(0.36, 0);
    this.litterCanGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.24, 8);
    this.dumpsterGeo = new THREE.BoxGeometry(2.15, 1.15, 1.5);
    this.dumpsterRimGeo = new THREE.BoxGeometry(2.26, 0.16, 1.62);
    this.dumpsterWheelGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10);
    this.dumpsterWheelGeo.rotateZ(Math.PI / 2);
    this.metalTrashMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.42,
      metalness: 0.76,
    });
    this.bagMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.55,
      metalness: 0.12,
    });
    this.dumpsterMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a2f,
      roughness: 0.74,
      metalness: 0.28,
    });
    this.litterMat = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      roughness: 0.35,
      metalness: 0.65,
    });

    // 5. Varied Alchemical Potions (Round Bulb, Tapered Amphora, Double-Gourd)
    const flaskProfileA = [
      new THREE.Vector2(0.01, -0.34),
      new THREE.Vector2(0.36, -0.3),
      new THREE.Vector2(0.38, -0.04),
      new THREE.Vector2(0.14, 0.2),
      new THREE.Vector2(0.14, 0.38),
      new THREE.Vector2(0.2, 0.42),
    ];
    const flaskProfileB = [
      new THREE.Vector2(0.01, -0.36),
      new THREE.Vector2(0.22, -0.32),
      new THREE.Vector2(0.4, 0.02),
      new THREE.Vector2(0.28, 0.2),
      new THREE.Vector2(0.13, 0.38),
      new THREE.Vector2(0.19, 0.42),
    ];
    this.potionFlaskGeos = [
      new THREE.LatheGeometry(flaskProfileA, 16),
      new THREE.LatheGeometry(flaskProfileB, 8), // Octagonal gem flask
    ];
    this.potionCoreGeo = new THREE.SphereGeometry(0.27, 12, 10);
    this.potionBubbleGeo = new THREE.SphereGeometry(0.055, 6, 5);
    this.potionCollarGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.09, 12);
    this.potionCorkGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.16, 8);
    this.potionGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.4,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
    });
    this.brassCollarMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.3,
      metalness: 0.85,
    });
    this.corkMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.85,
    });

    const potionColors: Record<string, number> = {
      potion_crimson: 0xef4444,
      potion_cobalt: 0x3b82f6,
      potion_emerald: 0x10b981,
      potion_violet: 0xa855f7,
      potion_gold: 0xf59e0b,
    };
    Object.entries(potionColors).forEach(([k, hex]) => {
      const m = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 1.75,
        roughness: 0.16,
      });
      this.potionColorMats[k] = m;
      this.disposables.push(m);
    });

    // 6. Head-to-Toe Gradient Slime Monsters (4 vibrant gradient pairs + horns + fangs)
    const gradientPairs: Array<[number, number, number]> = [
      [0xa3e635, 0x7e22ce, 5], // Acid Lime head -> Deep Purple toe
      [0x22d3ee, 0xdb2777, 6], // Electric Cyan head -> Hot Magenta toe
      [0xfacc15, 0x0f766e, 5], // Solar Gold head -> Toxic Teal toe
      [0xfb7185, 0x312e81, 7], // Coral Pink head -> Indigo toe
    ];
    this.slimeGeos = gradientPairs.map(([top, bot, lobes]) =>
      createGradientSlimeGeometry(top, bot, lobes),
    );
    this.slimeMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.12,
      metalness: 0.08,
      clearcoat: 0.95,
      clearcoatRoughness: 0.1,
    });
    this.slimeEyeGeo = new THREE.SphereGeometry(0.14, 10, 8);
    this.slimePupilGeo = new THREE.SphereGeometry(0.07, 8, 6);
    this.slimeShineGeo = new THREE.SphereGeometry(0.032, 6, 5);
    this.slimeHornGeo = new THREE.ConeGeometry(0.09, 0.34, 6);
    this.slimeDropGeo = new THREE.SphereGeometry(0.16, 8, 6);
    this.eyeWhiteMat = new THREE.MeshBasicMaterial({color: 0xffffff});
    this.eyePupilMat = new THREE.MeshBasicMaterial({color: 0x0f172a});
    this.slimeHornMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });

    // 7. Galaxy Yellow Star & Dull Non-Bright Cratered Meteors
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.56 : 0.23;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starShape.closePath();
    this.starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSize: 0.045,
      bevelThickness: 0.045,
      bevelSegments: 2,
    });
    this.starGeo.center();
    this.starCoreGeo = new THREE.OctahedronGeometry(0.24, 0);
    this.starHaloGeo = new THREE.TorusGeometry(0.68, 0.035, 6, 24);
    this.yellowStarMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xfacc15,
      emissiveIntensity: 1.9,
      roughness: 0.14,
      metalness: 0.35,
    });
    this.starCoreMat = new THREE.MeshBasicMaterial({color: 0xffffff});

    this.meteorGeos = [
      createCrateredMeteorGeometry(0.0),
      createCrateredMeteorGeometry(2.4),
    ];
    this.meteorPebbleGeo = new THREE.DodecahedronGeometry(0.26, 0);
    // Explicitly dull, rough non-bright charcoal/iron-slate stone (NOT bright like stars!)
    this.meteorMat = new THREE.MeshStandardMaterial({
      color: 0x453f3c,
      roughness: 0.96,
      metalness: 0.05,
      flatShading: true,
    });
    this.meteorDarkMat = new THREE.MeshStandardMaterial({
      color: 0x2c2725,
      roughness: 0.98,
      metalness: 0.04,
      flatShading: true,
    });

    // 8. Meadow Purple & Pink Hearts & Detailed Fallen Tree Trunks
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, -0.36);
    heartShape.bezierCurveTo(0.48, -0.05, 0.48, 0.4, 0.21, 0.42);
    heartShape.bezierCurveTo(0.05, 0.44, 0, 0.29, 0, 0.23);
    heartShape.bezierCurveTo(0, 0.29, -0.05, 0.44, -0.21, 0.42);
    heartShape.bezierCurveTo(-0.48, 0.4, -0.48, -0.05, 0, -0.36);
    this.heartGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.15,
      bevelEnabled: true,
      bevelSize: 0.045,
      bevelThickness: 0.045,
      bevelSegments: 2,
    });
    this.heartGeo.center();
    this.heartOrbGeo = new THREE.OctahedronGeometry(0.09, 0);

    this.purpleHeartMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x9333ea,
      emissiveIntensity: 1.4,
      roughness: 0.16,
    });
    this.pinkHeartMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 1.4,
      roughness: 0.16,
    });

    this.trunkLogGeo = new THREE.CylinderGeometry(0.46, 0.54, 2.58, 14);
    this.trunkLogGeo.rotateZ(Math.PI / 2);
    this.trunkEndRingGeo = new THREE.CircleGeometry(0.45, 14);
    this.trunkEndRingGeo.rotateY(Math.PI / 2);
    this.trunkStubGeo = new THREE.CylinderGeometry(0.11, 0.17, 0.68, 8);
    this.trunkMossGeo = new THREE.DodecahedronGeometry(0.36, 0);
    this.shelfMushroomGeo = new THREE.CylinderGeometry(0.22, 0.16, 0.07, 8, 1, false, 0, Math.PI);
    this.trunkMat = new THREE.MeshStandardMaterial({
      map: biomeTex.treeBarkMap,
      roughness: 0.9,
      metalness: 0.0,
    });
    this.trunkRingMat = new THREE.MeshStandardMaterial({
      color: 0xd9a773,
      roughness: 0.85,
    });
    this.mossMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.85,
    });
    this.shelfMushroomMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xbe185d,
      emissiveIntensity: 0.35,
      roughness: 0.5,
    });

    this.disposables.push(
      this.berryBodyGeo,
      this.berryLeafGeo,
      this.berrySeedGeo,
      this.berryStemGeo,
      this.berryMat,
      this.seedMat,
      this.leafMat,
      this.bananaGeo,
      this.bananaTipGeo,
      this.bananaMat,
      this.melonRindGeo,
      this.melonPithGeo,
      this.melonFleshGeo,
      this.melonSeedGeo,
      this.melonRindMat,
      this.melonPithMat,
      this.melonFleshMat,
      this.blackSeedMat,
      this.binBodyGeo,
      this.binRibGeo,
      this.binLidGeo,
      this.binHandleGeo,
      this.trashBagGeo,
      this.litterCanGeo,
      this.dumpsterGeo,
      this.dumpsterRimGeo,
      this.dumpsterWheelGeo,
      this.metalTrashMat,
      this.bagMat,
      this.dumpsterMat,
      this.litterMat,
      ...this.potionFlaskGeos,
      this.potionCoreGeo,
      this.potionBubbleGeo,
      this.potionCollarGeo,
      this.potionCorkGeo,
      this.potionGlassMat,
      this.brassCollarMat,
      this.corkMat,
      ...this.slimeGeos,
      this.slimeMat,
      this.slimeEyeGeo,
      this.slimePupilGeo,
      this.slimeShineGeo,
      this.slimeHornGeo,
      this.slimeDropGeo,
      this.eyeWhiteMat,
      this.eyePupilMat,
      this.slimeHornMat,
      this.starGeo,
      this.starCoreGeo,
      this.starHaloGeo,
      this.yellowStarMat,
      this.starCoreMat,
      ...this.meteorGeos,
      this.meteorPebbleGeo,
      this.meteorMat,
      this.meteorDarkMat,
      this.heartGeo,
      this.heartOrbGeo,
      this.purpleHeartMat,
      this.pinkHeartMat,
      this.trunkLogGeo,
      this.trunkEndRingGeo,
      this.trunkStubGeo,
      this.trunkMossGeo,
      this.shelfMushroomGeo,
      this.trunkMat,
      this.trunkRingMat,
      this.mossMat,
      this.shelfMushroomMat,
    );
  }

  public createCollectible(kind: BiomeCollectibleKind): THREE.Group {
    const group = new THREE.Group();

    if (kind === 'fruit_strawberry') {
      const body = new THREE.Mesh(this.berryBodyGeo, this.berryMat);
      const stem = new THREE.Mesh(this.berryStemGeo, this.leafMat);
      stem.position.y = 0.4;
      group.add(body, stem);
      for (let l = 0; l < 5; l++) {
        const ang = (l / 5) * Math.PI * 2;
        const sepal = new THREE.Mesh(this.berryLeafGeo, this.leafMat);
        sepal.position.set(Math.cos(ang) * 0.14, 0.34, Math.sin(ang) * 0.14);
        sepal.rotation.y = -ang + Math.PI / 2;
        group.add(sepal);
      }
      for (let s = 0; s < 8; s++) {
        const ang = s * 1.9;
        const sy = -0.14 + (s % 4) * 0.11;
        const r = sy < 0 ? 0.24 : 0.31;
        const seed = new THREE.Mesh(this.berrySeedGeo, this.seedMat);
        seed.position.set(Math.cos(ang) * r, sy, Math.sin(ang) * r);
        group.add(seed);
      }
    } else if (kind === 'fruit_banana') {
      const ban = new THREE.Mesh(this.bananaGeo, this.bananaMat);
      const topTip = new THREE.Mesh(this.bananaTipGeo, this.corkMat);
      topTip.position.set(-0.21, 0.42, 0);
      topTip.rotation.z = 0.45;
      const botTip = new THREE.Mesh(this.bananaTipGeo, this.corkMat);
      botTip.position.set(-0.37, -0.27, 0);
      botTip.rotation.z = 2.4;
      group.add(ban, topTip, botTip);
    } else if (kind === 'fruit_watermelon') {
      const rind = new THREE.Mesh(this.melonRindGeo, this.melonRindMat);
      const pith = new THREE.Mesh(this.melonPithGeo, this.melonPithMat);
      const flesh = new THREE.Mesh(this.melonFleshGeo, this.melonFleshMat);
      group.add(rind, pith, flesh);
      for (let s = 0; s < 4; s++) {
        const a = 0.25 + s * 0.6;
        [-0.095, 0.095].forEach((sx) => {
          const seed = new THREE.Mesh(this.melonSeedGeo, this.blackSeedMat);
          seed.position.set(sx, Math.cos(a) * 0.22, Math.sin(a) * 0.22);
          group.add(seed);
        });
      }
    } else if (kind.startsWith('potion_')) {
      const liquidMat =
        this.potionColorMats[kind] ?? this.potionColorMats.potion_emerald;
      const flaskIdx =
        kind === 'potion_violet' || kind === 'potion_gold' ? 1 : 0;
      const liquid = new THREE.Mesh(this.potionCoreGeo, liquidMat);
      liquid.position.y = -0.06;
      const flask = new THREE.Mesh(
        this.potionFlaskGeos[flaskIdx],
        this.potionGlassMat,
      );
      const collar = new THREE.Mesh(this.potionCollarGeo, this.brassCollarMat);
      collar.position.y = 0.34;
      const cork = new THREE.Mesh(this.potionCorkGeo, this.corkMat);
      cork.position.y = 0.45;
      const bubble = new THREE.Mesh(this.potionBubbleGeo, this.starCoreMat);
      bubble.position.set(0.11, 0.06, 0.09);
      group.add(liquid, flask, collar, cork, bubble);
    } else if (kind === 'galaxy_star') {
      const star = new THREE.Mesh(this.starGeo, this.yellowStarMat);
      const core = new THREE.Mesh(this.starCoreGeo, this.starCoreMat);
      const halo = new THREE.Mesh(this.starHaloGeo, this.yellowStarMat);
      halo.rotation.x = Math.PI / 3;
      group.add(star, core, halo);
    } else {
      const hMat =
        kind === 'meadow_heart_purple'
          ? this.purpleHeartMat
          : this.pinkHeartMat;
      const heart = new THREE.Mesh(this.heartGeo, hMat);
      const gemL = new THREE.Mesh(this.heartOrbGeo, this.starCoreMat);
      gemL.position.set(-0.48, 0.22, 0);
      const gemR = new THREE.Mesh(this.heartOrbGeo, this.starCoreMat);
      gemR.position.set(0.48, 0.22, 0);
      group.add(heart, gemL, gemR);
    }

    return group;
  }

  public createTrashCan(): THREE.Group {
    const group = new THREE.Group();
    const bin = new THREE.Mesh(this.binBodyGeo, this.metalTrashMat);
    bin.position.y = 0.56;
    bin.castShadow = true;

    [0.32, 0.65, 0.94].forEach((ry) => {
      const rib = new THREE.Mesh(this.binRibGeo, this.metalTrashMat);
      rib.position.y = ry;
      group.add(rib);
    });

    const bag = new THREE.Mesh(this.trashBagGeo, this.bagMat);
    bag.position.set(0.08, 1.06, 0.05);

    const lid = new THREE.Mesh(this.binLidGeo, this.metalTrashMat);
    lid.position.set(-0.26, 1.24, 0.1);
    lid.rotation.z = 0.48;
    const handle = new THREE.Mesh(this.binHandleGeo, this.metalTrashMat);
    handle.position.y = 0.06;
    lid.add(handle);

    const sideBag = new THREE.Mesh(this.trashBagGeo, this.bagMat);
    sideBag.position.set(0.58, 0.34, 0.25);

    const spilledCan = new THREE.Mesh(this.litterCanGeo, this.litterMat);
    spilledCan.position.set(-0.56, 0.1, 0.38);
    spilledCan.rotation.z = Math.PI / 2;
    spilledCan.rotation.y = 0.6;

    group.add(bin, bag, lid, sideBag, spilledCan);
    return group;
  }

  public createDumpster(): THREE.Group {
    const group = new THREE.Group();
    const box = new THREE.Mesh(this.dumpsterGeo, this.dumpsterMat);
    box.position.y = 0.66;
    box.castShadow = true;

    const rim = new THREE.Mesh(this.dumpsterRimGeo, this.metalTrashMat);
    rim.position.y = 1.24;
    group.add(box, rim);

    // 4 heavy caster wheels
    [-0.85, 0.85].forEach((wx) => {
      [-0.55, 0.55].forEach((wz) => {
        const wheel = new THREE.Mesh(this.dumpsterWheelGeo, this.bagMat);
        wheel.position.set(wx, 0.16, wz);
        group.add(wheel);
      });
    });

    [-0.55, 0.45].forEach((bx) => {
      const bag = new THREE.Mesh(this.trashBagGeo, this.bagMat);
      bag.scale.setScalar(1.38);
      bag.position.set(bx, 1.38, 0);
      group.add(bag);
    });
    return group;
  }

  public createSlimeMonster(variantIdx: number): SlimeMonsterRig {
    const group = new THREE.Group();
    const geo = this.slimeGeos[variantIdx % this.slimeGeos.length];
    const body = new THREE.Mesh(geo, this.slimeMat);
    body.castShadow = true;

    // Expressive bulging glossy eyes with highlight specks
    [-0.26, 0.26].forEach((ex) => {
      const eye = new THREE.Mesh(this.slimeEyeGeo, this.eyeWhiteMat);
      eye.position.set(ex, 0.94, 0.68);
      const pupil = new THREE.Mesh(this.slimePupilGeo, this.eyePupilMat);
      pupil.position.set(ex, 0.94, 0.78);
      const shine = new THREE.Mesh(this.slimeShineGeo, this.eyeWhiteMat);
      shine.position.set(ex + 0.04, 0.98, 0.81);
      body.add(eye, pupil, shine);

      // Cute glowing antennae horns on crown
      const horn = new THREE.Mesh(this.slimeHornGeo, this.slimeHornMat);
      horn.position.set(ex * 1.15, 1.56, 0.12);
      horn.rotation.z = ex < 0 ? 0.35 : -0.35;
      body.add(horn);
    });

    // Little jagged slime fangs & puddle droplets around skirt
    [-0.12, 0.12].forEach((fx) => {
      const fang = new THREE.Mesh(this.slimeHornGeo, this.eyeWhiteMat);
      fang.scale.set(0.45, 0.42, 0.45);
      fang.rotation.x = Math.PI;
      fang.position.set(fx, 0.66, 0.78);
      body.add(fang);
    });

    for (let d = 0; d < 4; d++) {
      const ang = (d / 4) * Math.PI * 2 + 0.4;
      const drop = new THREE.Mesh(this.slimeDropGeo, this.slimeMat);
      drop.scale.set(1.1, 0.45, 1.1);
      drop.position.set(Math.cos(ang) * 0.95, 0.12, Math.sin(ang) * 0.95);
      body.add(drop);
    }

    group.add(body);
    return {
      group,
      body,
      basePhase: Math.random() * Math.PI * 2,
    };
  }

  public createGalaxyMeteor(): THREE.Group {
    const group = new THREE.Group();
    const rock = new THREE.Mesh(this.meteorGeos[0], this.meteorMat);
    rock.position.y = 1.12;
    rock.castShadow = true;

    const subRock = new THREE.Mesh(this.meteorGeos[1], this.meteorDarkMat);
    subRock.scale.setScalar(0.56);
    subRock.position.set(0.62, 1.38, 0.28);

    const orbPebbleA = new THREE.Mesh(this.meteorPebbleGeo, this.meteorDarkMat);
    orbPebbleA.position.set(-0.82, 0.68, 0.42);
    const orbPebbleB = new THREE.Mesh(this.meteorPebbleGeo, this.meteorMat);
    orbPebbleB.scale.setScalar(0.75);
    orbPebbleB.position.set(0.45, 0.54, -0.58);

    group.add(rock, subRock, orbPebbleA, orbPebbleB);
    return group;
  }

  public createFallenTrunk(): THREE.Group {
    const group = new THREE.Group();
    const log = new THREE.Mesh(this.trunkLogGeo, this.trunkMat);
    log.position.y = 0.48;
    log.castShadow = true;

    // Concentric wood-ring end caps on both cut ends
    const ringL = new THREE.Mesh(this.trunkEndRingGeo, this.trunkRingMat);
    ringL.position.set(-1.295, 0.48, 0);
    ringL.rotation.y = -Math.PI / 2;
    const ringR = new THREE.Mesh(this.trunkEndRingGeo, this.trunkRingMat);
    ringR.position.set(1.295, 0.48, 0);

    const stubA = new THREE.Mesh(this.trunkStubGeo, this.trunkMat);
    stubA.position.set(-0.62, 0.78, 0.16);
    stubA.rotation.z = 0.48;
    const stubB = new THREE.Mesh(this.trunkStubGeo, this.trunkMat);
    stubB.position.set(0.72, 0.76, -0.15);
    stubB.rotation.z = -0.52;

    const mossA = new THREE.Mesh(this.trunkMossGeo, this.mossMat);
    mossA.scale.set(1.25, 0.34, 0.92);
    mossA.position.set(0.12, 0.92, 0.12);
    const mossB = new THREE.Mesh(this.trunkMossGeo, this.mossMat);
    mossB.scale.set(0.85, 0.28, 0.75);
    mossB.position.set(-0.52, 0.88, -0.14);

    // Little pink forest shelf mushrooms along bark
    const shroomA = new THREE.Mesh(
      this.shelfMushroomGeo,
      this.shelfMushroomMat,
    );
    shroomA.position.set(0.42, 0.56, 0.46);
    const shroomB = new THREE.Mesh(
      this.shelfMushroomGeo,
      this.shelfMushroomMat,
    );
    shroomB.scale.setScalar(0.78);
    shroomB.position.set(-0.34, 0.42, 0.48);

    const trimGlow = new THREE.Mesh(
      this.potionCoreGeo,
      this.mats.amberGlowMat,
    );
    trimGlow.scale.set(0.05, 0.05, 0.05);
    trimGlow.visible = false;

    group.add(
      log,
      ringL,
      ringR,
      stubA,
      stubB,
      mossA,
      mossB,
      shroomA,
      shroomB,
      trimGlow,
    );
    return group;
  }

  public dispose() {
    this.disposables.forEach((d) => d.dispose());
  }
}
