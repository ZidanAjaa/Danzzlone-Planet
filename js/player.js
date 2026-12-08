
const TAU = Math.PI * 2;
// Selisih sudut terpendek (hasilnya antara -PI sampai PI)
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
// Ubah (sudut, jarak dari pusat) menjadi koordinat x,y. Sudut 0 = puncak planet.
const polar = (angle, dist) => ({ x: Math.sin(angle) * dist, y: -Math.cos(angle) * dist });

class Player {
  constructor() {
    this.halfW = 13;
    this.tall = 50;
    this.reset();
  }

  reset() {
    Object.assign(this, { angle: 0, height: 0, vSide: 0, vUp: 0, facing: 1, onGround: true, invincible: 0, shield: false, run: 0, squash: 0, buffer: 0, coyote: 0, scale: 1, trail: [] });
  }

  update(dt, input, planet, solids) {
    const cfg = planet.theme, R = planet.R;
    this.invincible = Math.max(0, this.invincible - dt);
    this.squash = Math.max(0, this.squash - dt * 5);
    this.bumped = null;

    // --- Lari otomatis: astronaut selalu berlari, pemain hanya mengatur lompatan ---
    const grip = this.onGround ? cfg.grip : 0.7;
    const maxChange = CONFIG.acceleration * grip * dt;
    this.vSide += Math.max(-maxChange, Math.min(maxChange, CONFIG.runSpeed - this.vSide));

    // --- Lompat: satu lompat tetap. Buffer & coyote time (dikali kecepatan permainan
    //     supaya tetap terasa sama dalam detik nyata) membuat kontrol ramah tanpa lompat berlebihan ---
    if (input.jumpPressed) this.buffer = 0.08 * this.scale;
    this.buffer -= dt;
    this.coyote = this.onGround ? 0.1 * this.scale : this.coyote - dt;
    if (this.buffer > 0 && this.coyote > 0) this.jump(CONFIG.jumpPower, 'jump', R);

    // --- Gerak menyamping + tabrakan dengan rintangan padat ---
    let next = this.angle + (this.vSide * dt) / R;
    for (const s of solids) {
      if (this.height >= s.top - 6 || this.invincible > 0) continue;  // di atas rintangan, atau kebal (menembus)
      const min = (s.halfW + this.halfW) / R;
      const after = angleDiff(next, s.angle);
      if (Math.abs(after) < min) {
        const side = Math.sign(angleDiff(this.angle, s.angle)) || 1;
        next = s.angle + side * min;                         // dorong keluar
        this.vSide = 0; this.bumped = s;                     // menabrak sisi rintangan = terluka
      }
    }
    this.angle = ((next % TAU) + TAU) % TAU;

    // --- Gravitasi menuju pusat planet ---
    const before = this.height;
    this.vUp -= CONFIG.gravity * cfg.gravity * dt;
    this.height += this.vUp * dt;

    let floor = 0;
    for (const s of solids) {
      const overlap = Math.abs(angleDiff(this.angle, s.angle)) * R < s.halfW + this.halfW - 2;
      if (overlap && before >= s.top - 6) floor = Math.max(floor, s.top);
    }
    if (this.height <= floor && this.vUp <= 0) {
      if (!this.onGround && this.vUp < -250) { this.squash = 1; this.dust(R, 7); }
      this.height = floor; this.vUp = 0; this.onGround = true;
    } else {
      this.onGround = false;
    }

    if (this.onGround && Math.abs(this.vSide) > 40) {
      this.run += Math.abs(this.vSide) * dt * 0.06;
      if (Math.random() < dt * 8) this.dust(R, 1);
    }
    // Jejak angin saat di udara
    if (!this.onGround) this.trail.push(polar(this.angle, R + this.height + 22)); else this.trail.shift();
    if (this.trail.length > 14) this.trail.shift();
  }

  jump(power, sound, R) {
    this.vUp = power; this.onGround = false; this.buffer = 0; this.coyote = 0;
    Sound.play(sound);
    this.dust(R, 6);
  }

  dust(R, n) {
    const p = polar(this.angle, R + this.height + 3);
    Particles.burst(p.x, p.y, 'rgba(255,240,215,.9)', n, 70);
  }

