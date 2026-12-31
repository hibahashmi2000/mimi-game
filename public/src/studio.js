// The level studio: what is in a room on the left, and the room itself on the right, still, moving or being played.
// It never changes how a dog or a catch behaves, only which there are and where they start. Changes stay in this browser until they are copied out.
import { Game, DIRS } from './game.js';
import { ROOMS, DOGS, KINDS, STILL, SIZE, PIECES, COLOURS, hueOf, build } from './levels.js';
import { open, close, text, read, put, find, layers, take, shift, resize, pieceAt, middle, isLarge, flip, twins, move, click, settle, blank, isNew, number, changed as differs, pack, unpack, PLACES } from './draft.js';
import { score, check, small as smallBlocks, WEIGHTS } from './rules.js';
import { View } from './render.js';
import { boxSprite, dogSprite, mimiSprite, mouseSprite, pigeonSprite, frogSprite, dotSprite, bagSprite, bellSprite, chickSprite } from './sprites.js';
import { Pix, big } from './pix.js';
import { T, UI, block, piece, fire, flatPiece } from './tiles.js';

const $ = id => document.getElementById(id);
const el = (tag, more = {}, ...inside) => { const e = Object.assign(document.createElement(tag), more); e.append(...inside); return e; };
const copy = (s, h) => { const c = el('canvas', { width: s.width, height: s.height }); c.getContext('2d').drawImage(s, 0, 0); if (h) c.style.height = h + 'px'; return c; };
for (const [k, v] of Object.entries({ ink: UI.line, soft: UI.soft, page: UI.page[1], paper: UI.paper, edge: UI.edge[1], deep: UI.edge[2], 'btn-bg': UI.btn[0], 'btn-hi': UI.edge[0], 'go-bg': UI.go[0] })) document.documentElement.style.setProperty('--' + k, v);

// Words for what the rules in game.js do. They are only to read.
const DOG = {
  bulldog: ['Bulldog', 'Walks straight on and turns right when something is in the way. Never looks for Mimi. Boxes stop it.'],
  puppy: ['Puppy', 'Walks straight on and turns any way when something is in the way. Never looks for Mimi. Boxes stop it.'],
  pug: ['Pug', 'Chases Mimi slowly by the shortest open way. Boxes stop it.'],
  dalmatian: ['Dalmatian', 'Chases Mimi fast by the shortest open way. Boxes stop it.'],
  dachshund: ['Dachshund', 'Goes straight for Mimi and digs through boxes, one in 1.5 seconds.'],
  shepherd: ['Shepherd', 'Chases Mimi. When boxes shut it off, it growls for a second and smashes all those around it.'],
  collie: ['Collie', 'Goes straight for Mimi, fast, and destroys a whole row of boxes at once after 1.5 seconds.'],
  beagle: ['Beagle', 'Wanders with its nose down for 6 seconds, howls, then chases Mimi for 6 seconds. Boxes stop it.'],
  greyhound: ['Greyhound', 'Wanders until it sees Mimi in a clear line, then charges faster than she runs. Boxes stop it.'],
  poodle: ['Poodle', 'Chases Mimi and jumps over single boxes. Two in a row stop it.'],
  terrier: ['Terrier', 'Chases Mimi, and tunnels under boxes when it is shut off.'],
};
const CATCH = {
  fish: ['Bagged fish', 'Lies still.', (hue = 0) => bagSprite(0, hue)], bell: ['Bell ball', 'Lies still.', (hue = 0) => bellSprite(hue)],
  chick: ['Wind-up chick', 'Trundles about slowly and never notices Mimi.', () => chickSprite(false, 1)],
  pigeon: ['Pigeon', 'Struts about, and flutters over a single box or block now and then.', () => pigeonSprite(0, false, 'stand')],
  frog: ['Frog', 'Hops away from Mimi, a little slower than she runs.', () => frogSprite(false, 0)],
  dot: ['Laser dot', 'Holds still for a few seconds, then turns up somewhere else.', () => dotSprite(1)],
  mouse: ['Mouse', 'Runs from Mimi exactly as fast as she does. It has to be cut off, or trapped under a box.', () => mouseSprite(false, 0)],
};
const COLOUR = { orange: 'Orange', red: 'Red and white', violet: 'Violet', blue: 'Blue', pink: 'Pink', purple: 'Purple' };
const picture = w => CATCH[w.kind][2](hueOf(w) ?? 0); // the same one as in the bar under the room
const BLOCK = { kitchen: 'Counter', garden: 'Hedge', party: 'Cloth table' };
// The set pieces: name, and what each does. Which list one goes in follows from its size and rule in levels.js, so a new one shows up by itself.
const PIECE = {
  table: ['Table'], couch: ['Couch'], bed: ['Bed'], fountain: ['Fountain'], tower: ['Cat tree'], well: ['Well'], washer: ['Washer'],
  stoveBlue: ['Blue stove'], stoveBrown: ['Brown stove'], brickRed: ['Red brick'], brickBlue: ['Blue brick'], brickYellow: ['Yellow brick'], log: ['Cut log'],
  campfire: ['Campfire', 'Costs Mimi a heart, on its own tile only. A box puts it out, and is burned after 3 seconds. Taken off sooner, she has 3 seconds to cross. Dogs and catches go round it.'],
  vent: ['Floor vent', 'Blows away the box on it after 1 second. Everyone can walk on it.'],
  puddle: ['Puddle', 'Stops Mimi and her boxes, but no dog and no catch.'],
  ...Object.fromEntries(['Up', 'Down', 'Left', 'Right'].map(k => [`arrow${k}`, [`Arrow ${k.toLowerCase()}`, 'Carries Mimi, dogs and catches the way it points. If that way is blocked, they can step off any side.']])),
};
const about = k => PIECE[k]?.[1] || 'Blocks the way for everyone, and nothing breaks it.';
const drawn = kind => { const { w, h, rule, dir } = PIECES[kind]; return rule === 'block' ? piece(kind, w, h) : rule === 'fire' ? fire(1) : flatPiece(rule === 'wet' ? 'puddle' : rule, {}, dir); };

