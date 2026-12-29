// The title picture: a lamp somewhere behind us throws the shadow of Mimi on the wall. She sits on an upturned cardboard box and licks her paw.
// The one picture in the game that is not pixel art: a lifelike shadow, soft at its edges, and the wall shows through it.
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

const LICK = .8, LICKS = 3, REST = 2; // seconds: three licks, then a rest
export const HELD = LICK / 2; // the moment to show when nothing should move: her mouth on her paw
const lick = t => { const c = t % (LICK * LICKS + REST); return c < LICK * LICKS ? .5 - Math.cos(c / LICK * TAU) / 2 : 0; }; // 0: head up, 1: her mouth on the paw

function mimi(g, t, licks) {
  const on = licks ? lick(t) : 0, nod = licks ? mix(0, .11, on) : Math.sin(t * .7) * .018, wag = Math.sin(t * 1.3) * 7, neck = [70, -185];
  // Her head turns with her neck, little by little, so that the outline stays whole
  const at = MIMI.map(p => { const h = ease((-172 - p[1]) / 45) * ease((p[0] - 15) / 45); return turn(p, neck, nod * h); });
  const skin = new Path2D(), half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; skin.moveTo(...half(at.at(-1), at[0]));
  at.forEach((p, i) => skin.quadraticCurveTo(...p, ...half(p, at[(i + 1) % at.length]))); skin.closePath(); g.fill(skin);
  g.fill(limb(s => { const [x, y] = s < .5 ? curve([[-30, 8], [-90, 0], [-128, -8], [-162, -4]], s * 2) : curve([[-162, -4], [-196, 0], [-204, 34], [-200 + wag, 74]], s * 2 - 1); return [x, y, s < .75 ? mix(16, 21, s / .75) : mix(8, 21, Math.sqrt(1 - ((s - .75) / .25) ** 2))]; }, 160)); // her thick, fluffy tail lies along the box and hangs over its edge
  if (licks) { // the raised paw: upper arm, forearm and the paw bent over to her mouth
    const up = on * 3;
    g.fill(limb(s => [mix(84, 138, s), mix(-142, -122, s), mix(28, 13, s)]));
    g.fill(limb(s => [...curve([[139, -122], [147, -142], [146, -160 - up], [140, -180 - up]], s), mix(13.5, 9.5, s)]));
    g.fill(limb(s => [mix(140, 125, s), mix(-181, -192, s) - up, mix(10.5, 13.5, s)], 12));
  }
  g.save(); g.translate(...neck); g.rotate(nod); g.translate(-neck[0], -neck[1]); g.lineWidth = 1.2; g.stroke(WHISKERS); g.restore();
}

// ---- The box, upside down, with its flaps splayed on the floor ----
const BOX = path('M-172 10L172 10L180 200L-180 200Z'), FLAPS = [path('M-172 82L-258 117L-253 132L-172 101Z'), path('M172 80L255 119L249 133L172 100Z')];

// A shape as a shadow: only what it casts is drawn, so that it can be blurred. from, to: how strong it is at the top and at the bottom
function cast(shape, out, blur, from, to) {
  const g = out.getContext('2d'), { width: w, height: h } = shape; out.width = w; out.height = h;
  g.shadowColor = UI.shadow; g.shadowBlur = blur; g.shadowOffsetX = w * 2; g.drawImage(shape, -w * 2, 0);
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, `rgba(0,0,0,${from})`); q.addColorStop(1, `rgba(0,0,0,${to})`);
  g.shadowColor = 'transparent'; g.globalCompositeOperation = 'destination-in'; g.fillStyle = q; g.fillRect(0, 0, w, h);
}
const FINE = 1.2, shape = canvas(), sharp = canvas(), soft = canvas(); // FINE: a shadow's pixels to a unit. It is blurred, so few will do
function sheet(l, t, w, h) { shape.width = Math.ceil(w * FINE); shape.height = Math.ceil(h * FINE); const g = shape.getContext('2d'); g.setTransform(FINE, 0, 0, FINE, -l * FINE, -t * FINE); g.lineCap = 'round'; return g; }

