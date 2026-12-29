// The title picture: a lamp somewhere behind us throws the shadow of Mimi on the wall. She sits on an upturned cardboard box and licks her paw.
// The one picture in the game that is not pixel art: a lifelike shadow, soft at its edges, and the wall shows through it.
import { UI } from './tiles.js';

// Everything is measured from the middle of the box's top. BOUNDS is what has to fit in the space on the page: [left, top, width, height]
const BOUNDS = [-260, -304, 520, 480];
const TAU = Math.PI * 2, WALL = 134, SKIRT = 28, NEAR = .98; // WALL: where the wall ends and the floor begins. NEAR: the skirting board stands out, a little nearer to the lamp, so the shadow is smaller on it
const path = d => new Path2D(d), mix = (a, b, t) => a + (b - a) * t;
const canvas = () => document.createElement('canvas');

// ---- Mimi, half turned to the left, her head bent to the raised paw ----
const BODY = 'M-50 -164C-62 -146 -72 -124 -76 -98C-80 -76 -92 -54 -96 -28C-99 2 -84 17 -56 17L78 17C116 16 137 -8 135 -46C132 -92 98 -126 66 -148C52 -158 44 -168 36 -180Z';
const HEAD = 'M30 -157C47 -169 56 -188 54 -209C53 -221 49 -231 44 -239C48 -257 48 -276 43 -292C27 -287 11 -276 -2 -262C-13 -264 -25 -264 -35 -261C-47 -274 -62 -284 -77 -288C-81 -272 -81 -255 -77 -240C-85 -229 -89 -217 -91 -205C-97 -197 -101 -191 -101 -183C-101 -173 -94 -166 -86 -162C-70 -149 -50 -143 -30 -142C-6 -142 15 -147 30 -157Z';
const WHISKERS = path('M-92 -186C-110 -186 -128 -190 -144 -198M-92 -182C-112 -178 -130 -178 -148 -182M44 -184C62 -182 78 -184 94 -190M44 -178C60 -172 76 -170 92 -172');
// Short hairs along an outline, lying down the way fur does, so that its edge is not as clean as a drawing's
function fur(d, step, long, skip = () => false) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d);
  const p = new Path2D(), n = e.getTotalLength(); let k = 7;
  const chance = () => (k = k * 16807 % 2147483647) / 2147483647; // the same fur every time
  for (let at = 0; at < n - 1; at += step * mix(.5, 1.5, chance())) {
    const a = e.getPointAtLength(at), b = e.getPointAtLength(at + 1), dx = b.x - a.x, dy = b.y - a.y, flow = dy < 0 ? -1 : 1, l = long * mix(.4, 1.2, chance());
    if (skip(a)) continue;
    const x = a.x + (-dy * .5 + dx * flow) * l, y = a.y + (dx * .5 + dy * flow) * l; // outwards and down
    p.moveTo(a.x - dx * 2.4, a.y - dy * 2.4); p.quadraticCurveTo(a.x - dy * l * .35, a.y + dx * l * .35, x, y); p.lineTo(a.x + dx * 2.4, a.y + dy * 2.4); p.closePath();
  }
  return p;
}
const body = [path(BODY), fur(BODY, 4, 9, a => a.y > 0)], head = [path(HEAD), fur(HEAD, 4, 7, a => a.y < -238 || a.x < -80)];

// A limb along a curve: circles so close together that they make one smooth shape. at: [x, y, radius] for t from 0 to 1
function limb(at, n = 80) { const p = new Path2D(); for (let i = 0; i <= n; i++) { const [x, y, r] = at(i / n); p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } return p; }
const curve = (p, t) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map(i => k.reduce((s, q, j) => s + q * p[j][i], 0)); };

const LICK = .8, LICKS = 3, REST = 2; // seconds: three licks, then a rest
export const HELD = LICK / 2; // the moment to show when nothing should move: her mouth on her paw
const lick = t => { const c = t % (LICK * LICKS + REST); return c < LICK * LICKS ? .5 - Math.cos(c / LICK * TAU) / 2 : 0; }; // 0: head up, 1: her mouth on the paw

function mimi(g, t) {
  const on = lick(t), wag = Math.sin(t * 1.3) * 5, up = on * 3;
  const tail = limb(s => [...curve([[96, -4], [194, 22], [240, -34], [196 + wag, -92]], s), s < .6 ? mix(15, 21, s / .6) : mix(21, 7, ((s - .6) / .4) ** 1.8)]);
  const upper = limb(s => [mix(-58, -119, s), mix(-114, -76, s), mix(30, 15, s)]), arm = limb(s => [...curve([[-120, -76], [-122, -98], [-116, -124 - up], [-109, -147 - up]], s), mix(16.5, 11.5, s)]); // a real elbow, not a hose
  const paw = limb(s => [mix(-109, -93, s), mix(-148, -158, s) - up, mix(12.5, 16, s)], 12); // bent over at the wrist, towards her mouth
  for (const p of [tail, ...body, upper, arm, paw]) g.fill(p);
  g.save(); g.translate(0, -160); g.rotate(mix(.09, -.02, on)); g.translate(0, 160);
  for (const p of head) g.fill(p); g.lineWidth = 1.3; g.stroke(WHISKERS); g.restore();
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
export function drawTitle(c, w, h, spot, t) {
  const s = Math.min(spot.width / BOUNDS[2], spot.height / BOUNDS[3]), x = spot.x + spot.width / 2, y = spot.y + spot.height - (BOUNDS[1] + BOUNDS[3]) * s, key = [w, h, s, x, y].join();
  const place = g => g.setTransform(s, 0, 0, s, x, y);
  if (key !== drawn) { drawn = key; still.width = w; still.height = h; const g = still.getContext('2d'); place(g); room(g, -x / s, -y / s, (w - x) / s, (h - y) / s); }
  else if (c.t === t) return;
  c.t = t;
  // The lamp is not a point, so the edges are soft, and more so higher up, further from the floor she is on
  const [l, u, a, d] = [-300, -330, 600, WALL + 360], m = sheet(l, u, a, d); mimi(m, t); for (const p of [BOX, ...FLAPS]) m.fill(p);
  cast(shape, sharp, 4 * FINE, .45, 1); cast(shape, soft, 12 * FINE, .5, 0);
  both.width = shape.width; both.height = shape.height; const f = both.getContext('2d'); f.globalCompositeOperation = 'lighter'; f.drawImage(sharp, 0, 0); f.drawImage(soft, 0, 0);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.drawImage(still, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.imageSmoothingQuality = 'high'; // multiplied, so the stripes show through
  for (const [from, to, k] of [[u, WALL - SKIRT, 1], [WALL - SKIRT, WALL + 1, NEAR]]) {
    g.save(); place(g); g.beginPath(); g.rect(l, from, a, to - from); g.clip(); g.scale(k, 1); g.drawImage(both, l, u, a, d); g.restore();
  }
}
