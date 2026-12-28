import { Game, DIRS, YARN_MAX } from './game.js';
import { LEVELS, DOGS } from './levels.js';
import { LESSONS, SHOWN, Lesson } from './lessons.js';
import { View, drawTitle, roomPicture, VW, VH } from './render.js';
import { item, dogSprite, mouseSprite, pigeonSprite, frogSprite, dotSprite, bagSprite } from './sprites.js';
import { T, frame, paws, sign } from './tiles.js';
import { play, music, mute, unlock } from './audio.js';
import { upgrade, isOpen } from './save.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const view = new View($('game')), menu = $('menu');
let game = null, mode = 'menu', last = 0, clock = 0, shownLives = -1, scene = null;

const KEY = 'mimi-yarn-chase';
const save = { stars: {}, best: {}, muted: false, rooms: 10 };
try { const old = localStorage.getItem(KEY); if (old) Object.assign(save, upgrade(JSON.parse(old))); } catch { /* storage is optional */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage is optional */ } };

// Interface art: pink and chocolate frames, paw prints behind everything, and small signs
const root = document.documentElement.style;
for (const k of ['btn', 'go', 'panel', 'tray']) root.setProperty('--' + k, `url(${frame(k)})`);
for (const k of ['cat', 'star', 'nostar', 'lock']) root.setProperty('--' + k, `url(${sign(k)})`);
document.body.style.background = `url(${paws()}) 0 0 / 168px`; document.body.style.imageRendering = 'pixelated';
const paint = (c, s) => { c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); return c; };
const copy = s => paint(document.createElement('canvas'), s);
const icon = rows => { const c = document.createElement('canvas'); c.width = c.height = 12; const g = c.getContext('2d'); g.fillStyle = '#4b2a20'; rows.forEach((q, y) => [...q].forEach((v, x) => { if (v === 'x') g.fillRect(x, y, 1, 1); })); return c; };
const ON = ['....x.......', '...xx...x...', '..xxx.x..x..', 'xxxxx..x.x..', 'xxxxx..x.x..', 'xxxxx..x.x..', 'xxxxx..x.x..', '..xxx.x..x..', '...xx...x...', '....x.......'], OFF = ['....x.......', '...xx.......', '..xxx.x...x.', 'xxxxx..x.x..', 'xxxxx...x...', 'xxxxx...x...', 'xxxxx..x.x..', '..xxx.x...x.', '...xx.......', '....x.......'];
$('pause').append(icon(['', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...']));
const ARROW = icon(['', '', '.....xx.....', '....xxxx....', '...xxxxxx...', '..xxxxxxxx..', '.xxxxxxxxxx.']);
[...$('pad').children].forEach((c, i) => { const a = copy(ARROW); a.style.transform = `rotate(${[0, 180, 270, 90][i]}deg)`; c.append(a); });
paint($('iYarn'), item('yarn')); paint($('iClock'), item('clock'));
for (let i = 0; i < 3; i++) $('lives').append(copy(item('heart')));

// Input
const held = [], input = { tap: null, swish: false, yarn: false };
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const press = n => { const v = DIRS[n]; if (!held.includes(v)) { held.unshift(v); input.tap = v; } };
const release = n => { const i = held.indexOf(DIRS[n]); if (i >= 0) held.splice(i, 1); };
const letGo = () => { held.length = 0; Object.assign(input, { tap: null, swish: false, yarn: false }); };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyM') return setMute(!save.muted);
  if (e.code === 'Escape' && scene) return step(-1); // out of How to play, back to where it was opened
  if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'play') pause(); else if (mode === 'pause') resume(); else if (e.code === 'Escape') menu.querySelector('[data-back]')?.click(); return; }
  if (mode !== 'play') { // menus work with the same keys as the game
    if (KEYS[e.code]) { e.preventDefault(); roam(DIRS[KEYS[e.code]]); }
    // only a fresh press counts: Space may still be held down for yarn when a menu opens
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) document.activeElement?.closest?.('#menu button')?.click(); }
    return;
  }
  if (KEYS[e.code]) { e.preventDefault(); if (!e.repeat) press(KEYS[e.code]); }
  if (e.code === 'Space') { e.preventDefault(); input.yarn = true; }
  if ((e.code === 'KeyX' || e.key === 'Shift') && !e.repeat) input.swish = true;
});
addEventListener('keyup', e => { if (KEYS[e.code]) release(KEYS[e.code]); if (e.code === 'Space') { input.yarn = false; e.preventDefault(); } });
addEventListener('blur', () => { letGo(); if (mode === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });

const pad = $('pad'), arrows = ['up', 'down', 'left', 'right'];
let padDir = null;
const steer = e => {
  const r = pad.getBoundingClientRect(), x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2;
  if (Math.hypot(x, y) < 14) return;
  const n = Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down');
  if (n !== padDir) { if (padDir) release(padDir); press(padDir = n); arrows.forEach((a, i) => pad.children[i].classList.toggle('on', a === n)); }
};
const padUp = () => { if (padDir) release(padDir); padDir = null; for (const i of pad.children) i.classList.remove('on'); };
pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); steer(e); });
pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) steer(e); });
pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp);
$('bYarn').addEventListener('pointerdown', e => { $('bYarn').setPointerCapture(e.pointerId); input.yarn = true; });
for (const t of ['pointerup', 'pointercancel']) $('bYarn').addEventListener(t, () => { input.yarn = false; });
$('bSwish').addEventListener('pointerdown', () => { input.swish = true; });
addEventListener('contextmenu', e => { if (touch) e.preventDefault(); });

