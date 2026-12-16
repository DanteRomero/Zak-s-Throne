/* Los dibujos de La tierra de los dioses (v2.73): el fondo de islas entre las nubes (en un lienzo propio), las cosas del
   mapa, los ángeles, los animales fantásticos, el Chansín y el Licon (también montado) y sus ataques. */
(function () {
'use strict';
const Z = window.Zak, Px = Z.Pixel, SKY = Z.SKY, VIEW = SKY.view;
const R = (c, x, y, w, h, col) => Px.rect(c, x, y, w, h, col), POLY = (c, pts, col) => Px.poly(c, pts, col);
// Px.oval no usa la escala de dibujo (Px.scale) como los rectángulos y polígonos: acá sí, así los retratos y la guardería no se desarman.
const OVAL = (c, x, y, rx, ry, col) => { const S = Px.scale; Px.oval(c, x * S, y * S, rx * S, ry * S, col); };
const LINE = (c, x0, y0, x1, y1, col, w) => Px.line(c, x0, y0, x1, y1, col, w);
const D = () => Z.Draw;
const TAU = Math.PI * 2;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const game = () => window.zakGame || Z.currentGame;

/* ---------- El fondo: cielo, nubes e islas ---------- */
const GRASS = {base: '#86c862', light: '#a2da78', dark: '#68ad4e', deep: '#579a44'};
const STONE = {base: '#e9e2d2', light: '#f7f2e6', dark: '#cdc2aa', line: '#bdb197'};
const ROCK = ['#c7a98a', '#a88f80', '#8a7a8e', '#6e6584', '#585274', '#454062'];
let skyCanvas = null;
function lerpColor(a, b, k) {
 const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), ch = s => [(pa >> s) & 255, (pb >> s) & 255];
 const out = [16, 8, 0].map(s => { const [x, y] = ch(s); return Math.round(x + (y - x) * k); });
 return '#' + out.map(v => v.toString(16).padStart(2, '0')).join('');
}
function cloud(c, x, y, size, seed, tint = '#ffffff', shade = '#dbe6f5') {
 const n = 4 + Math.floor(hash(seed, 1) * 4);
 for (let k = 0; k < n; k++) { const ox = (k - n / 2) * size * .55 + hash(seed, k + 2) * size * .3, r = size * (.45 + hash(seed, k + 9) * .4); OVAL(c, x + ox, y + 3, r * 1.1, r * .62, shade); }
 for (let k = 0; k < n; k++) { const ox = (k - n / 2) * size * .55 + hash(seed, k + 2) * size * .3, r = size * (.45 + hash(seed, k + 9) * .4); OVAL(c, x + ox, y - r * .15, r, r * .55, tint); }
}
const ISLETS = [[-470, 5130, 50], [150, 5180, 34], [1240, 5200, 42], [1930, 5170, 56], [-480, 6150, 60], [190, 6400, 40], [1210, 6420, 46], [1900, 6170, 52], [1050, 6330, 26], [330, 6300, 24], [1960, 5940, 30], [-520, 5930, 28]];
// Ruido suave: manchas de pasto, de flores y de musgo que no se repiten.
function vnoise(x, y, s) {
 const gx = Math.floor(x / s), gy = Math.floor(y / s), fx = x / s - gx, fy = y / s - gy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
 const a = hash(gx, gy), b = hash(gx + 1, gy), d = hash(gx, gy + 1), e = hash(gx + 1, gy + 1);
 return a + (b - a) * u + (d - a) * v + (a - b - d + e) * u * v;
}
// Arbustos redondos: base oscura, cuerpo y luz arriba a la izquierda. Algunos con flores.
const BUSH = [['#2c5e30', '#3f7f3a', '#5a9e48', '#7fc060'], ['#28583a', '#3a7a4a', '#529a5a', '#78bc78'], ['#335f2a', '#4a8236', '#68a446', '#92c866']];
const BLOOM = [null, ['#f2a6c8', '#ffd8ea'], ['#b08ae8', '#e0d0ff'], ['#ffffff', '#fff4c0'], ['#8fb8f0', '#d8ecff'], null];
function bushBlob(c, x, y, r, seed, bloom) {
 const P = BUSH[Math.floor(hash(seed, 1) * BUSH.length)];
 OVAL(c, x, y + 1, r + 1, r * .72 + 1, P[0]); OVAL(c, x, y - 1, r, r * .7, P[1]);
 OVAL(c, x - r * .22, y - r * .28, r * .66, r * .44, P[2]); OVAL(c, x - r * .34, y - r * .42, r * .3, r * .2, P[3]);
 for (let k = 0; k < r * .9; k++) { const a = hash(seed, k + 3) * TAU, d = hash(seed, k + 7) * r * .8; R(c, x + Math.cos(a) * d, y - 1 + Math.sin(a) * d * .6, 1, 1, hash(k, seed) > .5 ? P[0] : P[3]); }
 if (bloom) for (let k = 0; k < r * .7; k++) { const a = hash(seed, k + 21) * TAU, d = hash(seed, k + 31) * r * .75, fx = x + Math.cos(a) * d, fy = y - 2 + Math.sin(a) * d * .55; R(c, fx, fy, 2, 2, bloom[0]); R(c, fx, fy, 1, 1, bloom[1]); }
}
function islet(c, x, y, r, seed) {
 for (let k = 0; k < r * 1.4; k++) { const t = k / (r * 1.4), w = r * (1 - t) * (.8 + hash(seed, k) * .3); R(c, x - w, y + 4 + k, w * 2, 1, ROCK[Math.min(5, 1 + Math.floor(t * 5))]); }
 // Enredaderas que cuelgan de la islita.
 for (let k = 0; k < r / 3; k++) { const vx = x - r * .8 + hash(seed, k + 50) * r * 1.6, len = 6 + hash(k, seed) * r * .8; for (let y2 = 0; y2 < len; y2 += 2) R(c, vx, y + 4 + y2, 1, 2, y2 % 4 ? '#3f7f3a' : '#5a9e48'); if (hash(seed, k + 70) > .6) R(c, vx - 1, y + 4 + len, 2, 2, hash(seed, k) > .5 ? '#f2a6c8' : '#c9b6f2'); }
 OVAL(c, x, y + 3, r + 1, r * .42 + 1, '#9a7a56'); OVAL(c, x, y, r, r * .42, GRASS.base); OVAL(c, x - r * .2, y - r * .1, r * .6, r * .22, GRASS.light);
 for (let k = 0; k < r / 2; k++) { const a = k / (r / 2) * TAU, bx = x + Math.cos(a) * r * .88, by = y + Math.sin(a) * r * .36; if (Math.sin(a) > -.2) bushBlob(c, bx, by, 3 + hash(seed, k) * 3, seed * 7 + k, hash(k, seed) > .7 ? BLOOM[1 + (k % 3)] : null); }
 if (r > 36) {
  tree(c, {x: x - 11, y: y - 8, w: 22, h: 8, variant: Math.floor(hash(seed, 3) * 3), size: .8}, 0);
  if (r > 48) tree(c, {x: x + r * .35 - 11, y: y - 2, w: 22, h: 8, variant: Math.floor(hash(seed, 4) * 3), size: .6}, 0);
  waterfallFrom(c, x + r * .3, y + r * .3, 60 + r, 6, seed);
 } else if (r > 26) tree(c, {x: x - 11, y: y - 6, w: 22, h: 8, variant: Math.floor(hash(seed, 3) * 3), size: .55}, 0);
}
function cliff(c, e, seed) {
 const deep = e.ry * 1.25 + 30;
 for (let x = Math.floor(e.x - e.rx); x < e.x + e.rx; x += 2) {
  const dx = (x + 1 - e.x) / e.rx, edge = e.y + e.ry * Math.sqrt(Math.max(0, 1 - dx * dx)), cone = Math.pow(Math.max(0, 1 - Math.abs(dx)), .9);
  const depth = deep * cone * (.82 + hash(seed, Math.floor(x / 6)) * .3) + 8, light = dx < -.2 ? 0 : dx > .3 ? 2 : 1;
  for (let y = 0; y < depth; y += 2) {
   const t = y / depth, band = Math.min(5, Math.floor(t * 4.5 + light * .5 + (hash(x, Math.floor((edge + y) / 7)) > .8 ? 1 : 0)));
   R(c, x, edge - 2 + y, 2, 2, ROCK[band]);
   // Grietas y bloques de piedra.
   if (hash(Math.floor(x / 10), Math.floor((edge + y) / 9)) > .9 && y % 8 === 0) R(c, x, edge - 2 + y, 2, 1, ROCK[Math.min(5, band + 1)]);
  }
  // Musgo que chorrea del borde.
  const moss = 3 + vnoise(x, seed, 18) * 12 * (1 - t0(dx));
  for (let y = 0; y < moss; y += 2) R(c, x, edge - 2 + y, 2, 2, y > moss - 3 ? '#6aa84e' : y > moss * .5 ? '#3f7f3a' : '#4f9440');
  // Enredaderas largas, con hojas y alguna flor en la punta.
  if (hash(seed, x) > .8) {
   const len = 10 + hash(x, seed) * Math.min(70, depth * .8);
   for (let y = 0; y < len; y += 2) { R(c, x, edge + y, 1, 2, '#3a7036'); if (y % 6 === 0) R(c, x + (y % 12 ? 1 : -2), edge + y, 2, 2, y % 12 ? '#5aa048' : '#78bc5c'); }
   if (hash(seed + 3, x) > .5) { const col = ['#f2a6c8', '#c9b6f2', '#ffffff', '#ffe48a'][Math.floor(hash(x, 9) * 4)]; R(c, x - 1, edge + len, 3, 2, col); R(c, x, edge + len + 2, 1, 1, col); }
  }
  // Algún cristal que asoma de la roca.
  if (hash(seed + 11, x) > .985) { const cy = edge + 12 + hash(x, 4) * depth * .4, col = CRYSTAL[Math.floor(hash(x, 5) * 3)]; POLY(c, [[x - 3, cy], [x, cy - 9], [x + 3, cy]], col[0]); R(c, x, cy - 7, 1, 5, col[2]); }
 }
}
const t0 = d => Math.min(1, Math.max(0, Math.abs(d) - .7) * 3);
const GRASS_TONES = ['#4a8e3e', '#5ea44a', '#72b854', '#84c860', '#9cd872'];
function islandTop(c, e, seed) {
 OVAL(c, e.x, e.y + 6, e.rx, e.ry, '#b48c5c'); OVAL(c, e.x, e.y + 3, e.rx, e.ry, '#8a6a44');
 OVAL(c, e.x, e.y, e.rx, e.ry, GRASS.base);
 // Pasto con manchas: más claro arriba a la izquierda, más oscuro en los bordes.
 for (let y = Math.floor(e.y - e.ry); y < e.y + e.ry; y += 2) for (let x = Math.floor(e.x - e.rx); x < e.x + e.rx; x += 2) {
  const dx = (x + 1 - e.x) / e.rx, dy = (y + 1 - e.y) / e.ry, r2 = dx * dx + dy * dy; if (r2 > 1) continue;
  const v = vnoise(x, y, 52) * .55 + vnoise(x + 300, y, 16) * .35 + hash(x, y) * .1 - dx * .06 - dy * .1 - Math.max(0, r2 - .75) * .8;
  R(c, x, y, 2, 2, GRASS_TONES[Math.max(0, Math.min(4, Math.floor(v * 5.4 - .4)))]);
 }
 const count = Math.round(e.rx * e.ry / 28);
 for (let k = 0; k < count; k++) {
  const a = hash(seed, k) * TAU, d = Math.sqrt(hash(seed + 1, k)) * .96, x = Math.round(e.x + Math.cos(a) * e.rx * d), y = Math.round(e.y + Math.sin(a) * e.ry * d), h = hash(k, seed + 2);
  if (Z.skyOnPath(x, y)) continue;
  if (h < .4) { R(c, x, y, 1, 3, '#3f7f3a'); R(c, x + 2, y - 1, 1, 4, '#4a8e3e'); R(c, x + 4, y, 1, 3, '#3f7f3a'); R(c, x + 2, y - 1, 1, 1, '#a6dc7e'); }
  else if (h < .7) R(c, x, y, 3, 1, '#a6dc7e');
  else if (vnoise(x, y, 40) > .55) { const col = ['#ffffff', '#f6b6d0', '#ffe48a', '#c9b6f2', '#8fc8f0'][k % 5]; R(c, x, y, 2, 2, col); R(c, x + 1, y + 2, 1, 2, '#3f7f3a'); R(c, x + 3, y + 1, 2, 2, col); }
 }
}
function stairs(c, s) {
 R(c, s.x - 4, s.y, s.w + 8, s.h, '#a99c84'); R(c, s.x, s.y, s.w, s.h, STONE.base);
 for (let y = s.y; y < s.y + s.h; y += 6) { R(c, s.x, y, s.w, 1, STONE.light); R(c, s.x, y + 5, s.w, 1, STONE.line); }
 for (const x of [s.x - 6, s.x + s.w + 2]) { R(c, x, s.y - 4, 4, s.h + 4, '#d8cfbd'); R(c, x, s.y - 4, 4, 2, '#f7f2e6'); }
}
function bridge(c, s) {
 R(c, s.x, s.y + s.h, s.w, 6, '#00000022');
 R(c, s.x, s.y + 4, s.w, s.h - 8, '#c8a070');
 for (let x = s.x; x < s.x + s.w; x += 6) { R(c, x, s.y + 4, 1, s.h - 8, '#a07a4e'); R(c, x + 2, s.y + 6 + (x % 12 ? 4 : 10), 2, 1, '#dab68a'); }
 for (const y of [s.y, s.y + s.h - 4]) { R(c, s.x, y, s.w, 3, '#8a6440'); R(c, s.x, y, s.w, 1, '#b8915e'); for (let x = s.x; x <= s.x + s.w - 3; x += 20) { R(c, x, y - 6, 3, 9, '#7a5634'); R(c, x, y - 7, 3, 1, '#e9c45a'); } }
 for (let x = s.x + 4; x < s.x + s.w; x += 14) { R(c, x, s.y + s.h + 2, 1, 6 + (x % 3) * 3, '#5f9a4a'); }
}
function paths(c) {
 const step = 4, on = (x, y) => Z.skyGround(x, y) && Z.skyOnPath(x, y);
 for (let y = VIEW.y; y < VIEW.y + VIEW.h; y += step) for (let x = VIEW.x; x < VIEW.x + VIEW.w; x += step) {
  if (!on(x + 2, y + 2)) {
   // Al costado del camino: un cordón de piedra y, más afuera, un borde de matas y flores con huecos.
   if (!Z.skyGround(x + 2, y + 2)) continue;
   const near = d => on(x + 2 + d, y + 2) || on(x + 2 - d, y + 2) || on(x + 2, y + 2 + d) || on(x + 2, y + 2 - d);
   if (near(4)) { R(c, x, y, step, step, '#b9ab8e'); R(c, x, y, step, 1, '#d8ccb2'); continue; }
   if (near(12) && vnoise(x, y, 26) > .42) { const h = hash(x, y); R(c, x, y, step, step, h > .7 ? '#3f7f3a' : '#4f9440'); if (h > .55) R(c, x + 1, y, 2, 1, '#78bc5c'); if (h > .93) R(c, x + 1, y + 1, 2, 2, ['#f2a6c8', '#ffffff', '#c9b6f2', '#ffe48a'][Math.floor(hash(y, x) * 4)]); }
   continue;
  }
  const tx = Math.floor(x / 12), ty = Math.floor(y / 8), odd = ty % 2 ? 6 : 0, grout = (((x + odd) % 12) + 12) % 12 < step || ((y % 8) + 8) % 8 < step / 2;
  R(c, x, y, step, step, grout ? STONE.line : hash(Math.floor((x + odd) / 12), ty) > .7 ? STONE.dark : hash(tx, ty + 5) > .85 ? STONE.light : STONE.base);
  // Pastito entre las piedras.
  if (grout && hash(x * 3, y) > .9) R(c, x, y, 2, 1, '#78bc5c');
  if (!on(x + 2, y + 6)) R(c, x, y + step - 1, step, 1, '#a99c84');
 }
}
function pond(c, p) {
 OVAL(c, p.x, p.y + 2, p.rx + 6, p.ry + 5, '#cfc6b0'); OVAL(c, p.x, p.y, p.rx + 5, p.ry + 4, STONE.base); OVAL(c, p.x, p.y, p.rx + 1, p.ry + 1, '#4f97cf');
 OVAL(c, p.x, p.y + 2, p.rx, p.ry - 1, '#6cb4e6'); OVAL(c, p.x - p.rx * .2, p.y + 3, p.rx * .6, p.ry * .45, '#86c6ef');
 for (let k = 0; k < 6; k++) R(c, p.x - p.rx * .6 + hash(p.x, k) * p.rx * 1.2, p.y - p.ry * .4 + hash(p.y, k) * p.ry * .9, 6, 1, '#d8f0ff');
 for (let k = 0; k < 3; k++) { const x = p.x - p.rx * .5 + hash(k, p.x) * p.rx, y = p.y + hash(k, p.y) * p.ry * .5; OVAL(c, x, y, 4, 2, '#5fae52'); R(c, x, y - 2, 2, 2, '#f6b6d0'); }
}
function waterfall(c, x, top, len, w, seed) {
 for (let y = 0; y < len; y += 2) { const k = y / len, ww = w * (1 + k * .5); R(c, x - ww / 2, top + y, ww, 2, k > .75 ? lerpColor('#8fd0f4', '#eaf6ff', (k - .75) * 4) : '#8fd0f4'); }
 for (let k = 0; k < w; k += 3) { const off = hash(seed, k) * len * .5; R(c, x - w / 2 + k, top + off, 1, len * .4, '#e6f6ff'); }
 cloud(c, x, top + len, w * 1.1, seed, '#ffffff', '#e2eefa');
}
const waterfallFrom = (c, x, top, len, w, seed) => waterfall(c, x, top, len, w, seed);
// Arbustos en todo el borde de cada isla, salvo donde llegan caminos, escaleras y puentes o se junta con otra isla.
function rimBushes(c) {
 const list = [], nearStep = (x, y) => SKY.steps.some(r => x > r.x - 22 && x < r.x + r.w + 22 && y > r.y - 26 && y < r.y + r.h + 26);
 for (const e of SKY.islands) {
  const n = Math.round(Math.PI * (e.rx + e.ry) / 8);
  for (let k = 0; k < n; k++) {
   const a = (k + hash(e.x, k) * .5) / n * TAU, rr = .93 + hash(k, e.y) * .05, x = e.x + Math.cos(a) * e.rx * rr, y = e.y + Math.sin(a) * e.ry * rr;
   if (SKY.islands.some(o => o !== e && ((x - o.x) / (o.rx - 6)) ** 2 + ((y - o.y) / (o.ry - 6)) ** 2 < 1.15)) continue;
   if (nearStep(x, y) || [0, 10, 20, -10, -20].some(d => Z.skyOnPath(x + d, y) || Z.skyOnPath(x, y + d))) continue;
   list.push([x, y, 6 + hash(e.x + k, 3) * 7, e.x * 13 + k]);
  }
 }
 list.sort((a, b) => a[1] - b[1]);
 for (const [x, y, r, seed] of list) bushBlob(c, x, y, r, seed, hash(seed, 9) > .72 ? BLOOM[1 + Math.floor(hash(seed, 8) * 4)] : null);
}
/* ---------- El castillo de los dioses: enorme, no entra entero en la pantalla ---------- */
// Se pinta en el fondo (una sola vez). El cuerpo principal está arriba de la isla de la puerta; las alas se pierden entre
// las nubes a los costados, más pálidas por la distancia. Las torres grandes siguen para arriba, fuera de la vista.
const CW = {wall: '#eeeaf6', light: '#ffffff', shade: '#cfc6e2', deep: '#b4aacb', line: '#dcd4ea', roof: '#4f56b8', roofLight: '#7f86e6', roofDark: '#353a8a', glass: '#5a64c8', glassLight: '#a8c0ff', dark: '#2c2a40'};
const CG = {base: '#e9c45a', light: '#fff0a8', dark: '#b08a2e'};
function cWindow(c, x, y, w, h, lit) {
 R(c, x - 1, y + w / 2, w + 2, h - w / 2 + 1, CG.dark); OVAL(c, x + w / 2, y + w / 2, w / 2 + 1, w / 2 + 1, CG.dark);
 R(c, x, y + w / 2, w, h - w / 2, CW.glass); OVAL(c, x + w / 2, y + w / 2, w / 2, w / 2, CW.glass);
 R(c, x + 1, y + w / 2, Math.max(1, w * .3), h - w / 2 - 1, lit ? '#fff0b0' : CW.glassLight); if (w > 7) R(c, x + w / 2, y + 2, 1, h - 2, CG.base);
 R(c, x - 2, y + h, w + 4, 2, CW.deep);
}
function cIvy(c, x, bottom, len, seed) {
 for (let y = 0; y < len; y += 2) { const sway = Math.round(Math.sin(y * .2 + seed) * 2); R(c, x + sway, bottom - y, 1, 2, '#3a7036'); if (y % 4 === 0) R(c, x + sway + (y % 8 ? 1 : -2), bottom - y, 2, 2, y % 8 ? '#5aa048' : '#78bc5c'); if (y % 18 === 9 && hash(seed, y) > .5) R(c, x + sway - 1, bottom - y, 2, 2, hash(y, seed) > .5 ? '#f2a6c8' : '#c9b6f2'); }
}
function cBanner(c, x, y, w, len) {
 R(c, x - 2, y - 2, w + 4, 3, CG.base); R(c, x, y, w, len, '#6a4ab0'); R(c, x, y, 2, len, '#8a6ad0'); R(c, x + w - 2, y, 2, len, '#4a3090');
 POLY(c, [[x, y + len], [x + w / 2, y + len + w * .6], [x + w, y + len]], '#6a4ab0');
 R(c, x + 1, y + 3, w - 2, 1, CG.base); R(c, x + 1, y + len - 3, w - 2, 1, CG.base);
 const cx = x + w / 2, cy = y + len * .4; OVAL(c, cx, cy, w * .22, w * .22, CG.light); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k - 1) * .6; LINE(c, cx + Math.cos(a) * w * .25, cy + Math.sin(a) * w * .25, cx + Math.cos(a) * w * .42, cy + Math.sin(a) * w * .42, CG.base); }
}
function cTower(c, x, base, w, h, seed, opts = {}) {
 const top = base - h;
 R(c, x, top, w, h, CW.wall); R(c, x, top, Math.max(2, Math.round(w * .14)), h, CW.light); R(c, x + w - Math.round(w * .2), top, Math.round(w * .2), h, CW.shade); R(c, x + w - 2, top, 2, h, CW.deep);
 for (let y = base - 8; y > top; y -= 10) { R(c, x + 2, y, w - 4, 1, CW.line); for (let j = ((y / 10) & 1) * 9 + 4; j < w - 4; j += 18) R(c, x + j, y - 9, 1, 9, CW.line); }
 // Anillos dorados con almenitas.
 for (let y = base - 80; y > top + 24; y -= 110) { R(c, x - 4, y, w + 8, 6, CG.base); R(c, x - 4, y, w + 8, 1, CG.light); R(c, x - 4, y + 5, w + 8, 1, CG.dark); for (let k = x - 4; k < x + w + 4; k += 8) { R(c, k, y - 5, 5, 5, CW.wall); R(c, k, y - 5, 5, 1, CW.light); } }
 // Ventanas en filas: una sola en las finitas, dos o tres en las anchas.
 const ww = Math.max(6, Math.min(12, Math.round(w * .16))), cols = w > 90 ? 3 : w > 50 ? 2 : 1;
 for (let y = base - 44, row = 0; y > top + 30; y -= 55, row++) for (let k = 0; k < cols; k++) { const wx = x + (k + 1) * w / (cols + 1) - ww / 2; cWindow(c, wx, y - ww * 2, ww, ww * 2.4, hash(seed + k, row) > .7); }
 if (opts.roof !== false) {
  R(c, x - 5, top - 4, w + 10, 5, CG.base); R(c, x - 5, top - 4, w + 10, 1, CG.light);
  const rh = w * 1.8;
  POLY(c, [[x - 6, top - 3], [x + w / 2, top - rh], [x + w + 6, top - 3]], CW.roof); POLY(c, [[x - 3, top - 4], [x + w / 2, top - rh], [x + w / 2 - 3, top - 4]], CW.roofLight); POLY(c, [[x + w * .75, top - 4], [x + w / 2, top - rh], [x + w + 6, top - 3]], CW.roofDark);
  for (let k = 1; k < 5; k++) { const yy = top - 3 - rh * k / 5, half = (w / 2 + 6) * (1 - k / 5); R(c, x + w / 2 - half, yy, half * 2, 1, CW.roofDark); }
  R(c, x + w / 2 - 1, top - rh - 14, 2, 14, CG.base); OVAL(c, x + w / 2, top - rh - 15, 3, 3, CG.light);
 }
 if (opts.banner) cBanner(c, x + w / 2 - opts.banner / 2, base - h * .55, opts.banner, opts.banner * 3.4);
 for (let k = 0; k < Math.max(1, w / 30); k++) cIvy(c, x + 3 + hash(seed, k + 40) * (w - 6), base, 20 + hash(k, seed) * Math.min(110, h * .5), seed + k);
}
function cWall(c, x0, x1, top, base, seed) {
 R(c, x0, top, x1 - x0, base - top, CW.wall); R(c, x0, top, x1 - x0, 3, CW.light); R(c, x0, base - 8, x1 - x0, 8, CW.shade);
 for (let y = base - 10; y > top + 4; y -= 10) { R(c, x0, y, x1 - x0, 1, CW.line); for (let j = x0 + ((y / 10) & 1) * 10 + 4; j < x1; j += 20) R(c, j, y - 9, 1, 9, CW.line); }
 for (let k = x0; k < x1 - 4; k += 12) { R(c, k, top - 9, 8, 9, CW.wall); R(c, k, top - 9, 8, 1, CW.light); R(c, k + 7, top - 9, 1, 9, CW.shade); }
 R(c, x0, top + 10, x1 - x0, 4, CG.base); R(c, x0, top + 10, x1 - x0, 1, CG.light);
 for (let k = x0 + 24; k < x1 - 20; k += 34) cWindow(c, k, top + 26, 8, 22, hash(seed, k) > .75);
 // Pilastras con capitel dorado.
 for (let k = x0 + 6; k < x1; k += 68) { R(c, k, top + 14, 8, base - top - 14, CW.shade); R(c, k, top + 14, 3, base - top - 14, CW.light); R(c, k - 2, top + 14, 12, 4, CG.base); }
 for (let k = 0; k < (x1 - x0) / 26; k++) cIvy(c, x0 + hash(seed, k) * (x1 - x0), base, 14 + hash(k, seed) * (base - top) * .8, seed + k);
}
// Las alas de lejos: se pintan en un lienzo aparte y se aclaran con el color del cielo.
function castleWings(c) {
 const top = VIEW.y, H = 620, cv = document.createElement('canvas'); cv.width = VIEW.w; cv.height = H;
 const t = cv.getContext('2d'); t.imageSmoothingEnabled = false; t.translate(-VIEW.x, -top);
 const B = 5400;
 cWall(t, -560, 320, B - 190, B, 11); cWall(t, 1080, 2000, B - 190, B, 12);
 const towers = [[-540, 70, 520, 1], [-420, 44, 330, 1], [-330, 90, 640, 0], [-190, 48, 380, 1], [-80, 64, 470, 1], [40, 40, 300, 1], [150, 76, 560, 0], [250, 46, 360, 1],
  [1100, 46, 360, 1], [1180, 76, 560, 0], [1300, 40, 300, 1], [1380, 64, 470, 1], [1490, 48, 380, 1], [1590, 90, 640, 0], [1730, 44, 330, 1], [1820, 70, 520, 1], [1930, 50, 400, 1]];
 for (const [x, w, h, roof] of towers) cTower(t, x, B, w, h, x, {roof: !!roof});
 // Puentes que unen las alas con el cuerpo principal.
 for (const [x0, x1] of [[260, 330], [1070, 1140]]) { R(t, x0, B - 250, x1 - x0, 26, CW.wall); R(t, x0, B - 250, x1 - x0, 3, CW.light); for (let k = x0; k < x1; k += 14) { OVAL(t, k + 7, B - 222, 6, 5, CW.shade); } }
 t.globalCompositeOperation = 'source-atop'; t.fillStyle = 'rgba(196,214,244,.45)'; t.fillRect(VIEW.x, top, VIEW.w, H);
 c.drawImage(cv, VIEW.x, top);
 // Un banco de nubes tapa donde terminan.
 for (let k = 0; k < 34; k++) cloud(c, VIEW.x + k * (VIEW.w / 33) + hash(k, 61) * 40, B - 10 + hash(k, 62) * 30, 40 + hash(k, 63) * 30, 300 + k, '#f6f8ff', '#dfe6f6');
}
// La base de piedra del castillo: baja por detrás de la isla de la puerta.
function castlePlinth(c) {
 const x0 = 290, x1 = 1110, top = 5112, stone = 5172, cx = SKY.gate.x;
 // Una terraza de piedra corta y, debajo, roca que se afina como la de las islas, con musgo y enredaderas.
 for (let x = x0; x < x1; x += 2) {
  const dx = (x - cx) / ((x1 - x0) / 2), depth = 30 + 230 * Math.max(0, 1 - Math.abs(dx)) ** .75 * (.82 + hash(x >> 3, 5) * .3), light = dx < -.2 ? 0 : dx > .3 ? 2 : 1;
  for (let y = 0; y < depth; y += 2) R(c, x, stone + y, 2, 2, ROCK[Math.min(5, Math.floor(y / depth * 4.5 + light * .5 + (hash(x, Math.floor((stone + y) / 7)) > .82 ? 1 : 0)))]);
  const moss = 3 + vnoise(x, 7, 18) * 10; for (let y = 0; y < moss; y += 2) R(c, x, stone + y, 2, 2, y > moss - 3 ? '#6aa84e' : '#3f7f3a');
  if (hash(x, 71) > .86) { const len = 12 + hash(x, 4) * Math.min(80, depth * .7); for (let y = 0; y < len; y += 2) { R(c, x, stone + y, 1, 2, '#3a7036'); if (y % 6 === 0) R(c, x + (y % 12 ? 1 : -2), stone + y, 2, 2, '#5aa048'); } }
 }
 R(c, x0, top, x1 - x0, stone - top, CW.shade); R(c, x0, top, x1 - x0, 3, CW.light); R(c, x0, stone - 4, x1 - x0, 4, CW.deep);
 for (let y = top + 12; y < stone - 4; y += 12) { R(c, x0, y, x1 - x0, 1, CW.deep); for (let j = x0 + ((y / 12) & 1) * 12 + 6; j < x1; j += 24) R(c, j, y - 11, 1, 11, CW.deep); }
 for (let k = x0 + 10; k < x1; k += 40) { R(c, k, top - 8, 6, 8, CW.wall); R(c, k - 1, top - 10, 8, 2, CG.base); }
}
function castleFront(c) {
 const B = 5132, cx = SKY.gate.x;
 // Torres gigantes de las puntas y agujas que sí se ven enteras.
 cTower(c, 296, B + 10, 96, 520, 21, {roof: false, banner: 26}); cTower(c, 1008, B + 10, 96, 520, 22, {roof: false, banner: 26});
 cTower(c, 400, B, 40, 190, 23); cTower(c, 960, B, 40, 190, 24);
 cWall(c, 330, 1070, B - 120, B, 25);
 cTower(c, 452, B, 64, 330, 26, {roof: false, banner: 18}); cTower(c, 884, B, 64, 330, 27, {roof: false, banner: 18});
 // El torreón del medio: sigue para arriba hasta perderse.
 const kx = cx - 130, kw = 260, ktop = VIEW.y - 200;
 R(c, kx, ktop, kw, B - ktop, CW.wall); R(c, kx, ktop, 5, B - ktop, CW.light); R(c, kx + kw - 14, ktop, 14, B - ktop, CW.shade); R(c, kx + kw - 3, ktop, 3, B - ktop, CW.deep);
 for (let y = B - 8; y > ktop; y -= 10) { R(c, kx + 5, y, kw - 19, 1, CW.line); for (let j = kx + ((y / 10) & 1) * 11 + 6; j < kx + kw - 14; j += 22) R(c, j, y - 9, 1, 9, CW.line); }
 for (const y of [B - 128, B - 214]) { R(c, kx - 6, y, kw + 12, 7, CG.base); R(c, kx - 6, y, kw + 12, 1, CG.light); R(c, kx - 6, y + 6, kw + 12, 1, CG.dark); }
 // Columnas adosadas y ventanales altos a los costados del rosetón.
 for (const px of [kx + 18, kx + 62, kx + kw - 76, kx + kw - 32]) { R(c, px, ktop, 12, B - ktop, CW.shade); R(c, px, ktop, 4, B - ktop, CW.light); R(c, px - 2, B - 128, 16, 7, CG.light); }
 for (const wx of [kx + 36, kx + kw - 54]) { cWindow(c, wx, B - 120, 18, 74, false); cWindow(c, wx, B - 206, 18, 66, true); }
 // El rosetón.
 const ry = B - 152; OVAL(c, cx, ry, 34, 34, CG.dark); OVAL(c, cx, ry, 31, 31, CG.base); OVAL(c, cx, ry, 28, 28, CW.dark);
 const COLS = ['#8a6ae0', '#6ab0f0', '#f0c060', '#e07ab0'];
 for (let k = 0; k < 12; k++) { const a0 = k * TAU / 12, a1 = (k + 1) * TAU / 12; POLY(c, [[cx, ry], [cx + Math.cos(a0) * 27, ry + Math.sin(a0) * 27], [cx + Math.cos((a0 + a1) / 2) * 28, ry + Math.sin((a0 + a1) / 2) * 28], [cx + Math.cos(a1) * 27, ry + Math.sin(a1) * 27]], COLS[k % 4]); LINE(c, cx, ry, cx + Math.cos(a0) * 28, ry + Math.sin(a0) * 28, CG.base); }
 for (let k = 0; k < 12; k++) { const a = (k + .5) * TAU / 12; OVAL(c, cx + Math.cos(a) * 18, ry + Math.sin(a) * 18, 3, 3, CG.base); OVAL(c, cx + Math.cos(a) * 18, ry + Math.sin(a) * 18, 1.5, 1.5, '#fff6d0'); }
 OVAL(c, cx, ry, 9, 9, CG.base); OVAL(c, cx, ry, 6, 6, '#fff6d0');
 // El gran arco de la entrada: dorado, con la luz de adentro (la puerta se dibuja encima).
 const ax0 = cx - 54, ax1 = cx + 54, atop = B - 100;
 for (const px of [ax0, ax1 - 14]) { R(c, px, atop + 36, 14, B - atop - 36, CW.shade); R(c, px, atop + 36, 4, B - atop - 36, CW.light); R(c, px - 2, atop + 36, 18, 5, CG.base); }
 POLY(c, [[ax0, atop + 40], [cx, atop - 10], [ax1, atop + 40], [ax1 - 14, atop + 40], [cx, atop + 6], [ax0 + 14, atop + 40]], CG.base); LINE(c, ax0 + 2, atop + 38, cx, atop - 7, CG.light);
 POLY(c, [[ax0 + 14, B], [ax0 + 14, atop + 40], [cx, atop + 6], [ax1 - 14, atop + 40], [ax1 - 14, B]], CW.dark);
 c.globalAlpha = .35; POLY(c, [[ax0 + 20, B], [ax0 + 20, atop + 42], [cx, atop + 14], [ax1 - 20, atop + 42], [ax1 - 20, B]], '#fff3c0'); c.globalAlpha = 1;
 for (let k = 0; k < 7; k++) { const t = k / 6, x = ax0 + 7 + (cx - ax0 - 7) * t * 2 * (t < .5 ? 1 : 0) + (t >= .5 ? (cx + (ax1 - 7 - cx) * (t - .5) * 2) : 0), y = t < .5 ? atop + 38 - 46 * t * 2 : atop - 8 + 46 * (t - .5) * 2; R(c, x - 2, y - 2, 4, 4, CG.light); }
 cBanner(c, kx + 2, B - 300, 22, 80); cBanner(c, kx + kw - 24, B - 300, 22, 80);
 for (let k = 0; k < 8; k++) cIvy(c, kx + 8 + hash(k, 91) * (kw - 16), B, 30 + hash(91, k) * 120, 90 + k);
}
function paintSky() {
 const cv = document.createElement('canvas'); cv.width = VIEW.w; cv.height = VIEW.h;
 const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; const before = Px.scale; Px.scale = 1;
 c.save(); c.translate(-VIEW.x, -VIEW.y);
 // Cielo: celeste arriba, lila y rosado abajo, en franjas con el borde punteado.
 const TOP = '#86c3ee', MID = '#b9d8f4', LOW = '#ecd4ee', bands = 18;
 for (let b = 0; b < bands; b++) {
  const k = b / (bands - 1), col = k < .5 ? lerpColor(TOP, MID, k * 2) : lerpColor(MID, LOW, (k - .5) * 2), y0 = VIEW.y + Math.floor(VIEW.h * b / bands), h = Math.ceil(VIEW.h / bands) + 1;
  c.fillStyle = col; c.fillRect(VIEW.x, y0, VIEW.w, h);
  if (b) for (let x = VIEW.x; x < VIEW.x + VIEW.w; x += 4) if ((x / 4) % 2) R(c, x, y0 - 2, 2, 2, col);
 }
 // Nubes de lejos, después las islitas que flotan.
 let seed = 1;
 for (let k = 0; k < 70; k++, seed++) cloud(c, VIEW.x + hash(seed, 3) * VIEW.w, VIEW.y + hash(seed, 4) * VIEW.h, 22 + hash(seed, 5) * 40, seed, '#f3f8ff', '#d6e3f6');
 castleWings(c);
 // Rayos de luz que bajan desde atrás del castillo.
 c.globalAlpha = .09;
 for (let k = 0; k < 9; k++) { const a = -1.05 + k * .26, w = .07 + hash(k, 3) * .06, top = {x: SKY.gate.x, y: VIEW.y - 60}, L = 1300; POLY(c, [[top.x, top.y], [top.x + Math.sin(a - w) * L, top.y + Math.cos(a - w) * L], [top.x + Math.sin(a + w) * L, top.y + Math.cos(a + w) * L]], '#fffbe6'); }
 c.globalAlpha = 1;
 ISLETS.forEach(([x, y, r], i) => islet(c, x, y, r, i + 40));
 castlePlinth(c);
 // Las islas: de atrás para adelante.
 const islands = SKY.islands.slice().sort((a, b) => a.y - b.y);
 for (const e of islands) { cliff(c, e, e.x + e.y); islandTop(c, e, e.x * 3 + e.y); }
 castleFront(c);
 // Cascadas: del borde de las islas al vacío.
 const fall = (x, e, len, w) => { const dx = (x - e.x) / e.rx, edge = e.y + e.ry * Math.sqrt(1 - dx * dx); waterfall(c, x, edge - 4, len, w, x); };
 const by = id => SKY.islands.find(e => e.id === id);
 fall(400, by('low'), 240, 16); fall(1000, by('low'), 220, 14); fall(-300, by('left'), 260, 14); fall(1740, by('right'), 230, 12); fall(340, by('mid'), 150, 10); fall(1080, by('mid'), 160, 10);
 fall(-60, by('left'), 200, 10); fall(1460, by('right'), 210, 10); fall(560, by('top'), 90, 8); fall(860, by('top'), 100, 8); fall(1880, by('right'), 140, 8); fall(-440, by('left'), 150, 8);
 for (const s of SKY.steps) (s.kind === 'stairs' ? stairs : bridge)(c, s);
 paths(c);
 rimBushes(c);
 for (const p of SKY.ponds) pond(c, p);
 // Arroyitos de las lagunas a las cascadas.
 for (const [x0, y0, x1] of [[400, 6010, 400], [1000, 6015, 1000], [-300, 5790, -300], [1740, 5795, 1740]]) {
  const e = SKY.islands.find(i => Math.abs(i.x - x1) < i.rx && y0 > i.y - i.ry && y0 < i.y + i.ry + 40), dx = (x1 - e.x) / e.rx, edge = e.y + e.ry * Math.sqrt(1 - dx * dx);
  for (let y = y0; y < edge - 2; y += 2) { R(c, x0 - 4, y, 8, 2, '#6cb4e6'); if (y % 6 === 0) R(c, x0 - 2, y, 2, 1, '#d8f0ff'); }
 }
 // Nubes de adelante, abajo de todo.
 for (let k = 0; k < 40; k++, seed++) cloud(c, VIEW.x + k * (VIEW.w / 39) + hash(seed, 7) * 50, VIEW.y + VIEW.h - 40 + hash(seed, 8) * 40, 34 + hash(seed, 9) * 30, seed, '#ffffff', '#e4dcf4');
 c.restore(); Px.scale = before;
 return cv;
}
Z.paintSkyBackground = () => (skyCanvas = paintSky());
const baseFloor = Z.drawFloorExtras;
Z.drawFloorExtras = function (c, g, visible, time) {
 const m = c.getTransform(), ox = -m.e, oy = -m.f, W = c.canvas.width, H = c.canvas.height;
 if (oy + H > VIEW.y && oy < VIEW.y + VIEW.h && ox + W > VIEW.x && ox < VIEW.x + VIEW.w) {
  if (!skyCanvas) skyCanvas = paintSky();
  c.fillStyle = '#ecd4ee'; c.fillRect(ox, oy, W, H);
  const sx = Math.max(0, ox - VIEW.x), sy = Math.max(0, oy - VIEW.y), w = Math.min(W, VIEW.w - sx), h = Math.min(H, VIEW.h - sy);
  if (w > 0 && h > 0) c.drawImage(skyCanvas, sx, sy, w, h, VIEW.x + sx, VIEW.y + sy, w, h);
  // Brillitos que suben de las nubes.
  for (let k = 0; k < 24; k++) { const f = (time * .05 + hash(k, 2)) % 1, x = ox + hash(k, 1) * W, y = oy + H - f * H; if (k % 3 === 0) R(c, x, y, 1, 1, '#ffffffcc'); }
 }
 return baseFloor ? baseFloor.apply(this, arguments) : undefined;
};
// Siempre de día: una luz tibia y dorada, más fuerte cerca de los faroles y los cristales.
const baseLight = Z.drawIndoorLight;
Z.drawIndoorLight = function (c, g, ox, oy, W, H, time) {
 if (!Z.isSky(g.biome)) return baseLight ? baseLight.apply(this, arguments) : undefined;
 Px.shade(c, W / 2, H / 2, W, H, [[Math.min(W, H) * .45, 0], [Math.max(W, H) * .8, .18]], '#7b6aa8');
 for (const o of g.world.objects) {
  if (o.x + o.w < ox - 60 || o.x > ox + W + 60 || o.y < oy - 80 || o.y > oy + H + 60) continue;
  const x = o.x - ox + o.w / 2, y = o.y - oy;
  if (o.type === 'skylamp') Px.glow(c, x, y - 22, 26, '#ffe6a0', .35 + Math.sin(time * 3 + o.x) * .04);
  else if (o.type === 'skybrazier') Px.glow(c, x, y - 18, 40, '#9fd8ff', .4 + Math.sin(time * 8 + o.x) * .05);
  else if (o.type === 'skycrystalfount') Px.glow(c, x, y - 20, 70, '#c69bff', .38 + Math.sin(time * 2) * .05);
  else if (o.type === 'skyfountain') Px.glow(c, x, y - 18, 56, '#8ff0e0', .3);
  else if (o.type === 'skycrystal') Px.glow(c, x, y - 4, 18, ['#c69bff', '#8ff0e0', '#ffb3d8'][o.variant % 3], .3);
  else if (o.type === 'skyportal') Px.glow(c, x, y + 10, 44, '#aef0ff', .45 + Math.sin(time * 4) * .08);
  else if (o.type === 'skydoor') Px.glow(c, x, y - 8, 60, '#ffe08a', .3 + Math.sin(time * 1.5) * .06);
 }
};

