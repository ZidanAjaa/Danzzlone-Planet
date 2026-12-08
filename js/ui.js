// =====================================================
// ui.js - Semua urusan tampilan HTML (menu, HUD, popup)
// =====================================================
const $ = id => document.getElementById(id);

const UI = {
  screens: ['screenMenu', 'screenPlanets', 'screenCostumes', 'screenHowto', 'screenPause', 'screenWin', 'screenOver'],
  toastTimer: null,
  cache: {},

  shownAt: 0,

  show(screen) { // null = tidak ada layar (sedang bermain)
    this.shownAt = performance.now();
    this.screens.forEach(id => $(id).classList.toggle('hidden', id !== screen));
  },

  playing(on) {
    $('hud').classList.toggle('hidden', !on);
    const touch = matchMedia('(pointer: coarse)').matches || innerWidth <= 900;
    $('touch').classList.toggle('hidden', !(on && touch));
  },

  toast(message, ms = 2200) {
    const t = $('toast');
    t.textContent = message; t.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  },

  hideToast() { $('toast').classList.remove('show'); },

  // Transisi lingkaran: tutup layar, jalankan aksi, buka lagi
  transition(action) {
    const w = $('wipe');
    if (w.classList.contains('on')) return;
    w.classList.add('on');
    setTimeout(() => { action(); w.classList.remove('on'); }, 400);
  },

  // Hanya ubah DOM jika nilainya berubah (hemat performa)
  set(id, value, html = false) {
    if (this.cache[id] === value) return;
    this.cache[id] = value;
    $(id)[html ? 'innerHTML' : 'textContent'] = value;
  },

  hud(game) {
    const lv = game.level;
    this.set('hudCoins', game.coins);
    this.set('hudScore', game.score);
    this.set('hudTime', fmtTime(game.levelTime));
    this.set('hudSpeed', 'x' + game.ramp().toFixed(2));   // pertambahan kecepatan sejak level dimulai
    this.set('hudBest', Math.max(game.score, Storage.bestOf(game.theme.id)));
    this.set('hudLevel', `Level ${game.levelNo}`);
    this.set('hudGoal', lv.star ? '⭐ Ambil Bintang Emas!' : `Koin level: ${game.levelCoins} / ${lv.target}`);
    this.set('hudHearts', '❤️'.repeat(game.lives) + (game.player.shield ? ' 🛡️' : ''));
    this.set('levelDots', Array.from({ length: CONFIG.levelsPerPlanet }, (_, i) => `<i class="${i + 1 === game.levelNo ? 'now' : i + 1 < game.levelNo ? 'done' : ''}"></i>`).join(''), true);
  },

  planetInfo(theme) {
    $('infoName').textContent = theme.name;
    $('infoDesc').textContent = theme.desc;
    $('infoIcon').style.background = orbStyle(theme);
  },

  menu() {
    $('menuCoins').textContent = Storage.data.wallet;
    $('menuBest').textContent = Storage.bestOverall();
    $('btnSound').classList.toggle('off', !Storage.data.sound);
    $('btnMusic').classList.toggle('off', !Storage.data.music);
  },

  planetList(handlers) {
    const d = Storage.data;
    $('shopCoins').textContent = d.wallet;
    const list = $('planetList');
    list.innerHTML = '';
    PLANETS.forEach(p => {
      const open = d.unlocked.includes(p.id);
      const card = document.createElement('div');
      card.className = `planet-card ${open ? '' : 'locked'} ${d.planet === p.id ? 'selected' : ''}`;
      card.innerHTML = `<div class="orb" style="background:${orbStyle(p)}"></div><b>${p.name}</b><span>Tingkat: ${p.difficulty}</span><span>${p.desc}</span><span>🏆 ${Storage.bestOf(p.id)}</span>`;
      if (open) {
        const row = document.createElement('div');
        row.className = 'levels';
        for (let n = 1; n <= CONFIG.levelsPerPlanet; n++) {
          const b = document.createElement('button');
          b.textContent = n;
          b.disabled = n > Storage.maxLevelOf(p.id);
          if (d.planet === p.id && d.level === n) b.className = 'active';
          b.onclick = () => handlers.select(p.id, n);
          row.appendChild(b);
        }
        card.appendChild(row);
      }
      const btn = document.createElement('button');
      btn.className = `btn ${open ? 'primary' : ''}`;
      btn.textContent = open ? '▶ Main' : `🔒 Buka (${p.price} koin)`;
      btn.onclick = () => open ? handlers.play(p.id) : handlers.buy(p);
      card.appendChild(btn);
      list.appendChild(card);
    });
  },

  costumeList(handlers) {
    const d = Storage.data;
    $('costumeCoins').textContent = d.wallet;
    const list = $('costumeList');
    list.innerHTML = '';
    COSTUMES.forEach(c => {
      const owned = d.ownedCostumes.includes(c.id), worn = d.costume === c.id;
      const card = document.createElement('div');
      card.className = `planet-card ${owned ? '' : 'locked'} ${worn ? 'selected' : ''}`;
      const cv = document.createElement('canvas');
      cv.width = 110; cv.height = 130; cv.className = 'preview';
      drawCostumePreview(cv, c);
      card.appendChild(cv);
      card.insertAdjacentHTML('beforeend', `<b>${c.name}</b>`);
      const btn = document.createElement('button');
      btn.className = `btn ${owned && !worn ? 'primary' : ''}`;
      btn.textContent = worn ? '✔ Dipakai' : owned ? 'Pakai' : `🔒 Beli (${c.price} koin)`;
      btn.disabled = worn;
      btn.onclick = () => owned ? handlers.use(c.id) : handlers.buy(c);
      card.appendChild(btn);
      list.appendChild(card);
    });
  },

  // notes = daftar catatan rekor, mis. ['🎉 High Score baru!']
  result(id, rows, notes = []) {
    $(id).innerHTML = rows.map(([k, v]) => `<span>${k}</span><b>${v}</b>`).join('') + notes.map(n => `<span class="record">${n}</span>`).join('');
  },
};

function orbStyle(p) {
  return `radial-gradient(circle at 35% 30%, ${p.colors.leafLight}, ${p.colors.grass} 40%, ${p.colors.soil} 65%, ${p.colors.soilDark})`;
}

// Format detik menjadi mm:ss
function fmtTime(t) {
  const s = Math.floor(t);
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

// Gambar pratinjau astronaut berkostum di sebuah canvas kecil
function drawCostumePreview(cv, costume) {
  const g = cv.getContext('2d');
  g.translate(58, 120); g.scale(1.35, 1.35);
  drawAstronaut(g, 0, { onGround: true, vSide: 0, run: 0 }, costume);
}
