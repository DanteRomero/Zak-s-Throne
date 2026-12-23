/* Los animales de La tierra de los dioses y las alas de los ángeles (v2.78).
   Caballos alados, ciervos de cristal, fénix, chansines y Licons con sombras, plumas de verdad y patas que se doblan.
   Además de caminar, cada uno hace lo suyo cuando está quieto: pastar, picotear, estirar las alas, encabritarse,
   echarse a dormir… y se pone contento cuando lo acariciás. */
(function () {
'use strict';
const Z = window.Zak, Px = Z.Pixel, P = Z.Game.prototype, TAU = Math.PI * 2;
const D = () => Z.Draw, game = () => window.zakGame || Z.currentGame;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
const ease = k => k * k * (3 - 2 * k);

/* ---------- Pincel ---------- */
// Todo pasa por `tp`, que aplica los giros y corrimientos pedidos con `turn`: así una figura se inclina (al encabritarse
// o saltar) sin que el lienzo la suavice. Los óvalos son polígonos para poder girarlos.
let C = null; const TFS = [];
function tp(x, y) {
 for (let i = TFS.length - 1; i >= 0; i--) { const t = TFS[i], dx = x - t.cx, dy = y - t.cy; x = t.cx + dx * t.cos - dy * t.sin + t.tx; y = t.cy + dx * t.sin + dy * t.cos + t.ty; }
 return [x, y];
}
function turn(a, cx, cy, draw, tx = 0, ty = 0) { TFS.push({cx, cy, cos: Math.cos(a), sin: Math.sin(a), tx, ty}); try { draw(); } finally { TFS.pop(); } }
const poly = (pts, col) => Px.poly(C, pts.map(p => tp(p[0], p[1])), col);
function ell(cx, cy, rx, ry, col, rot = 0) {
 const n = clamp(Math.round((rx + ry) * 1.4), 8, 32), cs = Math.cos(rot), sn = Math.sin(rot), pts = [];
 for (let i = 0; i < n; i++) { const t = i / n * TAU, x = Math.cos(t) * rx, y = Math.sin(t) * ry; pts.push([cx + x * cs - y * sn, cy + x * sn + y * cs]); }
 poly(pts, col);
}
function limb(x0, y0, x1, y1, w0, w1, col) {
 const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, px = -dy / l, py = dx / l;
 poly([[x0 + px * w0 / 2, y0 + py * w0 / 2], [x1 + px * w1 / 2, y1 + py * w1 / 2], [x1 - px * w1 / 2, y1 - py * w1 / 2], [x0 - px * w0 / 2, y0 - py * w0 / 2]], col);
}
function dot(x, y, col, w = 1, h = 1) { const [a, b] = tp(x, y); Px.rect(C, Math.round(a), Math.round(b), w, h, col); }
function ln(x0, y0, x1, y1, col) { const a = tp(x0, y0), b = tp(x1, y1); Px.line(C, a[0], a[1], b[0], b[1], col, 1); }
// Una tira curva por varios puntos, con un grosor que va de w0 a w1: colas, crines, cuellos.
function strand(pts, w0, w1, col) {
 const n = pts.length - 1;
 for (let i = 0; i < n; i++) { const a = lerp(w0, w1, i / n), b = lerp(w0, w1, (i + 1) / n); limb(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], a, b, col); if (i && a >= 2) ell(pts[i][0], pts[i][1], a / 2, a / 2, col); }
}
// Pelo: un óvalo con el borde en zigzag.
function fur(cx, cy, rx, ry, col, seed, spike = 1.6) {
 const n = 26, pts = [];
 for (let i = 0; i < n; i++) { const t = i / n * TAU, r = i % 2 ? 1 : 1 + spike * (.6 + hash(seed, i) * .8) / Math.max(rx, ry); pts.push([cx + Math.cos(t) * rx * r, cy + Math.sin(t) * ry * r]); }
 poly(pts, col);
}
// Rodilla de una pata de dos huesos (a y b) que va de la cadera al pie; `bend` dice para qué lado se dobla.
function knee(hx, hy, fx, fy, a, b, bend) {
 const dx = fx - hx, dy = fy - hy, d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + .01, a + b - .01), ang = Math.atan2(dy, dx);
 const A = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
 return [hx + Math.cos(ang + bend * A) * a, hy + Math.sin(ang + bend * A) * a];
}
// Paso: apoyado, el pie va de adelante para atrás; en el aire vuelve levantándose.
function stride(ph, len, lift) {
 ph = ((ph % 1) + 1) % 1;
 if (ph < .6) return [lerp(len, -len, ph / .6), 0];
 const k = (ph - .6) / .4; return [lerp(-len, len, ease(k)), -Math.sin(k * Math.PI) * lift];
}
function sprite(c, x, y, outline, left, shadowW, shadowH, body) {
 C = c; c.save(); c.translate(Math.round(x), Math.round(y)); if (shadowW) D().shadow(c, 0, 0, shadowW, shadowH);
 D().sprite(c, outline, false, () => { if (left) c.scale(-1, 1); C = c; body(); });
 c.restore();
}
// Zetas que suben de a una cuando duerme.
function snore(c, x, y, time, seed) {
 for (let k = 0; k < 2; k++) {
  const ph = (time * .4 + k * .5 + seed) % 1, s = k ? 3 : 4, zx = Math.round(x + ph * 6 + k * 2), zy = Math.round(y - ph * 14);
  c.globalAlpha = Math.sin(ph * Math.PI);
  for (const [col, o] of [['#3a3a6a', 1], ['#eef0ff', 0]]) { Px.rect(c, zx + o, zy + o, s, 1, col); for (let i = 1; i < s - 1; i++) Px.rect(c, zx + s - 1 - i + o, zy + i + o, 1, 1, col); Px.rect(c, zx + o, zy + s - 1 + o, s, 1, col); }
  c.globalAlpha = 1;
 }
}
function sparkle(c, x, y, s, col) { x = Math.round(x); y = Math.round(y); Px.rect(c, x, y - s, 1, s * 2 + 1, col); Px.rect(c, x - s, y, s * 2 + 1, 1, col); }

/* ---------- Alas de plumas ---------- */
// S: hombro, W: muñeca, T: punta. Las plumas nacen del borde S-W-T y cuelgan hacia `drop`; cerca de la punta se van
// acostando hacia afuera. Se pinta la silueta con el borde de atrás recortado en plumas, la franja de color de las
// puntas, las líneas entre pluma y pluma, las cobertoras (más claras) y el borde de adelante con brillo.
// cols: {line, dark, base, cov, light, tip, tip2}. len: [largo junto al hombro, largo en la punta].
function wing(S, W, T, o) {
 const n = o.n || 8, cols = o.cols, pts = [], sweep = o.sweep === undefined ? .8 : o.sweep;
 for (let i = 0; i <= n; i++) { const k = i / n; pts.push(k <= .5 ? mix(S, W, k * 2) : mix(W, T, k * 2 - 1)); }
 const dirs = pts.map((_, i) => {
  const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ex = (b[0] - a[0]) / l, ey = (b[1] - a[1]) / l;
  let px = -ey, py = ex; if (px * o.drop[0] + py * o.drop[1] < 0) { px = -px; py = -py; }
  const s = Math.pow(i / n, 1.6) * sweep, dx = px * (1 - s) + ex * s, dy = py * (1 - s) + ey * s, m = Math.hypot(dx, dy) || 1;
  return [dx / m, dy / m];
 });
 const lens = pts.map((_, i) => { const k = i / n; return lerp(o.len[0], o.len[1], Math.sqrt(k)) * (k > .85 ? 1 - (k - .85) * 1.6 : 1); });
 // Un borde a una fracción k del largo de cada pluma, recortado (notch) entre pluma y pluma.
 const row = (k, notch) => {
  const out = [];
  const at = typeof k === 'function' ? k : () => k;
  for (let i = 0; i <= n; i++) {
   const p = pts[i], d = dirs[i], L = lens[i] * at(i / n); out.push([p[0] + d[0] * L, p[1] + d[1] * L]);
   if (notch && i < n) { const q = pts[i + 1], e = dirs[i + 1], M = lens[i + 1] * at((i + 1) / n); out.push([(p[0] + d[0] * L + q[0] + e[0] * M - (d[0] + e[0]) * notch) / 2, (p[1] + d[1] * L + q[1] + e[1] * M - (d[1] + e[1]) * notch) / 2]); }
  }
  return out;
 };
 const band = (k0, k1, notch, col) => poly([...row(k0, 0), ...row(k1, notch).reverse()], col);
 // La franja de color solo en las plumas de afuera, las largas.
 band(0, 1, 2, cols.base);
 if (cols.tip) band(k => k < .3 ? 1 : lerp(.85, .62, (k - .3) / .7), 1, 2, cols.tip);
 if (cols.tip2) band(k => k < .5 ? 1 : .9, 1, 2, cols.tip2);
 for (let i = 1; i < n; i++) { const p = pts[i], d = dirs[i], L = lens[i]; ln(p[0] + d[0] * L * .4, p[1] + d[1] * L * .46, p[0] + d[0] * (L - 1.5), p[1] + d[1] * (L - 1.5), cols.dark); }
 band(0, .5, 1.1, cols.dark); band(0, .44, 1.1, cols.cov); band(0, .18, .7, cols.light);
 ln(...S, ...W, cols.light); ln(...W, ...T, cols.light);
}