// ---- What has been changed, and what it was before ----
const KEY = 'mimi-studio';
let drafts = ROOMS.map(r => open(r)), now = 0, wave = 0, tool = 'select', sel = null, mode = 'edit', shown = null;
const past = [], future = [];
try {
  drafts = unpack(JSON.parse(localStorage.getItem(KEY) || '{}'), d => { score(build(close(d))); text(d); });
} catch { /* storage is optional */ }
const changed = i => differs(drafts[i], i), state = i => [drafts[i].hidden && 'hidden', isNew(i) ? 'new' : changed(i) && 'changed'].filter(Boolean).join(', ');
const seen = () => drafts.flatMap((d, i) => d.hidden ? [] : [i]); // the rooms that players see, in order
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(pack(drafts))); } catch { /* storage is optional */ } };
const room = () => drafts[now], level = i => build(close(drafts[i]));
// Runs one change and remembers how the room was before it.
function change(f) { const was = JSON.stringify(room()); f(room()); done(was); }
function done(was) {
  if (JSON.stringify(room()) !== was) { past.push([now, was]); if (past.length > 300) past.shift(); future.length = 0; store(); }
  refresh();
}
// The same for a change to the list of rooms itself, which remembers all of them.
function rearrange(f) { past.push([now, JSON.stringify(drafts), true]); future.length = 0; f(); number(drafts); wave = 0; shown = sel = null; store(); refresh(); }
function travel(from, to) {
  const step = from.pop(); if (!step) return;
  const [i, was, all] = step; to.push(all ? [now, JSON.stringify(drafts), true] : [i, JSON.stringify(drafts[i])]);
  if (all) { drafts = JSON.parse(was); shown = sel = null; } else drafts[i] = JSON.parse(was);
  now = i; store(); refresh();
}

