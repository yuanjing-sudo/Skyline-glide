import * as THREE from 'three';

export interface CyberBiomeTextures {
  facadeMaps: THREE.CanvasTexture[];
  facadeEmissiveMaps: THREE.CanvasTexture[];
  facadeNormalMap: THREE.CanvasTexture;
  metalCladdingMap: THREE.CanvasTexture;
  metalRoughnessMap: THREE.CanvasTexture;
  holoBillboardMaps: THREE.CanvasTexture[];
  helipadMap: THREE.CanvasTexture;
  skybridgeTubeMap: THREE.CanvasTexture;
  conduitStripMap: THREE.CanvasTexture;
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

function buildFacadePair(
  renderer: THREE.WebGLRenderer,
  archetype: number,
): {colorMap: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture} {
  const [cColor, ctxC] = makeCanvas(512, 1024);
  const [cEmis, ctxE] = makeCanvas(512, 1024);

  const wallBases = [
    '#0b1324',
    '#101528',
    '#0c1a24',
    '#161228',
    '#0d1820',
    '#141624',
  ];
  const primaryNeons = [
    '#22d3ee',
    '#f59e0b',
    '#38bdf8',
    '#e879f9',
    '#34d399',
    '#fb7185',
  ];
  const secondaryNeons = [
    '#f59e0b',
    '#06b6d4',
    '#a855f7',
    '#38bdf8',
    '#facc15',
    '#2dd4bf',
  ];

  const baseHex = wallBases[archetype % wallBases.length];
  const neonA = primaryNeons[archetype % primaryNeons.length];
  const neonB = secondaryNeons[archetype % secondaryNeons.length];

  ctxC.fillStyle = baseHex;
  ctxC.fillRect(0, 0, 512, 1024);
  ctxE.fillStyle = '#000000';
  ctxE.fillRect(0, 0, 512, 1024);

  // Architectural vertical structural ribs & mullions
  for (let x = 0; x < 512; x += 64) {
    ctxC.fillStyle = '#060a14';
    ctxC.fillRect(x, 0, 8, 1024);
    ctxC.fillStyle = 'rgba(255,255,255,0.05)';
    ctxC.fillRect(x + 8, 0, 3, 1024);
  }

  // Horizontal mechanical floor bands every 8 stories
  for (let y = 0; y < 1024; y += 256) {
    ctxC.fillStyle = '#070b13';
    ctxC.fillRect(0, y, 512, 26);
    ctxC.fillStyle = '#1e293b';
    for (let vx = 14; vx < 500; vx += 24) {
      ctxC.fillRect(vx, y + 6, 14, 14);
    }
    // Glowing perimeter trim band
    ctxC.fillStyle = neonA;
    ctxC.fillRect(0, y + 24, 512, 3);
    ctxE.fillStyle = neonA;
    ctxE.fillRect(0, y + 24, 512, 3);
  }

  // Archetype-specific window matrices & circuit traces
  if (archetype === 0) {
    // Hex-mesh glass curtain wall + vertical server telemetry bars
    for (let row = 0; row < 32; row++) {
      if (row % 8 === 0) continue;
      for (let col = 0; col < 16; col++) {
        const hash = (row * 31 + col * 17 + archetype * 13) % 19;
        const lit = hash > 5;
        const wx = 12 + col * 31;
        const wy = row * 32 + 6;
        if (lit) {
          const isAccent = hash > 15;
          const fill = isAccent ? neonB : '#bae6fd';
          ctxC.fillStyle = fill;
          ctxC.fillRect(wx, wy, 20, 18);
          ctxE.fillStyle = fill;
          ctxE.globalAlpha = isAccent ? 0.9 : 0.45;
          ctxE.fillRect(wx, wy, 20, 18);
          ctxE.globalAlpha = 1;
        } else {
          ctxC.fillStyle = '#132038';
          ctxC.fillRect(wx, wy, 20, 18);
        }
      }
    }
    // Glowing vertical spine strip
    ctxC.fillStyle = neonA;
    ctxC.fillRect(248, 0, 16, 1024);
    ctxE.fillStyle = neonA;
    ctxE.fillRect(248, 0, 16, 1024);
  } else if (archetype === 1) {
    // Horizontal ribbon glazing with staggered office desks & blinds
    for (let row = 0; row < 32; row++) {
      if (row % 8 === 0) continue;
      const wy = row * 32 + 8;
      ctxC.fillStyle = '#0e172a';
      ctxC.fillRect(10, wy, 492, 16);
      for (let bay = 0; bay < 8; bay++) {
        const h = (row * 23 + bay * 41) % 12;
        if (h > 3) {
          const colHex = h === 11 ? neonA : h > 8 ? '#fde68a' : '#7dd3fc';
          ctxC.fillStyle = colHex;
          ctxC.fillRect(16 + bay * 62, wy + 2, 50, 12);
          ctxE.fillStyle = colHex;
          ctxE.globalAlpha = h === 11 ? 0.85 : 0.5;
          ctxE.fillRect(16 + bay * 62, wy + 2, 50, 12);
          ctxE.globalAlpha = 1;
        }
      }
    }
  } else if (archetype === 2) {
    // Printed circuit-board arcology skin with glowing bus traces
    ctxC.strokeStyle = '#1e3a5f';
    ctxC.lineWidth = 4;
    for (let lane = 0; lane < 12; lane++) {
      const lx = 24 + lane * 42;
      ctxC.beginPath();
      ctxC.moveTo(lx, 0);
      ctxC.lineTo(lx, 420);
      ctxC.lineTo(lx + (lane % 2 === 0 ? 18 : -18), 460);
      ctxC.lineTo(lx + (lane % 2 === 0 ? 18 : -18), 1024);
      ctxC.stroke();

      if (lane % 3 === 0) {
        ctxE.strokeStyle = lane % 6 === 0 ? neonA : neonB;
        ctxE.lineWidth = 3;
        ctxE.beginPath();
        ctxE.moveTo(lx, 0);
        ctxE.lineTo(lx, 420);
        ctxE.lineTo(lx + (lane % 2 === 0 ? 18 : -18), 460);
        ctxE.lineTo(lx + (lane % 2 === 0 ? 18 : -18), 1024);
        ctxE.stroke();
      }
    }
    for (let n = 0; n < 48; n++) {
      const nx = ((n * 73 + 19) % 12) * 42 + 24;
      const ny = (n * 97 + 31) % 980;
      const col = n % 3 === 0 ? neonB : neonA;
      ctxC.fillStyle = col;
      ctxC.fillRect(nx - 6, ny - 6, 12, 12);
      ctxE.fillStyle = col;
      ctxE.fillRect(nx - 5, ny - 5, 10, 10);
    }
  } else if (archetype === 3) {
    // Brutalist chevron-louvre datacenter rack facade
    for (let y = 32; y < 1000; y += 24) {
      for (let x = 20; x < 480; x += 60) {
        ctxC.fillStyle = '#090d16';
        ctxC.fillRect(x, y, 48, 16);
        const rackHash = (x * 7 + y * 13) % 11;
        if (rackHash > 2) {
          for (let b = 0; b < 5; b++) {
            const bx = x + 6 + b * 8;
            const ledCol = (rackHash + b) % 4 === 0 ? neonB : neonA;
            ctxC.fillStyle = ledCol;
            ctxC.fillRect(bx, y + 5, 4, 6);
            ctxE.fillStyle = ledCol;
            ctxE.fillRect(bx, y + 5, 4, 6);
          }
        }
      }
    }
  } else if (archetype === 4) {
    // Diagonal diagrid glass atrium tower
    ctxC.strokeStyle = '#070b14';
    ctxC.lineWidth = 6;
    for (let offset = -512; offset < 1024; offset += 96) {
      ctxC.beginPath();
      ctxC.moveTo(0, offset);
      ctxC.lineTo(512, offset + 512);
      ctxC.moveTo(512, offset);
      ctxC.lineTo(0, offset + 512);
      ctxC.stroke();
    }
    for (let row = 0; row < 28; row++) {
      for (let col = 0; col < 10; col++) {
        const h = (row * 19 + col * 29) % 9;
        if (h > 3) {
          const x = 22 + col * 48;
          const y = 30 + row * 34;
          const colHex = h === 8 ? neonA : '#a7f3d0';
          ctxC.fillStyle = colHex;
          ctxC.fillRect(x, y, 30, 14);
          ctxE.fillStyle = colHex;
          ctxE.globalAlpha = 0.6;
          ctxE.fillRect(x, y, 30, 14);
          ctxE.globalAlpha = 1;
        }
      }
    }
  } else {
    // Stepped vertical neon fin skyscraper with recessed atrium bays
    for (let col = 0; col < 8; col++) {
      const fx = 28 + col * 60;
      const finNeon = col % 2 === 0 ? neonA : neonB;
      ctxC.fillStyle = '#090e1a';
      ctxC.fillRect(fx - 10, 0, 20, 1024);
      ctxC.fillStyle = finNeon;
      ctxC.fillRect(fx - 2, 0, 4, 1024);
      ctxE.fillStyle = finNeon;
      ctxE.globalAlpha = 0.75;
      ctxE.fillRect(fx - 2, 0, 4, 1024);
      ctxE.globalAlpha = 1;

      for (let row = 0; row < 30; row++) {
        if ((row + col) % 3 !== 0) {
          const wy = 16 + row * 33;
          ctxC.fillStyle = '#cbd5e1';
          ctxC.fillRect(fx + 14, wy, 28, 18);
          ctxE.fillStyle = '#94a3b8';
          ctxE.globalAlpha = 0.35;
          ctxE.fillRect(fx + 14, wy, 28, 18);
          ctxE.globalAlpha = 1;
        }
      }
    }
  }

  return {
    colorMap: finalizeTexture(cColor, renderer, true),
    emissiveMap: finalizeTexture(cEmis, renderer, true),
  };
}

function buildFacadeNormalMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = 'rgb(128,128,255)';
  ctx.fillRect(0, 0, 256, 512);

