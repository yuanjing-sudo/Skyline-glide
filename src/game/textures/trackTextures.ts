import * as THREE from 'three';

export interface TrackTextureBundle {
  deckAlbedoMaps: THREE.CanvasTexture[];
  deckRoughnessMap: THREE.CanvasTexture;
  deckNormalMap: THREE.CanvasTexture;
  chevronHazardMap: THREE.CanvasTexture;
  boostPadMap: THREE.CanvasTexture;
  railMetalMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function toTexture(
  canvas: HTMLCanvasElement,
  renderer: THREE.WebGLRenderer,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

function buildDistrictDeckCanvas(
  primaryAccent: string,
  secondaryAccent: string,
  baseHex: string,
  shoulderHex: string,
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 512);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle modular deck plate seams and micro-asphalt stipple
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, y, 512, 2);
  }

  for (let i = 0; i < 650; i++) {
    const x = (i * 197 + 13) % 512;
    const y = (i * 313 + 29) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(x, y, 2, 4);
  }

  // Outer shoulder curb bays
  ctx.fillStyle = shoulderHex;
  ctx.fillRect(0, 0, 28, 512);
  ctx.fillRect(484, 0, 28, 512);

  // Caution tick marks along outer curbs
  ctx.fillStyle = secondaryAccent;
  for (let y = 0; y < 512; y += 32) {
    ctx.fillRect(6, y + 6, 12, 14);
    ctx.fillRect(494, y + 6, 12, 14);
  }

  // Glowing edge guide strips
  ctx.fillStyle = primaryAccent;
  ctx.fillRect(28, 0, 6, 512);
  ctx.fillRect(478, 0, 6, 512);

  const innerLeft = 34;
  const innerWidth = 444;
  const div1 = innerLeft + innerWidth / 3;
  const div2 = innerLeft + (innerWidth * 2) / 3;

  // Magnetic induction guide track in each of the 3 lanes
  for (let lane = 0; lane < 3; lane++) {
    const cx = innerLeft + innerWidth * ((lane + 0.5) / 3);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(cx - 22, 0, 44, 512);

    // Recessed coil plates
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let y = 8; y < 512; y += 64) {
      ctx.fillRect(cx - 16, y, 32, 24);
    }

    // Center neon induction wire
    ctx.fillStyle = primaryAccent;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(cx - 2, 0, 4, 512);
    ctx.globalAlpha = 1;

    // Subtle directional chevron ticks
    ctx.fillStyle = primaryAccent;
    ctx.globalAlpha = 0.18;
    for (let y = 16; y < 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx + 12, y + 14);
      ctx.lineTo(cx + 6, y + 14);
      ctx.lineTo(cx, y + 7);
      ctx.lineTo(cx - 6, y + 14);
      ctx.lineTo(cx - 12, y + 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Crisp dashed lane dividers
  ctx.fillStyle = primaryAccent;
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(div1 - 3, y + 10, 6, 36);
    ctx.fillRect(div2 - 3, y + 10, 6, 36);
  }

  return canvas;
}

