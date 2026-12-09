export interface LiveWorldPreset {
  id: string;
  name: string;
  subtitle: string;
  accent: string;
  prompt: string;
}

export const LIVE_WORLD_PRESETS: LiveWorldPreset[] = [
  {
    id: 'neon-skyrail',
    name: 'Neon Skyrail',
    subtitle: 'Rain-soaked megacity',
    accent: 'cyan',
    prompt: 'Endless neon cyber-city skyrail with luminous cyan lanes, rain-soaked glass towers, glowing signs and sweeping elevated turns.',
  },
  {
    id: 'sunset-coast',
    name: 'Solar Coast',
    subtitle: 'Golden-hour ocean highway',
    accent: 'amber',
    prompt: 'Continuous first-person futuristic hoverboard ride along an endless elevated coastal skyway at golden hour. Turquoise ocean glows far below, warm sun flares across polished white track panels, graceful sea cliffs and distant futuristic resorts drift by. The hoverboard nose remains visible at the bottom of frame. Floating luminous energy rings, collectible light orbs, sweeping banked turns and occasional low overhead arches create a flowing arcade ride. Maintain forward motion, coherent track geometry, cinematic motion and a stable first-person viewpoint.',
  },
  {
    id: 'orbital',
    name: 'Orbit Runner',
    subtitle: 'A highway above Earth',
    accent: 'violet',
    prompt: 'Continuous first-person magnetic hoverboard ride on an endless orbital transit ribbon above the curved blue Earth. A sleek board nose is visible at the bottom of frame. Vast starfield, slow-moving orbital stations, distant satellites, luminous violet and electric-blue lane markers, holographic gates and floating energy pickups. The track is a clear continuous three-lane path with readable upcoming obstacles and sweeping banked turns. Cinematic scale, smooth forward travel and consistent first-person camera.',
  },
  {
    id: 'overgrown',
    name: 'Verdant Ruins',
    subtitle: 'Nature reclaims the city',
    accent: 'emerald',
    prompt: 'Continuous first-person hoverboard ride through an endless overgrown elevated transit route in a beautiful abandoned future city. Giant trees grow through glass towers, vines drape across bridges, waterfalls descend into mist far below and shafts of sunlight illuminate mossy track panels. The hoverboard nose stays visible at the bottom of frame. Glowing green seed-like energy pickups, safe readable arches, broken-track warning lights and gentle banked turns. Keep the path continuous and the camera stable.',
  },
  {
    id: 'arctic',
    name: 'Aurora Express',
    subtitle: 'Frozen glass and northern lights',
    accent: 'sky',
    prompt: 'Continuous first-person hoverboard ride along an endless transparent ice skyway above a vast frozen world at night. Green and magenta aurora ribbons move across a deep navy sky, distant ice mountains and frozen waterfalls pass on the horizon, frost glitters along the track edges. The board nose remains visible at the bottom of frame. Cyan beacons, crystalline energy pickups and clear obstacle gates guide the three-lane route. Smooth forward motion, readable geometry and cinematic atmosphere.',
  },
  {
    id: 'volcanic',
    name: 'Magma Circuit',
    subtitle: 'A route through a volcanic caldera',
    accent: 'rose',
    prompt: 'Continuous first-person magnetic hoverboard ride on an endless engineered track circling a spectacular volcanic caldera. Rivers of glowing lava illuminate dark basalt cliffs, sparks drift through smoky air and distant eruptions light the clouds. The board nose remains visible at the bottom of frame. Bright amber lane lights, red warning gates, floating heat-energy pickups and dramatic but readable banked turns. Keep the track continuous, safe arcade-like and visually coherent.',
  },
  {
    id: 'sky-garden',
    name: 'Sky Garden',
    subtitle: 'Floating islands above the clouds',
    accent: 'emerald',
    prompt: 'First-person hoverboard ride on an endless elevated garden causeway connecting floating islands above a sea of clouds. Giant luminous flowers, waterfalls spilling into mist, glass bridges, soft sunrise, birds gliding in the distance and bioluminescent collectible petals. Keep a clear three-lane track, visible board nose, readable upcoming gates, smooth forward motion and a stable camera.',
  },
  {
    id: 'undersea',
    name: 'Abyssal Run',
    subtitle: 'A glass tunnel beneath the ocean',
    accent: 'sky',
    prompt: 'First-person magnetic board ride through an endless transparent glass transit tunnel beneath a vivid deep ocean. Huge whales and manta rays glide outside, coral towers and ancient submerged structures pass by, shafts of sunlight ripple through blue water and glowing pearl pickups mark the lanes. Keep the track continuous with clear lane markings, safe readable obstacles, stable first-person framing and smooth forward movement.',
  },
  {
    id: 'desert',
    name: 'Mirage Drift',
    subtitle: 'Neon highways across the dunes',
    accent: 'amber',
    prompt: 'First-person hoverboard ride on an endless elevated ribbon road crossing enormous golden desert dunes at twilight. A futuristic oasis city glows on the horizon, dust devils spiral far away, mirrored monoliths and neon checkpoints line the route, and warm amber energy orbs float above the lanes. Include a visible board nose, clear three-lane geometry, gentle banked turns, stable camera and continuous forward travel.',
  },
];

export const LIVE_WORLD_ACTIONS = {
  jump: 'Perform one clean high ollie jump, rising above the track and landing smoothly back in the centre lane.',
  boost: 'Trigger a powerful short turbo speed surge with bright energy trails, keeping the route stable and continuous.',
  driftLeft: 'Lean into a controlled stylish drift toward the left lane, then stabilise.',
  driftRight: 'Lean into a controlled stylish drift toward the right lane, then stabilise.',
  trick: 'Perform a stylish aerial hoverboard spin trick, then land smoothly while continuing forward.',
  pulse: 'Create a brief luminous energy pulse around the hoverboard, illuminating nearby track details.',
} as const;
