/* El templo sagrado (v2.70), los dibujos: el fondo de piedra y agua, las columnas, las estatuas, las puertas, el altar
   con su portal celeste, la puerta escondida de Las Entrañas y las escenas. Los jefes, las armas y sus efectos están en
   temple-sprites.js. Todo es pixel art hecho con código, sin archivos de imagen. */
(function () {
'use strict';
const Z = window.Zak, Px = Z.Pixel, T = Z.TEMPLE, S = Z.TEMPLE_SECRET;
const R = (c, x, y, w, h, col) => Px.rect(c, x, y, w, h, col), POLY = (c, pts, col) => Px.poly(c, pts, col), D = () => Z.Draw;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, hash = (...a) => Z.Draw.hash(...a);
const within = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

/* ---------- El fondo: se pinta una sola vez ---------- */
const CELL = 4, ROOMS = [T.left, T.mid, T.right, T.stairs, T.entry, T.doorLeft, T.doorRight];
const onFloor = (x, y) => ROOMS.some(r => within(r, x, y)) && !T.cuts.some(r => within(r, x, y));
// Camino de piedra: une la entrada con las tres salas. Encima nunca hay agua.
const PATHS = [{x: 1540, y: 4130, w: 80, h: 714}, {x: 1096, y: 4040, w: 960, h: 56}, {x: 1080, y: 4040, w: 60, h: 56}];
const DISCS = [{x: T.plaza.x, y: T.plaza.y, r: 104}, {x: T.altar.x, y: T.altar.y + 10, r: 96}, {x: T.statues.x, y: T.statues.y, r: 92}];
const onPath = (x, y) => PATHS.some(r => within(r, x, y)) || DISCS.some(d => Math.hypot(x - d.x, (y - d.y) / .86) < d.r) || within(T.stairs, x, y) || within(T.doorLeft, x, y) || within(T.doorRight, x, y);
// Cascadas: caen por la pared de atrás hasta los canales.
const FALLS = [{x: 1468, w: 32, y: 3750, h: 64}, {x: 1660, w: 32, y: 3750, h: 64}, {x: 846, w: 70, y: 3750, h: 66}, {x: 1204, w: 58, y: 3750, h: 64}, {x: 2244, w: 78, y: 3750, h: 66}, {x: 1428, w: 62, y: 4344, h: 68}, {x: 1670, w: 62, y: 4344, h: 68}];
const isWater = T.isWater = (x, y) => onFloor(x, y) && !onPath(x, y) && Z.onTempleWater(x, y);
let sparkles = null;
Z.paintTemple = function (c) {
 const V = T.view, cols = Math.ceil(V.w / CELL), rows = Math.ceil(V.h / CELL), kind = new Uint8Array(cols * rows), at = (q, r) => q < 0 || r < 0 || q >= cols || r >= rows ? 0 : kind[r * cols + q];
 // 1 piso, 2 camino, 3 agua, 4 piedra de borde, 5 pared de atrás (se ve de frente).
 for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const x = V.x + q * CELL + 2, y = V.y + r * CELL + 2; if (onFloor(x, y)) kind[r * cols + q] = onPath(x, y) ? 2 : isWater(x, y) ? 3 : 1; }
 const solid = kind.slice(), open = (q, r) => q >= 0 && r >= 0 && q < cols && r < rows && solid[r * cols + q] > 0;
 for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
  if (solid[r * cols + q]) continue; let near = false, below = false;
  for (let k = 1; k <= 14 && !below; k++) if (open(q, r + k)) below = true;
  const reach = 5 + Math.floor(hash(q >> 2, r >> 2, 5) * 3);
  for (let a = -reach; a <= reach && !near; a += 1) for (let b = -reach; b <= reach; b++) if (a * a + b * b <= reach * reach && open(q + a, r + b)) { near = true; break; }
  if (below) kind[r * cols + q] = 5; else if (near) kind[r * cols + q] = 4;
 }
 const px = q => V.x + q * CELL, py = r => V.y + r * CELL;
 // Piso: pasto y piedra vieja a los costados; agua con fondo claro.
 const GRASS = ['#3f6a4c', '#477653', '#51835b', '#5d9162'], STONE = ['#7a6d92', '#84769c', '#8e80a6', '#988ab0'], WATER = ['#2f86c8', '#3a95d6', '#4aa6e2', '#5fb8ec'], noise = Px.noise;
 for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
  const k = at(q, r), x = px(q), y = py(r); if (!k) continue; if (k >= 4) { R(c, x, y, CELL, CELL, '#2a2240'); continue; }
  const v = noise(x / 34, y / 34) * .6 + noise(x / 9, y / 9) * .4, list = k === 3 ? WATER : k === 1 && v > .5 ? STONE : GRASS;
  R(c, x, y, CELL, CELL, list[clamp(Math.floor(v * 4.2 - (list === STONE ? 1.2 : .4) + Px.bayer(q, r) - .5), 0, 3)]);
 }
 // Adoquines viejos donde el pasto no tapó la piedra.
 for (let y = V.y; y < V.y + V.h; y += 8) for (let n = 0, x = V.x + ((y >> 3) % 2 ? -5 : 0); x < V.x + V.w; n++) {
  const w = 9 + Math.floor(hash(n, y, 51) * 4), mx = x + w / 2, my = y + 4, q = Math.floor((mx - V.x) / CELL), r = Math.floor((my - V.y) / CELL);
  if (at(q, r) === 1 && noise(mx / 34, my / 34) * .6 + noise(mx / 9, my / 9) * .4 > .5) { const t = hash(n, y, 53); R(c, x, y, w, 8, '#584b6c'); R(c, x, y, w - 1, 7, t > .66 ? '#8c7ea2' : t > .33 ? '#7f7196' : '#73668a'); R(c, x + 1, y, w - 3, 1, '#a99bbe'); if (t > .9) R(c, x + 2, y + 4, 4, 3, '#5d9162'); }
  x += w;
 }
 // Losas del camino, cada una con luz arriba y sombra abajo.
 for (let y = V.y; y < V.y + V.h; y += 12) {
  const row = Math.floor((y - V.y) / 12); let x = V.x - (row % 2 ? 9 : 0), n = 0;
  while (x < V.x + V.w) {
   const w = 14 + Math.floor(hash(n, row, 2) * 8), mx = x + w / 2, my = y + 6;
   if (onFloor(mx, my) && onPath(mx, my)) { const t = hash(n, row, 4), base = t > .7 ? '#a598b8' : t > .35 ? '#9a8cae' : '#8e80a4'; R(c, x, y, w, 12, '#5b4e70'); R(c, x, y, w - 1, 11, base); R(c, x, y, w - 1, 1, '#c3b7d2'); R(c, x, y + 10, w - 1, 1, '#796b90'); if (t > .86) { R(c, x + 4, y + 4, 4, 1, '#7a6c92'); R(c, x + 7, y + 5, 2, 2, '#7a6c92'); } if (hash(n, row, 8) > .93) { R(c, x + 2, y + 8, 5, 3, '#5d9162'); R(c, x + 3, y + 7, 2, 1, '#79ad70'); } }
   x += w; n++;
  }
 }
 // Borde del camino y orilla del agua.
 sparkles = [];
 for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
  const k = at(q, r), x = px(q), y = py(r);
  if (k !== 3) continue;
  const up = at(q, r - 1), dn = at(q, r + 1), lf = at(q - 1, r), rt = at(q + 1, r);
  if (up && up !== 3) { R(c, x, y, 4, 2, '#4b3f62'); R(c, x, y + 2, 4, 1, '#1f5f9a'); R(c, x, y + 3, 4, 1, '#cdf1ff'); }
  if (dn && dn !== 3) { R(c, x, y + 2, 4, 1, '#dff7ff'); R(c, x, y + 3, 4, 1, '#6a5c84'); }
  if (lf && lf !== 3) { R(c, x, y, 1, 4, '#5a4c74'); R(c, x + 1, y, 1, 4, '#bfeaff'); }
  if (rt && rt !== 3) { R(c, x + 3, y, 1, 4, '#5a4c74'); R(c, x + 2, y, 1, 4, '#bfeaff'); }
  const h = hash(q, r, 11); if (h > .9) { R(c, x, y + 1, 3, 1, '#8ed6f8'); } else if (h < .05) { R(c, x, y + 1, 3, 2, '#256fae'); } else if (h > .5 && h < .507) { Px.oval(c, x + 2, y + 2, 4, 2, '#4f9a5a'); R(c, x + 2, y + 1, 2, 1, '#8fd08a'); if (h > .504) R(c, x + 1, y, 2, 2, '#f6c8e4'); }
  if (h > .965) sparkles.push([x, y, h]);
 }
 // Plantas y flores entre las piedras.
 for (let r = 2; r < rows - 2; r += 2) for (let q = 2; q < cols - 2; q += 2) {
  if (at(q, r) !== 1) continue; const h = hash(q, r, 21), x = px(q), y = py(r);
  if (h > .86) D().tuft(c, x + 2, y + 4, h > .93 ? '#8fc27a' : '#6fa765', h > .97);
  else if (h < .035) { const col = ['#f4b8e0', '#d9b8ff', '#ffe29a', '#a8ecff'][Math.floor(h * 1000) % 4]; R(c, x + 1, y + 1, 1, 3, '#4f8a55'); R(c, x, y - 1, 3, 1, col); R(c, x + 1, y - 2, 1, 3, col); R(c, x + 1, y - 1, 1, 1, '#fff6d8'); }
 }
 // Matas, helechos y cristales chicos contra los muros y las orillas.
 for (let r = 3; r < rows - 3; r++) for (let q = 3; q < cols - 3; q++) {
  if (at(q, r) !== 1) continue; let edge = 0; for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) { const k = at(q + a, r + b); if (k === 4 || k === 5) edge = 2; else if (k === 3 && !edge) edge = 1; } if (!edge) continue;
  const h = hash(q, r, 61), x = px(q), y = py(r); if (h < (edge === 2 ? .88 : .94)) continue; const t = hash(q, r, 63);
  if (t < .12) crystalShape(c, x, y + 4, t < .06 ? 1 : 0, .55);
  else { const G1 = t > .6 ? ['#23472f', '#3a7242', '#6aa853'] : ['#1f4038', '#2f6a54', '#58a078']; for (let k = 0; k < 7; k++) { const a = Math.PI + k / 6 * Math.PI, l = 8 + (k % 2) * 3; Px.line(c, x, y + 3, x + Math.cos(a) * l, y + 2 + Math.sin(a) * l * .8, G1[k % 2], 2); R(c, x + Math.cos(a) * l - 1, y + 1 + Math.sin(a) * l * .8, 2, 2, G1[2]); } if (t > .78) for (let k = 0; k < 3; k++) { const fx = x - 5 + k * 5, fy = y - 4 - (k % 2) * 4, col = ['#e58ad8', '#b58aff', '#ffd27a'][Math.floor(t * 100) % 3]; R(c, fx - 1, fy, 3, 1, col); R(c, fx, fy - 1, 1, 3, col); R(c, fx, fy, 1, 1, '#fff6d8'); } }
 }
 // Muros de piedra violeta, en bloques redondeados, con musgo y enredaderas.
 for (let r = 0; r < rows; r += 3) for (let q = -(r % 2 ? 2 : 0); q < cols; q += 4) {
  const mid = at(Math.min(cols - 1, Math.max(0, q + 2)), Math.min(rows - 1, r + 1)); if (mid !== 4 && mid !== 5) continue;
  const x = px(q), y = py(r), t = hash(q, r, 31), face = mid === 5, base = face ? ['#463a5e', '#4f426a', '#584a76'][Math.floor(t * 3)] : ['#3a3050', '#43385c', '#4d4168'][Math.floor(t * 3)];
  R(c, x, y, 16, 12, '#1d172b'); R(c, x + 1, y, 14, 11, base); R(c, x, y + 1, 16, 9, base); R(c, x + 2, y, 12, 1, face ? '#7a6a9a' : '#6f608e'); R(c, x + 1, y + 1, 1, 7, '#65567f'); R(c, x + 1, y + 10, 14, 1, '#2a2240'); R(c, x + 14, y + 2, 1, 8, '#312848');
  if (t > .8) { R(c, x + 4, y + 4, 5, 1, '#2f2646'); R(c, x + 8, y + 5, 1, 3, '#2f2646'); }
  if (hash(q, r, 33) > .72) { R(c, x + 2, y - 1, 9, 3, '#3f7048'); R(c, x + 3, y - 1, 6, 1, '#6aa35c'); R(c, x + 4, y + 2, 2, 3, '#3f7048'); R(c, x + 9, y + 1, 1, 4, '#578f52'); }
 }
 // Enredaderas que cuelgan y sombra al pie de la pared del fondo.
 for (let q = 0; q < cols; q++) for (let r = 1; r < rows; r++) {
  if (at(q, r - 1) !== 5 || ![1, 2, 3].includes(at(q, r))) continue; const x = px(q), y = py(r), h = hash(q, r, 41);
  c.globalAlpha = .3; R(c, x, y, 4, 9, '#140e22'); c.globalAlpha = .16; R(c, x, y + 9, 4, 6, '#140e22'); c.globalAlpha = 1; R(c, x, y - 3, 4, 3, '#7a6a9a'); R(c, x, y - 1, 4, 1, '#2a2240');
  if (h > .84) { const len = 12 + Math.floor(h * 100) % 26; for (let k = 0; k < len; k += 3) { const dx = Math.round(Math.sin(k * .5 + q) * 1.5); R(c, x + dx, y - 52 + k, 2, 3, k % 2 ? '#4f8a52' : '#3c6f46'); R(c, x + dx + (k % 2 ? 2 : -1), y - 51 + k, 2, 1, '#7cb56a'); } }
 }
 // Cauce de las cascadas.
 for (const f of FALLS) { R(c, f.x - 4, f.y, f.w + 8, f.h, '#241c38'); R(c, f.x, f.y, f.w, f.h, '#3f97d8'); R(c, f.x - 5, f.y - 5, f.w + 10, 7, '#5d4f7a'); R(c, f.x - 4, f.y - 5, f.w + 8, 1, '#8a7aa8'); R(c, f.x - 4, f.y - 8, 9, 4, '#4f8a52'); R(c, f.x + f.w - 6, f.y - 8, 10, 4, '#4f8a52'); }
 paintStairs(c); medallion(c, T.plaza.x, T.plaza.y, 62); altarCircle(c, T.altar.x, T.altar.y); snakeMosaic(c, T.statues.x, T.statues.y); diamond(c, 1580, 4520); diamond(c, 1580, 4700);
 bigArch(c, 1580, 3806); hoodedStatue(c, 1064, 3806); rearArch(c, 2122, 3806); for (const [x, y] of [[1400, 3800], [1760, 3800], [970, 3800], [1158, 3800], [2030, 3800], [2212, 3800], [1518, 4398], [1642, 4398]]) banner(c, x, y - 44);
 for (const [x, y, v] of [[806, 3796, 0], [1276, 3796, 1], [1344, 3796, 0], [1816, 3796, 1], [1892, 3796, 1], [2350, 3796, 0], [1388, 4396, 1], [1772, 4396, 0]]) wallCrystal(c, x, y, v);
};
function paintStairs(c) {
 const s = T.stairs; for (let y = s.y + 4; y < s.y + s.h - 2; y += 8) { const k = (y - s.y) / s.h; R(c, s.x, y, s.w, 8, '#4a3e5e'); R(c, s.x + 2, y, s.w - 4, 6, k < .5 ? '#a094b4' : '#93869f'); R(c, s.x + 2, y, s.w - 4, 1, '#d2c8de'); R(c, s.x + 2, y + 5, s.w - 4, 1, '#6d5f84'); }
 for (const x of [s.x - 2, s.x + s.w - 6]) { R(c, x, s.y - 2, 8, s.h + 4, '#3a3050'); R(c, x + 1, s.y - 2, 5, s.h + 2, '#6a5c84'); R(c, x + 1, s.y - 2, 2, s.h + 2, '#8a7ca6'); }
 // Los puentes de madera que llevan a las puertas.
 for (const d of [{x: T.doorLeft.x - 22, w: 84}, {x: T.doorRight.x - 22, w: 84}]) { const y = T.doorLeft.y + 2, h = T.doorLeft.h - 4; R(c, d.x, y, d.w, h, '#3a2a1e'); for (let x = d.x; x < d.x + d.w; x += 7) { const t = hash(x, 3, 3); R(c, x, y + 3, 6, h - 6, t > .5 ? '#9a7146' : '#8a633c'); R(c, x, y + 3, 1, h - 6, '#b98d5c'); R(c, x + 2, y + 8 + Math.floor(t * 30), 2, 1, '#5f4329'); } for (const yy of [y, y + h - 5]) { R(c, d.x - 2, yy, d.w + 4, 5, '#5a3f28'); R(c, d.x - 2, yy, d.w + 4, 1, '#c49a66'); } }
}
// Rosa de los vientos en el medio de la sala de las aguas.
function ringOf(c, x, y, r, w, color, sq = .86) { for (let k = 0; k < 120; k++) { const a = k / 120 * TAU; R(c, x + Math.cos(a) * r - w / 2, y + Math.sin(a) * r * sq - w / 2, w, w, color); } }
function disc(c, x, y, r, color, sq = .86) { Px.oval(c, x, y, r, r * sq, color); }
function medallion(c, x, y, r) {
 disc(c, x, y + 2, r + 5, '#3f3454'); disc(c, x, y, r + 4, '#6a5c84'); disc(c, x, y, r, '#b9a98c'); disc(c, x, y, r - 4, '#5b4e70'); disc(c, x, y, r - 7, '#a99bc0');
 for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; Px.line(c, x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4) * .86, x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3) * .86, '#4a3e5e'); }
 ringOf(c, x, y, r * .62, 2, '#d8b86a'); ringOf(c, x, y, r * .3, 2, '#d8b86a');
 for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, long = k % 2 ? r * .55 : r * .84, w = k % 2 ? 4 : 7, nx = -Math.sin(a) * w, ny = Math.cos(a) * w, tip = [x + Math.cos(a) * long, y + Math.sin(a) * long * .86]; POLY(c, [[x, y], [x + nx, y + ny * .86], tip], '#e8cf8a'); POLY(c, [[x, y], [x - nx, y - ny * .86], tip], '#a8843f'); }
 disc(c, x, y, 7, '#5fd0f0'); disc(c, x - 1, y - 1, 4, '#d6f7ff');
}
function altarCircle(c, x, y) {
 disc(c, x, y + 5, 74, '#2f2646'); disc(c, x, y + 2, 72, '#5d4f7a'); disc(c, x, y, 70, '#857799'); disc(c, x, y, 64, '#4a3e5e'); disc(c, x, y - 2, 62, '#9a8cb0'); disc(c, x, y - 2, 46, '#54476a'); disc(c, x, y - 3, 44, '#a699bc');
 ringOf(c, x, y - 2, 54, 2, '#6fd6ef'); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, gx = x + Math.cos(a) * 54, gy = y - 2 + Math.sin(a) * 54 * .86; R(c, gx - 2, gy - 3, 5, 6, '#3a3050'); R(c, gx - 1, gy - 2, 3, 4, '#8fe8fb'); R(c, gx, gy - 2, 1, 2, '#ffffff'); }
 ringOf(c, x, y - 3, 26, 2, '#d8b86a'); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * TAU / 3; Px.line(c, x, y - 3, x + Math.cos(a) * 26, y - 3 + Math.sin(a) * 22, '#d8b86a', 2); disc(c, x + Math.cos(a) * 36, y - 3 + Math.sin(a) * 31, 5, '#3a3050'); }
}
function snakeMosaic(c, x, y) {
 disc(c, x, y + 2, 60, '#2f2646'); disc(c, x, y, 58, '#6a5c84'); disc(c, x, y, 54, '#8577a0');
 for (let k = 0; k < 150; k++) { const t = k / 150, a = t * TAU * 2.6, r = 48 - t * 38; R(c, x + Math.cos(a) * r - 3, y + Math.sin(a) * r * .86 - 2, 6, 5, k % 8 < 4 ? '#5a3a86' : '#7a52aa'); if (k % 8 === 1) R(c, x + Math.cos(a) * r - 1, y + Math.sin(a) * r * .86 - 1, 2, 2, '#c7a4ec'); }
 R(c, x - 6, y - 5, 12, 9, '#7a52aa'); R(c, x - 4, y - 3, 2, 2, '#ffe07a'); R(c, x + 2, y - 3, 2, 2, '#ffe07a');
 for (const [a, b, d, e] of [[-40, -20, -14, -34], [18, 30, 44, 12], [-30, 30, -8, 18]]) Px.line(c, x + a, y + b, x + d, y + e, '#3a3050');
}
function diamond(c, x, y) { for (const [r, col] of [[34, '#4a3e5e'], [31, '#d8b86a'], [28, '#5b4e70'], [25, '#6fb6d8'], [17, '#d8b86a'], [14, '#5b4e70'], [11, '#e8cf8a']]) POLY(c, [[x, y - r * .86], [x + r, y], [x, y + r * .86], [x - r, y]], col); R(c, x - 2, y - 2, 4, 4, '#ffffff'); }
function pillarFront(c, x, y, h, w = 14) { R(c, x - w / 2 - 3, y - 6, w + 6, 6, '#5d4f7a'); R(c, x - w / 2 - 3, y - 6, w + 6, 1, '#a294c0'); R(c, x - w / 2, y - h, w, h - 6, '#8a7ca6'); for (let k = 0; k < w; k += 4) { R(c, x - w / 2 + k, y - h, 1, h - 6, '#5d4f7a'); R(c, x - w / 2 + k + 1, y - h, 1, h - 6, '#b3a6cc'); } R(c, x - w / 2 - 4, y - h - 5, w + 8, 6, '#6a5c88'); R(c, x - w / 2 - 4, y - h - 5, w + 8, 1, '#c3b7da'); }
// El arco iluminado del fondo, con su trono vacío.
function bigArch(c, x, y) {
 R(c, x - 46, y - 62, 92, 62, '#3a3050'); POLY(c, [[x - 46, y - 60], [x - 30, y - 76], [x + 30, y - 76], [x + 46, y - 60]], '#4d4168'); R(c, x - 30, y - 77, 60, 2, '#9a8cb8');
 R(c, x - 26, y - 46, 52, 46, '#bfefff'); Px.oval(c, x, y - 46, 26, 18, '#bfefff'); R(c, x - 18, y - 44, 36, 44, '#e6fbff'); Px.oval(c, x, y - 46, 18, 13, '#e6fbff'); R(c, x - 8, y - 40, 16, 40, '#ffffff');
 for (let k = 0; k <= 12; k++) { const a = Math.PI + k / 12 * Math.PI; R(c, x + Math.cos(a) * 29 - 3, y - 46 + Math.sin(a) * 21 - 3, 7, 7, k % 2 ? '#8a7ca6' : '#a294c0'); }
 R(c, x - 32, y - 46, 6, 46, '#8a7ca6'); R(c, x + 26, y - 46, 6, 46, '#8a7ca6'); R(c, x - 32, y - 46, 2, 46, '#b3a6cc'); R(c, x + 26, y - 46, 2, 46, '#b3a6cc');
 R(c, x - 9, y - 24, 18, 20, '#d8b86a'); R(c, x - 7, y - 22, 14, 12, '#fff0b8'); R(c, x - 11, y - 8, 22, 6, '#b8944a'); for (let k = 0; k < 3; k++) { R(c, x - 24 - k * 3, y - 4 + k * 4, 48 + k * 6, 4, k % 2 ? '#93869f' : '#a094b4'); R(c, x - 24 - k * 3, y - 4 + k * 4, 48 + k * 6, 1, '#d2c8de'); }
 pillarFront(c, x - 56, y + 2, 62); pillarFront(c, x + 56, y + 2, 62);
}
// La estatua encapuchada con alas y el orbe, en la sala del altar.
function hoodedStatue(c, x, y) {
 const A = '#8a7ca0', H = '#b3a6c4', L = '#5d4f72'; for (const s of [-1, 1]) { POLY(c, [[x + s * 8, y - 42], [x + s * 34, y - 72], [x + s * 38, y - 34], [x + s * 26, y - 14], [x + s * 10, y - 22]], L); for (let k = 0; k < 5; k++) Px.line(c, x + s * 10, y - 40 + k * 4, x + s * (34 - k * 2), y - 62 + k * 11, A, 2); }
 POLY(c, [[x - 18, y], [x - 12, y - 40], [x, y - 62], [x + 12, y - 40], [x + 18, y]], A); POLY(c, [[x - 14, y], [x - 8, y - 38], [x - 2, y - 56], [x - 4, y]], H); Px.oval(c, x, y - 48, 7, 8, '#2a2240'); R(c, x - 22, y - 8, 44, 10, L); R(c, x - 22, y - 8, 44, 1, H); R(c, x - 14, y - 30, 8, 5, H); R(c, x + 6, y - 30, 8, 5, H);
 Px.oval(c, x, y - 28, 8, 8, '#5fd6f6'); Px.oval(c, x - 1, y - 29, 5, 5, '#d8f8ff');
}
function rearArch(c, x, y) { pillarFront(c, x - 40, y + 2, 58); pillarFront(c, x + 40, y + 2, 58); R(c, x - 30, y - 44, 60, 46, '#241c38'); Px.oval(c, x, y - 44, 30, 18, '#241c38'); for (let k = 0; k <= 14; k++) { const a = Math.PI + k / 14 * Math.PI; R(c, x + Math.cos(a) * 33 - 3, y - 44 + Math.sin(a) * 21 - 3, 7, 7, k % 2 ? '#6a5c84' : '#7d6f98'); } for (let k = 0; k < 4; k++) { const bx = x - 21 + k * 14; R(c, bx - 3, y - 26, 6, 26, '#6f6684'); R(c, bx - 3, y - 33, 6, 6, '#857c9a'); R(c, bx - 2, y - 26, 2, 24, '#8f86a4'); } }
function banner(c, x, y) { R(c, x - 10, y - 3, 20, 3, '#d8b86a'); POLY(c, [[x - 8, y], [x + 8, y], [x + 8, y + 28], [x, y + 36], [x - 8, y + 28]], '#4a2a86'); POLY(c, [[x - 6, y], [x + 6, y], [x + 6, y + 26], [x, y + 33], [x - 6, y + 26]], '#6a3fb0'); ringOf(c, x, y + 14, 4, 1, '#f2cf78', 1); R(c, x, y + 7, 1, 15, '#f2cf78'); R(c, x - 5, y + 14, 11, 1, '#f2cf78'); }
function crystalShape(c, x, y, v, s = 1) { const P = v ? ['#6a35a8', '#a868e8', '#ecd2ff'] : ['#2a7fb0', '#5fd0f0', '#e2fbff']; for (const [dx, h, w] of [[-5, 12, 4], [5, 14, 4], [0, 22, 5]]) { const hh = h * s, ww = w * s; POLY(c, [[x + dx - ww, y], [x + dx - ww, y - hh * .6], [x + dx, y - hh], [x + dx + ww, y - hh * .6], [x + dx + ww, y]], P[0]); POLY(c, [[x + dx - ww + 1, y], [x + dx - ww + 1, y - hh * .6], [x + dx, y - hh + 2], [x + dx + 1, y]], P[1]); R(c, x + dx - 1, y - hh * .75, 1, hh * .5, P[2]); } }
function wallCrystal(c, x, y, v) { crystalShape(c, x, y, v, 1.1); }