// On the floor the shadow comes towards us, past the edge of the screen, to where the lamp must be. It is sharper the nearer it is to us
function floorShadow(g, b) {
  const end = b + 30, far = x => x * (1 + .45 * (end - WALL) / 464), wide = far(256) + 40, m = sheet(-wide, WALL - 40, wide * 2, end - WALL + 40);
  const slab = (x, a) => { m.fillStyle = `rgba(0,0,0,${a})`; const n = x * NEAR; m.fill(path(`M${-n} ${WALL - 40}L${n} ${WALL - 40}L${n} ${WALL}L${far(n)} ${end}L${-far(n)} ${end}L${-n} ${WALL}Z`)); };
  slab(180, 1);
  cast(shape, sharp, 5 * FINE, .5, 1); cast(shape, soft, 16 * FINE, .5, 0);
  g.save(); g.beginPath(); g.rect(-9999, WALL + 1, 19998, 9999); g.clip(); g.imageSmoothingQuality = 'high';
  for (const c of [sharp, soft]) g.drawImage(c, -wide, WALL - 40, c.width / FINE, c.height / FINE);
  g.restore();
}

// The room: the menus' blue stripes, a skirting board and a checked floor, dim as in the evening. l, t, r, b: the edges of the screen
function room(g, l, t, r, b) {
  const rect = (x, y, x2, y2, c) => { g.fillStyle = c; g.fillRect(x, y, x2 - x, y2 - y); };
  rect(l, t, r, WALL, UI.page[0]);
  for (let x = Math.floor((l + 30) / 120) * 120 - 30; x < r; x += 120) rect(x, t, x + 60, WALL, UI.page[1]);
  rect(l, WALL, r, b, UI.floor[1]);
  const far = -330, at = (x, y) => x * (y - far) / (WALL - far); // the floorboards' checks spread towards us
  for (let row = 0, y = WALL; y < b; row++) { const e = y + 38 + row * 16; for (let i = Math.floor(l / 90) - 1; i < r / 90 + 1; i++) if ((i + row) % 2) { g.beginPath(); g.moveTo(at(i * 90, y), y); g.lineTo(at(i * 90 + 90, y), y); g.lineTo(at(i * 90 + 90, e), e); g.lineTo(at(i * 90, e), e); g.fillStyle = UI.floor[0]; g.fill(); } y = e; }
  rect(l, WALL - 26, r, WALL, UI.paper); rect(l, WALL - 6, r, WALL, UI.edge[1]); rect(l, WALL - 28, r, WALL - 25, UI.edge[2]); rect(l, WALL - 1, r, WALL + 3, UI.soft);
  // dimmer all over, and more so away from the middle, as a lamp behind us would leave it
  const q = g.createRadialGradient(0, 0, 60, 0, 0, Math.hypot(Math.max(-l, r), Math.max(-t, b))); UI.dim.forEach((c, n) => q.addColorStop(n / (UI.dim.length - 1), c));
  g.globalCompositeOperation = 'multiply'; rect(l, t, r, b, q);
  floorShadow(g, b); g.globalCompositeOperation = 'source-over';
}

// w, h: the canvas in screen pixels. spot: the space for Mimi and her box, in the same pixels. t: seconds
const still = canvas(), both = canvas(); let drawn = '';
export function drawTitle(c, w, h, spot, t, licks = true) {
  const s = Math.min(spot.width / BOUNDS[2], spot.height / BOUNDS[3]), x = spot.x + spot.width / 2, y = spot.y + spot.height - (BOUNDS[1] + BOUNDS[3]) * s, key = [w, h, s, x, y].join();
  const place = g => g.setTransform(s, 0, 0, s, x, y);
  if (key !== drawn) { drawn = key; still.width = w; still.height = h; const g = still.getContext('2d'); place(g); room(g, -x / s, -y / s, (w - x) / s, (h - y) / s); }
  else if (c.t === t) return;
  c.t = t;
  // The lamp is not a point, so the edges are soft, and more so higher up, further from the floor she is on
  const [l, u, a, d] = [-300, -330, 600, WALL + 360], m = sheet(l, u, a, d); mimi(m, t, licks); for (const p of [BOX, ...FLAPS]) m.fill(p);
  cast(shape, sharp, 4 * FINE, .45, 1); cast(shape, soft, 12 * FINE, .5, 0);
  both.width = shape.width; both.height = shape.height; const f = both.getContext('2d'); f.globalCompositeOperation = 'lighter'; f.drawImage(sharp, 0, 0); f.drawImage(soft, 0, 0);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.drawImage(still, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.imageSmoothingQuality = 'high'; // multiplied, so the stripes show through
  for (const [from, to, k] of [[u, WALL - SKIRT, 1], [WALL - SKIRT, WALL + 1, NEAR]]) {
    g.save(); place(g); g.beginPath(); g.rect(l, from, a, to - from); g.clip(); g.scale(k, 1); g.drawImage(both, l, u, a, d); g.restore();
  }
}
