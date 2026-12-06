import * as THREE from 'three';
import {
  buildSewerAlchemicalReactors,
  type SewerReactorsBundle,
} from './sewerAlchemicalReactors';
import {
  buildSewerBioluminescentGrotto,
  type SewerGrottoBundle,
} from './sewerBioluminescentGrotto';
import {
  buildSewerCatwalkPipesAndValves,
  type SewerCatwalkPipesBundle,
} from './sewerCatwalkPipesAndValves';
import {
  buildSewerCavernExpansion,
  type SewerCavernBundle,
} from './sewerCavernExpansion';
import {
  buildSewerControlRoomAndPipes,
  type SewerControlRoomBundle,
} from './sewerControlRoomAndPipes';
import {
  buildSewerHazardGantries,
  type SewerGantriesBundle,
} from './sewerHazardGantries';
import {
  buildSewerLabAndSlimeProps,
  type SewerLabAndPropsBundle,
} from './sewerLabAndSlimeProps';
import {
  buildSewerMutationLabsAndGrates,
  type SewerMutationLabsBundle,
} from './sewerMutationLabsAndGrates';
import {
  buildSewerPumpStations,
  type SewerPumpStationsBundle,
} from './sewerPumpStations';
import {
  buildSewerSludgeRiversAndLocks,
  type SewerSludgeLocksBundle,
} from './sewerSludgeRiversAndLocks';
import {createSewerTextures, type SewerTextures} from './sewerTextures';
import {
  buildSewerTunnelArchitecture,
  type SewerTunnelBundle,
} from './sewerTunnelArchitecture';
import {
  buildSewerWaterfallsAndMoss,
  type SewerWaterfallsBundle,
} from './sewerWaterfallsAndMoss';

export class SewerBiomeRig {
  public readonly root = new THREE.Group();
  public readonly roadMaterial: THREE.MeshStandardMaterial;

  private textures: SewerTextures;
  private tunnel: SewerTunnelBundle;
  private labProps: SewerLabAndPropsBundle;
  private grotto: SewerGrottoBundle;
  private reactors: SewerReactorsBundle;
  private waterfalls: SewerWaterfallsBundle;
  private gantries: SewerGantriesBundle;
  private cavern: SewerCavernBundle;
  private pumps: SewerPumpStationsBundle;
  private locks: SewerSludgeLocksBundle;
  private mutationLabs: SewerMutationLabsBundle;
  private controlRoom: SewerControlRoomBundle;
  private catwalkPipes: SewerCatwalkPipesBundle;

  constructor(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    isSoftwareGl: boolean,
  ) {
    this.textures = createSewerTextures(renderer);
    this.roadMaterial = new THREE.MeshStandardMaterial({
      map: this.textures.roadColorMap,
      roughnessMap: this.textures.roadRoughnessMap,
      roughness: 0.46,
      metalness: 0.28,
    });
    this.tunnel = buildSewerTunnelArchitecture(
      this.root,
      this.textures,
      isSoftwareGl,
    );
    this.labProps = buildSewerLabAndSlimeProps(
      this.root,
      this.textures,
      isSoftwareGl,
    );
    this.grotto = buildSewerBioluminescentGrotto(this.root, this.textures);
    this.reactors = buildSewerAlchemicalReactors(
      this.root,
      this.textures,
      isSoftwareGl,
    );
    this.waterfalls = buildSewerWaterfallsAndMoss(this.root, this.textures);
    this.gantries = buildSewerHazardGantries(this.root, this.textures);
    this.cavern = buildSewerCavernExpansion(this.root, this.textures);
    this.pumps = buildSewerPumpStations(this.root, this.textures);
    this.locks = buildSewerSludgeRiversAndLocks(this.root, this.textures);
    this.mutationLabs = buildSewerMutationLabsAndGrates(
      this.root,
      this.textures,
      isSoftwareGl,
    );
    this.controlRoom = buildSewerControlRoomAndPipes(this.root, this.textures);
    this.catwalkPipes = buildSewerCatwalkPipesAndValves(
      this.root,
      this.textures,
    );
    scene.add(this.root);
  }

  public setVisible(visible: boolean) {
    this.root.visible = visible;
  }

  public spawnCatapultAt(zPos: number) {
    this.labProps.spawnCatapultAt(zPos);
  }

  public update(dt: number, elapsed: number, forwardSpeed: number) {
    if (!this.root.visible) return;

    const stepZ = forwardSpeed * dt;
    const span = 8 * 26;
    for (const s of this.tunnel.slotGroups) {
      s.z += stepZ;
      if (s.z > 24) s.z -= span;
      s.group.position.z = s.z;
    }

    // Flow the toxic slime canal texture downstream
    this.textures.slimeRiverMap.offset.y -= dt * 0.85;

    for (const w of this.tunnel.valveWheels) {
      w.rotation.x += dt * 1.4;
    }
    for (const t of this.tunnel.sluiceTurbines) {
      t.rotation.x += dt * 4.2;
    }
    for (let i = 0; i < this.tunnel.cageLamps.length; i++) {
      const pulse = 0.88 + Math.sin(elapsed * 5.2 + i * 1.3) * 0.14;
      this.tunnel.cageLamps[i].scale.setScalar(pulse);
    }

    this.labProps.update(dt, elapsed, forwardSpeed);
    this.grotto.update(dt, elapsed, forwardSpeed);
    this.reactors.update(dt, elapsed, forwardSpeed);
    this.waterfalls.update(dt, elapsed, forwardSpeed);
    this.gantries.update(dt, elapsed, forwardSpeed);
    this.cavern.update(dt, elapsed, forwardSpeed);
    this.pumps.update(dt, elapsed, forwardSpeed);
    this.locks.update(dt, elapsed, forwardSpeed);
    this.mutationLabs.update(dt, elapsed, forwardSpeed);
    this.controlRoom.update(dt, elapsed, forwardSpeed);
    this.catwalkPipes.update(dt, elapsed, forwardSpeed);
  }

  public dispose() {
    this.roadMaterial.dispose();
    this.tunnel.dispose();
    this.labProps.dispose();
    this.grotto.dispose();
    this.reactors.dispose();
    this.waterfalls.dispose();
    this.gantries.dispose();
    this.cavern.dispose();
    this.pumps.dispose();
    this.locks.dispose();
    this.mutationLabs.dispose();
    this.controlRoom.dispose();
    this.catwalkPipes.dispose();
    this.textures.dispose();
  }
}
