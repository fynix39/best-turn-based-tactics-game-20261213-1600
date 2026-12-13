// Salt & Signal: Lighthouse Tactics — all named content: classes, keepers,
// wreck-raiders, the eight lighthouse missions, refits and feats.
// Terrain legend: . shore   ~ tide shallows   W deep water (blocked)
// # reef rock (blocked)   ^ high rocks   f kelp cover   B beacon   D dock
export const COLS = 12, ROWS = 9;

export const CLASSES = {
  keeper:   { label: 'Signal Keeper', icon: 'lantern', color: '#ffd166', hp: 26, move: 4, range: 3, dmg: 7,  speed: 6,
    blurb: 'Keeps the light. Mends allies, marks targets with flares.',
    abilities: [
      { id: 'mend',  name: 'Mend Light', kind: 'heal', range: 3, power: 12, cd: 2, desc: 'Heal an ally for 12' },
      { id: 'flare', name: 'Flare Mark', kind: 'mark', range: 4, power: 25, cd: 2, desc: '+25% hit vs marked foe' } ] },
  cannoneer:{ label: 'Cannoneer', icon: 'cannon', color: '#ef8354', hp: 24, move: 3, range: 4, dmg: 10, speed: 3,
    blurb: 'One loud answer to clustered raiders. Splash damage.',
    abilities: [
      { id: 'broadside', name: 'Broadside', kind: 'splash', range: 4, power: 8, cd: 3, desc: '8 dmg to target + neighbours' },
      { id: 'keg', name: 'Powder Keg', kind: 'splash', range: 3, power: 13, cd: 4, desc: '13 splash, big boom' } ] },
  diver:    { label: 'Harpoon Diver', icon: 'harpoon', color: '#4cc9f0', hp: 28, move: 5, range: 2, dmg: 8, speed: 8,
    blurb: 'Swims the shallows free. Drags foes off high rocks.',
    abilities: [
      { id: 'pull', name: 'Harpoon Pull', kind: 'pull', range: 4, power: 4, cd: 2, desc: 'Drag a foe 2 tiles closer' },
      { id: 'slip', name: 'Slipstream', kind: 'dash', range: 0, power: 3, cd: 3, desc: 'Move again, +3 tiles' } ] },
  warden:   { label: 'Lantern Warden', icon: 'shield', color: '#90e0a8', hp: 38, move: 3, range: 1, dmg: 9, speed: 4,
    blurb: 'A wall with a lamp. Shields friends, shoves raiders.',
    abilities: [
      { id: 'aegis', name: 'Aegis Lamp', kind: 'shield', range: 2, power: 10, cd: 2, desc: 'Ally gains 10 shield' },
      { id: 'shove', name: 'Reef Shove', kind: 'push', range: 1, power: 5, cd: 2, desc: 'Push foe 2 tiles, 5 dmg' } ] },
  scout:    { label: 'Gull Scout', icon: 'gull', color: '#f1fa8c', hp: 20, move: 6, range: 3, dmg: 6, speed: 9,
    blurb: 'Fastest wings on the coast. Marks prey for the guns.',
    abilities: [
      { id: 'mark', name: 'Gull Mark', kind: 'mark', range: 5, power: 25, cd: 2, desc: '+25% hit vs marked foe' },
      { id: 'strike', name: 'Gull Strike', kind: 'strike', range: 5, power: 9, cd: 3, desc: '9 dmg, always hits' } ] },
  tidecaller:{ label: 'Tidecaller', icon: 'wave', color: '#b388ff', hp: 22, move: 4, range: 3, dmg: 8, speed: 5,
    blurb: 'Reads the water like a letter. The sea pushes back.',
    abilities: [
      { id: 'riptide', name: 'Riptide', kind: 'push', range: 3, power: 6, cd: 2, desc: 'Push foe 2 tiles, 6 dmg' },
      { id: 'calm', name: 'Calm Waters', kind: 'heal', range: 3, power: 9, cd: 2, desc: 'Heal an ally for 9' } ] },
  // Wreck-raiders
  raider:   { label: 'Wreck Raider', icon: 'axe', color: '#e05252', hp: 24, move: 4, range: 1, dmg: 8, speed: 5, blurb: 'Boards first, asks never.', abilities: [] },
  archer:   { label: 'Silt Archer', icon: 'bow', color: '#c94f7c', hp: 18, move: 4, range: 3, dmg: 7, speed: 6, blurb: 'Shoots from the kelp.', abilities: [] },
  brute:    { label: 'Barnacle Brute', icon: 'claw', color: '#9d4edd', hp: 42, move: 3, range: 1, dmg: 11, speed: 2, blurb: 'More shell than man.', abilities: [] },
  husk:     { label: 'Fog Husk', icon: 'fog', color: '#8d99ae', hp: 20, move: 5, range: 2, dmg: 7, speed: 7, blurb: 'It wears a drowned coat.', abilities: [] },
  captain:  { label: 'Drowned Captain', icon: 'crown', color: '#ff2e63', hp: 58, move: 4, range: 2, dmg: 12, speed: 6, blurb: 'He still gives orders to the tide.', abilities: [
      { id: 'broadside', name: 'Broadside', kind: 'splash', range: 4, power: 9, cd: 3, desc: 'Splash' } ] },
};