// ---- The room on the right ----
const view = new View($('game')), marks = $('marks').getContext('2d'), held = [], input = { tap: null, box: false, swish: false };
let game = null, L = null, clock = 0, last = 0, hover = null, stroke = null;
const quiet = L => ({ ...L, max: 0, bowl: false, nip: false });
function setup(L, n) { // the room at the start of wave n
  const g = new Game(now, Math.random, L); if (n) { g.critters = []; g.startWave(n); }
  g.events.length = 0; return g;
}
function restart() {
  held.length = 0; Object.assign(input, { tap: null, box: false, swish: false });
  L = level(now); game = setup(mode === 'edit' ? quiet(L) : L, wave); view.start(game); $('marks').width = view.vw; $('marks').height = view.vh; paint();
}
// The selected piece: { piece, x, y }, as layers in draft.js names it. A large one has the tile of its top left corner.
const top = (piece, x, y) => { if (!piece) return null; const p = piece === 'large' && pieceAt(room(), x, y); return p ? { piece, x: p.x, y: p.y } : { piece, x, y }; };
const kindOf = s => s.piece === 'large' ? pieceAt(room(), s.x, s.y).kind : s.piece;
const isOn = (s, x, y) => !!s && (s.piece === 'large' ? pieceAt(room(), x, y) === pieceAt(room(), s.x, s.y) : s.x === x && s.y === y);
const still = s => s && layers(room(), s.x, s.y, wave).includes(s.piece) ? s : null;
function paint() { // outlines: where the piece would go, and what a finding is about
  marks.clearRect(0, 0, view.vw, view.vh); if (mode !== 'edit') return;
  const box = (x, y, c, { w: a, h: b } = { w: 1, h: 1 }, w = 3) => { for (const [n, q] of [[w + 3, '#fff'], [w, c]]) { marks.lineWidth = n; marks.strokeStyle = q; marks.strokeRect((x + 1) * T + 2, (y + 1) * T + 2, a * T - 4, b * T - 4); } };
  const { waves: all, boxes, dogs } = room(), w = all[wave], over = new Set([...boxes, ...dogs.map(([, x, y]) => [x, y])].map(String));
  for (const [x, y] of w.at || []) if (over.has(`${x},${y}`)) { // a catch under a box or a dog can't be seen, so a small picture of it stands in the corner
    const a = (x + 1) * T + 13, b = (y + 1) * T + 13; marks.fillStyle = UI.line; marks.fillRect(a, b, 19, 19); marks.fillStyle = '#fff'; marks.fillRect(a + 1, b + 1, 17, 17); marks.imageSmoothingEnabled = false; marks.drawImage(picture(w), a + 1, b + 1, 16, 16);
  }
  for (const [x, y] of shown?.at || []) box(x, y, UI.go[0]);
  if (sel) box(sel.x, sel.y, UI.mark[2], sel.piece === 'large' ? PIECES[kindOf(sel)] : undefined, 4);
  $('marks').style.cursor = '';
  if (!hover) return;
  if (tool === 'select') {
    const s = stroke ? null : top(find(room(), ...hover, wave), ...hover); $('marks').style.cursor = stroke?.moved ? 'grabbing' : s ? 'grab' : 'default';
    if (s && !isOn(sel, ...hover)) box(s.x, s.y, UI.line, s.piece === 'large' ? PIECES[kindOf(s)] : undefined, 2);
    return;
  }
  const on = tool !== 'erase' && pieceAt(room(), ...hover); $('marks').style.cursor = on ? 'grab' : '';
  const big = stroke?.held || on;
  if (big) box(big.x, big.y, UI.line, PIECES[big.kind], 2);
  else if (isLarge(tool)) for (const [x, y] of twins(room(), tool, ...hover, $('mirror').checked)) box(x, y, UI.line, PIECES[tool], 2);
  else for (const [x, y] of both(...hover)) box(x, y, UI.line, undefined, 2);
}
const alone = t => t === 'mimi' || t in DOG; // pieces the mirror leaves alone
const both = (x, y) => !$('mirror').checked || alone(tool) || x === room().w - 1 - x ? [[x, y]] : [[x, y], [room().w - 1 - x, y]];
const tileAt = e => { const { w: W, h: H } = room(), r = $('marks').getBoundingClientRect(), x = Math.floor((e.clientX - r.x) / r.width * (W + 2)) - 1, y = Math.floor((e.clientY - r.y) / r.height * (H + 2)) - 1; return x >= 0 && y >= 0 && x < W && y < H ? [x, y] : null; };
function dab(t) { // one tile of a stroke. A stroke that starts on the same piece takes it away.
  if (!t || (stroke.at && stroke.at[0] === t[0] && stroke.at[1] === t[1])) return;
  stroke.at = t; let any = false;
  if (stroke.grab !== undefined) { // a set piece is dragged: always from how the room was, so it only clears the place where it ends up
    if (!stroke.from) { stroke.from = t; return; }
    const d = JSON.parse(stroke.was), p = d.pieces[stroke.grab], [x, y] = middle(p); stroke.moved = true;
    if (move(d, p, x + t[0] - stroke.from[0], y + t[1] - stroke.from[1])) { stroke.held = p; drafts[now] = d; restart(); summary(); }
    return;
  }
  both(...t).forEach(([x, y], i) => { const p = i ? flip(stroke.piece) : stroke.piece; any = (stroke.off ? take : put)(room(), p, x, y, wave) || any; });
  if (any) { restart(); summary(); }
}
// With the Select tool: a press selects the top piece of a tile, or keeps the one that is selected there, and then drags it. Always from how the room was, so it only clears the place where it ends up.
function drag(t) {
  if (!sel || !t || String(t) === String(stroke.at)) return;
  stroke.at = t;
  const { home, from, was } = stroke, [x, y] = [home.x + t[0] - from[0], home.y + t[1] - from[1]], old = drafts[now]; drafts[now] = JSON.parse(was);
  if ((x !== home.x || y !== home.y) && !shift(room(), home.piece, home.x, home.y, x, y, wave)) { drafts[now] = old; return; }
  sel = { ...home, x, y }; stroke.moved = true; restart(); summary();
}
// The selected piece one tile on, or taken away
function nudge(x, y) { const s = sel; change(d => { if (shift(d, s.piece, s.x, s.y, s.x + x, s.y + y, wave)) sel = { ...s, x: s.x + x, y: s.y + y }; }); }
const remove = () => { const s = sel; change(d => take(d, s.piece, s.x, s.y, wave)); };
$('marks').addEventListener('pointerdown', e => {
  if (mode !== 'edit' || e.button) return;
  const t = tileAt(e); if (!t) return;
  $('marks').setPointerCapture(e.pointerId); hover = t;
  if (tool === 'select') {
    const kept = isOn(sel, ...t); if (!kept) sel = top(find(room(), ...t, wave), ...t);
    stroke = { was: JSON.stringify(room()), select: true, kept, home: sel, from: t, at: t }; chosen(); return paint();
  }
  stroke = { was: JSON.stringify(room()), piece: tool, off: !['mimi', 'erase'].includes(tool) && layers(room(), ...t, wave).includes(tool) }; // off: it is there already, so this stroke takes it away
  if (tool !== 'erase' && pieceAt(room(), ...t)) { stroke.held = pieceAt(room(), ...t); stroke.grab = room().pieces.indexOf(stroke.held); } else if (isLarge(tool)) stroke.moved = false;
  if (stroke.grab !== undefined || !isLarge(tool)) dab(t);
  paint();
});
$('marks').addEventListener('pointermove', e => { const t = tileAt(e); if (String(t) === String(hover)) return; hover = t; if (stroke?.select) drag(t); else if (stroke && (stroke.grab !== undefined || !isLarge(tool))) dab(t); paint(); });
const lift = e => {
  if (stroke?.select) { // a click on the piece that was selected already goes on to the next one on that tile
    const { was, kept, moved, from } = stroke; stroke = null;
    if (kept && !moved && sel && sel.piece !== 'large') { const l = layers(room(), ...from, wave); sel = top(l[(l.indexOf(sel.piece) + 1) % l.length], ...from); }
    return done(was);
  }
  if (!stroke) return; const { was, moved, grab } = stroke, at = grab !== undefined ? stroke.from : hover; stroke = null;
  if (isLarge(tool) && !moved && at && (grab !== undefined || !pieceAt(room(), ...at)) && e.type === 'pointerup') click(room(), tool, ...at, $('mirror').checked); // a set piece is put down when the button is let go
  done(was);
};
for (const k of ['pointerup', 'pointercancel']) $('marks').addEventListener(k, lift);
$('marks').addEventListener('pointerleave', () => { hover = null; paint(); });

