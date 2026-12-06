import * as THREE from 'three';

export interface SewerTextures {
  roadColorMap: THREE.CanvasTexture;
  roadRoughnessMap: THREE.CanvasTexture;
  brickColorMap: THREE.CanvasTexture;
  brickNormalMap: THREE.CanvasTexture;
  slimeRiverMap: THREE.CanvasTexture;
  rustyPipeMap: THREE.CanvasTexture;
  hazardPlateMap: THREE.CanvasTexture;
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

function buildSewerRoadPair(renderer: THREE.WebGLRenderer): {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const [cColor, ctxC] = makeCanvas(512, 512);
  const [cRough, ctxR] = makeCanvas(512, 512);

  ctxC.fillStyle = '#111d17';
  ctxC.fillRect(0, 0, 512, 512);
  ctxR.fillStyle = '#7c7c7c';
  ctxR.fillRect(0, 0, 512, 512);

  // Damp stone flagstones & mossy grout lines
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      const shade = ((x + y) / 64) % 2 === 0 ? '#182b22' : '#13231b';
      ctxC.fillStyle = shade;
      ctxC.fillRect(x + 3, y + 3, 58, 58);

      if ((x * 3 + y * 5) % 11 === 0) {
        ctxC.fillStyle = 'rgba(74, 222, 128, 0.16)';
        ctxC.beginPath();
        ctxC.arc(x + 32, y + 32, 18, 0, Math.PI * 2);
        ctxC.fill();
        ctxR.fillStyle = '#1e1e1e';
        ctxR.beginPath();
        ctxR.arc(x + 32, y + 32, 18, 0, Math.PI * 2);
        ctxR.fill();
      }
    }
  }

  // Flanking toxic green slime drainage gutters
  const gLeft = ctxC.createLinearGradient(0, 0, 52, 0);
  gLeft.addColorStop(0, '#22c55e');
  gLeft.addColorStop(0.55, '#4ade80');
  gLeft.addColorStop(1, '#111d17');
  ctxC.fillStyle = gLeft;
  ctxC.fillRect(0, 0, 52, 512);

  const gRight = ctxC.createLinearGradient(460, 0, 512, 0);
  gRight.addColorStop(0, '#111d17');
  gRight.addColorStop(0.45, '#4ade80');
  gRight.addColorStop(1, '#22c55e');
  ctxC.fillStyle = gRight;
  ctxC.fillRect(460, 0, 52, 512);

  // Heavy cast-iron drainage grates running down each lane center
  for (let lane = 0; lane < 3; lane++) {
    const cx = 52 + (408 * (lane + 0.5)) / 3;
    ctxC.fillStyle = '#1f2924';
    ctxC.fillRect(cx - 28, 0, 56, 512);
    ctxR.fillStyle = '#383838';
    ctxR.fillRect(cx - 28, 0, 56, 512);

    ctxC.fillStyle = '#09110d';
    for (let y = 10; y < 512; y += 22) {
      ctxC.fillRect(cx - 20, y, 40, 9);
    }
    // Subtle glowing alchemical residue along grate rails
    ctxC.fillStyle = 'rgba(74, 222, 128, 0.35)';
    ctxC.fillRect(cx - 28, 0, 3, 512);
    ctxC.fillRect(cx + 25, 0, 3, 512);
  }

  return {
    colorMap: finalizeTexture(cColor, renderer, true),
    roughnessMap: finalizeTexture(cRough, renderer, false),
  };
}

