// 宣告式操作面板與儀表
import { h, clamp, css } from './dom.js';
const V = (v, s) => (typeof v === 'function' ? v(s) : v);
export function buildControls(box, defs, get, set, { knobs = false } = {}) {
  box.replaceChildren(); const fns = [];
  for (const d of defs) {
    if (d.type === 'range') {
      const out = h('output', { class: 'c-val' }), inp = h('input', { type: 'range', min: d.min, max: d.max, step: d.step || 1, 'aria-label': d.label, oninput: () => set({ [d.k]: +inp.value }) });
      const f = d.fmt || ((v) => (+v).toFixed((String(d.step || 1).split('.')[1] || '').length) + (d.unit || '')); let dial;
      if (knobs) { dial = h('span', { class: 'dial', html: '<i></i>' }); let y0, v0; dial.onpointerdown = (e) => { y0 = e.clientY - e.clientX; v0 = +inp.value; dial.setPointerCapture(e.pointerId); e.preventDefault(); }; dial.onpointermove = (e) => { if (y0 == null) return; const v = clamp(v0 - ((e.clientY - e.clientX - y0) / 160) * (d.max - d.min), d.min, d.max); inp.value = v; set({ [d.k]: +inp.value }); }; dial.onpointerup = dial.onpointercancel = () => (y0 = null); }
      const row = h('label', { class: 'c c-range' + (knobs ? ' knob' : '') }, dial, h('span', { class: 'c-lab' }, d.label), out, inp); box.append(row);
      fns.push((s) => { const v = s[d.k], mx = V(d.max, s), k = (v - d.min) / (mx - d.min); inp.max = mx; if (+inp.value !== v) inp.value = v; out.textContent = f(v, s); inp.style.setProperty('--k', k); dial?.style.setProperty('--a', k * 270 - 135 + 'deg'); const dis = V(d.off, s); inp.disabled = !!dis; row.classList.toggle('off', !!dis); });
    } else if (d.type === 'seg') {
      const bs = d.opts.map(([v, l]) => h('button', { type: 'button', onclick: () => set({ [d.k]: v }) }, l)); const row = h('div', { class: 'c c-seg', role: 'group', 'aria-label': d.label }, h('span', { class: 'c-lab' }, d.label), h('div', { class: 'segs' + (d.wrap ? ' wrap' : '') }, bs)); box.append(row);
      fns.push((s) => { d.opts.forEach(([v], i) => bs[i].setAttribute('aria-pressed', String(s[d.k] === v))); const dis = !!V(d.off, s); bs.forEach((b) => (b.disabled = dis)); });
    } else if (d.type === 'select') {
      const sel = h('select', { onchange: () => set({ [d.k]: sel.value }) }, d.opts.map(([v, l]) => h('option', { value: v }, l))); box.append(h('label', { class: 'c c-select' }, h('span', { class: 'c-lab' }, d.label), sel)); fns.push((s) => { sel.value = s[d.k] ?? ''; sel.disabled = !!V(d.off, s); });
    } else if (d.type === 'toggle') {
      const b = h('button', { type: 'button', role: 'switch', class: 'c c-toggle', onclick: () => set({ [d.k]: !get()[d.k] }) }, h('span', { class: 'c-lab' }, d.label), h('i', { class: 'sw' })); box.append(b); fns.push((s) => { b.setAttribute('aria-checked', String(!!s[d.k])); b.disabled = !!V(d.off, s); });
    } else if (d.type === 'btns') {
      const bs = d.items.map((q) => h('button', { type: 'button', class: q.main ? 'btn main' : 'btn', onclick: () => q.on() }, V(q.label, get()))); box.append(h('div', { class: 'c c-btns' }, bs)); fns.push((s) => d.items.forEach((q, i) => { bs[i].disabled = !!V(q.off, s); const l = V(q.label, s); if (bs[i].textContent !== l) bs[i].textContent = l; }));
    } else if (d.type === 'order') {
      const ul = h('ol', { class: 'ord' }); box.append(h('div', { class: 'c c-order' }, h('span', { class: 'c-lab' }, d.label), ul)); let last;
      fns.push((s) => { const a = s[d.k]; if (last === a.join()) return; last = a.join(); ul.replaceChildren(...a.map((v, i) => h('li', {}, h('span', {}, d.names[v] || v), h('button', { type: 'button', 'aria-label': '往前移', disabled: i === 0, onclick: () => mv(i, -1) }, '↑'), h('button', { type: 'button', 'aria-label': '往後移', disabled: i === a.length - 1, onclick: () => mv(i, 1) }, '↓')))); });
      const mv = (i, q) => { const a = [...get()[d.k]]; [a[i], a[i + q]] = [a[i + q], a[i]]; set({ [d.k]: a }); };
    } else if (d.type === 'text') {
      const inp = h(d.area ? 'textarea' : 'input', { maxlength: d.max || 60, rows: d.area ? 2 : null, placeholder: d.ph || '', 'aria-label': V(d.label, get()), oninput: () => set({ [d.k]: inp.value }) }), lab = h('span', { class: 'c-lab' }, V(d.label, get())); box.append(h('label', { class: 'c c-text' }, lab, inp)); fns.push((s) => { if (inp.value !== s[d.k]) inp.value = s[d.k] ?? ''; inp.disabled = !!V(d.off, s); lab.textContent = V(d.label, s); });
    } else if (d.type === 'note') { const p = h('p', { class: 'c c-note' }); box.append(p); fns.push((s) => { const t = V(d.text, s) || ''; if (p.textContent !== t) p.textContent = t; p.hidden = !t; }); }
    else if (d.type === 'custom') { const r = d.make(); box.append(r.el); r.sync && fns.push(r.sync); }
    if (d.show) { const el = box.lastElementChild; fns.push((s) => (el.style.display = d.show(s) ? '' : 'none')); }
  }
  return () => { const s = get(); fns.forEach((f) => f(s)); };
}
const NS = 'http://www.w3.org/2000/svg';
const arc = (r, a, b) => { const p = (q) => [50 + r * Math.sin(q), 50 - r * Math.cos(q)]; const [x, y] = p(a), [u, v] = p(b); return `M${x} ${y}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${u} ${v}`; };
export function gauge(d) {
  const A = 2.25, el = h('div', { class: 'r r-gauge' }), s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 100 88'); let t = ''; const n = d.ticks || 8; for (let i = 0; i <= n; i++) { const a = -A + (2 * A * i) / n; t += `<path class="g-t" d="M${50 + 34 * Math.sin(a)} ${50 - 34 * Math.cos(a)}L${50 + 39 * Math.sin(a)} ${50 - 39 * Math.cos(a)}"/>`; }
  s.innerHTML = `<circle class="g-f" cx="50" cy="50" r="46"/><path class="g-a" d="${arc(43, -A, A)}"/>${d.zone ? `<path class="g-z" d="${arc(43, -A + 2 * A * d.zone[0], -A + 2 * A * d.zone[1])}"/>` : ''}${t}<g class="g-n"><path d="M50 53L50 18"/></g><circle class="g-c" cx="50" cy="50" r="4"/><text class="g-v" x="50" y="76" text-anchor="middle"></text>`;
  el.append(s, h('span', { class: 'r-lab' }, d.label)); const nd = s.querySelector('.g-n'), tx = s.querySelector('.g-v'); nd.style.transformOrigin = '50px 50px';
  el.sync = (st) => { const v = d.val(st), bad = v == null || !isFinite(v), k = bad ? 0 : clamp((v - V(d.min || 0, st)) / (V(d.max, st) - V(d.min || 0, st)), 0, 1); nd.style.transform = `rotate(${((-A + 2 * A * k) * 180) / Math.PI}deg)`; tx.textContent = d.fmt ? d.fmt(v, st) : bad ? '—' : (+v.toFixed(d.dp ?? 0)) + (d.unit || ''); el.classList.toggle('alert', !!d.alert?.(st)); }; return el;
}
export function buildReadouts(box, defs) {
  box.replaceChildren(); const fns = [];
  for (const d of defs) {
    let el; if (d.type === 'gauge') { el = gauge(d); fns.push(el.sync); }
    else if (d.type === 'num') { const o = h('b'); el = h('div', { class: 'r r-num' }, h('span', { class: 'r-lab' }, d.label), o); fns.push((s) => { const v = String(d.val(s)); if (o.textContent !== v) o.textContent = v; const t = d.tone?.(s); el.dataset.tone = t || ''; }); }
    else if (d.type === 'lamp') { const o = h('b'); el = h('div', { class: 'r r-lamp' }, h('i'), h('span', { class: 'r-lab' }, d.label), o); fns.push((s) => { const [on, t] = d.val(s); el.dataset.on = on ? '1' : '0'; if (o.textContent !== t) o.textContent = t; }); }
    else if (d.type === 'bars') { const rows = d.items.map((q) => { const i = h('i'), b = h('b'); return { q, i, b, el: h('div', { class: 'bar' }, h('span', {}, q.label), h('u', {}, i), b) }; }); el = h('div', { class: 'r r-bars wide' }, d.label ? h('span', { class: 'r-lab' }, d.label) : null, rows.map((r) => r.el)); fns.push((s) => rows.forEach(({ q, i, b }) => { const v = q.val(s); i.style.width = clamp((v / V(q.max ?? d.max, s)) * 100, 0, 100) + '%'; if (q.color) i.style.background = q.color; b.textContent = q.fmt ? q.fmt(v, s) : v; })); }
    else if (d.type === 'duo') { const mk = (c) => { const i = h('i'), b = h('b'); return { i, b, el: h('div', { class: 'duo-' + c }, h('u', {}, i), b) }; }, A = mk('a'), B = mk('b'); el = h('div', { class: 'r r-duo' }, h('span', { class: 'r-lab' }, d.label), A.el, B.el); fns.push((s) => [[A, d.a(s)], [B, d.b(s)]].forEach(([q, v]) => { q.b.textContent = d.fmt ? d.fmt(v) : v; q.i.style.width = clamp((v / V(d.max, s)) * 100, 0, 100) + '%'; })); }
    else if (d.type === 'chart') { const c = h('canvas', { width: 560, height: d.h || 240, role: 'img', 'aria-label': d.label }); el = h('figure', { class: 'r r-chart wide' }, h('figcaption', { class: 'r-lab' }, d.label), c); const x = c.getContext('2d'); fns.push((s) => { x.clearRect(0, 0, c.width, c.height); x.save(); d.draw(x, c.width, c.height, s); x.restore(); }); }
    else if (d.type === 'table') { const t = h('table'); el = h('div', { class: 'r r-table wide' }, d.label ? h('span', { class: 'r-lab' }, d.label) : null, t); let last; fns.push((s) => { const { head, rows } = d.val(s), k = JSON.stringify([head, rows]); if (k === last) return; last = k; t.replaceChildren(head ? h('thead', {}, h('tr', {}, head.map((q) => h('th', {}, q)))) : '', h('tbody', {}, rows.map((r) => h('tr', { class: r.cls || '' }, (r.cells || r).map((q) => h('td', {}, String(q))))))); }); }
    else if (d.type === 'text') { const o = h('p'); el = h('div', { class: 'r r-text wide' }, d.label ? h('span', { class: 'r-lab' }, d.label) : null, o); fns.push((s) => { const v = d.val(s); if (o.textContent !== v) o.textContent = v; el.dataset.tone = d.tone?.(s) || ''; }); }
    if (d.wide) el.classList.add('wide'); box.append(el); if (d.show) fns.push((s) => (el.style.display = d.show(s) ? '' : 'none'));
  }
  return (s) => fns.forEach((f) => f(s));
}
// 折線圖
export function plot(x, W, H, { series, xr, yr, xl = '', yl = '', marks = [], bands = [], grid = 4, fx = (v) => +v.toFixed(2), fy = (v) => +v.toFixed(Math.abs(v) >= 10 ? 0 : 2) }) {
  const ink = css('--ink') || '#222', L = 52, B = 40, T = 16, R = 14, X = (v) => L + ((v - xr[0]) / (xr[1] - xr[0])) * (W - L - R), Y = (v) => H - B - ((v - yr[0]) / (yr[1] - yr[0])) * (H - B - T); x.font = '20px system-ui,"Microsoft JhengHei",sans-serif'; x.fillStyle = ink; x.strokeStyle = ink; x.lineWidth = 1;
  for (const b of bands) { x.fillStyle = b.color; x.fillRect(X(b.x0), T, X(b.x1) - X(b.x0), H - B - T); } x.fillStyle = ink;
  for (let i = 0; i <= grid; i++) { const v = yr[0] + ((yr[1] - yr[0]) * i) / grid; x.globalAlpha = 0.18; x.beginPath(); x.moveTo(L, Y(v)); x.lineTo(W - R, Y(v)); x.stroke(); x.globalAlpha = 0.85; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(fy(v), L - 7, Y(v)); const u = xr[0] + ((xr[1] - xr[0]) * i) / grid; x.textAlign = i === grid ? 'right' : 'center'; x.textBaseline = 'top'; x.fillText(fx(u), X(u), H - B + 6); } x.globalAlpha = 0.85; x.textAlign = 'left'; x.fillText(yl, L + 6, T - 6); x.textAlign = 'right'; x.textBaseline = 'bottom'; x.fillText(xl, W - R, H - B - 4); x.globalAlpha = 1;
  for (const s of series) { x.strokeStyle = s.color; x.lineWidth = s.w || 4; x.setLineDash(s.dash || []); x.beginPath(); s.pts.forEach(([a, b], i) => (i ? x.lineTo(X(a), Y(b)) : x.moveTo(X(a), Y(b)))); x.stroke(); x.setLineDash([]); if (s.dots) for (const [a, b] of s.pts) { x.fillStyle = s.color; x.beginPath(); x.arc(X(a), Y(b), 6, 0, 7); x.fill(); } if (s.label) { const q = s.pts[s.at ?? s.pts.length - 1]; if (q) { x.fillStyle = s.color; x.textAlign = 'right'; x.textBaseline = 'bottom'; x.fillText(s.label, Math.min(W - R, X(q[0])), Y(q[1]) - 8); } } }
  for (const m of marks) { x.fillStyle = m.color || ink; x.strokeStyle = m.color || ink; if (m.y == null) { x.lineWidth = 2; x.setLineDash([6, 5]); x.beginPath(); x.moveTo(X(m.x), T); x.lineTo(X(m.x), H - B); x.stroke(); x.setLineDash([]); } else { x.beginPath(); x.arc(X(m.x), Y(m.y), 8, 0, 7); x.fill(); } if (m.label) { x.textAlign = X(m.x) > W * 0.7 ? 'right' : 'left'; x.textBaseline = 'top'; x.fillText(m.label, X(m.x) + (X(m.x) > W * 0.7 ? -12 : 12), m.y == null ? T : Y(m.y) - 26); } }
}
