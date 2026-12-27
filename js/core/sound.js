// Tone.js 音訊：背景音樂、操作音效、可變頻率的持續音
let Tone = null, loading = null;
const load = () => loading ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../vendor/tone.js', import.meta.url).href; s.onload = () => { Tone = window.Tone; ok(Tone); }; s.onerror = no; document.head.append(s); });
export class Sound {
  constructor(store, theme = {}) {
    this.store = store; this.ready = false; this.musicOn = store.get('music', true); this.fxOn = store.get('fx', true); this.vol = store.get('vol', 0.6);
    this.theme = { scale: ['C4', 'D4', 'E4', 'G4', 'A4', 'C5'], bass: ['C2', 'G2', 'A2', 'F2'], bpm: 66, wave: 'sine', density: 0.55, ...theme };
  }
  async start() {
    if (this.ready || this.starting) return; this.starting = true;
    try {
      await load(); await Tone.start();
      this.out = new Tone.Volume(-8).toDestination(); this.mus = new Tone.Volume(-19); const rev = new Tone.Reverb({ decay: 5, wet: 0.45 }); this.mus.chain(rev, this.out); this.sfx = new Tone.Volume(-9).connect(this.out);
      const T = this.theme;
      this.pad = new Tone.PolySynth(Tone.Synth, { oscillator: { type: T.wave }, envelope: { attack: 0.08, decay: 0.6, sustain: 0.2, release: 2.4 } }).connect(this.mus);
      this.low = new Tone.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.8, decay: 1, sustain: 0.5, release: 3 } }).connect(this.mus);
      this.pl = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.004, decay: 0.16, sustain: 0, release: 0.12 } }).connect(this.sfx);
      this.bellS = new Tone.PolySynth(Tone.FMSynth, { harmonicity: 3.01, modulationIndex: 8, envelope: { attack: 0.002, decay: 1.1, sustain: 0, release: 1 } }).connect(this.sfx);
      this.nz = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.02, decay: 0.28, sustain: 0 } }).connect(this.sfx);
      this.osc = new Tone.Oscillator(170, 'sine'); this.oscV = new Tone.Volume(-60); this.osc.chain(this.oscV, this.out);
      Tone.getTransport().bpm.value = T.bpm; let n = 0;
      new Tone.Loop((t) => {
        if (n % 8 === 0) this.low.triggerAttackRelease(T.bass[(n / 8) % T.bass.length], '1m', t, 0.5);
        if (Math.random() < T.density) this.pad.triggerAttackRelease(T.scale[Math.floor(Math.random() * T.scale.length)], '4n', t, 0.25 + Math.random() * 0.25);
        n++;
      }, '4n').start(0);
      this.ready = true; this.apply(); Tone.getTransport().start('+0.1');
    } catch (e) { console.warn('音訊無法啟動', e); } finally { this.starting = false; }
  }
  apply() { if (!this.ready) return; this.out.volume.rampTo(this.vol <= 0 ? -80 : -30 + this.vol * 30, 0.1); this.mus.mute = !this.musicOn; this.sfx.mute = !this.fxOn; }
  set(k, v) { this[k] = v; this.store.set({ musicOn: 'music', fxOn: 'fx', vol: 'vol' }[k], v); this.apply(); }
  duck(on) { if (this.ready) this.mus.volume.rampTo(on ? -30 : -19, 0.4); }
  fx(name) {
    if (!this.ready || !this.fxOn) return; const t = Tone.now() + 0.01;
    try {
      const p = (notes, d = '16n', gap = 0.07, v = 0.6) => notes.forEach((x, i) => this.pl.triggerAttackRelease(x, d, t + i * gap, v));
      ({ click: () => p(['G5'], '64n', 0, 0.35), tick: () => p(['C6'], '64n', 0, 0.2), ok: () => p(['C5', 'E5', 'G5', 'C6']), bad: () => p(['E4', 'C4', 'A3'], '16n', 0.11), pick: () => p(['A4', 'E5'], '32n', 0.05), drop: () => p(['E5', 'A4'], '32n', 0.05), whoosh: () => this.nz.triggerAttackRelease('8n', t), bell: () => this.bellS.triggerAttackRelease('C5', '2n', t, 0.8), knock: () => p(['C3'], '32n', 0, 0.9), shutter: () => { this.nz.triggerAttackRelease('32n', t); p(['C6'], '64n', 0, 0.3); } }[name] || (() => { }))();
    } catch { }
  }
  drone(freq, vol = -22) { if (!this.ready) return; if (!freq) { this.oscV.volume.rampTo(-60, 0.2); return; } if (this.osc.state !== 'started') this.osc.start(); this.osc.frequency.rampTo(freq, 0.08); this.oscV.volume.rampTo(vol, 0.1); }
}