function fit() {
  if (mode === 'compare') return;
  const s = $('stage'), stacked = matchMedia('(max-width:1180px)').matches, dpr = devicePixelRatio || 1;
  const k = Math.max(.5, Math.min((s.clientWidth - 4) / view.vw, (stacked ? Math.max(320, innerHeight - 170) : s.clientHeight - 4) / view.vh));
  const even = Math.floor(k * dpr * 2 + .02) / 2 / dpr, z = even / k > .85 ? even : k; // as in the game: each of the art's pixels fills whole screen pixels
  view.size(Math.max(1, Math.ceil(z * dpr))); $('game').style.width = view.vw * z + 'px'; $('game').style.height = view.vh * z + 'px'; $('board').style.margin = '2px';
}
new ResizeObserver(fit).observe($('stage'));

const time = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function loop(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; clock += dt;
  if (mode !== 'compare') {
    if (mode !== 'edit' && game.state === 'play') {
      const watch = mode === 'watch', step = watch ? { dirs: [] } : { dirs: held, ...input };
      if (watch || $('endless').checked) game.safe = Math.max(game.safe, .5);
      game.update(dt, step); if (!watch) { input.tap = game.mimi.mv && step.tap ? step.tap : null; input.box = input.swish = false; }
      for (const e of game.events.splice(0)) view.event(e);
      if (watch && (game.wave !== wave || game.state !== 'play')) restart(); // Mimi has caught them all by sitting there
      status();
    }
    view.tick(dt); view.draw(clock);
  }
  requestAnimationFrame(loop);
}
function status() {
  const n = game.level.waves.length, line = game.state === 'won' ? `Cleared in ${time(game.time)}, ${game.hits ? `${game.hits} ${game.hits > 1 ? 'lives' : 'life'} lost` : 'no life lost'}`
    : game.state === 'lost' ? `Lost after ${time(game.time)}` : mode === 'watch' ? '' : `Wave ${game.wave + 1} of ${n}, ${game.left} left. ${time(game.time)}. ${$('endless').checked ? '' : `Lives: ${game.lives}`}`;
  if ($('status').textContent !== line) $('status').textContent = line;
}

