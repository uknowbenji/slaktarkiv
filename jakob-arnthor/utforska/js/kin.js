// Släktskapsmotorn: hur hör X ihop med de fyra i mitten, och vilken väg går det?
export const DB = { list: [], by: {} };
export function load(list) { DB.list = list; DB.by = Object.fromEntries(list.map(p => [p.id, p])); }
const by = id => DB.by[id];

// Alla förfäder med kortaste avstånd, närmaste barnet på vägen ner, och antal vägar.
const memo = new Map();
export function up(id) {
  if (memo.has(id)) return memo.get(id);
  const dist = new Map([[id, 0]]), via = new Map(), q = [id];
  for (let i = 0; i < q.length; i++) for (const p of by(q[i]).p) if (!dist.has(p)) { dist.set(p, dist.get(q[i]) + 1); via.set(p, q[i]); q.push(p); }
  const r = { dist, via }; memo.set(id, r); return r;
}
export function ways(me) { // antal skilda vägar från mig till varje förfader
  const A = up(me).dist, w = new Map([[me, 1]]);
  const f = x => { if (w.has(x)) return w.get(x); let s = 0; for (const c of by(x).c) if (A.has(c)) s += f(c); w.set(x, s); return s; };
  for (const x of A.keys()) f(x); return w;
}
const climb = (U, x) => { const r = [x]; while (U.via.has(x)) { x = U.via.get(x); r.unshift(x); } return r; }; // [jag … x]

export function relate(me, x) {
  if (me === x) return { kind: 'self', chain: [me], a: 0, b: 0 };
  const M = up(me), X = up(x); let best = null;
  const [S, L] = M.dist.size < X.dist.size ? [M.dist, X.dist] : [X.dist, M.dist];
  for (const c of S.keys()) if (L.has(c)) {
    const a = M.dist.get(c), b = X.dist.get(c), s = a + b;
    if (!best || s < best.s || (s === best.s && Math.abs(a - b) < Math.abs(best.a - best.b))) best = { s, a, b, c };
  }
  if (!best) return null;
  const u = climb(M, best.c), d = climb(X, best.c).reverse(); // jag→gemensam, gemensam→x
  const chain = [...u, ...d.slice(1)];
  let half = false;
  if (best.a === 1 && best.b === 1) { const p = by(me).p, q = by(x).p; half = p.length === 2 && q.length === 2 && p.filter(i => q.includes(i)).length === 1; }
  const pair = best.a && best.b ? by(best.c).s.find(s => M.dist.get(s) === best.a && X.dist.get(s) === best.b && by(u[u.length - 2]).p.includes(s) && by(d[1]).p.includes(s)) : null;
  return { kind: 'blood', a: best.a, b: best.b, c: best.c, pair, half, chain, top: u.length - 1 };
}
// De närmaste runt mig: används för att säga "Evas farfar" i stället för "ingift, 5 steg bort".
const near = new Map();
export function close(me) {
  if (near.has(me)) return near.get(me);
  const m = new Map(), add = (id, c, chain) => { if (id !== me && (!m.has(id) || m.get(id).c > c)) m.set(id, { c, chain }); };
  for (const p of DB.list) { const r = relate(me, p.id); if (r && r.a + r.b <= 5 && Math.min(r.a, r.b) <= 3) add(p.id, r.a + r.b, r.chain); }
  for (const [id, v] of [...m]) for (const s of by(id).s) add(s, v.c + 1.5, [...v.chain, s]);
  for (const s of by(me).s) { add(s, .5, [me, s]); for (const p of DB.list) { const r = relate(s, p.id); if (r && r.a + r.b <= 3) add(p.id, r.a + r.b + 1, [me, ...r.chain]); } }
  near.set(me, m); return m;
}
export function relation(me, x) {
  const r = relate(me, x);
  if (r && (r.kind === 'self' || !r.b)) return r;
  if (by(me).s.includes(x)) return { kind: 'spouse', via: { kind: 'self' }, chain: [me, x], top: 0 };
  if (r && (!r.a || Math.min(r.a, r.b) <= 3)) return r;
  const c = []; if (r) c.push([r.a + r.b + (Math.min(r.a, r.b) > 4 ? 6 : 0), r]);
  for (const s of by(x).s) { const k = relate(me, s); if (k && (!k.a || !k.b || Math.min(k.a, k.b) <= 3)) c.push([k.a + k.b + (by(s).s.length > 1 && by(x).c.some(i => by(s).c.includes(i)) && k.a !== 0 ? 5.5 : 1.5), { kind: 'spouse', via: k, chain: [...k.chain, x], top: k.top }]); }
  for (const s of by(me).s) { const k = relate(s, x); if (k && (!k.a || !k.b || Math.min(k.a, k.b) <= 3)) c.push([k.a + k.b + 1, { kind: 'inlaw', via: k, chain: [me, ...k.chain], top: (k.top || 0) + 1 }]); }
  for (const [w, v] of close(me)) { const k = relate(w, x); if (k && k.kind === 'blood' && (!k.a || !k.b || Math.min(k.a, k.b) <= 3)) c.push([v.c + k.a + k.b + 2, { kind: 'via', who: w, via: k, chain: [...v.chain, ...k.chain.slice(1)] }]); }
  if (c.length) return c.reduce((p, q) => q[0] < p[0] ? q : p)[1];
  const prev = new Map([[me, null]]), q = [me];
  for (let i = 0; i < q.length; i++) { if (q[i] === x) break; const p = by(q[i]); for (const n of [...p.p, ...p.c, ...p.s]) if (by(n) && !prev.has(n)) { prev.set(n, q[i]); q.push(n); } }
  if (!prev.has(x)) return { kind: 'none', chain: [] };
  const chain = []; for (let n = x; n; n = prev.get(n)) chain.unshift(n);
  return { kind: 'far', chain };
}
const TITLE = /^(Séra|Sr\.?|Biskop|Biskup|Prófastur|Sýslumaður|Hreppstjóri|Sjökapten|Mad\.|Dr\.|Amtmaður)\s+/;
export const clean = n => n.replace(/\s*\(.*?\)/g, '').replace(/ (á|í|frá|på|i|at|in|of|from) [A-ZÁÐÉÍÓÚÝÞÆÖ].*$/, '').replace(/\s+/g, ' ').trim();
export const given = id => { let x = clean(by(id).n); while (TITLE.test(x)) x = x.replace(TITLE, ''); return x.split(' ')[0]; };

