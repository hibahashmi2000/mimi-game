// A room as the level studio edits it: every piece with its tile. It can be turned back into a room as levels.js has it.
// At most one piece lies on a tile, but a catch can share it with a box, which then hides it, or with a dog, which soon walks off. Catches of different waves can share one too, as they are never out together.
import { build, DOGS, PIECES, ROOMS, STILL, W, H } from './levels.js';

const same = (a, x, y) => a[0] === x && a[1] === y;
export const PLACES = { kitchen: 'Kitchen', living: 'Living room', bedroom: 'Bedroom', garden: 'Garden', party: 'Party' }; // the settings
const LISTS = { block: 'blocks', box: 'boxes' };
// Large set pieces are put down and dragged as a whole. Those of one tile are painted like blocks.
export const isLarge = kind => !!PIECES[kind] && PIECES[kind].w * PIECES[kind].h > 1;
export const flip = kind => ({ arrowLeft: 'arrowRight', arrowRight: 'arrowLeft' })[kind] || kind; // what a piece is in a mirror

const tint = w => ({ kind: w.kind, ...(w.colour && { colour: w.colour }) });

export function open(room) {
  const L = build(room), { name, theme, max, par } = room, copy = l => l.map(t => [...t]);
  return { name, theme, w: L.w, h: L.h, max, par, bowl: !!room.bowl, nip: !!room.nip, hidden: !!room.hidden, pieces: L.pieces.map(({ kind, x, y }) => ({ kind, x, y })),
    mimi: [...L.mimi], blocks: copy(L.blocks), boxes: copy(L.boxes), dogs: copy(L.dogs),
    waves: room.waves.map(w => w.at || STILL.includes(w.kind) ? { ...tint(w), at: copy(w.at || L.treats) } : { kind: w.kind, n: w.n }) }; // n without at: at random places
}

const covers = ({ kind, x: a, y: b }, x, y) => x >= a && x < a + PIECES[kind].w && y >= b && y < b + PIECES[kind].h;
const meet = (p, q) => p.x < q.x + PIECES[q.kind].w && q.x < p.x + PIECES[p.kind].w && p.y < q.y + PIECES[q.kind].h && q.y < p.y + PIECES[p.kind].h;
const mid = n => Math.floor((n - 1) / 2); // the middle one of n tiles, or the one just before the middle
export const middle = p => [p.x + mid(PIECES[p.kind].w), p.y + mid(PIECES[p.kind].h)];
export const pieceAt = (d, x, y) => d.pieces.find(p => isLarge(p.kind) && covers(p, x, y)); // only the large ones
const fits = (d, p, but) => p.x >= 0 && p.y >= 0 && p.x + PIECES[p.kind].w <= d.w && p.y + PIECES[p.kind].h <= d.h && !covers(p, ...d.mimi) && !d.pieces.some(q => q !== but && isLarge(q.kind) && meet(p, q));
// Where a large piece can stand so that it covers this tile, as near as it gets to having it in its middle, or null. It never goes on Mimi or on another large piece. but: the one that is moving
export function spot(d, kind, x, y, but) {
  const { w, h } = PIECES[kind]; let best = null, least = Infinity;
  for (let b = y - h + 1; b <= y; b++) for (let a = x - w + 1; a <= x; a++) {
    const off = Math.abs(a + mid(w) - x) + Math.abs(b + mid(h) - y);
    if (off < least && fits(d, { kind, x: a, y: b }, but)) { best = [a, b]; least = off; }
  }
  return best;
}
const under = p => Array.from({ length: PIECES[p.kind].w * PIECES[p.kind].h }, (_, i) => [p.x + i % PIECES[p.kind].w, p.y + Math.floor(i / PIECES[p.kind].w)]);
const lay = (d, p) => { for (const t of under(p)) { clear(d, ...t); forget(d, ...t); } }; // what lies under a large piece goes
// Moves a large piece so that this tile is in its middle, or as near as can be. False if there is no room.
export function move(d, p, x, y) {
  const s = spot(d, p.kind, x, y, p); if (!s) return false;
  [p.x, p.y] = s; lay(d, p); return true;
}
// A click with a large piece: on open floor it is put there, on one of the same kind it goes, and another kind is swapped, if there is room. mirror: the same on the other side, where that fits
export function click(d, kind, x, y, mirror) {
  const p = pieceAt(d, x, y);
  if (!p) { const at = twins(d, kind, x, y, mirror); for (const [a, b] of at) set(d, kind, a, b); return at.length > 0; }
  const { w } = PIECES[p.kind], other = mirror && d.pieces.find(o => o !== p && o.kind === p.kind && o.y === p.y && o.x === d.w - w - p.x), was = d.pieces;
  d.pieces = was.filter(o => o !== p && o !== other);
  if (p.kind === kind) return true;
  const at = other ? twins(d, kind, ...middle(p), true) : [spot(d, kind, ...middle(p))].filter(Boolean);
  if (at.length < (other ? 2 : 1)) { d.pieces = was; return false; }
  for (const [a, b] of at) set(d, kind, a, b);
  return true;
}
function set(d, kind, x, y) { const p = { kind, x, y }; lay(d, p); d.pieces.push(p); }
// The places a click on open floor would fill
export function twins(d, kind, x, y, mirror) {
  const s = spot(d, kind, x, y); if (!s) return [];
  const p = { kind, x: s[0], y: s[1] }, q = { ...p, x: d.w - PIECES[kind].w - p.x };
  return mirror && !meet(p, q) && fits(d, q) ? [s, [q.x, q.y]] : [s];
}