/* ---------- Qué está haciendo cada uno ---------- */
// Quieto, cada animal elige algo para hacer un rato: [mínimo, máximo, peso]. Mientras dura, no sale a caminar.
const MOODS = {
 pegasus: {idle: [3, 6, 3], graze: [5, 10, 3], wings: [2.4, 3.2, 1.2], rear: [1.8, 1.8, .7], sleep: [14, 24, .8]},
 crystaldeer: {idle: [3, 6, 3], graze: [5, 9, 3], leap: [.8, .8, .9], sleep: [14, 22, .8]},
 phoenixling: {idle: [1.5, 3, 2], peck: [1.4, 3, 3], flutter: [1.4, 1.8, 1.4], sleep: [10, 18, .6]},
 chansin: {idle: [3, 6, 3], sniff: [3, 6, 2], wings: [2, 3, 1.2], sleep: [14, 24, 1]},
 licon: {idle: [3, 7, 3], wings: [2.4, 3.4, 1.4], sleep: [16, 26, .8]}
};
const kindOf = n => n.kind === 'pet' ? n.pet : n.kind;
const PET_TIME = 2.6;
const poseOf = Z.skyAnimalPose = function (n) { if (n.pose) return n.pose; if (n.petted > 0) return 'pet'; if (n.moving) return 'walk'; return n.mood ? n.mood.pose : 'idle'; };
// Cuánto lleva y cuánto le falta a lo que está haciendo, en segundos (para entrar y salir de a poco).
function moodTimes(n) { const m = n.mood; if (n.pose || !m) return [99, 99]; return [m.len - m.t, m.t]; }
function envelope(n, inS, outS) { const [a, b] = moodTimes(n); return clamp(Math.min(a / inS, b / outS), 0, 1); }
function moodProgress(n, time, period) { const m = n.mood; if (n.pose || !m || !m.len) return (time / period) % 1; return clamp(1 - m.t / m.len, 0, 1); }
Z.UPDATERS.push(function (dt) {
 const W = this.world; if (!W || !W.npcs) return;
 for (const n of W.npcs) {
  const table = MOODS[kindOf(n)]; if (!table) continue;
  if (n.petted > 0) n.petted = Math.max(0, n.petted - dt);
  const m = n.mood || (n.mood = {pose: 'idle', t: 1 + hash(n.homeX || 0, n.homeY || 0) * 4, len: 5});
  m.t -= dt;
  // Caminando no hace otra cosa; elige recién cuando se queda quieto.
  if (n.moving) { if (m.pose !== 'idle' || m.t <= 0) Object.assign(m, {pose: 'idle', t: 1 + Math.random() * 2, len: 3}); continue; }
  if (m.t <= 0) {
   const keys = Object.keys(table), total = keys.reduce((s, k) => s + table[k][2], 0);
   let r = Math.random() * total, pick = keys[0]; for (const k of keys) { r -= table[k][2]; if (r <= 0) { pick = k; break; } }
   const [a, b] = table[pick]; m.pose = pick; m.t = m.len = a + Math.random() * (b - a);
  }
  if (m.pose !== 'idle' && !n.static) n.wait = Math.max(n.wait || 0, m.t);
 }
});
// Acariciado: se despierta, se queda quieto y pone cara de contento.
function petted(n) { if (!n || !MOODS[kindOf(n)]) return; n.petted = PET_TIME; n.mood = {pose: 'idle', t: PET_TIME, len: PET_TIME}; }
const baseTalk = P.talkTo;
P.talkTo = function (n) { petted(n); return baseTalk.apply(this, arguments); };
const basePetInteract = P.petInteract;
P.petInteract = function (n) { petted(n); return basePetInteract.apply(this, arguments); };

/* ---------- Caballo alado ---------- */
// Pelaje claro, crin y cola largas en degradé y alas de plumas con las puntas del color de la crin.
const PEG = {
 white: {coat: '#f6f3f9', shade: '#d6cfe4', dark: '#aa9fc6', light: '#ffffff', mane: ['#4a3a9e', '#7a62d6', '#6aaaf0', '#c4dcff'], hoof: '#4a4060', gem: ['#3a78d8', '#9cd0ff']},
 cream: {coat: '#f7ead4', shade: '#dfc8a6', dark: '#b89a7a', light: '#fffaf0', mane: ['#8a3a78', '#c862a6', '#f096c0', '#ffd8ea'], hoof: '#5a4038', gem: ['#d0508e', '#ffb8d8']},
 silver: {coat: '#e6ebf2', shade: '#c0c9d8', dark: '#8f9bb2', light: '#ffffff', mane: ['#22508e', '#3a7ad6', '#6ab8f2', '#ccecff'], hoof: '#3a4458', gem: ['#2a9ac8', '#9ae8ff']}
};
const pegWing = (A, far) => far ? {line: A.dark, dark: A.dark, base: A.shade, cov: A.shade, light: A.coat, tip: A.mane[0], tip2: A.mane[1]}
 : {line: A.shade, dark: A.shade, base: A.coat, cov: A.light, light: A.light, tip: A.mane[2], tip2: A.mane[3]};
