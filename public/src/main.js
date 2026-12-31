import { Game, DIRS } from './game.js';
import { LEVELS as ROOMS, SAMPLES, DOGS, swapDogs, hueOf } from './levels.js';
import { LESSONS, SHOWN, Lesson } from './lessons.js';
import { View } from './render.js';
import { drawTitle } from './title.js';
import { item, mouseSprite, pigeonSprite, frogSprite, dotSprite, bagSprite, bellSprite, chickSprite } from './sprites.js';
import { T, UI, frame, paws, sign, star, tabIcon } from './tiles.js';
import { play, music, turn, unlock } from './audio.js';
import { upgrade, isOpen } from './save.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const view = new View($('game')), menu = $('menu');
let game = null, mode = 'menu', last = 0, clock = 0, shownLives = -1, scene = null;

const KEY = 'mimi-yarn-chase'; // the game's first name. It stays, or everyone would lose their stars
const save = { stars: {}, best: {}, music: true, sound: true, rooms: 10 };
try { const old = localStorage.getItem(KEY); if (old) Object.assign(save, upgrade(JSON.parse(old))); } catch { /* storage is optional */ }
const unlocked = new URLSearchParams(location.search).has('unlock'); // for testing: every room is open, and nothing about that is saved
const kennel = (new URLSearchParams(location.search).get('dogs') || '').split(',').filter(k => Object.hasOwn(DOGS, k)); // for testing: ?dogs=pug,terrier puts these in every room, and nothing is saved
const showroom = new URLSearchParams(location.search).has('pieces'), LEVELS = showroom ? SAMPLES : ROOMS; // for testing: ?pieces swaps the rooms for three that show every set piece, and nothing is saved
const LIST = LEVELS.flatMap((L, i) => L.hidden ? [] : [i]); // the places of the rooms that are not hidden. Level 1 is the first of them, but stars stay with the place
if (showroom) Object.assign(save, { stars: {}, best: {} });
const store = () => { if (!kennel.length && !showroom) try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage is optional */ } };

