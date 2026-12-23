// Släktsagan: the family tree as a Christmas gift.
// Plain modules, no build step. Data lives in data/*.json.

import { UI, num, fold } from './i18n.js';
import * as kin from './kin.js';
import { TreeView } from './tree.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const VIEWS = ['start', 'stories', 'timeline', 'cards', 'people', 'tree'];
// pixel sizes of the engravings, so the page keeps its layout while they load
const SCENES = { "borgvik_varmland":[880,520], "broddanes_strandir":[820,390], "egill_borg":[820,396], "flatey_skjalfandi":[820,341], "gottskalk_1510":[820,533], "holar_printing_1584":[880,626], "hrafn_1200":[820,367], "hvalsey_1408":[820,373], "jerusalem_1405":[820,459], "olof_1467":[820,417], "portrait_snorri":[560,561], "reykjahlid_1729":[820,375], "sogn_longship_870":[820,442], "sparlosa_runestone":[880,604], "thingvellir_1000":[820,429], "videy_alftanes_1800":[880,328] };
const TITLES = new Set(['Biskop', 'Biskup', 'Séra', 'Sr.', 'Dr.', 'Síra', 'Sýslumaður', 'Prófastur', 'Hreppstjóri', 'Sjökapten', 'Mad.']);

// Paintings and one photograph, all free works. [width, height, artist, title, year, circa?, collection]
const ART = {
  clouds: [1222, 929, 'John Constable', 'Cloud Study', 1821, 1, 'Yale Center for British Art'],
  sunset: [1280, 782, 'George Inness', 'Landscape, Sunset', '1887–1889', 0, 'Art Institute of Chicago'],
  thingvellir: [1280, 873, 'Þórarinn B. Þorláksson', 'Þingvellir', 1900, 0, ''],
  hekla: [1241, 913, 'Þórarinn B. Þorláksson', 'Hekla úr Laugardal', 1922, 0, ''],
  sumarkvold: [1280, 745, 'Þórarinn B. Þorláksson', 'Sumarkvöld við Reykjavík', 1904, 0, ''],
  forest: [1270, 889, 'Théodore Rousseau', 'Sunset from the Forest of Fontainebleau', 1848, 0, 'National Gallery of Art, Washington'],
  interior: [984, 1150, 'Vilhelm Hammershøi', 'Interiør fra Strandgade 30', 1900, 0, ''],
  vinternatt: [1130, 999, 'Harald Sohlberg', 'Vinternatt i Rondane', 1914, 0, 'Nasjonalmuseet, Oslo'],
  molnet: [1031, 1092, 'Prins Eugen', 'Molnet', 1896, 0, 'Prins Eugens Waldemarsudde'],
  nordkap: [1252, 897, 'Peder Balke', 'The North Cape by Moonlight', 1848, 0, 'The Metropolitan Museum of Art'],
  helgafell: [1180, 884, 'Frederick W. W. Howell', 'Helgafell, Snæfellsnes', 1900, 1, 'Cornell University Library'],
  winter: [1240, 913, 'Caspar David Friedrich', 'Winterlandschaft mit Kirche', 1811, 1, 'National Gallery, London'],
  sogn: [1018, 676, 'Adelsteen Normann', 'Sognefjord', '', 0, ''],
  clouds2: [928, 710, 'Johan Christian Dahl', 'Cloud Study with Sunbeams', 1836, 0, ''],
};
// the order in which paintings turn up beside stories, facts and cards
const ROTA = ['sogn', 'thingvellir', 'sumarkvold', 'hekla', 'forest', 'molnet', 'sunset', 'helgafell', 'clouds2', 'nordkap', 'winter', 'clouds', 'vinternatt'];

const S = {
  lang: 'sv',
  me: null,                       // the reader's own starting point in the tree
  view: 'start',
  people: new Map(),              // id -> record (see build/prepare.py)
  list: [],
  text: { sv: null, is: null },   // id -> { n, d, pl, bio, cap, hl, tn, td }
  stories: null,
  edges: null,
  highlights: [],                 // ids with a headline, oldest first
  dirty: new Set(VIEWS),
  scroll: {},
  fact: { order: [], at: 0 },
  sheet: [],                      // stack of opened people
  showAllFamous: false,
  threadOpen: false,
  filter: { q: '', hl: false },
  storyCat: 'all',
  index: {},                      // per language search index
  tree: null,
};