/* ---------- Objetos ---------- */
function flame(c, x, y, time, seed = 0, blue = false) {
 const f = Math.floor(time * 9 + seed) % 3, h = 9 + [0, 2, 1][f]; if (!Px.mode) Px.glow(c, x, y - 4, 20 + f, blue ? '#7fe6ff' : '#ffb45a', .5);
 POLY(c, [[x - 5, y], [x - 4 + f % 2, y - h * .55], [x, y - h], [x + 4, y - h * .5], [x + 5, y]], blue ? '#3fb4e0' : '#f0852a'); POLY(c, [[x - 3, y], [x - 2, y - h * .45], [x + (f - 1), y - h * .78], [x + 3, y - 2], [x + 3, y]], blue ? '#9ff0ff' : '#ffc94a'); R(c, x - 1, y - 4, 2, 4, '#fff6d0');
}
function column(c, o, time) {
 const x = Math.round(o.x + o.w / 2), y = Math.round(o.y + o.h); D().shadow(c, x, y, 34, 8);
 R(c, x - 14, y - 8, 28, 8, '#2a2240'); R(c, x - 13, y - 8, 26, 6, '#75678f'); R(c, x - 13, y - 8, 26, 1, '#b8abd0'); R(c, x - 11, y - 12, 22, 5, '#5d4f7a'); R(c, x - 11, y - 12, 22, 1, '#a294c0');
 R(c, x - 9, y - 50, 18, 39, '#2a2240'); R(c, x - 8, y - 50, 16, 39, '#93869f'); for (const [dx, col] of [[-8, '#b8abd0'], [-4, '#6a5c84'], [-3, '#b8abd0'], [1, '#6a5c84'], [2, '#a99bc4'], [6, '#5d4f7a']]) R(c, x + dx, y - 50, dx === 6 ? 2 : 1, 39, col);
 R(c, x - 13, y - 56, 26, 7, '#2a2240'); R(c, x - 12, y - 56, 24, 5, '#8475a0'); R(c, x - 12, y - 56, 24, 1, '#d2c8e2'); R(c, x - 8, y - 61, 16, 5, '#5a4a3a'); R(c, x - 7, y - 61, 14, 1, '#d8a860');
 R(c, x - 10, y - 30, 3, 14, '#3f7048'); R(c, x - 11, y - 24, 3, 5, '#6aa35c'); R(c, x - 8, y - 18, 4, 3, '#578f52'); flame(c, x, y - 61, time, o.x, !!o.dim);
}
function crystal(c, o, time) { const x = Math.round(o.x + o.w / 2), y = Math.round(o.y + o.h); D().shadow(c, x, y, 18, 5); Px.glow(c, x, y - 10, 20, o.variant ? '#b070ff' : '#6fe0ff', .3 + Math.sin(time * 2 + o.x) * .08); crystalShape(c, x, y, o.variant); if (Math.sin(time * 1.7 + o.x * 3) > .93) { R(c, x + 1, y - 21, 1, 5, '#ffffff'); R(c, x - 1, y - 19, 5, 1, '#ffffff'); } }
// Estatuas: gente de verdad, cada una como quedó cuando Medusa la miró.
const POSES = ['shield', 'run', 'kneel', 'sword', 'cover', 'reach', 'kneel', 'shield', 'run', 'cover', 'sword', 'reach', 'cover'];
const G = {o: '#26242c', d: '#5f5f69', m: '#82838c', l: '#a9abb2', h: '#cfd1d4'};
function statueBody(c, pose, k) {
 const b = (x, y, w, h, col = G.m) => { R(c, x, y, w, h, col); R(c, x, y, 1, h, G.l); R(c, x, y, w, 1, G.l); R(c, x + w - 1, y, 1, h, G.d); };
 if (pose === 'kneel') { b(-7, -6, 13, 6); b(-5, -17, 10, 12); b(-4, -26, 8, 9); R(c, -4, -27, 8, 3, G.d); b(-9, -15, 4, 8); b(5, -18, 3, 10); R(c, -2, -22, 1, 2, G.o); R(c, 2, -22, 1, 2, G.o); return; }
 const run = pose === 'run'; if (run) { b(-8, -8, 5, 8); b(3, -9, 5, 7); b(7, -3, 4, 3); } else { b(-5, -9, 4, 9); b(1, -9, 4, 9); }
 b(-6, -21, 12, 13); R(c, -6, -11, 12, 1, G.d); b(-5, -31, 10, 10); if (k % 3 === 0) { R(c, -6, -33, 12, 4, G.d); R(c, -6, -33, 12, 1, G.l); } else if (k % 3 === 1) { R(c, -6, -33, 12, 5, G.d); R(c, -7, -30, 3, 9, G.d); R(c, 4, -30, 3, 9, G.d); } else { R(c, -5, -34, 10, 4, G.l); R(c, -7, -31, 14, 2, G.d); }
 R(c, -3, -27, 2, 2, G.o); R(c, 1, -27, 2, 2, G.o); R(c, -1, -24, 3, 2, G.o);
 if (pose === 'shield') { b(-12, -22, 8, 12, G.l); R(c, -9, -18, 2, 5, G.d); b(6, -24, 3, 9); } else if (pose === 'sword') { b(6, -30, 3, 11); R(c, 7, -46, 2, 17, G.h); R(c, 5, -31, 6, 2, G.d); b(-9, -20, 3, 9); }
 else if (pose === 'cover') { b(-8, -29, 4, 9); b(5, -29, 4, 9); R(c, -5, -28, 10, 3, G.l); } else if (pose === 'reach') { b(6, -21, 10, 3); b(-10, -23, 4, 8); } else { b(-10, -19, 4, 7); b(6, -23, 5, 4); }
}
function statue(c, o, time) {
 const x = Math.round(o.x + o.w / 2), y = Math.round(o.y + o.h), k = o.variant || 0; D().shadow(c, x, y, 26, 7); c.save(); c.translate(x, y); if (k % 2) c.scale(-1, 1);
 D().sprite(c, G.o, false, () => { R(c, -11, -3, 22, 4, G.d); R(c, -10, -3, 20, 1, G.l); c.translate(0, -3); statueBody(c, POSES[k % POSES.length], k); });
 R(c, -4, -18, 1, 4, G.o); R(c, -3, -15, 2, 1, G.o); R(c, -6, -6, 4, 2, '#4f7a50'); R(c, 2, -32, 4, 2, '#5d8a58'); c.restore();
}
// Las dos puertas: de piedra, con la reliquia tallada. Al abrirse se hunden en el piso.
function door(c, o, time) {
 const x = o.x, y = o.y, w = o.w, h = o.h, k = o.open ? (o.openedAt === undefined ? 1 : clamp((time - o.openedAt) / 1.1, 0, 1)) : 0, right = o.side === 'right';
 for (const yy of [y - 2, y + h - 4]) { R(c, x - 5, yy - 26, w + 10, 32, '#2a2240'); R(c, x - 4, yy - 25, w + 8, 29, '#6a5c84'); R(c, x - 4, yy - 25, w + 8, 2, '#b3a6cc'); R(c, x - 4, yy - 25, 2, 29, '#8a7ca6'); R(c, x - 2, yy - 18, w + 4, 2, '#4a3e5e'); R(c, x + w / 2 - 2, yy - 14, 4, 8, right ? '#5fd0f0' : '#b070ff'); }
 if (k >= 1) return; const lift = Math.round(k * (h + 6)), top = y - 22 + lift, height = h + 14 - lift; if (height <= 0) return;
 R(c, x, top, w, height, '#2a2240'); R(c, x + 1, top, w - 2, height, '#7d6f98'); R(c, x + 1, top, w - 2, 2, '#c3b7da'); R(c, x + 2, top, 2, height, '#a294c0'); R(c, x + w - 4, top, 2, height, '#554868');
 for (let yy = top + 12; yy < y + h - 12; yy += 14) R(c, x + 4, yy, w - 8, 1, '#554868');
 const cy = top + height / 2, cx = x + w / 2; if (height < 30) return; Px.oval(c, cx, cy, 11, 13, '#3a3050'); Px.oval(c, cx, cy, 9, 11, '#54476a');
 const lit = o.hasKey, A = right ? (lit ? '#8ff0ff' : '#5a8aa0') : (lit ? '#d8a8ff' : '#80609c'); if (lit) Px.glow(c, cx, cy, 22, right ? '#6fe6ff' : '#b878ff', .35 + Math.sin(time * 4) * .12);
 if (right) { POLY(c, [[cx - 6, cy - 5], [cx, cy - 8], [cx + 6, cy - 5], [cx + 5, cy + 3], [cx, cy + 8], [cx - 5, cy + 3]], A); Px.line(c, cx, cy - 6, cx, cy + 6, '#2a3a50'); Px.line(c, cx - 4, cy - 2, cx, cy + 2, '#2a3a50'); Px.line(c, cx + 4, cy - 2, cx, cy + 2, '#2a3a50'); }
 else for (let i = 0; i < 4; i++) { const ww = 11 - i * 2; R(c, cx - ww / 2, cy - 8 + i * 4, ww, 3, A); R(c, cx - ww / 2, cy - 6 + i * 4, ww, 1, '#3a2a50'); }
}
function waterWall(c, o, time) {
 if (!o.up && !(o.rise > 0)) return; const k = o.rise === undefined ? 1 : o.rise, H = Math.round(46 * k); if (H < 2) return;
 if (o.vertical) { const x = o.x + o.w / 2; for (let y = o.y; y < o.y + o.h; y += 4) { const s = Math.sin(time * 7 + y * .3), top = y + 4 - H - Math.round(s * 3); c.globalAlpha = .72; R(c, x - 6, top, 12, y + 4 - top, (y >> 2) % 3 ? '#3f9fe0' : '#5cb8ee'); c.globalAlpha = .9; R(c, x - 5, top, 10, 3, '#e2f9ff'); R(c, x - 3 + Math.round(s * 2), top + 8 + ((time * 40 + y * 7) % Math.max(1, H - 8)), 2, 6, '#bfeeff'); } }
 else for (let x = o.x; x < o.x + o.w; x += 4) { const s = Math.sin(time * 7 + x * .3), top = o.y + o.h - H - Math.round(s * 3); c.globalAlpha = .72; R(c, x, top, 4, H + Math.round(s * 3), (x >> 2) % 3 ? '#3f9fe0' : '#5cb8ee'); c.globalAlpha = .9; R(c, x, top, 4, 3, '#e2f9ff'); R(c, x + 1, top + 6 + ((time * 46 + x * 9) % Math.max(1, H - 8)), 2, 7, '#bfeeff'); }
 c.globalAlpha = 1;
}
const CYAN = '#5fd8ff';
Z.drawGodsPortal = function (c, x, y, time, k = 1) {
 c.save(); c.translate(Math.round(x), Math.round(y)); Px.glow(c, 0, -32, 66 * k, '#8fe8ff', .5); c.globalAlpha = .28 * k; for (let i = 0; i < 4; i++) { const a = time * .6 + i * TAU / 4; POLY(c, [[0, -30], [Math.cos(a) * 70, -30 + Math.sin(a) * 50], [Math.cos(a + .25) * 70, -30 + Math.sin(a + .25) * 50]], '#d8f8ff'); } c.globalAlpha = 1;
 // El mismo portal de Zak, más grande y celeste.
 const s = 1.75 * k; c.translate(0, -8); c.scale(s, s); Px.oval(c, 0, -14, 17, 25, '#1a5f94'); Px.oval(c, 0, -14, 14, 22, '#2f9ad6'); Px.oval(c, 0, -14, 9 + Math.sin(time * 3), 16, '#8fe8ff'); for (let i = 0; i < 9; i++) { const a = time * 1.6 + i * 1.9, r = 1 - (time * .4 + i / 9) % 1; R(c, Math.cos(a) * 14 * r - 1, -14 + Math.sin(a) * 21 * r - 1, 2, 2, '#ffffff'); } if (Z.drawPortal) Z.drawPortal(c, 0, 0, time, CYAN, '#f0fdff', '#1a5f94'); c.restore();
};
function altar(c, o, time) {
 const x = o.x + o.w / 2, y = o.y + o.h / 2; if (o.open) return; // El portal va aparte, en el orden de los personajes.
 Px.glow(c, x, y - 2, 26, '#7fe0f8', .22 + Math.sin(time * 2) * .08); R(c, x - 9, y - 6, 18, 8, '#3a3050'); R(c, x - 8, y - 7, 16, 7, '#8a7ca6'); R(c, x - 8, y - 7, 16, 1, '#d2c8e2'); POLY(c, [[x - 4, y - 1], [x - 4, y - 5], [x - 2, y - 7], [x + 2, y - 7], [x + 4, y - 5], [x + 4, y - 1], [x + 2, y - 1], [x + 2, y - 4], [x - 2, y - 4], [x - 2, y - 1]], '#2a2240');
}
function gate(c, o, time) {
 const x = o.x + o.w / 2, y = o.y + o.h; R(c, x - 34, y - 60, 68, 60, '#2a2240'); R(c, x - 32, y - 58, 64, 58, '#5d4f7a'); for (let k = 0; k <= 12; k++) { const a = Math.PI + k / 12 * Math.PI; R(c, x + Math.cos(a) * 27 - 3, y - 34 + Math.sin(a) * 24 - 3, 7, 7, k % 2 ? '#8a7ca6' : '#a99bc4'); } R(c, x - 30, y - 34, 7, 34, '#8a7ca6'); R(c, x + 23, y - 34, 7, 34, '#8a7ca6');
 R(c, x - 22, y - 34, 44, 34, '#120c1e'); Px.oval(c, x, y - 34, 22, 20, '#120c1e'); for (let k = 0; k < 4; k++) R(c, x - 20 + k * 3, y - 4 - k * 5, 40 - k * 6, 4, ['#8f8299', '#6f6280', '#514664', '#352c48'][k]); c.globalAlpha = .25 + Math.sin(time * 2) * .06; R(c, x - 14, y - 40, 28, 30, '#3a2a1e'); c.globalAlpha = 1;
 R(c, x - 5, y - 66, 10, 9, '#d8b86a'); R(c, x - 2, y - 64, 4, 5, '#8fe8fb'); flame(c, x - 38, y - 24, time, 1); flame(c, x + 38, y - 24, time, 2); for (const s of [-38, 38]) { R(c, x + s - 6, y - 24, 12, 4, '#5a4a3a'); R(c, x + s - 4, y - 20, 8, 20, '#6a5c84'); R(c, x + s - 4, y - 20, 2, 20, '#a294c0'); }
}
// La puerta escondida de Las Entrañas: mientras no se abre, no se ve nada raro en la pared.
function secretDoor(c, o, time, k) {
 if (k <= 0) return; const x = S.cx, y = S.y + 33; R(c, x - 24, y - 34, 48, 34, '#241a1c'); for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; R(c, x + Math.cos(a) * 20 - 3, y - 20 + Math.sin(a) * 15 - 3, 7, 7, i % 2 ? '#7a6a5c' : '#8f7f6e'); } R(c, x - 23, y - 20, 6, 20, '#7a6a5c'); R(c, x + 17, y - 20, 6, 20, '#7a6a5c');
 const open = Math.round(17 * k); c.globalAlpha = 1; R(c, x - open, y - 24, open * 2, 24, '#bff0ff'); R(c, x - open + 3, y - 20, Math.max(0, open * 2 - 6), 20, '#f2fdff'); Px.glow(c, x, y - 10, 30 + open * 2, '#a8ecff', .55 * k);
 for (const s of [-1, 1]) { const left = s < 0 ? x - 17 : x + open, w = 17 - open; if (w > 0) { R(c, left, y - 24, w, 24, '#6a5c50'); R(c, left, y - 24, w, 2, '#93836f'); } } for (let i = 0; i < 3; i++) R(c, x - 18 + i * 2, y - 2 + i, 36 - i * 4, 1, '#d8f6ff');
}