// All that is on a tile, the top one first: large for any large piece, otherwise the piece itself. wave: whose catches to look at
export function layers(d, x, y, wave) {
  if (pieceAt(d, x, y)) return ['large'];
  if (same(d.mimi, x, y)) return ['mimi'];
  const on = Object.keys(LISTS).filter(k => d[LISTS[k]].some(t => same(t, x, y))), small = d.pieces.find(p => p.x === x && p.y === y), dog = d.dogs.find(([, a, b]) => a === x && b === y);
  return [...on, ...(small ? [small.kind] : []), ...(dog ? [dog[0]] : []), ...(d.waves[wave]?.at?.some(t => same(t, x, y)) ? ['catch'] : [])];
}
export const find = (d, x, y, wave) => layers(d, x, y, wave)[0] || null;
const shares = piece => piece === 'box' || !!DOGS[piece]; // what a catch can be under

function clear(d, x, y) {
  for (const list of Object.values(LISTS)) d[list] = d[list].filter(t => !same(t, x, y));
  d.pieces = d.pieces.filter(p => isLarge(p.kind) || p.x !== x || p.y !== y);
  d.dogs = d.dogs.filter(([, a, b]) => a !== x || b !== y);
}
const forget = (d, x, y) => { for (const w of d.waves) if (w.at) w.at = w.at.filter(t => !same(t, x, y)); };

// Puts a piece on a tile, in place of what was there. A room always has one Mimi: she can be moved, but nothing takes her place.
// Nothing takes the place of a large piece either, but it can be erased. A catch goes under a box or a dog, and never takes its place: it belongs to one wave, and they to all of them. piece: block, box, mimi, catch, erase, a set piece of one tile or a breed. erase takes the top one of what is there. Says whether anything changed.
export function put(d, piece, x, y, wave = 0) {
  if (x < 0 || y < 0 || x >= d.w || y >= d.h) return false;
  const on = layers(d, x, y, wave);
  if (piece === 'erase') return take(d, on[0], x, y, wave);
  if (on.includes(piece) || on[0] === 'mimi' || on[0] === 'large') return false;
  if (piece !== 'catch' || !shares(on[0])) clear(d, x, y);
  if (piece === 'catch') { const w = d.waves[wave]; delete w.n; (w.at ??= []).push([x, y]); return true; }
  if (!shares(piece)) forget(d, x, y);
  if (piece === 'mimi') d.mimi = [x, y]; else if (LISTS[piece]) d[LISTS[piece]].push([x, y]); else if (PIECES[piece]) d.pieces.push({ kind: piece, x, y }); else d.dogs.push([piece, x, y]);
  return true;
}

// Takes one piece off a tile and leaves the others there. Mimi always stays. Says whether anything changed.
export function take(d, piece, x, y, wave = 0) {
  if (!piece || piece === 'mimi' || !layers(d, x, y, wave).includes(piece)) return false;
  if (piece === 'large') { const p = pieceAt(d, x, y); d.pieces = d.pieces.filter(q => q !== p); } else if (piece === 'catch') d.waves[wave].at = d.waves[wave].at.filter(t => !same(t, x, y)); else clear(d, x, y);
  return true;
}
// Moves one piece from x, y to a, b, where it does the same as if it were put there. Not onto Mimi, a large piece or another one of its kind. A large piece moves as far as from x, y to a, b, or not at all.
export function shift(d, piece, x, y, a, b, wave = 0) {
  if (piece !== 'large') return layers(d, x, y, wave).includes(piece) && put(d, piece, a, b, wave) && (piece === 'mimi' || take(d, piece, x, y, wave));
  const p = pieceAt(d, x, y); if (!p || !fits(d, { ...p, x: p.x + a - x, y: p.y + b - y }, p)) return false;
  p.x += a - x; p.y += b - y; lay(d, p); return true;
}

