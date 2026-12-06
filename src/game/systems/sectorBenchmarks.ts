import {getChassisSpec} from './boardsCatalog';
import {getRunModeSpec, type RunModeId} from './dailyChallenges';
import {DISTRICTS, type DistrictSpec} from './districts';
import {TRICK_CATALOG, type TrickKind} from './trickSystem';
import {getChallengeInfo, type BoardUpgrades, type DeckChassisId} from '../types';

export interface BoardPerformanceProfile {
  chassisName: string;
  tierSpeedsKmh: [number, number, number, number];
  boostPeakKmh: number;
  carveTransitionMs: number;
  jumpApexMeters: number;
  baseMagnetRadiusM: number;
  activeMagnetRadiusM: number;
  multiplierDurationSec: number;
  shieldCooldownSec: number;
  gyroBonusFactor: number;
}

export interface ScoreProjectionInput {
  chassisId: DeckChassisId;
  upgrades: BoardUpgrades;
  runModeId: RunModeId;
  durationSec: number;
  avgShardsPerMin: number;
  multiplierUptimePct: number; // 0..100
  avgMultiplierFactor: 2 | 3 | 4 | 6;
  tricksPerMin: number;
  grindMetersPerMin: number;
}

export interface ScoreProjectionResult {
  projectedDistanceM: number;
  projectedShards: number;
  reachedDistrict: DistrictSpec;
  projectedScore: number;
  projectedRank: string;
  nextRankTarget: number;
  breakdown: {
    distancePoints: number;
    shardPoints: number;
    trickPoints: number;
    grindPoints: number;
  };
}

export function computeBoardPerformance(
  chassisId: DeckChassisId,
  upgrades: BoardUpgrades,
  district: DistrictSpec = DISTRICTS[0],
): BoardPerformanceProfile {
  const chassis = getChassisSpec(chassisId);
  const baseSpeed =
    22 +
    (upgrades.thrusterLevel - 1) * 2.2 +
    chassis.baseSpeedBonus +
    district.speedBonus;

  const tierSpeedsKmh: [number, number, number, number] = [
    Math.round(baseSpeed * 3.6),
    Math.round((baseSpeed + 3.8) * 3.6),
    Math.round((baseSpeed + 7.6) * 3.6),
    Math.round((baseSpeed + 11.4) * 3.6),
  ];

  const boostPeakKmh = Math.round((baseSpeed + 11.4 + 11.5) * 3.6);
  const carveLambda = 13 + (upgrades.carveLevel - 1) * 2.5 + chassis.carveBonus;
  const carveTransitionMs = Math.round((2.6 / carveLambda) * 1000);

  const jumpVel = 14.8 + chassis.jumpBonus;
  const jumpApexMeters = Number(((jumpVel * jumpVel) / (2 * 38)).toFixed(2));

  const baseMagnetRadiusM = Number(
    (1.65 + (upgrades.magnetLevel - 1) * 1.45 + chassis.magnetBonus).toFixed(2),
  );
  const activeMagnetRadiusM = Number((baseMagnetRadiusM + 5.8).toFixed(2));

  const multiplierDurationSec = Number(
    (10 + (upgrades.capacitorLevel - 1) * 2.5).toFixed(1),
  );
  const shieldCooldownSec = Math.max(12, 34 - (upgrades.shieldLevel - 1) * 5);
  const gyroBonusFactor = Number(
    (1 + (upgrades.gyroLevel - 1) * 0.2).toFixed(2),
  );

  return {
    chassisName: chassis.name,
    tierSpeedsKmh,
    boostPeakKmh,
    carveTransitionMs,
    jumpApexMeters,
    baseMagnetRadiusM,
    activeMagnetRadiusM,
    multiplierDurationSec,
    shieldCooldownSec,
    gyroBonusFactor,
  };
}

export function simulateRunProjection(
  input: ScoreProjectionInput,
): ScoreProjectionResult {
  const mode = getRunModeSpec(input.runModeId);
  const chassis = getChassisSpec(input.chassisId);
  const minutes = Math.max(0.25, input.durationSec / 60);

  const projectedShards = Math.round(
    input.avgShardsPerMin * minutes * mode.shardDensityBonus,
  );
  const avgTier = Math.min(
    4,
    Math.max(mode.startingTier, 1 + Math.floor(projectedShards / 24)),
  );

  const avgBaseSpeedMs =
    22 +
    (input.upgrades.thrusterLevel - 1) * 2.2 +
    chassis.baseSpeedBonus +
    (avgTier - 1) * 3.8 +
    3.5;

  const projectedDistanceM = Math.round(avgBaseSpeedMs * input.durationSec);

  let reachedDistrict = DISTRICTS[0];
  for (const d of DISTRICTS) {
    if (projectedDistanceM >= d.startDistance) {
      reachedDistrict = d;
    }
  }

  const effectiveMult =
    1 +
    (input.multiplierUptimePct / 100) * (input.avgMultiplierFactor - 1);

  const avgSectorFactor =
    (DISTRICTS[0].scoreBonusFactor + reachedDistrict.scoreBonusFactor) * 0.5;

  const distancePoints = Math.round(
    projectedDistanceM *
      (1 + (avgTier - 1) * 0.35) *
      avgSectorFactor *
      effectiveMult *
      mode.scoreScale,
  );

  const shardPoints = Math.round(
    projectedShards * 25 * effectiveMult * mode.scoreScale,
  );

  const gyroFactor = 1 + (input.upgrades.gyroLevel - 1) * 0.2;
  const avgTrickBase = 210 * gyroFactor;
  const trickPoints = Math.round(
    input.tricksPerMin * minutes * avgTrickBase * effectiveMult * mode.scoreScale,
  );

  const grindPoints = Math.round(
    input.grindMetersPerMin *
      minutes *
      mode.railFrequencyBonus *
      4.5 *
      effectiveMult *
      mode.scoreScale,
  );

  const projectedScore =
    distancePoints + shardPoints + trickPoints + grindPoints;
  const challenge = getChallengeInfo(projectedScore);

  return {
    projectedDistanceM,
    projectedShards,
    reachedDistrict,
    projectedScore,
    projectedRank: challenge.rank,
    nextRankTarget: challenge.nextTarget,
    breakdown: {
      distancePoints,
      shardPoints,
      trickPoints,
      grindPoints,
    },
  };
}

export function getTrickScorePreview(
  kind: TrickKind,
  gyroLevel: number,
  multiplier: number,
): {name: string; spinTurns: number; points: number; durationSec: number} {
  const def = TRICK_CATALOG[kind];
  const gyroBonus = 1 + (gyroLevel - 1) * 0.2;
  const duration = def.duration / (1 + (gyroLevel - 1) * 0.14);
  return {
    name: def.name,
    spinTurns: def.spinTurns,
    points: Math.round(def.basePoints * gyroBonus * multiplier),
    durationSec: Number(duration.toFixed(2)),
  };
}
