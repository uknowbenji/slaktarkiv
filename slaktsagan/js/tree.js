// The whole family tree on one canvas: drag to move, pinch or scroll to zoom,
// tap a name to open the person. Positions and connector lines come straight
// from the original sheet, so the shape of the tree is the one the family knows.

const INK = '#2B1B14';
const MOSS = '#5E4737';
const LINE = 'rgba(43, 27, 20, 0.5)';
const THREAD = '#A63D25';
const NAME_FONT = '"EB Garamond", Georgia, serif';

export class TreeView {
  constructor(canvas, { onPick, onMove } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onPick = onPick || (() => {});
    this.onMove = onMove || (() => {});
    this.people = [];
    this.byId = new Map();
    this.edges = [];
    this.text = new Map();
    this.labels = new Map();
    this.k = 0.1; this.tx = 0; this.ty = 0;       // screen = world * k + t
    this.lit = null;                               // { ids:Set, edges:Set } when a thread is shown
    this.me = null;
    this.bounds = { x0: 0, y0: 0, x1: 1, y1: 1 };
    this.pointers = new Map();
    this.raf = 0;
    this.bind();
  }

  setData(people, edges, text) {
    this.people = people;
    this.byId = new Map(people.map(p => [p.id, p]));
    this.edges = edges.map((e, i) => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let j = 0; j < e.l.length; j += 2) {
        x0 = Math.min(x0, e.l[j]); x1 = Math.max(x1, e.l[j]);
        y0 = Math.min(y0, e.l[j + 1]); y1 = Math.max(y1, e.l[j + 1]);
      }
      return { ...e, i, x0, y0, x1, y1 };
    });
    this.setText(text);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of people) {
      const b = this.labels.get(p.id);
      x0 = Math.min(x0, p.x - p.w / 2); x1 = Math.max(x1, p.x + p.w / 2);
      y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y + b.h);
    }
    this.bounds = { x0: x0 - 60, y0: y0 - 60, x1: x1 + 60, y1: y1 + 60 };
  }

  /** Label lines per person, in the current language. */
  setText(text) {
    this.text = text;
    this.labels.clear();
    for (const p of this.people) {
      const t = text.get(p.id) || {};
      const name = (t.tn || t.n || p.id).split('\n');
      const dates = t.td ? t.td.split('\n') : [];
      const h = 8 + name.length * p.fs * 1.18 + (dates.length ? 2 + dates.length * p.dfs * 1.2 : 0);
      this.labels.set(p.id, { name, dates, h });
    }
    this.draw();
  }

  setMe(id) { this.me = id; this.draw(); }

  /** Light up a chain of people (for example the line from you to an ancestor). */
  highlight(path) {
    if (!path || path.length < 2) { this.lit = null; this.draw(); return; }
    const ids = new Set(path);
    const edges = new Set();
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1];
      for (const e of this.edges) {
        if ((e.c === a && e.p.includes(b)) || (e.c === b && e.p.includes(a))) edges.add(e.i);
      }
    }
    this.lit = { ids, edges, path };
    this.draw();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.w = r.width; this.h = r.height; this.dpr = dpr;
    this.canvas.width = Math.round(r.width * dpr);
    this.canvas.height = Math.round(r.height * dpr);
    this.draw();
  }

  fit(box = this.bounds, pad = 16, animate = false) {
    if (!this.w) return;
    const k = Math.min((this.w - pad * 2) / (box.x1 - box.x0), (this.h - pad * 2) / (box.y1 - box.y0));
    const kk = Math.min(k, 2.2);
    const tx = this.w / 2 - ((box.x0 + box.x1) / 2) * kk;
    const ty = this.h / 2 - ((box.y0 + box.y1) / 2) * kk;
    this.moveTo(kk, tx, ty, animate);
  }

  /** Centre on one person at a size where names are easy to read. */
  focus(id, animate = true) {
    const p = this.byId.get(id);
    if (!p || !this.w) return;
    const k = Math.min(1.9, Math.max(1.35, 15 / p.fs));
    const b = this.labels.get(id);
    this.moveTo(k, this.w / 2 - p.x * k, this.h * 0.42 - (p.y + b.h / 2) * k, animate);
  }

  /** Show the whole lit thread. */
  fitLit() {
    if (!this.lit) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const id of this.lit.ids) {
      const p = this.byId.get(id); if (!p) continue;
      x0 = Math.min(x0, p.x - p.w / 2); x1 = Math.max(x1, p.x + p.w / 2);
      y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y + this.labels.get(id).h);
    }
    this.fit({ x0, y0, x1, y1 }, 60, true);
  }

  zoomBy(f, cx = this.w / 2, cy = this.h / 2, animate = true) {
    const k = this.clampK(this.k * f);
    const wx = (cx - this.tx) / this.k, wy = (cy - this.ty) / this.k;
    this.moveTo(k, cx - wx * k, cy - wy * k, animate);
  }

  clampK(k) {
    const min = Math.min((this.w || 300) / (this.bounds.x1 - this.bounds.x0), (this.h || 300) / (this.bounds.y1 - this.bounds.y0)) * 0.8;
    return Math.max(min, Math.min(4, k));
  }

  moveTo(k, tx, ty, animate) {
    cancelAnimationFrame(this.anim);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!animate || still) { this.k = k; this.tx = tx; this.ty = ty; this.draw(); return; }
    const from = { k: this.k, tx: this.tx, ty: this.ty }, t0 = performance.now(), ms = 420;
    const step = now => {
      const u = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - u, 3);
      // zoom in log space so the motion feels even
      this.k = from.k * Math.pow(k / from.k, e);
      this.tx = from.tx + (tx - from.tx) * e;
      this.ty = from.ty + (ty - from.ty) * e;
      this.draw();
      if (u < 1) this.anim = requestAnimationFrame(step);
    };
    this.anim = requestAnimationFrame(step);
  }

  bind() {
    const c = this.canvas;
    const pos = e => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

    c.addEventListener('pointerdown', e => {
      try { c.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      cancelAnimationFrame(this.anim);
      const p = pos(e);
      this.pointers.set(e.pointerId, p);
      if (this.pointers.size === 1) this.tap = { x: p.x, y: p.y, t: performance.now(), moved: false };
      else this.tap = null;
      this.pinch = this.pointers.size === 2 ? this.pinchState() : null;
      c.classList.add('is-dragging');
    });

    c.addEventListener('pointermove', e => {
      if (!this.pointers.has(e.pointerId)) return;
      const prev = this.pointers.get(e.pointerId), p = pos(e);
      this.pointers.set(e.pointerId, p);
      if (this.pointers.size === 1) {
        this.tx += p.x - prev.x; this.ty += p.y - prev.y;
        if (this.tap && Math.hypot(p.x - this.tap.x, p.y - this.tap.y) > 7) this.tap.moved = true;
        this.draw();
      } else if (this.pointers.size === 2 && this.pinch) {
        const now = this.pinchState();
        const k = this.clampK(this.pinch.k * (now.d / this.pinch.d));
        // keep the world point under the fingers' midpoint fixed
        this.tx = now.cx - this.pinch.wx * k; this.ty = now.cy - this.pinch.wy * k; this.k = k;
        this.draw();
      }
      this.onMove();
    });

    const up = e => {
      if (!this.pointers.has(e.pointerId)) return;
      const p = this.pointers.get(e.pointerId);
      this.pointers.delete(e.pointerId);
      this.pinch = null;
      if (!this.pointers.size) c.classList.remove('is-dragging');
      if (e.type === 'pointerup' && this.tap && !this.tap.moved && performance.now() - this.tap.t < 600) {
        const id = this.hit(p.x, p.y);
        if (id) this.onPick(id);
      }
      this.tap = null;
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);

    c.addEventListener('wheel', e => {
      e.preventDefault();
      const p = pos(e);
      this.zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0022)), p.x, p.y, false);
      this.onMove();
    }, { passive: false });

    c.addEventListener('dblclick', e => { const p = pos(e); this.zoomBy(1.8, p.x, p.y, true); });

    if ('ResizeObserver' in window) new ResizeObserver(() => this.resize()).observe(c);
    else window.addEventListener('resize', () => this.resize());
  }

  pinchState() {
    const [a, b] = [...this.pointers.values()];
    const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cx, cy, k: this.k,
             wx: (cx - this.tx) / this.k, wy: (cy - this.ty) / this.k };
  }

  /** Which person is under a screen point, with a generous finger-sized margin. */
  hit(sx, sy) {
    const wx = (sx - this.tx) / this.k, wy = (sy - this.ty) / this.k;
    const slack = 10 / this.k;
    let best = null, bestD = Infinity;
    for (const p of this.people) {
      const b = this.labels.get(p.id);
      const dx = Math.max(0, Math.abs(wx - p.x) - p.w / 2);
      const dy = Math.max(0, p.y - wy, wy - (p.y + b.h));
      if (dx > slack || dy > slack) continue;
      const d = Math.hypot(wx - p.x, wy - (p.y + b.h / 2));
      if (d < bestD) { bestD = d; best = p.id; }
    }
    return best;
  }

  draw() {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => { this.raf = 0; this.paint(); });
  }

  paint() {
    const { ctx, k, tx, ty, w, h, dpr } = this;
    if (!w) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * tx, dpr * ty);

    // what part of the world is on screen
    const vx0 = -tx / k, vy0 = -ty / k, vx1 = (w - tx) / k, vy1 = (h - ty) / k;
    const lit = this.lit;

    // connector lines
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = LINE;
    ctx.globalAlpha = lit ? 0.35 : 1;
    ctx.lineWidth = Math.max(1.05, 0.75 / k);
    ctx.beginPath();
    for (const e of this.edges) {
      if (e.x1 < vx0 || e.x0 > vx1 || e.y1 < vy0 || e.y0 > vy1) continue;
      if (lit && lit.edges.has(e.i)) continue;
      ctx.moveTo(e.l[0], e.l[1]);
      for (let j = 2; j < e.l.length; j += 2) ctx.lineTo(e.l[j], e.l[j + 1]);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    if (lit) {
      ctx.strokeStyle = THREAD;
      ctx.lineWidth = Math.max(2.6, 2.4 / k);
      ctx.beginPath();
      for (const e of this.edges) {
        if (!lit.edges.has(e.i)) continue;
        ctx.moveTo(e.l[0], e.l[1]);
        for (let j = 2; j < e.l.length; j += 2) ctx.lineTo(e.l[j], e.l[j + 1]);
      }
      ctx.stroke();
    }

    // names
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    for (const p of this.people) {
      const b = this.labels.get(p.id);
      const hw = p.w / 2 + 20;
      if (p.x + hw < vx0 || p.x - hw > vx1 || p.y + b.h < vy0 || p.y > vy1) continue;
      const on = lit && lit.ids.has(p.id);
      const size = p.fs * k;                       // name height on screen, in px

      if (size < 4.2 && !on) {
        // too small to read: a short dash keeps the shape of the tree visible
        ctx.fillStyle = lit ? 'rgba(43,27,20,0.22)' : 'rgba(43,27,20,0.55)';
        const dw = Math.min(p.w * 0.7, 46), dh = Math.max(3, 1.6 / k);
        ctx.fillRect(p.x - dw / 2, p.y + 6, dw, dh);
        continue;
      }
      if (size < 4.2 && on) {
        ctx.fillStyle = THREAD;
        const r = Math.max(5, 4 / k);
        ctx.beginPath(); ctx.arc(p.x, p.y + 8, r, 0, Math.PI * 2); ctx.fill();
        continue;
      }

      ctx.globalAlpha = lit && !on ? 0.5 : 1;
      ctx.fillStyle = on ? THREAD : INK;
      ctx.font = `italic ${on ? 700 : 500} ${p.fs}px ${NAME_FONT}`;
      let y = p.y + 4 + p.fs * 0.92;
      for (const line of b.name) { ctx.fillText(line, p.x, y); y += p.fs * 1.18; }
      if (b.dates.length && p.dfs * k >= 4.6) {
        ctx.fillStyle = on ? THREAD : MOSS;
        ctx.font = `italic 400 ${p.dfs}px ${NAME_FONT}`;
        let dy = p.y + 4 + b.name.length * p.fs * 1.18 + 2 + p.dfs * 0.95;
        for (const line of b.dates) { ctx.fillText(line, p.x, dy); dy += p.dfs * 1.2; }
      }
      ctx.globalAlpha = 1;
    }

    // your own starting point: a red knot above the name
    const me = this.me && this.byId.get(this.me);
    if (me) {
      const r = Math.max(3.2, 4.5 / k);
      ctx.fillStyle = THREAD;
      ctx.beginPath(); ctx.arc(me.x, me.y - r * 0.6, r, 0, Math.PI * 2); ctx.fill();
    }
  }
}