// ---- The panels ----
const pressed = (b, on) => { b.setAttribute('aria-pressed', !!on); return b; };
function go(m) { mode = m; if (m === 'edit') $('status').textContent = ''; refresh(); }
function pick(t) { tool = t; if (t !== 'select') sel = null; if (mode !== 'edit') return go('edit'); palette(); hint(); chosen(); paint(); }
const palettes = {};
const pointer = () => { const r = new Pix(11, 15); r.art(0, 0, ['#..........', '##.........', '#w#........', '#ww#.......', '#www#......', '#wwww#.....', '#wwwww#....', '#wwwwww#...', '#wwwwwww#..', '#wwwww####.', '#ww#ww#....', '#w#.#ww#...', '##..#ww#...', '.....##....', '...........'], { '#': UI.line, w: '#fff' }); return big(r); };
function palette() {
  const { theme } = room(), pic = c => { const s = el('span', { className: 'pic' }); s.append(c); return s; };
  const fit = s => { const c = copy(s), k = Math.min(1, 40 / s.height, 64 / s.width); c.style.width = s.width * k + 'px'; return c; };
  const list = [['block', BLOCK[theme] || 'Furniture', () => fit(block(theme, {}, 0))], ['box', 'Box', () => fit(boxSprite())],
    ['mimi', 'Mimi', () => copy(mimiSprite('down', 'sit', 1, 'calm'), 42)], ];
  const tools = [['select', 'Select', () => pointer()], ['erase', 'Eraser', () => el('b', { textContent: '✕' })]];
  if (palettes.theme !== theme) { // draw the pictures only when they change
    palettes.theme = theme; palettes.all = [];
    const make = (box, l) => box.replaceChildren(...l.map(([k, name, art]) => { const b = el('button', {}, pic(art()), name); b.onclick = () => pick(k); b.onpointerenter = () => note(k); b.onpointerleave = () => note(tool); palettes.all.push([k, b]); return b; }));
    make($('tools'), tools); make($('room'), list); for (const [id, ok] of [['large', isLarge], ['small', k => !isLarge(k) && PIECES[k].rule === 'block'], ['special', k => PIECES[k].rule !== 'block']]) make($(id), Object.keys(PIECES).filter(ok).map(k => [k, PIECE[k]?.[0] || k, () => fit(drawn(k))]));
    make($('dogs'), Object.entries(DOG).map(([k, [name]]) => [k, name, () => copy(dogSprite(k, 'down', 'sit', 'on'), 42)]));
  }
  for (const [k, b] of palettes.all) pressed(b, k === tool);
  note(tool);
}
const NOTE = { block: 'Blocks the way for everyone.', box: 'A cardboard box that stands there from the start, just like one Mimi laid down.', mimi: 'Click where Mimi starts.', erase: 'Takes a piece away, the top one first. Mimi can only be moved.', select: 'To get to a catch under a box or a dog, click the tile a second time.', ...Object.fromEntries(Object.entries(PIECES).map(([k, { w, h }]) => [k, `${PIECE[k]?.[0] || k}, ${w} × ${h}: ${about(k)}`])) };
const words = k => k === 'catch' ? CATCH[room().waves[wave].kind][1] : DOG[k] ? `${DOG[k][0]}: ${DOG[k][1]} Speed: ${Math.round(DOGS[k].speed * 100)}% of Mimi’s.` : NOTE[k];
function note(k) { $('note').textContent = words(k); }
const called = k => k === 'catch' ? CATCH[room().waves[wave].kind][0] : k === 'block' ? BLOCK[room().theme] || 'Furniture' : { box: 'Box', mimi: 'Mimi' }[k] || DOG[k]?.[0] || PIECE[k]?.[0] || k;
function chosen() { // the card of the selected piece
  sel = still(sel); $('chosen').hidden = !sel || mode !== 'edit'; if (!sel) return;
  const k = kindOf(sel), more = layers(room(), sel.x, sel.y, wave).filter(p => p !== sel.piece), about = words(k), gone = el('button', { textContent: 'Remove', title: 'Remove (Delete)' }); gone.onclick = remove;
  $('chosen').replaceChildren(el('h2', { textContent: 'Selected' }), el('b', { textContent: called(k) }), el('p', { textContent: k === 'mimi' ? 'Drag her to another place. A room always has one Mimi.' : about.replace(/^[^:.]*: /, '') }),
    ...(more.length ? [el('p', { textContent: `On the same tile: ${more.map(p => called(p).toLowerCase()).join(', ')}. Click there again to select it.` })] : []), ...(k === 'mimi' ? [] : [gone]));
}

