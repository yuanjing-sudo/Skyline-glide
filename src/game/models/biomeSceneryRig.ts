import * as THREE from 'three';
import {CyberBiomeRig} from '../biomes/cyber/cyberBiomeRig';
import {GalaxyBiomeRig} from '../biomes/galaxy/galaxyBiomeRig';
import {MeadowBiomeRig} from '../biomes/meadow/meadowBiomeRig';
import {NightCityBiomeRig} from '../biomes/nightCity/nightCityBiomeRig';
import {SewerBiomeRig} from '../biomes/sewer/sewerBiomeRig';
import type {BiomeTheme} from '../types';

export class BiomeSceneryRig {
  private cyber: CyberBiomeRig;
  private nightCity: NightCityBiomeRig;
  private sewer: SewerBiomeRig;
  private galaxy: GalaxyBiomeRig;
  private meadow: MeadowBiomeRig;

  public biomeDeckMaterials: THREE.MeshStandardMaterial[] = [];

  constructor(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    cyberDeckMat: THREE.MeshStandardMaterial,
    isSoftwareGl: boolean,
  ) {
    this.cyber = new CyberBiomeRig(scene, renderer, isSoftwareGl);
    this.nightCity = new NightCityBiomeRig(scene, renderer);
    this.sewer = new SewerBiomeRig(scene, renderer, isSoftwareGl);
    this.galaxy = new GalaxyBiomeRig(scene, renderer, isSoftwareGl);
    this.meadow = new MeadowBiomeRig(scene, renderer);

    // 5 road materials corresponding to districts index 1..5
    this.biomeDeckMaterials = [
      cyberDeckMat,
      this.nightCity.roadMaterial,
      this.sewer.roadMaterial,
      this.galaxy.roadMaterial,
      this.meadow.roadMaterial,
    ];

    this.setBiome('cyber');
  }

  public spawnCatapultAt(zPos: number) {
    this.sewer.spawnCatapultAt(zPos);
  }

  public setBiome(theme: BiomeTheme) {
    this.cyber.setVisible(theme === 'cyber');
    this.nightCity.setVisible(theme === 'night_city');
    this.sewer.setVisible(theme === 'sewer');
    this.galaxy.setVisible(theme === 'galaxy');
    this.meadow.setVisible(theme === 'meadow');
  }

  public update(
    dt: number,
    elapsed: number,
    forwardSpeed: number,
    theme: BiomeTheme,
    trafficDensity = 0.7,
  ) {
    this.setBiome(theme);

    if (theme === 'cyber') {
      this.cyber.update(dt, elapsed, forwardSpeed, trafficDensity);
    } else if (theme === 'night_city') {
      this.nightCity.update(dt, elapsed, forwardSpeed);
    } else if (theme === 'sewer') {
      this.sewer.update(dt, elapsed, forwardSpeed);
    } else if (theme === 'galaxy') {
      this.galaxy.update(dt, elapsed, forwardSpeed);
    } else if (theme === 'meadow') {
      this.meadow.update(dt, elapsed, forwardSpeed);
    }
  }

  public dispose() {
    this.cyber.dispose();
    this.nightCity.dispose();
    this.sewer.dispose();
    this.galaxy.dispose();
    this.meadow.dispose();
  }
}
