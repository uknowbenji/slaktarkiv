// Rötter: de två paren i mitten, en ring per generation. Uppåt = förfäder, nedåt = ättlingar.
import { DB, clean, given, up, TRUNK, trunkName } from './kin.js';
import { PanZoom } from './panzoom.js';
import { birth } from './i18n.js';
const R0 = 50, rad = d => Math.PI * d / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const T = d => d <= 4 ? 62 : Math.max(20, 62 * Math.pow(.92, d - 4));
const RAD = [0, R0]; for (let d = 1; d < 60; d++) RAD[d + 1] = RAD[d] + T(d); // ring d ligger mellan RAD[d] och RAD[d+1]
const up2 = (id, t) => up(id).dist.has(t);
const FONT = 'Source,"Iowan Old Style",Georgia,serif', INK = '#1a1916';

export function branches(root) { // fyra grenar att färglägga: dela den grundaste först
  const kids = n => n.kids; let b = [...root.kids];
  const big = () => b.filter(n => n.size >= 8);
  for (let i = 0; i < 12 && big().length < 4; i++) {
    const c = b.filter(n => n.kids.length && n.size >= 16).sort((p, q) => p.d - q.d || q.size - p.size)[0]; if (!c) break;
    b.splice(b.indexOf(c), 1, ...kids(c));
  }
  return b;
}
export class Rings {
  constructor(cv, o) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.o = o; this.D = 4; this.sel = null; this.w = new Map(); this.inset = { t: 0, r: 0, b: 0, l: 0 };
    this.pz = new PanZoom(cv, { min: .08, max: 30, draw: () => this.draw(), tap: p => { const n = this.hit(p); o.pick(n ? n.id : null); }, hover: p => { const n = p && this.hit(p); cv.style.cursor = n ? 'pointer' : 'grab'; const id = n && n.d ? n.id : null; if (id !== this.hov) { this.hov = id; this.glow(n && n.d ? n : null); } o.hover?.(id, p); } });
  }
  glow(n) { // vägen från en ruta in till mitten, tonas in och ut
    const L = n && new Set(); if (n) for (let m = n; m; m = m.up) { L.add(m); if (m.also) L.add(m.also); } if (L) this.hl = L; const from = this.hv || 0, to = L ? 1 : 0, t0 = performance.now(); cancelAnimationFrame(this.ha);
    const go = x => { const u = Math.min(1, (x - t0) / 220); this.hv = from + (to - from) * u; this.pz.need(); if (u < 1) this.ha = requestAnimationFrame(go); else if (!to) this.hl = null; }; this.ha = requestAnimationFrame(go);
  }
  setRoot(id) {
    this.hl = null; this.hv = 0; this.hov = null;
    this.root = id || null; const trunk = !id; const make = (rel, sort) => {
      const root = { id: id || null, d: 0, kids: [], up: null }, all = [root]; const q = [root];
      if (trunk && sort) { for (const c of TRUNK) { const m = { id: c, d: 1, kids: [], up: root }; root.kids.push(m); all.push(m); q.push(m); } q.shift(); }
      else if (trunk) return this.family(root);
      for (let i = 0; i < q.length && all.length < 9000; i++) { const n = q[i]; let k = DB.by[n.id][rel]; if (sort) k = [...k].sort((a, b) => (DB.by[a].x === 'f') - (DB.by[b].x === 'f')); for (const c of k) { const m = { id: c, d: n.d + 1, kids: [], up: n }; n.kids.push(m); all.push(m); q.push(m); } }
      for (let i = all.length - 1; i >= 0; i--) { const n = all[i]; n.size = 1 + n.kids.reduce((s, k) => s + k.size, 0); } return all;
    };
    this.anc = make('p', true); this.des = make('c', false); this.max = this.anc[this.anc.length - 1].d; this.maxDes = this.des[this.des.length - 1].d;
    this.br = trunk ? [...this.anc[0].kids] : branches(this.anc[0]); for (const n of this.anc) n.b = -1;
    this.br.forEach((b, i) => { const st = [b]; while (st.length) { const n = st.pop(); n.b = i % 5; st.push(...n.kids); } });
    if (!trunk) { // samma grenfärger som i resten av appen, även med någon annan i mitten
      const h = i => DB.by[i].h; if (this.anc.some(n => h(n.id) !== 'n')) for (const n of this.anc) { const i = TRUNK.indexOf(n.id), up = n.up; if (up?.keep) { n.b = up.b; n.keep = true; } else if (i >= 0) { n.b = i; n.keep = true; } else { n.b = h(n.id) === 'n' ? -1 : h(n.id); n.keep = n.b >= 0 && !TRUNK.some(t => up2(n.id, t)); } }
      for (const n of this.des) n.b = h(n.id) === 'n' ? 5 : h(n.id);
    }
    this.lay = {}; this.spread = trunk ? 114 : this.maxDes ? 130 : 152;
    this.rows = []; for (const n of this.anc) (this.rows[n.d] ??= []).push(n);
    this.year = this.rows.map(r => { const y = r.filter(n => n.id).map(n => DB.by[n.id].y).filter(y => y != null).sort((a, b) => a - b); return y[y.length >> 1]; });
    this.order = this.anc.slice(1).sort((a, b) => a.b - b.b); this.where = new Map(); for (const n of [...this.anc, ...this.des.slice(1)]) { if (!n.id) continue; const a = this.where.get(n.id); a ? a.push(n) : this.where.set(n.id, [n]); }
    this.layDes(); this.place();
  }
  family(root) { // ättlingarna till båda paren; Birgir och Ásta delar plats så att deras barn hamnar under båda
    const all = [root], y = i => DB.by[i].y ?? 1980, kids = i => [...DB.by[i].c].sort((a, b) => y(a) - y(b)), mk = (id, up, b) => { const n = { id, d: up.d + 1, kids: [], up, b }; up.kids.push(n); all.push(n); return n; }, grow = (n, b) => { for (const c of kids(n.id)) grow(mk(c, n, b), b); };
    for (const c of kids(TRUNK[0])) if (c !== 'birgir') grow(mk(c, root, 0), 0);
    const u = { id: null, d: 1, kids: [], up: root, duo: true, b: 4 }; root.kids.push(u); all.push(u); u.pair = ['birgir', 'asta'].map((id, i) => ({ id, d: 1, kids: [], up: root, b: i ? 2 : 0, half: i }));
    for (const c of kids('asta')) { const both = DB.by[c].p.includes('birgir'), n = mk(c, u, both ? 4 : 2); n.up = u.pair[1]; if (both) n.also = u.pair[0]; grow(n, both ? 4 : 2); } u.kids.sort((a, b) => b.b - a.b);
    for (const c of kids(TRUNK[2])) if (c !== 'asta') grow(mk(c, root, 2), 2);
    for (let i = all.length - 1; i >= 0; i--) { const n = all[i]; n.size = 1 + n.kids.reduce((s, k) => s + k.size, 0); } this.duo = u; const max = Math.max(...all.map(n => n.d)); all.sort((a, b) => a.d - b.d); return all;
  }
  layout(D) { // vinklar för alla celler när trädet visas till och med led D
    if (this.lay[D]) return this.lay[D]; const N = this.anc, w = new Float32Array(N.length); N.forEach((n, i) => n.i = i);
    for (let i = N.length - 1; i >= 0; i--) { const n = N[i]; w[i] = n.d >= D || !n.kids.length ? 1 : n.kids.reduce((s, k) => s + w[k.i], 0); }
    const a = new Float32Array(N.length * 2); a[0] = rad(-90 - this.spread); a[1] = rad(-90 + this.spread);
    for (const n of N) { let s = a[n.i * 2]; const span = a[n.i * 2 + 1] - s; if (n.kids.length === 1) { a[n.kids[0].i * 2] = s; a[n.kids[0].i * 2 + 1] = s + span; } else if (n.kids.length > 2) { const m = n.kids.map(k => Math.pow(w[k.i], .5)), t = m.reduce((x, y) => x + y), sh = m.map(x => Math.max(.17, x / t)), u = sh.reduce((x, y) => x + y), gap = rad(3); let x = s; n.kids.forEach((k, j) => { const f = (span - gap) * sh[j] / u; if (j === 2) x += gap; a[k.i * 2] = x; a[k.i * 2 + 1] = x += f; }); } else if (n.kids.length) { const [p, q] = n.kids, e = .72, u = Math.pow(w[p.i], e), v = Math.pow(w[q.i], e), m = [.2, .16, .14, .12][n.d] ?? .06, f = clamp(u / (u + v), m, 1 - m); a[p.i * 2] = s; a[p.i * 2 + 1] = a[q.i * 2] = s + span * f; a[q.i * 2 + 1] = s + span; } }
    return this.lay[D] = a;
  }
  layDes() { const N = this.des; if (N.length < 2) return; const F = this.root ? 42 : 61; for (let i = N.length - 1; i >= 0; i--) N[i].wt = Math.pow(Math.max(1, N[i].kids.reduce((t, k) => t + k.wt, 0) * (N[i].d > 1 ? .62 : 1)), N[i].d === 1 ? .75 : 1) * (N[i].duo ? 1.4 : 1); N[0].a0 = rad(90 + F); N[0].a1 = rad(90 - F); for (const n of N) { let s = n.a0; const span = n.a1 - n.a0, tot = n.kids.reduce((t, k) => t + k.wt, 0); for (const k of n.kids) { const f = k.wt / tot; k.a1 = s; s += span * f; k.a0 = s; } for (const k of n.kids) { k.r0 = RAD[k.d]; k.r1 = RAD[k.d + 1]; } } for (const n of N.slice(1)) if (n.a0 > n.a1) [n.a0, n.a1] = [n.a1, n.a0]; if (!this.root) { const u = this.duo, m = (u.a0 + u.a1) / 2; u.pair.forEach((p, i) => Object.assign(p, { r0: u.r0, r1: u.r1, a0: i ? u.a0 : m, a1: i ? m : u.a1 })); this.des = [...this.des.filter(n => n !== u), ...u.pair]; for (const p of u.pair) this.where.set(p.id, [p]); } for (const n of this.des) if (n.d) n.v = 1; }
  place() {
    const D = this.D, lo = Math.floor(D), f = D - lo, A = this.layout(lo), B = f ? this.layout(lo + 1) : A;
    for (const n of this.anc) { const i = n.i * 2; n.a0 = A[i] + (B[i] - A[i]) * f; n.a1 = A[i + 1] + (B[i + 1] - A[i + 1]) * f; n.v = clamp(D - n.d + 1, 0, 1); n.r0 = RAD[n.d]; n.r1 = n.r0 + T(n.d) * n.v; }
  }
  extent() { const d = Math.floor(this.D), f = this.D - d; return Math.max(RAD[d + 1] + (f ? T(d + 1) * f : 0), this.maxDes ? RAD[Math.min(this.maxDes, 4) + 1] : 0); }
  fitCam() { const r = this.cv.getBoundingClientRect(); if (!r.width) return { k: this.pz.k, x: this.pz.x, y: this.pz.y }; const i = this.inset, W = r.width - i.l - i.r, H = r.height - i.t - i.b; let X = 60, U = 60, L = 60; const E = []; // cellernas verkliga ytterkanter, och övre kantens punkter
    const see = n => { if (!n.d || n.v <= 0) return; for (const a of [n.a0, n.a1]) { const x = Math.abs(Math.cos(a) * n.r1), y = Math.sin(a) * n.r1; if (x > X) X = x; if (-y > U) U = -y; if (y > L) L = y; } if (n.d === 1 && n.i != null) { X = Math.max(X, n.r1); U = Math.max(U, n.r1); } if (this.no) for (let j = 0, q = Math.max(1, Math.ceil((n.a1 - n.a0) / .07)); j <= q; j++) { const a = n.a0 + (n.a1 - n.a0) * j / q, y = Math.sin(a) * n.r1; if (y < 0) E.push(Math.cos(a) * n.r1, y); } };
    this.anc.forEach(see); this.des.forEach(see); { const s = Math.sin(rad(-90 + this.spread)), d = Math.floor(this.D); if (s > 0) L = Math.max(L, s * (RAD[d] + RAD[d + 1]) / 2 + 14); } X += 8; U += 8; L += 12; const k = Math.max(.02, Math.min(W / (2 * X), H / (U + L)));
    const at = k => { const y = i.t + (H - (U + L) * k) / 2 + U * k; let lo = i.l + X * k, hi = r.width - i.r - X * k; for (const b of this.no || []) for (let j = 0; j < E.length; j += 2) { const v = b.x - E[j] * k, e = Math.max(0, E[j + 1] * k + y - b.y) * 7; b.left ? lo = Math.max(lo, v - e) : hi = Math.min(hi, v + e); } return { k, y, lo, hi, ok: lo <= hi + 1 }; }; // gå runt rubriken och knapparna: flytta i sidled först, krymp bara om det inte räcker
    let s = at(k); if (!s.ok) for (let a = k * .7, b = k, n = 0; n < 12; n++) { const q = at((a + b) / 2); if (q.ok) { a = q.k; s = q; } else b = q.k; } return { k: s.k, x: s.ok ? clamp(i.l + W / 2, s.lo, Math.max(s.lo, s.hi)) : i.l + W / 2, y: s.y }; }
  fit(ms = 500) { this.pz.touched = false; this.pz.to(this.fitCam(), ms); }
  setDepth(D, ms = 0) {
    D = clamp(D, 1, Math.max(1, this.max)); cancelAnimationFrame(this.gr); this.goal = D;
    if (!ms || matchMedia('(prefers-reduced-motion: reduce)').matches) { this.D = D; this.place(); Object.assign(this.pz, this.fitCam()); this.pz.stop(); this.pz.need(); this.o.depth?.(D); return; }
    const a = this.D, t0 = performance.now(); this.pz.stop();
    const go = n => { const u = clamp((n - t0) / ms, 0, 1), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; this.D = u === 1 ? D : a + (D - a) * e; this.place(); Object.assign(this.pz, this.fitCam()); this.draw(); this.o.depth?.(this.D); if (u < 1) this.gr = requestAnimationFrame(go); }; this.gr = requestAnimationFrame(go);
  }
  select(id, move) {
    this.sel = id && id !== this.root && this.where.has(id) ? id : null; this.lit = null;
    if (this.sel) { this.lit = new Set(); for (let n of this.where.get(id)) for (; n; n = n.up) { this.lit.add(n); if (n.also) this.lit.add(n.also); } }
    if (!this.sel || !move) { this.pz.need(); if (!this.pz.touched) { const c = this.fitCam(); if (Math.abs(c.x - this.pz.x) + Math.abs(c.y - this.pz.y) > 2) this.fit(420); } else if (this.sel) this.reveal(id); return; }
    const inst = this.where.get(id), best = inst.reduce((a, b) => b.d < a.d || (b.d === a.d && b.a1 - b.a0 > a.a1 - a.a0) ? b : a);
    cancelAnimationFrame(this.gr); { const D = Math.max(this.goal ?? this.D, best.i != null ? best.d : 0); if (D !== this.D) { this.D = this.goal = D; this.place(); this.o.depth?.(D); } }
    if (inst.length > 1) { const need = Math.max(...inst.map(n => n.i != null ? n.d : 0)); if (need > (this.goal ?? this.D)) this.setDepth(need, 900); else if (this.D === this.goal || this.goal == null) this.fit(700); return; } // flera vägar: visa hela trädet så att alla syns samtidigt
    const r = this.cv.getBoundingClientRect(), i = this.inset, rm = (best.r0 + best.r1) / 2, m = (best.a0 + best.a1) / 2, W = r.width - i.l - i.r, H = r.height - i.t - i.b;
    const k = clamp(Math.min(W, H) * .8 / rm, this.fitCam().k, 3.2), u = Math.min(.5, .5), px = Math.cos(m) * rm, py = Math.sin(m) * rm;
    this.pz.touched = true; this.pz.to({ k, x: i.l + W / 2 - px * k * (1 - u * .6), y: i.t + H / 2 - py * k * (1 - u * .6) }, 700);
  }
  reveal(id) { // flytta trädet lite om den valda rutan hamnar bakom kortet
    const r = this.cv.getBoundingClientRect(), i = this.inset, { x, y, k } = this.pz, at = n => { const m = (n.a0 + n.a1) / 2, q = (n.r0 + n.r1) / 2; return [Math.cos(m) * q * k + x, Math.sin(m) * q * k + y]; }, off = ([a, b]) => { const L = i.l + 50, R = r.width - i.r - 50, T = i.t + 40, B = r.height - i.b - 40; return [a < L ? L - a : a > R ? R - a : 0, b < T ? T - b : b > B ? B - b : 0]; };
    const best = this.where.get(id).filter(n => n.v > .5).map(n => off(at(n))).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0]; if (best && (best[0] || best[1])) this.pz.to({ k, x: x + best[0], y: y + best[1] }, 420);
  }
  hit([sx, sy]) {
    const { x, y, k } = this.pz, X = (sx - x) / k, Y = (sy - y) / k, r = Math.hypot(X, Y); if (r < R0) return this.root ? this.anc[0] : null;
    let a = Math.atan2(Y, X); let d = 1; while (d < 58 && r >= RAD[d + 1]) d++;
    if (d <= Math.ceil(this.D) && this.rows[d]) { let t = a; if (t > rad(-90 + this.spread)) t -= Math.PI * 2; const tol = 5 / (r * k); let best = null, bd = 1e9; for (const n of this.rows[d]) { if (t >= n.a0 && t < n.a1 && r < n.r1) return n; const g = t < n.a0 ? n.a0 - t : t - n.a1; if (g < tol && g < bd) { bd = g; best = n; } } if (best) return best; }
    if (a < 0) a += Math.PI * 2; return this.des.find(n => n.d === d && n.id && a >= n.a0 && a < n.a1) || null;
  }
  theme() { const s = getComputedStyle(this.cv), g = n => s.getPropertyValue(n).trim(); this.c = { bg: g('--bg'), ink: g('--ink'), mid: g('--bg'), cream: g('--ink'), dot: g('--rust'), mute: g('--mute'), soft: g('--trunk'), b: [0, 1, 2, 3, 4].map(i => g('--c' + i)), des: g('--c5') }; const P = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), bg = P(this.c.bg), mix = (h, t) => { const c = P(h); return `rgb(${c.map((v, i) => Math.round(v + (bg[i] - v) * t)).join()})`; }; this.pal = [...this.c.b, this.c.des].map(h => [0, 1].map(f => Array.from({ length: 8 }, (_, i) => mix(h, f * .16 + i * .055)))); }
  resize() { const r = this.cv.getBoundingClientRect(); if (!r.width) return; this.dpr = Math.min(2.5, devicePixelRatio || 1); this.cv.width = r.width * this.dpr; this.cv.height = r.height * this.dpr; this.W = r.width; this.H = r.height; this.theme(); if (!this.pz.touched) Object.assign(this.pz, this.fitCam()); this.draw(); }
  width(t, bold) { const key = (bold ? 'b' : 'r') + t; let w = this.w.get(key); if (w == null) { const m = this.mc ||= document.createElement('canvas').getContext('2d'); m.font = `400 15px ${FONT}`; w = m.measureText(t).width / 15 * 1.01; this.w.set(key, w); } return w; }
  arcText(t, r, mid, size, bold, color) { // text längs ringen, alltid läsbar åt rätt håll
    const { ctx } = this, flip = Math.sin(mid) > .25, s = flip ? -1 : 1; let a = mid - s * this.width(t, bold) * size / r / 2; ctx.font = `400 ${size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const ch of t) { const w = this.width(ch, bold) * size / r; a += s * w / 2; ctx.save(); ctx.rotate(a); ctx.translate(r, 0); ctx.rotate(flip ? -Math.PI / 2 : Math.PI / 2); ctx.fillText(ch, 0, 0); ctx.restore(); a += s * w / 2; }
  }
  cell(n, g) { const { ctx } = this, a = n.a1 - n.a0, h0 = Math.min(g / n.r0, a * .2), h1 = Math.min(g / n.r1, a * .2); ctx.moveTo(Math.cos(n.a0 + h1) * (n.r1 - g), Math.sin(n.a0 + h1) * (n.r1 - g)); ctx.arc(0, 0, n.r1 - g, n.a0 + h1, n.a1 - h1); ctx.arc(0, 0, n.r0 + g, n.a1 - h0, n.a0 + h0, true); ctx.closePath(); }
  draw() {
    if (!this.anc || !this.W) return; const { ctx, dpr, W, H, c } = this, { x, y, k } = this.pz; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * x, dpr * y);
    const vis = [], half = Math.hypot(W, H) / 2, top = Math.ceil(this.D);
    for (const n of this.order) { if (n.d > top || n.v <= 0) continue; const rm = (n.r0 + n.r1) / 2, m = (n.a0 + n.a1) / 2, s = Math.max(n.r1 - n.r0, (n.a1 - n.a0) * rm) * k; if (n.d > 2) { const X = Math.cos(m) * rm * k + x - W / 2, Y = Math.sin(m) * rm * k + y - H / 2; if (Math.hypot(X, Y) > half + s) continue; } vis.push(n); }
    for (const n of this.des) if (n.d && n.id) vis.push(n);
    const g = .55 / k, fill = n => n.b < 0 ? c.soft : this.pal[n.b][DB.by[n.id].x === 'f' ? 1 : 0][Math.min(7, n.i == null ? n.d - 1 : Math.max(0, (n.d - 2) >> 1))];
    const paint = list => { let last = null; for (const n of list.map(n => [fill(n), n]).sort((p, q) => p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : 0)) { if (n[0] !== last) { if (last) ctx.fill(); ctx.beginPath(); ctx.fillStyle = last = n[0]; } this.cell(n[1], g); } if (last) ctx.fill(); };
    if (this.lit) { ctx.globalAlpha = .2; paint(vis.filter(n => !this.lit.has(n))); ctx.globalAlpha = 1; const L = vis.filter(n => this.lit.has(n)); paint(L); ctx.beginPath(); for (const n of L) if (n.id === this.sel) this.cell(n, g); ctx.lineWidth = 1.8 / k; ctx.strokeStyle = c.ink; ctx.lineJoin = 'round'; ctx.stroke(); } else if (this.hl && this.hv > 0) { const L = vis.filter(n => this.hl.has(n)); ctx.globalAlpha = 1 - this.hv * .52; paint(vis.filter(n => !this.hl.has(n))); ctx.globalAlpha = 1; paint(L); } else paint(vis);
    // namn
    ctx.setTransform(dpr, 0, 0, dpr, dpr * x, dpr * y);
    for (const n of vis) { if (n.v < .8 || (this.lit && !this.lit.has(n))) continue; ctx.globalAlpha = !this.lit && this.hl && !this.hl.has(n) ? 1 - this.hv * .6 : 1; this.label(n, k); } ctx.globalAlpha = 1;
    this.titles(k); this.years(k);
    // mitten
    ctx.beginPath(); ctx.arc(0, 0, (R0 - 5) * k, 0, 7); ctx.fillStyle = c.mid; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, (R0 - 8) * k, 0, 7); ctx.lineWidth = .8; ctx.strokeStyle = 'rgba(255,255,255,0)'; ctx.stroke(); const rowsT = this.root ? [given(this.root)] : ['Jakob &', 'Arnþór'], s = Math.min(30, 22 * k, ...rowsT.map(x => (R0 - 14) * 2 * k / this.width(x, true))); if (s > 5) { ctx.fillStyle = c.cream; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `400 ${s}px ${FONT}`; rowsT.forEach((x, i) => ctx.fillText(x, 0, (i - (rowsT.length - 1) / 2) * s * 1.12 + 1)); }
  }
  label(n, k) {
    const p = DB.by[n.id], rm = (n.r0 + n.r1) / 2 * k, arc = (n.a1 - n.a0) * rm, th = (n.r1 - n.r0) * k; if (th < 22 || arc < 10.5) return;
    const m = (n.a0 + n.a1) / 2, full = clean(p.n).replace(/'[^']*'\s*/g, ''), g = trunkName(n.id) || given(n.id), yr = birth(p); const ctx = this.ctx, ink = INK, on = n.b < 0 ? this.c.ink : ink, sub = n.b < 0 ? this.c.mute : 'rgba(26,25,22,.62)';
    if (arc > th * 1.05 && arc > 40) {
      let s = clamp(th * .32, 11, 25), t = this.width(full, true) * s < arc - 16 ? full : g; const two2 = t.includes(' ') && t === g && this.width(t, true) * s > arc - 8 ? t.split(' ') : null; if (two2) { s = Math.min(s, th * .3, (arc - 8) / Math.max(...two2.map(w => this.width(w, true)))); if (s >= 8) { const f = Math.sin(m) > .25 ? -1 : 1; two2.slice(0, 2).forEach((w, j) => this.arcText(w, rm + f * (j ? -.55 : .55) * s, m, s, true, on)); return; } } if (this.width(t, true) * s > arc - 7) s = (arc - 7) / this.width(t, true);
      if (s >= 6.4) { const two = yr && th > s * 2.7 && this.width(yr) * Math.max(10.5, s * .7) < arc - 8, f = Math.sin(m) > .25 ? -1 : 1; this.arcText(t, rm + (two ? f * s * .5 : 0), m, s, true, on); if (two) this.arcText(yr, rm - f * s * .72, m, Math.max(10.5, s * .7), false, sub); return; }
    }
    if (th < 34) return; let s = clamp(arc * .66, 9.5, 16); const room = th - 7; let t = this.width(full, true) * s < room ? full : g; if (this.width(t, true) * s > room) { s = room / this.width(t, true); if (s < 6.4) return; }
    const left = Math.cos(m) < 0, two = yr && arc > s * 2.5 && this.width(yr) * Math.max(9, s * .8) < room; ctx.save(); ctx.rotate(m); ctx.translate(rm, 0); if (left) ctx.rotate(Math.PI); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `400 ${s}px ${FONT}`; ctx.fillStyle = on; ctx.fillText(t, 0, two ? -s * .5 : .5); if (two) { ctx.font = `400 ${Math.max(9, s * .8)}px ${FONT}`; ctx.fillStyle = sub; ctx.fillText(yr, 0, s * .62); } ctx.restore();
  }
  titles(k) { // när trädet är litet: skriv ut grenarnas namn stort
    if (this.lit) return; const ctx = this.ctx, c = this.c; for (const b of this.br) { const rm = (b.r0 + b.r1) / 2 * k; if (b.v < 1 || (b.r1 - b.r0) * k >= 24 || (b.a1 - b.a0) * this.extent() * k < 60) continue; const R = this.extent() * k * .42, m = (b.a0 + b.a1) / 2, t = trunkName(b.id) || given(b.id); ctx.font = `400 18px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const X = Math.cos(m) * Math.max(R, rm + 20), Y = Math.sin(m) * Math.max(R, rm + 20), w = this.width(t, true) * 18 + 22; ctx.fillStyle = INK; ctx.beginPath(); ctx.rect(X - w / 2, Y - 14, w, 28); ctx.fillStyle = c.bg; ctx.fill(); ctx.fillStyle = INK; ctx.fillText(t, X, Y + 1); }
  }
  years(k) { const a = rad(-90 + this.spread), ctx = this.ctx; ctx.font = `400 14px ${FONT}`; ctx.fillStyle = this.c.mute; ctx.textBaseline = 'middle'; let last = 0; for (let d = this.maxDes ? 3 : 1; d <= this.D; d++) { const th = T(d) * k, r = (RAD[d] + RAD[d + 1]) / 2 * k; if (r - last < 34 || th < 6 || !this.year[d]) continue; last = r; const off = a + 9 / r; ctx.save(); ctx.translate(Math.cos(off) * r, Math.sin(off) * r); ctx.rotate(off + Math.PI / 2); if (Math.sin(off) > .25) ctx.rotate(Math.PI); ctx.textAlign = 'right'; ctx.fillText(Math.round(this.year[d] / 10) * 10, 0, 0); ctx.restore(); } }
}