// Screens. The chosen button has the keyboard focus, which is what shows the cat faces.
function roam(v) {
  const all = [...menu.querySelectorAll('button:not(:disabled)')], from = document.activeElement;
  if (!all.includes(from)) return all[0]?.focus();
  const at = e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [x, y] = at(from);
  let best = null, least = Infinity;
  for (const e of all) { const [a, b] = at(e), on = (a - x) * v.x + (b - y) * v.y, off = Math.abs((a - x) * v.y) + Math.abs((b - y) * v.x); if (on > 4 && on + off * 2 < least) { least = on + off * 2; best = e; } }
  best?.focus();
}
menu.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') e.target.closest('button:not(:disabled)')?.focus({ preventScroll: true }); });
const starRow = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
function show(kind, html) { scene = null; menu.className = kind; menu.innerHTML = html; (menu.querySelector('[data-first]') || menu.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true }); }
function leave() { mode = 'menu'; game = null; music(false); $('hud').hidden = $('tray').hidden = $('touch').hidden = $('stage').hidden = true; }
function title() {
  leave();
  show('title', `<canvas id="room" role="img" aria-label="Mimi sitting by her yarn, next to a bulldog"></canvas>
    <h1>Mimi’s <span>Yarn Chase</span></h1><div class="list"><button class="go" data-do="levels">Play</button><button data-do="help">How to play</button></div>`);
}
function levels() {
  leave();
  const open = LEVELS.map((_, i) => isOpen(save, i)), next = LEVELS.findIndex((_, i) => open[i] && !save.stars[i]);
  show('levels', `<div class="card"><h2>Choose a room</h2><div class="rooms">${LEVELS.map((L, i) => `<button class="room" data-level="${i}" ${open[i] ? '' : 'disabled'} ${i === Math.max(0, next) ? 'data-first' : ''}>
    <span class="pic"></span><b>${L.name.replace(/ (\d)/, '\u00a0$1')}</b>${open[i] ? starRow(save.stars[i] || 0) : '<span class="stars">Locked</span>'}</button>`).join('')}</div><div class="row"><button data-do="title" data-back>Back</button></div></div>`);
  [...menu.querySelectorAll('.pic')].forEach((e, i) => { if (open[i]) e.append(roomPicture(LEVELS[i])); });
}
// How to play: one step at a time, each with a scene played by the real game and the keys lighting up as they are used.
const WORDS = touch ? { move: 'pad', hold: 'Hold <b>Yarn</b>', swish: 'Tap <b>Swish</b>' } : { move: 'arrow keys or WASD', hold: 'Hold <b>Space</b>', swish: 'Press <b>X</b> or <b>Shift</b>' };
const FINDS = { pigeon: () => pigeonSprite(0, false, 'stand'), frog: () => frogSprite(false, 0), dot: () => dotSprite(1) };
const found = k => (DOGS[k] ? dogSprite(k, 'down', 'sit', 'on') : FINDS[k]?.() || item(k));
function help(n = 0, back = false) {
  const { title: name, text, list } = LESSONS[n], end = n === LESSONS.length - 1;
  show(mode === 'pause' ? 'help over' : 'help', `<div class="card" role="dialog" aria-label="How to play, step ${n + 1} of ${LESSONS.length}">
    <canvas id="scene" role="img" aria-label="An example of this step"></canvas>
    <div class="keys" aria-hidden="true"><span class="arrows"><kbd></kbd><kbd></kbd><kbd></kbd><kbd></kbd></span><kbd class="long">${touch ? 'Yarn' : 'Space'}</kbd><kbd class="${touch ? 'long' : ''}">${touch ? 'Swish' : 'X'}</kbd></div>
    <div class="say" id="say"><h2>${n + 1}. ${name}</h2>${list ? `<ul>${list.map(([k, t]) => `<li data-pic="${k}">${t}</li>`).join('')}</ul>` : `<p>${text.replace(/{(\w+)}/g, (_, k) => WORDS[k])}</p>`}</div>
    <div class="row"><button data-step="${n - 1}" ${back ? 'data-first' : ''}>Back</button><span class="dots" aria-hidden="true">${LESSONS.map((_, i) => `<i class="${i === n ? 'on' : ''}"></i>`).join('')}</span><button class="go" data-step="${n + 1}" ${back ? '' : 'data-first'} aria-describedby="say">${end ? 'Got it' : 'Next'}</button></div></div>`);
  for (const e of menu.querySelectorAll('[data-pic]')) e.prepend(copy(found(e.dataset.pic)));
  [...menu.querySelectorAll('.arrows kbd')].forEach((e, i) => { const a = copy(ARROW); a.style.transform = `rotate(${[0, 180, 270, 90][i]}deg)`; e.append(a); });
  scene = { lesson: new Lesson(n), view: new View($('scene'), [(SHOWN.x + 1) * T, (SHOWN.y + 1) * T, SHOWN.w * T, SHOWN.h * T]), keys: [...menu.querySelectorAll('kbd')] };
  if (calm) while (scene.lesson.t < LESSONS[n].still) playScene(1 / 60); // less motion: one telling moment, held still
}
function playScene(dt) {
  const { lesson, view: v, keys } = scene;
  const events = lesson.step(dt); if (v.game !== lesson.game) v.start(lesson.game);
  for (const e of events) v.event(e);
  v.tick(dt);
  const dir = lesson.now?.v; [DIRS.up, DIRS.down, DIRS.left, DIRS.right].forEach((d, i) => keys[i].classList.toggle('on', d === dir));
  keys[4].classList.toggle('on', lesson.yarn); keys[5].classList.toggle('on', lesson.pawed > 0);
}
function step(n) { if (LESSONS[n]) help(n, n < shownStep); else if (mode === 'pause') pause(); else title(); shownStep = n; }
let shownStep = 0;
function begin(i) {
  game = new Game(i); view.start(game); letGo(); shownLives = -1; mode = 'play'; scene = null; menu.innerHTML = '';
  $('hud').hidden = $('tray').hidden = $('stage').hidden = false; $('touch').hidden = !touch;
  unlock(); music(true); slots(); fit();
}
// The tray shows what this wave still needs: bagged fish as a number, prey as one picture each.
const CATCH = {
  fish: ['bagged fish', () => bagSprite(0)], mouse: ['mice', () => mouseSprite(false, 0, false)], pigeon: ['pigeons', n => pigeonSprite(n % 3, false, 'stand')],
  frog: ['frogs', () => frogSprite(false, 0)], dot: ['laser dots', () => dotSprite(1)],
};
function slots() {
  const { kind, n } = game.level.waves[game.wave], pic = CATCH[kind][1], text = (t, id) => Object.assign(document.createElement('b'), { textContent: t, id });
  $('slots').replaceChildren(text(`${game.wave + 1}/${game.level.waves.length}`, 'wave'), ...(kind === 'fish' ? [copy(pic(0)), text('', 'treats')]
    : Array.from({ length: n }, (_, i) => Object.assign(copy(pic(i)), { className: 'prey' }))));
  $('slots').dataset.n = '';
}
function pause() {
  mode = 'pause'; letGo(); music(false);
  show('over', `<div class="card pause" role="dialog" aria-label="Paused"><h2>Paused</h2><div class="list plain"><button data-do="resume">Continue</button><button data-level="${game.index}">Restart</button><button data-do="help">How to play</button><button data-do="levels">Back to menu</button></div>${touch ? '' : '<p>Press <b>P</b> to continue</p>'}</div>`);
}
function resume() { mode = 'play'; scene = null; menu.innerHTML = ''; music(true); }
// Advice after a lost room, about its cleverest dog
const ADVICE = {
  bulldog: 'The bulldog only turns when it bumps into something, so step out of its line.', puppy: 'Step round a corner when the puppy barks. It charges straight on until it bumps into something.',
  dachshund: 'Swish your tail and the dachshund loses your scent.', shepherd: "Run across the shepherd's path with yarn out and it will trip.", collie: 'Double back when the collie runs ahead of you, or close a loop round it.',
};
function finish() {
  mode = 'over'; music(false); letGo();
  const i = game.index, won = game.state === 'won', more = i + 1 < LEVELS.length;
  if (won) { save.stars[i] = Math.max(save.stars[i] || 0, game.stars); save.best[i] = Math.max(save.best[i] || 0, game.score); store(); }
  const buttons = more => `<div class="list">${more}<button data-do="levels">Back to menu</button></div>`;
  setTimeout(() => { if (mode !== 'over') return; show('over', `<div class="card result" role="dialog" aria-label="${won ? 'Room cleared' : 'Room lost'}">${won
    ? `<h2>${more ? 'Room cleared!' : 'The house is yours!'}</h2>${starRow(game.stars)}
       <p>${game.score} points, including ${game.bonus} for speed. Your best here is ${save.best[i]}.</p>
       <p>Stars: clear the room, lose no hearts${game.hits ? ' (missed)' : ''}, finish within ${game.level.par} seconds${game.time > game.level.par ? ` (took ${Math.round(game.time)})` : ''}.</p>
       ${buttons(`${more ? `<button class="go" data-level="${i + 1}">Next room</button>` : ''}<button data-level="${i}">Play again</button>`)}`
    : `<h2>The dogs win this time</h2><p>${game.level.waves.length - game.wave === 1 ? 'You reached the last wave.' : `You reached wave ${game.wave + 1} of ${game.level.waves.length}.`} ${ADVICE[Object.keys(DOGS).findLast(k => game.dogs.some(d => d.kind === k))]}</p>
       ${buttons(`<button class="go" data-level="${i}">Try again</button>`)}`}</div>`); }, 900);
}
menu.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.level) return begin(+b.dataset.level);
  if (b.dataset.step) return step(+b.dataset.step);
  ({ title, levels, resume, help: () => step(0) })[b.dataset.do]?.();
});
$('pause').addEventListener('click', () => { if (mode === 'play') pause(); });
function setMute(v) { save.muted = v; store(); mute(v); $('mute').replaceChildren(icon(v ? OFF : ON)); $('mute').setAttribute('aria-pressed', v); }
$('mute').addEventListener('click', () => { setMute(!save.muted); $('mute').blur(); });

