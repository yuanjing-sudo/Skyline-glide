import * as THREE from 'three';

export interface NightCityTextures {
  roadColorMap: THREE.CanvasTexture;
  roadRoughnessMap: THREE.CanvasTexture;
  apartmentMaps: THREE.CanvasTexture[];
  apartmentEmissiveMaps: THREE.CanvasTexture[];
  brickNormalMap: THREE.CanvasTexture;
  awningMaps: THREE.CanvasTexture[];
  lanternMap: THREE.CanvasTexture;
  shopSignMaps: THREE.CanvasTexture[];
  vendingMap: THREE.CanvasTexture;
  moonMap: THREE.CanvasTexture;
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

function buildNightRoadPair(renderer: THREE.WebGLRenderer): {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const [cColor, ctxC] = makeCanvas(512, 512);
  const [cRough, ctxR] = makeCanvas(512, 512);

  ctxC.fillStyle = '#121622';
  ctxC.fillRect(0, 0, 512, 512);
  ctxR.fillStyle = '#b4b4b4';
  ctxR.fillRect(0, 0, 512, 512);

  // Subtle asphalt pebble noise
  for (let i = 0; i < 1600; i++) {
    const x = (i * 173 + 29) % 512;
    const y = (i * 271 + 43) % 512;
    ctxC.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.24)';
    ctxC.fillRect(x, y, 2, 2);
  }

  // Cobblestone tiled market sidewalks on left and right edges
  for (let y = 0; y < 512; y += 32) {
    const off = ((y / 32) % 2) * 12;
    for (let x = 0; x < 42; x += 20) {
      ctxC.fillStyle = (x + y) % 64 === 0 ? '#2a3247' : '#232a3d';
      ctxC.fillRect(x + (off % 8), y + 2, 18, 28);
      ctxC.fillRect(470 + x - (off % 8), y + 2, 18, 28);
    }
  }

  // Painted street curb amber reflectors
  for (let y = 12; y < 512; y += 64) {
    ctxC.fillStyle = '#f59e0b';
    ctxC.fillRect(40, y, 6, 28);
    ctxC.fillRect(466, y, 6, 28);
  }

  // Rain puddles reflecting warm neon signs (glossy low roughness!)
  const puddles = [
    {x: 138, y: 120, rx: 32, ry: 48, tint: 'rgba(245, 158, 11, 0.22)'},
    {x: 348, y: 280, rx: 38, ry: 55, tint: 'rgba(45, 212, 191, 0.20)'},
    {x: 242, y: 410, rx: 28, ry: 42, tint: 'rgba(251, 113, 133, 0.18)'},
  ];
  for (const p of puddles) {
    ctxC.fillStyle = p.tint;
    ctxC.beginPath();
    ctxC.ellipse(p.x, p.y, p.rx, p.ry, 0.2, 0, Math.PI * 2);
    ctxC.fill();

    ctxR.fillStyle = '#1a1a1a';
    ctxR.beginPath();
    ctxR.ellipse(p.x, p.y, p.rx, p.ry, 0.2, 0, Math.PI * 2);
    ctxR.fill();
  }

  // Manhole iron cover
  ctxC.fillStyle = '#2d3548';
  ctxC.beginPath();
  ctxC.arc(256, 175, 22, 0, Math.PI * 2);
  ctxC.fill();
  ctxC.strokeStyle = '#111827';
  ctxC.lineWidth = 3;
  ctxC.stroke();

  // Warm painted pedestrian lane dashes
  const div1 = 44 + 424 / 3;
  const div2 = 44 + (424 * 2) / 3;
  ctxC.fillStyle = '#fbbf24';
  for (let y = 0; y < 512; y += 64) {
    ctxC.fillRect(div1 - 3, y + 10, 6, 34);
    ctxC.fillRect(div2 - 3, y + 10, 6, 34);
  }

  // Crisp painted crosswalk bars at tile seam
  ctxC.fillStyle = 'rgba(248, 250, 252, 0.26)';
  for (let x = 60; x < 452; x += 48) {
    ctxC.fillRect(x, 4, 28, 34);
  }

  return {
    colorMap: finalizeTexture(cColor, renderer, true),
    roughnessMap: finalizeTexture(cRough, renderer, false),
  };
}

