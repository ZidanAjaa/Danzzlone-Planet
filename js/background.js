
const Background = {
  w: 0, h: 0, stars: [], rocks: [], shooting: null, base: null,

  resize(w, h) {
    this.w = w; this.h = h;
    const rnd = seededRandom(7);
    this.stars = Array.from({ length: Math.round((w * h) / 5500) }, () => ({ x: rnd() * w, y: rnd() * h, r: rnd() * 1.5 + 0.3, p: rnd() * 6, s: 0.5 + rnd() * 2 }));
    this.rocks = Array.from({ length: 7 }, (_, i) => ({ x: rnd() * w, y: rnd() * h, r: 8 + rnd() * (i < 2 ? 34 : 14), v: 3 + rnd() * 9, rot: rnd() * 6, shape: Array.from({ length: 9 }, () => 0.75 + rnd() * 0.35) }));
    this.paintBase();
  },

  // Bagian yang tidak bergerak digambar sekali saja ke canvas cadangan (hemat performa)
  paintBase() {
    const { w, h } = this;
    const c = this.base || (this.base = document.createElement('canvas'));
    c.width = Math.max(1, w); c.height = Math.max(1, h);
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, w * 0.3, h);
    sky.addColorStop(0, '#0b0d33'); sky.addColorStop(0.55, '#181566'); sky.addColorStop(1, '#3a1d80');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);

    const nebula = (x, y, r, color) => {
      const n = g.createRadialGradient(x, y, 0, x, y, r);
      n.addColorStop(0, color); n.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = n; g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    const m = Math.max(w, h);
    nebula(w * 0.05, h * 0.8, m * 0.35, 'rgba(150,70,255,.45)');
    nebula(w * 0.98, h * 0.35, m * 0.3, 'rgba(120,60,230,.42)');
    nebula(w * 0.5, h * 0.55, m * 0.38, 'rgba(40,110,255,.30)');

    // Planet bercincin (kiri atas)
    const s = Math.min(w, h) / 720;
    const px = w * 0.11, py = h * 0.31, pr = 62 * s + 8;
    const ring = (from, to) => { g.strokeStyle = 'rgba(190,130,255,.75)'; g.lineWidth = pr * 0.11; g.beginPath(); g.ellipse(px, py, pr * 1.75, pr * 0.5, -0.38, from, to); g.stroke(); };
    ring(Math.PI, Math.PI * 2);
    sphere(g, px, py, pr, '#b66be8', '#42207a');
    g.save(); g.beginPath(); g.arc(px, py, pr, 0, 7); g.clip();
    g.strokeStyle = 'rgba(80,30,140,.35)'; g.lineWidth = pr * 0.16;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.ellipse(px, py + i * pr * 0.38, pr * 1.2, pr * 0.3, -0.38, 0, Math.PI); g.stroke(); }
    g.restore();
    ring(0, Math.PI);

    // Bulan biru (kanan atas)
    const mx = w * 0.86, my = h * 0.17, mr = 88 * s + 8;
    g.shadowColor = '#5f7bff'; g.shadowBlur = 40;
    sphere(g, mx, my, mr, '#86a0ff', '#2b2f9e');
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(35,40,140,.35)';
    [[-.4, -.2, .2], [.3, -.45, .15], [.35, .25, .24], [-.15, .5, .12], [0, .02, .09], [-.6, .2, .08]]
      .forEach(([dx, dy, r]) => { g.beginPath(); g.arc(mx + dx * mr, my + dy * mr, r * mr, 0, 7); g.fill(); });

    // Awan nebula di pojok bawah
    const cloud = (x, y, k, color) => {
      g.fillStyle = color;
      [[0, 0, 70], [70, 25, 55], [-70, 30, 55], [30, -45, 45], [130, 55, 45], [-130, 60, 45], [0, 55, 80]]
        .forEach(([dx, dy, r]) => { g.beginPath(); g.arc(x + dx * k, y + dy * k, r * k, 0, 7); g.fill(); });
    };
    cloud(0, h - 40 * s, s + 0.15, 'rgba(112,70,210,.55)');
    cloud(w, h - 70 * s, s + 0.15, 'rgba(150,120,225,.55)');
    cloud(w * 0.97, h + 10, s + 0.2, 'rgba(180,155,240,.6)');
  },

  draw(ctx, time, dt, tilt) {
    ctx.drawImage(this.base, 0, 0);
    // Bintang berkelap-kelip (sedikit bergeser mengikuti kamera = parallax)
    ctx.fillStyle = '#fff';
    for (const s of this.stars) {
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time * s.s + s.p));
      const x = (((s.x - tilt * 25 * s.r) % this.w) + this.w) % this.w;
      ctx.beginPath(); ctx.arc(x, s.y, s.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Asteroid melayang
    for (const r of this.rocks) {
      r.x += r.v * dt; r.rot += dt * 0.15;
      if (r.x - r.r > this.w) r.x = -r.r;
      ctx.save(); ctx.translate(r.x, r.y + Math.sin(time + r.v) * 4); ctx.rotate(r.rot);
      ctx.beginPath();
      r.shape.forEach((k, i) => { const a = (i / r.shape.length) * Math.PI * 2; ctx.lineTo(Math.cos(a) * r.r * k, Math.sin(a) * r.r * k); });
      ctx.closePath(); ctx.fillStyle = '#6d5fa8'; ctx.fill();
      ctx.fillStyle = '#4b3f85';
      ctx.beginPath(); ctx.arc(r.r * .2, r.r * .15, r.r * .28, 0, 7); ctx.arc(-r.r * .4, -r.r * .2, r.r * .14, 0, 7); ctx.fill();
      ctx.restore();
    }
    // Bintang jatuh sesekali
    if (!this.shooting && Math.random() < dt * 0.25) this.shooting = { x: Math.random() * this.w, y: Math.random() * this.h * 0.4, t: 0 };
    const m = this.shooting;
    if (m) {
      m.t += dt;
      const x = m.x + m.t * 500, y = m.y + m.t * 200;
      ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.8 - m.t)})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 70, y - 28); ctx.stroke();
      if (m.t > 0.8) this.shooting = null;
    }
  },
};

// Bola bergradasi supaya terlihat 3D
function sphere(g, x, y, r, light, dark) {
  const grad = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
  grad.addColorStop(0, light); grad.addColorStop(1, dark);
  g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}

// Angka acak yang hasilnya selalu sama untuk "seed" yang sama
function seededRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
