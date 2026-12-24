// Trädet, satt som en sida i en släktbok: namnen står direkt på papperet och storleken visar vem sidan handlar om.
// Föräldrar ovanför, deras föräldrar överst, maken eller makan bredvid, barnen under. Tryck på ett namn så glider det in i mitten.
import { DB, up } from './kin.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), P = id => DB.by[id], EASE = 'cubic-bezier(.22,.8,.24,1)';
export const oldest = id => { let b = null; for (const [x, d] of up(id).dist) if (d && P(x).y != null && (!b || P(x).y < P(b).y)) b = x; return b; };
export const climb = (id, to) => { const { via } = up(id), r = [to]; let x = to; while (via.has(x)) { x = via.get(x); r.unshift(x); } return r; };

const AIR = 13, RULE = 38; // luft mellan text och linje, längden på strecket mellan makar
const age = i => P(i).y ?? 0, byAge = a => [...a].sort((x, y) => age(x) - age(y)), dadFirst = a => [...a].sort((x, y) => (P(x).x === 'f') - (P(y).x === 'f'));

export class Tree {
  constructor(el, o) {
    Object.assign(this, { el, o, id: null, els: new Map() });
    el.innerHTML = '<svg aria-hidden="true"><path/></svg><div class="ns"></div>'; this.svg = el.querySelector('svg'); this.path = el.querySelector('path'); this.ns = el.querySelector('.ns');
  }

  // Rutnätet: en delning som mor- och farföräldrar, föräldrar och barn alla står på, med personen i mittlinjen.
  plan(id, W) {
    const p = P(id), out = [], book = W >= 860, beside = book, cx = W / 2, pitch = book ? Math.min(W / 4, 264) : W / 2, par = dadFirst(p.p), mates = p.s.filter(P), kids = byAge(p.c);
    const at = par.length === 1 ? [cx] : book ? [cx - pitch, cx + pitch] : [cx - pitch / 2, cx + pitch / 2], couples = [];
    par.forEach((q, i) => {
      const gp = dadFirst(P(q).p), side = gp.length === 2 && (book || par.length === 1);
      gp.forEach((g, j) => out.push({ id: g, role: 'gp', of: q, row: 0, x: side ? at[i] + (j - .5) * pitch : at[i], w: side ? pitch - (book ? 62 : 14) : book ? pitch * 1.6 : pitch - 10, stack: side ? 0 : j }));
      out.push({ id: q, role: 'pa', row: 1, x: at[i], w: par.length === 1 ? W : book ? 2 * pitch - 84 : pitch - 10, stack: 0 }); if (gp.length) couples.push([gp, q, side]);
    });
    if (par.length) couples.push([par, id, book && par.length === 2]);
    out.push({ id, role: 'me', row: 2, x: cx, w: W, stack: 0 }); mates.forEach((m, i) => out.push({ id: m, role: 'mate', row: 2, x: cx, w: beside ? 240 : W, stack: i }));
    const n = kids.length, most = book ? Math.max(3, Math.min(5, Math.floor(W / 214))) : W >= 620 ? 3 : 2, lines = Math.ceil(n / most), per = n <= most ? n : most > 2 ? Math.ceil(n / lines) : 2, step = Math.min(pitch, W / Math.max(per, 1));
    kids.forEach((k, i) => { const r = Math.floor(i / per), m = Math.min(per, n - r * per); out.push({ id: k, role: 'kid', row: 3 + r, x: n === 1 ? cx : cx + (i % per - (m - 1) / 2) * step, w: n === 1 ? Math.min(W, 420) : step - (book ? 26 : 12), stack: 0 }); });
    return { out, book, beside, cx, couples, mates, kids, per, W };
  }