function buildApartmentPair(
  renderer: THREE.WebGLRenderer,
  variant: number,
): {colorMap: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture} {
  const [cColor, ctxC] = makeCanvas(512, 1024);
  const [cEmis, ctxE] = makeCanvas(512, 1024);

  const brickPalettes = [
    '#2a2229',
    '#202738',
    '#2f2521',
    '#1e2b2f',
    '#282334',
    '#252a30',
  ];
  const mortarColors = [
    'rgba(0,0,0,0.28)',
    'rgba(255,255,255,0.04)',
    'rgba(0,0,0,0.3)',
    'rgba(255,255,255,0.03)',
    'rgba(0,0,0,0.25)',
    'rgba(255,255,255,0.04)',
  ];
  const warmGlows = ['#fef08a', '#fbbf24', '#fed7aa', '#5eead4', '#fda4af'];

  ctxC.fillStyle = brickPalettes[variant % brickPalettes.length];
  ctxC.fillRect(0, 0, 512, 1024);
  ctxE.fillStyle = '#000000';
  ctxE.fillRect(0, 0, 512, 1024);

  // Fine brick courses
  ctxC.fillStyle = mortarColors[variant % mortarColors.length];
  for (let y = 0; y < 860; y += 22) {
    ctxC.fillRect(0, y, 512, 2);
  }

  // Stone ledge cornices every 2 floors
  for (let y = 140; y < 860; y += 140) {
    ctxC.fillStyle = '#151926';
    ctxC.fillRect(0, y, 512, 14);
    ctxC.fillStyle = 'rgba(255,255,255,0.08)';
    ctxC.fillRect(0, y + 14, 512, 3);
  }

  // Apartment windows with blinds, warm curtains, and lit/unlit variety
  for (let row = 0; row < 11; row++) {
    const wy = 44 + row * 74;
    for (let col = 0; col < 5; col++) {
      const wx = 26 + col * 94;
      const hash = (row * 29 + col * 17 + variant * 13) % 13;
      const lit = hash > 3;

      // Exterior stone lintel + sill
      ctxC.fillStyle = '#141824';
      ctxC.fillRect(wx - 4, wy - 6, 62, 54);

      if (lit) {
        const wCol = warmGlows[(row + col + variant) % warmGlows.length];
        ctxC.fillStyle = wCol;
        ctxC.fillRect(wx, wy, 54, 42);

        // Window muntin crossbars + half-drawn blinds
        ctxC.fillStyle = '#1e2436';
        ctxC.fillRect(wx + 25, wy, 4, 42);
        ctxC.fillRect(wx, wy + 20, 54, 3);
        if (hash > 9) {
          ctxC.fillStyle = 'rgba(20, 24, 36, 0.55)';
          ctxC.fillRect(wx, wy, 54, 16);
        }

        ctxE.fillStyle = wCol;
        ctxE.globalAlpha = hash > 10 ? 0.85 : 0.62;
        ctxE.fillRect(wx, wy, 54, 42);
        ctxE.globalAlpha = 1;
        ctxE.fillStyle = '#000000';
        ctxE.fillRect(wx + 25, wy, 4, 42);
        ctxE.fillRect(wx, wy + 20, 54, 3);
      } else {
        ctxC.fillStyle = '#0c101b';
        ctxC.fillRect(wx, wy, 54, 42);
        ctxC.fillStyle = 'rgba(148, 163, 184, 0.14)';
        ctxC.fillRect(wx + 4, wy + 4, 18, 14);
      }
    }
  }

  // Ground-floor night market storefront glass & warm interior
  ctxC.fillStyle = '#111622';
  ctxC.fillRect(0, 864, 512, 160);
  const shopGlow = variant % 2 === 0 ? '#fde68a' : '#fed7aa';
  ctxC.fillStyle = shopGlow;
  ctxC.fillRect(22, 888, 468, 118);
  ctxE.fillStyle = shopGlow;
  ctxE.globalAlpha = 0.88;
  ctxE.fillRect(22, 888, 468, 118);
  ctxE.globalAlpha = 1;

  // Storefront display window mullions + silhouettes
  ctxC.fillStyle = '#181e2c';
  ctxC.fillRect(170, 888, 12, 118);
  ctxC.fillRect(334, 888, 12, 118);
  ctxC.fillRect(22, 962, 468, 44);
  ctxE.fillStyle = '#000000';
  ctxE.fillRect(170, 888, 12, 118);
  ctxE.fillRect(334, 888, 12, 118);
  ctxE.fillRect(22, 962, 468, 44);

  return {
    colorMap: finalizeTexture(cColor, renderer, true),
    emissiveMap: finalizeTexture(cEmis, renderer, true),
  };
}

function buildBrickNormalMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = 'rgb(128,128,255)';
  ctx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 16; row++) {
    const y = row * 16;
    ctx.fillStyle = 'rgb(128,175,255)';
    ctx.fillRect(0, y, 256, 2);
    ctx.fillStyle = 'rgb(128,82,255)';
    ctx.fillRect(0, y + 14, 256, 2);

    const off = (row % 2) * 16;
    for (let x = off; x < 256; x += 32) {
      ctx.fillStyle = 'rgb(175,128,255)';
      ctx.fillRect(x, y, 2, 16);
    }
  }
  return finalizeTexture(c, renderer, false, 2, 4);
}