// Interface art: frames, paw prints behind everything, and small signs
const root = document.documentElement.style;
for (const k of ['btn', 'go', 'shut', 'panel']) root.setProperty('--' + k, `url(${frame(k)})`);
for (const k of ['cat', 'happy', 'sad', 'lock', 'point', 'mark']) root.setProperty('--' + k, `url(${sign(k)})`);
document.querySelector('link[rel=icon]').href = tabIcon();
for (const k of ['star', 'nostar', 'unlit']) root.setProperty('--' + k, `url("${star(k)}")`);
for (const [k, v] of Object.entries({ ink: UI.line, edge: UI.edge[1], light: UI.name, soft: UI.soft, key: UI.frame[1], hole: UI.hole })) root.setProperty('--' + k, v);
root.setProperty('--ring', Array.from({ length: 32 }, (_, i) => `${(Math.cos(i * Math.PI / 16) * .1).toFixed(3)}em ${(Math.sin(i * Math.PI / 16) * .1).toFixed(3)}em ${UI.line}`).join()); // the thick outline of the name. A text stroke has spikes at sharp corners
document.body.style.background = `url(${paws()}) 0 0 / 168px`; document.body.style.imageRendering = 'pixelated';
const paint = (c, s) => { c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); return c; };
const copy = s => paint(document.createElement('canvas'), s);
const icon = rows => { const c = document.createElement('canvas'); c.width = c.height = 12; const g = c.getContext('2d'); g.fillStyle = UI.line; rows.forEach((q, y) => [...q].forEach((v, x) => { if (v === 'x') g.fillRect(x, y, 1, 1); })); return c; };
const ON = ['....x.......', '...xx...x...', '..xxx.x..x..', 'xxxxx..x.x..', 'xxxxx..x.x..', 'xxxxx..x.x..', 'xxxxx..x.x..', '..xxx.x..x..', '...xx...x...', '....x.......'], OFF = ['....x.......', '...xx.......', '..xxx.x...x.', 'xxxxx..x.x..', 'xxxxx...x...', 'xxxxx...x...', 'xxxxx..x.x..', '..xxx.x...x.', '...xx.......', '....x.......'];
const NOTE = ['...xxxxxxx..', '...xxxxxxx..', '...x.....x..', '...x.....x..', '...x.....x..', '...x.....x..', '.xxx...xxx..', 'xxxx..xxxx..', '.xx....xx...'], NONOTE = ['....x.......', '....xx......', '....xxx.....', '....x.x.....', '....x.......', '....x..x...x', '.xxxx...x.x.', 'xxxxx....x..', 'xxxxx...x.x.', '.xxx...x...x'];
$('pause').append(icon(['', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...']));
const ARROW = icon(['', '', '.....xx.....', '....xxxx....', '...xxxxxx...', '..xxxxxxxx..', '.xxxxxxxxxx.']);
[...$('pad').children].forEach((c, i) => { const a = copy(ARROW); a.style.transform = `rotate(${[0, 180, 270, 90][i]}deg)`; c.append(a); });
paint($('iClock'), item('clock'));
for (let i = 0; i < 3; i++) $('lives').append(copy(item('heart')));

// Input
const held = [], input = { tap: null, swish: false, box: false };
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const press = n => { const v = DIRS[n]; if (!held.includes(v)) { held.unshift(v); input.tap = v; } };
const release = n => { const i = held.indexOf(DIRS[n]); if (i >= 0) held.splice(i, 1); };
const letGo = () => { held.length = 0; Object.assign(input, { tap: null, swish: false, box: false }); };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyM' || e.code === 'KeyN') return e.repeat ? 0 : flip(e.code === 'KeyM' ? 'music' : 'sound');
  if (e.code === 'Escape' && scene) return step(-1); // out of How to play, back to where it was opened
  if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'play') pause(); else if (mode === 'pause') resume(); else if (e.code === 'Escape') menu.querySelector('[data-back]')?.click(); return; }
  if (mode !== 'play') { // menus work with the same keys as the game
    if (turning()) return e.preventDefault();
    if (KEYS[e.code] || e.code === 'Tab') menu.toggleAttribute('data-keys', true);
    if (KEYS[e.code]) { e.preventDefault(); roam(DIRS[KEYS[e.code]]); }
    // only a fresh press counts: Space may still be down from laying boxes when a menu opens
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) document.activeElement?.closest?.('#menu button, #switches button')?.click(); }
    return;
  }
  if (KEYS[e.code]) { e.preventDefault(); if (!e.repeat) press(KEYS[e.code]); }
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) input.box = true; }
  if ((e.code === 'KeyX' || e.key === 'Shift') && !e.repeat) input.swish = true;
});
addEventListener('keyup', e => { if (KEYS[e.code]) release(KEYS[e.code]); if (e.code === 'Space') e.preventDefault(); });
addEventListener('blur', () => { letGo(); if (mode === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); else if (mode === 'menu') music(document.hidden ? null : 'menu'); });
for (const e of ['pointerup', 'click', 'keydown']) addEventListener(e, unlock, true); // sound is only allowed from the first click or key on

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
$('bBox').addEventListener('pointerdown', () => { input.box = true; });
$('bSwish').addEventListener('pointerdown', () => { input.swish = true; });
addEventListener('contextmenu', e => { if (touch) e.preventDefault(); });

