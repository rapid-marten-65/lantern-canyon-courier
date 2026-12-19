// All sound is synthesised: prop hum that follows the throttle, wind that
// follows speed, a lantern chime through a ring, a thud when the canyon bites.

export class CockpitAudio {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (this.ctx || typeof AudioContext === "undefined") return;
    const ctx = this.ctx = new AudioContext();
    this.master = ctx.createGain(); this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);
    this.engineOsc = ctx.createOscillator(); this.engineOsc.type = "sawtooth";
    this.engineFilter = ctx.createBiquadFilter(); this.engineFilter.type = "lowpass";
    this.engineFilter.frequency.value = 420;
    this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0.0;
    this.engineOsc.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.wind = ctx.createBufferSource(); this.wind.buffer = noise; this.wind.loop = true;
    this.windFilter = ctx.createBiquadFilter(); this.windFilter.type = "bandpass";
    this.windFilter.frequency.value = 700;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0.0;
    this.wind.connect(this.windFilter).connect(this.windGain).connect(this.master);
    this.wind.start();
  }
  update(plane, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, on = flying && !this.muted;
    this.engineOsc.frequency.setTargetAtTime(52 + plane.throttle * 88, t, 0.08);
    this.engineGain.gain.setTargetAtTime(on ? 0.035 + plane.throttle * 0.05 : 0, t, 0.12);
    this.windGain.gain.setTargetAtTime(on ? Math.min(0.09, plane.speed / 2400) : 0, t, 0.2);
    this.windFilter.frequency.setTargetAtTime(420 + plane.speed * 5, t, 0.2);
  }
  blip(freq, dur = 0.16, type = "sine", gain = 0.16, slide = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g).connect(this.master); osc.start(); osc.stop(ctx.currentTime + dur);
  }
  ring(bullseye) { this.blip(bullseye ? 1180 : 880, 0.28, "sine", 0.2); this.blip(bullseye ? 1760 : 1320, 0.34, "sine", 0.12); }
  thud() { this.blip(74, 0.32, "triangle", 0.34, -38); }
  drop() { this.blip(520, 0.22, "sine", 0.1, -320); }
  delivered() { [660, 880, 1100].forEach((f, i) => setTimeout(() => this.blip(f, 0.24, "sine", 0.16), i * 110)); }
  alarm() { this.blip(980, 0.12, "square", 0.05); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.blip(f, 0.4, "triangle", 0.16), i * 150)); }
}
