
const SOLID_TYPES = {
  crate: { halfW: 21, top: 40 },
  rock:  { halfW: 24, top: 32 },
  fence: { halfW: 18, top: 36 },
};
// y = titik tengah vertikal, r = jari-jari area tabrakan
const ENEMY_TYPES = {
  spike: { halfW: 17, y: 20, halfH: 17 },
  slime: { halfW: 18, y: 14, halfH: 14 },
  drone: { halfW: 19, y: 105, halfH: 12 },
};

function buildLevel(theme, planetIndex, level) {
  const rnd = seededRandom(planetIndex * 1000 + level * 77 + 5);
  const R = theme.radius + (level - 1) * 7;
  const solids = [], enemies = [], coins = [], powers = [];

  // Planet dibagi menjadi beberapa "slot". Area sekitar titik start dikosongkan.
  const solidCount = Math.min(5, 2 + Math.floor(level / 2));
  const enemyCount = Math.min(6, 1 + Math.floor((level + theme.hazard) / 2));
  const total = solidCount + enemyCount;
  const startGap = 0.65;
  const slot = (TAU - startGap * 2) / total;

  const kinds = [...Array(solidCount).fill('solid'), ...Array(enemyCount).fill('enemy')];
  for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }

  let e = 0;
  kinds.forEach((kind, i) => {
    const angle = startGap + slot * (i + 0.5);
    let lowCoins = false;   // koin di bawah drone ditaruh di tanah supaya aman diambil
    if (kind === 'solid') {
      const type = ['crate', 'rock', 'fence'][Math.floor(rnd() * 3)];
      solids.push({ type, angle, ...SOLID_TYPES[type] });
    } else {
      const type = theme.enemies[(e++ + level - 1) % theme.enemies.length];
      lowCoins = type === 'drone';
      // Musuh berpatroli hanya di slotnya sendiri supaya selalu ada celah
      const moves = type !== 'spike' || level + theme.hazard >= 4;
      const range = moves ? Math.max(0, slot * 0.5 - 45 / R) : 0;
      enemies.push({ type, base: angle, angle, range, speed: theme.speed * (0.9 + level * 0.08), phase: rnd() * 6, alive: true, ...ENEMY_TYPES[type] });
    }
    // Lengkungan koin di atas setiap slot
    const high = kind === 'solid' ? 105 : 125;
    [-1, 0, 1].forEach(k => coins.push({ angle: angle + (k * 34) / R, height: lowCoins ? 26 : high - Math.abs(k) * 22, taken: false }));
    // Koin rendah di antara slot
    if (i < kinds.length - 1) [-1, 1].forEach(k => coins.push({ angle: angle + slot / 2 + (k * 15) / R, height: 26, taken: false }));
  });

  if (level % 2 === 0) powers.push({ type: 'heart', angle: startGap + slot * Math.floor(rnd() * total), height: 70, taken: false });
  if (level >= 3 || planetIndex > 0) powers.push({ type: 'shield', angle: TAU - startGap * 0.7, height: 55, taken: false });

  const target = coins.length;   // SEMUA koin wajib diambil sebelum Bintang muncul
  return { R, solids, enemies, coins, powers, target, star: null };
}

function updateEnemies(list, time) {
  for (const en of list) {
    if (!en.alive) continue;
    const prev = en.angle;
    en.angle = en.base + Math.sin(time * en.speed * 1.3 + en.phase) * en.range;
    en.dir = en.angle >= prev ? 1 : -1;
    if (en.type === 'drone') en.y = ENEMY_TYPES.drone.y + Math.sin(time * 2.4 + en.phase) * 14;
  }
}

// Menaruh gambar di posisi (sudut, tinggi) pada planet
function onPlanet(ctx, R, angle, height, fn) {
  ctx.save(); ctx.rotate(angle); ctx.translate(0, -(R + height)); fn(); ctx.restore();
}

function drawEntities(ctx, level, time) {
  const R = level.R;
  for (const s of level.solids) onPlanet(ctx, R, s.angle, 0, () => drawSolid(ctx, s));
  for (const c of level.coins) if (!c.taken) onPlanet(ctx, R, c.angle, c.height, () => drawCoin(ctx, time + c.angle * 4));
  for (const p of level.powers) if (!p.taken) onPlanet(ctx, R, p.angle, p.height + Math.sin(time * 3) * 5, () => drawPower(ctx, p.type));
  for (const en of level.enemies) if (en.alive) onPlanet(ctx, R, en.angle, en.y, () => drawEnemy(ctx, en, time));
  if (level.star) onPlanet(ctx, R, level.star.angle, level.star.height + Math.sin(time * 3) * 7, () => drawGoalStar(ctx, time));
}

