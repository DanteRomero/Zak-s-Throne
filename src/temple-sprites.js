/* El templo sagrado (v2.70), los personajes: el Tritón, Medusa y el Centauro con sus ataques y avisos, el espíritu, las
   pirañas, las olas, los rayos y las tres armas. Todos miran a la derecha y se dan vuelta con e.faceLeft.
   Lo que hacen está en temple-bosses.js y temple-weapons.js; el escenario, en temple-art.js. */
(function () {
'use strict';
const Z = window.Zak, Px = Z.Pixel, {TAU, clamp, hash, smooth, within01} = Z.TempleArt, B = Z.TEMPLE_BOSSES;
const R = (c, x, y, w, h, col) => Px.rect(c, x, y, w, h, col), POLY = (c, pts, col) => Px.poly(c, pts, col), L = (c, a, b, x, y, col, w = 1) => Px.line(c, a, b, x, y, col, w);
const D = () => Z.Draw, blob = (...a) => Z.Draw.blob(...a), limb = (...a) => Z.Draw.limb(...a), glow = (c, ...a) => { if (!Px.mode) Px.glow(c, ...a); };

/* ---------- Piedra y jade: el mismo dibujo con otros colores ---------- */
const makeTint = ramp => { const memo = new Map(); return color => { if (typeof color !== 'string' || color[0] !== '#') return color; let out = memo.get(color); if (!out) { const [r, g, b] = Px.rgb(color), v = clamp((r * .3 + g * .59 + b * .11) / 255, 0, 1) * (ramp.length - 1), k = Math.min(ramp.length - 2, Math.floor(v)), f = v - k, a = Px.rgb(ramp[k]), z = Px.rgb(ramp[k + 1]); out = '#' + a.map((n, i) => Math.round(n + (z[i] - n) * f).toString(16).padStart(2, '0')).join('') + (color.length === 9 ? color.slice(7) : ''); memo.set(color, out); } return out; }; };
Z.stoneTint = makeTint(['#33323a', '#6d6d76', '#9c9ea6', '#d4d6d8']);
const jadeTint = makeTint(['#063a26', '#12905a', '#58e79c', '#e6fff0']);

/* ---------- Formas compartidas ---------- */
// Curva suave por una lista de puntos.
function curve(pts, per = 6) {
 const out = [], at = i => pts[clamp(i, 0, pts.length - 1)];
 for (let i = 0; i + 1 < pts.length; i++) { const [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let k = 0; k < per; k++) { const t = k / per, u = t * t, v = u * t; out.push([0, 1].map(n => .5 * (2 * b[n] + (d[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * d[n] - e[n]) * u + (3 * b[n] - a[n] - 3 * d[n] + e[n]) * v))); } }
 out.push(pts[pts.length - 1]); return out;
}
// Cola con escamas: gruesa en la cadera y fina en la punta, con la panza clara.
function tail(c, pts, w0, w1, pal, belly = true) {
 const line = curve(pts), n = line.length - 1, width = i => w0 + (w1 - w0) * Math.pow(i / n, 1.25);
 for (let i = n; i >= 0; i--) { const w = width(i), [x, y] = line[i]; blob(c, x, y, w / 2, w / 2, pal.dark); }
 if (Px.mode) return line;
 for (let i = n; i >= 0; i--) { const w = width(i), [x, y] = line[i]; blob(c, x - .4, y - .8, Math.max(.6, w / 2 - 1), Math.max(.6, w / 2 - 1), pal.base); }
 for (let i = 0; i < n; i++) { const w = width(i), [x, y] = line[i], [nx, ny] = line[i + 1], l = Math.hypot(nx - x, ny - y) || 1, px = -(ny - y) / l, py = (nx - x) / l; if (w < 4) continue; const s = i < n * .4 ? -1 : 1; if (belly) R(c, x + px * w * .3 * s - w * .14, y + py * w * .3 * s - 1, Math.max(1, w * .3), 2, i % 2 ? pal.belly : pal.bellyDark); if (i % 2 === 0) { R(c, x - px * w * .25 * s - 1, y - py * w * .25 * s - 1, 2, 1, pal.light); R(c, x - 1, y + 1, 2, 1, pal.dark); } }
 return line;
}
const SKIN = {base: '#d99d74', light: '#f0bf95', dark: '#a86a4c', line: '#7e4a38'};
// Torso musculoso, con la cadera en (x,y).
function torso(c, x, y, lean = 0, skin = SKIN, h = 22, w = 18) {
 const tx = x + lean, top = y - h; POLY(c, [[x - w * .32, y], [x + w * .32, y], [tx + w * .42, top + h * .45], [tx + w * .56, top + 3], [tx + w * .36, top - 1], [tx - w * .36, top - 1], [tx - w * .56, top + 3], [tx - w * .42, top + h * .45]], skin.base); if (Px.mode) return;
 POLY(c, [[x - w * .32, y], [x - w * .1, y], [tx - w * .2, top + h * .5], [tx - w * .34, top + 2], [tx - w * .56, top + 3], [tx - w * .42, top + h * .45]], skin.dark);
 R(c, tx - 5, top + 2, 5, 5, skin.light); R(c, tx + 2, top + 2, 5, 5, skin.light); R(c, tx - 6, top + 7, 6, 1, skin.line); R(c, tx + 2, top + 7, 6, 1, skin.line); R(c, tx + 1, top + 2, 1, 6, skin.dark);
 for (let k = 0; k < 3; k++) { const yy = top + 10 + k * 3, xx = tx + (x - tx) * (yy - top) / h; R(c, xx - 3, yy, 3, 2, skin.light); R(c, xx + 2, yy, 3, 2, skin.light); R(c, xx - 3, yy + 2, 8, 1, skin.dark); }
}
// Brazo de dos partes hasta la mano (x1,y1).
function arm(c, x0, y0, x1, y1, w, skin, bend = 1) {
 const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, k = Math.max(0, 11 - l * .5) * bend, mx = x0 + dx * .48 - dy / l * k, my = y0 + dy * .48 + dx / l * k;
 const to = (a, b, p, q, ww, col) => limb(c, a, b, Math.atan2(q - b, p - a), Math.hypot(p - a, q - b), ww, col); to(x0, y0, mx, my, w, skin.base); to(mx, my, x1, y1, w - 1, skin.base); blob(c, x0, y0, w * .62, w * .6, skin.light); blob(c, mx, my, w * .45, w * .45, skin.base); R(c, x1 - 2, y1 - 2, 4, 4, skin.light); return [mx, my];
}
const bandOn = (c, a, b, t, col, light) => { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; R(c, x - 2, y - 2, 5, 4, col); R(c, x - 2, y - 2, 5, 1, light); };
const aimLocal = e => Math.atan2(e.aimY || 0, (e.aimX === undefined ? 1 : e.aimX || .001) * (e.faceLeft ? -1 : 1));

/* ---------- El Tritón ---------- */
const FISH = {base: '#2fa9ae', light: '#7fe6dc', dark: '#14636f', belly: '#b6f2e2', bellyDark: '#6ecdc0'};
function tridentShape(c, x, y, a, back, front, s = 1) {
 const cos = Math.cos(a), sin = Math.sin(a), at = (f, n) => [x + cos * f - sin * n, y + sin * f + cos * n], seg = (f0, n0, f1, n1, col, w) => L(c, ...at(f0, n0), ...at(f1, n1), col, w);
 seg(-back, 0, front, 0, '#8a5c12', 3); seg(-back, 0, front, 0, '#e9b93c', 2); if (!Px.mode) for (let k = -back + 3; k < front - 4; k += 8) R(c, ...at(k, 0), 1, 1, '#fff0a8');
 for (const n of [-6, 6]) { seg(front - 1, n * s, front + 10 * s, n * s * 1.1, '#e9b93c', 2); POLY(c, [at(front + 8 * s, n * s - 2), at(front + 15 * s, n * s * 1.15), at(front + 8 * s, n * s + 3)], '#ffdf74'); } seg(front, -6 * s, front, 6 * s, '#c98f22', 3); seg(front, 0, front + 12 * s, 0, '#ffdf74', 2); POLY(c, [at(front + 10 * s, -3), at(front + 19 * s, 0), at(front + 10 * s, 3)], '#fff0a8'); R(c, ...at(front, 0).map(v => v - 1), 3, 3, '#5fe0ff');
}
function tritonBody(c, e, time, walk) {
 const a = e.act || {}, id = a.id, A = aimLocal(e), t = time, sway = Math.sin(t * 2.2), run = e.moving ? Math.sin(t * 11) : 0; let lean = e.moving ? 3 : 0, hip = -27, hx = 0, swing = 0;
 let hand = [17, -42], ang = -1.15, back = 20, front = 24, rear = [-13, -32], roar = false;
 if (e.mode === 'near') { hand = [16, -36]; ang = -.35; back = 18; front = 22; lean += 2; }
 if (e.castAnim > 0) { hand = [18, -43]; ang = A * .7; lean = 4; }
 if (id === 'wave') { const k = within01(a.t, 0, B.triton.wave.wind); hand = [10 + k * 3, -52 - k * 8]; ang = -1.9 + k * .5; lean = -4 * k; rear = [-15, -44]; roar = true; }
 if (id === 'flood') { const k = within01(a.t, 0, .4); hand = [14, -48 - k * 14]; ang = -Math.PI / 2; rear = [-14, -42 - k * 18]; roar = true; }
 if (id === 'thrust') { const w = B.triton.thrust.wind, k = a.t < w ? -smooth(within01(a.t, 0, .5)) : 1 - within01(a.t, w + .12, B.triton.thrust.end); ang = A; hand = [6 + Math.cos(A) * (8 + k * 12), -38 + Math.sin(A) * (8 + k * 12)]; back = 20; front = 22 + Math.max(0, k) * 18; lean = k * 6; }
 if (id === 'tail') { const w = B.triton.tail.wind; swing = a.t < w ? -.5 * within01(a.t, 0, w) : 1 - within01(a.t, w + .16, B.triton.tail.end); lean = -swing * 5; hand = [12, -46]; ang = -1.9; }
 // Cola: parado sobre la curva; en el colazo pasa para adelante.
 const rest = [[hx, hip + 2], [hx + 4, -15], [hx - 1, -6 + walk * .4], [hx - 13, -4], [hx - 25 - Math.abs(run) * 2, -7 + run * 2], [hx - 34, -18 + sway * 2 + run * 3], [hx - 31, -28 + sway * 2]], whip = [[hx, hip + 2], [hx - 4, -16], [hx + 1, -7], [hx + 13, -6], [hx + 27, -10], [hx + 40, -17], [hx + 50, -24]], cocked = [[hx, hip + 2], [hx + 5, -15], [hx - 3, -7], [hx - 17, -8], [hx - 29, -16], [hx - 35, -29], [hx - 30, -40]];
 const mix = (p, q, k) => p.map((v, i) => [v[0] + (q[i][0] - v[0]) * k, v[1] + (q[i][1] - v[1]) * k]), path = swing > 0 ? mix(rest, whip, smooth(Math.min(1, swing * 1.4))) : mix(rest, cocked, -swing * 2);
 // Melena por detrás.
 const hy = hip - 32, X = hx + lean; if (true) { const H = ['#1b5f9a', '#3a9fd8', '#86dcf4']; for (let k = 0; k < 6; k++) { const s = Math.sin(t * 3 + k * .9) * 2 + (e.moving ? -4 : 0); L(c, X - 3 - k * .6, hy - 4 + k * 2, X - 12 - k * 1.6 + s, hy + 8 + k * 3.4, H[k % 2], 4); if (k % 2) L(c, X - 4, hy - 3 + k * 2, X - 11 - k + s, hy + 6 + k * 3, H[2]); } }
 arm(c, X - 7, hip - 19, X + rear[0], rear[1], 6, {...SKIN, base: SKIN.dark, light: SKIN.base}, -1); R(c, X + rear[0] - 2, rear[1] + 2, 5, 3, '#d8a431');
 const line = tail(c, path, 18, 5, FISH), [ex, ey] = line[line.length - 1], [qx, qy] = line[line.length - 4], fa = Math.atan2(ey - qy, ex - qx);
 for (const s of [-.65, .65]) { const tip = fa + s; POLY(c, [[ex - Math.cos(fa) * 3, ey - Math.sin(fa) * 3], [ex + Math.cos(tip - .35) * 11, ey + Math.sin(tip - .35) * 11], [ex + Math.cos(tip) * 18, ey + Math.sin(tip) * 18], [ex + Math.cos(tip + .35) * 9, ey + Math.sin(tip + .35) * 9]], '#1f8a9c'); L(c, ex, ey, ex + Math.cos(tip) * 15, ey + Math.sin(tip) * 15, '#9df0ea', 1); }
 POLY(c, [[hx - 7, hip + 4], [hx - 18, hip + 2 + sway], [hx - 15, hip + 13 + sway], [hx - 6, hip + 13]], '#1f8a9c'); L(c, hx - 7, hip + 6, hx - 15, hip + 5 + sway, '#9df0ea');
 torso(c, hx, hip, lean, SKIN, 23, 20); R(c, hx - 8, hip - 1, 17, 4, '#c98f22'); R(c, hx - 8, hip - 1, 17, 1, '#ffdf74'); POLY(c, [[hx - 2, hip + 2], [hx + 5, hip + 2], [hx + 2, hip + 10]], '#e9b93c'); R(c, hx, hip, 3, 3, '#5fe0ff');
 // Cabeza con barba y corona.
 const bx = X + 2, by = hy; R(c, bx - 3, by + 5, 6, 5, SKIN.dark); blob(c, bx, by, 7, 8, SKIN.base); R(c, bx - 7, by - 8, 11, 5, '#2b82bd'); R(c, bx - 8, by - 6, 5, 12, '#2b82bd'); R(c, bx - 6, by - 8, 8, 1, '#86dcf4'); POLY(c, [[bx - 3, by + 3], [bx + 8, by + 2], [bx + 7, by + 9], [bx + 3, by + 15 + sway], [bx - 2, by + 9]], '#3a9fd8'); if (!Px.mode) { L(c, bx + 1, by + 6, bx + 2, by + 12, '#86dcf4'); L(c, bx + 5, by + 5, bx + 4, by + 10, '#86dcf4'); R(c, bx + 1, by + 4, 5, roar ? 3 : 1, '#5c2430'); R(c, bx + 2, by - 2, 4, 1, '#1b5f9a'); D().eye(c, bx + 3, by - 1, 3, 2, '#e9fbff'); R(c, bx + 5, by - 1, 1, 2, '#0f4a70'); R(c, bx + 7, by + 1, 1, 2, SKIN.light); R(c, bx - 4, by - 1, 2, 4, '#7fe6dc'); }
 R(c, bx - 7, by - 10, 14, 3, '#e9b93c'); for (const [k, h] of [[-7, 5], [-3, 7], [1, 9], [5, 6]]) POLY(c, [[bx + k - 1, by - 9], [bx + k + 1, by - 9 - h], [bx + k + 3, by - 9]], '#ffdf74'); R(c, bx - 1, by - 9, 2, 2, '#5fe0ff');
 tridentShape(c, X + hand[0], hand[1], ang, back, front); const el = arm(c, X + 8, hip - 19, X + hand[0], hand[1], 7, SKIN, 1); bandOn(c, el, [X + hand[0], hand[1]], .6, '#c98f22', '#ffdf74'); bandOn(c, [X + 8, hip - 19], el, .6, '#1f8a9c', '#7fe6dc');
}
/* ---------- Medusa ---------- */
const SNAKE = {base: '#6f3fae', light: '#a97ae0', dark: '#3c1f6c', belly: '#efe2f6', bellyDark: '#cdb5de'}, FAIR = {base: '#efb894', light: '#ffd9bc', dark: '#c4835f', line: '#8f5440'};
function hairSnakes(c, x, y, time, big = 1, glowing = false) {
 // Cada víbora sale del cuero cabelludo, se arquea y deja caer la cabeza.
 for (let k = 0; k < 13; k++) {
  const f = k / 12, base = Math.PI * (.92 + f * 1.12), dx = Math.cos(base), dy = Math.sin(base), len = (15 + (k * 5 % 4) * 2.6) * big * (dx > .5 ? .72 : 1), w = Math.sin(time * 2.6 + k * 1.9), x0 = x + dx * 5, y0 = y - 2 + dy * 6, nx = -dy, ny = dx, bow = (k % 2 ? 1 : -1) * 3.2 + w * 2.2;
  const pts = curve([[x0, y0], [x0 + dx * len * .38 + nx * bow, y0 + dy * len * .42 + ny * bow], [x0 + dx * len * .78 - nx * bow * .7, y0 + dy * len * .72 - ny * bow * .7 + Math.abs(dx) * 3], [x0 + dx * len * 1.02 + nx * w, y0 + dy * len * .8 + ny * w + 2 + Math.abs(dx) * 6]], 4), main = ['#5a2f94', '#7a48b8', '#4a2580'][k % 3];
  pts.forEach(([a, b], i) => R(c, a - 1.5, b - 1.5, i < 9 ? 3 : 2, i < 9 ? 3 : 2, main)); if (!Px.mode) pts.forEach(([a, b], i) => { if (i % 2) R(c, a - 1, b - 1, 1, 1, '#b48ae6'); });
  const [x2, y2] = pts[pts.length - 1], s = dx < 0 ? -1 : 1; R(c, x2 - 2, y2 - 1, 4, 3, '#8a56cc'); R(c, x2 - 2, y2 - 1, 4, 1, '#c4a0f0'); R(c, x2 + (s < 0 ? -1 : 0), y2, 1, 1, glowing ? '#ff5ad0' : '#ffe07a'); if (Math.sin(time * 5 + k * 2) > .6) R(c, x2 + (s < 0 ? -4 : 2), y2 + 1, 2, 1, '#ff5a7a');
 }
}
function medusaHead(c, x, y, time, {gaze = false, dead = false} = {}) {
 hairSnakes(c, x - 1, y, time, 1, gaze); R(c, x - 7, y - 6, 5, 15, '#4a2580'); blob(c, x + 1, y, 6, 7, FAIR.base); R(c, x - 5, y - 8, 11, 4, '#5a2f94'); R(c, x - 6, y - 6, 3, 9, '#5a2f94'); if (Px.mode) return;
 R(c, x - 3, y - 8, 6, 1, '#9a6ad4'); R(c, x + 1, y - 3, 5, 1, '#4a2580'); R(c, x + 3, y + 1, 1, 1, FAIR.dark); R(c, x + 2, y + 4, 3, 1, '#c2385a'); R(c, x - 2, y + 1, 2, 2, '#f09a8a');
 if (dead) R(c, x + 2, y - 1, 4, 1, '#5c3030'); else { D().eye(c, x + 2, y - 2, 4, 2, gaze ? '#ffd0f6' : '#f4ecff'); R(c, x + 4, y - 2, 1, 2, gaze ? '#ff3ad0' : '#7a2fc0'); if (gaze) glow(c, x + 4, y - 1, 12, '#ff6ae0', .9); }
}
function medusaBody(c, e, time, walk, headless = false) {
 const a = e.act || {}, id = a.id, t = time, sway = Math.sin(t * 1.9), run = e.moving ? t * 8 : t * 1.4, A = aimLocal(e); let lean = e.moving ? 4 : sway * .6, hip = -25, swing = 0, front = [13, -29], back = [-10, -27], gaze = id === 'gaze' && a.t > .3;
 if (id === 'scratch') { const C = B.medusa.scratch, n = Math.max(0, a.hits || 0), k = a.t < C.wind ? -within01(a.t, 0, C.wind) : Math.sin(clamp((a.t - C.wind) % C.gap / C.gap, 0, 1) * Math.PI); lean += k * 5; const r = 13 + Math.max(0, k) * 10, up = k < 0 ? 16 : 0; if (n % 2 || k < 0) front = [Math.cos(A) * r, -36 + Math.sin(A) * r - up]; else back = [Math.cos(A) * r, -36 + Math.sin(A) * r - up]; }
 if (id === 'tail') { const C = B.medusa.tail; swing = a.t < C.wind ? -.5 * within01(a.t, 0, C.wind) : 1 - within01(a.t, C.wind + .18, C.end); lean -= swing * 5; front = [10, -46]; }
 if (id === 'hug') { const k = within01(a.t, 0, B.medusa.hug.wind * .7); front = [8 + k * 8, -34 - k * 16]; back = [-8 - k * 6, -34 - k * 18]; if (a.t > B.medusa.hug.wind) { lean = 8; front = [18, -38]; back = [16, -32]; } }
 if (id === 'squeeze') { front = [9, -30]; back = [5, -26]; lean = 2 + Math.sin(t * 16); }
 if (id === 'gaze') { front = [9, -50 - (gaze ? 3 : 0)]; back = [-12, -34]; lean = gaze ? 4 : -2; }
 if (id === 'backoff') { lean = -5; front = [12, -44]; }
 const w = k => Math.sin(run + k) * (e.moving ? 3 : 1.4), rest = [[0, hip + 2], [6, -15], [4, -7], [-8, -5 + w(0) * .3], [-21, -7 + w(1) * .6], [-31, -13 + w(2)], [-27, -22 + w(3)], [-18, -24 + w(4)]], whip = [[0, hip + 2], [-5, -16], [-4, -8], [8, -6], [23, -8], [38, -13], [52, -18], [62, -24]], cocked = [[0, hip + 2], [6, -15], [2, -7], [-12, -6], [-26, -10], [-36, -20], [-38, -33], [-30, -42]];
 const mix = (p, q, k) => p.map((v, i) => [v[0] + (q[i][0] - v[0]) * k, v[1] + (q[i][1] - v[1]) * k]), path = swing > 0 ? mix(rest, whip, smooth(Math.min(1, swing * 1.4))) : mix(rest, cocked, -swing * 2), X = lean, top = hip - 21;
 // Anillo de cola detrás del cuerpo y después la cola grande.
 if (swing <= 0) tail(c, [[-12, -9], [-2, -13], [10, -11], [14, -5], [6, -3]], 12, 10, SNAKE, false);
 arm(c, X - 5, top + 3, X + back[0], back[1], 4, {...FAIR, base: FAIR.dark, light: FAIR.base}, -1); tail(c, path, 16, 3, SNAKE);
 // Torso: cintura fina y cadera ancha.
 POLY(c, [[-10, hip + 4], [10, hip + 4], [9, hip - 1], [X * .6 + 4, hip - 8], [X + 8, top + 6], [X + 7, top], [X - 6, top], [X - 8, top + 6], [X * .6 - 4, hip - 8], [-9, hip - 1]], FAIR.base);
 if (!Px.mode) { POLY(c, [[-7, hip + 2], [-4, hip + 2], [X * .6 - 2, hip - 8], [X - 4, top + 5], [X - 6, top], [X - 7, top + 6], [X * .6 - 4, hip - 8]], FAIR.dark); R(c, X * .6 + 1, hip - 6, 1, 2, FAIR.dark); R(c, X * .4 + 2, hip - 11, 3, 2, FAIR.light); }
 POLY(c, [[-10, hip + 1], [10, hip + 1], [12, hip + 6], [9, hip + 11], [-9, hip + 11], [-12, hip + 6]], SNAKE.base); for (let k = 0; k < 5; k++) R(c, -8 + k * 4, hip - 1 + (k % 2), 3, 3, SNAKE.light); R(c, -3, hip + 4, 8, 3, SNAKE.belly);
 blob(c, X - 3, top + 7, 5, 4, '#4a2a8c'); blob(c, X + 5, top + 7, 5, 5, '#5f38a8'); if (!Px.mode) { R(c, X - 4, top + 3, 4, 2, FAIR.light); R(c, X + 2, top + 3, 5, 2, FAIR.light); R(c, X + 3, top + 6, 4, 1, '#a97ae0'); R(c, X - 4, top + 6, 3, 1, '#8a5ad0'); R(c, X + 1, top + 7, 1, 2, '#ffdf74'); L(c, X - 5, top, X - 3, top + 4, '#5f38a8'); L(c, X + 5, top, X + 5, top + 4, '#5f38a8'); }
 if (headless) { R(c, X - 1, top - 3, 5, 4, FAIR.dark); R(c, X - 1, top - 4, 5, 1, '#a52a44'); } else { R(c, X - 1, top - 5, 5, 6, FAIR.dark); medusaHead(c, X + 1, top - 11, t, {gaze}); }
 const el = arm(c, X + 6, top + 3, X + front[0], front[1], 4, FAIR, 1); bandOn(c, el, [X + front[0], front[1]], .65, '#d8a431', '#ffdf74'); for (let k = 0; k < 3; k++) R(c, X + front[0] + 1 + k, front[1] - 3 + k * 2, 2, 1, '#c4a0f0');
}
/* ---------- El Centauro ---------- */
const HORSE = {base: '#e9e6f2', light: '#ffffff', dark: '#b3adc8', line: '#7f7897'}, TAN = {base: '#cf9068', light: '#eab58c', dark: '#9c6046', line: '#744232'};
function horseLeg(c, x, y, a, b, far, len = 1) {
 const col = far ? HORSE.dark : HORSE.base, [kx, ky] = limb(c, x, y, a, 12 * len, far ? 6 : 7, col), [hx, hy] = limb(c, kx, ky, b, 12 * len, far ? 4 : 5, col); if (!Px.mode && !far) R(c, kx - 2, ky - 1, 4, 2, HORSE.light); R(c, hx - 3, hy - 1, 6, 3, '#2f7f5a'); R(c, hx - 3, hy - 1, 6, 1, '#7fe0ae');
}
function jadeBow(c, x, y, a, pull, arrow = true) {
 const cos = Math.cos(a), sin = Math.sin(a), at = (f, n) => [x + cos * f - sin * n, y + sin * f + cos * n], pts = curve([at(-5, -21), at(1, -15), at(4, -7), at(2, 0), at(4, 7), at(1, 15), at(-5, 21)], 4);
 for (const [px, py] of pts) R(c, px - 1.5, py - 1.5, 4, 4, '#127a50'); for (const [i, [px, py]] of pts.entries()) R(c, px - 1, py - 1, 2, 2, i % 3 ? '#39cf8c' : '#b8ffd8'); const nock = at(-4 - pull, 0); L(c, ...at(-5, -21), ...nock, '#d8ffe8'); L(c, ...nock, ...at(-5, 21), '#d8ffe8');
 if (arrow) { L(c, ...nock, ...at(13, 0), '#e2fff0', 2); POLY(c, [at(12, -4), at(21, 0), at(12, 4)], '#4af0a0'); glow(c, ...at(17, 0), 11, '#4af0a0', .6); } return nock;
}
function centaurBody(c, e, time, walk) {
 const a = e.act || {}, id = a.id, t = time, A = aimLocal(e), gallop = e.moving ? t * (e.frenzy > 0 ? 17 : 12) : 0, g = k => e.moving ? Math.sin(gallop + k) : Math.sin(t * 1.6 + k) * .05, C = B.centaur; let rear = 0, lean = e.moving ? 3 : 0, bowHand = [20, -50], bowA = -.25, pull = 0, arrow = false, stretch = 0, kick = 0;
 const charging = id === 'charge' && a.t >= C.charge.wind;
 if (id === 'shot') { const k = within01(a.t, 0, C.arrow.wind); bowA = clamp(A, -1.1, 1.1); if (Math.abs(A) > Math.PI / 2) bowA = 0; bowHand = [8 + Math.cos(bowA) * 15, -50 + Math.sin(bowA) * 14]; pull = a.done ? 0 : k * 9; arrow = !a.done; }
 if (id === 'charge' && !charging) { const k = within01(a.t, 0, .5); lean = -4 * k + Math.sin(t * 30) * .6; rear = -.1 * k; } if (charging) { lean = 11; stretch = 1; }
 if (id === 'kick') { const w = C.kick.wind; rear = a.t < w ? .3 * within01(a.t, 0, w * .8) : .42 * (1 - within01(a.t, w + .1, C.kick.end)); kick = a.t >= w ? 1 - within01(a.t, w + .1, C.kick.end) : -within01(a.t, 0, w); lean = -rear * 12; }
 if (id === 'frenzy') { rear = .42 * smooth(within01(a.t, 0, .3)); lean = -3; bowHand = [14, -66]; bowA = -1.2; } if (id === 'recover') { lean = 7; }
 const cos = Math.cos(-rear), sin = Math.sin(-rear), at = (x, y) => { const dx = x + 18, dy = y + 24; return [-18 + dx * cos - dy * sin, -24 + dx * sin + dy * cos]; }, breath = e.moving ? Math.round(g(0)) : 0, H = (x, y) => { const p = at(x, y); return [p[0], p[1] + breath]; };
 // Cola de caballo.
 const tw = Math.sin(t * 2.4) * 2, root = H(-31, -31); for (let k = 0; k < 5; k++) { const s = k - 2, pts = curve([root, [root[0] - 9 - (stretch * 8), root[1] - 5 + s], [root[0] - 15 - stretch * 10 - Math.abs(s), root[1] + 6 + s + (e.moving ? -5 : 0)], [root[0] - 12 - (e.moving ? 9 : 0) + tw + s, root[1] + 21 - (e.moving ? 12 : 0)]], 5); for (const [x, y] of pts) R(c, x - 1, y - 1, 3, 3, k % 2 ? '#cfcadf' : '#f6f4fb'); }
 const D1 = Math.PI / 2, legs = (x, y, k, far, front) => { const [px, py] = H(x, y); let u = D1 + g(k) * .6, v = D1 + g(k + .9) * .5 + (e.moving ? .25 : 0); if (charging) { u = front ? .55 : 2.55; v = front ? .35 : 2.75; } if (front && (id === 'kick' || id === 'frenzy')) { const f = id === 'kick' ? kick : .4 + Math.sin(t * 20 + k) * .3; u = f > 0 ? -.15 + (far ? .35 : 0) : .5; v = f > 0 ? -.05 + (far ? .35 : 0) : 1.9; } if (!front && rear > 0) { u = D1 + .2; v = D1 - .1; } horseLeg(c, px, py, u, v, far); };
 legs(-25, -25, 2.1, true, false); legs(3, -25, 3.6, true, true);
 // Cuerpo de caballo.
 const body = [[-33, -33], [-27, -38], [-12, -36], [2, -37], [11, -39], [15, -32], [13, -22], [4, -17], [-12, -17], [-24, -17], [-33, -24]].map(p => H(...p)); POLY(c, body, HORSE.base); if (!Px.mode) { POLY(c, [[-32, -25], [-24, -18], [-12, -18], [4, -18], [12, -22], [4, -22], [-12, -22], [-24, -22]].map(p => H(...p)), HORSE.dark); POLY(c, [[-30, -34], [-26, -37], [-12, -35], [2, -36], [8, -37], [2, -34], [-12, -33], [-26, -34]].map(p => H(...p)), HORSE.light); L(c, ...H(-20, -24), ...H(-18, -32), HORSE.dark); L(c, ...H(4, -24), ...H(1, -30), HORSE.dark); }
 legs(-28, -25, 0, false, false); legs(8, -25, 5.2, false, true);
 const [hx, hy] = H(7, -37), X = hx + lean, top = hy - 21;
 // Carcaj y pelo por detrás.
 limb(c, X - 13, top + 17, -1.95, 19, 6, '#4a3526'); for (let k = 0; k < 3; k++) { const ax = X - 21 + k * 3, ay = top - 5 - k; L(c, ax + 1, ay + 4, ax, ay, '#d8ffe8'); POLY(c, [[ax - 2, ay + 1], [ax, ay - 6], [ax + 3, ay + 1]], '#39cf8c'); }
 const flow = e.moving || charging ? 1 : 0, wind = k => Math.sin(t * 3.4 + k * 1.3) * (1.6 + flow * 2), hair = (k, n, col, long) => { const u = k / n, pts = curve([[X + 1 - u * 5, top - 17 + u * 8], [X - 8 - u * 2 - flow * 4, top - 13 + u * 11 + wind(k) * .4], [X - 12 - u * 1.5 - flow * 13 + wind(k), top + 1 + u * 9 - flow * (9 + u * 3)], [X - 10 - (k % 3) * 2.5 - flow * 22 + wind(k + 1) * 1.6, top + 10 + long + u * 7 - flow * (19 + u * 5)]], 5); pts.forEach(([x, y], i) => R(c, x - 1.5, y - 1.5, i > 13 ? 2 : 4, i > 13 ? 2 : 4, col)); };
 for (let k = 0; k < 6; k++) hair(k, 5, k % 2 ? '#b9b3cc' : '#d9d5e6', 4 + (k * 7 % 5)); for (let k = 0; k < 5; k++) hair(k + .4, 5, k % 2 ? '#f0eef7' : '#ffffff', (k * 3 % 4));
 torso(c, hx, hy + 1, lean, TAN, 23, 21); R(c, hx - 8, hy - 1, 17, 3, '#1f7a52'); R(c, hx - 8, hy - 1, 17, 1, '#7fe0ae'); for (let k = 0; k < 4; k++) POLY(c, [[hx - 7 + k * 4, hy + 1], [hx - 3 + k * 4, hy + 1], [hx - 5 + k * 4, hy + 6 + (k % 2) * 2]], '#2f9f6c'); L(c, X - 7, top + 1, X + 7, top + 13, '#4a3526', 2);
 const bh = [X + bowHand[0] - 4, bowHand[1] + (hy + 37)]; if (id === 'kick' || charging) { bh[0] = X + 13; bh[1] = top + 13; bowA = .3; }
 const nock = jadeBow(c, bh[0], bh[1], bowA, pull, arrow); if (id === 'shot') arm(c, X - 7, top + 3, nock[0], nock[1], 6, {...TAN, base: TAN.dark, light: TAN.base}, 1); else arm(c, X - 8, top + 3, X - 12, top + 18, 6, {...TAN, base: TAN.dark, light: TAN.base}, -1);
 // Cabeza.
 const bx = X + 2, by = top - 8; R(c, bx - 3, by + 5, 6, 5, TAN.dark); blob(c, bx, by, 7, 8, TAN.base); POLY(c, [[bx - 8, by + 4], [bx - 9, by - 4], [bx - 5, by - 10], [bx + 3, by - 10], [bx + 7, by - 6], [bx + 3, by - 5], [bx - 1, by - 4], [bx - 3, by + 1], [bx - 5, by + 7]], '#f0eef7'); L(c, bx - 4, by - 9, bx + 3, by - 9, '#ffffff'); POLY(c, [[bx - 5, by + 2], [bx - 2, by - 1], [bx - 3, by + 9], [bx - 6, by + 13]], '#ffffff'); if (!Px.mode) { R(c, bx + 1, by - 3, 5, 1, '#e4e0ee'); L(c, bx - 6, by - 6, bx - 7, by + 3, '#cdc8dc'); L(c, bx - 2, by - 8, bx - 4, by - 3, '#cdc8dc'); D().eye(c, bx + 3, by - 1, 3, 2, e.frenzy > 0 ? '#7dffbe' : '#eafff4'); R(c, bx + 5, by - 1, 1, 2, '#12804f'); R(c, bx + 2, by + 4, 4, 1, '#70392c'); R(c, bx + 7, by + 1, 1, 2, TAN.light); R(c, bx - 5, by - 5, 12, 2, '#1f7a52'); R(c, bx + 3, by - 5, 2, 2, '#b8ffd8'); if (e.frenzy > 0 || id === 'frenzy') glow(c, bx + 4, by, 9, '#4af0a0', .9); }
 const el = arm(c, X + 8, top + 3, bh[0], bh[1], 7, TAN, 1); bandOn(c, el, bh, .55, '#1f7a52', '#7fe0ae');
}
const BODIES = {triton: tritonBody, medusa: medusaBody, centaur: centaurBody};
Z.templeBossBody = function (c, e, time, walk, headless) { const f = BODIES[e.type]; if (!f) return false; f(c, e, time, walk || 0, headless); return true; };

/* ---------- Avisos en el piso ---------- */
function fan(c, x, y, angle, half, range, k, color) {
 const pts = r => { const out = [[x, y]]; for (let i = 0; i <= 14; i++) { const a = angle - half + i / 14 * half * 2; out.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return out; }, alpha = c.globalAlpha;
 c.globalAlpha = alpha * .16; POLY(c, pts(range), color); c.globalAlpha = alpha * .3; POLY(c, pts(range * clamp(k, 0, 1)), color); c.globalAlpha = alpha * .85; const line = pts(range); for (let i = 0; i < line.length; i++) { const [a, b] = line[i], [p, q] = line[(i + 1) % line.length]; L(c, a, b, p, q, color, 2); } c.globalAlpha = alpha;
}
function lane(c, x, y, dx, dy, width, len, k, color) {
 const n = width / 2, box = l => [[x - dy * n, y + dx * n], [x + dx * l - dy * n, y + dy * l + dx * n], [x + dx * l + dy * n, y + dy * l - dx * n], [x + dy * n, y - dx * n]], alpha = c.globalAlpha;
 c.globalAlpha = alpha * .16; POLY(c, box(len), color); c.globalAlpha = alpha * .3; POLY(c, box(len * clamp(k, 0, 1)), color); c.globalAlpha = alpha * .85; const line = box(len); for (let i = 0; i < 4; i++) L(c, ...line[i], ...line[(i + 1) % 4], color, 2); c.globalAlpha = alpha;
}
function telegraph(c, e, time) {
 const a = e.act; if (!a || e.dead) return; const C = B[e.type], x = e.x, y = e.y - 4, angle = Math.atan2(e.aimY || 0, e.aimX || 0), red = '#ff6a52'; c.save(); c.globalAlpha = .75 + Math.sin(time * 18) * .2;
 const swing = s => { if (a.t < s.wind) fan(c, x, y, angle, Math.acos(s.cos), s.range, a.t / s.wind, red); };
 if (e.type === 'triton') { if (a.id === 'tail') swing(C.tail); if (a.id === 'thrust' && a.t < C.thrust.wind) lane(c, x, y, e.aimX, e.aimY, C.thrust.width, C.thrust.range, a.t / C.thrust.wind, red); if (a.id === 'wave') lane(c, x, y, e.aimX, e.aimY, C.wave.half * 2, C.wave.range, a.t / C.wave.wind, '#5fc8ff'); if (a.id === 'flood') for (let k = 0; k < 3; k++) { const r = ((a.t * 1.6 + k / 3) % 1) * 150; c.globalAlpha = .6 * (1 - r / 150); Z.TempleArt.ringOf(c, x, y, r, 3, '#8fe0ff', .7); } }
 if (e.type === 'medusa') { if (a.id === 'scratch' && a.t < C.scratch.wind) swing(C.scratch); if (a.id === 'tail') swing(C.tail); if (a.id === 'hug' && a.t < C.hug.wind) lane(c, x, y, e.aimX, e.aimY, 34, C.hug.speed * C.hug.dash + C.hug.catch, a.t / C.hug.wind, '#ff6ac8'); if (a.id === 'gaze' && a.t < C.gaze.wind) fan(c, x, y, angle, C.gaze.half, C.gaze.range, a.t / C.gaze.wind, '#d06aff'); }
 if (e.type === 'centaur') { if (a.id === 'kick') swing(C.kick); if (a.id === 'charge' && a.t < C.charge.wind) lane(c, x, y, e.aimX, e.aimY, C.charge.hit * 1.7, C.charge.speed * C.charge.dash, a.t / C.charge.wind, red); if (a.id === 'shot' && !a.done) { c.globalAlpha = .35; for (let k = 2; k < 11; k++) R(c, x + e.aimX * k * 14 - 1, e.y - 30 + e.aimY * k * 14, 3, 2, '#7dffbe'); } }
 c.restore();
}
// Rayo en abanico de los ojos de Medusa: sirve para el jefe y para el arma.
function beamFan(c, x, y, angle, half, range, time, k = 1, colors = ['#8a2fe0', '#d06aff', '#ffd6ff']) {
 const alpha = c.globalAlpha; for (const [w, r, col, al] of [[1, 1, colors[0], .4], [.72, .97, colors[1], .4], [.4, .94, colors[2], .45]]) { const pts = [[x, y]]; for (let i = 0; i <= 16; i++) { const a = angle - half * w + i / 16 * half * w * 2, j = range * r * (.96 + hash(i, Math.floor(time * 24), 3) * .06); pts.push([x + Math.cos(a) * j, y + Math.sin(a) * j]); } c.globalAlpha = alpha * al * k; POLY(c, pts, col); }
 c.globalAlpha = alpha * k; for (let i = 0; i < 7; i++) { const a = angle + (hash(i, 7) - .5) * half * 1.8, s = (time * 2.6 + hash(i, 9)) % 1; L(c, x + Math.cos(a) * range * s * .8, y + Math.sin(a) * range * s * .8, x + Math.cos(a) * range * Math.min(.97, s * .8 + .16), y + Math.sin(a) * range * Math.min(.97, s * .8 + .16), i % 2 ? '#ffffff' : colors[2], 1); } c.globalAlpha = alpha; glow(c, x, y, 13, colors[1], .9 * k);
}
const OUTLINE = {triton: '#0c2430', medusa: '#1b0c2e', centaur: '#1d1a2a'}, WIDTH = {triton: 46, medusa: 52, centaur: 54};
const overlay = {scratch: [], tail: 1};
Z.drawTempleBoss = function (c, e, time) {
 if (!BODIES[e.type]) return false; if (e.lurking) return true;
 const x = Math.round(e.x), y = Math.round(e.y), wave = Math.sin(time * 10 + x), walk = e.moving ? Math.round(wave * 1.5) : 0, bob = e.moving ? (Math.abs(wave) > .7 ? -1 : 0) : Math.sin(time * 2 + x) > .6 && !(e.petrified > 0) ? 1 : 0, when = e.petrified > 0 ? 1 : time, a = e.act || {};
 const tint = Px.tint; Px.tint = null; telegraph(c, e, time); Px.tint = tint;
 const body = () => { if (e.faceLeft) c.scale(-1, 1); BODIES[e.type](c, e, when, walk); };
 const dash = (e.type === 'centaur' && a.id === 'charge' && a.t >= B.centaur.charge.wind) || (e.type === 'medusa' && a.id === 'hug' && a.t >= B.medusa.hug.wind); if (dash) for (let k = 3; k > 0; k--) D().ghost(c, x - e.aimX * k * 15, y - e.aimY * k * 15, e.type === 'medusa' ? '#a24ce0' : '#58e79c', .4 - k * .1, body);
 c.save(); c.translate(x, y); D().shadow(c, 0, 0, WIDTH[e.type], 8);
 if (e.frenzy > 0 || a.id === 'frenzy') { glow(c, 0, -32, 56, '#39e08c', .45); for (let k = 0; k < 9; k++) { const t = (time * 1.9 + k / 9) % 1, dx = -34 + hash(k, 3) * 68, h = 9 + hash(k, 4) * 10; c.globalAlpha = (1 - t) * .8; POLY(c, [[dx - 4, -2 - t * 30], [dx, -2 - t * 30 - h], [dx + 4, -2 - t * 30]], k % 2 ? '#39e08c' : '#b8ffd8'); } c.globalAlpha = 1; }
 const rise = e.type === 'medusa' && e.emerge < 1 ? smooth(clamp(e.emerge, 0, 1)) : 1; if (rise < 1) { c.beginPath(); // Sale del mosaico: de abajo hacia arriba.
  for (let k = 0; k < 10; k++) { const q = hash(k, 5) * TAU; R(c, Math.cos(q) * 24 - 2, Math.sin(q) * 10 - hash(k, 6) * 14 * (1 - rise), 4, 3, k % 2 ? '#8577a0' : '#54476a'); } Px.glow(c, 0, -10, 50, '#b060ff', .7 * (1 - rise)); Px.scale = Math.max(.05, rise); c.globalAlpha = .4 + rise * .6; }
 c.translate(e.hitFlash > .08 ? (Math.floor(time * 40) % 2 ? 1 : -1) : 0, bob); D().sprite(c, OUTLINE[e.type], e.hitFlash > .05, body); Px.scale = 1; c.globalAlpha = 1; c.restore(); if (rise < 1) return true;
 Px.tint = null; c.save(); const aim = Math.atan2(e.aimY || 0, e.aimX || 1), cy = y - 24;
 // Estela de los golpes.
 const sweep = (s, color, core) => { const k = within01(a.t, s.wind, s.wind + .2); if (a.t >= s.wind && k < 1) { c.globalAlpha = 1 - k * .7; const h = Math.acos(s.cos), from = aim - h, to = aim - h + h * 2 * Math.min(1, k * 1.6); D().crescent(c, x, y - 10, s.range, from, to, 24, color, core); D().crescent(c, x, y - 10, s.range * .74, from, to, 14, color); } };
 if (e.type === 'triton') {
  if (a.id === 'tail') sweep(B.triton.tail, '#3f9fe0', '#dff8ff');
  if (a.id === 'thrust' && a.t >= B.triton.thrust.wind) { const k = within01(a.t, B.triton.thrust.wind, B.triton.thrust.wind + .26), r = B.triton.thrust.range; if (k < 1) { c.globalAlpha = 1 - k; for (const n of [-8, 0, 8]) L(c, x + e.aimX * 26 - e.aimY * n, cy + e.aimY * 26 + e.aimX * n, x + e.aimX * (r - Math.abs(n)) - e.aimY * n, cy + e.aimY * (r - Math.abs(n)) + e.aimX * n, n ? '#ffdf74' : '#ffffff', n ? 2 : 4); } }
  if (a.id === 'wave' || a.id === 'flood') { for (let k = 0; k < 12; k++) { const t = (time * 1.8 + k / 12) % 1, q = k * 2.4; c.globalAlpha = 1 - t; R(c, x + Math.cos(q) * (34 - t * 12) - 1, y - 4 - t * 60, 3, 4, k % 2 ? '#8fe0ff' : '#e6faff'); } }
  if (e.shield > 0) { const k = Math.min(1, e.shield * 4, (B.triton.shield.time - e.shield) * 6), r = 46 * (.8 + k * .2) + Math.sin(time * 5), by = y - 38; c.globalAlpha = .32 * k; Px.oval(c, x, by, r, r, '#3f9fe0'); c.globalAlpha = .8 * k; Z.TempleArt.ringOf(c, x, by, r, 2, '#cdf3ff', 1); c.globalAlpha = .9 * k; D().crescent(c, x, by, r - 5, -2.5, -1.5, 5, '#ffffff'); for (let i = 0; i < 6; i++) { const t = (time * .7 + i / 6) % 1; R(c, x - 24 + hash(i, 2) * 48, by + 34 - t * 60, 3, 3, '#e6faff'); } }
 }
 if (e.type === 'medusa') {
  if (a.id === 'tail') sweep(B.medusa.tail, '#8a3fe0', '#f0c8ff');
  if (a.id === 'scratch' && a.hits > 0) { const C = B.medusa.scratch, k = within01(a.t, C.wind + (a.hits - 1) * C.gap, C.wind + (a.hits - 1) * C.gap + .22); if (k < 1) { c.globalAlpha = 1 - k * .8; const s = a.hits % 2 ? 1 : -1; for (let n = 0; n < 3; n++) { const r = C.range - n * 11; D().crescent(c, x, y - 18, r, aim - s * .9, aim - s * .9 + s * 1.8 * Math.min(1, k * 2), 6, '#d06aff', '#ffffff'); } } }
  if (a.id === 'gaze') { const ex = x + (e.faceLeft ? -8 : 8), ey = y - 58; if (a.t < B.medusa.gaze.wind) { const k = a.t / B.medusa.gaze.wind; for (let i = 0; i < 8; i++) { const q = i * TAU / 8 + time * 3, r = 26 * (1 - k) + 5; c.globalAlpha = k; R(c, ex + Math.cos(q) * r, ey + Math.sin(q) * r, 2, 2, '#ffb0f6'); } } else { const k = 1 - within01(a.t, B.medusa.gaze.wind + .25, B.medusa.gaze.wind + B.medusa.gaze.fire); beamFan(c, x, y - 12, aim, B.medusa.gaze.half, B.medusa.gaze.range, time, k); } }
 }
 if (e.type === 'centaur' && a.id === 'kick') sweep(B.centaur.kick, '#d8ffe8', '#ffffff');
 c.restore(); const headY = {triton: 86, medusa: 80, centaur: 84}[e.type];
 if (e.stun > 0 && !(e.petrified > 0)) D().pixelText(c, '♪', x + Math.sin(time * 4) * 7, y - headY + 6, '#e2c578', 11); else if (e.alert && !e.act) D().pixelText(c, '☠', x, y - headY, '#edb977', 10);
 return true;
};

/* ---------- Pirañas, olas y espíritu ---------- */
function piranha(c, x, y, time, flip, seed = 0) { const bite = Math.sin(time * 16 + seed) > 0, s = flip ? -1 : 1, q = (dx, w) => x + (s > 0 ? dx : -dx - w); R(c, q(-5, 9), y - 3, 9, 6, '#7a1f3c'); R(c, q(-4, 8), y - 2, 8, 4, '#c23a58'); R(c, q(-4, 6), y + 1, 6, 1, '#f09a8a'); R(c, q(-8, 3), y - 3, 3, 2, '#7a1f3c'); R(c, q(-8, 3), y + 1, 3, 2, '#7a1f3c'); R(c, q(-2, 3), y - 5, 3, 2, '#7a1f3c'); R(c, q(1, 2), y - 2, 2, 2, '#ffe9a8'); R(c, q(2, 1), y - 1, 1, 1, '#1b0c14'); if (bite) { R(c, q(4, 2), y - 1, 2, 1, '#ffffff'); R(c, q(4, 2), y + 1, 2, 1, '#ffffff'); } else R(c, q(4, 2), y, 2, 1, '#ffffff'); }
function biting(c, x, y, time, big) { const n = big ? 5 : 4, rx = big ? 24 : 10, h = big ? 46 : 22; for (let k = 0; k < n; k++) { const a = k * TAU / n + time * .8, dx = Math.cos(a) * rx + Math.sin(time * 19 + k * 3) * 1.5; piranha(c, x + dx, y - 6 - (k % 3) * h / 3 + Math.sin(a) * 3, time, dx > 0, k * 2); } }
function waveCrest(c, pts, time, height, fish, push) {
 // Una fila de columnas de agua: adelante la espuma, atrás el cuerpo de la ola.
 pts.forEach(([x, y, rim = 1], i) => { const edge = rim, h = (height + Math.sin(time * 12 + i * 1.3) * 3) * edge; R(c, x - 4, y - h, 8, h, '#2b7fc8'); R(c, x - 4, y - h * .72, 8, h * .5, '#3f9fe0'); R(c, x - 4 - push[0] * 5, y - h * .4 - push[1] * 4, 8, h * .4, '#5cb8ee'); R(c, x - 4 + push[0] * 3, y - h - 2, 8, 5, '#e6faff'); if (i % 2) R(c, x - 2, y - h - 5, 3, 3, '#ffffff'); R(c, x - 5 + push[0] * 4, y - 2, 9, 4, '#cdf1ff'); if (i % 3 === 1 && h > 12) R(c, x - 1, y - h * .6, 2, h * .4, '#8fd4f8'); });
 if (fish) for (let i = 1; i < pts.length - 1; i += 2) piranha(c, pts[i][0] + Math.sin(time * 9 + i) * 2, pts[i][1] - height * .45 + Math.sin(time * 11 + i * 2) * 4, time, push[0] < 0, i);
}
function drawSpiritCentaur(c, s, time) {
 const e = {type: 'centaur', faceLeft: s.faceLeft, moving: s.moving, aimX: s.faceLeft ? -1 : 1, aimY: 0, act: s.phase === 'charge' && s.moving ? {id: 'charge', t: B.centaur.charge.wind + .1} : s.kick > 0 ? {id: 'kick', t: B.centaur.kick.wind + (.22 - s.kick) * .6} : null}; const fade = Math.min(1, s.age * 4, s.life * 2);
 const draw = () => { if (s.faceLeft) c.scale(-1, 1); centaurBody(c, e, time, 0); }; if (e.act && e.act.id === 'charge') for (let k = 3; k > 0; k--) D().ghost(c, s.x + (s.faceLeft ? 1 : -1) * k * 14, s.y, '#58e79c', .3 - k * .07, draw);
 c.save(); c.translate(Math.round(s.x), Math.round(s.y + Math.sin(time * 4) * 1.5)); c.globalAlpha = .3 * fade; Px.oval(c, 0, 0, 24, 5, '#39e08c'); c.globalAlpha = .62 * fade; glow(c, 0, -32, 48, '#39e08c', .5); Px.tint = jadeTint; D().sprite(c, '#0c6b44', false, draw); Px.tint = null; c.restore();
 for (let k = 0; k < 6; k++) { const t = (time * 1.2 + k / 6) % 1; c.globalAlpha = (1 - t) * fade; R(c, s.x - 26 + hash(k, 8) * 52, s.y - 10 - t * 50, 2, 3, '#b8ffd8'); } c.globalAlpha = 1;
}
const baseExtras = Z.extraRenderables;
Z.extraRenderables = function (game, visible, time) {
 const list = baseExtras ? baseExtras.apply(this, arguments) : [], p = game.player; if (!p) return list; const add = (y, draw) => list.push({y, kind: 'custom', draw: (c, t) => { c.save(); draw(c, t); c.restore(); }});
 for (const w of game.templeWaves || []) {
  if (!visible(w.x, w.y, 160)) continue;
  if (w.kind === 'line') add(w.y + 8, (c, t) => { const pts = []; for (let n = -w.half; n <= w.half; n += 8) { const bend = Math.pow(Math.abs(n) / w.half, 2) * 14; pts.push([w.x - w.dy * n - w.dx * bend, w.y + w.dx * n - w.dy * bend, Math.min(1, (w.half - Math.abs(n)) / 24 + .35)]); } pts.sort((a, b) => a[1] - b[1]); c.globalAlpha = .92 * Math.min(1, w.t * 5); waveCrest(c, pts, t, 34 * Math.min(1, .4 + w.t * 2), true, [w.dx, w.dy]); });
  else add(w.y + Math.max(0, Math.sin(w.angle)) * w.r + 6, (c, t) => { const n = Math.max(5, Math.round(w.r * w.half * 2 / 8)), pts = []; for (let i = 0; i <= n; i++) { const a = w.angle - w.half + i / n * w.half * 2; pts.push([w.x + Math.cos(a) * w.r, w.y + Math.sin(a) * w.r, Math.min(1, Math.min(i, n - i) / 3 + .35)]); } pts.sort((a, b) => a[1] - b[1]); c.globalAlpha = .9 * Math.min(1, (w.reach - w.r) / 30 + .3); waveCrest(c, pts, t, 24, true, [Math.cos(w.angle), Math.sin(w.angle)]); });
 }
 const s = game.centaurSpirit; if (s && visible(s.x, s.y, 80)) add(s.y, (c, t) => drawSpiritCentaur(c, s, t));
 if (p.piranhas) add(p.y + 2, (c, t) => biting(c, p.x, p.y, t, false));
 for (const e of game.enemies || []) {
  if (e.dead || !(e.piranhas || e.jadePoison || e.gash || e.stoneSlow > 0 || e.petrified > 0) || !visible(e.x, e.y, 60)) continue; const big = !!(Z.ENEMY_TYPES[e.type] || {}).boss, h = big ? 50 : 20;
  add(e.y + 2, (c, t) => {
   if (e.piranhas) biting(c, e.x, e.y, t, big);
   const drops = (color, light, n, seed, fall) => { for (let k = 0; k < n; k++) { const q = (t * 1.4 + k / n) % 1; c.globalAlpha = 1 - q; const dx = (hash(k, seed) - .5) * (big ? 44 : 18); R(c, e.x + dx, e.y - h * .7 + (fall ? q * h * .7 : -q * 16), 2, 3, k % 2 ? color : light); } c.globalAlpha = 1; };
   if (e.jadePoison) drops('#39cf8c', '#b8ffd8', 5, 31, false); if (e.gash) drops('#b3202c', '#e8505a', 6, 37, true); if (e.stoneSlow > 0) drops('#a8a8b2', '#d8b0ff', 5, 41, true);
   if (e.petrified > 0) { const blink = e.petrified < 1 && Math.floor(t * 10) % 2; D().pixelText(c, blink ? '◇' : '◆', e.x, e.y - (big ? 88 : 36), '#d8dade', 10); }
  });
 }
 // Jugador petrificado: pedestal de piedra y lo que falta.
 if (p.petrified > 0) add(p.y + 3, (c, t) => { const shake = p.petrified < 1.2 ? Math.round(Math.sin(t * 50)) : 0; for (let k = 0; k < 7; k++) R(c, p.x - 11 + k * 3 + shake, p.y - 2 + (k % 2), 3, 3, k % 2 ? '#6d6d76' : '#9c9ea6'); L(c, p.x - 2 + shake, p.y - 20, p.x + 2 + shake, p.y - 14, '#33323a'); L(c, p.x + 2 + shake, p.y - 14, p.x - 1 + shake, p.y - 9, '#33323a'); R(c, p.x - 13, p.y - 42, 26, 4, '#1b1a22'); R(c, p.x - 12, p.y - 41, 24 * clamp(p.petrified / B.medusa.gaze.time, 0, 1), 2, '#d4d6d8'); });
 // El abrazo: los anillos de cola que te aprietan y la barra para soltarse.
 const m = game.templeBoss ? game.templeBoss('medusa') : null; if (m && !m.dead && m.act && m.act.id === 'squeeze') add(Math.max(p.y, m.y) + 3, (c, t) => { const a = m.act, hit = game.time - (a.kick || -9) < .1 ? 2 : 0, tight = Math.sin(t * 10) * 1; for (let k = 0; k < 3; k++) { const y = p.y - 3 - k * 7, r = 13 - k + tight + hit; tail(c, [[p.x - r, y - 1], [p.x - r * .4, y + 3], [p.x + r * .4, y + 3], [p.x + r, y - 1]], 7, 7, SNAKE); } const W = 46, k = clamp(a.presses / B.medusa.hug.presses, 0, 1); R(c, p.x - W / 2 - 1, p.y - 58, W + 2, 7, '#1b0c2e'); R(c, p.x - W / 2, p.y - 57, W, 5, '#4a2a6a'); R(c, p.x - W / 2, p.y - 57, W * k, 5, '#ff8ad8'); R(c, p.x - W / 2, p.y - 57, W * k, 1, '#ffe0f6'); Px.text(c, '¡ATACÁ RÁPIDO!', p.x, p.y - 66 - (Math.floor(t * 8) % 2), '#ffe0f6', 7, 'center', '#3a1050', true); });
 // El rayo de la Cabeza de Medusa.
 const b = game.beam; if (b && b.live > 0 && p.weapon === 'medusahead' && !game.cutscene) add(p.dir === 'up' ? p.y - 1 : p.y + 1.5, (c, t) => { const ang = Math.atan2(b.dy, b.dx), W2 = Z.TEMPLE_WEAPONS.medusahead, slow = b.time >= W2.slowFrom && b.time % (W2.slowFrom + W2.slowTime) >= W2.slowFrom; beamFan(c, p.x + b.dx * 9, p.y - 11 + b.dy * 7, ang, Math.acos(W2.cos) * .92, Z.WEAPON_TYPES.medusahead.range, t, .9, slow ? ['#5c5c70', '#b0a0d0', '#f2f0f6'] : undefined); });
 // Medusa sin cabeza, en la escena.
 const q = game.cutscene; if (q && q.id === 'medusaEnd') add(q.body.y, (c, t) => { const CUT = Z.TEMPLE_CUT_SCENE, B2 = q.body, cut = q.t >= CUT.cut, fall = smooth(within01(q.t, CUT.fall - .25, CUT.fall + .25)), side = q.side, e = {type: 'medusa', faceLeft: side < 0, moving: false, aimX: side, aimY: 0, act: cut ? null : {id: 'backoff', t: 0}};
  D().shadow(c, B2.x, B2.y, 52, 8); c.save(); c.translate(Math.round(B2.x), Math.round(B2.y)); if (q.t > CUT.end - .5) c.globalAlpha = within01(CUT.end - q.t, 0, .5);
  const draw = () => { if (e.faceLeft) c.scale(-1, 1); medusaBody(c, e, cut ? 1 : t, 0, cut); }; if (fall > 0) { Px.scale = 1; c.transform(1, 0, side * -.55 * fall, 1 - fall * .55, 0, 0); } D().sprite(c, OUTLINE.medusa, cut && q.t < CUT.cut + .08, draw); c.restore();
  if (cut) { const h = q.t - CUT.cut, up = Math.max(0, 62 + h * 95 - h * h * 165), hx = B2.x - side * Math.min(34, h * 46), rest = up <= 4, hy = B2.y - Math.max(5, up); if (h < .25) { c.globalAlpha = 1 - h * 4; D().crescent(c, B2.x + side * 6, B2.y - 44, 46, side > 0 ? Math.PI - 1 : -1, side > 0 ? Math.PI + 1.2 : 1.2, 12, '#ffffff', '#ffd6ff'); c.globalAlpha = 1; } for (let k = 0; k < 9; k++) { const z = h * 1.4 - k * .03; if (z > 0 && z < 1) { c.globalAlpha = 1 - z; R(c, B2.x + (hash(k, 4) - .5) * 50 * z, B2.y - 48 - z * 30 + z * z * 70, 3, 3, k % 2 ? '#b060ff' : '#e0b0ff'); } } c.globalAlpha = 1; c.save(); c.translate(Math.round(hx), Math.round(hy)); if (side < 0) c.scale(-1, 1); D().sprite(c, OUTLINE.medusa, false, () => medusaHead(c, 0, -2, rest ? 2 : t, {dead: true})); c.restore(); }
 });
 return list;
};

/* ---------- Efectos, tiros y armas en la mano ---------- */
const baseEffect = Z.drawExtraEffect;
Z.drawExtraEffect = function (c, e, time, progress) {
 const x = e.x, y = e.y, fade = 1 - progress;
 if (e.type === 'tsplash') { const r = e.radius || 40; for (let k = 0; k < 18; k++) { const a = k * 2.4, d = r * (.3 + hash(k, 3) * .7) * (.4 + progress * .7); c.globalAlpha = fade; R(c, x + Math.cos(a) * d, y + Math.sin(a) * d * .5 - Math.sin(progress * Math.PI) * (12 + hash(k, 5) * 26), 3, 4, k % 3 ? '#8fd4f8' : '#ffffff'); } c.globalAlpha = fade * .5; Z.TempleArt.ringOf(c, x, y, r * (.4 + progress * .7), 2, '#cdf1ff', .5); c.globalAlpha = 1; return true; }
 if (e.type === 'jadeburst') { Px.glow(c, x, y, 18 + progress * 26, '#39e08c', fade * .8); for (let k = 0; k < 10; k++) { const a = k * TAU / 10 + .3, r = 6 + progress * 34; c.globalAlpha = fade; L(c, x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .5, x + Math.cos(a) * r, y + Math.sin(a) * r * .85, k % 2 ? '#39e08c' : '#d8ffe8', 2); } c.globalAlpha = 1; return true; }
 if (e.type === 'templeloot') { const up = smooth(Math.min(1, progress * 3)) * 34, icons = e.icons || []; c.globalAlpha = progress > .8 ? (1 - progress) * 5 : 1; Px.glow(c, x, y - 20 - up, 46, '#ffe08a', .7); for (let k = 0; k < 8; k++) { const a = time * .7 + k * TAU / 8; L(c, x + Math.cos(a) * 18, y - 20 - up + Math.sin(a) * 18, x + Math.cos(a) * 30, y - 20 - up + Math.sin(a) * 30, '#fff0b0'); } icons.forEach((icon, i) => { const ix = x + (i - (icons.length - 1) / 2) * 30, iy = y - 20 - up + Math.sin(time * 4 + i) * 2; if (Z.WEAPON_TYPES[icon]) { c.save(); c.translate(Math.round(ix), Math.round(iy)); c.scale(1.5, 1.5); D().sprite(c, '#1b1408', false, () => Z.drawHeldWeapon(c, icon, 0, icon === 'trident' ? 15 : 9, time)); c.restore(); } else Z.drawRelic(c, icon, ix, iy); }); c.globalAlpha = 1; return true; }
 return baseEffect ? baseEffect(c, e, time, progress) : false;
};
const baseProjectile = Z.drawExtraProjectile;
Z.drawExtraProjectile = function (c, s, time, ca, sa) {
 if (s.type === 'tbubble') { const r = 7 + Math.sin(time * 12 + s.x * .1); for (let k = 1; k <= 3; k++) { c.globalAlpha = .6 - k * .14; R(c, -ca * k * 8 - 1 + Math.sin(time * 14 + k) * 3, -sa * k * 8 - 1, 3, 3, '#bfeeff'); } c.globalAlpha = .55; Px.oval(c, 0, 0, r, r, '#3f9fe0'); c.globalAlpha = 1; Z.TempleArt.ringOf(c, 0, 0, r, 1, '#d8f6ff', 1); R(c, -4, -5, 3, 2, '#ffffff'); R(c, -5, -3, 1, 2, '#ffffff'); R(c, 2, 3, 2, 1, '#a8e4ff'); return true; }
 if (s.type === 'jade') { Px.glow(c, 0, 0, 12, '#39e08c', .6); for (let k = 1; k <= 4; k++) { c.globalAlpha = .7 - k * .15; R(c, -ca * (9 + k * 5) - 1, -sa * (9 + k * 5) - 1, 3, 3, k % 2 ? '#39e08c' : '#b8ffd8'); } c.globalAlpha = 1; L(c, -ca * 10, -sa * 10, ca * 5, sa * 5, '#e2fff0', 2); POLY(c, [[ca * 4 - sa * 4, sa * 4 + ca * 4], [ca * 12, sa * 12], [ca * 4 + sa * 4, sa * 4 - ca * 4]], '#4af0a0'); for (const n of [-1, 1]) L(c, -ca * 8, -sa * 8, -ca * 12 - sa * 4 * n, -sa * 12 + ca * 4 * n, '#127a50', 2); return true; }
 return baseProjectile ? baseProjectile(c, s, time, ca, sa) : false;
};
const baseHeld = Z.drawHeldWeapon;
Z.drawHeldWeapon = function (c, weapon, ox, dy, time) {
 if (weapon === 'centaurbow') { R(c, ox + 1, -20 + dy, 2, 3, '#127a50'); R(c, ox + 3, -17 + dy, 2, 4, '#39cf8c'); R(c, ox + 4, -13 + dy, 2, 6, '#127a50'); R(c, ox + 3, -7 + dy, 2, 4, '#39cf8c'); R(c, ox + 1, -3 + dy, 2, 3, '#127a50'); R(c, ox + 1, -17 + dy, 1, 14, '#d8ffe8'); R(c, ox + 4, -11 + dy, 1, 2, '#b8ffd8'); return; }
 if (weapon === 'trident') { R(c, ox, -23 + dy, 2, 24, '#c98f22'); R(c, ox, -23 + dy, 1, 24, '#ffdf74'); R(c, ox - 4, -25 + dy, 10, 2, '#e9b93c'); for (const n of [-4, 0, 4]) { R(c, ox + n, -31 + dy - (n ? 0 : 2), 2, n ? 7 : 9, '#ffdf74'); R(c, ox + n, -32 + dy - (n ? 0 : 2), 1, 2, '#fff6cc'); } R(c, ox, -24 + dy, 2, 2, '#5fe0ff'); return; }
 if (weapon === 'medusahead') { const y = -9 + dy; for (let k = 0; k < 6; k++) { const a = Math.PI + k / 5 * Math.PI, s = Math.sin(time * 5 + k) * 1.2; R(c, ox + 1 + Math.cos(a) * 5 + s * .4, y - 1 + Math.sin(a) * 5, 2, 2, '#5a2f94'); R(c, ox + 1 + Math.cos(a) * 7 + s, y - 1 + Math.sin(a) * 7, 2, 2, '#9a6ad4'); } R(c, ox - 2, y - 3, 7, 7, '#b9c79a'); R(c, ox - 2, y - 4, 7, 2, '#5a2f94'); R(c, ox - 1, y - 1, 2, 1, '#ff5ad0'); R(c, ox + 2, y - 1, 2, 1, '#ff5ad0'); R(c, ox, y + 2, 3, 1, '#7a2a44'); return; }
 if (baseHeld) baseHeld.apply(this, arguments);
};
const baseAttackArt = Z.drawEventAttack;
Z.drawEventAttack = function (c, p, weapon, k, angle, time) {
 if (weapon === 'medusahead') return true; // El rayo se dibuja aparte, mientras dura.
 if (weapon === 'centaurbow') { c.save(); const cos = Math.cos(angle), sin = Math.sin(angle); jadeBow(c, cos * 9, sin * 9, angle, k < .34 ? 4 : 0, false); if (k < .6) Px.glow(c, cos * 16, sin * 16, 12, '#39e08c', .6); c.restore(); return true; }
 if (weapon === 'trident') { const thrust = Math.sin(Math.min(1, k * 1.15) * Math.PI), cos = Math.cos(angle), sin = Math.sin(angle), W2 = Z.WEAPON_TYPES.trident, r = 14 + thrust * (W2.range - 50); c.globalAlpha = .8 * (1 - k); for (const n of [-W2.width / 2 + 6, 0, W2.width / 2 - 6]) L(c, cos * 12 - sin * n, sin * 12 + cos * n, cos * (W2.range - Math.abs(n) * .6) - sin * n, sin * (W2.range - Math.abs(n) * .6) + cos * n, n ? '#8fe0ff' : '#fff6cc', n ? 2 : 3); c.globalAlpha = 1; D().sprite(c, '#3a2408', false, () => tridentShape(c, cos * r, sin * r, angle, 20, 14, .9)); return true; }
 return baseAttackArt ? baseAttackArt.apply(this, arguments) : false;
};
})();
