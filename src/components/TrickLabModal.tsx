import {useEffect, useMemo, useRef, useState} from 'react';
import {Activity, Cpu, Flame, Gauge, Layers, RotateCw, Sparkles, X} from 'lucide-react';
import * as THREE from 'three';
import {getChassisSpec, getLiverySpec} from '../game/systems/boardsCatalog';
import {RUN_MODES, type RunModeId} from '../game/systems/dailyChallenges';
import {DISTRICTS} from '../game/systems/districts';
import {
  computeBoardPerformance,
  getTrickScorePreview,
  simulateRunProjection,
} from '../game/systems/sectorBenchmarks';
import {TRICK_CATALOG, type TrickKind} from '../game/systems/trickSystem';
import type {BoardUpgrades, DeckChassisId, DeckLiveryId} from '../game/types';
import {SynergyMatrixPanel} from './SynergyMatrixPanel';

interface TrickLabModalProps {
  chassisId: DeckChassisId;
  liveryId: DeckLiveryId;
  upgrades: BoardUpgrades;
  selectedRunMode: RunModeId;
  onClose: () => void;
}

type LabTab = 'tricks' | 'simulator' | 'matrix';

const TRICK_OPTIONS: Array<{kind: TrickKind; keyLabel: string}> = [
  {kind: 'flip', keyLabel: 'Q'},
  {kind: 'shuvit', keyLabel: 'E'},
  {kind: 'grab', keyLabel: 'R'},
  {kind: 'spin', keyLabel: 'F'},
];

