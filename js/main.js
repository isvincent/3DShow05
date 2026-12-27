import { App } from './core/app.js';
import { Stage } from './core/stage.js';
import { Kit, THREE } from './core/kit.js';
import { $, $$, h } from './core/dom.js';
import diary from './topics/diary.js';
import photo from './topics/photo.js';
import city from './topics/city.js';
import ghost from './topics/ghost.js';
import walk from './topics/walk.js';

const topics = [diary, photo, city, ghost, walk], COL = ['#8fbdd8', '#e6a08a', '#e3c27d', '#a9b4d6', '#a3cda9'];
if (innerWidth <= 860) document.body.classList.add('panel-off');
const stage = new Stage({ canvas: $('#stage'), labels: $('#labels'), exposure: 1 }); stage.fitK = 1.02; stage.resize();
$('#nav').append(...topics.map((t, i) => h('button', { type: 'button', 'data-act': 'topic', 'data-topic': t.id, style: `--c:${COL[i]}` }, h('b', {}, t.short), h('span', {}, t.poster[1]))));
$('#reel').append(...topics.map((t, i) => h('button', { type: 'button', style: `--c:${COL[i]};--x:${[0, 17, 33, 52, 68][i]};--w:${[30, 28, 33, 26, 32][i]};--y:${i}`, onclick: () => { app.open(i); app.act('tour', document.body); } }, h('b', {}, t.title), h('span', {}, t.question))));

// 時間軸：軌道由各主題的 time 設定產生，播放頭可拖曳，部分片段可直接搬動
let T, key = ''; const X = (v) => ((v - T.min) / (T.max - T.min)) * 100, box = $('#time'), tr = $('#tracks'), inner = (e) => { const q = tr.getBoundingClientRect(), l = q.left + LW(); return Math.max(0, Math.min(1, (e.clientX - l) / (q.right - l))); }, LW = () => parseFloat(getComputedStyle(box).getPropertyValue('--lw')) || 0, snap = (v, s) => +(Math.round(v / s) * s).toFixed(3);
function draw(s) {
  const L = T.tracks(s), k = JSON.stringify(L); if (k !== key && !box.dataset.seg) { key = k; tr.replaceChildren(...L.map((t) => h('div', { class: 'trk', style: `--c:${t.c}` }, h('span', {}, t.n), h('div', { class: 'lane' }, t.seg.map((g) => { const e = h('u', { class: (g.alt ? 'alt ' : '') + (g.k ? 'mv' : '') + (g.row ? ' low' : ''), style: `left:${X(g.a)}%;width:${Math.max(0.8, X(g.b) - X(g.a))}%`, title: g.l }, g.l); if (g.k) seg(e, g); return e; }))))); }
  $('#head').style.setProperty('--p', X(s[T.k]) / 100); const f = T.fmt(s[T.k]); if ($('#tc').textContent !== f) { $('#tc').textContent = f; box.setAttribute('aria-valuetext', f); } box.setAttribute('aria-valuenow', s[T.k]); box.classList.toggle('lock', !!T.off?.(s));
}
function seg(e, g) { e.addEventListener('pointerdown', (d) => { d.stopPropagation(); d.preventDefault(); e.setPointerCapture(d.pointerId); box.dataset.seg = 1; const v0 = app.s[g.k], u0 = inner(d); e.onpointermove = (m) => { const v = snap(Math.max(g.min, Math.min(g.max, v0 + (inner(m) - u0) * (T.max - T.min))), T.step); app.userSet({ [g.k]: v }); if (g.edge) e.style.width = X(app.s[g.k]) - X(g.a) + '%'; else e.style.left = X(app.s[g.k]) + '%'; }; e.onpointerup = e.onpointercancel = () => { e.onpointermove = null; delete box.dataset.seg; key = ''; draw(app.s); }; }); }
const scrub = (e) => { if (T.off?.(app.s)) return app.toast('先解開時間軸，才能倒帶。'); app.userSet({ [T.k]: snap(T.min + inner(e) * (T.max - T.min), T.step), ...('play' in app.s ? { play: false } : {}) }); };
box.addEventListener('pointerdown', (e) => { box.setPointerCapture(e.pointerId); scrub(e); box.onpointermove = scrub; }); box.addEventListener('pointerup', () => (box.onpointermove = null)); box.addEventListener('pointercancel', () => (box.onpointermove = null));
box.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d || T.off?.(app.s)) return; e.preventDefault(); e.stopPropagation(); app.userSet({ [T.k]: Math.max(T.min, Math.min(T.max, snap(app.s[T.k] + d * T.step, T.step))) }); });

// 監看畫面：每一格是主畫布上的一個小視窗
let mons = []; const dir = new THREE.Vector3();
function monitors(inst) { mons = inst.mons || []; const els = mons.map((m, i) => h('button', { type: 'button', class: 'mon', title: '切到這個畫面', onclick: () => { if (m.click) m.click(); else { m.cam.getWorldDirection(dir); const p = m.cam.position; stage.go([p.toArray(), p.clone().addScaledVector(dir, 7).toArray()]); app.sound.fx('click'); } } }, h('em', {}, h('s')), h('span', {}, h('i', {}, i + 1), m.n))); $('#mons').replaceChildren(...els, h('div', { class: 'fill' })); document.body.style.setProperty('--n', mons.length); stage.pips = mons.map((m, i) => ({ el: els[i].firstChild, cam: m.cam, before: m.before, after: m.after })); }
const wipe = $('#wipe'); wipe.firstChild.addEventListener('pointerdown', (e) => { e.target.setPointerCapture(e.pointerId); e.target.onpointermove = (m) => app.userSet({ k: Math.max(0.2, Math.min(0.8, m.clientX / innerWidth)) }); e.target.onpointerup = () => (e.target.onpointermove = null); });
const app = (window.app = new App({
  ns: 'time-perspective', title: '倒帶換位', topics, stage, makeKit: (s) => new Kit(s),
  music: { scale: ['A3', 'C4', 'E4', 'G4', 'B4', 'D5'], bass: ['A2', 'F2', 'C3', 'G2'], bpm: 76, wave: 'sine', density: 0.35 },
  onTopic: (t, i, a) => { T = t.time; key = ''; box.setAttribute('aria-valuemin', T.min); box.setAttribute('aria-valuemax', T.max); $('#ruler').replaceChildren(...T.ticks.map((v) => h('span', { style: `left:${X(v)}%` }, T.fmt(v).replace(/ (秒|分|年期)$/, '')))); monitors(a.inst); draw(a.s); $('#nav').children[i].scrollIntoView({ block: 'nearest', inline: 'center' }); document.body.style.setProperty('--tone', COL[i]); },
  onSync: (s) => { if (!T || !app?.topic || app.topic.time !== T) return; draw(s); mons.forEach((m, i) => { const e = $$('.mon')[i]; if (!e) return; if (m.on) e.setAttribute('aria-pressed', String(m.on(s))); if (m.crop) e.firstChild.firstChild.style.width = m.crop(s) + '%'; }); wipe.hidden = !s.two; if (s.two) wipe.style.left = s.k * 100 + '%'; },
  helpExtra: [['時間軸', '拖曳紅色播放頭就能倒帶。有把手的片段可以直接搬動。'], ['監看畫面', '左側小螢幕同時播放不同機位，點一下就把主畫面切過去。']]
}));
app.onSync(app.s, app);
