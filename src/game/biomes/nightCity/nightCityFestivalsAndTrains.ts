import * as THREE from 'three';
import type {NightCityTextures} from './nightCityTextures';

export interface NightCityFestivalsBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface FestivalArch {
  group: THREE.Group;
  z: number;
  chimes: THREE.Mesh[];
  windmillSpinners: THREE.Group[];
  phase: number;
}

interface TramCar {
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  speed: number;
}

/**
 * Builds vibrant Night City festival street gates with sweeping pagoda eaves, swaying
 * wind-chimes, spinning paper pinwheels, illuminated koi banners, and warm wooden
 * retro midnight streetcars gliding along elevated side trestles.
 */
export function buildNightCityFestivalsAndTrains(
  parent: THREE.Group,
  textures: NightCityTextures,
): NightCityFestivalsBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const gates: FestivalArch[] = [];
  const streetcars: TramCar[] = [];

  const lacquerRedMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.42,
    metalness: 0.18,
  });

  const darkBeamMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.58,
    metalness: 0.55,
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    metalness: 0.72,
  });

  const warmGlowMat = new THREE.MeshStandardMaterial({
    map: textures.lanternMap,
    emissive: 0xf97316,
    emissiveMap: textures.lanternMap,
    emissiveIntensity: 1.45,
    roughness: 0.4,
  });

  const koiBannerMats = textures.awningMaps.map((m) => {
    const mat = new THREE.MeshStandardMaterial({
      map: m,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.6,
    });
    disposables.push(mat);
    return mat;
  });

  const tramBodyMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    roughness: 0.45,
    metalness: 0.35,
  });
  const tramCreamMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.85,
    roughness: 0.35,
  });

  // Geometries for Festival Gates
  const gatePillarGeo = new THREE.CylinderGeometry(0.28, 0.34, 9.2, 10);
  const gatePedestalGeo = new THREE.BoxGeometry(1.1, 0.85, 1.1);
  const topLintelsGeo = new THREE.BoxGeometry(14.8, 0.46, 0.72);
  const lowerLintelsGeo = new THREE.BoxGeometry(13.0, 0.36, 0.55);
  const eaveTipGeo = new THREE.ConeGeometry(0.85, 1.8, 4);
  const chimeCordGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.15, 5);
  const chimeBellGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const koiBannerGeo = new THREE.PlaneGeometry(0.85, 2.4);
  const pinwheelBladeGeo = new THREE.BoxGeometry(0.68, 0.14, 0.04);

  // Geometries for Elevated Side Streetcar Trestle & Vintage Streetcar
  const trestleRailGeo = new THREE.BoxGeometry(2.4, 0.42, 224);
  const trestlePillarGeo = new THREE.BoxGeometry(0.65, 14, 0.65);
  const tramChassisGeo = new THREE.BoxGeometry(2.15, 2.35, 9.5);
  const tramRoofGeo = new THREE.CylinderGeometry(1.05, 1.15, 9.2, 10, 1, false, 0, Math.PI);
  tramRoofGeo.rotateZ(Math.PI / 2);
  tramRoofGeo.rotateY(Math.PI / 2);
  const tramWinGeo = new THREE.BoxGeometry(2.22, 0.95, 7.6);
  const tramHeadlightGeo = new THREE.SphereGeometry(0.32, 8, 6);

  disposables.push(
    lacquerRedMat,
    darkBeamMat,
    goldTrimMat,
    warmGlowMat,
    tramBodyMat,
    tramCreamMat,
    gatePillarGeo,
    gatePedestalGeo,
    topLintelsGeo,
    lowerLintelsGeo,
    eaveTipGeo,
    chimeCordGeo,
    chimeBellGeo,
    koiBannerGeo,
    pinwheelBladeGeo,
    trestleRailGeo,
    trestlePillarGeo,
    tramChassisGeo,
    tramRoofGeo,
    tramWinGeo,
    tramHeadlightGeo,
  );

  // Elevated Trestle Viaducts flanking the market roofs
  [-1, 1].forEach((side) => {
    const tx = side * 12.6;
    const trestle = new THREE.Mesh(trestleRailGeo, darkBeamMat);
    trestle.position.set(tx, 10.6, -88);
    parent.add(trestle);

    for (let z = 10; z >= -185; z -= 24) {
      const col = new THREE.Mesh(trestlePillarGeo, darkBeamMat);
      col.position.set(tx, 3.6, z);
      parent.add(col);
    }
  });

  // 4 Overhead Festival Tori-Style Market Arches spanning the promenade
  const gateCount = 4;
  const gateSpan = 208;
  for (let i = 0; i < gateCount; i++) {
    const z = -14 - i * (gateSpan / gateCount);
    const group = new THREE.Group();
    const chimes: THREE.Mesh[] = [];
    const windmillSpinners: THREE.Group[] = [];

    [-6.1, 6.1].forEach((px, sIdx) => {
      const side = sIdx === 0 ? -1 : 1;
      const ped = new THREE.Mesh(gatePedestalGeo, darkBeamMat);
      ped.position.set(px, 0.42, 0);
      const pillar = new THREE.Mesh(gatePillarGeo, lacquerRedMat);
      pillar.position.set(px, 4.6, 0);

      // Swept eave tip horns
      const horn = new THREE.Mesh(eaveTipGeo, lacquerRedMat);
      horn.position.set(px + side * 1.3, 9.65, 0);
      horn.rotation.z = -side * 1.05;

      // Hanging koi windsock banner
      const banner = new THREE.Mesh(
        koiBannerGeo,
        koiBannerMats[(i + sIdx) % koiBannerMats.length],
      );
      banner.position.set(px - side * 1.1, 6.1, 0.42);
      chimes.push(banner);

      // Festive Paper Pinwheel
      const spinner = new THREE.Group();
      spinner.position.set(px, 6.8, 0.48);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(
          pinwheelBladeGeo,
          b % 2 === 0 ? goldTrimMat : warmGlowMat,
        );
        blade.rotation.z = (b / 4) * Math.PI;
        spinner.add(blade);
      }
      group.add(ped, pillar, horn, banner, spinner);
      windmillSpinners.push(spinner);
    });

    const topBeam = new THREE.Mesh(topLintelsGeo, lacquerRedMat);
    topBeam.position.set(0, 9.25, 0);
    const lowerBeam = new THREE.Mesh(lowerLintelsGeo, darkBeamMat);
    lowerBeam.position.set(0, 8.15, 0);
    const tablet = new THREE.Mesh(gatePedestalGeo, goldTrimMat);
    tablet.scale.set(2.4, 1.15, 0.35);
    tablet.position.set(0, 8.72, 0.36);
    group.add(topBeam, lowerBeam, tablet);

    // Hanging glowing chimes across upper crossbeam
    for (let c = -4; c <= 4; c += 2) {
      const cord = new THREE.Mesh(chimeCordGeo, darkBeamMat);
      cord.position.set(c, 7.55, 0);
      const bell = new THREE.Mesh(chimeBellGeo, warmGlowMat);
      bell.position.set(c, 6.95, 0);
      group.add(cord, bell);
      chimes.push(bell);
    }

    group.position.z = z;
    parent.add(group);
    gates.push({
      group,
      z,
      chimes,
      windmillSpinners,
      phase: i * 1.25,
    });
  }

  // 4 Retro Wooden Midnight Streetcars gliding along trestles
  for (let i = 0; i < 4; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const car = new THREE.Group();
    const body = new THREE.Mesh(tramChassisGeo, tramBodyMat);
    const windows = new THREE.Mesh(tramWinGeo, tramCreamMat);
    windows.position.y = 0.25;
    const roof = new THREE.Mesh(tramRoofGeo, darkBeamMat);
    roof.position.y = 1.15;
    const headLight = new THREE.Mesh(tramHeadlightGeo, tramCreamMat);
    headLight.position.set(0, -0.3, side < 0 ? 4.82 : -4.82);

    car.add(body, windows, roof, headLight);
    const tx = side * 12.6;
    const tz = -15 - i * 48;
    car.position.set(tx, 12.0, tz);
    parent.add(car);

    streetcars.push({
      group: car,
      x: tx,
      y: 12.0,
      z: tz,
      speed: side < 0 ? 18 : -22,
    });
  }

  return {
    update: (dt: number, elapsed: number, forwardSpeed: number) => {
      const stepZ = forwardSpeed * dt;
      for (const g of gates) {
        g.z += stepZ;
        if (g.z > 24) g.z -= gateSpan;
        g.group.position.z = g.z;

        for (let k = 0; k < g.chimes.length; k++) {
          g.chimes[k].rotation.z =
            Math.sin(elapsed * 2.4 + g.phase + k * 0.6) * 0.16;
        }
        for (const sp of g.windmillSpinners) {
          sp.rotation.z += dt * 4.5;
        }
      }

      for (const car of streetcars) {
        car.z += (forwardSpeed * 0.65 + car.speed) * dt;
        if (car.z > 28) car.z -= 220;
        if (car.z < -194) car.z += 220;
        car.group.position.set(
          car.x,
          car.y + Math.sin(elapsed * 10 + car.z * 0.2) * 0.025,
          car.z,
        );
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