const baseObject = Z.drawExtraObject;
Z.drawExtraObject = function (c, o, time) {
 switch (o.type) {
  case 'twall': return true; case 'tcolumn': column(c, o, time); return true; case 'tcrystal': crystal(c, o, time); return true; case 'tstatue': statue(c, o, time); return true;
  case 'tdoor': door(c, o, time); return true; case 'twaterwall': waterWall(c, o, time); return true; case 'taltar': altar(c, o, time); return true; case 'tsecret': return true; // Va por encima de la pared: se dibuja con los personajes.
  case 'stairs': if (o.temple) { gate(c, o, time); return true; }
 }
 return baseObject ? baseObject(c, o, time) : false;
};

/* ---------- El agua, que se mueve ---------- */
function drawFall(c, f, time) {
 for (let k = 0; k < Math.ceil(f.w / 4); k++) { const x = f.x + k * 4, h = hash(k, f.x, 3); R(c, x, f.y, Math.min(4, f.x + f.w - x), f.h, h > .6 ? '#5cb6ee' : h > .25 ? '#4aa4e2' : '#3a92d4'); for (let n = 0; n < 2; n++) { const y = (time * (70 + h * 50) + h * 97 + n * f.h * .55) % f.h; R(c, x + (k % 2), f.y + y, 2, Math.min(10, f.h - y), h > .5 ? '#d6f5ff' : '#9fdcfa'); } }
 R(c, f.x, f.y, f.w, 2, '#e6faff'); for (let k = 0; k < Math.ceil(f.w / 5); k++) { const s = Math.sin(time * 6 + k * 1.9); R(c, f.x - 2 + k * 5, f.y + f.h - 3 - Math.round(s * 2), 6, 4, k % 2 ? '#ffffff' : '#cdf1ff'); } c.globalAlpha = .3; Px.oval(c, f.x + f.w / 2, f.y + f.h + 2, f.w * .62, 7, '#e8fbff'); c.globalAlpha = 1;
}
function ripple(c, x, y, time) { for (let k = 0; k < 2; k++) { const t = (time * 1.3 + k * .5) % 1; c.globalAlpha = (1 - t) * .7; c.strokeStyle = '#e2faff'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, 6 + t * 10, 3 + t * 5, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; }
const baseFloor = Z.drawFloorExtras;
Z.drawFloorExtras = function (c, g, visible, time) {
 if (baseFloor) baseFloor.apply(this, arguments); if (!Z.isTemple(g.biome)) return;
 for (const f of FALLS) if (visible(f.x + f.w / 2, f.y + f.h / 2, 70)) drawFall(c, f, time);
 for (const [x, y, h] of sparkles || []) { if (!visible(x, y, 4)) continue; const t = (time * .5 + h * 60) % 1; if (t > .5) continue; c.globalAlpha = Math.sin(t * 2 * Math.PI) * .9; R(c, x + Math.round(t * 8), y, 5, 1, '#f2fdff'); } c.globalAlpha = 1;
 const p = g.player; if (p && p.moving && isWater(p.x, p.y)) ripple(c, p.x, p.y, time); for (const e of g.enemies || []) if (!e.dead && e.moving && Z.isTempleBoss(e) && isWater(e.x, e.y)) ripple(c, e.x, e.y, time + .3);
 // La inundación: el agua tapa el piso de toda la sala.
 if (g.flood > 0) { const m = T.mid, C = Z.TEMPLE_BOSSES.triton.flood, k = Math.min(1, (C.time - g.flood) / .7, g.flood / .9); if (k > 0) { c.globalAlpha = .5 * k; for (let y = m.y; y < m.y + m.h; y += 8) { const cut = T.cuts.filter(r => r.x >= m.x - 1 && r.x < m.x + m.w && y >= r.y - 2 && y < r.y + r.h).reduce((w, r) => Math.max(w, r.w), 0); R(c, m.x + cut, y, m.w - cut * 2, 8, (y >> 3) % 2 ? '#3f9fe0' : '#4aaae8'); } for (let y = m.y + 6; y < m.y + m.h; y += 22) for (let x = m.x + 20; x < m.x + m.w - 30; x += 46) { if (!visible(x, y, 30)) continue; const s = Math.sin(time * 2.6 + x * .05 + y * .09); c.globalAlpha = (.45 + s * .25) * k; R(c, x + s * 10, y + s * 3, 16, 1, '#e2faff'); R(c, x + s * 10 + 4, y + s * 3 + 1, 8, 1, '#a8e4ff'); } c.globalAlpha = 1; } }
};

/* ---------- La luz ---------- */
const baseLight = Z.drawIndoorLight;
Z.drawIndoorLight = function (c, game, ox, oy, W, H, time) {
 if (!Z.isTemple(game.biome)) { if (baseLight) baseLight.apply(this, arguments); return; }
 const p = game.player, target = game.biome === 'templeright' ? 1 : 0, s = this._dark = this._dark || {v: target, t: time}; const step = clamp(time - s.t, 0, .1) / .8; s.t = time; s.v += clamp(target - s.v, -step, step);
 // Rayos de luz que bajan en diagonal, anclados al mundo.
 if (s.v < .95) { c.save(); for (let k = Math.floor((ox - 200) / 170); k <= Math.floor((ox + W + 200) / 170); k++) { const x = k * 170 + hash(k, 1, 9) * 90 - ox, a = (.05 + Math.sin(time * .5 + k) * .025) * (1 - s.v); if (a <= 0) continue; c.globalAlpha = a; c.fillStyle = '#fff6d0'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 34, 0); c.lineTo(x + 34 - H * .45, H); c.lineTo(x - 30 - H * .45, H); c.closePath(); c.fill(); } c.restore(); }
 c.fillStyle = 'rgba(150,220,255,' + (.06 * (1 - s.v)) + ')'; c.fillRect(0, 0, W, H);
 for (let k = 0; k < 26; k++) { const h = hash(k, 5, 1), t = (time * (.05 + h * .05) + h) % 1, wx = ((hash(k, 6, 2) * 900 + Math.sin(time * .5 + k) * 14 - ox) % (W + 40) + W + 40) % (W + 40) - 20, wy = ((hash(k, 7, 3) * 700 - t * 90 - oy) % (H + 40) + H + 40) % (H + 40) - 20; c.globalAlpha = Math.sin(t * Math.PI) * .6; R(c, wx, wy, k % 4 ? 1 : 2, k % 4 ? 1 : 2, s.v > .5 ? '#c79cff' : k % 3 ? '#fff3c0' : '#c8f6ff'); } c.globalAlpha = 1;
 for (const o of game.world.objects) if (o.type === 'tcolumn' && Math.abs(o.x - ox - W / 2) < W / 2 + 60 && Math.abs(o.y - oy - H / 2) < H / 2 + 90) Px.glow(c, o.x + o.w / 2 - ox, o.y - 46 - oy, 54, o.dim ? '#7a8cff' : '#ffc878', .14 + Math.sin(time * 7 + o.x) * .02);
 // La sala de Medusa: se ve bastante, pero no todo.
 if (s.v > .02) { c.fillStyle = 'rgba(24,10,48,' + (.2 * s.v) + ')'; c.fillRect(0, 0, W, H); Px.shade(c, p.x - ox, p.y - oy - 10, W, H, [[130, 0], [210, .3], [320, .62], [420, .8]], '#0a0616', s.v); }
};

