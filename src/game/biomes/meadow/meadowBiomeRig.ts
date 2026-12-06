import * as THREE from 'three';
import {
  buildMeadowAtmosphereAndFauna,
  type MeadowAtmosphereBundle,
} from './meadowAtmosphereAndFauna';
import {
  buildMeadowButterflyGardensAndSundials,
  type MeadowSundialsBundle,
} from './meadowButterflyGardensAndSundials';
import {
  buildMeadowFloraAndTrees,
  type MeadowFloraBundle,
} from './meadowFloraAndTrees';
import {
  buildMeadowMoonGardenAndDandelions,
  type MeadowMoonGardenBundle,
} from './meadowMoonGardenAndDandelions';
import {
  buildMeadowOrchardAndWindmills,
  type MeadowOrchardBundle,
} from './meadowOrchardAndWindmills';
import {
  buildMeadowPavilionAndShrines,
  type MeadowPavilionBundle,
} from './meadowPavilionAndShrines';
import {
  buildMeadowSakuraGrovesAndBenches,
  type MeadowSakuraGrovesBundle,
} from './meadowSakuraGrovesAndBenches';
import {
  buildMeadowStarlightGazebosAndFlora,
  type MeadowConservatoriesBundle,
} from './meadowStarlightGazebosAndFlora';
import {
  buildMeadowStreamAndBridges,
  type MeadowStreamBundle,
} from './meadowStreamAndBridges';
import {
  buildMeadowTerrainAndHedges,
  type MeadowTerrainHedgesBundle,
} from './meadowTerrainAndHedges';
import {
  buildMeadowTwilightFirefliesAndArches,
  type MeadowMoonGatesBundle,
} from './meadowTwilightFirefliesAndArches';
import {createMeadowTextures, type MeadowTextures} from './meadowTextures';
import {
  buildMeadowWildflowersAndPetals,
  type MeadowWildflowersBundle,
} from './meadowWildflowersAndPetals';

export class MeadowBiomeRig {
  public readonly root = new THREE.Group();
  public readonly roadMaterial: THREE.MeshStandardMaterial;

  private textures: MeadowTextures;
  private flora: MeadowFloraBundle;
  private atmosphere: MeadowAtmosphereBundle;
  private stream: MeadowStreamBundle;
  private pavilions: MeadowPavilionBundle;
  private wildflowers: MeadowWildflowersBundle;
  private hedges: MeadowTerrainHedgesBundle;
  private orchard: MeadowOrchardBundle;
  private moonGarden: MeadowMoonGardenBundle;
  private conservatories: MeadowConservatoriesBundle;
  private sakuraGroves: MeadowSakuraGrovesBundle;
  private moonGates: MeadowMoonGatesBundle;
  private sundials: MeadowSundialsBundle;

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.textures = createMeadowTextures(renderer);
    this.roadMaterial = new THREE.MeshStandardMaterial({
      map: this.textures.roadMap,
      roughness: 0.84,
      metalness: 0.04,
    });
    this.flora = buildMeadowFloraAndTrees(this.root, this.textures);
    this.atmosphere = buildMeadowAtmosphereAndFauna(this.root, this.textures);
    this.stream = buildMeadowStreamAndBridges(this.root, this.textures);
    this.pavilions = buildMeadowPavilionAndShrines(this.root, this.textures);
    this.wildflowers = buildMeadowWildflowersAndPetals(this.root);
    this.hedges = buildMeadowTerrainAndHedges(this.root, this.textures);
    this.orchard = buildMeadowOrchardAndWindmills(this.root, this.textures);
    this.moonGarden = buildMeadowMoonGardenAndDandelions(this.root);
    this.conservatories = buildMeadowStarlightGazebosAndFlora(
      this.root,
      this.textures,
    );
    this.sakuraGroves = buildMeadowSakuraGrovesAndBenches(
      this.root,
      this.textures,
    );
    this.moonGates = buildMeadowTwilightFirefliesAndArches(
      this.root,
      this.textures,
    );
    this.sundials = buildMeadowButterflyGardensAndSundials(this.root);
    scene.add(this.root);
  }

  public setVisible(visible: boolean) {
    this.root.visible = visible;
  }

  public update(dt: number, elapsed: number, forwardSpeed: number) {
    if (!this.root.visible) return;
    this.flora.update(dt, elapsed, forwardSpeed);
    this.atmosphere.update(dt, elapsed, forwardSpeed);
    this.stream.update(dt, elapsed, forwardSpeed);
    this.pavilions.update(dt, elapsed, forwardSpeed);
    this.wildflowers.update(dt, elapsed, forwardSpeed);
    this.hedges.update(dt, elapsed, forwardSpeed);
    this.orchard.update(dt, elapsed, forwardSpeed);
    this.moonGarden.update(dt, elapsed, forwardSpeed);
    this.conservatories.update(dt, elapsed, forwardSpeed);
    this.sakuraGroves.update(dt, elapsed, forwardSpeed);
    this.moonGates.update(dt, elapsed, forwardSpeed);
    this.sundials.update(dt, elapsed, forwardSpeed);
  }

  public dispose() {
    this.roadMaterial.dispose();
    this.flora.dispose();
    this.atmosphere.dispose();
    this.stream.dispose();
    this.pavilions.dispose();
    this.wildflowers.dispose();
    this.hedges.dispose();
    this.orchard.dispose();
    this.moonGarden.dispose();
    this.conservatories.dispose();
    this.sakuraGroves.dispose();
    this.moonGates.dispose();
    this.sundials.dispose();
    this.textures.dispose();
  }
}
