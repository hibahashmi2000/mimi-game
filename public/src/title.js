// The title picture: a lamp somewhere behind us throws the shadow of Mimi on the wall. She sits on a cardboard box and looks back over her shoulder.
// The one picture in the game that is not pixel art: a lifelike shadow, soft at its edges, and the wall shows through it.
// From here the camera can turn down to the floor, where the level menu lies. `down` goes from 0, the title, to 1, straight down at the floor.
import { UI } from './tiles.js';

// Everything is measured from the middle of the box's top. BOUNDS is what has to fit in the space on the page: [left, top, width, height]
const BOUNDS = [-260, -304, 520, 480];
const TAU = Math.PI * 2, WALL = 134, SKIRT = 28, NEAR = .98; // WALL: where the wall ends and the floor begins. NEAR: the skirting board stands out, a little nearer to the lamp, so the shadow is smaller on it
const path = d => new Path2D(d), mix = (a, b, t) => a + (b - a) * t;
const canvas = () => document.createElement('canvas');

// ---- Mimi: her own outline, traced from a photo of her, looking back over her shoulder. Points all the way round, without the tail ----
const MIMI = '125,-294 106,-276 94,-271 90,-272 84,-271 77,-275 69,-284 64,-287 60,-287 57,-285 53,-279 52,-251 45,-233 32,-222 24,-212 21,-206 18,-204 4,-195 -6,-191 -22,-180 -36,-164 -46,-145 -48,-137 -52,-130 -54,-123 -57,-107 -57,-93 -56,-87 -57,-84 -56,-77 -57,-76 -58,-68 -58,-57 -51,-38 -47,-31 -47,-28 -47,30 -43,29 -37,29 -34,28 -28,27 -27,26 -20,26 -17,25 -4,23 -2,22 1,22 4,23 27,23 30,22 36,23 44,22 48,19 56,19 62,21 65,20 69,21 72,21 79,23 82,23 90,25 96,24 98,23 101,17 107,9 108,1 108,-17 104,-24 93,-34 93,-48 100,-65 100,-70 103,-76 100,-88 97,-94 97,-104 96,-108 99,-116 100,-136 104,-147 108,-154 114,-171 114,-179 112,-187 112,-196 114,-200 120,-208 132,-228 134,-241 133,-251 134,-264 134,-277 132,-289 129,-293'.split(' ').map(p => p.split(',').map(Number));
const WHISKERS = path('M117 -214C130 -211 142 -206 152 -198M116 -211C127 -206 137 -199 144 -190M118 -217C132 -217 145 -215 157 -210');
const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, turn = ([x, y], [a, b], r) => [a + (x - a) * Math.cos(r) - (y - b) * Math.sin(r), b + (x - a) * Math.sin(r) + (y - b) * Math.cos(r)];

// A limb along a curve: circles so close together that they make one smooth shape. at: [x, y, radius] for t from 0 to 1
function limb(at, n = 80) { const p = new Path2D(); for (let i = 0; i <= n; i++) { const [x, y, r] = at(i / n); p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } return p; }
const curve = (p, t) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map(i => k.reduce((s, q, j) => s + q * p[j][i], 0)); };

function mimi(g, t) {
  const nod = Math.sin(t * .7) * .018, wag = Math.sin(t * 1.3), neck = [70, -185];
  // Her head turns with her neck, little by little, so that the outline stays whole
  const at = MIMI.map(p => turn(p, neck, nod * ease((-172 - p[1]) / 45) * ease((p[0] - 15) / 45)));
  const skin = new Path2D(), half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; skin.moveTo(...half(at.at(-1), at[0]));
  at.forEach((p, i) => skin.quadraticCurveTo(...p, ...half(p, at[(i + 1) % at.length]))); skin.closePath(); g.fill(skin);
  // Her long tail curls up beside her, a thick brush towards the end. It must not lie along the box, or the flat top is hidden and the box looks open
  const spine = s => curve([[-22, -9], [-146, 22], [-158, -78], [-108 + wag * 6, -140 + wag * 3]], s), size = s => s < .72 ? mix(16, 24, ease(s / .72)) : mix(4, 24, Math.sqrt(1 - ((s - .72) / .28) ** 1.7));
  g.fill(limb(s => [...spine(s), size(s)], 160));
  const tufts = new Path2D(); // loose fur along both edges, lying towards the tip
  for (let i = 0; i < 44; i++) {
    const s = .24 + i / 44 * .64, [x, y] = spine(s), [u, v] = spine(s + .01), l = Math.hypot(u - x, v - y), [a, b] = [(u - x) / l, (v - y) / l], r = size(s), side = i % 2 ? 1 : -1, end = Math.max(0, 1 - (44 - i) / 10), long = 10 + i * 7 % 5 * 2.4, out = 3 + i * 11 % 7 * .7;
    const at = (off, on) => [x - b * side * off + a * on, y + a * side * off + b * on];
    tufts.moveTo(...at(r - 5, -7)); tufts.quadraticCurveTo(...at(r + out - 1 - end * 5, 1), ...at(r + out - end * 12, long)); tufts.quadraticCurveTo(...at(r - 1, 6), ...at(r - 6, 7)); tufts.closePath();
  }
  g.fill(tufts);
  g.save(); g.translate(...neck); g.rotate(nod); g.translate(-neck[0], -neck[1]); g.lineWidth = 1.2; g.stroke(WHISKERS); g.restore();
}

