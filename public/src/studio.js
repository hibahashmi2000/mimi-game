// The level studio: what is in a room on the left, and the room itself on the right, still, moving or being played.
// It never changes how a dog or a catch behaves, only which there are and where they start. Changes stay in this browser until they are copied out.
import { Game, DIRS } from './game.js';
import { ROOMS, DOGS, KINDS, STILL, SIZE, PIECES, build } from './levels.js';
import { open, close, text, put, find, resize, renew, pieceAt, twins, move, click, settle, PLACES } from './draft.js';
import { score, check, WEIGHTS } from './rules.js';
import { View } from './render.js';
import { item, dogSprite, mimiSprite, mouseSprite, pigeonSprite, frogSprite, dotSprite, bagSprite, bellSprite, chickSprite } from './sprites.js';
import { T, UI, block, hero } from './tiles.js';

const $ = id => document.getElementById(id);
const el = (tag, more = {}, ...inside) => { const e = Object.assign(document.createElement(tag), more); e.append(...inside); return e; };
const copy = (s, h) => { const c = el('canvas', { width: s.width, height: s.height }); c.getContext('2d').drawImage(s, 0, 0); if (h) c.style.height = h + 'px'; return c; };
for (const [k, v] of Object.entries({ ink: UI.line, soft: UI.soft, page: UI.page[1], paper: UI.paper, edge: UI.edge[1], deep: UI.edge[2], 'btn-bg': UI.btn[0], 'btn-hi': UI.edge[0], 'go-bg': UI.go[0] })) document.documentElement.style.setProperty('--' + k, v);

// Words for what the rules in game.js do. They are only to read.
const DOG = {
  bulldog: ['Bulldog', 'Walks straight on and turns right when something is in the way. Never looks for Mimi. Yarn stops it.'],
  puppy: ['Puppy', 'Walks straight on and turns any way when something is in the way. Never looks for Mimi. Yarn stops it.'],
  pug: ['Pug', 'Chases Mimi slowly by the shortest open way. Yarn stops it.'],
  dalmatian: ['Dalmatian', 'Chases Mimi fast by the shortest open way. Yarn stops it.'],
  dachshund: ['Dachshund', 'Goes straight for Mimi and digs through yarn, one ball at a time.'],
  shepherd: ['Shepherd', 'Chases Mimi. When yarn shuts it off, it smashes all the balls around it.'],
  collie: ['Collie', 'Goes straight for Mimi, fast, and destroys a whole row of yarn at once.'],
  beagle: ['Beagle', 'Wanders for 6 seconds, then chases Mimi for 6 seconds. Yarn stops it.'],
  greyhound: ['Greyhound', 'Wanders until it sees Mimi in a clear line, then charges faster than she runs. Yarn stops it.'],
  poodle: ['Poodle', 'Chases Mimi and jumps over single balls of yarn. Two in a row stop it.'],
  terrier: ['Terrier', 'Chases Mimi, and tunnels under yarn when it is shut off.'],
};
const CATCH = {
  fish: ['Bagged fish', 'Lies still.', () => bagSprite(0)], bell: ['Bell ball', 'Lies still.', () => bellSprite(0)],
  chick: ['Wind-up chick', 'Trundles about slowly and never notices Mimi.', () => chickSprite(false, 1)],
  pigeon: ['Pigeon', 'Struts about, and flutters over a single ball or block now and then.', () => pigeonSprite(0, false, 'stand')],
  frog: ['Frog', 'Hops away from Mimi, a little slower than she runs.', () => frogSprite(false, 0)],
  dot: ['Laser dot', 'Holds still for a few seconds, then turns up somewhere else.', () => dotSprite(1)],
  mouse: ['Mouse', 'Runs from Mimi exactly as fast as she does. It has to be cut off.', () => mouseSprite(false, 0)],
};
const HERO = { table: 'Table', chair: 'Couch', bed: 'Bed', fountain: 'Fountain', tower: 'Cat tree' };
const BLOCK = { kitchen: 'Counter', garden: 'Hedge' };