/* ---------- Las cosas del mapa ---------- */
const GOLD = {base: '#e9c45a', light: '#fff0a8', dark: '#b08a2e'}, ROOF = [['#4f74c8', '#7a9ce6', '#36549a'], ['#5a86d6', '#86aef0', '#3a609e'], ['#6a7ed8', '#98a6f0', '#4a58a8']];
const WALL = {base: '#f2ede2', shade: '#d6ccb8', light: '#ffffff'};
function tower(c, x, base, w, h, roof) {
 R(c, x, base - h, w, h, WALL.base); R(c, x, base - h, 2, h, WALL.light); R(c, x + w - 3, base - h, 3, h, WALL.shade);
 for (let y = base - h + 10; y < base - 10; y += 18) { R(c, x + w / 2 - 3, y, 6, 9, '#3a4a7a'); R(c, x + w / 2 - 3, y, 6, 1, GOLD.base); R(c, x + w / 2 - 1, y + 2, 2, 3, '#8fb0f0'); }
 R(c, x - 2, base - h - 3, w + 4, 4, GOLD.base); R(c, x - 2, base - h - 3, w + 4, 1, GOLD.light);
 POLY(c, [[x - 4, base - h - 3], [x + w / 2, base - h - w * 1.3], [x + w + 4, base - h - 3]], roof[0]); POLY(c, [[x - 2, base - h - 4], [x + w / 2, base - h - w * 1.3], [x + w / 2 - 2, base - h - 4]], roof[1]);
 R(c, x + w / 2 - 1, base - h - w * 1.3 - 8, 2, 8, GOLD.base); R(c, x + w / 2 - 2, base - h - w * 1.3 - 10, 4, 3, GOLD.light);
}
// El castillo está pintado en el fondo (castleFront). Este objeto es la pared que no se cruza: solo suma los destellos del rosetón.
function castle(c, o, time) {
 const cx = SKY.gate.x, ry = o.y + o.h - 152;
 for (let k = 0; k < 4; k++) { const a = time * .4 + k * TAU / 4, tw = Math.sin(time * 3 + k * 1.7); if (tw > .4) R(c, cx + Math.cos(a) * 20 - 1, ry + Math.sin(a) * 20 - 1, 2, 2, '#ffffff'); }
}
function door(c, o, time) {
 const cx = o.x + o.w / 2, base = o.y + o.h, pulse = .5 + Math.sin(time * 1.5) * .5;
 R(c, cx - 30, base - 60, 60, 60, GOLD.dark); OVAL(c, cx, base - 60, 30, 16, GOLD.dark);
 R(c, cx - 28, base - 58, 27, 58, GOLD.base); R(c, cx + 1, base - 58, 27, 58, GOLD.base); OVAL(c, cx, base - 58, 28, 14, GOLD.base);
 R(c, cx - 1, base - 72, 2, 72, GOLD.dark);
 for (const s of [-1, 1]) { R(c, cx + s * 14 - 6, base - 50, 12, 18, GOLD.light); R(c, cx + s * 14 - 5, base - 49, 10, 16, GOLD.base); R(c, cx + s * 14 - 6, base - 26, 12, 18, GOLD.light); R(c, cx + s * 14 - 5, base - 25, 10, 16, GOLD.base); R(c, cx + s * 5 - 1, base - 32, 2, 6, '#7a5a1e'); }
 // Un sol con tres rayos: los tres dioses.
 OVAL(c, cx, base - 64, 7, 7, '#fff8d0'); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k - 1) * .6; LINE(c, cx + Math.cos(a) * 8, base - 64 + Math.sin(a) * 8, cx + Math.cos(a) * 15, base - 64 + Math.sin(a) * 15, '#fff8d0', 2); }
 c.globalAlpha = .25 + pulse * .25; R(c, cx - 26, base - 56, 52, 56, '#fff8d0'); c.globalAlpha = 1;
}
function statue(c, o, time) {
 const x = o.x + o.w / 2, base = o.y + o.h, f = o.flip ? -1 : 1;
 D().shadow(c, x, base, 30, 6);
 R(c, x - 13, base - 12, 26, 12, '#cfc6b4'); R(c, x - 13, base - 12, 26, 2, '#f2ede2'); R(c, x - 15, base - 4, 30, 4, '#b8ad96');
 const M = '#f6f3ea', S = '#d8d2c4';
 POLY(c, [[x - 4, base - 40], [x - 22, base - 58], [x - 18, base - 34], [x - 6, base - 26]], S); POLY(c, [[x + 4, base - 40], [x + 22, base - 58], [x + 18, base - 34], [x + 6, base - 26]], S);
 for (let k = 0; k < 4; k++) { R(c, x - 20 + k * 3, base - 54 + k * 6, 4, 2, M); R(c, x + 16 - k * 3, base - 54 + k * 6, 4, 2, M); }
 POLY(c, [[x - 6, base - 40], [x + 6, base - 40], [x + 8, base - 12], [x - 8, base - 12]], M); R(c, x + 4, base - 40, 3, 28, S);
 R(c, x - 4, base - 50, 8, 9, M); R(c, x + 2, base - 50, 2, 9, S); OVAL(c, x, base - 55, 6, 2, GOLD.base); OVAL(c, x, base - 55, 4, 1, '#f6f3ea');
 R(c, x + f * 7, base - 62, 2, 36, '#d8d2c4'); R(c, x + f * 5, base - 34, 6, 2, GOLD.base);
}
function brazier(c, o, time) {
 const x = o.x + o.w / 2, base = o.y + o.h, fl = Math.sin(time * 9 + o.x);
 D().shadow(c, x, base, 14, 4); R(c, x - 2, base - 16, 4, 16, GOLD.dark); R(c, x - 5, base - 3, 10, 3, GOLD.dark);
 R(c, x - 7, base - 20, 14, 5, GOLD.base); R(c, x - 7, base - 20, 14, 1, GOLD.light);
 POLY(c, [[x - 6, base - 20], [x, base - 34 - fl * 2], [x + 6, base - 20]], '#7fd0ff'); POLY(c, [[x - 3, base - 20], [x, base - 29 - fl * 2], [x + 3, base - 20]], '#e6f8ff');
}
function crystalCluster(c, x, base, s, cols, time) {
 const [a, b, l] = cols, shine = Math.sin(time * 2 + x) > .7;
 POLY(c, [[x - 4 * s, base], [x - 2 * s, base - 22 * s], [x + 1 * s, base - 26 * s], [x + 4 * s, base - 20 * s], [x + 5 * s, base]], a);
 POLY(c, [[x - 1 * s, base], [x - 1 * s, base - 24 * s], [x + 1 * s, base - 26 * s], [x + 2 * s, base]], l);
 POLY(c, [[x - 10 * s, base], [x - 9 * s, base - 12 * s], [x - 6 * s, base - 14 * s], [x - 4 * s, base]], b);
 POLY(c, [[x + 5 * s, base], [x + 8 * s, base - 11 * s], [x + 10 * s, base - 9 * s], [x + 10 * s, base]], b);
 if (shine) R(c, x, base - 20 * s, 1, 3, '#ffffff');
}
const CRYSTAL = [['#9a6ae0', '#7a4ac0', '#d8b8ff'], ['#3ab8b0', '#26908a', '#a8f4ea'], ['#e070a8', '#b8508a', '#ffc4e0']];
function crystalFount(c, o, time) {
 const x = o.x + o.w / 2, base = o.y + o.h;
 OVAL(c, x, base - 8, 31, 13, '#b8ad96'); OVAL(c, x, base - 10, 30, 12, STONE.base); OVAL(c, x, base - 10, 25, 9, '#4f97cf'); OVAL(c, x, base - 9, 23, 7, '#6cb4e6');
 for (let k = 0; k < 5; k++) { const ph = (time * .8 + k * .2) % 1; c.globalAlpha = 1 - ph; OVAL(c, x, base - 10, 6 + ph * 18, (6 + ph * 18) * .38, '#d8f0ff'); c.globalAlpha = 1; OVAL(c, x, base - 10, 5 + ph * 18 - 1, (5 + ph * 18) * .38 - 1, '#6cb4e6'); }
 crystalCluster(c, x, base - 10, 1.4, CRYSTAL[0], time);
 for (let k = 0; k < 4; k++) { const ph = (time * .6 + k * .25) % 1, a = k * 1.6; R(c, x + Math.cos(a) * 10, base - 30 - ph * 20, 1, 2, '#e6d4ff'); }
}
function fountain(c, o, time) {
 const x = o.x + o.w / 2, base = o.y + o.h;
 OVAL(c, x, base - 8, 35, 14, '#b8ad96'); OVAL(c, x, base - 10, 34, 13, STONE.base); OVAL(c, x, base - 10, 29, 10, '#4f97cf'); OVAL(c, x, base - 9, 27, 8, '#6cb4e6');
 R(c, x - 4, base - 28, 8, 18, STONE.base); R(c, x + 2, base - 28, 2, 18, STONE.dark); OVAL(c, x, base - 28, 14, 5, STONE.dark); OVAL(c, x, base - 29, 13, 4, '#6cb4e6');
 crystalCluster(c, x, base - 30, .9, CRYSTAL[1], time);
 for (let k = 0; k < 6; k++) { const ph = (time * 1.2 + k / 6) % 1, s = k % 2 ? -1 : 1; R(c, x + s * (6 + ph * 14), base - 30 + ph * ph * 22 - Math.sin(ph * Math.PI) * 6, 1, 2, '#d8f0ff'); }
}
function lamp(c, o, time) {
 const x = o.x + o.w / 2, base = o.y + o.h;
 D().shadow(c, x, base, 10, 3); R(c, x - 3, base - 3, 6, 3, GOLD.dark); R(c, x - 1, base - 24, 2, 22, GOLD.dark); R(c, x - 1, base - 24, 1, 22, GOLD.base);
 R(c, x - 4, base - 31, 8, 7, GOLD.base); R(c, x - 3, base - 30, 6, 5, '#fff6c8'); R(c, x - 2, base - 34, 4, 3, GOLD.base); R(c, x, base - 36, 1, 2, GOLD.light);
}
function house(c, o, time) {
 const x = o.x, base = o.y + o.h, w = o.w, r = ROOF[o.variant % 3], wall = 30;
 D().shadow(c, x + w / 2, base, w + 6, 8);
 R(c, x + 4, base - wall, w - 8, wall, WALL.base); R(c, x + 4, base - wall, 2, wall, WALL.light); R(c, x + w - 7, base - wall, 3, wall, WALL.shade); R(c, x + 4, base - 3, w - 8, 3, WALL.shade);
 POLY(c, [[x - 2, base - wall + 1], [x + 10, base - wall - 22], [x + w - 10, base - wall - 22], [x + w + 2, base - wall + 1]], r[2]);
 POLY(c, [[x, base - wall], [x + 11, base - wall - 21], [x + w - 11, base - wall - 21], [x + w, base - wall]], r[0]);
 POLY(c, [[x + 2, base - wall - 1], [x + 12, base - wall - 20], [x + w / 2, base - wall - 20], [x + w / 2 - 6, base - wall - 1]], r[1]);
 for (let k = 0; k < 4; k++) R(c, x + 6 + k * 3, base - wall - 4 - k * 5, w - 12 - k * 6, 1, r[2]);
 R(c, x + w - 18, base - wall - 28, 6, 10, WALL.shade); R(c, x + w - 19, base - wall - 29, 8, 2, GOLD.base);
 R(c, x + w / 2 - 6, base - 16, 12, 16, '#7a5a3c'); OVAL(c, x + w / 2, base - 16, 6, 4, '#7a5a3c'); R(c, x + w / 2 - 6, base - 16, 12, 1, GOLD.base); R(c, x + w / 2 + 3, base - 9, 2, 2, GOLD.light);
 for (const wx of [x + 9, x + w - 19]) { R(c, wx, base - 22, 10, 9, GOLD.base); R(c, wx + 1, base - 21, 8, 7, '#8fb0f0'); R(c, wx + 4, base - 21, 1, 7, GOLD.base); R(c, wx + 1, base - 18, 8, 1, GOLD.base); R(c, wx, base - 13, 10, 2, '#f2a6c8'); }
}
function stall(c, o, time) {
 const x = o.x, base = o.y + o.h, w = o.w;
 D().shadow(c, x + w / 2, base, w, 6);
 for (const px of [x + 2, x + w - 5]) R(c, px, base - 38, 3, 38, '#a07a4e');
 R(c, x, base - 16, w, 16, '#c8a070'); R(c, x, base - 16, w, 2, '#e0bc88'); for (let k = x + 4; k < x + w; k += 8) R(c, k, base - 13, 1, 12, '#a07a4e');
 for (let k = 0; k < 8; k++) POLY(c, [[x - 4 + k * 9, base - 40], [x + 5 + k * 9, base - 40], [x + 5 + k * 9, base - 34], [x + .5 + k * 9, base - 31], [x - 4 + k * 9, base - 34]], k % 2 ? '#ffffff' : '#5a86d6');
 R(c, x - 4, base - 44, w + 8, 4, '#4f74c8'); R(c, x - 4, base - 44, w + 8, 1, '#86aef0');
 for (let k = 0; k < 3; k++) cloud(c, x + 10 + k * 10, base - 19, 5, k + 3);
 R(c, x + w - 18, base - 26, 8, 10, '#b8e0f0'); R(c, x + w - 18, base - 26, 8, 1, '#ffffff'); for (let k = 0; k < 3; k++) { LINE(c, x + w - 16 + k * 2, base - 26, x + w - 18 + k * 3, base - 34, k % 2 ? '#ff8a3a' : '#ffd060'); }
}
function arch(c, o, time) {
 const x = o.x, base = o.y + o.h, w = o.w;
 for (const px of [x, x + w - 4]) { R(c, px, base - 40, 4, 40, '#f2ede2'); R(c, px + 3, base - 40, 1, 40, WALL.shade); }
 for (let k = 0; k <= 20; k++) { const a = Math.PI * k / 20, ax = x + w / 2 - Math.cos(a) * (w / 2 - 2), ay = base - 40 - Math.sin(a) * 12; R(c, ax - 2, ay - 2, 4, 4, '#f2ede2'); if (k % 3 === 0) { R(c, ax - 2, ay - 4, 4, 3, '#5fae52'); R(c, ax, ay - 4, 2, 2, ['#f6b6d0', '#ffffff', '#ffe48a'][k % 3]); } }
 for (let k = 0; k < 10; k++) { const px = k < 5 ? x - 1 : x + w - 3, py = base - 36 + (k % 5) * 7; R(c, px, py, 4, 3, '#5fae52'); if (k % 2) R(c, px + 1, py, 2, 2, '#f6b6d0'); }
}
// Árboles frondosos: verde, de flores rosas, glicina violeta (con racimos que cuelgan) y verde azulado redondo.
const LEAVES = [['#2c5e30', '#3d7f3a', '#56a048', '#78c05c', '#a4dc7c'], ['#a04a78', '#cc72a0', '#e494bc', '#f4b8d4', '#ffe0ee'], ['#4a347e', '#6a4ea8', '#8a6cc8', '#ae94e4', '#dccdfc'], ['#245446', '#33705a', '#4a9270', '#68b488', '#9ad8a8']];
const CANOPY = [[0, -38, 17], [-14, -32, 12], [14, -32, 12], [-9, -48, 13], [9, -48, 13], [0, -57, 11], [-18, -42, 8], [18, -42, 8]];
function tree(c, o, time) {
 const s = o.size || 1, x = o.x + o.w / 2, base = o.y + o.h, v = (o.variant || 0) % 4, L = LEAVES[v], sway = Math.round(Math.sin(time * .9 + o.x) * 1);
 const at = (dx, dy) => [x + dx * s + (dy < -30 ? sway : 0), base + dy * s];
 D().shadow(c, x, base, 40 * s, 9 * s);
 // Tronco con raíces.
 R(c, x - 4 * s, base - 26 * s, 8 * s, 26 * s, '#6a4630'); R(c, x - 3 * s, base - 26 * s, 3 * s, 26 * s, '#8a6040'); R(c, x + 2 * s, base - 26 * s, 2 * s, 26 * s, '#553624');
 POLY(c, [[x - 4 * s, base - 6 * s], [x - 10 * s, base], [x - 2 * s, base]], '#6a4630'); POLY(c, [[x + 4 * s, base - 6 * s], [x + 10 * s, base], [x + 2 * s, base]], '#553624');
 R(c, x - 1, base - 18 * s, 1, 4 * s, '#553624');
 // Copa: primero las sombras, después el cuerpo, la luz y los brillos.
 for (const [dx, dy, r] of CANOPY) { const [cx, cy] = at(dx, dy); OVAL(c, cx, cy + 2 * s, (r + 1) * s, (r * .85 + 1) * s, L[0]); }
 for (const [dx, dy, r] of CANOPY) { const [cx, cy] = at(dx, dy); OVAL(c, cx, cy, r * s, r * .82 * s, L[1]); }
 for (const [dx, dy, r] of CANOPY) { const [cx, cy] = at(dx, dy); OVAL(c, cx - r * .2 * s, cy - r * .25 * s, r * .7 * s, r * .55 * s, L[2]); }
 for (const [dx, dy, r] of CANOPY) { const [cx, cy] = at(dx, dy); if (dy < -40 || dx < 0) OVAL(c, cx - r * .35 * s, cy - r * .4 * s, r * .35 * s, r * .25 * s, L[3]); }
 for (let k = 0; k < 26; k++) { const [cx, cy] = at(-22 + hash(o.x, k) * 44, -64 + hash(o.y, k) * 40); R(c, cx, cy, 2, 1, k % 3 ? L[4] : L[0]); }
 if (v === 2) for (let k = 0; k < 9; k++) {
  // Racimos de glicina colgando.
  const [cx, cy] = at(-20 + k * 5, -30 + hash(k, o.x) * 6), len = (6 + hash(o.x, k) * 8) * s;
  for (let y = 0; y < len; y += 2) R(c, cx - (y < len - 4 ? 1 : 0), cy + y, y < len - 4 ? 3 : 1, 2, y > len * .6 ? L[4] : L[3]);
 }
 if (v === 1) for (let k = 0; k < 4; k++) { const ph = (time * .25 + hash(o.x, k)) % 1; R(c, x - 16 * s + hash(k, o.x) * 32 * s + Math.sin(ph * 9) * 4, base - 34 * s + ph * 40 * s, 2, 1, L[3]); }
 if (v === 0 && hash(o.x, 77) > .5) for (let k = 0; k < 4; k++) { const [cx, cy] = at(-12 + hash(k, o.y) * 24, -52 + hash(o.y, k + 9) * 26); R(c, cx, cy, 2, 2, '#f2a6c8'); }
}
function bush(c, o, time) {
 const x = o.x + o.w / 2, base = o.y + o.h, s = o.size || 1, v = o.variant || 0;
 D().shadow(c, x, base, 26 * s, 5 * s);
 bushBlob(c, x - 6 * s, base - 5 * s, 6 * s, o.x * 3 + 1, BLOOM[v % BLOOM.length]); bushBlob(c, x + 6 * s, base - 5 * s, 6 * s, o.x * 3 + 2, BLOOM[v % BLOOM.length]);
 bushBlob(c, x, base - 9 * s, 8 * s, o.x * 3 + 3, BLOOM[v % BLOOM.length]);
}
function crystal(c, o, time) { const x = o.x + o.w / 2, base = o.y + o.h; D().shadow(c, x, base, 16, 4); crystalCluster(c, x, base - 1, .6, CRYSTAL[o.variant % 3], time); }
function flowers(c, o, time) {
 const x = o.x, y = o.y + o.h, cols = [['#f6b6d0', '#ffffff'], ['#ffe48a', '#ffffff'], ['#c9b6f2', '#f6b6d0'], ['#ffffff', '#8fd0f4']][o.variant % 4];
 for (let k = 0; k < 6; k++) { const fx = x + hash(o.x + k, 3) * o.w, fy = y - hash(o.y + k, 4) * o.h, sw = Math.round(Math.sin(time * 2 + fx) * .6); R(c, fx, fy - 3, 1, 4, '#5f9a4a'); R(c, fx - 1 + sw, fy - 5, 3, 2, cols[k % 2]); R(c, fx + sw, fy - 5, 1, 1, '#ffe48a'); }
}
function gazebo(c, o, time) {
 const x = o.x, base = o.y + o.h, w = o.w, cx = x + w / 2;
 OVAL(c, cx, base - 6, w / 2 + 2, 10, '#cfc6b4'); OVAL(c, cx, base - 8, w / 2, 9, STONE.base);
 for (const px of [x + 4, x + 18, x + w - 22, x + w - 8]) { R(c, px, base - 50, 5, 44, '#f6f3ea'); R(c, px + 4, base - 50, 1, 44, WALL.shade); R(c, px - 1, base - 52, 7, 3, GOLD.base); }
 R(c, x, base - 56, w, 6, '#f2ede2'); R(c, x, base - 56, w, 1, '#ffffff'); R(c, x, base - 51, w, 1, GOLD.base);
 OVAL(c, cx, base - 60, w / 2 - 2, 18, '#f2ede2'); OVAL(c, cx - 8, base - 66, w / 4, 9, '#ffffff'); R(c, x, base - 60, w, 5, '#f2ede2');
 R(c, cx - 1, base - 86, 2, 10, GOLD.base); OVAL(c, cx, base - 88, 3, 3, GOLD.light);
 for (let k = 0; k < 5; k++) { R(c, x + 6 + k * 13, base - 56, 4, 3, '#5fae52'); R(c, x + 7 + k * 13, base - 54, 2, 2, '#f6b6d0'); }
}
function trough(c, o, time) {
 const x = o.x, base = o.y + o.h, w = o.w;
 D().shadow(c, x + w / 2, base, w, 5); R(c, x, base - 10, w, 10, '#a07a4e'); R(c, x, base - 10, w, 2, '#c8a070'); R(c, x + 2, base - 9, w - 4, 3, '#6cb4e6');
 for (const px of [x + 2, x + w - 5]) R(c, px, base - 4, 3, 4, '#7a5634');
 for (let k = 0; k < 3; k++) cloud(c, x - 10 + k * 6, base - 4, 4, k + 11);
}
function orrery(c, o, time) {
 const cx = o.x + o.w / 2, base = o.y + o.h, cy = base - 58, t = time * .5;
 D().shadow(c, cx, base, o.w, 8);
 R(c, cx - 24, base - 12, 48, 12, '#cfc6b4'); R(c, cx - 24, base - 12, 48, 2, '#f2ede2'); R(c, cx - 30, base - 4, 60, 4, '#b8ad96');
 R(c, cx - 4, base - 34, 8, 22, GOLD.dark); R(c, cx - 4, base - 34, 3, 22, GOLD.base);
 c.save(); c.strokeStyle = GOLD.base; c.lineWidth = 2;
 for (let k = 0; k < 3; k++) { const a = t * (k % 2 ? -1 : 1) + k * 1.1; c.beginPath(); c.ellipse(cx, cy, 28, Math.abs(Math.cos(a)) * 28 + 2, k * .6, 0, TAU); c.stroke(); }
 c.strokeStyle = '#c69bff'; c.beginPath(); c.ellipse(cx, cy, 34, 9, -.3, 0, TAU); c.stroke(); c.restore();
 OVAL(c, cx, cy, 9, 9, '#5a74c8'); OVAL(c, cx - 2, cy - 2, 5, 5, '#8fb0f0'); R(c, cx - 2, cy - 3, 2, 2, '#ffffff');
 for (let k = 0; k < 3; k++) { const a = t * 2 + k * 2.1; R(c, cx + Math.cos(a) * 30 - 2, cy + Math.sin(a) * 8 - 2, 4, 4, ['#fff0a8', '#ffb3d8', '#8ff0e0'][k]); }
}
function perch(c, o, time) {
 const x = o.x, base = o.y + o.h, w = o.w;
 D().shadow(c, x + w / 2, base, w + 4, 6);
 POLY(c, [[x, base], [x + 4, base - 14], [x + 14, base - 20], [x + w - 6, base - 16], [x + w, base]], ROCK[3]); POLY(c, [[x + 4, base - 14], [x + 14, base - 20], [x + 20, base - 12], [x + 6, base - 8]], ROCK[1]);
 OVAL(c, x + w / 2, base - 19, 12, 4, '#a07a4e'); OVAL(c, x + w / 2, base - 20, 9, 3, '#c8a070');
 for (let k = 0; k < 3; k++) R(c, x + w / 2 - 5 + k * 4, base - 23, 3, 3, ['#ff8a3a', '#7fb0ff', '#f2ede2'][k]);
}
function portal(c, o, time) {
 const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
 OVAL(c, cx, cy, 22, 11, '#cfc6b4'); OVAL(c, cx, cy, 19, 9, '#5a8ad0');
 for (let k = 0; k < 3; k++) { const ph = (time * .7 + k / 3) % 1; c.globalAlpha = 1 - ph; c.strokeStyle = '#d8f8ff'; c.lineWidth = 1; c.beginPath(); c.ellipse(cx, cy, 4 + ph * 16, (4 + ph * 16) * .48, 0, 0, TAU); c.stroke(); }
 c.globalAlpha = 1;
 for (let k = 0; k < 6; k++) { const a = time * 1.5 + k * TAU / 6, ph = (time * .8 + k / 6) % 1; R(c, cx + Math.cos(a) * 14, cy + Math.sin(a) * 6 - ph * 20, 1, 2, '#e6faff'); }
}
function puff(c, o, time) { cloud(c, o.x + o.w / 2, o.y + o.h - 6, o.w * .42, o.x | 0); }
const OBJECTS = {skycastle: castle, skydoor: door, skystatue: statue, skybrazier: brazier, skycrystalfount: crystalFount, skylamp: lamp, skyhouse: house, skystall: stall,
 skyfountain: fountain, skyarch: arch, skytree: tree, skybush: bush, skycrystal: crystal, skyflowers: flowers, skygazebo: gazebo, skytrough: trough, skyorrery: orrery, skyperch: perch, skyportal: portal, skypuff: puff};