const store = {
  get(k) { try { return localStorage.getItem('slaktsagan_' + k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem('slaktsagan_' + k) : localStorage.setItem('slaktsagan_' + k, v); } catch { /* private mode: carry on without */ } },
};

const ui = () => UI[S.lang];
const T = id => S.text[S.lang].get(id) || S.text.sv?.get(id) || { n: id, d: '', pl: '', bio: '', cap: '', hl: '' };
const P = id => S.people.get(id);
const genNo = p => 41 - p.g;      // 1 = the oldest generation, 41 = the youngest

/* ───────────── loading ───────────── */

/** Data that the single-file edition carries inside the page itself. */
function inlineJSON(name) {
  const el = document.getElementById('inline:' + name);
  return el ? JSON.parse(el.textContent) : null;
}
const PICTURES = inlineJSON('pictures');
const picture = scene => (PICTURES && PICTURES[scene]) || `img/${scene}.jpg`;
const artFor = n => ROTA[((n % ROTA.length) + ROTA.length) % ROTA.length];
const hash = id => [...String(id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
function artImg(key) {
  const a = ART[key];
  return `<img class="paint" src="${picture('art-' + key)}" width="${a[0]}" height="${a[1]}" alt="" loading="lazy" decoding="async">`;
}
function artCap(key) {
  const a = ART[key], when = a[4] ? (a[5] ? UI[S.lang].gen_around(a[4]) : a[4]) : '';
  return [a[2], a[3], when].filter(Boolean).join(', ');
}
const artBg = key => `background-image:url('${picture('art-' + key)}')`;
/** "[41 generationer]" in the wording becomes small capitals on the page. */
const marked = text => esc(text).replace(/\[(.+?)\]/g, '<span class="uc">$1</span>');
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];

async function getJSON(path) {
  const inline = inlineJSON(path);
  if (inline) return inline;
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

async function loadText(lang) {
  if (S.text[lang]) return;
  const rows = await getJSON(`data/text-${lang}.json`);
  S.text[lang] = new Map(rows.map(r => [r.id, r]));
}

async function boot() {
  const saved = store.get('lang');
  const wantsIcelandic = (navigator.languages || [navigator.language || '']).some(l => /^is\b/i.test(l));
  S.lang = saved === 'is' || saved === 'sv' ? saved : wantsIcelandic ? 'is' : 'sv';
  applyStatic();
  wire();

  try {
    const [people, stories] = await Promise.all([
      getJSON('data/people.json'), getJSON('data/stories.json'),
      loadText(S.lang).catch(() => { S.lang = 'sv'; return loadText('sv'); }),
    ]);
    S.list = people;
    S.people = new Map(people.map(p => [p.id, p]));
    S.stories = stories;
  } catch (err) {
    console.error(err);
    const status = $('#status');
    status.removeAttribute('data-t');
    status.textContent = ui().error;
    return;
  }
  $('#status').hidden = true;

  S.highlights = S.list.filter(p => T(p.id).hl).sort((a, b) => (a.b ?? 9999) - (b.b ?? 9999)).map(p => p.id);
  S.fact.order = shuffle([...S.highlights]);

  const me = store.get('me');
  if (me && S.people.has(me)) S.me = me;

  applyStatic();
  fromHash(true);
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ───────────── language and static wording ───────────── */

function applyStatic() {
  const u = ui();
  document.documentElement.lang = S.lang;
  document.title = u.title;
  for (const el of $$('[data-t]')) el.textContent = u[el.dataset.t];
  for (const el of $$('[data-t-attr]')) {
    for (const pair of el.dataset.tAttr.split(',')) {
      const [attr, key] = pair.split(':');
      el.setAttribute(attr, u[key]);
    }
  }
  for (const b of $$('[data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === S.lang));
  for (const el of $$('[data-art]')) el.style.backgroundImage = `url('${picture('art-' + el.dataset.art)}')`;
  $('#intro-say').innerHTML = marked(u.intro);
  $('#hero-btn').textContent = S.me ? u.cards_draw : u.me_button;
  if (S.text[S.lang]) $('#hero-cap').textContent = T('bjorn_buna').cap;
}

async function setLang(lang) {
  if (lang === S.lang) return;
  try { await loadText(lang); } catch (err) { console.error(err); return; }
  S.lang = lang;
  store.set('lang', lang);
  applyStatic();
  refresh();
  if (S.tree) S.tree.setText(S.text[lang]);
  if (S.sheet.length) renderSheet();
}

function setMe(id) {
  S.me = id;
  S.showAllFamous = false;
  store.set('me', id);
  refresh();
  if (S.tree) { S.tree.setMe(id); S.tree.highlight(null); syncTreeTools(); }
  if (S.sheet.length) renderSheet();
}

/** Redraw the view on screen now, the others when they are next opened. */
function refresh() {
  for (const v of VIEWS) S.dirty.add(v);
  render(S.view);
}

/* ───────────── small pieces of markup ───────────── */

function placeLine(t) { return [t.d, t.pl].filter(Boolean).join(', '); }

function row(id, { tag = '', attr = 'data-person', hl = true } = {}) {
  const t = T(id);
  return `<button type="button" class="row${id === S.me ? ' is-me' : ''}" ${attr}="${id}">
    ${hl && t.hl ? `<span class="row-hl">${esc(t.hl)}</span>` : ''}
    <span class="row-name">${esc(t.n)}</span>
    <span class="meta">${esc(placeLine(t))}</span>
    ${tag ? `<span class="row-tag">${tag}</span>` : ''}
  </button>`;
}

/** The first sentences of a biography, cut at a sentence end where one is near. */
function excerpt(text, max = 240) {
  if (!text || text.length <= max) return text || '';
  let stop = -1;
  for (let i = Math.floor(max * 0.45); i < max; i++) {
    if (text[i] !== '.' || text[i + 1] !== ' ') continue;
    const next = text[i + 2] || '';
    const word = text.slice(Math.max(0, i - 4), i);
    // a full stop after a real word and before a capital letter, not "f." or "ca."
    if (next === next.toUpperCase() && next !== next.toLowerCase() && !/(^|[\s(])\S{0,2}$/.test(word)) stop = i;
  }
  if (stop > 0) return text.slice(0, stop + 1);
  const cut = text.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '') + '…';
}

function relation(id) {
  if (!S.me || !S.people.has(S.me)) return null;
  const k = kin.kinship(S.people, S.me, id);
  if (k.kind === 'none') return null;
  const label = kin.kinLabel(k, ui());
  const lines = k.kind === 'blood' && k.down === 0 ? kin.lineCount(S.people, S.me, id) : 0;
  return { ...k, label, lines };
}

function sceneImg(scene) {
  const [w, h] = SCENES[scene] || [820, 440];
  return `<img class="ink" src="${picture(scene)}" width="${w}" height="${h}" alt="" loading="lazy" decoding="async">`;
}

/* ───────────── START ───────────── */

function renderStart() {
  $('#hero-btn').textContent = S.me ? ui().cards_draw : ui().me_button;
  renderMe();
  renderFact();
  renderNumbers();
  renderYule();
  renderTeaser();
  renderSceneStrip();
  renderStoryStrip();
}

/** A cream page with hairlines at the head and foot, as in a printed spread. */
function leaf(running, body, folio = '') {
  return `<div class="leaf"><p class="running">${esc(running)}</p><div class="leaf-in">${body}</div><p class="folio">${esc(folio)}</p></div>`;
}

function spreadArt(key) {
  return `<figure class="spread-art">${artImg(key)}<figcaption>${esc(artCap(key))}</figcaption></figure>`;
}

const sealMark = cls => `<svg class="seal ${cls}" aria-hidden="true"><use href="#seal"/></svg>`;

function renderMe() {
  const u = ui(), box = $('#me-box');
  const art = spreadArt('thingvellir');
  if (!S.me) {
    box.innerHTML = art + leaf(u.me_title, `
      <h2 class="spaced">${esc(u.pick_title)}</h2>
      <div class="vignette">${sceneImg('thingvellir_1000')}</div>
      <p class="leaf-text center">${esc(u.me_prompt)}</p>
      <p class="leaf-act"><button type="button" class="btn" data-action="pick">${esc(u.me_button)}</button></p>`, 'I');
    return;
  }
  const { dist } = kin.ancestors(S.people, S.me);
  const count = dist.size - 1;
  const desc = kin.descendantCount(S.people, S.me);
  let html = `<h2 class="spaced">${esc(T(S.me).n)}</h2>
    <p class="leaf-sub">${esc(u.me_active)} <button type="button" class="text-btn" data-action="pick">${esc(u.me_change)}</button></p>`;

  if (!count) {
    html += `<p class="leaf-text center">${esc(u.me_none)}</p>`;
    if (desc) html += `<dl class="stats"><div class="stat"><dt>${esc(u.me_descendants)}</dt><dd>${num(desc, S.lang)}</dd></div></dl>`;
    box.innerHTML = art + leaf(u.me_title, html, 'I');
    return;
  }

  let depth = 0, oldest = null;
  for (const [id, d] of dist) {
    if (id === S.me) continue;
    depth = Math.max(depth, d);
    const p = P(id);
    if (p.b && (!oldest || p.b < P(oldest).b)) oldest = id;
  }
  html += `<dl class="stats">
    <div class="stat"><dt>${esc(u.me_ancestors)}</dt><dd>${num(count, S.lang)}</dd></div>
    <div class="stat"><dt>${esc(u.me_generations_back)}</dt><dd>${depth}</dd></div>
    ${desc ? `<div class="stat"><dt>${esc(u.me_descendants)}</dt><dd>${num(desc, S.lang)}</dd></div>` : ''}
    ${oldest ? `<div class="stat stat-wide"><dt>${esc(u.me_farthest)}</dt>
      <dd><button type="button" data-person="${oldest}">${esc(T(oldest).n)}</button>
      <small>${esc(placeLine(T(oldest)))}</small></dd></div>` : ''}
  </dl>`;

  const famous = S.highlights.filter(id => id !== S.me && dist.has(id));
  if (famous.length) {
    const shown = S.showAllFamous ? famous : famous.slice(0, 5);
    html += `<h3 class="caps-head">${esc(u.me_famous)}</h3><div class="rows">` +
      shown.map(id => {
        const lines = kin.lineCount(S.people, S.me, id);
        const label = kin.kinLabel({ kind: 'blood', up: dist.get(id), down: 0 }, u);
        return row(id, { tag: esc(label) + (lines > 1 ? `<br>${lines} ${esc(u.lines)}` : '') });
      }).join('') + `</div>`;
    if (famous.length > 5) {
      html += `<p class="leaf-act"><button type="button" class="text-btn" data-action="famous">${esc(S.showAllFamous ? u.show_fewer : u.show_all.replace('{n}', famous.length))}</button></p>`;
    }
  }
  box.innerHTML = art + leaf(u.me_title, html, 'I');
}

function renderFact() {
  const u = ui(), id = S.fact.order[S.fact.at % S.fact.order.length];
  const p = P(id), t = T(id), rel = id !== S.me ? relation(id) : null;
  const key = artFor(S.fact.at + 2);
  $('#fact-box').innerHTML = `${sealMark('corner')}
    <div class="duo-text">
      <p class="it">${esc(u.fact_title)}</p>
      ${sealMark('mid')}
      <h2 class="say">${esc(t.hl)}</h2>
      <p class="who">${esc(t.n)}, ${esc(t.d)}</p>
      ${rel ? `<p class="kin-inline">${esc(rel.label)}</p>` : ''}
      <p class="small">${esc(excerpt(t.bio, 300))}</p>
      <div class="actions">
        <button type="button" class="btn" data-person="${id}">${esc(u.read_more)}</button>
        <button type="button" class="btn" data-action="next-fact">${esc(u.fact_next)}</button>
      </div>
    </div>
    <figure class="duo-art${p.sc ? ' is-pen' : ''}">${p.sc ? `<span class="mat">${sceneImg(p.sc)}</span>` : artImg(key)}
      <figcaption>${esc(p.sc ? t.cap : artCap(key))}</figcaption></figure>`;
}

/** Everyone born on Christmas Eve, Christmas Day or Boxing Day. */
function renderYule() {
  const u = ui();
  const born = S.list.filter(p => p.xm).sort((a, b) => a.xm - b.xm || a.b - b.b);
  $('#yule-box').innerHTML = `<div class="yule-text">
      <h2 class="caps-head">${esc(u.yule_title)}</h2>
      <p class="lede">${esc(u.yule_intro)}</p>
      <div class="rows">${born.map(p => row(p.id, { tag: esc(u.yule_days[p.xm]), hl: false })).join('')}</div>
    </div>
    <div class="yule-art"><div class="niche"><span class="arch">${artImg('winter')}</span></div>
      <p class="credit">${esc(artCap('winter'))}</p></div>`;
}

function renderStoryStrip() {
  const u = ui(), items = S.stories[S.lang].items;
  if (!S.teasers) S.teasers = shuffle(items.map((_, i) => i)).slice(0, 2);
  $('#stories-strip').innerHTML = `<h2 class="say">${esc(u.stories_title)}</h2>
    <figure class="frame">${artImg('interior')}<figcaption>${esc(artCap('interior'))}</figcaption></figure>
    <a class="btn" href="#stories" data-go="stories">${esc(u.stories_all)}</a>`;
  const tile = (i, tone) => {
    const it = items[i];
    return `<a class="plate ${tone} m-text" href="#stories" data-story="${i}">
      <span class="eyebrow">${esc(it.num)}</span>
      <span class="say">${esc(it.title)}</span>
      <span class="small">${esc(excerpt(it.text, 200))}</span>
      <span class="link">${esc(u.read_more)}</span></a>`;
  };
  $('#stories-mosaic').innerHTML = `<figure class="plate m-art">${artImg('helgafell')}</figure>${tile(S.teasers[0], 'paper')}
    <figure class="plate m-art">${artImg('hekla')}</figure>${tile(S.teasers[1], 'brown')}`;
}

/** One picture per engraving, shown with the earliest highlighted person it belongs to. */
function scenePeople() {
  const seen = new Map();
  const byAge = [...S.list].sort((a, b) => (a.b ?? 9999) - (b.b ?? 9999));
  for (const pass of [true, false]) {
    for (const p of byAge) {
      if (!p.sc || seen.has(p.sc)) continue;
      if (pass && !T(p.id).hl) continue;
      seen.set(p.sc, p.id);
    }
  }
  return [...seen.values()].sort((a, b) => (P(a).b ?? 9999) - (P(b).b ?? 9999));
}

function renderSceneStrip() {
  const u = ui(), ids = scenePeople();
  $('#scenes-strip').innerHTML = `<div class="jardin-top">
      <nav class="mini"><a href="#timeline" data-go="timeline">${esc(u.tab_timeline)}</a><a href="#stories" data-go="stories">${esc(u.tab_stories)}</a><a href="#people" data-go="people">${esc(u.tab_people)}</a></nav>
      <h2 class="jardin-title">${esc(u.scenes_title)}</h2>
    </div>
    <div class="scroller" id="sc-scenes" tabindex="0">` +
    ids.map((id, i) => {
      const t = T(id), p = P(id);
      return `<button type="button" class="card-scene s${i % 4}" data-person="${id}">
        <span class="pic">${sceneImg(p.sc)}</span>
        <span class="cap">${i + 1}/${ids.length} ${esc(t.n)}, ${esc(t.d)}</span></button>`;
    }).join('') + `</div>
    <div class="jardin-foot">${sealMark('')}
      <div class="pager">` + ids.map((id, i) => `<button type="button" data-nth="${i}" data-target="sc-scenes" aria-label="${esc(T(id).n)}">${i + 1}</button>`).join('') + `</div></div>`;
}

function median(nums) {
  const a = nums.filter(Boolean).sort((x, y) => x - y);
  return a.length ? a[Math.floor(a.length / 2)] : null;
}

function generations() {
  const gens = [];
  for (let g = 40; g >= 0; g--) {
    const members = S.list.filter(p => p.g === g);
    gens.push({ g, no: 41 - g, count: members.length, year: median(members.map(p => p.b)), members });
  }
  return gens;
}

function genTip(gen) {
  const u = ui();
  return `${u.gen_label(gen.no)}${gen.year ? ', ' + u.gen_around(gen.year) : ''}: ${u.persons(gen.count)}`;
}

function renderNumbers() {
  const u = ui(), gens = generations();
  const max = Math.max(...gens.map(g => g.count));

  const first = new Map();
  for (const p of S.list) {
    const words = T(p.id).n.replace(/\(.*?\)/g, '').split(/\s+/).filter(w => w && !TITLES.has(w));
    if (words.length) first.set(words[0], (first.get(words[0]) || 0) + 1);
  }
  const names = [...first].sort((a, b) => b[1] - a[1]).slice(0, 6);

  // four figures around an emblem, on a painting
  $('#numbers').innerHTML = `${sealMark('corner')}
    <h2 class="emblem-title">${esc(u.numbers_title)}</h2>
    <div class="quad">
      <div class="q"><b>41</b><span>${esc(u.n_generations)}</span><i>${esc(u.chart_first)} – ${esc(u.chart_last)}</i></div>
      <div class="q"><b>${num(S.list.length, S.lang)}</b><span>${esc(u.n_people)}</span><i>${S.highlights.length} ${esc(u.filter_hl.toLowerCase())}</i></div>
      <svg class="knot" aria-hidden="true"><use href="#knot"/></svg>
      <div class="q"><b>4</b><span>${esc(u.n_countries)}</span><i>${esc(u.n_countries_list)}</i></div>
      <div class="q"><b>${num(2026 - 765, S.lang)}</b><span>${esc(u.n_years)}</span><i>${esc(u.n_years_span)}</i></div>
    </div>
    <p class="credit">${esc(artCap('sunset'))}</p>`;

  $('#charts').innerHTML = `<p class="running">${esc(u.numbers_title)}</p>
    <div class="charts">
      <div class="chart">
        <h2 class="spaced">${esc(u.chart_title)}</h2>
        <p class="chart-note">${esc(u.chart_note)}</p>
        <div class="genbars">
          <div class="genaxis" aria-hidden="true"><span>1</span><span>11</span><span>21</span><span>31</span><span>41</span></div>
          <div class="genplot">${gens.map(gen => `<button type="button" class="genbar" data-gen="${gen.no}" aria-label="${esc(genTip(gen))}">
            <i style="width:${(gen.count / max * 86).toFixed(1)}%"></i>${gen.count === max ? `<b>${gen.count}</b>` : ''}</button>`).join('')}</div>
        </div>
        <p class="gentip" id="gentip" aria-live="polite">${esc(u.gen_label(1))}: ${esc(u.chart_first)}. ${esc(u.gen_label(41))}: ${esc(u.chart_last)}.</p>
      </div>
      <div class="names">
        <h2 class="spaced">${esc(u.names_title)}</h2>
        <ol>${names.map(([n, c]) => `<li><span>${esc(n)}</span><i style="width:${(c / names[0][1] * 100).toFixed(1)}%"></i><b>${c}</b></li>`).join('')}</ol>
      </div>
    </div>
    <p class="folio">II</p>`;
}

/* ───────────── KORT: draw a relative from your own line ───────────── */

function renderTeaser() {
  const u = ui();
  $('#cards-teaser').innerHTML = `${sealMark('corner')}
    <h2 class="say">${esc(u.cards_title)}</h2>
    <p class="lede">${esc(u.cards_intro)}</p>
    <div class="fan" aria-hidden="true"><i></i><i></i><i></i></div>
    <button type="button" class="btn" data-action="deal">${esc(u.cards_draw)}</button>`;
}

/** Everyone in your direct line, up and down, shuffled so the best stories tend to come early. */
function cardPool() {
  if (!S.me) return [];
  const { dist } = kin.ancestors(S.people, S.me);
  const seen = new Set(dist.keys()), queue = [S.me];
  while (queue.length) for (const c of P(queue.shift()).c) if (!seen.has(c)) { seen.add(c); queue.push(c); }
  seen.delete(S.me);
  let pool = [...seen];
  if (pool.length < 6) pool = S.highlights.filter(id => id !== S.me);
  return pool.map(id => {
    const t = T(id), weight = (t.hl ? 3 : 1) * (t.bio.length > 280 ? 2 : 1);
    return { id, key: Math.pow(Math.random(), 1 / weight) };
  }).sort((a, b) => b.key - a.key).map(x => x.id);
}

function renderCards() {
  const u = ui();
  S.cards = { pool: cardPool(), at: -1 };
  $('#v-cards').innerHTML = `<div class="table" style="${artBg('vinternatt')}">
    <p class="eyebrow">${S.me ? `${esc(u.me_active)}: ${esc(T(S.me).n)}` : esc(u.brand)}</p>
    <h1>${esc(u.cards_title)}</h1>
    <p class="hero-sub">${esc(S.me ? u.cards_intro : u.cards_need_me)}</p>
    <div class="deck" id="deck">
      <div class="ghost g2"></div><div class="ghost g1"></div>
      <div class="playing" id="playing">
        <div class="face back">${sealMark('')}</div>
        <div class="face front" id="card-front" aria-live="polite"></div>
      </div>
    </div>
    <div class="deck-actions" id="deck-actions">${S.me
      ? `<button type="button" class="btn" data-action="draw">${esc(u.cards_draw)}</button>`
      : `<button type="button" class="btn" data-action="pick">${esc(u.me_button)}</button>`}</div>
    <p class="meta">${S.me ? esc(u.cards_count.replace('{n}', S.cards.pool.length)) : ''}</p>
    <p class="credit">${esc(artCap('vinternatt'))}</p>
  </div>`;
}

function cardFace(id) {
  const u = ui(), t = T(id), p = P(id), rel = relation(id);
  const names = (rel && rel.path ? rel.path : []).map((x, i) => (i === 0 ? u.cards_you : T(x).n));
  const route = names.length > 5 ? [...names.slice(0, 2), `… +${names.length - 4} …`, ...names.slice(-2)] : names;
  return `<div class="pc-art${p.sc ? '' : ' is-paint'}">${p.sc ? sceneImg(p.sc) : artImg(artFor(hash(id)))}</div>
    <p class="pc-kin">${rel ? esc(rel.label) : ''}${rel && rel.lines > 1 ? `<br>${rel.lines} ${esc(u.lines)}` : ''}</p>
    <h2 class="pc-name">${esc(t.n)}</h2>
    <p class="pc-dates">${esc(placeLine(t))}</p>
    <p class="pc-fact">${t.hl ? `<i>${esc(t.hl)}.</i> ` : ''}${esc(excerpt(t.bio, 230))}</p>
    ${route.length > 1 ? `<p class="pc-route"><b>${esc(u.cards_route)}</b>${route.map(esc).join(' → ')}</p>` : ''}`;
}

let dealing = false;
function drawCard() {
  const deck = $('#deck'), playing = $('#playing');
  if (dealing || !deck || !S.cards || !S.cards.pool.length) return;
  dealing = true;
  const u = ui(), wasOpen = playing.classList.contains('is-flipped');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  playing.classList.remove('is-flipped');
  const reveal = () => {
    S.cards.at += 1;
    if (S.cards.at >= S.cards.pool.length) { S.cards.pool = cardPool(); S.cards.at = 0; }
    const id = S.cards.pool[S.cards.at];
    $('#card-front').innerHTML = cardFace(id);
    deck.classList.remove('is-shuffling');
    playing.classList.add('is-flipped');
    $('#deck-actions').innerHTML = `<button type="button" class="btn" data-action="draw">${esc(u.cards_again)}</button>
      <button type="button" class="btn" data-person="${id}">${esc(u.read_more)}</button>`;
    dealing = false;
  };
  if (still) return reveal();
  setTimeout(() => { deck.classList.add('is-shuffling'); setTimeout(reveal, 920); }, wasOpen ? 620 : 0);
}

/* ───────────── BERÄTTELSER ───────────── */

/** The painted head of a view: small capitals, a light serif title. */
function banner(key, title, lede = '') {
  return `<header class="banner" style="${artBg(key)}">
    <div><p class="eyebrow">${esc(ui().brand)}</p><h1>${esc(title)}</h1>${lede ? `<p class="hero-sub">${esc(lede)}</p>` : ''}</div>
    <p class="credit">${esc(artCap(key))}</p></header>`;
}

function storyScene(it) {
  for (const id of [it.primary_id, ...(it.chain || []).map(c => c.id)]) if (P(id)?.sc) return P(id).sc;
  return '';
}

function renderStories() {
  const u = ui(), d = S.stories[S.lang];
  const cat = id => d.categories.find(c => c.id === id)?.label || '';
  const off = it => (S.storyCat !== 'all' && S.storyCat !== it.cat ? ' hidden' : '');
  $('#v-stories').innerHTML = banner('forest', u.stories_title) + `<div class="plates">
    <div class="plate paper ruled index">
      <div class="chips">${d.categories.map(c => `<button type="button" class="chip" data-cat="${c.id}" aria-pressed="${c.id === S.storyCat}">${esc(c.label)}</button>`).join('')}</div>
      <ol class="toc">${d.items.map((it, i) => `<li class="by-cat" data-cat="${it.cat}"${off(it)}><a href="#stories" data-jump="story-${i}"><span>${esc(it.num)}</span>${esc(it.title)}</a></li>`).join('')}</ol>
    </div>
    ${d.items.map((it, i) => {
      const scene = storyScene(it);
      return `<article class="plate spread story by-cat${i % 2 ? ' flip' : ''}" id="story-${i}" data-cat="${it.cat}"${off(it)}>
        ${spreadArt(artFor(i))}
        ${leaf(`${it.num} · ${cat(it.cat)}`, `
          <h2 class="say">${esc(it.title)}</h2>
          ${scene ? `<div class="vignette">${sceneImg(scene)}</div>` : ''}
          <p class="leaf-text">${esc(it.text)}</p>
          <p class="people-h">${esc(u.story_people)}</p>
          <div class="chips">${(it.chain || []).filter(c => P(c.id)).map(c => `<button type="button" class="chip" data-person="${c.id}">${esc(c.label)}</button>`).join('')}</div>`, it.num)}
      </article>`;
    }).join('')}
    <section class="plate paper ruled sources" id="sources">
      <h2 class="spaced">${esc(u.sources_title)}</h2>
      <p class="lede">${esc(d.sources.intro)}</p>
      <ul>${d.sources.items.map(s => `<li><strong>${esc(s.name)}</strong><span class="meta">${esc(s.scope)}</span>${esc(s.desc)}
        ${s.url ? `<br><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(u.open_source)}</a>` : ''}</li>`).join('')}</ul>
      <h2 class="spaced">${esc(u.art_title)}</h2>
      <p class="lede">${esc(u.art_note)}</p>
      <ul class="art-list">${Object.keys(ART).map(k => `<li>${esc(artCap(k))}${ART[k][6] ? `<span class="meta">${esc(ART[k][6])}</span>` : ''}</li>`).join('')}</ul>
    </section>
  </div>`;
}

/* ───────────── TIDSLINJE ───────────── */

function renderTimeline() {
  const u = ui();
  let html = '', era = null, lastScene = '';
  const eras = [];
  for (const id of S.highlights) {
    const p = P(id), t = T(id);
    const c = Math.floor((p.b ?? 0) / 100);
    if (c !== era) {
      if (era !== null) html += `</section>`;
      era = c; eras.push(c);
      html += `<section class="era-block" id="era-${c}"><h2 class="era">${esc(u.century(c))}</h2>`;
    }
    const showPic = p.sc && p.sc !== lastScene;
    if (p.sc) lastScene = p.sc;
    html += `<article class="event" data-person="${id}">
      <p class="when">${esc(t.d)}</p>
      <h3><button type="button" data-person="${id}">${esc(t.hl)}</button></h3>
      <p class="who">${esc(t.n)}</p>
      <p>${esc(excerpt(t.bio, 230))}</p>
      ${showPic ? `<div class="pic">${sceneImg(p.sc)}</div>` : ''}
    </article>`;
  }
  $('#v-timeline').innerHTML = banner('hekla', u.timeline_title, u.timeline_intro) + `<div class="plates">
    <div class="plate paper ruled column">
      <div class="jump">${eras.map(c => `<button type="button" class="chip" data-era="${c}">${esc(u.century(c))}</button>`).join('')}</div>
      <div class="timeline">${html}</section></div>
    </div>
  </div>`;
}

/* ───────────── SLÄKTEN ───────────── */

function searchIndex() {
  if (!S.index[S.lang]) {
    S.index[S.lang] = S.list.map(p => {
      const t = T(p.id);
      return { id: p.id, name: fold(t.n), rest: fold(`${t.pl} ${t.d} ${t.hl}`), bio: fold(t.bio) };
    });
  }
  return S.index[S.lang];
}

function search(q, { namesOnly = false } = {}) {
  const tokens = fold(q).split(/\s+/).filter(Boolean);
  if (!tokens.length) return null;
  const out = [];
  for (const it of searchIndex()) {
    let score = 0, ok = true;
    for (const tok of tokens) {
      const at = it.name.indexOf(tok);
      if (at === 0 || (at > 0 && /[\s'(-]/.test(it.name[at - 1]))) score += 6;
      else if (at > 0) score += 4;
      else if (!namesOnly && it.rest.includes(tok)) score += 2;
      else if (!namesOnly && it.bio.includes(tok)) score += 1;
      else { ok = false; break; }
    }
    if (ok) out.push({ id: it.id, score });
  }
  return out.sort((a, b) => b.score - a.score || P(a.id).g - P(b.id).g).map(r => r.id);
}

function renderPeople() {
  const u = ui();
  $('#v-people').innerHTML = banner('sumarkvold', u.people_title) + `<div class="plates"><div class="plate paper ruled column wide">
    <div class="finder" id="finder">
      <input type="search" class="field" id="people-q" autocomplete="off" spellcheck="false" enterkeyhint="search"
        placeholder="${esc(u.search_placeholder)}" aria-label="${esc(u.search)}" value="${esc(S.filter.q)}">
      <div class="finder-row">
        <div class="chips">
          <button type="button" class="chip" data-filter="all" aria-pressed="${!S.filter.hl}">${esc(u.filter_all)}</button>
          <button type="button" class="chip" data-filter="hl" aria-pressed="${S.filter.hl}">${esc(u.filter_hl)}</button>
        </div>
        <span class="meta" id="people-count"></span>
      </div>
    </div>
    <div id="people-list"></div>
  </div></div>`;
  renderPeopleList();
}

function byBirth(a, b) { return (P(a).b ?? 9999) - (P(b).b ?? 9999) || T(a).n.localeCompare(T(b).n, S.lang); }

function renderPeopleList() {
  const u = ui(), list = $('#people-list');
  if (!list) return;
  const found = search(S.filter.q);
  if (!found && !S.filter.hl) {
    // everyone, youngest generation first
    list.innerHTML = generations().reverse().map(gen => `<section class="gen" id="gen-${gen.no}">
      <div class="gen-head"><h2 class="spaced">${esc(u.gen_label(gen.no))}</h2>
        <span class="meta">${gen.year ? esc(u.gen_around(gen.year)) + ', ' : ''}${esc(u.persons(gen.count))}</span></div>
      <div class="rows cols many">${gen.members.map(p => p.id).sort(byBirth).map(id => row(id)).join('')}</div>
    </section>`).join('');
    $('#people-count').textContent = u.persons(S.list.length);
    return;
  }
  let ids = found || [...S.highlights];
  if (S.filter.hl) ids = ids.filter(id => T(id).hl);
  $('#people-count').textContent = found ? u.matches(ids.length) : u.persons(ids.length);
  list.innerHTML = ids.length
    ? `<div class="rows cols many">${ids.slice(0, 240).map(id => row(id)).join('')}</div>`
    : `<p class="empty">${esc(u.search_empty)}</p>`;
}

/* ───────────── one person ───────────── */

function threadMarkup(path) {
  const u = ui();
  const knot = (id, i) => {
    const t = T(id), end = i === 0 || i === path.length - 1;
    return `<button type="button" class="knot${end ? ' is-end' : ''}" data-person="${id}" data-n="${i || ''}">
      <span class="row-name">${esc(t.n)}</span><span class="meta">${esc(t.d)}</span></button>`;
  };
  const steps = path.length - 1;
  if (S.threadOpen || path.length <= 9) {
    return `<div class="thread">${path.map(knot).join('')}</div>` +
      (path.length > 9 ? `<p><button type="button" class="text-btn" data-action="thread">${esc(u.show_fewer)}</button></p>` : '');
  }
  return `<div class="thread">${path.slice(0, 3).map(knot).join('')}
      <div class="thread-gap"><button type="button" class="text-btn" data-action="thread">${esc(u.thread_expand.replace('{n}', steps))}</button></div>
      ${path.slice(-3).map((id, i) => knot(id, path.length - 3 + i)).join('')}</div>`;
}

function renderSheet() {
  const u = ui(), id = S.sheet[S.sheet.length - 1];
  const p = P(id), t = T(id);
  const rel = id !== S.me ? relation(id) : null;
  const group = (label, ids) => ids.length
    ? `<h3 class="p-h">${esc(label)}</h3><div class="rows">${ids.map(x => row(x, { hl: false })).join('')}</div>` : '';

  $('#sheet-body').innerHTML = `
    ${p.sc ? `<figure class="p-art"><span class="mat">${sceneImg(p.sc)}</span><figcaption class="cap">${esc(t.cap)}</figcaption></figure>`
      : `<figure class="p-band">${artImg(artFor(hash(id)))}<figcaption class="cap">${esc(artCap(artFor(hash(id))))}</figcaption></figure>`}
    ${t.hl ? `<p class="kicker">${esc(t.hl)}</p>` : ''}
    <h2 class="p-name" id="sheet-name">${esc(t.n)}</h2>
    <p class="p-dates">${esc(t.d)}${t.d && t.pl ? '<br>' : ''}${esc(t.pl)}</p>
    ${id === S.me ? `<div class="p-kin"><strong>${esc(u.me_active)}</strong></div>` : ''}
    ${rel ? `<div class="p-kin">${esc(u.me_active)}: ${esc(T(S.me).n)}<strong>${esc(rel.label)}</strong>${rel.lines > 1 ? `${rel.lines} ${esc(u.lines)}` : ''}</div>` : ''}
    ${t.bio ? `<p class="p-bio">${esc(t.bio)}</p>` : ''}
    <div class="p-actions">
      <button type="button" class="btn" data-action="tree" data-id="${id}">${esc(u.show_in_tree)}</button>
      ${id !== S.me ? `<button type="button" class="btn" data-action="set-me" data-id="${id}">${esc(u.set_me)}</button>` : ''}
    </div>
    ${rel && rel.path && rel.path.length > 2 ? `<h3 class="p-h">${esc(u.thread_title)}</h3>${threadMarkup(rel.path)}` : ''}
    ${group(u.lbl_parents, p.p)}
    ${group(u.lbl_spouses, p.s)}
    ${group(u.lbl_children, [...p.c].sort(byBirth))}
    ${group(u.lbl_siblings, kin.siblings(S.people, id).sort(byBirth))}`;
  $('#sheet-back').hidden = S.sheet.length < 2;
}

/** Bring the search field to the top of the screen, just under the bar. */
function toFinder() {
  const f = $('#finder');
  if (f) $('#main').scrollTop = Math.max(0, f.getBoundingClientRect().top - $('#main').getBoundingClientRect().top + $('#main').scrollTop - 76);
}

let lastFocus = null;

function openPerson(id, { fresh = false } = {}) {
  if (!S.people.has(id)) return;
  closePicker();
  if (fresh) S.sheet = [];
  if (!S.sheet.length) lastFocus = document.activeElement;
  if (S.sheet[S.sheet.length - 1] !== id) S.sheet.push(id);
  S.threadOpen = false;
  renderSheet();
  $('#scrim').hidden = false;
  const sheet = $('#sheet');
  sheet.hidden = false;
  $('#sheet-body').scrollTop = 0;
  sheet.focus({ preventScroll: true });
}

function closeSheet() {
  if ($('#sheet').hidden) return;
  S.sheet = [];
  $('#sheet').hidden = true;
  $('#scrim').hidden = $('#picker').hidden;
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
}

/* ───────────── who are you ───────────── */

function renderPicker() {
  const q = $('#picker-input').value;
  const found = search(q, { namesOnly: true });
  const ids = found
    ? found.slice(0, 60)
    : S.list.filter(p => p.g <= 3).sort((a, b) => a.g - b.g || T(a.id).n.localeCompare(T(b.id).n, S.lang)).map(p => p.id);
  $('#picker-list').innerHTML = ids.length
    ? ids.map(id => row(id, { attr: 'data-pick', hl: false })).join('')
    : `<p class="empty">${esc(ui().search_empty)}</p>`;
  $('#picker-clear').hidden = !S.me;
}

function openPicker() {
  lastFocus = document.activeElement;
  $('#picker-input').value = '';
  renderPicker();
  $('#scrim').hidden = false;
  $('#picker').hidden = false;
  $('#picker').focus({ preventScroll: true });
}

function closePicker() {
  if ($('#picker').hidden) return;
  $('#picker').hidden = true;
  if ($('#sheet').hidden) $('#scrim').hidden = true;
}

/* ───────────── the tree ───────────── */

function syncTreeTools() {
  $('#tree-me').hidden = !S.me;
  $('#tree-clear').hidden = !(S.tree && S.tree.lit);
}

async function showTree(focusId) {
  if (!S.edges) {
    try { S.edges = await getJSON('data/edges.json'); }
    catch (err) { console.error(err); return; }
  }
  if (!S.tree) {
    S.tree = new TreeView($('#tree-canvas'), {
      onPick: id => openPerson(id, { fresh: true }),
      onMove: () => $('#tree-hint').classList.add('is-gone'),
    });
    S.tree.setData(S.list, S.edges, S.text[S.lang]);
    S.tree.setMe(S.me);
    S.tree.resize();
    S.tree.fit();
    // names are drawn on canvas, so redraw once the typeface has arrived
    document.fonts?.load('italic 500 12px "EB Garamond"').then(() => S.tree.draw());
  } else {
    S.tree.resize();
  }
  if (focusId) {
    const rel = focusId !== S.me ? relation(focusId) : null;
    S.tree.highlight(rel && rel.path ? rel.path : null);
    S.tree.focus(focusId, true);
    $('#tree-hint').classList.add('is-gone');
  }
  syncTreeTools();
}

/* ───────────── moving between views ───────────── */

const renderers = { start: renderStart, stories: renderStories, timeline: renderTimeline, cards: renderCards, people: renderPeople, tree: () => {} };

function render(view) {
  if (!S.stories) return;
  renderers[view]();
  S.dirty.delete(view);
}

let selfHash = false;

function go(view, { anchor = null, focus = null, keep = false } = {}) {
  const main = $('#main');
  if (S.view !== view) S.scroll[S.view] = main.scrollTop;
  const changed = S.view !== view;
  S.view = view;
  for (const v of VIEWS) $('#v-' + v).hidden = v !== view;
  main.classList.toggle('is-tree', view === 'tree');
  document.body.dataset.view = view;
  for (const tab of $$('.tab')) {
    const on = tab.dataset.go === view;
    tab.classList.toggle('is-on', on);
    on ? tab.setAttribute('aria-current', 'page') : tab.removeAttribute('aria-current');
  }
  if (S.dirty.has(view)) render(view);
  if (view === 'tree') showTree(focus);

  if (anchor) {
    const el = document.getElementById(anchor);
    if (el) { el.hidden = false; el.scrollIntoView({ block: 'start' }); }
  } else if (changed && !keep) {
    main.scrollTop = view === 'people' ? (S.scroll.people || 0) : 0;
  }
  syncBar();
  const target = '#' + view;
  if (location.hash !== target) {
    selfHash = true;
    try { location.hash = target; } catch { /* sandboxed frame without history: fine */ }
    setTimeout(() => { selfHash = false; }, 0);
  }
}

/** The bar floats over the painted head of each view and turns solid once you scroll. */
function syncBar() {
  $('#bar').classList.toggle('is-solid', S.view === 'tree' || $('#main').scrollTop > 24);
}

function fromHash(first = false) {
  const h = (location.hash || '').replace(/^#/, '');
  if (VIEWS.includes(h)) go(h);
  else if (/^story-\d+$/.test(h)) go('stories', { anchor: h });
  else if (first) go('start');
}

/* ───────────── events ───────────── */

function wire() {
  document.addEventListener('click', e => {
    const hit = sel => e.target.closest(sel);
    let el;

    if ((el = hit('[data-lang]'))) return void setLang(el.dataset.lang);

    if ((el = hit('[data-action]'))) {
      const a = el.dataset.action;
      if (a === 'pick') openPicker();
      else if (a === 'hero') { if (S.me) { go('cards'); drawCard(); } else openPicker(); }
      else if (a === 'next-fact') { S.fact.at++; renderFact(); }
      else if (a === 'draw') drawCard();
      else if (a === 'deal') { go('cards'); if (S.me) drawCard(); }
      else if (a === 'famous') { S.showAllFamous = !S.showAllFamous; renderMe(); }
      else if (a === 'thread') { S.threadOpen = !S.threadOpen; renderSheet(); }
      else if (a === 'set-me') setMe(el.dataset.id);
      else if (a === 'tree') { const id = el.dataset.id; closeSheet(); go('tree', { focus: id }); }
      return;
    }

    if ((el = hit('[data-pick]'))) { closePicker(); setMe(el.dataset.pick); $('#scrim').hidden = true; return; }
    if ((el = hit('[data-person]'))) { e.preventDefault(); return void openPerson(el.dataset.person); }

    if ((el = hit('[data-jump]'))) { e.preventDefault(); return void document.getElementById(el.dataset.jump)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    if ((el = hit('[data-story]'))) { e.preventDefault(); S.storyCat = 'all'; S.dirty.add('stories'); return void go('stories', { anchor: 'story-' + el.dataset.story }); }
    if ((el = hit('[data-go]'))) { e.preventDefault(); return void go(el.dataset.go, { anchor: el.dataset.anchor || null }); }

    if ((el = hit('[data-cat]'))) {
      S.storyCat = el.dataset.cat;
      for (const c of $$('[data-cat].chip')) c.setAttribute('aria-pressed', String(c.dataset.cat === S.storyCat));
      for (const s of $$('.by-cat')) s.hidden = S.storyCat !== 'all' && s.dataset.cat !== S.storyCat;
      return;
    }
    if ((el = hit('[data-filter]'))) {
      S.filter.hl = el.dataset.filter === 'hl';
      for (const c of $$('[data-filter]')) c.setAttribute('aria-pressed', String((c.dataset.filter === 'hl') === S.filter.hl));
      renderPeopleList();
      return;
    }
    if ((el = hit('[data-era]'))) return void document.getElementById('era-' + el.dataset.era)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    if ((el = hit('[data-gen]'))) {
      S.filter = { q: '', hl: false }; S.dirty.add('people');
      return void go('people', { anchor: 'gen-' + el.dataset.gen });
    }
    if ((el = hit('[data-nth]'))) {
      const sc = document.getElementById(el.dataset.target), item = sc && sc.children[Number(el.dataset.nth)];
      if (item) sc.scrollTo({ left: item.offsetLeft - sc.offsetLeft - 22, behavior: 'smooth' });
      return;
    }
    if ((el = hit('[data-scroll]'))) {
      const sc = document.getElementById(el.dataset.target);
      sc?.scrollBy({ left: Number(el.dataset.scroll) * sc.clientWidth * 0.8, behavior: 'smooth' });
      return;
    }
  });

  // generation chart: say what a bar stands for on hover, focus and touch
  const tip = e => {
    const bar = e.target.closest?.('.genbar');
    if (bar && $('#gentip')) $('#gentip').textContent = bar.getAttribute('aria-label');
  };
  document.addEventListener('pointerover', tip);
  document.addEventListener('focusin', tip);

  document.addEventListener('input', e => {
    if (e.target.id === 'people-q') { S.filter.q = e.target.value; renderPeopleList(); toFinder(); }
    if (e.target.id === 'picker-input') renderPicker();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!$('#picker').hidden) closePicker(); else closeSheet(); }
    const sc = e.target.closest?.('.scroller');
    if (sc && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      sc.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * sc.clientWidth * 0.8, behavior: 'smooth' });
    }
  });

  $('#scrim').addEventListener('click', () => { closePicker(); closeSheet(); });
  $('#sheet-close').addEventListener('click', closeSheet);
  $('#sheet-back').addEventListener('click', () => { S.sheet.pop(); S.threadOpen = false; renderSheet(); $('#sheet-body').scrollTop = 0; });
  $('#picker-close').addEventListener('click', closePicker);
  $('#picker-clear').addEventListener('click', () => { closePicker(); setMe(null); });
  $('#btn-search').addEventListener('click', () => {
    go('people');
    toFinder();
    $('#people-q')?.focus({ preventScroll: true });
  });
  $('#main').addEventListener('scroll', syncBar, { passive: true });

  $('.tree-tools').addEventListener('click', () => $('#tree-hint').classList.add('is-gone'));
  $('#tree-in').addEventListener('click', () => S.tree?.zoomBy(1.6));
  $('#tree-out').addEventListener('click', () => S.tree?.zoomBy(1 / 1.6));
  $('#tree-fit').addEventListener('click', () => S.tree?.fit(undefined, 16, true));
  $('#tree-me').addEventListener('click', () => S.me && S.tree?.focus(S.me, true));
  $('#tree-clear').addEventListener('click', () => { S.tree?.highlight(null); syncTreeTools(); });

  window.addEventListener('hashchange', () => { if (!selfHash) fromHash(); });
}

boot();