// ---- The box, closed and flat on top ----
const BOX = path('M-172 10L172 10L180 200L-180 200Z');

// A shape as a shadow: only what it casts is drawn, so that it can be blurred. from, to: how strong it is at the top and at the bottom
function cast(shape, out, blur, from, to) {
  const g = out.getContext('2d'), { width: w, height: h } = shape; out.width = w; out.height = h;
  g.shadowColor = UI.shadow; g.shadowBlur = blur; g.shadowOffsetX = w * 2; g.drawImage(shape, -w * 2, 0);
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, `rgba(0,0,0,${from})`); q.addColorStop(1, `rgba(0,0,0,${to})`);
  g.shadowColor = 'transparent'; g.globalCompositeOperation = 'destination-in'; g.fillStyle = q; g.fillRect(0, 0, w, h);
}
const FINE = 1.2, shape = canvas(), sharp = canvas(), soft = canvas(); // FINE: a shadow's pixels to a unit. It is blurred, so few will do
function sheet(l, t, w, h, fine = FINE) { shape.width = Math.ceil(w * fine); shape.height = Math.ceil(h * fine); const g = shape.getContext('2d'); g.setTransform(fine, 0, 0, fine, -l * fine, -t * fine); g.lineCap = 'round'; return g; }

// On the floor the shadow comes towards us, past the edge of the screen, to where the lamp must be. It is sharper the nearer it is to us.
// Where it meets the wall it is always exactly as wide and as sharp as the shadow there, also while the camera turns. From there it fans out towards us:
// SLANT is how much it widens on the title. Looking down it widens more, until it covers OVER of the screen's width at the bottom edge, and never less than on the title
// It also gets deeper towards us, down to the edge of the screen. DEEP: how much more so than on the title, looking down
const SLANT = .171, OVER = .9, DEEP = .45;
function floorShadow(g, l, r, b, down) {
  const end = b + 30, long = end - WALL, foot = 180 * NEAR, slant = mix(SLANT, Math.max(SLANT, ((r - l) / 2 * OVER - foot) / (b - WALL)), down), far = foot + slant * long, wide = far + 120;
  const blur = ease((down - .75) / .25), fine = down ? .6 : FINE, m = sheet(-wide, WALL - 40, wide * 2, long + 40, fine); // softer only once the wall is out of sight. Coarser as soon as the camera turns, as every picture needs a new one
  m.fill(path(`M${-foot} ${WALL - 40}L${foot} ${WALL - 40}L${foot} ${WALL}L${far} ${end}L${-far} ${end}L${-foot} ${WALL}Z`));
  cast(shape, sharp, mix(5, 20, blur) * fine, .5, 1); cast(shape, soft, mix(16, 44, blur) * fine, .5, mix(0, DEEP, down)); // the two lie on top of each other
  g.save(); g.beginPath(); g.rect(-9999, WALL + 1, 19998, 9999); g.clip(); g.imageSmoothingQuality = 'high';
  for (const c of [sharp, soft]) g.drawImage(c, -wide, WALL - 40, c.width / fine, c.height / fine);
  g.restore();
}

