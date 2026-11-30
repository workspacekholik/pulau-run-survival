// audio.js — semua suara disintesis WebAudio (tanpa file suara):
// petik, tebang, pukulan, malam, kemenangan. Tidak ada network, tidak ada aset.

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    ensure() {
      if (!this.ctx) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          this.ctx = new AC();
        } catch {
          this.ctx = null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
      if (this.muted) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    },
    pickup() { this.tone(660, 0.12, 'sine', 0.1, 990); },
    chop() { this.tone(180, 0.08, 'square', 0.08, 90); },
    hit() { this.tone(220, 0.1, 'sawtooth', 0.1, 110); },
    hurt() { this.tone(140, 0.25, 'sawtooth', 0.12, 70); },
    craft() { this.tone(520, 0.1, 'triangle', 0.1); setTimeout(() => this.tone(780, 0.14, 'triangle', 0.1), 90); },
    build() { this.tone(320, 0.1, 'triangle', 0.1, 480); setTimeout(() => this.tone(480, 0.12, 'triangle', 0.1), 100); },
    night() { this.tone(98, 0.8, 'sine', 0.09, 65); setTimeout(() => this.tone(65, 0.9, 'sine', 0.07), 200); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.12), i * 140));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.35, 'sine', 0.1), i * 160));
    },
    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    },
  };
  return audio;
}
