/* Los compañeros de La tierra de los dioses (v2.73): el Chansín y el Licon.
   Pelean distinto según el arma que tengas en la mano: de cerca con las de cuerpo a cuerpo (puños, espadas, tridente…)
   y de lejos con las de distancia (arco, piedra…). El Chansín, además, baila y te cura; al Licon te le podés subir. */
(function () {
'use strict';
const Z = window.Zak, P = Z.Game.prototype;
const finite = n => Number.isFinite(Number(n)) ? Number(n) : 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const isBoss = e => !!(Z.ENEMY_TYPES[e.type] && Z.ENEMY_TYPES[e.type].boss);

/* ---------- Datos ---------- */
// `hit`: parte del daño de tu golpe; `every`: segundos entre ataques. Corte ala llega lejos, pero menos que las piedras del Golemsín (210).
const MODES = Z.PET_MODES = {
 chansin: {melee: {hit: .15, every: 1.2, reach: 22, name: 'Cabezazo'}, ranged: {hit: .2, every: 1.6, range: 170, name: 'Corte ala'}},
 licon: {melee: {hit: .26, every: 2.1, reach: 30, name: 'Corte profundo'}, ranged: {hit: .36, every: 2.6, range: 230, name: 'Relámpago'}}
};
// Danza curación: cada 30 s, si estás herido, baila 3 s y te cura el 15% de la vida.
const DANCE = Z.CHANSIN_DANCE = {every: 30, time: 3, heal: .15};
// Montar al Licon: vas un 45% más rápido; al bajarte (o si te noquean) esperás 90 s para volver a subir.
const MOUNT = Z.LICON_MOUNT = {speed: 1.45, cooldown: 90};
const SKILL = {gust: {radius: 80, push: 46, stun: 1, bossStun: 0}, storm: {count: 3, radius: 200, stun: 1.2, bossStun: .5, hit: .5}};
Z.CHANSIN_TAME = {clouds: 10};

Object.assign(Z.PETS, {
 chansin: {species: 'Chansín', icon: '🐑', hit: .15, every: 1.2, special: DANCE.every, reach: 22, speed: 165, name: 'Chansín',
  detail: 'Juguetón y curioso. Con armas de cuerpo a cuerpo da cabezazos; con armas de distancia tira cortes de ala que llegan lejos. Cada 30 s, si estás herido, baila 3 s y te cura el 15% de la vida.'},
 licon: {species: 'Licon', icon: '🐉', hit: .26, every: 2.1, special: MOUNT.cooldown, reach: 30, speed: 150, fly: true, name: 'Licon',
  detail: 'Magnífico y grandote. Con armas de cuerpo a cuerpo pega con las garras; con armas de distancia tira relámpagos por la boca. Te podés subir a él (tecla M): vas más rápido y seguís peleando, pero él no ataca.'}
});
Z.PET_ORDER.push('chansin', 'licon');
Object.assign(Z.PET_SKILLS, {
 chansin: {name: 'Ventarrón', detail: 'Bate las alas con todo: empuja a los enemigos comunes de alrededor y los deja aturdidos 1 s.'},
 licon: {name: 'Tormenta', detail: 'Hace caer relámpagos sobre hasta 3 enemigos: los aturde 1,2 s (a los jefes, 0,5 s; a Zak, nada).'}
});
Z.PET_HOW = Object.assign(Z.PET_HOW || {}, {
 chansin: 'En el prado de los chansines, en La tierra de los dioses, uno marrón se deja domesticar con 10 nubes deliciosas (las vende Aurelio en la aldea del cielo).',
 licon: 'En el risco de los Licons, en La tierra de los dioses, el Licon naranja se deja domesticar con una piedra mágica de rayo y una pluma de fénix.'
});
// En la planta alta de La guardería: los dos corrales de abajo a la izquierda.
Object.assign(Z.KENNEL.pens, {chansin: {x: -650, y: 3466}, licon: {x: -499, y: 3466}});
Z.UPSTAIRS_PETS.push('chansin', 'licon');
const MINE = ['chansin', 'licon'];

// ¿El arma pelea de lejos? Arco, piedra y todas las que tiran cosas.
Z.petRangedWeapon = function (id) {
 const w = Z.WEAPON_TYPES[id] || {};
 return id === 'bow' || id === 'stone' || !!w.ranged || !!w.bow || finite(w.range) >= 150;
};
// Pone la ficha del compañero en el modo que corresponde al arma (los datos que usa la pelea de siempre).
function applyMode(id, weapon) {
 const def = Z.PETS[id], mode = MODES[id][Z.petRangedWeapon(weapon) ? 'ranged' : 'melee'];
 def.hit = mode.hit; def.every = mode.every;
 if (mode.range) { def.range = mode.range; delete def.reach; } else { def.reach = mode.reach; delete def.range; }
 return mode;
}
Z.petMode = (id, weapon) => MODES[id] ? MODES[id][Z.petRangedWeapon(weapon) ? 'ranged' : 'melee'] : null;

/* ---------- Pelea ---------- */
const baseUpdate = P.updatePets, baseStrike = P.petStrike, baseThrow = P.throwPetStone, baseSkill = P.petSkill;
P.updatePets = function (dt) {
 const p = this.player, pet = this.pet && p.pet === this.pet.id ? this.pet : null;
 if (pet && MINE.includes(pet.id)) applyMode(pet.id, p.weapon);
 // Arriba del Licon: él no ataca ni usa su habilidad, va con vos.
 if (pet && pet.id === 'licon' && p.riding) pet.eat = Math.max(pet.eat || 0, dt * 2);
 // El Chansín bailando no se mueve ni pega.
 if (pet && pet.id === 'chansin' && pet.dance > 0) pet.eat = Math.max(pet.eat || 0, dt * 2);
 baseUpdate.call(this, dt);
 this.updateWingCuts(dt);
 const now = this.pet; if (!now || this.state !== 'playing') return;
 if (now.id === 'licon' && p.riding) Object.assign(now, {x: p.x, y: p.y, moving: p.moving, dir: p.dir === 'left' ? -1 : p.dir === 'right' ? 1 : now.dir, target: null});
 if (now.id === 'chansin') this.updateDance(now, dt);
};
P.updateDance = function (pet, dt) {
 const p = this.player, max = this.stats().maxHealth;
 if (pet.danceCd === undefined) pet.danceCd = 6;
 // Los 30 s cuentan desde que empieza a bailar.
 pet.danceCd = Math.max(0, pet.danceCd - dt);
 if (pet.dance > 0) {
  const step = Math.min(pet.dance, dt), heal = max * DANCE.heal * step / DANCE.time;
  pet.dance -= step; pet.healed = (pet.healed || 0) + Math.min(heal, max - p.hp); p.hp = Math.min(max, p.hp + heal);
  pet.ring = (pet.ring || 0) - dt; if (pet.ring <= 0) { pet.ring = .5; this.effect(pet.x, pet.y - 6, 'chansinring', .7, {seed: Math.random() * 99}); }
  if (pet.dance <= 0) { pet.eat = 0; if (pet.healed > 0) this.effect(p.x, p.y - 32, 'heal', .9, {text: '+' + this.number(pet.healed)}); pet.healed = 0; }
  return;
 }
 if (pet.danceCd > 0 || p.hp >= max || p.hp <= 0 || distance(pet, p) > 90 || this.cutscene) return;
 pet.dance = DANCE.time; pet.healed = 0; pet.ring = 0; pet.target = null; pet.danceCd = DANCE.every * this.petFactor('chansin', 'cooldown');
 this.effect(pet.x, pet.y - 30, 'miss', 1.2, {text: '¡Danza curación!'}); this.sound.play('bells');
};
P.petStrike = function (pet, e) {
 if (!MINE.includes(pet.id)) return baseStrike.call(this, pet, e);
 const dmg = this.petDamage(pet.id);
 if (pet.id === 'chansin') { this.sound.play('block'); this.effect(e.x, e.y - 14, 'dust', .35, {seed: e.x}); this.effect(e.x, e.y - 30, 'miss', .6, {text: '¡Pum!'}); }
 else { this.sound.play('bite'); this.effect(e.x, e.y - 14, 'liconclaw', .35, {left: pet.x > e.x}); }
 this.hitEnemy(e, dmg, false, false, 'pet');
 return 'hit';
};
// Los ataques de lejos: el Chansín tira un corte de ala que viaja; el Licon, un relámpago que llega en el acto.
P.throwPetStone = function (pet, e) {
 if (pet.id === 'chansin') {
  this.wingCuts = this.wingCuts || [];
  this.wingCuts.push({x: pet.x, y: pet.y - 10, target: e.id, damage: this.petDamage('chansin'), life: 2, spin: 0});
  this.sound.play('swing'); return;
 }
 if (pet.id === 'licon') {
  const y0 = pet.y - 24, x0 = pet.x + (e.x < pet.x ? -12 : 12);
  this.effect(x0, y0, 'liconbeam', .35, {x1: e.x, y1: e.y - 12, seed: Math.random() * 99});
  this.sound.play('thunder');
  if (this.petCanHit(e)) { this.hitEnemy(e, this.petDamage('licon'), false, false, 'pet'); this.effect(e.x, e.y - 12, 'spark', .35, {seed: e.x}); }
  return;
 }
 return baseThrow.call(this, pet, e);
};
P.updateWingCuts = function (dt) {
 if (!this.wingCuts || !this.wingCuts.length) return;
 this.wingCuts = this.wingCuts.filter(s => {
  const e = this.enemies.find(m => m.id === s.target); s.life -= dt; if (!e || e.dead || s.life <= 0) return false;
  const dx = e.x - s.x, dy = e.y - 10 - s.y, len = Math.hypot(dx, dy), step = 300 * dt;
  if (len <= step + 6) { if (this.petCanHit(e)) { this.hitEnemy(e, s.damage, false, false, 'pet'); this.effect(e.x, e.y - 10, 'hit', .3); } return false; }
  s.x += dx / len * step; s.y += dy / len * step; s.spin += dt * 14; s.dx = dx / len; return true;
 });
};
// Habilidades del nivel 5.
P.petSkill = function (pet) {
 if (!MINE.includes(pet.id)) return baseSkill.call(this, pet);
 const p = this.player, id = pet.id; if (this.petLevel(id) < Z.PET_LEVELS.skillAt || Z.isSafe(this.biome)) return false;
 const eff = this.petFactor(id, 'effect');
 if (id === 'chansin') {
  const list = this.enemies.filter(e => this.petCanHit(e) && e.alert && !isBoss(e) && !this.effectImmune(e) && distance(e, pet) < SKILL.gust.radius); if (!list.length) return false;
  for (const e of list) { const d = distance(e, pet) || 1; this.move(e, (e.x - pet.x) / d * SKILL.gust.push, (e.y - pet.y) / d * SKILL.gust.push, 7, e.biome); e.stun = Math.max(e.stun || 0, SKILL.gust.stun * eff); this.interruptEnemy(e); }
  this.effect(pet.x, pet.y, 'wave', .6, {radius: SKILL.gust.radius}); this.effect(pet.x, pet.y - 28, 'miss', 1.1, {text: '¡Ventarrón!'}); this.sound.play('wave'); return true;
 }
 const list = this.enemies.filter(e => this.petCanHit(e) && e.alert && distance(e, p) < SKILL.storm.radius).sort((a, b) => distance(a, p) - distance(b, p)).slice(0, SKILL.storm.count);
 if (!list.length) return false;
 for (const e of list) {
  this.effect(e.x, e.y, 'skybolt', .5, {seed: Math.random() * 99}); this.hitEnemy(e, this.petDamage('licon') * SKILL.storm.hit, false, false, 'pet');
  if (e.type !== 'zak' && !this.effectImmune(e)) { e.stun = Math.max(e.stun || 0, (isBoss(e) ? SKILL.storm.bossStun : SKILL.storm.stun) * eff); this.interruptEnemy(e); }
 }
 this.effect(pet.x, pet.y - 40, 'miss', 1.1, {text: '¡Tormenta!'}); this.sound.play('thunder'); this.shake(3, .25); return true;
};

/* ---------- Montar al Licon ---------- */
Object.assign(P, {
 mountWait() { return Math.max(0, finite(this.player.mountCd)); },
 canMount() { const p = this.player; return p.pet === 'licon' && this.ownsPet('licon'); },
 toggleMount() {
  const p = this.player;
  if (this.state !== 'playing' || this.cutscene) return {ok: false, message: ''};
  if (p.riding) { this.dismount(); return {ok: true, message: 'Te bajaste de ' + this.petName('licon') + '. Para volver a subir esperá ' + MOUNT.cooldown + ' s.'}; }
  if (!this.canMount()) return {ok: false, message: 'Para montar tenés que salir con el Licon.'};
  if (p.carrying) return {ok: false, message: 'Con las manos ocupadas no te podés subir.'};
  const wait = this.mountWait(); if (wait > 0) return {ok: false, message: this.petName('licon') + ' está descansando: podés subirte en ' + Math.ceil(wait) + ' s.'};
  const pet = this.ensurePet(); p.riding = true;
  if (pet) Object.assign(pet, {x: p.x, y: p.y, target: null});
  this.effect(p.x, p.y, 'dust', .5, {seed: 3}); this.effect(p.x, p.y - 56, 'miss', 1, {text: '¡Arriba!'}); this.sound.play('roar');
  this.emit('progress');
  return {ok: true, message: 'Montaste a ' + this.petName('licon') + ': vas más rápido y podés seguir peleando. Él no ataca mientras lo montás.'};
 },
 dismount(quiet) {
  const p = this.player; if (!p.riding) return false;
  p.riding = false; p.mountCd = MOUNT.cooldown;
  const pet = this.pet; if (pet && pet.id === 'licon') Object.assign(pet, {x: p.x - 22, y: p.y + 6, eat: 0});
  if (!quiet) { this.effect(p.x, p.y, 'dust', .5, {seed: 4}); this.sound.play('step'); }
  this.emit('progress');
  return true;
 }
});
Z.UPDATERS.push(function (dt) {
 const p = this.player; if (!p) return;
 if (p.mountCd > 0) p.mountCd = Math.max(0, p.mountCd - dt);
 if (p.riding && !this.canMount()) this.dismount(true);
});
const baseStats = Z.getStats;
Z.getStats = function (player) { const s = baseStats.apply(this, arguments); if (player && player.riding) s.moveSpeed *= MOUNT.speed; return s; };
const baseKnockout = P.knockout;
P.knockout = function () { if (this.player.riding) this.dismount(true); return baseKnockout.apply(this, arguments); };
// Tecla M.
const baseInput = P.input;
P.input = function () {
 baseInput.apply(this, arguments);
 window.addEventListener('keydown', e => {
  if (e.repeat || (e.key !== 'm' && e.key !== 'M') || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  if (this.state !== 'playing' || !this.canMount()) return;
  const r = this.toggleMount(); if (r.message) this.emit('toast', {message: r.message});
 });
};

/* ---------- Guardados ---------- */
// Las partidas de antes no tienen nada de esto: arrancan a pie y sin espera. Nunca se carga montado.
const baseRestore = P.restoreInventory;
P.restoreInventory = function (p, source) {
 baseRestore.call(this, p, source);
 p.riding = false; p.mountCd = clamp(finite(source.mountCd), 0, MOUNT.cooldown);
};
const baseNew = P.newGame;
P.newGame = function () { const r = baseNew.apply(this, arguments); this.wingCuts = []; if (this.player) { this.player.riding = false; this.player.mountCd = 0; } return r; };
})();
