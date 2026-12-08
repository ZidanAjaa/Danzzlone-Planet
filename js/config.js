
const CONFIG = {
  runSpeed: 200,         // kecepatan lari otomatis pada kecepatan permainan x1 (pixel/detik)
  acceleration: 1500,    // seberapa cepat mencapai kecepatan lari saat mulai
  jumpPower: 520,        // satu lompat dengan tinggi tetap (puncak sekitar 100 px)

  // --- Kecepatan permainan naik bertahap selama timer berjalan ---
  // Kecepatan = faktor dasar level x pertambahan waktu. Pertambahan selalu mulai dari x1.00.
  speedRamp: 0.010,        // tambahan per detik (0.010 = +10% tiap 10 detik)
  rampLevelBoost: 0.10,    // tiap level naik, laju pertambahan ini +10% lebih cepat
  maxRamp: 1.8,            // batas pertambahan akibat waktu
  levelSpeedStep: 0.06,    // kecepatan dasar naik 6% tiap level
  planetSpeedWeight: 0.5,  // seberapa besar nilai 'speed' planet memengaruhi kecepatan dasar
  maxScale: 2.4,           // batas mutlak kecepatan permainan
  gravity: 1350,         // tarikan ke pusat planet
  maxLives: 5,
  startLives: 3,
  invincibleTime: 1.1,   // detik (waktu permainan) kebal setelah terluka
  levelsPerPlanet: 6,
  coinScore: 10,
  stompScore: 50,
  starScore: 100,
};

// Daftar planet. Untuk menambah planet baru, salin satu blok lalu ubah nilainya.
const PLANETS = [
  {
    id: 'tiny', name: 'Tiny Planet', difficulty: 'Mudah', price: 0,
    desc: 'Kelilingi planet, kumpulkan koin, dan hindari rintangan!',
    radius: 225, speed: 1.0, gravity: 1.0, grip: 1.0, hazard: 0,
    colors: { soil: '#d9a05b', soilDark: '#9a6535', grass: '#6dbb35', grassDark: '#3f8a2a', leaf: '#4fae3c', leafLight: '#8fdb55', rock: '#8d86a8', glow: '#4f8dff', flower: '#ffffff' },
    enemies: ['spike', 'slime'],
  },
  {
    id: 'candy', name: 'Planet Permen', difficulty: 'Sedang', price: 120,
    desc: 'Gravitasi ringan, drone mulai berpatroli.',
    radius: 250, speed: 1.15, gravity: 0.85, grip: 1.0, hazard: 1,
    colors: { soil: '#ffd3a6', soilDark: '#c9825f', grass: '#ff7fb5', grassDark: '#c9488a', leaf: '#b86bff', leafLight: '#e3adff', rock: '#7fd6e0', glow: '#ff7ad9', flower: '#fff27a' },
    enemies: ['spike', 'slime', 'drone'],
  },
  {
    id: 'ice', name: 'Planet Es', difficulty: 'Sulit', price: 300,
    desc: 'Permukaan licin! Mulai mengerem lebih awal.',
    radius: 265, speed: 1.3, gravity: 1.0, grip: 0.3, hazard: 2,
    colors: { soil: '#9fc4ee', soilDark: '#587bb5', grass: '#e8f8ff', grassDark: '#9ed3ee', leaf: '#4db6c4', leafLight: '#c5f6f5', rock: '#6f8fc9', glow: '#8ff0ff', flower: '#6fd0ff' },
    enemies: ['spike', 'slime', 'drone'],
  },
  {
    id: 'lava', name: 'Planet Lava', difficulty: 'Ekstrem', price: 600,
    desc: 'Gravitasi berat dan musuh sangat cepat.',
    radius: 285, speed: 1.55, gravity: 1.15, grip: 0.85, hazard: 3,
    colors: { soil: '#6b3c46', soilDark: '#33202e', grass: '#59475f', grassDark: '#ff6a2a', leaf: '#d9482f', leafLight: '#ffa23c', rock: '#4a4058', glow: '#ff6a3d', flower: '#ffd23c' },
    enemies: ['spike', 'slime', 'drone', 'spike'],
  },
];

// Kostum astronaut. Untuk menambah kostum, salin satu blok lalu ubah warnanya.
// accessory: '' (tanpa), 'antenna', 'ears', atau 'crown'
const COSTUMES = [
  { id: 'classic', name: 'Astronaut Klasik', price: 0,   suit: '#ffffff', shade: '#bfc3e6', limb: '#f4f5ff', limbBack: '#c7c9e2', pack: '#aeb0d4', scarf: '#e63950', scarfLight: '#ff4a5e', visor: ['#2b62c9', '#070b2e'], badge: '#ffc93c', accessory: '' },
  { id: 'pilot',   name: 'Pilot Oranye',     price: 40,  suit: '#ffb347', shade: '#e0701a', limb: '#ffc26b', limbBack: '#e8923a', pack: '#c25a12', scarf: '#2b62c9', scarfLight: '#4a86ee', visor: ['#6fe0ff', '#0b3a66'], badge: '#ffffff', accessory: '' },
  { id: 'kitty',   name: 'Kucing Pink',      price: 80,  suit: '#ffd6ec', shade: '#f08cc0', limb: '#ffe6f3', limbBack: '#f3b2d6', pack: '#d96aa8', scarf: '#8b5cf6', scarfLight: '#a98bff', visor: ['#ff8ad8', '#4a145f'], badge: '#fff27a', accessory: 'ears' },
  { id: 'alien',   name: 'Alien Hijau',      price: 120, suit: '#b6f5a0', shade: '#4fae3c', limb: '#caffb8', limbBack: '#8fdb55', pack: '#3f8a2a', scarf: '#ffd23c', scarfLight: '#ffe68a', visor: ['#a06bff', '#1b0b4a'], badge: '#ff6a2a', accessory: 'antenna' },
  { id: 'royal',   name: 'Raja Emas',        price: 200, suit: '#ffe27a', shade: '#d9962a', limb: '#fff0a8', limbBack: '#e8b84a', pack: '#b8741a', scarf: '#7a2fd9', scarfLight: '#a366ff', visor: ['#3b3fd9', '#0a0a3a'], badge: '#ff4a5e', accessory: 'crown' },
];
const costumeById = id => COSTUMES.find(c => c.id === id) || COSTUMES[0];
