// Tideledger data: fish species, fishing spots, baits, gear upgrades and
// the day's light. Everything the game balances on lives here so the
// drawing code (art.js) and the loop (main.js) stay about behaviour.

export const PHASES = [
  { id: 'dawn', name: 'Dawn', from: 5.5, sky: ['#2e4a7a', '#e8906f', '#ffd9a0'], sun: 0.06, water: ['#3d6a8a', '#274b66'], hill: '#3a5a6e', pine: '#2c4a44' },
  { id: 'morning', name: 'Morning', from: 8, sky: ['#7ec3e8', '#bfe6f2', '#fdf3d8'], sun: 0.3, water: ['#4f9db8', '#2e6e8c'], hill: '#5d8a72', pine: '#38604c' },
  { id: 'midday', name: 'Midday', from: 11.5, sky: ['#5fb2e8', '#a8dcf5', '#eafaf2'], sun: 0.55, water: ['#46a8c4', '#27708f'], hill: '#6a9a76', pine: '#3d6b50' },
  { id: 'afternoon', name: 'Afternoon', from: 15, sky: ['#6aa8dc', '#c2e2ee', '#ffe9c4'], sun: 0.76, water: ['#4a96b4', '#2a6484'], hill: '#5d8a6c', pine: '#365e48' },
  { id: 'dusk', name: 'Dusk', from: 18, sky: ['#3a3f74', '#c65f6e', '#ffb36b'], sun: 0.94, water: ['#4a5f8e', '#2c3f63'], hill: '#42486e', pine: '#2e3854' },
  { id: 'night', name: 'Night', from: 20, sky: ['#0d1830', '#1c3050', '#2c4a68'], sun: -1, water: ['#22405e', '#14283f'], hill: '#1c2c42', pine: '#16263a' },
];

export function phaseAt(hour) {
  let p = PHASES[0];
  for (const ph of PHASES) if (hour >= ph.from) p = ph;
  return p;
}

// spots: where you stand. Each reweights the species table and repaints
// the shore. depth is flavour that also nudges far-cast species.
export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', depth: 'shallow · weedy',
    blurb: 'Warm shallows among the reeds. Small, eager fish all day.',
    weights: { perch: 10, dace: 9, bass: 6, carp: 5, pike: 3, boot: 2, can: 2 },
  },
  {
    id: 'channel', name: 'Deep Channel', depth: 'deep · cold current',
    blurb: 'The old river channel. Heavier fish, longer fights.',
    weights: { catfish: 8, salmon: 5, pike: 6, bass: 5, eel: 4, trout: 4, perch: 3, driftwood: 2, boot: 1 },
  },
  {
    id: 'millpond', name: 'Old Millpond', depth: 'still · glassy',
    blurb: 'Still water by the mill wheel. Strange things rise at dawn and night.',
    weights: { carp: 8, koi: 3, eel: 5, trout: 5, dace: 6, perch: 5, can: 2, driftwood: 2 },
  },
];