function fit() {
  if ($('stage').hidden) return;
  const seen = id => ($(id).hidden ? 0 : $(id).offsetHeight + 8), dpr = devicePixelRatio || 1;
  $('game').style.width = $('game').style.height = '0'; // measure without the board, which could widen a phone's page
  $('hud').style.maxWidth = $('tray').style.maxWidth = $('touch').style.maxWidth = '';
  const side = matchMedia('(max-height:480px) and (orientation:landscape)').matches; // panels sit beside the board
  const { clientWidth, clientHeight } = document.documentElement;
  const k = Math.max(.5, Math.min((clientWidth - (side ? 376 : 28)) / VW, (clientHeight - (side ? 32 : 40 + seen('hud') + seen('tray') + seen('touch'))) / VH));
  const whole = Math.floor(k * dpr) / dpr, s = whole / k > .88 ? whole : k; // prefer exact pixels when it costs little size
  view.size(Math.ceil(s * dpr));
  $('game').style.width = VW * s + 'px'; $('game').style.height = VH * s + 'px'; $('game').style.imageRendering = 'auto';
  if (!side) $('hud').style.maxWidth = $('tray').style.maxWidth = $('touch').style.maxWidth = VW * s + 20 + 'px';
}
addEventListener('resize', fit);

function hud() {
  if (shownLives !== game.lives) { shownLives = game.lives; [...$('lives').children].forEach((c, i) => c.classList.toggle('off', i >= game.lives)); $('lives').setAttribute('aria-label', `${game.lives} lives`); }
  const { kind, n } = game.level.waves[game.wave], left = `${game.left}`;
  if ($('slots').dataset.n !== left) {
    $('slots').dataset.n = left;
    $('slots').setAttribute('aria-label', `Wave ${game.wave + 1} of ${game.level.waves.length}: ${left} ${CATCH[kind][0]} left`);
    if ($('treats')) $('treats').textContent = left;
    [...$('slots').querySelectorAll('.prey')].forEach((c, i) => c.classList.toggle('got', i < n - game.left));
  }
  $('score').textContent = String(game.score).padStart(5, '0');
  const t = Math.max(0, Math.ceil(game.level.par - game.time)); $('clock').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; $('time').className = t ? '' : 'late';
  $('yarn').style.width = game.yarn / YARN_MAX * 100 + '%'; $('yarn').className = game.yarn < 6 ? 'low' : '';
  $('bSwish').disabled = false; $('bSwish').style.opacity = game.swish ? .45 : 1;
}
function loop(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; clock += dt;
  if ($('room')) { // whole art pixels: as big as fits, so Mimi always has room under the buttons
    const { innerWidth: w, innerHeight: h } = window, k = Math.max(3, Math.min(6, Math.floor(Math.min(w / 90, h / 125))));
    drawTitle($('room'), calm ? 0 : clock, Math.ceil(w / k), Math.ceil(h / k)); $('room').style.width = Math.ceil(w / k) * k + 'px';
  }
  if (scene) {
    if (!calm) playScene(dt);
    scene.view.size(Math.max(1, Math.ceil($('scene').clientWidth * devicePixelRatio / (SHOWN.w * T)))); scene.view.draw(calm ? 0 : clock);
  }
  if (game && mode !== 'menu') {
    if (mode === 'play') {
      const step = { dirs: held, tap: input.tap, yarn: input.yarn, swish: input.swish };
      game.update(dt, step); input.tap = game.mimi.mv && step.tap ? step.tap : null; input.swish = false;
      for (const e of game.events.splice(0)) {
        view.event(e); play(e);
        if (e.type === 'wave') { slots(); fit(); }
      }
      if (game.state !== 'play') finish();
    }
    if (mode !== 'pause') view.tick(dt);
    view.draw(clock); hud();
  }
  requestAnimationFrame(loop);
}
setMute(save.muted); title(); requestAnimationFrame(loop);