/* ---------- Las escenas ---------- */
const within01 = (t, a, b) => clamp((t - a) / (b - a), 0, 1), smooth = k => k * k * (3 - 2 * k);
// Las figuras de los tres dioses, como dibujos de luz sobre la charla.
// Zaktral es la silueta de Zak: así se entiende de quién habla Don Ramón.
let zakShade = null;
function zakSilhouette() {
 if (zakShade) return zakShade; const W = 230, H = 230, base = Px.layer(W, H), out = Px.layer(W, H), o = out.getContext('2d'), paint = color => { const l = Px.layer(W, H), g = l.getContext('2d'); g.drawImage(base, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, W, H); return l; };
 Z.drawEnemyPortrait(base, 'zak', {silhouette: true, zoom: .75}); const edge = paint('#b060ff'), body = paint('#1c0b36'); for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]]) o.drawImage(edge, a, b); o.drawImage(body, 0, 0); return zakShade = out;
}
function godFigure(c, id, time) {
 if (id === 'zaktral') { const img = zakSilhouette(); Px.glow(c, 0, -62, 120, '#8a3fe0', .7); for (let k = 0; k < 14; k++) { const t = (time * .5 + k / 14) % 1, x = (hash(k, 3) - .5) * 150; c.globalAlpha *= 1; R(c, x, -t * 130, 2, 5, k % 2 ? '#b060ff' : '#5a2a96'); } c.drawImage(img, -115, -207); return; }
 const M = id === 'mera', C = M ? {robe: '#4fbf7a', light: '#a8f0b8', dark: '#2a7f56', skin: '#f6d3b5', skinD: '#d9a684', hair: '#f2c46a', hairD: '#c98f3a'} : {robe: '#b8402e', light: '#ee8a4a', dark: '#6e1f28', skin: '#d99a6a', skinD: '#a86a44', hair: '#3a1c22', hairD: '#20101a'};
 Px.glow(c, 0, -50, 96, M ? '#9ff0a8' : '#ffc34a', .6); for (let k = 0; k < 12; k++) { const a = k * TAU / 12 + time * .15; Px.line(c, Math.cos(a) * 34, -52 + Math.sin(a) * 34, Math.cos(a) * (46 + (k % 2) * 8), -52 + Math.sin(a) * (46 + (k % 2) * 8), M ? '#d8ffd8' : '#ffe9a0', 2); }
 const sway = Math.sin(time * 1.6) * 2; Px.scale = 1.5; D().sprite(c, M ? '#123a2c' : '#2a0c14', false, () => {
  if (M) POLY(c, [[-9, -50], [9, -50], [13 + sway, -18], [7, -22], [-8, -22], [-14 + sway, -16]], C.hairD);
  POLY(c, [[-16, 0], [-10, -20], [-8, -36], [8, -36], [10, -20], [16, 0]], C.robe); POLY(c, [[-16, 0], [-10, -20], [-8, -36], [-4, -36], [-5, -18], [-8, 0]], C.dark); for (const k of [-1, 4, 9]) Px.line(c, k * .7, -18, k * 1.2, -1, C.light); R(c, -8, -23, 17, 3, '#f2cf5a'); R(c, -2, -24, 5, 5, M ? '#ff9ac8' : '#5fe0a0');
  for (const s of [-1, 1]) { const hx = s * (M ? 19 : 18), hy = M ? -44 + sway * .4 : -30 + sway * .4; Px.line(c, s * 8, -33, s * 14, M ? -32 : -24, C.robe, 5); Px.line(c, s * 14, M ? -32 : -24, hx, hy, C.skin, 3); R(c, s * 14 - 2, M ? -35 : -27, 4, 4, '#f2cf5a'); if (M) { for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + time; R(c, hx + Math.cos(a) * 3 - 1, hy - 5 + Math.sin(a) * 3 - 1, 3, 3, '#ffb0d8'); } R(c, hx - 1, hy - 6, 2, 2, '#fff2a0'); } else { R(c, hx - 4, hy - 6, 8, 3, '#f2cf5a'); R(c, hx - 3, hy - 3, 6, 3, '#c98f22'); R(c, hx - 1, hy, 2, 3, '#f2cf5a'); R(c, hx - 3, hy - 7, 6, 1, s > 0 ? '#c02a5a' : '#fff0a8'); } }
  if (!M) POLY(c, [[-13, -36], [13, -36], [9, -30], [-9, -30]], '#f2cf5a');
  R(c, -2, -40, 5, 5, C.skinD); D().blob(c, 0, -46, 7, 8, C.skin); R(c, -5, -41, 10, 1, C.skinD); if (M) { POLY(c, [[-8, -42], [-8, -53], [8, -53], [8, -42], [6, -49], [-6, -49]], C.hair); for (let k = 0; k < 5; k++) { R(c, -8 + k * 4 - 1, -55 - (k % 2), 4, 3, k % 2 ? '#ffb0d8' : '#ffffff'); R(c, -8 + k * 4, -54 - (k % 2), 1, 1, '#f2c430'); } R(c, -4, -46, 3, 1, '#2a4a3a'); R(c, 2, -46, 3, 1, '#2a4a3a'); R(c, -2, -42, 4, 1, '#c0506a'); R(c, -6, -44, 2, 1, '#f0a0a0'); R(c, 4, -44, 2, 1, '#f0a0a0'); }
  else { POLY(c, [[-8, -45], [-7, -54], [7, -54], [8, -45], [5, -50], [-5, -50]], C.hair); for (const s of [-1, 1]) POLY(c, [[s * 4, -53], [s * 9, -57], [s * 11, -66], [s * 14, -56], [s * 8, -50]], '#e8d9b0'); R(c, -5, -47, 3, 2, '#ffd75a'); R(c, 2, -47, 3, 2, '#ffd75a'); R(c, -4, -47, 1, 2, '#3a1010'); R(c, 3, -47, 1, 2, '#3a1010'); R(c, -3, -42, 7, 1, '#5a1420'); R(c, 3, -43, 1, 1, '#5a1420'); POLY(c, [[-3, -40], [3, -40], [0, -34]], C.hair); }
 }); Px.scale = 1;
 for (let k = 0; k < 12; k++) { const t = (time * .35 + k / 12) % 1, x = (hash(k, 2) - .5) * 130 + Math.sin(time * 2 + k) * 5, y = M ? -t * 110 : -115 + t * 115; if (M) { R(c, x, y, 3, 2, k % 2 ? '#ffc8e4' : '#b8ffb8'); } else { R(c, x, y, 4, 4, '#c98f22'); R(c, x, y, 3, 3, '#ffe07a'); } }
}
Z.SCENES.ramonGods.stage = function (c, s, W, H, time) {
 const dark = s.dark !== undefined && s.dark !== null ? within01(s.t, s.dark, s.dark + .9) : 0; s.dim = (s.dim || 0) + clamp((dark || (s.god ? .62 : 0)) - (s.dim || 0), -.03, .03);
 if (s.dim > 0) { c.globalAlpha = s.dim * .9; R(c, 0, 0, W, H, '#07040f'); c.globalAlpha = 1; }
 if (s.god) { const k = smooth(within01(s.t, s.god.at, s.god.at + .7)); c.save(); c.globalAlpha = k; c.translate(Math.round(W / 2), Math.round(H * .62 + (1 - k) * 12)); godFigure(c, s.god.id, time); c.restore(); }
 if (s.gift) { const k = smooth(within01(s.t, s.gift, s.gift + .9)), x = W / 2, y = H * .42 - k * 14; c.save(); c.globalAlpha = k; Px.glow(c, x, y, 70, '#ffd870', .6); drawScroll(c, x - 26, y); drawGem(c, x + 26, y, time, 1.5); c.restore(); }
};
function drawScroll(c, x, y) { R(c, x - 17, y - 12, 34, 25, '#4a3218'); R(c, x - 15, y - 11, 30, 23, '#e9d3a0'); R(c, x - 15, y - 11, 30, 2, '#fff0c8'); R(c, x - 18, y - 13, 4, 27, '#b98a4a'); R(c, x + 14, y - 13, 4, 27, '#b98a4a'); Px.line(c, x - 10, y - 5, x + 2, y - 2, '#8a6a3a'); Px.line(c, x + 2, y - 2, x - 2, y + 5, '#8a6a3a'); Px.line(c, x + 4, y + 3, x + 9, y + 8, '#c0392b', 2); Px.line(c, x + 9, y + 3, x + 4, y + 8, '#c0392b', 2); }
function drawGem(c, x, y, time, s = 1) { const p = (a, b) => [x + a * s, y + b * s]; POLY(c, [p(-8, -3), p(-4, -9), p(4, -9), p(8, -3), p(0, 10)], '#8a5a10'); POLY(c, [p(-7, -3), p(-3, -8), p(3, -8), p(7, -3), p(0, 8)], '#f2b92e'); POLY(c, [p(-7, -3), p(-3, -8), p(-1, -3)], '#ffe58a'); POLY(c, [p(-3, -3), p(3, -3), p(0, 8)], '#ffd75a'); POLY(c, [p(7, -3), p(3, -3), p(0, 8)], '#c98a1a'); R(c, x - 3 * s, y - 7 * s, 3 * s, 1 * s, '#ffffff'); if (Math.sin(time * 5) > .5) { R(c, x + 5 * s, y - 11 * s, 1, 7, '#ffffff'); R(c, x + 5 * s - 3, y - 11 * s + 3, 7, 1, '#ffffff'); } }
Z.drawGem = drawGem;
// Las tres reliquias: la Escama real, el Cascabel de Medusa y la Pezuña de Centauro.
Z.drawRelic = function (c, id, x, y) {
 x = Math.round(x); y = Math.round(y); D().sprite(c, '#1b1408', false, () => {
  if (id === 'scale') { POLY(c, [[x - 8, y - 6], [x, y - 10], [x + 8, y - 6], [x + 7, y + 4], [x, y + 10], [x - 7, y + 4]], '#1f8a9c'); POLY(c, [[x - 6, y - 5], [x, y - 8], [x + 6, y - 5], [x + 5, y + 3], [x, y + 7], [x - 5, y + 3]], '#4fd6cf'); Px.line(c, x, y - 7, x, y + 6, '#c9fff2'); Px.line(c, x - 4, y - 4, x - 1, y + 3, '#2fa9ae'); Px.line(c, x + 4, y - 4, x + 1, y + 3, '#2fa9ae'); R(c, x - 4, y - 5, 2, 2, '#ffffff'); }
  else if (id === 'rattle') for (let i = 0; i < 5; i++) { const w = 13 - i * 2; R(c, x - w / 2, y + 6 - i * 4, w, 4, i % 2 ? '#8a56cc' : '#6f3fae'); R(c, x - w / 2, y + 6 - i * 4, w, 1, '#d8b4ff'); R(c, x - w / 2, y + 9 - i * 4, w, 1, '#3c1f6c'); }
  else { POLY(c, [[x - 5, y - 9], [x + 4, y - 9], [x + 5, y], [x - 5, y]], '#e9e6f2'); R(c, x - 5, y - 2, 11, 3, '#ffffff'); POLY(c, [[x - 5, y + 1], [x + 5, y + 1], [x + 10, y + 9], [x - 7, y + 9]], '#1f7a52'); POLY(c, [[x - 4, y + 2], [x + 2, y + 2], [x + 5, y + 8], [x - 5, y + 8]], '#4fc78e'); R(c, x - 2, y + 3, 2, 4, '#c8ffe2'); }
 });
};

