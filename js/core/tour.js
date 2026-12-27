// 導覽引擎：自動 / 手動、逐句字幕、使用者操作時自動暫停
export class Tour {
  constructor({ voice, sound, onStep, onSentence, onState, onEnd }) { Object.assign(this, { voice, sound, onStep, onSentence, onState, onEnd }); this.steps = []; this.i = -1; this.auto = false; this.timers = []; this.tk = 0; this.busy = false; }
  load(steps, ctx) { this.halt(); this.steps = steps; this.ctx = ctx; this.i = -1; this.auto = false; this.onState?.(this); }
  clear() { this.timers.forEach(clearTimeout); this.timers = []; }
  halt() { this.tk++; this.clear(); this.voice.stop(); this.sound?.duck(false); this.busy = false; }
  async go(i) {
    if (i < 0 || i >= this.steps.length) return;
    this.halt(); const my = this.tk; this.i = i; const st = this.steps[i]; this.busy = true; this.hand = false; this.cut = false;
    const at = (sec, fn) => this.timers.push(setTimeout(() => my === this.tk && fn(), window.__fast ? sec * 60 : sec * 1000));
    if (st.cam) this.ctx.cam(st.cam);
    this.onStep?.(st, i); this.onState?.(this);
    try { st.act?.(this.ctx, at); } catch (e) { console.error('導覽動作錯誤', e); }
    this.sound?.duck(true);
    const full = await this.voice.speak(st.say, { onSentence: this.onSentence });
    if (!full || my !== this.tk) return;
    this.sound?.duck(false);
    await new Promise((r) => this.timers.push(setTimeout(r, window.__fast ? (st.hold || 1) * 60 + 100 : (st.hold || 1.4) * 1000)));
    if (my !== this.tk) return; this.busy = false;
    if (this.auto) { if (i + 1 < this.steps.length) this.go(i + 1); else { this.auto = false; this.onState?.(this); this.onEnd?.(); } } else this.onState?.(this);
  }
  play() { const last = this.steps.length - 1; const n = this.i < 0 ? 0 : this.cut ? this.i : this.i >= last ? 0 : this.i + 1; this.auto = true; this.go(n); }
  pause(hand = false) { const was = this.auto || this.busy; this.cut = this.busy; this.auto = false; this.halt(); this.hand = hand; if (was) this.onState?.(this); }
  toggle() { this.auto ? this.pause() : this.play(); }
  next() { const a = this.auto; if (this.i + 1 < this.steps.length) { this.go(this.i + 1); this.auto = a; } }
  prev() { const a = this.auto; if (this.i > 0) { this.go(this.i - 1); this.auto = a; } }
}
