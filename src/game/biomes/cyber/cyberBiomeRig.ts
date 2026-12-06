import * as THREE from 'three';
import {
  buildCyberArchitecture,
  type CyberArchitectureBundle,
} from './cyberArchitecture';
import {
  buildCyberDronePortAndBeacons,
  type CyberDronePortBundle,
} from './cyberDronePortAndBeacons';
import {
  buildCyberElevatedWalkways,
  type CyberElevatedWalkwaysBundle,
} from './cyberElevatedWalkways';
import {
  buildCyberHoloLandmarks,
  type CyberHoloLandmarksBundle,
} from './cyberHoloLandmarks';
import {
  buildCyberMonorailExpress,
  type CyberMonorailBundle,
} from './cyberMonorailExpress';
import {
  buildCyberReactorTowers,
  type CyberReactorTowersBundle,
} from './cyberReactorTowers';
import {
  buildCyberMegastructures,
  type CyberMegastructuresBundle,
} from './cyberSkylineMegastructures';
import {
  buildCyberStreetInfrastructure,
  type CyberStreetInfraBundle,
} from './cyberStreetInfrastructure';
import {
  createCyberBiomeTextures,
  type CyberBiomeTextures,
} from './cyberTextures';
import {
  buildCyberTrackGantries,
  type CyberTrackGantriesBundle,
} from './cyberTrackGantries';
import {
  buildCyberTrafficAndProps,
  type CyberTrafficAndPropsBundle,
} from './cyberTrafficAndProps';

export class CyberBiomeRig {
  public readonly root = new THREE.Group();
  private textures: CyberBiomeTextures;
  private arch: CyberArchitectureBundle;
  private trafficAndProps: CyberTrafficAndPropsBundle;
  private megastructures: CyberMegastructuresBundle;
  private gantries: CyberTrackGantriesBundle;
  private monorail: CyberMonorailBundle;
  private holoLandmarks: CyberHoloLandmarksBundle;
  private streetInfra: CyberStreetInfraBundle;
  private walkways: CyberElevatedWalkwaysBundle;
  private reactors: CyberReactorTowersBundle;
  private dronePorts: CyberDronePortBundle;

  constructor(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    isSoftwareGl: boolean,
  ) {
    this.textures = createCyberBiomeTextures(renderer);
    this.arch = buildCyberArchitecture(this.root, this.textures, isSoftwareGl);
    this.trafficAndProps = buildCyberTrafficAndProps(this.root, this.textures);
    this.megastructures = buildCyberMegastructures(this.root, this.textures);
    this.gantries = buildCyberTrackGantries(this.root, this.textures);
    this.monorail = buildCyberMonorailExpress(this.root, this.textures);
    this.holoLandmarks = buildCyberHoloLandmarks(this.root);
    this.streetInfra = buildCyberStreetInfrastructure(this.root, this.textures);
    this.walkways = buildCyberElevatedWalkways(this.root, this.textures);
    this.reactors = buildCyberReactorTowers(this.root, this.textures);
    this.dronePorts = buildCyberDronePortAndBeacons(this.root, this.textures);
    scene.add(this.root);
  }

  public setVisible(visible: boolean) {
    this.root.visible = visible;
  }

  public update(
    dt: number,
    elapsed: number,
    forwardSpeed: number,
    trafficDensity: number,
  ) {
    if (!this.root.visible) return;

    const stepZ = forwardSpeed * dt;
    const span = 8 * 26;

    for (const s of this.arch.slotGroups) {
      s.z += stepZ;
      if (s.z > 24) s.z -= span;
      s.group.position.z = s.z;
    }

    for (const ring of this.arch.animatedRings) {
      ring.rotation.y += dt * 1.8;
      ring.rotation.x = Math.sin(elapsed * 1.4) * 0.25;
    }

    for (const dish of this.arch.animatedRadars) {
      dish.rotation.y += dt * 0.95;
    }

    const blink = Math.sin(elapsed * 4.5) > 0 ? 1.2 : 0.45;
    for (const b of this.arch.animatedBeacons) {
      b.scale.setScalar(blink);
    }

    for (const pod of this.arch.skybridgePods) {
      const sweep = Math.sin(elapsed * 0.7 * pod.dir + pod.phase) * 14;
      pod.mesh.position.x = sweep;
    }

    this.trafficAndProps.update(dt, elapsed, forwardSpeed, trafficDensity);
    this.megastructures.update(dt, elapsed, forwardSpeed);
    this.gantries.update(dt, elapsed, forwardSpeed);
    this.monorail.update(dt, elapsed, forwardSpeed);
    this.holoLandmarks.update(dt, elapsed, forwardSpeed);
    this.streetInfra.update(dt, elapsed, forwardSpeed);
    this.walkways.update(dt, elapsed, forwardSpeed);
    this.reactors.update(dt, elapsed, forwardSpeed);
    this.dronePorts.update(dt, elapsed, forwardSpeed);
  }

  public dispose() {
    this.arch.dispose();
    this.trafficAndProps.dispose();
    this.megastructures.dispose();
    this.gantries.dispose();
    this.monorail.dispose();
    this.holoLandmarks.dispose();
    this.streetInfra.dispose();
    this.walkways.dispose();
    this.reactors.dispose();
    this.dronePorts.dispose();
    this.textures.dispose();
  }
}