  // Horizontal recessed window mullions + vertical ribs in tangent-space normal colors
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = 'rgb(128,178,255)';
    ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = 'rgb(128,78,255)';
    ctx.fillRect(0, y + 3, 256, 3);
  }
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = 'rgb(178,128,255)';
    ctx.fillRect(x, 0, 3, 512);
    ctx.fillStyle = 'rgb(78,128,255)';
    ctx.fillRect(x + 3, 0, 3, 512);
  }
  return finalizeTexture(c, renderer, false, 1, 2);
}

function buildMetalCladdingMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1b2434';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      ctx.fillStyle = ((x + y) / 64) % 2 === 0 ? '#1e293b' : '#161f2e';
      ctx.fillRect(x + 2, y + 2, 60, 60);
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 6, y + 6, 4, 4);
      ctx.fillRect(x + 54, y + 6, 4, 4);
      ctx.fillRect(x + 6, y + 54, 4, 4);
      ctx.fillRect(x + 54, y + 54, 4, 4);
    }
  }
  return finalizeTexture(c, renderer, true, 2, 2);
}

function buildMetalRoughnessMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#606060';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    const x = (i * 137) % 256;
    const y = (i * 211) % 256;
    ctx.fillStyle = i % 2 === 0 ? '#444444' : '#888888';
    ctx.fillRect(x, y, 22, 2);
  }
  return finalizeTexture(c, renderer, false, 2, 2);
}