  draw(ctx, R, time) {
    if (this.trail.length > 2) {
      ctx.lineCap = 'round'; ctx.strokeStyle = '#fff';
      for (let i = 1; i < this.trail.length; i++) {
        ctx.globalAlpha = (i / this.trail.length) * 0.45; ctx.lineWidth = (i / this.trail.length) * 6;
        ctx.beginPath(); ctx.moveTo(this.trail[i - 1].x, this.trail[i - 1].y); ctx.lineTo(this.trail[i].x, this.trail[i].y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.save();
    ctx.rotate(this.angle);
    ctx.translate(0, -(R + this.height));
    // Bayangan di tanah
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(0, Math.min(this.height, 90), Math.max(6, 18 - this.height * 0.08), 4, 0, 0, 7); ctx.fill();
    if (this.invincible > 0 && Math.floor(time * 14) % 2) ctx.globalAlpha = 0.35;
    const sq = this.squash * 0.18;
    ctx.scale(this.facing * (1 + sq), 1 - sq);
    drawAstronaut(ctx, time, this, costumeById(Storage.data.costume));
    ctx.globalAlpha = 1;
    if (this.shield) {
      ctx.strokeStyle = '#7ff3ff'; ctx.lineWidth = 3; ctx.fillStyle = 'rgba(100,230,255,.16)';
      ctx.beginPath(); ctx.arc(0, -29, 37 + Math.sin(time * 6) * 2, 0, 7); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
}

// Astronaut digambar dengan bentuk dasar. (0,0) = telapak kaki, menghadap kanan.
// c = kostum (warna & aksesori) dari COSTUMES di config.js
function drawAstronaut(g, time, p, c = COSTUMES[0]) {
  const moving = p.onGround && Math.abs(p.vSide) > 30;
  const swing = !p.onGround ? 0.8 : moving ? Math.sin(p.run) * 0.85 : 0;
  const bob = moving ? Math.abs(Math.cos(p.run)) * 2.5 : Math.sin(time * 3) * 1;
  const outline = '#3b3766';
  const limb = (x, y, angle, len, color) => {
    g.save(); g.translate(x, y); g.rotate(angle); g.lineCap = 'round';
    g.strokeStyle = outline; g.lineWidth = 11; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len); g.stroke();
    g.strokeStyle = color; g.lineWidth = 7.5; g.stroke();
    g.fillStyle = '#4a4670'; g.beginPath(); g.ellipse(2, len + 1, 6.5, 4.5, 0, 0, 7); g.fill();
    g.restore();
  };
  g.translate(0, -bob);
  limb(-3, -17, swing, 12, c.limbBack);          // kaki belakang
  limb(-5, -31, swing + 0.4, 12, c.limbBack);    // tangan belakang

  // Syal berkibar
  const wave = Math.sin(time * 12) * 4, len = 24 + Math.min(14, Math.abs(p.vSide) * 0.06);
  g.fillStyle = c.scarf;
  g.beginPath(); g.moveTo(-3, -36); g.quadraticCurveTo(-len * 0.6, -45 + wave, -len - 7, -36 - wave);
  g.quadraticCurveTo(-len * 0.6, -33 + wave, -3, -29); g.fill();

  // Ransel
  g.fillStyle = c.pack; g.strokeStyle = outline; g.lineWidth = 2;
  roundRect(g, -17, -37, 10, 20, 4); g.fill(); g.stroke();
  // Badan
  const body = g.createLinearGradient(-11, -36, 12, -14);
  body.addColorStop(0, c.suit); body.addColorStop(1, c.shade);
  g.fillStyle = body; roundRect(g, -11, -36, 23, 23, 9); g.fill(); g.stroke();
  g.fillStyle = c.badge; roundRect(g, 3, -28, 6, 6, 2); g.fill();

  limb(4, -17, -swing, 12, c.limb);              // kaki depan
  limb(5, -30, -swing * 0.9 - 0.5, 12, c.limb);  // tangan depan

  // Syal di leher
  g.fillStyle = c.scarfLight; roundRect(g, -10, -39, 21, 7, 3); g.fill();
  // Aksesori di belakang helm (telinga / antena / mahkota)
  drawAccessory(g, c.accessory, time, outline);
  // Helm + kaca
  sphere(g, 1, -51, 17, c.suit, c.shade);
  g.stroke();
  const visor = g.createLinearGradient(0, -62, 12, -40);
  visor.addColorStop(0, c.visor[0]); visor.addColorStop(1, c.visor[1]);
  g.fillStyle = visor; g.beginPath(); g.ellipse(6, -50, 11.5, 11, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(9, -55, 3.5, 2.2, -0.5, 0, 7); g.fill();
  sphere(g, -12, -51, 5, c.suit, c.shade);
}

function drawAccessory(g, type, time, outline) {
  g.lineWidth = 2; g.strokeStyle = outline;
  if (type === 'ears') {                         // telinga kucing
    for (const s of [-1, 1]) {
      g.fillStyle = '#f08cc0';
      g.beginPath(); g.moveTo(1 + s * 14, -58); g.lineTo(1 + s * 12, -78); g.lineTo(1 + s * 2, -66); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#ffd6ec';
      g.beginPath(); g.moveTo(1 + s * 11, -62); g.lineTo(1 + s * 10, -72); g.lineTo(1 + s * 5, -66); g.closePath(); g.fill();
    }
  } else if (type === 'antenna') {               // antena alien
    const sway = Math.sin(time * 5) * 3;
    g.lineWidth = 3; g.beginPath(); g.moveTo(1, -66); g.quadraticCurveTo(1 + sway, -74, 1 + sway * 1.6, -81); g.stroke();
    sphere(g, 1 + sway * 1.6, -83, 5, '#ffe68a', '#ff6a2a');
  } else if (type === 'crown') {                 // mahkota
    g.fillStyle = '#ffd23c';
    g.beginPath(); g.moveTo(-9, -63); g.lineTo(-10, -78); g.lineTo(-4, -71); g.lineTo(1, -80); g.lineTo(6, -71); g.lineTo(12, -78); g.lineTo(11, -63); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ff4a5e'; g.beginPath(); g.arc(1, -69, 2.6, 0, 7); g.fill();
  }
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