// Another size. Columns come and go on both sides in turn, the first one more on the right, so the middle stays the middle or half a tile beside it, and rows at the bottom. What stood on a lost tile goes with it,
// but Mimi and the large pieces move in. A large piece that then has no room goes too.
export function resize(d, w, h) {
  const by = mid(w) - mid(d.w), inside = (x, y) => x >= 0 && x < w && y < h, keep = l => l.map(([x, y]) => [x + by, y]).filter(t => inside(...t));
  for (const list of Object.values(LISTS)) d[list] = keep(d[list]);
  d.dogs = d.dogs.map(([k, x, y]) => [k, x + by, y]).filter(([, x, y]) => inside(x, y));
  for (const v of d.waves) if (v.at) v.at = keep(v.at);
  const all = d.pieces.map(p => ({ ...p, x: p.x + by })), mimi = [d.mimi[0] + by, d.mimi[1]];
  Object.assign(d, { w, h, pieces: all.filter(p => !isLarge(p.kind) && inside(p.x, p.y)), mimi: [-1, -1] });
  for (const p of all) if (isLarge(p.kind)) { const s = PIECES[p.kind], q = { ...p, x: Math.max(0, Math.min(w - s.w, p.x)), y: Math.max(0, Math.min(h - s.h, p.y)) }; if (fits(d, q)) set(d, q.kind, q.x, q.y); }
  const far = ([x, y]) => Math.abs(x - mimi[0]) + Math.abs(y - mimi[1]), free = Array.from({ length: w * h }, (_, i) => [i % w, Math.floor(i / w)]).filter(t => !pieceAt(d, ...t));
  d.mimi = free.reduce((a, b) => far(b) < far(a) ? b : a); clear(d, ...d.mimi); forget(d, ...d.mimi);
}

// Another setting: other floor, walls, blocks and music. Nothing moves. room: the same room in the game, undefined for a new one. i: its place in the list.
export function settle(d, theme, room, i) { d.theme = theme; d.name = theme === room?.theme ? room.name : `Room ${i + 1}, ${PLACES[theme].toLowerCase()}`; }

// A new room, not in the game yet: the usual size, with nothing in it but Mimi and a first wave that is still empty. i: its place, after the rooms of the game.
export function blank(theme, i) {
  const d = { w: W, h: H, max: 3, par: 60, bowl: false, nip: false, hidden: false, pieces: [], mimi: [mid(W), H - 1], blocks: [], boxes: [], dogs: [], waves: [{ kind: 'fish', at: [] }] };
  settle(d, theme, undefined, i); return d;
}
export const isNew = i => i >= ROOMS.length;
export const number = drafts => drafts.forEach((d, i) => { if (isNew(i)) settle(d, d.theme, undefined, i); }); // new rooms are called by their place, so this follows whenever one comes or goes
const placeOf = name => { const i = ROOMS.findIndex(r => r.name === name); return i < 0 ? ROOMS.findIndex((_, i) => name.startsWith(`Room ${i + 1},`)) : i; };

// Back to a room as levels.js has it. The first wave of still catches goes on the map as f, unless one of them is under a box or a dog, as a tile has only one character.
export function close(d) {
  const grid = Array.from({ length: d.h }, () => Array(d.w).fill(' ')), set = (l, c) => { for (const [x, y] of l) grid[y][x] = c; };
  const order = l => [...l].sort((a, b) => a[1] - b[1] || a[0] - b[0]), still = d.waves.find(w => STILL.includes(w.kind) && w.at.length), first = still?.at.some(t => shares(find(d, ...t))) ? null : still;
  if (first) set(first.at, 'f');
  set(d.blocks, '#'); set(d.boxes, 'o'); set([d.mimi], 'M');
  for (const [kind, x, y] of d.dogs) grid[y][x] = DOGS[kind].key;
  for (const p of d.pieces) set(under(p), PIECES[p.kind].key);
  return { name: d.name, theme: d.theme, max: d.max, par: d.par, ...(d.bowl && { bowl: true }), ...(d.nip && { nip: true }), ...(d.hidden && { hidden: true }),
    waves: d.waves.map(w => w === first ? tint(w) : w.at ? { ...tint(w), at: order(w.at) } : { kind: w.kind, n: w.n }), map: grid.map(r => r.join('')) };
}