function waves() {
  const all = room().waves;
  $('waves').replaceChildren(...all.map((w, i) => {
    const [name, about, art] = CATCH[w.kind], n = w.at ? w.at.length : w.n, li = el('li', { className: i === wave ? 'on' : '' });
    const choose = el('button', { className: 'pick', title: `Show wave ${i + 1} and place its catches` }, `${i + 1}`, copy(picture(w), 28), `× ${n}`); pressed(choose, i === wave && tool === 'catch'); choose.setAttribute('aria-label', `Wave ${i + 1}: ${n} ${name}`);
    choose.onclick = () => { wave = i; tool = 'catch'; go(mode === 'compare' ? 'edit' : mode); };
    const kind = el('select', {}, ...KINDS.map(k => el('option', { value: k, textContent: CATCH[k][0], selected: k === w.kind }))); kind.setAttribute('aria-label', `Kind of catch in wave ${i + 1}`);
    kind.onchange = () => { wave = i; tool = 'catch'; change(d => { const q = d.waves[i]; q.kind = kind.value; delete q.colour; if (STILL.includes(q.kind) && !q.at) { q.at = []; delete q.n; } }); };
    const small = (t, label, off, f) => { const b = el('button', { className: 'small', textContent: t, title: label, disabled: off }); b.setAttribute('aria-label', `${label}: wave ${i + 1}`); b.onclick = f; return b; };
    const swap = j => () => { wave = j; change(d => { [d.waves[i], d.waves[j]] = [d.waves[j], d.waves[i]]; }); };
    li.append(choose, kind, small('↑', 'Earlier', !i, swap(i - 1)), small('✕', 'Remove', all.length < 2, () => { wave = Math.min(wave > i ? wave - 1 : wave, all.length - 2); change(d => { d.waves.splice(i, 1); }); }));
    if (COLOURS[w.kind]) {
      const paint = (c, label, ...inside) => { const b = pressed(el('button', { title: label }, ...inside), w.colour === c); b.setAttribute('aria-label', label); b.onclick = () => { wave = i; tool = 'catch'; change(d => { if (c) d.waves[i].colour = c; else delete d.waves[i].colour; }); }; return b; };
      const row = el('div', { className: 'colours' }, ...COLOURS[w.kind].map((c, hue) => paint(c, COLOUR[c] || c, copy(art(hue), 28))), paint(undefined, 'Mixed colours', 'Mixed'));
      row.setAttribute('role', 'group'); row.setAttribute('aria-label', `Colour of wave ${i + 1}`); li.append(row);
    }
    if (!w.at) li.append(el('p', { textContent: `They turn up at random places, ${room().max} at a time. Click in the room to choose the places yourself.` }));
    else if (i === wave) li.append(el('p', { textContent: about }));
    return li;
  }));
  $('addWave').disabled = all.length >= 6;
}
$('addWave').onclick = () => { const used = room().waves.map(w => KINDS.indexOf(w.kind)), kind = KINDS[Math.min(KINDS.length - 1, Math.max(...used) + 1)]; wave = room().waves.length; tool = 'catch'; change(d => { d.waves.push({ kind, at: [] }); }); };
$('theme').append(...Object.entries(PLACES).map(([k, name]) => el('option', { value: k, textContent: name })));
$('theme').onchange = () => change(d => settle(d, $('theme').value, ROOMS[now], now));
for (const k of ['w', 'h']) { $(k).onchange = () => { shown = null; change(d => resize(d, +$('w').value, +$('h').value)); }; }
$('par').onchange = () => change(d => { d.par = Math.max(5, Math.min(600, Math.round(+$('par').value) || d.par)); });
for (const k of ['bowl', 'nip']) $(k).onchange = () => change(d => { d[k] = $(k).checked; });