function drawSolid(g, s) {
  if (s.type === 'fence') return drawFence(g, s.halfW * 2, s.top + 2);
  if (s.type === 'crate') {
    const w = s.halfW * 2, h = s.top;
    g.fillStyle = '#6e3f1f'; roundRect(g, -w / 2 - 2, -h - 2, w + 4, h + 4, 5); g.fill();
    g.fillStyle = '#d3944d'; roundRect(g, -w / 2, -h, w, h, 4); g.fill();
    g.fillStyle = '#f3be74'; g.fillRect(-w / 2 + 3, -h + 2, w - 6, 5);
    g.strokeStyle = '#8c5528'; g.lineWidth = 5;
    g.strokeRect(-w / 2 + 6, -h + 9, w - 12, h - 15);
    g.beginPath(); g.moveTo(-w / 2 + 6, -6); g.lineTo(w / 2 - 6, -h + 9); g.stroke();
    return;
  }
  const w = s.halfW, h = s.top;
  const path = () => { g.beginPath(); g.moveTo(-w - 3, 3); g.lineTo(-w + 3, -h * .7); g.lineTo(-7, -h - 2); g.lineTo(w * .55, -h * .94); g.lineTo(w + 2, -h * .4); g.lineTo(w + 3, 3); g.closePath(); };
  const grad = g.createLinearGradient(-w, -h, w, 0);
  grad.addColorStop(0, '#c4bdde'); grad.addColorStop(1, '#58507f');
  path(); g.fillStyle = grad; g.fill(); g.strokeStyle = '#332c57'; g.lineWidth = 2.5; g.stroke();
  g.beginPath(); g.moveTo(-7, -h - 2); g.lineTo(0, -h * .5); g.lineTo(w * .7, -h * .35); g.stroke();
}

function drawEnemy(g, en, time) {
  if (en.type === 'spike') {            // bola duri
    g.rotate(time * en.speed * (en.range ? 3 : 0.5) * (en.dir || 1));
    g.fillStyle = '#ff6fb5';
    for (let i = 0; i < 9; i++) { g.rotate(TAU / 9); g.beginPath(); g.moveTo(-6, -12); g.lineTo(0, -25); g.lineTo(6, -12); g.fill(); }
    sphere(g, 0, 0, 16, '#6e5596', '#1f1238');
    g.fillStyle = '#ff8ac4';
    [[-6, -5], [6, 1], [-2, 8]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); });
  } else if (en.type === 'slime') {     // slime, bisa diinjak
    const sq = Math.sin(time * 7 + en.phase) * 0.12;
    g.translate(0, 14); g.scale(1 + sq, 1 - sq);
    const grad = g.createLinearGradient(0, -30, 0, 0);
    grad.addColorStop(0, '#b8fff0'); grad.addColorStop(1, '#16a58f');
    g.fillStyle = grad; g.strokeStyle = '#0b5d59'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(-20, 1); g.bezierCurveTo(-22, -37, 22, -37, 20, 1); g.closePath(); g.fill(); g.stroke();
    eyes(g, -14);
  } else {                              // drone terbang
    g.fillStyle = 'rgba(255,90,120,.22)';
    g.beginPath(); g.moveTo(-6, 6); g.lineTo(-17, 36); g.lineTo(17, 36); g.lineTo(6, 6); g.fill();
    sphere(g, 0, -6, 12, '#d7f6ff', '#4c7fd0');
    g.fillStyle = '#7b4fd1'; g.strokeStyle = '#2e1c66'; g.lineWidth = 2.5;
    g.beginPath(); g.ellipse(0, 2, 24, 9, 0, 0, 7); g.fill(); g.stroke();
    for (let i = -1; i <= 1; i++) { g.fillStyle = Math.floor(time * 5 + i) % 2 ? '#ffe45c' : '#ff5c7a'; g.beginPath(); g.arc(i * 12, 3, 2.8, 0, 7); g.fill(); }
  }
}

function eyes(g, y) {
  for (const x of [-7, 7]) {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
    g.fillStyle = '#132a3d'; g.beginPath(); g.arc(x + 1, y + 1, 2.4, 0, 7); g.fill();
  }
}

function drawCoin(g, t) {
  const sx = 0.3 + Math.abs(Math.cos(t * 2.5)) * 0.7; // efek koin berputar
  g.shadowColor = '#ffb300'; g.shadowBlur = 14;
  g.scale(sx, 1);
  sphere(g, 0, 0, 13, '#fff2a0', '#f09e0c');
  g.shadowBlur = 0;
  g.lineWidth = 2.5; g.strokeStyle = '#ffdd55'; g.stroke();
  g.lineWidth = 2; g.strokeStyle = '#c97b08'; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.stroke();
  g.fillStyle = '#fff6c4'; g.fillRect(-2, -5, 4, 10);
}

function drawPower(g, type) {
  const color = type === 'heart' ? '#ff5c8a' : '#5ce6ff';
  g.shadowColor = color; g.shadowBlur = 18;
  g.fillStyle = 'rgba(255,255,255,.18)'; g.strokeStyle = color; g.lineWidth = 2;
  g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.stroke();
  g.fillStyle = color; g.beginPath();
  if (type === 'heart') { g.moveTo(0, 9); g.bezierCurveTo(-19, -4, -8, -17, 0, -6); g.bezierCurveTo(8, -17, 19, -4, 0, 9); }
  else { g.moveTo(0, -11); g.lineTo(10, -6); g.quadraticCurveTo(9, 7, 0, 11); g.quadraticCurveTo(-9, 7, -10, -6); g.closePath(); }
  g.fill(); g.shadowBlur = 0;
}

function drawGoalStar(g, time) {
  g.shadowColor = '#ffd23c'; g.shadowBlur = 35;
  drawStarShape(g, 0, 0, 27 + Math.sin(time * 6) * 2, Math.sin(time * 2) * 0.25);
  const grad = g.createLinearGradient(0, -27, 0, 27);
  grad.addColorStop(0, '#fffbd0'); grad.addColorStop(1, '#ffb400');
  g.fillStyle = grad; g.fill(); g.shadowBlur = 0;
  g.strokeStyle = '#e08a00'; g.lineWidth = 3; g.stroke();
  eyes(g, 0);
}
