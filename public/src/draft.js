// A room as the level studio edits it: every piece with its tile. It can be turned back into a room as levels.js has it.
// At most one piece lies on a tile, but catches of different waves can share one, as they are never out together.
import { build, DOGS, PIECES, STILL, W, H } from './levels.js';

const same = (a, x, y) => a[0] === x && a[1] === y;
export const PLACES = { kitchen: 'Kitchen', living: 'Living room', bedroom: 'Bedroom', garden: 'Garden', party: 'Party' }; // the settings
const LISTS = { block: 'blocks', yarn: 'yarn', box: 'boxes' };

export function open(room) {
  const L = build(room), { name, theme, max, par } = room, copy = l => l.map(t => [...t]);
  return { name, theme, w: L.w, h: L.h, max, par, bowl: !!room.bowl, nip: !!room.nip, heroes: L.heroes.map(({ kind, x, y }) => ({ kind, x, y })),
    mimi: [...L.mimi], blocks: copy(L.blocks), yarn: copy(L.yarn), boxes: copy(L.boxes), dogs: copy(L.dogs),
    waves: room.waves.map(w => w.at || STILL.includes(w.kind) ? { kind: w.kind, at: copy(w.at || L.treats) } : { kind: w.kind, n: w.n }) }; // n without at: at random places
}

// A draft that was kept before rooms could have another size, or any number of set pieces
export function renew({ hero, ...d }) { return { w: W, h: H, heroes: hero ? [hero] : [], ...d }; }

const covers = (h, x, y) => x >= h.x && x < h.x + 3 && y >= h.y && y < h.y + 3;
export const pieceAt = (d, x, y) => d.heroes.find(h => covers(h, x, y));
// Where a set piece can stand so that it covers this tile, as near as it gets to having it in its middle, or null. It never goes on Mimi or on another set piece. but: the one that is moving
export function spot(d, x, y, but) {
  let best = null, least = Infinity;
  for (let b = Math.max(0, y - 2); b <= Math.min(y, d.h - 3); b++) for (let a = Math.max(0, x - 2); a <= Math.min(x, d.w - 3); a++) {
    const off = Math.abs(a + 1 - x) + Math.abs(b + 1 - y);
    if (off >= least || covers({ x: a, y: b }, ...d.mimi) || d.heroes.some(h => h !== but && Math.abs(h.x - a) < 3 && Math.abs(h.y - b) < 3)) continue;
    best = [a, b]; least = off;
  }
  return best;
}
function lay(d, a, b) { for (let j = b; j < b + 3; j++) for (let i = a; i < a + 3; i++) { clear(d, i, j); forget(d, i, j); } } // what lies under a set piece goes
// Moves a set piece so that this tile is in its middle, or as near as can be. False if there is no room.
export function move(d, h, x, y) {
  const s = spot(d, x, y, h); if (!s) return false;
  lay(d, ...s); [h.x, h.y] = s; return true;
}
// A click with a set piece: on open floor it is put there, on one of the same kind it goes, and another kind is swapped. mirror: the same on the other side, where that fits
export function click(d, kind, x, y, mirror) {
  const h = pieceAt(d, x, y), across = a => d.w - 3 - a;
  if (h) {
    const all = [h, ...(mirror ? d.heroes.filter(o => o !== h && o.kind === h.kind && o.y === h.y && o.x === across(h.x)) : [])];
    if (h.kind === kind) d.heroes = d.heroes.filter(o => !all.includes(o)); else for (const o of all) o.kind = kind;
    return true;
  }
  const at = twins(d, x, y, mirror);
  for (const [a, b] of at) { lay(d, a, b); d.heroes.push({ kind, x: a, y: b }); }
  return at.length > 0;
}
// The places a click on open floor would fill
export function twins(d, x, y, mirror) {
  const s = spot(d, x, y); if (!s) return [];
  const a = d.w - 3 - s[0], t = mirror && Math.abs(a - s[0]) >= 3 && spot(d, a + 1, s[1] + 1);
  return t && t[0] === a && t[1] === s[1] ? [s, t] : [s];
}

