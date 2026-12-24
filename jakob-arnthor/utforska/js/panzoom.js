// Dra, nyp, scrolla och tryck: samma känsla i Rötter och på Kartan.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export class PanZoom {
  constructor(el, { min = .1, max = 20, draw, tap, hover }) {
    Object.assign(this, { el, min, max, draw, tap, hover, x: 0, y: 0, k: 1, pts: new Map(), touched: false });
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', e => this.down(e)); el.addEventListener('pointermove', e => this.move(e));
    for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, e => this.up(e));
    el.addEventListener('pointerleave', () => this.hover?.(null));
    el.addEventListener('wheel', e => {
      e.preventDefault(); this.stop(); this.touched = true; const [x, y] = this.at(e);
      if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { this.x -= e.deltaX; this.need(); return; }
      this.zoomAt(x, y, Math.exp(-Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * (e.ctrlKey ? .012 : .0035)));
    }, { passive: false });
  }
  at(e) { const r = this.el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  need() { if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.draw(); }); }
  stop() { cancelAnimationFrame(this.an); this.an = 0; }
  zoomAt(x, y, f) { const k = Math.max(this.min, Math.min(this.max, this.k * f)), g = k / this.k; this.x = x - (x - this.x) * g; this.y = y - (y - this.y) * g; this.k = k; this.need(); }
  down(e) {
    if (e.button) return; this.stop(); try { this.el.setPointerCapture(e.pointerId); } catch {}
    const p = this.at(e); this.pts.set(e.pointerId, p); if (this.pts.size === 1) { this.start = { p, t: e.timeStamp, moved: false }; this.v = [0, 0]; this.lt = e.timeStamp; } else if (this.start) this.start.moved = true;
  }
  move(e) {
    const p = this.at(e), q = this.pts.get(e.pointerId);
    if (!q) { this.hover?.(e.pointerType === 'mouse' ? p : null); return; }
    if (this.pts.size === 1) {
      if (!this.start.moved && Math.hypot(p[0] - this.start.p[0], p[1] - this.start.p[1]) < 7) return;
      this.start.moved = true; this.touched = true; this.hover?.(null); const dx = p[0] - q[0], dy = p[1] - q[1], dt = Math.max(1, e.timeStamp - this.lt); this.lt = e.timeStamp;
      this.v = [this.v[0] * .6 + dx / dt * .4, this.v[1] * .6 + dy / dt * .4]; this.x += dx; this.y += dy; this.pts.set(e.pointerId, p); this.need();
    } else {
      const o = [...this.pts].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(q[0] - o[0], q[1] - o[1]), d1 = Math.hypot(p[0] - o[0], p[1] - o[1]);
      this.touched = true; this.x += (p[0] - q[0]) / 2; this.y += (p[1] - q[1]) / 2; this.pts.set(e.pointerId, p); this.zoomAt((p[0] + o[0]) / 2, (p[1] + o[1]) / 2, d1 / (d0 || 1));
    }
  }
  up(e) {
    if (!this.pts.delete(e.pointerId) || this.pts.size || !this.start) return;
    const s = this.start; this.start = null;
    if (!s.moved && e.type === 'pointerup') {
      if (this.last && e.timeStamp - this.last.t < 300 && Math.hypot(s.p[0] - this.last.p[0], s.p[1] - this.last.p[1]) < 24) { this.last = null; this.to({ k: Math.min(this.max, this.k * 2.2), at: s.p }); return; }
      this.last = { t: e.timeStamp, p: s.p }; this.tap?.(s.p); return;
    }
    if (calm.matches || e.timeStamp - this.lt > 60 || Math.hypot(...this.v) < .12) return;
    let t = performance.now(); const go = n => { const dt = Math.min(40, n - t); t = n; this.x += this.v[0] * dt; this.y += this.v[1] * dt; const f = Math.exp(-dt / 260); this.v = [this.v[0] * f, this.v[1] * f]; this.draw(); this.an = Math.hypot(...this.v) > .02 ? requestAnimationFrame(go) : 0; }; this.an = requestAnimationFrame(go);
  }
  to({ x, y, k = this.k, at }, ms = 520, done) {
    k = Math.max(this.min, Math.min(this.max, k));
    if (at) { const g = k / this.k; x = at[0] - (at[0] - this.x) * g; y = at[1] - (at[1] - this.y) * g; }
    this.stop(); const a = { x: this.x, y: this.y, k: this.k }, t0 = performance.now(); if (calm.matches) ms = 0;
    const go = n => { const u = ms ? Math.min(1, Math.max(0, (n - t0) / ms)) : 1, e = 1 - Math.pow(1 - u, 4), kk = a.k * Math.pow(k / a.k, e), w = Math.abs(k - a.k) < 1e-6 ? e : (kk - a.k) / (k - a.k); this.k = kk; this.x = a.x + (x - a.x) * w; this.y = a.y + (y - a.y) * w; this.draw(); if (u < 1) this.an = requestAnimationFrame(go); else { this.an = 0; done?.(); } };
    if (ms) this.an = requestAnimationFrame(go); else go(t0);
  }
}