export function createTrackTextureBundle(
  renderer: THREE.WebGLRenderer,
): TrackTextureBundle {
  // 4 District track surfaces
  const districtConfigs = [
    {primary: '#06b6d4', secondary: '#f59e0b', base: '#0c111d', shoulder: '#172135'},
    {primary: '#f59e0b', secondary: '#22d3ee', base: '#12101a', shoulder: '#231b2e'},
    {primary: '#38bdf8', secondary: '#10b981', base: '#0a131f', shoulder: '#132538'},
    {primary: '#ef4444', secondary: '#06b6d4', base: '#150b14', shoulder: '#271222'},
  ];

  const deckAlbedoMaps = districtConfigs.map((cfg) =>
    toTexture(
      buildDistrictDeckCanvas(cfg.primary, cfg.secondary, cfg.base, cfg.shoulder),
      renderer,
      true,
      1,
      1,
    ),
  );

  // Roughness map (glossy wet tire/hover streaks vs matte concrete shoulders)
  const [roughCanvas, rCtx] = makeCanvas(256, 256);
  rCtx.fillStyle = '#707070';
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 48; i++) {
    const x = (i * 41) % 256;
    const w = 10 + (i % 20);
    rCtx.fillStyle = i % 2 === 0 ? '#242424' : '#969696';
    rCtx.fillRect(x, 0, w, 256);
  }
  const deckRoughnessMap = toTexture(roughCanvas, renderer, false, 1, 1);

  // Procedural Tangent-Space Normal Map for expansion joints & lane grooves
  const [normCanvas, nCtx] = makeCanvas(256, 256);
  nCtx.fillStyle = 'rgb(128, 128, 255)';
  nCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    nCtx.fillStyle = 'rgb(128, 92, 230)';
    nCtx.fillRect(0, y, 256, 2);
    nCtx.fillStyle = 'rgb(128, 164, 230)';
    nCtx.fillRect(0, y + 2, 256, 2);
  }
  for (let i = 0; i < 3; i++) {
    const x = Math.round(17 + (i + 0.5) * (222 / 3));
    nCtx.fillStyle = 'rgb(98, 128, 240)';
    nCtx.fillRect(x - 10, 0, 3, 256);
    nCtx.fillStyle = 'rgb(158, 128, 240)';
    nCtx.fillRect(x + 7, 0, 3, 256);
  }
  const deckNormalMap = toTexture(normCanvas, renderer, false, 1, 1);

  // Hazard Chevron Stripe Map
  const [chevCanvas, cCtx] = makeCanvas(256, 128);
  cCtx.fillStyle = '#0f172a';
  cCtx.fillRect(0, 0, 256, 128);
  cCtx.fillStyle = '#f59e0b';
  for (let x = -128; x < 384; x += 48) {
    cCtx.beginPath();
    cCtx.moveTo(x, 128);
    cCtx.lineTo(x + 24, 128);
    cCtx.lineTo(x + 88, 0);
    cCtx.lineTo(x + 64, 0);
    cCtx.closePath();
    cCtx.fill();
  }
  const chevronHazardMap = toTexture(chevCanvas, renderer, true, 2, 1);

  // Speed Boost Pad Map
  const [boostCanvas, bCtx] = makeCanvas(256, 512);
  bCtx.fillStyle = '#06202a';
  bCtx.fillRect(0, 0, 256, 512);
  bCtx.strokeStyle = '#06b6d4';
  bCtx.lineWidth = 10;
  bCtx.strokeRect(8, 8, 240, 496);
  for (let y = 40; y < 480; y += 110) {
    bCtx.fillStyle = '#22d3ee';
    bCtx.beginPath();
    bCtx.moveTo(128, y);
    bCtx.lineTo(212, y + 68);
    bCtx.lineTo(176, y + 68);
    bCtx.lineTo(128, y + 28);
    bCtx.lineTo(80, y + 68);
    bCtx.lineTo(44, y + 68);
    bCtx.closePath();
    bCtx.fill();
  }
  const boostPadMap = toTexture(boostCanvas, renderer, true, 1, 1);

  // Brushed Steel Grind Rail Map
  const [railCanvas, rlCtx] = makeCanvas(128, 256);
  rlCtx.fillStyle = '#64748b';
  rlCtx.fillRect(0, 0, 128, 256);
  for (let x = 0; x < 128; x += 4) {
    rlCtx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.16)';
    rlCtx.fillRect(x, 0, 2, 256);
  }
  rlCtx.fillStyle = '#38bdf8';
  rlCtx.fillRect(58, 0, 12, 256);
  const railMetalMap = toTexture(railCanvas, renderer, true, 1, 3);

  return {
    deckAlbedoMaps,
    deckRoughnessMap,
    deckNormalMap,
    chevronHazardMap,
    boostPadMap,
    railMetalMap,
    dispose: () => {
      deckAlbedoMaps.forEach((m) => m.dispose());
      deckRoughnessMap.dispose();
      deckNormalMap.dispose();
      chevronHazardMap.dispose();
      boostPadMap.dispose();
      railMetalMap.dispose();
    },
  };
}
