import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  CircleDot,
  Compass,
  Gauge,
  Keyboard,
  Layers3,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Timer,
  Trophy,
  Wind,
  Zap,
} from 'lucide-react';
import {
  startGenieWorld,
  type GenieActionKey,
  type GenieWorldController,
} from '../genie/genieWorld';
import {LIVE_WORLD_ACTIONS, LIVE_WORLD_PRESETS} from '../genie/liveWorldPresets';

interface GenieWorldViewProps {
  onBackToArcade: () => void;
}

type WorldStatus = 'idle' | 'connecting' | 'live' | 'error';

const KEY_MAP: Record<string, GenieActionKey> = {
  KeyW: 'key_w',
  KeyA: 'key_a',
  KeyS: 'key_s',
  KeyD: 'key_d',
  ArrowUp: 'arrow_up',
  ArrowDown: 'arrow_down',
  ArrowLeft: 'arrow_left',
  ArrowRight: 'arrow_right',
};

const CONTROL_KEYS: {key: GenieActionKey; label: string; icon: typeof ArrowUp}[] = [
  {key: 'key_w', label: 'Forward', icon: ArrowUp},
  {key: 'key_a', label: 'Left', icon: ArrowLeft},
  {key: 'key_s', label: 'Brake', icon: ArrowDown},
  {key: 'key_d', label: 'Right', icon: ArrowRight},
];

const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;