function pegasus(c, n, time) {
 const A = PEG[n.coat] || PEG.white, seed = n.homeX || 0, pose = poseOf(n), sleep = pose === 'sleep', fly = pose === 'fly', rear = pose === 'rear';
 const [since, left] = moodTimes(n), asleep = sleep && since > 1.6 && left > 1.2;
 const rk = rear ? ease(Math.min(1, Math.min(since, left) / .45)) : 0, open = pose === 'wings' ? envelope(n, .4, .4) : rear ? rk : fly ? 1 : 0;
 const ph = time * 1.6 + hash(seed, 1), breath = Math.sin(time * 1.7 + seed) * .6, lift = fly ? 13 + Math.sin(time * 4 + seed) * 2 : 0;
 const flap = fly ? Math.sin(time * 9 + seed) : pose === 'wings' ? Math.sin(time * 6 + seed) * .6 : pose === 'pet' ? Math.sin(time * 10) * .3 : Math.sin(time * 1.4 + seed) * .12;
 sprite(c, n.x, n.y, '#2a2440', n.faceLeft, fly ? 30 : 42, 7, () => {
  const hip = [-11, -21], sh = [9, -21], ground = -12;
  const legCol = far => far ? [A.shade, A.dark] : [A.coat, A.shade];
  const hoof = (x, y) => poly([[x - 2, y - 2], [x + 2.2, y - 2], [x + 2.6, y], [x - 2, y]], A.hoof);
  const drawLeg = (hx, hy, f, front, far) => {
   const [col, sh2] = legCol(far), kn = knee(hx, hy, f[0], f[1], 11, 11.5, front ? -1 : 1);
   limb(hx, hy, kn[0], kn[1], front ? 5 : 6, 3.2, col); ell(kn[0], kn[1], 1.8, 1.8, col); limb(kn[0], kn[1], f[0], f[1] - 1.5, 3, 2.4, col);
   ln(kn[0] + (front ? 1 : -1), kn[1] + 1, f[0] + (front ? 1 : -1) * .5, f[1] - 3, sh2);
   ell(f[0], f[1] - 2.2, 1.8, 1.2, A.light); hoof(f[0], f[1]);
  };
  // Dónde va cada pie: al paso (cuatro tiempos), parado, encogido en el aire o pataleando parado en dos patas.
  const foot = (front, far) => {
   const base = front ? sh : hip;
   if (pose === 'walk') { const s = stride(ph + (front ? .25 : 0) + (far ? .5 : 0), 4.5, 3); return [base[0] + s[0], s[1]]; }
   if (fly) return front ? [base[0] + 6 - (far ? 2 : 0), -9] : [base[0] - 10 + (far ? 2 : 0), -9];
   return [base[0] + (front ? (far ? -2 : 1) : (far ? 2 : -1)), 0];
  };
  const legs = far => {
   const [col] = legCol(far), o = far ? -2.5 : 0;
   for (const front of [false, true]) {
    if (rear && front) { const paw = Math.sin(time * 9) * 2 * rk, fx = sh[0] + 6 - (far ? 2 : 0), fy = -12 - (far ? 0 : paw); drawLeg(sh[0], sh[1], [lerp(foot(true, far)[0], fx, rk), lerp(0, fy, rk)], true, far); continue; }
    if (rear) continue; // las de atrás van afuera del giro
    // Echado: las de adelante dobladas bajo el pecho y la de atrás con el vaso para adelante.
    if (sleep && front) { limb(sh[0], -20, sh[0] + 5 + o, -14.5, 5, 3.6, col); limb(sh[0] + 5 + o, -14.5, sh[0] - 3 + o, -13.4, 3.2, 2.6, col); hoof(sh[0] - 4 + o, ground); continue; }
    if (sleep) { limb(hip[0], -20, hip[0] + 9 + o, -14.5, 6.5, 4, col); limb(hip[0] + 9 + o, -14.5, hip[0] + 15 + o, -13.4, 3.2, 2.6, col); hoof(hip[0] + 16 + o, ground); continue; }
    drawLeg(front ? sh[0] : hip[0], -21, foot(front, far), front, far);
   }
  };
  const rearHind = far => drawLeg(hip[0], hip[1], [hip[0] + (far ? 3 : 1) + 2 * rk, 0], false, far);
  // Cabeza: dónde queda la nuca (Pl) y la punta del hocico (Mz) según lo que hace.
  const graze = pose === 'graze' ? envelope(n, .6, .6) : 0, chew = Math.round(Math.sin(time * 7) * .6);
  let Pl = [17, -41 + breath * .5], Mz = [25, -34 + breath * .5];
  if (pose === 'pet') { Pl = [17, -43]; Mz = [25, -39]; }
  if (graze) { Pl = mix(Pl, [22, -17], graze); Mz = mix(Mz, [25, -4 + chew], graze); }
  if (sleep) { const nod = asleep ? Math.sin(time * 1.2) * .6 : 0; Pl = asleep ? [17, -32 + nod] : [16, -37]; Mz = asleep ? [24, -25 + nod] : [24, -31]; }
  if (fly) { Pl = [19, -41]; Mz = [27, -36]; }
  const happy = pose === 'pet' || asleep;
  const wingAt = far => {
   const S = [3 + (far ? 3 : 0), -31 - (far ? 1 : 0) + breath * .4];
   const foldW = [-5, -41], foldT = [-18, -47], upW = [-3, -48 - flap * 4], upT = [-11, -64 - flap * 7], downW = [-5, -37], downT = [-23, -27];
   let Wp = mix(foldW, upW, open), Tp = mix(foldT, upT, open);
   if (fly && flap < 0) { Wp = mix(upW, downW, -flap); Tp = mix(upT, downT, -flap); }
   if (sleep) { Wp = [-6, -37]; Tp = [-20, -38]; }
   Tp = [Tp[0], Tp[1] + flap * (1 - open) * 3];
   const o = far ? [3, -2] : [0, 0];
   wing(S, [Wp[0] + o[0], Wp[1] + o[1]], [Tp[0] + o[0], Tp[1] + o[1]], {n: 8, len: [4, 16 + open * 3], drop: open > .5 ? [-1, .25] : [-.35, 1], cols: pegWing(A, far)});
  };
  const upper = () => {
   wingAt(true); legs(true);
   // Cola larga que flamea; caminando o volando se va para atrás. Encabritado es más corta; echado, queda en el piso.
   const back = pose === 'walk' ? 3 : fly ? 7 : 0, sw = Math.sin(time * 2.4 + seed), drop = rear ? .6 : 1;
   for (let s = 0; s < 4; s++) {
    const w = Math.sin(time * 3 + s * .9 + seed) * 1.6, o = s - 1.5;
    const pts = sleep ? [[-17, -27 + o * .5], [-22, -23 + o * .6], [-27 - o, -17 + o * .3], [-31 - o, -13.5], [-35 - o * 1.5 + sw, -13]]
     : [[-17, -29 + o * .6], [-22 - back * .4, -28 + o + w * .4], [-25 - back + sw, -28 + (8 + o + w) * drop], [-26 - back * 1.5 + sw * 1.4, -28 + (18 + o * 1.4 - back + w) * drop], [-24 - back * 2 + sw * 2, -28 + (25 - back * 1.5 + o) * drop]];
    strand(pts, 3.6 - s * .4, 1, A.mane[[0, 1, 2, 1][s]]);
   }
   if (!sleep) strand([[-17, -30], [-22, -28], [-24 - back + sw, -28 + 8 * drop]], 2, 1, A.mane[3]);
   // El cuerpo: barriga, pecho y anca, con la panza en sombra y el lomo con brillo.
   ell(0, -24 + breath * .3, 13.5, 7.8, A.shade); ell(10, -25, 6.5, 7.8, A.shade); ell(-11, -26, 7.5, 7.8, A.shade);
   ell(0, -26 + breath * .3, 13, 6.4, A.coat); ell(10, -27, 5.8, 6.6, A.coat); ell(-11, -27.5, 6.8, 6.6, A.coat);
   ell(-2, -30.5 + breath * .3, 10, 2.4, A.light); ell(-12, -31, 4.2, 2, A.light); ell(11, -29, 3, 2.4, A.light);
   ln(-6, -18.5, 6, -18.5, A.dark);
   // Marcas de gema en el anca.
   const g = A.gem; poly([[-13, -26], [-11, -28.5], [-9, -26], [-11, -23.5]], g[0]); dot(-11, -27, g[1]); poly([[-16, -23], [-15, -24.5], [-14, -23], [-15, -21.5]], g[0]);
   legs(false);
   // Cuello grueso que sale del pecho.
   const nb = [9, -28];
   limb(nb[0], nb[1], Pl[0], Pl[1] + 2, 9, 5.5, A.coat); ell(nb[0], nb[1] + 1, 5, 5, A.coat);
   limb(nb[0] + 3, nb[1] + 4, Pl[0] + 2, Pl[1] + 4, 3, 2, A.shade);
   // Cabeza: cráneo, hocico largo, ollar, ojo y oreja.
   const dx = Mz[0] - Pl[0], dy = Mz[1] - Pl[1], dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, px = uy, py = -ux;
   ell(Pl[0] + ux * 2, Pl[1] + uy * 2, 4.6, 3.8, A.coat, Math.atan2(uy, ux));
   limb(Pl[0] + ux * 2, Pl[1] + uy * 2, Mz[0], Mz[1], 7, 4.6, A.coat);
   limb(Pl[0] + ux * 3 - px * 2.4, Pl[1] + uy * 3 - py * 2.4, Mz[0] - px * 1.4, Mz[1] - py * 1.4, 2, 1.6, A.shade);
   ell(Mz[0] - ux * 1.2, Mz[1] - uy * 1.2, 2.2, 2.3, A.shade); dot(Mz[0] - ux * 1.5 + px * .5, Mz[1] - uy * 1.5 + py * .5, '#5a4a6a');
   const ex = Pl[0] + ux * 3 + px * 1.2, ey = Pl[1] + uy * 3 + py * 1.2;
   if (happy) { dot(ex - 1, ey, A.dark, 2, 1); dot(ex - 2, ey - 1, A.dark); } else { dot(ex - 1, ey - 1, '#1e1a2e', 2, 2); dot(ex - 1, ey - 1, '#ffffff'); dot(ex, ey, A.mane[2]); }
   if (pose === 'pet') dot(ex - 2, ey + 2, '#f2a6c8', 2, 1);
   poly([[Pl[0] - 2 + px * 2, Pl[1] + py * 2], [Pl[0] - 3 + px * 7 - ux, Pl[1] + py * 7 - uy], [Pl[0] + 1 + px * 3, Pl[1] + py * 3]], A.coat);
   dot(Pl[0] - 2 + px * 4, Pl[1] + py * 4, A.shade);
   // Crin: mechones de colores desde la nuca hasta la cruz, y el flequillo.
   // Nace en el borde de arriba del cuello y cae para abajo. Al pastar, el cuello baja y su borde queda más adelante:
   // la crin lo acompaña por afuera, con mechones más cortos que siguen la línea del cuello.
   const nx = Pl[0] - 1 + graze * 3.5, ny = Pl[1] - 1 - graze * .5, cx = 1 + graze * 6, cy = -32 - graze * 2, hump = graze * 3, short = 1 - graze * .45, nl = Math.hypot(nx - cx, ny - cy) || 1, tx = (cx - nx) / nl * .5, ty = (cy - ny) / nl * .5, fl = Math.hypot(tx, 1 + ty) || 1, fall = mix([tx / fl, (1 + ty) / fl], [(nx - cx) / nl * .9, (ny - cy) / nl * .9], graze);
   const crest = k => { const [x, y] = mix([nx, ny], [cx, cy], k), b = Math.sin(k * Math.PI) * hump; return [x - (ny - cy) / nl * -b, y - (nx - cx) / nl * b]; };
   strand([crest(0), crest(.5), crest(1)].map(([x, y]) => [x + fall[0] * 1.5, y + fall[1] * 1.5]), 4, 3, A.mane[1]);
   for (let j = 0; j < 6; j++) {
    const k = j / 5, r = crest(k), w = Math.sin(time * 3 + j + seed) * .8;
    strand([[r[0] - fall[0] * 1.5, r[1] - fall[1] * 1.5], [r[0] + (fall[0] * 3 + tx * 2) * short + w * .5, r[1] + (fall[1] * 3 + ty * 2) * short], [r[0] + (fall[0] * 6 + tx * 4) * short - w * .5, r[1] + (fall[1] * 6 + ty * 4) * short]], 3.2, 1, A.mane[[2, 1, 2, 0, 1, 3][j]]);
   }
   strand([[Pl[0] + px * 2, Pl[1] + py * 2], [Pl[0] + ux * 3 + px * 1, Pl[1] + uy * 3 + py * 1], [Pl[0] + ux * 5 - px * 1, Pl[1] + uy * 5 - py]], 2.4, 1, A.mane[2]);
   wingAt(false);
  };
  if (rear) rearHind(true);
  turn(rear ? -.62 * rk : fly ? -.06 : 0, hip[0], hip[1], upper, 0, -lift + (sleep ? 12 : 0));
  if (rear) rearHind(false);
 });
 const f = n.faceLeft ? -1 : 1;
 if (asleep) snore(c, n.x + f * 26, n.y - 30, time, hash(seed, 2));
 if (fly || pose === 'wings') for (let k = 0; k < 3; k++) { const p2 = (time * .9 + k / 3 + hash(seed, k)) % 1; c.globalAlpha = 1 - p2; sparkle(c, n.x - f * (6 + k * 6), n.y - 44 - lift - p2 * 16, 1, A.mane[3]); c.globalAlpha = 1; }
}