  show(id, { quick, dir } = {}) {
    const W = this.ns.clientWidth; if (!W) return; const pl = this.plan(id, W), from = this.id, still = quick || calm.matches || !from, old = new Map(), used = new Map(), rows = [];
    for (const [k, e] of this.els) { for (const a of e.getAnimations()) a.cancel(); old.set(k, { x: e._cx, y: e._y, f: e._f }); }
    this.id = id; this.el.className = pl.book ? 'book' : 'slim';

    // 1. skriv alla namn, 2. mät dem, 3. ställ ut dem
    for (const it of pl.out) {
      if (used.has(it.id)) continue; let e = this.els.get(it.id); if (!e) { e = document.createElement('button'); e.type = 'button'; e.dataset.p = it.id; this.ns.append(e); }
      const y = this.o.years(P(it.id), it.role, it.of); e.className = `n ${it.role}${it.role !== 'mate' ? '' : !pl.beside ? '' : pl.mates.length > 1 ? ' left' : ''}`; e.innerHTML = `<b>${it.role === 'mate' && !pl.beside ? '<i>&amp;</i> ' : ''}${this.o.name(it.id, it.role)}</b>${y ? `<small>${y}</small>` : ''}`; e.style.width = it.w + 'px';
      it.role === 'me' ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current'); e._it = it; used.set(it.id, e); (rows[it.row] ??= []).push(e);
    }
    const at = i => used.get(i), me = at(id), mates = rows[2].slice(1), rg = document.createRange(), wide = n => { if (!n) return 0; rg.selectNodeContents(n); return rg.getBoundingClientRect().width; }, text = e => Math.max(wide(e.firstChild), wide(e.children[1]));
    if (pl.beside) this.fitMe(me, mates, W, text);
    for (const e of used.values()) { const b = e.firstChild, f = parseFloat(getComputedStyle(b).fontSize), room = b.clientWidth; e._f = f; for (let i = 0; i < 4 && b.scrollWidth > room && e._f > 12; i++) { e._f = Math.max(12, Math.floor(e._f * Math.min(.985, room / b.scrollWidth) * 10) / 10); b.style.fontSize = e._f + 'px'; } }
    for (const e of used.values()) e._t = text(e);
    // släktord och år på var sin rad när de inte får plats bredvid varandra, och då i hela raden så att den blir jämn
    { const S = [...used.values()].filter(e => e.children[1]?.children.length === 3), key = e => e._it.role + e._it.row, tight = new Set(S.filter(e => e.children[1].offsetHeight > 36).map(key)); for (const e of S) if (tight.has(key(e))) e.children[1].classList.add('br'); }
    for (const e of used.values()) { const b = e.firstChild, s = e.children[1], w = Math.ceil(e._t) + 2 + e.offsetWidth - b.clientWidth, cs = getComputedStyle(b); e._lh = parseFloat(cs.lineHeight); e._b = [b.offsetTop, b.offsetHeight]; e._s = s ? [s.offsetTop, s.offsetHeight, parseFloat(getComputedStyle(s).fontSize)] : null; e._h = e.offsetHeight; e._w = w; }
    for (const e of used.values()) { e._w0 = parseFloat(e.style.width); e.style.width = e._w + 'px'; }
    for (const e of [...used.values()].filter(e => Math.abs(e.offsetHeight - e._h) > 1)) { e._w = e._w0; e.style.width = e._w + 'px'; } // bröts namnet om: behåll den bredd det mättes på
    const cap = e => e._b[0] + e._lh / 2 - e._f * .36, foot = e => e._s ? e._s[0] + e._s[1] - e._s[2] * .42 : e._b[0] + e._b[1] - e._lh / 2 + e._f * .36, mid = e => e._b[0] + e._b[1] / 2, first = e => e._b[0] + e._lh / 2;

    // rader uppifrån och ner; avstånden räknas mellan bokstäver, inte mellan rutor
    const gap = pl.book ? 52 : 48; let y = 0; const place = (list, top) => { let yy = top; for (const e of list) { e._y = yy - cap(e); yy = e._y + foot(e) + 20; } return yy - 20; };
    rows.forEach((row, r) => {
      if (r === 2) {
        const beside = pl.beside && mates.length; if (y) y += gap; me._y = y - cap(me); let end = me._y + foot(me);
        if (beside) { const H = place(mates, 0), c = mates.length === 1 ? mid(mates[0]) + mates[0]._y : H / 2, off = me._y + mid(me) - c, lift = Math.max(0, y - off - (mates[0]._y + cap(mates[0]))); me._y += lift; for (const e of mates) e._y += off + lift; end = Math.max(me._y + foot(me), off + lift + H); } else if (mates.length) end = place(mates, end + 24);
        y = end; return;
      }
      if (y || r > 2) y += r < 3 || r === 3 ? gap + (r === 3 && pl.book ? 6 : 0) : pl.book ? 30 : 26;
      const cols = new Map(); for (const e of row) { const k = Math.round(e._it.x); cols.has(k) ? cols.get(k).push(e) : cols.set(k, [e]); }
      const hs = [...cols.values()].map(c => [c, place(c, 0)]), H = Math.max(...hs.map(h => h[1])); for (const [c, h] of hs) for (const e of c) e._y += y + (r === 0 ? (c.length > 1 || !pl.book ? H - h : 0) : 0); y += H;
    });
    for (const e of used.values()) { e._cx = e._it.x; if (pl.beside && e._it.role === 'mate') e._cx = me._it.x + me._t / 2 + AIR * 2 + RULE + (mates.length > 1 ? AIR : 0) + e._t / 2; e._x = e._cx - e._w / 2; }
    const H = Math.ceil(Math.max(...[...used.values()].map(e => e._y + e._h))); this.ns.style.height = H + 'px'; this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`); this.svg.style.height = H + 'px'; this.path.setAttribute('d', this.lines(pl, { at, me, mates, rows, cap, foot, mid, first }));

    // rörelse: de som är kvar glider och växer till sin nya storlek, nya kommer in från rätt håll
    const goUp = dir ?? (from && up(from).dist.has(id) ? 1 : from && up(id).dist.has(from) ? -1 : 0);
    for (const [k, e] of this.els) if (!used.has(k)) { this.els.delete(k); if (still) { e.remove(); continue; } e.classList.add('gone'); e.animate([{ opacity: 1 }, { opacity: 0, transform: `translate(${e._x}px,${e._y + goUp * 80}px)` }], { duration: 240, easing: 'ease-out', fill: 'forwards' }).onfinish = () => e.remove(); }
    for (const [k, e] of used) {
      this.els.set(k, e); const to = `translate(${e._x}px,${e._y}px)`, o = old.get(k); e.style.transform = to; if (still) continue;
      if (o) e.animate([{ transform: `translate(${o.x - e._w / 2}px,${o.y}px) scale(${o.f / e._f})` }, { transform: to + ' scale(1)' }], { duration: 640, easing: EASE });
      else e.animate([{ opacity: 0, transform: `translate(${e._x}px,${e._y - goUp * 60 + (goUp ? 0 : 12)}px)` }, { opacity: 1, transform: to }], { duration: 560, delay: 120, easing: EASE, fill: 'backwards' });
    }
    if (!still) this.path.animate([{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }], { duration: 860 }); this.W = W;
  }

  // Den stora raden: helst hela namnet på en rad, annars bryts makens namn, annars personens eget.
  fitMe(me, mates, W, text) {
    const b = me.firstChild, side = AIR * 2 + RULE + (mates.length > 1 ? AIR : 0), room = () => mates.length ? 2 * (W / 2 - side - Math.max(...mates.map(text))) - 24 : W; b.style.whiteSpace = 'nowrap'; me.style.width = 'max-content'; const need = text(me) + 24; b.style.whiteSpace = '';
    if (need <= room()) { me.style.width = need + 'px'; return; }
    if (mates.length) { for (const e of mates) e.style.width = '172px'; if (need > room()) for (const e of mates) e.style.width = '240px'; }
    me.style.width = Math.min(need, room()) + 'px';
  }

  lines(pl, { at, me, mates, rows, cap, foot, mid, first }) {
    let d = ''; const r = v => Math.round(v) + .5, v = (x, a, b) => { if (b - a > 5) d += `M${r(x)} ${Math.round(a)}V${Math.round(b)}`; }, h = (y, a, b) => { if (b - a > 5) d += `M${Math.round(a)} ${r(y)}H${Math.round(b)}`; }, L = e => e._cx - e._t / 2, R = e => e._cx + e._t / 2, top = e => e._y + cap(e) - AIR, bot = e => e._y + foot(e) + AIR;
    for (const [pair, child, side] of pl.couples) {
      const [a, b] = pair.map(at), c = at(child); if (!a || !c) continue;
      if (side && b) { const y = a._y + first(a); h(y, R(a) + AIR, L(b) - AIR); v(c._cx, y, top(c)); } // paret förenas av en linje, barnet kommer ur mitten
      else if (b && Math.abs(a._cx - b._cx) > 1) { const y = Math.round((Math.max(bot(a), bot(b)) + top(c)) / 2); v(a._cx, bot(a), y); v(b._cx, bot(b), y); h(y, a._cx, b._cx + 1); v(c._cx, y, top(c)); }
      else v(c._cx, bot(b || a), top(c));
    }
    if (pl.beside && mates.length) { const x = R(me) + AIR, y = me._y + mid(me); h(y, x, x + RULE); if (mates.length > 1) { const m = mates.map(e => e._y + first(e)); v(x + RULE, Math.min(y, m[0] - 6), Math.max(y, m[m.length - 1] + 6)); } }
    if (pl.kids.length) {
      const f = rows[3], last = pl.beside || !mates.length ? me : mates[mates.length - 1], y0 = bot(last), y1 = Math.min(...f.map(top)), xs = f.map(e => e._cx);
      if (f.length === 1 && rows.length === 4) v(f[0]._cx, y0, y1); else { const tick = rows.length === 4, y = Math.round(tick ? Math.max(y1 - 14, (y0 + y1) / 2) : y1 - 2); v(pl.cx, y0, y); h(y, Math.min(...xs), Math.max(...xs) + 1); if (tick) for (const x of xs) v(x, y, y1); }
    }
    return d;
  }

  top(id) { const e = this.els.get(id); return e ? this.ns.getBoundingClientRect().top + scrollY + e._y : 0; }
  resize() { if (this.id && this.ns.clientWidth && this.ns.clientWidth !== this.W) this.show(this.id, { quick: true }); }
}