function buildHoloBillboard(
  renderer: THREE.WebGLRenderer,
  variant: number,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  const bgGrads: Array<[string, string]> = [
    ['#041326', '#0e2c4f'],
    ['#1e0a2e', '#461257'],
    ['#1c1205', '#472c08'],
    ['#051d1a', '#0c433b'],
  ];
  const titles = ['HYPERRAIL // 09', 'SYNTH-CORE AI', 'MAGLEV X-300', 'QUANTUM GRID'];
  const subs = ['NEURAL TRANSIT ONLINE', 'OVERDRIVE UPGRADE', 'SECTOR 01 EXPRESS', 'ZERO-LATENCY LINK'];
  const accents = ['#22d3ee', '#e879f9', '#f59e0b', '#34d399'];

  const [g0, g1] = bgGrads[variant % bgGrads.length];
  const accent = accents[variant % accents.length];
  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, g0);
  grad.addColorStop(1, g1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Scanlines
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 512, 2);
  }

  // Border brackets
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 488, 232);

  // Decorative waveform & emblem circle
  ctx.beginPath();
  ctx.arc(82, 128, 44, 0, Math.PI * 2);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  for (let x = 150; x < 480; x += 14) {
    const y = 185 + Math.sin(x * 0.08 + variant) * 20;
    if (x === 150) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText(titles[variant % titles.length], 148, 108);

  ctx.fillStyle = accent;
  ctx.font = 'bold 20px monospace';
  ctx.fillText(subs[variant % subs.length], 148, 146);

  return finalizeTexture(c, renderer, true);
}

function buildHelipadMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#facc15';
  ctx.fillRect(78, 72, 22, 112);
  ctx.fillRect(156, 72, 22, 112);
  ctx.fillRect(78, 117, 100, 22);

  return finalizeTexture(c, renderer, true);
}

function buildSkybridgeTubeMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#091526';
  ctx.fillRect(0, 0, 512, 128);
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, 0, 6, 128);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x + 8, 28, 22, 72);
  }
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 108, 512, 6);
  return finalizeTexture(c, renderer, true, 3, 1);
}

function buildConduitStripMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#06131f';
  ctx.fillRect(0, 0, 256, 64);
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(x + 4, 16, 20, 32);
  }
  return finalizeTexture(c, renderer, true, 4, 1);
}

export function createCyberBiomeTextures(
  renderer: THREE.WebGLRenderer,
): CyberBiomeTextures {
  const facadeMaps: THREE.CanvasTexture[] = [];
  const facadeEmissiveMaps: THREE.CanvasTexture[] = [];
  for (let i = 0; i < 6; i++) {
    const pair = buildFacadePair(renderer, i);
    facadeMaps.push(pair.colorMap);
    facadeEmissiveMaps.push(pair.emissiveMap);
  }

  const facadeNormalMap = buildFacadeNormalMap(renderer);
  const metalCladdingMap = buildMetalCladdingMap(renderer);
  const metalRoughnessMap = buildMetalRoughnessMap(renderer);
  const holoBillboardMaps = [0, 1, 2, 3].map((v) =>
    buildHoloBillboard(renderer, v),
  );
  const helipadMap = buildHelipadMap(renderer);
  const skybridgeTubeMap = buildSkybridgeTubeMap(renderer);
  const conduitStripMap = buildConduitStripMap(renderer);

  return {
    facadeMaps,
    facadeEmissiveMaps,
    facadeNormalMap,
    metalCladdingMap,
    metalRoughnessMap,
    holoBillboardMaps,
    helipadMap,
    skybridgeTubeMap,
    conduitStripMap,
    dispose: () => {
      facadeMaps.forEach((t) => t.dispose());
      facadeEmissiveMaps.forEach((t) => t.dispose());
      facadeNormalMap.dispose();
      metalCladdingMap.dispose();
      metalRoughnessMap.dispose();
      holoBillboardMaps.forEach((t) => t.dispose());
      helipadMap.dispose();
      skybridgeTubeMap.dispose();
      conduitStripMap.dispose();
    },
  };
}