/* ---------- Ciervo de cristal ---------- */
// Violeta con el lomo estrellado, panza clara y cuernos de cristal que brillan de turquesa a rosa.
const DEER = [
 {body: '#7a54c8', shade: '#5a3aa0', dark: '#3c2670', light: '#a684e6', belly: '#f0e4f6', hoof: '#26183e', antler: ['#4ad8f0', '#6ac8ff', '#a88cff', '#e88ae8', '#ffc8f4'], eye: '#7ff6ff', star: '#e8f6ff'},
 {body: '#2f8f8c', shade: '#1f6a6c', dark: '#134448', light: '#5cc0b0', belly: '#e8f6ee', hoof: '#12302e', antler: ['#ffd36a', '#ffaa8a', '#ff8ad0', '#c890ff', '#f0e0ff'], eye: '#fff0a0', star: '#f4fff8'}
];
// Cuerno ramificado: el tronco sube y se curva para atrás, con varias puntas. El color va de la base a las puntas.
function antler(x, y, A, far) {
 const col = k => far ? A.shade : A.antler[Math.min(4, Math.floor(k * 4.99))];
 const beam = [[x, y], [x - 1, y - 5], [x - 3, y - 10], [x - 3, y - 15], [x - 1, y - 19]];
 for (let i = 0; i < beam.length - 1; i++) { const k = i / (beam.length - 1); limb(beam[i][0], beam[i][1], beam[i + 1][0], beam[i + 1][1], lerp(2.4, 1.4, k), lerp(2, 1.2, k), col(k)); }
 const tine = (a, b, k) => { limb(a[0], a[1], b[0], b[1], 1.4, 1, col(k)); if (!far) dot(b[0], b[1], A.antler[4]); };
 tine(beam[1], [x + 3, y - 9], .4); tine([x + 3, y - 9], [x + 4, y - 12], .55);
 tine(beam[2], [x - 7, y - 13], .5); tine([x - 7, y - 13], [x - 8, y - 17], .75);
 tine(beam[3], [x + 1, y - 18], .7); tine(beam[3], [x - 6, y - 20], .9);
 if (!far) { dot(x - 1, y - 19, A.antler[4]); dot(x - 2, y - 6, A.antler[0]); }
}
function deer(c, n, time) {
 const A = DEER[n.variant ? 1 : 0], seed = n.homeX || 0, pose = poseOf(n), sleep = pose === 'sleep';
 const [since, left] = moodTimes(n), asleep = sleep && since > 1.6 && left > 1.2;
 const ph = time * 2 + hash(seed, 3), breath = Math.sin(time * 2 + seed) * .5;
 const lk = pose === 'leap' ? moodProgress(n, time, .8) : 0, hop = pose === 'leap' ? Math.sin(lk * Math.PI) * 11 : 0, tilt = pose === 'leap' ? (lk - .5) * .5 : 0;
 const glowK = .5 + Math.sin(time * 2.4 + seed) * .5;
 sprite(c, n.x, n.y, '#221840', n.faceLeft, 30, 5, () => {
  const hip = [-9, -18], sh = [8, -18], ground = -10;
  const leg = (front, far) => {
   const col = far ? A.shade : A.body, base = front ? sh : hip;
   if (sleep) { const kx = base[0] + (front ? 4 : 6), fx = base[0] + (front ? -3 : 10) + (far ? 2 : 0); limb(base[0], -17, kx, ground - 1.5, 3.6, 2.4, col); limb(kx, ground - 1.5, fx, ground - 1, 2.2, 1.8, col); dot(fx - 1, ground - 2, A.hoof, 2, 2); return; }
   let f;
   if (pose === 'walk') { const s = stride(ph + (front ? .25 : 0) + (far ? .5 : 0), 4, 3); f = [base[0] + s[0], s[1]]; }
   else if (pose === 'leap') { const tuck = Math.sin(lk * Math.PI); f = front ? [base[0] + 5 + tuck * 3, -6 * tuck] : [base[0] - 6 - tuck * 3, -5 * tuck]; }
   else f = [base[0] + (front ? (far ? -1.5 : 1) : (far ? 1.5 : -1)), 0];
   const kn = knee(base[0], base[1], f[0], f[1], 9.5, 9.5, front ? -1 : 1);
   limb(base[0], base[1], kn[0], kn[1], front ? 3.6 : 4.4, 2.2, col); limb(kn[0], kn[1], f[0], f[1] - 1, 2.2, 1.7, col); dot(f[0] - 1, f[1] - 2, A.hoof, 2, 2);
  };
  const graze = pose === 'graze' ? envelope(n, .5, .5) : 0, chew = Math.round(Math.sin(time * 6) * .5);
  let Pl = [14, -36 + breath * .4], Mz = [20, -31 + breath * .4];
  if (pose === 'idle') { const look = Math.sin(time * .7 + seed) > .5 ? 1 : 0; Pl = [14, -36 - look]; Mz = [20, -32 - look * 2]; }
  if (pose === 'pet') { Pl = [14, -38]; Mz = [20, -35]; }
  if (graze) { Pl = mix(Pl, [19, -13], graze); Mz = mix(Mz, [22, -3 + chew], graze); }
  if (sleep) { Pl = asleep ? [15, -27] : [13, -33]; Mz = asleep ? [21, -21] : [19, -28]; }
  const body = () => {
   leg(true, true); leg(false, true);
   // Colita clara levantada.
   poly([[-14, -24], [-18, -28 + Math.sin(time * 4 + seed)], [-16, -22]], A.belly); dot(-17, -27, A.light);
   ell(0, -21 + breath * .3, 11, 5.8, A.shade); ell(8, -22, 5.4, 6.2, A.shade); ell(-9, -22, 6, 5.8, A.shade);
   ell(0, -22.5 + breath * .3, 10.5, 4.6, A.body); ell(8, -23, 4.8, 5, A.body); ell(-9, -23.5, 5.4, 4.6, A.body);
   ell(-1, -26 + breath * .3, 8, 1.8, A.light); ell(-10, -26.5, 3, 1.4, A.light);
   ell(1, -17.5, 7.5, 1.6, A.belly); ell(11, -22, 2.6, 4, A.belly);
   // Estrellas en el lomo: titilan cada una a su ritmo.
   for (let k = 0; k < 9; k++) { const sx = -13 + hash(k, 4) * 24, sy = -27 + hash(k, 9) * 7; dot(sx, sy, Math.sin(time * 3 + k * 1.7 + seed) > .2 ? A.star : A.light); }
   leg(true, false); leg(false, false);
   // Cuello fino, con la garganta clara.
   limb(8, -25, Pl[0], Pl[1] + 1.5, 6, 3.8, A.body); limb(10, -21, Pl[0] + 1.5, Pl[1] + 3, 2.4, 1.6, A.belly);
   const dx = Mz[0] - Pl[0], dy = Mz[1] - Pl[1], dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, px = uy, py = -ux;
   // Cuerno de atrás (más oscuro), cabeza, oreja y cuerno de adelante.
   antler(Pl[0] + px * 2.5 + 1.5, Pl[1] + py * 2.5, A, true);
   ell(Pl[0] + ux * 1.6, Pl[1] + uy * 1.6, 3.6, 3, A.body, Math.atan2(uy, ux));
   limb(Pl[0] + ux * 1.5, Pl[1] + uy * 1.5, Mz[0], Mz[1], 4.6, 2.6, A.body); limb(Pl[0] + ux * 2 - px * 1.6, Pl[1] + uy * 2 - py * 1.6, Mz[0] - px * .8, Mz[1] - py * .8, 1.4, 1.2, A.belly);
   dot(Mz[0] - .5, Mz[1] - 1, A.dark);
   const ex = Pl[0] + ux * 2.2 + px * .8, ey = Pl[1] + uy * 2.2 + py * .8;
   if (pose === 'pet' || asleep) dot(ex - 1, ey, A.dark, 2, 1); else { dot(ex - 1, ey - 1, A.eye, 2, 2); dot(ex, ey - 1, '#ffffff'); }
   if (pose === 'pet') dot(ex - 1, ey + 2, '#ffa8d8', 2, 1);
   const flick = Math.sin(time * 5 + seed) > .93 ? 1 : 0;
   poly([[Pl[0] - 1 + px, Pl[1] + py], [Pl[0] - 6 + px * 2.5, Pl[1] + py * 2.5 - 1 - flick], [Pl[0] - 1 + px * 2.6, Pl[1] + py * 2.6 + 1]], A.body); dot(Pl[0] - 4 + px * 2, Pl[1] + py * 2, A.belly);
   antler(Pl[0] + px * 2.5, Pl[1] + py * 2.5, A, false);
  };
  turn(tilt, 0, -20, body, 0, -hop + (sleep ? 10 : 0));
 });
 // Brillo de los cuernos y chispitas.
 const f = n.faceLeft ? -1 : 1, top = sleep ? -34 : pose === 'graze' ? -24 : -46;
 Px.glow(c, n.x + f * 13, n.y + top - hop, 12, A.antler[1], .18 + glowK * .14);
 for (let k = 0; k < 3; k++) { const p2 = (time * .6 + k / 3 + hash(seed, k)) % 1; c.globalAlpha = Math.sin(p2 * Math.PI); sparkle(c, n.x + f * (8 + hash(k, seed) * 12), n.y + top - hop - 4 - p2 * 10, p2 > .5 ? 1 : 0, A.star); c.globalAlpha = 1; }
 if (asleep) snore(c, n.x + f * 22, n.y - 22, time, hash(seed, 2));
}