function buildSewerBrickPair(renderer: THREE.WebGLRenderer): {
  colorMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const [cColor, ctxC] = makeCanvas(512, 512);
  const [cNorm, ctxN] = makeCanvas(512, 512);

  ctxC.fillStyle = '#121c17';
  ctxC.fillRect(0, 0, 512, 512);
  ctxN.fillStyle = 'rgb(128,128,255)';
  ctxN.fillRect(0, 0, 512, 512);

  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    const off = (row % 2) * 32;
    for (let col = -1; col < 9; col++) {
      const x = col * 64 + off;
      const hash = (row * 17 + col * 31 + 99) % 7;
      ctxC.fillStyle =
        hash === 0
          ? '#20362a'
          : hash < 3
            ? '#1a2c22'
            : hash < 5
              ? '#16251d'
              : '#223326';
      ctxC.fillRect(x + 3, y + 3, 58, 26);

      // Brick bevel normal edges
      ctxN.fillStyle = 'rgb(128,176,255)';
      ctxN.fillRect(x + 3, y + 3, 58, 3);
      ctxN.fillStyle = 'rgb(128,80,255)';
      ctxN.fillRect(x + 3, y + 26, 58, 3);
      ctxN.fillStyle = 'rgb(176,128,255)';
      ctxN.fillRect(x + 3, y + 3, 3, 26);
      ctxN.fillStyle = 'rgb(80,128,255)';
      ctxN.fillRect(x + 58, y + 3, 3, 26);
    }
  }

  // Oozing neon-green & violet slime streaks dripping down the mortar
  for (let s = 0; s < 14; s++) {
    const sx = (s * 43 + 17) % 500;
    const len = 120 + ((s * 67) % 240);
    const g = ctxC.createLinearGradient(sx, 0, sx, len);
    g.addColorStop(0, s % 4 === 0 ? 'rgba(168, 85, 247, 0.55)' : 'rgba(74, 222, 128, 0.58)');
    g.addColorStop(1, 'rgba(74, 222, 128, 0)');
    ctxC.fillStyle = g;
    ctxC.fillRect(sx, 0, 8 + (s % 5), len);
  }

  return {
    colorMap: finalizeTexture(cColor, renderer, true, 2, 2),
    normalMap: finalizeTexture(cNorm, renderer, false, 2, 2),
  };
}

function buildSlimeRiverMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, '#14532d');
  g.addColorStop(0.5, '#4ade80');
  g.addColorStop(1, '#14532d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);

  // Glowing cellular slime swirls & caustic foam bubbles
  for (let i = 0; i < 64; i++) {
    const x = (i * 53 + 21) % 230 + 13;
    const y = (i * 89 + 17) % 490 + 11;
    const r = 6 + (i % 14);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(217, 249, 157, 0.72)' : 'rgba(167, 243, 208, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  return finalizeTexture(c, renderer, true, 1, 2);
}

function buildRustyPipeMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#2b3933';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(146, 64, 14, 0.38)' : 'rgba(20, 83, 45, 0.35)';
    ctx.fillRect((i * 41) % 240, (i * 67) % 240, 24, 14);
  }
  // Rivet seam bands
  ctx.fillStyle = '#18221e';
  ctx.fillRect(0, 120, 256, 12);
  ctx.fillStyle = '#64748b';
  for (let x = 12; x < 256; x += 24) {
    ctx.beginPath();
    ctx.arc(x, 126, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, renderer, true);
}

function buildHazardPlateMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#0f172a';
  for (let x = -64; x < 320; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 22, 0);
    ctx.lineTo(x + 42, 0);
    ctx.lineTo(x + 20, 64);
    ctx.closePath();
    ctx.fill();
  }
  return finalizeTexture(c, renderer, true, 2, 1);
}

export function createSewerTextures(
  renderer: THREE.WebGLRenderer,
): SewerTextures {
  const roadPair = buildSewerRoadPair(renderer);
  const brickPair = buildSewerBrickPair(renderer);
  const slimeRiverMap = buildSlimeRiverMap(renderer);
  const rustyPipeMap = buildRustyPipeMap(renderer);
  const hazardPlateMap = buildHazardPlateMap(renderer);

  return {
    roadColorMap: roadPair.colorMap,
    roadRoughnessMap: roadPair.roughnessMap,
    brickColorMap: brickPair.colorMap,
    brickNormalMap: brickPair.normalMap,
    slimeRiverMap,
    rustyPipeMap,
    hazardPlateMap,
    dispose: () => {
      roadPair.colorMap.dispose();
      roadPair.roughnessMap.dispose();
      brickPair.colorMap.dispose();
      brickPair.normalMap.dispose();
      slimeRiverMap.dispose();
      rustyPipeMap.dispose();
      hazardPlateMap.dispose();
    },
  };
}
