import {useCallback, useEffect, useRef, useState} from 'react';
import {AlertCircle, Play, Square, Zap} from 'lucide-react';
import {
  CYBER_SKATE_WORLD_PROMPT,
  startGenieWorld,
  type GenieActionKey,
  type GenieWorldController,
} from '../genie/genieWorld';

interface GenieWorldViewProps {
  onBackToArcade: () => void;
}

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

export function GenieWorldView({onBackToArcade}: GenieWorldViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controllerRef = useRef<GenieWorldController | null>(null);
  const pressedKeysRef = useRef<Set<GenieActionKey>>(new Set());

  const [status, setStatus] = useState<'idle' | 'connecting' | 'live' | 'error'>(
    'idle',
  );
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [promptText, setPromptText] = useState<string>(CYBER_SKATE_WORLD_PROMPT);
  const [secondsLeft, setSecondsLeft] = useState<number>(120);

  const stopSession = useCallback(async () => {
    const ctrl = controllerRef.current;
    controllerRef.current = null;
    pressedKeysRef.current.clear();
    if (ctrl) {
      await ctrl.stop();
    }
    setStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
  }, []);

  useEffect(() => {
    return () => {
      const ctrl = controllerRef.current;
      controllerRef.current = null;
      if (ctrl) {
        void ctrl.stop();
      }
    };
  }, []);

  useEffect(() => {
    if (status !== 'live') return;
    setSecondsLeft(120);
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => {
    if (status !== 'live') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const mapped = KEY_MAP[e.code];
      if (mapped && controllerRef.current) {
        e.preventDefault();
        pressedKeysRef.current.add(mapped);
        void controllerRef.current.sendKey('key_down', mapped);
      } else if (e.code === 'Space' && controllerRef.current) {
        e.preventDefault();
        void controllerRef.current.steerWorld(
          'Ollie jump high off the hover-skateboard over a cyber barrier',
        );
      } else if (e.code === 'KeyE' && controllerRef.current) {
        e.preventDefault();
        void controllerRef.current.steerWorld(
          'Trigger turbo speed surge through glowing cyan memory shards',
        );
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = KEY_MAP[e.code];
      if (mapped && controllerRef.current && pressedKeysRef.current.has(mapped)) {
        pressedKeysRef.current.delete(mapped);
        void controllerRef.current.sendKey('key_up', mapped);
      }
    };

    const onBlur = () => {
      const ctrl = controllerRef.current;
      if (!ctrl) return;
      for (const k of pressedKeysRef.current) {
        void ctrl.sendKey('key_up', k);
      }
      pressedKeysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [status]);

  const handleLaunch = async () => {
    if (!videoRef.current) return;
    setErrorMessage('');
    setStatus('connecting');

    try {
      const res = await fetch('/api/genie/session', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
      });
      const payload = (await res.json()) as {
        interactionId?: string;
        authToken?: string;
        error?: string;
      };

      if (!res.ok || !payload.interactionId || !payload.authToken) {
        throw new Error(
          payload.error ||
            'Unable to start Genie 4 session. Verify that the Cloud Run service has GEMINI_API_KEY configured.',
        );
      }

      const controller = await startGenieWorld(
        videoRef.current,
        payload.interactionId,
        payload.authToken,
        promptText,
        (msg) => {
          setErrorMessage(msg);
          setStatus('error');
        },
        () => {
          controllerRef.current = null;
          setStatus('idle');
        },
      );

      controllerRef.current = controller;
      setStatus('live');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Failed to connect to Genie 4 Live World.',
      );
      setStatus('error');
    }
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#080b12]">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="h-full w-full object-cover"
      />

      {status !== 'live' && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#080b12]/90 p-4 pt-20">
          <div className="w-full max-w-xl rounded-2xl border border-white/15 bg-[#0e1422] p-6 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">
              Genie 4 Live Cyber World
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Stream a real-time interactive 720p cyber-skateboarding world via WebRTC.
              Requires the Cloud Run service to have a Gemini API key configured securely.
            </p>

            <label className="mt-4 block text-xs font-medium text-slate-400">
              World Setup Prompt
              <textarea
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                rows={3}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080b12] p-3 text-xs leading-relaxed text-slate-200 focus:border-cyan-400 focus:outline-none"
              />
            </label>

            {status === 'error' && errorMessage && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-950/50 p-3 text-xs text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onBackToArcade}
                className="whitespace-nowrap shrink-0 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
              >
                Return to 3D Arcade
              </button>
              <button
                type="button"
                disabled={status === 'connecting'}
                onClick={() => void handleLaunch()}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-cyan-500 px-5 py-2.5 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-400 disabled:opacity-60"
              >
                <Play className="h-4 w-4" />
                {status === 'connecting' ? 'Connecting...' : 'Launch World'}
              </button>
            </div>
          </div>
        </div>
      )}

      {status === 'live' && (
        <div className="pointer-events-auto fixed bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-white/15 bg-[#0b101b]/92 px-4 py-2.5 shadow-xl">
          <span className="font-mono-tabular text-xs font-semibold text-cyan-300 whitespace-nowrap">
            {secondsLeft}s remaining
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            onClick={() =>
              void controllerRef.current?.steerWorld(
                'Trigger turbo speed surge through glowing cyan memory shards',
              )
            }
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-cyan-400/30 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
          >
            <Zap className="h-3.5 w-3.5" />
            Speed Surge (E)
          </button>
          <button
            type="button"
            onClick={() => void stopSession()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-400"
          >
            <Square className="h-3.5 w-3.5" />
            Stop Session
          </button>
        </div>
      )}
    </div>
  );
}