// species: kg range, coins per kg, fight strength (stamina + surge power),
// active phases (bite weight multiplier outside them is 0.15), art recipe.
export const SPECIES = [
  { id: 'dace', name: 'Silver Dace', rarity: 'common', kg: [0.08, 0.4], price: 14, fight: 0.5, phases: ['morning', 'midday', 'afternoon'], hint: 'daytime shallows', shape: 'slim', body: ['#dfe9ec', '#9fb8c4'], belly: '#f4f8f8', fin: '#7fa3b5', pattern: 'plain' },
  { id: 'perch', name: 'Ember Perch', rarity: 'common', kg: [0.15, 0.9], price: 18, fight: 0.8, phases: ['dawn', 'morning', 'afternoon', 'dusk'], hint: 'dawn & dusk reeds', shape: 'deep', body: ['#f2a65a', '#c96f2e'], belly: '#ffe3b3', fin: '#b34a2e', pattern: 'stripes' },
  { id: 'bass', name: 'Bramble Bass', rarity: 'common', kg: [0.4, 2.2], price: 22, fight: 1.4, phases: ['morning', 'afternoon', 'dusk'], hint: 'weed edges, evenings', shape: 'deep', body: ['#7d9b5a', '#4c6b3a'], belly: '#e6ecc8', fin: '#3e5c30', pattern: 'spots' },
  { id: 'carp', name: 'Mossback Carp', rarity: 'uncommon', kg: [0.8, 4.5], price: 16, fight: 1.8, phases: ['midday', 'afternoon'], hint: 'midday, loves corn', shape: 'round', body: ['#b8a05e', '#7d6c38'], belly: '#efe0b0', fin: '#6b5a2c', pattern: 'scales' },
  { id: 'pike', name: 'Reed Pike', rarity: 'uncommon', kg: [0.9, 5.0], price: 26, fight: 2.2, phases: ['dawn', 'dusk'], hint: 'first & last light', shape: 'long', body: ['#6f9455', '#3f6034'], belly: '#eef0d0', fin: '#33502a', pattern: 'spots' },
  { id: 'catfish', name: 'Channel Catfish', rarity: 'uncommon', kg: [1.2, 7.0], price: 24, fight: 2.6, phases: ['dusk', 'night', 'dawn'], hint: 'deep channel, night', shape: 'round', body: ['#6b7f96', '#3d4f66'], belly: '#cfdce8', fin: '#33445a', pattern: 'plain', whiskers: true },
  { id: 'trout', name: 'Moon Trout', rarity: 'rare', kg: [0.5, 2.8], price: 44, fight: 2.4, phases: ['night', 'dawn'], hint: 'rises under moonlight', shape: 'slim', body: ['#a8c8dc', '#5d84a8'], belly: '#f0f6fa', fin: '#4a6f96', pattern: 'spots' },
  { id: 'eel', name: 'Lantern Eel', rarity: 'rare', kg: [0.6, 3.2], price: 52, fight: 2.8, phases: ['night'], hint: 'night, glow bait', shape: 'eel', body: ['#3f7a6e', '#1f4a44'], belly: '#bfe8d8', fin: '#2c5f54', pattern: 'glow' },
  { id: 'salmon', name: 'Crown Salmon', rarity: 'rare', kg: [2.0, 9.0], price: 48, fight: 3.6, phases: ['morning', 'dusk'], hint: 'channel, dawn & dusk', shape: 'slim', body: ['#e89a8a', '#b85a52'], belly: '#ffe8dc', fin: '#8a3f3a', pattern: 'spots' },
  { id: 'koi', name: 'Golden Koi', rarity: 'legendary', kg: [1.0, 4.0], price: 160, fight: 3.0, phases: ['dawn'], hint: 'millpond at dawn', shape: 'round', body: ['#ffd76e', '#f0a83c'], belly: '#fff3c8', fin: '#e08a2c', pattern: 'patch' },
  { id: 'boot', name: 'Old Boot', rarity: 'junk', kg: [0.7, 0.7], price: 1, fight: 0.2, phases: ['dawn', 'morning', 'midday', 'afternoon', 'dusk', 'night'], hint: 'walked home barefoot', shape: 'junk', body: ['#7a5c40', '#54402c'], belly: '#8a6c4c', fin: '#54402c', pattern: 'plain' },
  { id: 'can', name: 'Rusty Can', rarity: 'junk', kg: [0.2, 0.2], price: 1, fight: 0.15, phases: ['dawn', 'morning', 'midday', 'afternoon', 'dusk', 'night'], hint: 'the lake keeps receipts', shape: 'junk', body: ['#b0b6ba', '#7d8489'], belly: '#c8ced2', fin: '#7d8489', pattern: 'plain' },
  { id: 'driftwood', name: 'Driftwood', rarity: 'junk', kg: [1.1, 1.1], price: 2, fight: 0.3, phases: ['dawn', 'morning', 'midday', 'afternoon', 'dusk', 'night'], hint: 'carved by the current', shape: 'junk', body: ['#a88a64', '#7d6444'], belly: '#c4a87e', fin: '#7d6444', pattern: 'plain' },
];

export const RARITY_COLOR = {
  common: '#cfe3ee', uncommon: '#8fd6a0', rare: '#7cc4ff', legendary: '#ffd76e', junk: '#b8a898',
};

// baits: bite speed + rarity pull + species affinities. Worm is free and
// endless; the rest are bought in the shop and spent per cast.
export const BAITS = [
  { id: 'worm', name: 'Worm', cost: 0, bite: 1.0, rare: 1.0, blurb: 'free & endless, honest work' },
  { id: 'corn', name: 'Sweet Corn', cost: 3, bite: 1.25, rare: 1.1, likes: ['carp', 'dace'], blurb: 'carp cannot resist it' },
  { id: 'grub', name: 'Glow Grub', cost: 6, bite: 1.35, rare: 1.5, likes: ['eel', 'trout', 'catfish'], blurb: 'shines for night hunters' },
  { id: 'fly', name: 'Golden Fly', cost: 14, bite: 1.5, rare: 2.6, likes: ['koi', 'salmon', 'trout'], blurb: 'a legend’s breakfast' },
];

// gear: four upgrade tracks, five levels each (level 1 is what you own).
export const GEAR = [
  { id: 'rod', name: 'Rod', icon: '🎣', levels: ['Bamboo Pole', 'Cane Rod', 'Split-Cane Rod', 'Carbon Rod', 'Moonwood Rod'], costs: [0, 40, 110, 260, 550], blurb: 'farther casts, steadier power meter' },
  { id: 'line', name: 'Line', icon: '🧵', levels: ['Twine', 'Nylon', 'Braided', 'Fluorocarbon', 'Spider Silk'], costs: [0, 35, 95, 230, 480], blurb: 'more tension before the snap' },
  { id: 'lure', name: 'Lure', icon: '✨', levels: ['Plain Hook', 'Painted Jig', 'Spinner', 'Prism Spoon', 'Starlight Lure'], costs: [0, 45, 120, 280, 600], blurb: 'faster bites, rarer fish' },
  { id: 'creel', name: 'Creel', icon: '🧺', levels: ['Small Basket', 'Wicker Creel', 'Deep Creel', 'Iced Chest', 'Bottomless Creel'], costs: [0, 30, 80, 190, 420], blurb: 'hold more fish before selling' },
];

export const CREEL_CAP = [8, 12, 18, 26, 40];
export const LINE_CAP = [100, 118, 138, 162, 190]; // tension ceiling
export const ROD_CAST = [0.72, 0.82, 0.9, 0.97, 1.05]; // max cast reach (fraction of water)
