/* Los dibujos de La tierra de los dioses (v2.73): el fondo de islas entre las nubes (en un lienzo propio), las cosas del
   mapa, los ángeles, los animales fantásticos, el Chansín y el Licon (también montado) y sus ataques. */
(function () {
'use strict';
const Z = window.Zak, Px = Z.Pixel, SKY = Z.SKY, VIEW = SKY.view;
const R = (c, x, y, w, h, col) => Px.rect(c, x, y, w, h, col), POLY = (c, pts, col) => Px.poly(c, pts, col), OVAL = (c, x, y, rx, ry, col) => Px.oval(c, x, y, rx, ry, col);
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
function islet(c, x, y, r, seed) {
 for (let k = 0; k < r * 1.4; k++) { const t = k / (r * 1.4), w = r * (1 - t) * (.8 + hash(seed, k) * .3); R(c, x - w, y + 4 + k, w * 2, 1, ROCK[Math.min(5, 1 + Math.floor(t * 5))]); }
 OVAL(c, x, y + 3, r + 1, r * .42 + 1, '#9a7a56'); OVAL(c, x, y, r, r * .42, GRASS.base); OVAL(c, x - r * .2, y - r * .1, r * .6, r * .22, GRASS.light);
 if (r > 36) { R(c, x - 2, y - 22, 4, 16, '#7a5a3c'); OVAL(c, x, y - 26, 12, 9, hash(seed, 3) > .5 ? '#f2a6c8' : GRASS.dark); OVAL(c, x - 3, y - 29, 7, 5, hash(seed, 3) > .5 ? '#ffd0e4' : GRASS.light); }
}
function cliff(c, e, seed) {
 const deep = e.ry * 1.25 + 30;
 for (let x = Math.floor(e.x - e.rx); x < e.x + e.rx; x += 2) {
  const dx = (x + 1 - e.x) / e.rx, edge = e.y + e.ry * Math.sqrt(Math.max(0, 1 - dx * dx)), cone = Math.pow(Math.max(0, 1 - Math.abs(dx)), .9);
  const depth = deep * cone * (.82 + hash(seed, Math.floor(x / 6)) * .3) + 8, light = dx < -.2 ? 0 : dx > .3 ? 2 : 1;
  for (let y = 0; y < depth; y += 2) {
   const t = y / depth, band = Math.min(5, Math.floor(t * 4.5 + light * .5 + (hash(x, Math.floor((edge + y) / 7)) > .8 ? 1 : 0)));
   R(c, x, edge - 2 + y, 2, 2, ROCK[band]);
  }
  if (hash(seed, x) > .93) { const len = 8 + hash(x, seed) * 26; R(c, x, edge, 1, len, '#5f9a4a'); R(c, x, edge + len, 1, 2, '#f2a6c8'); }
 }
}
function islandTop(c, e, seed) {
 OVAL(c, e.x, e.y + 6, e.rx, e.ry, '#b48c5c'); OVAL(c, e.x, e.y + 3, e.rx, e.ry, '#8a6a44');
 OVAL(c, e.x, e.y, e.rx, e.ry, GRASS.base);
 OVAL(c, e.x - e.rx * .08, e.y - e.ry * .1, e.rx * .9, e.ry * .82, '#8ccd66');
 const count = Math.round(e.rx * e.ry / 70);
 for (let k = 0; k < count; k++) {
  const a = hash(seed, k) * TAU, d = Math.sqrt(hash(seed + 1, k)) * .96, x = e.x + Math.cos(a) * e.rx * d, y = e.y + Math.sin(a) * e.ry * d, h = hash(k, seed + 2);
  if (h < .45) R(c, x, y, 3, 1, GRASS.light); else if (h < .8) { R(c, x, y, 1, 2, GRASS.dark); R(c, x + 2, y + 1, 1, 2, GRASS.dark); }
  else if (h < .9) R(c, x, y, 2, 2, GRASS.deep); else { const col = ['#ffffff', '#f6b6d0', '#ffe48a', '#c9b6f2'][k % 4]; R(c, x, y, 2, 2, col); R(c, x + 1, y + 2, 1, 1, GRASS.dark); }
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
  if (!on(x + 2, y + 2)) continue;
  const tx = Math.floor(x / 12), ty = Math.floor(y / 8), odd = ty % 2 ? 6 : 0, grout = (((x + odd) % 12) + 12) % 12 < step || ((y % 8) + 8) % 8 < step / 2;
  R(c, x, y, step, step, grout ? STONE.line : hash(Math.floor((x + odd) / 12), ty) > .7 ? STONE.dark : hash(tx, ty + 5) > .85 ? STONE.light : STONE.base);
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
 ISLETS.forEach(([x, y, r], i) => islet(c, x, y, r, i + 40));
 // Las islas: de atrás para adelante.
 const islands = SKY.islands.slice().sort((a, b) => a.y - b.y);
 for (const e of islands) { cliff(c, e, e.x + e.y); islandTop(c, e, e.x * 3 + e.y); }
 // Cascadas: del borde de las islas al vacío.
 const fall = (x, e, len, w) => { const dx = (x - e.x) / e.rx, edge = e.y + e.ry * Math.sqrt(1 - dx * dx); waterfall(c, x, edge - 4, len, w, x); };
 const by = id => SKY.islands.find(e => e.id === id);
 fall(400, by('low'), 240, 16); fall(1000, by('low'), 220, 14); fall(-300, by('left'), 260, 14); fall(1740, by('right'), 230, 12); fall(340, by('mid'), 150, 10); fall(1080, by('mid'), 160, 10);
 for (const s of SKY.steps) (s.kind === 'stairs' ? stairs : bridge)(c, s);
 paths(c);
 for (const p of SKY.ponds) pond(c, p);
 // Arroyitos de las lagunas a las cascadas.
 for (const [x0, y0, x1] of [[400, 6010, 400], [1000, 6015, 1000], [-300, 5790, -300], [1740, 5795, 1740]]) {
  const e = SKY.islands.find(i => Math.abs(i.x - x1) < i.rx && y0 > i.y - i.ry && y0 < i.y + i.ry + 40), dx = (x1 - e.x) / e.rx, edge = e.y + e.ry * Math.sqrt(1 - dx * dx);
  for (let y = y0; y < edge - 2; y += 2) { R(c, x0 - 4, y, 8, 2, '#6cb4e6'); if (y % 6 === 0) R(c, x0 - 2, y, 2, 1, '#d8f0ff'); }
 }
 // Nubes de adelante, abajo de todo.
 for (let k = 0; k < 22; k++, seed++) cloud(c, VIEW.x + k * (VIEW.w / 21) + hash(seed, 7) * 50, VIEW.y + VIEW.h - 30 + hash(seed, 8) * 30, 34 + hash(seed, 9) * 26, seed);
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
function castle(c, o, time) {
 const x = o.x, base = o.y + o.h, w = o.w, cx = x + w / 2;
 // Muralla con almenas.
 R(c, x + 20, base - 70, w - 40, 70, WALL.base); R(c, x + 20, base - 70, w - 40, 3, WALL.light); R(c, x + 20, base - 6, w - 40, 6, WALL.shade);
 for (let k = x + 20; k < x + w - 20; k += 12) { R(c, k, base - 78, 7, 8, WALL.base); R(c, k, base - 78, 7, 1, WALL.light); R(c, k + 6, base - 78, 1, 8, WALL.shade); }
 for (let k = x + 30; k < x + w - 30; k += 22) { const by = base - 52 + (k % 44 ? 0 : 10); if (Math.abs(k - cx) < 50) continue; R(c, k, by, 6, 10, '#3a4a7a'); R(c, k, by, 6, 1, GOLD.base); R(c, k + 1, by + 2, 2, 3, '#8fb0f0'); }
 for (let k = x + 24; k < x + w - 24; k += 6) if (hash(k, 9) > .6) R(c, k, base - 30 + hash(k, 3) * 20, 4, 1, WALL.shade);
 // Torres de los costados y del medio.
 tower(c, x, base, 40, 110, ROOF[0]); tower(c, x + w - 40, base, 40, 110, ROOF[0]);
 tower(c, x + 120, base - 10, 34, 120, ROOF[1]); tower(c, x + w - 154, base - 10, 34, 120, ROOF[1]);
 // El torreón del medio: grande, con la cúpula dorada.
 R(c, cx - 70, base - 132, 140, 132, WALL.base); R(c, cx - 70, base - 132, 3, 132, WALL.light); R(c, cx + 66, base - 132, 4, 132, WALL.shade);
 R(c, cx - 74, base - 136, 148, 5, GOLD.base); R(c, cx - 74, base - 136, 148, 1, GOLD.light);
 POLY(c, [[cx - 74, base - 136], [cx - 50, base - 168], [cx + 50, base - 168], [cx + 74, base - 136]], ROOF[2][0]);
 POLY(c, [[cx - 70, base - 137], [cx - 48, base - 166], [cx - 20, base - 166], [cx - 30, base - 137]], ROOF[2][1]);
 OVAL(c, cx, base - 172, 26, 15, GOLD.base); OVAL(c, cx - 7, base - 177, 12, 7, GOLD.light); R(c, cx - 1, base - 200, 2, 14, GOLD.base); R(c, cx - 4, base - 204, 8, 5, GOLD.light);
 // Ventanal redondo y vitral.
 OVAL(c, cx, base - 100, 16, 16, GOLD.dark); OVAL(c, cx, base - 100, 13, 13, '#4a5aa8');
 for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + time * .1; LINE(c, cx, base - 100, cx + Math.cos(a) * 12, base - 100 + Math.sin(a) * 12, k % 2 ? '#c69bff' : '#8fd8ff'); }
 R(c, cx - 2, base - 102, 4, 4, '#fff0a8');
 // Estandartes.
 for (const bx of [cx - 56, cx + 46]) { R(c, bx, base - 124, 10, 40, '#5a74c8'); R(c, bx, base - 124, 10, 2, GOLD.base); POLY(c, [[bx, base - 84], [bx + 5, base - 78], [bx + 10, base - 84]], '#5a74c8'); R(c, bx + 3, base - 112, 4, 4, GOLD.light); }
 // Arco de la puerta (la puerta se dibuja aparte).
 R(c, cx - 36, base - 66, 72, 66, '#cfc6b4'); OVAL(c, cx, base - 66, 36, 20, '#cfc6b4'); R(c, cx - 32, base - 62, 64, 62, '#2c2a40'); OVAL(c, cx, base - 62, 32, 18, '#2c2a40');
 for (let k = -34; k <= 34; k += 8) R(c, cx + k, base - 68 - Math.round(Math.sqrt(Math.max(0, 1 - (k / 36) ** 2)) * 18), 3, 3, GOLD.base);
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
function tree(c, o, time) {
 const x = o.x + o.w / 2, base = o.y + o.h, pink = o.variant % 2 === 1, sway = Math.round(Math.sin(time * .9 + o.x) * 1);
 const A = pink ? ['#e88ab8', '#f6b6d0', '#ffd8ea', '#c86a98'] : ['#4f9a44', '#6cb85a', '#8ed06e', '#3a7a36'];
 D().shadow(c, x, base, 30, 7);
 R(c, x - 3, base - 22, 6, 22, '#8a6040'); R(c, x - 3, base - 22, 2, 22, '#a87a52'); R(c, x - 5, base - 3, 10, 3, '#7a5234');
 OVAL(c, x + sway, base - 34, 19, 15, A[3]); OVAL(c, x - 6 + sway, base - 38, 13, 11, A[0]); OVAL(c, x + 7 + sway, base - 36, 12, 10, A[0]);
 OVAL(c, x + sway, base - 44, 13, 10, A[1]); OVAL(c, x - 5 + sway, base - 46, 7, 5, A[2]);
 for (let k = 0; k < 8; k++) R(c, x - 14 + hash(o.x, k) * 28 + sway, base - 48 + hash(o.y, k) * 24, 2, 2, pink ? '#ffffff' : '#a8e07c');
 if (pink) for (let k = 0; k < 3; k++) { const ph = (time * .25 + hash(o.x, k)) % 1; R(c, x - 12 + hash(k, o.x) * 24 + Math.sin(ph * 9) * 4, base - 30 + ph * 34, 2, 1, '#f6b6d0'); }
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
 skyfountain: fountain, skyarch: arch, skytree: tree, skycrystal: crystal, skyflowers: flowers, skygazebo: gazebo, skytrough: trough, skyorrery: orrery, skyperch: perch, skyportal: portal, skypuff: puff};
const SEE_THROUGH = ['skytree', 'skyhouse', 'skycastle', 'skygazebo', 'skystatue'];
const baseObject = Z.drawExtraObject;
Z.drawExtraObject = function (c, o, time) {
 const art = OBJECTS[o.type]; if (!art) return baseObject ? baseObject(c, o, time) : false;
 const g = game(), p = g && g.player, hide = p && SEE_THROUGH.includes(o.type) && p.x > o.x - 14 && p.x < o.x + o.w + 14 && p.y < o.y + o.h && p.y > o.y + o.h - (o.type === 'skycastle' ? 220 : 60);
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
 const wing = (col, dx) => { c.save(); c.translate(x, y); if (n.faceLeft) c.scale(-1, 1); const up = Math.round(flap * 4);
  POLY(c, [[-6 + dx, -26], [-20 + dx, -42 - up], [-30 + dx, -40 - up], [-24 + dx, -30], [-12 + dx, -22]], col[0]);
  for (let k = 0; k < 4; k++) R(c, -26 + dx + k * 4, -38 - up + k * 3, 4, 1, col[1]);
  c.restore(); };
 D().sprite(c, '#2a2a3a', false, () => wing([coat.shade, coat.coat], 4));
 Z.drawNpc(c, {...n, kind: 'horse', coat}, time);
 D().sprite(c, '#2a2a3a', false, () => wing([coat.light, coat.shade], 0));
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
const CHANSIN = {brown: ['#b08058', '#8a6040', '#d0a47c', '#6a4630'], cream: ['#f2e2c4', '#d6c09a', '#fff6e4', '#a8906a'], snow: ['#f6f6fa', '#d8dce6', '#ffffff', '#a8aec0'], rose: ['#f6d4e0', '#dcaec0', '#fff0f6', '#b8889a']};
const CH_WING = ['#8a6ad0', '#3ab8b0', '#c9b6f2'];
function chansinBody(c, n, time, coat, opts = {}) {
 const A = CHANSIN[coat] || CHANSIN.brown, seed = n.homeX || 0, step = n.moving ? Math.round(Math.sin(time * 12 + seed)) : 0, dance = opts.dance, bounce = dance ? Math.abs(Math.round(Math.sin(time * 10) * 4)) : n.moving ? Math.abs(step) : 0;
 const flap = Math.round(Math.sin(time * (dance ? 14 : opts.lunge ? 20 : 2.5) + seed) * (dance || opts.lunge ? 3 : 1)), lunge = opts.lunge ? 3 : 0;
 c.save(); c.translate(Math.round(n.x), Math.round(n.y)); D().shadow(c, 0, 0, 18, 4);
 D().sprite(c, '#2a1e1a', false, () => {
  if (n.faceLeft !== (dance && Math.sin(time * 5) > 0)) c.scale(-1, 1);
  c.translate(lunge, -bounce);
  // Patitas.
  for (const [lx, d] of [[-6, step], [3, -step]]) { R(c, lx + d, -4, 3, 4, A[3]); R(c, lx + d, -1, 3, 1, '#3a2a20'); }
  // Ala de atrás.
  POLY(c, [[-2, -14], [-10, -22 - flap], [-14, -18 - flap], [-8, -12]], CH_WING[0]);
  // Lana: bolitas.
  OVAL(c, 0, -10, 10, 7, A[1]); for (const [bx, by, r] of [[-7, -11, 4], [-3, -15, 4], [2, -15, 4], [6, -12, 4], [-5, -7, 4], [3, -7, 4]]) OVAL(c, bx, by, r, r * .8, A[0]);
  for (const [bx, by] of [[-4, -16], [2, -16], [-8, -12]]) R(c, bx, by, 2, 1, A[2]);
  // Cabeza, orejas, ojos grandes y cachetes.
  OVAL(c, 9, -14, 6, 5, A[0]); R(c, 4, -20, 3, 4, A[1]); R(c, 12, -20, 3, 4, A[1]); R(c, 5, -19, 1, 2, '#f2a6c8'); R(c, 13, -19, 1, 2, '#f2a6c8');
  const blink = ((time + seed * .01) % 3.6) < .12; R(c, 8, -15, 2, blink ? 1 : 3, '#2a1e1a'); R(c, 12, -15, 2, blink ? 1 : 3, '#2a1e1a'); if (!blink) { R(c, 8, -15, 1, 1, '#ffffff'); R(c, 12, -15, 1, 1, '#ffffff'); }
  R(c, 7, -12, 2, 1, '#f2a6c8'); R(c, 13, -12, 2, 1, '#f2a6c8'); R(c, 10, -11, 2, 1, A[3]);
  R(c, 8, -21, 4, 2, A[2]);
  // Ala de adelante: violeta con la punta turquesa.
  POLY(c, [[-1, -12], [-11, -19 - flap], [-15, -14 - flap], [-12, -10], [-4, -8]], CH_WING[2]); POLY(c, [[-11, -19 - flap], [-15, -14 - flap], [-13, -13 - flap]], CH_WING[1]);
  R(c, -9, -15 - flap, 4, 1, CH_WING[0]);
  // Colita.
  OVAL(c, -11, -9, 3, 3, A[2]);
 });
 c.restore();
}
Z.NPC_ART = Object.assign(Z.NPC_ART || {}, {angel, pegasus, crystaldeer: deer, phoenixling: phoenix, chansin: (c, n, time) => chansinBody(c, n, time, n.coat)});

/* ---------- Licon ---------- */
const LICON = {orange: {body: '#e8762e', shade: '#b8501e', light: '#ffa860', belly: '#ffd8a0', crest: '#3a8ae0', crestLight: '#8fd0ff', wing: '#d85a2a', web: '#ff9a5a'},
 blue: {body: '#4a86d6', shade: '#2e5ea8', light: '#86b6f0', belly: '#d8ecff', crest: '#f2b84a', crestLight: '#fff0a8', wing: '#3a6ec0', web: '#86b6f0'}};
function liconBody(c, n, time, A, opts = {}) {
 const seed = n.homeX || 0, step = n.moving ? Math.round(Math.sin(time * 7 + seed) * 2) : 0, breath = Math.round(Math.sin(time * 1.8 + seed));
 const fly = opts.fly, flap = fly ? Math.sin(time * 9 + seed) : Math.sin(time * 1.2 + seed) * .2, mouth = opts.beam ? 3 : 0, claw = opts.claw ? 4 : 0;
 // Ala de atrás.
 const wing = (col, web, dx, k) => {
  if (fly || opts.spread) { const up = Math.round(flap * 12); POLY(c, [[-4 + dx, -34], [-26 + dx, -58 - up], [-46 + dx, -56 - up], [-36 + dx, -40 - up * .4], [-18 + dx, -28]], col); for (let i = 0; i < 3; i++) LINE(c, -6 + dx, -33, -30 + dx - i * 6, -56 - up + i * 4, web); }
  else { POLY(c, [[-2 + dx, -38 + breath], [-16 + dx, -46 + breath], [-24 + dx, -38], [-20 + dx, -28], [-6 + dx, -26]], col); LINE(c, -4 + dx, -37 + breath, -20 + dx, -40 + breath, web); LINE(c, -6 + dx, -32, -20 + dx, -32, web); }
 };
 wing(A.shade, A.wing, 6, 0);
 // Cola.
 POLY(c, [[-14, -24], [-34, -18 + breath], [-40, -22 + breath], [-36, -16], [-14, -16]], A.body); POLY(c, [[-36, -22 + breath], [-44, -26 + breath], [-40, -18]], A.crest);
 if (!fly) { for (const [lx, d] of [[-10, step], [6, -step]]) { R(c, lx + d, -14, 5, 14, A.shade); R(c, lx + d - 1, -2, 7, 2, '#3a2a20'); } }
 else { R(c, -8, -14, 4, 6, A.shade); R(c, 4, -14, 4, 6, A.shade); }
 // Cuerpo.
 OVAL(c, -2, -24, 17, 11, A.body); OVAL(c, 2, -19, 11, 6, A.belly); OVAL(c, -6, -30, 10, 4, A.light);
 if (!fly) for (const [lx, d] of [[-4, -step], [10, step]]) { R(c, lx + d, -14, 5, 13, A.body); R(c, lx + d - 1, -2, 7, 2, '#3a2a20'); R(c, lx + d + 4, -2, 2, 2, '#f2ede2'); }
 // Cuello y cabeza, con la cresta azul.
 POLY(c, [[8, -30], [16, -48], [24, -46], [18, -24]], A.body); R(c, 18, -44, 2, 16, A.belly);
 POLY(c, [[14, -50], [32, -52 + mouth * .3], [36, -48], [30, -44], [16, -42]], A.body); POLY(c, [[18, -44], [34, -46], [30, -42 + mouth], [18, -40]], A.shade);
 R(c, 23, -50, 3, 3, '#ffffff'); R(c, 24, -49, 2, 2, '#2a1e1a');
 POLY(c, [[14, -50], [6, -64], [12, -60], [10, -70], [18, -58], [20, -66], [22, -52]], A.crest); LINE(c, 12, -54, 10, -66, A.crestLight);
 if (mouth) { R(c, 30, -45, 5, 1, '#fff8d0'); Px.glow(c, 34, -46, 10, '#fff0a8', .6); }
 // Ala de adelante.
 wing(A.wing, A.web, 0, 1);
 // Garras de adelante.
 if (claw) { LINE(c, 16, -22, 24 + claw, -30, A.shade, 2); for (let k = 0; k < 3; k++) LINE(c, 24 + claw, -30, 28 + claw + k, -34 + k * 3, '#f2ede2'); }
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