export function GenieWorldView({onBackToArcade}: GenieWorldViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controllerRef = useRef<GenieWorldController | null>(null);
  const pressedKeysRef = useRef<Set<GenieActionKey>>(new Set());
  const launchLockRef = useRef(false);

  const [status, setStatus] = useState<WorldStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedPreset, setSelectedPreset] = useState(LIVE_WORLD_PRESETS[0].id);
  const [promptText, setPromptText] = useState(LIVE_WORLD_PRESETS[0].prompt);
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [showControls, setShowControls] = useState(false);
  const [showCustomPrompt, setShowCustomPrompt] = useState(false);
  const [lastAction, setLastAction] = useState('Ready to ride');

  const activePreset = useMemo(
    () => LIVE_WORLD_PRESETS.find((preset) => preset.id === selectedPreset) ?? LIVE_WORLD_PRESETS[0],
    [selectedPreset],
  );

  const releaseAllKeys = useCallback(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) {
      pressedKeysRef.current.clear();
      return;
    }
    for (const key of pressedKeysRef.current) void ctrl.sendKey('key_up', key);
    pressedKeysRef.current.clear();
  }, []);

  const stopSession = useCallback(async () => {
    const ctrl = controllerRef.current;
    controllerRef.current = null;
    releaseAllKeys();
    if (ctrl) await ctrl.stop();
    launchLockRef.current = false;
    setStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
  }, [releaseAllKeys]);

  useEffect(() => {
    return () => {
      const ctrl = controllerRef.current;
      controllerRef.current = null;
      if (ctrl) void ctrl.stop();
    };
  }, []);

  useEffect(() => {
    if (status !== 'live') return;
    const id = window.setInterval(() => {
      setSecondsLeft((remaining) => Math.max(0, remaining - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => {
    if (status === 'live' && secondsLeft === 0) void stopSession();
  }, [secondsLeft, status, stopSession]);

  useEffect(() => {
    if (status !== 'live') return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) return;
      const mapped = KEY_MAP[event.code];
      const ctrl = controllerRef.current;
      if (mapped && ctrl) {
        event.preventDefault();
        pressedKeysRef.current.add(mapped);
        void ctrl.sendKey('key_down', mapped);
      } else if (event.code === 'Space' && ctrl) {
        event.preventDefault();
        setLastAction('Ollie jump');
        void ctrl.steerWorld(LIVE_WORLD_ACTIONS.jump);
      } else if (event.code === 'KeyE' && ctrl) {
        event.preventDefault();
        setLastAction('Turbo surge');
        void ctrl.steerWorld(LIVE_WORLD_ACTIONS.boost);
      } else if (event.code === 'KeyQ' && ctrl) {
        event.preventDefault();
        setLastAction('Aerial trick');
        void ctrl.steerWorld(LIVE_WORLD_ACTIONS.trick);
      } else if (event.code === 'KeyR' && ctrl) {
        event.preventDefault();
        setLastAction('Energy pulse');
        void ctrl.steerWorld(LIVE_WORLD_ACTIONS.pulse);
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const mapped = KEY_MAP[event.code];
      const ctrl = controllerRef.current;
      if (mapped && ctrl && pressedKeysRef.current.has(mapped)) {
        pressedKeysRef.current.delete(mapped);
        void ctrl.sendKey('key_up', mapped);
      }
    };

    const onBlur = () => releaseAllKeys();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      releaseAllKeys();
    };
  }, [releaseAllKeys, status]);

  const choosePreset = (id: string) => {
    const preset = LIVE_WORLD_PRESETS.find((item) => item.id === id);
    if (!preset) return;
    setSelectedPreset(id);
    setPromptText(preset.prompt);
  };

  const launchWorld = async () => {
    if (!videoRef.current || launchLockRef.current) return;
    launchLockRef.current = true;
    setErrorMessage('');
    setStatus('connecting');
    setLastAction('Establishing live connection');

    try {
      // GitHub Pages is static hosting and cannot serve /api routes. Allow an
      // optional separately hosted API origin; Cloud Run uses same-origin by default.
      const apiBase = (import.meta.env.VITE_GENIE_API_BASE ?? '').trim().replace(/\/$/, '');
      const apiUrl = `${apiBase}/api/genie/session`;
      let response: Response;
      try {
        response = await fetch(apiUrl, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
        });
      } catch {
        throw new Error(
          'The Live World server could not be reached. GitHub Pages only hosts the game files; deploy the backend to Cloud Run and set VITE_GENIE_API_BASE to its service URL, or open the Cloud Run version of Skyline Glide.',
        );
      }

      const responseText = await response.text();
      let payload: {interactionId?: string; authToken?: string; error?: string} = {};
      try {
        payload = responseText ? JSON.parse(responseText) as typeof payload : {};
      } catch {
        throw new Error(
          response.status === 404
            ? 'Live World API is not deployed on this website. GitHub Pages is static-only; connect a Cloud Run backend to enable generated worlds.'
            : `Live World server returned an unexpected response (HTTP ${response.status}). Check the Cloud Run deployment.`,
        );
      }

      if (!response.ok || !payload.interactionId || !payload.authToken) {
        throw new Error(payload.error || `Unable to create a Live World session (HTTP ${response.status}). Check the Cloud Run service and Gemini API configuration.`);
      }

      const controller = await startGenieWorld(
        videoRef.current,
        payload.interactionId,
        payload.authToken,
        promptText.trim() || activePreset.prompt,
        (message) => {
          setErrorMessage(message);
          setStatus('error');
        },
        () => {
          controllerRef.current = null;
          launchLockRef.current = false;
          setStatus('idle');
          setLastAction('Session ended');
        },
      );

      controllerRef.current = controller;
      setSecondsLeft(120);
      setStatus('live');
      setLastAction('Ride started');
    } catch (error) {
      launchLockRef.current = false;
      setErrorMessage(error instanceof Error ? error.message : 'Failed to connect to Live World.');
      setStatus('error');
    }
  };

  const runAction = (action: keyof typeof LIVE_WORLD_ACTIONS, label: string) => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    setLastAction(label);
    void ctrl.steerWorld(LIVE_WORLD_ACTIONS[action]);
  };

  const holdKey = (key: GenieActionKey) => {
    const ctrl = controllerRef.current;
    if (!ctrl || pressedKeysRef.current.has(key)) return;
    pressedKeysRef.current.add(key);
    void ctrl.sendKey('key_down', key);
  };

  const releaseKey = (key: GenieActionKey) => {
    const ctrl = controllerRef.current;
    if (!ctrl || !pressedKeysRef.current.has(key)) return;
    pressedKeysRef.current.delete(key);
    void ctrl.sendKey('key_up', key);
  };


  return (
    <main className="relative flex h-full min-h-[560px] w-full items-center justify-center overflow-hidden bg-[#050812] text-white">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        aria-label="Live generated world video"
        className="absolute inset-0 h-full w-full object-cover"
      />

      <div className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(2,6,18,0.48)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-24 bg-gradient-to-b from-[#030611]/70 to-transparent" />

      {status !== 'live' && (
        <section className="relative z-10 mx-4 my-8 w-full max-w-5xl overflow-hidden rounded-[28px] border border-cyan-300/20 bg-[#08101f]/95 shadow-[0_30px_120px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
            <div className="p-6 sm:p-8 lg:p-10">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-300/30 bg-cyan-400/10 text-cyan-200">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-300/80">Skyline Glide / Live Worlds</div>
                  <h1 className="mt-0.5 text-2xl font-black tracking-tight sm:text-3xl">Enter the impossible.</h1>
                </div>
              </div>

              <p className="max-w-xl text-sm leading-6 text-slate-300">
                Explore cinematic worlds generated in real time. Pick a destination, launch your ride, then steer with your keyboard or touch controls.
              </p>

              <div className="mt-7 flex items-center justify-between gap-3">
                <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">Choose your universe</div>
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-slate-400">{LIVE_WORLD_PRESETS.length} environments</span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {LIVE_WORLD_PRESETS.map((preset, index) => {
                  const selected = preset.id === selectedPreset;
                  const swatches = ['from-cyan-400/25 to-blue-600/5', 'from-amber-400/25 to-orange-600/5', 'from-violet-400/25 to-indigo-600/5', 'from-emerald-400/25 to-green-600/5', 'from-sky-400/25 to-blue-600/5', 'from-rose-400/25 to-red-600/5'];
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => choosePreset(preset.id)}
                      disabled={status === 'connecting'}
                      className={`group relative min-h-[94px] overflow-hidden rounded-2xl border p-3 text-left transition-all ${selected ? 'border-cyan-300/70 bg-cyan-300/10 ring-1 ring-cyan-300/20' : 'border-white/10 bg-white/[0.035] hover:border-white/25 hover:bg-white/[0.07]'}`}
                    >
                      <div className={`absolute inset-0 bg-gradient-to-br ${swatches[index % swatches.length]} opacity-80`} />
                      <div className="relative flex h-full flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-bold uppercase tracking-[0.22em] text-slate-400">WORLD 0{index + 1}</span>
                          {selected && <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-300 text-slate-950"><Check className="h-3 w-3" /></span>}
                        </div>
                        <div>
                          <div className="text-sm font-extrabold text-white">{preset.name}</div>
                          <div className="mt-0.5 text-[10px] text-slate-400">{preset.subtitle}</div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowCustomPrompt((value) => !value)}
                className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-cyan-200/90 transition hover:text-cyan-100"
              >
                <Layers3 className="h-3.5 w-3.5" />
                Custom world prompt
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showCustomPrompt ? 'rotate-180' : ''}`} />
              </button>
              {showCustomPrompt && (
                <textarea
                  value={promptText}
                  onChange={(event) => setPromptText(event.target.value)}
                  rows={4}
                  maxLength={5000}
                  className="mt-3 w-full resize-y rounded-2xl border border-white/10 bg-black/30 p-3 text-xs leading-5 text-slate-200 outline-none transition focus:border-cyan-300/50"
                  placeholder="Describe the world you want to ride through..."
                />
              )}

              {status === 'error' && errorMessage && (
                <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-400/25 bg-rose-500/10 p-3 text-xs leading-5 text-rose-100">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onBackToArcade}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs font-bold text-slate-300 transition hover:bg-white/10"
                >
                  Back to 3D Arcade
                </button>
                <button
                  type="button"
                  disabled={status === 'connecting'}
                  onClick={() => void launchWorld()}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 to-sky-400 px-5 py-3 text-xs font-black uppercase tracking-[0.16em] text-slate-950 shadow-[0_8px_35px_rgba(34,211,238,0.22)] transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60 sm:flex-none"
                >
                  {status === 'connecting' ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-900/30 border-t-slate-900" /> Creating world...</> : <><Play className="h-4 w-4 fill-current" /> Launch {activePreset.name}</>}
                </button>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] text-slate-500">
                <span className="inline-flex items-center gap-1.5"><Timer className="h-3 w-3" /> 2-minute session</span>
                <span className="inline-flex items-center gap-1.5"><Gauge className="h-3 w-3" /> Real-time stream</span>
                <span className="inline-flex items-center gap-1.5"><CircleDot className="h-3 w-3 text-emerald-400" /> Cloud session</span>
              </div>
            </div>

            <aside className="relative hidden min-h-[540px] overflow-hidden border-l border-white/10 bg-[radial-gradient(ellipse_at_50%_45%,rgba(8,145,178,0.22),transparent_55%),linear-gradient(145deg,#101d32,#070b16_70%)] p-8 lg:flex lg:flex-col lg:justify-between">
              <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(125,211,252,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(125,211,252,0.12)_1px,transparent_1px)] [background-size:38px_38px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
              <div className="relative">
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-cyan-200/70"><Compass className="h-3.5 w-3.5" /> Your ride protocol</div>
                <h2 className="mt-5 max-w-xs text-4xl font-black leading-[1.05] tracking-tight">A new world every time.</h2>
                <p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">A generated first-person environment. You choose the direction; the world responds to your actions.</p>
              </div>
              <div className="relative space-y-3">
                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-slate-500"><span>Controls</span><Keyboard className="h-3.5 w-3.5" /></div>
                  <div className="mt-3 flex items-center gap-2">
                    {['W','A','S','D'].map((key) => <span key={key} className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 font-mono text-xs font-bold text-slate-200">{key}</span>)}
                    <span className="ml-1 text-[10px] text-slate-500">Steer</span>
                  </div>
                  <div className="mt-2 text-[10px] text-slate-500">SPACE jump · E boost · Q trick · R pulse</div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><Trophy className="h-4 w-4 text-amber-300" /><div className="mt-2 text-xs font-bold">Find your flow</div><div className="mt-1 text-[10px] text-slate-500">Chain movement and tricks</div></div>
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><Wind className="h-4 w-4 text-cyan-300" /><div className="mt-2 text-xs font-bold">Stay in motion</div><div className="mt-1 text-[10px] text-slate-500">A continuous endless route</div></div>
                </div>
              </div>
            </aside>
          </div>
        </section>
      )}

      {status === 'connecting' && (
        <div className="absolute inset-x-0 bottom-8 z-20 flex justify-center">
          <div className="rounded-full border border-cyan-300/20 bg-[#06101f]/90 px-5 py-3 text-xs font-semibold text-cyan-100 shadow-xl backdrop-blur-xl">
            Preparing {activePreset.name} · negotiating secure live stream...
          </div>
        </div>
      )}

      {status === 'live' && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-4 sm:p-6">
            <div className="rounded-2xl border border-white/15 bg-[#06101f]/65 px-4 py-3 shadow-lg backdrop-blur-xl">
              <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.24em] text-cyan-200"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]" /> LIVE WORLD</div>
              <div className="mt-1 text-lg font-black tracking-tight">{activePreset.name}</div>
              <div className="mt-0.5 text-[10px] text-slate-400">{activePreset.subtitle}</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-[#06101f]/65 px-4 py-3 text-right shadow-lg backdrop-blur-xl">
              <div className="flex items-center justify-end gap-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400"><Timer className="h-3 w-3" /> TIME LEFT</div>
              <div className={`mt-1 font-mono text-xl font-black tabular-nums ${secondsLeft < 20 ? 'text-rose-300' : 'text-white'}`}>{formatTime(secondsLeft)}</div>
              <div className="mt-1 h-1 w-24 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-cyan-300 transition-all" style={{width: `${(secondsLeft / 120) * 100}%`}} />
              </div>
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-24 left-4 z-20 max-w-[70%] rounded-xl border border-white/10 bg-[#06101f]/55 px-3 py-2 backdrop-blur-lg sm:bottom-7 sm:left-6">
            <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">Last command</div>
            <div className="mt-0.5 truncate text-xs font-semibold text-cyan-100">{lastAction}</div>
          </div>

          <div className="absolute bottom-5 left-1/2 z-30 flex max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-1.5 rounded-2xl border border-white/15 bg-[#06101f]/85 p-2 shadow-2xl backdrop-blur-2xl sm:gap-2 sm:p-2.5">
            <button type="button" title="Jump (Space)" onClick={() => runAction('jump', 'Ollie jump')} className="flex h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 text-[10px] font-bold text-slate-200 transition hover:border-cyan-300/40 hover:bg-cyan-300/10"><ArrowUp className="h-3.5 w-3.5" /> <span className="hidden sm:inline">JUMP</span></button>
            <button type="button" title="Turbo boost (E)" onClick={() => runAction('boost', 'Turbo surge')} className="flex h-10 items-center gap-1.5 rounded-xl border border-amber-300/25 bg-amber-300/10 px-3 text-[10px] font-bold text-amber-100 transition hover:bg-amber-300/20"><Zap className="h-3.5 w-3.5" /> <span className="hidden sm:inline">BOOST</span></button>
            <button type="button" title="Aerial trick (Q)" onClick={() => runAction('trick', 'Aerial trick')} className="flex h-10 items-center gap-1.5 rounded-xl border border-violet-300/25 bg-violet-300/10 px-3 text-[10px] font-bold text-violet-100 transition hover:bg-violet-300/20"><Sparkles className="h-3.5 w-3.5" /> <span className="hidden sm:inline">TRICK</span></button>
            <button type="button" title="Show control pad" onClick={() => setShowControls((value) => !value)} className="flex h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 text-[10px] font-bold text-slate-200 transition hover:bg-white/10"><Keyboard className="h-3.5 w-3.5" /><span className="hidden sm:inline">PAD</span></button>
            <button type="button" title="Stop session" onClick={() => void stopSession()} className="flex h-10 items-center gap-1.5 rounded-xl bg-rose-500 px-3 text-[10px] font-black text-white transition hover:bg-rose-400"><Square className="h-3.5 w-3.5 fill-current" /><span className="hidden sm:inline">EXIT</span></button>
          </div>

          {showControls && (
            <div className="absolute bottom-24 right-4 z-30 w-44 rounded-2xl border border-white/15 bg-[#06101f]/90 p-3 shadow-2xl backdrop-blur-2xl sm:bottom-24 sm:right-6">
              <div className="mb-2 text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">Touch steering</div>
              <div className="grid grid-cols-3 gap-1.5">
                <span />
                {CONTROL_KEYS.slice(0,1).map(({key,icon:Icon}) => <button key={key} type="button" onPointerDown={(event) => {event.preventDefault(); holdKey(key);}} onPointerUp={() => releaseKey(key)} onPointerLeave={() => releaseKey(key)} onPointerCancel={() => releaseKey(key)} className="flex h-11 touch-none items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-300/10 text-cyan-100"><Icon className="h-4 w-4" /></button>)}
                <span />
                {CONTROL_KEYS.slice(1).map(({key,label,icon:Icon}) => <button key={key} type="button" aria-label={label} onPointerDown={(event) => {event.preventDefault(); holdKey(key);}} onPointerUp={() => releaseKey(key)} onPointerLeave={() => releaseKey(key)} onPointerCancel={() => releaseKey(key)} className="flex h-11 touch-none items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-slate-100"><Icon className="h-4 w-4" /></button>)}
              </div>
              <button type="button" onClick={() => runAction('pulse', 'Energy pulse')} className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-emerald-300/20 bg-emerald-300/10 text-[10px] font-bold text-emerald-100"><RotateCcw className="h-3 w-3" /> ENERGY PULSE (R)</button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
