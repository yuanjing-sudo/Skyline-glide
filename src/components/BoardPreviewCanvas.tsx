import {useEffect, useRef} from 'react';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createWorldMaterials} from '../game/models/sharedMaterials';
import {createSkaterRig} from '../game/models/skaterModels';
import {createCityTextureBundle} from '../game/textures/cityTextures';
import {createEmblemTextureBundle} from '../game/textures/emblemTextures';
import {createTrackTextureBundle} from '../game/textures/trackTextures';
import type {DeckChassisId, DeckLiveryId} from '../game/types';

interface BoardPreviewCanvasProps {
  chassisId: DeckChassisId;
  liveryId: DeckLiveryId;
}

export function BoardPreviewCanvas({
  chassisId,
  liveryId,
}: BoardPreviewCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<{
    rebuildChassis: (id: DeckChassisId) => void;
    applyLivery: (id: DeckLiveryId) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || 300, container.clientHeight || 190);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 300) / Math.max(1, container.clientHeight || 190),
      0.1,
      50,
    );
    camera.position.set(2.1, 1.35, 2.35);
    camera.lookAt(0, 0.35, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 1.1);
    const key = new THREE.DirectionalLight(0xffedd5, 2.0);
    key.position.set(3, 5, 4);
    const rim = new THREE.DirectionalLight(0x06b6d4, 1.3);
    rim.position.set(-4, 2, -3);
    scene.add(hemi, key, rim);

    const trackTex = createTrackTextureBundle(renderer);
    const cityTex = createCityTextureBundle(renderer);
    const emblemTex = createEmblemTextureBundle(renderer);
    const mats = createWorldMaterials(trackTex, cityTex, emblemTex, false);
    mats.applyLivery(liveryId);

    const skater = createSkaterRig(mats, emblemTex, chassisId);
    skater.riderGroup.visible = false; // Showcase the hover-skateboard deck cleanly
    skater.boardGroup.position.y = 0.35;
    scene.add(skater.root);

    // Subtle turntable plinth ring beneath board
    const plinthGeo = new THREE.RingGeometry(0.92, 1.05, 36);
    plinthGeo.rotateX(-Math.PI / 2);
    const plinthMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = 0.01;
    scene.add(plinth);

    rigRef.current = {
      rebuildChassis: skater.rebuildChassis,
      applyLivery: mats.applyLivery,
    };

    let yaw = 0.4;
    let dragging = false;
    let lastX = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      yaw += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };

    container.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let frameId = 0;
    const start = performance.now();
    const tick = () => {
      const elapsed = (performance.now() - start) / 1000;
      if (!dragging) yaw += 0.009;
      skater.root.rotation.y = yaw;
      skater.boardGroup.position.y = 0.35 + Math.sin(elapsed * 2.5) * 0.04;
      skater.plasmaMaterial.uniforms.uTime.value = elapsed;
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      container.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      rigRef.current = null;
      plinthGeo.dispose();
      plinthMat.dispose();
      skater.dispose();
      trackTex.dispose();
      cityTex.dispose();
      emblemTex.dispose();
      mats.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // Initial preview mount; updates flow via rigRef effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    rigRef.current?.rebuildChassis(chassisId);
    rigRef.current?.applyLivery(liveryId);
  }, [chassisId, liveryId]);

  return (
    <div className="relative h-44 w-full overflow-hidden rounded-xl border border-white/10 bg-[#080c16]">
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="3D Hoverboard Preview"
      />
      <div className="pointer-events-none absolute bottom-2 right-3 text-[11px] text-slate-400">
        Drag to inspect deck
      </div>
    </div>
  );
}