// Screens. The chosen button has the keyboard focus. The pause menu marks it with cat faces, the others with a ring once the keyboard is used.
function roam(v) {
  const all = [...menu.querySelectorAll('button:not(:disabled)')], from = document.activeElement;
  if (!all.includes(from)) return all[0]?.focus();
  const at = e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [x, y] = at(from);
  let best = null, least = Infinity;
  for (const e of all) { const [a, b] = at(e), on = (a - x) * v.x + (b - y) * v.y, off = Math.abs((a - x) * v.y) + Math.abs((b - y) * v.x); if (on > 4 && on + off * 2 < least) { least = on + off * 2; best = e; } }
  best?.focus();
}
let mouseAt = '';
menu.addEventListener('pointermove', e => { // a new screen under a resting mouse also counts as a move, so check that it really went somewhere
  const at = `${e.clientX},${e.clientY}`; if (e.pointerType !== 'mouse' || at === mouseAt) return;
  mouseAt = at; menu.toggleAttribute('data-keys', false); e.target.closest('button:not(:disabled)')?.focus({ preventScroll: true });
});
const starRow = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
// The title and the level menu are one room: the camera turns from its wall down to its floor and back, and what is on both screens moves with the picture.
// way: how far it has turned, from 0 to 1. aim: where it is going. old: a copy of the screen we leave, until it is out of sight
const PLACES = { title: 0, levels: 1 }, TILT = .7, ease = t => t * t * (3 - 2 * t), page = () => `${innerWidth} ${innerHeight}`;
let way = 0, aim = 0, old = null, seen = ''; // seen: the size of the page when the title's picture was last measured. After a change the camera can't start from there, so it cuts
const turning = () => way !== aim;
function tilt(dt) {
  if (turning()) way = aim ? Math.min(1, way + dt / TILT) : Math.max(0, way - dt / TILT);
  if (!turning()) { old?.remove(); old = null; }
  root.setProperty('--down', ease(way)); document.documentElement.toggleAttribute('data-turning', turning());
}
function show(kind, html) {
  const to = PLACES[kind], from = PLACES[menu.className];
  scene = null; old?.remove(); old = null; $('room').hidden = to === undefined;
  if (to !== undefined) {
    aim = to;
    if (calm || from === undefined || from === to || seen !== page()) way = to;
    else { old = menu.cloneNode(true); old.inert = true; old.setAttribute('aria-hidden', true); menu.before(old); old.scrollTop = menu.scrollTop; }
    tilt(0);
  }
  menu.className = kind; menu.innerHTML = html; (menu.querySelector('[data-first]') || menu.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true });
}
function leave() { menu.after($('switches')); mode = 'menu'; game = null; music('menu'); $('hud').hidden = $('tray').hidden = $('touch').hidden = $('stage').hidden = true; }
function title() {
  leave();
  show('title', `<h1>mimi <span>mayhem</span></h1><i id="spot" role="img" aria-label="The shadow of Mimi, sitting on a cardboard box"></i>
    <div class="list"><button class="go" data-do="levels">Play</button><button data-do="help">How to play</button></div>`);
}
function levels() {
  leave();
  const open = LIST.map((i, n) => unlocked || kennel.length || showroom || isOpen(save, i, LIST[n - 1] ?? -1)), next = LIST.findIndex((i, n) => open[n] && !save.stars[i]);
  show('levels', `<div class="floor"><h1>select level</h1><div class="rooms">${LIST.map((i, n) => `<div><button class="room" data-level="${i}" aria-label="Level ${n + 1}, ${open[n] ? `${save.stars[i] || 0} of 3 stars` : 'locked'}" ${open[n] ? '' : 'disabled'} ${n === Math.max(0, next) ? 'data-first' : ''}>
    ${open[n] ? `<b>${n + 1}</b>` : '<i class="lock"></i>'}</button>${open[n] ? `<div aria-hidden="true">${starRow(save.stars[i] || 0)}</div>` : ''}</div>`).join('')}</div><div class="row"><button data-do="title" data-back>Back</button></div></div>`);
}
// How to play: one step at a time, a few words above a scene played by the real game.
const WORDS = touch ? { move: '<b>pad</b>', box: 'Tap <b>Box</b>', swish: 'Tap <b>Swish</b>' } : { move: '<b>arrow keys</b> or <b>WASD</b>', box: 'Press <b>Space</b>', swish: 'Press <b>X</b>' };
function help(n = 0, back = false) {
  const { title: name, text, still } = LESSONS[n], end = n === LESSONS.length - 1;
  show(mode === 'pause' ? 'help over' : 'help', `<div class="card" role="dialog" aria-label="How to play, step ${n + 1} of ${LESSONS.length}">
    <div class="say" id="say"><h2>${name}</h2><p>${text.replace(/{(\w+)}/g, (_, k) => WORDS[k])}</p></div>
    <canvas id="scene" role="img" aria-label="An example of this step"></canvas>
    <div class="row"><button data-step="${n - 1}" ${back ? 'data-first' : ''}>Back</button><span class="dots" aria-hidden="true">${LESSONS.map((_, i) => `<i class="${i === n ? 'on' : ''}"></i>`).join('')}</span><button class="go" data-step="${n + 1}" ${back ? '' : 'data-first'} aria-describedby="say">${end ? 'Got it' : 'Next'}</button></div></div>`);
  scene = { lesson: new Lesson(n), view: new View($('scene'), [(SHOWN.x + 1) * T, (SHOWN.y + 1) * T, SHOWN.w * T, SHOWN.h * T]) };
  if (calm) while (scene.lesson.t < still) playScene(1 / 60); // less motion: one telling moment, held still
}
function playScene(dt) {
  const { lesson, view: v } = scene, events = lesson.step(dt);
  if (v.game !== lesson.game) v.start(lesson.game);
  for (const e of events) v.event(e);
  v.tick(dt);
}
function step(n) { if (LESSONS[n]) help(n, n < shownStep); else if (mode === 'pause') pause(); else title(); shownStep = n; }
let shownStep = 0;
function begin(i) {
  game = new Game(i, Math.random, kennel.length ? swapDogs(LEVELS[i], kennel) : LEVELS[i]); view.start(game); letGo(); shownLives = -1; mode = 'play'; scene = null; menu.innerHTML = ''; $('room').hidden = true;
  $('pause').before($('switches')); $('hud').hidden = $('tray').hidden = $('stage').hidden = false; $('touch').hidden = !touch;
  music(game.level.theme, true); slots(); fit();
}
// The tray shows one picture for each wave, in the order they come: in the wave's own colour once it has started, an outline until then. A frame and an arrow mark the wave being played.
const CATCH = {
  fish: ['bagged fish', hue => bagSprite(0, hue)], bell: ['bell balls', hue => bellSprite(hue)], chick: ['wind-up chicks', () => chickSprite(false, 1)], mouse: ['mice', () => mouseSprite(false, 0)], pigeon: ['pigeons', () => pigeonSprite(0, false, 'stand')],
  frog: ['frogs', () => frogSprite(false, 0)], dot: ['laser dots', () => dotSprite(1)],
};
function slots() {
  $('slots').replaceChildren(...game.level.waves.map(w => { const e = document.createElement('span'); e.append(copy(CATCH[w.kind][1](hueOf(w) ?? 0))); return e; }));
  $('slots').dataset.n = '';
}
function pause() {
  mode = 'pause'; letGo(); music(null);
  show('over', `<div class="card pause" role="dialog" aria-label="Paused"><h2>Paused</h2><div class="list plain"><button data-do="resume">Continue</button><button data-level="${game.index}">Restart</button><button data-do="help">How to play</button><button data-do="levels">Back to menu</button></div>${touch ? '' : '<p>Press <b>P</b> to continue</p>'}</div>`);
}
function resume() { mode = 'play'; scene = null; menu.innerHTML = ''; music(game.level.theme); }
function finish() {
  mode = 'over'; music(null); letGo();
  const i = game.index, won = game.state === 'won', after = LIST[LIST.indexOf(i) + 1], more = after !== undefined;
  if (won) save.stars[i] = Math.max(save.stars[i] || 0, game.stars);
  save.best[i] = Math.max(save.best[i] || 0, game.score); store();
  const name = won ? (more ? 'Level cleared!' : 'The house is yours!') : 'The dogs win this time', [next, label] = won ? [after, 'Next level'] : [i, 'Try again'];
  setTimeout(() => { if (mode !== 'over') return; show('over', `<div class="card result ${won ? 'won' : 'lost'}" role="dialog" aria-label="${name}"><h2>${name}</h2>
    <div class="sum"><i class="face"></i>${won ? starRow(game.stars) : ''}<dl class="scores"><dt>Total score</dt><dd>${game.score}</dd><dt>Best score</dt><dd>${save.best[i]}</dd></dl></div>
    <div class="row"><button data-do="levels">Back to menu</button>${won && !more ? '' : `<button class="go" data-level="${next}" data-first>${label}</button>`}</div></div>`); }, 900);
}
menu.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || turning()) return;
  play({ type: 'tick' });
  if (b.dataset.level) return begin(+b.dataset.level);
  if (b.dataset.step) return step(+b.dataset.step);
  ({ title, levels, resume, help: () => step(0) })[b.dataset.do]?.();
});
$('pause').addEventListener('click', () => { if (mode === 'play') { play({ type: 'tick' }); pause(); } });
// The music and sound switches sit in the corner of every menu, and beside the pause button in a room. The menu keeps the keyboard focus when they are clicked.
function set(k, v) { save[k] = v; turn(k, v); $(k).replaceChildren(icon(k === 'music' ? (v ? NOTE : NONOTE) : (v ? ON : OFF))); $(k).setAttribute('aria-pressed', v); }
function flip(k) { set(k, !save[k]); store(); play({ type: 'tick' }); }
for (const k of ['music', 'sound']) { $(k).addEventListener('mousedown', e => e.preventDefault()); $(k).addEventListener('click', () => flip(k)); }

