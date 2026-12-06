import * as THREE from 'three';
import {
  buildGalaxyAstralConstellations,
  type GalaxyConstellationArtBundle,
} from './galaxyAstralConstellations';
import {
  buildGalaxyBinaryNebulaeAndDwarfs,
  type GalaxyBinaryNebulaBundle,
} from './galaxyBinaryNebulaeAndDwarfs';
import {
  buildGalaxyCelestialBodies,
  type GalaxyCelestialBundle,
} from './galaxyCelestialBodies';
import {
  buildGalaxyConstellationGates,
  type GalaxyConstellationBundle,
} from './galaxyConstellationGates';
import {
  buildGalaxyCosmicPhenomena,
  type GalaxyCosmicPhenomenaBundle,
} from './galaxyCosmicPhenomena';
import {
  buildGalaxyMeteorFieldsAndAurora,
  type GalaxyMeteorsAuroraBundle,
} from './galaxyMeteorFieldsAndAurora';
import {
  buildGalaxyNebulaArchesAndRings,
  type GalaxyNebulaArchesBundle,
} from './galaxyNebulaArchesAndRings';
import {
  buildGalaxyRingedBeaconsAndComets,
  type GalaxyRingedBeaconsBundle,
} from './galaxyRingedBeaconsAndComets';
import {
  buildGalaxyStarlightGateways,
  type GalaxyStarlightGatewaysBundle,
} from './galaxyStarlightGateways';
import {
  buildGalaxySolarSystems,
  type GalaxySolarSystemsBundle,
} from './galaxySolarSystems';
import {
  buildGalaxyStarBridgesAndNebula,
  type GalaxyBridgesBundle,
} from './galaxyStarBridgesAndNebula';
import {
  buildGalaxyStarDustRingsAndProbes,
  type GalaxyProbesBundle,
} from './galaxyStarDustRingsAndProbes';
import {
  buildGalaxyStarTrackNodes,
  type GalaxyStarTrackNodesBundle,
} from './galaxyStarTrackNodes';
import {createGalaxyTextures, type GalaxyTextures} from './galaxyTextures';

export class GalaxyBiomeRig {
  public readonly root = new THREE.Group();
  public readonly roadMaterial: THREE.MeshStandardMaterial;

  private textures: GalaxyTextures;
  private celestials: GalaxyCelestialBundle;
  private bridges: GalaxyBridgesBundle;
  private constellations: GalaxyConstellationBundle;
  private solarSystems: GalaxySolarSystemsBundle;
  private phenomena: GalaxyCosmicPhenomenaBundle;
  private trackNodes: GalaxyStarTrackNodesBundle;
  private meteorsAurora: GalaxyMeteorsAuroraBundle;
  private binaries: GalaxyBinaryNebulaBundle;
  private ringedComets: GalaxyRingedBeaconsBundle;
  private spiralArches: GalaxyNebulaArchesBundle;
  private gateways: GalaxyStarlightGatewaysBundle;
  private constellationArt: GalaxyConstellationArtBundle;
  private probes: GalaxyProbesBundle;

  constructor(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    isSoftwareGl: boolean,
  ) {
    this.textures = createGalaxyTextures(renderer);
    this.roadMaterial = new THREE.MeshStandardMaterial({
      map: this.textures.roadMap,
      emissive: 0x312e81,
      emissiveMap: this.textures.roadMap,
      emissiveIntensity: 0.95,
      roughness: 0.24,
      metalness: 0.45,
      transparent: true,
      opacity: 0.92,
    });
    this.celestials = buildGalaxyCelestialBodies(
      this.root,
      this.textures,
      isSoftwareGl,
    );
    this.bridges = buildGalaxyStarBridgesAndNebula(this.root, this.textures);
    this.constellations = buildGalaxyConstellationGates(this.root);
    this.solarSystems = buildGalaxySolarSystems(this.root, this.textures);
    this.phenomena = buildGalaxyCosmicPhenomena(this.root, this.textures);
    this.trackNodes = buildGalaxyStarTrackNodes(this.root);
    this.meteorsAurora = buildGalaxyMeteorFieldsAndAurora(
      this.root,
      this.textures,
    );
    this.binaries = buildGalaxyBinaryNebulaeAndDwarfs(this.root, this.textures);
    this.ringedComets = buildGalaxyRingedBeaconsAndComets(
      this.root,
      this.textures,
    );
    this.spiralArches = buildGalaxyNebulaArchesAndRings(
      this.root,
      this.textures,
    );
    this.gateways = buildGalaxyStarlightGateways(this.root, this.textures);
    this.constellationArt = buildGalaxyAstralConstellations(this.root);
    this.probes = buildGalaxyStarDustRingsAndProbes(this.root, this.textures);
    scene.add(this.root);
  }

  public setVisible(visible: boolean) {
    this.root.visible = visible;
  }

  public update(dt: number, elapsed: number, forwardSpeed: number) {
    if (!this.root.visible) return;
    this.celestials.update(dt, elapsed, forwardSpeed);
    this.bridges.update(dt, elapsed, forwardSpeed);
    this.constellations.update(dt, elapsed, forwardSpeed);
    this.solarSystems.update(dt, elapsed, forwardSpeed);
    this.phenomena.update(dt, elapsed, forwardSpeed);
    this.trackNodes.update(dt, elapsed, forwardSpeed);
    this.meteorsAurora.update(dt, elapsed, forwardSpeed);
    this.binaries.update(dt, elapsed, forwardSpeed);
    this.ringedComets.update(dt, elapsed, forwardSpeed);
    this.spiralArches.update(dt, elapsed, forwardSpeed);
    this.gateways.update(dt, elapsed, forwardSpeed);
    this.constellationArt.update(dt, elapsed, forwardSpeed);
    this.probes.update(dt, elapsed, forwardSpeed);
  }

  public dispose() {
    this.roadMaterial.dispose();
    this.celestials.dispose();
    this.bridges.dispose();
    this.constellations.dispose();
    this.solarSystems.dispose();
    this.phenomena.dispose();
    this.trackNodes.dispose();
    this.meteorsAurora.dispose();
    this.binaries.dispose();
    this.ringedComets.dispose();
    this.spiralArches.dispose();
    this.gateways.dispose();
    this.constellationArt.dispose();
    this.probes.dispose();
    this.textures.dispose();
  }
}
