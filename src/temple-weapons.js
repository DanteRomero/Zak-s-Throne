/* Las armas del templo sagrado (v2.70): el Arco de Centauro, el Tridente del Tritón y la Cabeza de Medusa.
   Las sueltan los jefes la primera vez. No se mejoran en El Taller ni se pueden encantar: no están en la lista de la
   mesa mágica (Z.ENCHANT.weapons, enchant.js) y sus golpes llevan un origen propio. */
(function () {
'use strict';
const Z = window.Zak, P = Z.Game.prototype;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isBoss = e => !!(Z.ENEMY_TYPES[e.type] && Z.ENEMY_TYPES[e.type].boss);
// Todos los números de las tres armas.
const W = Z.TEMPLE_WEAPONS = {
 centaurbow: {wait: .7, volley: 3, spread: .07, poison: {time: 2, share: .25}, spirit: {chance: .05, time: 5, speed: 330, stun: 1.5, charge: 1.2, kick: .45, kickDamage: .4, range: 330}},
 trident: {slow: 1.75, width: 46, every: 3, bleed: {time: 2, share: .15}, wave: {chance: .05, reach: 132, speed: 260, half: .9, push: 60, damage: .6}, piranhas: {time: 5, share: .12}},
 medusahead: {tick: .125, pace: [.7, 1.6], cos: .3, slowFrom: 5, slowTime: 3, slow: .5, stoneEvery: 10, stoneChance: .1, stoneTime: 5}
};
Object.assign(Z.WEAPON_TYPES, {
 centaurbow: {name: 'Arco de Centauro', icon: '🏹', trophy: 'del Centauro', bow: true, damageMultiplier: 3.4, range: 350, description: 'Mucho más fuerte que el arco. Sus flechas envenenan 2 s, cada 3 tiros salen dos juntas y, a veces, aparece el espíritu del Centauro. No se encanta.'},
 trident: {name: 'Tridente del Tritón', icon: '🔱', trophy: 'del Tritón', damageMultiplier: 8.5, range: 84, width: W.trident.width, description: 'Pega más que la Espada Elemental, pero es lento. Cada 3 golpes desangra 2 s y, a veces, suelta una ola con pirañas. No se encanta.'},
 medusahead: {name: 'Cabeza de Medusa', icon: '🐍', trophy: 'de Medusa', damageMultiplier: .6, range: 62, description: 'Mantené apretado atacar: un rayo en abanico pega muchas veces por segundo. A los 5 s seguidos frena a la mitad y cada 10 s puede petrificar. No se encanta.'}
});
Z.WEAPON_ORDER.push('centaurbow', 'trident', 'medusahead');
// Las teclas 1 a 9 ya están todas ocupadas: estas van en letras, que están en el mismo lugar en cualquier teclado.
const KEYS = {centaurbow: 'Z', trident: 'X', medusahead: 'V'};
Z.weaponKey = id => KEYS[id] || String(Z.WEAPON_ORDER.indexOf(id) + 1);

const baseInput = P.input;
P.input = function () {
 baseInput.apply(this, arguments);
 window.addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || this.state !== 'playing' || this.cutscene || (event.target.matches && event.target.matches('input,textarea,select'))) return;
  const id = Object.keys(KEYS).find(k => KEYS[k].toLowerCase() === String(event.key).toLowerCase()); if (id && this.player.weapons.includes(id)) this.equip(id);
 });
};

