import type {
  BoardUpgrades,
  DeckChassisId,
  DeckLiveryId,
} from '../types';

export interface BoardChassisSpec {
  id: DeckChassisId;
  name: string;
  tagline: string;
  unlockCost: number;
  baseSpeedBonus: number;
  carveBonus: number;
  jumpBonus: number;
  magnetBonus: number;
  deckLength: number;
  deckWidth: number;
  thrusterCount: 2 | 3 | 4;
  finStyle: 'swept' | 'twin' | 'delta' | 'split' | 'blade' | 'orbital';
}

export interface BoardLiverySpec {
  id: DeckLiveryId;
  name: string;
  unlockCost: number;
  deckHex: number;
  trimHex: number;
  glowHex: number;
  suitHex: number;
  swatchCss: string;
}

export interface UpgradeSpec {
  key: keyof BoardUpgrades;
  title: string;
  shortLabel: string;
  effect: string;
  bonusPerLevel: string;
}

export const BOARD_CHASSIS_CATALOG: BoardChassisSpec[] = [
  {
    id: 'viper',
    name: 'Viper MK-1',
    tagline: 'Balanced street-spec carbon hoverboard with twin repulsor cones.',
    unlockCost: 0,
    baseSpeedBonus: 0,
    carveBonus: 0,
    jumpBonus: 0,
    magnetBonus: 0,
    deckLength: 1.95,
    deckWidth: 0.54,
    thrusterCount: 2,
    finStyle: 'swept',
  },
  {
    id: 'pulse',
    name: 'Pulse Vector',
    tagline: 'Lightweight slalom deck tuned for rapid lane transitions and tricks.',
    unlockCost: 45,
    baseSpeedBonus: 1.2,
    carveBonus: 3.5,
    jumpBonus: 0.6,
    magnetBonus: 0.25,
    deckLength: 1.82,
    deckWidth: 0.5,
    thrusterCount: 2,
    finStyle: 'twin',
  },
  {
    id: 'titan',
    name: 'Titan Railbreaker',
    tagline: 'Wide armored chassis engineered for high-speed rail grinding.',
    unlockCost: 90,
    baseSpeedBonus: 2.2,
    carveBonus: 1.0,
    jumpBonus: 0.4,
    magnetBonus: 0.85,
    deckLength: 2.15,
    deckWidth: 0.64,
    thrusterCount: 3,
    finStyle: 'delta',
  },
  {
    id: 'specter',
    name: 'Specter Aero',
    tagline: 'Forked nose stealth deck with high-lift vertical jump thrusters.',
    unlockCost: 150,
    baseSpeedBonus: 2.8,
    carveBonus: 3.0,
    jumpBonus: 1.25,
    magnetBonus: 0.5,
    deckLength: 2.02,
    deckWidth: 0.52,
    thrusterCount: 3,
    finStyle: 'split',
  },
  {
    id: 'apex',
    name: 'Apex Interceptor',
    tagline: 'Quad-turbine pursuit board built for Sector 03 velocity runs.',
    unlockCost: 230,
    baseSpeedBonus: 4.2,
    carveBonus: 3.8,
    jumpBonus: 0.9,
    magnetBonus: 0.8,
    deckLength: 2.08,
    deckWidth: 0.56,
    thrusterCount: 4,
    finStyle: 'blade',
  },
  {
    id: 'quantum',
    name: 'Quantum Horizon',
    tagline: 'Experimental reactor-core deck with peak attraction and speed.',
    unlockCost: 340,
    baseSpeedBonus: 5.5,
    carveBonus: 4.8,
    jumpBonus: 1.4,
    magnetBonus: 1.4,
    deckLength: 2.12,
    deckWidth: 0.58,
    thrusterCount: 4,
    finStyle: 'orbital',
  },
];

export const BOARD_LIVERY_CATALOG: BoardLiverySpec[] = [
  {
    id: 'obsidian',
    name: 'Obsidian Cyan',
    unlockCost: 0,
    deckHex: 0x161d2e,
    trimHex: 0x94a3b8,
    glowHex: 0x06b6d4,
    suitHex: 0x1e293b,
    swatchCss: '#06b6d4',
  },
  {
    id: 'solar',
    name: 'Solar Amber',
    unlockCost: 30,
    deckHex: 0x1c1917,
    trimHex: 0xd6d3d1,
    glowHex: 0xf59e0b,
    suitHex: 0x292524,
    swatchCss: '#f59e0b',
  },
  {
    id: 'crimson',
    name: 'Apex Crimson',
    unlockCost: 55,
    deckHex: 0x1f1218,
    trimHex: 0xcbd5e1,
    glowHex: 0xef4444,
    suitHex: 0x271722,
    swatchCss: '#ef4444',
  },
  {
    id: 'glacier',
    name: 'Glacier Alloy',
    unlockCost: 80,
    deckHex: 0x1e293b,
    trimHex: 0xf1f5f9,
    glowHex: 0x38bdf8,
    suitHex: 0x0f172a,
    swatchCss: '#38bdf8',
  },
  {
    id: 'circuit',
    name: 'Emerald Circuit',
    unlockCost: 110,
    deckHex: 0x0f1d1a,
    trimHex: 0xa7f3d0,
    glowHex: 0x10b981,
    suitHex: 0x132a23,
    swatchCss: '#10b981',
  },
  {
    id: 'prism',
    name: 'Cobalt Voltage',
    unlockCost: 150,
    deckHex: 0x13172e,
    trimHex: 0xe2e8f0,
    glowHex: 0x60a5fa,
    suitHex: 0x1a203d,
    swatchCss: '#60a5fa',
  },
];

export const UPGRADE_CATALOG: UpgradeSpec[] = [
  {
    key: 'thrusterLevel',
    title: 'Thruster Core',
    shortLabel: 'Speed',
    effect: 'Raises base and top cruising speed across every lane.',
    bonusPerLevel: '+8 km/h per tier',
  },
  {
    key: 'carveLevel',
    title: 'Mag-Carve Trucks',
    shortLabel: 'Agility',
    effect: 'Increases lateral lane-switching speed and board snap.',
    bonusPerLevel: '+18% carve snap',
  },
  {
    key: 'magnetLevel',
    title: 'Shard Magnet',
    shortLabel: 'Attract',
    effect: 'Pulls nearby digital memory shards directly to your deck.',
    bonusPerLevel: '+1.4m pull radius',
  },
  {
    key: 'capacitorLevel',
    title: 'Multiplier Capacitor',
    shortLabel: 'Duration',
    effect: 'Extends 2x and 3x score multiplier duration.',
    bonusPerLevel: '+2.5s active time',
  },
  {
    key: 'shieldLevel',
    title: 'Shock Shield',
    shortLabel: 'Armor',
    effect: 'Absorbs one obstacle collision and recharges faster per tier.',
    bonusPerLevel: '-6s recharge time',
  },
  {
    key: 'gyroLevel',
    title: 'Trick Gyro',
    shortLabel: 'Style',
    effect: 'Boosts aerial flip rotation speed and trick score payout.',
    bonusPerLevel: '+25% trick bonus',
  },
];

export function getChassisSpec(id: DeckChassisId): BoardChassisSpec {
  return (
    BOARD_CHASSIS_CATALOG.find((item) => item.id === id) ??
    BOARD_CHASSIS_CATALOG[0]
  );
}

export function getLiverySpec(id: DeckLiveryId): BoardLiverySpec {
  return (
    BOARD_LIVERY_CATALOG.find((item) => item.id === id) ??
    BOARD_LIVERY_CATALOG[0]
  );
}