const ZOOM = 1.15, WHOLE = 15; // a room with more than WHOLE tiles in a row or a column is this much larger than its window, and a camera follows Mimi. Smaller ones are shown whole
function fit() {
  if ($('stage').hidden) return;
  const main = $('stage').parentElement, css = e => getComputedStyle(e), px = parseFloat, dpr = devicePixelRatio || 1;
  $('game').style.width = $('game').style.height = '0'; // measure without the board, which could widen a phone's page
  $('hud').style.maxWidth = $('tray').style.maxWidth = $('touch').style.maxWidth = '';
  const side = matchMedia('(max-height:480px) and (orientation:landscape)').matches, slim = !side && matchMedia('(max-width:620px)').matches; // side: panels sit beside the board
  const { clientWidth, clientHeight } = document.documentElement;
  const wide = () => clientWidth - (side ? 2 * ($('hud').offsetWidth + px(css($('hud')).right) + 4) : 2 * px(css(main).paddingLeft));
  const high = () => clientHeight - 2 * px(css(main).paddingTop) - (side ? 0 : ['hud', 'tray', 'touch'].reduce((n, id) => n + ($(id).hidden ? 0 : $(id).offsetHeight + px(css($(id)).marginTop) + px(css($(id)).marginBottom)), 0));
  main.classList.toggle('tall', slim); // a row more over the room, if even a square room as wide as the phone leaves space for it. So it is the same in every room
  if (slim && high() < wide()) main.classList.remove('tall');
  const k = Math.max(.4, Math.min(wide() / view.vw, high() / view.vh));
  const { level } = game, zoom = level.w > WHOLE || level.h > WHOLE, z = k * dpr * (zoom ? ZOOM : 1); // screen pixels for one pixel of the room
  const even = (zoom ? Math.round : Math.floor)(z * 2) / 2, near = Math.abs(even / z - 1) < .07 ? even : z; // the art's pixels fill whole screen pixels at even, so take that if it is about the same
  const w = Math.floor(view.vw * (zoom ? k * dpr : near)), h = Math.floor(view.vh * (zoom ? k * dpr : near)); // the window has the room's shape, and is as large as fits
  view.window(w, h, zoom ? near : w / view.vw);
  $('game').style.width = w / dpr + 'px'; $('game').style.height = h / dpr + 'px';
  if (side) return;
  const least = (id, n) => { $(id).style.maxWidth = Math.max(n, w / dpr) + 'px'; }; // as wide as the room, but never too narrow for what they hold
  least('hud', slim ? 330 : 464); least('tray', slim ? 330 : 464); least('touch', slim ? 350 : 464);
}
addEventListener('resize', fit);