const canHit = (game, e) => !e.dead && !(e.latched > 0) && !e.air && e.biome === game.biome && !e.yielding && !(e.type === 'gargoyle' && e.statue === true && !e.alert);
const baseAttack = P.attack;
P.attack = function (direction = this.attackStick) {
 const p = this.player, w = p.weapon;
 if (!KEYS[w] || p.carrying) return baseAttack.call(this, direction);
 if (w === 'trident') {
  const r = baseAttack.call(this, direction); if (!r) return r;
  p.attackCooldown *= W.trident.slow; p.attackAnim = .24;
  if (this.chance(W.trident.wave.chance)) this.tridentWave(p.attackX, p.attackY);
  return r;
 }
 if (this.state !== 'playing' || this.cutscene || p.attackCooldown > 0 || p.roll > 0 || p.stunned > 0 || p.grabbed > 0) return false;
 const stats = this.stats(), [dx, dy] = this.attackVector(direction), def = Z.WEAPON_TYPES[w], damage = stats.power * def.damageMultiplier * stats.damageMultiplier;
 p.dir = this.dirOf(dx, dy); p.attackX = dx; p.attackY = dy; p.gather = null; p.fishing = null; this.lastStrike = {time: this.time, weapon: w};
 // El rayo siempre pega a la misma velocidad: tu velocidad de ataque cambia el daño de cada golpe.
 if (w === 'medusahead') { p.attackCooldown = W.medusahead.tick; this.beamTick(damage * clamp(1 / stats.attackCooldown, W.medusahead.pace[0], W.medusahead.pace[1]), dx, dy); return true; }
 p.attackCooldown = Math.max(stats.attackCooldown, W.centaurbow.wait); p.attackAnim = .24;
 this.bowShots = (this.bowShots || 0) + 1; const twin = this.bowShots % W.centaurbow.volley === 0, angle = Math.atan2(dy, dx);
 for (const off of twin ? [-1, 1] : [0]) {
  const a = angle + off * W.centaurbow.spread, ax = Math.cos(a), ay = Math.sin(a);
  this.projectiles.push({x: p.x + ax * 12 - ay * off * 4, y: p.y - 7 + ay * 12 + ax * off * 4, dx: ax, dy: ay, type: 'jade', own: true, speed: 350, damage, traveled: 0, range: def.range});
 }
 this.sound.play('bow');
 if (this.chance(W.centaurbow.spirit.chance)) this.callCentaur();
 return true;
};

// Los golpes de estas armas dejan sus efectos en el enemigo.
const baseHit = P.hitEnemy;
P.hitEnemy = function (e, raw, exact = false, crit = false, source = null) {
 const before = e ? e.hp : 0, wasDead = !e || e.dead, r = baseHit.call(this, e, raw, exact, crit, source);
 if (wasDead || e.dead || e.hp >= before || this.state !== 'playing') return r;
 if (source === 'jade') e.jadePoison = {time: W.centaurbow.poison.time, tick: e.jadePoison ? e.jadePoison.tick : .5, damage: Math.max(1, raw * W.centaurbow.poison.share * .5)};
 if (source === 'trident') {
  // Un golpe que toca a varios cuenta una sola vez.
  if (this.tridentStrike !== this.lastStrike) { this.tridentStrike = this.lastStrike; this.tridentHits = (this.tridentHits || 0) + 1; }
  if (this.tridentHits % W.trident.every === 0) { e.gash = {time: W.trident.bleed.time, tick: .5, damage: Math.max(1, raw * W.trident.bleed.share)}; this.effect(e.x, e.y - 32, 'miss', .7, {text: '¡Desangra!'}); }
 }
 return r;
};