// The room in the words of levels.js, ready to be pasted there.
export function text(d) {
  const r = close(d), q = s => `'${s}'`;
  const wave = w => `{ kind: ${q(w.kind)}${w.colour ? `, colour: ${q(w.colour)}` : ''}${w.at ? `, at: [${w.at.map(t => `[${t.join(', ')}]`).join(', ')}]` : w.n === undefined ? '' : `, n: ${w.n}`} }`;
  return `  { name: ${q(r.name)}, theme: ${q(r.theme)}, max: ${r.max}, par: ${r.par}${r.bowl ? ', bowl: true' : ''}${r.nip ? ', nip: true' : ''}${r.hidden ? ', hidden: true' : ''},
    waves: [
      ${r.waves.map(wave).join(',\n      ')}],
    map: [${r.map.map(q).join(',\n          ')}] },`;
}

// The other way round: the rooms in a text that was copied out of the studio, as [place in ROOMS, draft] each, in that order. New rooms have a place after the last one. The text is only read, never run. Fails if there is no room in it.
export function read(words) {
  const from = words.indexOf('{'), plain = words.slice(Math.max(0, from), words.lastIndexOf('}') + 1).replace(/'([^']*)'|(\w+)\s*:/g, (_, s, k) => k ? `"${k}":` : JSON.stringify(s)).replace(/,(\s*[\]}])/g, '$1');
  const list = from < 0 ? [] : JSON.parse(`[${plain}]`); if (!list.length) throw new Error('There is no room in this text');
  return list.map(r => {
    const known = placeOf(r.name), i = known < 0 ? (/^Room (\d+),/.exec(r.name)?.[1] ?? 0) - 1 : known; if (i < 0) throw new Error(`There is no room called ${r.name}`);
    let d; try { d = open(r); } catch { d = renew(relic(r)); }
    if (!d.mimi || !PLACES[d.theme] || r.map.some(m => m.length !== d.w)) throw new Error(`${r.name} is not complete`);
    text(d); return [i, d];
  }).sort((a, b) => a[0] - b[0]);
}

// What the browser keeps: every room that is new or not as it is in the game, by the name it has there.
let BASE; // the rooms of the game as text
export const changed = (d, i) => isNew(i) || text(d) !== (BASE ??= ROOMS.map(r => text(open(r))))[i];
export const pack = drafts => Object.fromEntries(drafts.flatMap((d, i) => changed(d, i) ? [[ROOMS[i]?.name || d.name, d]] : []));
// And back to the drafts of all rooms. A new room that has come into the game since is found there by its name. A plan for a room that has left the game becomes a new room. sound: fails for a draft that is damaged, which is then dropped.
export function unpack(kept, sound) {
  const drafts = ROOMS.map(r => open(r)), used = new Set(), fresh = [];
  const all = Object.entries(kept).flatMap(([key, d]) => { try { const k = renew(d); sound(k); return [[key, k]]; } catch { return []; } });
  for (const exact of [true, false]) for (const [key, d] of all) {
    if (ROOMS.some(r => r.name === key) !== exact) continue;
    const i = exact ? placeOf(key) : placeOf(d.name);
    if (i >= 0 && !used.has(i)) { used.add(i); d.hidden ??= !!ROOMS[i].hidden; drafts[i] = d; continue; }
    if (!/^Room \d+,/.test(key)) d.news = [`This was ${key}, which is no longer in the game. Your plan for it is kept here as a new room.`, d.news].filter(Boolean).join(' ');
    fresh.push(d);
  }
  drafts.push(...fresh); number(drafts); return drafts;
}

