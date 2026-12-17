/* Las fuentes del medio de las zonas (v2.79): el pozo de la plaza de Palihue City, la fuente del Santuario y las dos
   fuentes de La tierra de los dioses. Grandes, con varios pisos, chorros y cascadas de agua. */
(function () {
'use strict';
const Z = window.Zak, Px = Z.Pixel, TAU = Math.PI * 2;
const R = (c, x, y, w, h, col) => Px.rect(c, x, y, w, h, col), POLY = (c, pts, col) => Px.poly(c, pts, col);
const OVAL = (c, x, y, rx, ry, col) => { const S = Px.scale; Px.oval(c, x * S, y * S, rx * S, ry * S, col); };
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const game = () => window.zakGame || Z.currentGame;
const alpha = (c, a, draw) => { const before = c.globalAlpha; c.globalAlpha = before * a; draw(); c.globalAlpha = before; };
function ring(c, x, y, rx, ry, col, a, from = 0, to = TAU) {
 const S = Px.scale; alpha(c, a, () => { c.strokeStyle = col; c.lineWidth = S; c.beginPath(); c.ellipse(x * S, y * S, rx * S, ry * S, 0, from, to); c.stroke(); });
}

/* ---------- Piezas comunes ---------- */
// Pileta redonda: pared de piedra con juntas, borde ancho y agua con ondas y reflejos.
function basin(c, x, cy, rx, ry, H, P, time, water = true) {
 OVAL(c, x, cy + H + 3, rx + 6, ry + 4, 'rgba(10,14,20,.22)');
 OVAL(c, x, cy + H + 1, rx, ry, P.wallDark); OVAL(c, x, cy + H, rx, ry, P.wall);
 R(c, x - rx, cy, rx * 2, H, P.wall); R(c, x - rx, cy, Math.ceil(rx * .22), H, P.wallLight); R(c, x + Math.floor(rx * .6), cy, Math.ceil(rx * .4), H, P.wallDark);
 for (let k = 1; k < 12; k++) { const a = Math.PI * k / 12, px = Math.round(x - Math.cos(a) * rx), py = Math.round(cy + Math.sin(a) * ry); R(c, px, py + 1, 1, H - 1, P.line); }
 if (P.band) for (let k = 0; k <= 48; k++) { const a = Math.PI * k / 48; R(c, Math.round(x - Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry + H * .45), 1, 2, k % 2 ? P.band : P.bandLight || P.band); }
 OVAL(c, x, cy, rx, ry, P.rimDark); OVAL(c, x, cy - 1, rx - 1, ry - 1, P.rimLight); OVAL(c, x, cy, rx - 2, ry - 1, P.rim);
 if (!water) return;
 OVAL(c, x, cy + 1, rx - 5, ry - 3, P.rimDark); OVAL(c, x, cy + 2, rx - 5, ry - 4, P.deep); OVAL(c, x, cy + 3, rx - 8, ry - 6, P.water);
 OVAL(c, x - rx * .18, cy + 1, rx * .45, ry * .22, P.light);
 for (let k = 0; k < 9; k++) { const ph = (time * .25 + hash(k, rx)) % 1, a = hash(k, 7) * TAU, d = .25 + hash(k, 3) * .55;
  alpha(c, Math.sin(ph * Math.PI), () => R(c, Math.round(x + Math.cos(a) * (rx - 8) * d), Math.round(cy + 3 + Math.sin(a) * (ry - 6) * d), 3, 1, P.foam)); }
}
// Platillo de piedra sobre una columna, con agua.
function bowl(c, x, y, rx, ry, P) {
 POLY(c, [[x - rx, y], [x + rx, y], [x + rx * .35, y + ry * 2.2], [x - rx * .35, y + ry * 2.2]], P.wallDark);
 POLY(c, [[x - rx, y], [x + rx * .2, y], [x - rx * .05, y + ry * 2.2], [x - rx * .35, y + ry * 2.2]], P.wall);
 POLY(c, [[x - rx, y], [x - rx * .55, y], [x - rx * .28, y + ry * 2.2], [x - rx * .35, y + ry * 2.2]], P.wallLight);
 OVAL(c, x, y, rx, ry, P.rimDark); OVAL(c, x, y - 1, rx - 1, ry - 1, P.rimLight); OVAL(c, x, y, rx - 1, ry - 1, P.rim);
 OVAL(c, x, y + 1, rx - 3, ry - 2, P.deep); OVAL(c, x, y + 1, rx - 5, Math.max(1, ry - 3), P.water);
 if (P.band) for (let k = 0; k <= 24; k++) { const a = Math.PI * k / 24; R(c, Math.round(x - Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), 1, 1, P.band); }
}
function column(c, x, top, bottom, w, P) {
 R(c, x - w / 2, top, w, bottom - top, P.wall); R(c, x - w / 2, top, Math.max(1, w / 4), bottom - top, P.wallLight); R(c, x + w / 4, top, Math.ceil(w / 4), bottom - top, P.wallDark);
 for (let k = 1; k < w / 3; k++) R(c, x - w / 2 + k * 3, top + 1, 1, bottom - top - 2, P.line);
 R(c, x - w / 2 - 1, top, w + 2, 2, P.rim); R(c, x - w / 2 - 1, bottom - 2, w + 2, 2, P.rim);
}
// Cortina de agua que cae del borde de un platillo hasta el agua de abajo.
function curtain(c, x, y, rx, ry, bottom, P, time) {
 for (let px = -rx + 2; px <= rx - 2; px += 2) {
  const e = Math.sqrt(1 - (px / rx) ** 2), top = Math.round(y + ry * e) + 1, end = Math.round(bottom + ry * .5 * e), len = end - top;
  if (len < 2) continue;
  alpha(c, .55, () => R(c, x + px, top, 1, len, P.light));
  const ph = (time * 1.6 + hash(px, rx)) % 1; R(c, x + px, top + Math.floor(ph * (len - 2)), 1, 2, P.foam);
  if (hash(px, 3) > .5) R(c, x + px - 1 + Math.round(Math.sin(time * 9 + px) * 1), end, 2, 1, P.foam);
 }
}
// Chorro en arco: gotas que suben y caen de (x0, y0) a (x0 + dx, y0 + drop).
function jet(c, x0, y0, dx, height, drop, P, time, speed = 1) {
 for (let k = 0; k <= 12; k++) { const t = k / 12; alpha(c, .45, () => R(c, Math.round(x0 + dx * t), Math.round(y0 - 4 * height * t * (1 - t) + drop * t), 1, 1, P.light)); }
 for (let k = 0; k < 6; k++) { const t = (time * speed + k / 6) % 1; R(c, Math.round(x0 + dx * t), Math.round(y0 - 4 * height * t * (1 - t) + drop * t), k % 2 ? 1 : 2, 1, P.foam); }
 const ph = (time * 2 + x0) % 1, ex = Math.round(x0 + dx), ey = Math.round(y0 + drop) + 1, d = Math.round(ph * 4);
 alpha(c, 1 - ph, () => { R(c, ex - 1 - d, ey, 2, 1, P.foam); R(c, ex + d, ey, 2, 1, P.foam); R(c, ex, ey - 1 - Math.round(Math.sin(ph * Math.PI) * 2), 1, 1, P.foam); });
}
function crystal(c, x, base, s, cols, time) {
 const [a, b, l] = cols, shine = Math.sin(time * 2 + x) > .6;
 POLY(c, [[x - 4 * s, base], [x - 2 * s, base - 22 * s], [x + 1 * s, base - 26 * s], [x + 4 * s, base - 20 * s], [x + 5 * s, base]], a);
 POLY(c, [[x - 1 * s, base], [x - 1 * s, base - 24 * s], [x + 1 * s, base - 26 * s], [x + 2 * s, base]], l);
 POLY(c, [[x - 10 * s, base], [x - 9 * s, base - 12 * s], [x - 6 * s, base - 14 * s], [x - 4 * s, base]], b);
 POLY(c, [[x + 5 * s, base], [x + 8 * s, base - 11 * s], [x + 10 * s, base - 9 * s], [x + 10 * s, base]], b);
 if (shine) { R(c, x, base - 21 * s, 1, 4, '#ffffff'); R(c, x - 1, base - 20 * s, 3, 1, '#ffffff'); }
}
const at = (x, cy, rx, ry, a) => [Math.round(x + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry)];

/* ---------- Palihue City: el pozo de la plaza, adentro de una gran fuente ---------- */
const VILLAGE = {wallDark: '#6c7064', wall: '#9a9c8a', wallLight: '#b8b9a4', line: '#83866f', rim: '#c4c3ad', rimLight: '#dedcc6', rimDark: '#7c7e6e',
 deep: '#3f6f86', water: '#5a9ab8', light: '#8ccbe0', foam: '#eef8ff'};
function flowerPot(c, x, y, seed) {
 POLY(c, [[x - 5, y - 6], [x + 5, y - 6], [x + 4, y], [x - 4, y]], '#a65a38'); R(c, x - 5, y - 7, 10, 2, '#c8774a'); R(c, x + 2, y - 5, 2, 5, '#874428');
 OVAL(c, x, y - 10, 6, 4, '#3f7a36'); OVAL(c, x - 1, y - 11, 4, 3, '#5a9e48');
 const cols = [['#e0403a', '#ffd04a'], ['#f2a6c8', '#ffffff'], ['#ffd04a', '#e0803a']][seed % 3];
 for (let k = 0; k < 5; k++) R(c, x - 5 + Math.floor(hash(seed, k) * 10), y - 14 + Math.floor(hash(k, seed) * 6), 2, 2, cols[k % 2]);
}
function villageWell(c, o, time) {
 const x = o.x + o.w / 2, b = o.y + o.h, P = VILLAGE, cy = b - 24, rx = 40, ry = 16, cyI = cy - 10;
 basin(c, x, cy, rx, ry, 9, P, time);
 // Monedas de los deseos, en el fondo.
 for (let k = 0; k < 6; k++) { const [px, py] = at(x, cy + 3, 26, 8, hash(k, 11) * TAU); R(c, px, py, 2, 1, Math.sin(time * 3 + k * 2) > .5 ? '#fff0a8' : '#d8b048'); }
 // Macetas de atrás.
 for (const a of [Math.PI * 1.25, Math.PI * 1.75]) { const [px, py] = at(x, cy, rx - 3, ry - 2, a); flowerPot(c, px, py + 2, Math.round(a * 3)); }
 // Chorros de atrás: salen del pozo hacia el fondo de la pileta.
 jet(c, x - 10, cyI + 4, -18, 8, 4, P, time, .9); jet(c, x + 10, cyI + 4, 18, 8, 4, P, time, .9);
 // El pozo: aro de piedra parado en el medio del agua.
 OVAL(c, x, cy + 3, 17, 6, P.light); ring(c, x, cy + 3, 19 + (time * 6) % 6, 7 + ((time * 6) % 6) * .35, P.foam, .6);
 OVAL(c, x, cy + 2, 15, 5, P.wallDark); R(c, x - 15, cyI, 30, 12, P.wall); R(c, x - 15, cyI, 5, 12, P.wallLight); R(c, x + 8, cyI, 7, 12, P.wallDark);
 for (let k = 0; k < 3; k++) R(c, x - 15, cyI + 3 + k * 4, 30, 1, P.line);
 for (let k = 0; k < 5; k++) R(c, x - 12 + k * 6 + (k % 2) * 2, cyI + 4, 1, 3, P.line);
 OVAL(c, x, cyI, 15, 5, P.rimDark); OVAL(c, x, cyI - 1, 14, 4, P.rimLight); OVAL(c, x, cyI, 13, 4, P.rim); OVAL(c, x, cyI + 1, 10, 3, '#24363e'); OVAL(c, x, cyI + 1, 8, 2, P.deep);
 // Postes, travesaño con manivela, la soga y el balde.
 for (const px of [x - 14, x + 11]) { R(c, px, cyI - 34, 4, 36, '#5b4a30'); R(c, px, cyI - 34, 2, 36, '#8a7048'); R(c, px, cyI - 12, 4, 1, '#3f3322'); }
 R(c, x - 14, cyI - 26, 29, 3, '#6b5434'); R(c, x - 14, cyI - 26, 29, 1, '#a08458'); R(c, x - 4, cyI - 27, 9, 5, '#5b4a30'); R(c, x - 3, cyI - 26, 7, 1, '#b8a06c');
 R(c, x + 15, cyI - 26, 4, 2, '#5b4a30'); R(c, x + 18, cyI - 26, 2, 7, '#5b4a30'); R(c, x + 17, cyI - 20, 4, 2, '#8a7048');
 const swing = Math.round(Math.sin(time * 1.3) * 1), by = cyI - 13 + Math.round(Math.sin(time * .7) * 1);
 R(c, x + swing, cyI - 22, 1, by - cyI + 22, '#c8b48a'); R(c, x - 4 + swing, by, 9, 7, '#7a5a38'); R(c, x - 4 + swing, by + 1, 9, 1, '#4a4a4a'); R(c, x - 4 + swing, by + 5, 9, 1, '#4a4a4a'); R(c, x - 3 + swing, by, 2, 7, '#9a7448');
 // Techo de tejas a dos aguas, con su gallito arriba.
 const top = cyI - 52, eave = cyI - 32;
 POLY(c, [[x - 27, eave + 1], [x, top - 2], [x + 27, eave + 1]], '#4a2e28');
 POLY(c, [[x - 25, eave], [x, top], [x + 25, eave]], '#bc7952'); POLY(c, [[x - 25, eave], [x, top], [x - 2, eave]], '#d08c60');
 for (let k = 1; k < 5; k++) { const yy = top + k * 4, half = Math.round(25 * k * 4 / (eave - top)); R(c, x - half, yy, half * 2, 1, '#9a5a3c'); for (let t = -half + (k % 2) * 3; t < half; t += 6) R(c, x + t, yy - 3, 1, 3, '#a8664a'); }
 R(c, x - 27, eave, 54, 4, '#84553e'); R(c, x - 27, eave, 54, 1, '#b07050'); R(c, x - 27, eave + 3, 54, 1, '#5a3628');
 R(c, x - 1, top - 9, 2, 8, '#3a3a3a'); R(c, x - 5, top - 6, 10, 1, '#3a3a3a');
 const turn = Math.sin(time * .5) > 0 ? 1 : -1; POLY(c, [[x - 3 * turn, top - 13], [x + 4 * turn, top - 14], [x + 3 * turn, top - 10], [x - 4 * turn, top - 10]], '#2a2a2a'); R(c, x + 4 * turn - (turn < 0 ? 1 : 0), top - 15, 1, 2, '#d04030');
 // Chorros de adelante y macetas del borde de adelante.
 jet(c, x - 8, cyI + 8, -22, 6, 14, P, time, 1.1); jet(c, x + 8, cyI + 8, 22, 6, 14, P, time, 1.1);
 for (const a of [Math.PI * .1, Math.PI * .9, Math.PI * .5]) { const [px, py] = at(x, cy, rx - 2, ry - 1, a); flowerPot(c, px, py + 3, Math.round(a * 5)); }
}

/* ---------- Santuario: la fuente de agua violeta ---------- */
const DARK = {wallDark: '#141019', wall: '#2a2236', wallLight: '#3d3250', line: '#1d1726', rim: '#4a3d62', rimLight: '#6a5690', rimDark: '#1d1726',
 deep: '#3a2470', water: '#5a3a9a', light: '#9a7ae0', foam: '#e6d6ff', band: '#7b4fc0', bandLight: '#c9a6ff'};
function pinnacle(c, x, y, time, k) {
 R(c, x - 3, y - 12, 6, 12, DARK.wall); R(c, x - 3, y - 12, 2, 12, DARK.wallLight); R(c, x - 4, y - 2, 8, 2, DARK.rim);
 POLY(c, [[x - 4, y - 12], [x, y - 22], [x + 4, y - 12]], DARK.wallLight); POLY(c, [[x, y - 22], [x + 4, y - 12], [x + 1, y - 12]], DARK.wallDark);
 const fl = Math.round(Math.sin(time * 9 + k * 2) * 1); POLY(c, [[x - 2, y - 23], [x, y - 29 - fl], [x + 2, y - 23]], '#a77bff'); R(c, x, y - 26 - fl, 1, 2, '#f0e4ff');
}
function sanctumFountain(c, o, time) {
 const x = o.x + o.w / 2, b = o.y + o.h, P = DARK, cy = b - 26, rx = 42, ry = 16;
 Px.glow(c, x, cy, 70, '#a77bff', .35 + Math.sin(time * 2) * .05);
 basin(c, x, cy, rx, ry, 10, P, time);
 // Runas del borde, que se prenden de a una.
 for (let k = 0; k < 12; k++) { const [px, py] = at(x, cy, rx - 1, ry - .5, k / 12 * TAU), on = (time * 2 - k) % 12; R(c, px, py, 2, 1, on > 0 && on < 3 ? '#f0e4ff' : '#7b4fc0'); }
 for (const a of [Math.PI * 1.25, Math.PI * 1.75]) { const [px, py] = at(x, cy, rx - 4, ry - 2, a); pinnacle(c, px, py, time, a); }
 column(c, x, cy - 30, cy + 3, 10, P);
 for (let k = 0; k < 3; k++) R(c, x - 2 + k * 2, cy - 26 + k * 9, 1, 5, '#7b4fc0');
 curtain(c, x, cy - 30, 22, 7, cy + 2, P, time); bowl(c, x, cy - 30, 22, 7, P);
 column(c, x, cy - 52, cy - 29, 6, P);
 curtain(c, x, cy - 52, 11, 4, cy - 31, P, time); bowl(c, x, cy - 52, 11, 4, P);
 // El cristal que flota arriba, con tres runas que le dan vueltas.
 const bob = Math.round(Math.sin(time * 1.6) * 2), cyC = cy - 64 + bob;
 Px.glow(c, x, cyC - 4, 30, '#c9a6ff', .45);
 const orbit = front => { for (let k = 0; k < 3; k++) { const a = time * 1.2 + k * TAU / 3; if ((Math.sin(a) > 0) !== front) continue; R(c, Math.round(x + Math.cos(a) * 15), Math.round(cyC - 4 + Math.sin(a) * 5), 2, 2, front ? '#f0e4ff' : '#7b4fc0'); } };
 orbit(false);
 POLY(c, [[x, cyC - 18], [x + 6, cyC - 6], [x, cyC + 4], [x - 6, cyC - 6]], '#7a4ac0'); POLY(c, [[x, cyC - 18], [x, cyC + 4], [x - 6, cyC - 6]], '#b48af0');
 POLY(c, [[x, cyC - 15], [x - 3, cyC - 6], [x, cyC - 2]], '#e6d6ff'); if (Math.sin(time * 3) > .6) R(c, x - 2, cyC - 12, 1, 3, '#ffffff');
 orbit(true);
 for (let k = 0; k < 5; k++) { const ph = (time * .5 + k / 5) % 1; alpha(c, 1 - ph, () => R(c, Math.round(x + Math.sin(k * 2.3 + time) * 10), Math.round(cyC - 6 - ph * 26), 1, 2, '#c9a6ff')); }
 for (const a of [Math.PI * .15, Math.PI * .85]) { const [px, py] = at(x, cy, rx - 3, ry - 1, a); pinnacle(c, px, py + 2, time, a); }
}

/* ---------- La tierra de los dioses ---------- */
const MARBLE = {wallDark: '#cdc2aa', wall: '#e9e2d2', wallLight: '#f7f2e6', line: '#d6ccb4', rim: '#efe9dc', rimLight: '#ffffff', rimDark: '#bdb197',
 deep: '#4f97cf', water: '#6cb4e6', light: '#a8dcf8', foam: '#ffffff', band: '#e9c45a', bandLight: '#fff0a8'};
const GOLD = {base: '#e9c45a', light: '#fff0a8', dark: '#b08a2e'};
const GEMS = [['#9a6ae0', '#7a4ac0', '#d8b8ff'], ['#3ab8b0', '#26908a', '#a8f4ea'], ['#e070a8', '#b8508a', '#ffc4e0']];
// La plaza: tres pisos de mármol y oro, y arriba el gran cristal violeta con su aureola.
function crystalFount(c, o, time) {
 const x = o.x + o.w / 2, b = o.y + o.h, P = MARBLE, cy = b - 30, rx = 56, ry = 21;
 basin(c, x, cy + 8, rx + 8, ry + 4, 5, {...P, band: null}, time, false);
 for (let k = 0; k < 16; k++) { const [px, py] = at(x, cy + 8, rx + 6, ry + 3, k / 16 * TAU); if (Math.sin(k / 16 * TAU) > -.2) R(c, px, py, 1, 1, P.line); }
 basin(c, x, cy, rx, ry, 10, P, time);
 for (let k = 0; k < 4; k++) { const [px, py] = at(x, cy, rx - 2, ry - 1, Math.PI * (1.12 + k * .25)); crystal(c, px, py + 1, .55, GEMS[(k + 1) % 3], time + k); }
 for (const s of [-1, 1]) { jet(c, x + s * 7, cy - 4, s * 30, 10, 8, P, time, .8); jet(c, x + s * 5, cy - 2, s * 18, 14, 10, P, time, 1.05); }
 column(c, x, cy - 34, cy + 4, 14, P); R(c, x - 7, cy - 20, 14, 2, GOLD.base);
 curtain(c, x, cy - 34, 28, 9, cy + 3, P, time); bowl(c, x, cy - 34, 28, 9, P);
 column(c, x, cy - 60, cy - 33, 8, P); R(c, x - 4, cy - 48, 8, 1, GOLD.base);
 curtain(c, x, cy - 60, 14, 5, cy - 35, P, time); bowl(c, x, cy - 60, 14, 5, P);
 // La aureola dorada y el cristal flotando adentro.
 const bob = Math.round(Math.sin(time * 1.4) * 2), cb = cy - 66 + bob;
 Px.glow(c, x, cb - 18, 40, '#c69bff', .4 + Math.sin(time * 2) * .06);
 ring(c, x, cb - 18, 22, 7, GOLD.dark, 1, Math.PI, TAU); ring(c, x, cb - 19, 22, 7, GOLD.base, 1, Math.PI, TAU);
 crystal(c, x, cb, 1.45, GEMS[0], time);
 ring(c, x, cb - 18, 22, 7, GOLD.dark, 1, 0, Math.PI); ring(c, x, cb - 19, 22, 7, GOLD.light, 1, 0, Math.PI);
 for (let k = 0; k < 6; k++) { const a = time * .9 + k * TAU / 6; R(c, Math.round(x + Math.cos(a) * 22), Math.round(cb - 19 + Math.sin(a) * 7), 1, 1, '#ffffff'); }
 for (let k = 0; k < 6; k++) { const ph = (time * .6 + k / 6) % 1; alpha(c, 1 - ph, () => R(c, Math.round(x + Math.cos(k * 1.7) * 14), Math.round(cb - 30 - ph * 24), 1, 2, '#e6d4ff')); }
 for (let k = 0; k < 4; k++) { const [px, py] = at(x, cy, rx - 1, ry - .5, Math.PI * (.12 + k * .25)); crystal(c, px, py + 2, .6, GEMS[k % 3], time + k * 2); }
}
// Abajo, entre los jardines: un ángel de mármol que levanta un cántaro, cisnes y flores alrededor.
function swan(c, x, y, f) {
 OVAL(c, x, y, 5, 2, '#ffffff'); R(c, x - 5 * f - (f > 0 ? 0 : 1), y - 2, 2, 2, '#e4e8f2'); R(c, x + 3 * f, y - 6, 1, 5, '#ffffff'); R(c, x + 3 * f - (f < 0 ? 1 : 0), y - 7, 2, 2, '#ffffff'); R(c, x + 4 * f + (f > 0 ? 1 : -1), y - 6, 1, 1, '#ff9a3a'); R(c, x, y + 1, 4, 1, '#d8e4f0');
}
function angelFountain(c, o, time) {
 const x = o.x + o.w / 2, b = o.y + o.h, P = MARBLE, cy = b - 28, rx = 52, ry = 20;
 basin(c, x, cy + 7, rx + 7, ry + 4, 5, {...P, band: null}, time, false);
 basin(c, x, cy, rx, ry, 10, {...P, band: '#7fc0e8', bandLight: '#c8ecff'}, time);
 const flowers = front => { for (let k = 0; k < 22; k++) { const a = k / 22 * TAU; if ((Math.sin(a) > 0) !== front) continue; const [px, py] = at(x, cy, rx - 1, ry - .5, a); R(c, px - 1, py - 1, 3, 2, '#5fae52'); R(c, px, py - 2, 2, 2, ['#f6b6d0', '#ffffff', '#ffe48a', '#c8a8f0'][k % 4]); } };
 flowers(false);
 const swans = front => { for (let k = 0; k < 2; k++) { const a = time * .25 + k * Math.PI; if ((Math.sin(a) > 0) !== front) continue; const [px, py] = at(x, cy + 3, rx - 16, ry - 8, a); swan(c, px, py, Math.cos(a + Math.PI / 2) > 0 ? 1 : -1); } };
 swans(false);
 // Pedestal con borde dorado.
 column(c, x, cy - 18, cy + 3, 20, P); R(c, x - 10, cy - 12, 20, 2, GOLD.base); R(c, x - 10, cy - 11, 20, 1, GOLD.dark);
 OVAL(c, x, cy - 18, 12, 4, P.rimDark); OVAL(c, x, cy - 19, 11, 3, P.rim);
 // El ángel: primero la silueta un poco corrida hacia los cuatro lados (el contorno) y después el mármol.
 const statue = (ox, oy, ink) => {
  const C = k => ink || k, X = x + ox, Y = cy + oy;
  for (const f of [-1, 1]) {
   POLY(c, [[X + f * 3, Y - 40], [X + f * 14, Y - 56], [X + f * 24, Y - 60], [X + f * 22, Y - 50], [X + f * 18, Y - 38], [X + f * 10, Y - 28], [X + f * 4, Y - 30]], C(P.wallDark));
   if (ink) continue;
   POLY(c, [[X + f * 3, Y - 41], [X + f * 14, Y - 56], [X + f * 23, Y - 59], [X + f * 20, Y - 50], [X + f * 15, Y - 40], [X + f * 5, Y - 34]], P.wallLight);
   for (let k = 0; k < 4; k++) R(c, X + f * (9 + k * 4) - (f < 0 ? 1 : 0), Y - 44 - k * 3, 1, 10 - k, '#c8bca2');
  }
  POLY(c, [[X - 8, Y - 19], [X - 4, Y - 42], [X + 4, Y - 42], [X + 8, Y - 19]], C(P.wall));
  R(c, X - 6, Y - 60, 2, 19, C(P.wall)); R(c, X + 4, Y - 60, 2, 19, C(P.wallDark)); OVAL(c, X, Y - 46, 4, 4, C(P.wallLight));
  POLY(c, [[X - 6, Y - 60], [X + 6, Y - 60], [X + 5, Y - 66], [X - 5, Y - 66]], C(GOLD.base));
  if (ink) return;
  POLY(c, [[X - 8, Y - 19], [X - 4, Y - 42], [X - 1, Y - 42], [X - 3, Y - 19]], P.wallLight); POLY(c, [[X + 3, Y - 42], [X + 4, Y - 42], [X + 8, Y - 19], [X + 5, Y - 19]], P.wallDark);
  for (const k of [-3, 1, 4]) R(c, X + k, Y - 34, 1, 14, '#c8bca2'); R(c, X - 5, Y - 32, 10, 1, GOLD.base);
  R(c, X + 1, Y - 47, 2, 3, P.wall); R(c, X - 4, Y - 50, 8, 3, '#d8c8a0'); R(c, X - 2, Y - 45, 1, 1, '#b8ac94'); R(c, X + 1, Y - 45, 1, 1, '#b8ac94');
  R(c, X - 6, Y - 67, 12, 2, GOLD.light); R(c, X + 3, Y - 65, 2, 5, GOLD.dark);
 };
 for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) statue(ox, oy, '#8a7e68');
 statue(0, 0, null);
 const hb = Math.round(Math.sin(time * 2) * 1); ring(c, x, cy - 52 + hb, 5, 1.5, GOLD.dark, 1); ring(c, x, cy - 53 + hb, 5, 1.5, GOLD.light, 1);
 crystal(c, x, cy - 67, .5, GEMS[1], time);
 // El agua que sale del cántaro y cae a los dos lados.
 for (const s of [-1, 1]) for (let k = 0; k <= 24; k++) { const t = k / 24, px = Math.round(x + s * (6 + 26 * t)), py = Math.round(cy - 66 - 4 * 5 * t * (1 - t) + 66 * t); alpha(c, .7, () => R(c, px, py, 2, 2, P.light)); }
 for (const s of [-1, 1]) { jet(c, x + s * 6, cy - 66, s * 26, 5, 66, P, time, .7); jet(c, x + s * 6, cy - 66, s * 26, 5, 66, P, time + .5, .7); }
 for (const s of [-1, 1]) jet(c, x + s * 10, cy - 2, s * 22, 9, 6, P, time, 1.1);
 swans(true); flowers(true);
}

/* ---------- Dibujo y tamaño ---------- */
const ART = {well: o => o.dark ? sanctumFountain : villageWell, skycrystalfount: () => crystalFount, skyfountain: () => angelFountain};
const baseObject = Z.drawExtraObject;
Z.drawExtraObject = function (c, o, time) {
 const pick = ART[o.type]; if (!pick) return baseObject ? baseObject(c, o, time) : false;
 // Si estás atrás de la fuente, se ve un poco transparente.
 const g = game(), p = g && g.player, hide = p && p.x > o.x - 10 && p.x < o.x + o.w + 10 && p.y < o.y && p.y > o.y + o.h - 110;
 const before = c.globalAlpha; if (hide) c.globalAlpha = before * .6;
 pick(o)(c, o, time); c.globalAlpha = before; return true;
};
// Las fuentes grandes ocupan más lugar. Se agrandan al final, así no cambia nada de lo que recuerdan las partidas guardadas.
// Las partidas nuevas arrancan abajo a la izquierda de la fuente, con lugar para caminar (antes quedaban pegadas al pozo).
Z.FOUNTAIN_SIZE = {village: {x: 798, y: 944, w: 74, h: 30}, sanctum: {x: 659, y: 3442, w: 70, h: 32}};
Z.FOUNTAIN_SPAWN = {x: 750, y: 988};
const baseWorld = Z.createWorld;
Z.createWorld = function () {
 const world = baseWorld.apply(this, arguments);
 for (const o of world.objects) if (o.type === 'well') Object.assign(o, Z.FOUNTAIN_SIZE[o.dark ? 'sanctum' : 'village']);
 world.spawn = {...Z.FOUNTAIN_SPAWN};
 return world;
};
// Una partida guardada al lado de una fuente chica puede caer adentro de la grande. El juego, en ese caso, te manda a la
// plaza de Palihue City; para que no pase eso, antes de cargar se corre la posición delante de la fuente, en su misma zona.
const BIG = ['well', 'skycrystalfount', 'skyfountain'];
let rects = null;
const fountains = () => rects || (rects = Z.createWorld().objects.filter(o => BIG.includes(o.type)).map(o => ({x: o.x, y: o.y, w: o.w, h: o.h})));
const P = Z.Game.prototype, baseRestore = P.restore;
P.restore = function (data, ...rest) {
 const p = data && data.player, r = 9;
 const f = p && Number.isFinite(p.x) && Number.isFinite(p.y) && fountains().find(o => p.x > o.x - r && p.x < o.x + o.w + r && p.y > o.y - r && p.y < o.y + o.h + r);
 if (f) data = {...data, player: {...p, x: Math.round(Math.max(f.x + 6, Math.min(f.x + f.w - 6, p.x))), y: f.y + f.h + 12}};
 return baseRestore.call(this, data, ...rest);
};
})();