// ---- What has been changed, and what it was before ----
const KEY = 'mimi-studio', base = ROOMS.map(r => text(open(r)));
let drafts = ROOMS.map(open), now = 0, wave = 0, tool = 'block', mode = 'edit', shown = null;
const past = [], future = [];
try {
  const kept = JSON.parse(localStorage.getItem(KEY) || '{}');
  drafts = drafts.map((d, i) => { try { if (!kept[d.name]) return d; const k = renew(kept[d.name]); score(build(close(k))); text(k); return k; } catch { return drafts[i]; } }); // a damaged one is dropped
} catch { /* storage is optional */ }
const changed = i => text(drafts[i]) !== base[i];
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(drafts.flatMap((d, i) => changed(i) ? [[ROOMS[i].name, d]] : [])))); } catch { /* storage is optional */ } };
const room = () => drafts[now], level = i => build(close(drafts[i]));
// Runs one change and remembers how the room was before it.
function change(f) { const was = JSON.stringify(room()); f(room()); done(was); }
function done(was) {
  if (JSON.stringify(room()) !== was) { past.push([now, was]); if (past.length > 300) past.shift(); future.length = 0; store(); }
  refresh();
}
function travel(from, to) {
  const step = from.pop(); if (!step) return;
  const [i, was] = step; to.push([i, JSON.stringify(drafts[i])]); drafts[i] = JSON.parse(was); now = i; store(); refresh();
}

// ---- The room on the right ----
const view = new View($('game')), marks = $('marks').getContext('2d'), held = [], input = { tap: null, yarn: false, swish: false };
let game = null, L = null, clock = 0, last = 0, hover = null, stroke = null;
const quiet = L => ({ ...L, max: 0, bowl: false, nip: false });
function setup(L, n) { // the room at the start of wave n
  const g = new Game(now, Math.random, L); if (n) { g.critters = []; g.startWave(n); }
  g.events.length = 0; return g;
}
function restart() {
  held.length = 0; Object.assign(input, { tap: null, yarn: false, swish: false });
  L = level(now); game = setup(mode === 'edit' ? quiet(L) : L, wave); view.start(game); $('marks').width = view.vw; $('marks').height = view.vh; paint();
}
function paint() { // outlines: where the piece would go, and what a finding is about
  marks.clearRect(0, 0, view.vw, view.vh); if (mode !== 'edit') return;
  const box = (x, y, c, n = 1, w = 3) => { marks.lineWidth = w + 3; marks.strokeStyle = '#fff'; marks.strokeRect((x + 1) * T + 2, (y + 1) * T + 2, n * T - 4, n * T - 4); marks.lineWidth = w; marks.strokeStyle = c; marks.strokeRect((x + 1) * T + 2, (y + 1) * T + 2, n * T - 4, n * T - 4); };
  for (const [x, y] of shown?.at || []) box(x, y, UI.go[0]);
  if (!hover) return;
  const on = tool !== 'erase' && pieceAt(room(), ...hover); $('marks').style.cursor = on ? 'grab' : '';
  if (stroke?.grab !== undefined) { const h = room().heroes[stroke.grab]; box(h.x, h.y, UI.line, 3, 2); }
  else if (on) box(on.x, on.y, UI.line, 3, 2);
  else if (tool in PIECES) for (const [x, y] of twins(room(), ...hover, $('mirror').checked)) box(x, y, UI.line, 3, 2);
  else for (const [x, y] of both(...hover)) box(x, y, UI.line, 1, 2);
}
const alone = t => t === 'mimi' || t in DOG; // pieces the mirror leaves alone
const both = (x, y) => !$('mirror').checked || alone(tool) || x === room().w - 1 - x ? [[x, y]] : [[x, y], [room().w - 1 - x, y]];
const tileAt = e => { const { w: W, h: H } = room(), r = $('marks').getBoundingClientRect(), x = Math.floor((e.clientX - r.x) / r.width * (W + 2)) - 1, y = Math.floor((e.clientY - r.y) / r.height * (H + 2)) - 1; return x >= 0 && y >= 0 && x < W && y < H ? [x, y] : null; };
function dab(t) { // one tile of a stroke. A stroke that starts on the same piece takes it away.
  if (!t || (stroke.at && stroke.at[0] === t[0] && stroke.at[1] === t[1])) return;
  stroke.at = t; let any = false;
  if (stroke.grab !== undefined) { // a set piece is dragged: always from how the room was, so it only clears the place where it ends up
    if (!stroke.from) { stroke.from = t; return; }
    const d = JSON.parse(stroke.was), h = d.heroes[stroke.grab]; stroke.moved = true;
    if (move(d, h, h.x + 1 + t[0] - stroke.from[0], h.y + 1 + t[1] - stroke.from[1])) { drafts[now] = d; restart(); summary(); }
    return;
  }
  for (const [x, y] of both(...t)) any = put(room(), stroke.piece, x, y, wave) || any;
  if (any) { restart(); summary(); }
}
$('marks').addEventListener('pointerdown', e => {
  if (mode !== 'edit' || e.button) return;
  const t = tileAt(e); if (!t) return;
  $('marks').setPointerCapture(e.pointerId); hover = t;
  stroke = { was: JSON.stringify(room()), piece: !['mimi', 'erase'].includes(tool) && find(room(), ...t, wave) === tool ? 'erase' : tool };
  if (tool !== 'erase' && pieceAt(room(), ...t)) stroke.grab = room().heroes.indexOf(pieceAt(room(), ...t)); else if (tool in PIECES) stroke.moved = false;
  if (stroke.grab !== undefined || !(tool in PIECES)) dab(t);
  paint();
});
$('marks').addEventListener('pointermove', e => { const t = tileAt(e); if (String(t) === String(hover)) return; hover = t; if (stroke && (stroke.grab !== undefined || !(tool in PIECES))) dab(t); paint(); });
const lift = e => {
  if (!stroke) return; const { was, moved, grab } = stroke, at = grab !== undefined ? stroke.from : hover; stroke = null;
  if (tool in PIECES && !moved && at && (grab !== undefined || !pieceAt(room(), ...at)) && e.type === 'pointerup') click(room(), tool, ...at, $('mirror').checked); // a set piece is put down when the button is let go
  done(was);
};
for (const k of ['pointerup', 'pointercancel']) $('marks').addEventListener(k, lift);
$('marks').addEventListener('pointerleave', () => { hover = null; paint(); });