export function TrickLabModal({
  chassisId,
  liveryId,
  upgrades,
  selectedRunMode,
  onClose,
}: TrickLabModalProps) {
  const [tab, setTab] = useState<LabTab>('tricks');
  const [activeTrick, setActiveTrick] = useState<TrickKind>('flip');
  const [simMultiplier, setSimMultiplier] = useState<2 | 3 | 4 | 6>(3);

  // Interactive High-Score Simulator sliders
  const [simMode, setSimMode] = useState<RunModeId>(selectedRunMode);
  const [durationSec, setDurationSec] = useState<number>(180);
  const [shardsPerMin, setShardsPerMin] = useState<number>(48);
  const [multUptime, setMultUptime] = useState<number>(45);
  const [tricksPerMin, setTricksPerMin] = useState<number>(10);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const trickTriggerRef = useRef<{
    kind: TrickKind;
    progress: number;
    active: boolean;
  }>({kind: 'flip', progress: 0, active: false});

  const boardPerf = useMemo(
    () => computeBoardPerformance(chassisId, upgrades, DISTRICTS[0]),
    [chassisId, upgrades],
  );

  const trickPreview = useMemo(
    () => getTrickScorePreview(activeTrick, upgrades.gyroLevel, simMultiplier),
    [activeTrick, upgrades.gyroLevel, simMultiplier],
  );

  const simulation = useMemo(
    () =>
      simulateRunProjection({
        chassisId,
        upgrades,
        runModeId: simMode,
        durationSec,
        avgShardsPerMin: shardsPerMin,
        multiplierUptimePct: multUptime,
        avgMultiplierFactor: simMultiplier,
        tricksPerMin,
        grindMetersPerMin: 120,
      }),
    [
      chassisId,
      upgrades,
      simMode,
      durationSec,
      shardsPerMin,
      multUptime,
      simMultiplier,
      tricksPerMin,
    ],
  );

  // Lightweight interactive 3D trick animation preview canvas
  useEffect(() => {
    if (tab !== 'tricks') return;
    const container = canvasMountRef.current;
    if (!container) return;

    const width = container.clientWidth || 420;
    const height = 190;

    const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 30);
    camera.position.set(1.9, 1.35, 2.75);
    camera.lookAt(0, 0.15, 0);

    const key = new THREE.DirectionalLight(0xffffff, 2.1);
    key.position.set(3, 5, 4);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.5);
    rim.position.set(-4, 2, -3);
    const amb = new THREE.AmbientLight(0x94a3b8, 0.7);
    scene.add(key, rim, amb);

    const livery = getLiverySpec(liveryId);
    const chassis = getChassisSpec(chassisId);

    const boardGroup = new THREE.Group();
    const deckGeo = new THREE.BoxGeometry(0.42, 0.055, 1.38);
    const noseGeo = new THREE.BoxGeometry(0.4, 0.05, 0.24);
    const truckGeo = new THREE.BoxGeometry(0.32, 0.05, 0.14);
    const thrusterGeo = new THREE.CylinderGeometry(0.065, 0.045, 0.18, 10);
    thrusterGeo.rotateX(Math.PI / 2);

    const deckMat = new THREE.MeshStandardMaterial({
      color: livery.deckHex,
      metalness: 0.65,
      roughness: 0.28,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: livery.glowHex,
      emissive: livery.glowHex,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.3,
    });

    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    const nose = new THREE.Mesh(noseGeo, accentMat);
    nose.position.set(0, 0.03, -0.74);
    nose.rotation.x = 0.26;
    const tail = new THREE.Mesh(noseGeo, accentMat);
    tail.position.set(0, 0.03, 0.74);
    tail.rotation.x = -0.26;
    boardGroup.add(deckMesh, nose, tail);

    [-0.4, 0.4].forEach((zOff) => {
      const truck = new THREE.Mesh(truckGeo, darkMat);
      truck.position.set(0, -0.055, zOff);
      boardGroup.add(truck);
    });

    const thrCount = chassis.thrusterCount;
    for (let t = 0; t < thrCount; t++) {
      const offsetX = (t - (thrCount - 1) * 0.5) * 0.14;
      const nozzle = new THREE.Mesh(thrusterGeo, accentMat);
      nozzle.position.set(offsetX, -0.02, 0.85);
      boardGroup.add(nozzle);
    }

    const railGeo = new THREE.CylinderGeometry(0.03, 0.03, 3.2, 10);
    railGeo.rotateX(Math.PI / 2);
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.9,
    });
    const railMesh = new THREE.Mesh(railGeo, railMat);
    railMesh.position.set(0, -0.45, 0);

    scene.add(boardGroup, railMesh);

    let raf = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const trig = trickTriggerRef.current;
      if (trig.active) {
        const def = TRICK_CATALOG[trig.kind];
        const speedMult = 1 + (upgrades.gyroLevel - 1) * 0.14;
        trig.progress += (dt * speedMult) / def.duration;
        if (trig.progress >= 1) {
          trig.active = false;
          trig.progress = 0;
        } else {
          const angle = trig.progress * Math.PI * 2 * def.spinTurns;
          boardGroup.position.y = Math.sin(trig.progress * Math.PI) * 0.42;
          boardGroup.rotation.x =
            def.rollAxis === 'x' ? Math.sin(angle * 0.5) * 0.65 : 0.1;
          boardGroup.rotation.y = def.rollAxis === 'y' ? angle : 0.25;
          boardGroup.rotation.z = def.rollAxis === 'z' ? angle : 0;
        }
      } else {
        boardGroup.position.y = Math.sin(elapsed * 2.8) * 0.06;
        boardGroup.rotation.set(0.06, elapsed * 0.75, Math.sin(elapsed * 1.6) * 0.08);
      }

      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };

    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      deckGeo.dispose();
      noseGeo.dispose();
      truckGeo.dispose();
      thrusterGeo.dispose();
      railGeo.dispose();
      deckMat.dispose();
      accentMat.dispose();
      darkMat.dispose();
      railMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [tab, chassisId, liveryId, upgrades.gyroLevel]);

  const triggerPreviewTrick = (kind: TrickKind) => {
    setActiveTrick(kind);
    trickTriggerRef.current = {kind, progress: 0, active: true};
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Trick Lab and Score Simulator"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-white/15 bg-[#0e1422] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              Trick Lab &amp; Score Telemetry Simulator
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Test hover-deck trick physics and forecast high-score runs with your current upgrades.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close Trick Lab"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-white/10 px-6 py-3">
          <button
            type="button"
            onClick={() => setTab('tricks')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'tricks'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            3D Trick Tester &amp; Deck Specs
          </button>
          <button
            type="button"
            onClick={() => setTab('simulator')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'simulator'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            High-Score Run Simulator
          </button>
          <button
            type="button"
            onClick={() => setTab('matrix')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === 'matrix'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Deck Matrix
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {tab === 'tricks' && (
            <div className="space-y-5">
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#090d16]">
                <div ref={canvasMountRef} className="h-[190px] w-full" />
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {TRICK_OPTIONS.map((item) => {
                  const def = TRICK_CATALOG[item.kind];
                  const selected = activeTrick === item.kind;
                  return (
                    <button
                      key={item.kind}
                      type="button"
                      onClick={() => triggerPreviewTrick(item.kind)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                        selected
                          ? 'border-cyan-400/70 bg-cyan-500/15 text-white'
                          : 'border-white/10 bg-[#131b2e] text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{def.name}</span>
                        <RotateCw className="h-3.5 w-3.5 text-cyan-400" />
                      </div>
                      <div className="mt-1 font-mono-tabular text-[11px] text-slate-400">
                        Key {item.keyLabel} · {def.spinTurns}x Spin
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#131b2e] p-4">
                <div>
                  <div className="text-xs text-slate-400">
                    Active Trick Yield (Gyro Lv {upgrades.gyroLevel})
                  </div>
                  <div className="mt-1 font-display text-lg font-bold text-white">
                    {trickPreview.name}{' '}
                    <span className="font-mono-tabular text-emerald-400">
                      +{trickPreview.points} pts
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-xs text-slate-400">
                    Rotation Window: {trickPreview.durationSec}s
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="mr-1 text-xs text-slate-400">Test Mult:</span>
                  {([2, 3, 4, 6] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSimMultiplier(m)}
                      className={`rounded-lg px-2.5 py-1.5 font-mono-tabular text-xs font-bold ${
                        simMultiplier === m
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {m}x
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Gauge className="h-4 w-4 text-cyan-400" />
                  <span>Current Rig Telemetry ({boardPerf.chassisName})</span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3">
                    <div className="text-[11px] text-slate-400">Overdrive Tier 4</div>
                    <div className="mt-1 font-mono-tabular text-base font-bold text-amber-400">
                      {boardPerf.tierSpeedsKmh[3]} km/h
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3">
                    <div className="text-[11px] text-slate-400">Boost Pad Peak</div>
                    <div className="mt-1 font-mono-tabular text-base font-bold text-cyan-400">
                      {boardPerf.boostPeakKmh} km/h
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3">
                    <div className="text-[11px] text-slate-400">Lane Carve Latency</div>
                    <div className="mt-1 font-mono-tabular text-base font-bold text-white">
                      {boardPerf.carveTransitionMs} ms
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#131b2e] p-3">
                    <div className="text-[11px] text-slate-400">Magnet Radius</div>
                    <div className="mt-1 font-mono-tabular text-base font-bold text-emerald-400">
                      {boardPerf.activeMagnetRadiusM}m
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'simulator' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-3 rounded-xl border border-white/10 bg-[#131b2e] p-4">
                  <div className="text-xs font-semibold text-white">Run Parameters</div>

                  <div>
                    <label className="text-[11px] text-slate-400">Run Mode</label>
                    <select
                      value={simMode}
                      onChange={(e) => setSimMode(e.target.value as RunModeId)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#090d16] px-3 py-2 text-xs text-white"
                    >
                      {RUN_MODES.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.scoreScale.toFixed(2)}x Score)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-slate-300">
                      <span>Run Duration</span>
                      <span className="font-mono-tabular">{durationSec}s</span>
                    </div>
                    <input
                      type="range"
                      min={45}
                      max={420}
                      step={15}
                      value={durationSec}
                      onChange={(e) => setDurationSec(Number(e.target.value))}
                      className="mt-1 w-full accent-cyan-400"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-slate-300">
                      <span>Memory Shards / Min</span>
                      <span className="font-mono-tabular">{shardsPerMin}/min</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={110}
                      step={5}
                      value={shardsPerMin}
                      onChange={(e) => setShardsPerMin(Number(e.target.value))}
                      className="mt-1 w-full accent-cyan-400"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-slate-300">
                      <span>Multiplier Uptime</span>
                      <span className="font-mono-tabular">{multUptime}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={95}
                      step={5}
                      value={multUptime}
                      onChange={(e) => setMultUptime(Number(e.target.value))}
                      className="mt-1 w-full accent-amber-400"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-slate-300">
                      <span>Aerial Tricks / Min</span>
                      <span className="font-mono-tabular">{tricksPerMin}/min</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={28}
                      step={2}
                      value={tricksPerMin}
                      onChange={(e) => setTricksPerMin(Number(e.target.value))}
                      className="mt-1 w-full accent-emerald-400"
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-cyan-400/30 bg-[#111c30] p-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-cyan-300">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Flame className="h-3.5 w-3.5" />
                        Projected Run Output
                      </span>
                      <span className="font-mono-tabular font-bold">
                        {simulation.projectedRank}
                      </span>
                    </div>

                    <div className="mt-2 font-mono-tabular text-3xl font-bold text-white">
                      {simulation.projectedScore.toLocaleString()} pts
                    </div>

                    <div className="mt-1 text-xs text-slate-400">
                      Reaches Sector 0{simulation.reachedDistrict.index}:{' '}
                      <span className="text-slate-200">
                        {simulation.reachedDistrict.name}
                      </span>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-white/10 pt-3 font-mono-tabular text-xs">
                      <div className="flex justify-between text-slate-300">
                        <span>Estimated Distance</span>
                        <span>{simulation.projectedDistanceM.toLocaleString()}m</span>
                      </div>
                      <div className="flex justify-between text-cyan-400">
                        <span>Memory Shards Banked</span>
                        <span>+{simulation.projectedShards}</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>Distance Score</span>
                        <span>{simulation.breakdown.distancePoints.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>Shard Score</span>
                        <span>{simulation.breakdown.shardPoints.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-emerald-400">
                        <span>Trick + Grind Score</span>
                        <span>
                          {(
                            simulation.breakdown.trickPoints +
                            simulation.breakdown.grindPoints
                          ).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3 text-[11px] text-slate-400">
                    <Cpu className="h-3.5 w-3.5 text-cyan-400" />
                    <span>
                      Upgrade Thrusters, Capacitors, and Gyroscopes in the Garage to raise peak score potential.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
          {tab === 'matrix' && (
            <SynergyMatrixPanel
              equippedChassis={chassisId}
              upgrades={upgrades}
            />
          )}
        </div>
      </div>
    </div>
  );
}
