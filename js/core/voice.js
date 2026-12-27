// 語音導覽：優先使用臺灣國語 (zh-TW) 語音；無語音時以字幕計時
const TW = /HsiaoChen|HsiaoYu|YunJhe|曉臻|曉雨|雲哲|Google 國語|Mei-?Jia|美佳|Hanhan|Yating|Zhiwei/i;
const norm = (v) => (v.lang || '').replace('_', '-').toLowerCase();
const isTW = (v) => /zh-tw|hant-tw|zh-hant/.test(norm(v));
export class Voice {
  constructor(store) {
    this.synth = window.speechSynthesis || null; this.store = store;
    this.on = store.get('voiceOn', true); this.rate = store.get('voiceRate', 1); this.uri = store.get('voiceURI', '');
    this.token = 0; this.voices = []; this.onlist = null;
    const load = () => { this.voices = (this.synth?.getVoices() || []).filter((v) => /^(zh|cmn)/.test(norm(v))); this.onlist?.(); };
    load(); this.synth?.addEventListener?.('voiceschanged', load);
  }
  sorted() {
    const score = (v) => (isTW(v) ? 100 : /hk|yue/.test(norm(v)) ? -50 : 0) + (TW.test(v.name) ? 20 : 0) + (/natural|online/i.test(v.name) ? 10 : 0);
    return [...this.voices].sort((a, b) => score(b) - score(a));
  }
  pick() { return this.voices.find((v) => v.voiceURI === this.uri) || this.sorted()[0] || null; }
  hasTW() { return this.voices.some(isTW); }
  save(k, v) { this[k] = v; this.store.set({ on: 'voiceOn', rate: 'voiceRate', uri: 'voiceURI' }[k], v); }
  stop() { this.token++; try { this.synth?.cancel(); } catch { } this.wake?.(); this.wake = null; }
  static split(t) { return t.match(/[^。！？]+[。！？」]*/g) || [t]; }
  // 逐句播放；回傳 true 表示完整播畢
  async speak(text, { from = 0, onSentence } = {}) {
    this.stop(); const my = this.token; const parts = Voice.split(text);
    for (let i = from; i < parts.length; i++) {
      onSentence?.(parts[i].trim(), i, parts.length);
      await this.one(parts[i].trim(), my);
      if (my !== this.token) return false;
    }
    return true;
  }
  one(t, my) {
    const est = (0.9 + t.length * 0.2) / this.rate * 1000;
    return new Promise((res) => {
      let done = false, timer; const fin = () => { if (!done) { done = true; clearTimeout(timer); res(); } };
      this.wake = fin;
      const v = this.pick();
      if (!this.on || !this.synth || !v) { timer = setTimeout(fin, window.__fast ? 30 : est); return; }
      const u = new SpeechSynthesisUtterance(t.replace(/[「」《》]/g, ' '));
      u.lang = 'zh-TW'; u.voice = v; u.rate = this.rate; u.onend = () => setTimeout(fin, 140); u.onerror = () => { clearTimeout(timer); timer = setTimeout(() => my === this.token ? fin() : 0, est); };
      this.utter = u; this.synth.speak(u); timer = setTimeout(fin, est * 2.4 + 4000);
    });
  }
}
