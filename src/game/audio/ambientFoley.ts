export class AmbientFoleyEngine {
  private ctx: AudioContext | null = null;
  private turbineOsc: OscillatorNode | null = null;
  private turbineGain: GainNode | null = null;
  private turbineFilter: BiquadFilterNode | null = null;

  private grindOsc: OscillatorNode | null = null;
  private grindGain: GainNode | null = null;
  private active = false;
  private muted = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stop();
    }
  }

  public start(ctx: AudioContext) {
    if (this.muted || this.active) return;
    this.ctx = ctx;

    // Subtle speed-reactive hoverboard repulsor hum
    const tOsc = ctx.createOscillator();
    const tFilter = ctx.createBiquadFilter();
    const tGain = ctx.createGain();
    tOsc.type = 'triangle';
    tOsc.frequency.setValueAtTime(72, ctx.currentTime);
    tFilter.type = 'lowpass';
    tFilter.frequency.setValueAtTime(180, ctx.currentTime);
    tGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    tOsc.connect(tFilter);
    tFilter.connect(tGain);
    tGain.connect(ctx.destination);
    tOsc.start();

    // Metallic rail grind shimmer oscillator
    const gOsc = ctx.createOscillator();
    const gGain = ctx.createGain();
    gOsc.type = 'sawtooth';
    gOsc.frequency.setValueAtTime(340, ctx.currentTime);
    gGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    gOsc.connect(gGain);
    gGain.connect(ctx.destination);
    gOsc.start();

    this.turbineOsc = tOsc;
    this.turbineFilter = tFilter;
    this.turbineGain = tGain;
    this.grindOsc = gOsc;
    this.grindGain = gGain;
    this.active = true;
  }

  public update(speedKmh: number, isGrounded: boolean, isGrinding: boolean) {
    if (!this.active || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    if (this.turbineOsc && this.turbineFilter && this.turbineGain) {
      const normalized = Math.min(1, Math.max(0, (speedKmh - 70) / 110));
      const targetFreq = 68 + normalized * 62;
      const targetCutoff = 160 + normalized * 240;
      const targetVol = isGrounded ? 0.018 + normalized * 0.015 : 0.006;

      this.turbineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
      this.turbineFilter.frequency.setTargetAtTime(targetCutoff, now, 0.08);
      this.turbineGain.gain.setTargetAtTime(targetVol, now, 0.08);
    }

    if (this.grindOsc && this.grindGain) {
      const grindVol = isGrinding && isGrounded ? 0.022 : 0.0001;
      const grindFreq = 320 + Math.sin(now * 28) * 35;
      this.grindOsc.frequency.setTargetAtTime(grindFreq, now, 0.03);
      this.grindGain.gain.setTargetAtTime(grindVol, now, 0.04);
    }
  }

  public stop() {
    if (!this.active) return;
    this.active = false;
    try {
      this.turbineOsc?.stop();
      this.grindOsc?.stop();
    } catch {
      // Ignore already-stopped nodes
    }
    this.turbineOsc = null;
    this.turbineFilter = null;
    this.turbineGain = null;
    this.grindOsc = null;
    this.grindGain = null;
  }
}
