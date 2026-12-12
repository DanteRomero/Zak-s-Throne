/* Los jefes del templo sagrado (v2.70): el Tritón, Medusa y el Centauro. Cada uno no sale de su sala y vuelve a los
   60 minutos; las charlas y las armas son solo de la primera vez. Acá va lo que hacen; los dibujos están en temple-art.js.
   Los tiempos de este archivo son segundos reales. */
(function () {
'use strict';
const Z = window.Zak, P = Z.Game.prototype, F = Z.TEMPLE_FLAGS;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const RESPAWN = Z.TEMPLE_RESPAWN = 3600;

Object.assign(Z.ENEMY_TYPES, {
 triton: {
  name: 'El Tritón', boss: true, base: {health: 9000, strength: 32, speed: 82, endurance: 60}, growth: {health: 200, strength: 1.25, speed: .6, endurance: .6},
  pace: 1.3, xp: 4500, coins: [220, 300], color: '#3fb8c8', visionRange: 900, knockback: false, respawn: RESPAWN,
  description: 'Cuida la sala de las aguas. Cada 15 s cambia de modo: de lejos tira balas burbuja sin avisar; de cerca pega colazos que empujan y una estocada que desangra. Su oleada deja pirañas mordiéndote 5 s, se encierra 3 s en una burbuja que no recibe daño y, cuando inunda la sala, él va más rápido y vos más lento.'
 },
 medusa: {
  name: 'Medusa', boss: true, base: {health: 10200, strength: 32, speed: 62, endurance: 58}, growth: {health: 225, strength: 1.25, speed: .3, endurance: .6},
  pace: .95, xp: 4800, coins: [240, 320], color: '#8a4fc0', visionRange: 900, knockback: false, respawn: RESPAWN,
  description: 'Aparece cuando llegás al medio de la sala de las estatuas. Arañazos, un colazo que empuja y el abrazo: te aprieta hasta que te soltás atacando muchas veces seguidas. Cuando se aleja viene la mirada firme: salí del abanico o rodá, porque te petrifica 5 s.'
 },
 centaur: {
  name: 'El Centauro', boss: true, base: {health: 15000, strength: 36, speed: 64, endurance: 62}, growth: {health: 330, strength: 1.3, speed: .4, endurance: .6}, power: 1.12,
  pace: 1.1, xp: 6000, coins: [280, 380], color: '#4ad17c', visionRange: 900, knockback: false, respawn: RESPAWN,
  description: 'Custodia el altar circular. De lejos, flechas de jade que envenenan 2 s; de cerca, patadas seguidas que empujan. Carga una embestida que aturde. En frenesí pega un 25% más, recibe un 35% menos de daño y hace todo mucho más rápido.'
 }
});
if (Z.BESTIARY) {
 Object.assign(Z.BESTIARY, {
  triton: {like: 'al tritón', story: 'Los libros de la dimensión de Zak lo nombran una sola vez: «el que cuida el agua de la puerta». Nadie sabe quién lo puso ahí ni cuánto hace. Lo único que cuida más que el templo es su tridente de oro, y hasta que llegaste vos nunca había tenido que soltarlo.'},
  medusa: {like: 'a Medusa', story: 'Las estatuas de su sala fueron gente: aventureros, curiosos y algún ladrón que buscaba lo mismo que vos. Ella dice que no odia a nadie, que solo los mira. Le cortaron la cabeza más de una vez, y siempre le vuelve a crecer.'},
  centaur: {like: 'al centauro', story: 'Fue el primero en llegar al templo y el único que decidió quedarse. Custodia el altar circular y no habla más de lo necesario: a todos les dice la misma palabra. Sus flechas son de jade, y el veneno lo prepara él.'}
 });
 for (const id of ['triton', 'medusa', 'centaur']) if (!Z.BESTIARY_ORDER.includes(id)) Z.BESTIARY_ORDER.push(id);
}

// Medidas y tiempos: los usan los golpes y los avisos que se dibujan en el piso.
const B = Z.TEMPLE_BOSSES = {
 triton: {
  swap: 15, bubble: {every: 1.05, damage: .75, speed: 205, range: 420}, wave: {wind: .8, cd: 10, damage: .9, half: 48, speed: 190, range: 380},
  tail: {wind: .42, end: .8, cd: 1.7, range: 76, cos: .15, damage: .95, push: 46}, thrust: {wind: 1, end: 1.4, cd: 5.5, range: 128, width: 30, damage: 1.65},
  shield: {time: 3, cd: 24, first: 12}, flood: {wind: .9, time: 8, cd: 28, first: 18, speed: 1.45, slow: .55}, piranhas: {time: 5, share: .2, min: 4}
 },
 medusa: {
  appear: 132, emerge: .9, scratch: {wind: .42, gap: .26, end: 1.05, cd: 1.35, range: 58, cos: .3, damage: .8},
  tail: {wind: .58, end: .95, cd: 4.5, range: 92, cos: .1, damage: 1.2, push: 56},
  hug: {wind: .75, dash: .32, speed: 300, catch: 28, cd: 15, first: 6, tick: .5, damage: .32, presses: 12, max: 7},
  gaze: {back: 1, wind: 1, fire: .5, cd: 21, first: 10, range: 250, half: .92, time: 5, after: 9}
 },
 centaur: {
  swap: 14, arrow: {wind: .3, end: .5, cd: 1.15, damage: .8, range: 460, poison: 2, share: .16, min: 4},
  charge: {wind: 1, dash: .85, cd: 5.5, speed: 430, hit: 30, damage: 1.45, stun: 1.6},
  kick: {wind: .3, end: .5, cd: .95, range: 60, cos: .15, damage: .75, push: 44}, frenzy: {wind: .8, time: 9, cd: 30, first: 16, damage: 1.25, taken: .65, tempo: 1.4, speed: 1.4}
 }
};
const OPENING = {
 triton: {wave: 5, shield: B.triton.shield.first, flood: B.triton.flood.first, thrust: 2, tail: 0, bubble: .8},
 medusa: {scratch: .4, tail: 2, hug: B.medusa.hug.first, gaze: B.medusa.gaze.first},
 centaur: {arrow: .6, charge: 3.5, kick: 0, frenzy: B.centaur.frenzy.first}
};
Z.isTempleBoss = e => !!(e && Object.hasOwn(B, e.type));

// En frenesí el Centauro recibe menos daño de todo: golpes, flechas, mascotas, veneno y encantamientos.
const baseTaken = P.damageTaken;
P.damageTaken = function (e) { return baseTaken.call(this, e) * (e.type === 'centaur' && e.frenzy > 0 ? B.centaur.frenzy.taken : 1); };
const baseBig = P.updateBigBoss, baseShield = P.bossShield, baseInterrupt = P.interruptEnemy;
P.updateBigBoss = function (e, dt, sameZone) {
 if (!Z.isTempleBoss(e)) return baseBig.apply(this, arguments);
 return this.updateTempleBoss(e, dt / Z.BOSS_TEMPO, sameZone);
};
P.bossShield = function (e, source) {
 if (e.type === 'triton' && e.shield > 0) return '¡Burbuja!';
 if (e.type === 'medusa' && e.lurking) return 'Inmune';
 return baseShield.call(this, e, source);
};
P.interruptEnemy = function (e) {
 if (e.act && e.act.id === 'squeeze') this.player.grabbed = 0;
 return baseInterrupt.apply(this, arguments);
};

Object.assign(P, {
 updateTempleBoss(e, dt, sameZone) {
  const p = this.player, type = e.type;
  if (!e.cd.ready) { e.cd = {...OPENING[type], ready: 1}; e.mode = 'far'; e.modeTime = B[type].swap || 0; e.side = 1; e.sideTime = 2; e.frenzy = 0; }
  for (const k of Object.keys(e.cd)) if (k !== 'ready') e.cd[k] = Math.max(0, e.cd[k] - dt);
  e.shield = Math.max(0, (e.shield || 0) - dt); e.frenzy = Math.max(0, (e.frenzy || 0) - dt); e.castAnim = Math.max(0, (e.castAnim || 0) - dt);
  if (!sameZone) { this.restTempleBoss(e, dt); return; }
  if (!this.templeBossReady(e, dt)) return;
  const wasAlert = e.alert; e.alert = true;
  if (!wasAlert && type !== 'triton') { this.sound.play('telegraph'); this.emit('boss', {name: Z.ENEMY_TYPES[type].name}); }
  if (e.frenzy > 0) dt *= B.centaur.frenzy.tempo;
  const len = distance(e, p); if (Math.abs(p.x - e.x) > 5 && !(e.act && e.act.locked)) e.faceLeft = p.x < e.x;
  this[type + 'AI'](e, dt, len);
 },
 // Nadie en la sala: vuelve a su lugar y se queda esperando. Medusa se esconde de nuevo.
 restTempleBoss(e, dt) {
  e.alert = false; e.act = null; e.frenzy = 0;
  if (e.type === 'medusa') { e.lurking = true; e.latched = 1; e.emerge = 0; e.x = e.homeX; e.y = e.homeY; e.moving = false; return; }
  if (Math.hypot(e.homeX - e.x, e.homeY - e.y) > 4) this.steer(e, e.homeX, e.homeY, e.stats.moveSpeed * .5, dt, 99); else { e.moving = false; e.dir = 'down'; }
 },
 // ¿Ya puede pelear? La primera vez hay una charla antes; Medusa, además, aparece recién cuando llegás al medio.
 templeBossReady(e, dt) {
  const p = this.player;
  if (e.type === 'triton') { if (!this.tritonFight) { e.alert = false; e.moving = false; return false; } return true; }
  if (e.type === 'centaur') {
   if (this.questFlags[F.centaur]) { if (e.awake || distance(e, p) < 250 || e.provoked) { e.awake = true; return true; } e.alert = false; e.moving = false; return false; }
   if (distance(e, p) < 190 || e.provoked) { this.questFlags[F.centaur] = true; e.awake = true; this.startCutscene('centaurIntro'); }
   e.alert = false; return false;
  }
  if (e.lurking === undefined) e.lurking = true;
  if (!e.lurking) { if (e.emerge < 1) { e.emerge = Math.min(1, e.emerge + dt / B.medusa.emerge); e.moving = false; return e.emerge >= 1; } return true; }
  e.latched = 1; e.alert = false; e.x = e.homeX; e.y = e.homeY; e.moving = false; e.emerge = 0;
  if (distance(e, p) > B.medusa.appear) return false;
  e.lurking = false; e.latched = 0; this.sound.play('telegraph'); this.sound.play('crumble'); this.shake(4, .6); this.effect(e.x, e.y, 'wave', .7, {radius: 90});
  // Si estabas justo encima, te corre un poco.
  if (distance(e, p) < 34) this.shovePlayer(e, 40);
  if (!this.questFlags[F.medusa]) { this.questFlags[F.medusa] = true; this.startCutscene('medusaIntro'); }
  return false;
 },
 // Un tiro desde la altura del pecho hacia el jugador, a `start` px. El choque se mide en el piso (shotBlocked, game.js).
 templeShot(e, height, start, shot) {
  const p = this.player, dx = p.x - e.x, dy = p.y - 8 - (e.y - height), l = Math.hypot(dx, dy) || 1;
  this.projectiles.push({x: e.x + dx / l * start, y: e.y - height + dy / l * start, dx: dx / l, dy: dy / l, hostile: true, source: e.type, traveled: 0, lift: {from: height, to: 8, start, length: Math.max(l, start), clear: 44}, ...shot});
 },
 templeHit(e, mult, opts = {}) { return this.hurtPlayer(e.stats.strength * mult * (e.frenzy > 0 ? B.centaur.frenzy.damage : 1), e.type, false, opts); },
 // Un empujón corto: se frena contra las paredes.
 shovePlayer(from, px) {
  const p = this.player; if (this.state !== 'playing') return; let dx = p.x - from.x, dy = p.y - from.y;
  if (Math.hypot(dx, dy) < 1) { dx = from.aimX || 0; dy = from.aimY || 1; }
  const l = Math.hypot(dx, dy) || 1; p.shove = {x: dx / l * px / .18, y: dy / l * px / .18, time: .18};
 },
 strafe(e, dt, len, near, far, speed) {
  const p = this.player, ux = (e.x - p.x) / (len || 1), uy = (e.y - p.y) / (len || 1), before = {x: e.x, y: e.y};
  e.sideTime -= dt; if (e.sideTime <= 0) { e.side *= -1; e.sideTime = 1.6 + Math.random() * 1.8; }
  const out = len < near ? 1 : len > far ? -1 : 0, tx = e.x + ux * out * 60 - uy * e.side * (out ? 34 : 60), ty = e.y + uy * out * 60 + ux * e.side * (out ? 34 : 60);
  this.steer(e, tx, ty, speed * (out ? 1 : .75), dt, 99);
  if (distance(before, e) < speed * dt * .25) { e.side *= -1; e.sideTime = 1.2; }
 },

 /* ---------- El Tritón ---------- */
 tritonAI(e, dt, len) {
  const p = this.player, a = e.act, C = B.triton, fast = this.flood > 0 ? C.flood.speed : 1, speed = e.stats.moveSpeed * fast;
  e.modeTime -= dt; if (e.modeTime <= 0) { e.modeTime += C.swap; e.mode = e.mode === 'far' ? 'near' : 'far'; this.effect(e.x, e.y - 74, 'miss', 1.1, {text: e.mode === 'far' ? '¡Toma distancia!' : '¡Se acerca!'}); this.sound.play('alert'); }
  if (a) {
   a.t += dt;
   if (a.id === 'wave') {
    if (a.t < C.wave.wind * .7) this.aimAt(e); else a.locked = true;
    if (a.t >= C.wave.wind) {
     this.templeWaves.push({kind: 'line', x: e.x + e.aimX * 20, y: e.y + e.aimY * 20, dx: e.aimX, dy: e.aimY, t: 0, traveled: 0, zone: e.biome, half: C.wave.half, speed: C.wave.speed, range: C.wave.range, damage: e.stats.strength * C.wave.damage, dot: Math.max(C.piranhas.min, e.stats.strength * C.piranhas.share), hit: false});
     this.sound.play('wave'); this.sound.play('splash'); e.castAnim = .3; e.act = null;
    }
    return;
   }
   if (a.id === 'tail') { this.templeSwing(e, a, C.tail); return; }
   if (a.id === 'thrust') {
    if (a.t < C.thrust.wind * .72) this.aimAt(e); else a.locked = true;
    if (!a.done && a.t >= C.thrust.wind) {
     a.done = true; this.sound.play('crit'); this.shake(3, .2); const dx = p.x - e.x, dy = p.y - e.y, along = dx * e.aimX + dy * e.aimY;
     if (along > -8 && along < C.thrust.range + 6 && Math.abs(dx * e.aimY - dy * e.aimX) < C.thrust.width / 2 + 6 && this.templeHit(e, C.thrust.damage) && this.state === 'playing') {
      p.bleed = {time: 5, tick: 1, damage: 5, source: 'triton'}; this.emit('toast', {message: 'El tridente te abrió una herida: 5 de vida por segundo durante 5 s.', error: true});
     }
     if (this.state !== 'playing') return;
    }
    if (a.t >= C.thrust.end) e.act = null; return;
   }
   if (a.id === 'flood') { if (a.t >= C.flood.wind) { this.flood = C.flood.time; this.sound.play('wave'); this.shake(5, .8); this.emit('toast', {message: '¡Inundación! El agua te frena y a él lo hace más rápido.', error: true}); e.act = null; } return; }
  }
  if (e.cd.shield <= 0 && e.hp < e.maxHp * .9) { e.shield = C.shield.time; e.cd.shield = C.shield.cd; this.sound.play('splash'); this.sound.play('block'); this.effect(e.x, e.y - 74, 'miss', 1.2, {text: '¡Escudo de agua!'}); }
  if (e.cd.flood <= 0 && !(this.flood > 0)) { e.act = {id: 'flood', t: 0}; e.cd.flood = C.flood.cd; this.sound.play('telegraph'); return; }
  if (e.cd.wave <= 0 && len > 60 && len < 330) { this.aimAt(e); e.act = {id: 'wave', t: 0}; e.cd.wave = C.wave.cd; this.sound.play('telegraph'); return; }
  if (e.mode === 'far') {
   this.strafe(e, dt, len, 150, 250, speed);
   if (e.cd.bubble <= 0 && len > 30) {
    this.aimAt(e); e.cd.bubble = C.bubble.every; e.castAnim = .25;
    this.templeShot(e, 24, 16, {type: 'tbubble', speed: C.bubble.speed, damage: e.stats.strength * C.bubble.damage, range: C.bubble.range}); this.sound.play('spit');
   }
   // Si lo arrinconás, también pega de cerca.
   if (len < 44 && e.cd.tail <= 0) { this.aimAt(e); e.act = {id: 'tail', t: 0}; e.cd.tail = C.tail.cd * 1.5; this.sound.play('telegraph'); }
   return;
  }
  // Cuerpo a cuerpo: ronda a media distancia y entra a pegar.
  if (len < C.thrust.range - 8 && len > 34 && e.cd.thrust <= 0) { this.aimAt(e); e.act = {id: 'thrust', t: 0}; e.cd.thrust = C.thrust.cd; this.sound.play('telegraph'); return; }
  if (len < C.tail.range - 10 && e.cd.tail <= 0) { this.aimAt(e); e.act = {id: 'tail', t: 0}; e.cd.tail = C.tail.cd; this.sound.play('telegraph'); return; }
  if (e.cd.tail <= .35 && len > 52) this.steer(e, p.x, p.y, speed, dt, len); else this.strafe(e, dt, len, 58, 88, speed * .9);
 },
 // Colazos y patadas: un abanico avisado que empuja.
 templeSwing(e, a, c) {
  if (a.t < c.wind * .7) this.aimAt(e); else a.locked = true;
  if (!a.done && a.t >= c.wind) {
   a.done = true; this.sound.play(a.id === 'kick' ? 'slam' : 'swing');
   if (this.inFront(e, c.range, c.cos) && this.templeHit(e, c.damage)) { this.shovePlayer(e, c.push); this.shake(3, .2); }
  }
  if (a.t >= c.end) e.act = null;
 },

 /* ---------- Medusa ---------- */
 medusaAI(e, dt, len) {
  const p = this.player, a = e.act, C = B.medusa, speed = e.stats.moveSpeed;
  if (a) {
   a.t += dt;
   if (a.id === 'scratch') {
    if (a.t < C.scratch.wind) { if (a.t < C.scratch.wind * .7) this.aimAt(e); return; }
    if (a.hits < 2 && a.t >= C.scratch.wind + a.hits * C.scratch.gap) { a.hits++; this.sound.play('swing'); if (this.inFront(e, C.scratch.range, C.scratch.cos)) this.templeHit(e, C.scratch.damage); if (this.state !== 'playing') return; }
    if (a.t >= C.scratch.end) e.act = null; return;
   }
   if (a.id === 'tail') { this.templeSwing(e, a, C.tail); return; }
   if (a.id === 'hug') {
    if (a.t < C.hug.wind) { if (a.t < C.hug.wind * .8) this.aimAt(e); return; }
    if (a.t < C.hug.wind + C.hug.dash) {
     a.locked = true; this.move(e, e.aimX * C.hug.speed * dt, e.aimY * C.hug.speed * dt, 9, e.biome); e.moving = true;
     if (distance(e, p) < C.hug.catch && !(p.roll > 0) && !(p.petrified > 0) && !(p.invuln > 0)) {
      e.act = {id: 'squeeze', t: 0, ticks: 0, presses: 0}; p.grabbed = .2; p.gather = null; this.sound.play('drain'); this.shake(4, .3);
      this.emit('toast', {message: '¡Medusa te abraza! Apretá atacar muchas veces, rápido, para soltarte.', error: true});
     }
     return;
    }
    e.act = null; return;
   }
   if (a.id === 'squeeze') {
    a.locked = true; p.grabbed = Math.max(p.grabbed, .12); e.moving = false;
    this.move(e, (p.x - e.x) * .25, (p.y + 1 - e.y) * .25, 8, e.biome);
    if (a.t >= (a.ticks + 1) * C.hug.tick) { a.ticks++; this.sound.play('drain'); this.templeHit(e, C.hug.damage, {unavoidable: true}); if (this.state !== 'playing') return; }
    if (a.presses >= C.hug.presses || a.t >= C.hug.max) { e.act = null; p.grabbed = 0; e.cd.hug = C.hug.cd; e.cd.scratch = Math.max(e.cd.scratch, 1.2); this.effect(p.x, p.y - 40, 'miss', 1, {text: '¡Te soltaste!'}); this.sound.play('dodge'); this.shovePlayer(e, 44); }
    return;
   }
   if (a.id === 'backoff') {
    const ux = (e.x - p.x) / (len || 1), uy = (e.y - p.y) / (len || 1); this.steer(e, e.x + ux * 60, e.y + uy * 60, speed * 1.5, dt, 99);
    if (a.t >= C.gaze.back) { this.aimAt(e); e.act = {id: 'gaze', t: 0}; this.sound.play('telegraph'); } return;
   }
   if (a.id === 'gaze') {
    if (a.t < C.gaze.wind * .6) this.aimAt(e); else a.locked = true;
    if (a.t >= C.gaze.wind) {
     if (!a.done) { a.done = true; this.sound.play('laser'); this.sound.play('thunder'); this.shake(4, .4); }
     if (!a.caught && !(p.roll > 0) && !(p.invuln > 0) && this.inFront(e, C.gaze.range, Math.cos(C.gaze.half))) {
      a.caught = true; p.petrified = C.gaze.time; p.stunned = Math.max(p.stunned || 0, C.gaze.time); p.gather = null; p.fishing = null; e.cd.hug = Math.max(e.cd.hug, C.gaze.time + C.gaze.after);
      this.sound.play('crumble'); this.emit('toast', {message: '¡Medusa te miró a los ojos! Quedaste petrificado 5 segundos.', error: true});
     }
    }
    if (a.t >= C.gaze.wind + C.gaze.fire) e.act = null; return;
   }
  }
  if (e.cd.gaze <= 0 && !(p.petrified > 0)) { e.act = {id: 'backoff', t: 0}; e.cd.gaze = C.gaze.cd; this.sound.play('alert'); return; }
  if (e.cd.hug <= 0 && len < 110 && !(p.petrified > 0)) { this.aimAt(e); e.act = {id: 'hug', t: 0}; e.cd.hug = C.hug.cd; this.sound.play('telegraph'); return; }
  if (len < C.tail.range - 16 && e.cd.tail <= 0) { this.aimAt(e); e.act = {id: 'tail', t: 0}; e.cd.tail = C.tail.cd; this.sound.play('telegraph'); return; }
  if (len < C.scratch.range - 10 && e.cd.scratch <= 0) { this.aimAt(e); e.act = {id: 'scratch', t: 0, hits: 0}; e.cd.scratch = C.scratch.cd; return; }
  if (len > 34) this.steer(e, p.x, p.y, speed, dt, len); else e.moving = false;
 },
 // Cada vez que apretás atacar mientras te abraza, te soltás un poco.
 struggle() {
  if (this.state !== 'playing' || this.cutscene) return false; const e = this.templeBoss('medusa'), a = e && e.act;
  if (!a || a.id !== 'squeeze' || e.dead) return false; a.presses++; a.kick = this.time; this.shake(1.5, .1); this.sound.play('swing'); return true;
 },

 /* ---------- El Centauro ---------- */
 centaurAI(e, dt, len) {
  const p = this.player, a = e.act, C = B.centaur, speed = e.stats.moveSpeed * (e.frenzy > 0 ? C.frenzy.speed / C.frenzy.tempo : 1);
  e.modeTime -= dt; if (e.modeTime <= 0) { e.modeTime += C.swap; e.mode = e.mode === 'far' ? 'near' : 'far'; }
  if (a) {
   a.t += dt;
   if (a.id === 'shot') {
    if (a.t < C.arrow.wind) { this.aimAt(e); return; }
    if (!a.done) {
     a.done = true;
     this.templeShot(e, 34, 18, {type: 'jade', speed: 340, damage: e.stats.strength * C.arrow.damage * (e.frenzy > 0 ? C.frenzy.damage : 1), jade: Math.max(C.arrow.min, e.stats.strength * C.arrow.share), range: C.arrow.range}); this.sound.play('bow');
    }
    if (a.t >= C.arrow.end) e.act = null; return;
   }
   if (a.id === 'kick') { this.templeSwing(e, a, C.kick); return; }
   if (a.id === 'charge') {
    if (a.t < C.charge.wind) { if (a.t < C.charge.wind * .78) this.aimAt(e); else a.locked = true; if (this.time % .16 < dt) this.effect(e.x - e.aimX * 22, e.y, 'dust', .45); return; }
    if (a.t < C.charge.wind + C.charge.dash) {
     a.locked = true; const before = {x: e.x, y: e.y}; this.move(e, e.aimX * C.charge.speed * dt, e.aimY * C.charge.speed * dt, 10, e.biome); e.moving = true; e.walk += dt * 18; if (this.time % .05 < dt) this.effect(e.x, e.y, 'dust', .4);
     if (!a.hit && distance(p, e) < C.charge.hit) {
      const hit = this.templeHit(e, C.charge.damage); if (this.state !== 'playing') return;
      // Si lo esquivás rodando, sigue de largo y puede volver a tocarte solo si seguís en el camino.
      if (hit) { a.hit = true; p.stunned = Math.max(p.stunned || 0, C.charge.stun); p.gather = null; this.shake(6, .35); this.effect(e.x + e.aimX * 20, e.y - 16, 'jadeburst', .5); this.emit('toast', {message: '¡Te llevó puesto! Quedaste aturdido.', error: true}); e.act = {id: 'recover', t: 0}; return; }
     }
     if (distance(before, e) < 1) e.act = {id: 'recover', t: 0}; return;
    }
    e.act = {id: 'recover', t: 0}; return;
   }
   if (a.id === 'recover') { if (a.t >= .55) e.act = null; return; }
   if (a.id === 'frenzy') { if (a.t >= C.frenzy.wind) { e.frenzy = C.frenzy.time; this.shake(6, .6); this.sound.play('roar'); this.effect(e.x, e.y, 'wave', .7, {radius: 110}); e.act = null; } return; }
  }
  if (e.cd.frenzy <= 0) { e.act = {id: 'frenzy', t: 0}; e.cd.frenzy = C.frenzy.cd; this.sound.play('telegraph'); this.emit('toast', {message: '¡Frenesí! El Centauro pega un 25% más, recibe un 35% menos y hace todo más rápido.', error: true}); return; }
  if (e.cd.charge <= 0 && len > 70 && len < 340) { this.aimAt(e); e.act = {id: 'charge', t: 0}; e.cd.charge = C.charge.cd; this.sound.play('telegraph'); return; }
  if (len < C.kick.range - 12 && e.cd.kick <= 0) { this.aimAt(e); e.act = {id: 'kick', t: 0}; e.cd.kick = C.kick.cd; return; }
  if (e.mode === 'far') {
   this.strafe(e, dt, len, 140, 260, speed);
   if (e.cd.arrow <= 0 && len > 50) { this.aimAt(e); e.act = {id: 'shot', t: 0}; e.cd.arrow = C.arrow.cd; }
   return;
  }
  if (len > 30) this.steer(e, p.x, p.y, speed, dt, len); else e.moving = false;
 },

 /* ---------- Lo que le queda al jugador ---------- */
 bitePlayer(damage) { const p = this.player; p.piranhas = {time: B.triton.piranhas.time, tick: 1, damage}; this.emit('toast', {message: '¡Pirañas! Te muerden durante 5 segundos.', error: true}); },
 // El veneno de jade dura 2 s. Otra flecha lo vuelve a empezar: no se acumula.
 jadePoison(damage) {
  const p = this.player;
  if (Z.hasAmulet(p, 'fang')) { this.poisonPlayer(damage); return; }
  if (!p.poison) this.emit('toast', {message: 'Flecha de jade: quedaste envenenado.', error: true});
  p.poison = {time: B.centaur.arrow.poison, tick: p.poison ? Math.min(1, p.poison.tick) : 1, damage, source: 'centaur'};
 },
 updateTempleFight(dt) {
  const p = this.player;
  p.petrified = Math.max(0, (p.petrified || 0) - dt); if (p.petrified > 0) p.stunned = Math.max(p.stunned || 0, Math.min(.1, p.petrified));
  this.flood = Math.max(0, (this.flood || 0) - dt); p.flooded = this.flood > 0 && this.biome === 'templemid' ? this.flood : 0;
  if (p.shove) { p.shove.time -= dt; this.move(p, p.shove.x * dt, p.shove.y * dt, 8); if (p.shove.time <= 0) p.shove = null; }
  if (p.piranhas) {
   const q = p.piranhas;
   if (Z.isSafe(this.biome)) p.piranhas = null;
   else { q.time -= dt; q.tick -= dt; if (q.tick <= 1e-8) { q.tick += 1; this.hurtPlayer(q.damage, 'triton', true); } if (this.state !== 'playing') return; if (q.time <= 1e-6) p.piranhas = null; }
  }
  this.templeWaves = (this.templeWaves || []).filter(w => this.state === 'playing' && this.updateTempleWave(w, dt)); if (this.state !== 'playing') return;
  if (this.pendingDecap) { const e = this.pendingDecap; this.pendingDecap = null; this.beginDecap(e); }
 },
 // Olas: la del Tritón avanza derecho; la del tridente (temple-weapons.js) se abre en abanico.
 updateTempleWave(w, dt) {
  if (w.kind === 'fan') return this.updateFanWave(w, dt);
  const p = this.player, step = w.speed * dt; w.t += dt; w.x += w.dx * step; w.y += w.dy * step; w.traveled += step;
  if (w.traveled > w.range || this.biome !== w.zone || Z.biomeAt(w.x, w.y) !== w.zone) { this.effect(w.x, w.y, 'tsplash', .6, {radius: w.half}); return false; }
  const rx = p.x - w.x, ry = p.y - w.y;
  if (!w.hit && Math.abs(rx * w.dx + ry * w.dy) < 16 && Math.abs(rx * w.dy - ry * w.dx) < w.half) {
   if (this.hurtPlayer(w.damage, 'triton')) { w.hit = true; if (this.state === 'playing') this.bitePlayer(w.dot); }
   if (this.state !== 'playing') return false;
  }
  return true;
 }
});
Z.UPDATERS.push(function (dt) { this.updateTempleFight(dt); });

// El agua de la inundación frena, y petrificado la piedra aguanta: recibís la mitad.
const baseStats = Z.getStats;
Z.getStats = function (player) { const s = baseStats.apply(this, arguments); if (player && player.flooded > 0) s.moveSpeed *= B.triton.flood.slow; return s; };
const baseHurt = P.hurtPlayer;
P.hurtPlayer = function (raw, source, poison = false, opts = {}) { return baseHurt.call(this, this.player.petrified > 0 && !poison ? raw * .5 : raw, source, poison, opts); };

// Para soltarse del abrazo: cuenta cada vez que se aprieta atacar (Espacio, clic o el botón táctil).
const baseInput = P.input;
P.input = function () {
 baseInput.apply(this, arguments);
 window.addEventListener('keydown', event => { if (event.key === ' ' && !event.repeat && !(event.target.matches && event.target.matches('input,textarea,select'))) this.struggle(); });
 document.addEventListener('pointerdown', event => { const t = event.target; if (t === this.canvas ? event.button === 0 : !!(t && t.closest && t.closest('#touch-attack'))) this.struggle(); }, true);
};

/* ---------- Lo que dejan al caer ---------- */
const baseKill = P.onKill;
P.onKill = function (e) {
 const r = baseKill.apply(this, arguments);
 if (!Z.isTempleBoss(e) || e.summoned) return r;
 e.lurking = undefined; e.awake = false;
 if (e.type === 'triton') { this.endTritonFight(false); this.projectiles = this.projectiles.filter(s => s.source !== 'triton'); this.templeWaves = []; this.templeLoot(e, 'trident', 'scale'); }
 if (e.type === 'centaur') this.templeLoot(e, 'centaurbow', 'hoof');
 if (e.type === 'medusa') { this.player.grabbed = 0; this.effects = this.effects.filter(f => !(f.type === 'corpse' && f.enemy && f.enemy.id === e.id)); this.pendingDecap = {x: e.x, y: e.y, faceLeft: !!e.faceLeft}; }
 return r;
};
Object.assign(P, {
 // El arma y la reliquia, solo la primera vez.
 templeLoot(at, weapon, relic) {
  const p = this.player, got = [], item = Z.TEMPLE_ITEMS.find(i => i.flag === F[relic]);
  const icons = [];
  if (!p.weapons.includes(weapon)) { p.weapons.push(weapon); got.push(Z.WEAPON_TYPES[weapon]); icons.push(weapon); }
  if (!this.questFlags[F[relic]]) { this.questFlags[F[relic]] = true; got.push(item); icons.push(relic); }
  if (!got.length) return false;
  this.sound.play('legend'); this.effect(at.x, at.y, 'templeloot', 2.2, {icons}); this.emit('progress');
  got.forEach(g => this.emit('toast', {message: g === item ? g.icon + ' ¡Conseguiste ' + g.name + '! ' + g.detail : g.icon + ' ¡Conseguiste ' + g.name + '! Tecla ' + Z.weaponKey(weapon) + '. ' + g.description}));
  return true;
 },
 // Siempre que cae Medusa, el personaje le corta la cabeza.
 beginDecap(e) {
  const p = this.player, side = p.x < e.x ? -1 : 1, spot = this.freeSpot(e.x + side * 24, e.y + 2, 'templeright');
  this.startCutscene('medusaEnd', {focus: {x: e.x, y: e.y - 16}, body: e, side, from: {x: p.x, y: p.y}, to: spot});
 }
});
const CUT = Z.TEMPLE_CUT_SCENE = {dash: .7, raise: 1.2, cut: 1.75, fall: 2.5, end: 4};
Z.SCENES.medusaEnd = {steps: [
 {at: 0, run() { this.sound.play('telegraph'); }},
 {at: CUT.raise, run() { this.sound.play('alert'); }},
 {at: CUT.cut, skip: true, run(s) { this.sound.play('crit'); this.sound.play('slam'); this.shake(8, .5); s.flashAt = s.t; s.flashColor = '255,246,255'; }},
 {at: CUT.fall, run(s) { this.sound.play('crumble'); this.effect(s.body.x, s.body.y, 'dust', .7); }},
 {at: CUT.end, skip: true, run(s) { const p = this.player; p.x = s.to.x; p.y = s.to.y; p.attackAnim = 0; this.endCutscene(); this.effect(s.body.x, s.body.y - 8, 'poof', .8, {seed: 4}); this.templeLoot(s.body, 'medusahead', 'rattle'); this.checkQuests(); }}
], tick(s, dt) {
 const p = this.player, k = clamp(s.t / CUT.dash, 0, 1), ease = k * k * (3 - 2 * k); p.x = s.from.x + (s.to.x - s.from.x) * ease; p.y = s.from.y + (s.to.y - s.from.y) * ease;
 p.moving = k < 1; if (k < 1) p.walk += dt * 14; p.dir = p.x < s.body.x ? 'right' : 'left';
 p.attackAnim = s.t >= CUT.cut && s.t < CUT.cut + .24 ? .24 - (s.t - CUT.cut) : 0; p.attackX = p.x < s.body.x ? 1 : -1; p.attackY = -.35;
}};

// Frases al quedar noqueado.
const QUOTES = {triton: 'Me pasó por arriba una ola. Con pirañas.', medusa: 'Le vi los ojos. Error de principiante.', centaur: 'Me sacó a patadas. Literal.'};
const baseEmit = P.emit;
P.emit = function (type, detail = {}) { if (type === 'knockout' && QUOTES[detail.source]) detail.quote = QUOTES[detail.source]; return baseEmit.call(this, type, detail); };

// Lo que dice la barra del jefe mientras prepara cada ataque.
Z.templeWarning = boss => {
 if (!Z.isTempleBoss(boss)) return null;
 const a = boss.act, id = a && a.id;
 if (boss.type === 'triton') {
  if (boss.shield > 0) return 'ESCUDO DE AGUA: NO RECIBE DAÑO · ' + Math.ceil(boss.shield) + ' s';
  if (id) return {wave: '¡OLEADA CON PIRAÑAS! SALÍ DEL CAMINO', tail: '¡COLAZO! ALEJATE O RODÁ (CTRL)', thrust: '¡ESTOCADA! CORRETE AL COSTADO', flood: '¡SUBE EL AGUA!'}[id] || '';
  return (boss.mode === 'near' ? 'CUERPO A CUERPO' : 'A DISTANCIA') + ' · CAMBIA EN ' + Math.max(1, Math.ceil(boss.modeTime || 0)) + ' s';
 }
 if (boss.type === 'medusa') return id ? {scratch: '¡ARAÑAZOS! ALEJATE', tail: '¡COLAZO! ALEJATE O RODÁ (CTRL)', hug: '¡TE QUIERE ABRAZAR! RODÁ (CTRL)', squeeze: '¡APRETÁ ATACAR RÁPIDO PARA SOLTARTE!', backoff: 'SE ALEJA: VIENE LA MIRADA FIRME', gaze: '¡NO LA MIRES! SALÍ DEL ABANICO'}[id] || '' : '';
 if (id) return {shot: '¡FLECHA DE JADE! RODÁ (CTRL)', charge: '¡EMBESTIDA! CORRETE AL COSTADO', kick: '¡PATADA!', frenzy: '¡ENTRA EN FRENESÍ!', recover: 'QUEDÓ EXPUESTO: ¡PEGALE!'}[id] || '';
 return boss.frenzy > 0 ? 'FRENESÍ: RECIBE 35% MENOS DE DAÑO · ' + Math.ceil(boss.frenzy) + ' s' : '';
};
})();