/* ---------- Fénix chiquito ---------- */
const FIRE = ['#7a1a10', '#c8321e', '#f05a28', '#ff8a32', '#ffc04a', '#fff0a0'];
function phoenix(c, n, time) {
 const seed = n.homeX || 0, pose = poseOf(n), sleep = pose === 'sleep';
 const [since, left] = moodTimes(n), asleep = sleep && since > 1 && left > .8;
 const hop = pose === 'walk' ? Math.abs(Math.sin(time * 11 + seed)) * 3 : 0;
 const fk = pose === 'flutter' ? moodProgress(n, time, 1.6) : 0, lift = pose === 'flutter' ? Math.sin(fk * Math.PI) * 10 : 0, flapping = pose === 'flutter' || pose === 'pet';
 const peck = pose === 'peck' && Math.sin(time * 9 + seed) > .2, fl = Math.sin(time * 18 + seed), low = sleep ? 2 : 0;
 sprite(c, n.x, n.y, '#3a140c', n.faceLeft, 11, 3, () => turn(0, 0, 0, () => {
  // Cola: tres plumas largas de fuego que ondean.
  for (let s = 0; s < 3; s++) {
   const w = Math.sin(time * 5 + s * 1.3 + seed) * 1.5, o = s - 1;
   strand([[-3, -7 + low], [-7, -8 + o * 2 + w * .3 + low], [-11, -10 + o * 3 + w + low], [-14, -13 + o * 4 + w * 1.4 + low]], 2.6, 1, FIRE[[2, 3, 2][s]]);
   dot(-14, -14 + o * 4 + w * 1.4 + low, FIRE[5 - s % 2]);
  }
  // Patitas.
  if (!sleep && !lift) { ln(-1, -3, -1, 0, '#d9a03f'); ln(1, -3, 2, 0, '#d9a03f'); dot(-2, 0, '#d9a03f', 2, 1); dot(2, 0, '#d9a03f', 2, 1); }
  // Cuerpo redondo: rojo arriba, naranja y amarillo en el pecho.
  ell(0, -7 + low, 5, 4.2, FIRE[1]); ell(1, -6.5 + low, 3.8, 3.2, FIRE[3]); ell(2, -5.5 + low, 2.2, 2, FIRE[4]);
  // Ala: plegada sobre el costado o batiendo.
  const wy = -8 + low;
  if (flapping) { const up = fl > 0; for (let k = 0; k < 3; k++) limb(-1, wy, -4 - k * 1.5, wy + (up ? -6 + k : 3 + k), 2.2, 1, FIRE[[1, 2, 3][k]]); }
  else { ell(-1.5, wy + .5, 3.4, 2.2, FIRE[0]); ell(-1.5, wy, 3, 1.7, FIRE[1]); ln(-4, wy + 1, -1, wy + 1, FIRE[2]); ln(-5, wy + 2, -2, wy + 2, FIRE[0]); }
  // Cabeza con copete de llamas y pico.
  let hx = 4, hy = -11; if (peck) { hx = 6; hy = -5; } if (sleep) { hx = asleep ? 1 : 3; hy = asleep ? -9 : -8; }
  for (let k = 0; k < 3; k++) { const w = Math.sin(time * 9 + k * 2 + seed) * .8; strand([[hx - 1 + k * .5, hy - 2], [hx - 3 + k + w, hy - 5 - k * .5], [hx - 5 + k * 1.5 + w, hy - 7 - k]], 1.8, .8, FIRE[[3, 4, 5][k]]); }
  ell(hx, hy, 2.8, 2.6, FIRE[2]); dot(hx - 1, hy - 2, FIRE[4], 2, 1);
  if (!asleep) poly([[hx + 2, hy - .5], [hx + 4.5, hy + .5], [hx + 2, hy + 1.5]], '#ffd060');
  if (asleep || pose === 'pet') dot(hx, hy - 1, '#3a140c', 2, 1); else { dot(hx + 1, hy - 1, '#2a1410'); dot(hx + 1, hy - 2, '#fff0a0'); }
 }, 0, -hop - lift));
 // Brasa: brillo y chispitas que suben.
 Px.glow(c, n.x, n.y - 8 - lift - hop, asleep ? 7 : 11, '#ffb347', asleep ? .18 : .3 + Math.sin(time * 6 + seed) * .05);
 for (let k = 0; k < 3; k++) { const p2 = (time * (asleep ? .3 : .8) + k / 3 + hash(seed, k)) % 1; c.globalAlpha = 1 - p2; Px.rect(c, Math.round(n.x + (hash(k, seed) - .5) * 10 + Math.sin(p2 * 6 + k) * 2), Math.round(n.y - 10 - lift - p2 * 14), 1, 1, p2 < .4 ? '#fff0a0' : '#ff8a32'); c.globalAlpha = 1; }
 if (asleep) snore(c, n.x + (n.faceLeft ? -8 : 8), n.y - 12, time, hash(seed, 2));
}

/* ---------- Chansín ---------- */
// Una bestia grandota y peluda, con alas de plumas tornasoladas (violeta y turquesa) levantadas sobre el lomo.
const CHANSIN = {brown: ['#c2a080', '#94765a', '#e2c8a6', '#5e4636'], cream: ['#eedcbc', '#c8b08a', '#fff4de', '#8a7458'], snow: ['#f2f2f6', '#cdd2de', '#ffffff', '#8e94a6'], rose: ['#f2d0dc', '#d2a6b8', '#fff0f6', '#9a7484']};
const CH_NEAR = {line: '#1e1446', dark: '#4a2e96', base: '#6a46c0', cov: '#8a68d8', light: '#b89cf0', tip: '#2aa8a0', tip2: '#8af0e0'};
const CH_FAR = {line: '#140e30', dark: '#2a1e5a', base: '#3a2878', cov: '#46308a', light: '#5a44a0', tip: '#1a6a66', tip2: '#2a9a90'};
const CH_GLOW = {line: '#1e6a4a', dark: '#3a9a8a', base: '#5ad0a8', cov: '#8af0c8', light: '#d0ffe8', tip: '#b8ffd0', tip2: '#ffffff'};
function chansinBody(c, n, time, coat, opts = {}) {
 const A = CHANSIN[coat] || CHANSIN.brown, seed = n.homeX || 0, dance = !!opts.dance, lunge = !!opts.lunge;
 const pose = dance ? 'dance' : lunge ? 'lunge' : poseOf(n), sleep = pose === 'sleep';
 const [since, left] = moodTimes(n), asleep = sleep && since > 1.6 && left > 1.2;
 const open = dance || lunge ? 1 : pose === 'wings' ? envelope(n, .4, .4) : 0;
 const flap = Math.sin(time * (dance ? 14 : lunge ? 20 : pose === 'wings' ? 7 : 1.6) + seed);
 const breath = Math.sin(time * 1.6 + seed) * .7, step = pose === 'walk' ? Math.sin(time * 9 + seed) : 0;
 const bounce = dance ? Math.abs(Math.sin(time * 10)) * 4 : pose === 'walk' ? Math.abs(step) * 1.5 : 0, squash = sleep ? 3 : 0;
 const spin = dance && Math.sin(time * 5) > 0, lean = lunge ? 3 : 0;
 sprite(c, n.x, n.y, '#2a1e1a', !!n.faceLeft !== spin, 32, 6, () => {
  const wingAt = far => {
   const S = [-1 + (far ? 4 : 0), -25 - (far ? 1 : 0) + breath * .5 + squash], o = far ? 3 : 0;
   let Wp = mix(far ? [-5, -40] : [-9, -36], [-6, -45 - flap * 3], open), Tp = mix(far ? [-14, -49] : [-22, -38], [-19 - flap * 2, -57 - flap * 5], open);
   if (lunge) { Wp = [2, -40]; Tp = [15 + flap * 2, -47 + flap * 3]; }
   if (sleep) { Wp = [-9, -30 + squash]; Tp = [-21, -28 + squash]; }
   Tp = [Tp[0], Tp[1] + (1 - open) * flap * 1.5];
   wing(S, [Wp[0] + o, Wp[1]], [Tp[0] + o, Tp[1]], {n: 7, len: [4, 14 + open * 3], drop: lunge ? [.2, 1] : open > .5 ? [-1, .2] : [-.3, 1], cols: dance ? (far ? CH_FAR : CH_GLOW) : far ? CH_FAR : CH_NEAR});
  };
  turn(lean * .03, 0, -2, () => {
   wingAt(true);
   // Patas de atrás.
   for (const [lx, d] of [[-9, step], [3, -step]]) { fur(lx + d * 1.5, -3.5, 4, 3.2, A[3], seed + lx, 1); for (let q = 0; q < 3; q++) dot(lx + d * 1.5 - 2 + q * 2, -1, '#2a1e18'); }
   // La bola de pelo: sombra abajo, pelo y brillo arriba, con mechones.
   const by = -15 + breath * .5 + squash;
   fur(0, by + 1, 16.5, 13 - squash * .6, A[3], seed, 2.2); fur(0, by, 15.5, 12 - squash * .6, A[1], seed + 1, 2); fur(-1, by - 2.5, 13.5, 9 - squash * .5, A[0], seed + 2, 1.8);
   fur(-3, by - 7, 8, 4, A[2], seed + 3, 1.2);
   for (let k = 0; k < 16; k++) { const fx = -13 + hash(seed, k) * 24, fy = by - 9 + hash(k, seed) * 16; ln(fx, fy, fx - 1, fy + 2, k % 3 ? A[1] : A[2]); }
   for (let k = -12; k <= 12; k += 3) ln(k, by + 10 - squash, k + 1, by + 12 - squash, A[3]);
   // Patas de adelante, cortas y con garritas.
   if (!sleep) for (const [lx, d] of [[-4, -step], [7, step]]) { fur(lx + d * 1.5, -4, 3.8, 3.8, A[1], seed + lx * 3, 1); fur(lx + d * 1.5 - .5, -4.5, 2.6, 2.6, A[0], seed + lx, .8); for (let q = 0; q < 3; q++) dot(lx + d * 1.5 - 2 + q * 2, -1, '#f2ede2'); }
   // Cabeza adelante y arriba, metida en el pelo: cara clara, orejitas, ojos, nariz.
   const sniff = pose === 'sniff' ? envelope(n, .5, .5) : 0, hx = 11 + sniff * 2 + lean, hy = by - 5 + sniff * 8 + (asleep ? 4 : 0) + (pose === 'pet' ? -1 : 0);
   fur(hx, hy, 8.5, 7.5, A[3], seed + 7, 1.4); fur(hx, hy, 7.5, 6.5, A[0], seed + 8, 1.2); ell(hx + 2, hy + 1.5, 4.8, 3.8, A[2]);
   fur(hx - 3, hy - 7, 2.6, 2.4, A[1], seed + 9, .8); fur(hx + 4, hy - 7, 2.6, 2.4, A[1], seed + 10, .8); dot(hx - 3, hy - 7, '#d89aa8'); dot(hx + 4, hy - 7, '#d89aa8');
   const blink = ((time + seed * .01) % 3.8) < .14;
   if (asleep || pose === 'pet' || dance) { ln(hx - 2, hy - 1, hx, hy - 2, A[3]); ln(hx + 3, hy - 2, hx + 5, hy - 1, A[3]); }
   else if (blink) { dot(hx - 2, hy - 1, A[3], 3, 1); dot(hx + 3, hy - 1, A[3], 3, 1); }
   else { dot(hx - 2, hy - 2, '#1e1410', 2, 3); dot(hx + 3, hy - 2, '#1e1410', 2, 3); dot(hx - 2, hy - 2, '#ffffff'); dot(hx + 3, hy - 2, '#ffffff'); ln(hx - 3, hy - 4, hx - 1, hy - 4, A[3]); ln(hx + 3, hy - 4, hx + 5, hy - 4, A[3]); }
   if (pose === 'pet' || dance) { dot(hx - 3, hy + 1, '#f2a0b8', 2, 1); dot(hx + 5, hy + 1, '#f2a0b8', 2, 1); }
   poly([[hx + 2, hy + 1], [hx + 5.5, hy + 1], [hx + 4, hy + 3.5]], '#3a2620'); dot(hx + 3, hy + 1, '#8a6a60');
   if (pose === 'sniff' && Math.sin(time * 12) > 0) dot(hx + 6, hy + 4, A[2]);
   wingAt(false);
  }, 0, -bounce);
 });
 if (asleep) snore(c, n.x + (n.faceLeft ? -18 : 18), n.y - 26, time, hash(seed, 2));
 if (dance) for (let k = 0; k < 4; k++) { const p2 = (time * 1.2 + k / 4) % 1; c.globalAlpha = 1 - p2; sparkle(c, n.x + Math.cos(k * 1.6 + time * 3) * 16, n.y - 18 - p2 * 22, 1, '#b8ffd0'); c.globalAlpha = 1; }
}

