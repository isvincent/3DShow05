import { THREE, canvasTex, rng } from '../core/kit.js';
export const RED = '#e0322c', C1 = '#3f86b5', C2 = '#d9973a', C3 = '#5a9a68', C4 = '#8a6bb0', INK = '#22262b';
export const day = (c, o = {}) => c.stage.light({ bg: ['#7fa9c9', '#c4d9e3', '#eee7da'], sky: '#eaf3ff', ground: '#8d8a7c', hemi: 1, sun: '#fff0d6', power: 2.7, pos: [-11, 17, 11], area: 19, env: 0.5, fog: ['#dfe3df', 60, 170], ...o });
export const cam = (fov, p, t) => { const q = new THREE.PerspectiveCamera(fov, 1.6, 0.05, 300); q.position.set(...p); q.lookAt(new THREE.Vector3(...t)); return q; };
export function ground(c, w, d, { top = '#8fa870', tex = 'grass', y = 0, side = '#6b5a48' } = {}) { const k = c.kit; k.box(w, 1, d, k.mat(side, { rough: 0.95 }), [0, y - 0.56, 0], null, 0.1); k.box(w, 0.12, d, k.mat(top, { tex, rep: [w / 4, d / 4], rough: 0.95 }), [0, y - 0.06, 0]); }
export function road(c, x0, z0, x1, z1, w = 2, y = 0.015, par, col = '#6b6f73') { const k = c.kit, L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), g = k.group([(x0 + x1) / 2, y, (z0 + z1) / 2], par); g.rotation.y = -a; k.box(L, 0.03, w, k.mat(col, { tex: 'asphalt', rep: [L / 2, w / 2], rough: 0.95 }), [0, 0, 0], g); return g; }
export function water(c, w, d, p, col = '#3f7f97') { const k = c.kit, m = k.uniq(col, { tex: 'water', rep: [w / 5, d / 5], rough: 0.18, metal: 0.15 }), o = k.plane(w, d, m, p); o.flow = (t) => { m.map.offset.set(t * 0.012, Math.sin(t * 0.2) * 0.02); }; return o; }
// 視野扇形：表示角色看得見的範圍
export function fov(c, p, yaw, half, len, col) { const g = new THREE.CircleGeometry(len, 40, -half, half * 2); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.28, side: 2, depthWrite: false })); m.position.set(...p); m.rotation.y = yaw; c.root.add(m); return m; }
export const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
export const step = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
export { THREE, canvasTex, rng };
