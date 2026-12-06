import * as THREE from 'three';

export interface GalaxyTextures {
  roadMap: THREE.CanvasTexture;
  starMaps: THREE.CanvasTexture[];
  planetMaps: THREE.CanvasTexture[];
  ringMaps: THREE.CanvasTexture[];
  nebulaMaps: THREE.CanvasTexture[];
  meteorRockMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(
  w: number,
  h: number,
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  renderer: THREE.WebGLRenderer,
  isColor: boolean,
  rx = 1,
  ry = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

function buildGalaxyRoadMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#060718';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle nebula river backdrop
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  g.addColorStop(0.5, 'rgba(139, 92, 246, 0.24)');
  g.addColorStop(1, 'rgba(250, 204, 21, 0.20)');
  ctx.fillStyle = g;
  ctx.fillRect(28, 0, 456, 512);

  // Glowing golden constellation bridge lines & stepping star bursts
  for (let lane = 0; lane < 3; lane++) {
    const cx = 36 + (440 * (lane + 0.5)) / 3;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, 512);
    ctx.stroke();

    for (let y = 42; y < 512; y += 128) {
      const rg = ctx.createRadialGradient(cx, y, 2, cx, y, 24);
      rg.addColorStop(0, '#fef9c3');
      rg.addColorStop(0.45, 'rgba(250, 204, 21, 0.55)');
      rg.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, y, 24, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sparkling cosmic stardust speckles
  for (let i = 0; i < 320; i++) {
    const x = (i * 197 + 23) % 512;
    const y = (i * 331 + 19) % 512;
    ctx.fillStyle = i % 4 === 0 ? '#fde047' : i % 3 === 0 ? '#93c5fd' : '#e9d5ff';
    ctx.fillRect(x, y, 2.5, 2.5);
  }

  return finalizeTexture(c, renderer, true);
}

function buildStarPhotosphereMap(
  renderer: THREE.WebGLRenderer,
  stops: [string, string, string],
  granuleColor: string,
  spotColor: string,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, stops[0]);
  g.addColorStop(0.5, stops[1]);
  g.addColorStop(1, stops[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Solar granulation plasma cells
  for (let i = 0; i < 220; i++) {
    const x = (i * 73 + 19) % 512;
    const y = (i * 47 + 11) % 256;
    const r = 4 + (i % 12);
    ctx.fillStyle = granuleColor;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Magnetic sunspot active regions
  for (let s = 0; s < 9; s++) {
    const sx = 40 + ((s * 59) % 440);
    const sy = 54 + ((s * 43) % 140);
    ctx.fillStyle = spotColor;
    ctx.beginPath();
    ctx.arc(sx, sy, 5 + (s % 5), 0, Math.PI * 2);
    ctx.fill();
  }

  // Bright plasma flare filaments
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  for (let f = 0; f < 10; f++) {
    const fx = (f * 61) % 480;
    const fy = 40 + (f * 37) % 176;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(fx + 22, fy - 18, fx + 44, fy + 6);
    ctx.stroke();
  }

  return finalizeTexture(c, renderer, true);
}

function buildPlanetSurfaceMap(
  renderer: THREE.WebGLRenderer,
  bands: string[],
  stormHex: string,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  bands.forEach((hex, idx) => {
    g.addColorStop(idx / Math.max(1, bands.length - 1), hex);
  });
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Turbulent zonal jet streams
  for (let y = 12; y < 244; y += 14) {
    ctx.fillStyle = y % 28 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.04 + y * 0.2) * 4);
    }
    ctx.lineTo(512, y + 6);
    ctx.lineTo(0, y + 6);
    ctx.closePath();
    ctx.fill();
  }

  // Great swirling anticyclone storm oval
  ctx.fillStyle = stormHex;
  ctx.beginPath();
  ctx.ellipse(260, 148, 34, 18, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.38)';
  ctx.lineWidth = 3;
  ctx.stroke();

  return finalizeTexture(c, renderer, true);
}

function buildPlanetaryRingMap(
  renderer: THREE.WebGLRenderer,
  rgb: string,
  gapAt: number,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 32);
  ctx.clearRect(0, 0, 512, 32);
  for (let x = 0; x < 512; x += 4) {
    const t = x / 512;
    const envelope = Math.sin(t * Math.PI);
    const cassiniGap = Math.abs(t - gapAt) < 0.06 ? 0.05 : 1.0;
    const ripple = 0.45 + 0.45 * Math.sin(x * 0.24) + 0.1 * Math.cos(x * 0.75);
    const alpha = Math.max(0.02, Math.min(0.95, envelope * cassiniGap * ripple));
    ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(2)})`;
    ctx.fillRect(x, 0, 4, 32);
  }
  return finalizeTexture(c, renderer, true);
}

function buildNebulaCloudMap(
  renderer: THREE.WebGLRenderer,
  innerRgba: string,
  outerRgba: string,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  for (let i = 0; i < 14; i++) {
    const cx = 64 + ((i * 37) % 128);
    const cy = 64 + ((i * 53) % 128);
    const r = 36 + (i % 4) * 18;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    g.addColorStop(0, i % 2 === 0 ? innerRgba : outerRgba);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, renderer, true);
}

function buildMeteorRockMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  // Intentionally dark, dull charcoal-basalt rock (NOT bright!)
  ctx.fillStyle = '#363230';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 240; i++) {
    const x = (i * 59 + 13) % 256;
    const y = (i * 83 + 29) % 256;
    const r = 3 + (i % 10);
    ctx.fillStyle = i % 3 === 0 ? '#272322' : i % 2 === 0 ? '#453f3c' : '#2e2a28';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, renderer, true);
}

export function createGalaxyTextures(
  renderer: THREE.WebGLRenderer,
): GalaxyTextures {
  const roadMap = buildGalaxyRoadMap(renderer);

  const starMaps = [
    buildStarPhotosphereMap(
      renderer,
      ['#fef9c3', '#f59e0b', '#ea580c'],
      'rgba(255,255,220,0.28)',
      'rgba(124,45,18,0.45)',
    ), // Golden G-Type Sun
    buildStarPhotosphereMap(
      renderer,
      ['#f0f9ff', '#38bdf8', '#1d4ed8'],
      'rgba(224,242,254,0.34)',
      'rgba(30,58,138,0.4)',
    ), // Blue O-Type Hypergiant
    buildStarPhotosphereMap(
      renderer,
      ['#fed7aa', '#ef4444', '#7f1d1d'],
      'rgba(254,202,202,0.25)',
      'rgba(69,10,10,0.52)',
    ), // Crimson Red Supergiant
    buildStarPhotosphereMap(
      renderer,
      ['#ffffff', '#e9d5ff', '#9333ea'],
      'rgba(250,245,255,0.36)',
      'rgba(88,28,135,0.42)',
    ), // Diamond Violet Magnetar
    buildStarPhotosphereMap(
      renderer,
      ['#ecfdf5', '#34d399', '#065f46'],
      'rgba(209,250,229,0.3)',
      'rgba(6,78,59,0.45)',
    ), // Emerald Pulsar Star
  ];

  const planetMaps = [
    buildPlanetSurfaceMap(
      renderer,
      ['#fef3c7', '#d97706', '#78350f', '#b45309', '#fef08a'],
      'rgba(234, 88, 12, 0.72)',
    ), // Saturnian Amber Gas Giant
    buildPlanetSurfaceMap(
      renderer,
      ['#e0f2fe', '#0284c7', '#1e3a8a', '#0ea5e9', '#bae6fd'],
      'rgba(12, 74, 110, 0.75)',
    ), // Neptune Ice Giant
    buildPlanetSurfaceMap(
      renderer,
      ['#f3e8ff', '#9333ea', '#312e81', '#7e22ce', '#ddd6fe'],
      'rgba(217, 70, 239, 0.68)',
    ), // Amethyst Exoplanet
    buildPlanetSurfaceMap(
      renderer,
      ['#ffe4e6', '#e11d48', '#4c0519', '#be123c', '#fecdd3'],
      'rgba(251, 113, 133, 0.7)',
    ), // Rose Crimson Giant
    buildPlanetSurfaceMap(
      renderer,
      ['#ecfeff', '#0d9488', '#134e4a', '#14b8a6', '#99f6e4'],
      'rgba(45, 212, 191, 0.65)',
    ), // Teal Ocean World
  ];

  const ringMaps = [
    buildPlanetaryRingMap(renderer, '253, 224, 71', 0.62), // Golden Ice Rings
    buildPlanetaryRingMap(renderer, '147, 197, 253', 0.48), // Sapphire Ice Rings
    buildPlanetaryRingMap(renderer, '240, 171, 252', 0.55), // Violet Crystal Rings
    buildPlanetaryRingMap(renderer, '251, 146, 60', 0.7), // Accretion Plasma Rings
  ];

  const nebulaMaps = [
    buildNebulaCloudMap(
      renderer,
      'rgba(56, 189, 248, 0.36)',
      'rgba(168, 85, 247, 0.28)',
    ),
    buildNebulaCloudMap(
      renderer,
      'rgba(250, 204, 21, 0.30)',
      'rgba(244, 114, 182, 0.28)',
    ),
    buildNebulaCloudMap(
      renderer,
      'rgba(45, 212, 191, 0.32)',
      'rgba(99, 102, 241, 0.30)',
    ),
  ];

  const meteorRockMap = buildMeteorRockMap(renderer);

  return {
    roadMap,
    starMaps,
    planetMaps,
    ringMaps,
    nebulaMaps,
    meteorRockMap,
    dispose: () => {
      roadMap.dispose();
      starMaps.forEach((m) => m.dispose());
      planetMaps.forEach((m) => m.dispose());
      ringMaps.forEach((m) => m.dispose());
      nebulaMaps.forEach((m) => m.dispose());
      meteorRockMap.dispose();
    },
  };
}
