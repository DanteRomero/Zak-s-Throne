/* Colores de los compañeros (v2.80). Después del nivel 10 ya no se hacen más fuertes, pero siguen subiendo hasta el 30:
   cada dos niveles desbloquean un color de pelaje nuevo, y al 30, el arcoíris. Se elige en la ficha del compañero.
   El color se aplica cambiando solo los colores del pelaje de cada uno (no los ojos, el collar ni los cristales). */
(function () {
'use strict';
const Z = window.Zak, Px = Z.Pixel, P = Z.Game.prototype;
const game = () => Z.currentGame || window.zakGame;

// h: tono (0-360), s: saturación y l: luz (0-1) del color principal del pelaje.
const COATS = Z.PET_COLORS = [
 {id: 'base', name: 'Original', level: 1},
 {id: 'black', name: 'Azabache', level: 12, h: 230, s: .16, l: .22, swatch: '#2e3140'},
 {id: 'snow', name: 'Nieve', level: 14, h: 40, s: .22, l: .9, swatch: '#f0ece2'},
 {id: 'ash', name: 'Ceniza', level: 16, h: 215, s: .07, l: .56, swatch: '#878d96'},
 {id: 'gold', name: 'Dorado', level: 18, h: 44, s: .8, l: .55, swatch: '#e6b42e'},
 {id: 'ruby', name: 'Rubí', level: 20, h: 350, s: .62, l: .46, swatch: '#be2c45'},
 {id: 'sky', name: 'Celeste', level: 22, h: 200, s: .62, l: .62, swatch: '#5eb4e0'},
 {id: 'lavender', name: 'Lavanda', level: 24, h: 270, s: .45, l: .66, swatch: '#a887d2'},
 {id: 'mint', name: 'Menta', level: 26, h: 155, s: .45, l: .56, swatch: '#55c493'},
 {id: 'rose', name: 'Rosa', level: 28, h: 330, s: .62, l: .72, swatch: '#ec8fbd'},
 {id: 'rainbow', name: 'Arcoíris', level: 30, rainbow: true, s: .7, l: .58, swatch: 'linear-gradient(90deg,#ff6b6b,#ffd93b,#6bdc6b,#5ab4ff,#b77bff)'}
];
const byId = id => COATS.find(c => c.id === id);

// Qué colores son pelaje en cada compañero: el principal y una regla por tono (h), saturación (s) y luz (l).
// lo y hi: la luz del pelaje más oscuro y del más claro, para conservar el contraste al cambiarlo.
const FUR = Z.PET_FUR = {
 dog: {base: '#b07a45', lo: .37, hi: .8, test: (h, s) => h >= 20 && h <= 45 && s > .3},
 bat: {base: '#5a4638', lo: .29, hi: .45, test: (h, s, l) => h >= 15 && h <= 35 && s < .35 && l < .55},
 snake: {base: '#7a5ca0', lo: .43, hi: .78, test: h => h >= 250 && h <= 290},
 golem: {base: '#8a8f96', lo: .39, hi: .74, test: (h, s, l) => s < .12 && l > .3 && l < .8},
 monin: {base: '#8a5a32', lo: .28, hi: .47, test: (h, s, l) => h >= 15 && h <= 35 && s > .25 && l < .55},
 yeti: {base: '#f4f8fb', lo: .9, hi: 1, test: (h, s, l) => (h >= 190 && h <= 220 && l > .85) || (s < .05 && l > .95)},
 bunny: {base: '#f2ece0', lo: .86, hi: 1, test: (h, s, l) => (h >= 30 && h <= 50 && l > .8 && s < .5) || (s < .05 && l > .95)},
 pumpkin: {base: '#e2772a', lo: .45, hi: .64, test: (h, s, l) => h >= 18 && h <= 40 && s > .6 && l < .7},
 chansin: {base: '#c2a080', lo: .29, hi: .77, test: (h, s, l) => h >= 20 && h <= 38 && s < .55 && l > .2 && l < .85},
 licon: {base: '#d8642a', lo: .21, hi: .72, test: (h, s) => h >= 8 && h <= 38 && s > .55}
};

/* ---------- Color ---------- */
function toHsl(hex) {
 const v = hex.length === 4 ? hex.slice(1).split('').map(x => parseInt(x + x, 16)) : [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
 const [r, g, b] = v.map(x => x / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
 if (!d) return [0, 0, l];
 const s = d / (1 - Math.abs(2 * l - 1)), h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
 return [h * 60, s, l];
}
function toHex(h, s, l) {
 h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
 const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
 return '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(1, v + m)) * 255).toString(16).padStart(2, '0')).join('');
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = d => ((d + 540) % 360) - 180;
// Pasa un color del pelaje original al pelaje nuevo: mueve el tono, escala la saturación y corre la luz sin perder contraste.
function recolor(fur, target, hex) {
 const [h, s, l] = toHsl(hex);
 if (!fur.test(h, s, l)) return hex;
 const [hb, sb, lb] = fur.hsl, [ht, st, lt] = target, gray = sb < .1 || s < .05;
 const h2 = gray ? ht : ht + wrap(h - hb), s2 = gray ? st * .85 : st * clamp(s / sb, .5, 1.6);
 const d = l - lb, f = d > 0 ? Math.min(1, (.96 - lt) / Math.max(fur.hi - lb, .01)) : Math.min(1, (lt - .07) / Math.max(lb - fur.lo, .01));
 return toHex(h2, clamp(s2, 0, 1), clamp(lt + d * Math.max(0, f), .04, .98));
}
for (const f of Object.values(FUR)) f.hsl = toHsl(f.base);

// Un tinte por compañero, color (y paso del arcoíris), con los colores ya calculados guardados.
const TINTS = new Map();
function tintFor(id, coat, time) {
 const fur = FUR[id]; if (!fur) return null;
 const step = coat.rainbow ? Math.floor(((time || 0) * 4) % 24) : 0, key = id + ':' + coat.id + ':' + step;
 let t = TINTS.get(key);
 if (!t) {
  const target = coat.rainbow ? [step * 15, coat.s, coat.l] : [coat.h, coat.s, coat.l], memo = new Map();
  t = {key, fn: col => {
   if (typeof col !== 'string' || col[0] !== '#' || (col.length !== 7 && col.length !== 4 && col.length !== 9)) return col;
   let out = memo.get(col);
   if (out === undefined) { out = col.length === 9 ? recolor(fur, target, col.slice(0, 7)) + col.slice(7) : recolor(fur, target, col); memo.set(col, out); }
   return out;
  }};
  TINTS.set(key, t);
 }
 return t;
}
// Dibuja con el pelaje pedido. Si ya hay otro tinte (piedra, espíritu), se aplican los dos.
let active = false;
function withCoat(id, coatId, time, draw) {
 const coat = coatId && coatId !== 'base' ? byId(coatId) : null, tint = coat && !active ? tintFor(id, coat, time) : null;
 if (!tint) return draw();
 const before = Px.tint, beforeKey = Px.tintKey;
 Px.tint = before ? col => before(tint.fn(col)) : tint.fn; Px.tintKey = before ? null : tint.key; active = true;
 try { return draw(); } finally { Px.tint = before; Px.tintKey = beforeKey; active = false; }
}
Z.withPetCoat = withCoat;

/* ---------- Reglas ---------- */
Object.assign(P, {
 // El color que lleva: si no lo tiene desbloqueado (o no es válido), el original.
 petCoat(id) {
  const pet = this.player && this.player.pets && this.player.pets[id], coat = pet && byId(pet.coat);
  return coat && this.petLevel(id) >= coat.level ? coat.id : 'base';
 },
 petCoats(id) { const lv = this.petLevel(id), now = this.petCoat(id); return COATS.map(c => ({...c, unlocked: lv >= c.level, selected: c.id === now})); },
 setPetCoat(id, coatId) {
  if (!this.ownsPet(id)) return {ok: false, message: 'Ese compañero no es tuyo.'};
  const coat = byId(coatId); if (!coat) return {ok: false, message: 'Ese color no existe.'};
  if (this.petLevel(id) < coat.level) return {ok: false, message: 'Ese color se desbloquea en el nivel ' + coat.level + '.'};
  this.player.pets[id].coat = coat.id; this.emit('progress');
  return {ok: true, message: coat.id === 'base' ? this.petName(id) + ' volvió a su color de siempre.' : this.petName(id) + ' ahora tiene el pelaje ' + coat.name + '.'};
 }
});
// Guardados: el color va con cada compañero. Las partidas de antes (sin color) quedan con el original.
const baseRestore = P.restoreInventory;
P.restoreInventory = function (p, source) {
 baseRestore.call(this, p, source);
 const src = source && source.pets && typeof source.pets === 'object' ? source.pets : {};
 for (const id of Object.keys(p.pets || {})) {
  const coat = src[id] && byId(src[id].coat);
  if (coat && coat.id !== 'base' && (p.pets[id].level || 1) >= coat.level) p.pets[id].coat = coat.id; else delete p.pets[id].coat;
 }
};

/* ---------- Dibujo ---------- */
// Los compañeros propios (el que te sigue, los de la guardería y los retratos) llevan su color; los salvajes, no.
const owned = id => { const g = game(); return g && g.player && g.ownsPet && g.ownsPet(id) ? g.petCoat(id) : null; };
for (const id of Object.keys(Z.PET_ART)) {
 const base = Z.PET_ART[id];
 Z.PET_ART[id] = function (c, n, time, ...rest) { return n && n.wild ? base.call(this, c, n, time, ...rest) : withCoat(id, owned(id), time, () => base.call(this, c, n, time, ...rest)); };
}
const baseNpc = Z.drawPetNpc;
Z.drawPetNpc = function (c, n, time) { return n.wild || !n.pet ? baseNpc.call(this, c, n, time) : withCoat(n.pet, owned(n.pet), time, () => baseNpc.call(this, c, n, time)); };
// Retrato: `coat` para mostrar un color en particular (los botones para elegirlo); si no, el que tiene.
const basePortrait = Z.drawPetPortrait;
Z.drawPetPortrait = function (canvas, id, coat) { return withCoat(id, coat === undefined ? owned(id) : coat, 0, () => basePortrait.call(this, canvas, id)); };
// El Licon en el que vas montado o el tuyo que sale volando.
const baseLicon = Z.drawLicon;
Z.drawLicon = function (c, n, time, orange, opts) { return orange ? withCoat('licon', owned('licon'), time, () => baseLicon.call(this, c, n, time, orange, opts)) : baseLicon.call(this, c, n, time, orange, opts); };
})();