// ---------- språk ----------
const cap = s => s && s[0].toUpperCase() + s.slice(1);
const f = id => by(id).x === 'f';
const sv = {
  g: s => /s$/.test(s) ? s : s + 's',
  anc(ch) { // ch = [jag, …, förfader]
    const n = ch.length - 1, s = ch.slice(1).map(i => f(i) ? 'mor' : 'far');
    if (n === 1) return f(ch[1]) ? 'mamma' : 'pappa';
    if (n > 5) return `${f(ch[n]) ? 'förmoder' : 'förfader'} ${n} led bakåt`;
    const parts = []; for (let i = 0; i < n; i += 2) parts.push(s[i] + (s[i + 1] || ''));
    return parts.map((p, i) => i < parts.length - 1 ? p + 's' : p).join(' ');
  },
  desc(ch) { // ch = [jag, …, ättling]
    const n = ch.length - 1, w = i => f(i) ? 'dotter' : 'son';
    if (n === 1) return w(ch[1]);
    if (n === 2) return (f(ch[1]) ? 'dotter' : 'son') + w(ch[2]);
    return n === 3 ? 'barnbarnsbarn' : n === 4 ? 'barnbarns barnbarn' : `ättling ${n} led fram`;
  },
  cousin: m => ['', '', 'kusin', 'syssling', 'brylling', 'femmänning', 'sexmänning', 'sjumänning', 'åttamänning', 'niomänning', 'tiomänning'][m] || `${m}-männing`,
  blood(r) {
    const { a, b, chain: ch, half } = r;
    if (!b) return this.anc(ch); if (!a) return this.desc(ch);
    const x = ch[ch.length - 1], sib = f(x) ? 'syster' : 'bror';
    if (a === 1 && b === 1) return (half ? 'halv' : '') + sib;
    if (b === 1) { if (a === 2) return (f(ch[1]) ? 'mor' : 'far') === 'far' ? (f(x) ? 'faster' : 'farbror') : (f(x) ? 'moster' : 'morbror'); return a <= 6 ? this.g(this.anc(ch.slice(0, a))) + ' ' + sib : `${sib} till din ${this.anc(ch.slice(0, a))}`; }
    if (a === 1) { const s = f(ch[2]) ? 'syster' : 'brors'; if (b === 2) return s + (f(x) ? 'dotter' : 'son'); return `${f(ch[2]) ? 'systers' : 'brors'} ${b === 3 ? 'barnbarn' : b === 4 ? 'barnbarnsbarn' : `ättling ${b - 1} led fram`}`; }
    const m = Math.min(a, b), k = this.cousin(m), d = Math.abs(a - b);
    if (!d) return k;
    if (a > b) return d <= 5 ? `${this.g(this.anc(ch.slice(0, d + 1)))} ${k}` : `${k} till din ${this.anc(ch.slice(0, d + 1))}`;
    return `${this.g(k)} ${['', 'barn', 'barnbarn', 'barnbarnsbarn'][d] || `ättling ${d} led fram`}`;
  },
  self: 'du', spouse: k => `${sv.g(k)} partner`, mate: 'partner', inlaw: k => `partners ${k}`, far: n => `ingift släkt, ${n} steg bort`, none: 'egen gren',
};
const IG = { pabbi: 'pabba', mamma: 'mömmu', bróðir: 'bróður', systir: 'systur', barn: 'barns' };
const is = {
  g(s) { return IG[s] || s.replace(/afi$/, 'afa').replace(/amma$/, 'ömmu').replace(/bróðir$/, 'bróður').replace(/systir$/, 'systur').replace(/sonur$/, 'sonar').replace(/dóttir$/, 'dóttur').replace(/barn$/, 'barns').replace(/menningur$/, 'mennings'); },
  anc(ch) {
    const n = ch.length - 1, x = ch[n];
    if (n === 1) return f(x) ? 'mamma' : 'pabbi';
    if (n === 2) return (f(ch[1]) ? 'móður' : 'föður') + (f(x) ? 'amma' : 'afi');
    if (n < 6) return 'langa'.repeat(n - 2).replace(/a$/, '') + (f(x) ? 'amma' : 'afi');
    return `${f(x) ? 'formóðir' : 'forfaðir'} ${n} liði aftur`;
  },
  desc(ch) {
    const n = ch.length - 1, w = i => f(i) ? 'dóttir' : 'sonur';
    if (n === 1) return w(ch[1]); if (n === 2) return (f(ch[1]) ? 'dóttur' : 'sonar') + w(ch[2]);
    return n === 3 ? 'barnabarnabarn' : `afkomandi ${n} liði fram`;
  },
  cousin: m => ['', '', 'systkinabarn', 'þremenningur', 'fjórmenningur', 'fimmmenningur', 'sexmenningur', 'sjömenningur', 'áttmenningur', 'nímenningur', 'tímenningur'][m] || `${m}-menningur`,
  blood(r) {
    const { a, b, chain: ch, half } = r;
    if (!b) return this.anc(ch); if (!a) return this.desc(ch);
    const x = ch[ch.length - 1], sib = f(x) ? 'systir' : 'bróðir';
    if (a === 1 && b === 1) return (half ? 'hálf' : '') + sib;
    if (b === 1) {
      if (a === 2) return (f(ch[1]) ? 'móður' : 'föður') + sib;
      if (a < 7) return 'langa'.repeat(Math.max(0, a - 3)).replace(/a$/, '') + (f(ch[a - 1]) ? 'ömmu' : 'afa') + sib;
      return `${sib} ${f(ch[a - 1]) ? 'formóður' : 'forföður'} ${a - 1} liði aftur`;
    }
    if (a === 1) { if (b === 2) return (f(ch[2]) ? 'systur' : 'bróður') + (f(x) ? 'dóttir' : 'sonur'); return `${b === 3 ? 'barnabarn' : b === 4 ? 'barnabarnabarn' : `afkomandi ${b - 1} liði fram,`} ${f(ch[2]) ? 'systur' : 'bróður'}`; }
    const k = this.cousin(Math.min(a, b)), d = Math.abs(a - b);
    if (!d) return k;
    if (a > b) return d < 6 ? `${k} ${this.g(this.anc(ch.slice(0, d + 1)))}` : `${k} ${f(ch[d]) ? 'formóður' : 'forföður'} ${d} liði aftur`;
    return `${['', 'barn', 'barnabarn', 'barnabarnabarn'][d] || `afkomandi ${d} liði fram,`} ${this.g(k)}`;
  },
  self: 'þú', spouse: k => `maki ${is.g(k)}`, mate: 'maki', inlaw: k => `${k} maka`, far: n => `tengd ætt, ${n} skref frá`, none: 'eigin grein',
};
// Engelska: "Jakob’s maternal grandmother", "mother’s cousin"; bara reserv, texterna finns färdiga i people-en.json
const en = {
  g: s => s + '’s',
  side: i => f(i) ? 'maternal' : 'paternal',
  anc(ch) { // ch = [me, ..., ancestor]
    const n = ch.length - 1, x = ch[n], w = f(x) ? 'mother' : 'father', s = this.side(ch[1]);
    if (n === 1) return w;
    if (n === 2) return `${s} grand${w}`;
    if (n === 3) return ch.slice(1).some(f) ? `${s} grand${f(ch[2]) ? 'mother' : 'father'}’s ${w}` : 'paternal great-grandfather';
    if (n < 6) return `${s} ${'great-'.repeat(n - 2)}grand${w}`;
    return `ancestor, ${n} generations back`;
  },
  desc(ch) { // ch = [me, ..., descendant]
    const n = ch.length - 1, w = f(ch[n]) ? 'daughter' : 'son';
    return n === 1 ? w : n === 2 ? `grand${w}` : n < 5 ? `${'great-'.repeat(n - 2)}grandchild` : `descendant, ${n} generations on`;
  },
  cousin: m => ['', '', 'cousin', 'second cousin', 'third cousin', 'fourth cousin', 'fifth cousin', 'sixth cousin', 'seventh cousin', 'eighth cousin', 'ninth cousin'][m] || 'distant cousin',
  child: d => ['', 'child', 'grandchild', 'great-grandchild'][d] || `descendant, ${d} generations on`,
  blood(r) {
    const { a, b, chain: ch, half } = r;
    if (!b) return this.anc(ch); if (!a) return this.desc(ch);
    const x = ch[ch.length - 1], sib = f(x) ? 'sister' : 'brother';
    if (a === 1 && b === 1) return (half ? 'half-' : '') + sib;
    if (b === 1) return a === 2 ? `${this.side(ch[1])} ${f(x) ? 'aunt' : 'uncle'}` : a <= 6 ? `${this.g(this.anc(ch.slice(0, a)))} ${sib}` : `${sib} of your ${this.anc(ch.slice(0, a))}`;
    if (a === 1) return b === 2 ? (f(x) ? 'niece' : 'nephew') : `${f(ch[2]) ? 'sister' : 'brother'}’s ${this.child(b - 1)}`;
    const k = this.cousin(Math.min(a, b)), d = Math.abs(a - b);
    if (!d) return k;
    if (a > b) return d <= 5 ? `${this.g(this.anc(ch.slice(0, d + 1)))} ${k}` : `${k} of your ${this.anc(ch.slice(0, d + 1))}`;
    return `${this.g(k)} ${this.child(d)}`;
  },
  partner: k => / generations /.test(k) ? `partner of ${/ of your /.test(k) ? (/cousin/.test(k) ? 'a ' : 'the ') + k : 'your ' + k}` : `${k}’s partner`,
  self: 'you', mate: 'partner', far: n => `related by marriage, ${n} steps away`, none: 'own branch',
};
const whoseEn = (b, g) => / of your /.test(b) ? cap(b.replace(' of your ', ` of ${g} `)) : `${g} ${b}`; // "Brother of Jakob’s ancestor" / "Jakob’s brother"
function termEn(me, x, r = relation(me, x)) {
  if (r.kind === 'self') return 'You'; if (r.kind === 'none') return 'Own branch';
  if (r.kind === 'blood') return cap(en.blood(r));
  if (r.kind === 'spouse') return cap(r.via.kind === 'self' ? en.mate : en.partner(en.blood(r.via)));
  if (r.kind === 'via') return whoseEn(en.blood(r.via), en.g(two(r.who)));
  if (r.kind === 'inlaw') { if (r.via.kind === 'self') return 'Partner'; const b = en.blood(r.via); return cap(/ of your /.test(b) ? b.replace(' of your ', ' of your partner’s ') : `partner’s ${b}`); }
  return cap(en.far(r.chain.length - 1));
}
const L = { sv, is };
export function term(me, x, lang = 'sv', r = relation(me, x)) {
  if (lang === 'en') return termEn(me, x, r); const l = L[lang];
  if (r.kind === 'self') return cap(l.self); if (r.kind === 'none') return cap(l.none);
  if (r.kind === 'blood') return cap(l.blood(r));
  if (r.kind === 'spouse') return cap(r.via.kind === 'self' ? l.mate : l.spouse(l.blood(r.via)));
  if (r.kind === 'via') return lang === 'sv' ? whose(l.blood(r.via), sv.g(two(r.who))) : `${cap(l.blood(r.via))} (${two(r.who)})`;
  if (r.kind === 'inlaw') return cap(r.via.kind === 'self' ? l.mate : / till din /.test(l.blood(r.via)) ? l.blood(r.via).replace(' till din ', ' till din partners ') : l.inlaw(l.blood(r.via)));
  return cap(l.far(r.chain.length - 1));
}