/* ---------- Licon ---------- */
// Un dragón de cuatro patas con cara de pterodáctilo: pico largo con dientes, cresta de plumas azules para atrás,
// cuello largo, alas de membrana con las puntas azules y cola larga con una aleta en la punta.
const LICON = {
 orange: {body: '#d8642a', shade: '#9a3a1a', dark: '#5a2010', light: '#f49a50', belly: '#f6c27a', bellyShade: '#d8964e', crest: '#3a6ad8', crestDark: '#1e3a90', crestLight: '#8fc0ff', wing: '#f08a3c', wingLight: '#ffb064', web: '#b04a1e', eye: '#fff2b0', claw: '#f2ede2'},
 blue: {body: '#4a7ad0', shade: '#2a4a98', dark: '#1a2a58', light: '#86aef0', belly: '#cfe4ff', bellyShade: '#9ab8e6', crest: '#f2a63a', crestDark: '#b0601a', crestLight: '#ffe08a', wing: '#6a96e2', wingLight: '#9cc0f6', web: '#2e5aa8', eye: '#fff0a0', claw: '#f2ede2'}
};
function liconBody(c, n, time, A, opts = {}) {
 const seed = n.homeX || 0, pose = opts.fly ? 'fly' : poseOf(n), fly = pose === 'fly', sleep = pose === 'sleep', walk = pose === 'walk';
 const [since, left] = moodTimes(n), asleep = sleep && since > 1.6 && left > 1.2;
 const breath = Math.sin(time * 1.8 + seed), ph = time * 1.7 + hash(seed, 3);
 const open = fly || opts.spread ? 1 : pose === 'wings' ? envelope(n, .5, .5) : 0;
 const flap = fly ? Math.sin(time * 9 + seed) : pose === 'wings' ? Math.sin(time * 3 + seed) * .5 : Math.sin(time * 1.2 + seed) * .15;
 const jaw = opts.beam ? 1 : pose === 'pet' ? .35 : 0, lift = fly ? (opts.ride ? -22 : -10) : 0, low = sleep ? 13 : 5;
 const bob = walk ? Math.abs(Math.sin(ph * TAU)) : fly && opts.ride ? Math.round(Math.sin(time * 9 + seed) * 1.5) : 0, Y = v => v + lift + low + bob;
 // Montado se dibuja en dos capas (atrás: alas, cola, patas, cuerpo; adelante: cuello y cabeza) con el jinete en el medio.
 const back = opts.part !== 'front', front = opts.part !== 'back';
 if (opts.out) opts.out.y = Y(0);
 // La cabeza: parado la lleva alta; volando, estirada adelante; echado, apoyada en el piso.
 const rest = asleep ? 1 : sleep ? .55 : 0, nod = pose === 'pet' ? 2 : 0;
 let H = fly ? [29, Y(-44)] : [20, Y(-56 + breath * .6 + nod)];
 if (rest) H = mix(H, [31, -11], rest);
 // Un ala: brazo hasta la muñeca, un dedo largo hasta la punta y otros dos que sostienen la membrana.
 // Quieto la lleva medio levantada detrás del lomo; abierta se despliega para atrás y arriba.
 const wingAt = (dx, near) => {
  const up = flap * 13, S = [3 + dx, Y(-37)], k = open;
  let Wr = mix([1 + dx, Y(-62 + breath)], [-3 + dx, Y(-72 - up)], k), T1 = mix([-12 + dx, Y(-70 + breath)], [-54 + dx, Y(-66 - up * 1.2)], k);
  let F2 = mix([-21 + dx, Y(-48)], [-42 + dx, Y(-42 - up * .5)], k), F3 = mix([-13 + dx, Y(-39)], [-24 + dx, Y(-34 - up * .2)], k), B = mix([-6 + dx, Y(-36)], [-8 + dx, Y(-32)], k);
  if (sleep) { Wr = [-2 + dx, Y(-47)]; T1 = [-18 + dx, Y(-43)]; F2 = [-16 + dx, Y(-34)]; F3 = [-10 + dx, Y(-32)]; B = [-6 + dx, Y(-31)]; }
  const dip = (a, b, d = .2) => mix(mix(a, b, .5), Wr, d);
  poly([S, Wr, T1, dip(T1, F2), F2, dip(F2, F3, .12), F3, dip(F3, B, .1), B], near ? A.web : A.dark);
  if (near) {
   poly([S, Wr, mix(Wr, T1, .55), mix(Wr, dip(T1, F2), .5), mix(Wr, F2, .5), mix(Wr, F3, .5), mix(S, B, .5)], A.wing);
   poly([Wr, mix(Wr, T1, .28), mix(Wr, F2, .25), mix(S, B, .15)], A.wingLight);
   for (const t of [F2, F3]) { ln(Wr[0], Wr[1], t[0], t[1], A.shade); ln(Wr[0] + 1, Wr[1] + 1, t[0] + 1, t[1], A.web); }
  }
  // Puntas azules en el borde, como plumas.
  const tip = (p, q, s) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(d[0], d[1]) || 1, u = [d[0] / l, d[1] / l];
   poly([[p[0] - u[1] * s * .5, p[1] + u[0] * s * .5], [p[0] + u[0] * s * 1.6, p[1] + u[1] * s * 1.6], [p[0] + u[1] * s * .5, p[1] - u[0] * s * .5]], near ? A.crest : A.crestDark);
   if (near) dot(p[0] + u[0] * s * .6, p[1] + u[1] * s * .6, A.crestLight); };
  tip(T1, [T1[0] + (T1[0] - Wr[0]) * .2, T1[1] + (T1[1] - Wr[1]) * .2 + 1], 3);
  for (let i = 1; i < 4; i++) { const p = mix(T1, F2, i / 4); tip(p, [p[0] + (p[0] - Wr[0]) * .3, p[1] + (p[1] - Wr[1]) * .3], 2.2); }
  tip(F2, [F2[0] + (F2[0] - Wr[0]) * .3, F2[1] + (F2[1] - Wr[1]) * .3], 2.6); tip(F3, [F3[0] + (F3[0] - Wr[0]) * .3, F3[1] + (F3[1] - Wr[1]) * .3], 2.2);
  limb(S[0], S[1], Wr[0], Wr[1], near ? 4 : 3, 2.6, near ? A.body : A.shade); limb(Wr[0], Wr[1], T1[0], T1[1], 2.4, 1.2, near ? A.body : A.shade);
  if (near) { ln(S[0], S[1] - 1, Wr[0], Wr[1] - 1, A.light); ln(Wr[0], Wr[1] - 1, T1[0], T1[1] - 1, A.light); }
  ell(Wr[0], Wr[1], 2, 2, near ? A.light : A.shade); poly([[Wr[0] + 1, Wr[1] - 1], [Wr[0] + 4, Wr[1] - 4], [Wr[0] + 2, Wr[1] + 1]], A.claw);
 };
 // Patas. Las de atrás, gruesas y con el talón alto; las de adelante, más finas. Caminando van en diagonal.
 const legs = (far) => {
  const col = far ? A.shade : A.body, dk = far ? A.dark : A.shade, ox = far ? 4 : 0, ws = far ? .85 : 1;
  const step = q => walk ? stride(ph + q, 4, 3) : [0, 0];
  // Atrás: cadera, rodilla adelante, talón atrás, pie.
  const hind = q => {
   const hip = [-10 + ox, Y(-29)];
   if (fly) { limb(hip[0], hip[1], hip[0] - 7, hip[1] + 6, 7 * ws, 4, col); limb(hip[0] - 7, hip[1] + 6, hip[0] - 15, hip[1] + 8, 3.4, 2.4, col); for (let k = 0; k < 3; k++) dot(hip[0] - 16 - k, hip[1] + 7 + k, A.claw); return; }
   if (sleep) { ell(hip[0] + 2, Y(-24), 7 * ws, 6, col); limb(hip[0] + 4, Y(-19), hip[0] + 12, Y(-18), 3.4, 2.6, col); for (let k = 0; k < 3; k++) dot(hip[0] + 12 + k, Y(-19) + k, A.claw); return; }
   const [sx, sy] = step(q), foot = [hip[0] + 2 + sx, sy], ank = [foot[0] - 5, foot[1] - 6], kn = knee(hip[0], hip[1], ank[0], ank[1], 10, 9, -1);
   ell(hip[0], hip[1] + 1, 6.5 * ws, 7 * ws, col); limb(hip[0], hip[1], kn[0], kn[1], 9 * ws, 5 * ws, col); limb(kn[0], kn[1], ank[0], ank[1], 4 * ws, 2.8, col); limb(ank[0], ank[1], foot[0], foot[1] - 1, 2.8, 2.4, col);
   if (!far) ell(hip[0] + 1, hip[1] + 2, 4, 5, A.light);
   poly([[foot[0] - 2, foot[1] - 2], [foot[0] + 4, foot[1] - 2], [foot[0] + 5, foot[1]], [foot[0] - 2, foot[1]]], dk); for (let k = 0; k < 3; k++) dot(foot[0] + 3 + k, foot[1] - 1, A.claw);
  };
  // Adelante: hombro, codo para atrás, muñeca y mano con garras.
  const front = q => {
   const sh = [9 + ox, Y(-30)];
   if (fly) { limb(sh[0], sh[1], sh[0] + 3, sh[1] + 7, 4.4 * ws, 3, col); limb(sh[0] + 3, sh[1] + 7, sh[0] - 2, sh[1] + 11, 3, 2.2, col); for (let k = 0; k < 3; k++) dot(sh[0] - 3 + k, sh[1] + 11 + (k % 2), A.claw); return; }
   if (sleep) { limb(sh[0], Y(-24), sh[0] + 10, Y(-21), 4.4 * ws, 3, col); poly([[sh[0] + 9, Y(-23)], [sh[0] + 15, Y(-22)], [sh[0] + 15, Y(-20)], [sh[0] + 9, Y(-20)]], dk); for (let k = 0; k < 3; k++) dot(sh[0] + 15, Y(-23) + k, A.claw); return; }
   if (!far && opts.claw) { const t = [sh[0] + 17, Y(-40)], el = [sh[0] + 6, Y(-29)]; limb(sh[0], sh[1], el[0], el[1], 5, 3.4, col); limb(el[0], el[1], t[0], t[1], 3.4, 2.4, col); for (let k = 0; k < 3; k++) ln(t[0], t[1], t[0] + 5 + k, t[1] - 5 + k * 3, A.claw); return; }
   const [sx, sy] = step(q), foot = [sh[0] + 2 + sx, sy], wr = [foot[0] - 1, foot[1] - 4], el = knee(sh[0], sh[1], wr[0], wr[1], 11, 10, 1);
   ell(sh[0], sh[1] + 1, 4.5 * ws, 5 * ws, col); limb(sh[0], sh[1], el[0], el[1], 6.4 * ws, 4 * ws, col); limb(el[0], el[1], wr[0], wr[1], 3.4 * ws, 2.6, col); limb(wr[0], wr[1], foot[0] + 1, foot[1] - 1, 2.6, 2.2, col);
   poly([[foot[0] - 2, foot[1] - 2], [foot[0] + 3, foot[1] - 2], [foot[0] + 4, foot[1]], [foot[0] - 2, foot[1]]], dk); for (let k = 0; k < 3; k++) dot(foot[0] + 2 + k, foot[1] - 1, A.claw);
  };
  hind(far ? .5 : 0); front(far ? 0 : .5);
 };
 // Cola larga y fina que se mece, con una aleta azul en la punta.
 const sway = Math.sin(time * 1.5 + seed) * 2;
 const T = (sleep ? [[-12, -27], [-21, -22], [-30, -18], [-40, -17], [-50, -18]] : fly ? [[-12, -31], [-23, -31], [-34, -30 + sway * .5], [-45, -28 + sway], [-56, -28 + sway * 1.5]] : [[-12, -30], [-22, -27], [-31, -20 + breath * .5], [-41, -15 + breath + sway * .5], [-52, -14 + breath + sway]]).map(([x, y]) => [x, Y(y)]);
 if (back) {
 wingAt(-5, false);
 strand(T, 7, 2, A.shade); strand(T.map(([x, y]) => [x + .5, y - 1]), 5, 1.2, A.body); strand(T.slice(0, 3).map(([x, y]) => [x, y - 2]), 2, 1, A.light);
 const e = T[T.length - 1], e2 = T[T.length - 2], ang = Math.atan2(e[1] - e2[1], e[0] - e2[0]);
 turn(ang, e[0], e[1], () => { poly([[e[0] - 3, e[1]], [e[0] - 1, e[1] - 4], [e[0] + 7, e[1]], [e[0] - 1, e[1] + 4]], A.crestDark); poly([[e[0] - 1, e[1]], [e[0], e[1] - 2.5], [e[0] + 5, e[1]], [e[0], e[1] + 1]], A.crest); dot(e[0] + 1, e[1] - 1, A.crestLight); });
 legs(true);
 // Cuerpo: lomo, pecho alto y la panza de escamas claras.
 ell(-1, Y(-30), 15, 9, A.shade); ell(-1, Y(-31), 14, 8, A.body); ell(8, Y(-33), 8, 8.5, A.shade); ell(8, Y(-33.5), 7.4, 7.8, A.body);
 ell(4, Y(-25.5), 10, 4, A.belly); ell(10, Y(-29), 4, 5, A.belly);
 for (let k = 0; k < 4; k++) ln(-2 + k * 3, Y(-27), -1 + k * 3, Y(-23), A.bellyShade);
 ell(-3, Y(-36), 8, 2.4, A.light);
 wingAt(0, true);
 if (opts.part === 'back') legs(false);
 }
 if (!front) return H;
 // Cuello largo y curvo, con la garganta clara y púas azules en la nuca.
 const N0 = [11, Y(-35)], N1 = fly ? [20, Y(-40)] : rest ? mix([15, Y(-45)], [22, Y(-24)], rest) : [14, Y(-45 + breath * .3)], N2 = [H[0] - 3, H[1] + 2];
 const neck = [N0, mix(N0, N1, .6), N1, mix(N1, N2, .5), N2];
 strand(neck, 9, 5.5, A.shade); strand(neck.map(([x, y]) => [x - .5, y - .5]), 7.4, 4.4, A.body); strand(neck.slice(1).map(([x, y]) => [x + 2.5, y + 1]), 2.6, 1.6, A.belly);
 for (let k = 1; k < 4; k++) { const p = neck[k]; poly([[p[0] - 4, p[1] - 1], [p[0] - 6, p[1] - 4], [p[0] - 2, p[1] - 2.5]], A.crest); }
 if (!opts.part) legs(false);
 // Cabeza: la cresta de plumas para atrás y para arriba, el cráneo, el pico largo con dientes y el ojo bravo.
 const [hx, hy] = H, cw = Math.sin(time * 2 + seed) * .8;
 // Penacho: tres plumas grandes para atrás y para arriba, unidas en la nuca.
 const crest = [[1, -4], [-8, -21], [-7, -12], [-22, -16], [-12, -6], [-22, -3], [-8, -1], [-2, 1]];
 const at = (k, q) => [hx + crest[k][0] * q, hy + crest[k][1] * q + (crest[k][0] < -12 ? cw : 0)];
 poly(crest.map((_, k) => at(k, 1)), A.crestDark); poly(crest.map((_, k) => at(k, .82)).map(([x, y]) => [x - 1, y]), A.crest);
 ln(hx - 1, hy - 5, hx - 7, hy - 17 + cw * .5, A.crestLight); ln(hx - 3, hy - 3, hx - 18, hy - 13 + cw, A.crestLight); ln(hx - 3, hy - 1, hx - 17, hy - 3 + cw, A.crestLight);
 ell(hx, hy, 6, 4.6, A.shade); ell(hx, hy - .5, 5.4, 4, A.body); ell(hx - 1, hy - 2.5, 3, 1.4, A.light);
 // Mandíbula de abajo (se abre al tirar el rayo) y pico de arriba con la punta en gancho.
 const o = jaw * 6;
 poly([[hx + 2, hy + 1], [hx + 19, hy + 2 + o], [hx + 18, hy + 4 + o], [hx + 1, hy + 4]], A.shade);
 if (jaw) { poly([[hx + 3, hy + 1.6], [hx + 18, hy + 1.8 + o * .9], [hx + 18, hy + 2], [hx + 4, hy + 2]], '#5a1018'); for (let k = 0; k < 4; k++) { dot(hx + 6 + k * 3, hy + 1, '#fff6e0'); dot(hx + 7 + k * 3, hy + 2 + o * (k + 1) / 5, '#fff6e0'); } }
 poly([[hx + 1, hy - 4], [hx + 9, hy - 2.5], [hx + 22, hy + 1], [hx + 21, hy + 2.6], [hx + 2, hy + 1.5]], A.body);
 ln(hx + 4, hy - 3, hx + 20, hy + .5, A.light); dot(hx + 21, hy + 2, A.dark, 2, 1); dot(hx + 12, hy - 1, A.dark);
 if (!jaw) ln(hx + 2, hy + 1.6, hx + 19, hy + 2.2, A.dark);
 if (asleep || pose === 'pet') { ln(hx - 1, hy - 1, hx + 2, hy - 1, A.dark); dot(hx - 2, hy - 2, A.dark); dot(hx + 3, hy - 2, A.dark); }
 else { ell(hx + .5, hy - 1.5, 2, 1.5, A.eye); dot(hx + 1, hy - 2, '#1e1410', 1, 2); ln(hx - 2, hy - 4, hx + 4, hy - 2.6, A.dark); }
 if (opts.beam) dot(hx + 21, hy + 1 + o * .5, '#fff8d0', 4, 2);
 return H;
}
function liconDraw(c, n, time, A, opts = {}) {
 C = c; c.save(); c.translate(Math.round(n.x), Math.round(n.y)); if (!opts.fly) D().shadow(c, 0, 0, 40, 8);
 const before = Px.scale, s = opts.scale || 1; if (opts.scale) Px.scale = before * opts.scale;
 let H = [20, -56]; D().sprite(c, '#1e1626', false, () => { if (n.faceLeft) c.scale(-1, 1); C = c; H = liconBody(c, n, time, A, opts); });
 Px.scale = before;
 const pose = opts.fly ? 'fly' : poseOf(n), [since, left] = moodTimes(n), f = n.faceLeft ? -1 : 1;
 if (pose === 'sleep' && since > 1.6 && left > 1.2) snore(c, f * (H[0] + 4) * s, (H[1] - 10) * s, time, hash(n.homeX || 0, 2));
 if (opts.beam) Px.glow(c, f * (H[0] + 23) * s, (H[1] + 2) * s, 12, '#fff0a8', .7);
 c.restore();
}

