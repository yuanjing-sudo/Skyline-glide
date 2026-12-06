import type {TrickName} from '../types';

export interface ActiveTrickState {
  active: boolean;
  name: TrickName;
  progress: number; // 0..1
  duration: number;
  basePoints: number;
  rollAxis: 'x' | 'y' | 'z';
  spinTurns: number;
}

export interface TrickDefinition {
  name: TrickName;
  basePoints: number;
  duration: number;
  rollAxis: 'x' | 'y' | 'z';
  spinTurns: number;
}

export type TrickKind = 'flip' | 'shuvit' | 'grab' | 'spin';

export const TRICK_CATALOG: Record<TrickKind, TrickDefinition> = {
  flip: {
    name: 'Cyber Kickflip',
    basePoints: 180,
    duration: 0.42,
    rollAxis: 'z',
    spinTurns: 1,
  },
  shuvit: {
    name: '360 Mag-Shuvit',
    basePoints: 240,
    duration: 0.48,
    rollAxis: 'y',
    spinTurns: 1,
  },
  grab: {
    name: 'Indy Rail Grab',
    basePoints: 210,
    duration: 0.45,
    rollAxis: 'x',
    spinTurns: 0.4,
  },
  spin: {
    name: 'Overdrive Spin',
    basePoints: 320,
    duration: 0.56,
    rollAxis: 'y',
    spinTurns: 2,
  },
};

export class TrickController {
  private state: ActiveTrickState = {
    active: false,
    name: 'Cyber Kickflip',
    progress: 0,
    duration: 0.42,
    basePoints: 180,
    rollAxis: 'z',
    spinTurns: 1,
  };

  private airChainCount = 0;

  public reset() {
    this.state.active = false;
    this.state.progress = 0;
    this.airChainCount = 0;
  }

  public onLanded() {
    this.state.active = false;
    this.state.progress = 0;
    this.airChainCount = 0;
  }

  public isBusy(): boolean {
    return this.state.active;
  }

  public triggerTrick(
    kind: keyof typeof TRICK_CATALOG,
    gyroLevel: number,
  ): ActiveTrickState | null {
    if (this.state.active) return null;
    const def = TRICK_CATALOG[kind];
    const speedFactor = 1 / (1 + (gyroLevel - 1) * 0.1);
    this.airChainCount += 1;

    this.state = {
      active: true,
      name: def.name,
      progress: 0,
      duration: def.duration * speedFactor,
      basePoints: Math.round(
        def.basePoints * (1 + (gyroLevel - 1) * 0.25) * (1 + (this.airChainCount - 1) * 0.35),
      ),
      rollAxis: def.rollAxis,
      spinTurns: def.spinTurns,
    };
    return this.state;
  }

  public step(dt: number): {
    completed: boolean;
    trickName: TrickName;
    points: number;
    state: ActiveTrickState;
  } {
    if (!this.state.active) {
      return {
        completed: false,
        trickName: this.state.name,
        points: 0,
        state: this.state,
      };
    }

    this.state.progress += dt / Math.max(0.1, this.state.duration);
    if (this.state.progress >= 1) {
      this.state.active = false;
      this.state.progress = 1;
      return {
        completed: true,
        trickName: this.state.name,
        points: this.state.basePoints,
        state: this.state,
      };
    }

    return {
      completed: false,
      trickName: this.state.name,
      points: 0,
      state: this.state,
    };
  }

  public getState(): ActiveTrickState {
    return this.state;
  }
}
