// Three.js 舞台：鏡頭、光源、點選、拖曳、標籤、分割畫面、子母畫面
import * as THREE from '../vendor/three.js';
import { gsap } from '../vendor/gsap.js';
import { h, clamp } from './dom.js';
const V = (a) => (a.isVector3 ? a.clone() : new THREE.Vector3(...a));
export class Stage {
  constructor({ canvas, labels, bloom = false, exposure = 1, quality = 'auto' }) {
    this.canvas = canvas; this.lab = labels; this.quality = quality;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = exposure; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(40, 1, 0.05, 600);
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new THREE.RoomEnvironment(), 0.03).texture; this.scene.environmentIntensity = 0.55;
    const o = this.orbit = new THREE.OrbitControls(this.camera, canvas); o.enableDamping = true; o.dampingFactor = 0.08; o.maxPolarAngle = Math.PI * 0.495; o.minDistance = 1; o.maxDistance = 90; o.zoomSpeed = 0.9;
    o.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    o.addEventListener('start', () => { this.killFly(); this.onUser?.(); });
    this.inset = { l: 0, r: 0, t: 0, b: 0 }; this.items = []; this.labels = []; this.ticks = new Set(); this.showLabels = true; this.pips = []; this.split = null; this.ray = new THREE.Raycaster(); this.fly = null;
    this.timer = new THREE.Timer(); this.t = 0; this.slow = 0;
    if (bloom) { this.composer = new THREE.EffectComposer(r); this.composer.addPass(new THREE.RenderPass(this.scene, this.camera)); this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.5, 0.85); this.composer.addPass(this.bloom); this.composer.addPass(new THREE.OutputPass()); }
    this.newRoot(); this.bind(); this.resize(); new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    r.setAnimationLoop(() => this.frame());
  }
  newRoot() { this.root = new THREE.Group(); this.scene.add(this.root); }
  clear() {
    this.killFly(); gsap.globalTimeline.getChildren().forEach((a) => a.kill()); this.labels.forEach((l) => l.el.remove()); this.labels = []; this.items = []; this.ticks.clear(); this.pips = []; this.split = null; this.hoverEl = null;
    this.scene.remove(this.root); this.root.traverse((o) => { o.geometry?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m) { for (const k of ['map', 'emissiveMap', 'normalMap', 'bumpMap', 'roughnessMap', 'alphaMap']) m[k]?.dispose(); m.dispose(); } }); if (o.isLight) o.dispose?.(); if (o.isInstancedMesh) o.dispose(); });
    this.scene.fog = null; this.camera.fov = 40; this.camera.up.set(0, 1, 0); this.orbit.enabled = true; this.orbit.minPolarAngle = 0; this.orbit.maxPolarAngle = Math.PI * 0.495; this.newRoot();
  }
  // 光源與背景：sky/ground 為半球光色，bg 為 [上, 下] 漸層
  light({ bg = ['#cfe3ef', '#f3f6f4'], sky = '#ffffff', ground = '#8a8f86', hemi = 0.9, sun = '#fff3dc', power = 2.6, pos = [14, 22, 10], area = 24, fog, env = 0.55 } = {}) {
    if (bg) { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); bg.forEach((k, i) => g.addColorStop(i / Math.max(1, bg.length - 1), k)); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.scene.background?.dispose?.(); this.scene.background = t; }
    this.scene.environmentIntensity = env; this.hemi = new THREE.HemisphereLight(sky, ground, hemi); const d = this.sun = new THREE.DirectionalLight(sun, power); d.position.set(...pos); d.castShadow = true;
    const s = d.shadow; s.mapSize.set(this.low ? 1024 : 2048, this.low ? 1024 : 2048); s.camera.left = s.camera.bottom = -area; s.camera.right = s.camera.top = area; s.camera.near = 0.5; s.camera.far = 120; s.bias = -0.0004; s.normalBias = area * 0.0012;
    this.root.add(this.hemi, d, d.target); if (fog) this.scene.fog = new THREE.Fog(fog[0], fog[1], fog[2]); return d;
  }
  setInset(i) { this.inset = i; this.resize(); }
  resize() {
    const p = this.canvas.parentElement, w = Math.max(2, p.clientWidth), hh = Math.max(2, p.clientHeight), mob = Math.min(w, hh) < 620;
    this.low = this.quality === 'low'; const pr = this.quality === 'high' ? Math.min(devicePixelRatio, 2) : this.low ? 0.85 : Math.min(devicePixelRatio, mob ? 1.6 : 1.75) * (this.scaleDown || 1);
    this.r.setPixelRatio(pr); this.r.setSize(w, hh, false); this.composer?.setPixelRatio(pr); this.composer?.setSize(w, hh); this.w = w; this.hh = hh; this.camera.aspect = w / hh;
    const { l, r, t, b } = this.inset; const fw = Math.max(120, w - l - r), fh = Math.max(120, hh - t - b);
    this.camera.setViewOffset(w, hh, w / 2 - (l + fw / 2), hh / 2 - (t + fh / 2), w, hh); this.camera.updateProjectionMatrix();
    const old = this.fit || 1; this.fit = clamp((this.fitK || 1.16) / Math.min(fh / hh, fw / (1.3 * hh)), 0.95, 3.8);
    if (this.homeView && Math.abs(old - this.fit) > 0.02 && !this.fly) { const o = this.orbit; this.camera.position.sub(o.target).multiplyScalar(this.fit / old).add(o.target); }
  }
  setHome(pos, target) { this.homeView = [pos, target]; this.jump(this.homeView); }
  jump([p, t], keep) { this.killFly(); const T = V(t), P = V(p); if (!keep) P.sub(T).multiplyScalar(this.fit).add(T); this.camera.position.copy(P); this.orbit.target.copy(T); this.orbit.update(); }
  killFly() { this.fly?.kill(); this.fly = null; }
  go([p, t], dur = 1.8, keep) {
    this.killFly(); if (window.__fast) return this.jump([p, t], keep); const T = V(t), P = V(p); if (!keep) P.sub(T).multiplyScalar(this.fit).add(T);
    const c = this.camera, o = this.orbit, a = { k: 0 }, p0 = c.position.clone().sub(o.target), t0 = o.target.clone(), p1 = P.clone().sub(T);
    const s0 = new THREE.Spherical().setFromVector3(p0), s1 = new THREE.Spherical().setFromVector3(p1); let dth = s1.theta - s0.theta; if (dth > Math.PI) dth -= 2 * Math.PI; if (dth < -Math.PI) dth += 2 * Math.PI;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) dur = 0.01;
    this.fly = gsap.to(a, { k: 1, duration: dur, ease: 'power2.inOut', onUpdate: () => { const k = a.k, s = new THREE.Spherical(s0.radius * Math.pow(s1.radius / s0.radius, k), s0.phi + (s1.phi - s0.phi) * k, s0.theta + dth * k); o.target.lerpVectors(t0, T, k); c.position.setFromSpherical(s).add(o.target); }, onComplete: () => { this.fly = null; } });
  }
  home() { if (this.homeView) this.go(this.homeView, 1.4); }
  zoom(f) { this.killFly(); const o = this.orbit, v = this.camera.position.clone().sub(o.target); v.setLength(clamp(v.length() * f, o.minDistance, o.maxDistance)); gsap.to(this.camera.position, { ...v.add(o.target), duration: 0.35 }); }
  // 標籤：obj 可為 Object3D 或 [x,y,z]
  label(obj, text, { dy = 0, cls = '', click, side } = {}) {
    const el = h(click ? 'button' : 'span', { class: 'lbl ' + cls, ...(click ? { onclick: click, type: 'button' } : {}) }, text); this.lab.append(el);
    const L = { el, obj, dy, side, on: true, set(t) { if (el.textContent !== String(t)) el.textContent = t; return L; }, cls(c, v) { el.classList.toggle(c, v); return L; }, show(v) { L.on = v; return L; }, at(p) { L.obj = p; return L; }, remove: () => { el.remove(); this.labels = this.labels.filter((x) => x !== L); } };
    this.labels.push(L); return L;
  }
  off(o) { this.items = this.items.filter((q) => q !== o); }
  on(obj, ev) { obj.userData.ev = ev; this.items.push(obj); return obj; }
  off(obj) { this.items = this.items.filter((o) => o !== obj); }
  hit(e) {
    const b = this.canvas.getBoundingClientRect(), n = new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    this.ray.setFromCamera(n, this.camera); if (this.split && !this.split.pick) this.split.before(n.x * 0.5 + 0.5 < this.split.k ? 'A' : 'B');
    const vis = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    for (const x of this.ray.intersectObjects(this.items, true)) { if (!vis(x.object)) continue; let o = x.object; while (o && !o.userData.ev) o = o.parent; if (o) return { o, ev: o.userData.ev, point: x.point, x }; } return null;
  }
  bind() {
    const c = this.canvas; let down = null, drag = null;
    const planeFor = (d, pt) => { const n = d.plane === 'cam' || !d.plane ? this.camera.getWorldDirection(new THREE.Vector3()).negate() : d.plane === 'y' ? new THREE.Vector3(0, 1, 0) : d.plane === 'z' ? new THREE.Vector3(0, 0, 1) : d.plane === 'x' ? new THREE.Vector3(1, 0, 0) : d.plane; return new THREE.Plane().setFromNormalAndCoplanarPoint(n, pt); };
    c.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; const q = this.hit(e); if (q?.ev.drag) { const d = q.ev.drag; drag = { d, o: q.o, pl: planeFor(d, q.point), off: q.point.clone().sub(q.o.getWorldPosition(new THREE.Vector3())), moved: false }; this.orbit.enabled = false; c.setPointerCapture(e.pointerId); d.start?.(q.o); this.onUser?.(); } }, true);
    c.addEventListener('pointermove', (e) => {
      if (drag) { this.hit(e); const p = new THREE.Vector3(); if (this.ray.ray.intersectPlane(drag.pl, p)) { drag.moved = true; drag.d.move?.(p.clone().sub(drag.off), drag.o, p); } return; }
      if (e.pointerType === 'mouse' && !e.buttons) { const q = this.hit(e); c.style.cursor = q ? (q.ev.drag ? 'grab' : 'pointer') : ''; c.title = q?.ev.tip || ''; }
    });
    const up = (e) => { const d = drag; drag = null; this.orbit.enabled = !this.lockOrbit; if (d) d.d.end?.(d.o, d.moved); if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7 && e.type === 'pointerup') { const q = this.hit(e); if (q?.ev.click) { this.onUser?.(); q.ev.click(q); } } down = null; };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }
  tick(fn) { this.ticks.add(fn); return () => this.ticks.delete(fn); }
  frame() {
    this.timer.update(); const raw = this.timer.getDelta(), dt = Math.min(raw, 0.05); this.t += dt; for (const f of [...this.ticks]) f(dt, this.t); this.orbit.update(); this.render(); this.place();
    if (this.quality === 'auto' && document.visibilityState === 'visible') { this.slow = this.slow * 0.97 + raw * 0.03; if (this.slow > 0.045 && this.t > 4 && (this.scaleDown || 1) > 0.55) { this.scaleDown = (this.scaleDown || 1) * 0.8; this.slow = 0.02; this.resize(); } }
  }
  render() {
    const { r, w, hh } = this, g = r; r.setScissorTest(false); r.setViewport(0, 0, w, hh);
    if (this.split) { const s = this.split, x = Math.round(w * s.k); r.setScissorTest(true); s.before('A'); r.setScissor(0, 0, x, hh); r.render(this.scene, s.camA || this.camera); s.before('B'); r.setScissor(x, 0, w - x, hh); r.render(this.scene, s.camB || this.camera); r.setScissorTest(false); s.after?.(); }
    else if (this.composer && !this.low) this.composer.render(); else r.render(this.scene, this.camera);
    if (this.pips.length) { const b = this.canvas.getBoundingClientRect(); r.setScissorTest(true); r.autoClear = true; for (const p of this.pips) { if (!p.el.offsetParent) continue; const q = p.el.getBoundingClientRect(); if (q.width < 4) continue; const x = q.left - b.left, y = b.bottom - q.bottom; p.cam.aspect = q.width / q.height; p.cam.updateProjectionMatrix(); r.setViewport(x, y, q.width, q.height); r.setScissor(x, y, q.width, q.height); p.before?.(); r.render(this.scene, p.cam); p.after?.(); } r.setScissorTest(false); r.setViewport(0, 0, w, hh); }
  }
  place() {
    const v = new THREE.Vector3(), { l, r, t, b } = this.inset;
    for (const L of this.labels) {
      if (Array.isArray(L.obj)) v.set(...L.obj); else if (L.obj.isVector3) v.copy(L.obj); else L.obj.getWorldPosition(v); v.y += L.dy; v.project(this.camera);
      const x = (v.x * 0.5 + 0.5) * this.w, y = (-v.y * 0.5 + 0.5) * this.hh; let ok = L.on && this.showLabels && v.z < 1 && x > l - 20 && x < this.w - r + 20 && y > t - 10 && y < this.hh - b + 10;
      if (ok && L.side && this.split) ok = L.side === 'A' ? x < this.w * this.split.k : x > this.w * this.split.k; if (ok && this.split?.labels) this.split.before(x < this.w * this.split.k ? 'A' : 'B'); if (ok && !Array.isArray(L.obj) && !L.obj.isVector3) for (let o = L.obj; o; o = o.parent) if (!o.visible) { ok = false; break; }
      if (ok !== L.vis) { L.vis = ok; L.el.style.visibility = ok ? 'visible' : 'hidden'; } if (ok) L.el.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
  }
  snapshot(W = 520, H = 330, q = 0.72) {
    this.render(); const { l, r, t, b } = this.inset, k = this.canvas.width / this.w, sw = (this.w - l - r) * k, sh = (this.hh - t - b) * k, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), s = Math.max(W / sw, H / sh), dw = W / s, dh = H / s;
    x.drawImage(this.canvas, l * k + (sw - dw) / 2, t * k + (sh - dh) / 2, dw, dh, 0, 0, W, H); return c.toDataURL('image/jpeg', q);
  }
}
