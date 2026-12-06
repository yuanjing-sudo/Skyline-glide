import * as THREE from 'three';
import {
  buildNightCityAlleyDetails,
  type NightCityAlleyDetailsBundle,
} from './nightCityAlleyDetails';
import {
  buildNightCityBuildings,
  type NightCityBuildingsBundle,
} from './nightCityBuildings';
import {
  buildNightCityCanalAndBridges,
  type NightCityCanalBundle,
} from './nightCityCanalAndBridges';
import {
  buildNightCityFestivalsAndTrains,
  type NightCityFestivalsBundle,
} from './nightCityFestivalsAndTrains';
import {
  buildNightCityMarketProps,
  type NightCityMarketPropsBundle,
} from './nightCityMarketProps';
import {
  buildNightCityNeonSignsAndRoofs,
  type NightCityNeonRoofsBundle,
} from './nightCityNeonSignsAndRoofs';
import {
  buildNightCityNightMarketsAndStalls,
  type NightCityBazaarBundle,
} from './nightCityNightMarketsAndStalls';
import {
  buildNightCityRooftopAndAlley,
  type NightCityAlleyBundle,
} from './nightCityRooftopAndAlley';
import {
  buildNightCitySkyAndTraffic,
  type NightCitySkyTrafficBundle,
} from './nightCitySkyAndTraffic';
import {
  buildNightCitySkylineClocktowers,
  type NightCityClocktowersBundle,
} from './nightCitySkylineClocktowers';
import {
  buildNightCityStreetLife,
  type NightCityStreetLifeBundle,
} from './nightCityStreetLife';
import {
  createNightCityTextures,
  type NightCityTextures,
} from './nightCityTextures';

export class NightCityBiomeRig {
  public readonly root = new THREE.Group();
  public readonly roadMaterial: THREE.MeshStandardMaterial;

  private textures: NightCityTextures;
  private buildings: NightCityBuildingsBundle;
  private props: NightCityMarketPropsBundle;
  private alley: NightCityAlleyBundle;
  private streetLife: NightCityStreetLifeBundle;
  private alleyDetails: NightCityAlleyDetailsBundle;
  private skyTraffic: NightCitySkyTrafficBundle;
  private canal: NightCityCanalBundle;
  private neonRoofs: NightCityNeonRoofsBundle;
  private festivals: NightCityFestivalsBundle;
  private bazaars: NightCityBazaarBundle;
  private clocktowers: NightCityClocktowersBundle;

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.textures = createNightCityTextures(renderer);
    this.roadMaterial = new THREE.MeshStandardMaterial({
      map: this.textures.roadColorMap,
      roughnessMap: this.textures.roadRoughnessMap,
      roughness: 0.62,
      metalness: 0.25,
    });
    this.buildings = buildNightCityBuildings(this.root, this.textures);
    this.props = buildNightCityMarketProps(this.root, this.textures);
    this.alley = buildNightCityRooftopAndAlley(this.root, this.textures);
    this.streetLife = buildNightCityStreetLife(this.root, this.textures);
    this.alleyDetails = buildNightCityAlleyDetails(this.root, this.textures);
    this.skyTraffic = buildNightCitySkyAndTraffic(this.root);
    this.canal = buildNightCityCanalAndBridges(this.root, this.textures);
    this.neonRoofs = buildNightCityNeonSignsAndRoofs(this.root, this.textures);
    this.festivals = buildNightCityFestivalsAndTrains(this.root, this.textures);
    this.bazaars = buildNightCityNightMarketsAndStalls(this.root, this.textures);
    this.clocktowers = buildNightCitySkylineClocktowers(
      this.root,
      this.textures,
    );
    scene.add(this.root);
  }

  public setVisible(visible: boolean) {
    this.root.visible = visible;
  }

  public update(dt: number, elapsed: number, forwardSpeed: number) {
    if (!this.root.visible) return;
    const stepZ = forwardSpeed * dt;
    const span = 8 * 26;

    for (const s of this.buildings.slotGroups) {
      s.z += stepZ;
      if (s.z > 24) s.z -= span;
      s.group.position.z = s.z;
    }

    for (const l of this.buildings.lanternGroups) {
      l.group.rotation.z = Math.sin(elapsed * 2.1 + l.phase) * 0.14;
      l.group.rotation.x = Math.cos(elapsed * 1.6 + l.phase) * 0.08;
    }

    for (const fan of this.buildings.acFans) {
      fan.rotation.x += dt * 11;
    }

    this.props.update(dt, elapsed, forwardSpeed);
    this.alley.update(dt, elapsed, forwardSpeed);
    this.streetLife.update(dt, elapsed, forwardSpeed);
    this.alleyDetails.update(dt, elapsed, forwardSpeed);
    this.skyTraffic.update(dt, elapsed, forwardSpeed);
    this.canal.update(dt, elapsed, forwardSpeed);
    this.neonRoofs.update(dt, elapsed, forwardSpeed);
    this.festivals.update(dt, elapsed, forwardSpeed);
    this.bazaars.update(dt, elapsed, forwardSpeed);
    this.clocktowers.update(dt, elapsed, forwardSpeed);
  }

  public dispose() {
    this.roadMaterial.dispose();
    this.buildings.dispose();
    this.props.dispose();
    this.alley.dispose();
    this.streetLife.dispose();
    this.alleyDetails.dispose();
    this.skyTraffic.dispose();
    this.canal.dispose();
    this.neonRoofs.dispose();
    this.festivals.dispose();
    this.bazaars.dispose();
    this.clocktowers.dispose();
    this.textures.dispose();
  }
}
