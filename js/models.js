// 模擬規則（純函式，供畫面與測試共用）
// 1 三本日記：t 為 8:00 之後的分鐘數
export const WHO = { worker: { n: '碼頭工人', at: 10, src: '親見', say: '告示板貼出停航公告' }, keeper: { n: '雜貨店主', at: 20, src: '轉述', say: '送貨員帶來停航的消息' }, pupil: { n: '學生', at: 25, src: '親見', say: '從教室看到船身移動' } };
export const knows = (who, t) => t >= WHO[who].at;
export const canSee = (who, what) => ({ worker: ['notice', 'ship'], keeper: ['street'], pupil: ['ship'] })[who].includes(what);
export const explain = (t, log) => (t < 25 ? 'none' : log ? 'berth' : 'open');
export const SORT = { e1: 'event', e2: 'heard', e3: 'guess' };
// 2 攝影角度：同一段六秒動作
export const acts = (t) => ({ drop: t >= 2, fall: t >= 3, reach: t >= 4 });
export const lockTime = (t, open) => (open ? t : 4);
// 3 城市四期：物件以編號保留身分
export const YEARS = [1960, 1980, 2000, 2020];
export const era = (y) => YEARS.filter((v) => v <= y).at(-1) ?? 1960;
export function thing(id, y) { const e = era(y); switch (id) { case 'S': return { on: true, use: '石橋' }; case 'W': return { on: true, use: e >= 1980 ? '市集' : '倉庫', was: e >= 1980 ? '倉庫' : null }; case 'H': return { on: e < 2000, use: '住宅', gone: e >= 2000 }; case 'P': return { on: e >= 2020, use: '公園' }; case 'R': return { on: true, use: e >= 1980 ? '拓寬道路' : '支路' }; } return { on: true }; }
// 4 與過去的自己合作：每 0.1 秒記錄一筆
export const record = (a, b) => Array.from({ length: 121 }, (_, i) => { const t = i / 10; return { t, on: t >= a && t < b }; });
export const doorOpen = (tr, t) => !!tr[Math.min(120, Math.max(0, Math.floor(t * 10 + 1e-6)))]?.on;
export function run(tr, go) { const door = go + 3, ok = door <= 12 && doorOpen(tr, door); return { go, door, ok, end: ok ? door + 2 : null }; }
export const latest = (tr) => { let r = null; for (let g = 0; g <= 90; g++) if (run(tr, g / 10).ok) r = g / 10; return r; };
export const latestInt = (tr) => [...Array(10).keys()].filter((g) => run(tr, g).ok).at(-1) ?? null;
// 5 放學路線：岔路口在第 1 分鐘；階梯線共 3 分、坡道線共 5 分；找不到指標先試走岔道，折返加 2 分
export const TURN = 1; // 推車從階梯口折回岔路的時間（分）
export function route(who, path, sign, turned = false) {
  const lost = who === 'new' && !sign, stuck = who === 'cart' && path === 'stairs', blocked = stuck && !turned;
  const base = path === 'stairs' && !stuck ? 3 : 5, back = (lost ? 2 : 0) + (stuck ? TURN : 0);
  return { lost, stuck, blocked, back, base: path === 'stairs' ? 3 : 5, total: blocked ? null : base + back, bus: !blocked && base + back <= 4 };
}