function buildAwningTexture(
  renderer: THREE.WebGLRenderer,
  c1: string,
  c2: string,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? c1 : c2;
    ctx.fillRect(x, 0, 32, 128);
  }
  // Scalloped trim bottom bar
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 112, 256, 16);
  return finalizeTexture(c, renderer, true);
}

function buildLanternMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#dc2626');
  g.addColorStop(0.5, '#f97316');
  g.addColorStop(1, '#dc2626');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);

  // Horizontal bamboo lantern ribs
  ctx.strokeStyle = 'rgba(69, 10, 10, 0.55)';
  ctx.lineWidth = 3;
  for (let y = 14; y < 120; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }
  return finalizeTexture(c, renderer, true);
}

function buildShopSignMap(
  renderer: THREE.WebGLRenderer,
  variant: number,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 96);
  const bg = ['#7f1d1d', '#134e4a', '#78350f', '#4c1d95', '#1e3a8a', '#831843'];
  const fg = ['#fef08a', '#5eead4', '#fde68a', '#f0abfc', '#93c5fd', '#fbcfe8'];
  const labels = [
    'FRESH FRUIT',
    'NIGHT RAMEN',
    '24H MARKET',
    'JUICE BAR',
    'ARCADE CLUB',
    'SWEET MELON',
  ];

  ctx.fillStyle = bg[variant % bg.length];
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = fg[variant % fg.length];
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 244, 84);

  ctx.fillStyle = fg[variant % fg.length];
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(labels[variant % labels.length], 128, 58);

  return finalizeTexture(c, renderer, true);
}

function buildVendingMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(10, 14, 108, 128);

  // Rows of colorful beverage cans
  const canColors = ['#ef4444', '#facc15', '#38bdf8', '#4ade80', '#f472b6'];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      ctx.fillStyle = canColors[(row + col) % canColors.length];
      ctx.fillRect(16 + col * 20, 22 + row * 28, 14, 20);
    }
  }
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(18, 160, 92, 22);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(18, 198, 92, 34);
  return finalizeTexture(c, renderer, true);
}

function buildMoonMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 120);
  grad.addColorStop(0, '#fef9c3');
  grad.addColorStop(0.75, '#fde68a');
  grad.addColorStop(1, '#fbbf24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle lunar maria craters
  ctx.fillStyle = 'rgba(180, 83, 9, 0.14)';
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.arc((i * 47 + 30) % 210 + 20, (i * 71 + 40) % 210 + 20, 8 + (i % 14), 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, renderer, true);
}

export function createNightCityTextures(
  renderer: THREE.WebGLRenderer,
): NightCityTextures {
  const roadPair = buildNightRoadPair(renderer);
  const apartmentMaps: THREE.CanvasTexture[] = [];
  const apartmentEmissiveMaps: THREE.CanvasTexture[] = [];
  for (let i = 0; i < 6; i++) {
    const pair = buildApartmentPair(renderer, i);
    apartmentMaps.push(pair.colorMap);
    apartmentEmissiveMaps.push(pair.emissiveMap);
  }
  const brickNormalMap = buildBrickNormalMap(renderer);
  const awningMaps = [
    buildAwningTexture(renderer, '#dc2626', '#fef3c7'),
    buildAwningTexture(renderer, '#0d9488', '#f0fdfa'),
    buildAwningTexture(renderer, '#d97706', '#fffbeb'),
    buildAwningTexture(renderer, '#7c3aed', '#f5f3ff'),
  ];
  const lanternMap = buildLanternMap(renderer);
  const shopSignMaps = [0, 1, 2, 3, 4, 5].map((v) =>
    buildShopSignMap(renderer, v),
  );
  const vendingMap = buildVendingMap(renderer);
  const moonMap = buildMoonMap(renderer);

  return {
    roadColorMap: roadPair.colorMap,
    roadRoughnessMap: roadPair.roughnessMap,
    apartmentMaps,
    apartmentEmissiveMaps,
    brickNormalMap,
    awningMaps,
    lanternMap,
    shopSignMaps,
    vendingMap,
    moonMap,
    dispose: () => {
      roadPair.colorMap.dispose();
      roadPair.roughnessMap.dispose();
      apartmentMaps.forEach((m) => m.dispose());
      apartmentEmissiveMaps.forEach((m) => m.dispose());
      brickNormalMap.dispose();
      awningMaps.forEach((m) => m.dispose());
      lanternMap.dispose();
      shopSignMaps.forEach((m) => m.dispose());
      vendingMap.dispose();
      moonMap.dispose();
    },
  };
}
