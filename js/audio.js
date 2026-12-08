
const Sound = {
  ctx: null,
  musicTimer: null,
  step: 0,

  // Browser hanya mengizinkan suara setelah pemain klik / tekan tombol.
  unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) this.ctx = new AC();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (!this.musicTimer) this.musicTimer = setInterval(() => this.musicTick(), 260);
  },

  // Satu nada: frekuensi awal, durasi, jenis gelombang, volume, geser nada, jeda
  tone(freq, dur, type = 'sine', vol = 0.15, slide = 0, delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  },

  play(name) {
    if (!Storage.data.sound) return;
    const T = this.tone.bind(this);
    switch (name) {
      case 'coin':   T(988, .08, 'square', .08); T(1319, .18, 'square', .08, 0, .07); break;
      case 'jump':   T(280, .18, 'triangle', .18, 360); break;
      case 'double': T(430, .2, 'triangle', .18, 520); break;
      case 'stomp':  T(220, .15, 'square', .12, -150); T(660, .12, 'triangle', .14, 0, .08); break;
      case 'hit':    T(190, .35, 'sawtooth', .16, -140); break;
      case 'power':  [523, 659, 784].forEach((f, i) => T(f, .14, 'triangle', .15, 0, i * .07)); break;
      case 'star':   [523, 659, 784, 1047, 1319].forEach((f, i) => T(f, .25, 'triangle', .15, 0, i * .09)); break;
      case 'over':   [392, 330, 262, 196].forEach((f, i) => T(f, .35, 'sawtooth', .1, 0, i * .2)); break;
      case 'click':  T(600, .07, 'sine', .14, 200); break;
      case 'denied': T(160, .18, 'square', .09); break;
    }
  },

  musicTick() {
    if (!Storage.data.music || !this.ctx || this.ctx.state !== 'running' || document.hidden) return;
    const melody = [262, 330, 392, 494, 440, 392, 330, 392, 220, 262, 330, 440, 392, 330, 294, 330];
    const i = this.step++ % melody.length;
    this.tone(melody[i], .38, 'sine', .035);
    if (i % 4 === 0) this.tone(melody[i] / 4, .95, 'triangle', .06);
  },
};