// Todo lo que va entre los personajes: el portal, la gema que brilla y las escenas de la puerta y del altar.
const baseExtras = Z.extraRenderables;
Z.extraRenderables = function (game, visible, time) {
 const list = baseExtras ? baseExtras.apply(this, arguments) : [], s = game.cutscene, p = game.player, d = game.world && game.world.templeDoors; if (!p || !d || !game.templeFlag) return list;
 for (const w of d.water) { const want = game.tritonFight || (s && s.id === 'tritonIntro' && s.walls !== undefined) ? 1 : 0; w.rise = clamp((w.rise || 0) + clamp(want - (w.rise || 0), -.05, .07), 0, 1); }
 // Un signo arriba de Don Ramón cuando tiene algo para contar.
 if (Z.ramonCalls(game) && !s) { const n = game.world.npcs.find(m => m.id === 'neighbor-0'); if (n && visible(n.x, n.y, 60)) list.push({y: n.y + 400, kind: 'custom', draw: (c, t) => { const y = n.y - 48 - Math.round(Math.abs(Math.sin(t * 3)) * 4); Px.glow(c, n.x, y, 16, '#ffd45a', .6); Px.text(c, '!', n.x, y, '#ffe07a', 13, 'center', '#3a2408', true); }}); }
 const glow = game.gemGlow(), scene = s && s.id === 'templeDoor' ? s : null;
 if (scene) { const S2 = Z.TEMPLE_DOOR_SCENE; d.secret.slide = smooth(within01(scene.t, S2.open, S2.open + 1.8)); } else if (!d.secret.open) d.secret.slide = 0;
 const opened = d.secret.open && !scene ? 1 : d.secret.slide || 0; if (opened > 0 && visible(S.cx, S.y, 80)) list.push({y: S.y + 32, kind: 'custom', draw: (c, t) => secretDoor(c, d.secret, t, opened)});
 if (glow > 0 || scene) list.push({y: p.y + 300, kind: 'custom', draw: (c, t) => {
  const k = scene ? 1 : glow, up = scene ? smooth(within01(scene.t, 0, 1.2)) * 22 : 0, pulse = .75 + Math.sin(t * (3 + k * 9)) * .25, gx = Math.round(p.x), gy = Math.round(p.y - 44 - up);
  c.save(); Px.glow(c, gx, gy, 18 + k * 62, '#ffcf4a', (.25 + k * .55) * pulse); if (k > .55) { c.globalAlpha = (k - .5) * .5 * pulse; for (let i = 0; i < 8; i++) { const a = t * .8 + i * TAU / 8, r = 26 + k * 34; POLY(c, [[gx, gy], [gx + Math.cos(a) * r, gy + Math.sin(a) * r], [gx + Math.cos(a + .16) * r, gy + Math.sin(a + .16) * r]], '#fff0b0'); } } c.globalAlpha = 1;
  if (scene && scene.t > .9) { const b = within01(scene.t, .9, Z.TEMPLE_DOOR_SCENE.beam); c.globalAlpha = .75; Px.line(c, gx, gy, gx + (S.cx - gx) * b, gy + (S.y - gy) * b, '#fff0b0', 3); c.globalAlpha = 1; } drawGem(c, gx, gy, t, .8 + k * .4); c.restore();
 }});
 const A = T.altar, G2 = Z.TEMPLE_PORTAL_SCENE, ritual = s && s.id === 'godsPortal' ? s : null;
 if (visible(A.x, A.y, 120) && (ritual ? ritual.t >= G2.burst : game.templeFlag('portal'))) { const k = ritual ? smooth(within01(ritual.t, G2.burst, G2.open + .6)) : 1; if (k > .02) list.push({y: A.y + 4, kind: 'custom', draw: (c, t) => { Z.drawGodsPortal(c, A.x, A.y, t, k); if (!ritual && Math.hypot(p.x - A.x, p.y - A.y) < 90) Px.text(c, 'LA TIERRA DE LOS DIOSES', A.x, A.y - 92, '#e2faff', 7, 'center', '#0c2a44', true); }}); }
 if (ritual && ritual.t < G2.burst) list.push({y: A.y + 200, kind: 'custom', draw: (c, t) => {
  const k = within01(ritual.t, G2.spin, G2.burst), icons = ['scale', 'rattle', 'hoof', null]; icons.forEach((icon, i) => { const at = G2.rise + i * .3; if (ritual.t < at) return; const up = smooth(within01(ritual.t, at, at + .6)), a = i * TAU / 4 + ritual.t * (1 + k * 9), r = 44 * (1 - k * .95), x = A.x + Math.cos(a) * r, y = A.y - 8 - up * 34 + Math.sin(a) * r * .5; Px.glow(c, x, y, 16 + k * 14, '#9fecff', .7); if (icon) Z.drawRelic(c, icon, x, y); else drawGem(c, x, y, t, 1); });
  if (k > 0) { Px.glow(c, A.x, A.y - 42, 20 + k * 70, '#d8f8ff', k * .9); c.globalAlpha = k * .6; R(c, A.x - 3 - k * 10, A.y - 240, 6 + k * 20, 240, '#d8f8ff'); c.globalAlpha = 1; }
 }});
 return list;
};

