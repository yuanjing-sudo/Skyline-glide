import * as THREE from 'three';

export interface BiomeTextureBundle {
  nightCityDeckMap: THREE.CanvasTexture;
  sewerDeckMap: THREE.CanvasTexture;
  galaxyDeckMap: THREE.CanvasTexture;
  meadowDeckMap: THREE.CanvasTexture;
  nightApartmentMaps: THREE.CanvasTexture[];
  sewerBrickMap: THREE.CanvasTexture;
  treeBarkMap: THREE.CanvasTexture;
  planetMaps: THREE.CanvasTexture[];
  planetRingMap: THREE.CanvasTexture;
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

function toTex(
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

function createNightCityRoad(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#141928';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle wet cobblestone / night asphalt grain
  for (let i = 0; i < 900; i++) {
    const x = (i * 173 + 19) % 512;
    const y = (i * 271 + 41) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, y, 3, 3);
  }

  // Warm sidewalk stone curbs
  ctx.fillStyle = '#252b3d';
  ctx.fillRect(0, 0, 34, 512);
  ctx.fillRect(478, 0, 34, 512);

  // Warm streetlamp curb reflectors
  ctx.fillStyle = '#f59e0b';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(28, y, 6, 22);
    ctx.fillRect(478, y, 6, 22);
  }

  // Lane dividers (warm painted amber dashes)
  const div1 = 34 + 444 / 3;
  const div2 = 34 + (444 * 2) / 3;
  ctx.fillStyle = '#fbbf24';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(div1 - 3, y + 8, 5, 32);
    ctx.fillRect(div2 - 3, y + 8, 5, 32);
  }

  return toTex(c, renderer, true);
}

function createSewerRoad(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#13201b';
  ctx.fillRect(0, 0, 512, 512);

  // Mossy stone slabs
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      ctx.fillStyle =
        ((x + y) / 64) % 2 === 0 ? 'rgba(34,197,94,0.06)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(x + 2, y + 2, 60, 60);
    }
  }

  // Side glowing slime drainage trenches
  const gLeft = ctx.createLinearGradient(0, 0, 46, 0);
  gLeft.addColorStop(0, '#16a34a');
  gLeft.addColorStop(0.6, '#22c55e');
  gLeft.addColorStop(1, '#13201b');
  ctx.fillStyle = gLeft;
  ctx.fillRect(0, 0, 46, 512);

  const gRight = ctx.createLinearGradient(466, 0, 512, 0);
  gRight.addColorStop(0, '#13201b');
  gRight.addColorStop(0.4, '#22c55e');
  gRight.addColorStop(1, '#16a34a');
  ctx.fillStyle = gRight;
  ctx.fillRect(466, 0, 46, 512);

  // Metallic drainage grates down the lane centers
  for (let lane = 0; lane < 3; lane++) {
    const cx = 46 + (420 * (lane + 0.5)) / 3;
    ctx.fillStyle = '#1e2924';
    ctx.fillRect(cx - 26, 0, 52, 512);
    ctx.fillStyle = '#0b1410';
    for (let y = 12; y < 512; y += 24) {
      ctx.fillRect(cx - 18, y, 36, 8);
    }
  }

  return toTex(c, renderer, true);
}

function createGalaxyRoad(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#070a1c';
  ctx.fillRect(0, 0, 512, 512);

  // Cosmic nebula ribbon gradient
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  grad.addColorStop(0.5, 'rgba(129, 140, 248, 0.26)');
  grad.addColorStop(1, 'rgba(250, 204, 21, 0.18)');
  ctx.fillStyle = grad;
  ctx.fillRect(24, 0, 464, 512);

  // Glowing golden star-path lanes & stardust speckles
  for (let i = 0; i < 240; i++) {
    const x = (i * 197 + 43) % 512;
    const y = (i * 331 + 17) % 512;
    ctx.fillStyle = i % 5 === 0 ? '#fde047' : '#bae6fd';
    ctx.fillRect(x, y, 3, 3);
  }

  for (let lane = 0; lane < 3; lane++) {
    const cx = 36 + (440 * (lane + 0.5)) / 3;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, 512);
    ctx.stroke();

    for (let y = 40; y < 512; y += 128) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
      ctx.beginPath();
      ctx.arc(cx, y, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return toTex(c, renderer, true);
}

function createMeadowRoad(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#1f4a28';
  ctx.fillRect(0, 0, 512, 512);

  // Grass tufts on left & right shoulders
  for (let i = 0; i < 500; i++) {
    const x = (i * 139 + 11) % 512;
    const y = (i * 257 + 23) % 512;
    ctx.fillStyle = i % 3 === 0 ? '#34d399' : '#166534';
    ctx.fillRect(x, y, 4, 8);
  }

  // Warm garden stone trail down the center lanes
  ctx.fillStyle = '#47433c';
  ctx.fillRect(44, 0, 424, 512);
  for (let y = 0; y < 512; y += 48) {
    for (let lane = 0; lane < 3; lane++) {
      const cx = 44 + (424 * (lane + 0.5)) / 3;
      ctx.fillStyle = (lane + y / 48) % 2 === 0 ? '#655f55' : '#575249';
      ctx.beginPath();
      ctx.roundRect(cx - 48, y + 4, 96, 38, 10);
      ctx.fill();
    }
  }

  // Pink & purple flower petals scattered on grass shoulders
  const petalColors = ['#f472b6', '#c084fc', '#f9a8d4', '#a855f7'];
  for (let i = 0; i < 80; i++) {
    const side = i % 2 === 0 ? 18 : 488;
    const x = side + ((i * 19) % 18) - 9;
    const y = (i * 47) % 512;
    ctx.fillStyle = petalColors[i % petalColors.length];
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return toTex(c, renderer, true);
}

function createNightApartmentFacade(
  renderer: THREE.WebGLRenderer,
  variant: number,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  const wallPalettes = ['#232738', '#2a222b', '#1e2935'];
  const windowColors = ['#fde68a', '#fbbf24', '#5eead4'];

  ctx.fillStyle = wallPalettes[variant % wallPalettes.length];
  ctx.fillRect(0, 0, 256, 512);

  // Brick/mortar horizontal courses
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < 512; y += 24) {
    ctx.fillRect(0, y, 256, 2);
  }

  // Warm lit apartment windows
  for (let row = 1; row < 12; row++) {
    for (let col = 0; col < 5; col++) {
      const hash = (row * 17 + col * 11 + variant * 7) % 10;
      const lit = hash > 2;
      ctx.fillStyle = lit
        ? windowColors[(row + col + variant) % windowColors.length]
        : '#111521';
      ctx.fillRect(20 + col * 46, row * 36 + 10, 26, 22);
    }
  }

  // Ground-floor night market awning & warm shop window
  ctx.fillStyle = variant === 0 ? '#ef4444' : variant === 1 ? '#0d9488' : '#d97706';
  ctx.fillRect(8, 434, 240, 22);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(16, 458, 224, 46);

  return toTex(c, renderer, true);
}

function createSewerBrickMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#18241d';
  ctx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      ctx.fillStyle = (row + col) % 3 === 0 ? '#23382b' : '#1b2c22';
      ctx.fillRect(col * 64 + off + 3, row * 32 + 3, 58, 26);
    }
  }

  // Vertical glowing slime drips
  ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
  for (let i = 0; i < 6; i++) {
    const x = 18 + i * 42;
    ctx.fillRect(x, 0, 7, 110 + (i % 3) * 45);
  }

  return toTex(c, renderer, true, 2, 2);
}

function createTreeBarkMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#4a3525';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 90; i++) {
    const x = (i * 37) % 256;
    const w = 4 + (i % 8);
    ctx.fillStyle = i % 2 === 0 ? '#362417' : '#5e4431';
    ctx.fillRect(x, 0, w, 256);
  }
  // Subtle emerald moss patches
  ctx.fillStyle = 'rgba(52, 211, 153, 0.32)';
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.arc((i * 53) % 256, (i * 89) % 256, 12 + (i % 10), 0, Math.PI * 2);
    ctx.fill();
  }

  return toTex(c, renderer, true);
}

function createPlanetSurfaceMap(
  renderer: THREE.WebGLRenderer,
  palette: [string, string, string],
  isStar: boolean,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, palette[0]);
  grad.addColorStop(0.5, palette[1]);
  grad.addColorStop(1, palette[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  if (isStar) {
    // Solar granulation & flare bands
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      ctx.arc((i * 41) % 256, (i * 29) % 128, 4 + (i % 7), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Atmospheric cloud/gas giant bands
    for (let y = 8; y < 120; y += 12) {
      ctx.fillStyle = y % 24 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)';
      ctx.fillRect(0, y, 256, 5);
    }
  }

  return toTex(c, renderer, true);
}

function createPlanetRingMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 32);
  ctx.clearRect(0, 0, 256, 32);
  for (let x = 0; x < 256; x += 6) {
    const alpha = Math.sin((x / 256) * Math.PI) * (x % 12 === 0 ? 0.78 : 0.35);
    ctx.fillStyle = `rgba(226, 232, 240, ${Math.max(0.08, alpha)})`;
    ctx.fillRect(x, 0, 4, 32);
  }
  return toTex(c, renderer, true);
}

export function createBiomeTextureBundle(
  renderer: THREE.WebGLRenderer,
): BiomeTextureBundle {
  const nightCityDeckMap = createNightCityRoad(renderer);
  const sewerDeckMap = createSewerRoad(renderer);
  const galaxyDeckMap = createGalaxyRoad(renderer);
  const meadowDeckMap = createMeadowRoad(renderer);
  const nightApartmentMaps = [0, 1, 2].map((v) =>
    createNightApartmentFacade(renderer, v),
  );
  const sewerBrickMap = createSewerBrickMap(renderer);
  const treeBarkMap = createTreeBarkMap(renderer);

  const planetMaps = [
    createPlanetSurfaceMap(renderer, ['#fef08a', '#f59e0b', '#ea580c'], true), // Golden Star
    createPlanetSurfaceMap(renderer, ['#e0f2fe', '#38bdf8', '#1d4ed8'], true), // Blue Supergiant
    createPlanetSurfaceMap(renderer, ['#fed7aa', '#d97706', '#78350f'], false), // Ringed Gas Giant
    createPlanetSurfaceMap(renderer, ['#c4b5fd', '#7c3aed', '#312e81'], false), // Violet Exoplanet
    createPlanetSurfaceMap(renderer, ['#fecaca', '#ef4444', '#7f1d1d'], true), // Crimson Red Star
  ];
  const planetRingMap = createPlanetRingMap(renderer);

  return {
    nightCityDeckMap,
    sewerDeckMap,
    galaxyDeckMap,
    meadowDeckMap,
    nightApartmentMaps,
    sewerBrickMap,
    treeBarkMap,
    planetMaps,
    planetRingMap,
    dispose: () => {
      nightCityDeckMap.dispose();
      sewerDeckMap.dispose();
      galaxyDeckMap.dispose();
      meadowDeckMap.dispose();
      nightApartmentMaps.forEach((m) => m.dispose());
      sewerBrickMap.dispose();
      treeBarkMap.dispose();
      planetMaps.forEach((m) => m.dispose());
      planetRingMap.dispose();
    },
  };
}