const SEE_THROUGH = ['skytree', 'skyhouse', 'skygazebo', 'skystatue'];
const baseObject = Z.drawExtraObject;
Z.drawExtraObject = function (c, o, time) {
 const art = OBJECTS[o.type]; if (!art) return baseObject ? baseObject(c, o, time) : false;
 const g = game(), p = g && g.player, hide = p && SEE_THROUGH.includes(o.type) && p.x > o.x - 14 && p.x < o.x + o.w + 14 && p.y < o.y + o.h && p.y > o.y + o.h - (o.type === 'skycastle' ? 220 : o.type === 'skytree' ? 80 : 60);
 const before = c.globalAlpha; if (hide) c.globalAlpha = before * .6;
 art(c, o, time); c.globalAlpha = before; return true;
};

/* ---------- Los ángeles ---------- */
function wings(c, x, y, s, time, phase = 0, col = ['#ffffff', '#e4e8f2', '#c9d0e2']) {
 const flap = Math.round(Math.sin(time * 2.2 + phase) * 2 * s);
 for (const f of [-1, 1]) {
  POLY(c, [[x + f * 3 * s, y - 20 * s], [x + f * 16 * s, y - 30 * s - flap], [x + f * 20 * s, y - 22 * s - flap], [x + f * 16 * s, y - 12 * s], [x + f * 4 * s, y - 10 * s]], col[2]);
  POLY(c, [[x + f * 3 * s, y - 20 * s], [x + f * 15 * s, y - 29 * s - flap], [x + f * 18 * s, y - 22 * s - flap], [x + f * 13 * s, y - 15 * s], [x + f * 4 * s, y - 13 * s]], col[0]);
  for (let k = 0; k < 3; k++) R(c, x + f * (8 + k * 3) * s - (f < 0 ? 2 * s : 0), y - (15 + k * 2) * s - flap * .5, 2 * s, 1, col[1]);
 }
}
function halo(c, x, y, time) { const bob = Math.round(Math.sin(time * 2) * 1); R(c, x - 5, y + bob, 10, 1, GOLD.base); R(c, x - 6, y + 1 + bob, 1, 1, GOLD.base); R(c, x + 5, y + 1 + bob, 1, 1, GOLD.base); R(c, x - 5, y + 2 + bob, 10, 1, GOLD.dark); R(c, x - 3, y + bob, 4, 1, GOLD.light); }
function taskProp(c, n, time) {
 const f = n.dir === 'left' ? -1 : 1, x = Math.round(n.x), y = Math.round(n.y);
 switch (n.task) {
  case 'feed': { R(c, x + f * 6 - 3, y - 12, 6, 6, '#a07a4e'); R(c, x + f * 6 - 3, y - 12, 6, 1, '#c8a070'); const ph = (time * .8) % 1; if (ph < .5) for (let k = 0; k < 3; k++) R(c, x + f * (10 + k * 2), y - 8 + ph * 16 + k, 1, 1, '#f2e6c4'); break; }
  case 'water': { R(c, x + f * 6 - 3, y - 12, 7, 5, '#7fb0d8'); R(c, x + f * 10, y - 13, f * 5, 1, '#7fb0d8'); const ph = (time * 1.4) % 1; for (let k = 0; k < 3; k++) R(c, x + f * (14 + k), y - 12 + ph * 10 + k * 2, 1, 2, '#bfe6ff'); break; }
  case 'brush': { const sw = Math.round(Math.sin(time * 6) * 2); R(c, x + f * 7 - 2 + sw, y - 11, 5, 2, '#a07a4e'); R(c, x + f * 7 - 2 + sw, y - 9, 5, 1, '#e8d9a8'); break; }
  case 'book': R(c, x - 6, y - 14, 12, 8, '#5a3a7a'); R(c, x - 5, y - 13, 5, 6, '#f7f2e6'); R(c, x + 1, y - 13, 4, 6, '#f7f2e6'); R(c, x, y - 14, 1, 8, '#3a2450'); break;
  case 'harp': { const hx = x + f * 9; R(c, hx - 1, y - 24, 2, 22, GOLD.base); POLY(c, [[hx, y - 24], [hx + f * 8, y - 18], [hx + f * 8, y - 4], [hx, y - 2]], GOLD.dark); for (let k = 1; k < 4; k++) R(c, hx + f * k * 2, y - 21 + k, 1, 18 - k * 2, '#fff8d0'); if (Math.sin(time * 3) > 0) { const ph = (time * .7) % 1; R(c, hx + f * 6, y - 30 - ph * 14, 2, 2, '#c69bff'); R(c, hx + f * 7, y - 34 - ph * 14, 1, 4, '#c69bff'); } break; }
  case 'sweep': { const sw = Math.round(Math.sin(time * 4) * 3); LINE(c, x + f * 4, y - 14, x + f * 9 + sw, y - 1, '#a07a4e'); R(c, x + f * 9 + sw - 3, y - 2, 7, 3, '#e8d9a8'); if (Math.sin(time * 4) > .8) R(c, x + f * 14 + sw, y - 3, 2, 1, '#ffffff'); break; }
 }
}
const NPC_DRAW = n => ({...n, kind: undefined});
function angel(c, n, time) {
 if (n.guardian) return guardian(c, n, time);
 const x = Math.round(n.x), y = Math.round(n.y), seed = (n.homeX || 0) * .01;
 D().sprite(c, '#1b2321', false, () => wings(c, x, y, 1, time, seed));
 Z.drawNpc(c, NPC_DRAW(n), time);
 halo(c, x, y - 30, time + seed);
 if (n.task) taskProp(c, n, time);
}
function guardian(c, n, time) {
 const x = Math.round(n.x), y = Math.round(n.y), S = 1.4, before = Px.scale, f = n.dir === 'left' ? -1 : 1;
 D().sprite(c, '#1b2321', false, () => wings(c, x, y, S, time, n.homeX || 0, ['#ffffff', '#f2e6c4', '#d9c79a']));
 Px.scale = before * S; Z.drawNpc(c, NPC_DRAW(n), time); Px.scale = before;
 // Armadura dorada, casco y lanza (encima del dibujo de siempre, a la misma escala).
 c.save(); c.translate(x, y); Px.scale = before * S;
 if (n.dir !== 'up') { R(c, -5, -15, 10, 6, GOLD.base); R(c, -5, -15, 10, 1, GOLD.light); R(c, -1, -14, 2, 5, GOLD.dark); R(c, -7, -16, 3, 3, GOLD.base); R(c, 4, -16, 3, 3, GOLD.base); }
 R(c, -5, -27, 10, 2, GOLD.base); R(c, -1, -30, 2, 3, GOLD.light); R(c, -2, -31, 4, 1, '#d9503f');
 R(c, f * 9, -38, 1, 38, '#8a6a3a'); POLY(c, [[f * 9 - 2, -38], [f * 9 + .5, -45], [f * 9 + 3, -38]], '#dfe6ee'); R(c, f * 9 - 2, -38, 5, 1, GOLD.base);
 Px.scale = before; c.restore();
 halo(c, x, y - 47, time);
}