/* ---------- Ángeles ---------- */
const ANGEL = {line: '#8a94c0', dark: '#b4bee2', base: '#eceff9', cov: '#ffffff', light: '#ffffff', tip: '#d4dbf4', tip2: '#b4c0ec'};
const ANGEL_GOLD = {line: '#a07e3e', dark: '#d8bc78', base: '#f8efd6', cov: '#fffaf0', light: '#ffffff', tip: '#ecc860', tip2: '#c89a3a'};
const farCols = cols => ({...cols, base: cols.dark, cov: cols.dark, light: cols.base, dark: cols.line});
// Las alas de un ángel: de frente o de espaldas se abren a los dos lados; de perfil van las dos para atrás.
function angelWings(x, y, s, flap, gold, dir) {
 const cols = gold ? ANGEL_GOLD : ANGEL, at = (dx, dy) => [x + dx * s, y + dy * s];
 if (dir === 'left' || dir === 'right') {
  const f = dir === 'left' ? 1 : -1;
  for (const far of [true, false]) {
   const o = far ? -2 : 0;
   wing(at(f * 2, -14 + o), at(f * (9 + (far ? 2 : 0)), -24 + o - flap * 2), at(f * 19, -28 + o - flap * 3), {n: 7, len: [6 * s, 13 * s], drop: [f * .4, 1], cols: far ? farCols(cols) : cols});
  }
  return;
 }
 for (const f of [-1, 1]) wing(at(f * 3, -14), at(f * 11, -22 - flap * 2), at(f * 20, -25 - flap * 3), {n: 7, len: [6 * s, 12 * s], drop: [f * .35, 1], cols});
}
// Con contorno incluido. Como solo cambian con el aleteo, se guardan unas pocas posiciones y las comparten todos.
const WINGS = new Map();
Z.drawAngelWings = function (c, x, y, s, time, phase, gold, dir) {
 const level = Math.round(Math.sin(time * 2.2 + phase) * 4), flap = level / 4, side = dir === 'left' || dir === 'right' ? dir : 'front';
 const paint = (ctx, ox, oy) => D().sprite(ctx, '#1b2321', false, () => { C = ctx; angelWings(ox, oy, s, flap, gold, side); });
 C = c;
 if (Px.scale !== 1 || Px.mode || Px.tint || typeof document === 'undefined') return paint(c, x, y);
 const key = [level, s, gold ? 1 : 0, side].join('|'), w = Math.ceil(56 * s), h = Math.ceil(52 * s), ax = w / 2 | 0, ay = h - 4;
 let cv = WINGS.get(key);
 if (!cv) { cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; paint(ctx, ax, ay); WINGS.set(key, cv); }
 c.drawImage(cv, Math.round(x) - ax, Math.round(y) - ay);
};