const digits = (e, s) => { if (e.textContent !== s) e.innerHTML = s.replace(/\d/g, '<i class="digit">$&</i>'); };
function hud() {
  if (shownLives !== game.lives) { shownLives = game.lives; [...$('lives').children].forEach((c, i) => c.classList.toggle('off', i >= game.lives)); $('lives').setAttribute('aria-label', `${game.lives} lives`); }
  const now = `${game.wave}:${game.left}`;
  if ($('slots').dataset.n !== now) {
    $('slots').dataset.n = now;
    $('slots').setAttribute('aria-label', `Wave ${game.wave + 1} of ${game.level.waves.length}: ${game.left} ${CATCH[game.level.waves[game.wave].kind][0]} left`);
    [...$('slots').children].forEach((c, i) => { c.classList.toggle('got', i <= game.wave); c.classList.toggle('now', i === game.wave); });
  }
  digits($('score'), String(game.score).padStart(5, '0'));
  const t = Math.max(0, Math.ceil(game.level.par - game.time)); digits($('clock'), `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`); $('time').className = t ? '' : 'late';
  $('bSwish').disabled = false; $('bSwish').style.opacity = game.swish ? .45 : 1;
}
function loop(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; clock += dt;
  if (!$('room').hidden) {
    if (turning()) tilt(dt);
    const { innerWidth: w, innerHeight: h, devicePixelRatio: k } = window, spot = $('spot')?.getBoundingClientRect(); if (spot) seen = page();
    drawTitle($('room'), Math.round(w * k), Math.round(h * k), spot && { x: spot.x * k, y: spot.y * k, width: spot.width * k, height: spot.height * k }, calm ? 0 : Math.floor(clock * 30) / 30, ease(way)); // 30 pictures a second are plenty for a soft shadow
  }
  if (scene) {
    if (!calm) playScene(dt);
    scene.view.size(Math.max(1, Math.ceil($('scene').clientWidth * devicePixelRatio / (SHOWN.w * T)))); scene.view.draw(calm ? 0 : clock);
  }
  if (game && mode !== 'menu') {
    if (mode === 'play') {
      const step = { dirs: held, tap: input.tap, box: input.box, swish: input.swish };
      game.update(dt, step); input.tap = game.mimi.mv && step.tap ? step.tap : null; input.swish = input.box = false;
      for (const e of game.events.splice(0)) {
        view.event(e); play(e);
      }
      if (game.state !== 'play') finish();
    }
    if (mode !== 'pause') view.tick(dt);
    view.draw(clock); hud();
  }
  requestAnimationFrame(loop);
}
set('music', save.music); set('sound', save.sound); title(); requestAnimationFrame(loop);