/* ---------- Los animales ---------- */
const PEGASUS = {white: {coat: '#f6f4ee', shade: '#d6d2c6', light: '#ffffff', mane: '#c9b6f2'}, cream: {coat: '#f2e2c0', shade: '#d4bf92', light: '#fff4dc', mane: '#f2a6c8'}, silver: {coat: '#dfe4ec', shade: '#b8c0cc', light: '#f6f8fb', mane: '#8fb0f0'}};
function pegasus(c, n, time) {
 const coat = PEGASUS[n.coat] || PEGASUS.white, x = Math.round(n.x), y = Math.round(n.y), flap = Math.sin(time * (n.moving ? 6 : 1.6) + (n.homeX || 0));
 // Ala de plumas: cobertoras arriba y cinco plumas largas que se abren en abanico hacia atrás.
 const wing = (col, dx) => { c.save(); c.translate(x, y); if (n.faceLeft) c.scale(-1, 1); const up = Math.round(flap * 5), sx = -4 + dx, sy = -27;
  for (let i = 0; i < 5; i++) {
   const a = -Math.PI / 2 - .55 - i * .2 - flap * .1, len = 22 - i * 1.5, ex = sx - 8 + Math.cos(a) * len, ey = sy - 10 - up + Math.sin(a) * len * .9;
   POLY(c, [[sx - 6, sy - 8 - up * .5], [ex - 2, ey + 1], [ex, ey - 1], [ex + 3, ey + 2], [sx - 2, sy - 4]], i % 2 ? col[0] : col[1]);
   LINE(c, sx - 5, sy - 7 - up * .5, ex, ey, col[2]);
  }
  POLY(c, [[sx + 2, sy], [sx - 4, sy - 12 - up * .6], [sx - 14, sy - 16 - up], [sx - 16, sy - 8 - up * .5], [sx - 6, sy + 2]], col[1]);
  for (let k = 0; k < 3; k++) R(c, sx - 12 + k * 4, sy - 10 - up * .7 + k * 2, 4, 1, col[0]);
  c.restore(); };
 D().sprite(c, '#2a2a3a', false, () => wing([coat.shade, coat.coat, coat.shade], 4));
 Z.drawNpc(c, {...n, kind: 'horse', coat}, time);
 D().sprite(c, '#2a2a3a', false, () => wing([coat.coat, coat.light, coat.shade], 0));
}
function deer(c, n, time) {
 const x = Math.round(n.x), y = Math.round(n.y), seed = n.homeX || 0, step = n.moving ? Math.round(Math.sin(time * 9 + seed) * 2) : 0, cols = n.variant ? CRYSTAL[1] : CRYSTAL[0], glow = Math.sin(time * 2 + seed) > .6;
 c.save(); c.translate(x, y); D().shadow(c, 0, 0, 22, 5);
 D().sprite(c, '#2a2a3a', false, () => {
  if (n.faceLeft) c.scale(-1, 1);
  const body = '#f2ecf8', shade = '#cfc4e2';
  for (const [lx, d] of [[-8, step], [5, -step]]) R(c, lx + d, -10, 2, 10, shade);
  R(c, -11, -19, 22, 10, body); R(c, -11, -11, 22, 2, shade); R(c, -12, -18, 2, 4, '#ffffff');
  for (const [lx, d] of [[-10, -step], [7, step]]) R(c, lx + d, -10, 2, 10, body);
  POLY(c, [[6, -18], [10, -28], [14, -26], [11, -16]], body); R(c, 9, -31, 8, 6, body); R(c, 15, -28, 3, 3, body); R(c, 13, -29, 1, 1, '#4a3a7a'); R(c, 8, -33, 2, 3, shade);
  POLY(c, [[10, -31], [8, -40], [6, -46], [9, -41], [11, -34]], cols[0]); POLY(c, [[13, -31], [15, -41], [19, -46], [16, -40], [14, -33]], cols[0]);
  R(c, 7, -43, 1, 3, cols[2]); R(c, 17, -43, 1, 3, cols[2]);
  for (const [px, py] of [[-6, -17], [-1, -15], [4, -18]]) R(c, px, py, 2, 2, cols[2]);
 });
 if (glow) Px.glow(c, n.faceLeft ? -12 : 12, -40, 10, cols[2], .4);
 c.restore();
}
function phoenix(c, n, time) {
 const x = Math.round(n.x), y = Math.round(n.y), seed = n.homeX || 0, hop = n.moving ? Math.abs(Math.round(Math.sin(time * 12 + seed) * 3)) : 0, fl = Math.sin(time * 14 + seed) > 0 ? 1 : 0;
 c.save(); c.translate(x, y); D().shadow(c, 0, 0, 10, 3);
 D().sprite(c, '#3a1a10', false, () => {
  if (n.faceLeft) c.scale(-1, 1); c.translate(0, -hop);
  POLY(c, [[-4, -6], [-11, -9 - fl], [-12, -4], [-8, -3]], '#ff8a3a'); R(c, -12, -10 - fl, 2, 3, '#ffd060');
  R(c, -4, -9, 8, 6, '#e8502a'); R(c, -3, -9, 6, 2, '#ff8a3a'); R(c, -2, -5, 4, 2, '#ffd060');
  R(c, 2, -13, 5, 5, '#ff6a32'); R(c, 7, -11, 2, 1, '#ffd060'); R(c, 4, -12, 1, 1, '#2a1410'); R(c, 3, -16, 1, 3, '#ffd060'); R(c, 5, -15, 1, 2, '#ff8a3a');
  R(c, -2, -3, 1, 3, '#d9a03f'); R(c, 1, -3, 1, 3, '#d9a03f');
 });
 Px.glow(c, 0, -8, 10, '#ffb347', .3);
 c.restore();
}

