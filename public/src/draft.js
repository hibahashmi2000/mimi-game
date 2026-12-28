// A room as the level studio edits it: every piece with its tile. It can be turned back into a room as levels.js has it.
// At most one piece lies on a tile, but catches of different waves can share one, as they are never out together.
import { build, DOGS, STILL } from './levels.js';

const same = (a, x, y) => a[0] === x && a[1] === y;
const LISTS = { block: 'blocks', yarn: 'yarn', box: 'boxes' };

export function open(room) {
  const L = build(room), { name, theme, max, par } = room, copy = l => l.map(t => [...t]);
  return { name, theme, w: L.w, h: L.h, max, par, bowl: !!room.bowl, nip: !!room.nip, hero: { kind: L.hero.kind, x: L.hero.x, y: L.hero.y },
    mimi: [...L.mimi], blocks: copy(L.blocks), yarn: copy(L.yarn), boxes: copy(L.boxes), dogs: copy(L.dogs),
    waves: room.waves.map(w => w.at || STILL.includes(w.kind) ? { kind: w.kind, at: copy(w.at || L.treats) } : { kind: w.kind, n: w.n }) }; // n without at: at random places
}

// What stands on a tile. wave: whose catches to look at
export function find(d, x, y, wave) {
  if (x >= d.hero.x && x < d.hero.x + 3 && y >= d.hero.y && y < d.hero.y + 3) return 'hero';
  if (same(d.mimi, x, y)) return 'mimi';
  for (const [piece, list] of Object.entries(LISTS)) if (d[list].some(t => same(t, x, y))) return piece;
  const dog = d.dogs.find(([, a, b]) => a === x && b === y);
  return dog ? dog[0] : d.waves[wave]?.at?.some(t => same(t, x, y)) ? 'catch' : null;
}

function clear(d, x, y) {
  for (const list of Object.values(LISTS)) d[list] = d[list].filter(t => !same(t, x, y));
  d.dogs = d.dogs.filter(([, a, b]) => a !== x || b !== y);
}
const forget = (d, x, y) => { for (const w of d.waves) if (w.at) w.at = w.at.filter(t => !same(t, x, y)); };

// Puts a piece on a tile, in place of what was there. A room always has one Mimi and one centrepiece: they can be moved, but nothing takes their place.
// piece: block, yarn, box, hero, mimi, catch, erase or a breed. Says whether anything changed.
export function put(d, piece, x, y, wave = 0) {
  if (x < 0 || y < 0 || x >= d.w || y >= d.h) return false;
  const on = find(d, x, y, wave);
  if (piece === 'hero') { // x, y: its middle
    const a = Math.max(0, Math.min(d.w - 3, x - 1)), b = Math.max(0, Math.min(d.h - 3, y - 1)), [mx, my] = d.mimi;
    if ((a === d.hero.x && b === d.hero.y) || (mx >= a && mx < a + 3 && my >= b && my < b + 3)) return false;
    for (let j = b; j < b + 3; j++) for (let i = a; i < a + 3; i++) { clear(d, i, j); forget(d, i, j); }
    d.hero.x = a; d.hero.y = b; return true;
  }
  if (on === piece || on === 'hero' || on === 'mimi') return false;
  if (piece === 'erase') {
    if (!on) return false;
    if (on === 'catch') d.waves[wave].at = d.waves[wave].at.filter(t => !same(t, x, y)); else clear(d, x, y);
    return true;
  }
  clear(d, x, y);
  if (piece === 'catch') { const w = d.waves[wave]; delete w.n; (w.at ??= []).push([x, y]); return true; }
  forget(d, x, y);
  if (piece === 'mimi') d.mimi = [x, y]; else if (LISTS[piece]) d[LISTS[piece]].push([x, y]); else d.dogs.push([piece, x, y]);
  return true;
}

// Another size. Columns come and go on both sides, so the middle stays the middle, and rows at the bottom. What stood on a lost tile goes with it,
// but Mimi and the centrepiece move in.
export function resize(d, w, h) {
  const by = (w - d.w) / 2, keep = l => l.map(([x, y]) => [x + by, y]).filter(([x, y]) => x >= 0 && x < w && y < h);
  for (const list of Object.values(LISTS)) d[list] = keep(d[list]);
  d.dogs = d.dogs.map(([k, x, y]) => [k, x + by, y]).filter(([, x, y]) => x >= 0 && x < w && y < h);
  for (const v of d.waves) if (v.at) v.at = keep(v.at);
  d.w = w; d.h = h;
  const H = d.hero, [mx, my] = [d.mimi[0] + by, d.mimi[1]], free = [];
  H.x = Math.max(0, Math.min(w - 3, H.x + by)); H.y = Math.min(h - 3, H.y);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x >= H.x && x < H.x + 3 && y >= H.y && y < H.y + 3) { clear(d, x, y); forget(d, x, y); } else free.push([x, y]);
  const far = ([x, y]) => Math.abs(x - mx) + Math.abs(y - my);
  d.mimi = free.reduce((a, b) => far(b) < far(a) ? b : a); clear(d, ...d.mimi); forget(d, ...d.mimi);
}

// Back to a room as levels.js has it. The first wave of still catches goes on the map as f, unless a later wave has a different set of them.
export function close(d) {
  const grid = Array.from({ length: d.h }, () => Array(d.w).fill(' ')), set = (l, c) => { for (const [x, y] of l) grid[y][x] = c; };
  const order = l => [...l].sort((a, b) => a[1] - b[1] || a[0] - b[0]), first = d.waves.find(w => STILL.includes(w.kind) && w.at.length);
  if (first) set(first.at, 'f');
  set(d.blocks, '#'); set(d.yarn, 'o'); set(d.boxes, 'B'); set([d.mimi], 'M');
  for (const [kind, x, y] of d.dogs) grid[y][x] = DOGS[kind].key;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) grid[d.hero.y + j][d.hero.x + i] = 'H';
  return { name: d.name, theme: d.theme, hero: d.hero.kind, max: d.max, par: d.par, ...(d.bowl && { bowl: true }), ...(d.nip && { nip: true }),
    waves: d.waves.map(w => w === first ? { kind: w.kind } : w.at ? { kind: w.kind, at: order(w.at) } : { kind: w.kind, n: w.n }), map: grid.map(r => r.join('')) };
}

// The room in the words of levels.js, ready to be pasted there.
export function text(d) {
  const r = close(d), q = s => `'${s}'`;
  const wave = w => `{ kind: ${q(w.kind)}${w.at ? `, at: [${w.at.map(t => `[${t.join(', ')}]`).join(', ')}]` : w.n === undefined ? '' : `, n: ${w.n}`} }`;
  return `  { name: ${q(r.name)}, theme: ${q(r.theme)}, hero: ${q(r.hero)}, max: ${r.max}, par: ${r.par}${r.bowl ? ', bowl: true' : ''}${r.nip ? ', nip: true' : ''},
    waves: [
      ${r.waves.map(wave).join(',\n      ')}],
    map: [${r.map.map(q).join(',\n          ')}] },`;
}
