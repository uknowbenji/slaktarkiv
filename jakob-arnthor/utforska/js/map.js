// Kartan: Island rakt uppifrån med norr uppåt, på riktig terräng. En ring per plats, med antalet personer i. Ritas bara om när något rör sig.
import { PanZoom } from './panzoom.js';
const W0 = 1000, H0 = 740, LAND = [96, 108, 906, 672], SEA = 'rgb(232,237,235)', INK = '#1a1916', BLUE = '#0b5c78', clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function place(lat, lon) { // ISN93 (Lambert) till kartbildens mått: 1000 enheter = 650 km
  const r = Math.PI / 180, e = .0818191910428, m = p => Math.cos(p) / Math.sqrt(1 - (e * Math.sin(p)) ** 2), t = p => Math.tan(Math.PI / 4 - p / 2) / ((1 - e * Math.sin(p)) / (1 + e * Math.sin(p))) ** (e / 2);
  const a = 64.25 * r, b = 65.75 * r, n = (Math.log(m(a)) - Math.log(m(b))) / (Math.log(t(a)) - Math.log(t(b))), F = m(a) / (n * t(a) ** n), R = p => 6378137 * F * t(p) ** n, th = n * (lon + 19) * r, E = R(lat * r) * Math.sin(th), N = 500000 + R(65 * r) - R(lat * r) * Math.cos(th);
  return [(E / 1e5 + 3.25) / 6.5 * W0, ((510000 - N) / 1e5 + 2.405) / 6.5 * W0];
}
export class IceMap {
  constructor(cv, places, people, o) {
    Object.assign(this, { cv, ctx: cv.getContext('2d'), o, people, T: null, sel: null, hov: null, inset: { l: 0, r: 0, t: 0, b: 0 }, W: 0 });
    this.pl = places.filter(p => p.lat).map(p => { const [x, y] = place(p.lat, p.lon); return { ...p, x, y, n0: 0, k: 0 }; }); this.by = Object.fromEntries(this.pl.map(p => [p.n, p])); for (const q of people) if (this.by[q.g]) this.by[q.g].n0++;
    this.pz = new PanZoom(cv, { min: .2, max: 8, draw: () => this.draw(), tap: p => this.tap(p), hover: p => { const g = p && this.hit(p, 6); if (g !== this.hov) { this.hov = g; cv.style.cursor = g ? 'pointer' : ''; this.pz.need(); } } });
    cv.addEventListener('pointerdown', () => o.move?.()); cv.addEventListener('wheel', () => o.move?.(), { passive: true });
    cv.addEventListener('keydown', e => { const s = 70, d = { ArrowLeft: [s, 0], ArrowRight: [-s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key]; if (d) { e.preventDefault(); this.pz.touched = true; this.pz.to({ x: this.pz.x + d[0], y: this.pz.y + d[1] }, 200); } else if (e.key === '+' || e.key === '=') this.zoom(1.5); else if (e.key === '-') this.zoom(1 / 1.5); });
    this.count();
  }
  async load() { this.img = await this.pic('img/karta-s.webp'); this.ready = true; }
  pic(u) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }); }
  // ---------- tid ----------
  static alive(p, T) { const b = p.b && p.bq !== 2 ? p.b : p.y, d = p.d ?? (b > 1925 ? 2100 : p.b ? b + 60 : (p.act?.[1] ?? b + 60)); return b != null && b <= T && d >= T; }
  count() { const n = {}; this.total = 0; for (const q of this.people) if (q.g && (this.T == null || IceMap.alive(q, this.T))) { n[q.g] = (n[q.g] || 0) + 1; this.total++; } for (const p of this.pl) p.k = n[p.n] || 0; this.out = n; }
  set(T) { this.T = T; this.count(); this.pz.need(); }
  need() { this.pz.need(); }
  // ---------- läge ----------
  home() { const i = this.inset, w = this.W - i.l - i.r, h = this.H - i.t - i.b, [a, b, c, d] = LAND, k = Math.min(w / (c - a), h / (d - b)) * (w < 600 ? .985 : .95); return { k, x: i.l + w / 2 - (a + c) / 2 * k, y: i.t + h / 2 - (b + d) / 2 * k }; }
  get far() { return this.W && this.pz.k > this.home().k * 1.12; }
  whole(ms = 700) { this.pz.touched = false; this.pz.to(this.home(), ms); }
  resize() { const r = this.cv.getBoundingClientRect(); if (!r.width) return; this.W = r.width; this.H = r.height; this.dpr = Math.min(2.5, devicePixelRatio || 1); this.cv.width = Math.round(r.width * this.dpr); this.cv.height = Math.round(r.height * this.dpr); this.gz = null; const h = this.home(); this.pz.min = h.k * .92; if (!this.pz.touched) { this.pz.stop(); Object.assign(this.pz, h); } this.draw(); }
  mid() { const i = this.inset; return [i.l + (this.W - i.l - i.r) / 2, i.t + (this.H - i.t - i.b) / 2]; }
  zoom(f) { this.pz.touched = true; this.pz.to({ k: this.pz.k * f, at: this.mid() }, 380); }
  focus(n, near = 2.6) { const p = this.by[n]; if (!p) return; this.sel = n; const [cx, cy] = this.mid(), k = Math.max(this.pz.k, near); this.pz.touched = true; this.pz.to({ k, x: cx - p.x * k, y: cy - p.y * k }, 800); }
  into(g) { const i = this.inset, xs = g.all.map(p => p.x), ys = g.all.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = this.W - i.l - i.r, h = this.H - i.t - i.b, k = clamp(Math.min(w / (x1 - x0 + 16), h / (y1 - y0 + 16)) * .52, this.pz.k * 1.8, this.pz.max), [cx, cy] = this.mid(); this.pz.touched = true; this.pz.to({ k, x: cx - (x0 + x1) / 2 * k, y: cy - (y0 + y1) / 2 * k }, 650); }
  // ---------- ringar ----------
  rad(n) { return !n ? 0 : this.W < 700 ? Math.min(17, 4.6 + Math.sqrt(n) * 1.05) : Math.min(23, 5.2 + Math.sqrt(n) * 1.75); }
  groups() { // platser som skulle ligga på varandra slås ihop; det beror bara på zoomen, så ringarna ligger still när tiden går
    const k = this.pz.k, z = Math.round(Math.log(k) * 10); if (this.gz !== z) { this.gz = z; const K = Math.exp(z / 10), G = [], air = this.W < 700 ? 1.45 : 1; // på mobilen glesare, så att namnen får plats
      for (const p of this.pl.filter(p => p.n0).sort((a, b) => b.n0 - a.n0)) { const g = G.find(g => Math.hypot(g.x - p.x, g.y - p.y) * K < (this.rad(g.n0) + this.rad(p.n0)) * .86 * air); if (g) { g.all.push(p); g.n0 += p.n0; } else G.push({ x: p.x, y: p.y, n0: p.n0, all: [p], v: 0 }); }
      for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) if (Math.hypot(G[i].x - G[j].x, G[i].y - G[j].y) * K < (this.rad(G[i].n0) + this.rad(G[j].n0)) * .8 * air) { G[i].all.push(...G[j].all); G[i].n0 += G[j].n0; G.splice(j--, 1); } this.G = G; this.fresh = true; }
    for (const g of this.G) { g.k = 0; let m = null; for (const p of g.all) { g.k += p.k; if (!m || p.k > m.k) m = p; } g.n = g.all.some(p => p.n === this.sel) ? this.sel : m.n; if (this.fresh) g.v = this.seen ? g.k : 0; } this.fresh = false; this.seen = true; return this.G;
  }
  hit([sx, sy], pad = 14) { let b = null, bd = pad; const { x, y, k } = this.pz; for (const g of this.G || []) { if (!g.k) continue; const L = g.box, d = L && sx > L[0] - 4 && sx < L[2] + 4 && sy > L[1] - 6 && sy < L[3] + 6 ? 0 : Math.hypot(g.x * k + x - sx, g.y * k + y - sy) - this.rad(g.k); if (d < bd) { bd = d; b = g; } } return b; }
  tap(p) { const g = this.hit(p); if (g && g.all.filter(q => q.k).length > 1 && this.pz.k < this.pz.max * .8) return this.into(g); this.o.pick(g ? g.n : null); }
  // ---------- bild ----------
  draw() {
    if (!this.W || !this.ready) return; const { ctx: c, dpr: D, W, H, pz } = this, i = this.inset, k = pz.k; // landet får aldrig dras ut ur bild
    const [cx, cy] = this.mid(); pz.x = clamp(pz.x, cx - LAND[2] * k, cx - LAND[0] * k); pz.y = clamp(pz.y, cy - LAND[3] * k, cy - LAND[1] * k); const { x, y } = pz;
    if (!this.big && k * D * W0 > 2300) { this.big = 1; this.pic('img/karta.webp').then(im => { this.img = im; pz.need(); }, () => {}); }
    c.setTransform(D, 0, 0, D, 0, 0); c.fillStyle = SEA; c.fillRect(0, 0, W, H); c.imageSmoothingQuality = 'high'; c.drawImage(this.img, x, y, W0 * k, H0 * k); if (k > 2) { c.fillStyle = `rgba(247,246,240,${clamp((k - 2) / 8, 0, .5)})`; c.fillRect(0, 0, W, H); } // nära blir terrängen ljusare, så att namnen tar över
    const now = performance.now(), ease = 1 - Math.exp(-Math.min(500, now - (this.t0 || now - 16)) / 110); this.t0 = now; const G = this.groups(), P = []; let moving = false; for (const g of G) { g.box = null; if (Math.abs(g.v - g.k) > .05) { g.v += (g.k - g.v) * ease; moving = true; } else g.v = g.k; if (g.v < .3) continue; g.X = g.x * k + x; g.Y = g.y * k + y; g.R = this.rad(g.v); if (g.X > -60 && g.Y > -60 && g.X < W + 60 && g.Y < H + 60) P.push(g); }
    const on = g => g === this.hov || (this.sel && g.all.some(p => p.n === this.sel)); P.sort((a, b) => b.v - a.v); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const g of P) { c.beginPath(); c.arc(g.X, g.Y, g.R, 0, 7); c.fillStyle = on(g) ? BLUE : INK; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#fff'; c.stroke(); const n = Math.round(g.v); if (g.R > 8.2 && n > 1) { c.font = `600 ${Math.min(17, g.R * (n > 99 ? .84 : 1)).toFixed(1)}px Sans,system-ui,sans-serif`; c.fillStyle = '#fff'; c.fillText(n, g.X, g.Y + .8); } }
    // namn: de största först, aldrig ovanpå en ring eller ett annat namn
    const small = W < 700, box = P.map(g => [g.X - g.R - 1, g.Y - g.R - 1, g.X + g.R + 1, g.Y + g.R + 1, g.R < 9.5]), free = (b, few) => box.every(q => (few && q[4]) || b[0] >= q[2] || b[2] <= q[0] || b[1] >= q[3] || b[3] <= q[1]), zoomed = k / this.home().k; let left = Math.round((small ? 11 : 24) * zoomed ** 1.6); c.lineJoin = 'round';
    for (const g of [...P].sort((a, b) => (on(b) || 0) - (on(a) || 0) || b.v - a.v)) {
      if (left <= 0) break; const sel = on(g), f = small ? (g.v > 20 || sel ? 16 : 15) : g.v > 20 || sel ? 18 : 16.5; c.font = `${g.v > 20 || sel ? 600 : 500} ${f}px Sans,system-ui,sans-serif`; const t = this.o.name(g.n), w = c.measureText(t).width;
      const r = g.R + 6 + w / 2, u = g.R + f * .72, q = g.R * .75 + 4 + w / 2, s = g.R * .7 + f * .5, spots = [[g.X + r, g.Y], [g.X - r, g.Y], [g.X, g.Y + u], [g.X, g.Y - u], [g.X + q, g.Y - s], [g.X + q, g.Y + s], [g.X - q, g.Y - s], [g.X - q, g.Y + s], [g.X + w * .3, g.Y - u], [g.X - w * .3, g.Y - u], [g.X + w * .3, g.Y + u], [g.X - w * .3, g.Y + u]]; if (g.k >= 26) spots.push(...spots.map(s => [...s, 1])); for (const [bx, by, few] of spots) { const b = [bx - w / 2 - 2, by - f * .58, bx + w / 2 + 2, by + f * .58]; if (!sel && (b[0] < 6 || b[2] > W - i.r - 6 || b[1] < i.t - 24 || !free(b, few))) continue; box.push(b); g.box = b; left--; c.lineWidth = 4.5; c.strokeStyle = 'rgba(244,243,238,.94)'; c.strokeText(t, bx, by + .5); c.fillStyle = sel ? BLUE : INK; c.fillText(t, bx, by + .5); break; }
    }
    this.o.drawn?.(); if (moving) pz.need(); else this.t0 = 0;
  }
}