// De fyra i mitten av trädet. Ingen "jag": alla beskrivs utifrån dem.
export const TRUNK = ['jakob_t', 'ragnheidur_j', 'arnthor_g', 'maria_h'];
const NOM = { jakob_t: 'Jakob', ragnheidur_j: 'Ragnheiður', arnthor_g: 'Arnþór', maria_h: 'María Helga' };
const GEN = { sv: { jakob_t: 'Jakobs', ragnheidur_j: 'Ragnheiðurs', arnthor_g: 'Arnþórs', maria_h: 'María Helgas' }, is: { jakob_t: 'Jakobs', ragnheidur_j: 'Ragnheiðar', arnthor_g: 'Arnþórs', maria_h: 'Maríu Helgu' } };
export const trunkName = id => NOM[id];
const two = id => { const w = clean(by(id).n).replace(/'[^']*'\s*/g, '').split(' ').filter(x => !TITLE.test(x + ' ')); return w.length > 1 ? w[0] + ' ' + w[w.length - 1] : w[0]; };
const whose = (b, g) => / till din /.test(b) ? cap(b.replace(' till din ', ` till ${g} `)) : `${g} ${b}`;
const cost = r => !r || r.kind === 'none' ? 1e9 : r.kind === 'far' ? r.chain.length + 30 : r.kind === 'blood' ? (r.b ? r.a + r.b : r.a * .9) : r.chain.length + (r.kind === 'via' ? 2 : .5);
const tie = new Map();
export function link(id) { // närmaste kopplingen till någon av de fyra
  if (tie.has(id)) return tie.get(id); let best = null; const anc = [];
  for (const a of TRUNK) { const r = relation(a, id); if (r.kind === 'blood' && r.a && !r.b) anc.push([a, r.a]); const c = cost(r); if (!best || c < best.c) best = { c, a, r }; }
  const o = { from: best.a, r: best.r, anc }; tie.set(id, o); return o;
}
export function label(id, lang = 'sv') {
  if (lang === 'en') return labelEn(id);
  if (TRUNK.includes(id)) { const p = by(id).s.find(s => TRUNK.includes(s)); return lang === 'is' ? `Gift${by(id).x === 'f' ? '' : 'ur'} ${{ jakob_t: 'Jakobi', ragnheidur_j: 'Ragnheiði', arnthor_g: 'Arnþóri', maria_h: 'Maríu Helgu' }[p]}` : `Gift med ${NOM[p]}`; }
  const { from, r, anc } = link(id), l = L[lang]; if (r.kind === 'none') return '';
  if (anc.length > 1) { const n = Math.min(...anc.map(a => a[1])), who = anc.map(a => (lang === 'is' ? GEN.is : NOM)[a[0]]), list = anc.length === 4 ? (lang === 'is' ? 'allra fjögurra' : 'alla fyra') : who.slice(0, -1).join(', ') + (lang === 'is' ? ' og ' : ' och ') + who[who.length - 1]; const f = by(id).x === 'f'; return lang === 'is' ? `${f ? 'Formóðir' : 'Forfaðir'} ${list}, ${n} liði aftur` : `${f ? 'Förmoder' : 'Förfader'} till ${list}, ${n} led bakåt`; }
  const D = up(id).dist; if (D.has(TRUNK[0]) && D.has(TRUNK[2])) { const n = Math.min(D.get(TRUNK[0]), D.get(TRUNK[2])); return lang === 'is' ? `${n === 2 ? 'Barnabarn' : 'Barnabarnabarn'} Jakobs og Arnþórs` : `${n === 2 ? 'Barnbarn' : 'Barnbarnsbarn'} till Jakob och Arnþór`; }
  const g = GEN[lang][from]; if (r.kind === 'via' || r.kind === 'far') return term(from, id, lang, r);
  if (r.kind === 'spouse' && lang === 'sv' && r.via.kind === 'blood' && !r.via.a) return `Partner till ${two(r.chain[r.chain.length - 2])}`;
  if (r.kind === 'spouse' && lang === 'sv') return whose(l.g(l.blood(r.via)) + ' partner', g);
  const b = r.kind === 'blood' ? l.blood(r) : term(from, id, lang, r); const m = b.match(/^(.*) (\d+ (?:led bakåt|liði aftur))$/), c = m ? m[1] : b, z = m ? ', ' + m[2] : ''; return (lang === 'sv' ? whose(c[0].toLowerCase() + c.slice(1), g) : `${cap(c)} ${g}`) + z;
}

function labelEn(id) {
  if (TRUNK.includes(id)) return `Married to ${NOM[by(id).s.find(s => TRUNK.includes(s))]}`;
  const { from, r, anc } = link(id); if (r.kind === 'none') return '';
  if (anc.length > 1) { const w = anc.map(a => NOM[a[0]]); return `Ancestor of ${w.length === 4 ? 'all four' : w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1]}, ${Math.min(...anc.map(a => a[1]))} generations back`; }
  const D = up(id).dist; if (D.has(TRUNK[0]) && D.has(TRUNK[2])) return `${Math.min(D.get(TRUNK[0]), D.get(TRUNK[2])) === 2 ? 'Grandchild' : 'Great-grandchild'} of Jakob and Arnþór`;
  const g = en.g(NOM[from]); if (r.kind === 'via' || r.kind === 'far') return termEn(from, id, r);
  if (r.kind === 'spouse' && r.via.kind === 'blood' && !r.via.a) return `Partner of ${two(r.chain[r.chain.length - 2])}`;
  if (r.kind === 'spouse') { const k = en.partner(en.blood(r.via)); return / your /.test(k) ? cap(k.replace(' your ', ` ${g} `)) : `${g} ${k}`; }
  const b = r.kind === 'blood' ? en.blood(r) : termEn(from, id, r); return whoseEn(r.kind === 'blood' ? b : b[0].toLowerCase() + b.slice(1), g);
}

// Grenfärg: 0 Jakob, 1 Ragnheiður, 2 Arnþór, 3 María Helga, 4 båda familjerna, 'n' annan gren
export function branch(id) {
  const D = up(id).dist, j = D.has(TRUNK[0]), a = D.has(TRUNK[2]); if (TRUNK.includes(id)) return TRUNK.indexOf(id); if (j && a) return 4; if (j) return 0; if (a) return 2;
  const { from, r } = link(id); if (r.kind === 'blood') return TRUNK.indexOf(from); return 'n';
}
