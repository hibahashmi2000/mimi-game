import { Game, DIRS, YARN_MAX } from './game.js';
import { LEVELS } from './levels.js';
import { View, drawTitle, VW, VH } from './render.js';
import { item, mouseSprite, flySprite } from './sprites.js';
import { play, music, mute, unlock } from './audio.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const view = new View($('game')), menu = $('menu');
let game = null, mode = 'menu', last = 0, clock = 0, shownLives = -1, toastUntil = 0;

const KEY = 'mimi-yarn-chase';
const save = { stars: {}, best: {}, muted: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* storage is optional */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage is optional */ } };

// Pink floral blanket behind everything
{
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const b = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); };
  b(0, 0, 64, 64, '#f7e0d6');
  for (const [x, y, k] of [[10, 10, '#ea9a8e'], [42, 26, '#ea9a8e'], [16, 44, '#e88a80']]) { b(x, y + 3, 14, 8, k); b(x + 3, y, 8, 14, k); b(x + 4, y + 4, 6, 6, '#f7c4b8'); b(x + 6, y + 6, 2, 2, '#c75a5e'); b(x + 15, y + 9, 4, 2, '#c9bfb6'); b(x - 4, y + 2, 3, 2, '#c9bfb6'); }
  for (const [x, y] of [[34, 8], [4, 32], [50, 52], [36, 48], [54, 10]]) { b(x, y + 1, 5, 3, '#f3d06a'); b(x + 1, y, 3, 5, '#f3d06a'); b(x + 2, y + 2, 1, 1, '#c98d2c'); }
  document.body.style.background = `url(${c.toDataURL()}) 0 0 / 128px`; document.body.style.imageRendering = 'pixelated';
}
$('iMouse').getContext('2d').drawImage(mouseSprite(false, 0, false), 0, 0);
$('iFly').getContext('2d').drawImage(flySprite(1, 0), 0, 0);
$('iYarn').getContext('2d').drawImage(item('yarn'), 0, 0);
for (let i = 0; i < 3; i++) { const c = document.createElement('canvas'); c.width = 23; c.height = 22; c.getContext('2d').drawImage(item('heart'), 0, 0); $('lives').append(c); }

// Input
const held = [], input = { tap: null, swish: false, yarn: false };
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const press = n => { const v = DIRS[n]; if (!held.includes(v)) { held.unshift(v); input.tap = v; } };
const release = n => { const i = held.indexOf(DIRS[n]); if (i >= 0) held.splice(i, 1); };
const letGo = () => { held.length = 0; Object.assign(input, { tap: null, swish: false, yarn: false }); };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyM') return setMute(!save.muted);
  if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'play') pause(); else if (mode === 'pause') resume(); return; }
  if (mode !== 'play') return;
  if (KEYS[e.code]) { e.preventDefault(); if (!e.repeat) press(KEYS[e.code]); }
  if (e.code === 'Space') { e.preventDefault(); input.yarn = true; }
  if ((e.code === 'KeyX' || e.key === 'Shift') && !e.repeat) input.swish = true;
});
addEventListener('keyup', e => { if (KEYS[e.code]) release(KEYS[e.code]); if (e.code === 'Space') { input.yarn = false; if (mode === 'play') e.preventDefault(); } });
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

// Screens
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);
function show(html, home) { menu.className = home ? 'home' : ''; menu.innerHTML = `<div class="card">${html}</div>`; menu.querySelector('.go')?.focus({ preventScroll: true }); }
function home() {
  mode = 'menu'; game = null; music(false); $('hud').hidden = $('touch').hidden = $('stage').hidden = true;
  const next = Math.min(LEVELS.length - 1, LEVELS.findIndex((_, i) => !save.stars[i]) < 0 ? 0 : LEVELS.findIndex((_, i) => !save.stars[i]));
  show(`<canvas class="scene" id="scene" width="300" height="170" role="img" aria-label="Mimi sitting on the coffee table"></canvas>
    <h1>Mimi's Yarn Chase</h1><p>Loop yarn round the mice. Don't let the dogs catch you.</p>
    <div class="row"><button class="go" data-level="${next}">Play</button><button data-do="help">How to play</button></div>
    <div class="rooms">${LEVELS.map((L, i) => `<button data-level="${i}" ${i && !save.stars[i - 1] ? 'disabled' : ''}>${L.name}<span class="stars" aria-label="${save.stars[i] || 0} of 3 stars">${starText(save.stars[i] || 0)}</span></button>`).join('')}</div>`, true);
}
const HELP = () => `<h2>How to play</h2><div class="keys">${(touch
  ? [['Pad', 'Move'], ['Hold Yarn', 'Leave a trail'], ['Swish', 'Make nearby dogs sneeze']]
  : [['Arrows or WASD', 'Move'], ['Hold Space', 'Leave a yarn trail'], ['X or Shift', 'Tail swish: nearby dogs sneeze'], ['P and M', 'Pause and mute']]).map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join('')}</div>
  <p>Walk back onto your own trail to close the loop. Everything inside is caught, and dogs get tangled. More critters in one loop score far more.</p>
  <p>Bump things off tables to distract the dogs, sit in a box to hide, and grab catnip to bowl dogs over.</p>`;
