import type {BiomeTheme, DistrictId} from '../types';

export interface DistrictSpec {
  id: DistrictId;
  index: number;
  name: string;
  subtitle: string;
  biomeTheme: BiomeTheme;
  collectibleLabel: string;
  hazardLabel: string;
  startDistance: number;
  endDistance: number;
  fogHex: number;
  fogDensity: number;
  skyTopHex: number;
  skyHorizonHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  keyLightHex: number;
  rimLightHex: number;
  accentHex: number;
  secondaryAccentHex: number;
  scoreBonusFactor: number;
  speedBonus: number;
  movingTramChance: number;
  droneChance: number;
  railChance: number;
  trafficDensity: number;
}

export const DISTRICTS: DistrictSpec[] = [
  {
    id: 'neon_transit',
    index: 1,
    name: 'Cyber Skyscrapers',
    subtitle: 'Futuristic neon towers, maglev trams, and digital memory shards',
    biomeTheme: 'cyber',
    collectibleLabel: 'Memory Shards',
    hazardLabel: 'Maglev Trams & Drones',
    startDistance: 0,
    endDistance: 320,
    fogHex: 0x070a12,
    fogDensity: 0.011,
    skyTopHex: 0x04070f,
    skyHorizonHex: 0x0c1a30,
    hemiSkyHex: 0x38bdf8,
    hemiGroundHex: 0x0b101d,
    keyLightHex: 0xffedd5,
    rimLightHex: 0x06b6d4,
    accentHex: 0x06b6d4,
    secondaryAccentHex: 0xf59e0b,
    scoreBonusFactor: 1.0,
    speedBonus: 0,
    movingTramChance: 0.25,
    droneChance: 0.18,
    railChance: 0.3,
    trafficDensity: 0.65,
  },
  {
    id: 'night_city',
    index: 2,
    name: 'Night City Market',
    subtitle: 'Midnight apartments & street markets — grab fresh fruits, dodge trash bins',
    biomeTheme: 'night_city',
    collectibleLabel: 'Fresh Fruits',
    hazardLabel: 'Trash Cans & Dumpsters',
    startDistance: 320,
    endDistance: 640,
    fogHex: 0x0c1020,
    fogDensity: 0.0115,
    skyTopHex: 0x050814,
    skyHorizonHex: 0x1b2342,
    hemiSkyHex: 0xfde68a,
    hemiGroundHex: 0x10162b,
    keyLightHex: 0xffedd5,
    rimLightHex: 0xf59e0b,
    accentHex: 0xf59e0b,
    secondaryAccentHex: 0x2dd4bf,
    scoreBonusFactor: 1.25,
    speedBonus: 1.8,
    movingTramChance: 0.22,
    droneChance: 0.24,
    railChance: 0.32,
    trafficDensity: 0.5,
  },
  {
    id: 'slimy_sewer',
    index: 3,
    name: 'Slimy Sewer',
    subtitle: 'Glowing alchemical potions, gradient slime monsters & skyward catapult exit',
    biomeTheme: 'sewer',
    collectibleLabel: 'Color Potions',
    hazardLabel: 'Gradient Slime Monsters',
    startDistance: 640,
    endDistance: 960,
    fogHex: 0x081611,
    fogDensity: 0.014,
    skyTopHex: 0x040d0a,
    skyHorizonHex: 0x112b1f,
    hemiSkyHex: 0x4ade80,
    hemiGroundHex: 0x0a1c14,
    keyLightHex: 0xd9f99d,
    rimLightHex: 0x22c55e,
    accentHex: 0x22c55e,
    secondaryAccentHex: 0xa855f7,
    scoreBonusFactor: 1.45,
    speedBonus: 3.4,
    movingTramChance: 0.2,
    droneChance: 0.35,
    railChance: 0.28,
    trafficDensity: 0.15,
  },
  {
    id: 'galaxy_run',
    index: 4,
    name: 'Galaxy Run',
    subtitle: 'Catapulted into deep space — leap star-to-star for yellow stars, dodge dull meteors',
    biomeTheme: 'galaxy',
    collectibleLabel: 'Yellow Stars',
    hazardLabel: 'Dark Meteors',
    startDistance: 960,
    endDistance: 1280,
    fogHex: 0x040511,
    fogDensity: 0.0055,
    skyTopHex: 0x020208,
    skyHorizonHex: 0x110e2e,
    hemiSkyHex: 0x93c5fd,
    hemiGroundHex: 0x09081f,
    keyLightHex: 0xfef08a,
    rimLightHex: 0x38bdf8,
    accentHex: 0xfacc15,
    secondaryAccentHex: 0x818cf8,
    scoreBonusFactor: 1.75,
    speedBonus: 5.2,
    movingTramChance: 0.15,
    droneChance: 0.4,
    railChance: 0.45,
    trafficDensity: 0.1,
  },
  {
    id: 'blossom_meadow',
    index: 5,
    name: 'Starry Blossom Meadow',
    subtitle: 'Hundreds of meadow flowers & twilight trees — leap fallen trunks, collect purple & pink hearts',
    biomeTheme: 'meadow',
    collectibleLabel: 'Purple & Pink Hearts',
    hazardLabel: 'Fallen Tree Trunks',
    startDistance: 1280,
    endDistance: 999999,
    fogHex: 0x11152b,
    fogDensity: 0.0085,
    skyTopHex: 0x080b1c,
    skyHorizonHex: 0x291c3a,
    hemiSkyHex: 0xf9a8d4,
    hemiGroundHex: 0x122618,
    keyLightHex: 0xfef3c7,
    rimLightHex: 0xec4899,
    accentHex: 0xe879f9,
    secondaryAccentHex: 0x34d399,
    scoreBonusFactor: 2.0,
    speedBonus: 6.8,
    movingTramChance: 0.15,
    droneChance: 0.3,
    railChance: 0.35,
    trafficDensity: 0.05,
  },
];

export function getDistrictForDistance(distance: number): {
  district: DistrictSpec;
  progress: number;
} {
  for (const district of DISTRICTS) {
    if (distance < district.endDistance) {
      const span = Math.max(1, district.endDistance - district.startDistance);
      const progress = Math.min(
        1,
        Math.max(0, (distance - district.startDistance) / span),
      );
      return {district, progress};
    }
  }
  const last = DISTRICTS[DISTRICTS.length - 1];
  return {district: last, progress: 1};
}

export function getDistrictById(id: DistrictId): DistrictSpec {
  return DISTRICTS.find((d) => d.id === id) ?? DISTRICTS[0];
}