/* ---------- En el mundo, la guardería, la bolsa y el retrato ---------- */
// Cada animal se pinta en un lienzo propio a 10 cuadros por segundo (como una hoja de sprites) y en los cuadros del
// medio solo se copia: dibujarlo entero en cada cuadro es caro. Cada uno cambia de cuadro en un momento distinto.
const FPS = 10, FRAMES = new Map();
const BOX = {pegasus: [100, 100, 50, 86], crystaldeer: [72, 84, 36, 74], phoenixling: [48, 56, 24, 44], chansin: [88, 88, 44, 74], licon: [140, 110, 70, 96]};
function framed(kind, c, n, time, extra, draw) {
 if (Px.scale !== 1 || Px.mode || (Px.tint && !Px.tintKey) || typeof document === 'undefined') return draw(c, n, time);
 const [w, h, ax, ay] = BOX[kind], id = n.id || kind + (n.kennel ? ':kennel' : ':pet'), off = hash(n.homeX || 0, 7) * FPS;
 const frame = Math.floor(time * FPS + off), key = [frame, poseOf(n), n.faceLeft ? 1 : 0, n.coat || '', n.variant || 0, extra, Px.tint ? Px.tintKey : ''].join('|');
 let e = FRAMES.get(id);
 if (!e) { if (FRAMES.size > 120) FRAMES.clear(); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; e = {cv, key: null}; FRAMES.set(id, e); }
 if (e.key !== key) { const x = e.cv.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, w, h); draw(x, {...n, x: ax, y: ay}, (frame - off) / FPS); e.key = key; }
 c.drawImage(e.cv, Math.round(n.x) - ax, Math.round(n.y) - ay);
}
const art = (kind, fn) => (c, n, time) => framed(kind, c, n, time, '', fn);
Z.NPC_ART = Object.assign(Z.NPC_ART || {}, {pegasus: art('pegasus', pegasus), crystaldeer: art('crystaldeer', deer), phoenixling: art('phoenixling', phoenix),
 chansin: art('chansin', (c, n, time) => chansinBody(c, n, time, n.coat)), licon: art('licon', (c, n, time) => liconDraw(c, n, time, LICON.blue, {}))});
// Montado: el Licon y el jinete son un solo dibujo. El jinete va sentado en la montura, quieto (sin caminar), entre
// la capa de atrás del Licon y su cuello. Si corrés, el Licon vuela: va más alto, con las patas recogidas.
const SEAT = Z.LICON_SEAT = {x: -3, y: -34};
function saddle(Y, near) {
 if (!near) {
  poly([[-12, Y(-40)], [5, Y(-40)], [6, Y(-33)], [-11, Y(-32)]], '#2e4fa8'); poly([[-11, Y(-39)], [4, Y(-39)], [5, Y(-35)], [-10, Y(-34)]], '#3a6ad8');
  ln(-11, Y(-33), 5, Y(-34), '#f2c94c'); dot(-3, Y(-33), '#fff0a0');
  poly([[-9, Y(-44)], [3, Y(-42)], [3, Y(-39)], [-9, Y(-39)]], '#6a3a1e'); poly([[-10, Y(-47)], [-7, Y(-47)], [-7, Y(-40)], [-10, Y(-40)]], '#8a4a24'); ln(-9, Y(-46), -9, Y(-41), '#b06a38');
  return;
 }
 // La cabeza de la montura y la cincha, delante de las piernas del jinete.
 poly([[2, Y(-45)], [5, Y(-46)], [6, Y(-40)], [2, Y(-40)]], '#8a4a24'); dot(4, Y(-46), '#b06a38');
 ln(0, Y(-38), 0, Y(-26), '#5a2e16'); ln(1, Y(-38), 1, Y(-26), '#6a3a1e'); dot(0, Y(-31), '#f2c94c', 2, 2);
}
function liconRider(c, p, time, face, fly, drawChar) {
 const A = LICON.orange, n = {x: p.x, y: p.y, homeX: 0, moving: !!p.moving, faceLeft: face}, out = {}, f = face ? -1 : 1, x = Math.round(p.x), y = Math.round(p.y);
 const layer = part => { c.save(); c.translate(x, y); D().sprite(c, '#1e1626', false, () => { if (face) c.scale(-1, 1); C = c; const Y = v => v + (out.y || 0); if (part === 'front') saddle(Y, true); liconBody(c, n, time, A, {fly, ride: true, part, out}); if (part === 'back') saddle(v => v + (out.y || 0), false); }); c.restore(); };
 C = c; c.save(); c.translate(x, y); D().shadow(c, 0, 0, fly ? 30 : 40, fly ? 6 : 8); c.restore();
 layer('back');
 drawChar(c, {...p, x: x + f * SEAT.x, y: y + (out.y || 0) + SEAT.y, moving: false, walk: 0, roll: 0, dir: face ? 'left' : 'right', noShadow: true, noAttackFx: true}, time);
 layer('front');
}
Z.drawLiconRider = liconRider;
Z.drawLicon = (c, n, time, orange, opts) => liconDraw(c, n, time, orange ? LICON.orange : LICON.blue, opts);
Z.PET_ART.chansin = (c, n, time, opts = {}) => {
 const g = game(), follower = !n.pet && !n.kennel && g && g.pet && g.pet.id === 'chansin', dance = !!(opts.dance || (follower && g.pet.dance > 0));
 framed('chansin', c, n, time, [dance, !!opts.lunge].join(), (x, m, t) => chansinBody(x, m, t, 'brown', {dance, lunge: opts.lunge}));
 if (n.wild && !(g && g.ownsPet && g.ownsPet('chansin'))) { const bob = Math.round(Math.sin(time * 3)); Z.drawSkyCloud(c, n.x + 16, n.y - 34 + bob, 4, 2); }
};
Z.PET_ART.licon = (c, n, time, opts = {}) => {
 const g = game(), follower = !n.pet && !n.kennel;
 if (follower && g && g.player && g.player.riding) return;
 const pet = follower && g && g.pet, beam = !!(opts.lunge && pet && Z.PETS.licon.range), claw = !!(opts.lunge && !beam), scale = n.kennel ? .75 : 0;
 framed('licon', c, n, time, [beam, claw, scale].join(), (x, m, t) => liconDraw(x, m, t, LICON.orange, {beam, claw, scale}));
};
// En los retratos (guardería, bolsa, ficha) el Licon y el Chansín son muy grandes: se achican.
const basePortrait = Z.drawPetPortrait;
Z.drawPetPortrait = function (canvas, id) {
 if (id !== 'licon' && id !== 'chansin') return basePortrait.apply(this, arguments);
 const c = canvas.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, canvas.width, canvas.height);
 const s = Math.max(1, Math.floor(Math.min(canvas.width / 30, canvas.height / 34))), before = Px.scale;
 C = c; c.save(); c.translate(Math.round(canvas.width / 2 - 2 * s), canvas.height - 3 * s); Px.scale = s * (id === 'licon' ? .42 : .44);
 if (id === 'licon') D().sprite(c, '#1e1626', false, () => { C = c; liconBody(c, {x: 0, y: 0, homeX: 0}, 0, LICON.orange, {}); });
 else chansinBody(c, {x: 0, y: 0, homeX: 0}, 0, 'brown', {});
 Px.scale = before; c.restore();
};
})();