export const ROSTER = [
  { name: 'Mara Venn', cls: 'keeper', story: 'Third keeper of Gullspit Light. Her grandmother lit it with whale oil.' },
  { name: 'Tobin Rusk', cls: 'cannoneer', story: 'Ex-navy gunner. Names every cannonball. This one is "Patience".' },
  { name: 'Sella Ivo', cls: 'diver', story: 'Pearl diver turned harpooner. Holds her breath through whole arguments.' },
  { name: 'Bram Holt', cls: 'warden', story: 'Carries the harbour lamp on a pole taller than he is. Barely.' },
  { name: 'Pip Alden', cls: 'scout', story: 'Fourteen, fearless, and legally a lighthouse employee since Tuesday.' },
  { name: 'Noor Saye', cls: 'tidecaller', story: 'Charts tides in verse. The sea, she insists, rhymes.' },
];

const M = (id, name, place, objective, objText, rows, foes, extra = {}) =>
  ({ id, name, place, objective, objText, rows, foes, ...extra });

export const MISSIONS = [
  M(1, 'First Light at Gullspit', 'Gullspit Light', 'defeat', 'Defeat the wreck-raiders',
    ['....~~......', '..f....#....', '.....~~..f..', '.^....~~....', '....f...^...',
     '..~~....f...', '....#....~~.', '.f....^.....', '.....~~...B.'],
    [['raider', 9, 2], ['raider', 10, 5], ['archer', 11, 3], ['husk', 8, 7]],
    { story: 'Raiders cut the Gullspit lamp-chain at dusk. Mara relights it the hard way.', salvage: 40 }),
  M(2, 'The Kelp Toll', 'Tollhouse Reef', 'capture', 'Hold the beacon 2 rounds',
    ['..~~....f...', '.f...##.....', '....~~...^..', '..^..~~.....', '....f...B...',
     '.....~~..f..', '.#....~~....', '...f....^...', '....~~......'],
    [['raider', 9, 1], ['archer', 10, 4], ['raider', 9, 7], ['husk', 7, 4], ['archer', 11, 6]],
    { story: 'Whoever holds the toll beacon taxes every boat on the reef. Hold it.', salvage: 55, beaconRounds: 2 }),
  M(3, 'Escort the Oil Skiff', 'Marrow Channel', 'escort', 'Escort the oil skiff to the dock',
    ['....WW......', '..f.WW...#..', '....WW..f...', '.^..WW......', '....~~....D.',
     '....WW..^...', '..f.WW......', '....WW...f..', '....~~......'],
    [['raider', 8, 1], ['husk', 9, 4], ['archer', 10, 2], ['raider', 8, 7], ['husk', 10, 6]],
    { story: 'Winter oil for three lights, one leaky skiff, and raiders who know it.', salvage: 65 }),
  M(4, 'Vespers at Salt Abbey', 'Salt Abbey', 'survive', 'Survive 5 rounds — the bell rings at dawn',
    ['...#....f...', '.f....~~....', '....^....#..', '..~~...f....', '....B..~~...',
     '.f....^.....', '....~~...f..', '..#....~~...', '.....f......'],
    [['raider', 9, 1], ['raider', 10, 7], ['archer', 11, 4], ['husk', 8, 4], ['brute', 10, 2]],
    { story: 'The abbey bell must ring at dawn or the fleet sails blind. Keep it standing.', salvage: 75, surviveRounds: 5,
      reinforcements: [{ round: 3, foes: [['husk', 11, 0], ['raider', 11, 8]] }] }),
  M(5, 'The Ashen Ford', 'Ashen Ford', 'defeat', 'Defeat Captain Vesskar\'s shore party',
    ['..~~....^...', '.f..~~......', '....~~..#...', '.^..~~..f...', '....~~...B..',
     '..f.~~......', '....~~..^...', '.#..~~...f..', '....~~......'],
    [['raider', 8, 2], ['brute', 9, 4], ['archer', 11, 1], ['husk', 8, 6], ['archer', 10, 7], ['raider', 10, 3]],
    { story: 'The ford runs grey with ash from the burned signal tower. Take it back.', salvage: 90,
      reinforcements: [{ round: 3, foes: [['husk', 11, 4], ['raider', 11, 5]] }] }),
  M(6, 'Two Lights, One Storm', 'Twin Sisters', 'capture', 'Hold the beacon 2 rounds',
    ['.f....~~....', '....#....f..', '..^..~~.....', '....~~...^..', '..f...B..f..',
     '....~~......', '.^..~~..#...', '....~~...f..', '..f....~~...'],
    [['archer', 10, 0], ['raider', 9, 3], ['brute', 9, 5], ['husk', 8, 4], ['archer', 11, 8], ['raider', 10, 6]],
    { story: 'The Twin Sisters blink in turns. Tonight both must burn at once.', salvage: 105, beaconRounds: 2,
      reinforcements: [{ round: 4, foes: [['husk', 11, 4]] }] }),
  M(7, 'The Sunken Choir', 'Choir Shoals', 'escort', 'Escort the bell barge to the dock',
    ['....~~..f...', '.#..~~......', '....~~..^...', '..f.~~......', '....~~....D.',
     '....~~..f...', '.^..~~......', '....~~..#...', '..f.~~......'],
    [['husk', 8, 1], ['archer', 10, 3], ['brute', 9, 5], ['raider', 8, 7], ['husk', 10, 6], ['archer', 11, 1]],
    { story: 'A new bell for Salt Abbey, crossing shoals that sing when the tide turns.', salvage: 120,
      reinforcements: [{ round: 3, foes: [['raider', 11, 7]] }] }),
  M(8, 'The Drowned Captain', 'Widow\'s Crown Light', 'defeat', 'Defeat the Drowned Captain',
    ['..f....~~...', '....^....#..', '.~~....f....', '....~~...^..', '..#...B.....',
     '....~~...f..', '.f..~~......', '....^....~~.', '..~~....f...'],
    [['captain', 10, 4], ['brute', 9, 2], ['brute', 9, 6], ['archer', 11, 1], ['archer', 11, 7], ['husk', 8, 4]],
    { story: 'Captain Vesskar drowned in 1841. His shore party never got the news.', salvage: 160,
      reinforcements: [{ round: 3, foes: [['husk', 11, 3], ['husk', 11, 5]] }] }),
];