function fit() {
  if (mode === 'compare') return;
  const s = $('stage'), stacked = matchMedia('(max-width:1180px)').matches, dpr = devicePixelRatio || 1;
  const k = Math.max(.5, Math.min((s.clientWidth - 4) / view.vw, (stacked ? Math.max(320, innerHeight - 170) : s.clientHeight - 4) / view.vh));
  view.size(Math.max(1, Math.ceil(k * dpr))); $('game').style.width = view.vw * k + 'px'; $('game').style.height = view.vh * k + 'px'; $('board').style.margin = '2px';
}
new ResizeObserver(fit).observe($('stage'));

const time = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function loop(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; clock += dt;
  if (mode !== 'compare') {
    if (mode !== 'edit' && game.state === 'play') {
      const watch = mode === 'watch', step = watch ? { dirs: [] } : { dirs: held, ...input };
      if (watch || $('endless').checked) game.safe = Math.max(game.safe, .5);
      game.update(dt, step); if (!watch) { input.tap = game.mimi.mv && step.tap ? step.tap : null; input.yarn = input.swish = false; }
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
function pick(t) { tool = t; if (mode !== 'edit') return go('edit'); palette(); hint(); paint(); }
const palettes = {};
function palette() {
  const { theme } = room(), pic = c => { const s = el('span', { className: 'pic' }); s.append(c); return s; };
  const list = [['block', BLOCK[theme] || 'Furniture', () => copy(block(theme, {}, 0), 44)], ['yarn', 'Yarn', () => copy(item('yarn'))], ['box', 'Box', () => copy(item('box'))],
    ['mimi', 'Mimi', () => copy(mimiSprite('down', 'sit', 1, 'calm'), 44)], ['erase', 'Eraser', () => el('b', { textContent: '✕' })]];
  if (palettes.theme !== theme) { // draw the pictures only when they change
    palettes.theme = theme; palettes.all = [];
    const make = (box, l) => box.replaceChildren(...l.map(([k, name, art]) => { const b = el('button', {}, pic(art()), name); b.onclick = () => pick(k); b.onpointerenter = () => note(k); b.onpointerleave = () => note(tool); palettes.all.push([k, b]); return b; }));
    make($('room'), list); make($('sets'), Object.entries(HERO).map(([k, name]) => [k, name, () => copy(hero(k), 44)])); make($('dogs'), Object.entries(DOG).map(([k, [name]]) => [k, name, () => copy(dogSprite(k, 'down', 'sit', 'on'), 44)]));
  }
  for (const [k, b] of palettes.all) pressed(b, k === tool);
  note(tool);
}
const NOTE = { block: 'Blocks the way for everyone.', yarn: 'Lies there from the start, like yarn Mimi rolled out herself.', box: 'Hides Mimi while she sits still in it.', mimi: 'Click where Mimi starts.', erase: 'Takes a piece away. Mimi can only be moved.', ...Object.fromEntries(Object.keys(PIECES).map(k => [k, `${HERO[k]}: 3 by 3 tiles, blocks the way for everyone.`])) };
function note(k) { $('note').textContent = k === 'catch' ? CATCH[room().waves[wave].kind][1] : DOG[k] ? `${DOG[k][0]}: ${DOG[k][1]} Speed: ${Math.round(DOGS[k].speed * 100)}% of Mimi’s.` : NOTE[k]; }

function waves() {
  const all = room().waves;
  $('waves').replaceChildren(...all.map((w, i) => {
    const [name, about, art] = CATCH[w.kind], n = w.at ? w.at.length : w.n, li = el('li', { className: i === wave ? 'on' : '' });
    const choose = el('button', { className: 'pick', title: `Show wave ${i + 1} and place its catches` }, `${i + 1}`, copy(art(), 28), `× ${n}`); pressed(choose, i === wave && tool === 'catch'); choose.setAttribute('aria-label', `Wave ${i + 1}: ${n} ${name}`);
    choose.onclick = () => { wave = i; tool = 'catch'; go(mode === 'compare' ? 'edit' : mode); };
    const kind = el('select', {}, ...KINDS.map(k => el('option', { value: k, textContent: CATCH[k][0], selected: k === w.kind }))); kind.setAttribute('aria-label', `Kind of catch in wave ${i + 1}`);
    kind.onchange = () => { wave = i; tool = 'catch'; change(d => { const q = d.waves[i]; q.kind = kind.value; if (STILL.includes(q.kind) && !q.at) { q.at = []; delete q.n; } }); };
    const small = (t, label, off, f) => { const b = el('button', { className: 'small', textContent: t, title: label, disabled: off }); b.setAttribute('aria-label', `${label}: wave ${i + 1}`); b.onclick = f; return b; };
    const swap = j => () => { wave = j; change(d => { [d.waves[i], d.waves[j]] = [d.waves[j], d.waves[i]]; }); };
    li.append(choose, kind, small('↑', 'Earlier', !i, swap(i - 1)), small('✕', 'Remove', all.length < 2, () => { wave = Math.min(wave > i ? wave - 1 : wave, all.length - 2); change(d => { d.waves.splice(i, 1); }); }));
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
  const all = drafts.map((_, i) => { const l = level(i); return [l, score(l)]; }), [l, s] = all[now], was = score(build(ROOMS[now])).total;
  $('score').replaceChildren(el('h2', { textContent: 'Difficulty' }), el('div', { className: 'total' }, el('b', { textContent: s.total }), 'of 100'), ...(changed(now) ? [el('p', { className: 'was', textContent: `${was} in the game now` })] : []),
    ...Object.entries(PARTS).map(([k, name]) => el('div', { className: 'part' }, el('span', { textContent: name }), el('span', { textContent: `${s.parts[k]} of ${WEIGHTS.most[k]}` }), meter(s.parts[k], WEIGHTS.most[k]))));
  const list = check(l, all[now - 1]?.[0]); shown = list.find(f => f.text === shown?.text && f.at.length) || null;
  $('found').replaceChildren(...(list.length ? list.map(f => {
    const li = el('li', { className: f.bad ? 'bad' : '' }); if (!f.at.length) { li.textContent = f.text; return li; }
    const b = el('button', {}, f.text, el('span', { textContent: shown === f ? 'Hide where' : 'Show where' })); pressed(b, shown === f);
    b.onclick = () => { shown = shown === f ? null : f; if (mode !== 'edit') mode = 'edit'; refresh(); }; li.append(b); return li;
  }) : [el('li', { textContent: 'Everything fits the rules.' })]));
  $('which').replaceChildren(...all.map(([l, s], i) => el('option', { value: i, selected: i === now, textContent: `${l.name.startsWith('Room ') ? '' : `${i + 1}. `}${l.name}: ${s.total}/100${changed(i) ? ' (changed)' : ''}` })));
  const bad = list.some(f => f.bad), n = drafts.filter((_, i) => changed(i)).length;
  const b = document.querySelector('[data-mode=play]'); b.disabled = bad; b.title = bad ? 'The room can’t be played yet. See Check.' : '';
  $('copy').disabled = !n; $('copy').textContent = n ? `Copy changes (${n} ${n > 1 ? 'rooms' : 'room'})` : 'No changes yet';
  $('undo').disabled = !past.length; $('redo').disabled = !future.length; $('reset').disabled = !changed(now); $('prev').disabled = !now; $('next').disabled = now === drafts.length - 1;
  return { all, bad };
}
function hint() {
  $('hint').textContent = mode === 'watch' ? 'Mimi sits still and can’t be hurt, so you can see how the others move.' : mode === 'play' ? 'Arrow keys or WASD to move, Space for yarn, X to swish, Esc to go back to editing. Pick a wave on the left to start from there.'
    : tool in PIECES ? 'Click to place. Drag a set piece to move it. Click one to take it away, or to swap it for another kind.' : tool === 'mimi' ? 'Click where it goes.' : tool === 'erase' ? 'Click or drag to take pieces away.' : 'Click or drag to place. Click the same piece again to take it away.';
}
function compare(all) {
  const head = ['Room', '', 'Difficulty', 'Catches', 'Dogs', 'Size', 'Blocks', 'Yarn', 'Star time'].map((t, i) => el('th', { textContent: t, scope: 'col', className: i > 4 ? 'num' : '' }));
  const rows = all.map(([l, s], i) => {
    const c = el('canvas', { className: 'room' }), v = new View(c), g = new Game(i, () => .5, quiet(l)); v.size(1); v.start(g); v.draw(0);
    const b = el('button', { textContent: l.name }); b.onclick = () => { visit(i); go('edit'); };
    const many = l => { const d = el('div', { className: 'many' }); d.append(...l); return d; }, num = n => el('td', { className: 'num', textContent: n });
    return el('tr', {}, el('td', {}, b, el('div', { className: 'small-text', textContent: `${PLACES[l.theme]}${changed(i) ? ', changed' : ''}` })), el('td', {}, c),
      el('td', {}, el('b', { textContent: s.total }), meter(s.total, 100), el('div', { className: 'small-text', textContent: Object.keys(PARTS).map(k => `${k} ${s.parts[k]}`).join(', ') })),
      el('td', {}, many(l.waves.map(w => el('span', { title: CATCH[w.kind][0] }, copy(CATCH[w.kind][2](), 24), ` × ${w.n}`)))), el('td', {}, many(l.dogs.map(([k]) => el('span', { textContent: DOG[k][0] })))), num(`${l.w} × ${l.h}`), num(l.blocks.length), num(l.yarn.length), num(time(l.par)));
  });
  $('compare').replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, ...head)), el('tbody', {}, ...rows)));
}
function visit(i) { if (i < 0 || i >= drafts.length || i === now) return; now = i; wave = 0; shown = null; refresh(); }
function refresh() {
  wave = Math.min(wave, room().waves.length - 1);
  const { all, bad } = summary(); if (bad && mode === 'play') mode = 'edit';
  document.body.className = mode; $('work').hidden = mode === 'compare'; $('compare').hidden = mode !== 'compare';
  for (const b of $('modes').children) pressed(b, b.dataset.mode === mode);
  for (const b of document.querySelectorAll('[data-for]')) b.hidden = !b.dataset.for.split(' ').includes(mode);
  for (const k of ['w', 'h']) $(k).replaceChildren(...[...new Set([...SIZE, room()[k]])].map(n => el('option', { value: n, textContent: n }))); // a kept room can have a size that is no longer offered
  for (const k of ['w', 'h', 'theme']) $(k).value = room()[k];
  $('par').value = room().par; for (const k of ['bowl', 'nip']) $(k).checked = room()[k];
  palette(); waves(); hint();
  if (mode === 'compare') compare(all); else { restart(); fit(); }
}

$('modes').onclick = e => { const m = e.target.closest('button')?.dataset.mode; if (m) { go(m); if (m === 'play') e.target.blur(); } };
$('which').onchange = () => visit(+$('which').value);
$('prev').onclick = () => visit(now - 1); $('next').onclick = () => visit(now + 1);
$('undo').onclick = () => travel(past, future); $('redo').onclick = () => travel(future, past);
$('reset').onclick = () => change(() => { drafts[now] = open(ROOMS[now]); });
$('endless').onchange = e => e.target.blur(); // so that Space rolls yarn
$('again').onclick = e => { restart(); e.target.blur(); };
$('copy').onclick = async () => {
  const some = drafts.filter((_, i) => changed(i)), all = `Changed rooms from the level studio, for ROOMS in public/src/levels.js:\n\n${some.map(text).join('\n')}\n`, area = $('out').querySelector('textarea');
  let ok = true; try { await navigator.clipboard.writeText(all); } catch { ok = false; }
  $('outTitle').textContent = ok ? 'Copied' : 'Copy this text'; $('outText').textContent = `${ok ? 'Paste it' : 'Select it all, copy it and paste it'} into your chat with Claude, who puts it into the game.`;
  area.value = all; $('out').showModal(); if (!ok) { area.focus(); area.select(); }
};

const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const drop = n => { const i = held.indexOf(DIRS[n]); if (i >= 0) held.splice(i, 1); };
addEventListener('keydown', e => {
  if ($('out').open) return;
  if ((e.ctrlKey || e.metaKey) && ['KeyZ', 'KeyY'].includes(e.code) && e.target.type !== 'number') { e.preventDefault(); return e.shiftKey || e.code === 'KeyY' ? travel(future, past) : travel(past, future); }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'PageUp' || e.code === 'PageDown') { e.preventDefault(); return visit(now + (e.code === 'PageUp' ? -1 : 1)); }
  if (e.code === 'Escape' && mode !== 'edit') return go('edit');
  if (mode !== 'play' || /SELECT|INPUT/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
  if (KEYS[e.code]) { e.preventDefault(); const v = DIRS[KEYS[e.code]]; if (!held.includes(v)) { held.unshift(v); input.tap = v; } }
  if (e.code === 'Space' && !/BUTTON|INPUT/.test(e.target.tagName)) { e.preventDefault(); if (!e.repeat) input.yarn = true; }
  if ((e.code === 'KeyX' || e.key === 'Shift') && !e.repeat) input.swish = true;
});
addEventListener('keyup', e => { if (KEYS[e.code]) drop(KEYS[e.code]); });
addEventListener('blur', () => { held.length = 0; });
refresh(); requestAnimationFrame(loop);
