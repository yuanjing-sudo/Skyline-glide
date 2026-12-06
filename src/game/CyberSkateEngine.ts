import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import type {SoundEffects} from './audio';
import {CyberParticleSystem} from './fx/particleSystem';
import {BoardUnderLightRig} from './fx/screenPulseRig';
import {CyberWeatherSystem} from './fx/weatherSystem';
import {
  BiomeEntityFactory,
  type BiomeCollectibleKind,
  type BiomeObstacleKind,
  type SlimeMonsterRig,
} from './models/biomeEntities';
import {BiomeSceneryRig} from './models/biomeSceneryRig';
import {BackgroundCityRig} from './models/backgroundCityRig';
import {
  createCityEnvironment,
  type CityEnvironmentRig,
} from './models/environmentModels';
import {createHoloLaneBeacons, type HoloLaneBeacons} from './models/holoProps';
import {LandmarkBuilder} from './models/landmarkBuilder';
import {ObstacleFactory, type DroneRig} from './models/obstacleModels';
import {
  createWorldMaterials,
  type WorldMaterials,
} from './models/sharedMaterials';
import {createSkaterRig, type SkaterRig} from './models/skaterModels';
import {SkyrailConduitRig} from './models/skyrailConduitRig';
import {SkyrailDronesAndSignsRig} from './models/skyrailDronesAndSigns';
import {
  createCyberSkyDome,
  extendTrackWetReflectivity,
  type CyberSkyDome,
} from './shaders/cyberShaders';
import {getChassisSpec, getLiverySpec} from './systems/boardsCatalog';
import {getRunModeSpec, type RunModeId} from './systems/dailyChallenges';
import {
  getDistrictById,
  getDistrictForDistance,
  type DistrictSpec,
} from './systems/districts';
import {TRICK_CATALOG, TrickController} from './systems/trickSystem';
import {
  createBiomeTextureBundle,
  type BiomeTextureBundle,
} from './textures/biomeTextures';
import {
  createCityTextureBundle,
  type CityTextureBundle,
} from './textures/cityTextures';
import {
  createEmblemTextureBundle,
  type EmblemTextureBundle,
} from './textures/emblemTextures';
import {
  createTrackTextureBundle,
  type TrackTextureBundle,
} from './textures/trackTextures';
import {
  getChallengeInfo,
  type BiomeTheme,
  type BoardUpgrades,
  type CalloutEvent,
  type DeckChassisId,
  type DeckLiveryId,
  type DistrictId,
  type GamePhase,
  type RunTelemetry,
} from './types';

const LANE_WIDTH = 3.0;
const LANES = [-LANE_WIDTH, 0, LANE_WIDTH];
const TRAM_ROOF_Y = 2.54;
const GRIND_RAIL_Y = 1.24;
const GRAVITY = -38;
const BASE_JUMP_VELOCITY = 14.8;
const SHARDS_PER_SPEED_TIER = 12;

type ObstacleKind =
  | 'tram'
  | 'moving_tram'
  | 'low_barrier'
  | 'overhead_gate'
  | 'ramp'
  | 'grind_rail'
  | 'boost_pad'
  | 'hover_drone'
  | BiomeObstacleKind;

interface ActiveObstacle {
  kind: ObstacleKind;
  lane: number;
  baseX: number;
  x: number;
  z: number;
  length: number;
  speedOffset: number;
  patrolPhase: number;
  patrolAmp: number;
  nearMissAwarded: boolean;
  boostTriggered: boolean;
  mesh: THREE.Group;
  droneRig?: DroneRig;
  slimeRig?: SlimeMonsterRig;
}

type CollectibleKind =
  | 'shard'
  | 'mult2'
  | 'mult3'
  | 'magnet'
  | 'shield'
  | BiomeCollectibleKind;

interface ActiveCollectible {
  kind: CollectibleKind;
  lane: number;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  magnetized: boolean;
  phaseOffset: number;
  mesh: THREE.Group;
}

// Reusable scratch vectors to eliminate GC in the per-frame loop
const _cameraTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _skaterPos = new THREE.Vector3();
const _tmpColor = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export interface RunEndSummary {
  score: number;
  distance: number;
  shardsCollected: number;
  peakSpeedKmh: number;
  peakMultiplier: number;
  peakSpeedTier: number;
  peakCombo: number;
  tricksLanded: number;
  nearMisses: number;
  grindMeters: number;
  districtName: string;
}

export interface EngineCallbacks {
  onPhaseChange: (phase: GamePhase) => void;
  onTelemetry: (telemetry: RunTelemetry) => void;
  onBankChange: (newBank: number) => void;
  onRunFinished: (summary: RunEndSummary) => void;
}