export const REFITS = [
  { id: 'lenses', name: 'Polished Lenses', cost: 60, max: 3, desc: '+5% hit for every keeper', icon: 'lantern' },
  { id: 'powder', name: 'Dry Powder', cost: 70, max: 3, desc: '+1 damage for every keeper', icon: 'cannon' },
  { id: 'boots', name: 'Reef Boots', cost: 55, max: 2, desc: '+1 move for every keeper', icon: 'harpoon' },
  { id: 'plating', name: 'Brass Plating', cost: 65, max: 3, desc: '+4 max HP for every keeper', icon: 'shield' },
  { id: 'charts', name: 'Tide Charts', cost: 50, max: 2, desc: 'Shallows cost 1 less to cross', icon: 'wave' },
  { id: 'bells', name: 'Signal Bells', cost: 80, max: 2, desc: 'Abilities recharge 1 round faster', icon: 'gull' },
];

export const FEATS = [
  { id: 'deadeye', name: 'Deadeye', desc: '+10% hit' },
  { id: 'sturdy', name: 'Salt-Sturdy', desc: '+6 max HP' },
  { id: 'swift', name: 'Swift Boots', desc: '+1 move' },
  { id: 'heavy', name: 'Heavy Hand', desc: '+2 damage' },
];

export const FOE_NAMES = ['Tarfoot', 'Gull-Eater', 'Capstan', 'Undertow', 'Bell-Thief', 'Ferryman',
  'Barnacle', 'Silt', 'Widow', 'Fogmother', 'Lowwater', 'Wreckling', 'Saltbite', 'Drownson'];