// What stands on a tile. wave: whose catches to look at
export function find(d, x, y, wave) {
  if (pieceAt(d, x, y)) return 'hero';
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

// Puts a piece on a tile, in place of what was there. A room always has one Mimi: she can be moved, but nothing takes her place.
// Nothing takes the place of a set piece either, but it can be erased. piece: block, yarn, box, mimi, catch, erase or a breed. Says whether anything changed.
export function put(d, piece, x, y, wave = 0) {
  if (x < 0 || y < 0 || x >= d.w || y >= d.h) return false;
  const on = find(d, x, y, wave);
  if (on === piece || on === 'mimi' || (on === 'hero' && piece !== 'erase')) return false;
  if (piece === 'erase') {
    if (!on) return false;
    if (on === 'hero') d.heroes = d.heroes.filter(h => !covers(h, x, y)); else if (on === 'catch') d.waves[wave].at = d.waves[wave].at.filter(t => !same(t, x, y)); else clear(d, x, y);
    return true;
  }
  clear(d, x, y);
  if (piece === 'catch') { const w = d.waves[wave]; delete w.n; (w.at ??= []).push([x, y]); return true; }
  forget(d, x, y);
  if (piece === 'mimi') d.mimi = [x, y]; else if (LISTS[piece]) d[LISTS[piece]].push([x, y]); else d.dogs.push([piece, x, y]);
  return true;
}

// Another size. Columns come and go on both sides in turn, the first one more on the right, so the middle stays the middle or half a tile beside it, and rows at the bottom. What stood on a lost tile goes with it,
// but Mimi and the set pieces move in. A set piece that then has no room beside another goes too.
export function resize(d, w, h) {
  const mid = n => Math.floor((n - 1) / 2), by = mid(w) - mid(d.w), keep = l => l.map(([x, y]) => [x + by, y]).filter(([x, y]) => x >= 0 && x < w && y < h);
  for (const list of Object.values(LISTS)) d[list] = keep(d[list]);
  d.dogs = d.dogs.map(([k, x, y]) => [k, x + by, y]).filter(([, x, y]) => x >= 0 && x < w && y < h);
  for (const v of d.waves) if (v.at) v.at = keep(v.at);
  d.w = w; d.h = h;
  const [mx, my] = [d.mimi[0] + by, d.mimi[1]], free = [], fits = [];
  for (const p of d.heroes) { const q = { ...p, x: Math.max(0, Math.min(w - 3, p.x + by)), y: Math.min(h - 3, p.y) }; if (!fits.some(o => Math.abs(o.x - q.x) < 3 && Math.abs(o.y - q.y) < 3)) fits.push(q); }
  d.heroes = fits;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (pieceAt(d, x, y)) { clear(d, x, y); forget(d, x, y); } else free.push([x, y]);
  const far = ([x, y]) => Math.abs(x - mx) + Math.abs(y - my);
  d.mimi = free.reduce((a, b) => far(b) < far(a) ? b : a); clear(d, ...d.mimi); forget(d, ...d.mimi);
}

// Another setting: other floor, walls, blocks and music. Nothing moves. room: the same room in the game, i: its place in the list.
export function settle(d, theme, room, i) { d.theme = theme; d.name = theme === room.theme ? room.name : `Room ${i + 1}, ${PLACES[theme].toLowerCase()}`; }

// Back to a room as levels.js has it. The first wave of still catches goes on the map as f, unless a later wave has a different set of them.
export function close(d) {
  const grid = Array.from({ length: d.h }, () => Array(d.w).fill(' ')), set = (l, c) => { for (const [x, y] of l) grid[y][x] = c; };
  const order = l => [...l].sort((a, b) => a[1] - b[1] || a[0] - b[0]), first = d.waves.find(w => STILL.includes(w.kind) && w.at.length);
  if (first) set(first.at, 'f');
  set(d.blocks, '#'); set(d.yarn, 'o'); set(d.boxes, 'B'); set([d.mimi], 'M');
  for (const [kind, x, y] of d.dogs) grid[y][x] = DOGS[kind].key;
  for (const h of d.heroes) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) grid[h.y + j][h.x + i] = PIECES[h.kind];
  return { name: d.name, theme: d.theme, max: d.max, par: d.par, ...(d.bowl && { bowl: true }), ...(d.nip && { nip: true }),
    waves: d.waves.map(w => w === first ? { kind: w.kind } : w.at ? { kind: w.kind, at: order(w.at) } : { kind: w.kind, n: w.n }), map: grid.map(r => r.join('')) };
}

// The room in the words of levels.js, ready to be pasted there.
export function text(d) {
  const r = close(d), q = s => `'${s}'`;
  const wave = w => `{ kind: ${q(w.kind)}${w.at ? `, at: [${w.at.map(t => `[${t.join(', ')}]`).join(', ')}]` : w.n === undefined ? '' : `, n: ${w.n}`} }`;
  return `  { name: ${q(r.name)}, theme: ${q(r.theme)}, max: ${r.max}, par: ${r.par}${r.bowl ? ', bowl: true' : ''}${r.nip ? ', nip: true' : ''},
    waves: [
      ${r.waves.map(wave).join(',\n      ')}],
    map: [${r.map.map(q).join(',\n          ')}] },`;
}