// The room: the menus' blue stripes, a skirting board and a checked floor, dim as in the evening. l, t, r, b: the edges of the screen
const CHECK = 90, SQUARE = 110; // a check's width at the wall, and its size seen from above
function room(g, l, t, r, b, down) {
  const rect = (x, y, x2, y2, c) => { g.fillStyle = c; g.fillRect(x, y, x2 - x, y2 - y); };
  rect(l, t, r, WALL, UI.page[0]);
  for (let x = Math.floor((l + 30) / 120) * 120 - 30; x < r; x += 120) rect(x, t, x + 60, WALL, UI.page[1]);
  rect(l, WALL, r, b, UI.floor[1]);
  const far = -330, at = (x, y) => x * mix((y - far) / (WALL - far), SQUARE / CHECK, down); // the floor's checks spread towards us. From above they are even squares
  for (let row = 0, y = WALL; y < b; row++) { const e = y + mix(38 + row * 16, SQUARE, down); for (let i = Math.floor(l / CHECK) - 1; i < r / CHECK + 1; i++) if ((i + row) % 2) { g.beginPath(); g.moveTo(at(i * CHECK, y), y); g.lineTo(at((i + 1) * CHECK, y), y); g.lineTo(at((i + 1) * CHECK, e), e); g.lineTo(at(i * CHECK, e), e); g.fillStyle = UI.floor[0]; g.fill(); } y = e; }
  rect(l, WALL - 26, r, WALL, UI.paper); rect(l, WALL - 6, r, WALL, UI.edge[1]); rect(l, WALL - 28, r, WALL - 25, UI.edge[2]); rect(l, WALL - 1, r, WALL + 3, UI.soft);
  // dimmer all over, and more so away from the middle, as a lamp behind us would leave it
  const mx = (l + r) / 2 * down, my = (t + b) / 2 * down, q = g.createRadialGradient(mx, my, 60, mx, my, Math.hypot(Math.max(mx - l, r - mx), Math.max(my - t, b - my))); UI.dim.forEach((c, n) => q.addColorStop(n / (UI.dim.length - 1), c));
  g.globalCompositeOperation = 'multiply'; rect(l, t, r, b, q);
  floorShadow(g, l, r, b, down); g.globalCompositeOperation = 'source-over';
}

// w, h: the canvas in screen pixels. spot: the space for Mimi and her box, in the same pixels; the last one known if left out. t: seconds. down: how far the camera is turned to the floor
const still = canvas(), both = canvas(); let drawn = '', last = null;
export function drawTitle(c, w, h, spot, t, down = 0) {
  let s = Math.min(w, h) / 560, x = w / 2, y = -.2 * h - WALL * s; // looking down: by the screen alone, with the wall well above its top edge
  if (down === 1) t = 0; // nothing moves there
  else {
    last = spot || last; const k = Math.min(last.width / BOUNDS[2], last.height / BOUNDS[3]);
    x = mix(last.x + last.width / 2, x, down); y = mix(last.y + last.height - (BOUNDS[1] + BOUNDS[3]) * k, y, down); s = mix(k, s, down);
  }
  const key = [w, h, s, x, y, down].join();
  const place = g => g.setTransform(s, 0, 0, s, x, y);
  if (key !== drawn) { drawn = key; still.width = w; still.height = h; const g = still.getContext('2d'); place(g); room(g, -x / s, -y / s, (w - x) / s, (h - y) / s, down); }
  else if (c.t === t) return;
  c.t = t;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.drawImage(still, 0, 0);
  if (y + WALL * s < 0) return; // the wall is out of sight
  // The lamp is not a point, so the edges are soft, and more so higher up, further from the floor she is on
  const [l, u, a, d] = [-300, -330, 600, WALL + 360], m = sheet(l, u, a, d); mimi(m, t); m.fill(BOX);
  cast(shape, sharp, 4 * FINE, .45, 1); cast(shape, soft, 12 * FINE, .5, 0);
  both.width = shape.width; both.height = shape.height; const f = both.getContext('2d'); f.globalCompositeOperation = 'lighter'; f.drawImage(sharp, 0, 0); f.drawImage(soft, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.imageSmoothingQuality = 'high'; // multiplied, so the stripes show through
  for (const [from, to, k] of [[u, WALL - SKIRT, 1], [WALL - SKIRT, WALL + 1, NEAR]]) {
    g.save(); place(g); g.beginPath(); g.rect(l, from, a, to - from); g.clip(); g.scale(k, 1); g.drawImage(both, l, u, a, d); g.restore();
  }
}