/* ---------- Chansín ---------- */
// Una bestia grandota y peluda, encorvada, con alas de plumas tornasoladas (violeta y turquesa) plegadas en el lomo.
const CHANSIN = {brown: ['#c2a080', '#94765a', '#e2c8a6', '#5e4636'], cream: ['#eedcbc', '#c8b08a', '#fff4de', '#8a7458'], snow: ['#f2f2f6', '#cdd2de', '#ffffff', '#8e94a6'], rose: ['#f2d0dc', '#d2a6b8', '#fff0f6', '#9a7484']};
const CH_WING = ['#5a3aa8', '#2aa8a0', '#a88ae8', '#2a1e5a', '#86eadc'];
// Un ala de plumas: abanico de plumas largas que nacen del hombro. Plegada apunta para atrás; abierta, para arriba.
function chWing(c, sx, sy, open, flap, far) {
 const n = 6;
 for (let i = 0; i < n; i++) {
  const k = i / (n - 1), a = open ? -Math.PI / 2 - 1.1 + k * 1.15 - flap * .12 : Math.PI - .15 + k * 1.15 + flap * .04, len = (open ? 19 : 17) + Math.sin(k * Math.PI) * 6;
  const dx = Math.cos(a), dy = Math.sin(a), px = -dy, py = dx, col = far ? (i % 2 ? '#3e2a80' : '#1e7a76') : (i % 2 ? CH_WING[0] : CH_WING[1]);
  const m = [sx + dx * len * .55, sy + dy * len * .55], tip = [sx + dx * len, sy + dy * len];
  POLY(c, [[sx + px * 1.5, sy + py * 1.5], [m[0] + px * 2.6, m[1] + py * 2.6], tip, [m[0] - px * 2.6, m[1] - py * 2.6], [sx - px * 1.5, sy - py * 1.5]], col);
  if (!far) { LINE(c, sx + dx * 3, sy + dy * 3, tip[0] - dx * 2, tip[1] - dy * 2, i % 2 ? CH_WING[2] : CH_WING[4]); R(c, tip[0] - 1, tip[1] - 1, 2, 2, CH_WING[3]); }
 }
 // Plumas cortas del hombro.
 OVAL(c, sx - (open ? 1 : 4), sy - (open ? 4 : 0), 5, 4, far ? '#3e2a80' : CH_WING[0]); if (!far) { R(c, sx - 6, sy - 2, 3, 1, CH_WING[2]); R(c, sx - 3, sy - 4, 3, 1, CH_WING[4]); }
}
function chansinBody(c, n, time, coat, opts = {}) {
 const A = CHANSIN[coat] || CHANSIN.brown, seed = n.homeX || 0, step = n.moving ? Math.round(Math.sin(time * 10 + seed) * 1.5) : 0, dance = opts.dance, bounce = dance ? Math.abs(Math.round(Math.sin(time * 10) * 4)) : n.moving ? Math.abs(Math.round(Math.sin(time * 10 + seed))) : 0;
 const open = dance || opts.lunge, flap = Math.sin(time * (open ? 14 : 2) + seed), breath = Math.round(Math.sin(time * 1.6 + seed) * .6), lunge = opts.lunge ? 3 : 0;
 c.save(); c.translate(Math.round(n.x), Math.round(n.y)); D().shadow(c, 0, 0, 30, 6);
 D().sprite(c, '#2a1e1a', false, () => {
  if (!!n.faceLeft !== !!(dance && Math.sin(time * 5) > 0)) c.scale(-1, 1);
  c.translate(lunge, -bounce);
  // Ala de atrás y patas de atrás.
  chWing(c, 0, -22 + breath, open, flap, true);
  for (const [lx, d] of [[-10, step], [4, -step]]) { R(c, lx + d, -6, 6, 6, A[3]); R(c, lx + d, -1, 6, 1, '#2a1e18'); }
  // El cuerpo: una bola de pelo grande con mechones.
  OVAL(c, 0, -14 + breath, 16, 12, A[3]); OVAL(c, 0, -14 + breath, 15, 11, A[1]); OVAL(c, -1, -16 + breath, 13, 9, A[0]);
  OVAL(c, -4, -20 + breath, 8, 4, A[2]);
  for (let k = -13; k <= 12; k += 3) POLY(c, [[k, -6], [k + 3, -6], [k + 1 + (k % 2 ? 1 : 0), -2 - (Math.abs(k) % 2)]], A[1]);
  for (let k = 0; k < 14; k++) { const fx = -12 + hash(seed, k) * 22, fy = -24 + hash(k, seed) * 16 + breath; R(c, fx, fy, 1, 3, k % 3 ? A[1] : A[2]); }
  // Patas de adelante, cortas y con garritas.
  for (const [lx, d] of [[-6, -step], [7, step]]) { R(c, lx + d, -7, 6, 7, A[1]); R(c, lx + d, -7, 2, 6, A[0]); for (let q = 0; q < 3; q++) R(c, lx + d + q * 2, 0, 1, 1, '#2a1e18'); }
  // Cabeza gacha adelante: hocico claro, ojos tranquilos, orejitas y nariz.
  OVAL(c, 12, -15 + breath, 8, 7, A[3]); OVAL(c, 12, -15 + breath, 7, 6, A[0]); OVAL(c, 15, -12 + breath, 4, 3, A[2]);
  R(c, 8, -22 + breath, 3, 3, A[1]); R(c, 15, -22 + breath, 3, 3, A[1]); R(c, 9, -21 + breath, 1, 1, '#d89aa8'); R(c, 16, -21 + breath, 1, 1, '#d89aa8');
  const blink = ((time + seed * .01) % 3.6) < .14 || (dance && Math.sin(time * 5) > .3);
  R(c, 10, -17 + breath, 3, 1, A[3]); R(c, 15, -17 + breath, 2, 1, A[3]);
  if (!blink) { R(c, 10, -16 + breath, 2, 2, '#1e1410'); R(c, 15, -16 + breath, 2, 2, '#1e1410'); R(c, 10, -16 + breath, 1, 1, '#ffffff'); R(c, 15, -16 + breath, 1, 1, '#ffffff'); }
  R(c, 17, -13 + breath, 3, 2, '#3a2620'); R(c, 18, -13 + breath, 1, 1, '#7a5a50'); R(c, 15, -10 + breath, 3, 1, A[3]);
  // Ala de adelante, sobre el lomo.
  chWing(c, 2, -21 + breath, open, flap, false);
 });
 c.restore();
}
Z.NPC_ART = Object.assign(Z.NPC_ART || {}, {angel, pegasus, crystaldeer: deer, phoenixling: phoenix, chansin: (c, n, time) => chansinBody(c, n, time, n.coat)});

