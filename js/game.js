
const canvas = $('game');
const ctx = canvas.getContext('2d');

const Game = {
  state: 'menu',          // menu | playing | paused | win | over
  time: 0, gameTime: 0, spin: 0, shake: 0,   // gameTime = waktu dunia permainan (ikut dipercepat), spin = sudut rotasi planet
  width: 0, height: 0, dpr: 1,
  theme: PLANETS[0], planet: null, level: null, player: new Player(),
  levelNo: 1, lives: CONFIG.startLives,
  score: 0, scoreAtStart: 0, coins: 0, levelCoins: 0, levelTime: 0,
  input: { jumpPressed: false },
  held: new Set(),        // tombol lompat yang sedang ditahan

  init() {
    Storage.load();
    this.coins = 0;
    this.resize();
    this.bindInput();
    this.bindButtons();
    this.loadLevel(this.selectedIndex(), Storage.data.level);
    this.toMenu();
    let last = performance.now();
    const loop = now => {
      const dt = Math.min(0.05, (now - last) / 1000); // batasi agar fisika stabil
      last = now;
      this.update(dt);
      this.render(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },

  selectedIndex() { return Math.max(0, PLANETS.findIndex(p => p.id === Storage.data.planet)); },

  resize() {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = window.innerWidth; this.height = window.innerHeight;
    canvas.width = Math.round(this.width * this.dpr);
    canvas.height = Math.round(this.height * this.dpr);
    Background.resize(this.width, this.height);
  },

  // ---------- Alur permainan ----------
  loadLevel(planetIndex, levelNo) {
    this.planetIndex = planetIndex;
    this.theme = PLANETS[planetIndex];
    this.levelNo = Math.min(Math.max(1, levelNo), CONFIG.levelsPerPlanet);
    this.level = buildLevel(this.theme, planetIndex, this.levelNo);
    this.planet = new Planet(this.theme, this.level.R, planetIndex * 91 + 13);
    this.player.reset();
    this.levelCoins = 0; this.levelTime = 0; this.gameTime = 0; this.spin = 0; this.shake = 0;
    Particles.clear();
    UI.planetInfo(this.theme);
  },

  // newRun = true: mulai dari awal (skor 0, nyawa penuh)
  start(planetIndex, levelNo, newRun = true) {
    UI.transition(() => {
      if (newRun) { this.score = 0; this.coins = 0; this.lives = CONFIG.startLives; }
      this.loadLevel(planetIndex, levelNo);
      this.scoreAtStart = this.score;
      this.coinsAtStart = this.coins;
      this.livesAtStart = this.lives;
      Storage.data.planet = this.theme.id; Storage.data.level = this.levelNo; Storage.save();
      this.releaseKeys();
      this.state = 'playing';
      UI.show(null); UI.playing(true); UI.hud(this);
      UI.toast(`Space / ↑ untuk lompat. Ambil SEMUA ${this.level.target} koin, lalu Bintang Emas!`, 3000);
    });
  },

  restart() {
    const dead = this.state === 'over';
    // Setelah Game Over mulai segar; saat pause/menang kembali ke kondisi awal level
    if (!dead) { this.score = this.scoreAtStart; this.coins = this.coinsAtStart; this.lives = this.livesAtStart; }
    this.start(this.planetIndex, this.levelNo, dead);
  },

  toMenu() {
    this.state = 'menu';
    Storage.save();
    UI.playing(false); UI.hideToast(); UI.menu(); UI.show('screenMenu');
  },

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused'; this.releaseKeys(); Storage.save(); UI.hideToast(); UI.show('screenPause');
  },

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing'; UI.show(null);
  },

  completeLevel() {
    this.state = 'win';
    UI.hideToast();
    Sound.play('star');
    const timeBonus = Math.max(0, Math.round((60 - this.levelTime) * 5));
    const lifeBonus = this.lives * 50;
    this.score += CONFIG.starScore + timeBonus + lifeBonus;
    const notes = [];
    if (Storage.submitScore(this.theme.id, this.score)) notes.push('🎉 High Score baru!');
    const timeKey = `${this.theme.id}-${this.levelNo}`;
    if (Storage.submitTime(timeKey, this.levelTime)) notes.push('⏱ Waktu tercepat baru!');
    const last = this.levelNo >= CONFIG.levelsPerPlanet;
    const d = Storage.data;
    if (!last) d.maxLevel[this.theme.id] = Math.max(Storage.maxLevelOf(this.theme.id), this.levelNo + 1);
    // Menamatkan planet juga membuka planet berikutnya secara gratis
    const nextPlanet = PLANETS[this.planetIndex + 1];
    if (last && nextPlanet && !d.unlocked.includes(nextPlanet.id)) {
      d.unlocked.push(nextPlanet.id);
      notes.push(`🪐 ${nextPlanet.name} terbuka!`);   // tampil di kartu hasil, bukan toast
    }
    Storage.save();
    $('winTitle').textContent = last ? 'Planet Tamat!' : 'Level Selesai!';
    $('btnNext').textContent = !last ? 'Level Berikutnya ▶' : nextPlanet ? `Ke ${nextPlanet.name} ▶` : 'Pilih Planet ▶';
    UI.result('winStats', [['Waktu', fmtTime(this.levelTime)], ['Waktu tercepat', fmtTime(Storage.bestTimeOf(timeKey))], ['Bintang', `+${CONFIG.starScore}`], ['Bonus waktu', `+${timeBonus}`], ['Bonus nyawa', `+${lifeBonus}`], ['Total skor', this.score], ['High Score', Storage.bestOf(this.theme.id)]], notes);
    setTimeout(() => { if (this.state === 'win') UI.show('screenWin'); }, 700);
  },

  next() {
    if (this.levelNo < CONFIG.levelsPerPlanet) this.start(this.planetIndex, this.levelNo + 1, false);
    else if (PLANETS[this.planetIndex + 1]) this.start(this.planetIndex + 1, 1, false);
    else this.openPlanets();
  },

  gameOver() {
    this.state = 'over';
    Sound.play('over');
    UI.hideToast();
    const record = Storage.submitScore(this.theme.id, this.score);
    Storage.save();
    UI.result('overStats', [['Planet', this.theme.name], ['Level', this.levelNo], ['Waktu bermain', fmtTime(this.levelTime)], ['Koin didapat', this.coins], ['Skor', this.score], ['High Score', Storage.bestOf(this.theme.id)]], record ? ['🎉 High Score baru!'] : []);
    setTimeout(() => { if (this.state === 'over') UI.show('screenOver'); }, 600);
  },

  openCostumes() {
    this.state = 'menu';
    UI.playing(false); UI.hideToast();
    const handlers = {
      use: id => { Storage.data.costume = id; Storage.save(); Sound.play('click'); UI.costumeList(handlers); },
      buy: c => {
        const d = Storage.data;
        if (d.wallet < c.price) { Sound.play('denied'); return UI.toast(`Koin kurang ${c.price - d.wallet} lagi!`); }
        d.wallet -= c.price; d.ownedCostumes.push(c.id); d.costume = c.id; Storage.save();
        Sound.play('star'); UI.toast(`👕 ${c.name} dipakai!`); UI.costumeList(handlers);
      },
    };
    UI.costumeList(handlers);
    UI.show('screenCostumes');
  },

  openPlanets() {
    this.state = 'menu';
    UI.playing(false); UI.hideToast();
    const handlers = {
      select: (id, n) => { Storage.data.planet = id; Storage.data.level = n; Storage.save(); Sound.play('click'); this.loadLevel(this.selectedIndex(), n); UI.planetList(handlers); },
      play: id => {
        const n = Storage.data.planet === id ? Storage.data.level : Storage.maxLevelOf(id);
        this.start(PLANETS.findIndex(p => p.id === id), n);
      },
      buy: p => {
        const d = Storage.data;
        if (d.wallet < p.price) { Sound.play('denied'); return UI.toast(`Koin kurang ${p.price - d.wallet} lagi!`); }
        d.wallet -= p.price; d.unlocked.push(p.id); d.planet = p.id; d.level = 1; Storage.save();
        Sound.play('star'); UI.toast(`🪐 ${p.name} terbuka!`);
        this.loadLevel(this.selectedIndex(), 1); UI.planetList(handlers);
      },
    };
    UI.planetList(handlers);
    UI.show('screenPlanets');
  },

  // ---------- Logika tiap frame ----------
  // ---------- Kecepatan permainan ----------
  // Dasar level: makin tinggi level & makin sulit planet, makin cepat sejak awal.
  baseScale() { return (1 + (this.theme.speed - 1) * CONFIG.planetSpeedWeight) * (1 + (this.levelNo - 1) * CONFIG.levelSpeedStep); },
  // Pertambahan bertahap selama timer berjalan: mulai x1.00 lalu naik linear (halus) sampai batas.
  ramp() {
    const rate = CONFIG.speedRamp * (1 + (this.levelNo - 1) * CONFIG.rampLevelBoost);
    return Math.min(CONFIG.maxRamp, 1 + rate * this.levelTime);
  },
  scale() { return Math.min(CONFIG.maxScale, this.baseScale() * this.ramp()); },

  // ---------- Logika tiap frame ----------
  update(dt) {
    if (this.state === 'paused') return;
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 3);
    Particles.update(dt);

    if (this.state === 'playing') {
      this.levelTime += dt;                       // timer memakai waktu nyata
      // Seluruh dunia (lari, putaran planet, musuh) berjalan dengan skala waktu S.
      // Jarak lompat tetap sama di semua kecepatan, jadi level selalu bisa diselesaikan;
      // yang berkurang hanya waktu untuk bereaksi.
      const S = this.scale();
      this.player.scale = S;
      let left = dt * S;
      while (left > 1e-6 && this.state === 'playing') {
        const step = Math.min(left, 1 / 90);      // langkah kecil agar tidak menembus benda
        this.gameTime += step;
        updateEnemies(this.level.enemies, this.gameTime);
        this.player.update(step, this.input, this.planet, this.level.solids);
        this.collide();
        this.input.jumpPressed = false;           // satu tekanan = paling banyak satu lompat
        left -= step;
      }
      UI.hud(this);
    }
    this.input.jumpPressed = false;

    // Planet berputar mengikuti laju lari: astronaut tetap di puncak, planet yang bergerak.
    if (this.state === 'menu') this.spin = (this.spin + dt * 0.35) % TAU;
    else this.spin = -this.player.angle;
  },

  // Apakah pemain menyentuh benda di (sudut, titik tengah tinggi)?
  touching(angle, y, halfW, halfH) {
    const p = this.player;
    const dx = Math.abs(angleDiff(p.angle, angle)) * (this.level.R + y);
    return dx < p.halfW + halfW && p.height < y + halfH && p.height + p.tall > y - halfH;
  },

  collide() {
    const lv = this.level, p = this.player;
    const at = (a, h) => polar(a, lv.R + h);

    // Menabrak sisi peti/batu/pagar = terluka (lalu kebal sebentar dan menembusnya)
    if (p.bumped && p.invincible <= 0) { this.hurt(p.bumped); if (this.state !== 'playing') return; }

    for (const c of lv.coins) {
      if (c.taken || !this.touching(c.angle, c.height, 12, 12)) continue;
      c.taken = true;
      this.coins++; this.levelCoins++; this.score += CONFIG.coinScore; Storage.data.wallet++;
      const q = at(c.angle, c.height);
      Particles.burst(q.x, q.y, '#ffd23c', 12, 150, 'star');
      Particles.text(q.x, q.y, `+${CONFIG.coinScore}`);
      Sound.play('coin');
    }

    if (!lv.star && this.levelCoins >= lv.target) {
      lv.star = { angle: this.safeStarAngle((p.angle + Math.PI) % TAU), height: 60 }; // sisi seberang, di tempat yang aman
      Sound.play('power');
      UI.toast('⭐ Bintang Emas muncul di sisi seberang planet!', 2800);
    }

    for (const w of lv.powers) {
      if (w.taken || !this.touching(w.angle, w.height, 16, 16)) continue;
      w.taken = true;
      if (w.type === 'heart') this.lives = Math.min(CONFIG.maxLives, this.lives + 1);
      else p.shield = true;
      const q = at(w.angle, w.height);
      Particles.burst(q.x, q.y, w.type === 'heart' ? '#ff6f9c' : '#6fefff', 20);
      Particles.text(q.x, q.y, w.type === 'heart' ? '+1 Nyawa' : 'Perisai!', '#fff');
      Sound.play('power');
    }

    for (const en of lv.enemies) {
      if (!en.alive || !this.touching(en.angle, en.y, en.halfW - 4, en.halfH - 2)) continue;
      // Slime kalah jika diinjak dari atas
      if (en.type === 'slime' && p.vUp < -20 && p.height > en.y - 6) {
        en.alive = false; p.vUp = 380; this.score += CONFIG.stompScore;
        const q = at(en.angle, en.y);
        Particles.burst(q.x, q.y, '#5cffd6', 22, 200);
        Particles.text(q.x, q.y, `+${CONFIG.stompScore}`, '#8affdf');
        Sound.play('stomp');
      } else if (p.invincible <= 0) {
        this.hurt(en);
        if (this.state !== 'playing') return;
      }
    }

    if (lv.star && this.touching(lv.star.angle, lv.star.height, 22, 22)) {
      const q = at(lv.star.angle, lv.star.height);
      Particles.burst(q.x, q.y, '#fff08a', 55, 320, 'star');
      lv.star = null;
      this.completeLevel();
    }
  },

  // Cari sudut bebas (jauh dari rintangan & musuh) yang terdekat dari sudut awal
  safeStarAngle(base) {
    const lv = this.level, R = lv.R;
    const zones = [...lv.solids.map(s => [s.angle, s.halfW + 30]), ...lv.enemies.map(e => [e.base, e.halfW + e.range * R + 30])];
    const clear = a => zones.every(([za, w]) => Math.abs(angleDiff(a, za)) * R > w);
    for (let d = 0; d < Math.PI; d += 0.03) {
      for (const sgn of [1, -1]) { const a = (base + sgn * d + TAU) % TAU; if (clear(a)) return a; }
    }
    return base;
  },

  hurt(en) {
    const p = this.player;
    p.invincible = CONFIG.invincibleTime;
    p.vUp = 300; p.onGround = false;   // terpental ke atas, tetap berlari
    this.shake = 1;
    const q = polar(p.angle, this.level.R + p.height + 25);
    Particles.burst(q.x, q.y, '#ff6f91', 24, 220);
    Sound.play('hit');
    if (p.shield) { p.shield = false; return UI.toast('🛡️ Perisai melindungimu!', 1500); }
    this.lives--;
    UI.hud(this);
    if (this.lives <= 0) this.gameOver();
  },

  // ---------- Menggambar ----------
  render(dt) {
    const { width: w, height: h } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    Background.draw(ctx, this.time, this.state === 'paused' ? 0 : dt, Math.sin(this.spin));

    // Planet selalu utuh di tengah area bermain (tidak ada kamera yang mengikuti)
    const R = this.level.R;
    const menu = this.state === 'menu';
    const touch = !$('touch').classList.contains('hidden');
    const top = menu ? 0 : w <= 600 ? 190 : h <= 520 ? 62 : 105;   // ruang untuk HUD atas
    const bottom = menu ? 0 : touch && h > 520 ? 96 : 10;                      // ruang untuk tombol sentuh
    const zoom = Math.min(w / (R * 2 + 330), (h - top - bottom) / (R * 2 + 330), 1.5);
    const cy = top + (h - top - bottom) / 2;

    const shake = this.shake * 9;
    ctx.save();
    ctx.translate(w / 2 + (Math.random() - 0.5) * shake, cy + (Math.random() - 0.5) * shake);
    ctx.scale(zoom, zoom);
    ctx.rotate(this.spin);                    // seluruh isi planet ikut berputar
    this.planet.draw(ctx, -this.spin);
    if (!menu) {
      drawEntities(ctx, this.level, this.time);
      this.player.draw(ctx, R, this.time);
    } else {                                  // di menu astronaut berlari di tempat (tetap di puncak)
      Object.assign(this.player, { angle: -this.spin, height: 0, vSide: 120, onGround: true, facing: 1 });
      this.player.run += dt * 10;
      this.player.draw(ctx, R, this.time);
    }
    Particles.draw(ctx, -this.spin);
    ctx.restore();
  },

  // ---------- Input ----------
  releaseKeys() { this.input.jumpPressed = false; this.held.clear(); },

  // Aksi "tombol utama" tiap layar (dipakai Enter, Space, dan Panah Atas)
  confirm() {
    // Layar menang / Game Over: tunggu sebentar agar tidak terlewat saat pemain masih menekan lompat
    if ((this.state === 'win' || this.state === 'over') && performance.now() - UI.shownAt < 600) return;
    const shown = id => !$(id).classList.contains('hidden');
    if (this.state === 'menu' && shown('screenMenu')) this.start(this.selectedIndex(), Storage.data.level);
    else if (this.state === 'paused') this.resume();
    else if (this.state === 'win' && shown('screenWin')) this.next();
    else if (this.state === 'over' && shown('screenOver')) this.restart();
  },

  toggle(key) {
    Storage.data[key] = !Storage.data[key]; Storage.save(); UI.menu();
    const label = { sound: 'Suara', music: 'Musik' }[key];
    UI.toast(`${label}: ${Storage.data[key] ? 'ON' : 'OFF'}`, 1200);
  },

  bindInput() {
    // Hanya dua tombol permainan, fungsinya sama persis: Space atau Panah Atas = lompat.
    // Panah kiri/kanan/bawah dan WASD tidak dipakai lagi.
    const JUMP = ['Space', 'ArrowUp'];
    addEventListener('keydown', e => {
      Sound.unlock();
      if (JUMP.includes(e.code)) {
        // Jika sebuah tombol menu sedang difokus, biarkan tombol itu bekerja sendiri
        if (this.state !== 'playing' && document.activeElement !== document.body) return;
        e.preventDefault();
        if (e.repeat) return;                    // menahan tombol TIDAK mengulang lompat
        const fresh = this.held.size === 0;      // Space + ↑ bersamaan tetap hanya 1 lompat
        this.held.add(e.code);
        if (!fresh) return;
        if (this.state === 'playing') this.input.jumpPressed = true;
        else this.confirm();                     // di menu/popup = tombol utama layar itu
        return;
      }
      if (e.repeat) return;
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.state === 'playing') this.pause();
        else if (this.state === 'paused') this.resume();
        else if (this.state === 'menu') this.toMenu();
      } else if (e.code === 'KeyR' && ['playing', 'paused', 'over', 'win'].includes(this.state)) this.restart();
      else if (e.code === 'KeyM') this.toggle('sound');
      else if (e.code === 'Enter' && document.activeElement === document.body) this.confirm();
    });
    addEventListener('keyup', e => this.held.delete(e.code));
    addEventListener('resize', () => { this.resize(); if (this.state !== 'menu') UI.playing(true); });
    addEventListener('blur', () => this.pause());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); });
    addEventListener('pointerdown', () => Sound.unlock());

    // Tombol sentuh
    const hold = (id, down, up) => {
      const b = $(id);
      const end = () => { if (b.classList.contains('pressed')) { b.classList.remove('pressed'); up(); } };
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('pressed'); down(); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => b.addEventListener(n, end));
      b.addEventListener('contextmenu', e => e.preventDefault());
    };
    hold('tJump', () => this.input.jumpPressed = true, () => {});
    // Ketuk di mana saja pada area permainan = lompat (seperti Chrome Dino di HP)
    canvas.addEventListener('pointerdown', () => { if (this.state === 'playing') this.input.jumpPressed = true; });
  },

  bindButtons() {
    const on = (id, fn) => $(id).addEventListener('click', fn);
    on('btnPlay', () => this.start(this.selectedIndex(), Storage.data.level));
    on('btnPlanets', () => this.openPlanets());
    on('btnHowto', () => UI.show('screenHowto'));
    on('btnPause', () => this.pause());
    on('btnResume', () => this.resume());
    on('btnNext', () => this.next());
    on('btnSound', () => this.toggle('sound'));
    on('btnMusic', () => this.toggle('music'));
    on('btnCostumes', () => this.openCostumes());
    document.querySelectorAll('[data-action="menu"]').forEach(b => b.addEventListener('click', () => this.toMenu()));
    document.querySelectorAll('[data-action="restart"]').forEach(b => b.addEventListener('click', () => this.restart()));
    // Lepas fokus setelah klik agar tombol Space tidak "menekan" tombol lagi
    document.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) { Sound.unlock(); Sound.play('click'); b.blur(); }
    });
  },
};

Game.init();