function begin(i) {
  game = new Game(i); view.start(game); letGo(); shownLives = -1; mode = 'play'; menu.innerHTML = '';
  $('hud').hidden = $('stage').hidden = false; $('touch').hidden = !touch; $('flyBox').hidden = !game.level.flies;
  unlock(); music(true); fit(); toast(touch ? game.level.tip.replace('Hold Space', 'Hold Yarn') : game.level.tip, 6);
}
function pause() { mode = 'pause'; letGo(); music(false); show(`<h2>Paused</h2><div class="row"><button class="go" data-do="resume">Keep playing</button><button data-level="${game.index}">Restart</button><button data-do="home">All rooms</button></div>${HELP().replace('<h2>How to play</h2>', '')}`); }
function resume() { mode = 'play'; menu.innerHTML = ''; music(true); }
function finish() {
  mode = 'over'; music(false); letGo();
  const i = game.index, won = game.state === 'won', more = i + 1 < LEVELS.length;
  if (won) { save.stars[i] = Math.max(save.stars[i] || 0, game.stars); save.best[i] = Math.max(save.best[i] || 0, game.score); store(); }
  setTimeout(() => { if (mode !== 'over') return; show(won
    ? `<h2>${more ? 'Room cleared!' : 'The house is yours!'}</h2><span class="stars big" aria-label="${game.stars} of 3 stars">${starText(game.stars)}</span>
       <p>${game.score} points, including ${game.bonus} for speed. Your best here is ${save.best[i]}.</p>
       <p>Stars: clear the room, lose no lives${game.hits ? ' (missed)' : ''}, finish within ${game.level.par} seconds${game.time > game.level.par ? ` (took ${Math.round(game.time)})` : ''}.</p>
       <div class="row">${more ? `<button class="go" data-level="${i + 1}">Next room</button>` : ''}<button data-level="${i}">Play again</button><button data-do="home">All rooms</button></div>`
    : `<h2>The dogs win this time</h2><p>${game.left.mouse + game.left.fly} left to catch. Lure the dogs round a table and tangle them in your yarn.</p>
       <div class="row"><button class="go" data-level="${i}">Try again</button><button data-do="home">All rooms</button></div>`); }, 900);
}
menu.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.level) return begin(+b.dataset.level);
  ({ home, resume, help: () => show(HELP() + '<button class="go" data-do="home">Got it</button>', true) })[b.dataset.do]?.();
});
$('pause').addEventListener('click', () => { if (mode === 'play') pause(); });
function setMute(v) { save.muted = v; store(); mute(v); $('mute').textContent = v ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', v); }
$('mute').addEventListener('click', () => { setMute(!save.muted); $('mute').blur(); });
function toast(t, s = 1.6) { $('toast').textContent = t; $('toast').classList.add('on'); toastUntil = clock + s; }

function fit() {
  if ($('stage').hidden) return;
  const border = innerWidth > 620 ? 22 : 14, h = innerHeight - 24 - border - $('hud').offsetHeight - ($('touch').hidden ? 0 : $('touch').offsetHeight + 8);
  const k = Math.max(.6, Math.min((innerWidth - 16 - border) / VW, h / VH)), s = k > 2 ? Math.floor(k * 2) / 2 : k;
  $('game').style.width = VW * s + 'px'; $('game').style.height = VH * s + 'px'; $('hud').style.maxWidth = $('touch').style.maxWidth = VW * s + border + 'px';
}
addEventListener('resize', fit);

const SAY = { empty: 'Out of yarn! Let go to wind it back in.', bite: 'The puppy bit through your yarn!', nip: 'Catnip! Bowl the dogs over!', hit: 'Caught! Run!' };
function hud() {
  if (shownLives !== game.lives) { shownLives = game.lives; [...$('lives').children].forEach((c, i) => c.classList.toggle('off', i >= game.lives)); $('lives').setAttribute('aria-label', `${game.lives} lives`); }
  $('nMouse').textContent = game.left.mouse; $('nFly').textContent = game.left.fly; $('score').textContent = game.score;
  $('yarn').style.width = game.yarn / YARN_MAX * 100 + '%'; $('yarn').className = game.yarn < 6 ? 'low' : '';
  $('bSwish').disabled = false; $('bSwish').style.opacity = game.swish ? .45 : 1;
}
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; clock += dt;
  if ($('scene')) drawTitle($('scene'), calm ? 0 : clock);
  if (game && mode !== 'menu') {
    if (mode === 'play') {
      const step = { dirs: held, tap: input.tap, yarn: input.yarn, swish: input.swish };
      game.update(dt, step); input.tap = game.mimi.mv && step.tap ? step.tap : null; input.swish = false;
      for (const e of game.events.splice(0)) {
        view.event(e, calm); play(e);
        if (SAY[e.type]) toast(SAY[e.type]);
        if (e.type === 'loop' && e.n > 1) toast(`${e.n} in one loop!`);
      }
      if (game.state !== 'play') finish();
    }
    if (mode !== 'pause') view.tick(dt);
    view.draw(clock); hud();
    if (clock > toastUntil) $('toast').classList.remove('on');
  }
  requestAnimationFrame(frame);
}
setMute(save.muted); home(); requestAnimationFrame(frame);
