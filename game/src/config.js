// Tideledger Cove — all tuning data in one place: view geometry, the day,
// spots, species, baits, rods, gear and weather. No logic lives here.

export const VIEW = { w: 1280, h: 800, sceneW: 936, panelX: 936, panelW: 344 };
export const SURFACE_Y = 332;          // waterline inside the scene
export const DOCK = { x: 150, deckY: 300, tipX: 238, tipY: 196 };
export const DAY = { startMin: 360, endMin: 1140, seconds: 372, target: 750 };
export const START_COINS = 40;

export const SPOTS = [
  { id: 'reed', name: 'Reed Shallows', short: 'SHALLOWS', depth: 0.28, bite: 1.25, rare: 0.6,
    blurb: 'Fast bites, small fish, tall reeds.' },
  { id: 'deep', name: 'Lantern Deep', short: 'THE DEEP', depth: 0.78, bite: 0.85, rare: 1.7,
    blurb: 'Slow water under the buoy lanterns. Rich.' },
  { id: 'rocks', name: 'Gull Rocks', short: 'GULL ROCKS', depth: 0.52, bite: 1.0, rare: 1.15,
    blurb: 'Strong fighters around the rocks.' },
];

// pattern: plain | stripes | spots | glow | eel | boot. time: dawn|day|dusk|any.
// depth is the band centre (0 surface .. 1 bottom) the species prefers.
export const SPECIES = [
  { id: 'minnow', name: 'Reed Minnow', rarity: 1, kg: [0.08, 0.35], price: 14, strength: 0.35,
    pattern: 'plain', body: '#7fae5a', fin: '#4d7a38', belly: '#d9e8b8', depth: 0.18, time: 'any', spot: 'reed' },
  { id: 'perch', name: 'Sunperch', rarity: 1, kg: [0.3, 1.1], price: 18, strength: 0.5,
    pattern: 'stripes', body: '#e8b84b', fin: '#b57e22', belly: '#f7e3ac', depth: 0.3, time: 'day', spot: 'reed' },
  { id: 'bream', name: 'Copper Bream', rarity: 2, kg: [0.8, 2.6], price: 22, strength: 0.7,
    pattern: 'spots', body: '#c47b4a', fin: '#8a4f28', belly: '#f0c9a0', depth: 0.45, time: 'day', spot: 'rocks' },
  { id: 'trout', name: 'Starback Trout', rarity: 2, kg: [0.7, 2.2], price: 28, strength: 0.85,
    pattern: 'spots', body: '#3f9a8c', fin: '#22665c', belly: '#cfe8dd', depth: 0.4, time: 'dawn', spot: 'rocks' },
  { id: 'bass', name: 'Gullrock Bass', rarity: 2, kg: [1.2, 4.0], price: 26, strength: 1.05,
    pattern: 'stripes', body: '#5d8a4e', fin: '#38592c', belly: '#d8e4bc', depth: 0.5, time: 'any', spot: 'rocks' },
  { id: 'pike', name: 'Brine Pike', rarity: 3, kg: [1.5, 5.0], price: 32, strength: 1.25,
    pattern: 'spots', body: '#4a7fb5', fin: '#2c5480', belly: '#c8dcee', depth: 0.55, time: 'dusk', spot: 'rocks' },
  { id: 'koi', name: 'Ember Koi', rarity: 3, kg: [1.0, 3.4], price: 46, strength: 1.0,
    pattern: 'spots', body: '#e86a2e', fin: '#b5441a', belly: '#ffd9ae', depth: 0.35, time: 'dawn', spot: 'reed' },
  { id: 'catfish', name: 'Velvet Catfish', rarity: 3, kg: [2.0, 6.5], price: 34, strength: 1.35,
    pattern: 'plain', body: '#6a5a8c', fin: '#453a63', belly: '#c4b8dc', depth: 0.82, time: 'dusk', spot: 'deep' },
  { id: 'eel', name: 'Glass Eel', rarity: 3, kg: [0.6, 2.0], price: 52, strength: 0.9,
    pattern: 'eel', body: '#a8dcd8', fin: '#6aaca8', belly: '#e4f4f2', depth: 0.7, time: 'any', spot: 'deep' },
  { id: 'cod', name: 'Lantern Cod', rarity: 4, kg: [2.5, 7.5], price: 42, strength: 1.5,
    pattern: 'glow', body: '#2e7a72', fin: '#1a4f4a', belly: '#a8d8cc', depth: 0.85, time: 'any', spot: 'deep' },
  { id: 'moonfin', name: 'Moonfin', rarity: 4, kg: [1.8, 5.5], price: 64, strength: 1.45,
    pattern: 'glow', body: '#8a6ac8', fin: '#5a4094', belly: '#ddd0f4', depth: 0.6, time: 'dusk', spot: 'rocks' },
  { id: 'crown', name: 'Crown Lanternfish', rarity: 5, kg: [4.0, 11.0], price: 84, strength: 1.9,
    pattern: 'glow', body: '#2a3a6e', fin: '#e8b84b', belly: '#8a9ac8', depth: 0.9, time: 'dusk', spot: 'deep' },
  { id: 'boot', name: 'Old Boot', rarity: 1, kg: [0.9, 1.4], price: 3, strength: 0.3,
    pattern: 'boot', body: '#7a5a3a', fin: '#54402a', belly: '#a8845c', depth: 0.6, time: 'any', spot: 'any' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', cost: 0, rare: 1.0, bite: 1.1, blurb: 'Free forever. Honest.' },
  { id: 'shrimp', name: 'Brine Shrimp', cost: 6, rare: 1.5, bite: 1.0, blurb: 'Rare fish notice it.' },
  { id: 'moth', name: 'Glow Moth', cost: 14, rare: 2.4, bite: 0.9, blurb: 'Deep things rise for it.' },
];

export const RODS = [
  { name: 'Willow Rod', cost: 0, power: 1.0, cap: 100 },
  { name: 'Ashwood Rod', cost: 150, power: 1.18, cap: 112 },
  { name: 'Lanternwood Rod', cost: 400, power: 1.38, cap: 126 },
];

export const GEAR = [
  { id: 'line', name: 'Braided Line', cost: 90, blurb: 'Tension climbs 25% slower.' },
  { id: 'creel', name: 'Big Creel', cost: 70, blurb: 'Creel holds 14 fish, not 8.' },
  { id: 'lantern', name: 'Dock Lantern', cost: 80, blurb: 'Dusk bites come 40% faster.' },
];

export const WEATHERS = [
  { id: 'calm', name: 'Calm', bite: 1.0 },
  { id: 'breeze', name: 'Breeze', bite: 1.15 },
  { id: 'rain', name: 'Rain', bite: 1.35 },
];

// Daily contract templates; three are dealt each morning (seeded).
export const CONTRACTS = [
  { id: 'koi2', text: 'Land 2 Ember Koi', goal: 2, reward: 120, kind: 'species', species: 'koi' },
  { id: 'big4', text: 'Land a fish of 4.0 kg+', goal: 1, reward: 80, kind: 'big', kg: 4.0 },
  { id: 'perfect3', text: 'Hook 3 perfect bites', goal: 3, reward: 90, kind: 'perfect' },
  { id: 'catch8', text: 'Count 8 catches in the log', goal: 8, reward: 70, kind: 'catches' },
  { id: 'rare2', text: 'Land 2 fish of rarity 3+', goal: 2, reward: 110, kind: 'rare' },
  { id: 'worth500', text: 'Reach 500 day worth', goal: 500, reward: 100, kind: 'worth' },
];

export const FIGHT = {
  hookWindow: 0.95, perfectWindow: 0.38, slackLimit: 9, slackTime: 2.6,
  sweetLo: 35, sweetHi: 78,
};