const PARTS = { catches: 'Catches', dogs: 'Dogs', layout: 'Layout' };
const meter = (n, most) => { const m = el('div', { className: 'meter' }), i = el('i'); i.style.width = `${100 * n / most}%`; m.append(i); return m; };
function summary() { // score, findings and the list of rooms
  const all = drafts.map((_, i) => { const l = level(i); return [l, score(l)]; }), [l, s] = all[now], was = isNew(now) ? 0 : score(build(ROOMS[now])).total;
  $('score').replaceChildren(el('h2', { textContent: 'Difficulty' }), el('div', { className: 'total' }, el('b', { textContent: s.total }), 'of 100'), ...(changed(now) ? [el('p', { className: 'was', textContent: isNew(now) ? 'A new room, not in the game yet' : `${was} in the game now` })] : []),
    ...Object.entries(PARTS).map(([k, name]) => el('div', { className: 'part' }, el('span', { textContent: name }), el('span', { textContent: `${s.parts[k]} of ${WEIGHTS.most[k]}` }), meter(s.parts[k], WEIGHTS.most[k]))));
  const list = check(l, all[seen().filter(i => i < now).pop()]?.[0]); shown = list.find(f => f.text === shown?.text && f.at.length) || null;
  $('found').replaceChildren(...(list.length ? list.map(f => {
    const li = el('li', { className: f.bad ? 'bad' : '' }); if (!f.at.length) { li.textContent = f.text; return li; }
    const b = el('button', {}, f.text, el('span', { textContent: shown === f ? 'Hide where' : 'Show where' })); pressed(b, shown === f);
    b.onclick = () => { shown = shown === f ? null : f; if (mode !== 'edit') mode = 'edit'; refresh(); }; li.append(b); return li;
  }) : [el('li', { textContent: 'Everything fits the rules.' })]));
  $('news').hidden = !room().news; $('newsText').textContent = room().news || '';
  $('which').replaceChildren(...all.map(([l, s], i) => el('option', { value: i, selected: i === now, textContent: `${l.name.startsWith('Room ') ? '' : `${i + 1}. `}${l.name}: ${s.total}/100${state(i) && ` (${state(i)})`}` })));
  const bad = list.some(f => f.bad), n = drafts.filter((_, i) => changed(i)).length;
  const b = document.querySelector('[data-mode=play]'); b.disabled = bad; b.title = bad ? 'The room can’t be played yet. See Check.' : '';
  $('copy').disabled = !n; $('copy').textContent = n ? `Copy changes (${n})` : 'No changes yet';
  $('undo').disabled = !past.length; $('redo').disabled = !future.length; $('reset').disabled = !changed(now); $('reset').hidden = isNew(now); $('drop').hidden = !isNew(now);
  const place = seen().indexOf(now); $('shown').checked = place >= 0; $('shown').disabled = place >= 0 && seen().length < 2; // the game needs at least one
  $('level').textContent = place >= 0 ? `(level ${place + 1})` : '(hidden)'; $('prev').disabled = !now; $('next').disabled = now === drafts.length - 1;
  return { all, bad };
}
function hint() {
  $('hint').textContent = mode === 'watch' ? 'Mimi sits still and can’t be hurt, so you can see how the others move.' : mode === 'play' ? 'Arrow keys or WASD to move, Space for boxes, X to swish, Esc to go back to editing. Pick a wave on the left to start from there.'
    : tool === 'select' ? 'Click a piece to select it. Drag it or use the arrow keys to move it, Delete to remove it.' : isLarge(tool) ? 'Click to place. Drag a large piece to move it. Click one to take it away, or to swap it for another kind.' : tool === 'mimi' ? 'Click where it goes.' : tool === 'erase' ? 'Click or drag to take pieces away.' : 'Click or drag to place. Click the same piece again to take it away.';
}
function compare(all) {
  const head = ['Room', '', 'Difficulty', 'Catches', 'Dogs', 'Size', 'Blocks', 'Special', 'Boxes', 'Star time'].map((t, i) => el('th', { textContent: t, scope: 'col', className: i > 4 ? 'num' : '' }));
  const rows = all.map(([l, s], i) => {
    const c = el('canvas', { className: 'room' }), v = new View(c), g = new Game(i, () => .5, quiet(l)); v.size(1); v.start(g); v.draw(0);
    const b = el('button', { textContent: l.name }); b.onclick = () => { visit(i); go('edit'); };
    const many = l => { const d = el('div', { className: 'many' }); d.append(...l); return d; }, num = n => el('td', { className: 'num', textContent: n });
    return el('tr', {}, el('td', {}, b, el('div', { className: 'small-text', textContent: `${PLACES[l.theme]}${state(i) && `, ${state(i)}`}` })), el('td', {}, c),
      el('td', {}, el('b', { textContent: s.total }), meter(s.total, 100), el('div', { className: 'small-text', textContent: Object.keys(PARTS).map(k => `${k} ${s.parts[k]}`).join(', ') })),
      el('td', {}, many(l.waves.map(w => el('span', { title: CATCH[w.kind][0] }, copy(picture(w), 24), ` × ${w.n}`)))), el('td', {}, many(l.dogs.map(([k]) => el('span', { textContent: DOG[k][0] })))), num(`${l.w} × ${l.h}`), num(l.blocks.length + smallBlocks(l).length), num(l.pieces.filter(p => PIECES[p.kind].rule !== 'block').length), num(l.boxes.length), num(time(l.par)));
  });
  $('compare').replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, ...head)), el('tbody', {}, ...rows)));
}
function visit(i) { if (i < 0 || i >= drafts.length || i === now) return; now = i; wave = 0; shown = sel = null; refresh(); }
function refresh() {
  wave = Math.min(wave, room().waves.length - 1); sel = still(sel);
  const { all, bad } = summary(); if (bad && mode === 'play') mode = 'edit';
  document.body.className = mode; $('work').hidden = mode === 'compare'; $('compare').hidden = mode !== 'compare';
  for (const b of $('modes').children) pressed(b, b.dataset.mode === mode);
  for (const b of document.querySelectorAll('[data-for]')) b.hidden = !b.dataset.for.split(' ').includes(mode);
  for (const k of ['w', 'h']) $(k).replaceChildren(...[...new Set([...SIZE, room()[k]])].map(n => el('option', { value: n, textContent: n }))); // a kept room can have a size that is no longer offered
  for (const k of ['w', 'h', 'theme']) $(k).value = room()[k];
  $('par').value = room().par; for (const k of ['bowl', 'nip']) $(k).checked = room()[k];
  palette(); waves(); hint(); chosen();
  if (mode === 'compare') compare(all); else { restart(); fit(); }
}