// ---- Rooms from before cardboard boxes and the final sizes of the set pieces ----
// They have yarn where the boxes are now, boxes to hide in, and set pieces (heroes) of 3 x 3 tiles.
const OLD = { T: 'table', C: 'chair', D: 'bed', F: 'fountain', W: 'tower' };
// Such a room as it was written then. Fails if it isn't one
function relic(r) {
  const all = c => r.map.flatMap((m, y) => [...m].flatMap((q, x) => q === c ? [[x, y]] : [])), heroes = [], hero = k => k === 'H' ? r.hero : OLD[k];
  r.map.forEach((m, y) => [...m].forEach((c, x) => {
    if (!hero(c)) { if (!' #oBfM'.includes(c) && !Object.values(DOGS).some(q => q.key === c)) throw new Error(`${r.name}: nothing has the key ${c}`); return; }
    if (heroes.some(h => x >= h.x && x < h.x + 3 && y >= h.y && y < h.y + 3)) return;
    if ([0, 1, 2].some(j => r.map[y + j]?.slice(x, x + 3) !== c.repeat(3))) throw new Error(`${r.name}: the piece at ${x},${y} is not complete`);
    heroes.push({ kind: hero(c), x, y });
  }));
  if (!all('M').length) throw new Error(`${r.name}: Mimi is missing`);
  return { name: r.name, theme: r.theme, w: r.map[0].length, h: r.map.length, max: r.max, par: r.par, bowl: !!r.bowl, nip: !!r.nip, heroes, mimi: all('M')[0], blocks: all('#'), yarn: all('o'), boxes: all('B'),
    dogs: Object.entries(DOGS).flatMap(([k, { key }]) => all(key).map(t => [k, ...t])), waves: r.waves.map(w => w.at || STILL.includes(w.kind) ? { kind: w.kind, at: w.at || all('f') } : w) };
}
const count = d => ({ dog: d.dogs.length, block: d.blocks.length, box: d.boxes.length, catch: d.waves.reduce((n, w) => n + (w.at?.length || 0), 0) });
const many = (n, word) => `${n} ${word}${n === 1 ? '' : word === 'box' || word === 'catch' ? 'es' : 's'}`;
// A draft kept by an older studio, as one of today. Each set piece stays where it was, as nearly as its real size allows, and takes away as little as possible. news: what the user should know about it.
export function renew(old) {
  if (old.pieces) return old;
  const { hero, heroes = hero ? [hero] : [], yarn = [], boxes = [], ...rest } = old, d = { w: W, h: H, ...rest, boxes: yarn, pieces: [] }, before = count(d), news = [], todo = heroes.map(h => ({ kind: h.kind === 'chair' ? 'couch' : h.kind, x: h.x, y: h.y }));
  const cost = p => under(p).reduce((n, [x, y]) => n + (d.dogs.some(([, a, b]) => a === x && b === y) ? 5 : 0) + [d.blocks, d.boxes, ...d.waves.map(w => w.at || [])].filter(l => l.some(t => same(t, x, y))).length + (todo.some(o => x >= o.x && x < o.x + 3 && y >= o.y && y < o.y + 3) ? 20 : 0), 0);
  for (let o; (o = todo.shift());) {
    const { kind } = o, s = PIECES[kind], i = todo.findIndex(q => q.kind === kind && q.y === o.y && q.x === d.w - 3 - o.x), pair = i >= 0 ? todo.splice(i, 1)[0] : null; // the same on both sides stays so
    const near = (from, n) => [from, from + 3 - n].sort((a, b) => b - a); let best = null, least = Infinity;
    for (const y of near(o.y, s.h).sort(a => a === o.y ? -1 : 1)) for (const x of near(o.x, s.w)) {
      const all = [{ kind, x, y }, ...(pair ? [{ kind, x: d.w - s.w - x, y }] : [])], n = all.reduce((n, p) => n + cost(p), 0);
      if (n < least && all.every(p => fits(d, p)) && !(pair && meet(...all))) { best = all; least = n; }
    }
    if (!best) best = [o, pair].filter(Boolean).flatMap(q => { const t = spot(d, kind, q.x + 1, q.y + 1); if (!t) news.push(`There was no room left for the ${NAMES[kind]}.`); return t ? [{ kind, x: t[0], y: t[1] }] : []; });
    for (const p of best) if (fits(d, p)) set(d, kind, p.x, p.y);
  }
  const kinds = [...new Set(d.pieces.map(p => p.kind))], after = count(d), gone = Object.keys(before).filter(k => after[k] < before[k]).map(k => many(before[k] - after[k], k));
  if (kinds.length) news.unshift(`Set pieces have their real size now: ${kinds.map(k => `${NAMES[k]} ${PIECES[k].w} × ${PIECES[k].h}`).join(', ')}.`);
  if (gone.length) news.push(`Taken away to make room: ${gone.join(', ')}.`);
  if (boxes.length) news.push('The box to hide in is no longer in the game, so it is gone here too.');
  if (news.length) d.news = `${news.join(' ')} Look this room over.`;
  return d;
}
const NAMES = { table: 'table', couch: 'couch', bed: 'bed', fountain: 'fountain', tower: 'cat tree' };