Object.assign(P, {
 /* ---------- Tridente ---------- */
 tridentWave(dx, dy) {
  const p = this.player, C = W.trident;
  this.templeWaves.push({kind: 'fan', x: p.x, y: p.y, angle: Math.atan2(dy, dx), r: 14, t: 0, zone: this.biome, half: C.wave.half, reach: C.wave.reach, damage: this.weaponDamage('trident') * C.wave.damage, dot: this.weaponDamage('trident') * C.piranhas.share, hits: new Set()});
  this.sound.play('wave'); this.sound.play('splash'); this.shake(3, .25);
 },
 updateFanWave(w, dt) {
  const C = W.trident; w.t += dt; w.r += C.wave.speed * dt; if (this.biome !== w.zone) return false;
  for (const e of this.enemies) {
   if (w.hits.has(e) || !canHit(this, e)) continue; const dx = e.x - w.x, dy = e.y - w.y, len = Math.hypot(dx, dy); if (len > w.r + (isBoss(e) ? 10 : 4)) continue;
   let off = Math.atan2(dy, dx) - w.angle; off = Math.atan2(Math.sin(off), Math.cos(off)); if (len > 16 && Math.abs(off) > w.half) continue;
   w.hits.add(e); if (this.effectImmune(e)) continue; this.hitEnemy(e, w.damage, false, false, 'tidal'); if (this.state !== 'playing') return false;
   if (e.dead) continue; e.piranhas = {time: C.piranhas.time, tick: .5, damage: Math.max(1, w.dot * .5)};
   if (!isBoss(e)) this.move(e, dx / (len || 1) * C.wave.push, dy / (len || 1) * C.wave.push, 8, e.biome);
  }
  return w.r < w.reach;
 },
 /* ---------- Cabeza de Medusa ---------- */
 // ¿Sigue apretado el ataque? Con teclado, mouse o el analógico táctil.
 holdingAttack() { return this.keys.has(' ') || !!this.mouseHeld || !!this.attackStick || !!this.attackPreview; },
 beamTick(damage, dx, dy) {
  const C = W.medusahead, p = this.player, b = this.beam || (this.beam = {time: 0, n: 0, stones: 0}); b.live = .2; b.n++; b.dx = dx; b.dy = dy;
  const slowing = b.time >= C.slowFrom && b.time % (C.slowFrom + C.slowTime) >= C.slowFrom, reach = Z.WEAPON_TYPES.medusahead.range;
  // Cada 10 s seguidos, una tirada: si sale, todos los que toca el rayo quedan de piedra.
  let petrify = false; const due = Math.floor(b.time / C.stoneEvery); if (due > b.stones) { b.stones = due; petrify = this.chance(C.stoneChance); }
  for (const e of this.enemies.slice()) {
   if (!canHit(this, e)) continue; const ex = e.x - p.x, ey = e.y - p.y, len = Math.hypot(ex, ey), pad = isBoss(e) ? 10 : 2; if (len > reach + pad || (len > 14 && (ex * dx + ey * dy) / len < C.cos)) continue;
   if (this.bossShield(e, 'gaze')) { if (b.n % 6 === 0) this.hitEnemy(e, damage, false, false, 'gaze'); continue; }
   // La armadura se reparte entre cuatro golpes: si no, los golpes chicos no harían nada.
   this.quietHit(e, Z.damageAfterArmor(damage * 4, e.stats.armor) / 4, b.n); if (this.state !== 'playing') return;
   if (e.dead) continue; if (slowing) e.stoneSlow = .35;
   if (petrify) this.petrifyEnemy(e, C.stoneTime);
  }
  if (b.n % 3 === 1) this.sound.play('laser');
 },
 // Muchos golpes por segundo: los números se juntan para que se puedan leer.
 quietHit(e, damage, n) {
  e.beamSum = (e.beamSum || 0) + damage * this.damageTaken(e); const show = n % 4 === 0, effect = this.effect;
  this.effect = function (x, y, type, life, extra) { if (type === 'hit' || type === 'spark') return; return effect.call(this, x, y, type, life, extra); };
  try { this.hitEnemy(e, damage, true, false, 'gaze'); } finally { delete this.effect; }
  if (show || e.dead) { this.effect(e.x, e.y - 23, 'hit', .7, {text: this.number(Math.round(e.beamSum * 10) / 10)}); e.beamSum = 0; } else e.hitFlash = 0;
 },
 petrifyEnemy(e, time) {
  if (e.dead || this.effectImmune(e)) return false;
  e.stun = Math.max(e.stun || 0, time); e.petrified = time; e.latched = 0; e.dash = 0; e.telegraph = 0; if (isBoss(e)) this.interruptEnemy(e); else e.act = null;
  this.effect(e.x, e.y - 36, 'miss', 1.2, {text: '¡Petrificado!'}); this.sound.play('crumble'); return true;
 },
 /* ---------- El espíritu del Centauro ---------- */
 callCentaur() {
  const p = this.player, C = W.centaurbow.spirit, spot = {x: p.x - (p.attackX || 0) * 26, y: p.y - (p.attackY || 0) * 20};
  this.centaurSpirit = {x: spot.x, y: spot.y, life: C.time, age: 0, phase: 'charge', cd: 0, walk: 0, kick: 0, biome: this.biome, faceLeft: (p.attackX || 0) < 0, damage: this.weaponDamage('centaurbow')};
  this.sound.play('neigh'); this.effect(spot.x, spot.y - 16, 'jadeburst', .7); this.effect(p.x, p.y - 44, 'miss', 1.2, {text: '¡Espíritu del Centauro!'});
 },
 updateCentaurSpirit(dt) {
  const s = this.centaurSpirit, p = this.player, C = W.centaurbow.spirit; if (!s) return;
  s.life -= dt; s.age += dt; s.cd = Math.max(0, s.cd - dt); s.kick = Math.max(0, s.kick - dt); s.moving = false;
  if (s.life <= 0 || s.biome !== this.biome || Z.isSafe(this.biome)) { this.effect(s.x, s.y - 16, 'jadeburst', .6); this.centaurSpirit = null; return; }
  let t = s.target; if (!t || !canHit(this, t)) t = s.target = this.enemies.filter(e => canHit(this, e) && distance(e, p) < C.range).sort((a, b) => distance(a, s) - distance(b, s))[0] || null;
  if (!t) { const d = distance(p, s); if (d > 40) { s.x += (p.x - s.x) / d * 150 * dt; s.y += (p.y - s.y) / d * 150 * dt; s.moving = true; s.walk += dt * 12; } return; }
  const dx = t.x - s.x, dy = t.y - s.y, len = Math.hypot(dx, dy) || 1; if (Math.abs(dx) > 4) s.faceLeft = dx < 0;
  if (len > 30) { const step = Math.min(len - 26, C.speed * (s.phase === 'charge' ? 1 : .6) * dt); s.x += dx / len * step; s.y += dy / len * step; s.moving = true; s.walk += dt * 18; return; }
  if (s.phase === 'charge') {
   s.phase = 'kick'; s.cd = C.kick; this.hitEnemy(t, s.damage * C.charge, false, false, 'ally'); this.shake(3, .2); this.effect(t.x, t.y - 16, 'jadeburst', .5);
   if (!t.dead && !this.effectImmune(t)) { t.stun = Math.max(t.stun || 0, C.stun); if (isBoss(t)) this.interruptEnemy(t); else t.act = null; }
   return;
  }
  if (s.cd <= 0) { s.cd = C.kick; s.kick = .22; this.hitEnemy(t, s.damage * C.kickDamage, false, false, 'ally'); this.sound.play('swing'); }
 },
 updateTempleWeapons(dt) {
  const p = this.player, b = this.beam;
  // En táctil el rayo sale mientras tengas apretado el analógico, sin esperar a soltarlo.
  if (p.weapon === 'medusahead' && (this.attackStick || this.attackPreview) && this.touchMode) this.attack();
  if (this.state !== 'playing') return;
  if (b) { b.live = Math.max(0, (b.live || 0) - dt); if (p.weapon !== 'medusahead' || (!this.holdingAttack() && b.live <= 0)) this.beam = null; else if (b.live > 0) b.time += dt; }
  this.updateCentaurSpirit(dt); if (this.state !== 'playing') return;
  for (const e of this.enemies) {
   if (e.dead) { e.jadePoison = e.gash = e.piranhas = null; e.petrified = 0; e.stoneSlow = 0; continue; }
   e.stoneSlow = Math.max(0, (e.stoneSlow || 0) - dt); e.petrified = Math.min(e.stun || 0, Math.max(0, (e.petrified || 0) - dt));
   for (const k of ['jadePoison', 'gash', 'piranhas']) {
    const d = e[k]; if (!d || e.dead) continue; d.time -= dt; d.tick -= dt;
    if (d.tick <= 1e-8) { d.tick += .5; if (!this.effectImmune(e)) this.hitEnemy(e, d.damage, true, false, 'templedot'); if (this.state !== 'playing') return; }
    if (d.time <= 1e-6) e[k] = null;
   }
  }
 }
});
Z.UPDATERS.push(function (dt) { this.updateTempleWeapons(dt); });
const baseSteer = P.steer;
P.steer = function (e, tx, ty, velocity, ...rest) { return baseSteer.call(this, e, tx, ty, e && e.stoneSlow > 0 ? velocity * W.medusahead.slow : velocity, ...rest); };
// El tridente y el arco cuentan golpes desde cero en cada partida.
const baseRestore = P.restore, baseNew = P.newGame;
const reset = game => { game.bowShots = 0; game.tridentHits = 0; game.tridentStrike = null; game.beam = null; game.centaurSpirit = null; };
P.restore = function () { const r = baseRestore.apply(this, arguments); reset(this); return r; };
P.newGame = function () { const r = baseNew.apply(this, arguments); reset(this); return r; };
})();