/* ---------- Licon ---------- */
// Un dragón con cara de pterodáctilo: pico largo, cresta para atrás, alas de membrana con las puntas de color y cola larga.
const LICON = {orange: {body: '#d8642a', shade: '#9a3a1a', light: '#f49a50', belly: '#f6c27a', crest: '#3a6ad8', crestLight: '#8fc0ff', wing: '#e8843c', web: '#a8441e', dark: '#5a2010'},
 blue: {body: '#4a7ad0', shade: '#2a4a98', light: '#86aef0', belly: '#cfe4ff', crest: '#f2a63a', crestLight: '#ffe08a', wing: '#6a94e0', web: '#2e5aa8', dark: '#1a2a58'}};
function liconBody(c, n, time, A, opts = {}) {
 const seed = n.homeX || 0, step = n.moving ? Math.round(Math.sin(time * 7 + seed) * 3) : 0, breath = Math.round(Math.sin(time * 1.8 + seed));
 const fly = opts.fly, open = fly || opts.spread, flap = fly ? Math.sin(time * 9 + seed) : Math.sin(time * 1.2 + seed) * .3, mouth = opts.beam ? 3 : 0, claw = opts.claw ? 5 : 0;
 const lift = fly ? -6 : 0;
 // Un ala: hueso del brazo hasta la muñeca, un dedo largo hasta la punta y la membrana hasta la cadera.
 const wing = (dx, near) => {
  const up = Math.round(flap * 12), S = [6 + dx, -32 + lift];
  const W = open ? [-4 + dx, -64 - up + lift] : [-2 + dx, -54 + breath + lift], T1 = open ? [-50 + dx, -60 - up * 1.2 + lift] : [-28 + dx, -44 + breath + lift];
  const T2 = open ? [-42 + dx, -38 - up * .5 + lift] : [-26 + dx, -28 + lift], H = [-10 + dx, -22 + lift];
  const mem = near ? A.wing : A.web, bone = near ? A.body : A.shade;
  POLY(c, [S, W, T1, [(T1[0] + T2[0]) / 2 + 3, (T1[1] + T2[1]) / 2 + 2], T2, [(T2[0] + H[0]) / 2, (T2[1] + H[1]) / 2 + 3], H], mem);
  if (near) {
   // Venas y el borde de atrás más oscuro, con las manchas de color de las puntas.
   for (const t of [T1, T2, [(T2[0] + H[0]) / 2, (T2[1] + H[1]) / 2]]) LINE(c, W[0], W[1], t[0], t[1], A.web);
   LINE(c, T1[0], T1[1], T2[0], T2[1], A.web); LINE(c, T2[0], T2[1], H[0], H[1], A.web);
   for (let k = 0; k < 4; k++) { const t = k / 4, x = T1[0] + (T2[0] - T1[0]) * t, y = T1[1] + (T2[1] - T1[1]) * t; R(c, x + 2, y - 1, 3, 2, A.crest); R(c, x + 2, y - 1, 1, 1, A.crestLight); }
   R(c, T1[0], T1[1] - 1, 3, 3, A.crest);
  }
  LINE(c, S[0], S[1], W[0], W[1], bone, 3); LINE(c, W[0], W[1], T1[0], T1[1], bone, 2);
  R(c, W[0] - 1, W[1] - 2, 3, 3, A.light); POLY(c, [[W[0] + 1, W[1]], [W[0] + 4, W[1] + 3], [W[0] + 1, W[1] + 2]], '#f2ede2');
 };
 wing(8, false);
 // Cola larga que se afina, con la punta en rombo.
 const tail = [[-6, -22], [-16, -20], [-26, -15 + breath], [-36, -10 + breath], [-46, -9 + breath * 2]];
 for (let k = 0; k < tail.length - 1; k++) LINE(c, tail[k][0], tail[k][1] + lift, tail[k + 1][0], tail[k + 1][1] + lift, k > 1 ? A.body : A.shade, 6 - k);
 for (let k = 0; k < tail.length - 1; k++) LINE(c, tail[k][0], tail[k][1] - 1 + lift, tail[k + 1][0], tail[k + 1][1] - 1 + lift, A.light, 1);
 const tp = tail[tail.length - 1]; POLY(c, [[tp[0] + 2, tp[1] + lift], [tp[0] - 4, tp[1] - 4 + lift], [tp[0] - 9, tp[1] + lift], [tp[0] - 4, tp[1] + 4 + lift]], A.crest);
 // Patas: muslo, canilla y pie con garras (de pie). Volando, recogidas.
 const leg = (dx, d, col) => {
  if (fly) { LINE(c, dx, -22 + lift, dx - 8, -14 + lift, col, 4); LINE(c, dx - 8, -14 + lift, dx - 14, -12 + lift, col, 2); return; }
  LINE(c, dx, -24, dx + 5 + d, -12, col, 5); LINE(c, dx + 5 + d, -12, dx + 1 + d, -3, col, 3);
  R(c, dx - 2 + d, -2, 8, 2, A.dark); for (let q = 0; q < 3; q++) R(c, dx + 4 + d + q, -1, 1, 1, '#f2ede2');
 };
 leg(-6, -step, A.shade);
 // Cuerpo, con la panza clara y púas en el lomo.
 OVAL(c, 0, -27 + lift, 13, 9, A.body); OVAL(c, 4, -23 + lift, 9, 5, A.belly); OVAL(c, -3, -32 + lift, 8, 3, A.light);
 for (let k = 0; k < 4; k++) POLY(c, [[-10 + k * 5, -34 + lift], [-8 + k * 5, -38 + lift], [-6 + k * 5, -34 + lift]], A.crest);
 leg(2, step, A.body);
 // Cuello largo y curvo.
 LINE(c, 8, -30 + lift, 12, -40 + lift + breath, A.body, 6); LINE(c, 12, -40 + lift + breath, 16, -46 + lift + breath, A.body, 5); LINE(c, 13, -30 + lift, 17, -42 + lift + breath, A.belly, 2);
 // Cabeza: cráneo, pico largo (abierto si tira el rayo), ojo y la cresta azul para atrás.
 const hy = lift + breath;
 OVAL(c, 18, -48 + hy, 6, 5, A.body);
 POLY(c, [[20, -52 + hy], [38, -48 + hy - mouth * .3], [39, -46 + hy], [22, -45 + hy]], A.body); R(c, 22, -51 + hy, 10, 1, A.light);
 POLY(c, [[21, -45 + hy], [36, -45 + hy + mouth], [22, -42 + hy]], A.shade);
 if (mouth) { for (let k = 0; k < 4; k++) R(c, 24 + k * 3, -45 + hy, 1, 1, '#fff6e0'); R(c, 36, -46 + hy, 4, 2, '#fff8d0'); Px.glow(c, 38, -46 + hy, 12, '#fff0a8', .7); }
 R(c, 19, -50 + hy, 3, 2, '#fff6c0'); R(c, 20, -50 + hy, 1, 2, '#1e1410'); R(c, 18, -52 + hy, 5, 1, A.shade); R(c, 35, -48 + hy, 1, 1, A.dark);
 POLY(c, [[17, -50 + hy], [-2, -54 + hy], [8, -55 + hy], [-4, -62 + hy], [10, -58 + hy], [4, -67 + hy], [20, -53 + hy]], A.crest);
 LINE(c, 16, -53 + hy, 0, -61 + hy, A.crestLight); LINE(c, 16, -52 + hy, 2, -54 + hy, A.crestLight);
 // Ala de adelante y, si ataca de cerca, el zarpazo.
 wing(0, true);
 if (claw) { LINE(c, 12, -26 + lift, 24 + claw, -32 + lift, A.body, 3); for (let k = 0; k < 3; k++) LINE(c, 24 + claw, -32 + lift, 29 + claw + k, -36 + k * 3 + lift, '#f2ede2'); }
}
function liconDraw(c, n, time, A, opts = {}) {
 c.save(); c.translate(Math.round(n.x), Math.round(n.y)); if (!opts.fly) D().shadow(c, 0, 0, 40, 8);
 const before = Px.scale; if (opts.scale) Px.scale = before * opts.scale;
 D().sprite(c, '#1e1626', false, () => { if (n.faceLeft) c.scale(-1, 1); liconBody(c, n, time, A, opts); });
 Px.scale = before; c.restore();
}
Z.NPC_ART.licon = (c, n, time) => liconDraw(c, n, time, LICON.blue, {spread: Math.sin(time * .4 + (n.homeX || 0)) > .9});
Z.drawLicon = (c, n, time, orange, opts) => liconDraw(c, n, time, orange ? LICON.orange : LICON.blue, opts);

