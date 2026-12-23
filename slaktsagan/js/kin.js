// Kinship maths over the family graph. Every function takes the people Map
// (id -> record with p = parents, s = partners, c = children).

/** Ancestors of a person with the shortest number of generations up to each. */
export function ancestors(people, id) {
  const dist = new Map([[id, 0]]);
  const prev = new Map();
  const queue = [id];
  while (queue.length) {
    const cur = queue.shift();
    const d = dist.get(cur);
    for (const par of people.get(cur)?.p ?? []) {
      if (!people.has(par) || dist.has(par)) continue;
      dist.set(par, d + 1);
      prev.set(par, cur);
      queue.push(par);
    }
  }
  return { dist, prev };
}

/** How many people descend from this person. */
export function descendantCount(people, id) {
  const seen = new Set([id]);
  const queue = [id];
  while (queue.length) {
    for (const ch of people.get(queue.shift())?.c ?? []) {
      if (people.has(ch) && !seen.has(ch)) { seen.add(ch); queue.push(ch); }
    }
  }
  return seen.size - 1;
}

/** Number of distinct parent-to-child lines that lead from `from` up to `to`. */
export function lineCount(people, from, to, memo = new Map()) {
  if (from === to) return 1;
  if (memo.has(from)) return memo.get(from);
  let n = 0;
  for (const par of people.get(from)?.p ?? []) {
    if (people.has(par)) n += lineCount(people, par, to, memo);
  }
  memo.set(from, n);
  return n;
}

/** Shortest chain through parents, children and partners. */
function graphPath(people, from, to) {
  if (from === to) return [from];
  const prev = new Map([[from, null]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    const rec = people.get(cur);
    for (const next of [...rec.p, ...rec.c, ...rec.s]) {
      if (!people.has(next) || prev.has(next)) continue;
      prev.set(next, cur);
      if (next === to) {
        const path = [];
        for (let at = to; at !== null; at = prev.get(at)) path.unshift(at);
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

function chainUp(prev, from, to) {
  // prev maps an ancestor to the descendant we reached it from
  const path = [to];
  for (let at = to; at !== from; ) { at = prev.get(at); path.unshift(at); }
  return path;
}

/**
 * How `b` is related to `a`, seen from `a`.
 * Returns { kind, up, down, path } where kind is one of:
 * self, spouse, blood (up/down = generations to the nearest shared ancestor), linked (by marriage), none.
 */
export function kinship(people, a, b) {
  if (!people.has(a) || !people.has(b)) return { kind: 'none' };
  if (a === b) return { kind: 'self', path: [a] };
  if (people.get(a).s.includes(b)) return { kind: 'spouse', path: [a, b] };

  const A = ancestors(people, a);
  const B = ancestors(people, b);
  let best = null;
  for (const [id, up] of A.dist) {
    const down = B.dist.get(id);
    if (down === undefined) continue;
    if (!best || up + down < best.up + best.down) best = { id, up, down };
  }
  if (best) {
    const upPath = chainUp(A.prev, a, best.id);            // a ... shared ancestor
    const downPath = chainUp(B.prev, b, best.id).reverse(); // shared ancestor ... b
    return { kind: 'blood', up: best.up, down: best.down, shared: best.id,
             path: [...upPath, ...downPath.slice(1)] };
  }
  const path = graphPath(people, a, b);
  return path ? { kind: 'linked', path } : { kind: 'none' };
}

/** Wording for a kinship result, using the labels of the original tree. */
export function kinLabel(k, ui) {
  if (!k || k.kind === 'none') return '';
  if (k.kind === 'self') return ui.rel_self;
  if (k.kind === 'spouse') return ui.rel_spouse;
  if (k.kind === 'linked') return ui.rel_steps_fmt.replace('{n}', k.path.length - 1);
  const { up, down } = k;
  if (down === 0) return up === 1 ? ui.rel_parent : up === 2 ? ui.rel_gp : ui.rel_anc_fmt.replace('{n}', up);
  if (up === 0) return down === 1 ? ui.rel_child : down === 2 ? ui.rel_gc : ui.rel_desc_fmt.replace('{n}', down);
  if (up === 1 && down === 1) return ui.rel_sibling;
  if (up === 2 && down === 1) return ui.rel_aunt_uncle;
  if (up === 1 && down === 2) return ui.rel_niece_nephew;
  if (up === 2 && down === 2) return ui.rel_cousin;
  if ((up === 2 && down === 3) || (up === 3 && down === 2)) return ui.rel_cousin_child;
  if (up === 3 && down === 3) return ui.rel_second_cousin;
  if (up === 4 && down === 4) return ui.rel_third_cousin;
  return ui.rel_steps_fmt.replace('{n}', up + down);
}

/** Brothers and sisters: everyone who shares at least one parent. */
export function siblings(people, id) {
  const out = new Set();
  for (const par of people.get(id)?.p ?? []) {
    for (const ch of people.get(par)?.c ?? []) if (ch !== id && people.has(ch)) out.add(ch);
  }
  return [...out];
}
