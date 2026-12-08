
const Storage = {
  key: 'danzzlone-planet-save-v1',
  data: {
    wallet: 0,                    // total koin untuk membuka planet
    best: {},                     // High Score tiap planet
    unlocked: ['tiny'],           // planet yang sudah terbuka
    maxLevel: {},                 // level tertinggi yang terbuka tiap planet
    planet: 'tiny',               // planet yang dipilih
    level: 1,                     // level yang dipilih
    bestTime: {},                 // waktu tercepat per level, kunci: 'planet-level'
    costume: 'classic',           // kostum yang dipakai
    ownedCostumes: ['classic'],   // kostum yang sudah dibeli
    sound: true, music: true,
  },
  load() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.key));
      if (saved) Object.assign(this.data, saved);
    } catch (e) { /* data rusak / penyimpanan diblokir: pakai default */ }
  },
  save() {
    try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch (e) {}
  },
  bestOf(id) { return this.data.best[id] || 0; },
  bestTimeOf(key) { return this.data.bestTime[key] || 0; },
  submitTime(key, t) {                  // true jika waktu tercepat baru
    const old = this.bestTimeOf(key);
    if (old && t >= old) return false;
    this.data.bestTime[key] = t;
    this.save();
    return true;
  },
  bestOverall() { return Math.max(0, ...Object.values(this.data.best)); },
  maxLevelOf(id) { return this.data.maxLevel[id] || 1; },
  submitScore(id, score) {              // true jika rekor baru
    if (score <= this.bestOf(id)) return false;
    this.data.best[id] = score;
    this.save();
    return true;
  },
};
