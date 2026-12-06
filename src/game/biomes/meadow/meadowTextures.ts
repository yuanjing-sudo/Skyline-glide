import * as THREE from 'three';

export interface MeadowTextures {
  roadMap: THREE.CanvasTexture;
  grassTurfMap: THREE.CanvasTexture;
  barkColorMap: THREE.CanvasTexture;
  barkNormalMap: THREE.CanvasTexture;
  auroraMap: THREE.CanvasTexture;
  butterflyWingMap: THREE.CanvasTexture;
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

function buildMeadowRoadMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#1b4724';
  ctx.fillRect(0, 0, 512, 512);

  // Clover & grass blades along path shoulders
  for (let i = 0; i < 900; i++) {
    const x = (i * 139 + 11) % 512;
    const y = (i * 257 + 23) % 512;
    ctx.fillStyle = i % 3 === 0 ? '#34d399' : i % 2 === 0 ? '#16a34a' : '#14532d';
    ctx.fillRect(x, y, 3, 8);
  }

  // Soft mossy soil trail bed
  ctx.fillStyle = '#3a342c';
  ctx.fillRect(46, 0, 420, 512);

  // Sculpted warm stepping cobblestones down all 3 lanes
  for (let y = 0; y < 512; y += 48) {
    for (let lane = 0; lane < 3; lane++) {
      const cx = 46 + (420 * (lane + 0.5)) / 3;
      const jitter = ((lane * 17 + y * 3) % 9) - 4;
      ctx.fillStyle = (lane + y / 48) % 2 === 0 ? '#686157' : '#575148';
      ctx.beginPath();
      ctx.roundRect(cx - 50 + jitter, y + 4, 100, 38, 12);
      ctx.fill();

      ctx.strokeStyle = '#2d4a31';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // Scattered fallen pink & purple sakura petals along path borders
  const petals = ['#f472b6', '#c084fc', '#fbcfe8', '#a855f7', '#fde047'];
  for (let i = 0; i < 140; i++) {
    const side = i % 2 === 0 ? 24 : 486;
    const x = side + ((i * 29) % 34) - 17;
    const y = (i * 47) % 512;
    ctx.fillStyle = petals[i % petals.length];
    ctx.beginPath();
    ctx.ellipse(x, y, 4.5, 2.5, i * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, renderer, true);
}

function buildGrassTurfMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#183f22';
  ctx.fillRect(0, 0, 512, 512);

  // Soft mossy patches
  for (let i = 0; i < 50; i++) {
    const x = (i * 73) % 512;
    const y = (i * 119) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(34, 197, 94, 0.14)' : 'rgba(15, 58, 25, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, 18 + (i % 20), 0, Math.PI * 2);
    ctx.fill();
  }

  // Individual fine grass tuft strokes & tiny wildflowers in turf
  for (let i = 0; i < 1600; i++) {
    const x = (i * 131 + 19) % 512;
    const y = (i * 227 + 31) % 512;
    ctx.fillStyle = i % 4 === 0 ? '#4ade80' : '#166534';
    ctx.fillRect(x, y, 2, 7);
  }
  const dots = ['#f472b6', '#c084fc', '#fde047', '#f9a8d4'];
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = dots[i % dots.length];
    ctx.beginPath();
    ctx.arc((i * 89) % 512, (i * 151) % 512, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, renderer, true, 6, 12);
}

function buildBarkPair(renderer: THREE.WebGLRenderer): {
  colorMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const [cColor, ctxC] = makeCanvas(256, 256);
  const [cNorm, ctxN] = makeCanvas(256, 256);

  ctxC.fillStyle = '#473222';
  ctxC.fillRect(0, 0, 256, 256);
  ctxN.fillStyle = 'rgb(128,128,255)';
  ctxN.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 120; i++) {
    const x = (i * 23) % 256;
    const w = 3 + (i % 6);
    ctxC.fillStyle = i % 2 === 0 ? '#2f1f14' : '#5e432f';
    ctxC.fillRect(x, 0, w, 256);

    ctxN.fillStyle = i % 2 === 0 ? 'rgb(96,128,255)' : 'rgb(162,128,255)';
    ctxN.fillRect(x, 0, w, 256);
  }

  // Velvet emerald moss patches along tree crevices
  ctxC.fillStyle = 'rgba(52, 211, 153, 0.36)';
  for (let i = 0; i < 16; i++) {
    ctxC.beginPath();
    ctxC.arc((i * 47) % 256, (i * 83) % 256, 10 + (i % 12), 0, Math.PI * 2);
    ctxC.fill();
  }

  return {
    colorMap: finalizeTexture(cColor, renderer, true),
    normalMap: finalizeTexture(cNorm, renderer, false),
  };
}

function buildAuroraMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.clearRect(0, 0, 512, 128);
  const g = ctx.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, 'rgba(52, 211, 153, 0)');
  g.addColorStop(0.35, 'rgba(244, 114, 182, 0.48)');
  g.addColorStop(0.65, 'rgba(192, 132, 252, 0.45)');
  g.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 128);

  // Vertical aurora curtains
  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, 0, 8, 128);
  }
  return finalizeTexture(c, renderer, true);
}

function buildButterflyWingMap(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(10, 64);
  ctx.bezierCurveTo(30, 8, 118, 10, 112, 58);
  ctx.bezierCurveTo(106, 76, 84, 72, 92, 96);
  ctx.bezierCurveTo(96, 118, 36, 120, 10, 64);
  ctx.fill();

  ctx.strokeStyle = '#312e81';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
  ctx.beginPath();
  ctx.arc(68, 44, 14, 0, Math.PI * 2);
  ctx.fill();
  return finalizeTexture(c, renderer, true);
}

export function createMeadowTextures(
  renderer: THREE.WebGLRenderer,
): MeadowTextures {
  const roadMap = buildMeadowRoadMap(renderer);
  const grassTurfMap = buildGrassTurfMap(renderer);
  const barkPair = buildBarkPair(renderer);
  const auroraMap = buildAuroraMap(renderer);
  const butterflyWingMap = buildButterflyWingMap(renderer);

  return {
    roadMap,
    grassTurfMap,
    barkColorMap: barkPair.colorMap,
    barkNormalMap: barkPair.normalMap,
    auroraMap,
    butterflyWingMap,
    dispose: () => {
      roadMap.dispose();
      grassTurfMap.dispose();
      barkPair.colorMap.dispose();
      barkPair.normalMap.dispose();
      auroraMap.dispose();
      butterflyWingMap.dispose();
    },
  };
}
