export class Audio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  init() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      this.enabled = false;
    }
  }

  _resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  _tone(freq, type, duration, gain = 0.3, startTime = 0) {
    if (!this.ctx || !this.enabled) return;
    this._resume();
    const t = this.ctx.currentTime + startTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.start(t);
    osc.stop(t + duration);
  }

  _noise(duration, gain = 0.15) {
    if (!this.ctx || !this.enabled) return;
    this._resume();
    const bufSize = this.ctx.sampleRate * duration;
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1);
    const src = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 400;
    src.buffer = buf;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    g.gain.setValueAtTime(gain, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    src.start();
    src.stop(this.ctx.currentTime + duration);
  }

  playWalk() {
    this._tone(120, 'sine', 0.05, 0.1);
  }

  playAttack() {
    this._noise(0.12, 0.25);
    this._tone(200, 'sawtooth', 0.08, 0.2);
  }

  playMiss() {
    this._tone(300, 'sine', 0.1, 0.1);
    this._tone(250, 'sine', 0.1, 0.1, 0.05);
  }

  playHurt() {
    this._noise(0.2, 0.3);
    this._tone(150, 'square', 0.15, 0.2);
  }

  playVictory() {
    const notes = [262, 330, 392, 523, 659, 784];
    notes.forEach((f, i) => this._tone(f, 'sine', 0.25, 0.25, i * 0.15));
  }

  playDefeat() {
    const notes = [300, 270, 240, 180];
    notes.forEach((f, i) => this._tone(f, 'sine', 0.4, 0.3, i * 0.3));
  }

  playDiceRoll() {
    for (let i = 0; i < 5; i++) {
      this._tone(200 + Math.random() * 400, 'square', 0.05, 0.08, i * 0.04);
    }
  }

  playCombatStart() {
    this._tone(196, 'sawtooth', 0.15, 0.3);
    this._tone(247, 'sawtooth', 0.15, 0.3, 0.18);
    this._tone(165, 'sawtooth', 0.3, 0.3, 0.36);
  }

  playHeal() {
    const notes = [523, 659, 784];
    notes.forEach((f, i) => this._tone(f, 'sine', 0.2, 0.2, i * 0.1));
  }
}