export class CyberSkateEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private audio: SoundEffects;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;

  private trackTextures: TrackTextureBundle;
  private cityTextures: CityTextureBundle;
  private emblemTextures: EmblemTextureBundle;
  private biomeTextures: BiomeTextureBundle;
  private deckMaterials: THREE.MeshStandardMaterial[] = [];
  private deckPulseUpdaters: Array<
    (time: number, accentHex: number, speedFactor: number) => void
  > = [];

  private materials: WorldMaterials;
  private skyDome: CyberSkyDome;
  private cityEnv: CityEnvironmentRig;
  private biomeScenery: BiomeSceneryRig;
  private bgCity: BackgroundCityRig;
  private landmarks: LandmarkBuilder;
  private conduits: SkyrailConduitRig;
  private dronesAndSigns: SkyrailDronesAndSignsRig;
  private holoBeacons: HoloLaneBeacons;
  private weather: CyberWeatherSystem;
  private obstacleFactory: ObstacleFactory;
  private biomeEntities: BiomeEntityFactory;
  private particles: CyberParticleSystem;
  private skater: SkaterRig;
  private boardUnderLight: BoardUnderLightRig;
  private trickController = new TrickController();

  private obstacles: ActiveObstacle[] = [];
  private collectibles: ActiveCollectible[] = [];

  private phase: GamePhase = 'menu';
  private runModeId: RunModeId = 'standard';
  private startingBiome: DistrictId = 'neon_transit';
  private startDistanceOffset = 0;
  private upgrades: BoardUpgrades;
  private equippedChassis: DeckChassisId;
  private equippedLivery: DeckLiveryId;

  // Physics & player state
  private currentLane = 1;
  private playerX = 0;
  private playerY = 0;
  private velocityY = 0;
  private isGrounded = true;
  private isGrinding = false;
  private duckTimer = 0;
  private boardTilt = 0;
  private boostTimer = 0;
  private invulnerableTimer = 0;
  private catapultTimer = 0;
  private sewerCatapultTriggered = false;
  private cameraShake = 0;

  // Powerups & Shield
  private shieldActive = true;
  private shieldRechargeTimer = 0;
  private magnetTimer = 0;

  // Run scoring & progression
  private score = 0;
  private highScore = 0;
  private distance = 0;
  private shardsCollected = 0;
  private totalShardBank = 0;
  private speedTier = 1;
  private peakSpeedTier = 1;
  private peakSpeedKmh = 0;
  private multiplier = 1;
  private peakMultiplier = 1;
  private multiplierTimeLeft = 0;
  private multiplierMaxTime = 10;
  private comboCount = 0;
  private peakCombo = 0;
  private comboResetTimer = 0;

  private grindMeters = 0;
  private tricksLanded = 0;
  private nearMisses = 0;
  private trickScoreTotal = 0;
  private shardScoreTotal = 0;
  private distanceScoreTotal = 0;
  private multiplierBonusTotal = 0;

  private currentDistrictId: DistrictId = 'neon_transit';
  private currentDistrictName = 'Cyber Skyscrapers';
  private currentDistrictIndex = 1;
  private districtProgress = 0;

  private calloutIdCounter = 0;
  private recentCallout: CalloutEvent | null = null;
  private calloutClearTimer = 0;
  private crashReason = '';

  // Spawner & loop pacing
  private spawnZ = -48;
  private timeSinceMultiplier = 0;
  private timeSincePowerup = 0;
  private elapsed = 0;
  private lastTimestamp = 0;
  private frameId = 0;
  private disposed = false;
  private lastTelemetryEmit = 0;
  private thrusterEmitTimer = 0;
  private grindEmitTimer = 0;

  // Touch swipe tracking
  private touchStartX = 0;
  private touchStartY = 0;
  private touchActive = false;

  private extraDisposables: Array<{dispose: () => void}> = [];

  constructor(
    container: HTMLElement,
    initialUpgrades: BoardUpgrades,
    initialChassis: DeckChassisId,
    initialLivery: DeckLiveryId,
    initialBank: number,
    initialHighScore: number,
    callbacks: EngineCallbacks,
    audio: SoundEffects,
  ) {
    this.container = container;
    this.upgrades = {...initialUpgrades};
    this.equippedChassis = initialChassis;
    this.equippedLivery = initialLivery;
    this.totalShardBank = initialBank;
    this.highScore = initialHighScore;
    this.callbacks = callbacks;
    this.audio = audio;

    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070a12);
    this.scene.fog = new THREE.FogExp2(0x070a12, 0.011);

    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.1, 240);
    this.camera.position.set(0, 4.4, 7.2);
    this.camera.lookAt(0, 1.4, -14);

    // Mandatory studio environment reflection map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.extraDisposables.push(envTex);
    pmrem.dispose();

    // Warm/cool 3-point lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x0b101d, 0.92);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffedd5, 1.9);
    this.keyLight.position.set(14, 24, 12);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 75;
    this.keyLight.shadow.camera.left = -16;
    this.keyLight.shadow.camera.right = 16;
    this.keyLight.shadow.camera.top = 24;
    this.keyLight.shadow.camera.bottom = -12;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x06b6d4, 1.2);
    this.rimLight.position.set(-12, 10, -24);
    this.scene.add(this.rimLight);

    this.trackTextures = createTrackTextureBundle(this.renderer);
    this.cityTextures = createCityTextureBundle(this.renderer);
    this.emblemTextures = createEmblemTextureBundle(this.renderer);
    this.biomeTextures = createBiomeTextureBundle(this.renderer);

    this.deckMaterials = this.trackTextures.deckAlbedoMaps.map((albedo) => {
      const mat = new THREE.MeshStandardMaterial({
        map: albedo,
        roughnessMap: this.trackTextures.deckRoughnessMap,
        normalMap: this.trackTextures.deckNormalMap,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughness: 0.42,
        metalness: 0.38,
      });
      this.deckPulseUpdaters.push(extendTrackWetReflectivity(mat));
      this.extraDisposables.push(mat);
      return mat;
    });

    this.materials = createWorldMaterials(
      this.trackTextures,
      this.cityTextures,
      this.emblemTextures,
      this.isSoftwareGl,
    );
    this.materials.applyLivery(this.equippedLivery);

    this.skyDome = createCyberSkyDome();
    this.scene.add(this.skyDome.mesh);

    this.biomeScenery = new BiomeSceneryRig(
      this.scene,
      this.renderer,
      this.deckMaterials[0],
      this.isSoftwareGl,
    );

    this.cityEnv = createCityEnvironment(
      this.scene,
      this.materials,
      this.biomeScenery.biomeDeckMaterials,
      this.isSoftwareGl,
    );
    this.bgCity = new BackgroundCityRig(this.scene, this.materials);
    this.landmarks = new LandmarkBuilder(
      this.scene,
      this.materials,
      this.isSoftwareGl,
    );
    this.conduits = new SkyrailConduitRig(this.scene, this.materials);
    this.dronesAndSigns = new SkyrailDronesAndSignsRig(
      this.scene,
      this.materials,
      this.isSoftwareGl,
    );
    this.holoBeacons = createHoloLaneBeacons(this.scene);
    this.weather = new CyberWeatherSystem(this.scene, this.isSoftwareGl);

    this.obstacleFactory = new ObstacleFactory(this.materials);
    this.biomeEntities = new BiomeEntityFactory(
      this.materials,
      this.biomeTextures,
    );
    this.particles = new CyberParticleSystem(this.scene);

    this.skater = createSkaterRig(
      this.materials,
      this.emblemTextures,
      this.equippedChassis,
    );
    this.scene.add(this.skater.root);
    this.boardUnderLight = new BoardUnderLightRig(
      this.scene,
      this.skater.boardGroup,
      this.isSoftwareGl,
    );

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    this.container.addEventListener('pointerdown', this.handlePointerDown);
    this.container.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      this.handleContextLost,
    );

    this.emitTelemetry(true);
    this.lastTimestamp = performance.now();
    this.startLoop();
  }

  public setConfiguration(
    upgrades: BoardUpgrades,
    chassisId: DeckChassisId,
    liveryId: DeckLiveryId,
  ) {
    this.upgrades = {...upgrades};
    if (chassisId !== this.equippedChassis) {
      this.equippedChassis = chassisId;
      this.skater.rebuildChassis(chassisId);
    }
    if (liveryId !== this.equippedLivery) {
      this.equippedLivery = liveryId;
      this.materials.applyLivery(liveryId);
    }
    this.emitTelemetry(true);
  }

  public syncShardBank(bank: number) {
    this.totalShardBank = bank;
    this.emitTelemetry(true);
  }

  public setRunMode(modeId: RunModeId) {
    this.runModeId = modeId;
  }

  public setStartingBiome(biomeId: DistrictId) {
    this.startingBiome = biomeId;
    const spec = getDistrictById(biomeId);
    this.startDistanceOffset = spec.startDistance;
    if (this.phase === 'menu') {
      this.currentDistrictId = spec.id;
      this.currentDistrictName = spec.name;
      this.currentDistrictIndex = spec.index;
      this.applyBiomeVisualState(spec, true);
      this.emitTelemetry(true);
    }
  }

  private getBiomeDistance(): number {
    return this.startDistanceOffset + this.distance;
  }

  private applyBiomeVisualState(district: DistrictSpec, forceImmediate = false) {
    const isCyber = district.biomeTheme === 'cyber';
    const showViaduct =
      district.biomeTheme === 'cyber' || district.biomeTheme === 'night_city';
    this.bgCity.setVisible(isCyber);
    this.landmarks.setVisible(false);
    this.conduits.setVisible(isCyber || district.biomeTheme === 'night_city');
    this.dronesAndSigns.setVisible(isCyber);
    this.skyDome.mesh.visible = district.biomeTheme !== 'sewer';
    this.biomeScenery.setBiome(district.biomeTheme);
    if (forceImmediate) {
      this.cityEnv.forceBiomeVisuals(district.index - 1, false, showViaduct);
    }
  }

  public startRun() {
    this.clearDynamicEntities();
    this.trickController.reset();

    const modeSpec = getRunModeSpec(this.runModeId);
    const startDistrict = getDistrictById(this.startingBiome);
    this.startDistanceOffset = startDistrict.startDistance;

    this.currentLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.velocityY = 0;
    this.isGrounded = true;
    this.isGrinding = false;
    this.duckTimer = 0;
    this.boardTilt = 0;
    this.boostTimer = 0;
    this.invulnerableTimer = 0;
    this.catapultTimer = 0;
    this.sewerCatapultTriggered = startDistrict.index >= 4;
    this.cameraShake = 0;

    this.shieldActive = true;
    this.shieldRechargeTimer = 0;
    this.magnetTimer = 0;

    this.score = 0;
    this.distance = 0;
    this.shardsCollected =
      modeSpec.startingTier > 1
        ? (modeSpec.startingTier - 1) * SHARDS_PER_SPEED_TIER
        : 0;
    this.speedTier = modeSpec.startingTier;
    this.peakSpeedTier = modeSpec.startingTier;
    this.peakSpeedKmh = 0;
    this.multiplier = 1;
    this.peakMultiplier = 1;
    this.multiplierTimeLeft = 0;
    this.comboCount = 0;
    this.peakCombo = 0;
    this.comboResetTimer = 0;

    this.grindMeters = 0;
    this.tricksLanded = 0;
    this.nearMisses = 0;
    this.trickScoreTotal = 0;
    this.shardScoreTotal = 0;
    this.distanceScoreTotal = 0;
    this.multiplierBonusTotal = 0;

    this.currentDistrictId = startDistrict.id;
    this.currentDistrictName = startDistrict.name;
    this.currentDistrictIndex = startDistrict.index;
    this.districtProgress = 0;
    this.applyBiomeVisualState(startDistrict, true);

    this.recentCallout = null;
    this.calloutClearTimer = 0;
    this.crashReason = '';
    this.spawnZ = -42;
    this.timeSinceMultiplier = 0;
    this.timeSincePowerup = 0;

    this.skater.root.position.set(0, 0, 0);
    this.skater.boardGroup.rotation.set(0, 0, 0);
    this.skater.riderGroup.scale.set(1, 1, 1);

    this.phase = 'playing';
    this.callbacks.onPhaseChange('playing');
    this.audio.setRunMusicState(true, this.speedTier, 1);

    for (let i = 0; i < 5; i++) {
      this.spawnNextPattern();
    }
    this.emitTelemetry(true);
  }

  public togglePause() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.audio.setRunMusicState(false, this.speedTier, this.multiplier);
      this.callbacks.onPhaseChange('paused');
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTimestamp = performance.now();
      this.audio.setRunMusicState(true, this.speedTier, this.multiplier);
      this.callbacks.onPhaseChange('playing');
    }
  }

  public returnToMenu() {
    this.clearDynamicEntities();
    this.trickController.reset();
    this.currentLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.velocityY = 0;
    this.isGrounded = true;
    this.isGrinding = false;
    this.duckTimer = 0;
    this.catapultTimer = 0;
    this.distance = 0;
    const previewDistrict = getDistrictById(this.startingBiome);
    this.currentDistrictId = previewDistrict.id;
    this.currentDistrictName = previewDistrict.name;
    this.currentDistrictIndex = previewDistrict.index;
    this.applyBiomeVisualState(previewDistrict, true);
    this.phase = 'menu';
    this.audio.setRunMusicState(false, 1, 1);
    this.callbacks.onPhaseChange('menu');
    this.emitTelemetry(true);
  }

  public steerLeft() {
    if (this.phase !== 'playing') return;
    if (this.currentLane > 0) {
      this.currentLane -= 1;
      this.boardTilt = 0.44;
      this.audio.playCarve();
    }
  }

  public steerRight() {
    if (this.phase !== 'playing') return;
    if (this.currentLane < 2) {
      this.currentLane += 1;
      this.boardTilt = -0.44;
      this.audio.playCarve();
    }
  }

  public jump() {
    if (this.phase !== 'playing') return;
    if (this.isGrounded) {
      const chassis = getChassisSpec(this.equippedChassis);
      this.velocityY = BASE_JUMP_VELOCITY + chassis.jumpBonus;
      this.isGrounded = false;
      this.isGrinding = false;
      this.duckTimer = 0;
      this.audio.playJump();
    } else {
      // Mid-air jump press triggers an aerial trick if not already spinning!
      this.performTrick('flip');
    }
  }

  public duck() {
    if (this.phase !== 'playing') return;
    if (!this.isGrounded) {
      this.velocityY = Math.min(this.velocityY, -30);
      this.duckTimer = 0.48;
      this.audio.playDuck();
    } else {
      this.duckTimer = 0.65;
      this.audio.playDuck();
    }
  }

  public performTrick(kind: keyof typeof TRICK_CATALOG) {
    if (this.phase !== 'playing' || this.isGrounded) return;
    const triggered = this.trickController.triggerTrick(
      kind,
      this.upgrades.gyroLevel,
    );
    if (triggered) {
      this.pushCallout(triggered.name, 0, 'cyan');
    }
  }

  private pushCallout(
    label: string,
    points: number,
    tone: CalloutEvent['tone'],
  ) {
    this.calloutIdCounter += 1;
    this.recentCallout = {
      id: this.calloutIdCounter,
      label,
      points,
      tone,
    };
    this.calloutClearTimer = 1.65;
  }

  private clearDynamicEntities() {
    for (const obs of this.obstacles) {
      this.scene.remove(obs.mesh);
    }
    this.obstacles = [];
    for (const col of this.collectibles) {
      this.scene.remove(col.mesh);
    }
    this.collectibles = [];
  }

  private getForwardSpeed(): number {
    const chassis = getChassisSpec(this.equippedChassis);
    const {district} = getDistrictForDistance(this.getBiomeDistance());
    const base =
      22 +
      (this.upgrades.thrusterLevel - 1) * 2.2 +
      chassis.baseSpeedBonus +
      district.speedBonus;
    const distanceRamp = Math.min(14, this.distance * 0.0045);
    const tierBoost = (this.speedTier - 1) * 3.8;
    const boostPadExtra = this.boostTimer > 0 ? 11.5 : 0;
    return base + distanceRamp + tierBoost + boostPadExtra;
  }

  private pickBiomeCollectible(theme: BiomeTheme, idx: number): CollectibleKind {
    if (theme === 'night_city') {
      const fruits: BiomeCollectibleKind[] = [
        'fruit_strawberry',
        'fruit_banana',
        'fruit_watermelon',
      ];
      return fruits[(idx + Math.floor(Math.random() * 3)) % fruits.length];
    }
    if (theme === 'sewer') {
      const potions: BiomeCollectibleKind[] = [
        'potion_crimson',
        'potion_cobalt',
        'potion_emerald',
        'potion_violet',
        'potion_gold',
      ];
      return potions[(idx + Math.floor(Math.random() * 5)) % potions.length];
    }
    if (theme === 'galaxy') {
      return 'galaxy_star';
    }
    if (theme === 'meadow') {
      return idx % 2 === 0 ? 'meadow_heart_purple' : 'meadow_heart_pink';
    }
    return 'shard';
  }

  private spawnShardLine(
    lane: number,
    startZ: number,
    count: number,
    spacing: number,
    yHeight = 0.85,
    arcJump = false,
    theme: BiomeTheme = 'cyber',
  ) {
    for (let i = 0; i < count; i++) {
      const z = startZ - i * spacing;
      let y = yHeight;
      if (arcJump) {
        const t = i / Math.max(1, count - 1);
        y = 0.85 + Math.sin(t * Math.PI) * 1.95;
      }
      const kind = this.pickBiomeCollectible(theme, i);
      const mesh =
        kind === 'shard'
          ? this.obstacleFactory.createMemoryShard()
          : this.biomeEntities.createCollectible(kind as BiomeCollectibleKind);
      mesh.position.set(LANES[lane], y, z);
      this.scene.add(mesh);
      this.collectibles.push({
        kind,
        lane,
        x: LANES[lane],
        y,
        z,
        collected: false,
        magnetized: false,
        phaseOffset: i * 0.55,
        mesh,
      });
    }
  }

  private spawnPowerPickup(
    kind: 'mult2' | 'mult3' | 'magnet' | 'shield',
    lane: number,
    z: number,
    y: number,
  ) {
    const mesh = this.obstacleFactory.createPowerMedallion(kind);
    mesh.position.set(LANES[lane], y, z);
    this.scene.add(mesh);
    this.collectibles.push({
      kind,
      lane,
      x: LANES[lane],
      y,
      z,
      collected: false,
      magnetized: false,
      phaseOffset: 0,
      mesh,
    });
  }

  private addObstacle(
    kind: ObstacleKind,
    lane: number,
    z: number,
    length: number,
    speedOffset = 0,
    yOffset = 0,
  ) {
    let mesh: THREE.Group;
    let droneRig: DroneRig | undefined;
    let slimeRig: SlimeMonsterRig | undefined;
    let patrolAmp = 0;

    switch (kind) {
      case 'tram':
      case 'moving_tram':
        mesh = this.obstacleFactory.createCyberTram(kind === 'moving_tram');
        break;
      case 'low_barrier':
        mesh = this.obstacleFactory.createLowBarrier();
        break;
      case 'overhead_gate':
        mesh = this.obstacleFactory.createOverheadGate();
        break;
      case 'ramp':
        mesh = this.obstacleFactory.createLaunchRamp();
        break;
      case 'grind_rail':
        mesh = this.obstacleFactory.createGrindRail();
        break;
      case 'boost_pad':
        mesh = this.obstacleFactory.createBoostPad();
        break;
      case 'hover_drone':
        droneRig = this.obstacleFactory.createHoverDrone();
        mesh = droneRig.group;
        patrolAmp = 0.35;
        break;
      case 'trash_can':
        mesh = this.biomeEntities.createTrashCan();
        break;
      case 'trash_dumpster':
        mesh = this.biomeEntities.createDumpster();
        break;
      case 'slime_monster':
        slimeRig = this.biomeEntities.createSlimeMonster(
          Math.floor(Math.random() * 4),
        );
        mesh = slimeRig.group;
        patrolAmp = 0.42;
        break;
      case 'galaxy_meteor':
        mesh = this.biomeEntities.createGalaxyMeteor();
        break;
      case 'fallen_trunk':
        mesh = this.biomeEntities.createFallenTrunk();
        break;
    }

    const baseX = LANES[lane];
    mesh.position.set(baseX, yOffset, z);
    this.scene.add(mesh);
    this.obstacles.push({
      kind,
      lane,
      baseX,
      x: baseX,
      z,
      length,
      speedOffset,
      patrolPhase: Math.random() * Math.PI * 2,
      patrolAmp,
      nearMissAwarded: false,
      boostTriggered: false,
      mesh,
      droneRig,
      slimeRig,
    });
  }

  private spawnNextPattern() {
    const lookAheadBiomeDist =
      this.getBiomeDistance() + Math.max(0, -this.spawnZ - 12);
    const {district} = getDistrictForDistance(lookAheadBiomeDist);
    const theme = district.biomeTheme;
    const modeSpec = getRunModeSpec(this.runModeId);
    const multCooldown = 9 / Math.max(0.5, modeSpec.multiplierFrequencyBonus);
    const extraShardBoost = modeSpec.shardDensityBonus > 1.15 ? 2 : 0;
    const zBase = this.spawnZ;

    // Leave a clean safety runway at the Sewer -> Galaxy auto-catapult boundary (1080m)
    if (lookAheadBiomeDist >= 1068 && lookAheadBiomeDist <= 1102) {
      this.spawnShardLine(1, zBase - 2, 5, 2.6, 2.2, false, 'galaxy');
      this.spawnZ -= 24;
      return;
    }

    if (theme === 'night_city') {
      const patternIdx = Math.floor(Math.random() * 4);
      const openLane = Math.floor(Math.random() * 3);
      const blocked = [0, 1, 2].filter((l) => l !== openLane);

      if (patternIdx === 0) {
        this.addObstacle('trash_can', blocked[0], zBase - 3, 1.3);
        this.addObstacle('trash_dumpster', blocked[1], zBase - 6, 1.6);
        this.spawnShardLine(openLane, zBase - 2, 5 + extraShardBoost, 2.4, 0.85, false, theme);
        this.spawnShardLine(blocked[0], zBase - 1, 3, 1.9, 0.85, true, theme);
      } else if (patternIdx === 1) {
        this.addObstacle('ramp', openLane, zBase - 2, 5.6);
        this.addObstacle('trash_dumpster', openLane, zBase - 10, 1.6);
        this.spawnShardLine(openLane, zBase - 6, 4 + extraShardBoost, 2.1, 2.4, false, theme);
        this.addObstacle('trash_can', blocked[0], zBase - 8, 1.3);
        this.addObstacle('overhead_gate', blocked[1], zBase - 12, 1.2);
      } else if (patternIdx === 2) {
        this.addObstacle('grind_rail', openLane, zBase - 8, 16.0);
        this.spawnShardLine(openLane, zBase - 1.5, 6, 2.4, GRIND_RAIL_Y + 0.82, false, theme);
        this.addObstacle('trash_can', blocked[0], zBase - 5, 1.3);
        this.addObstacle('trash_can', blocked[1], zBase - 11, 1.3);
      } else {
        this.addObstacle('overhead_gate', openLane, zBase - 5, 1.2);
        this.spawnShardLine(openLane, zBase - 2, 4, 2.4, 0.58, false, theme);
        this.addObstacle('trash_dumpster', blocked[0], zBase - 7, 1.6);
        this.addObstacle('trash_can', blocked[1], zBase - 13, 1.3);
      }

      if (this.timeSinceMultiplier > multCooldown) {
        this.spawnPowerPickup(
          Math.random() > 0.45 ? 'mult3' : 'mult2',
          openLane,
          zBase - 18,
          1.05,
        );
        this.timeSinceMultiplier = 0;
      } else if (this.timeSincePowerup > 15) {
        this.spawnPowerPickup(
          Math.random() > 0.5 ? 'magnet' : 'shield',
          blocked[1],
          zBase - 17,
          0.95,
        );
        this.timeSincePowerup = 0;
      }
      this.spawnZ -= 27;
      return;
    }

    if (theme === 'sewer') {
      const patternIdx = Math.floor(Math.random() * 4);
      const openLane = Math.floor(Math.random() * 3);
      const blocked = [0, 1, 2].filter((l) => l !== openLane);

      if (patternIdx === 0) {
        this.addObstacle('slime_monster', blocked[0], zBase - 4, 1.5);
        this.addObstacle('slime_monster', blocked[1], zBase - 10, 1.5);
        this.spawnShardLine(openLane, zBase - 2, 5 + extraShardBoost, 2.4, 0.85, false, theme);
      } else if (patternIdx === 1) {
        this.addObstacle('grind_rail', openLane, zBase - 8, 16.0);
        this.spawnShardLine(openLane, zBase - 1.5, 6, 2.4, GRIND_RAIL_Y + 0.82, false, theme);
        this.addObstacle('slime_monster', blocked[0], zBase - 6, 1.5);
        this.addObstacle('slime_monster', blocked[1], zBase - 12, 1.5);
      } else if (patternIdx === 2) {
        this.addObstacle('slime_monster', openLane, zBase - 4, 1.5);
        this.spawnShardLine(openLane, zBase - 1.5, 4, 1.8, 0.85, true, theme);
        this.addObstacle('overhead_gate', blocked[0], zBase - 9, 1.2);
        this.addObstacle('slime_monster', blocked[1], zBase - 13, 1.5);
      } else {
        this.addObstacle('boost_pad', openLane, zBase - 2, 4.4);
        this.spawnShardLine(openLane, zBase - 6, 5, 2.3, 0.85, false, theme);
        this.addObstacle('slime_monster', blocked[0], zBase - 5, 1.5);
        this.addObstacle('overhead_gate', blocked[1], zBase - 10, 1.2);
      }

      if (this.timeSinceMultiplier > multCooldown) {
        this.spawnPowerPickup(
          Math.random() > 0.45 ? 'mult3' : 'mult2',
          openLane,
          zBase - 18,
          1.05,
        );
        this.timeSinceMultiplier = 0;
      } else if (this.timeSincePowerup > 15) {
        this.spawnPowerPickup(
          Math.random() > 0.5 ? 'shield' : 'magnet',
          blocked[0],
          zBase - 17,
          0.95,
        );
        this.timeSincePowerup = 0;
      }
      this.spawnZ -= 27;
      return;
    }

    if (theme === 'galaxy') {
      const patternIdx = Math.floor(Math.random() * 4);
      const starLane = Math.floor(Math.random() * 3);
      const otherLanes = [0, 1, 2].filter((l) => l !== starLane);

      if (patternIdx === 0) {
        // Star-to-star elevated light rail + dull dark meteors to dodge
        this.addObstacle('grind_rail', starLane, zBase - 8, 16.0);
        this.spawnShardLine(starLane, zBase - 1.5, 6 + extraShardBoost, 2.4, GRIND_RAIL_Y + 0.85, false, theme);
        this.addObstacle('galaxy_meteor', otherLanes[0], zBase - 5, 1.6, 0, 0.1);
        this.addObstacle('galaxy_meteor', otherLanes[1], zBase - 12, 1.6, 0, 0.5);
      } else if (patternIdx === 1) {
        this.addObstacle('ramp', starLane, zBase - 2, 5.6);
        this.spawnShardLine(starLane, zBase - 6, 5, 2.0, 2.75, false, theme);
        this.addObstacle('galaxy_meteor', otherLanes[0], zBase - 6, 1.6, 0, 0.15);
        this.addObstacle('galaxy_meteor', otherLanes[1], zBase - 9, 1.6, 0, 0.15);
      } else if (patternIdx === 2) {
        this.addObstacle('boost_pad', starLane, zBase - 2, 4.4);
        this.spawnShardLine(starLane, zBase - 6, 6, 2.3, 0.9, false, theme);
        this.addObstacle('galaxy_meteor', otherLanes[0], zBase - 8, 1.6, 0, 0.05);
        this.addObstacle('galaxy_meteor', otherLanes[1], zBase - 14, 1.6, 0, 0.95);
      } else {
        this.addObstacle('galaxy_meteor', otherLanes[0], zBase - 4, 1.6, 0, 0.05);
        this.addObstacle('galaxy_meteor', starLane, zBase - 11, 1.6, 0, 0.05);
        this.spawnShardLine(otherLanes[1], zBase - 2, 6, 2.3, 0.9, false, theme);
        this.spawnShardLine(starLane, zBase - 8, 4, 1.8, 0.95, true, theme);
      }

      if (this.timeSinceMultiplier > multCooldown) {
        this.spawnPowerPickup(
          Math.random() > 0.4 ? 'mult3' : 'mult2',
          starLane,
          zBase - 17.5,
          1.15,
        );
        this.timeSinceMultiplier = 0;
      } else if (this.timeSincePowerup > 15) {
        this.spawnPowerPickup(
          Math.random() > 0.5 ? 'magnet' : 'shield',
          otherLanes[0],
          zBase - 18,
          1.0,
        );
        this.timeSincePowerup = 0;
      }
      this.spawnZ -= 27;
      return;
    }

    if (theme === 'meadow') {
      const patternIdx = Math.floor(Math.random() * 4);
      const openLane = Math.floor(Math.random() * 3);
      const blocked = [0, 1, 2].filter((l) => l !== openLane);

      if (patternIdx === 0) {
        this.addObstacle('fallen_trunk', blocked[0], zBase - 4, 1.2);
        this.addObstacle('fallen_trunk', blocked[1], zBase - 9, 1.2);
        this.spawnShardLine(openLane, zBase - 2, 5 + extraShardBoost, 2.4, 0.85, false, theme);
        this.spawnShardLine(blocked[0], zBase - 1.5, 4, 1.8, 0.85, true, theme);
      } else if (patternIdx === 1) {
        this.addObstacle('grind_rail', openLane, zBase - 8, 16.0);
        this.spawnShardLine(openLane, zBase - 1.5, 6, 2.4, GRIND_RAIL_Y + 0.82, false, theme);
        this.addObstacle('fallen_trunk', blocked[0], zBase - 6, 1.2);
        this.addObstacle('fallen_trunk', blocked[1], zBase - 13, 1.2);
      } else if (patternIdx === 2) {
        this.addObstacle('ramp', openLane, zBase - 2, 5.6);
        this.addObstacle('fallen_trunk', openLane, zBase - 9.5, 1.2);
        this.spawnShardLine(openLane, zBase - 5, 4, 2.0, 2.5, false, theme);
        this.addObstacle('fallen_trunk', blocked[0], zBase - 6, 1.2);
        this.spawnShardLine(blocked[1], zBase - 4, 4, 2.5, 0.85, false, theme);
      } else {
        this.addObstacle('fallen_trunk', blocked[0], zBase - 4, 1.2);
        this.addObstacle('fallen_trunk', openLane, zBase - 11, 1.2);
        this.spawnShardLine(blocked[1], zBase - 2, 6, 2.3, 0.85, false, theme);
        this.spawnShardLine(openLane, zBase - 8.5, 4, 1.8, 0.85, true, theme);
      }

      if (this.timeSinceMultiplier > multCooldown) {
        this.spawnPowerPickup(
          Math.random() > 0.45 ? 'mult3' : 'mult2',
          openLane,
          zBase - 18,
          1.05,
        );
        this.timeSinceMultiplier = 0;
      } else if (this.timeSincePowerup > 15) {
        this.spawnPowerPickup(
          Math.random() > 0.5 ? 'magnet' : 'shield',
          blocked[1],
          zBase - 17,
          0.95,
        );
        this.timeSincePowerup = 0;
      }
      this.spawnZ -= 27;
      return;
    }

    let patternIdx = Math.floor(Math.random() * 7);
    if (
      modeSpec.railFrequencyBonus > 1.3 &&
      Math.random() < 0.42
    ) {
      patternIdx = Math.random() > 0.45 ? 3 : 0;
    }

    if (patternIdx === 0) {
      // Ramp + Parked Tram Roof with Memory Shards & Multiplier
      const rampLane = Math.floor(Math.random() * 3);
      const otherLanes = [0, 1, 2].filter((l) => l !== rampLane);

      this.addObstacle('ramp', rampLane, zBase, 5.6);
      this.addObstacle('tram', rampLane, zBase - 9.2, 11.4);
      this.spawnShardLine(
        rampLane,
        zBase - 4.5,
        5 + extraShardBoost,
        2.0,
        TRAM_ROOF_Y + 0.85,
      );

      if (this.timeSinceMultiplier > multCooldown) {
        const factor = Math.random() > 0.42 ? 'mult3' : 'mult2';
        this.spawnPowerPickup(factor, rampLane, zBase - 14.5, TRAM_ROOF_Y + 1.05);
        this.timeSinceMultiplier = 0;
      }

      this.addObstacle('low_barrier', otherLanes[0], zBase - 6, 1.0);
      this.spawnShardLine(otherLanes[1], zBase - 2, 4 + extraShardBoost, 2.5, 0.85);
      this.spawnZ -= 32;
    } else if (patternIdx === 1) {
      // Slalom: Two trams (one moving) + clear escape lane with Boost Pad
      const openLane = Math.floor(Math.random() * 3);
      const blocked = [0, 1, 2].filter((l) => l !== openLane);

      this.addObstacle('tram', blocked[0], zBase - 6, 11.4);
      const isMoving = Math.random() < district.movingTramChance;
      this.addObstacle(
        isMoving ? 'moving_tram' : 'tram',
        blocked[1],
        zBase - 11,
        11.4,
        isMoving ? 11.5 : 0,
      );
      this.addObstacle('boost_pad', openLane, zBase - 3, 4.4);
      this.spawnShardLine(openLane, zBase - 7, 5 + extraShardBoost, 2.3, 0.85);

      if (this.timeSinceMultiplier > multCooldown) {
        this.spawnPowerPickup(
          Math.random() > 0.5 ? 'mult3' : 'mult2',
          openLane,
          zBase - 19,
          0.95,
        );
        this.timeSinceMultiplier = 0;
      }
      this.spawnZ -= 31;
    } else if (patternIdx === 2) {
      // Jump Barrier -> Overhead Drone Gate rhythm
      const laneA = Math.floor(Math.random() * 3);
      const laneB = (laneA + 1) % 3;
      this.addObstacle('low_barrier', laneA, zBase - 2, 1.0);
      this.spawnShardLine(laneA, zBase + 1, 4, 1.8, 0.85, true);

      this.addObstacle('overhead_gate', laneA, zBase - 14, 1.2);
      this.spawnShardLine(laneA, zBase - 11, 3, 2.5, 0.58);

      this.addObstacle('low_barrier', laneB, zBase - 8, 1.0);
      this.spawnZ -= 28;
    } else if (patternIdx === 3) {
      // Elevated Grind Skyrail + high-altitude shard line!
      const railLane = Math.floor(Math.random() * 3);
      const otherLanes = [0, 1, 2].filter((l) => l !== railLane);

      this.addObstacle('grind_rail', railLane, zBase - 8, 16.0);
      this.spawnShardLine(railLane, zBase - 1.5, 6, 2.4, GRIND_RAIL_Y + 0.82);

      if (this.timeSincePowerup > 14) {
        this.spawnPowerPickup(
          Math.random() > 0.5 ? 'magnet' : 'shield',
          railLane,
          zBase - 15.8,
          GRIND_RAIL_Y + 0.95,
        );
        this.timeSincePowerup = 0;
      }

      this.addObstacle('overhead_gate', otherLanes[0], zBase - 7, 1.2);
      this.addObstacle('low_barrier', otherLanes[1], zBase - 10, 1.0);
      this.spawnZ -= 29;
    } else if (patternIdx === 4) {
      // Hover-Police Drone Gauntlet
      const openLane = Math.floor(Math.random() * 3);
      const blocked = [0, 1, 2].filter((l) => l !== openLane);

      if (Math.random() < district.droneChance + 0.3) {
        this.addObstacle('hover_drone', blocked[0], zBase - 4, 1.2);
      } else {
        this.addObstacle('low_barrier', blocked[0], zBase - 4, 1.0);
      }
      this.addObstacle('hover_drone', blocked[1], zBase - 10, 1.2);
      this.spawnShardLine(openLane, zBase - 2, 5, 2.5, 0.85);

      if (this.timeSinceMultiplier > multCooldown) {
        this.spawnPowerPickup(
          Math.random() > 0.45 ? 'mult3' : 'mult2',
          blocked[0],
          zBase - 4,
          2.35,
        );
        this.timeSinceMultiplier = 0;
      }
      this.spawnZ -= 26;
    } else if (patternIdx === 5) {
      // Triple-lane mix: Drone gate + Low barrier + Tram
      const lanesShuffled = [0, 1, 2].sort(() => Math.random() - 0.5);
      this.addObstacle('overhead_gate', lanesShuffled[0], zBase - 4, 1.2);
      this.spawnShardLine(lanesShuffled[0], zBase - 1, 4, 2.5, 0.58);

      this.addObstacle('low_barrier', lanesShuffled[1], zBase - 5, 1.0);
      if (this.timeSinceMultiplier > multCooldown) {
        this.spawnPowerPickup(
          Math.random() > 0.45 ? 'mult3' : 'mult2',
          lanesShuffled[1],
          zBase - 5,
          2.45,
        );
        this.timeSinceMultiplier = 0;
      }

      this.addObstacle('tram', lanesShuffled[2], zBase - 8, 11.4);
      this.spawnZ -= 27;
    } else {
      // Sweeping cyber shard curve + Boost Pad
      const startLane = Math.floor(Math.random() * 3);
      this.addObstacle('boost_pad', startLane, zBase - 2, 4.4);
      for (let i = 0; i < 6; i++) {
        const lane = Math.min(
          2,
          Math.max(0, startLane + (i > 2 ? (startLane === 0 ? 1 : -1) : 0)),
        );
        this.spawnShardLine(lane, zBase - 5 - i * 2.6, 1, 1, 0.85);
      }
      this.addObstacle('overhead_gate', (startLane + 1) % 3, zBase - 10, 1.2);
      if (this.timeSincePowerup > 15) {
        this.spawnPowerPickup(
          Math.random() > 0.5 ? 'shield' : 'magnet',
          (startLane + 2) % 3,
          zBase - 12,
          0.95,
        );
        this.timeSincePowerup = 0;
      }
      this.spawnZ -= 25;
    }
  }

  private getSurfaceAtPlayer(): {floorY: number; grinding: boolean} {
    let bestY = 0;
    let grinding = false;

    for (const obs of this.obstacles) {
      if (Math.abs(this.playerX - obs.x) > 1.1) continue;
      const halfLen = obs.length * 0.5;
      if (0 < obs.z - halfLen - 0.3 || 0 > obs.z + halfLen + 0.3) continue;

      if (obs.kind === 'tram' || obs.kind === 'moving_tram') {
        if (this.playerY >= TRAM_ROOF_Y - 0.45 && TRAM_ROOF_Y > bestY) {
          bestY = TRAM_ROOF_Y;
          grinding = true;
        }
      } else if (obs.kind === 'grind_rail') {
        if (this.playerY >= GRIND_RAIL_Y - 0.35 && GRIND_RAIL_Y > bestY) {
          bestY = GRIND_RAIL_Y;
          grinding = true;
        }
      } else if (obs.kind === 'ramp') {
        const frontZ = obs.z + halfLen;
        const t = THREE.MathUtils.clamp(frontZ / obs.length, 0, 1);
        const rampY = t * TRAM_ROOF_Y;
        if (rampY > bestY) {
          bestY = rampY;
          grinding = false;
        }
      }
    }

    return {floorY: bestY, grinding};
  }

  private checkCollisions(): {hitObs: ActiveObstacle; reason: string} | null {
    if (this.invulnerableTimer > 0) return null;

    const isDucking = this.duckTimer > 0;
    const playerHeadY = this.playerY + (isDucking ? 0.88 : 1.72);
    const playerHalfWidth = 0.42;

    for (const obs of this.obstacles) {
      if (obs.kind === 'ramp' || obs.kind === 'boost_pad') continue;

      const dx = Math.abs(this.playerX - obs.x);
      const halfLen = obs.length * 0.5;
      const zMin = obs.z - halfLen;
      const zMax = obs.z + halfLen;

      // Near-miss detection when passing close beside a solid obstacle
      if (
        !obs.nearMissAwarded &&
        zMax > -0.8 &&
        zMin < 0.8 &&
        dx >= playerHalfWidth + 0.72 &&
        dx < playerHalfWidth + 1.55
      ) {
        obs.nearMissAwarded = true;
        this.nearMisses += 1;
        const pts = 120 * this.multiplier;
        this.addScore(pts, 'trick');
        this.pushCallout('Near Miss', pts, 'amber');
        this.audio.playNearMiss();
        this.cameraShake = 0.14;
      }

      const hitWidth =
        obs.kind === 'trash_dumpster' || obs.kind === 'fallen_trunk'
          ? playerHalfWidth + 0.92
          : playerHalfWidth + 0.72;
      if (dx > hitWidth) continue;
      if (0.52 < zMin || -0.52 > zMax) continue;

      if (obs.kind === 'low_barrier') {
        if (this.playerY < 0.86) {
          return {
            hitObs: obs,
            reason: 'Clipped a street laser barrier — jump with W / Up / Space',
          };
        }
      } else if (obs.kind === 'trash_can') {
        if (this.playerY < 1.05) {
          return {
            hitObs: obs,
            reason: 'Crashed into night-market trash bins — carve or ollie over',
          };
        }
      } else if (obs.kind === 'trash_dumpster') {
        if (this.playerY < 1.15) {
          return {
            hitObs: obs,
            reason: 'Slammed into a street dumpster — switch lanes or jump',
          };
        }
      } else if (obs.kind === 'slime_monster') {
        if (this.playerY < 1.35) {
          return {
            hitObs: obs,
            reason: 'Engulfed by a gradient slime monster — dodge or jump high',
          };
        }
      } else if (obs.kind === 'galaxy_meteor') {
        const obsCenterY = obs.mesh.position.y + 1.05;
        if (Math.abs(this.playerY + 0.85 - obsCenterY) < 1.15) {
          return {
            hitObs: obs,
            reason: 'Struck a dark space meteor — weave between clear lanes',
          };
        }
      } else if (obs.kind === 'fallen_trunk') {
        if (this.playerY < 0.92) {
          return {
            hitObs: obs,
            reason: 'Tripped on a fallen meadow tree trunk — ollie over cleanly',
          };
        }
      } else if (obs.kind === 'overhead_gate') {
        if (playerHeadY > 1.38 && this.playerY < 2.45) {
          return {
            hitObs: obs,
            reason: 'Hit an overhead gate — duck with S / Down',
          };
        }
      } else if (obs.kind === 'hover_drone') {
        if (this.playerY < 1.5 && playerHeadY > 0.75) {
          return {
            hitObs: obs,
            reason: 'Intercepted by a patrolling security drone',
          };
        }
      } else if (obs.kind === 'grind_rail') {
        if (this.playerY < GRIND_RAIL_Y - 0.35 && playerHeadY > 1.08) {
          return {
            hitObs: obs,
            reason: 'Hit a skyrail stanchion — ollie onto the rail to grind',
          };
        }
      } else if (obs.kind === 'tram' || obs.kind === 'moving_tram') {
        if (this.playerY < TRAM_ROOF_Y - 0.38) {
          return {
            hitObs: obs,
            reason:
              obs.kind === 'moving_tram'
                ? 'Collided with an oncoming maglev express train'
                : 'Slammed into a parked cyber tram — carve or take the ramp',
          };
        }
      }
    }
    return null;
  }

  private addScore(points: number, source: 'distance' | 'shard' | 'trick') {
    const scaled = points * getRunModeSpec(this.runModeId).scoreScale;
    this.score += scaled;
    const basePortion = scaled / Math.max(1, this.multiplier);
    const multBonus = scaled - basePortion;
    this.multiplierBonusTotal += multBonus;

    if (source === 'distance') this.distanceScoreTotal += basePortion;
    else if (source === 'shard') this.shardScoreTotal += basePortion;
    else this.trickScoreTotal += basePortion;

    if (this.score > this.highScore) {
      this.highScore = Math.floor(this.score);
    }
  }

  private stepSimulation(dt: number) {
    this.elapsed += dt;

    // Update sky dome & deck shader uniforms continuously
    const biomeDist = this.getBiomeDistance();
    const {district, progress} = getDistrictForDistance(biomeDist);
    const showViaduct =
      district.biomeTheme === 'cyber' || district.biomeTheme === 'night_city';

    this.skyDome.update(
      this.elapsed,
      district.skyTopHex,
      district.skyHorizonHex,
      district.accentHex,
    );
    for (const updatePulse of this.deckPulseUpdaters) {
      updatePulse(this.elapsed, district.accentHex, this.speedTier);
    }

    // Smoothly morph district fog & accent lights
    if (this.scene.fog instanceof THREE.FogExp2) {
      _tmpColor.setHex(district.fogHex);
      this.scene.fog.color.lerp(_tmpColor, 1 - Math.exp(-2 * dt));
      this.scene.fog.density = THREE.MathUtils.lerp(
        this.scene.fog.density,
        district.fogDensity,
        1 - Math.exp(-2 * dt),
      );
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.copy(this.scene.fog.color);
      }
    }
    _tmpColor.setHex(district.hemiSkyHex);
    this.hemiLight.color.lerp(_tmpColor, 1 - Math.exp(-2 * dt));
    _tmpColor.setHex(district.rimLightHex);
    this.rimLight.color.lerp(_tmpColor, 1 - Math.exp(-2 * dt));

    // Animate plasma thruster shader
    this.skater.plasmaMaterial.uniforms.uTime.value = this.elapsed;
    this.skater.plasmaMaterial.uniforms.uIntensity.value =
      0.75 + (this.speedTier - 1) * 0.25 + (this.boostTimer > 0 ? 0.5 : 0);

    if (this.phase === 'menu') {
      const idleSpeed = 16;
      this.applyBiomeVisualState(district, false);
      this.cityEnv.update(
        dt,
        this.elapsed,
        idleSpeed,
        district.index,
        0.7,
        false,
        showViaduct,
      );
      this.biomeScenery.update(
        dt,
        this.elapsed,
        idleSpeed,
        district.biomeTheme,
        0.7,
      );
      this.bgCity.update(dt, this.elapsed, district.accentHex);
      this.landmarks.update(
        dt,
        this.elapsed,
        idleSpeed,
        district.index,
        district.accentHex,
      );
      this.conduits.update(
        dt,
        this.elapsed,
        idleSpeed,
        1,
        1,
        district.accentHex,
      );
      this.dronesAndSigns.update(
        dt,
        this.elapsed,
        idleSpeed,
        0,
        district.index,
        district.accentHex,
      );
      this.holoBeacons.update(this.elapsed, 1, 1, 1);
      this.weather.update(
        dt,
        this.elapsed,
        idleSpeed,
        1,
        district.accentHex,
        district.index,
      );
      this.particles.update(dt, idleSpeed);

      const hoverY = Math.sin(this.elapsed * 3.2) * 0.06;
      const idleX = Math.sin(this.elapsed * 0.7) * 1.4;
      this.skater.root.position.set(idleX, hoverY, 0);
      this.skater.boardGroup.rotation.set(
        0,
        0,
        -Math.cos(this.elapsed * 0.7) * 0.14,
      );
      this.boardUnderLight.update(
        dt,
        this.elapsed,
        idleX,
        hoverY,
        1,
        1,
        false,
        getLiverySpec(this.equippedLivery).glowHex,
      );
      this.skater.riderGroup.scale.set(1, 1, 1);
      this.skater.shieldMesh.visible = false;
      this.skater.magnetRingMesh.visible = false;

      // Animate waving scarf in menu attract mode
      this.animateScarf(16);

      _cameraTarget.set(Math.sin(this.elapsed * 0.45) * 1.6, 4.1, 6.8);
      this.camera.position.lerp(_cameraTarget, 1 - Math.exp(-3 * dt));
      _lookTarget.set(0, 1.5, -18);
      this.camera.lookAt(_lookTarget);
      return;
    }

    if (this.phase !== 'playing') return;

    const speed = this.getForwardSpeed();
    const stepZ = speed * dt;
    this.distance += stepZ;
    this.timeSinceMultiplier += dt;
    this.timeSincePowerup += dt;

    // Detect District / Biome Transition
    if (district.id !== this.currentDistrictId) {
      const prevDistrictId = this.currentDistrictId;
      this.currentDistrictId = district.id;
      this.currentDistrictName = district.name;
      this.currentDistrictIndex = district.index;
      this.applyBiomeVisualState(district, false);
      this.cityEnv.spawnDistrictGate(district.index, -95);

      // Trigger Auto-Catapult Skyward Launch when exiting Slimy Sewer into Galaxy Run!
      if (
        prevDistrictId === 'slimy_sewer' &&
        district.id === 'galaxy_run' &&
        !this.sewerCatapultTriggered
      ) {
        this.sewerCatapultTriggered = true;
        this.biomeScenery.spawnCatapultAt(-4);
        this.catapultTimer = 2.65;
        this.velocityY = 29.5;
        this.isGrounded = false;
        this.isGrinding = false;
        this.invulnerableTimer = Math.max(this.invulnerableTimer, 3.4);
        this.boostTimer = Math.max(this.boostTimer, 2.8);
        this.cameraShake = 0.35;
        this.audio.playCatapultLaunch();
        this.particles.emitShockwave(this.playerX, 0.5, 0, 0xfacc15);
        this.pushCallout(
          'AUTO-CATAPULT LAUNCH -> GALAXY RUN!',
          1000 * this.multiplier,
          'amber',
        );
        this.addScore(1000 * this.multiplier, 'trick');
      } else {
        this.pushCallout(
          `Biome 0${district.index}: ${district.name}`,
          500 * this.multiplier,
          'cyan',
        );
        this.addScore(500 * this.multiplier, 'distance');
        this.audio.playSpeedTierUp(district.index);
      }
    }
    this.districtProgress = progress;

    if (this.catapultTimer > 0) {
      this.catapultTimer = Math.max(0, this.catapultTimer - dt);
    }

    // Callout clear timer
    if (this.calloutClearTimer > 0) {
      this.calloutClearTimer -= dt;
      if (this.calloutClearTimer <= 0) {
        this.recentCallout = null;
      }
    }

    // Powerup & Invulnerability Timers
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
    }
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);

    // Shock Shield Recharge
    const shieldCooldown = Math.max(12, 34 - (this.upgrades.shieldLevel - 1) * 5);
    if (!this.shieldActive) {
      this.shieldRechargeTimer += dt;
      if (this.shieldRechargeTimer >= shieldCooldown) {
        this.shieldActive = true;
        this.shieldRechargeTimer = 0;
        this.pushCallout('Shock Shield Ready', 0, 'emerald');
        this.audio.playPowerup('shield');
      }
    }

    // Multiplier countdown
    if (this.multiplier > 1) {
      this.multiplierTimeLeft -= dt;
      if (this.multiplierTimeLeft <= 0) {
        this.multiplierTimeLeft = 0;
        this.multiplier = 1;
        this.audio.setRunMusicState(true, this.speedTier, this.multiplier);
      }
    }

    // Combo decay
    if (this.comboCount > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) {
        this.comboCount = 0;
      }
    }

    // Distance Score Accumulation
    const basePointsPerMeter =
      (1 + (this.speedTier - 1) * 0.35) * district.scoreBonusFactor;
    this.addScore(stepZ * basePointsPerMeter * this.multiplier, 'distance');

    // Update Cyber-City Environment, Multi-Biome Scenery & Weather
    this.cityEnv.update(
      dt,
      this.elapsed,
      speed,
      district.index,
      district.trafficDensity,
      false,
      showViaduct,
    );
    this.biomeScenery.update(
      dt,
      this.elapsed,
      speed,
      district.biomeTheme,
      district.trafficDensity,
    );
    this.bgCity.update(dt, this.elapsed, district.accentHex);
    this.landmarks.update(
      dt,
      this.elapsed,
      speed,
      district.index,
      district.accentHex,
    );
    this.conduits.update(
      dt,
      this.elapsed,
      speed,
      this.speedTier,
      this.multiplier,
      district.accentHex,
    );
    this.dronesAndSigns.update(
      dt,
      this.elapsed,
      speed,
      this.distance,
      district.index,
      district.accentHex,
    );
    this.holoBeacons.update(
      this.elapsed,
      this.currentLane,
      this.speedTier,
      this.multiplier,
    );
    this.weather.update(
      dt,
      this.elapsed,
      speed,
      this.speedTier,
      district.accentHex,
      district.index,
    );

    // Spawn ahead continuously
    this.spawnZ += stepZ;
    while (this.spawnZ > -150) {
      this.spawnNextPattern();
    }

    // Update Obstacles, Slime Monsters, Meteors, Drones & Boost Pads
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.z += (speed + obs.speedOffset) * dt;

      if (obs.kind === 'hover_drone' && obs.droneRig) {
        obs.patrolPhase += dt * 2.8;
        obs.x = obs.baseX + Math.sin(obs.patrolPhase) * obs.patrolAmp;
        obs.mesh.position.y = Math.sin(obs.patrolPhase * 1.4) * 0.14;
        obs.droneRig.leftRotor.rotation.y += dt * 28;
        obs.droneRig.rightRotor.rotation.y -= dt * 28;
      } else if (obs.kind === 'slime_monster' && obs.slimeRig) {
        obs.patrolPhase += dt * 4.2;
        obs.x = obs.baseX + Math.sin(obs.patrolPhase * 0.65) * obs.patrolAmp;
        const squish = 1 + Math.sin(obs.patrolPhase) * 0.14;
        obs.slimeRig.body.scale.set(
          1 / Math.sqrt(squish),
          squish,
          1 / Math.sqrt(squish),
        );
      } else if (obs.kind === 'galaxy_meteor') {
        obs.mesh.rotation.x += dt * 1.6;
        obs.mesh.rotation.y += dt * 2.1;
      }

      if (obs.kind === 'boost_pad' && !obs.boostTriggered) {
        if (
          Math.abs(this.playerX - obs.x) < 1.15 &&
          Math.abs(obs.z) < 1.9 &&
          this.playerY < 0.5
        ) {
          obs.boostTriggered = true;
          this.boostTimer = 2.4;
          const boostPts = 150 * this.multiplier;
          this.addScore(boostPts, 'trick');
          this.pushCallout('Turbo Boost Pad', boostPts, 'cyan');
          this.audio.playPowerup('boost');
          this.particles.emitShockwave(this.playerX, 0.3, 0, 0x06b6d4);
        }
      }

      obs.mesh.position.x = obs.x;
      obs.mesh.position.z = obs.z;

      if (obs.z > 24) {
        this.scene.remove(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    // Lateral Carving
    const chassis = getChassisSpec(this.equippedChassis);
    const targetX = LANES[this.currentLane];
    const carveLambda =
      13 + (this.upgrades.carveLevel - 1) * 2.5 + chassis.carveBonus;
    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, targetX, carveLambda, dt);
    const lateralVel = (this.playerX - prevX) / Math.max(0.001, dt);

    // Vertical Jump / Auto-Catapult Arc / Gravity / Grinding
    if (this.duckTimer > 0) {
      this.duckTimer = Math.max(0, this.duckTimer - dt);
    }

    const activeGravity = this.catapultTimer > 0 ? GRAVITY * 0.52 : GRAVITY;
    const {floorY, grinding} = this.getSurfaceAtPlayer();
    if (!this.isGrounded || this.playerY > floorY) {
      this.velocityY += activeGravity * dt;
      this.playerY += this.velocityY * dt;
      if (this.playerY <= floorY) {
        this.playerY = floorY;
        this.velocityY = 0;
        this.isGrounded = true;
        this.isGrinding = grinding;
        this.trickController.onLanded();
      } else {
        this.isGrinding = false;
      }
    } else {
      this.playerY = floorY;
      this.velocityY = 0;
      this.isGrounded = true;
      this.isGrinding = grinding;
    }

    // Rail Grinding Bonus & Sparks
    if (this.isGrinding && this.isGrounded) {
      this.grindMeters += stepZ;
      this.addScore(stepZ * 4.5 * this.multiplier, 'trick');
      this.grindEmitTimer += dt;
      if (this.grindEmitTimer > 0.04) {
        this.grindEmitTimer = 0;
        this.particles.emitGrindSparks(this.playerX, this.playerY + 0.1, 0);
      }
    }

    // Step Active Aerial Trick
    if (!this.isGrounded) {
      const trickResult = this.trickController.step(dt);
      if (trickResult.completed) {
        this.tricksLanded += 1;
        const pts = trickResult.points * this.multiplier;
        this.addScore(pts, 'trick');
        this.pushCallout(trickResult.trickName, pts, 'emerald');
        this.audio.playTrickLanded();
        this.particles.emitPickupBurst(
          this.playerX,
          this.playerY + 0.5,
          0,
          0x10b981,
          10,
        );
      }
    }

    // Thruster Particle Trail
    this.thrusterEmitTimer += dt;
    if (this.thrusterEmitTimer > 0.032) {
      this.thrusterEmitTimer = 0;
      const livery = getLiverySpec(this.equippedLivery);
      const trailHex =
        this.boostTimer > 0
          ? 0xf59e0b
          : this.speedTier >= 4
            ? 0xef4444
            : livery.glowHex;
      this.particles.emitThrusterTrail(this.playerX, this.playerY, 0, trailHex);
    }
    this.particles.update(dt, speed);

    // Update Skater Rig Transforms
    const hoverBob = this.isGrounded ? Math.sin(this.elapsed * 10) * 0.035 : 0;
    this.skater.root.position.set(this.playerX, this.playerY + hoverBob, 0);

    const heightAboveFloor = Math.max(0, this.playerY - floorY);
    this.skater.contactShadow.position.y = -heightAboveFloor + 0.025;
    const shadowScale = Math.max(0.4, 1 - heightAboveFloor * 0.14);
    this.skater.contactShadow.scale.set(shadowScale, shadowScale, 1);

    this.boardTilt = THREE.MathUtils.damp(this.boardTilt, 0, 9, dt);
    const targetRoll = THREE.MathUtils.clamp(-lateralVel * 0.032, -0.45, 0.45);
    const trickState = this.trickController.getState();

    if (trickState.active && !this.isGrounded) {
      const angle = trickState.progress * Math.PI * 2 * trickState.spinTurns;
      this.skater.boardGroup.rotation.x =
        trickState.rollAxis === 'x' ? Math.sin(angle * 0.5) * 0.65 : 0.18;
      this.skater.boardGroup.rotation.y =
        trickState.rollAxis === 'y' ? angle : 0;
      this.skater.boardGroup.rotation.z =
        trickState.rollAxis === 'z' ? angle : targetRoll;
    } else {
      this.skater.boardGroup.rotation.z = THREE.MathUtils.damp(
        this.skater.boardGroup.rotation.z,
        targetRoll,
        16,
        dt,
      );
      this.skater.boardGroup.rotation.x = THREE.MathUtils.damp(
        this.skater.boardGroup.rotation.x,
        this.isGrounded ? 0 : 0.18,
        14,
        dt,
      );
      this.skater.boardGroup.rotation.y = THREE.MathUtils.damp(
        this.skater.boardGroup.rotation.y,
        this.isGrinding ? 0.45 : 0,
        16,
        dt,
      );
    }

    const duckScaleY = this.duckTimer > 0 ? 0.56 : 1.0;
    this.skater.riderGroup.scale.y = THREE.MathUtils.damp(
      this.skater.riderGroup.scale.y,
      duckScaleY,
      18,
      dt,
    );
    this.skater.torsoGroup.rotation.x = THREE.MathUtils.damp(
      this.skater.torsoGroup.rotation.x,
      this.duckTimer > 0 ? 0.55 : 0.08,
      16,
      dt,
    );
    this.skater.leftArm.rotation.z = 0.45 + Math.sin(this.elapsed * 7) * 0.08;
    this.skater.rightArm.rotation.z = -0.45 - Math.sin(this.elapsed * 7) * 0.08;

    this.animateScarf(speed);

    // Shield & Magnet Visual Rings
    this.skater.shieldMesh.visible = this.shieldActive || this.invulnerableTimer > 0;
    if (this.skater.shieldMesh.visible) {
      this.skater.shieldMaterial.uniforms.uTime.value = this.elapsed;
      this.skater.shieldMaterial.uniforms.uOpacity.value =
        this.invulnerableTimer > 0 ? 0.72 : 0.34;
    }
    this.skater.magnetRingMesh.visible = this.magnetTimer > 0;
    if (this.skater.magnetRingMesh.visible) {
      this.skater.magnetRingMesh.rotation.z = this.elapsed * 5;
    }

    const liverySpec = getLiverySpec(this.equippedLivery);
    this.boardUnderLight.update(
      dt,
      this.elapsed,
      this.playerX,
      this.playerY,
      this.speedTier,
      this.multiplier,
      this.boostTimer > 0,
      liverySpec.glowHex,
    );

    // Update Collectibles & Magnet Pull
    const baseMagnet = 1.65 + (this.upgrades.magnetLevel - 1) * 1.45 + chassis.magnetBonus;
    const magnetRadius = this.magnetTimer > 0 ? baseMagnet + 5.8 : baseMagnet;
    _skaterPos.set(this.playerX, this.playerY + 0.9, 0);

    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const col = this.collectibles[i];
      col.z += stepZ;
      col.mesh.rotation.y += dt * (col.kind === 'shard' ? 3.2 : 2.6);

      if (!col.collected) {
        const dx = _skaterPos.x - col.x;
        const dy = _skaterPos.y - col.y;
        const dz = _skaterPos.z - col.z;
        const distSq = dx * dx + dy * dy + dz * dz;

        const isPowerMedallion =
          col.kind === 'mult2' ||
          col.kind === 'mult3' ||
          col.kind === 'magnet' ||
          col.kind === 'shield';

        if (!isPowerMedallion && distSq < magnetRadius * magnetRadius) {
          col.magnetized = true;
        }
        if (col.magnetized) {
          const pull = 1 - Math.exp(-17 * dt);
          col.x += dx * pull;
          col.y += dy * pull;
          col.z += dz * pull;
        }

        const bob = Math.sin(this.elapsed * 4.5 + col.phaseOffset) * 0.12;
        col.mesh.position.set(col.x, col.y + bob, col.z);

        const pickupRadius = !isPowerMedallion ? 1.32 : 1.42;
        if (distSq < pickupRadius * pickupRadius) {
          col.collected = true;
          this.scene.remove(col.mesh);
          this.collectibles.splice(i, 1);
          this.handlePickup(col);
          continue;
        }
      }

      if (col.z > 14) {
        this.scene.remove(col.mesh);
        this.collectibles.splice(i, 1);
      }
    }

    // Camera Follow, Speed FOV, Catapult Launch Pullback & Micro-Shake
    const targetFov =
      61 +
      (this.speedTier - 1) * 3.4 +
      (this.boostTimer > 0 ? 5.0 : 0) +
      (this.catapultTimer > 0 ? 7.0 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
      this.camera.updateProjectionMatrix();
    }

    let shakeX = 0;
    let shakeY = 0;
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 0.85);
      shakeX = (Math.random() - 0.5) * this.cameraShake;
      shakeY = (Math.random() - 0.5) * this.cameraShake;
    }

    const catapultZPull = this.catapultTimer > 0 ? 2.4 : 0;
    _cameraTarget.set(
      this.playerX * 0.65 + shakeX,
      this.playerY + 4.25 + shakeY,
      7.1 + catapultZPull,
    );
    this.camera.position.lerp(_cameraTarget, 1 - Math.exp(-9 * dt));
    _lookTarget.set(this.playerX * 0.4, this.playerY + 1.35, -14);
    this.camera.lookAt(_lookTarget);

    // Track peak speed & modulate procedural Web Audio foley
    const kmh = Math.round(speed * 3.6);
    if (kmh > this.peakSpeedKmh) this.peakSpeedKmh = kmh;
    this.audio.updateRunFoley(kmh, this.isGrounded, this.isGrinding);

    // Obstacle Collisions (with Shock Shield absorption!)
    const hit = this.checkCollisions();
    if (hit) {
      if (this.shieldActive) {
        this.shieldActive = false;
        this.shieldRechargeTimer = 0;
        this.invulnerableTimer = 1.65;
        this.cameraShake = 0.35;
        this.audio.playShieldAbsorb();
        this.particles.emitShockwave(this.playerX, this.playerY + 0.9, 0, 0x10b981);
        this.pushCallout('Shock Shield Absorbed Impact', 0, 'emerald');
        // Remove the obstacle that was shattered by the shield
        const idx = this.obstacles.indexOf(hit.hitObs);
        if (idx >= 0) {
          this.scene.remove(hit.hitObs.mesh);
          this.obstacles.splice(idx, 1);
        }
        this.emitTelemetry(true);
        return;
      }

      this.crashReason = hit.reason;
      this.cameraShake = 0.45;
      this.audio.playCrash();
      this.particles.emitShockwave(this.playerX, this.playerY + 0.9, 0, 0xef4444);
      this.phase = 'gameover';
      this.callbacks.onPhaseChange('gameover');
      this.callbacks.onRunFinished({
        score: Math.floor(this.score),
        distance: Math.floor(this.distance),
        shardsCollected: this.shardsCollected,
        peakSpeedKmh: this.peakSpeedKmh,
        peakMultiplier: this.peakMultiplier,
        peakSpeedTier: this.peakSpeedTier,
        peakCombo: this.peakCombo,
        tricksLanded: this.tricksLanded,
        nearMisses: this.nearMisses,
        grindMeters: Math.floor(this.grindMeters),
        districtName: this.currentDistrictName,
      });
      this.emitTelemetry(true);
      return;
    }

    if (this.elapsed - this.lastTelemetryEmit > 0.08) {
      this.emitTelemetry(false);
    }
  }

  private animateScarf(speed: number) {
    const waveSpeed = 8 + speed * 0.25;
    for (let i = 0; i < this.skater.scarfSegments.length; i++) {
      const seg = this.skater.scarfSegments[i];
      const phase = this.elapsed * waveSpeed - i * 0.75;
      seg.position.x = Math.sin(phase) * (0.04 + i * 0.025);
      seg.position.y = 0.56 - i * 0.02 + Math.cos(phase * 1.3) * 0.035;
      seg.rotation.y = Math.sin(phase) * 0.18;
    }
  }

  private handlePickup(col: ActiveCollectible) {
    if (col.kind === 'mult2' || col.kind === 'mult3') {
      const factor: 2 | 3 = col.kind === 'mult3' ? 3 : 2;
      const baseDuration = 10 + (this.upgrades.capacitorLevel - 1) * 2.5;
      this.multiplierMaxTime = baseDuration;
      this.multiplierTimeLeft = baseDuration;

      if (this.multiplier === 1) {
        this.multiplier = factor;
      } else if (
        (this.multiplier === 2 && factor === 3) ||
        (this.multiplier === 3 && factor === 2)
      ) {
        this.multiplier = 6;
      } else if (this.multiplier === 2 && factor === 2) {
        this.multiplier = 4;
      } else {
        this.multiplier = Math.max(this.multiplier, factor);
      }

      if (this.multiplier > this.peakMultiplier) {
        this.peakMultiplier = this.multiplier;
      }

      this.audio.playMultiplier(this.multiplier >= 6 ? 6 : factor);
      this.audio.setRunMusicState(true, this.speedTier, this.multiplier);
      this.particles.emitShockwave(
        col.x,
        col.y,
        col.z,
        factor === 3 ? 0xef4444 : 0xf59e0b,
      );
      this.pushCallout(
        `${this.multiplier}x Score Multiplier`,
        0,
        factor === 3 ? 'red' : 'amber',
      );
    } else if (col.kind === 'magnet') {
      this.magnetTimer = 9 + (this.upgrades.magnetLevel - 1) * 1.5;
      this.audio.playPowerup('magnet');
      this.particles.emitShockwave(col.x, col.y, col.z, 0x06b6d4);
      this.pushCallout('Magnet Pulse', 0, 'cyan');
    } else if (col.kind === 'shield') {
      this.shieldActive = true;
      this.shieldRechargeTimer = 0;
      this.audio.playPowerup('shield');
      this.particles.emitShockwave(col.x, col.y, col.z, 0x10b981);
      this.pushCallout('Shock Shield Active', 0, 'emerald');
    } else {
      // Biome collectibles: Shards, Fruits, Potions, Yellow Stars, Purple & Pink Hearts
      this.shardsCollected += 1;
      this.totalShardBank += 1;
      this.comboCount += 1;
      if (this.comboCount > this.peakCombo) this.peakCombo = this.comboCount;
      this.comboResetTimer = 2.6;

      const bonusPts =
        col.kind === 'galaxy_star' || col.kind.startsWith('meadow_heart')
          ? 45
          : col.kind.startsWith('potion_')
            ? 35
            : col.kind.startsWith('fruit_')
              ? 30
              : 25;
      this.addScore(bonusPts * this.multiplier, 'shard');
      this.audio.playShard(this.comboCount);

      const burstHex =
        col.kind === 'galaxy_star'
          ? 0xfacc15
          : col.kind === 'meadow_heart_pink'
            ? 0xf472b6
            : col.kind === 'meadow_heart_purple'
              ? 0xc084fc
              : col.kind === 'potion_emerald'
                ? 0x10b981
                : col.kind.startsWith('fruit_')
                  ? 0xf43f5e
                  : 0x06b6d4;
      this.particles.emitPickupBurst(col.x, col.y, col.z, burstHex, 7);
      this.callbacks.onBankChange(this.totalShardBank);

      const nextTier = Math.min(
        4,
        1 + Math.floor(this.shardsCollected / SHARDS_PER_SPEED_TIER),
      );
      if (nextTier > this.speedTier) {
        this.speedTier = nextTier;
        if (nextTier > this.peakSpeedTier) this.peakSpeedTier = nextTier;
        this.audio.playSpeedTierUp(nextTier);
        this.audio.setRunMusicState(true, this.speedTier, this.multiplier);
        this.pushCallout(`Speed Tier ${nextTier} Unlocked`, 250 * this.multiplier, 'cyan');
        this.addScore(250 * this.multiplier, 'shard');
      }
    }

    this.emitTelemetry(true);
  }

  private emitTelemetry(force: boolean) {
    if (force) {
      this.lastTelemetryEmit = this.elapsed;
    } else {
      this.lastTelemetryEmit = this.elapsed;
    }

    const tierLabels = ['Cruise', 'Surge', 'Hyper', 'Overdrive'];
    const shardsIntoTier = this.shardsCollected % SHARDS_PER_SPEED_TIER;
    const speedChargeProgress =
      this.speedTier >= 4 ? 1 : shardsIntoTier / SHARDS_PER_SPEED_TIER;

    const finalScore = Math.floor(this.score);
    const challenge = getChallengeInfo(finalScore);
    const shieldCooldown = Math.max(12, 34 - (this.upgrades.shieldLevel - 1) * 5);
    const activeDistrict = getDistrictForDistance(this.getBiomeDistance()).district;

    this.callbacks.onTelemetry({
      score: finalScore,
      highScore: Math.max(this.highScore, finalScore),
      distance: Math.floor(this.distance),
      shardsCollected: this.shardsCollected,
      totalShardBank: this.totalShardBank,
      speedKmh: Math.round(this.getForwardSpeed() * 3.6),
      speedTier: this.speedTier,
      speedTierLabel: tierLabels[this.speedTier - 1] ?? 'Overdrive',
      speedChargeProgress,
      multiplier: this.multiplier,
      multiplierTimeLeft: Math.max(0, Number(this.multiplierTimeLeft.toFixed(1))),
      multiplierMaxTime: this.multiplierMaxTime,
      comboCount: this.comboCount,
      challengeTarget: challenge.nextTarget,
      challengeRank: challenge.rank,
      districtId: this.currentDistrictId,
      districtName: this.currentDistrictName,
      districtIndex: this.currentDistrictIndex,
      districtProgress: this.districtProgress,
      biomeTheme: activeDistrict.biomeTheme,
      collectibleLabel: activeDistrict.collectibleLabel,
      catapultActive: this.catapultTimer > 0,
      shieldActive: this.shieldActive,
      shieldRechargeProgress: this.shieldActive
        ? 1
        : Math.min(1, this.shieldRechargeTimer / shieldCooldown),
      magnetActive: this.magnetTimer > 0,
      magnetTimeLeft: Math.max(0, Number(this.magnetTimer.toFixed(1))),
      isGrinding: this.isGrinding,
      grindMeters: Math.floor(this.grindMeters),
      tricksLanded: this.tricksLanded,
      nearMisses: this.nearMisses,
      trickScoreTotal: Math.floor(this.trickScoreTotal),
      shardScoreTotal: Math.floor(this.shardScoreTotal),
      distanceScoreTotal: Math.floor(this.distanceScoreTotal),
      multiplierBonusTotal: Math.floor(this.multiplierBonusTotal),
      recentCallout: this.recentCallout,
      crashReason: this.crashReason,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min(
        0.05,
        Math.max(0.001, (now - this.lastTimestamp) / 1000),
      );
      this.lastTimestamp = now;

      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = Math.max(
      1,
      this.container.clientHeight || window.innerHeight,
    );
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.phase !== 'playing') return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      this.steerLeft();
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      this.steerRight();
    } else if (
      e.code === 'ArrowUp' ||
      e.code === 'KeyW' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
      this.jump();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault();
      this.duck();
    } else if (e.code === 'KeyQ') {
      e.preventDefault();
      this.performTrick('flip');
    } else if (e.code === 'KeyE') {
      e.preventDefault();
      this.performTrick('shuvit');
    } else if (e.code === 'KeyR') {
      e.preventDefault();
      this.performTrick('grab');
    } else if (e.code === 'KeyF') {
      e.preventDefault();
      this.performTrick('spin');
    } else if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      this.togglePause();
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.touchStartX = e.clientX;
    this.touchStartY = e.clientY;
    this.touchActive = true;
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (!this.touchActive || this.phase !== 'playing') return;
    this.touchActive = false;
    const dx = e.clientX - this.touchStartX;
    const dy = e.clientY - this.touchStartY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < 22) return;

    if (absX > absY) {
      if (dx < 0) this.steerLeft();
      else this.steerRight();
    } else {
      if (dy < 0) this.jump();
      else this.duck();
    }
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    this.container.removeEventListener('pointerdown', this.handlePointerDown);
    this.container.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLost,
    );

    this.skater.dispose();
    this.boardUnderLight.dispose();
    this.obstacleFactory.dispose();
    this.biomeEntities.dispose();
    this.cityEnv.dispose();
    this.biomeScenery.dispose();
    this.bgCity.dispose();
    this.landmarks.dispose();
    this.conduits.dispose();
    this.dronesAndSigns.dispose();
    this.holoBeacons.dispose();
    this.weather.dispose();
    this.particles.dispose();
    this.skyDome.dispose();
    this.trackTextures.dispose();
    this.cityTextures.dispose();
    this.emblemTextures.dispose();
    this.biomeTextures.dispose();
    this.materials.dispose();
    this.extraDisposables.forEach((d) => d.dispose());
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
