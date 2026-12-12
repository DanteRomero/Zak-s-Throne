/* Encantamientos (v2.55): la mesa mágica de la Biblioteca del Rey Mago encanta las armas (nunca las armaduras)
   con piedras mágicas. Baltasar, el hechicero de la Feria de las Almas, saca encantamientos, despierta piedras
   apagadas y vende runas de combinación. Hay cuatro encantamientos: fuego, hielo, naturaleza y rayo.
   La mesa y Baltasar se agregan al final del mapa: no mueven nada de lo que recuerdan las partidas guardadas. */
(function () {
'use strict';
const Z = window.Zak, Px = Z.Pixel;
const R = (c, x, y, w, h, col) => Px.rect(c, x, y, w, h, col), POLY = (c, pts, col) => Px.poly(c, pts, col);
const finite = n => Number.isFinite(Number(n)) ? Number(n) : 0, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const isBoss = e => !!(Z.ENEMY_TYPES[e.type] && Z.ENEMY_TYPES[e.type].boss);
const now = () => Date.now();

// Reglas. Los tiempos de la mesa y de Baltasar son reales: el arma queda allá aunque cierres el juego.
const E = Z.ENCHANT = {
 weapons: ['bow', 'sword', 'stone', 'elemental'], max: 2,
 first: {coins: 10000, time: 300}, second: {coins: 15000, time: 420, rune: 1},
 remove: {coins: 2500, time: 300}, runePrice: 4000,
 activate: {mages: 10, coins: 10000, pool: ['fire', 'ice', 'nature']},
 // Piedras: lo que hace falta para que se prendan o caigan.
 bossChance: .6, cannibalChance: .03, oreChance: .1,
 // Efectos de los golpes. `share` es la parte del daño del golpe del arma.
 burn: {time: 2, tick: .5, share: .1},
 wave: {range: 300, speed: 340, width: 60, share: .6},
 chill: {time: 2, factor: .5},
 freeze: {time: 3, boss: 1},
 drain: {share: .12, cap: .06},
 roots: {time: 3, tick: .5, share: .08},
 bolt: {share: 1.5},
 // La onda eléctrica los arrastra `push` px en `slide` s y después quedan quietos `stun` s. Vale también para los jefes.
 shock: {radius: 120, share: .5, push: 120, slide: .22, stun: .8},
 // Pasivas con el arma encantada en la mano.
 passive: {strength: 1.15, endurance: 1.15, armor: 2, health: 1.15, speed: 1.15}
};
Z.ENCHANTS = {
 fire: {name: 'Fuego', icon: '🔥', color: '#ff6a2a', light: '#ffd08a', every: 3, chance: .35,
  detail: 'Cada 3 golpes prende fuego a los enemigos que golpea: 2 s de quemadura, un poco de daño cada 0,5 s. 35% de soltar una ola de fuego hacia adelante que quema todo lo que toca.', passive: '+15% de fuerza'},
 ice: {name: 'Hielo', icon: '❄', color: '#6fd0ff', light: '#e6f8ff', every: 3, chance: .25,
  detail: 'Cada 3 golpes ralentiza un 50% a los enemigos que golpea durante 2 s. 25% de congelarlos 3 s (a los jefes, 1 s).', passive: '+15% de resistencia y +2 de armadura'},
 nature: {name: 'Naturaleza', icon: '🌿', color: '#4f9a3a', light: '#c8f2a6', every: 3, chance: .35,
  detail: 'Cada 3 golpes te devuelve un poco de vida de los enemigos que golpea. 35% de que les salgan raíces alrededor que los pinchan y envenenan 3 s.', passive: '+15% de vida máxima'},
 lightning: {name: 'Rayo', icon: '⚡', color: '#ffe066', light: '#fff6c8', every: 5, chance: .25,
  detail: 'Cada 5 golpes les cae un rayo a los enemigos que golpea: pega fuerte. 25% de soltar una onda eléctrica alrededor tuyo que daña, empuja bien lejos y deja quietos 0,8 s a los enemigos, jefes incluidos (más alcance que la Espada Elemental).', passive: '+15% de velocidad'}
};
Z.ENCHANT_ORDER = Object.keys(Z.ENCHANTS);
Z.STONES = {
 dormant: {name: 'Piedra mágica apagada', icon: '🌑', detail: 'Así no hace nada. Se prende con un ataque del Rey Mago o un rayo, o la despierta Baltasar.'},
 fire: {name: 'Piedra mágica volcánica', icon: '🔴', detail: 'Encanta un arma con fuego.'},
 ice: {name: 'Piedra mágica ártica', icon: '🔵', detail: 'Encanta un arma con hielo.'},
 nature: {name: 'Piedra mágica musgosa', icon: '🟢', detail: 'Encanta un arma con la naturaleza.'},
 lightning: {name: 'Piedra mágica relámpago', icon: '🟡', detail: 'Encanta un arma con el rayo.'}
};
Z.RUNE = {name: 'Runa de combinación', icon: '🔯', detail: 'Hace falta para ponerle un segundo encantamiento a un arma. La vende Baltasar.'};
const ENCH = Z.ENCHANTS, STONE_KINDS = Object.keys(Z.STONES);
// Dónde están la mesa (arriba a la derecha de la Biblioteca) y Baltasar (frente a la carpa del noroeste de la Feria).
const TABLE = Z.ENCHANT_TABLE = {x: 2318, y: 3064, w: 40, h: 20};
const MAGE = Z.ENCHANTER = {x: 1312, y: 3420};

Z.emptyEnchant = () => ({
 stones: Object.fromEntries(STONE_KINDS.map(k => [k, 0])), runes: 0,
 on: Object.fromEntries(E.weapons.map(w => [w, []])),
 table: null, mage: null, quest: null,
 done: {fire: false, ice: false, nature: false, lightning: false, npc: false, removed: false}
});
// Limpia lo que venga de un guardado: las partidas de antes no lo tienen y arrancan sin nada.
Z.cleanEnchant = function (src, weapons) {
 const out = Z.emptyEnchant(); if (!src || typeof src !== 'object') return out;
 const owned = w => E.weapons.includes(w) && (!weapons || weapons.includes(w));
 if (src.stones && typeof src.stones === 'object') for (const k of STONE_KINDS) out.stones[k] = Math.floor(clamp(finite(src.stones[k]), 0, 99));
 out.runes = Math.floor(clamp(finite(src.runes), 0, 99));
 if (src.on && typeof src.on === 'object') for (const w of E.weapons) if (Array.isArray(src.on[w])) out.on[w] = [...new Set(src.on[w].filter(k => Object.hasOwn(ENCH, k)))].slice(0, E.max);
 const job = (j, longest) => j && typeof j === 'object' && owned(j.weapon) && Object.hasOwn(ENCH, j.ench) && Number.isFinite(j.readyAt)
  ? {weapon: j.weapon, ench: j.ench, second: j.second === true, readyAt: Math.min(j.readyAt, now() + longest * 1000)} : null;
 out.table = job(src.table, E.second.time); out.mage = job(src.mage, E.remove.time);
 if (out.table && (out.on[out.table.weapon].length >= E.max || out.on[out.table.weapon].includes(out.table.ench))) out.table = null;
 if (out.mage && !out.on[out.mage.weapon].includes(out.mage.ench)) out.mage = null;
 if (out.table && out.mage && out.table.weapon === out.mage.weapon) out.mage = null;
 if (src.quest && typeof src.quest === 'object' && (src.quest.state === 'hunt' || src.quest.state === 'pay')) out.quest = {state: src.quest.state, mages: Math.floor(clamp(finite(src.quest.mages), 0, E.activate.mages))};
 if (src.done && typeof src.done === 'object') for (const k of Object.keys(out.done)) out.done[k] = src.done[k] === true;
 return out;
};
// Lo que tiene encantado el arma que llevás en la mano (si no está en la mesa o con Baltasar).
Z.heldEnchants = function (player) {
 const en = player && player.enchant; if (!en || !en.on) return [];
 const w = player.weapon; if (!E.weapons.includes(w) || (en.table && en.table.weapon === w) || (en.mage && en.mage.weapon === w)) return [];
 return Array.isArray(en.on[w]) ? en.on[w] : [];
};

const baseCreate = Z.createPlayer;
Z.createPlayer = function (id) { return Object.assign(baseCreate(id), {enchant: Z.emptyEnchant()}); };
// Pasivas: se suman a la ficha antes de calcular todo lo demás.
const baseStats = Z.getStats;
Z.getStats = function (player, context) {
 const list = Z.heldEnchants(player); if (!list.length) return baseStats(player, context);
 const s = {...player.stats}, P = E.passive;
 if (list.includes('fire')) s.strength = finite(s.strength) * P.strength;
 if (list.includes('ice')) s.endurance = finite(s.endurance) * P.endurance;
 if (list.includes('nature')) s.health = finite(s.health) * P.health;
 if (list.includes('lightning')) s.speed = finite(s.speed) * P.speed;
 const out = baseStats({...player, stats: s}, context);
 if (list.includes('ice')) out.armor += P.armor;
 return out;
};

// El mapa: la mesa mágica y Baltasar, al final de todo.
const baseWorld = Z.createWorld;
Z.createWorld = function () {
 const world = baseWorld.apply(this, arguments);
 world.objects.push(world.enchantTable = {id: 'enchant-table', type: 'enchanttable', ...TABLE, solid: true, label: 'Usar la mesa mágica'});
 world.npcs.push({id: 'enchanter', name: 'Baltasar, el hechicero', zone: 'bazaar', ...MAGE, homeX: MAGE.x, homeY: MAGE.y, targetX: MAGE.x, targetY: MAGE.y, dir: 'down', walk: 0, moving: false, wait: 0, static: true,
  label: 'Hablar con Baltasar, el hechicero',
  look: {skin: '#9c6a46', skinShade: '#7a4f33', top: '#2a5a6a', topShade: '#1c3e4a', topLight: '#3f7f90', legs: '#2a5a6a', legsShade: '#1c3e4a', skirt: true, shoe: '#17161b', hair: '#2a2420', hairStyle: 'long', beard: '#3a322c', hat: 'wizard', hatColor: '#1c3e4a', earrings: '#f2c94c'},
  lines: [
   'Saco cualquier maldición y cualquier encantamiento de un arma. Eso sí: es muy costoso. ◉ ' + E.remove.coins + ' cada uno, y tardo 5 minutos. Si querés sacar otro, otra vez lo mismo.',
   '¿Tenés una piedra mágica apagada? Te la despierto, pero no te prometo cuál sale: fuego, hielo o naturaleza, lo que quiera la piedra.',
   'Los magos del Pueblo Mágico me deben plata. Bajame diez y después hablamos de precios.',
   'La mesa mágica está arriba a la derecha de la Biblioteca. Ojo con los libros, que muerden.']});
 return world;
};
const baseNearby = Z.nearbyInteractable;
Z.nearbyInteractable = function (world, x, y, maxDistance = 46, player = null) {
 const found = baseNearby.apply(this, arguments), t = world.enchantTable;
 if (!t || (found && found.type === 'herb')) return found;
 const gap = Math.hypot(x - clamp(x, t.x, t.x + t.w), y - clamp(y, t.y, t.y + t.h));
 return gap < Math.min(maxDistance, 30) ? t : found;
};

const P = Z.Game.prototype;
Object.assign(P, {
 enchantData() { const p = this.player; if (!p.enchant || !p.enchant.on) p.enchant = Z.cleanEnchant(p.enchant, p.weapons); return p.enchant; },
 weaponEnchants(w) { const on = this.enchantData().on[w]; return Array.isArray(on) ? on : []; },
 // El arma está en la mesa mágica o con Baltasar: no se puede usar hasta retirarla.
 weaponAway(w) { const en = this.enchantData(); return (en.table && en.table.weapon === w) ? 'table' : (en.mage && en.mage.weapon === w) ? 'mage' : null; },
 jobLeft(job) { return job ? Math.max(0, (job.readyAt - now()) / 1000) : 0; },
 jobReady(job) { return !!job && job.readyAt <= now(); },
 weaponName(w) { return Z.WEAPON_TYPES[w] ? Z.WEAPON_TYPES[w].name : w; },
 stoneCount(k) { return this.enchantData().stones[k] || 0; },
 weaponMaxed(w) { return w === 'elemental' || ((this.player.weaponLevels || {})[w] || 1) >= Z.MAX_WEAPON_LEVEL; },
 // Lo que falta para poner `ench` en `w`, y qué tipo de encantamiento sería (primero o segundo).
 enchantCheck(w, ench) {
  const p = this.player, en = this.enchantData(), on = this.weaponEnchants(w), second = on.length > 0, cost = second ? E.second : E.first, missing = [];
  if (!E.weapons.includes(w)) return {ok: false, second, cost, missing: ['Eso no se encanta: solo las armas (los puños tampoco)']};
  if (!ENCH[ench]) return {ok: false, second, cost, missing: ['Ese encantamiento no existe']};
  if (!p.weapons.includes(w)) missing.push('tener ' + this.weaponName(w).toLowerCase());
  if (this.weaponAway(w)) missing.push('retirar el arma de ' + (this.weaponAway(w) === 'table' ? 'la mesa' : 'Baltasar'));
  if (en.table) missing.push('que la mesa esté libre');
  if (on.length >= E.max) return {ok: false, second, cost, full: true, missing: ['Ya tiene ' + E.max + ' encantamientos']};
  if (on.includes(ench)) return {ok: false, second, cost, missing: ['Ya tiene ' + ENCH[ench].name.toLowerCase()]};
  if (!second && !this.weaponMaxed(w)) missing.push('subirla al nivel ' + Z.MAX_WEAPON_LEVEL + ' en El Taller');
  if ((p.coins || 0) < cost.coins) missing.push((cost.coins - (p.coins || 0)) + ' de guita');
  if (this.stoneCount(ench) < 1) missing.push('1 ' + Z.STONES[ench].name.toLowerCase());
  if (second && en.runes < 1) missing.push('1 runa de combinación');
  return {ok: !missing.length, second, cost, missing};
 },
 startEnchant(w, ench) {
  const check = this.enchantCheck(w, ench); if (!check.ok) return {ok: false, message: 'Te falta: ' + check.missing.join(', ') + '.'};
  const p = this.player, en = this.enchantData();
  p.coins -= check.cost.coins; en.stones[ench]--; if (check.second) en.runes -= check.cost.rune;
  en.table = {weapon: w, ench, second: check.second, readyAt: now() + check.cost.time * 1000};
  if (p.weapon === w) p.weapon = 'fists';
  this.sound.play('rune'); this.effect(TABLE.x + TABLE.w / 2, TABLE.y, 'level', 1.2, {radius: 30});
  this.emit('tick');
  return {ok: true, message: 'Dejaste ' + this.weaponName(w).toLowerCase() + ' en la mesa con la ' + Z.STONES[ench].name.toLowerCase() + (check.second ? ' y la runa' : '') + '. Volvé a buscarla en ' + Math.round(check.cost.time / 60) + ' minutos.'};
 },
 collectTable() {
  const en = this.enchantData(), job = en.table;
  if (!job) return {ok: false, message: 'La mesa está vacía.'};
  if (!this.jobReady(job)) return {ok: false, message: 'Todavía falta: ' + Z.formatTime(this.jobLeft(job)) + '.'};
  const on = en.on[job.weapon]; if (!on.includes(job.ench) && on.length < E.max) on.push(job.ench);
  en.table = null; const p = this.player;
  this.sound.play('legend'); this.shake(3, .3); this.effect(p.x, p.y, 'level', 1.4, {radius: 46, text: ENCH[job.ench].icon + ' ' + this.weaponName(job.weapon).toUpperCase()});
  this.emit('tick'); this.emit('progress');
  return {ok: true, message: '¡' + this.weaponName(job.weapon) + ' encantada con ' + ENCH[job.ench].name.toLowerCase() + '! ' + ENCH[job.ench].passive + ' mientras la tengas en la mano.'};
 },
 // Baltasar: saca un encantamiento por vez.
 removeCheck(w, ench) {
  const p = this.player, en = this.enchantData(), missing = [];
  if (!this.weaponEnchants(w).includes(ench)) return {ok: false, missing: ['Esa arma no tiene ' + (ENCH[ench] ? ENCH[ench].name.toLowerCase() : 'eso')]};
  if (this.weaponAway(w)) missing.push('retirar el arma de ' + (this.weaponAway(w) === 'table' ? 'la mesa' : 'Baltasar'));
  if (en.mage) missing.push('que Baltasar termine lo que está haciendo');
  if ((p.coins || 0) < E.remove.coins) missing.push((E.remove.coins - (p.coins || 0)) + ' de guita');
  return {ok: !missing.length, missing};
 },
 startRemove(w, ench) {
  const check = this.removeCheck(w, ench); if (!check.ok) return {ok: false, message: 'Te falta: ' + check.missing.join(', ') + '.'};
  const p = this.player, en = this.enchantData(); p.coins -= E.remove.coins;
  en.mage = {weapon: w, ench, readyAt: now() + E.remove.time * 1000}; if (p.weapon === w) p.weapon = 'fists';
  this.sound.play('cast'); this.emit('tick');
  return {ok: true, message: '«Dejámela. En 5 minutos le saco el ' + ENCH[ench].name.toLowerCase() + ', y sin que se dé cuenta.»'};
 },
 collectMage() {
  const en = this.enchantData(), job = en.mage;
  if (!job) return {ok: false, message: 'Baltasar no tiene nada tuyo.'};
  if (!this.jobReady(job)) return {ok: false, message: 'Todavía falta: ' + Z.formatTime(this.jobLeft(job)) + '.'};
  en.on[job.weapon] = en.on[job.weapon].filter(k => k !== job.ench); en.mage = null; en.done.removed = true;
  this.sound.play('buy'); this.emit('tick'); this.emit('progress');
  return {ok: true, message: '«Listo, ' + this.weaponName(job.weapon).toLowerCase() + ' sin ' + ENCH[job.ench].name.toLowerCase() + '. Como nueva. Bueno, como vieja.»'};
 },
 buyRune() {
  const p = this.player, en = this.enchantData();
  if ((p.coins || 0) < E.runePrice) return {ok: false, message: 'Te faltan ' + (E.runePrice - (p.coins || 0)) + ' de guita.'};
  if (en.runes >= 99) return {ok: false, message: 'No te entran más runas.'};
  p.coins -= E.runePrice; en.runes++; this.sound.play('buy');
  return {ok: true, message: Z.RUNE.icon + ' Runa de combinación: ¡listo!'};
 },
 // Despertar una piedra con Baltasar: llevarle una apagada, bajar 10 magos y pagar. Sale fuego, hielo o naturaleza.
 acceptActivation() {
  const en = this.enchantData();
  if (en.quest) return {ok: false, message: 'Ya te lo pedí: ' + (en.quest.state === 'hunt' ? 'bajá a los magos.' : 'traé la guita.')};
  if (this.stoneCount('dormant') < 1) return {ok: false, message: 'Primero traeme una piedra mágica apagada. Salen picando cristal arcano en el Patio de las Gárgolas.'};
  en.quest = {state: 'hunt', mages: 0}; this.sound.play('pickup');
  return {ok: true, message: '«Trato hecho. Bajá ' + E.activate.mages + ' magos del Pueblo Mágico y volvé con ◉ ' + E.activate.coins + '.»'};
 },
 payActivation() {
  const p = this.player, en = this.enchantData(), q = en.quest;
  if (!q) return {ok: false, message: 'Primero tenés que aceptar el trato.'};
  if (q.state !== 'pay') return {ok: false, message: 'Todavía te faltan ' + (E.activate.mages - q.mages) + ' magos.'};
  if (this.stoneCount('dormant') < 1) return {ok: false, message: 'No tenés ninguna piedra apagada para despertar.'};
  if ((p.coins || 0) < E.activate.coins) return {ok: false, message: 'Te faltan ' + (E.activate.coins - (p.coins || 0)) + ' de guita.'};
  p.coins -= E.activate.coins; en.quest = null; en.done.npc = true;
  const pool = E.activate.pool, kind = pool[Math.floor(Math.random() * pool.length)];
  this.awakenStone(kind, 'npc');
  return {ok: true, kind, message: '«¡Mirá cómo se prende! Te salió una ' + Z.STONES[kind].name.toLowerCase() + '.»'};
 },
 // Una piedra apagada se prende: la animación sale sobre tu cabeza.
 awakenStone(kind, how) {
  const p = this.player, en = this.enchantData();
  en.stones.dormant = Math.max(0, en.stones.dormant - 1); en.stones[kind]++;
  if (how === 'event') en.done[kind] = true;
  this.sound.play(kind === 'lightning' ? 'thunder' : kind === 'fire' ? 'fire' : 'rune'); this.sound.play('legend');
  this.effect(p.x, p.y, 'stoneawake', kind === 'lightning' ? 3.6 : 2.6, {kind, follow: true});
  this.emit('toast', {message: Z.STONES[kind].icon + ' ¡Se prendió tu piedra mágica! Ahora es una ' + Z.STONES[kind].name.toLowerCase() + '.'});
  this.emit('progress');
 },
 // Activación por evento: un ataque del Rey Mago o un rayo con una piedra apagada encima.
 eventStone(kind, chance) {
  if (this.stoneCount('dormant') < 1 || !this.chance(chance)) return false;
  this.awakenStone(kind, 'event'); return true;
 },
 /* ---------- Golpes encantados ---------- */
 weaponDamage(w = this.player.weapon) { const stats = this.stats(), weapon = Z.WEAPON_TYPES[w] || Z.WEAPON_TYPES.fists; return stats.power * weapon.damageMultiplier * stats.damageMultiplier * this.weaponLevelMultiplier(w); },
 // Un golpe que conectó con un arma encantada: los efectos alcanzan a todos los que tocó ese golpe.
 enchantStrike(w, targets) {
  const list = this.weaponAway(w) ? [] : this.weaponEnchants(w); if (!list.length || !targets.length) return;
  const hits = this.enchHits = this.enchHits || {}, n = hits[w] = (hits[w] || 0) + 1, dmg = this.weaponDamage(w);
  for (const id of list) {
   if (this.state !== 'playing') return;
   const def = ENCH[id], proc = n % def.every === 0, lucky = this.chance(def.chance), alive = () => targets.filter(e => !e.dead);
   if (id === 'fire') { if (proc) alive().forEach(e => this.igniteEnemy(e, dmg)); if (lucky) this.fireWave(dmg); }
   else if (id === 'ice') { if (proc) alive().forEach(e => this.chillEnemy(e)); if (lucky) alive().forEach(e => this.freezeEnemy(e)); }
   else if (id === 'nature') { if (proc) this.drainLife(targets, dmg); if (lucky) alive().forEach(e => this.rootEnemy(e, dmg)); }
   else if (id === 'lightning') { if (proc) alive().forEach(e => this.boltEnemy(e, dmg)); if (lucky) this.shockwave(dmg); }
  }
 },
 igniteEnemy(e, dmg) { if (e.dead) return; e.eBurn = {time: E.burn.time, tick: E.burn.tick, damage: Math.max(1, dmg * E.burn.share)}; },
 chillEnemy(e) { if (e.dead) return; e.chill = Math.max(e.chill || 0, E.chill.time); },
 freezeEnemy(e) {
  if (e.dead || this.effectImmune(e)) return;
  const t = isBoss(e) ? E.freeze.boss : E.freeze.time;
  e.stun = Math.max(e.stun || 0, t); e.eFrozen = Math.max(e.eFrozen || 0, t); e.latched = 0; e.dash = 0; e.telegraph = 0;
  if (isBoss(e)) this.interruptEnemy(e); else e.act = null;
  this.effect(e.x, e.y - 12, 'iceshatter', .5, {seed: Math.random() * 99}); this.sound.play('block');
 },
 drainLife(targets, dmg) {
  const max = this.stats().maxHealth, amount = Math.min(max * E.drain.cap, targets.length * dmg * E.drain.share);
  if (amount <= 0) return;
  for (const e of targets) this.effect(e.x, e.y - 14, 'leafpoof', .6, {seed: e.x});
  this.heal(amount);
 },
 rootEnemy(e, dmg) { if (e.dead) return; e.ePoison = {time: E.roots.time, tick: E.roots.tick, damage: Math.max(1, dmg * E.roots.share)}; this.effect(e.x, e.y, 'enchroots', E.roots.time, {seed: Math.random() * 99, target: e.id}); },
 boltEnemy(e, dmg) {
  if (e.dead) return; this.effect(e.x, e.y, 'skybolt', .5, {seed: Math.random() * 99}); this.sound.play('thunder');
  this.hitEnemy(e, dmg * E.bolt.share, false, false, 'enchant');
 },
 shockwave(dmg) {
  const p = this.player, S = E.shock; this.sound.play('thunder'); this.shake(4, .3);
  this.effect(p.x, p.y, 'shockring', .55, {radius: S.radius, seed: Math.random() * 99});
  for (const e of this.enemies) {
   if (this.state !== 'playing') return;
   if (e.dead || e.latched > 0 || e.biome !== this.biome || Math.hypot(e.x - p.x, (e.y - p.y) / .75) > S.radius) continue;
   this.hitEnemy(e, dmg * S.share, false, false, 'enchant');
   if (!e.dead && !this.effectImmune(e)) this.shoveEnemy(e, p);
  }
 },
 // Empujón de la onda eléctrica: se desliza hacia afuera y, al terminar, queda quieto un rato.
 shoveEnemy(e, from) {
  const S = E.shock, d = distance(e, from) || 1, ux = d > .5 ? (e.x - from.x) / d : 1, uy = d > .5 ? (e.y - from.y) / d : 0;
  // Zak sentado en el trono no se mueve de ahí: solo queda aturdido.
  e.shove = e.seated ? null : {dx: ux * S.push / S.slide, dy: uy * S.push / S.slide, t: S.slide};
  e.stun = Math.max(e.stun || 0, S.slide + S.stun); e.eShocked = Math.max(e.eShocked || 0, S.slide + S.stun);
  e.latched = 0; e.dash = 0; e.telegraph = 0;
  if (isBoss(e)) this.interruptEnemy(e); else e.act = null;
 },
 fireWave(dmg) {
  const p = this.player, [fx, fy] = {down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0]}[p.dir] || [0, 1];
  let dx = finite(p.attackX), dy = finite(p.attackY); if (!dx && !dy) { dx = fx; dy = fy; } const len = Math.hypot(dx, dy) || 1;
  (this.enchWaves = this.enchWaves || []).push({x: p.x + dx / len * 14, y: p.y - 6 + dy / len * 14, dx: dx / len, dy: dy / len, traveled: 0, biome: this.biome, damage: dmg * E.wave.share, burn: dmg, hit: []});
  this.sound.play('fire'); this.sound.play('wave');
 },
 updateEnchant(dt) {
  const p = this.player; if (!p) return;
  // Olas de fuego: atraviesan todo, pero no salen de la zona.
  if (this.enchWaves && this.enchWaves.length) this.enchWaves = this.enchWaves.filter(w => {
   const step = E.wave.speed * dt; w.x += w.dx * step; w.y += w.dy * step; w.traveled += step;
   if (w.traveled > E.wave.range || Z.biomeAt(w.x, w.y) !== w.biome || w.biome !== this.biome) return false;
   for (const e of this.enemies) {
    if (e.dead || e.latched > 0 || e.biome !== w.biome || w.hit.includes(e.id)) continue;
    const rx = e.x - w.x, ry = e.y - 6 - w.y, along = rx * w.dx + ry * w.dy, side = Math.abs(rx * w.dy - ry * w.dx);
    if (Math.abs(along) > 16 || side > E.wave.width / 2) continue;
    w.hit.push(e.id); this.hitEnemy(e, w.damage, false, false, 'enchant'); this.igniteEnemy(e, w.burn);
    if (this.state !== 'playing') return false;
   }
   return true;
  });
  // Quemadura, veneno de las raíces, frío y hielo de los enemigos.
  for (const e of this.enemies) {
   if (e.dead) { e.eBurn = null; e.ePoison = null; e.chill = 0; e.eFrozen = 0; e.shove = null; e.eShocked = 0; continue; }
   e.chill = Math.max(0, (e.chill || 0) - dt); e.eFrozen = Math.max(0, (e.eFrozen || 0) - dt); e.eShocked = Math.max(0, (e.eShocked || 0) - dt);
   if (e.shove) { const s = e.shove, k = Math.min(dt, s.t); this.move(e, s.dx * k, s.dy * k, 7, e.biome); s.t -= k; if (s.t <= 1e-8) e.shove = null; }
   for (const key of ['eBurn', 'ePoison']) {
    const s = e[key]; if (!s) continue;
    s.time -= dt; s.tick -= dt;
    if (s.tick <= 1e-8) { s.tick += key === 'eBurn' ? E.burn.tick : E.roots.tick; this.hitEnemy(e, s.damage, true, false, key === 'eBurn' ? 'burn' : 'poison'); if (this.state !== 'playing') return; }
    if (e[key] && e[key].time <= 1e-6) e[key] = null;
   }
  }
  // Piedras musgosas tiradas en el piso: se juntan pasando cerca.
  if (this.enchantDrops && this.enchantDrops.length) this.enchantDrops = this.enchantDrops.filter(d => {
   d.t += dt; if (d.t > 180) return false;
   if (d.t < 1.1 || Z.biomeAt(d.x, d.y) !== this.biome || Math.hypot(p.x - d.x, p.y - 4 - d.y) > 16) return true;
   const en = this.enchantData(); en.stones[d.kind]++; en.done[d.kind] = true;
   this.sound.play('pickup'); this.effect(p.x, p.y - 30, 'coin', 1.2, {text: Z.STONES[d.kind].icon + ' ' + Z.STONES[d.kind].name});
   this.emit('toast', {message: '¡Juntaste una ' + Z.STONES[d.kind].name.toLowerCase() + '! Sirve para encantar un arma en la mesa mágica de la Biblioteca.'}); this.emit('progress');
   return false;
  });
  // Aviso cuando la mesa o Baltasar terminan.
  this.enchantClock = (this.enchantClock || 0) + dt; if (this.enchantClock < 1) return; this.enchantClock = 0;
  const en = this.enchantData();
  for (const [key, where] of [['table', 'la mesa mágica de la Biblioteca'], ['mage', 'Baltasar, en la Feria de las Almas']]) {
   const job = en[key]; if (!job || job.told || !this.jobReady(job)) continue;
   job.told = true; this.sound.play('ding');
   this.emit('toast', {message: '✦ ' + this.weaponName(job.weapon) + ' ya está lista: buscala en ' + where + '.'});
  }
 }
});
Z.UPDATERS = Z.UPDATERS || []; Z.UPDATERS.push(function (dt) { this.updateEnchant(dt); });

/* ---------- Ganchos sobre lo que ya existía ---------- */
const baseAttack = P.attack, baseHit = P.hitEnemy, baseHurt = P.hurtPlayer, baseBurn = P.burnPlayer, baseFreeze = P.freezePlayer;
const baseKill = P.onKill, baseGather = P.updateGather, baseEquip = P.equip, baseCycle = P.cycleWeapon, baseSteer = P.steer;
const baseInteract = P.interact, baseNearbyAction = P.nearbyAction, baseRestore = P.restoreInventory, baseTheft = P.cannibalTheft;
const baseHasMenu = P.npcHasMenu, baseHint = P.npcMenuHint, baseOffers = P.npcOffers, baseTrade = P.npcTrade;
P.attack = function (direction) {
 const p = this.player; if (this.weaponAway(p.weapon)) p.weapon = 'fists';
 const strike = this.enchStrike = {weapon: p.weapon, targets: []}; let r;
 try { r = baseAttack.apply(this, arguments); } finally { this.enchStrike = null; }
 if (r && strike.targets.length && this.state === 'playing') this.enchantStrike(strike.weapon, strike.targets);
 return r;
};
P.hitEnemy = function (e, raw, exact, crit, source) {
 const before = e ? e.hp : 0, wasDead = e ? e.dead : true, r = baseHit.apply(this, arguments);
 if (e && !wasDead && (e.hp !== before || e.dead) && E.weapons.includes(source)) {
  const s = this.enchStrike;
  if (s && s.weapon === source) { if (!s.targets.includes(e)) s.targets.push(e); }
  else if (source === 'bow' || source === 'stone') this.enchantStrike(source, [e]);
 }
 return r;
};
// La bola de fuego del Rey Mago llega primero como golpe y después quema: así se sabe que fue ella.
P.hurtPlayer = function (raw, source) {
 const r = baseHurt.apply(this, arguments);
 if (r) this.lastHurt = {source, time: this.time};
 if (r && source === 'lightning') this.eventStone('lightning', 1);
 return r;
};
P.burnPlayer = function () {
 const h = this.lastHurt; if (h && h.source === 'archmage' && h.time === this.time) { this.lastHurt = null; this.eventStone('fire', E.bossChance); }
 return baseBurn.apply(this, arguments);
};
P.freezePlayer = function () { const r = baseFreeze.apply(this, arguments); this.eventStone('ice', E.bossChance); return r; };
P.onKill = function (e) {
 const r = baseKill.apply(this, arguments), en = this.enchantData();
 if (e.type === 'mage' && en.quest && en.quest.state === 'hunt') {
  en.quest.mages = Math.min(E.activate.mages, en.quest.mages + 1);
  if (en.quest.mages >= E.activate.mages) { en.quest.state = 'pay'; this.emit('toast', {message: '✦ Bajaste ' + E.activate.mages + ' magos. Volvé con Baltasar, en la Feria de las Almas, con ◉ ' + E.activate.coins + '.'}); }
 }
 if (e.type === 'cannibal' && !e.summoned && this.chance(E.cannibalChance)) {
  (this.enchantDrops = this.enchantDrops || []).push({x: e.x, y: e.y, kind: 'nature', t: 0, seed: Math.random() * 99});
  this.effect(e.x, e.y, 'rootsgrow', 1.6, {seed: Math.random() * 99}); this.sound.play('crumble');
  this.emit('toast', {message: '🟢 Al caníbal se le cayó una piedra verde. Juntala antes de irte.'});
 }
 return r;
};
// Picar cristal arcano (el mineral del abismo del Patio de las Gárgolas) a veces da una piedra apagada.
P.updateGather = function (dt) {
 const g = this.player.gather, node = g && this.world.objects.find(o => o.id === g.id), was = node && node.harvested;
 const r = baseGather.apply(this, arguments);
 if (node && !was && node.harvested && node.ore === 'arcane' && this.chance(E.oreChance)) {
  this.enchantData().stones.dormant++; this.sound.play('rune');
  this.effect(this.player.x, this.player.y - 44, 'coin', 1.4, {text: Z.STONES.dormant.icon + ' Piedra mágica apagada'});
  this.emit('toast', {message: Z.STONES.dormant.icon + ' Entre los cristales había una piedra mágica apagada. Se prende con magia… o con un rayo.'});
 }
 return r;
};
P.equip = function (weapon) {
 const away = this.player && this.player.weapons.includes(weapon) && this.weaponAway(weapon);
 if (away) { this.emit('toast', {message: this.weaponName(weapon) + ' está ' + (away === 'table' ? 'en la mesa mágica' : 'con Baltasar') + '. Andá a buscarla cuando esté lista.'}); return; }
 return baseEquip.apply(this, arguments);
};
P.cycleWeapon = function () {
 const p = this.player, all = p.weapons; p.weapons = all.filter(w => !this.weaponAway(w));
 try { return baseCycle.apply(this, arguments); } finally { p.weapons = all; }
};
P.steer = function (e, tx, ty, velocity, ...rest) { return baseSteer.call(this, e, tx, ty, e && e.chill > 0 ? velocity * E.chill.factor : velocity, ...rest); };
// Lo que está en la mesa o con Baltasar no te lo pueden robar los caníbales.
if (baseTheft) P.cannibalTheft = function () {
 const p = this.player, all = p.weapons, away = all.filter(w => this.weaponAway(w)); if (!away.length) return baseTheft.apply(this, arguments);
 p.weapons = all.filter(w => !away.includes(w));
 try { return baseTheft.apply(this, arguments); } finally { p.weapons = [...p.weapons, ...away.filter(w => !p.weapons.includes(w))]; }
};
P.interact = function () {
 if (this.state === 'playing' && !this.cutscene && !this.player.fishing) {
  const item = Z.nearbyInteractable(this.world, this.player.x, this.player.y, 46, this.player);
  if (item && item.type === 'enchanttable' && !(this.petTarget && this.petTarget())) { this.emit('enchantTable'); return; }
 }
 return baseInteract.apply(this, arguments);
};
P.nearbyAction = function () {
 const p = this.player;
 if (!p.fishing && !(this.petTarget && this.petTarget())) {
  const item = Z.nearbyInteractable(this.world, p.x, p.y, 46, p);
  if (item && item.type === 'enchanttable') {
   const job = this.enchantData().table;
   return {item, label: !job ? 'Usar la mesa mágica' : this.jobReady(job) ? 'Mesa mágica · ¡' + this.weaponName(job.weapon).toLowerCase() + ' lista! Retirala' : 'Mesa mágica · encantando ' + this.weaponName(job.weapon).toLowerCase() + ' (' + Z.formatTime(this.jobLeft(job)) + ')'};
  }
 }
 return baseNearbyAction.apply(this, arguments);
};
P.npcHasMenu = function (n) { return n && n.id === 'enchanter' ? true : baseHasMenu.apply(this, arguments); };
P.npcMenuHint = function (n) {
 if (!n || n.id !== 'enchanter') return baseHint.apply(this, arguments);
 const en = this.enchantData();
 if (en.mage) return this.jobReady(en.mage) ? '¡arma lista!' : 'trabajando en tu arma';
 if (en.quest) return en.quest.state === 'pay' ? 'espera la guita' : 'magos ' + en.quest.mages + '/' + E.activate.mages;
 return 'saca encantamientos';
};
P.npcOffers = function (n) {
 const list = baseOffers.apply(this, arguments);
 if (n && n.id === 'enchanter') list.push({id: 'ench:rune', kind: 'buy', icon: Z.RUNE.icon, name: Z.RUNE.name, detail: Z.RUNE.detail, cost: {coins: E.runePrice, materials: {}}, done: this.enchantData().runes >= 99, doneText: 'No entran más', note: 'Tenés: ' + this.enchantData().runes, missing: (this.player.coins || 0) < E.runePrice ? [(E.runePrice - (this.player.coins || 0)) + ' de guita'] : []});
 return list;
};
P.npcTrade = function (n, offerId) { return offerId === 'ench:rune' ? this.buyRune() : baseTrade.apply(this, arguments); };
P.restoreInventory = function (p, source) {
 baseRestore.apply(this, arguments);
 p.enchant = Z.cleanEnchant(source.enchant, p.weapons);
 const en = p.enchant; if ((en.table && en.table.weapon === p.weapon) || (en.mage && en.mage.weapon === p.weapon)) p.weapon = 'fists';
 this.enchWaves = []; this.enchantDrops = []; this.enchHits = {};
};
const baseNew = P.newGame;
P.newGame = function () { this.enchWaves = []; this.enchantDrops = []; this.enchHits = {}; return baseNew.apply(this, arguments); };

/* ---------- Dibujo ---------- */
const STONE_COLORS = {dormant: ['#3a3a42', '#5a5a64', '#2a2a30'], fire: ['#8a1e12', '#e0432a', '#ffb347'], ice: ['#2a6a8a', '#6fd0ff', '#e6f8ff'], nature: ['#1d3b20', '#2f6a2e', '#9dd16a'], lightning: ['#8a6a12', '#f2c94c', '#fff6c8']};
// La piedra: un canto rodado con vetas. `k` mezcla de apagada (0) a prendida (1).
function stone(c, x, y, kind, k = 1, time = 0) {
 const off = STONE_COLORS.dormant, on = STONE_COLORS[kind] || off, col = i => k >= .5 ? on[i] : off[i];
 Px.oval(c, x, y + 1, 7, 5, col(0)); Px.oval(c, x, y, 6, 4.5, col(1)); R(c, x - 3, y - 3, 3, 1, col(2));
 const vein = k >= .5 ? on[2] : '#1f1f24'; R(c, x - 1, y - 1, 1, 3, vein); R(c, x, y + 1, 3, 1, vein); R(c, x + 2, y - 2, 1, 2, vein);
 if (k > 0 && k < 1 && Math.sin(time * 30) > 0) R(c, x - 1, y - 2, 3, 3, on[2]);
}
Z.drawEnchantStone = stone;
function table(c, o, time) {
 const x = o.x, y = o.y, cx = x + o.w / 2, game = window.zakGame, job = game && game.player && game.player.enchant && game.player.enchant.table;
 // Patas y tapa de madera oscura con un mantel violeta.
 R(c, x + 3, y + 8, 3, 12, '#2a1a12'); R(c, x + o.w - 6, y + 8, 3, 12, '#2a1a12');
 R(c, x, y + 2, o.w, 7, '#4a2e1e'); R(c, x, y + 2, o.w, 1, '#6b4a2e');
 R(c, x + 4, y - 1, o.w - 8, 4, '#3a1f5a'); R(c, x + 4, y + 3, o.w - 8, 7, '#2a1648'); for (let k = 0; k < 4; k++) R(c, x + 6 + k * 8, y + 9, 3, 2, '#e2b23c');
 // El círculo de runas que gira y la piedra flotando arriba.
 const glow = job ? (ENCH[job.ench] ? ENCH[job.ench].color : '#a77bff') : '#a77bff', pulse = .5 + Math.sin(time * 3) * .3;
 if (Px.glow) Px.glow(c, cx, y - 8, job ? 26 : 16, glow, job ? .55 : .3);
 for (let k = 0; k < 6; k++) { const a = time * (job ? 2.2 : .8) + k * Math.PI / 3; R(c, cx + Math.cos(a) * 13, y + 1 + Math.sin(a) * 3, 2, 1, k % 2 ? '#e6d6ff' : glow); }
 if (job) {
  // El arma flota girando, del color del encantamiento.
  const bob = Math.sin(time * 2.4) * 2, a = time * 1.6;
  Px.rrect(c, cx, y - 14 + bob, a, -1, -9, 2, 14, '#e6e8ee'); Px.rrect(c, cx, y - 14 + bob, a, -4, 4, 8, 2, glow); Px.rrect(c, cx, y - 14 + bob, a, -1, 6, 2, 3, '#6b4a2a');
  const ready = game.jobReady(job), left = 1 - game.jobLeft(job) / (job.second ? E.second.time : E.first.time);
  R(c, cx - 14, y - 30, 28, 3, '#120f18'); R(c, cx - 13, y - 29, Math.round(26 * clamp(ready ? 1 : left, 0, 1)), 1, ready ? '#9dd16a' : glow);
  if (ready) Px.text(c, '¡LISTA!', cx, y - 36, '#fff0a6', 6, 'center', '#1f1712', true);
 } else stone(c, cx, y - 9 + Math.sin(time * 2) * 2, 'dormant', 0, time);
 c.globalAlpha = pulse; R(c, cx - 1, y - 20, 2, 2, '#e6d6ff'); c.globalAlpha = 1;
}
const baseObject = Z.drawExtraObject;
Z.drawExtraObject = function (c, o, time) {
 if (o.type === 'enchanttable') { table(c, o, time); return true; }
 return baseObject ? baseObject(c, o, time) : false;
};
// Animaciones: la piedra que se prende, las raíces de la piedra del caníbal, las raíces que envenenan y la onda eléctrica.
const baseEffect = Z.drawExtraEffect;
Z.drawExtraEffect = function (c, e, time, progress) {
 if (e.type === 'stoneawake') { awake(c, e, time, progress); return true; }
 if (e.type === 'rootsgrow') { rootsGrow(c, e.x, e.y, Math.min(1, progress * 1.6), e.seed, '#3a2a12', '#4f7a2e'); return true; }
 if (e.type === 'enchroots') {
  const game = window.zakGame, t = game && game.enemies && game.enemies.find(m => m.id === e.target), x = t && !t.dead ? t.x : e.x, y = t && !t.dead ? t.y : e.y;
  if (t && !t.dead) { e.x = x; e.y = y; }
  rootsGrow(c, x, y, Math.min(1, progress * 5) * (progress > .85 ? (1 - progress) / .15 : 1), e.seed, '#2a3a12', '#6fae58', true, time); return true;
 }
 if (e.type === 'shockring') {
  const r = E.shock.radius * Math.min(1, progress * 1.4); c.globalAlpha = 1 - progress;
  c.strokeStyle = '#ffe066'; c.lineWidth = 3; c.beginPath(); c.ellipse(e.x, e.y, r, r * .75, 0, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = '#fff6c8'; c.lineWidth = 1; c.beginPath();
  for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2, j = (Math.sin(k * 7.3 + (e.seed || 0) + time * 30) * .5 + .5) * 10; c[k ? 'lineTo' : 'moveTo'](e.x + Math.cos(a) * (r - j), e.y + Math.sin(a) * (r - j) * .75); }
  c.stroke(); c.globalAlpha = 1; return true;
 }
 return baseEffect ? baseEffect(c, e, time, progress) : false;
};
function rootsGrow(c, x, y, k, seed = 0, dark, light, thorns, time = 0) {
 for (let i = 0; i < 7; i++) {
  const a = i / 7 * Math.PI * 2 + seed, len = (10 + (Math.sin(seed + i * 3.1) * .5 + .5) * 10) * k;
  for (let s = 0; s < len; s += 2) { const bend = Math.sin(s * .3 + i) * 2, px = x + Math.cos(a) * (6 + s) - Math.sin(a) * bend, py = y + (Math.sin(a) * (6 + s) + Math.cos(a) * bend) * .55; R(c, px, py, 2, 2, s > len - 4 ? light : dark); }
  if (thorns && k > .5) { const px = x + Math.cos(a) * 9, py = y + Math.sin(a) * 5; POLY(c, [[px - 2, py], [px, py - 7 - Math.sin(time * 9 + i) * 1.5], [px + 2, py]], i % 2 ? light : '#9dd16a'); }
 }
}
function awake(c, e, time, progress) {
 const game = window.zakGame, p = e.follow && game && game.player ? game.player : e, x = p.x, y = p.y, kind = e.kind;
 // El rayo se prende despacio; las otras, en menos de un segundo.
 const lit = clamp(progress / (kind === 'lightning' ? .7 : .35), 0, 1), fade = progress > .88 ? (1 - progress) / .12 : 1, rise = Math.min(1, progress * 4);
 const sx = x, sy = y - 30 - rise * 10, col = STONE_COLORS[kind];
 c.globalAlpha = fade;
 // Lo que sale de la piedra, según el tipo.
 if (kind === 'ice') {
  const r = 34 * lit; Px.oval(c, x, y + 1, r, r * .45, '#bfe8ff55'); Px.oval(c, x, y + 1, r * .7, r * .3, '#e6f8ff66');
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, d = r * .9; POLY(c, [[x + Math.cos(a) * d - 2, y + Math.sin(a) * d * .45], [x + Math.cos(a) * d, y + Math.sin(a) * d * .45 - 7 * lit], [x + Math.cos(a) * d + 2, y + Math.sin(a) * d * .45]], k % 2 ? '#e6f8ff' : '#6fd0ff'); }
 }
 if (Px.glow) Px.glow(c, sx, sy, 18 + lit * 14, col[1], .6 * lit * fade);
 if (kind === 'fire' && lit > .3) for (let k = 0; k < 7; k++) { const t = (time * 1.6 + k / 7) % 1, fx = sx + Math.sin(k * 2.1 + time * 4) * 6, fy = sy - 4 - t * 22, s = 4 * (1 - t); POLY(c, [[fx - s, fy], [fx, fy - s * 2.4], [fx + s, fy]], t < .5 ? '#ffb347' : '#e0432a'); }
 if (kind === 'nature' && lit > .3) rootsGrow(c, sx, sy + 4, lit, 1.3, '#3a2a12', '#6fae58');
 if (kind === 'lightning' && lit > .15) for (let k = 0; k < 4; k++) {
  if (Math.sin(time * 23 + k * 2) < .2) continue; const a = k * Math.PI / 2 + time * 3, d = 8 + lit * 10;
  c.strokeStyle = k % 2 ? '#fff6c8' : '#ffe066'; c.lineWidth = 1; c.beginPath(); c.moveTo(sx, sy);
  for (let s = 1; s <= 3; s++) c.lineTo(sx + Math.cos(a) * d * s / 3 + Math.sin(time * 40 + s) * 3, sy + Math.sin(a) * d * s / 3 * .8 + Math.cos(time * 37 + s) * 3); c.stroke();
 }
 stone(c, sx, sy, kind, lit, time);
 if (lit >= 1) Px.text(c, Z.STONES[kind].name.toUpperCase(), sx, sy - 16, col[2], 6, 'center', '#1f1712', true);
 c.globalAlpha = 1;
}
// Ola de fuego, piedras en el piso y los estados de los enemigos.
const baseExtras = Z.extraRenderables;
Z.extraRenderables = function (game, visible, time) {
 const list = baseExtras ? baseExtras(game, visible, time) : [];
 for (const w of game.enchWaves || []) if (visible(w.x, w.y, 60)) list.push({y: w.y + 6, kind: 'custom', draw: (c, t) => {
  const nx = -w.dy, ny = w.dx, half = E.wave.width / 2;
  for (let k = -half; k <= half; k += 6) {
   const bend = (1 - (k / half) ** 2) * 8, fx = w.x + nx * k + w.dx * bend, fy = w.y + ny * k + w.dy * bend, h = 8 + Math.sin(t * 20 + k) * 3;
   POLY(c, [[fx - 4, fy + 4], [fx, fy - h], [fx + 4, fy + 4]], '#e0432a'); POLY(c, [[fx - 2, fy + 4], [fx, fy - h * .6], [fx + 2, fy + 4]], '#ffd08a');
  }
 }});
 for (const d of game.enchantDrops || []) if (visible(d.x, d.y, 30)) list.push({y: d.y + 2, kind: 'custom', draw: (c, t) => {
  const fall = Math.min(1, d.t / .4), y = d.y - 30 * (1 - fall);
  if (fall >= 1) rootsGrow(c, d.x, d.y + 3, Math.min(1, (d.t - .4) * 1.5), d.seed, '#3a2a12', '#4f7a2e');
  if (Px.glow) Px.glow(c, d.x, y, 12, '#9dd16a', .35 + Math.sin(t * 4) * .15);
  stone(c, d.x, y, d.kind, 1, t);
 }});
 for (const e of game.enemies || []) {
  if (e.dead || !visible(e.x, e.y, 40) || !(e.eBurn || e.ePoison || e.chill > 0 || e.eFrozen > 0 || e.eShocked > 0)) continue;
  list.push({y: e.y + .6, kind: 'custom', draw: (c, t) => {
   if (e.eShocked > 0) for (let k = 0; k < 3; k++) { const a = t * 9 + k * 2.1, sx = e.x + Math.cos(a) * 8, sy = e.y - 30 + Math.sin(a) * 3; R(c, sx, sy, 2, 1, '#fff6c8'); R(c, sx + 1, sy + 1, 1, 2, '#ffe066'); }
   if (e.eFrozen > 0) { c.globalAlpha = .55; R(c, e.x - 11, e.y - 30, 22, 31, '#bfe8ff'); c.globalAlpha = .8; R(c, e.x - 11, e.y - 30, 22, 2, '#e6f8ff'); R(c, e.x - 9, e.y - 26, 2, 18, '#e6f8ff'); c.globalAlpha = 1; }
   else if (e.chill > 0) for (let k = 0; k < 3; k++) { const a = t * 3 + k * 2.1; R(c, e.x + Math.cos(a) * 9, e.y - 14 + Math.sin(a * 1.3) * 9, 2, 2, k % 2 ? '#e6f8ff' : '#6fd0ff'); }
   if (e.eBurn) for (let k = 0; k < 4; k++) { const f = (t * 2 + k / 4) % 1, fx = e.x - 6 + k * 4, fy = e.y - 10 - f * 16, s = 3 * (1 - f); POLY(c, [[fx - s, fy], [fx, fy - s * 2.2], [fx + s, fy]], f < .5 ? '#ffb347' : '#e0432a'); }
   if (e.ePoison) for (let k = 0; k < 3; k++) { const f = (t * 1.4 + k / 3) % 1; R(c, e.x - 5 + k * 5, e.y - 22 - f * 10, 2, 2, '#9dd16a'); }
  }});
 }
 return list;
};
})();
