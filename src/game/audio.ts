import {AmbientFoleyEngine} from './audio/ambientFoley';

export class SoundEffects {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private foley = new AmbientFoleyEngine();

  private musicTimer: number | null = null;
  private stepIdx = 0;
  private currentSpeedTier = 1;
  private currentMultiplier = 1;
  private isPlayingRun = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.foley.setMuted(muted);
    if (muted) {
      this.stopMusicLoop();
    } else if (this.isPlayingRun && this.musicEnabled) {
      this.startMusicLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusicLoop();
    } else if (this.isPlayingRun && !this.muted) {
      this.startMusicLoop();
    }
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setRunMusicState(playing: boolean, speedTier: number, multiplier: number) {
    this.isPlayingRun = playing;
    this.currentSpeedTier = speedTier;
    this.currentMultiplier = multiplier;
    if (playing && !this.muted) {
      const ctx = this.ensureContext();
      if (ctx) {
        this.foley.start(ctx);
      }
      if (this.musicEnabled && this.musicTimer === null) {
        this.startMusicLoop();
      }
    } else {
      this.stopMusicLoop();
      this.foley.stop();
    }
  }

  public updateRunFoley(speedKmh: number, isGrounded: boolean, isGrinding: boolean) {
    this.foley.update(speedKmh, isGrounded, isGrinding);
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext})
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private startMusicLoop() {
    if (this.musicTimer !== null) return;
    const bassScale = [55, 55, 65.41, 73.42, 55, 82.41, 73.42, 65.41];
    const arpScale = [220, 261.63, 329.63, 392.0, 440, 392.0, 329.63, 261.63];

    const tick = () => {
      if (!this.isPlayingRun || !this.musicEnabled || this.muted) {
        this.musicTimer = null;
        return;
      }

      const ctx = this.ensureContext();
      if (ctx) {
        const now = ctx.currentTime;
        const step = this.stepIdx % 16;

        // Punchy synthwave sub-bass pulse
        const bassFreq = bassScale[Math.floor(step / 2) % bassScale.length];
        const bassOsc = ctx.createOscillator();
        const bassFilter = ctx.createBiquadFilter();
        const bassGain = ctx.createGain();
        bassOsc.type = 'sawtooth';
        bassOsc.frequency.setValueAtTime(bassFreq, now);
        bassFilter.type = 'lowpass';
        bassFilter.frequency.setValueAtTime(
          260 + this.currentSpeedTier * 110 + (this.currentMultiplier > 1 ? 140 : 0),
          now,
        );
        bassGain.gain.setValueAtTime(0.032, now);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        bassOsc.connect(bassFilter);
        bassFilter.connect(bassGain);
        bassGain.connect(ctx.destination);
        bassOsc.start(now);
        bassOsc.stop(now + 0.14);

        // Crisp high arpeggiator on active tiers or multipliers
        if (this.currentSpeedTier >= 2 || this.currentMultiplier > 1 || step % 2 === 0) {
          const arpFreq =
            arpScale[step % arpScale.length] * (this.currentMultiplier >= 3 ? 1.5 : 1);
          const arpOsc = ctx.createOscillator();
          const arpGain = ctx.createGain();
          arpOsc.type = 'triangle';
          arpOsc.frequency.setValueAtTime(arpFreq, now);
          arpGain.gain.setValueAtTime(0.016, now);
          arpGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);
          arpOsc.connect(arpGain);
          arpGain.connect(ctx.destination);
          arpOsc.start(now);
          arpOsc.stop(now + 0.1);
        }
      }

      this.stepIdx += 1;
      const intervalMs = Math.max(95, 148 - (this.currentSpeedTier - 1) * 14);
      this.musicTimer = window.setTimeout(tick, intervalMs);
    };

    this.musicTimer = window.setTimeout(tick, 120);
  }

  private stopMusicLoop() {
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playShard(combo: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const semitone = Math.min(combo, 14);
    const freq = 587.33 * Math.pow(2, semitone / 12);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.48, now + 0.085);

    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playMultiplier(factor: 2 | 3 | 6) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes =
      factor >= 6
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : factor === 3
          ? [523.25, 659.25, 783.99, 1046.5]
          : [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const start = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.055, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  public playPowerup(kind: 'magnet' | 'shield' | 'boost') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'boost' ? 'sawtooth' : 'sine';
    const startFreq = kind === 'boost' ? 220 : kind === 'shield' ? 330 : 392;
    const endFreq = kind === 'boost' ? 880 : kind === 'shield' ? 660 : 784;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.2);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playSpeedTierUp(tier: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = 260 + tier * 95;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.15, now + 0.28);

    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  public playCatapultLaunch() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Hydraulic spring thump
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(160, now);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.26);
    thumpGain.gain.setValueAtTime(0.18, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.29);

    // Ascending cosmic launch sweep
    const sweep = ctx.createOscillator();
    const sweepGain = ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(185, now + 0.04);
    sweep.frequency.exponentialRampToValueAtTime(1180, now + 0.72);
    sweepGain.gain.setValueAtTime(0.085, now + 0.04);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    sweep.connect(sweepGain);
    sweepGain.connect(ctx.destination);
    sweep.start(now + 0.04);
    sweep.stop(now + 0.8);
  }

  public playTrickLanded() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playNearMiss() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.1);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playShieldAbsorb() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.25);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.29);
  }

  public playJump() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(430, now + 0.14);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playCarve() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(250, now);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.06);

    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playDuck() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.11);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playCrash() {
    this.stopMusicLoop();
    this.foley.stop();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.34);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public dispose() {
    this.stopMusicLoop();
    this.foley.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
