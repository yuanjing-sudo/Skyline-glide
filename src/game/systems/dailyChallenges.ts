export type RunModeId =
  | 'standard'
  | 'overdrive_rush'
  | 'multiplier_blitz'
  | 'rail_tour';

export interface RunModeSpec {
  id: RunModeId;
  name: string;
  tagline: string;
  startingTier: number;
  shardDensityBonus: number;
  multiplierFrequencyBonus: number;
  railFrequencyBonus: number;
  scoreScale: number;
}

export const RUN_MODES: RunModeSpec[] = [
  {
    id: 'standard',
    name: 'Skyrail Standard',
    tagline: 'Balanced progression through all four cyber-city sectors.',
    startingTier: 1,
    shardDensityBonus: 1.0,
    multiplierFrequencyBonus: 1.0,
    railFrequencyBonus: 1.0,
    scoreScale: 1.0,
  },
  {
    id: 'overdrive_rush',
    name: 'Overdrive Rush',
    tagline: 'Launch directly at Speed Tier 3 with denser digital memory shards.',
    startingTier: 3,
    shardDensityBonus: 1.3,
    multiplierFrequencyBonus: 1.0,
    railFrequencyBonus: 1.0,
    scoreScale: 1.15,
  },
  {
    id: 'multiplier_blitz',
    name: 'Multiplier Blitz',
    tagline: 'Frequent 2x and 3x pickups for intense high-score challenge chasing.',
    startingTier: 1,
    shardDensityBonus: 1.0,
    multiplierFrequencyBonus: 1.75,
    railFrequencyBonus: 1.1,
    scoreScale: 1.05,
  },
  {
    id: 'rail_tour',
    name: 'Rail & Trick Tour',
    tagline: 'Extra skyrails, ramps, and elevated tram paths for trick combos.',
    startingTier: 1,
    shardDensityBonus: 1.1,
    multiplierFrequencyBonus: 1.15,
    railFrequencyBonus: 1.85,
    scoreScale: 1.1,
  },
];

export interface DailyChallengeSpec {
  dateKey: string;
  title: string;
  modeId: RunModeId;
  targetScore: number;
  bonusShards: number;
  description: string;
}

export function getDailyChallengeSpec(): DailyChallengeSpec {
  const now = new Date();
  const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const dayHash =
    now.getFullYear() * 372 + (now.getMonth() + 1) * 31 + now.getDate();
  const mode = RUN_MODES[dayHash % RUN_MODES.length];
  const targetScore = 10000 + (dayHash % 5) * 3500;
  const bonusShards = 45 + (dayHash % 4) * 15;

  return {
    dateKey,
    title: `Daily Circuit · ${mode.name}`,
    modeId: mode.id,
    targetScore,
    bonusShards,
    description: `Score ${targetScore.toLocaleString()} points in ${mode.name} to claim ${bonusShards} bonus shards.`,
  };
}

export function getRunModeSpec(id: RunModeId): RunModeSpec {
  return RUN_MODES.find((m) => m.id === id) ?? RUN_MODES[0];
}
