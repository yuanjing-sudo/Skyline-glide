import * as THREE from 'three';

export interface EmblemTextureBundle {
  multiplier2xMap: THREE.CanvasTexture;
  multiplier3xMap: THREE.CanvasTexture;
  magnetPulseMap: THREE.CanvasTexture;
  shieldCoreMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  particleGlowMap: THREE.CanvasTexture;
  deckGraphicMaps: Record<string, THREE.CanvasTexture>;
  dispose: () => void;
}

function makeBadgeTexture(
  renderer: THREE.WebGLRenderer,
  label: string,
  innerHex: string,
  ringHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 256, 256);

  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 118);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(1, '#090d16');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = ringHex;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 106, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 84, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 98px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

function makeDeckGraphicTexture(
  renderer: THREE.WebGLRenderer,
  bgHex: string,
  accentHex: string,
  stripeHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle diagonal grip texture
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = -256; y < 768; y += 16) {
    ctx.fillRect(0, y, 256, 3);
  }

  // Center spine stripe
  ctx.fillStyle = accentHex;
  ctx.fillRect(118, 18, 20, 476);

  // Geometric nose & tail chevron wings
  ctx.strokeStyle = stripeHex;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(42, 92);
  ctx.lineTo(128, 42);
  ctx.lineTo(214, 92);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(42, 420);
  ctx.lineTo(128, 470);
  ctx.lineTo(214, 420);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

export function createEmblemTextureBundle(
  renderer: THREE.WebGLRenderer,
): EmblemTextureBundle {
  const multiplier2xMap = makeBadgeTexture(renderer, '2x', '#78350f', '#f59e0b');
  const multiplier3xMap = makeBadgeTexture(renderer, '3x', '#7f1d1d', '#ef4444');
  const magnetPulseMap = makeBadgeTexture(renderer, 'MG', '#083344', '#06b6d4');
  const shieldCoreMap = makeBadgeTexture(renderer, 'SH', '#064e3b', '#10b981');

  // Contact shadow
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const sCtx = shCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  sGrad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  sGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
  sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;
  contactShadowMap.needsUpdate = true;

  // Soft particle glow sprite
  const ptCanvas = document.createElement('canvas');
  ptCanvas.width = 64;
  ptCanvas.height = 64;
  const pCtx = ptCanvas.getContext('2d')!;
  const pGrad = pCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  pGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  pGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.5)');
  pGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 64, 64);
  const particleGlowMap = new THREE.CanvasTexture(ptCanvas);
  particleGlowMap.colorSpace = THREE.SRGBColorSpace;
  particleGlowMap.needsUpdate = true;

  const deckGraphicMaps: Record<string, THREE.CanvasTexture> = {
    obsidian: makeDeckGraphicTexture(renderer, '#141b2b', '#06b6d4', '#38bdf8'),
    solar: makeDeckGraphicTexture(renderer, '#1c1917', '#f59e0b', '#fbbf24'),
    crimson: makeDeckGraphicTexture(renderer, '#201016', '#ef4444', '#fb7185'),
    glacier: makeDeckGraphicTexture(renderer, '#1e293b', '#38bdf8', '#e2e8f0'),
    circuit: makeDeckGraphicTexture(renderer, '#0e1d19', '#10b981', '#34d399'),
    prism: makeDeckGraphicTexture(renderer, '#13172e', '#60a5fa', '#22d3ee'),
  };

  return {
    multiplier2xMap,
    multiplier3xMap,
    magnetPulseMap,
    shieldCoreMap,
    contactShadowMap,
    particleGlowMap,
    deckGraphicMaps,
    dispose: () => {
      multiplier2xMap.dispose();
      multiplier3xMap.dispose();
      magnetPulseMap.dispose();
      shieldCoreMap.dispose();
      contactShadowMap.dispose();
      particleGlowMap.dispose();
      Object.values(deckGraphicMaps).forEach((t) => t.dispose());
    },
  };
}
