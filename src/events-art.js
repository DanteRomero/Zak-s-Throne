/* Dibujos de las fechas especiales (v2.56, events.js): arbolito, nieve, regalos, huevos, moáis, dulces, almas,
   disfraces de los vecinos, el fantasmita rebelde, las mascotas, las armas y la planta alta de La guardería.
   Todo en pixel art, con las mismas herramientas que el resto del juego (Z.Pixel y Z.Draw). */
(function () {
'use strict';
const Z = window.Zak, Px = Z.Pixel, D = () => Z.Draw;
const R = (c, x, y, w, h, col) => Px.rect(c, x, y, w, h, col), POLY = (c, pts, col) => Px.poly(c, pts, col), OVAL = (c, x, y, rx, ry, col) => Px.oval(c, x, y, rx, ry, col);
const game = () => Z.currentGame || window.zakGame;
const PASTEL = ['#f0a0b0', '#8ec6e6', '#b9e3c6', '#f2d16b', '#c9a6ff'];
const GIFT = [['#c23a3f', '#f2c94c'], ['#2f8a3a', '#f4f1e6'], ['#3f6d9c', '#f2c94c'], ['#c9a6ff', '#f4f1e6'], ['#f2c94c', '#c23a3f']];

/* ---------- Disfraces y gorros de los vecinos ---------- */
function xmasHat(c, v, color = '#c23a3f', trim = '#f4f1e6') {
 const lean = v.back ? -1 : 1;
 POLY(c, [[-6, -26], [6, -26], [3 * lean, -32], [7 * lean, -35], [-1 * lean, -33]], color);
 R(c, -7, -27, 14, 3, trim); R(c, -6, -27, 12, 1, '#ffffff');
 R(c, 7 * lean - 1, -37, 3, 3, trim);
}
function bunnyEars(c, color = '#f2ece0', inner = '#f0a0b0') {
 R(c, -5, -36, 3, 11, color); R(c, 2, -37, 3, 12, color); R(c, -4, -34, 1, 7, inner); R(c, 3, -35, 1, 8, inner); R(c, -6, -26, 12, 1, '#c9c1b0');
}
function basket(c, time) {
 R(c, -12, -10, 8, 5, '#a8743a'); R(c, -12, -10, 8, 1, '#c99a5a'); R(c, -11, -13, 1, 3, '#a8743a'); R(c, -6, -13, 1, 3, '#a8743a'); R(c, -11, -14, 6, 1, '#a8743a');
 R(c, -11, -12, 2, 2, PASTEL[0]); R(c, -9, -12, 2, 2, PASTEL[1]); R(c, -7, -12, 2, 2, PASTEL[3]);
}
function sparkler(c, time) {
 Px.line(c, 7, -9, 11, -21, '#8a8f96');
 for (let k = 0; k < 6; k++) { const a = time * 9 + k * 1.05, r = 2 + ((time * 7 + k) % 3); R(c, 11 + Math.round(Math.cos(a) * r), -21 + Math.round(Math.sin(a) * r), 1, 1, k % 2 ? '#fff6c8' : '#ffd36a'); }
 R(c, 10, -22, 2, 2, '#ffffff');
}
function costume(c, kind, L, v, time) {
 const {side, back} = v, front = !side && !back;
 switch (kind) {
  case 'witch':
   POLY(c, [[-8, -25], [8, -25], [2, -38], [-1, -37]], '#1f1a24'); R(c, -10, -26, 20, 2, '#1f1a24'); R(c, -7, -27, 14, 1, '#7a4fc0'); break;
  case 'vampire':
   R(c, -8, -16, 3, 11, '#1a1418'); R(c, 5, -16, 3, 11, '#1a1418'); R(c, -7, -17, 14, 2, '#8a1e2a'); R(c, -7, -16, 2, 3, '#8a1e2a'); R(c, 5, -16, 2, 3, '#8a1e2a');
   if (front) { R(c, -2, -16, 1, 2, '#ffffff'); R(c, 1, -16, 1, 2, '#ffffff'); } if (L.hairStyle === 'bald' && !back) R(c, -5, -24, 10, 3, '#1f1a24'); break;
  case 'ghost': {
   const wave = Math.round(Math.sin(time * 5) * 1);
   POLY(c, [[-6, -28], [6, -28], [9, -12], [9, 0], [5 + wave, -2], [2, 0], [-2, -2], [-5 - wave, 0], [-9, -1], [-9, -12]], '#f4f1e6');
   R(c, -5, -29, 10, 2, '#f4f1e6'); R(c, -8, -10, 2, 9, '#dcd6c8');
   if (!back) { R(c, side ? 1 : -4, -22, 2, 3, '#1f1a24'); if (!side) R(c, 2, -22, 2, 3, '#1f1a24'); R(c, side ? 2 : -1, -17, 2, 2, '#1f1a24'); }
   break;
  }
  case 'pumpkin':
   OVAL(c, 0, -20, 8, 7, '#e2772a'); R(c, -1, -20, 2, 7, '#c9601c'); R(c, -5, -20, 1, 6, '#c9601c'); R(c, 4, -20, 1, 6, '#c9601c'); R(c, -1, -29, 2, 3, '#4a6a2a');
   if (!back) { POLY(c, [[-5, -21], [-2, -21], [-3, -24]], '#3a1a08'); if (!side) POLY(c, [[2, -21], [5, -21], [3, -24]], '#3a1a08'); R(c, -4, -17, 8, 2, '#3a1a08'); R(c, -2, -17, 1, 1, '#e2772a'); R(c, 1, -16, 1, 1, '#e2772a'); }
   break;
  case 'mummy':
   for (let y = -27; y < -2; y += 3) R(c, -6, y, 12, 1, '#e8e2d0');
   R(c, -7, -24, 2, 1, '#e8e2d0'); R(c, 5, -12, 2, 1, '#e8e2d0'); if (!back) { R(c, -4, -21, 2, 2, '#1f1a24'); R(c, 2, -21, 2, 2, '#1f1a24'); } break;
  case 'skeleton':
   if (!back) { R(c, -5, -24, 10, 8, '#f2ece0'); R(c, -4, -21, 3, 3, '#1f1a24'); R(c, 1, -21, 3, 3, '#1f1a24'); R(c, -1, -18, 2, 1, '#1f1a24'); for (const x of [-3, -1, 1, 3]) R(c, x, -16, 1, 1, '#1f1a24'); }
   for (let y = -14; y < -8; y += 2) R(c, -4, y, 8, 1, '#f2ece0'); R(c, -1, -15, 2, 8, '#f2ece0'); break;
  case 'devil':
   POLY(c, [[-6, -24], [-4, -24], [-6, -29]], '#c23a3f'); POLY(c, [[4, -24], [6, -24], [6, -29]], '#c23a3f');
   if (!side) { Px.line(c, 4, -6, 9, -3, '#c23a3f'); POLY(c, [[9, -5], [11, -3], [9, -1]], '#c23a3f'); } break;
  case 'cat':
   POLY(c, [[-6, -24], [-2, -24], [-5, -29]], '#1f1a24'); POLY(c, [[2, -24], [6, -24], [5, -29]], '#1f1a24'); R(c, -4, -27, 1, 2, '#f0a0b0'); R(c, 4, -27, 1, 2, '#f0a0b0');
   if (front) { R(c, -7, -17, 3, 1, '#1f1a24'); R(c, 4, -17, 3, 1, '#1f1a24'); R(c, -7, -16, 3, 1, '#1f1a24'); R(c, 4, -16, 3, 1, '#1f1a24'); R(c, 0, -18, 1, 1, '#1f1a24'); }
   break;
  case 'bride':
   R(c, -6, -33, 12, 9, '#1f1a24'); R(c, -2, -33, 2, 9, '#f4f1e6'); R(c, -7, -26, 2, 8, '#1f1a24'); R(c, 5, -26, 2, 8, '#1f1a24'); if (!back) R(c, -5, -24, 10, 1, '#1f1a24'); break;
  case 'pirate':
   R(c, -7, -27, 14, 4, '#c23a3f'); R(c, -6, -28, 12, 1, '#c23a3f'); for (const x of [-5, -1, 3]) R(c, x, -26, 1, 1, '#f4f1e6'); R(c, 6, -25, 3, 3, '#c23a3f');
   if (!back) { R(c, side ? 1 : -4, -21, 3, 3, '#1f1a24'); Px.line(c, -6, -24, 6, -21, '#1f1a24'); } break;
  case 'reaper': {
   // La Parca: túnica negra con capucha, cara en sombra y ojos que brillan. Lleva la guadaña.
   POLY(c, [[-7, -28], [7, -28], [10, 0], [-10, 0]], '#141118'); POLY(c, [[-6, -27], [6, -27], [8, -1], [-8, -1]], '#221d28');
   POLY(c, [[-7, -24], [0, -33], [7, -24], [6, -16], [-6, -16]], '#221d28'); R(c, -5, -26, 10, 9, '#08060a');
   if (!back) { const blink = (time % 5) < .12; R(c, side ? 1 : -3, -22, 2, blink ? 1 : 2, '#9fe8ff'); if (!side) R(c, 2, -22, 2, blink ? 1 : 2, '#9fe8ff'); }
   R(c, 9, -36, 2, 36, '#5a4028'); POLY(c, [[11, -36], [-6, -40], [-10, -34], [3, -35]], '#cfd6de'); R(c, -6, -38, 12, 1, '#f2f4f6');
   break;
  }
 }
}
Z.villagerExtras = function (c, L, v, time) {
 if (L.xmasHat) xmasHat(c, v);
 if (L.bunnyEars) bunnyEars(c, L.earColor, L.earInner);
 if (L.costume) costume(c, L.costume, L, v, time);
 if (L.basket && !v.back) basket(c, time);
 if (L.sparkler && !v.back) sparkler(c, time);
 if (L.belly) { R(c, -6 - (L.fat || 0), -9, 12 + (L.fat || 0) * 2, 2, '#1f1a18'); R(c, -1, -9, 2, 2, '#f2c94c'); }
};
// Piezas nuevas de la cabeza de los trajes de evento (outfits.js).
Z.drawExtraGear = function (c, g, v, skin, time) {
 if (g.type === 'xmashat') xmasHat(c, v, g.color, g.trim);
 if (g.type === 'bunnyears') bunnyEars(c, g.color, g.inner);
 if (g.type === 'pumpkinhead') costume(c, 'pumpkin', {}, v, time);
 if (g.type === 'catrina') {
  if (!v.back) { R(c, -5, -24, 10, 9, g.color); R(c, -4, -21, 3, 3, '#1f1a24'); R(c, 1, -21, 3, 3, '#1f1a24'); R(c, -4, -21, 1, 1, '#d9503f'); R(c, 3, -21, 1, 1, '#d9503f'); R(c, -1, -18, 2, 1, '#1f1a24'); for (const x of [-3, -1, 1, 3]) R(c, x, -16, 1, 1, '#1f1a24'); }
  for (const [x, col] of [[-6, g.flower], [-3, '#f2c94c'], [1, g.flower], [4, '#c9a6ff']]) { R(c, x, -28, 3, 3, col); R(c, x + 1, -27, 1, 1, '#f4f1e6'); }
 }
};

/* ---------- NPC propios ---------- */
const NPC_ART = Z.NPC_ART = Object.assign(Z.NPC_ART || {}, {
 moai(c, n, time) {
  const {shadow, sprite} = D(), g = game(), sp = g && g.specialMoai ? g.specialMoai() : null, special = sp && sp.index === n.moai && g.festive().moai !== sp.block;
  c.save(); c.translate(Math.round(n.x), Math.round(n.y)); shadow(c, 0, 0, 18, 5);
  sprite(c, '#1d1c1a', false, () => {
   R(c, -8, -40, 16, 40, '#8a8478'); R(c, -9, -36, 1, 30, '#6f6a60'); R(c, 7, -38, 2, 34, '#6f6a60'); R(c, -8, -40, 16, 3, '#a19b8e');
   R(c, -7, -30, 14, 3, '#5a554c'); R(c, -6, -27, 4, 2, '#3a3630'); R(c, 2, -27, 4, 2, '#3a3630');
   R(c, -1, -27, 3, 11, '#a19b8e'); R(c, -2, -17, 5, 2, '#6f6a60'); R(c, -5, -12, 10, 2, '#3a3630'); R(c, -6, -6, 12, 2, '#6f6a60');
   R(c, -10, -24, 2, 10, '#7a7468'); R(c, 8, -24, 2, 10, '#7a7468');
  });
  if (special && Math.sin(time * 1.6 + n.moai) > .92) { R(c, 4, -29, 1, 3, '#fff6c8'); R(c, 3, -28, 3, 1, '#fff6c8'); }
  c.restore();
 },
 fakeskel(c, n, time) { c.save(); c.translate(Math.round(n.x), Math.round(n.y)); fakeSkeleton(c, n.pose || 'sit', time, true); c.restore(); },
 xghost(c, n, time) {
  const {shadow} = D(), bob = Math.round(Math.sin(time * 2.4 + (n.homeX || 0) * .01) * 2), tint = '#c9b8ff', tail = Math.round(Math.sin(time * 5) * 2);
  c.save(); c.translate(Math.round(n.x), Math.round(n.y)); shadow(c, 0, 0, 10, 3); c.translate(0, bob - 4); if (n.dir === 'left') c.scale(-1, 1);
  c.globalAlpha = .8;
  POLY(c, [[-5, -18], [5, -18], [7, -5], [3 + tail, 0], [0, -2], [-3 - tail, 0], [-7, -5]], tint); R(c, -4, -23, 8, 7, tint); R(c, -5, -21, 1, 4, tint); R(c, 4, -21, 1, 4, tint);
  c.globalAlpha = 1; R(c, -3, -20, 2, 2, '#1d1828'); R(c, 1, -20, 2, 2, '#1d1828'); R(c, -1, -17, 2, 1, '#1d182888');
  if (n.hat === 'xmas') { c.translate(0, 5); xmasHat(c, {back: false}); }
  if (n.hat === 'bunny') { c.translate(0, 4); bunnyEars(c, '#efe8ff', '#f0a0b0'); }
  c.restore();
  if (Px.glow) Px.glow(c, n.x, n.y - 14, 12, tint, .2);
 }
});
// Esqueleto de cartón: parado, sentado o tirado. El que habla mira de reojo.
function fakeSkeleton(c, pose, time, shifty = false) {
 const bone = '#efe8d6', dark = '#3a3428', {shadow} = D();
 if (pose === 'lie') {
  shadow(c, 0, 0, 22, 4); R(c, -12, -6, 7, 6, bone); R(c, -11, -5, 2, 2, dark); R(c, -8, -5, 2, 2, dark);
  R(c, -5, -4, 12, 2, bone); for (let x = -3; x < 6; x += 2) R(c, x, -6, 1, 5, bone); R(c, 7, -5, 7, 1, bone); R(c, 7, -2, 7, 1, bone); R(c, 13, -6, 2, 2, bone); R(c, 13, -2, 2, 2, bone); return;
 }
 const sit = pose === 'sit', top = sit ? -18 : -28;
 shadow(c, 0, 0, 12, 3);
 R(c, -4, top, 8, 7, bone); R(c, -3, top + 2, 2, 2, dark); R(c, 1, top + 2, 2, 2, dark); R(c, -2, top + 5, 4, 1, dark);
 if (shifty && Math.sin(time * 1.3) > .3) { R(c, -2, top + 2, 1, 1, '#e2772a'); R(c, 2, top + 2, 1, 1, '#e2772a'); }
 R(c, -1, top + 7, 2, sit ? 8 : 12, bone); for (let k = 0; k < 3; k++) R(c, -4, top + 9 + k * 2, 8, 1, bone);
 R(c, -6, top + 9, 1, 7, bone); R(c, 5, top + 9, 1, 7, bone);
 if (sit) { R(c, -5, -3, 4, 1, bone); R(c, 1, -3, 4, 1, bone); R(c, -5, -3, 1, 3, bone); R(c, 4, -3, 1, 3, bone); }
 else { R(c, -3, -9, 1, 9, bone); R(c, 2, -9, 1, 9, bone); R(c, -4, -1, 2, 1, bone); R(c, 2, -1, 2, 1, bone); }
}

/* ---------- Objetos ---------- */
function xtree(c, o, time) {
 const x = o.x + o.w / 2, base = o.y + o.h, {shadow} = D();
 shadow(c, x, base, 34, 7); R(c, x - 3, base - 10, 6, 10, '#5a3a20');
 const tiers = [[base - 8, 22], [base - 22, 18], [base - 36, 14], [base - 50, 10]];
 for (const [y, w] of tiers) { POLY(c, [[x - w, y], [x + w, y], [x, y - 22]], '#1f5a2a'); POLY(c, [[x - w + 3, y - 2], [x, y - 20], [x - 2, y - 2]], '#2f7a3a'); R(c, x - w, y - 1, w * 2, 1, '#164422'); }
 // Guirnalda y bolas que titilan.
 const balls = [[-14, -14], [8, -12], [-4, -26], [11, -30], [-9, -40], [4, -46], [-3, -56], [7, -20], [-16, -6], [15, -8]];
 balls.forEach(([dx, dy], k) => { const on = Math.sin(time * 3 + k * 1.7) > -.2; R(c, x + dx - 1, base + dy - 1, 3, 3, on ? ['#e0574b', '#f2c94c', '#6fd0ff', '#f0a0b0'][k % 4] : '#4a3a30'); });
 for (let k = 0; k < 4; k++) Px.line(c, x - 14 + k * 3, base - 12 - k * 13, x + 12 - k * 3, base - 18 - k * 13, '#f4f1e6');
 // Estrella arriba.
 const tip = base - 72; POLY(c, [[x, tip - 6], [x + 2, tip - 2], [x + 6, tip - 2], [x + 3, tip + 1], [x + 4, tip + 5], [x, tip + 3], [x - 4, tip + 5], [x - 3, tip + 1], [x - 6, tip - 2], [x - 2, tip - 2]], '#f2c94c');
 if (Px.glow) Px.glow(c, x, tip, 16, '#fff0a6', .35 + Math.sin(time * 4) * .1);
 // Regalos al pie.
 [[-20, '#c23a3f', '#f2c94c'], [12, '#3f6d9c', '#f4f1e6'], [-8, '#2f8a3a', '#f2c94c']].forEach(([dx, a, b], k) => { R(c, x + dx, base - 6 + (k === 2 ? 4 : 0), 9, 7, a); R(c, x + dx + 4, base - 6 + (k === 2 ? 4 : 0), 1, 7, b); R(c, x + dx, base - 3 + (k === 2 ? 4 : 0), 9, 1, b); });
}
function giftBox(c, x, y, color, time, seed = 0) {
 const [a, b] = GIFT[color % GIFT.length], bob = Math.round(Math.sin(time * 3 + seed) * 1);
 D().shadow(c, x, y + 2, 8, 2); R(c, x - 4, y - 7 + bob, 9, 7, a); R(c, x, y - 7 + bob, 1, 7, b); R(c, x - 4, y - 4 + bob, 9, 1, b);
 POLY(c, [[x, y - 7 + bob], [x - 3, y - 10 + bob], [x - 2, y - 7 + bob]], b); POLY(c, [[x + 1, y - 7 + bob], [x + 4, y - 10 + bob], [x + 3, y - 7 + bob]], b);
 if (Math.sin(time * 2 + seed * 3) > .85) R(c, x + 3, y - 9 + bob, 1, 1, '#ffffff');
}
function egg(c, x, y, color, stripe = 1) {
 OVAL(c, x, y - 4, 3, 4, PASTEL[color % 5]); R(c, x - 3, y - 4, 6, 1, PASTEL[(color + 2) % 5]); if (stripe) R(c, x - 2, y - 2, 4, 1, '#ffffff'); R(c, x - 1, y - 7, 1, 1, '#ffffff');
}
function stairs(c, o) {
 // Escalera de madera de La guardería: los escalones suben hacia el fondo.
 const {x, y, w, h} = o;
 R(c, x - 2, y - 4, w + 4, h + 6, '#5a3a20');
 for (let k = 0; k < 5; k++) { const yy = y + k * (h / 5); R(c, x, yy, w, h / 5 - 1, k % 2 ? '#a8764a' : '#b4844f'); R(c, x, yy, w, 1, '#c99c66'); }
 R(c, x - 3, y - 8, 3, h + 10, '#704a2e'); R(c, x + w, y - 8, 3, h + 10, '#704a2e');
 Px.text(c, o.floor === 'up' ? '▲' : '▼', x + w / 2, y - 12, '#f4e6c0', 7, 'center', '#3a2414');
}
function upperWall(c, o, time) {
 const {x, y, w, h} = o;
 R(c, x, y, w, h, '#dcebd8'); for (let k = 0; k < w; k += 12) R(c, x + k, y + 4, 4, h - 20, '#c9dcc4');
 R(c, x, y, w, 4, '#5a3a24'); R(c, x, y + 4, w, 1, '#3a2414'); R(c, x, y + h - 18, w, 18, '#8a5f3a'); R(c, x, y + h - 18, w, 2, '#b07a45'); R(c, x, y + h - 2, w, 2, '#4a301c');
 for (const wx of [-690, -520, -370, -200]) { R(c, wx - 2, y + 8, 28, 22, '#5a3a20'); R(c, wx, y + 10, 24, 18, '#8ec6e6'); R(c, wx + 11, y + 10, 2, 18, '#b07a45'); R(c, wx, y + 18, 24, 2, '#b07a45'); R(c, wx + 3, y + 13, 6, 2, '#ffffff'); }
 R(c, -320, y + 8, 90, 14, '#5a3a24'); R(c, -319, y + 9, 88, 12, '#d8b67a'); Z.Draw.pixelText(c, 'PLANTA ALTA', -275, y + 18, '#5a3a24', 6);
}
const baseObject = Z.drawExtraObject;
Z.drawExtraObject = function (c, o, time) {
 const {x, y, w, h} = o, d = D();
 switch (o.type) {
  case 'evxtree': xtree(c, o, time); return true;
  case 'evcane': R(c, x, y - 18, 2, 18, '#f4f1e6'); for (let k = 0; k < 18; k += 4) R(c, x, y - 18 + k, 2, 2, '#c23a3f'); R(c, x - 4, y - 20, 6, 2, '#f4f1e6'); R(c, x - 4, y - 20, 2, 4, '#c23a3f'); return true;
  case 'evbigegg': d.shadow(c, x + 5, y + 6, 10, 3); OVAL(c, x + 5, y - 3, 6, 8, PASTEL[o.variant % 5]); R(c, x - 1, y - 4, 12, 2, PASTEL[(o.variant + 2) % 5]); R(c, x + 1, y, 8, 1, '#ffffff'); R(c, x + 3, y - 9, 2, 2, '#ffffff'); return true;
  case 'evfakeskel': c.save(); c.translate(x + 6, y + 8); fakeSkeleton(c, o.pose, time); c.restore(); return true;
  case 'evjack': {
   const fl = Math.sin(time * 9 + x) > 0 ? 1 : 0;
   d.shadow(c, x + 5, y + 8, 10, 3); OVAL(c, x + 5, y + 2, 6, 5, '#e2772a'); R(c, x + 4, y - 4, 2, 3, '#4a6a2a');
   POLY(c, [[x + 1, y + 1], [x + 4, y + 1], [x + 2, y - 2]], fl ? '#ffe08a' : '#ffb347'); POLY(c, [[x + 6, y + 1], [x + 9, y + 1], [x + 8, y - 2]], fl ? '#ffe08a' : '#ffb347'); R(c, x + 2, y + 4, 6, 1, '#ffb347');
   if (Px.glow) Px.glow(c, x + 5, y + 2, 12, '#ffb347', .25); return true;
  }
  case 'evwall': upperWall(c, o, time); return true;
  case 'evsnowfloor': R(c, x, y, w, h, '#e6f0f6'); for (let k = 0; k < 50; k++) R(c, x + d.hash(k, 7, 61) * (w - 3), y + d.hash(k, 8, 67) * (h - 3), 3, 1, k % 3 ? '#cfe0ea' : '#ffffff'); return true;
  case 'evleaves': R(c, x, y, w, h, '#6a4a2a'); for (let k = 0; k < 70; k++) R(c, x + d.hash(k, 9, 71) * (w - 3), y + d.hash(k, 10, 73) * (h - 3), 3, 2, ['#c9601c', '#e2772a', '#a8743a', '#8a3a1a'][k % 4]); return true;
  case 'evigloo': d.shadow(c, x + w / 2, y + h, w, 5); OVAL(c, x + w / 2, y + h - 10, w / 2, 14, '#f4f8fb'); for (let k = 0; k < 3; k++) R(c, x + 4, y + h - 20 + k * 6, w - 8, 1, '#c9dce8'); R(c, x + w / 2 - 5, y + h - 10, 10, 10, '#3a4a5a'); return true;
  case 'evsnowman': d.shadow(c, x + 7, y + 10, 10, 3); OVAL(c, x + 7, y + 4, 7, 6, '#f4f8fb'); OVAL(c, x + 7, y - 6, 5, 5, '#f4f8fb'); R(c, x + 5, y - 8, 1, 1, '#1f1a24'); R(c, x + 8, y - 8, 1, 1, '#1f1a24'); R(c, x + 7, y - 6, 3, 1, '#e2772a'); R(c, x + 3, y - 12, 8, 2, '#1f1a24'); R(c, x + 4, y - 16, 6, 4, '#1f1a24'); R(c, x + 3, y - 2, 8, 1, '#c23a3f'); return true;
  case 'evcarrots': for (let k = 0; k < 4; k++) { R(c, x + k * 5, y + 2, 2, 7, '#e2772a'); R(c, x + k * 5 - 1, y - 1, 1, 3, '#4f8a4a'); R(c, x + k * 5 + 2, y - 1, 1, 3, '#4f8a4a'); } return true;
  case 'evburrow': OVAL(c, x + w / 2, y + h / 2, w / 2, h / 2, '#6a4a2a'); OVAL(c, x + w / 2, y + h / 2 + 1, w / 2 - 4, h / 2 - 3, '#1f1712'); return true;
  case 'evpumpkins': for (const [dx, s] of [[4, 6], [16, 5], [10, 4]]) { OVAL(c, x + dx, y + 8, s, s - 1, '#e2772a'); R(c, x + dx, y + 8 - s, 1, 3, '#4a6a2a'); } return true;
  case 'evcandles': for (let k = 0; k < 3; k++) { R(c, x + k * 6, y, 3, 7, '#efe6cf'); R(c, x + k * 6 + 1, y - 2 - (Math.sin(time * 9 + k) > 0 ? 1 : 0), 1, 2, '#ffb347'); } if (Px.glow) Px.glow(c, x + 7, y, 12, '#ffb347', .3); return true;
 }
 if (o.type === 'stairs' && o.floor) { stairs(c, o); return true; }
 return baseObject ? baseObject(c, o, time) : false;
};

/* ---------- Lo que se mueve: regalos, huevos, dulces, almas, bolas de nieve, esqueletos del báculo y adornos ---------- */
function houseDecor(c, o, ev, time) {
 const x = o.x, y = o.y, w = o.w, roof = y + Math.max(9, o.h * .3);
 if (ev === 'christmas') {
  // Nieve en el techo, luces de colores en el alero y una corona en la puerta.
  R(c, x - 4, y - 2, w + 8, 4, '#f4f8fb'); for (let k = 0; k < w + 8; k += 7) R(c, x - 4 + k, y + 2, 3, 2 + (k % 3), '#f4f8fb');
  for (let k = 0; k < w; k += 8) { const on = Math.sin(time * 4 + k * .7) > -.3; R(c, x + k + 2, roof + 2, 2, 2, on ? ['#e0574b', '#f2c94c', '#6fd0ff', '#9ad16a'][(k / 8) % 4] : '#3a3428'); }
  const dx = x + w / 2, dy = y + o.h - 16; OVAL(c, dx, dy, 5, 5, '#1f5a2a'); OVAL(c, dx, dy, 2, 2, '#4a6a3a'); R(c, dx - 1, dy + 4, 3, 2, '#c23a3f');
 }
 if (ev === 'halloween') {
  // Telarañas en las esquinas del techo.
  for (const [cx, f] of [[x, 1], [x + w, -1]]) { for (let k = 0; k < 4; k++) Px.line(c, cx, y, cx + f * (14 - k * 3), y + 3 + k * 4, '#e8e2d088'); Px.line(c, cx + f * 3, y + 4, cx, y + 9, '#e8e2d088'); Px.line(c, cx + f * 7, y + 7, cx, y + 14, '#e8e2d088'); }
 }
}
const baseRenderables = Z.extraRenderables;
Z.extraRenderables = function (g, visible, time) {
 const list = baseRenderables ? baseRenderables(g, visible, time) : [], p = g.player, ev = g.eventId;
 if (!p) return list;
 for (const i of g.festiveItems || []) {
  if (i.zone !== g.biome || !visible(i.x, i.y, 20)) continue;
  if (i.kind === 'gift') list.push({y: i.y, kind: 'custom', draw: (c, t) => giftBox(c, i.x, i.y, i.color, t, i.seed)});
  else {
   // Los huevos están escondidos: se ven de cerca y, de más lejos, solo un brillito cada tanto.
   const d = Math.hypot(p.x - i.x, p.y - i.y);
   if (d < 70) list.push({y: i.y, kind: 'custom', draw: c => { egg(c, i.x, i.y, i.color); D().tuft(c, i.x - 4, i.y + 1, '#587a43', true, 0); D().tuft(c, i.x + 3, i.y + 1, '#587a43', false, 1); }});
   else if (d < 150) list.push({y: i.y, kind: 'custom', draw: (c, t) => { if (Math.sin(t * 2.2 + i.seed) > .93) { R(c, i.x, i.y - 6, 1, 3, '#ffffff'); R(c, i.x - 1, i.y - 5, 3, 1, '#ffffff'); } }});
  }
 }
 for (const d of g.festiveDrops || []) {
  if (d.biome !== g.biome || !visible(d.x, d.y, 20)) continue;
  list.push({y: d.y + 2, kind: 'custom', draw: (c, t) => {
   const bob = Math.round(Math.sin(t * 4 + d.seed) * 1.5);
   if (d.coin === 'candy') { const col = PASTEL[Math.floor(d.seed) % 5]; R(c, d.x - 3, d.y - 4 + bob, 6, 4, col); POLY(c, [[d.x - 3, d.y - 4 + bob], [d.x - 6, d.y - 6 + bob], [d.x - 6, d.y + 1 + bob]], col); POLY(c, [[d.x + 3, d.y - 4 + bob], [d.x + 6, d.y - 6 + bob], [d.x + 6, d.y + 1 + bob]], col); R(c, d.x - 2, d.y - 4 + bob, 1, 4, '#ffffff'); }
   else { c.globalAlpha = .85; POLY(c, [[d.x - 4, d.y - 10 + bob], [d.x + 4, d.y - 10 + bob], [d.x + 5, d.y - 2 + bob], [d.x, d.y + bob], [d.x - 5, d.y - 2 + bob]], '#c9f0ff'); R(c, d.x - 3, d.y - 13 + bob, 6, 4, '#c9f0ff'); c.globalAlpha = 1; R(c, d.x - 2, d.y - 11 + bob, 1, 2, '#1d1828'); R(c, d.x + 1, d.y - 11 + bob, 1, 2, '#1d1828'); if (Px.glow) Px.glow(c, d.x, d.y - 8, 14, '#9fe8ff', .35); }
  }});
 }
 for (const b of g.snowballs || []) {
  const k = Math.min(1, b.t / b.total), x = b.x + (b.tx - b.x) * k, y = b.y + (b.ty - b.y) * k - Math.sin(k * Math.PI) * 14;
  if (!visible(x, y, 20)) continue;
  list.push({y: y + 20, kind: 'custom', draw: c => { R(c, x - 2, y - 2, 4, 4, '#f4f8fb'); R(c, x - 1, y - 2, 2, 1, '#ffffff'); R(c, x - 2, y + 1, 4, 1, '#c9dce8'); }});
 }
 for (const a of g.allies || []) {
  if (!visible(a.x, a.y, 30)) continue;
  list.push({y: a.y, kind: 'custom', draw: (c, t) => {
   if (Px.glow) Px.glow(c, a.x, a.y - 10, 16, '#9ad16a', .28);
   try { D().drawEnemy(c, {type: 'skeleton', id: a.id, x: a.x, y: a.y, dir: a.dir, walk: a.walk, moving: a.moving, hp: 1, maxHp: 1, alert: true, stats: {}, cd: {}, aimX: 0, aimY: 1, cooldown: 1, act: null}, t); } catch (_) { R(c, a.x - 3, a.y - 20, 6, 20, '#efe8d6'); }
   if (a.life < 4 && Math.floor(t * 8) % 2) { c.globalAlpha = .4; R(c, a.x - 6, a.y - 24, 12, 24, '#9ad16a'); c.globalAlpha = 1; }
  }});
 }
 if (ev === 'christmas' || ev === 'halloween') for (const o of g.world.objects) if (o.type === 'house' && o.x > 0 && o.y > 520 && o.y < 1800 && visible(o.x + o.w / 2, o.y + o.h / 2, o.w + 40)) list.push({y: o.y + o.h + .5, kind: 'custom', draw: (c, t) => houseDecor(c, o, ev, t)});
 return list;
};

/* ---------- Nieve, luz del cascabel y efectos ---------- */
const baseFloor = Z.drawFloorExtras;
Z.drawFloorExtras = function (c, g, visible, time) {
 if (baseFloor) baseFloor(c, g, visible, time);
 if (g.eventId !== 'christmas' || !['village', 'weeds', 'altar'].includes(g.biome)) return;
 // Manchones de nieve en el piso, anclados al mundo.
 const {hash, zoneAt} = D(), cam = g.camera || {x: 0, y: 0}, W = (g.canvas && g.canvas.width) || 640, H = (g.canvas && g.canvas.height) || 360;
 for (let y = Math.floor(cam.y / 40) * 40 - 40; y < cam.y + H + 40; y += 40) for (let x = Math.floor(cam.x / 40) * 40 - 40; x < cam.x + W + 40; x += 40) {
  const n = hash(x, y, 191); if (n < .55) continue; const zone = zoneAt(g.world, x, y); if (zone !== 'village' && zone !== 'weeds' && zone !== 'altar') continue;
  const sx = x + hash(x, y, 193) * 30, sy = y + hash(x, y, 197) * 30, rx = 6 + hash(x, y, 199) * 10;
  c.globalAlpha = .75; OVAL(c, sx, sy, rx, rx * .45, '#eef4f8'); c.globalAlpha = .9; OVAL(c, sx - rx * .2, sy - 1, rx * .5, rx * .2, '#ffffff');
 }
 c.globalAlpha = 1;
};
const baseWeather = Z.drawWeather;
Z.drawWeather = function (c, g, ox, oy, W, H, time) {
 if (baseWeather) baseWeather(c, g, ox, oy, W, H, time);
 const {hash} = D(), p = g.player;
 if (g.eventId === 'christmas' && Z.isOutdoors(g.biome) && g.biome !== 'forest') {
  // Copos que caen despacio, anclados al mundo.
  c.save();
  const snow = g.snow || 0, flakes = 90 + Math.round(260 * snow);
  if (snow > .02) { c.fillStyle = 'rgba(200,214,228,' + (snow * .14) + ')'; c.fillRect(0, 0, W, H); }
  for (let k = 0; k < flakes; k++) {
   const speed = 22 + hash(k, 5) * 26 + snow * 24, wrap = (v, n) => ((v % n) + n) % n, sway = Math.sin(time * (.8 + hash(k, 6)) + k) * 8;
   const x = wrap(hash(k, 7) * (W + 40) - ox + sway, W + 40) - 20, y = wrap(hash(k, 8) * (H + 20) + time * speed - oy, H + 20) - 10, s = hash(k, 9) > .7 ? 2 : 1;
   c.globalAlpha = .55 + hash(k, 10) * .4; R(c, x, y, s, s, '#ffffff');
  }
  c.restore();
 }
 // Halloween: el cielo de la superficie se tiñe de violeta y cruzan murciélagos.
 if (g.eventId === 'halloween' && Z.isOutdoors(g.biome)) {
  c.save(); c.fillStyle = 'rgba(48,14,64,.14)'; c.fillRect(0, 0, W, H); if (Px.shade) Px.shade(c, W / 2, H / 2, W, H, [[180, 0], [460, .32]], '#1a0820');
  for (let k = 0; k < 5; k++) {
   const t = (time * (.05 + hash(k, 21) * .04) + hash(k, 22)) % 1, x = t * (W + 80) - 40, y = 30 + hash(k, 23) * H * .5 + Math.sin(time * 3 + k) * 10, flap = Math.sin(time * 18 + k) > 0;
   R(c, x - 1, y, 3, 2, '#120a16'); if (flap) { R(c, x - 5, y - 2, 4, 1, '#120a16'); R(c, x + 2, y - 2, 4, 1, '#120a16'); } else { R(c, x - 5, y + 1, 4, 1, '#120a16'); R(c, x + 2, y + 1, 4, 1, '#120a16'); }
  }
  c.restore();
 }
 // La nariz de Rodolfo alumbra un poco en las cuevas oscuras.
 if (p && Z.hasAmulet(p, 'bell') && /^cave[23]$/.test(g.biome || '') && Px.glow) { c.save(); c.globalCompositeOperation = 'lighter'; Px.glow(c, p.x - ox, p.y - oy - 12, 90, '#ff6a5a', .22); c.restore(); }
};
const baseEffect = Z.drawExtraEffect;
Z.drawExtraEffect = function (c, e, time, progress) {
 if (e.type === 'snowpuff') {
  for (let k = 0; k < 8; k++) { const a = k * .78 + (e.seed || 0), r = 2 + progress * 10; c.globalAlpha = 1 - progress; R(c, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * .6, 2, 2, k % 2 ? '#ffffff' : '#c9dce8'); }
  c.globalAlpha = 1; return true;
 }
 return baseEffect ? baseEffect(c, e, time, progress) : false;
};

/* ---------- Armas ---------- */
Z.drawHeldWeapon = function (c, weapon, ox, dy, time) {
 if (weapon === 'snowball') { R(c, ox - 1, -10 + dy, 5, 5, '#f4f8fb'); R(c, ox, -10 + dy, 2, 1, '#ffffff'); R(c, ox - 1, -6 + dy, 5, 1, '#c9dce8'); }
 if (weapon === 'chochammer') { R(c, ox, -15 + dy, 2, 12, '#a8743a'); R(c, ox - 3, -19 + dy, 8, 6, '#5a3a20'); R(c, ox - 2, -18 + dy, 6, 2, '#8a5a32'); R(c, ox - 3, -15 + dy, 8, 1, '#f0a0b0'); }
 if (weapon === 'scythe') { R(c, ox, -24 + dy, 2, 22, '#5a4028'); POLY(c, [[ox + 1, -24 + dy], [ox - 9, -26 + dy], [ox - 12, -21 + dy], [ox - 2, -22 + dy]], '#cfd6de'); R(c, ox - 9, -25 + dy, 8, 1, '#f2f4f6'); }
 if (weapon === 'necro') { R(c, ox, -22 + dy, 2, 20, '#3a2a36'); R(c, ox - 2, -27 + dy, 6, 5, '#efe8d6'); R(c, ox - 1, -26 + dy, 1, 1, '#1f1a24'); R(c, ox + 2, -26 + dy, 1, 1, '#1f1a24'); if (Math.sin(time * 5) > 0) { R(c, ox - 1, -26 + dy, 1, 1, '#9ad16a'); R(c, ox + 2, -26 + dy, 1, 1, '#9ad16a'); } }
};
Z.drawEventAttack = function (c, p, weapon, k, angle) {
 if (weapon !== 'snowball' && weapon !== 'necro') return false;
 const cos = Math.cos(angle), sin = Math.sin(angle);
 if (weapon === 'snowball') { if (k < .5) { const r = 4 + k * 20; R(c, cos * r - 2, sin * r - 2, 4, 4, '#f4f8fb'); } }
 else { Px.line(c, cos * 2, sin * 2, cos * 14, sin * 14, '#3a2a36', 2); R(c, cos * 15 - 2, sin * 15 - 2, 5, 5, '#efe8d6'); if (k < .6 && Px.glow) Px.glow(c, cos * 16, sin * 16, 10, '#9ad16a', .5); }
 return true;
};
Z.drawExtraProjectile = function (c, s, time, ca, sa) {
 if (s.type === 'snowball') { R(c, -3, -3, 6, 6, '#c9dce8'); R(c, -3, -3, 5, 5, '#f4f8fb'); R(c, -2, -2, 2, 1, '#ffffff'); R(c, Math.round(-ca * 6) - 1, Math.round(-sa * 6) - 1, 2, 2, '#e6f0f6'); return true; }
 if (s.type === 'necrobolt') {
  if (Px.glow) Px.glow(c, 0, 0, 12, '#9ad16a', .6);
  for (let k = 1; k <= 3; k++) { c.globalAlpha = .6 - k * .15; R(c, -ca * k * 5 - 2, -sa * k * 5 - 2, 4, 4, '#4a7a2a'); }
  c.globalAlpha = 1; R(c, -3, -3, 6, 5, '#efe8d6'); R(c, -2, -2, 1, 1, '#1f1a24'); R(c, 1, -2, 1, 1, '#1f1a24'); return true;
 }
 return false;
};

/* ---------- Mascotas ---------- */
function petFrame(c, n, opts, draw, fly = false) {
 const {shadow} = D();
 c.save(); c.translate(Math.round(n.x), Math.round(n.y)); shadow(c, 0, 0, 12, 3);
 const lift = opts.lunge ? -2 : 0; c.translate(0, (lift + (fly ? -6 : 0)) * Px.scale); if (n.faceLeft) c.scale(-1, 1);
 draw(); c.restore();
}
Object.assign(Z.PET_ART, {
 yeti(c, n, time, opts = {}) {
  const walk = n.moving ? Math.round(Math.sin(time * 12)) : 0;
  petFrame(c, n, opts, () => {
   R(c, -6, -4, 4, 4 + walk, '#dfe8ee'); R(c, 2, -4, 4, 4 - walk, '#dfe8ee');
   R(c, -7, -16, 14, 13, '#f4f8fb'); R(c, -8, -14, 1, 9, '#dfe8ee'); R(c, 7, -14, 1, 9, '#dfe8ee'); R(c, -9, -12, 2, 7, '#f4f8fb'); R(c, 7, -12, 2, 7, '#f4f8fb');
   R(c, -6, -22, 12, 8, '#f4f8fb'); R(c, -4, -20, 8, 5, '#8ec6e6'); R(c, -3, -19, 1, 1, '#1f2a3a'); R(c, 2, -19, 1, 1, '#1f2a3a'); R(c, -1, -17, 3, 1, '#3f6d9c');
   R(c, -6, -23, 2, 2, '#ffffff'); R(c, 3, -24, 3, 2, '#ffffff');
   const g = game(); if (g && g.eventId === 'christmas' && !n.wild) { c.translate(0, 3); xmasHat(c, {back: false}); }
  });
 },
 bunny(c, n, time, opts = {}) {
  const hop = n.moving ? Math.abs(Math.round(Math.sin(time * 14) * 3)) : 0;
  petFrame(c, {...n, y: n.y - hop}, opts, () => {
   R(c, -5, -8, 10, 7, '#f2ece0'); R(c, -6, -6, 1, 4, '#f2ece0'); R(c, -7, -7, 2, 2, '#ffffff');
   R(c, 1, -13, 7, 6, '#f2ece0'); R(c, 2, -21, 2, 8, '#f2ece0'); R(c, 5, -22, 2, 9, '#f2ece0'); R(c, 3, -19, 1, 5, '#f0a0b0'); R(c, 6, -20, 1, 6, '#f0a0b0');
   R(c, 5, -11, 1, 1, '#1f1a24'); R(c, 7, -9, 1, 1, '#f0a0b0'); R(c, -3, -2, 3, 2, '#e8e0d0'); R(c, 2, -2, 3, 2, '#e8e0d0');
  });
 },
 pumpkin(c, n, time, opts = {}) {
  const bob = Math.round(Math.sin(time * 3 + (n.x || 0) * .05) * 2), fl = Math.sin(time * 9) > 0;
  petFrame(c, {...n, y: n.y + bob}, opts, () => {
   OVAL(c, 0, -8, 8, 7, '#e2772a'); R(c, -1, -8, 2, 7, '#c9601c'); R(c, -5, -8, 1, 6, '#c9601c'); R(c, 4, -8, 1, 6, '#c9601c'); R(c, -1, -17, 2, 3, '#4a6a2a'); R(c, 1, -16, 3, 1, '#4f8a4a');
   POLY(c, [[-5, -9], [-2, -9], [-3, -12]], fl ? '#ffe08a' : '#ffb347'); POLY(c, [[2, -9], [5, -9], [3, -12]], fl ? '#ffe08a' : '#ffb347');
   R(c, -4, -5, 8, 2, fl ? '#ffe08a' : '#ffb347'); R(c, -2, -5, 1, 1, '#e2772a'); R(c, 1, -4, 1, 1, '#e2772a');
  }, true);
  if (Px.glow) Px.glow(c, n.x, n.y - 14 + bob, 14, '#ffb347', .22);
 }
});
})();
