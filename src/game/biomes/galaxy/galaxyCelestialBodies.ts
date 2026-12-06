import * as THREE from 'three';
import type {GalaxyTextures} from './galaxyTextures';

export interface GalaxyCelestialBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface CelestialBodySlot {
  group: THREE.Group;
  core: THREE.Mesh;
  ringA?: THREE.Mesh;
  ringB?: THREE.Mesh;
  moonA?: THREE.Mesh;
  moonB?: THREE.Mesh;
  spikes?: THREE.Group;
  companion?: THREE.Mesh;
  rotSpeed: number;
  orbitPhase: number;
  baseZ: number;
}

/**
 * Generates multi-layered realistic Stars (with boiling plasma shaders, solar flare
 * prominence arcs, cross-shaped diffraction spikes, and soft coronas), Ringed Gas/Ice
 * Giants (double rings + orbiting shepherd moons), Binary Star Pairs, and a 3,600-star
 * multi-spectral deep-space field.
 */
export function buildGalaxyCelestialBodies(
  parent: THREE.Group,
  textures: GalaxyTextures,
  isSoftwareGl: boolean,
): GalaxyCelestialBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const bodies: CelestialBodySlot[] = [];
  const plasmaUniforms: Array<{value: number}> = [];

  // 1. Multi-Spectral 3,600-Star Deep-Space Starfield (2 size tiers for depth & sparkle)
  const buildStarLayer = (count: number, size: number, opacity: number) => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color(0xffffff), // A-type White
      new THREE.Color(0x93c5fd), // O-type Blue
      new THREE.Color(0xfef08a), // G-type Gold
      new THREE.Color(0xfdba74), // K-type Amber
      new THREE.Color(0xfca5a5), // M-type Crimson
      new THREE.Color(0xe9d5ff), // Violet Nebula tint
    ];

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 260;
      pos[i * 3 + 1] = (Math.random() - 0.25) * 165;
      pos[i * 3 + 2] = -Math.random() * 220 + 25;
      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size,
      vertexColors: true,
      transparent: true,
      opacity,
    });
    disposables.push(geo, mat);
    const pts = new THREE.Points(geo, mat);
    parent.add(pts);
    return pts;
  };

  const smallStars = buildStarLayer(2600, 0.52, 0.92);
  const brightStars = buildStarLayer(1000, 1.05, 0.96);

  // 2. Shared Geometries for Realistic Stars & Ringed Worlds
  const sphereGeo = new THREE.SphereGeometry(1, 32, 24);
  const coronaGeo = new THREE.SphereGeometry(1.3, 24, 18);
  const innerRingGeo = new THREE.RingGeometry(1.42, 2.05, 48);
  innerRingGeo.rotateX(Math.PI / 2.35);
  const outerRingGeo = new THREE.RingGeometry(2.15, 2.72, 48);
  outerRingGeo.rotateX(Math.PI / 2.35);
  const moonGeo = new THREE.SphereGeometry(0.24, 12, 10);

  // Solar flare magnetic prominence loop
  const flareCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.92, 0.2, 0),
    new THREE.Vector3(1.32, 0.45, 0.12),
    new THREE.Vector3(1.35, -0.1, 0.08),
    new THREE.Vector3(0.92, -0.25, 0),
  ]);
  const flareGeo = new THREE.TubeGeometry(flareCurve, 14, 0.045, 6, false);

  // 4-point optical diffraction spike geometry
  const spikeBarGeo = new THREE.PlaneGeometry(4.2, 0.18);

  const ringMats = textures.ringMaps.map((map) => {
    const m = new THREE.MeshBasicMaterial({
      map,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    disposables.push(m);
    return m;
  });

  const moonMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.78,
  });

  disposables.push(
    sphereGeo,
    coronaGeo,
    innerRingGeo,
    outerRingGeo,
    moonGeo,
    flareGeo,
    spikeBarGeo,
    moonMat,
  );

  const configs = [
    {x: -24, y: 11, z: -32, r: 5.2, isStar: true, tex: 0, ring: 0, doubleRing: false, moons: 0, binary: false},
    {x: 26, y: 15, z: -52, r: 6.4, isStar: false, tex: 0, ring: 0, doubleRing: true, moons: 2, binary: false},
    {x: -28, y: 20, z: -74, r: 5.8, isStar: true, tex: 1, ring: 1, doubleRing: false, moons: 0, binary: true},
    {x: 24, y: 9, z: -94, r: 4.8, isStar: false, tex: 1, ring: 1, doubleRing: false, moons: 1, binary: false},
    {x: -22, y: 7, z: -115, r: 4.5, isStar: true, tex: 2, ring: -1, doubleRing: false, moons: 0, binary: false},
    {x: 32, y: 22, z: -136, r: 7.4, isStar: false, tex: 2, ring: 2, doubleRing: true, moons: 2, binary: false},
    {x: -36, y: 26, z: -156, r: 6.2, isStar: true, tex: 3, ring: 2, doubleRing: false, moons: 0, binary: true},
    {x: 20, y: 12, z: -175, r: 4.4, isStar: true, tex: 4, ring: -1, doubleRing: false, moons: 0, binary: false},
    {x: -18, y: 17, z: -192, r: 5.5, isStar: false, tex: 3, ring: 3, doubleRing: true, moons: 1, binary: false},
    {x: 34, y: 8, z: -208, r: 4.9, isStar: false, tex: 4, ring: 1, doubleRing: false, moons: 1, binary: false},
    {x: 0, y: 36, z: -215, r: 9.2, isStar: true, tex: 0, ring: 3, doubleRing: false, moons: 0, binary: false},
  ];

  const starCoronaHexes = [0xfacc15, 0x38bdf8, 0xf97316, 0xd946ef, 0x34d399];

  configs.forEach((cfg, idx) => {
    const group = new THREE.Group();
    const map = cfg.isStar
      ? textures.starMaps[cfg.tex % textures.starMaps.length]
      : textures.planetMaps[cfg.tex % textures.planetMaps.length];

    const mat = new THREE.MeshStandardMaterial({
      map,
      emissive: cfg.isStar ? 0xffffff : 0x1e1b4b,
      emissiveMap: map,
      emissiveIntensity: cfg.isStar ? 1.45 : 0.22,
      roughness: cfg.isStar ? 0.18 : 0.65,
      metalness: 0.05,
    });

    // Animated boiling solar photosphere distortion via onBeforeCompile on stars
    if (cfg.isStar && !isSoftwareGl) {
      const uTime = {value: 0};
      plasmaUniforms.push(uTime);
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uPlasmaTime = uTime;
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>\nuniform float uPlasmaTime;`,
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             float pulse = sin(position.x * 5.0 + uPlasmaTime * 2.4) * cos(position.y * 5.0 - uPlasmaTime * 1.9) * 0.032;
             transformed += normal * pulse;`,
          );
      };
    }

    disposables.push(mat);

    const core = new THREE.Mesh(sphereGeo, mat);
    core.scale.setScalar(cfg.r);
    group.add(core);

    let spikes: THREE.Group | undefined;
    if (cfg.isStar) {
      const coronaHex = starCoronaHexes[cfg.tex % starCoronaHexes.length];
      const coronaMat = new THREE.MeshBasicMaterial({
        color: coronaHex,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const flareMat = new THREE.MeshBasicMaterial({
        color: coronaHex,
        transparent: true,
        opacity: 0.85,
      });
      const spikeMat = new THREE.MeshBasicMaterial({
        color: coronaHex,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      disposables.push(coronaMat, flareMat, spikeMat);

      const corona = new THREE.Mesh(coronaGeo, coronaMat);
      corona.scale.setScalar(cfg.r);
      group.add(corona);

      // 2 Solar Flare Magnetic Prominence Loops erupting from star surface
      for (let f = 0; f < 2; f++) {
        const flare = new THREE.Mesh(flareGeo, flareMat);
        flare.scale.setScalar(cfg.r);
        flare.rotation.y = f * Math.PI + idx;
        flare.rotation.z = f === 0 ? 0.35 : -0.45;
        core.add(flare);
      }

      // Cross-shaped telescope diffraction spikes
      spikes = new THREE.Group();
      const sH = new THREE.Mesh(spikeBarGeo, spikeMat);
      const sV = new THREE.Mesh(spikeBarGeo, spikeMat);
      sV.rotation.z = Math.PI / 2;
      spikes.add(sH, sV);
      spikes.scale.setScalar(cfg.r);
      group.add(spikes);
    }

    let ringA: THREE.Mesh | undefined;
    let ringB: THREE.Mesh | undefined;
    if (cfg.ring >= 0) {
      const rMat = ringMats[cfg.ring % ringMats.length];
      ringA = new THREE.Mesh(innerRingGeo, rMat);
      ringA.scale.setScalar(cfg.r);
      ringA.rotation.z = idx % 2 === 0 ? 0.34 : -0.38;
      group.add(ringA);

      if (cfg.doubleRing) {
        const rMatOuter = ringMats[(cfg.ring + 1) % ringMats.length];
        ringB = new THREE.Mesh(outerRingGeo, rMatOuter);
        ringB.scale.setScalar(cfg.r);
        ringB.rotation.z = ringA.rotation.z;
        group.add(ringB);
      }
    }

    let moonA: THREE.Mesh | undefined;
    let moonB: THREE.Mesh | undefined;
    if (cfg.moons >= 1) {
      moonA = new THREE.Mesh(moonGeo, moonMat);
      moonA.scale.setScalar(cfg.r * 0.45);
      group.add(moonA);
    }
    if (cfg.moons >= 2) {
      moonB = new THREE.Mesh(moonGeo, moonMat);
      moonB.scale.setScalar(cfg.r * 0.32);
      group.add(moonB);
    }

    let companion: THREE.Mesh | undefined;
    if (cfg.binary) {
      const compMat = new THREE.MeshStandardMaterial({
        map: textures.starMaps[(cfg.tex + 2) % textures.starMaps.length],
        emissive: 0xffffff,
        emissiveMap: textures.starMaps[(cfg.tex + 2) % textures.starMaps.length],
        emissiveIntensity: 1.4,
      });
      disposables.push(compMat);
      companion = new THREE.Mesh(sphereGeo, compMat);
      companion.scale.setScalar(cfg.r * 0.42);
      group.add(companion);
    }

    group.position.set(cfg.x, cfg.y, cfg.z);
    parent.add(group);

    bodies.push({
      group,
      core,
      ringA,
      ringB,
      moonA,
      moonB,
      spikes,
      companion,
      rotSpeed: 0.24 + (idx % 4) * 0.1,
      orbitPhase: idx * 1.4,
      baseZ: cfg.z,
    });
  });

  return {
    update: (dt, elapsed, forwardSpeed) => {
      for (const u of plasmaUniforms) {
        u.value = elapsed;
      }
      smallStars.rotation.z += dt * 0.012;
      brightStars.rotation.z -= dt * 0.008;

      const stepZ = forwardSpeed * 0.14 * dt;
      for (const b of bodies) {
        b.core.rotation.y += dt * b.rotSpeed;
        if (b.ringA) b.ringA.rotation.z += dt * 0.06;
        if (b.ringB) b.ringB.rotation.z -= dt * 0.04;
        if (b.spikes) {
          const pulse = 1 + Math.sin(elapsed * 2.5 + b.orbitPhase) * 0.14;
          b.spikes.scale.setScalar(b.core.scale.x * pulse);
        }
        if (b.moonA) {
          const a = elapsed * 1.05 + b.orbitPhase;
          const r = b.core.scale.x * 1.85;
          b.moonA.position.set(Math.cos(a) * r, Math.sin(a * 0.6) * 1.1, Math.sin(a) * r);
        }
        if (b.moonB) {
          const a = -elapsed * 0.72 + b.orbitPhase * 2;
          const r = b.core.scale.x * 2.45;
          b.moonB.position.set(Math.cos(a) * r, Math.cos(a * 0.5) * 1.6, Math.sin(a) * r);
        }
        if (b.companion) {
          const a = elapsed * 0.9 + b.orbitPhase;
          const r = b.core.scale.x * 2.25;
          b.companion.position.set(Math.cos(a) * r, Math.sin(a * 0.7) * 2.2, Math.sin(a) * r);
        }

        b.group.position.z += stepZ;
        if (b.group.position.z > 18) b.group.position.z -= 215;
      }
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