/* ---------- Mascotas ---------- */
Z.PET_ART.chansin = (c, n, time, opts = {}) => {
 const g = game(), follower = !n.pet && !n.kennel && g && g.pet && g.pet.id === 'chansin';
 chansinBody(c, n, time, 'brown', {...opts, dance: follower && g.pet.dance > 0, lunge: opts.lunge});
 if (n.wild && !(g && g.ownsPet('chansin'))) { const bob = Math.round(Math.sin(time * 3) * 1); cloud(c, n.x + 14, n.y - 28 + bob, 4, 2); }
};
Z.PET_ART.licon = (c, n, time, opts = {}) => {
 const g = game(), follower = !n.pet && !n.kennel;
 if (follower && g && g.player && g.player.riding) return;
 const pet = follower && g && g.pet, beam = opts.lunge && pet && Z.PETS.licon.range;
 liconDraw(c, n, time, LICON.orange, {beam, claw: opts.lunge && !beam, spread: n.wild && Math.sin(time * .5) > .8, scale: n.kennel ? .75 : 0});
};
// En los retratos (guardería, bolsa) el Licon es muy grande: se achica.
const basePortrait = Z.drawPetPortrait;
Z.drawPetPortrait = function (canvas, id) {
 if (id !== 'licon') return basePortrait.apply(this, arguments);
 const c = canvas.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, canvas.width, canvas.height);
 const s = Math.max(1, Math.floor(Math.min(canvas.width / 30, canvas.height / 34))), before = Px.scale;
 c.save(); c.translate(Math.round(canvas.width / 2 - 2 * s), canvas.height - 3 * s); Px.scale = s * .42;
 D().sprite(c, '#1e1626', false, () => liconBody(c, {x: 0, y: 0, homeX: 0}, 0, LICON.orange, {}));
 Px.scale = before; c.restore();
};

