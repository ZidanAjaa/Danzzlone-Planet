
class Planet {
  constructor(theme, radius, seed) {
    this.theme = theme;
    this.R = radius;
    const rnd = seededRandom(seed);
    // Pohon & semak di sekeliling tepi planet (hanya hiasan, di belakang)
    this.trees = [];
    const n = 7;
    for (let i = 0; i < n; i++) {
      this.trees.push({ a: (i / n) * Math.PI * 2 + rnd() * 0.5, s: 0.65 + rnd() * 0.4, bush: rnd() < 0.3 });
    }
    this.tufts = Array.from({ length: 46 }, () => ({ a: rnd() * Math.PI * 2, s: 0.6 + rnd() * 0.8, flower: rnd() < 0.2 }));
    this.surface = this.paintSurface(rnd);
  }

  // Permukaan planet digambar sekali ke canvas cadangan, lalu tinggal diputar
  paintSurface(rnd) {
    const R = this.R, c = this.theme.colors, k = 2; // k = ketajaman
    const cv = document.createElement('canvas');
    cv.width = cv.height = R * 2 * k;
    const g = cv.getContext('2d');
    g.scale(k, k); g.translate(R, R);
    g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip();
    g.fillStyle = c.soil; g.fillRect(-R, -R, R * 2, R * 2);

    // Bintik-bintik tanah
    g.fillStyle = c.soilDark;
    for (let i = 0; i < 130; i++) {
      const a = rnd() * 7, d = Math.sqrt(rnd()) * R;
      g.globalAlpha = 0.25 + rnd() * 0.3;
      g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, 2 + rnd() * 6, 2 + rnd() * 3, a, 0, 7); g.fill();
    }
    g.globalAlpha = 1;

    // Gumpalan rumput besar di tengah
    const blob = (x, y, r) => {
      const pts = Array.from({ length: 40 }, (_, i) => {
        const a = (i / 40) * Math.PI * 2;
        const rr = r * (0.84 + 0.13 * Math.sin(a * 3 + x) + rnd() * 0.08);
        return [x + Math.cos(a) * rr, y + Math.sin(a) * rr];
      });
      const path = (dy) => { g.beginPath(); pts.forEach(([px, py]) => g.lineTo(px, py + dy)); g.closePath(); };
      path(7); g.fillStyle = c.grassDark; g.fill();
      path(0); g.fillStyle = c.grass; g.fill();
    };
    blob(R * 0.1, R * 0.02, R * 0.74);
    blob(-R * 0.55, -R * 0.65, R * 0.27);
    blob(R * 0.7, R * 0.66, R * 0.3);
    blob(-R * 0.82, R * 0.35, R * 0.17);

    // Helai rumput
    g.strokeStyle = c.grassDark; g.lineWidth = 2; g.lineCap = 'round';
    for (let i = 0; i < 110; i++) {
      const a = rnd() * 7, d = Math.sqrt(rnd()) * R * 0.6;
      const x = R * 0.1 + Math.cos(a) * d, y = Math.sin(a) * d;
      g.beginPath(); g.moveTo(x - 4, y - 5); g.lineTo(x, y); g.lineTo(x + 3, y - 7); g.stroke();
    }

