import * as THREE from 'three';

export interface CityTextureBundle {
  facadeMaps: THREE.CanvasTexture[];
  billboardMaps: THREE.CanvasTexture[];
  archSignMaps: THREE.CanvasTexture[];
  tramSideMap: THREE.CanvasTexture;
  dispose: () => void;
}

function finalize(
  canvas: HTMLCanvasElement,
  renderer: THREE.WebGLRenderer,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

function buildFacade(
  accentPrimary: string,
  accentSecondary: string,
  bodyBase: string,
  seed: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bodyBase;
  ctx.fillRect(0, 0, 256, 512);

  // Vertical structural columns
  ctx.fillStyle = '#0d1422';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 5, 512);
  }

  // Floor slab spandrels
  ctx.fillStyle = '#111a2c';
  for (let y = 0; y < 512; y += 22) {
    ctx.fillRect(0, y, 256, 4);
  }

  // Illuminated office windows with varied floor occupancy
  for (let row = 0; row < 23; row++) {
    const y = row * 22 + 6;
    const floorActive = ((row * 17 + seed * 11) % 9) > 1;
    for (let col = 0; col < 16; col++) {
      const x = col * 16 + 6;
      const hash = (col * 37 + row * 23 + seed * 41) % 17;
      if (floorActive && hash > 5) {
        if (hash >= 15) {
          ctx.fillStyle = accentPrimary;
        } else if (hash >= 13) {
          ctx.fillStyle = accentSecondary;
        } else if (hash >= 9) {
          ctx.fillStyle = 'rgba(186, 230, 253, 0.58)';
        } else {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
        }
        ctx.fillRect(x, y, 9, 11);
      } else {
        ctx.fillStyle = '#0f1726';
        ctx.fillRect(x, y, 9, 11);
      }
    }
  }

  // Architectural mechanical bands & illuminated horizon strips
  ctx.fillStyle = '#070b13';
  ctx.fillRect(0, 154, 256, 18);
  ctx.fillRect(0, 352, 256, 18);

  ctx.fillStyle = accentPrimary;
  ctx.fillRect(0, 161, 256, 4);
  ctx.fillStyle = accentSecondary;
  ctx.fillRect(0, 359, 256, 4);

  return canvas;
}

function buildBillboard(
  headline: string,
  subline: string,
  accent: string,
  bgA: string,
  bgB: string,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, bgA);
  grad.addColorStop(1, bgB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Scanline texture
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 0; y < 256; y += 8) {
    ctx.fillRect(0, y, 512, 2);
  }

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 232);

  // Geometric graphic emblem on left
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(68, 72);
  ctx.lineTo(106, 128);
  ctx.lineTo(68, 184);
  ctx.lineTo(30, 128);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 46px "Chakra Petch", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(headline, 136, 118);

  ctx.fillStyle = accent;
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subline, 136, 164);

  return canvas;
}

function buildArchSign(text: string, accent: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090e18';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 88);

  ctx.fillStyle = accent;
  ctx.font = 'bold 38px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 50);

  return canvas;
}

function buildTramSide(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1f2b3d';
  ctx.fillRect(0, 0, 512, 128);

  // Brushed lower skirt & accent stripe
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 92, 512, 36);
  ctx.fillStyle = '#06b6d4';
  ctx.fillRect(0, 82, 512, 8);

  // Doors and passenger windows
  for (let x = 22; x < 480; x += 78) {
    // Window bay
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(x, 22, 54, 42);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x + 4, 26, 20, 14);
    // Door seam
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 62, 16, 4, 96);
  }

  return canvas;
}

export function createCityTextureBundle(
  renderer: THREE.WebGLRenderer,
): CityTextureBundle {
  const facadeSpecs = [
    {p: '#06b6d4', s: '#38bdf8', b: '#090e18', seed: 1},
    {p: '#f59e0b', s: '#fbbf24', b: '#0d0c16', seed: 2},
    {p: '#38bdf8', s: '#10b981', b: '#08101a', seed: 3},
    {p: '#ef4444', s: '#f59e0b', b: '#130b13', seed: 4},
    {p: '#22d3ee', s: '#e2e8f0', b: '#0b1220', seed: 5},
    {p: '#10b981', s: '#06b6d4', b: '#081312', seed: 6},
  ];

  const facadeMaps = facadeSpecs.map((spec) =>
    finalize(buildFacade(spec.p, spec.s, spec.b, spec.seed), renderer, 1, 2),
  );

  const billboardMaps = [
    finalize(
      buildBillboard('MAGLEV EXPRESS', 'SECTOR 01 -> 04 TRANSIT', '#06b6d4', '#081224', '#0d2238'),
      renderer,
    ),
    finalize(
      buildBillboard('SHARD OVERDRIVE', 'TURBO DECK UPGRADES', '#f59e0b', '#1c1208', '#2b1a0c'),
      renderer,
    ),
    finalize(
      buildBillboard('ORBITAL SPIRE', 'HIGH ALTITUDE SKYRAIL', '#38bdf8', '#091828', '#102c44'),
      renderer,
    ),
    finalize(
      buildBillboard('QUANTUM FOUNDRY', 'CORE VELOCITY ZONE', '#ef4444', '#1f0b12', '#33111c'),
      renderer,
    ),
  ];

  const archSignMaps = [
    finalize(buildArchSign('SKYRAIL LINE 01 · NEON TRANSIT', '#06b6d4'), renderer),
    finalize(buildArchSign('SECTOR 02 · DATA FOUNDRY', '#f59e0b'), renderer),
    finalize(buildArchSign('SECTOR 03 · ORBITAL SPIRE', '#38bdf8'), renderer),
    finalize(buildArchSign('SECTOR 04 · QUANTUM ABYSS', '#ef4444'), renderer),
  ];

  const tramSideMap = finalize(buildTramSide(), renderer);

  return {
    facadeMaps,
    billboardMaps,
    archSignMaps,
    tramSideMap,
    dispose: () => {
      facadeMaps.forEach((m) => m.dispose());
      billboardMaps.forEach((m) => m.dispose());
      archSignMaps.forEach((m) => m.dispose());
      tramSideMap.dispose();
    },
  };
}