$('modes').onclick = e => { const m = e.target.closest('button')?.dataset.mode; if (m) { go(m); if (m === 'play') e.target.blur(); } };
$('which').onchange = () => visit(+$('which').value);
$('prev').onclick = () => visit(now - 1); $('next').onclick = () => visit(now + 1);
$('undo').onclick = () => travel(past, future); $('redo').onclick = () => travel(future, past);
$('reset').onclick = () => change(() => { drafts[now] = open(ROOMS[now]); });
$('add').onclick = () => { rearrange(() => { drafts.push(blank(room().theme, drafts.length)); now = drafts.length - 1; mode = 'edit'; }); };
$('shown').onchange = () => change(d => { d.hidden = !$('shown').checked; });
$('drop').onclick = () => rearrange(() => { drafts.splice(now, 1); now = Math.min(now, drafts.length - 1); });
$('endless').onchange = e => e.target.blur(); // so that Space lays boxes
$('again').onclick = e => { restart(); e.target.blur(); };
$('copy').onclick = async () => {
  const some = drafts.filter((_, i) => changed(i)), fresh = drafts.filter((_, i) => isNew(i)).map(d => d.name.split(',')[0]);
  const all = `Changed rooms from the level studio, for ROOMS in public/src/levels.js${fresh.length ? `. New, to go after the last one there: ${fresh.join(', ')}` : ''}:\n\n${some.map(text).join('\n')}\n`, area = $('out').querySelector('textarea');
  let ok = true; try { await navigator.clipboard.writeText(all); } catch { ok = false; }
  $('outTitle').textContent = ok ? 'Copied' : 'Copy this text'; $('outText').textContent = `${ok ? 'Paste it' : 'Select it all, copy it and paste it'} into your chat with Claude, who puts it into the game.`;
  area.value = all; $('out').showModal(); if (!ok) { area.focus(); area.select(); }
};
$('seen').onclick = () => { delete room().news; store(); summary(); };
$('paste').onclick = () => { $('in').querySelector('textarea').value = ''; $('wrong').textContent = ''; $('in').showModal(); };
$('take').onclick = () => { // rooms copied out of the studio before, in this browser or another one. One Undo brings back what was there
  let got; try { got = read($('in').querySelector('textarea').value); for (const [, d] of got) { score(build(close(d))); } } catch (e) { $('wrong').textContent = `${e instanceof SyntaxError ? 'This is not a text from Copy changes' : e.message}. Nothing has changed.`; return; }
  $('in').close(); if (mode !== 'compare') mode = 'edit';
  rearrange(() => got.forEach(([i, d], n) => { const at = Math.min(i, drafts.length); drafts[at] = d; if (!n) now = at; }));
};
$('leave').onclick = () => $('in').close();

const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const drop = n => { const i = held.indexOf(DIRS[n]); if (i >= 0) held.splice(i, 1); };
addEventListener('keydown', e => {
  if ($('out').open || $('in').open) return;
  if ((e.ctrlKey || e.metaKey) && ['KeyZ', 'KeyY'].includes(e.code) && e.target.type !== 'number') { e.preventDefault(); return e.shiftKey || e.code === 'KeyY' ? travel(future, past) : travel(past, future); }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'PageUp' || e.code === 'PageDown') { e.preventDefault(); return visit(now + (e.code === 'PageUp' ? -1 : 1)); }
  if (e.code === 'Escape' && mode !== 'edit') return go('edit');
  if (mode === 'edit' && !stroke && !/SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'number') {
    if (e.code === 'Escape') { sel = null; return pick('select'); }
    const v = sel && e.code.startsWith('Arrow') && DIRS[KEYS[e.code]];
    if (v) { e.preventDefault(); return nudge(v.x, v.y); }
    if (sel && ['Delete', 'Backspace'].includes(e.code)) { e.preventDefault(); return remove(); }
  }
  if (mode !== 'play' || /SELECT|INPUT/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
  if (KEYS[e.code]) { e.preventDefault(); const v = DIRS[KEYS[e.code]]; if (!held.includes(v)) { held.unshift(v); input.tap = v; } }
  if (e.code === 'Space' && !/BUTTON|INPUT/.test(e.target.tagName)) { e.preventDefault(); if (!e.repeat) input.box = true; }
  if ((e.code === 'KeyX' || e.key === 'Shift') && !e.repeat) input.swish = true;
});
addEventListener('keyup', e => { if (KEYS[e.code]) drop(KEYS[e.code]); });
addEventListener('blur', () => { held.length = 0; });
refresh(); requestAnimationFrame(loop);