/* ---------- El mapa de Don Ramón ---------- */
Z.drawTempleMap = function (canvas, game) {
 const c = Px.install(canvas.getContext('2d')), W = canvas.width, H = canvas.height, ink = '#6b4a24'; c.imageSmoothingEnabled = false; R(c, 0, 0, W, H, '#c9a868'); R(c, 4, 4, W - 8, H - 8, '#ead7a6');
 for (let k = 0; k < 260; k++) R(c, 6 + hash(k, 1) * (W - 14), 6 + hash(k, 2) * (H - 14), 1 + hash(k, 3) * 4, 1, hash(k, 4) > .5 ? '#dcc48c' : '#f3e4bc'); for (let k = 0; k < 30; k++) { R(c, hash(k, 5) * W, hash(k, 6) > .5 ? 2 : H - 6, 6, 4, '#a8844a'); R(c, hash(k, 7) > .5 ? 2 : W - 6, hash(k, 8) * H, 4, 6, '#a8844a'); }
 const room = (x, y, w, h, name) => { for (let k = 0; k < w; k += 5) { R(c, x + k, y + Math.round(hash(k, y) * 2), 4, 2, ink); R(c, x + k, y + h - Math.round(hash(k, h) * 2), 4, 2, ink); } for (let k = 0; k < h; k += 5) { R(c, x + Math.round(hash(k, x) * 2), y + k, 2, 4, ink); R(c, x + w - Math.round(hash(k, w) * 2), y + k, 2, 4, ink); } Px.text(c, name, x + w / 2, y + 11, ink, 7); };
 room(24, 18, 120, 44, 'CUEVA DEL ECO'); room(150, 70, 120, 44, 'CUEVA PROFUNDA'); room(40, 126, 190, 66, 'LAS ENTRAÑAS');
 const dots = pts => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [x, y] = pts[i + 1], n = Math.ceil(Math.hypot(x - a, y - b) / 7); for (let k = 0; k < n; k++) R(c, a + (x - a) * k / n, b + (y - b) * k / n, 3, 2, '#a0522d'); } }; dots([[40, 48], [130, 48], [130, 96], [200, 96], [200, 150], [160, 160]]);
 R(c, 144, 150, 14, 14, ink); R(c, 146, 146, 10, 6, ink); R(c, 148, 149, 2, 2, '#ead7a6'); R(c, 153, 149, 2, 2, '#ead7a6'); Px.text(c, 'GÓLEM', 178, 156, ink, 6); Px.line(c, 144, 178, 158, 190, '#c0392b', 3); Px.line(c, 158, 178, 144, 190, '#c0392b', 3); drawGem(c, 262, 162, 0, 1.4); Px.text(c, 'LA GEMA SABE', 262, 184, ink, 6);
 if (game.templeFlag('secret')) Px.text(c, 'PUERTA ABIERTA', 150, 202, '#3f7a4a', 7);
};
Z.TempleArt = {R, POLY, TAU, clamp, hash, smooth, within01, flame, ringOf};
})();