    // Batu-batu 3D
    const rock = (x, y, r) => {
      const pts = Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2; const rr = r * (0.8 + rnd() * 0.35);
        return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.78];
      });
      const poly = (dx, dy, col) => { g.beginPath(); pts.forEach(([px, py]) => g.lineTo(px + dx, py + dy)); g.closePath(); g.fillStyle = col; g.fill(); };
      poly(8, 11, 'rgba(0,0,0,.28)');
      poly(0, 0, c.rock);
      g.save(); g.clip();
      g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(x - r * .35, y - r * .5, r * .72, 0, 7); g.fill();
      g.fillStyle = 'rgba(20,10,50,.25)'; g.beginPath(); g.arc(x + r * .65, y + r * .55, r * .75, 0, 7); g.fill();
      g.restore();
    };
    rock(R * 0.22, -R * 0.2, R * 0.27);
    rock(R * 0.4, -R * 0.12, R * 0.17);
    rock(-R * 0.3, R * 0.3, R * 0.13);
    rock(-R * 0.1, R * 0.78, R * 0.1);

    // Bunga
    for (let i = 0; i < 16; i++) {
      const a = rnd() * 7, d = Math.sqrt(rnd()) * R * 0.72;
      drawFlower(g, Math.cos(a) * d, Math.sin(a) * d, 3.5, c.flower);
    }

    // Pagar kecil di permukaan
    for (const [fa, d] of [[3.5, 0.83], [2.5, 0.85], [5.4, 0.84]]) {
      g.save(); g.rotate(fa); g.translate(0, -R * d); drawFence(g, 54, 24); g.restore();
    }
    return cv;
  }

  // Dipanggil di dalam koordinat dunia yang sudah diputar kamera
  // undo = sudut pembatal rotasi planet, supaya arah cahaya tetap dari kiri atas layar
  draw(ctx, undo) {
    const R = this.R, c = this.theme.colors;
    // Cahaya atmosfer
    const glow = ctx.createRadialGradient(0, 0, R * 0.9, 0, 0, R * 1.28);
    glow.addColorStop(0, c.glow + 'dd'); glow.addColorStop(0.35, c.glow + '55'); glow.addColorStop(1, c.glow + '00');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, R * 1.28, 0, 7); ctx.fill();

    for (const t of this.trees) {
      ctx.save(); ctx.rotate(t.a); ctx.translate(0, -R + 5); ctx.scale(t.s, t.s);
      t.bush ? drawBush(ctx, c) : drawTree(ctx, c);
      ctx.restore();
    }

    ctx.drawImage(this.surface, -R, -R, R * 2, R * 2);

    // Bayangan 3D: cahaya selalu dari kiri atas layar, jadi dilawan putaran kamera
    ctx.save(); ctx.rotate(undo);
    const shade = ctx.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.15, -R * 0.1, -R * 0.1, R * 1.15);
    shade.addColorStop(0, 'rgba(255,245,200,.20)'); shade.addColorStop(0.55, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(25,5,70,.68)');
    ctx.fillStyle = shade; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    ctx.restore();

    // Tepi rumput = lintasan lari
    ctx.lineWidth = 9; ctx.strokeStyle = c.grass; ctx.beginPath(); ctx.arc(0, 0, R - 3, 0, 7); ctx.stroke();
    for (const t of this.tufts) {
      ctx.save(); ctx.rotate(t.a); ctx.translate(0, -R + 2); ctx.scale(t.s, t.s);
      ctx.fillStyle = c.grass;
      ctx.beginPath(); ctx.moveTo(-9, 2); ctx.lineTo(-6, -6); ctx.lineTo(-2, -1); ctx.lineTo(1, -9); ctx.lineTo(4, -1); ctx.lineTo(8, -5); ctx.lineTo(10, 2); ctx.fill();
      if (t.flower) drawFlower(ctx, 6, -7, 3, c.flower);
      ctx.restore();
    }
  }
}

function drawFlower(g, x, y, r, color) {
  g.fillStyle = color;
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.75, 0, 7); g.fill(); }
  g.fillStyle = '#ffb21c'; g.beginPath(); g.arc(x, y, r * 0.65, 0, 7); g.fill();
}

function drawFence(g, w, h) {   // titik (0,0) = tengah bawah pagar
  const wood = (x, y, bw, bh) => {
    g.fillStyle = '#6e3f1f'; g.fillRect(x - 2, y - 2, bw + 4, bh + 4);
    g.fillStyle = '#c98a45'; g.fillRect(x, y, bw, bh);
    g.fillStyle = '#efb66a'; g.fillRect(x, y, bw, Math.min(3, bh));
  };
  wood(-w / 2, -h * 0.78, w, 6);
  wood(-w / 2, -h * 0.42, w, 6);
  for (const x of [-w / 2 + 3, -4, w / 2 - 11]) wood(x, -h, 8, h);
}

function drawTree(g, c) {
  g.fillStyle = '#7a4a2a';
  g.beginPath(); g.moveTo(-9, 0); g.lineTo(-5, -42); g.lineTo(5, -42); g.lineTo(10, 0); g.fill();
  const leaf = (x, y, r) => sphere(g, x, y, r, c.leafLight, c.leaf);
  leaf(-24, -48, 22); leaf(24, -50, 23); leaf(-8, -72, 27); leaf(15, -75, 20); leaf(0, -52, 25);
}

function drawBush(g, c) {
  sphere(g, -18, -11, 17, c.leafLight, c.leaf);
  sphere(g, 17, -10, 15, c.leafLight, c.leaf);
  sphere(g, 0, -20, 22, c.leafLight, c.leaf);
}