/* ---------- Ataques, vuelos y montura ---------- */
function bolt(c, x0, y0, x1, y1, seed, width, cols) {
 const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 14)), pts = [];
 for (let k = 0; k <= n; k++) { const t = k / n, j = k && k < n ? (hash(seed, k) - .5) * 14 : 0; pts.push([x0 + (x1 - x0) * t + j, y0 + (y1 - y0) * t + j * .4]); }
 for (let k = 0; k < n; k++) { LINE(c, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], cols[0], width + 2); }
 for (let k = 0; k < n; k++) { LINE(c, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], cols[1], width); }
}
const baseEffect = Z.drawExtraEffect;
Z.drawExtraEffect = function (c, e, time, progress) {
 if (e.type === 'liconbeam') { c.globalAlpha = 1 - progress * .7; bolt(c, e.x, e.y, e.x1, e.y1, (e.seed || 0) + Math.floor(progress * 6), 1, ['#ffd86a', '#fffbe6']); Px.glow(c, e.x1, e.y1, 16, '#fff0a8', .6 * (1 - progress)); return true; }
 if (e.type === 'liconclaw') {
  const f = e.left ? -1 : 1; c.globalAlpha = 1 - progress;
  for (let k = 0; k < 3; k++) LINE(c, e.x - f * 10 + k * 4 * f, e.y - 10 + k * 2, e.x + f * 6 + k * 4 * f - progress * 4 * f, e.y + 8 + k * 2, k === 1 ? '#ffffff' : '#ffb070', 2);
  return true;
 }
 if (e.type === 'chansinring') {
  c.globalAlpha = 1 - progress; c.strokeStyle = '#7ef0a0'; c.lineWidth = 2; c.beginPath(); c.ellipse(e.x, e.y, 8 + progress * 24, (8 + progress * 24) * .45, 0, 0, TAU); c.stroke();
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + (e.seed || 0), r = 10 + progress * 16; R(c, e.x + Math.cos(a) * r - 1, e.y + Math.sin(a) * r * .45 - progress * 18 - 3, 3, 1, '#b8ffd0'); R(c, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * .45 - progress * 18 - 4, 1, 3, '#b8ffd0'); }
  return true;
 }
 return baseEffect ? baseEffect(c, e, time, progress) : false;
};
const RIDE = Z.LICON_RIDE = {lift: 18};
const baseRenderables = Z.extraRenderables;
Z.extraRenderables = function (g, visible, time) {
 const list = baseRenderables ? baseRenderables(g, visible, time) : [], p = g.player;
 for (const s of g.wingCuts || []) if (visible(s.x, s.y, 20)) list.push({y: s.y + 12, kind: 'custom', draw: c => {
  const a = s.spin; c.save(); c.translate(Math.round(s.x), Math.round(s.y));
  for (let k = 0; k < 7; k++) { const t = a + k * .35; R(c, Math.cos(t) * 7 - 1, Math.sin(t) * 4 - 1, 3, 2, k > 4 ? '#ffffff' : k > 2 ? CH_WING[2] : CH_WING[0]); }
  c.restore();
 }});
 for (const b of g.skyBolts || []) list.push({y: Math.max(b.y0, b.y1) + 40, kind: 'custom', draw: c => { const k = b.t / b.life; c.save(); c.globalAlpha = 1 - k * .6; bolt(c, b.x0, b.y0, b.x1, b.y1, b.seed + Math.floor(k * 5), 2, ['#6ab8ff', '#f2faff']); Px.glow(c, b.x1, b.y1, 22, '#bfe6ff', .7 * (1 - k)); c.restore(); }});
 for (const f of g.liconFlights || []) {
  const k = f.t / 2.6, x = f.x + f.dx * k * 260, y = f.y - k * 220 - Math.sin(k * Math.PI) * 30;
  list.push({y: f.y + 200, kind: 'custom', draw: (c, t) => { c.save(); c.globalAlpha = Math.max(0, 1 - Math.max(0, k - .6) * 2.5); liconDraw(c, {x, y, homeX: f.x, faceLeft: f.dx < 0}, t, f.orange ? LICON.orange : LICON.blue, {fly: true}); c.restore(); }});
 }
 // Montado: el Licon va abajo y el jugador, sentado arriba.
 if (p && p.riding && g.pet && g.pet.id === 'licon' && visible(p.x, p.y, 80)) {
  const face = p.dir === 'left' ? true : p.dir === 'right' ? false : !!g.rideFaceLeft; g.rideFaceLeft = face;
  list.push({y: p.y - .02, kind: 'custom', draw: (c, t) => { liconDraw(c, {x: p.x, y: p.y, homeX: 0, moving: p.moving, faceLeft: face}, t, LICON.orange, {}); c.save(); c.translate(face ? 3 : -3, -RIDE.lift); }});
  list.push({y: p.y + .02, kind: 'custom', draw: c => { c.restore(); }});
 }
 return list;
};
})();
