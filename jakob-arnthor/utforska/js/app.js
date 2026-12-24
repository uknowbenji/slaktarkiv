import { DB, load, ways, up, given, clean, link as tieOf, label, TRUNK, trunkName } from './kin.js';
import { Tree, oldest, climb } from './tree.js';
import { Rings } from './rings.js';
import { IceMap } from './map.js';
import { STORIES, CREDITS, FILMED, storyOf } from './stories.js';
import { DOCS, VERSE, docsOf } from './docs.js';
import { PanZoom } from './panzoom.js';
import { t, num, getLang, setLang, LANGS, NAMES, pick, field as L, circa, birth, around, century, span, quote } from './i18n.js';

const $ = s => document.querySelector(s), P = id => DB.by[id], wide = () => innerWidth >= 900;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`, slug = id => id.replace(/_/g, '-'), unslug = s => s.replace(/-/g, '_');
const store = { get: k => { try { return localStorage.getItem('slakten.' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('slakten.' + k, v); } catch {} } };
const S = { view: '', id: 'jakob_t', whole: false, story: null, bio: {}, src: {}, en: false, places: [], trail: [] }, VIEWS = ['start', 'tradet', 'karta', 'berattelser', 'dokument'], OLD = { familjen: 'tradet', rotter: 'alla' };

// ---------- namn, år och släktskap ----------
const full = id => L(P(id), 'n').replace(/^((?:\S+ )+?)'([^']+)' /, (_, a, b) => `${a}${quote(b)} `).replace(/'/g, '’');
const short = id => clean(L(P(id), 'n')).replace(/\s*'[^']*'/g, '').trim();
// "Jón Arason (biskop på Hólar)": det inom parentes får en egen rad under det stora namnet
const note = id => { const m = L(P(id), 'n').match(/\(([^)]+)\)/)?.[1]; return !m ? '' : /^\p{Ll}{2}/u.test(m) ? up1(m) : / /.test(m) || /^f\.|^d\./.test(m) ? m : `(${m})`; };
const era = p => { const m = p.t?.match(/(sent|tidigt|slutet av)?\s*(\d{3,4})-/); return m ? century(+m[2], m[1] ? (m[1] === 'tidigt' ? 'early' : 'late') : '') : ''; };
// Kort årsform. Ett ensamt år säger alltid vad det är: f. 1855, d. 1343, verksam 1793
const yr = p => { if (p.act || (p.bq === 2 && p.d && p.dq !== 2)) return years(p); const b = p.b && p.bq !== 2, d = p.d && p.dq !== 2; return b && d ? `${p.bq ? circa() : ''}${p.b}–${p.d}` : b ? birth(p) : d ? `d. ${p.dq ? circa() : ''}${p.d}` : p.b ? era(p) : ''; };
const years = p => span(L(p, 't')), up1 = s => s && s[0].toUpperCase() + s.slice(1);
const kin = id => L(P(id), 'k'), pplN = n => n === 1 ? t('ppl1') : t('ppl', { n: num(n) });
const PLACE = { Sverige: ['Svíþjóð', 'Sweden'], Norge: ['Noregur', 'Norway'], Danmark: ['Danmörk', 'Denmark'], Storbritannien: ['Bretland', 'United Kingdom'], 'Frankrike & Belgien': ['Frakkland & Belgía', 'France & Belgium'], Tyskland: ['Þýskaland', 'Germany'], 'Södra Europa': ['Suður-Evrópa', 'Southern Europe'], Grönland: ['Grænland', 'Greenland'], Nordamerika: ['Norður-Ameríka', 'North America'], Jerusalem: ['Jerúsalem', 'Jerusalem'], Västfjordarna: ['Vestfirðir', 'Westfjords'], 'Östra Island': ['Austurland', 'East Iceland'] };
const plc = n => pick({ sv: n, is: PLACE[n]?.[0] || n, en: PLACE[n]?.[1] || n });
const rows = ids => `<ul class="rows">${ids.map(id => `<li><button type="button" data-p="${id}"><b>${esc(full(id))}</b><small>${[yr(P(id)), kin(id)].filter(Boolean).map(esc).join(' · ')}</small></button></li>`).join('')}</ul>`;
const pic = (n, big) => `<img src="img/${n}${big ? '' : '-s'}.webp" alt=""${big ? '' : ' loading="lazy"'}>`;
const link = (attr, k, v) => `<button type="button" class="link" ${attr}>${t(k, v)}</button>`, ext = (url, k) => `<a class="link" href="${url}" target="_blank" rel="noopener noreferrer">${t(k)}</a>`;
// Det som syns på första skärmen hämtas direkt, resten när man rullar dit
const soon = e => { for (const i of $(e).querySelectorAll('img[loading]')) if (i.getBoundingClientRect().top < innerHeight * 1.6) i.loading = 'eager'; };
// En bild med titel under, för berättelser och dokument som hör till
const figS = s => `<button type="button" class="fig st" data-story="${s.id}">${pic(s.img)}<small>${t('read')}</small><b>${esc(T(s).t)}</b></button>`;
const figD = d => `<button type="button" class="fig" data-doc="${d.id}">${d.song ? song : `<img src="img/d-${d.id}-s.webp" width="${d.w}" height="${d.h}" alt="" loading="lazy">`}<small>${esc(T(d).y)}</small><b>${esc(T(d).t)}</b></button>`;

// ---------- skal och navigation ----------
const tongues = () => LANGS.map(l => `<button type="button" data-lang="${l}" lang="${l}"${l === getLang() ? ' aria-current="true"' : ''}>${NAMES[l]}</button>`).join('');
const menu = on => { const e = $('.ll'); if (!e || e.hidden === !on) return; e.hidden = !on; $('[data-langs]').setAttribute('aria-expanded', on); };
function shell() {
  const B = v => `<button type="button" data-go="${v}">${ico(v)}<span>${t({ tradet: 'tree', karta: 'map', berattelser: 'stories', dokument: 'docs' }[v])}</span></button>`;
  $('#nav').innerHTML = ['tradet', 'karta', 'berattelser', 'dokument'].map(B).join('') + `<button type="button" data-go="sok" class="so">${t('find')}</button><div class="lang"><button type="button" data-langs aria-expanded="false" aria-label="${t('lang')}: ${NAMES[getLang()]}">${NAMES[getLang()]}${ico('down')}</button><div class="ll" hidden>${tongues()}</div></div>`;
  $('#tabs').innerHTML = ['tradet', 'karta', 'berattelser', 'dokument'].map(B).join(''); $('#q').placeholder = t('sPh'); $('#q').setAttribute('aria-label', t('sPh')); $('#search [data-close]').textContent = t('close'); mark();
}
const mark = () => { const v = S.view === 'story' ? 'berattelser' : S.view; document.querySelectorAll('#top [data-go],#tabs [data-go]').forEach(b => b.dataset.go === v && b.id !== 'brand' ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); };
let hashing = null; const hash = h => { if (location.hash === h) return; hashing = h; try { location.hash = h; } catch {} };
function view(v) {
  stopWalk(); if (v !== 'start') $('#film video')?.pause(); S.view = v; document.body.dataset.view = v; for (const e of document.querySelectorAll('.view')) e.hidden = e.id !== 'v-' + v; $('#search').hidden = true; mark(); scrollTo(0, 0); lift();
}
function route() {
  let h = decodeURIComponent(location.hash.slice(1)); if ('#' + h === hashing) { hashing = null; return; } hashing = null; h = OLD[h] || h;
  if (h.startsWith('d-')) { if (!S.view) go('dokument', true); return openDoc(h.slice(2), true); } if (!$('#doc').hidden) shutDoc(true);
  if (h.startsWith('p-') && P(unslug(h.slice(2)))) return person(unslug(h.slice(2)), { quiet: true });
  if (h.startsWith('s-')) { const s = STORIES.find(x => x.id === h.slice(2)); return s ? story(s.id, true) : go('berattelser', true); }
  if (h === 'alla') return whole(true); if (h === 'filmen') { go('start', true); return toFilm('auto'); } go(VIEWS.includes(h) ? h : 'start', true);
}
function go(v, quiet) {
  if (v === 'sok') return openSearch(); if (v === 'alla') return whole(quiet); if (v === 'tradet') return person(S.id, { quiet }); view(v); if (!quiet) hash('#' + v);
  if (v === 'start') start(); if (v === 'berattelser') index(); if (v === 'dokument') gallery(); if (v === 'karta') showMap(); lift();
}
const lift = () => { const c = $('#top').classList; c.toggle('line', scrollY > 6 && !['karta'].includes(S.view)); c.toggle('bare', S.view === 'start' && scrollY < 90); }; addEventListener('scroll', lift, { passive: true });

// ---------- start ----------
function start() {
  const F = (v, k, p, img) => `<button type="button" class="feat" data-go="${v}">${pic(img)}<h2>${t(k)}</h2><p>${t(p)}</p></button>`, pick = ['hvalsey', 'juldagen', 'lavan'].map(i => STORIES.find(s => s.id === i));
  const C = (a, b) => `<button type="button" class="open" data-p="${a}">${esc(t('pair', { a: trunkName(a), b: trunkName(b) }))}</button>`, sect = (k, go, body) => `<section class="band"><div class="bar"><h2>${t(k)}</h2><button type="button" class="link" data-go="${go}">${t('seeAll')}</button></div>${body}</section>`;
  $('#v-start').innerHTML = `<div class="home"><div class="ht"><h1>Jakob <i>&amp;</i> Arnþór</h1><p>${t('heroP')}</p></div><div class="opens">${C('jakob_t', 'ragnheidur_j')}${C('arnthor_g', 'maria_h')}<button type="button" class="open" data-film>${t('seeFilm')}</button></div><picture><source media="(max-width:700px)" srcset="img/hero-m.webp"><img src="img/hero.webp" alt="" fetchpriority="high"></picture></div>
  <section class="film" id="film"><div class="fp"><button type="button" data-play><img src="img/film.webp" width="1600" height="900" alt=""><span>${ico('play')}${t('playFilm')}</span></button></div><div class="ft"><h2>${t('film')}</h2><p>${t('filmP')}</p></div></section>
  <div class="band two">${F('karta', 'map', 'mapP', 'map')}${F('alla', 'all', 'allC', 'tree')}</div>
  ${sect('docs', 'dokument', `<div class="docs row">${['islendingabok', 'nottin', 'islandia', 'gudbrandur'].map(i => sheet(DOCS.find(d => d.id === i), true)).join('')}</div>`)}
  ${sect('stories', 'berattelser', `<div class="grid">${pick.map(tile).join('')}</div>`)}${foot()}`; soon('#v-start');
}
const FILM = ['film/alla-leid-hingad-1080.mp4', 'film/alla-leid-hingad-720.mp4'], calmly = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
function toFilm(how = calmly()) { const e = $('#film'); if (!e) return; const f = e.querySelector('.fp').getBoundingClientRect(), H = innerHeight, h = $('#top').offsetHeight; scrollTo({ top: scrollY + f.top - Math.max(h + 12, (H + h - f.height) / 2), behavior: how }); }
function playFilm() { // filmen hämtas först när någon trycker; den skarpare filen där den går att spela, annars den vanliga
  const e = $('#film .fp'), on = e.querySelector('video'); if (on) { on.play().catch(() => {}); return toFilm(); } const v = document.createElement('video'); Object.assign(v, { controls: true, playsInline: true, preload: 'auto', poster: 'img/film.webp' }); v.setAttribute('aria-label', t('film'));
  v.innerHTML = `<source src="${FILM[0]}" type='video/mp4; codecs="hvc1.1.6.L123.B0, mp4a.40.2"'><source src="${FILM[1]}" type="video/mp4">`;
  v.lastChild.onerror = async () => { try { const b = await (await fetch(FILM[1])).blob(); v.src = URL.createObjectURL(b); await v.play(); } catch (x) { console.error(x); } };
  e.replaceChildren(v); v.play().catch(() => {}); v.focus({ preventScroll: true }); toFilm();
}
const foot = () => { const s = S.src[getLang()] || S.src.sv; return `<footer><div class="band"><p class="fb">Jakob &amp; Arnþór</p><div class="fl">${tongues()}<a href="https://uknowbenji.github.io/slaktarkiv/jakob-arnthor/" target="_blank" rel="noopener">${t('poster')}</a></div><details><summary>${t('src')}</summary><p>${esc(s?.intro)}</p><ul>${(s?.items || []).map(i => `<li><a href="${esc(i.url)}" target="_blank" rel="noopener noreferrer">${esc(i.name)}</a> <small>${esc(i.scope)}</small></li>`).join('')}</ul></details><details><summary>${t('pics')}</summary><ul>${CREDITS.map(([, w, a, l, f, at = 'Wikimedia Commons']) => `<li><a href="${f.startsWith('http') ? f : `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replace(/ /g, '_'))}`}" target="_blank" rel="noopener noreferrer">${esc(word(w))}</a> <small>${esc(a)}, ${esc(l)}, ${esc(at)}</small></li>`).join('')}<li>${t('land')} <small>Copernicus DEM, Sentinel-2</small></li></ul></details><details><summary>${t('film')}</summary><ul>${FILMED.map(([w, a, l, u]) => `<li><a href="${u}" target="_blank" rel="noopener noreferrer">${esc(word(w))}</a> <small>${esc(a)}, ${esc(l)}</small></li>`).join('')}</ul></details></div></footer>`; };

// ---------- berättelser ----------
const T = pick, word = x => x?.sv ? pick(x) : x, when = s => s.id === 'egill' ? pick({ sv: '900-talet', is: '10. öld', en: '900s' }) : ['sogn', 'audur'].includes(s.id) ? up1(around(s.y)) : s.y;
const tile = s => `<button type="button" class="tile" data-story="${s.id}">${pic(s.img)}<small>${when(s)}</small><h3>${esc(T(s).t)}</h3><p>${esc(T(s).l)}</p></button>`;
function index() { $('#v-berattelser').innerHTML = `<div class="band top"><h1>${t('stories')}</h1><p class="lead">${t('storP')}</p><div class="grid ix">${[...STORIES].sort((a, b) => a.y - b.y).map(tile).join('')}</div></div>${foot()}`; soon('#v-berattelser'); }
function story(id, quiet) {
  const so = [...STORIES].sort((a, b) => a.y - b.y), i = so.findIndex(s => s.id === id), s = so[i], x = T(s), n = so[(i + 1) % so.length]; view('story'); S.story = id; if (!quiet) hash('#s-' + id);
  $('#v-story').innerHTML = `<article class="read"><div class="pi">${pic(s.img, true)}${x.c ? `<p class="cap">${esc(x.c)}</p>` : ''}</div><header><small>${when(s)}</small><h1>${esc(x.t)}</h1><p class="lead">${esc(x.l)}</p></header>
  <div class="prose">${x.p.map(p => `<p>${esc(p)}</p>`).join('')}</div><div class="wh"><h2>${t('inStory')}</h2>${rows(s.who)}<p class="acts">${link(`data-map="${esc(s.at)}"`, 'onMap')}</p>${docsIn(DOCS.filter(d => d.story === s.id))}</div></article>
  <button type="button" class="nxt" data-story="${n.id}">${pic(n.img)}<span><small>${t('next')}</small><b>${esc(T(n).t)}</b></span></button>${foot()}`; lift();
}

// ---------- dokument ----------
const song = `<span class="song"><b>${VERSE.map(x => `<i>${esc(x)}</i>`).join('')}</b></span>`;
const sheet = (d, now) => `<button type="button" class="dk" data-doc="${d.id}"><span class="dp">${d.song ? song : `<img src="img/d-${d.id}-s.webp" width="${d.w}" height="${d.h}" alt=""${now === true ? '' : ' loading="lazy"'}>`}</span><small>${esc(T(d).y)}</small><b>${esc(T(d).t)}</b></button>`;
function gallery() { $('#v-dokument').innerHTML = `<div class="band top"><h1>${t('docs')}</h1><p class="lead">${t('docP')}</p><div class="docs">${DOCS.map(d => sheet(d)).join('')}</div></div>${foot()}`; soon('#v-dokument'); }
const docsIn = L => L.length ? `<h2>${t('docs')}</h2><div class="figs">${L.map(figD).join('')}</div>` : '';
let dz;
function openDoc(id, quiet) {
  const i = DOCS.findIndex(d => d.id === id), d = DOCS[i], e = $('#doc'); if (!d) return; const x = T(d), was = !e.hidden, L = DOCS.length; if (!was) { S.from = quiet ? '#dokument' : location.hash || '#start'; S.focus = document.activeElement; } S.doc = id; e.hidden = false; document.body.classList.add('lock'); if (!quiet) hash('#d-' + id);
  const st = d.story && STORIES.find(s => s.id === d.story);
  e.innerHTML = `<div class="ds"><div class="dz${d.song ? ' s' : ''}">${d.song ? `<div class="vers"><p>${VERSE.map(esc).join('<br>')}</p>${ext(d.song, 'listen')}</div>` : `<div class="dl"><div class="df" style="--r:${d.w / d.h}"><img src="img/d-${d.id}.webp" alt="${esc(x.t)}" draggable="false" style="background-image:url(img/d-${d.id}-s.webp)">${(d.hi || []).map(h => `<i class="hi" style="left:${h[0] * 100}%;top:${h[1] * 100}%;width:${h[2] * 100}%;height:${h[3] * 100}%"></i>`).join('')}</div></div>`}</div>
  <div class="dn"><button type="button" data-doc="${DOCS[(i + L - 1) % L].id}" aria-label="${t('prevD')}">${ico('back')}</button><span>${i + 1} / ${L}</span><button type="button" data-doc="${DOCS[(i + 1) % L].id}" aria-label="${t('nextD')}">${ico('next')}</button>${d.song ? '' : `<button type="button" class="zb" data-dz>${t('zin')}</button>`}</div></div>
  <article class="di"><small>${esc(x.y)}</small><h1>${esc(x.t)}</h1>${x.p.map(p => `<p>${esc(p)}</p>`).join('')}
  ${x.q || x.qt ? `<div class="qu"><h2>${t(d.song ? 'inOwn' : 'says')}</h2>${x.q ? `<p class="q">${esc(x.q)}</p>` : ''}<p>${esc(x.qt)}</p>${d.hi ? `${link('data-hi', 'line')}` : ''}</div>` : ''}
  ${d.who.length ? `<h2>${t('inTree')}</h2>${rows(d.who)}` : ''}${d.live ? `<p class="acts">${link(`data-lived="${d.live}"`, 'whoThen', { y: d.live })}</p>` : ''}
  ${st ? `<div class="figs">${figS(st)}</div>` : ''}
  ${d.f ? `<p class="fr">${t('pic1')}: <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(d.f.replace(/ /g, '_'))}" target="_blank" rel="noopener noreferrer">${esc([word(d.a), 'Wikimedia Commons'].filter(Boolean).join(', '))}</a>, ${esc(d.l)}</p>` : ''}</article>
  <button type="button" class="x" data-docx>${ico('x')}<span>${t('close')}</span></button>`; e.scrollTop = 0; $('#doc .di').scrollTop = 0; dz = null; const z = $('#doc .dl');
  if (z) { const el = $('#doc .dz'); dz = new PanZoom(el, { min: 1, max: 9, tap: p => dz.k > 1.05 ? dz.to({ x: 0, y: 0, k: 1 }) : dz.to({ k: 2.6, at: p }), draw: () => { const W = el.clientWidth, H = el.clientHeight; dz.x = Math.max(W * (1 - dz.k), Math.min(0, dz.x)); dz.y = Math.max(H * (1 - dz.k), Math.min(0, dz.y)); z.style.transform = `translate(${dz.x}px,${dz.y}px) scale(${dz.k})`; el.classList.toggle('in', dz.k > 1.05); const b = $('#doc [data-dz]'); if (b) b.textContent = t(dz.k > 1.05 ? 'zout' : 'zin'); } }); globalThis.__dz = dz; }
  if (!was) $('#doc [data-docx]').focus({ preventScroll: true });
}
function hiDoc() { const d = DOCS.find(d => d.id === S.doc), el = $('#doc .dz'), f = $('#doc .df'); if (!dz || !d.hi) return; const h = d.hi[0], W = el.clientWidth, H = el.clientHeight, k = Math.min(6, W * .9 / (h[2] * f.offsetWidth)), cx = f.offsetLeft + (h[0] + h[2] / 2) * f.offsetWidth, cy = f.offsetTop + (h[1] + h[3]) * f.offsetHeight; dz.to({ x: W / 2 - cx * k, y: H / 2 - cy * k, k }, 1100); if (!wide()) $('#doc').scrollTo({ top: 0, behavior: 'smooth' }); }
function shutDoc(quiet) { $('#doc').hidden = true; $('#doc').innerHTML = ''; dz = null; document.body.classList.remove('lock'); if (!quiet) { hash(S.from || '#dokument'); S.focus?.focus?.({ preventScroll: true }); } }

// ---------- trädet ----------
let tree, rings; const segs = () => { $('#seg').innerHTML = `<button type="button" data-one aria-pressed="${!S.whole}">${t('one')}</button><button type="button" data-all aria-pressed="${S.whole}">${t('all')}</button>`; };
function person(id, o = {}) { // S.trail minns vägen hit, så att raden ovanför trädet alltid leder tillbaka
  const same = S.view === 'tradet' && !S.whole, T0 = S.trail; if (!o.walk) { if (!same) S.trail = S.view === 'karta' ? ['@karta'] : S.view === 'story' ? ['@s-' + S.story] : []; else if (S.id !== id) T0.at(-1) === id ? T0.pop() : T0.push(S.id); } if (!same) view('tradet'); else if (!o.walk) stopWalk(); $('#search').hidden = true; S.id = id; S.whole = false; $('#person').hidden = false; $('#whole').hidden = true; segs(); if (!o.quiet) hash('#p-' + slug(id));
  tree ||= new Tree($('#tree'), { name: (i, r) => esc(r === 'me' ? full(i).replace(/\s*\([^)]*\)/, '') : short(i)), years: (p, r, via) => r === 'me' ? [note(p.id), years(p) || yr(p)].filter(Boolean).map(esc).join('<br>') : [`<span>${esc(up1(role(p, r, via)))}</span>`, yr(p) && `<span>${esc(yr(p))}</span>`].filter(Boolean).join('<i>, </i>') }); globalThis.__tree = tree;
  $('#who').textContent = full(id); hop(); tree.show(id, { quick: !same || o.still, dir: o.dir }); about(id); if (innerHeight < 520) scrollTo({ top: tree.top(id) - 86, behavior: same ? 'smooth' : 'auto' }); else if (same && !o.walk && scrollY > 40) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
// Släktordet under varje namn, sett från personen i mitten: farfar, mor, partner, dotter
const ROLE = { pam: ['far', 'faðir', 'father'], paf: ['mor', 'móðir', 'mother'], gpmm: ['farfar', 'föðurafi', 'grandfather'], gpmf: ['farmor', 'föðuramma', 'grandmother'], gpfm: ['morfar', 'móðurafi', 'grandfather'], gpff: ['mormor', 'móðuramma', 'grandmother'], kidm: ['son', 'sonur', 'son'], kidf: ['dotter', 'dóttir', 'daughter'], mate: ['partner', 'maki', 'partner'], wedm: ['make', 'eiginmaður', 'husband'], wedf: ['maka', 'eiginkona', 'wife'] };
const role = (p, r, via) => ROLE[r === 'mate' ? (TRUNK.includes(p.id) ? 'wed' + p.x : 'mate') : r + (r === 'gp' ? P(via).x : '') + p.x][LANGS.indexOf(getLang())];
// En rad ovanför trädet: först ett tips, sedan alltid vägen tillbaka
function hop() { const b = S.trail.at(-1); $('#hop').innerHTML = b ? `<button type="button" class="link" data-back>${ico('back')}${esc(b === '@karta' ? t('backMap') : b[0] === '@' ? t('backSt') : t('backTo', { x: trunkName(b) || given(b) }))}</button>` : `<span>${t('tapT')}</span>`; }
function goBack() { const b = S.trail.at(-1); if (!b) return; if (b === '@karta') return go('karta'); if (b[0] === '@') return story(b.slice(3)); person(b); }
function sibs(id) { const p = P(id), m = new Map(); for (const q of p.p) for (const c of P(q).c) if (c !== id) m.set(c, (m.get(c) || 0) + 1); return [...m].map(([c, n]) => ({ c, half: p.p.length === 2 && P(c).p.length === 2 && n === 1 })).sort((a, b) => (P(a.c).y ?? 0) - (P(b.c).y ?? 0)); }
function linked(txt, id) { // gör närståendes namn i texten tryckbara
  const p = P(id), near = [...new Set([...p.p, ...p.s, ...p.c, ...sibs(id).map(s => s.c)])]; let h = esc(txt); const done = [];
  for (const n of near.sort((a, b) => short(b).length - short(a).length)) { const c = clean(L(P(n), 'n')); for (const v of [c, c.replace(/'([^']+)'/, (_, x) => quote(x)), short(n)]) { const e = esc(v), i = h.indexOf(e); if (i < 0 || v.length < 6) continue; done.push(`<a href="#p-${slug(n)}" data-p="${n}">${e}</a>`); h = h.slice(0, i) + `\u0001${done.length - 1}\u0002` + h.slice(i + e.length); break; } }
  return h.replace(/\u0001(\d+)\u0002/g, (_, i) => done[i]);
}
// Långa texter delas i stycken vid meningsslut, så att de går att läsa i lugn och ro
function paras(txt) { const out = []; let p = ''; for (const m of txt.split(/(?<=\p{Ll}{3}[)”“’']?[.!?]) (?=\p{Lu})/u)) { p += (p && ' ') + m; if (p.length > 380) { out.push(p); p = ''; } } if (p) p.length < 140 && out.length ? out[out.length - 1] += ' ' + p : out.push(p); return out; }
const curl = h => h.replace(/(^|[\s(>])&#39;([^<]{1,90}?)&#39;(?=[\s.,;:)<]|$)/g, (_, a, b) => a + quote(b)).replace(/&#39;/g, '’');
function about(id) {
  const p = P(id), si = sibs(id), bio = S.bio[getLang()]?.[id], st = storyOf(id), docs = docsOf(id), old = oldest(id), age = p.b && p.d && !p.bq && !p.dq ? p.d - p.b - (p.bd && p.dd && (p.dd[0] < p.bd[0] || (p.dd[0] === p.bd[0] && p.dd[1] < p.bd[1])) ? 1 : 0) : null;
  let way = ''; if (!TRUNK.includes(id)) { const { from, r, anc } = tieOf(id), ch = [...r.chain].reverse(), w = anc.reduce((s, [a]) => s + ways(a).get(id), 0); if (ch.length > 2) way = `<details><summary>${esc(t('wayS', { x: trunkName(from) }))}</summary>${w > 1 ? `<p class="mute">${t('ways', { n: w })}</p>` : ''}<ol class="way">${ch.map(c => `<li><button type="button" data-p="${c}"><b>${esc(short(c))}</b><small>${esc(yr(P(c)))}</small></button></li>`).join('')}</ol></details>`; }
  const facts = [p.l && esc(L(p, 'l').replace(/ \/ /g, ', ')), years(p) ? age > 0 && esc(up1(t('turned', { n: age }))) : esc(t('unk'))].filter(Boolean);
  const face = docs.find(d => d.face && d.who[0] === id), lead = face ? figD(face) : st ? figS(st) : docs[0] ? figD(docs[0]) : '', rest = docs.filter(d => d !== face && (face || st || d !== docs[0])), more = (face && st ? figS(st) : '') + rest.map(figD).join('');
  $('#about').innerHTML = `<div class="side">${lead}</div>
  <div class="facts">${TRUNK.includes(id) ? '' : `<p class="kin">${esc(kin(id))}</p>`}${facts.map(x => `<p>${x}</p>`).join('')}${[old && old !== id ? link('data-walk', 'walk') : '', p.g ? link(`data-map="${esc(p.g)}"`, 'onMap') : '', id === 'rim' ? ext('https://uknowbenji.github.io/slaktarkiv/wall-gleneus-yazidi/', 'ownTree') : ''].filter(Boolean).map(x => `<p>${x}</p>`).join('')}</div>
  <div class="text">${bio ? `<div class="bio">${paras(bio).map(x => `<p>${curl(linked(x, id))}</p>`).join('')}</div>` : ''}
  ${si.length ? `<h2>${t('sibs')}</h2><ul class="rows two">${si.map(s => `<li><button type="button" data-p="${s.c}"><b>${esc(full(s.c))}</b><small>${[yr(P(s.c)), s.half ? t('half') : ''].filter(Boolean).map(esc).join(', ')}</small></button></li>`).join('')}</ul>` : ''}${way}${more ? `<h2>${t(rest.length ? 'docs' : 'stories')}</h2><div class="figs">${more}</div>` : ''}</div>`; $('#pfoot').innerHTML = foot(); soon('#about');
}
// Gå bakåt av sig själv, en generation i taget
let W = null;
function startWalk() { const from = S.id, to = oldest(from); if (!to) return; const path = climb(from, to); W = { from, path, i: 0 }; document.body.classList.add('walking'); $('#walk').hidden = false; scrollTo(0, 0); const step = () => { if (!W) return; W.i++; const id = path[W.i]; person(id, { walk: true, dir: 1, quiet: true }); walkBar(); if (W.i < path.length - 1) W.t = setTimeout(step, W.i < 3 ? 1500 : 1050); else W.t = setTimeout(endWalk, 1200); }; walkBar(); W.t = setTimeout(step, 700); }
function walkBar() { const p = P(W.path[W.i]); $('#walk').innerHTML = `<div><b>${p.b && p.bq !== 2 ? p.b : Math.round(p.y / 10) * 10}</b><span>${W.i === 1 ? t('gen1') : t('gen', { n: W.i })}</span></div>${`<button type="button" class="link" data-halt>${ico('pause')}${t('stop')}</button>`}`; }
function endWalk() { const a = W.path[0], b = W.path[W.path.length - 1]; document.body.classList.remove('walking'); $('#walk').classList.add('end'); $('#walk').innerHTML = `<div><b>${t('endH')}</b><span>${t('endP', { n: W.path.length - 1, y: num(Math.round(((P(a).b || P(a).y) - (P(b).b || P(b).y)) / 10) * 10), x: esc(trunkName(a) || given(a)) })}</span></div>${link(`data-p="${a}"`, 'homeTo', { x: esc(trunkName(a) || given(a)) })}`; hash('#p-' + slug(b)); }
function stopWalk() { if (!W) return; clearTimeout(W.t); const id = W.path[W.i]; W = null; document.body.classList.remove('walking'); $('#walk').hidden = true; $('#walk').className = ''; if (S.view === 'tradet' && !S.whole) hash('#p-' + slug(id)); }

// ---------- hela släkten ----------
function whole(quiet) {
  if (S.view !== 'tradet') view('tradet'); else stopWalk(); S.whole = true; $('#person').hidden = true; $('#whole').hidden = false; segs(); if (!quiet) hash('#alla'); scrollTo(0, 0);
  const first = !rings; if (first) { rings = new Rings($('#rings'), { pick: id => id && person(id), hover: cap, depth: dial }); globalThis.__rings = rings; rings.setRoot(null); }
  $('#rings').setAttribute('aria-label', t('ringsA')); cap.id = undefined; cap(null); inset(); rings.resize(); const m = rings.max; $('#dial').innerHTML = `<div class="rd"><b id="dg"></b><span id="dy"></span></div><input id="depth" type="range" min="1" max="${m}" step=".05" aria-label="${t('all')}"><div class="ends"><button type="button" data-depth="${wide() ? 5 : 3}">${t('near')}</button><button type="button" data-depth="${m}">${t('far', { y: 765 })}</button></div>`;
  $('#depth').oninput = e => rings.setDepth(+e.target.value); $('#depth').onchange = e => rings.setDepth(Math.round(+e.target.value), 180); if (first) { rings.D = 1; rings.place(); rings.setDepth(wide() ? 6 : 3, 1300); } else dial(rings.D);
}
function cap(id) { if (cap.id === id && $('#rcap').innerHTML) return; cap.id = id; const p = id && P(id); $('#rcap').innerHTML = p ? `<h2>${esc(short(id))}</h2><p>${esc([yr(p), kin(id)].filter(Boolean).join(' · '))}</p>` : `<h2>${t('all')}</h2><p>${t('allP')}</p>`; }
function dial(D) { const e = $('#depth'); if (!e) return; const d = Math.round(D); if (document.activeElement !== e || Math.abs(e.value - D) > .6) e.value = D; e.style.setProperty('--p', (D - 1) / (rings.max - 1) * 100 + '%'); const seen = new Set(); for (const n of rings.anc) if (n.d > 1 && n.d <= d) seen.add(n.id); $('#dg').textContent = rings.year[d] ? t('about', { y: Math.round(rings.year[d] / 10) * 10 }) : ''; $('#dy').textContent = t('anc', { n: num(seen.size) }); }
function inset() { const w = wide(), low = innerHeight < 520; if (rings) rings.inset = low ? { t: 64, l: 270, r: 14, b: 74 } : w ? { t: 84, l: 14, r: 14, b: 158 } : { t: 208, l: 8, r: 8, b: 196 }; if (rings) { const a = $('#rcap').getBoundingClientRect(), b = $('#seg').getBoundingClientRect(); rings.no = w && !low && a.width && b.width ? [{ left: 1, x: a.right + 12, y: a.bottom + 8 }, { x: b.left - 12, y: b.bottom - 10 }] : null; } if (map) { const op = !$('#place').hidden; const a = $('#mhead').getBoundingClientRect().bottom, b = innerHeight - $('#mtime').getBoundingClientRect().top; map.inset = { t: Math.max(62, a) + (w ? 14 : 8), l: 0, r: op && (w || low) ? 400 : 0, b: op && !w && !low ? Math.round(innerHeight * .56) : Math.max(60, b) + (w ? 14 : 8) }; $('#v-karta').style.setProperty('--dial', Math.max(60, b) + 'px'); } }

// ---------- kartan ----------
let map, playing = 0;
async function showMap() {
  const V = $('#v-karta'); $('#over').setAttribute('aria-label', t('mapA'));
  if (!map) { map = new IceMap($('#over'), S.places, DB.list, { pick: n => n ? openPlace(n) : closePlace(), name: plc, move: () => $('#mhint').classList.add('off'), drawn: () => { const e = $('#mhome'); if (e.hidden === map.far) { e.hidden = !map.far; $('#mhint').classList.add('off'); } } }); globalThis.__map = map; }
  const head = () => { const ab = S.places.filter(p => !p.lat && map.out[p.n]).map(p => [p.n, map.out[p.n]]).sort((a, b) => b[1] - a[1]); $('#mhead').innerHTML = `<span>${t('abroad')}</span>${ab.map(([n, k]) => `<button type="button" data-place="${esc(n)}">${esc(plc(n))} <small>${k}</small></button>`).join('')}`; }; head();
  $('#mhint').textContent = t('hintM'); $('#mbtn').innerHTML = `<button type="button" data-z="1.7" aria-label="${t('nearer')}">${ico('plus')}</button><button type="button" data-z=".59" aria-label="${t('farther')}">${ico('minus')}</button>`; $('#mhome').textContent = t('whole');
  $('#mtime').innerHTML = `<button type="button" id="play" aria-label="${t('play')}">${ico('play')}</button><div class="gr"><div class="rd"><b id="my"></b><span id="mn"></span></div><input id="mt" type="range" min="860" max="2026" step="1" value="${map.T ?? 2026}" aria-label="${t('play')}"></div><button type="button" class="tx" id="mall">${t('allT')}</button>`;
  const show = () => { const T = map.T; $('#my').textContent = T == null ? t('allT') : t('year', { y: T }); $('#mn').textContent = pplN(map.total); $('#mall').hidden = T == null; $('#mt').style.setProperty('--p', ((T ?? 2026) - 860) / 1166 * 100 + '%'); head(); if (!$('#place').hidden && S.place) openPlace(S.place, true); }, stop = () => { clearInterval(playing); playing = 0; if ($('#play')) $('#play').innerHTML = ico('play'); };
  $('#mt').oninput = e => { stop(); map.set(+e.target.value); show(); }; $('#mall').onclick = () => { stop(); map.set(null); $('#mt').value = 2026; show(); };
  $('#play').onclick = () => { if (playing) return stop(); closePlace(); if (map.T == null || map.T >= 2020) map.set(860); if (map.far) map.whole(); $('#play').innerHTML = ico('pause'); playing = setInterval(() => { const T = map.T + 3; if (S.view !== 'karta') return stop(); if (T >= 2026) { map.set(2026); show(); return stop(); } map.set(T); $('#mt').value = T; show(); }, 50); };
  show(); inset(); map.resize(); if (map.ready) return; V.classList.add('wait');
  try { await map.load(); V.classList.remove('wait'); map.resize(); if (S.goal) focus(S.goal); } catch (e) { console.error(e); V.classList.remove('wait'); V.classList.add('nomap'); const c = map.pl.filter(p => p.k).sort((a, b) => b.k - a.k); S.goal = null; $('#place').hidden = false; $('#place').innerHTML = `<div class="pb"><h2>${t('map')}</h2><p class="mute">${t('noMap')}</p><ul class="rows">${c.map(p => `<li><button type="button" data-place="${esc(p.n)}"><b>${esc(plc(p.n))}</b><small>${pplN(p.k)}</small></button></li>`).join('')}</ul></div>`; }
}
function focus(n) { S.goal = null; openPlace(n); if (map.by[n]) map.focus(n, 3); }
function toMap(n) { S.goal = n; const r = map?.ready; go('karta'); if (map.T != null) { map.set(null); showMap(); } if (r) focus(n); }
function openPlace(n, keep) {
  const who = DB.list.filter(p => p.g === n && (!map || map.T == null || IceMap.alive(p, map.T))).sort((a, b) => (b.y ?? 0) - (a.y ?? 0)), y = who.map(p => p.y).filter(Boolean), e = $('#place'), was = e.hidden; S.place = n; map.sel = map.by[n] ? n : null; e.hidden = false; const st = STORIES.find(s => s.at === n), sc = keep && e.querySelector('.pb')?.scrollTop;
  e.innerHTML = `<button type="button" class="x" data-shut aria-label="${t('close')}">${ico('x')}</button><div class="pb"><h2>${esc(plc(n))}</h2><p class="mute">${pplN(who.length)}${y.length ? `, ${[...new Set([Math.min(...y), Math.max(...y)])].join('–')}` : ''}. ${t('approx')}</p>${st ? figS(st) : ''}${rows(who.map(p => p.id))}</div>`; if (keep) e.querySelector('.pb').scrollTop = sc; inset(); if (was && !keep && map.by[n] && map.ready) map.focus(n, map.home().k * 1.7); else map.need();
}
function closePlace() { if ($('#place').hidden) return; $('#place').hidden = true; S.place = null; map.sel = null; inset(); if (map.ready && map.pz.k < map.home().k * 2.4) map.whole(); else map.need(); }

// ---------- sök ----------
const FOLD = { þ: 'th', ð: 'd', æ: 'ae', ø: 'o', ß: 'ss' }, norm = s => (s || '').toLowerCase().replace(/[þðæøß]/g, c => FOLD[c]).normalize('NFD').replace(/[\u0300-\u036f'’‘“”„"]/g, ''); let idx = null, before = null;
const words = () => idx ||= DB.list.map(p => ({ p, n: ' ' + norm([p.n, p.ni, p.ne].filter(Boolean).join(' ')), l: ' ' + norm([p.l, p.g, getLang() === 'sv' ? '' : L(p, 'l'), plc(p.g || '')].join(' ')) }));
function openSearch(q = '') { before = document.activeElement; stopWalk(); $('#search').hidden = false; document.body.classList.add('lock'); const e = $('#q'); e.value = q; e.focus(); search(q); }
function closeSearch() { $('#search').hidden = true; document.body.classList.remove('lock'); before?.focus?.({ preventScroll: true }); }
function search(raw) {
  const q = norm(raw).trim(), out = $('#hits'); if (!q) { out.innerHTML = `<h3>${t('start4')}</h3>${rows([...TRUNK, 'birgir', 'asta'])}<h3>${t('tryT')}</h3><div class="chips">${['Snorri', 'Guðrún', 'Akureyri', 'Flatey', 'Stockholm', '1783'].map(x => `<button type="button" data-q="${x}">${x}</button>`).join('')}</div>`; return; }
  const w = q.split(/\s+/), Y = /^\d{3,4}$/.test(q) ? +q : 0, sc = []; for (const x of words()) { let s = 0; for (const k of w) { const a = x.n.startsWith(' ' + k) ? 9 : x.n.includes(' ' + k) ? 7 : k.length > 2 && x.n.includes(k) ? 3 : x.l.includes(' ' + k) ? 2.5 : 0; if (!a) { s = 0; break; } s += a; } if (s) sc.push([s + (x.p.hl ? 1.2 : 0) + ((x.p.y || 0) / 1000) + (TRUNK.includes(x.p.id) ? 3 : 0), x.p.id]); }
  sc.sort((a, b) => b[0] - a[0]); const ids = sc.map(x => x[1]), seen = new Set(ids), pl = S.places.filter(p => (' ' + norm(p.n + ' ' + plc(p.n))).includes(' ' + q)).slice(0, 4), st = STORIES.filter(s => q.length > 2 && norm(T(s).t + ' ' + T(s).l + ' ' + T(s).p.join(' ')).includes(q)).slice(0, 3);
  const tx = q.length > 3 && !Y ? DB.list.filter(p => !seen.has(p.id) && norm(S.bio[getLang()]?.[p.id]).includes(q)).slice(0, 10).map(p => p.id) : [], alive = Y > 760 && Y < 2030 ? DB.list.filter(p => p.b && p.bq !== 2 && (p.d || living(p)) && p.b <= Y && (p.d || 2100) >= Y).sort((a, b) => !!b.hl - !!a.hl || a.b - b.b) : [];
  out.innerHTML = (alive.length ? `<h3>${t('hitY', { y: Y })} <small>${alive.length}</small></h3>${rows(alive.slice(0, 40).map(p => p.id))}` : '') + (pl.length ? `<h3>${t('hitL')}</h3><div class="chips">${pl.map(p => `<button type="button" data-map="${esc(p.n)}">${esc(plc(p.n))}</button>`).join('')}</div>` : '') + (ids.length ? `<h3>${t('hitP')} <small>${ids.length}</small></h3>${rows(ids.slice(0, 40))}` : '') + (st.length ? `<h3>${t('hitS')}</h3><ul class="rows">${st.map(s => `<li><button type="button" data-story="${s.id}"><b>${esc(T(s).t)}</b><small>${when(s)}</small></button></li>`).join('')}</ul>` : '') + (tx.length ? `<h3>${t('hitB')}</h3>${rows(tx)}` : '') || `<p class="mute none">${t('none')}</p>`; out.scrollTop = 0;
}

// ---------- händelser ----------
document.addEventListener('click', async ev => {
  const b = ev.target.closest('button,a[data-p]'); if (!b || !('langs' in b.dataset)) menu(false); if (!b) { if (ev.target.id === 'search') closeSearch(); return; } const d = b.dataset; if (b.tagName === 'A') ev.preventDefault(); if (!$('#search').hidden && (d.p || d.story || d.map)) closeSearch(); if (!$('#doc').hidden && (d.p || d.story)) shutDoc(true);
  if ('langs' in d) menu($('.ll').hidden); else if ('docx' in d) shutDoc(); else if ('hi' in d) hiDoc(); else if ('dz' in d) dz.k > 1.05 ? dz.to({ x: 0, y: 0, k: 1 }) : dz.to({ k: 2.6, at: [$('#doc .dz').clientWidth / 2, $('#doc .dz').clientHeight / 2] }); else if (d.lived) { shutDoc(); openSearch(d.lived); } else if (d.doc) openDoc(d.doc);
  else if ('back' in d) goBack();
  else if (d.go) { if (d.go === 'start' && S.view === 'start') scrollTo({ top: 0, behavior: 'smooth' }); else if (d.go === 'tradet' && S.view === 'tradet' && !S.whole) person('jakob_t'); else go(d.go); }
  else if (d.lang) speak(d.lang);
  else if (d.p) person(d.p); else if (d.story) story(d.story); else if (d.q) { $('#q').value = d.q; search(d.q); }
  else if (d.map) toMap(d.map); else if (d.place) { openPlace(d.place); if (map.by[d.place]) map.focus(d.place, 3); }
  else if ('one' in d) person(S.id); else if ('all' in d) whole(); else if ('walk' in d) startWalk(); else if ('halt' in d) stopWalk();
  else if (d.depth) rings.setDepth(+d.depth, 1600); else if (d.z) map.zoom(+d.z); else if ('home' in d) { closePlace(); map.whole(); } else if ('film' in d || 'play' in d) playFilm(); else if ('shut' in d) closePlace(); else if ('close' in d) closeSearch();
});
$('#q').addEventListener('input', e => search(e.target.value)); $('#q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const f = $('#hits [data-p]'); if (f && e.target.value) f.click(); } });
addEventListener('keydown', e => { if (!$('#doc').hidden && /^Arrow(Left|Right)$/.test(e.key)) { const L = DOCS.length, i = DOCS.findIndex(d => d.id === S.doc); e.preventDefault(); return openDoc(DOCS[(i + (e.key === 'ArrowRight' ? 1 : L - 1)) % L].id); } if (!$('#doc').hidden && e.key !== 'Escape') return; if (e.key === 'Escape') { if ($('.ll') && !$('.ll').hidden) { menu(false); $('[data-langs]').focus(); } else if (!$('#doc').hidden) shutDoc(); else if (!$('#search').hidden) closeSearch(); else if (W) stopWalk(); else closePlace(); } else if ((e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) && !/INPUT/.test(e.target.tagName)) { e.preventDefault(); openSearch(); } else if (S.view === 'tradet' && !S.whole && $('#search').hidden && !e.metaKey && !e.ctrlKey && !e.altKey && !/INPUT|SUMMARY/.test(e.target.tagName)) { const p = P(S.id), n = e.key === 'ArrowUp' ? p.p[0] : e.key === 'ArrowDown' ? p.c[0] : e.key === 'ArrowRight' ? p.s[0] : 0; if (n) { e.preventDefault(); person(n); } } });
addEventListener('hashchange', route); let rz; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { inset(); lift(); if (S.view === 'tradet') S.whole ? rings.resize() : tree?.resize(); if (S.view === 'karta') map?.resize(); }); });
// ---------- språk ----------
const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(`${u} ${r.status}`); return r.json(); });
async function texts(l = getLang()) { // hämtar bara det språk som behövs; det som saknas på engelska visas på svenska
  if (S.src[l]) return; const [st, ppl] = await Promise.all([get(`data/stories-${l}.json`), l === 'en' ? get('data/people-en.json') : null]);
  if (l === 'en') {
    for (const [id, f] of Object.entries(ppl)) if (P(id)) for (const k in f) P(id)[k + 'e'] = f[k];
    for (const p of DB.list) p.ke ??= label(p.id, 'en'); for (const s of STORIES) if (st.stories?.[s.id]) s.en = { ...s.sv, ...st.stories[s.id] }; for (const d of DOCS) if (st.docs?.[d.id]) d.en = { ...d.sv, ...st.docs[d.id] };
    if (!st.sources) await texts('sv');
  }
  S.src[l] = st.sources || S.src.sv; idx = null;
}
async function lives(l = getLang()) { // texterna om varje person är stora, så de kommer efter allt annat
  if (S.bio[l]) return; let bio = await get(`data/bio-${l}.json`); if (l === 'en' && DB.list.some(p => !bio[p.id])) bio = { ...(S.bio.sv || await get('data/bio-sv.json')), ...bio }; S.bio[l] = bio;
  if (l === getLang() && S.view === 'tradet' && !S.whole) about(S.id);
}
async function speak(l) {
  await texts(l); setLang(l); lives(l).catch(console.error); store.set('lang', l); idx = null; try { const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(null, '', u); } } catch {}
  shell(); const y = scrollY; if (S.view === 'story') story(S.story, true); else if (S.view === 'tradet') S.whole ? whole(true) : person(S.id, { quiet: true, still: true }); else go(S.view, true); scrollTo(0, y);
}
// En länk med ?lang=is går först, sedan det man valt förut, sedan webbläsarens språk (isländska och svenska före engelska)
function firstLang() { const q = new URLSearchParams(location.search).get('lang'), own = store.get('lang'), nav = [...(navigator.languages || []), navigator.language || ''].map(x => x.slice(0, 2)); if (LANGS.includes(q)) { if (!own) store.set('lang', q); return q; } return LANGS.includes(own) ? own : nav.includes('is') ? 'is' : nav.includes('sv') || !nav.includes('en') ? 'sv' : 'en'; }
(async () => {
  setLang(firstLang()); $('#load').textContent = t('load');
  try { const [a, b] = await Promise.all([get('data/people.json'), get('data/places.json')]); load(a); S.places = b; try { await texts(); } catch (e) { if (getLang() === 'sv') throw e; console.error(e); setLang('sv'); await texts(); } await Promise.all(['16px Source', '16px Sans'].map(f => document.fonts?.load(f))).catch(() => {}); } catch (e) { $('#load').textContent = t('err'); console.error(e); return; }
  $('#load').remove(); shell(); route(); lives().catch(console.error); $('#top').offsetWidth; document.body.classList.add('ready');
})();
