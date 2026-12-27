export class Store {
  constructor(ns) { this.ns = ns; }
  get(k, d) { try { const v = localStorage.getItem(this.ns + ':' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }
  set(k, v) { try { localStorage.setItem(this.ns + ':' + k, JSON.stringify(v)); return true; } catch { return false; } }
}
