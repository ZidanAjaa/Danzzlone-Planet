
const Particles = {
  list: [],
  texts: [],

  burst(x, y, color, count = 14, speed = 160, shape = 'circle') {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.75);
      const life = 0.35 + Math.random() * 0.45;
      this.list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, size: 2.5 + Math.random() * 4, color, shape, spin: Math.random() * 6 });
    }
    if (this.list.length > 400) this.list.splice(0, this.list.length - 400); // jaga performa
  },

  text(x, y, str, color = '#ffe27a') { this.texts.push({ x, y, str, color, life: 0.9 }); },

  clear() { this.list.length = 0; this.texts.length = 0; },

  update(dt) {
    for (const p of this.list) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 2.5 * dt;
      p.vy *= 1 - 2.5 * dt;
      p.spin += dt * 5;
    }
    this.list = this.list.filter(p => p.life > 0);
    for (const t of this.texts) t.life -= dt;
    this.texts = this.texts.filter(t => t.life > 0);
  },

  draw(ctx, undo) {   // undo = pembatal rotasi planet agar teks tetap tegak
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      if (p.shape === 'star') drawStarShape(ctx, p.x, p.y, p.size * 1.7, p.spin);
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (p.life / p.max), 0, 7); }
      ctx.fill();
    }
    // Tulisan skor melayang (selalu tegak mengikuti layar)
    ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(undo);
      ctx.globalAlpha = Math.min(1, t.life * 2);
      ctx.lineWidth = 5; ctx.strokeStyle = '#1a1246';
      const rise = (0.9 - t.life) * -45;
      ctx.strokeText(t.str, 0, rise);
      ctx.fillStyle = t.color;
      ctx.fillText(t.str, 0, rise);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  },
};

function drawStarShape(ctx, x, y, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.48 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}
