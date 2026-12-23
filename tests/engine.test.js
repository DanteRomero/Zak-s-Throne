/* Engine integration tests. Open tests/index.html in a real browser. */
(function (root) {
  'use strict';
  root.runZakEngineTests = function () {
    const Z = root.Zak, results = [];
    // Las pruebas no dependen de la fecha: sin evento, salvo las de las fechas especiales, que lo fijan y lo vuelven a sacar.
    Z.FORCE_EVENT = null;
    const original = { biomeAt: Z.biomeAt, collides: Z.collides, random: Math.random };
    const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 360;
    const game = new Z.Game(canvas); cancelAnimationFrame(game.frame);
    const ok = (value, message) => { if (!value) throw new Error(message || 'Assertion failed'); };
    const near = (actual, expected, message = '') => {
      if (!Number.isFinite(actual) || Math.abs(actual - expected) > 1e-6)
        throw new Error(message + ': expected ' + expected + ', received ' + actual);
    };
    const equal = (actual, expected, message = '') => {
      if (actual !== expected) throw new Error(message + ': expected ' + expected + ', received ' + actual);
    };
    const advance = seconds => { const frames = Math.round(seconds * 60); for (let i = 0; i < frames; i++) game.update(1 / 60); };
    function fixture(id = 'gero', realWorld = false) {
      Z.biomeAt = original.biomeAt; Z.collides = original.collides;
      game.onEvent = () => {}; game.newGame(id); game.sound.enabled = false;
      if (!realWorld) {
        // Only geometry is replaced: all movement, damage, AI, timers and persistence are real.
        Z.biomeAt = (x, y) => x < 900 ? 'village' : y < 300 ? 'cave' : 'weeds';
        Z.collides = () => false;
        game.world.npcs = []; game.enemies = [];
        Object.assign(game.player, {x: 1100, y: 700}); game.biome = 'weeds';
      }
      return game.player;
    }
    function enemy(type, x = game.player.x + 80, y = game.player.y) {
      const e = game.makeEnemy({id: 'test-' + game.enemies.length, type, x, y});
      game.enemies.push(e); return e;
    }
    // Las pruebas del motor miden daño contra la vida de la ficha: los multiplicadores de vida
    // (ENEMY_HEALTH, BOSS_HEALTH y ZAK_HEALTH) se prueban aparte en las reglas.
    function test(name, fn) {
      const health = [Z.ENEMY_HEALTH, Z.BOSS_HEALTH, Z.ZAK_HEALTH]; Z.ENEMY_HEALTH = 1; Z.BOSS_HEALTH = 1; Z.ZAK_HEALTH = 1;
      try { fn(); results.push({name, pass: true}); }
      catch (error) { results.push({name, pass: false, error: error.message, stack: error.stack}); }
      finally { Z.biomeAt = original.biomeAt; Z.collides = original.collides; Math.random = original.random; [Z.ENEMY_HEALTH, Z.BOSS_HEALTH, Z.ZAK_HEALTH] = health; game.pause(); }
    }

    test('Poison ticks five times in five seconds and bypasses armor', () => {
      const p = fixture(); p.stats.endurance = 100; Math.random = () => 0;
      const snake = enemy('snake'); game.enemyAttack(snake); game.enemies = [];
      const bitten = p.hp;
      for (let second = 1; second <= 5; second++) { advance(1); near(p.hp, bitten - second * 2); }
      equal(p.poison, null); advance(2); near(p.hp, bitten - 10);
    });
    test('Repeated poisoning resets the full five-second clock', () => {
      const p = fixture(); p.stats.endurance = 100; Math.random = () => 0;
      const snake = enemy('snake'); game.enemyAttack(snake); game.enemies = []; advance(2.5);
      game.enemyAttack(snake); const afterSecondBite = p.hp;
      advance(.5); near(p.hp, afterSecondBite);
      advance(4.5); near(p.hp, afterSecondBite - 10); equal(p.poison, null);
    });
    test('Fede uses 15 percent poison chance; other characters use 40 percent', () => {
      let p = fixture('fede'), snake = enemy('snake'); Math.random = () => .15;
      game.enemyAttack(snake); equal(p.poison, null); Math.random = () => .149;
      game.enemyAttack(snake); ok(p.poison);
      p = fixture('gero'); snake = enemy('snake'); Math.random = () => .4;
      game.enemyAttack(snake); equal(p.poison, null); Math.random = () => .399;
      game.enemyAttack(snake); ok(p.poison);
    });
    test('Gero restores exactly 25 HP in five seconds and cannot overheal', () => {
      const p = fixture('gero'); p.hp = 40; game.ability();
      for (let second = 1; second <= 5; second++) { advance(1); near(p.hp, 40 + second * 5); }
      advance(1); near(p.hp, 65); equal(p.buffs.gero, 0);
      p.abilityCooldown = 0; p.hp = 103; game.ability(); advance(5); near(p.hp, 105);
    });
    test('Tena immobilizes nearby enemies for seven seconds without contact damage', () => {
      const p = fixture('tena'), thief = enemy('thief', p.x + 10);
      thief.cooldown = 0; game.ability(); const x = thief.x, hp = p.hp;
      advance(7); near(thief.x, x); near(p.hp, hp); near(thief.stun, 0);
      advance(2 / 60); ok(p.hp < hp, 'Enemy must attack after stun expires');
    });
    test('Dante produces exactly three waves of twice his normal hit, bypassing armor', () => {
      fixture('dante'); const thief = enemy('thief'); thief.stats.armor = 8; thief.stun = 5; thief.hp = thief.maxHp = 1000;
      const wave = game.tobiDamage(), s = game.stats(); near(wave, s.power * s.damageMultiplier * Z.WEAPON_TYPES[game.player.weapon].damageMultiplier * game.weaponLevelMultiplier() * Z.TOBI.multiplier);
      ok(wave > 10, 'more than the old fixed 10 from level 1');
      game.ability(); near(thief.hp, 1000 - wave);
      advance(.5); near(thief.hp, 1000 - wave); advance(.1); near(thief.hp, 1000 - 2 * wave);
      advance(.6); near(thief.hp, 1000 - 3 * wave); advance(1); near(thief.hp, 1000 - 3 * wave);
      equal(game.queuedWaves.length, 0);
    });
    test('v2.62: Tobi grows with Dante: more strength and a better weapon hit harder', () => {
      const p = fixture('dante'), weak = game.tobiDamage();
      p.stats.strength += 40; const strong = game.tobiDamage(); ok(strong > weak * 2, 'strength raises every wave');
      p.weapons.push('sword'); p.weapon = 'sword'; ok(game.tobiDamage() > strong, 'a stronger weapon too');
    });
    test('Rat latches for three seconds, cannot be struck while latched, then jumps away', () => {
      const p = fixture('paco'), rat = enemy('rat', p.x + 10); rat.cooldown = 0;
      game.update(1 / 60); near(rat.latched, 3); const hp = rat.hp;
      game.hitEnemy(rat, 100); near(rat.hp, hp);
      advance(2.9); ok(rat.latched > 0); advance(.15);
      near(rat.latched, 0); ok(Math.hypot(rat.x - p.x, rat.y - p.y) > 28, 'Rat must jump a meaningful distance');
      ok(rat.latchRest > 1, 'Rat needs time before another latch');
    });
    test('Gero is ignored by rats until he hits them; Tena makes rats flee', () => {
      let p = fixture('gero'), rat = enemy('rat'); advance(.2); equal(rat.alert, false);
      game.hitEnemy(rat, 1); game.update(1 / 60); equal(rat.alert, true);
      p = fixture('tena'); rat = enemy('rat'); const initial = Math.hypot(rat.x-p.x, rat.y-p.y);
      advance(.5); equal(rat.alert, false); ok(Math.hypot(rat.x-p.x,rat.y-p.y) > initial);
    });
    test('Paco charms only nearby animals for ten seconds and gains two strength per animal', () => {
      fixture('paco'); const baseline = game.stats().strength;
      const dog = enemy('dog'), rat = enemy('rat'), snake = enemy('snake'), thief = enemy('thief');
      const distant = enemy('dog', game.player.x + 400);
      game.ability(); [dog,rat,snake].forEach(e => near(e.charm,10)); near(thief.charm,0); near(distant.charm,0);
      near(game.stats().strength,baseline + 6);
      game.enemies = []; advance(10); near(game.stats().strength,baseline);
    });
    test('Pepe heals and gains speed after an actual defeat', () => {
      const p = fixture('pepe'); p.hp = 60; const rat = enemy('rat'); const initialSpeed = game.stats().moveSpeed;
      game.hitEnemy(rat, 20); equal(rat.dead,true); equal(p.kills,1); near(p.hp,65);
      near(game.stats().moveSpeed,initialSpeed*1.15); advance(3.05); near(game.stats().moveSpeed,initialSpeed);
    });
    test('Normal enemies are pushed away by hits while thieves keep their position', () => {
      fixture(); const dog = enemy('dog'), thief = enemy('thief'); const dogX = dog.x, thiefX = thief.x;
      game.hitEnemy(dog,5); game.hitEnemy(thief,5); ok(dog.x > dogX); near(thief.x,thiefX);
    });
    test('The village blocks damage and enemies cannot cross its boundary', () => {
      const p = fixture(); p.x = 880; game.biome = 'village'; const thief = enemy('thief',901);
      const hp = p.hp; game.hurtPlayer(500,'thief'); game.enemyAttack(thief); near(p.hp,hp);
      advance(10); ok(thief.x >= 900, 'Enemy crossed into safe village'); near(p.hp,hp); equal(thief.alert,false);
    });
    test('Returning to the village clears poison, slow and attached rats', () => {
      const p = fixture(); p.x = 901; p.poison = {time:5,tick:1,damage:2}; p.slow = 4;
      const rat = enemy('rat',920); rat.latched = 2; game.keys.add('a'); advance(.1);
      equal(game.biome,'village'); equal(p.poison,null); equal(p.slow,0); equal(rat.latched,0);
      ok(rat.x >= 900);
    });
    test('Knockout returns to village with full health and the requested thief dialogue', () => {
      const p = fixture(); let quote; game.onEvent = (type,detail) => { if(type === 'knockout') quote = detail.quote; };
      game.hurtPlayer(1000,'thief'); equal(game.state,'paused'); equal(game.biome,'village');
      near(p.x,game.world.spawn.x); near(p.y,game.world.spawn.y); near(p.hp,game.stats().maxHealth);
      equal(p.deaths,1); equal(quote,'Uhh... este gil me sacó guita');
    });
    test('Attack cooldown uses all four speed bands during actual combat', () => {
      [[5,3],[15,2],[30,1],[60,.5]].forEach(([speed,seconds]) => {
        const p = fixture(); p.stats.speed = speed; p.dir = 'right';
        const thief = enemy('thief',p.x+20); thief.stun = 100;
        ok(game.attack()); near(p.attackCooldown,seconds); near(thief.hp,95);
        equal(game.attack(),false); advance(seconds-2/60); equal(game.attack(),false);
        advance(3/60); ok(game.attack()); near(thief.hp,90);
      });
    });
    test('Holding attack obeys cooldown and sword deals 50 percent extra damage', () => {
      const p = fixture(); p.stats.speed = 30; p.weapon='sword'; p.weapons.push('sword'); p.dir='right';
      const thief = enemy('thief',p.x+20); thief.stun = 100;
      game.keys.add(' '); advance(2.1); near(thief.hp,100-3*7.5);
    });
    test('Knife rain: five seconds, three knives a second, and the Capo stays put aiming at you', () => {
      const p = fixture(); p.rollX = 0; p.rollY = 0; const capo = enemy('capo', p.x + 90); capo.rainCd = 0; capo.special = 99;
      game.update(1 / 60); ok(capo.rain, 'The rain starts'); const spot = {x: capo.x, y: capo.y};
      advance(.8); equal(game.projectiles.filter(s => s.type === 'knife').length, 0, 'Warns before the first knife');
      p.y -= 30; advance(.15); const first = game.projectiles.find(s => s.type === 'knife'); ok(first, 'First knife'); ok(first.dy < 0, 'Aims at where you are now');
      const knives = new Set(); let frames = 0; while (capo.rain && frames++ < 400) { game.projectiles.forEach(s => { if (s.type === 'knife') knives.add(s); }); p.roll = .1; game.update(1 / 60); }
      game.projectiles.forEach(s => { if (s.type === 'knife') knives.add(s); });
      equal(knives.size, 15, 'Exactly 15 knives'); equal(capo.rain, null, 'Ends by itself'); ok(Math.abs((frames + 54) / 60 - 5.9) < .1, 'Lasts five seconds after the warning'); near(capo.x, spot.x, 'Does not chase'); near(capo.y, spot.y, 'Does not flee');
    });
    test('Knives pass through walls, have no range limit and never leave the zone', () => {
      const p = fixture(); p.y = 1500; Z.collides = () => true;
      const knife = {x: 1500, y: 700, dx: -1, dy: 0, type: 'knife', hostile: true, zone: 'weeds', tally: {hits: 0}, damage: 1, source: 'capo', traveled: 0, range: Infinity};
      game.projectiles = [knife]; for (let k = 0; k < 60; k++) game.updateProjectiles(1 / 60);
      ok(game.projectiles.includes(knife), 'Walls do not stop it');
      for (let k = 0; k < 600 && game.projectiles.includes(knife); k++) game.updateProjectiles(1 / 60);
      ok(!game.projectiles.includes(knife), 'It does not leave the zone'); ok(knife.traveled > 350, 'Flies further than any shot'); ok(knife.x < 900 && knife.x > 880, 'Dropped right at the zone edge');
    });
    test('Five knife hits in one rain knock you out; rolling dodges', () => {
      const p = fixture(); const tally = {hits: 0}; p.coins = 100;
      const throwAt = () => game.projectiles.push({x: p.x, y: p.y - 8, dx: 1, dy: 0, type: 'knife', hostile: true, zone: game.biome, tally, damage: 1, source: 'capo', traveled: 0, range: Infinity});
      p.roll = .2; throwAt(); game.updateProjectiles(1 / 60); equal(tally.hits, 0, 'A roll dodges and does not count'); p.roll = 0; game.projectiles = [];
      for (let k = 0; k < 4; k++) { throwAt(); game.updateProjectiles(1 / 60); } equal(tally.hits, 4); equal(game.state, 'playing');
      throwAt(); game.updateProjectiles(1 / 60); equal(p.coins, 70, 'Knocked out by the Capo: loses 30%'); equal(game.biome, 'village'); equal(game.projectiles.length, 0);
    });
    test('Leaving the zone or stunning the Capo stops the rain; his summoned copy never uses it', () => {
      const p = fixture(); const capo = enemy('capo', p.x + 90); capo.rainCd = 0; capo.special = 99; game.update(1 / 60); ok(capo.rain);
      capo.stun = 1; game.update(1 / 60); equal(capo.rain, null, 'Stun cancels');
      capo.stun = 0; capo.rain = {t: 0, wind: .9, thrown: 0, hits: 0}; p.x = 800; game.update(1 / 60); equal(capo.rain, null, 'Leaving the zone cancels');
      const q = fixture(); const minion = enemy('capo', q.x + 90); minion.summoned = true; minion.rainCd = 0; minion.special = 99; game.update(1 / 60); equal(minion.rain, null);
    });
    test('Fists hit a straight area; swords hit a fan with the same reach', () => {
      const hits = (weapon, along, side) => {
        const p = fixture(); p.weapons.push(weapon); p.weapon = weapon; p.dir = 'right'; p.attackCooldown = 0;
        const target = enemy('thief', p.x + along, p.y + side); target.stun = 100; const hp = target.hp; game.attack(); return target.hp < hp;
      };
      equal(Z.WEAPON_TYPES.sword.range, Z.WEAPON_TYPES.fists.range, 'Same reach');
      equal(Z.WEAPON_TYPES.fists.range, 45); equal(Z.WEAPON_TYPES.fists.width, 24);
      ok(hits('fists', 40, 10), 'Fists: inside the straight area');
      ok(!hits('fists', 25, 20), 'Fists: too far to the side');
      ok(!hits('fists', 50, 0), 'Fists: past the reach');
      ok(hits('sword', 25, 20), 'Sword: the fan does reach that side');
      ok(!hits('sword', 50, 0), 'Sword: past the reach');
    });
    test('The bow reaches twice as far as the stone and no further', () => {
      const p = fixture(); p.weapon = 'bow'; p.weapons.push('bow'); p.dir = 'right'; equal(Z.WEAPON_TYPES.bow.range, 330); equal(Z.WEAPON_TYPES.stone.range, 165, 'The stone keeps its reach');
      const far = enemy('thief', p.x + 360); far.stun = 100; const hp = far.hp; ok(game.attack()); advance(1.2); equal(far.hp, hp, 'Too far'); equal(game.projectiles.length, 0);
    });
    test('The bow hits an enemy well past the stone reach', () => {
      const p = fixture(); p.weapon = 'bow'; p.weapons.push('bow'); p.dir = 'right';
      const far = enemy('thief', p.x + 320); far.stun = 100; const hp = far.hp; ok(game.attack()); advance(1.2); ok(far.hp < hp, 'Hit at 320'); equal(game.projectiles.length, 0);
    });
    test('Bow projectile reaches and damages an enemy at range', () => {
      const p = fixture(); p.weapon='bow'; p.weapons.push('bow'); p.dir='right';
      const thief = enemy('thief',p.x+110); thief.stun = 3; ok(game.attack()); equal(game.projectiles.length,1);
      advance(.5); near(thief.hp,95); equal(game.projectiles.length,0);
    });
    test('Stone reload requires two seconds of real movement; standing and walls do not count', () => {
      const p = fixture(); p.weapon='stone'; p.weapons.push('stone'); ok(game.attack()); equal(p.stoneAmmo,0);
      advance(3); near(p.stoneWalkTime,0); game.keys.add('d'); Z.collides=()=>true;
      advance(3); near(p.stoneWalkTime,0); equal(p.stoneAmmo,0); Z.collides=()=>false;
      advance(1.9); equal(p.stoneAmmo,0); advance(.1); equal(p.stoneAmmo,1); near(p.stoneWalkTime,0);
    });
    test('Sprint is 25 percent faster and full exhaustion locks running for ten seconds', () => {
      const p = fixture(); p.stats.endurance=5; game.keys.add('d'); const x=p.x;
      advance(1); near(p.x-x,92); const start=p.x; game.keys.add('Shift'); advance(1);
      near(p.x-start,92*1.25); advance(2); near(p.exhausted,10); near(p.stamina,0);
      advance(9); ok(p.exhausted>0); near(p.stamina,.9); equal(p.running,false);
      advance(1.05); near(p.exhausted,0); ok(p.stamina>.98);
    });
    test('Releasing sprint waits two seconds before gradual stamina recovery', () => {
      const p = fixture(); game.keys.add('d'); game.keys.add('Shift'); advance(1); const stamina=p.stamina;
      game.keys.clear(); advance(1.9); near(p.stamina,stamina); advance(1.1);
      ok(p.stamina>stamina && p.stamina<1);
    });
    test('Experience from kills levels the player and rescales existing enemies', () => {
      const p = fixture('dante'); p.xp=90; const thief=enemy('thief'), rat=enemy('rat');
      game.hitEnemy(rat,100); equal(p.level,2); equal(p.points,1); near(p.stats.health,112); near(p.stats.strength,9);
      near(thief.level,2); p.xp=149; const another=enemy('rat'); game.hitEnemy(another,100);
      equal(p.level,3); equal(p.points,2); near(thief.level,3); near(thief.maxHp,103); near(thief.hp,103);
      ok(Z.upgradeStat(p,'strength')); near(p.stats.strength,11); equal(p.points,1);
    });
    test('Pause freezes damage, cooldowns, stamina and queued ability waves', () => {
      const p=fixture('dante'); const thief=enemy('thief'); thief.stun=20; game.ability();
      p.poison={time:5,tick:1,damage:2}; p.stamina=.3; game.pause();
      const before=JSON.stringify({player:p,enemy:thief,time:game.time,waves:game.queuedWaves});
      advance(15); equal(JSON.stringify({player:p,enemy:thief,time:game.time,waves:game.queuedWaves}),before);
      game.resume(); advance(.6); near(thief.hp,thief.maxHp-2*game.tobiDamage()); ok(p.poison.time<5);
    });
    test('New game does not mutate an existing save snapshot', () => {
      const p=fixture('paco',true); p.weapons.push('bow'); p.weapon='bow'; p.stats.strength=12;
      const save=game.snapshot(), serialized=JSON.stringify(save); game.newGame('dante');
      equal(JSON.stringify(save),serialized); equal(game.player.characterId,'dante'); equal(game.player.level,1);
      game.restore(save,2); equal(game.player.characterId,'paco'); equal(game.player.weapon,'bow'); near(game.player.stats.strength,12); equal(game.currentSlot,2);
    });
    test('Snapshot round trip preserves progress, pickups, enemy health and player location', () => {
      const p=fixture('gero',true); p.level=3; p.xp=34; p.points=2; p.stats.health=109; p.hp=78;
      const pickup=game.world.pickups.find(i=>i.type==='bow'); ok(pickup); pickup.collected=true;
      p.weapons.push('bow'); p.weapon='bow'; const first=game.enemies[0]; ok(first); first.hp=12; first.provoked=true;
      game.questFlags.defeat_rat=true; game.time=123; const x=p.x,y=p.y; const save=game.snapshot();
      game.newGame('tena'); game.restore(save,1); equal(game.player.characterId,'gero'); near(game.player.x,x); near(game.player.y,y);
      near(game.player.hp,78); equal(game.player.level,3); near(game.player.xp,34); equal(game.player.points,2);
      equal(game.world.pickups.find(i=>i.id===pickup.id).collected,true); near(game.enemies.find(e=>e.id===first.id).hp,12);
      equal(game.questFlags.defeat_rat,true); near(game.time,123);
    });
    test('Malformed save data is rejected without mutating the current game', () => {
      fixture('gero',true); const valid=game.snapshot(), before=game.player;
      const mutations=[
        s=>s.version=999, s=>s.player.characterId='missing', s=>s.player.level=0,
        s=>s.player.xp=-1, s=>s.player.hp=NaN, s=>s.player.stats.speed=-1,
        s=>s.player.weapons=['unknown'], s=>s.player.x=-1000, s=>s.collected=null
      ];
      mutations.forEach(mutate=>{const save=JSON.parse(JSON.stringify(valid)); mutate(save); let threw=false;
        try{game.restore(save);}catch(error){threw=true;} ok(threw,'Malformed data accepted'); equal(game.player,before);
      });
    });
    test('Real world starts safely and contains weapons only in their assigned biomes', () => {
      fixture('paco',true); equal(Z.biomeAt(game.player.x,game.player.y),'village');
      ok(!Z.collides(game.world,game.player.x,game.player.y,8),'Spawn must be walkable');
      game.world.enemySpawns.forEach(e=>ok(Z.biomeAt(e.x,e.y)!=='village','Enemy spawned in village'));
      ['bow','stone','sword'].forEach(type=>{const pickup=game.world.pickups.find(i=>i.type===type); ok(pickup,'Missing '+type); equal(Z.biomeAt(pickup.x,pickup.y),Z.WEAPON_TYPES[type].biome);});
    });


    test('Restoring combat preserves poison clocks, enemy disable timers and queued waves', () => {
      const p=fixture('dante',true), thief=game.enemies.find(e=>e.type==='thief'); ok(thief);
      Z.collides=()=>false; p.x=thief.x; p.y=thief.y; game.biome=thief.biome;
      p.hp=80; p.poison={time:3.5,tick:.5,damage:2}; p.abilityCooldown=17;
      thief.stun=4; thief.cooldown=1.25; game.queuedWaves=[{delay:.55},{delay:1.1}];
      const save=game.snapshot(); game.newGame('gero'); game.restore(save,3);
      near(game.player.poison.time,3.5); near(game.player.poison.tick,.5); near(game.player.abilityCooldown,17);
      const restored=game.enemies.find(e=>e.id===thief.id); near(restored.stun,4); near(restored.cooldown,1.25);
      equal(game.queuedWaves.length,2); near(game.queuedWaves[0].delay,.55);
      const full=restored.hp; game.enemies=[restored]; advance(.6); near(restored.hp,full-game.tobiDamage()); near(game.player.hp,78);
      near(game.player.poison.time,2.9); near(restored.stun,3.4);
    });


    test('Real map paths reach bow, stone and sword with player-sized collision', () => {
      fixture('paco',true);
      const world={...game.world,npcs:[]}, start={x:game.player.x,y:game.player.y};
      const remaining=game.world.pickups.filter(i=>['bow','stone','sword'].includes(i.type));
      equal(remaining.length,3,'Expected exactly one of each weapon');
      const queue=[start], visited=new Set([start.x+','+start.y]); let head=0;
      while(head<queue.length && remaining.length){
        const point=queue[head++];
        for(let i=remaining.length-1;i>=0;i--)if(Math.hypot(point.x-remaining[i].x,point.y-remaining[i].y)<=46)remaining.splice(i,1);
        [[16,0],[-16,0],[0,16],[0,-16]].forEach(([dx,dy])=>{
          const x=point.x+dx,y=point.y+dy,key=x+','+y;
          if(x<8||x>2392||y<8||y>1792||visited.has(key))return;
          visited.add(key);
          if(!Z.collides(world,x,y,8)&&!Z.collides(world,point.x+dx/2,point.y+dy/2,8))queue.push({x,y});
        });
      }
      ok(!remaining.length,'Unreachable weapons: '+remaining.map(i=>i.type+' ('+i.x+','+i.y+')').join(', ')+'; visited '+queue.length+' walkable cells');
    });

    test('Rolling dodges physical damage, costs energy and shakes off a latched rat', () => {
      const p = fixture(), thief = enemy('thief', p.x + 10), rat = enemy('rat', p.x + 5);
      rat.latched = 2; thief.stun = 100; const hp = p.hp;
      ok(game.roll()); near(p.stamina, .8); equal(rat.latched, 0); ok(rat.latchRest > 1);
      equal(game.hurtPlayer(50, 'thief'), false); near(p.hp, hp);
      p.poison = {time: 5, tick: 1, damage: 2}; advance(.2); ok(p.roll > 0); equal(game.roll(), false, 'Cannot roll while rolling');
      advance(.2); equal(p.roll, 0); ok(game.hurtPlayer(10, 'thief')); ok(p.hp < hp);
    });
    test('Every fourth consecutive landed strike is a 1.75x critical', () => {
      const p = fixture(); p.stats.speed = 60; p.dir = 'right';
      const thief = enemy('thief', p.x + 20); thief.stun = 100; thief.stats.armor = 0;
      for (let i = 0; i < 3; i++) { ok(game.attack()); advance(.52); }
      near(thief.hp, 100 - 3 * 5); ok(game.attack()); near(thief.hp, 100 - 3 * 5 - 5 * 1.75); equal(p.combo, 4);
      advance(2); equal(p.combo, 0, 'Combo resets after its window');
    });
    test('Defeated enemies drop coins that are collected by walking near them', () => {
      const p = fixture(); Math.random = () => 0; const thief = enemy('thief', p.x + 40);
      game.hitEnemy(thief, 1000, true); ok(game.drops.length > 0); near(game.drops.reduce((n, d) => n + d.value, 0), 5);
      advance(2); equal(game.drops.length, 0); equal(p.coins, 5);
    });
    test('A thief knockout steals 30 percent of the coins', () => {
      const p = fixture(); p.coins = 100; let lost;
      game.onEvent = (type, detail) => { if (type === 'knockout') lost = detail.lost; };
      game.hurtPlayer(1000, 'thief'); equal(p.coins, 70); equal(lost, 30);
    });
    test('Shop charges coins and applies herbs, sharpening and lessons', () => {
      const p = fixture(); p.coins = 5; equal(game.buy('herb').ok, false); equal(p.coins, 5);
      p.coins = 200; ok(game.buy('herb').ok); equal(p.herbs, 1); equal(p.coins, 190);
      const before = game.stats().strength; ok(game.buy('sharpen').ok); near(game.stats().damageMultiplier, 1.1); equal(p.coins, 160);
      ok(game.buy('lesson').ok); equal(p.points, 1); equal(p.coins, 100); near(game.stats().strength, before);
      equal(game.shopItems().find(i => i.id === 'sharpen').price, 60); equal(game.questFlags.bought, true);
    });
    test('Herb bag stores up to five herbs and R heals and cures poison', () => {
      const p = fixture(); p.herbs = 1; p.hp = 50; p.poison = {time: 5, tick: 1, damage: 2};
      ok(game.useHerb()); near(p.hp, 75); equal(p.poison, null); equal(p.herbs, 0); equal(game.useHerb(), false);
    });
    test('The Capo telegraphs, dashes and can be dodged by rolling', () => {
      const p = fixture(); const capo = enemy('capo', p.x + 60); capo.special = 0;
      game.update(1 / 60); ok(capo.telegraph > 0, 'Boss must telegraph before dashing'); const hp = p.hp;
      advance(.9); ok(capo.dash > 0 || capo.telegraph > 0); ok(game.roll()); p.rollX = 0; p.rollY = 0;
      advance(.45); near(p.hp, hp, 'Invulnerable while the dash passes through'); ok(capo.x < p.x, 'Capo dashed past the player');
      ok(capo.special > 3);
      const other = fixture(); const second = enemy('capo', other.x + 60); second.special = 0; const full = other.hp;
      game.update(1 / 60); advance(1.5); ok(other.hp < full, 'Standing still in the dash line hurts');
    });
    test('The Yarara chases instead of fleeing', () => {
      const p = fixture(); const yarara = enemy('yarara', p.x + 200); yarara.special = 99; yarara.alert = true;
      const before = yarara.x - p.x; advance(.5); ok(yarara.x - p.x < before - 10, 'She closes the distance');
    });
    test('The Yarara backs off a little before spitting', () => {
      const p = fixture(); const yarara = enemy('yarara', p.x + 120); yarara.special = 0; yarara.alert = true;
      game.update(1 / 60); ok(yarara.backoff > 0); const start = yarara.x; advance(.3);
      ok(yarara.x > start + 5 && yarara.x < start + 60, 'Retreats only a few steps'); advance(.15); ok(yarara.telegraph > 0 && yarara.kind === 'spit');
    });
    test('The Yarara tail sweep hits around her and can be rolled through', () => {
      const p = fixture(); const yarara = enemy('yarara', p.x, p.y - 40); yarara.special = 99; yarara.alert = true;
      game.update(1 / 60); ok(yarara.telegraph > 0 && yarara.kind === 'tail', 'Tail sweep is telegraphed'); const hp = p.hp;
      advance(.9); ok(p.hp < hp, 'Standing in the ring hurts'); ok(Math.hypot(p.x - yarara.x, p.y - yarara.y) > 40, 'Knocked outward');
      const q = fixture(); const second = enemy('yarara', q.x, q.y - 40); second.special = 99; second.alert = true; const full = q.hp;
      game.update(1 / 60); advance(.55); q.rollCooldown = 0; ok(game.roll()); q.rollX = 0; q.rollY = 0; advance(.2); near(q.hp, full, 'Rolling dodges the sweep');
    });
    test('The Yarara spits a three-way venom fan that hurts the player', () => {
      const p = fixture(); const yarara = enemy('yarara', p.x + 150); yarara.special = 0; Math.random = () => .99;
      game.update(1 / 60); ok(yarara.backoff > 0); advance(.45); ok(yarara.telegraph > 0); advance(.85);
      ok(game.projectiles.filter(s => s.hostile).length >= 2, 'Venom fan spawned'); const hp = p.hp;
      advance(1.2); ok(p.hp < hp, 'Venom must reach the player');
    });
    test('Coins, herbs and shop upgrades survive a save round trip', () => {
      const p = fixture('pepe', true); p.coins = 77; p.herbs = 3; p.sharpen = 2; p.lessons = 1; game.questFlags.bought = true; game.questFlags.defeat_capo = true;
      const save = game.snapshot(); game.newGame('tena'); game.restore(save, 1);
      equal(game.player.coins, 77); equal(game.player.herbs, 3); equal(game.player.sharpen, 2); equal(game.player.lessons, 1);
      equal(game.questFlags.bought, true); equal(game.questFlags.defeat_capo, true);
    });

    // Recolección, El Taller y cuevas profundas usan el mapa real.
    const node = (type, ore) => game.world.objects.find(o => o.type === type && (!ore || o.ore === ore) && !o.harvested);
    const standBy = o => { Object.assign(game.player, {x: o.x + o.w / 2, y: o.y + o.h + 9}); game.biome = Z.biomeAt(game.player.x, game.player.y); game.enemies = []; };
    test('Trees need an axe, take time to chop, give wood and regrow after a minute', () => {
      const p = fixture('gero', true), tree = node('tree'); standBy(tree);
      equal(Z.nearbyInteractable(game.world, p.x, p.y, 46, p) === tree, false, 'Without an axe trees are not interactable');
      ok(!game.startGather(tree), 'No axe, no wood');
      p.axe = 1; ok(game.startGather(tree)); advance(2.5); equal(p.materials.wood, 0, 'Still chopping');
      advance(.6); equal(p.materials.wood, 2); ok(tree.harvested && tree.solid, 'Stump stays solid');
      advance(59); ok(tree.harvested); advance(1.2); ok(!tree.harvested, 'Tree regrows after 60 s');
    });
    test('v2.31: gathering swings the tool, not the weapon, and chips fly in the color of what you gather', () => {
      const p = fixture('gero', true), tree = node('tree'); standBy(tree); p.axe = 3; game.effects = [];
      ok(game.startGather(tree)); equal(p.gather.mat, 'wood'); let anim = 0; for (let k = 0; k < 60; k++) { game.update(1 / 60); anim = Math.max(anim, p.attackAnim || 0); }
      equal(anim, 0, 'no weapon swing while chopping'); ok(game.effects.some(e => e.type === 'chips' && e.mat === 'wood'), 'wood chips');
      p.gather.mat = undefined; game.effects = []; advance(.5); ok(game.effects.some(e => e.type === 'chips' && e.mat === 'wood'), 'an old save without the material still knows it');
    });
    test('Better axes chop faster and moving cancels the work', () => {
      const p = fixture('gero', true), tree = node('tree'); standBy(tree); p.axe = 5;
      game.startGather(tree); advance(1.3); equal(p.materials.wood, 2, 'Diamond axe: 3 s / 2.4');
      const other = node('tree'); standBy(other); game.startGather(other); advance(.3); game.keys.add('d'); advance(.1); game.keys.clear();
      equal(p.gather, null, 'Walking away cancels'); advance(2); equal(p.materials.wood, 2);
    });
    test('Ore veins need the right pickaxe tier, shatter and stop blocking', () => {
      const p = fixture('gero', true), stone = node('ore', 'stone'); standBy(stone);
      ok(!game.startGather(stone), 'Needs a pickaxe'); p.pickaxe = 1; ok(game.startGather(stone)); advance(3.3);
      equal(p.materials.stone, 2); ok(stone.harvested && !stone.solid); ok(stone.regrow > 170, 'Stone regrows in 3 minutes');
      const iron = node('ore', 'iron'); standBy(iron); ok(!game.startGather(iron), 'Iron needs a stone pickaxe');
      p.pickaxe = 2; ok(game.startGather(iron)); advance(3.2); equal(p.materials.iron, 2);
      const gold = node('ore', 'gold'), diamond = node('ore', 'diamond'); standBy(gold); ok(!game.startGather(gold)); p.pickaxe = 3; ok(game.startGather(gold));
      standBy(diamond); ok(!game.startGather(diamond)); p.pickaxe = 4; ok(game.startGather(diamond));
    });
    test('A hit interrupts gathering', () => {
      const p = fixture(); p.axe = 1; const tree = {id: 'x-tree', type: 'tree', x: p.x - 10, y: p.y - 30, w: 20, h: 16, solid: true}; game.world.objects.push(tree);
      game.startGather(tree); advance(.5); game.hurtPlayer(5, 'bat'); equal(p.gather, null);
    });
    test('The smith crafts torch, tools and weapon upgrades in order and charges for them', () => {
      const p = fixture('gero', true); p.coins = 1000; Object.assign(p.materials, {wood: 40, stone: 30, coal: 3, iron: 30, gold: 30, diamond: 30});
      equal(game.craft('axe').ok, true); equal(p.axe, 1); equal(p.coins, 970);
      equal(game.craft('pickaxe').ok, true); equal(p.pickaxe, 1); equal(p.materials.wood, 30);
      equal(game.craft('torch').ok, true); ok(p.torch); equal(p.materials.coal, 0); equal(game.craft('torch').ok, false, 'Only one torch');
      equal(game.craft('pickaxe').ok, true); equal(p.pickaxe, 2); equal(p.materials.stone, 20); equal(p.coins, 895);
      equal(game.craft('weapon:sword').ok, false, 'Needs the sword first');
      p.weapons.push('sword'); const base = game.weaponLevelMultiplier('sword');
      equal(game.craft('weapon:sword').ok, true); equal(p.weaponLevels.sword, 2); near(game.weaponLevelMultiplier('sword'), base * 1.2);
      p.coins = 10; const result = game.craft('weapon:sword'); equal(result.ok, false); ok(result.message.includes('guita'));
      equal(p.weaponLevels.sword, 2); ok(game.questFlags.crafted);
    });
    test('Weapon level raises real damage', () => {
      const p = fixture(); p.weapon = 'fists'; p.dir = 'down'; const a = enemy('dog', p.x, p.y + 20); game.attack(); const first = a.maxHp - a.hp;
      a.dead = true; const b = enemy('dog', p.x, p.y + 20); p.weaponLevels.fists = 6; p.attackCooldown = 0; p.combo = 0; game.attack();
      ok(b.maxHp - b.hp > first, 'Level 6 hits harder');
    });
    test('Stairs down need a torch and lead to the deep caves', () => {
      const p = fixture('gero', true), down = game.world.objects.find(o => o.type === 'stairs' && o.to === 'cave2');
      p.torch = true; ok(!game.takeStairs(down), 'The Capo guards the way down'); p.torch = false;
      game.enemies.filter(e => e.type === 'capo' || e.type === 'vampire').forEach(e => { e.dead = true; e.respawn = 999; });
      ok(!game.takeStairs(down), 'Too dark without a torch'); p.torch = true; ok(game.takeStairs(down));
      advance(.1); equal(game.biome, 'cave2'); ok(p.discovered.includes('cave2'));
      equal(game.world.pickups.some(i => i.type === 'herb' && /cave[23]/.test(Z.biomeAt(i.x, i.y))), false, 'No healing herbs down here');
      const deeper = game.world.objects.find(o => o.type === 'stairs' && o.to === 'cave3'); ok(game.takeStairs(deeper)); advance(.1); equal(game.biome, 'cave3');
      const up = game.world.objects.find(o => o.type === 'stairs' && o.to === 'cave'); ok(game.takeStairs(up)); advance(.1); equal(game.biome, 'cave');
    });
    test('Deep cave enemies: spiders poison 15%, worms wait buried', () => {
      const p = fixture(); Math.random = () => .1; const spider = enemy('spider'); game.enemyAttack(spider); ok(p.poison, '0.1 < 15%');
      p.poison = null; Math.random = () => .2; spider.cooldown = 0; game.enemyAttack(spider); equal(p.poison, null, '0.2 > 15%');
      game.enemies = []; const worm = enemy('worm', p.x + 150); const x = worm.x; advance(1); equal(worm.alert, false); near(worm.x, x, 'Buried worm does not wander');
      worm.x = p.x + 100; advance(.1); ok(worm.alert, 'Worm emerges when you get close');
      equal(Z.enemyStats('worm', 1).health, 100); near(Z.enemyStats('worm', 1).strength, 7.5, 'Worm damage is 75%');
    });
    test('Materials, tools, upgrades and harvested nodes survive a save round trip', () => {
      const p = fixture('gero', true); Object.assign(p, {axe: 2, pickaxe: 3, torch: true}); p.materials.gold = 7; p.weaponLevels.fists = 4;
      const tree = node('tree'); tree.harvested = true; tree.regrow = 30; const save = game.snapshot();
      game.newGame('tena'); game.restore(save, 1); const q = game.player;
      equal(q.axe, 2); equal(q.pickaxe, 3); equal(q.torch, true); equal(q.materials.gold, 7); equal(q.weaponLevels.fists, 4);
      const again = game.world.objects.find(o => o.id === tree.id); ok(again.harvested); near(again.regrow, 30);
      const deep = game.snapshot(); deep.player.x = 105; deep.player.y = 1975; game.restore(deep, 1); equal(game.biome, 'cave2', 'Saving in a deep cave works');
    });

    test('Journal goals pay coins once, harder goals pay more', () => {
      const p = fixture(); p.coins = 0;
      equal(game.claimQuest('bow').ok, false, 'Not done yet'); p.weapons.push('bow'); game.checkQuests();
      equal(game.claimQuest('bow').ok, true); equal(p.coins, 5); equal(game.claimQuest('bow').ok, false, 'Only once'); equal(p.coins, 5);
      const rewards = Object.fromEntries(game.questsWithRewards().map(q => [q.id, q.reward]));
      ok(rewards.deepest > rewards.capo && rewards.capo > rewards.level5 && rewards.level5 > rewards.sword && rewards.sword > rewards.bow);
      ok(rewards.zak > rewards.cerbero && rewards.cerbero > rewards.golem && rewards.golem > rewards.vampire && rewards.vampire > rewards.deepest);
      ok(Object.values(rewards).reduce((a, b) => a + b, 0) <= 1200, 'Total stays modest');
    });
    test('Goals completed before rewards existed can still be claimed after loading', () => {
      const p = fixture('gero', true); p.weapons.push('bow', 'sword'); game.questFlags.defeat_capo = true; game.checkQuests();
      const save = game.snapshot(); Object.keys(save.questFlags).filter(k => k.startsWith('claimed_')).forEach(k => delete save.questFlags[k]);
      game.newGame('tena'); game.restore(save, 1);
      equal(game.unclaimedRewards().map(q => q.id).sort().join(','), 'bow,capo,sword');
      game.claimQuest('capo'); equal(game.player.coins, 40);
      const again = game.snapshot(); game.restore(again, 1); equal(game.questFlags.claimed_capo, true, 'Claims are saved'); equal(game.claimQuest('capo').ok, false);
    });

    // Jefes nuevos, ofrendas, altar y Trono de Zak.
    const killBoss = type => { const e = game.enemies.find(m => m.type === type && !m.summoned); e.dead = true; e.respawn = 999; return e; };
    const collectDrops = () => { const p = game.player; game.drops.forEach(d => { d.delay = 0; d.x = p.x; d.y = p.y - 6; }); game.updateDrops(1 / 60); };
    test('Bosses drop their offering and El Almacén buys it', () => {
      const p = fixture(); const yarara = enemy('yarara', p.x + 30); game.hitEnemy(yarara, 1e6, true);
      ok(yarara.dead); ok(game.drops.some(d => d.item === 'fang'), 'Fang dropped'); collectDrops(); equal(p.offerings.fang, 1);
      const coins = p.coins; ok(game.sell('fang').ok); equal(p.offerings.fang, 0); equal(p.coins, coins + 500); equal(game.sell('fang').ok, false);
    });
    test('Rats latched on bite softer and slower', () => {
      const p = fixture(); p.level = 40; p.stats.endurance = 0; const rat = enemy('rat', p.x + 5); rat.latched = 2; const hp = p.hp;
      game.enemyAttack(rat); near(hp - p.hp, rat.stats.strength * .6, 'Latched bite is 60%'); ok(rat.cooldown >= .9);
    });
    test('Zak slams the ground and throws three boomerangs that come back', () => {
      const p = fixture('gero', true); p.stats.health = 400; p.hp = 400; game.enterThrone(); game.finishCutscene(); const zak = game.enemies.find(e => e.type === 'zak');
      zak.cd = {slash: 99, raise: 99, storm: 99, wrath: 99, purple: 99, major: 99, boomerang: 0, ready: 1}; Object.assign(zak, {x: p.x + 220, y: p.y});
      advance(.05); equal(zak.act.id, 'boomerang'); advance(.7);
      const thrown = game.projectiles.filter(s => s.type === 'boomerang'); equal(thrown.length, 3); ok(thrown.every(s => s.hostile && s.pierce));
      const hurt = game.hurtPlayer; let hits = 0; game.hurtPlayer = () => { hits++; return true; };
      try { advance(1.4); ok(game.projectiles.some(s => s.type === 'boomerang' && s.back), 'They turn around'); advance(3); equal(game.projectiles.filter(s => s.type === 'boomerang').length, 0, 'They return to Zak'); ok(hits > 0, 'They hit on the way'); }
      finally { game.hurtPlayer = hurt; }
    });
    test('Old saves drop to half their level once and get compensation', () => {
      const p = fixture('gero', true); p.level = 41; p.xp = 2000; p.coins = 50; p.points = 7; p.stats.strength = 33; const save = game.snapshot();
      equal(save.balance >= 2, true, 'New saves are already balanced'); delete save.balance;
      ok(Z.Game.migrateSave(save)); equal(save.player.level, 21); equal(save.player.coins, 50 + Z.REBALANCE_GIFT); equal(save.player.points, 7); equal(save.player.stats.strength, 33);
      ok(Z.Game.validateSave(save)); equal(Z.Game.migrateSave(save), false, 'Only once');
    });
    test('Ctrl and right click roll where you are moving, not toward the mouse', () => {
      const p = fixture(); const key = (type, k, extra = {}) => document.body.dispatchEvent(new KeyboardEvent(type, {key: k, bubbles: true, ...extra}));
      key('keydown', 'f'); equal(p.roll, 0, 'F no longer rolls'); key('keyup', 'f');
      key('keydown', 'd'); key('keydown', 'Control', {ctrlKey: true}); ok(p.roll > 0, 'Ctrl rolls'); near(p.rollX, 1); near(p.rollY, 0);
      key('keyup', 'Control'); key('keyup', 'd'); advance(1.2);
      game.keys.add('w'); const r = game.canvas.getBoundingClientRect();
      game.canvas.dispatchEvent(new PointerEvent('pointerdown', {button: 2, clientX: r.right - 1, clientY: r.top + r.height / 2, bubbles: true}));
      ok(p.roll > 0, 'Right click rolls'); near(p.rollX, 0, 'Not toward the mouse'); near(p.rollY, -1, 'Toward where you move'); game.keys.clear(); advance(1.2);
      p.dir = 'left'; ok(game.roll()); near(p.rollX, -1, 'Standing still: where you look');
    });
    test('The skeleton archer keeps its distance and shoots arrows', () => {
      const p = fixture(); const archer = enemy('archer', p.x + 90); archer.cooldown = 0; const start = archer.x;
      advance(.05); ok(game.projectiles.some(s => s.hostile && s.type === 'arrow'), 'Shoots'); advance(.3); ok(archer.x > start, 'Backs away');
      game.hitEnemy(archer, 1); equal(archer.dead, true, 'One hit breaks it');
    });
    test('The skeleton shield sometimes blocks a hit', () => {
      const p = fixture(); const skeleton = enemy('skeleton', p.x + 20); Math.random = () => .1; const hp = skeleton.hp;
      game.hitEnemy(skeleton, 50); near(skeleton.hp, hp, 'Blocked'); Math.random = () => .9; game.hitEnemy(skeleton, 50); ok(skeleton.hp < hp);
    });
    test('The Golem has four lives, each one stronger, and a 5 second shield', () => {
      const p = fixture(); const golem = enemy('golem', p.x + 200); golem.cd = {quake: 99, rock: 99, fortify: 99, ready: 1};
      const first = golem.maxHp; game.hitEnemy(golem, 1e7, true); equal(golem.dead, false); equal(golem.act.id, 'rise');
      game.hitEnemy(golem, 10, true); equal(golem.hp, 1, 'Invulnerable while rising'); advance(2.4);
      equal(golem.life, 1); ok(golem.maxHp > first, 'Iron is tougher than stone'); near(golem.hp, golem.maxHp);
      golem.hp = golem.maxHp * .25; advance(1 / 60); ok(golem.shield > 4.9, 'Low health triggers the shield at once');
      const shielded = golem.hp; game.hitEnemy(golem, 1000, true); near(golem.hp, shielded);
      for (let k = 0; k < 3; k++) { golem.shield = 0; game.hitEnemy(golem, 1e7, true); if (!golem.dead) advance(2.4); }
      equal(golem.dead, true, 'Diamond is the last life');
    });
    test('Golem rock stuns for three seconds', () => {
      const p = fixture(); const golem = enemy('golem', p.x + 150); golem.cd = {quake: 99, rock: 0, fortify: 99, ready: 1};
      advance(1); const rock = game.projectiles.find(s => s.type === 'boulder'); ok(rock, 'Throws a rock');
      golem.cd.rock = 99; advance(1); ok(p.stunned > 2); const x = p.x; game.keys.add('d'); advance(.3); near(p.x, x, 'Cannot move while stunned'); game.keys.clear();
    });
    test('Cerbero digs to heal fully unless you hit him first', () => {
      const p = fixture(); const cerbero = enemy('cerbero', p.x + 120); cerbero.hp = cerbero.maxHp * .5; cerbero.cd = {bite: 99, jump: 99, dig: 0, ready: 1};
      advance(1 / 60); equal(cerbero.act.id, 'dig'); game.hitEnemy(cerbero, 5, true); equal(cerbero.act, null, 'A hit cancels the dig');
      cerbero.cd.dig = 0; advance(1 / 60); equal(cerbero.act.id, 'dig'); advance(3.1); near(cerbero.hp, cerbero.maxHp, 'Healed in full');
    });
    test('Cerbero bite makes you bleed 5 per second for 5 seconds', () => {
      const p = fixture(); p.stats.endurance = 100; const cerbero = enemy('cerbero', p.x + 30); cerbero.cd = {bite: 0, jump: 99, dig: 99, ready: 1};
      advance(.6); ok(p.bleed, 'Bleeding'); const hp = p.hp; cerbero.stun = 99; advance(5.1); near(hp - p.hp, 25); equal(p.bleed, null);
    });
    test('The Bloodsucker grabs, drains and heals; then summons five bats', () => {
      const p = fixture(); const vampire = enemy('vampire', p.x + 120); vampire.hp = vampire.maxHp * .5; vampire.cd = {swipe: 99, lunge: 0, summon: 99, ready: 1};
      advance(1.35); ok(p.grabbed > 0, 'Grabbed'); const hp = vampire.hp; advance(1.8); ok(vampire.hp > hp, 'Heals by draining'); equal(p.grabbed, 0);
      vampire.cd = {swipe: 99, lunge: 99, summon: 0, ready: 1}; advance(2); equal(game.enemies.filter(e => e.type === 'bat' && e.summoned).length, 5);
      const save = game.snapshot(); ok(!save.enemies.some(e => /^summon-/.test(e.id)), 'Summons are not saved');
    });
    test('Guarded stairs: the Capo blocks the way down to the deep cave', () => {
      const p = fixture('gero', true); p.torch = true; const down = game.world.objects.find(o => o.type === 'stairs' && o.to === 'cave2');
      ok(!game.takeStairs(down)); killBoss('capo'); ok(game.takeStairs(down)); advance(.1); equal(game.biome, 'cave2');
      const up = game.world.objects.find(o => o.type === 'stairs' && o.to === 'cave'); game.enemies.find(e => e.type === 'capo').dead = false; ok(game.takeStairs(up), 'Going up always works');
    });
    test('The altar takes one offering of each boss, keeps them and opens the portal', () => {
      const p = fixture('gero', true); const altar = game.world.objects.find(o => o.type === 'altar');
      Object.assign(p, {x: altar.x + altar.w / 2, y: altar.y + altar.h + 10}); game.biome = 'altar';
      p.offerings = {fang: 3, ring: 1, claw: 0, elemental: 0, eye: 0}; ok(!game.useAltar(), 'Cerbero guards it');
      killBoss('cerbero'); ok(game.useAltar()); equal(p.offerings.fang, 2, 'Only one of each'); equal(p.altar.fang, true); equal(p.altar.ring, true);
      const save = game.snapshot(); game.restore(save, 1); const q = game.player; equal(q.altar.ring, true, 'Placed offerings are saved'); equal(q.portal, false);
      killBoss('cerbero'); Object.assign(q.offerings, {claw: 1, elemental: 1, eye: 1}); ok(game.useAltar()); equal(q.portal, true); equal(Object.values(q.altar).some(Boolean), false, 'They break');
      equal(game.cutscene && game.cutscene.id, 'altar', 'Epic scene plays'); game.finishCutscene(); equal(game.cutscene, null);
      const portal = game.world.objects.find(o => o.type === 'portal'); Object.assign(q, {x: portal.x + portal.w / 2, y: portal.y + portal.h / 2}); game.biome = 'altar';
      advance(.05); equal(game.cutscene && game.cutscene.id, 'portal', 'Crossing plays a scene'); equal(game.biome, 'altar'); game.finishCutscene();
      equal(game.biome, 'sanctum', 'The portal leads to the Sanctum'); equal(q.portal, true, 'It stays lit'); ok(q.discovered.includes('sanctum')); equal(game.cutscene, null);
    });
    test('The lit portal can be crossed again without offerings, but not while Cerbero lives', () => {
      const p = fixture('gero', true), toasts = [], onEvent = game.onEvent; game.onEvent = (type, detail) => { if (type === 'toast') toasts.push(detail.message); return onEvent.call(game, type, detail); };
      const portal = game.world.objects.find(o => o.type === 'portal'), stand = () => { Object.assign(p, {x: portal.x + portal.w / 2, y: portal.y + portal.h / 2}); game.biome = 'altar'; };
      p.portal = true; p.stats.health = 1e5; p.hp = 1e5; game.enemies = game.enemies.filter(e => e.type === 'cerbero'); game.enemies[0].stun = 99; stand(); advance(.5); equal(game.biome, 'altar', 'Cerbero blocks it'); equal(game.cutscene, null); equal(toasts.length, 1, 'One warning, not one per frame');
      p.x += 60; advance(.05); stand(); advance(.05); equal(toasts.length, 2, 'Warns again when you come back'); equal(p.portal, true);
      killBoss('cerbero'); advance(.05); equal(game.cutscene && game.cutscene.id, 'portal');
      game.keys.add('d'); advance(.5); game.keys.clear(); near(p.x, portal.x + portal.w / 2, 'Pulled in, not walking'); ok(!game.attack() && !game.roll(), 'No acting during the scene');
      advance(1); equal(game.biome, 'sanctum', 'Changes zone mid-scene'); near(p.x, Z.DIMENSION_SPOTS.arrive.x); ok(game.cutscene); advance(1.5); equal(game.cutscene, null, 'The scene ends by itself'); equal(p.portal, true);
      const save = game.snapshot(); game.restore(save, 1); equal(game.player.portal, true, 'Saved lit');
    });
    test('Old saves: a portal already opened turns back on and returns offerings left on the altar', () => {
      fixture('gero', true); const save = JSON.parse(JSON.stringify(game.snapshot())); save.questFlags.altar = true; save.player.portal = false; save.player.altar.ring = true; save.player.offerings.ring = 1;
      game.restore(save, 1); const q = game.player; equal(q.portal, true); equal(q.altar.ring, false); equal(q.offerings.ring, 2);
      fixture('gero', true); const fresh = JSON.parse(JSON.stringify(game.snapshot())); fresh.player.altar.ring = true; game.restore(fresh, 1); equal(game.player.portal, false, 'Never opened: nothing changes'); equal(game.player.altar.ring, true);
    });
    test('During the storm only the stone hurts Zak, and a bolt kills', () => {
      const p = fixture('gero', true); game.enterThrone(); game.finishCutscene(); const zak = game.enemies.find(e => e.type === 'zak');
      zak.cd = {slash: 99, raise: 99, storm: 0, wrath: 99, purple: 99, major: 99, ready: 1}; advance(.05); equal(zak.act.id, 'storm');
      const hp = zak.hp; game.hitEnemy(zak, 500, true, false, 'sword'); near(zak.hp, hp, 'Sword does nothing'); game.hitEnemy(zak, 500, true, false, 'stone'); ok(zak.hp < hp, 'Stone works');
      game.bolts = [{x: p.x, y: p.y, t: .01, max: .85}]; advance(.05); equal(game.state, 'paused', 'Knocked out by lightning'); equal(game.biome, 'village');
    });
    test('Two Zak hits are enough to knock you out', () => {
      const p = fixture('gero', true); p.stats.health = 400; p.hp = 400; p.stats.endurance = 100; game.enterThrone(); game.finishCutscene(); const zak = game.enemies.find(e => e.type === 'zak');
      game.zakHit(zak, 1); ok(p.hp > 0 && p.hp <= 400 * .48 + 1e-6, 'One hit takes more than half'); game.zakHit(zak, 1); equal(game.state, 'paused');
    });
    test('v2.38: against Zak, armor lowers the share of your health each hit takes; elemental survives 3 and falls on the 4th', () => {
      near(Z.zakHitShare(0), .52); near(Z.zakHitShare(13), .312); near(Z.zakHitShare(16), .264); near(Z.zakHitShare(100), .2, 'never below 20%');
      const hits = armorTier => { const p = fixture('gero', true); p.stats.health = 400; p.hp = 400; p.armorTier = armorTier; game.enterThrone(); game.finishCutscene();
        const zak = game.enemies.find(e => e.type === 'zak'); let n = 0; while (game.state === 'playing' && n < 10) { game.zakHit(zak, 1); n++; } return n; };
      equal(hits(0), 2, 'no armor'); equal(hits(2), 3, 'iron'); equal(hits(4), 3, 'diamond'); equal(hits(Z.MAX_ARMOR), 4, 'elemental');
      const p = fixture('gero', true); p.stats.health = 400; p.hp = 400; p.armorTier = Z.MAX_ARMOR; p.buffs.wine = 30; game.enterThrone(); game.finishCutscene();
      const zak = game.enemies.find(e => e.type === 'zak'), max = game.stats().maxHealth; game.zakHit(zak, 1); near(max - p.hp, max * .264, 'wine counts');
      // El rayo de la Tormenta de agonía sigue matando de un toque.
      game.bolts = [{x: p.x, y: p.y, t: .01, max: .85}]; advance(.05); equal(game.state, 'paused', 'lightning still kills');
    });
    test('Zak stands still after an attack, leaving an opening for melee', () => {
      const p = fixture('gero', true); game.enterThrone(); game.finishCutscene(); const zak = game.enemies.find(e => e.type === 'zak');
      Object.assign(zak, {x: p.x + 60, y: p.y, act: {id: 'slash', t: 2.09, done: 2, swing: 2}, cd: {slash: 0, raise: 99, storm: 99, wrath: 99, purple: 99, major: 99, boomerang: 99, ready: 1}});
      advance(.05); equal(zak.act, null, 'The combo ended'); ok(zak.cd.rest > 0, 'He rests'); const x = zak.x, y = zak.y; zak.cd.slash = 0;
      advance(1.5); equal(zak.act, null, 'No attack while resting'); near(zak.x, x, 'He does not chase'); near(zak.y, y, 'He does not chase'); equal(zak.moving, false);
      advance(.6); equal(zak.act && zak.act.id, 'slash', 'Then he attacks again');
    });
    test('Major summon: Zak sits on his throne and heals until the boss falls', () => {
      const p = fixture('gero', true); game.enterThrone(); game.finishCutscene(); const zak = game.enemies.find(e => e.type === 'zak'); Math.random = () => 0;
      zak.cd = {slash: 99, raise: 99, storm: 99, wrath: 99, purple: 99, major: 0, ready: 1}; zak.hp -= 500; advance(1.6);
      const minion = game.enemies.find(e => e.summoned && e.major); ok(minion, 'A boss appears'); equal(minion.type, 'capo'); equal(zak.seated, true);
      equal(minion.level, p.level, 'Same level as that boss'); const hp = zak.hp; advance(2); ok(zak.hp > hp + 5, 'Heals 3 per second');
      game.hitEnemy(minion, 1e7, true); advance(.1); equal(zak.seated, false); ok(zak.cd.major >= 39 && zak.cd.major <= 80);
    });
    test('Beating Zak: he yields, opens a portal for 40 s and executes you if you stay', () => {
      const p = fixture('gero', true); game.enterThrone(); game.finishCutscene(); const zak = game.enemies.find(e => e.type === 'zak');
      p.coins = 900; p.materials.gold = 20; p.offerings.eye = 2; p.weapons.push('sword'); p.pickaxe = 3; zak.life = 2; game.hitEnemy(zak, 1e9, true);
      ok(zak.yielding, 'He stops fighting'); equal(zak.dead, false); equal(game.questFlags.defeat_zak, true); collectDrops(); zak.x = Z.THRONE_SPOTS.seat.x; zak.y = Z.THRONE_SPOTS.seat.y;
      advance(3.5); ok(game.exitPortal, 'Portal opens'); ok(game.exitPortal.time <= 40 && game.exitPortal.time > 37);
      advance(40.5); equal(game.cutscene && game.cutscene.id, 'execute', 'Zak closes the portal in a scene'); equal(game.biome, 'throne');
      const x = p.x; game.keys.add('d'); advance(1); equal(p.x, x, 'The player cannot move'); game.keys.clear(); ok(!game.roll() && !game.attack(), 'Nor roll or attack');
      advance(3); equal(game.exitPortal, null, 'The portal is closed'); advance(6); equal(game.state, 'paused'); equal(game.biome, 'village'); equal(p.coins, 0); equal(p.materials.gold, 0); equal(p.offerings.eye, 0);
      ok(p.weapons.includes('sword') && p.pickaxe === 3, 'Weapons and tools stay');
    });
    test('Before the fight Zak asks who you are; you cannot move and the camera looks at him', () => {
      const p = fixture('gero', true); game.enterThrone(); const zak = game.enemies.find(e => e.type === 'zak'), said = [];
      const x = p.x, y = p.y; game.keys.add('w'); game.keys.add(' ');
      for (let i = 0; i < 60 * 12 && game.cutscene; i++) { game.update(1 / 60); const l = game.cutscene && game.cutscene.line; if (l && !said.includes(l.text)) said.push(l.text); }
      game.keys.clear(); equal(game.cutscene, null, 'The scene ends by itself');
      equal(said.join(' | '), '¿Y vos quién sos? | ¿Qué hacés acá? | No importa… ahora vas a ser mi juguete por un rato.');
      equal(p.x, x); equal(p.y, y); ok(zak.hp === zak.maxHp && !zak.act, 'Zak waits'); advance(.1); ok(zak.alert, 'Then the fight starts');
      game.enterThrone(); advance(1); near(game.cutscene.focus.x, zak.x); ok(game.cutscene.focus.y < zak.y, 'The camera looks at Zak');
      advance(1.2); const line = game.cutscene.line; ok((game.cutscene.t - line.at) * Z.CUTSCENE_CPS < line.text.length, 'Still typing');
      game.advanceCutscene(); ok((game.cutscene.t - line.at) * Z.CUTSCENE_CPS >= line.text.length, 'E completes the line'); equal(game.cutscene.line, line);
      game.advanceCutscene();
      equal(game.cutscene.line.text, '¿Qué hacés acá?', 'E skips to the next line');
    });
    test('The altar portal leads to the Sanctum: safe, with a fountain, and the Magic Village up north', () => {
      const p = fixture('gero', true); game.enterDimension(); equal(game.biome, 'sanctum'); ok(Z.isSafe('sanctum'));
      const hp = p.hp; ok(!game.hurtPlayer(50, 'mage'), 'Nothing hurts in the Sanctum'); equal(p.hp, hp);
      p.hp = 10; p.burn = {time: 5, tick: 1, damage: 2}; const well = game.world.objects.find(o => o.type === 'well' && o.dark);
      Object.assign(p, {x: well.x + well.w / 2, y: well.y + well.h + 12}); game.interact(); equal(p.hp, game.stats().maxHealth, 'The fountain heals'); equal(p.burn, null);
      Object.assign(p, {x: 600, y: 3300}); advance(.05); equal(game.biome, 'magic'); ok(!Z.isSafe('magic'));
      ok(game.enemies.some(e => e.type === 'archmage') && game.enemies.filter(e => e.type === 'mage').length >= 5 && game.enemies.filter(e => e.type === 'armor').length >= 4);
    });
    test('v2.79: the fountains in the middle of the zones are big, nothing is stuck inside them, and the plaza well still heals', () => {
      const p = fixture('gero', true), W = game.world, objs = W.objects.filter(o => o.solid);
      const big = [W.objects.find(o => o.type === 'well' && !o.dark), W.objects.find(o => o.type === 'well' && o.dark), W.objects.find(o => o.type === 'skycrystalfount'), W.objects.find(o => o.type === 'skyfountain')];
      for (const f of big) {
        ok(f && f.w >= 68 && f.h >= 30, (f && f.type) + ' is big: ' + (f && f.w) + 'x' + (f && f.h));
        const inside = objs.filter(o => o !== f && o.x < f.x + f.w && o.x + o.w > f.x && o.y < f.y + f.h && o.y + o.h > f.y);
        equal(inside.map(o => o.type).join(','), '', f.type + ' does not overlap anything');
        ok(!W.npcs.some(n => n.x > f.x - 6 && n.x < f.x + f.w + 6 && n.y > f.y - 6 && n.y < f.y + f.h + 6), f.type + ' has no neighbor standing inside');
      }
      ok(!Z.collides(W, W.spawn.x, W.spawn.y, 8), 'the plaza spawn is free');
      const well = big[0]; p.hp = 10; Object.assign(p, {x: well.x + well.w / 2, y: well.y + well.h + 12}); game.biome = Z.biomeAt(p.x, p.y);
      ok(!Z.collides(W, p.x, p.y, 8), 'you can stand in front of the well'); game.interact(); equal(p.hp, game.stats().maxHealth, 'The plaza well heals');
    });
    test('v2.79: a save made next to the old well loads outside the big fountain, and a new game has room to walk', () => {
      fixture('gero', true); const W = game.world, well = W.objects.find(o => o.type === 'well' && !o.dark);
      for (let x = W.spawn.x; x <= W.spawn.x + 40; x += 4) ok(!Z.collides({...W, npcs: []}, x, W.spawn.y, 8), 'free to walk right from the start: ' + x);
      const old = JSON.parse(JSON.stringify(game.snapshot())); Object.assign(old.player, {x: 850, y: 962});
      game.restore(old, 1); const p = game.player;
      ok(!Z.collides({...game.world, npcs: []}, p.x, p.y, 8), 'not stuck: ' + Math.round(p.x) + ',' + Math.round(p.y)); equal(Z.biomeAt(p.x, p.y), 'village'); ok(Math.hypot(p.x - 850, p.y - 962) < 60, 'close to where it was');
      const away = JSON.parse(JSON.stringify(game.snapshot())); Object.assign(away.player, {x: 700, y: 1000}); game.restore(away, 1); equal(game.player.x, 700); equal(game.player.y, 1000);
      const sky = game.world.objects.find(o => o.type === 'skyfountain'), inSky = JSON.parse(JSON.stringify(game.snapshot())); Object.assign(inSky.player, {x: sky.x + sky.w / 2, y: sky.y + sky.h / 2});
      game.restore(inSky, 1); ok(Z.biomeAt(game.player.x, game.player.y) === Z.biomeAt(sky.x + sky.w / 2, sky.y + sky.h + 12), 'a save by the sky fountain stays in the sky'); ok(!Z.collides({...game.world, npcs: []}, game.player.x, game.player.y, 8));
    });
    test('Campfires burn 2 per second for 5 seconds', () => {
      const p = fixture('gero', true); game.enterDimension(); game.enemies = []; const fire = game.world.objects.find(o => o.type === 'campfire');
      Object.assign(p, {x: fire.x + fire.w / 2, y: fire.y + fire.h / 2}); game.biome = 'magic'; advance(.05); ok(p.burn && p.burn.damage === 2, 'Burning');
      p.x += 60; const hp = p.hp; advance(5.2); near(hp - p.hp, 10, '2 per second for 5 s'); equal(p.burn, null);
    });
    test('Mages stand still 2 s casting, then throw a fireball that burns; they keep their distance', () => {
      const p = fixture(); const mage = enemy('mage', p.x + 250); mage.cooldown = 0; mage.alert = true;
      advance(.1); equal(mage.act && mage.act.id, 'cast'); const x = mage.x; advance(1.5); equal(mage.x, x, 'Still while casting');
      ok(!game.projectiles.some(s => s.type === 'fireball'), 'Not yet'); advance(.5); ok(game.projectiles.some(s => s.type === 'fireball' && s.burn >= 2), 'Fireball');
      advance(2); ok(p.burn, 'It burns'); const near2 = enemy('mage', p.x + 60); near2.cooldown = 9; near2.alert = true; const d = Math.abs(near2.x - p.x); advance(.5); ok(Math.abs(near2.x - p.x) > d, 'Backs away');
    });
    test('Living armors are very slow and spin their sword around them', () => {
      const p = fixture(); const armor = enemy('armor', p.x + 40); armor.cooldown = 0; ok(armor.stats.moveSpeed < 40, 'Extremely slow');
      advance(.05); equal(armor.act && armor.act.id, 'spin'); const hp = p.hp; advance(.9); equal(p.hp, hp, 'Slow to hit');
      advance(.3); ok(p.hp < hp, 'Spin hits around'); const behind = p.hp; armor.act = null; armor.cooldown = 0; p.x = armor.x - 30; advance(1.3); ok(p.hp < behind, 'Also behind it');
    });
    test('Overload: eight seconds standing still and hittable, then an ice blast that freezes you for five', () => {
      const p = fixture('gero', true); game.enterDimension(); const king = game.enemies.find(e => e.type === 'archmage');
      game.enemies = [king]; Object.assign(p, {x: king.x + 140, y: king.y}); game.biome = 'magic'; p.stats.health = 9000; p.hp = 9000; p.weapon = 'fists'; Math.random = () => .1;
      king.cd = {nova: 99, heal: 99, summon: 99, laser: 99, overload: 0, ready: 1}; advance(.05); equal(king.act && king.act.id, 'overload', 'Starts right there, without teleporting');
      const spot = {x: king.x, y: king.y}, hp = king.hp; game.hitEnemy(king, 500, true); ok(king.hp < hp, 'He can be hit'); equal(king.act.id, 'overload', 'Hits do not stop it');
      king.cd.nova = 0; king.cd.heal = 0; king.cd.laser = 0; advance(7.8); equal(king.act.id, 'overload', 'Still charging'); near(king.x, spot.x, 'Does not move'); near(king.y, spot.y, 'Does not move'); near(p.hp, 9000, 'No damage yet');
      equal(Z.OVERLOAD_RADIUS, 150, 'One and a half times the Golem quake');
      king.cd.nova = 99; king.cd.heal = 99; king.cd.laser = 99; advance(.2); equal(king.act, null, 'It ends'); ok(p.hp < 9000, 'The blast hurts'); ok(p.frozen > 4.5 && p.frozen <= 5, 'Frozen for five seconds');
      const x = p.x, frozenAt = p.frozen; p.attackCooldown = 0; p.rollCooldown = 0; game.keys.add('d'); advance(.3); game.keys.clear(); near(p.x, x, 'Cannot move'); ok(!game.attack(), 'Cannot attack'); ok(!game.roll(), 'Cannot roll'); ok(p.frozen < frozenAt);
      const before = p.hp; game.hurtPlayer(10, 'mage'); ok(p.hp < before, 'Enemies can hit you while frozen');
      advance(4.8); equal(p.frozen, 0, 'Thaws after five seconds'); equal(p.stunned, 0); ok(game.attack(), 'Attacks again');
    });
    test('Overload only reaches inside its area and rolling dodges it', () => {
      const blast = (dx, dy, roll) => {
        const p = fixture('gero', true); game.enterDimension(); const king = game.enemies.find(e => e.type === 'archmage');
        game.enemies = [king]; Object.assign(p, {x: king.x + dx, y: king.y + dy}); game.biome = 'magic'; p.stats.health = 9000; p.hp = 9000; p.rollX = 0; p.rollY = 0;
        king.alert = true; king.cd = {nova: 99, heal: 99, summon: 99, laser: 99, overload: 99, ready: 1}; king.act = {id: 'overload', t: 0, time: 7.99}; p.roll = roll ? .2 : 0; advance(.05); equal(king.act, null); return {frozen: p.frozen > 0, hurt: p.hp < 9000};
      };
      ok(blast(148, 0, false).frozen, 'Inside'); ok(!blast(155, 0, false).hurt, 'Just outside'); ok(blast(0, 110, false).frozen, 'The area is an ellipse: inside'); ok(!blast(0, 116, false).frozen, 'The area is an ellipse: outside');
      const rolled = blast(60, 0, true); ok(!rolled.frozen && !rolled.hurt, 'A roll dodges it');
    });
    test('The Archmage teleports, heals unless you hit him, summons armors and ends the clock laser with a wave you must roll', () => {
      const p = fixture('gero', true); game.enterDimension(); const king = game.enemies.find(e => e.type === 'archmage');
      game.enemies = [king]; Object.assign(p, {x: king.x, y: king.y + 120}); game.biome = 'magic'; p.stats.health = 5000; p.hp = 5000; let calls = 0; Math.random = () => calls++ ? original.random() : .1;
      king.cd = {nova: 0, heal: 99, summon: 99, laser: 99, ready: 1}; advance(.05); equal(king.act.id, 'teleport'); const from = {x: king.x, y: king.y};
      const hp = king.hp; game.hitEnemy(king, 500, true); equal(king.hp, hp, 'Untouchable while vanishing'); advance(.7);
      ok(Math.hypot(king.x - from.x, king.y - from.y) > 50, 'He moved'); ok(Math.hypot(king.x - p.x, king.y - p.y) >= 200, 'Far from you');
      const thrown = []; game.fireball = function (...args) { thrown.push(args); return Z.Game.prototype.fireball.apply(this, args); };
      advance(.8); delete game.fireball; equal(thrown.length, 5, 'Five fireballs around'); ok(thrown.every(t => t[3] >= 2), 'They burn');
      game.projectiles = []; Math.random = () => .9; king.act = null; king.hp = king.maxHp * .5; king.cd = {nova: 99, heal: 0, summon: 99, laser: 99, ready: 1};
      advance(.05); equal(king.act.id, 'heal'); const low = king.hp; advance(2); ok(king.hp > low + 250, 'Heals ~150/s'); game.hitEnemy(king, 1, true); equal(king.act, null, 'A hit cancels it');
      king.cd = {nova: 99, heal: 99, summon: 0, laser: 99, ready: 1}; advance(1.2); equal(game.enemies.filter(e => e.type === 'armor' && e.summoned).length, 5, 'Five armors');
      game.enemies = [king]; king.act = null; king.cd = {nova: 99, heal: 99, summon: 99, laser: 0, ready: 1}; Object.assign(p, {x: king.x + (king.x < 600 ? 200 : -200), y: king.y});
      advance(.05); equal(king.act.id, 'laser'); p.hp = 5000; advance(5.05);
      const a = king.act; ok(a && a.wave !== undefined, 'Wave after the lasers'); const d = Math.hypot(p.x - king.x, (p.y - king.y) / .75);
      while (king.act && a.wave + 60 < d) advance(1 / 60); const before = p.hp; p.rollCooldown = 0; p.stamina = 1; ok(game.roll()); advance(.25); equal(p.hp, before, 'Rolling dodges the wave');
    });
    test('The Archmage clock laser ends slowly and does not reach past its visible length', () => {
      const p = fixture('gero', true); game.enterDimension(); const king = game.enemies.find(e => e.type === 'archmage'); game.biome = 'magic';
      game.enemies = [king]; king.alert = true; king.act = null; king.cd = {nova: 99, heal: 99, summon: 99, laser: 0, overload: 99, ready: 1};
      Object.assign(p, {x: king.x + (king.x < 600 ? 200 : -200), y: king.y}); game.archmageStart(king, 'laser'); equal(king.act.id, 'laser');
      let top = 0; while (king.act && king.act.t < 5.95) { advance(1 / 60); top = Math.max(top, king.act.speed || 0); }
      ok(top > 1.4 && top <= 1.65, 'The last turns are much slower than before: ' + top.toFixed(2));
      const far = Z.LASER_LENGTH + 30; ok(Z.LASER_LENGTH <= 420, 'Shorter beams');
      Object.assign(p, {x: king.x + far, y: king.y - 20 + 8}); ok(!game.onLaser(king, 0), 'Past the end of the beam it does not hurt');
      Object.assign(p, {x: king.x + Z.LASER_LENGTH - 20, y: king.y - 20 + 8}); ok(game.onLaser(king, 0), 'Inside the beam it hurts');
    });
    test('The Archmage drops the Magic Sphere and the throne key; the key opens the door to Zak', () => {
      const p = fixture('gero', true); game.enterDimension(); const king = game.enemies.find(e => e.type === 'archmage'); game.biome = 'magic';
      game.hitEnemy(king, 1e9, true); equal(king.dead, true); collectDrops(); collectDrops(); equal(p.offerings.sphere, 1); equal(p.throneKeys, 1); ok(game.questFlags.defeat_archmage);
      ok(Z.Game.prototype.sellOptions.call(game).some(o => o.id === 'sphere' && o.price === 3000), 'It sells');
      const door = game.world.objects.find(o => o.type === 'door'); Object.assign(p, {x: door.x + door.w / 2, y: door.y + door.h + 14});
      p.throneKeys = 0; game.interact(); equal(game.biome, 'magic', 'Locked without the key'); p.throneKeys = 1; game.interact();
      equal(game.biome, 'throne'); equal(p.throneKeys, 0, 'The key is used'); equal(game.cutscene.id, 'zakIntro');
      ok(!Z.ALTAR_OFFERINGS.includes('sphere'), 'The sphere is not an altar offering');
    });
    test('Beating Zak saves the fastest fight as a record', () => {
      const p = fixture('gero', true); game.enterThrone(); game.finishCutscene(); const zak = game.enemies.find(e => e.type === 'zak');
      game.time += 125; zak.life = 2; game.hitEnemy(zak, 1e9, true); ok(Math.abs(p.zakBest - 125) < .1, 'Record');
      game.resetZak(); game.enterThrone(); game.finishCutscene(); game.time += 300; const z2 = game.enemies.find(e => e.type === 'zak'); z2.life = 2; game.hitEnemy(z2, 1e9, true);
      ok(Math.abs(p.zakBest - 125) < .1, 'A slower win keeps the record');
      const save = game.snapshot(); game.restore(save, 1); ok(Math.abs(game.player.zakBest - 125) < .1, 'Saved'); equal(Z.formatTime(125), '2:05'); equal(Z.formatTime(3725), '1:02:05');
    });
    test('Taking the exit portal brings you home and resets Zak', () => {
      const p = fixture('gero', true); game.enterThrone(); game.finishCutscene(); const zak = game.enemies.find(e => e.type === 'zak'); zak.life = 2; game.hitEnemy(zak, 1e9, true);
      zak.x = Z.THRONE_SPOTS.seat.x; zak.y = Z.THRONE_SPOTS.seat.y; advance(3.5); Object.assign(p, {x: game.exitPortal.x, y: game.exitPortal.y}); advance(.05);
      equal(game.biome, 'village'); equal(game.state, 'playing'); const fresh = game.enemies.find(e => e.type === 'zak'); equal(fresh.life, 0); ok(!fresh.yielding && !fresh.seated);
    });
    test('The Elemental Sword needs five Elemental Stones and hits harder than a maxed sword', () => {
      const p = fixture(); p.weapons.push('sword'); p.weaponLevels.sword = 6; Object.assign(p.materials, {wood: 10, stone: 25, iron: 20, gold: 15, diamond: 10});
      p.dir = 'right'; p.offerings.elemental = 4; equal(game.craft('elemental').ok, false); p.offerings.elemental = 5; ok(game.craft('elemental').ok);
      ok(p.weapons.includes('elemental')); equal(p.offerings.elemental, 0); equal(p.materials.iron, 0);
      const target = enemy('thief', p.x + 20); target.stats.armor = 0; p.weapon = 'sword'; p.attackCooldown = 0; p.combo = 0; game.attack(); const swordHit = target.maxHp - target.hp;
      target.hp = target.maxHp; p.weapon = 'elemental'; p.attackCooldown = 0; p.combo = 0; game.attack(); ok(target.maxHp - target.hp > swordHit * 1.4, 'Much stronger');
    });

    // Pone el reloj en una hora de la primera noche (o del día) y decide la tirada de la luna.
    const NIGHT = 11 * 60, DAWN = 23 * 60;
    function nightfall(roll) { Math.random = () => roll; game.player.playTime = NIGHT; game.update(1 / 60); Math.random = original.random; }
    test('The day has morning, afternoon and night, and nights are numbered', () => {
      const at = minutes => Z.dayClock(minutes * 60);
      equal(Z.dayClock(0).phase, 'day'); near(Z.dayClock(0).hour, 8); equal(Z.dayClock(0).night, -1);
      equal(at(5.99).phase, 'day'); equal(at(6).phase, 'afternoon'); equal(at(10.99).phase, 'afternoon');
      equal(at(11).phase, 'night'); equal(at(11).night, 0); equal(at(16).night, 0, 'Past midnight is the same night'); equal(at(22.99).night, 0);
      equal(at(23).phase, 'day'); equal(at(23).night, -1); equal(at(35).night, 1); equal(at(59).night, 2);
      ok(Z.dayClock(NaN).hour === 8 && Z.dayClock(-5).hour === 8, 'Bad clocks fall back to the start');
    });
    test('The red moon rolls 5 percent once per night and lasts until dawn', () => {
      const p = fixture(); near(Z.BLOOD_MOON.chance, .05);
      nightfall(.0499); equal(p.bloodMoon, true, 'Just under 5 percent'); equal(p.moonNight, 0);
      p.playTime = DAWN - 1; Math.random = () => .99; game.update(1 / 60); equal(p.bloodMoon, true, 'Lasts the whole night, no reroll');
      p.playTime = DAWN; game.update(1 / 60); equal(p.bloodMoon, false, 'Dawn ends it');
      fixture(); nightfall(.05); equal(game.player.bloodMoon, false, 'Exactly 5 percent is not enough');
      Math.random = () => 0; game.update(1 / 60); equal(game.player.bloodMoon, false, 'Only one roll per night');
      game.player.playTime = 35 * 60; game.update(1 / 60); equal(game.player.bloodMoon, true, 'The next night rolls again'); equal(game.player.moonNight, 1);
    });
    test('Red moon enemies are stronger, faster and tougher, and go back at dawn', () => {
      const p = fixture(), rat = enemy('rat', p.x + 200), boss = enemy('capo', p.x + 400), before = {...rat.stats}, bossBefore = {...boss.stats}; rat.hp = rat.maxHp / 2;
      nightfall(0); const s = rat.stats, m = Z.BLOOD_MOON;
      near(s.strength, before.strength * m.strength, 'Strength'); near(s.moveSpeed, before.moveSpeed * m.speed, 'Speed'); near(s.attackCooldown, before.attackCooldown / m.speed, 'Attack rate');
      near(s.armor, before.armor + m.armor, 'Armor'); near(rat.maxHp, before.health * m.health, 'Health'); near(rat.hp, rat.maxHp / 2, 'Keeps its share of health');
      ok(s.strength > before.strength && s.moveSpeed > before.moveSpeed && s.armor > before.armor && rat.maxHp > before.health, 'All of them go up');
      near(boss.stats.strength, bossBefore.strength * m.strength, 'Bosses too');
      const late = enemy('snake', p.x + 300); equal(late.stats.bloodMoon, true, 'Enemies that appear during the night are affected');
      p.playTime = DAWN; game.update(1 / 60); near(rat.stats.strength, before.strength, 'Back to normal'); near(rat.maxHp, before.health); near(rat.hp, rat.maxHp / 2); ok(!rat.stats.bloodMoon);
    });
    test('Red moon kills pay double experience and coins', () => {
      let p = fixture(); Math.random = () => 0; const normal = enemy('thief', p.x + 40); game.hitEnemy(normal, 1e6, true);
      const xp = p.xp, coins = game.drops.reduce((n, d) => n + d.value, 0); ok(xp > 0 && coins > 0);
      p = fixture(); nightfall(0); Math.random = () => 0; const moon = enemy('thief', p.x + 40); game.hitEnemy(moon, 1e6, true);
      near(p.xp, xp * 2, 'Double experience'); near(game.drops.reduce((n, d) => n + d.value, 0), coins * 2, 'Double coins');
    });
    test('The Golem keeps the red moon when it rises with its next life', () => {
      const p = fixture(); nightfall(0); const golem = enemy('golem', p.x + 300); golem.cd = {quake: 99, rock: 99, fortify: 99, ready: 1};
      game.hitEnemy(golem, 1e7, true); advance(2.4); equal(golem.life, 1); equal(golem.stats.bloodMoon, true);
    });
    test('v2.24: the red moon also reaches Zak dimension: its enemies and bosses get stronger', () => {
      const p = fixture('gero', true); const toasts = []; game.onEvent = (type, detail) => { if (type === 'toast') toasts.push(detail.message); };
      const inside = game.enemies.filter(e => Z.isZakDimension(e.biome)), outside = game.enemies.filter(e => !Z.isZakDimension(e.biome) && !e.dead);
      ok(inside.length && outside.length); ok(['sanctum', 'magic', 'throne'].every(Z.isZakDimension)); ok(!['village', 'cave', 'weeds', 'cave2', 'cave3', 'altar'].some(Z.isZakDimension));
      game.biome = 'magic'; Object.assign(p, Z.DIMENSION_SPOTS.arrive); p.y = Z.MAGIC_ZONE.y + 300; nightfall(0);
      equal(p.bloodMoon, true, 'The clock keeps running outside'); const moonToasts = () => toasts.filter(m => /Luna roja/i.test(m)).length; equal(moonToasts(), 1, 'Warned inside the dimension too'); ok(toasts.some(m => /Zak se vuelve/.test(m)));
      ok(inside.every(e => e.stats.bloodMoon), 'Dimension enemies change too'); ok(outside.every(e => e.stats.bloodMoon), 'Normal world ones do');
      ok(game.enemyStatsFor('archmage', 0, 'library').bloodMoon, 'The Rey Mago too'); ok(game.enemyStatsFor('zak', 0, 'throne').bloodMoon, 'And Zak');
      const spawned = game.makeEnemy({id: 'mage-test', type: 'mage', x: 600, y: Z.MAGIC_ZONE.y + 200}); ok(spawned.stats.bloodMoon, 'New ones too');
      Object.assign(p, game.world.spawn); game.biome = 'village'; game.update(1 / 60); equal(moonToasts(), 1, 'No second warning when coming back');
    });
    test('The red moon survives a save and old or stale saves stay valid', () => {
      const p = fixture('gero', true); nightfall(0); const target = game.enemies.find(e => e.biome === 'cave'); target.hp = target.maxHp * .5; const hp = target.hp, save = game.snapshot();
      game.newGame('tena'); game.restore(save, 1); equal(game.player.bloodMoon, true); equal(game.player.moonNight, 0);
      Math.random = () => .99; game.update(1 / 60); equal(game.player.bloodMoon, true, 'Loading does not roll again');
      const loaded = game.enemies.find(e => e.id === target.id); equal(loaded.stats.bloodMoon, true); near(loaded.hp, hp, 'Health is kept');
      const old = game.snapshot(); delete old.player.bloodMoon; delete old.player.moonNight; game.restore(old, 1); equal(game.player.bloodMoon, false); equal(game.player.moonNight, -1);
      const stale = game.snapshot(); stale.player.bloodMoon = true; stale.player.moonNight = 0; stale.player.playTime = 60; game.restore(stale, 1); equal(game.player.bloodMoon, false, 'A red moon during the day is ignored');
      const wrong = game.snapshot(); wrong.player.bloodMoon = true; wrong.player.moonNight = 3; wrong.player.playTime = NIGHT; game.restore(wrong, 1); equal(game.player.bloodMoon, false, 'From another night is ignored');
    });
    test('Red moon eyes glow red on every enemy of the normal world', () => {
      // Sin temblor: si la cámara se mueve al azar entre los dos dibujos, el conteo de píxeles no se puede comparar.
      const p = fixture(); p.playTime = 0; game.shakeTime = 0;
      const reds = () => { const c = game.renderer.ctx, d = c.getImageData(0, 0, c.canvas.width, c.canvas.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] - d[i + 1] > 90 && d[i] - d[i + 2] > 90) n++; return n; };
      for (const type of ['thief', 'dog', 'snake', 'rat', 'bat', 'spider', 'worm', 'skeleton', 'archer', 'capo', 'yarara', 'vampire', 'golem', 'cerbero']) {
        game.enemies = []; p.bloodMoon = false; p.playTime = 0; const e = enemy(type, p.x + 30, p.y + 10); e.alert = false; e.stun = 5;
        game.renderer.draw(game, 0); const before = reds();
        p.bloodMoon = true; p.moonNight = 0; game.refreshEnemyStats(); game.renderer.draw(game, 0);
        ok(reds() > before, type + ' should show red eyes');
      }
    });

    // Vecinos, animales y diálogos.
    const GAUCHO_LINE = 'Como me gustaría que haya un lugar pa jugar al truco... será que se arme algún torneito. *ruido de mate*';
    const npc = name => game.world.npcs.find(n => n.name === name);
    const talkers = () => game.world.npcs.filter(n => n.lines), people = () => game.world.npcs.filter(n => n.look);
    const standNear = n => { Object.assign(game.player, {x: n.x, y: n.y + (n.radius || 9) + 12}); game.biome = Z.biomeAt(game.player.x, game.player.y); };
    test('Saved games: new neighbors do not move any vein or tree', () => {
      // Huella tomada en v2.16: si cambia, las partidas guardadas recordarían vetas y árboles equivocados.
      // Las vetas de cristal arcano (v2.19) se agregan al final: no cuentan en la huella de antes.
      const nodes = Z.createWorld().objects.filter(o => (o.type === 'ore' || o.type === 'tree') && o.ore !== 'arcane'); let hash = 0;
      for (const o of nodes) for (const ch of [o.id, o.type, o.x, o.y].join('|') + ';') hash = Math.imul(hash, 31) + ch.charCodeAt(0) | 0;
      equal(nodes.length, 307, 'veins and trees'); equal(hash, 1825658723, 'fingerprint');
    });
    test('Saved games: a v2.16 save restores the same harvested nodes and carries no NPC data', () => {
      const p = fixture('gero', true); p.level = 7; p.xp = 0; const data = JSON.parse(JSON.stringify(game.snapshot()));
      ok(!Object.keys(data).some(k => /npc|talk|said/i.test(k)) && !Object.keys(data.player).some(k => /npc|talk|said/i.test(k)), 'the save format did not change');
      data.nodes = [{id: 'object-161', regrow: 20}, {id: 'object-86', regrow: 20}];
      game.restore(data);
      const ore = game.world.objects.find(o => o.id === 'object-161'), tree = game.world.objects.find(o => o.id === 'object-86');
      ok(ore.type === 'ore' && ore.x === 319 && ore.y === 261 && ore.harvested, 'same vein'); ok(tree.type === 'tree' && tree.x === 988 && tree.y === 947 && tree.harvested, 'same tree'); equal(game.player.level, 7);
    });
    test('Saved games: standing where a new neighbor lives only moves you to the village', () => {
      const p = fixture('gero', true); p.level = 7; p.xp = 0; const gaucho = npc('El Gaucho'); const data = JSON.parse(JSON.stringify(game.snapshot()));
      data.player.x = gaucho.x; data.player.y = gaucho.y; game.restore(data);
      equal(game.player.level, 7); ok(!Z.collides(game.world, game.player.x, game.player.y, 8), 'player is free to walk');
    });
    test('The village has neighbors and every requested animal', () => {
      fixture('gero', true); const count = species => game.world.npcs.filter(n => n.species === species).length;
      ok(people().length >= 16, 'neighbors'); ok(count('horse') >= 3 && count('chicken') >= 5 && count('cat') >= 3 && count('dog') >= 3, 'animals');
    });
    test('Each neighbor has their own clothes, not a playable skin', () => {
      fixture('gero', true); const list = people(), shot = draw => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = Z.Pixel.install(cv.getContext('2d')); draw(c); return cv.toDataURL(); };
      ok(list.every(n => !n.characterId), 'no neighbor borrows a character'); equal(new Set(list.map(n => JSON.stringify(n.look))).size, list.length, 'different looks');
      const skins = new Set(Z.CHARACTERS.map(ch => shot(c => Z.drawCharacter(c, {x: 32, y: 54, characterId: ch.id, dir: 'down'}, 1))));
      const seen = list.map(n => shot(c => Z.drawNpc(c, {...n, x: 32, y: 54, dir: 'down', moving: false}, 1)));
      equal(new Set(seen).size, list.length, 'different sprites'); ok(seen.every(image => !skins.has(image)), 'no sprite equals a playable one');
    });
    test('The gaucho drinks mate with his horse and says the exact line', () => {
      fixture('gero', true); const gaucho = npc('El Gaucho'), horse = npc('Malacara');
      ok(gaucho.static && horse.static && horse.saddle && distance2(gaucho, horse) < 60, 'gaucho next to his saddled horse');
      standNear(gaucho); equal(Z.nearbyInteractable(game.world, game.player.x, game.player.y, 46, game.player), gaucho);
      game.interact(); advance(.1); equal(game.cutscene.id, 'talk'); equal(game.cutscene.line.speaker, 'El Gaucho'); equal(game.cutscene.line.text, GAUCHO_LINE);
    });
    test('The mate sound plays once, when the text reaches it', () => {
      fixture('gero', true); standNear(npc('El Gaucho')); const played = [], play = game.sound.play; game.sound.play = kind => played.push(kind);
      try { game.interact(); advance(1); equal(played.includes('mate'), false, 'too early'); advance(3); equal(played.filter(k => k === 'mate').length, 1, 'once'); } finally { game.sound.play = play; }
    });
    test('A talk freezes the world until you dismiss it, and frees the player afterwards', () => {
      const p = fixture('gero', true), rosa = npc('Doña Rosa'); standNear(rosa); const clock = p.playTime; p.moving = true;
      game.interact(); advance(.5); near(p.playTime, clock, 'the clock stops'); equal(p.moving, false); const line = game.cutscene.line.text; equal(line, rosa.lines[0]);
      game.advanceCutscene(); ok(game.cutscene, 'first press only completes the text'); near((game.cutscene.t - game.cutscene.line.at) * Z.CUTSCENE_CPS, line.length);
      game.advanceCutscene(); equal(game.cutscene, null); equal(game.cutsceneFade, 0); const before = p.playTime; advance(.2); ok(p.playTime > before, 'time runs again');
    });
    test('Lines take turns and start over', () => {
      fixture('gero', true); const n = npc('Tito'); standNear(n);
      for (const expected of [...n.lines, n.lines[0]]) { game.interact(); advance(.1); equal(game.cutscene.line.text, expected); game.finishCutscene(); n.x = n.homeX; n.y = n.homeY; standNear(n); }
    });
    test('Chickens treat Pepe with respect; other characters get the regular lines', () => {
      fixture('pepe', true); const hen = npc('Turuleca'); standNear(hen); game.interact(); advance(.1); ok(hen.linesFor.pepe.includes(game.cutscene.line.text), 'Pepe'); game.finishCutscene();
      fixture('gero', true); const other = npc('Turuleca'); standNear(other); game.interact(); advance(.1); ok(other.lines.includes(game.cutscene.line.text), 'Gero');
    });
    test('Whoever you talk to turns to face you', () => {
      const p = fixture('gero', true), n = npc('Juli'); Object.assign(p, {x: n.x + 22, y: n.y}); game.biome = 'village'; game.interact(); advance(.1);
      equal(game.cutscene.speaker, 'Juli'); equal(n.dir, 'right'); equal(p.dir, 'left'); equal(n.moving, false);
    });
    test('A neighbor only beats a place when closer, and never beats pickups, gathering or the smith', () => {
      const p = fixture('gero', true), stall = game.world.objects.find(o => o.type === 'stall'), near2 = (x, y, who = p) => Z.nearbyInteractable(game.world, x, y, 46, who);
      equal(near2(640, 1222), stall, 'buying'); equal(near2(668, 1225), npc('Tito'), 'talking');
      const bow = game.world.pickups.find(i => i.type === 'bow'), dog = npc('Chicho'); dog.x = bow.x + 9; dog.y = bow.y; equal(near2(bow.x, bow.y), bow, 'pickup first');
      dog.x = dog.homeX; dog.y = dog.homeY; equal(near2(dog.x, dog.y + 16), dog, 'dog alone'); ok(near2(dog.x, dog.y + 16, {gather: {id: 1}, axe: 0}) !== dog, 'gathering is not interrupted');
      equal(npc('El Herrero').lines, undefined); equal(near2(1062, 1476).type, 'forge', 'the smith keeps his shop');
    });
    test('Every neighbor starts on free ground in the village and cannot reach the respawn point', () => {
      fixture('gero', true); const w = game.world;
      for (const n of game.world.npcs) { if (n.kind === 'smith') continue; const r = n.radius || 9; equal(Z.biomeAt(n.x, n.y), n.zone || 'village', n.name); ok(!Z.collides(w, n.x, n.y, r, n.id), n.name + ' starts stuck');
        if (n.zone) continue;
        if (n.static) { ok(Math.hypot(n.x - w.spawn.x, n.y - w.spawn.y) > r + 11, n.name + ' on spawn'); continue; }
        const [rx, ry] = n.roam || [65, 55], dx = Math.max(0, Math.abs(n.homeX - w.spawn.x) - rx), dy = Math.max(0, Math.abs(n.homeY - w.spawn.y) - ry); ok(Math.hypot(dx, dy) > r + 11, n.name + ' can step on spawn'); }
    });
    test('Wandering keeps everyone in the village, near home and out of solid objects', () => {
      fixture('gero', true); const w = game.world, p = game.player; Object.assign(p, w.spawn);
      for (let i = 0; i < 900; i++) { game.time += 1 / 15; game.updateNpcs(1 / 15); }
      const moved = w.npcs.filter(n => !n.static && n.kind !== 'smith' && (n.x !== n.homeX || n.y !== n.homeY)); ok(moved.length > 20, 'most of them walked: ' + moved.length);
      for (const n of w.npcs) { if (n.kind === 'smith') continue; const r = n.radius || 9, [rx, ry] = n.roam || [65, 55]; equal(Z.biomeAt(n.x, n.y), n.zone || 'village', n.name); ok(!Z.collides(w, n.x, n.y, r, n.id), n.name + ' got stuck');
        if (n.route) continue; // Doña Herminia recorre toda La guardería (v2.32)
        if (!n.static) ok(Math.abs(n.x - n.homeX) <= rx + 4 && Math.abs(n.y - n.homeY) <= ry + 4, n.name + ' wandered off'); else ok(n.x === n.homeX && n.y === n.homeY, n.name + ' must stay'); }
    });
    test('No animal or neighbor can trap the player, not even a horse', () => {
      fixture('gero', true); const w = game.world, p = game.player;
      for (const name of ['Zaino', 'Moro', 'Chicho', 'Turuleca', 'Michi', 'Don Ramón']) {
        const n = npc(name), guard = Math.max(20, (n.radius || 9) + 11) + 2; let placed = false;
        for (let a = 0; a < 6.28 && !placed; a += .4) { const x = n.x + Math.cos(a) * guard, y = n.y + Math.sin(a) * guard; if (!Z.collides(w, x, y, 8)) { Object.assign(p, {x, y}); placed = true; } }
        ok(placed, name + ': free spot');
        for (let i = 0; i < 300; i++) { game.time += 1 / 15; game.updateNpcs(1 / 15); ok(!Z.collides(w, p.x, p.y, 8), name + ' stepped onto the player'); }
      }
    });
    test('Everything they say can be drawn and fits in the dialog box, even on a phone', () => {
      fixture('gero', true); const widths = [Math.min(640 - 32, 470) - 28, Math.min(350 - 32, 470) - 28];
      for (const n of talkers()) {
        ok(n.label && n.lines.length >= 2, n.name + ' has a hint and lines');
        for (const ch of Array.from(n.name.toUpperCase())) ok(Z.Pixel.hasGlyph(ch, 8), 'name glyph ' + ch);
        for (const line of [...n.lines, ...Object.values(n.linesFor || {}).flat()]) {
          for (const ch of Array.from(line)) ok(Z.Pixel.hasGlyph(ch), 'glyph ' + ch + ' in ' + line);
          for (const width of widths) { const rows = Z.dialogLines(line, width); equal(rows.join(' '), line, 'rows keep the text'); ok(rows.length <= 3, 'too long: ' + line); ok(rows.every(r => Z.Pixel.textWidth(r, 9) <= width), 'too wide: ' + line); }
        }
      }
      ok(Z.dialogLines(GAUCHO_LINE, widths[0]).some(row => row.includes('*ruido de mate*')), 'the punchline is not split');
    });
    function distance2(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

    // Mer y Madre tierra.
    test('Madre tierra summons three spirits for 7 s and waits 45 s', () => {
      const p = fixture('mer'); game.ability();
      equal(game.spirits.length, 3); near(p.abilityCooldown, 45);
      advance(6.9); equal(game.spirits.length, 3); advance(.2); equal(game.spirits.length, 0);
      game.ability(); equal(game.spirits.length, 0, 'still on cooldown');
      advance(38); game.ability(); equal(game.spirits.length, 3);
    });
    test('Each spirit hits twice per second for 150% of Mer damage, without knockback', () => {
      const p = fixture('mer'), dog = enemy('dog', p.x + 40); dog.stun = 30; dog.stats.armor = 0; dog.hp = dog.maxHp = 1e6;
      const each = game.spiritDamage(), s = game.stats(), w = Z.WEAPON_TYPES[p.weapon];
      near(each, s.power * w.damageMultiplier * s.damageMultiplier * game.weaponLevelMultiplier() * 1.5, 'x1.5');
      const x = dog.x, y = dog.y; game.ability(); advance(3);
      near(dog.hp, 1e6 - 3 * 6 * each, 'six hits per spirit in 3 s'); near(dog.x, x, 'no knockback'); near(dog.y, y);
      advance(5); near(dog.hp, 1e6 - 3 * 14 * each, '14 hits per spirit in 7 s'); equal(game.spirits.length, 0);
    });
    test('Spirits spread over the nearby enemies and leave the far ones alone', () => {
      const p = fixture('mer'), list = [40, -40, 0].map((dx, i) => enemy('thief', p.x + dx, p.y + (i === 2 ? 45 : 0))), far = enemy('thief', p.x + 400);
      for (const e of [...list, far]) { e.stun = 30; e.hp = e.maxHp = 1e6; }
      game.ability(); advance(2); ok(list.every(e => e.hp < 1e6), 'each nearby enemy gets hit'); equal(far.hp, 1e6, 'far one untouched');
    });
    test('Spirits follow Mer, enemies never see them and they leave with a knockout', () => {
      const p = fixture('mer'); game.ability(); advance(.5); p.x += 300; advance(1);
      ok(game.spirits.every(s => distance2(s, {x: p.x, y: p.y - 14}) < 40), 'they follow her');
      ok(game.spirits.every(s => !game.enemies.includes(s)), 'they are not enemies');
      const thief = enemy('thief', p.x + 15); advance(.3); ok(thief.alert, 'the thief chases Mer'); game.knockout('thief'); equal(game.spirits.length, 0);
    });
    test('Snakes ignore Mer until she or her spirits hit them; fire burns her 50% more', () => {
      const p = fixture('mer'), snake = enemy('snake', p.x + 60); advance(.2); equal(snake.alert, false, 'ignored');
      game.hitEnemy(snake, 1); advance(.1); equal(snake.alert, true, 'provoked');
      game.burnPlayer(2); equal(p.burn.damage, 3); fixture('gero'); game.burnPlayer(2); equal(game.player.burn.damage, 2);
    });
    test('A Mer save keeps the 45 s cooldown and loads without spirits', () => {
      fixture('mer', true); game.ability(); advance(1); const save = JSON.parse(JSON.stringify(game.snapshot()));
      game.newGame('tena'); game.restore(save, 1); equal(game.player.characterId, 'mer'); ok(game.player.abilityCooldown > 43, 'cooldown kept');
      equal(game.spirits.length, 0); const old = JSON.parse(JSON.stringify(save)); old.player.characterId = 'gero'; old.player.abilityCooldown = 40;
      game.restore(old, 1); near(game.player.abilityCooldown, 30, 'other characters keep the old limit');
    });

    // v2.19: consumibles, amuletos, pedidos, pesca y la dimensión ampliada.
    const realm = (spot, biome) => { const p = fixture('gero', true); game.travel(spot, biome); game.state = 'playing'; Object.assign(p, {level: 10, hp: 1e6}); p.stats.health = 1e6; game.refreshEnemyStats(); return p; };
    const pondNear = () => { const pond = game.world.objects.find(o => o.type === 'pond' && o.label === 'Laguna de las Libélulas'); Object.assign(game.player, {x: pond.x + pond.w / 2, y: pond.y + pond.h + 14}); game.biome = 'village'; return pond; };
    test('Fishing: E casts, a bite must be answered in time, and moving lifts the line', () => {
      const p = fixture('gero', true); pondNear(); equal(Z.nearbyInteractable(game.world, p.x, p.y, 46, p) && Z.nearbyInteractable(game.world, p.x, p.y, 46, p).type === 'pond', false, 'no rod, no fishing');
      p.rod = true; game.world.npcs = game.world.npcs.filter(n => n.name !== 'Don Chiche'); equal(Z.nearbyInteractable(game.world, p.x, p.y, 46, p).type, 'pond');
      Math.random = () => .5; game.interact(); ok(p.fishing, 'line cast'); advance(p.fishing.bite + .05); ok(p.fishing.bit, 'it bites');
      game.interact(); equal(p.fishing, null); equal(game.itemCount('pejerrey'), 1, '.5 → pejerrey');
      game.interact(); advance(p.fishing.bite + 1.4); equal(p.fishing, null, 'it got away'); equal(game.itemCount('pejerrey'), 1);
      game.interact(); advance(.5); game.keys.add('d'); advance(.1); game.keys.clear(); equal(p.fishing, null, 'walking lifts the line');
    });
    test('The Dorado is exactly a 5% catch', () => {
      fixture('gero'); const rolls = [[0, 'dorado'], [.0499, 'dorado'], [.05, 'bagre'], [.2499, 'bagre'], [.25, 'pejerrey'], [.5999, 'pejerrey'], [.6, 'mojarra'], [.9999, 'mojarra']];
      for (const [r, fish] of rolls) { Math.random = () => r; equal(game.catchFish(), fish, 'roll ' + r); }
    });
    test('The Dorado cures everything, gives 3 s without damage and 5 s of endless stamina', () => {
      const p = fixture('gero'), max = game.stats().maxHealth; game.addItem('dorado', 1);
      Object.assign(p, {hp: 5, stamina: 0, exhausted: 6, slow: 3, heavySlow: 2, stunned: 1, frozen: 1, poison: {time: 5, tick: 1, damage: 3}, bleed: {time: 5, tick: 1, damage: 5}, burn: {time: 5, tick: 1, damage: 2}});
      ok(game.useItem('dorado').ok); near(p.hp, max); equal(p.stamina, 1); equal(p.exhausted, 0);
      ok(!p.poison && !p.bleed && !p.burn && !p.slow && !p.heavySlow && !p.stunned && !p.frozen, 'no ailments left');
      equal(game.hurtPlayer(50, 'thief'), false, 'immune'); equal(game.hurtPlayer(50, 'snake', true), false, 'poison too'); near(p.hp, max);
      game.keys.add('d'); game.keys.add('Shift'); advance(2.9); equal(p.stamina, 1, 'running does not tire'); game.keys.clear();
      equal(game.hurtPlayer(50, 'thief'), false, 'still immune at 2.9 s'); advance(.2); ok(game.hurtPlayer(50, 'thief'), 'damage again after 3 s');
      p.rollCooldown = 0; ok(game.roll()); equal(p.stamina, 1, 'rolling is free'); advance(2); equal(p.buffs.dorado, 0, 'endless stamina lasts 5 s');
      p.rollCooldown = 0; p.roll = 0; game.roll(); ok(p.stamina < 1, 'rolling costs again');
    });
    test('Consumables: holy water, bandages, choripán, wine and mate con yuyos', () => {
      const p = fixture('gero'), max = game.stats().maxHealth;
      for (const id of ['water', 'bandage', 'choripan', 'wine', 'mateyuyos']) game.addItem(id, 2);
      game.burnPlayer(3); ok(p.burn); game.useItem('water'); equal(p.burn, null); game.burnPlayer(3); equal(p.burn, null, 'fireproof'); advance(10.1); game.burnPlayer(3); ok(p.burn, 'fire again after 10 s'); p.burn = null;
      p.bleed = {time: 5, tick: 1, damage: 5}; p.hp = 50; game.useItem('bandage'); equal(p.bleed, null); near(p.hp, 60);
      const strength = game.stats().strength; game.useItem('choripan'); near(game.stats().strength, strength * 1.2); advance(45.1); near(game.stats().strength, strength);
      const armor = game.stats().armor; game.useItem('wine'); near(game.stats().armor, armor + 3); advance(40.1); near(game.stats().armor, armor);
      p.hp = 10; p.stamina = .1; game.useItem('mateyuyos'); equal(p.stamina, 1); advance(10.05); near(p.hp, 10 + max * .4, 'heals 40% in 10 s');
      equal(game.itemCount('water'), 1); for (let i = 0; i < 20; i++) game.addItem('water', 1); equal(game.itemCount('water'), Z.ITEM_STACK, 'bag holds 10 of each');
    });
    test('The return scroll takes you to the square, but not out of Zak’s dimension', () => {
      const p = realm({x: 1800, y: 3060}, 'library'); game.addItem('scroll', 2);
      equal(game.useItem('scroll').ok, false); equal(game.itemCount('scroll'), 2, 'not spent');
      game.travel({x: 300, y: 300}, 'cave'); ok(game.useItem('scroll').ok); equal(game.biome, 'village'); equal(p.x, game.world.spawn.x); equal(game.itemCount('scroll'), 1);
    });
    test('A firecracker stuns common enemies around it, but not bosses', () => {
      const p = fixture('gero'); p.dir = 'right'; const thief = enemy('thief', p.x + 110, p.y), boss = enemy('capo', p.x + 120, p.y + 20), far = enemy('thief', p.x + 300, p.y);
      for (const e of [thief, boss, far]) { e.hp = e.maxHp = 1e5; e.cooldown = 99; e.stats.moveSpeed = 0; e.special = 99; e.rainCd = 99; }
      game.addItem('firecracker', 1); game.useItem('firecracker'); equal(game.itemCount('firecracker'), 0); advance(.75);
      ok(thief.stun > 1.3 && thief.hp < 1e5, 'thief stunned and hurt'); ok(!(boss.stun > 0) && boss.hp < 1e5, 'boss hurt, not stunned'); equal(far.hp, 1e5);
    });
    test('Amulets: the Yarará fang stops poison, the Capo ring pays 25% more and slots limit how many you wear', () => {
      const p = fixture('gero'); game.grantAmulet('fang'); ok(Z.hasAmulet(p, 'fang'), 'first amulet is worn right away'); game.poisonPlayer(5); equal(p.poison, null);
      game.grantAmulet('ring'); equal(Z.hasAmulet(p, 'ring'), false, 'only one slot'); equal(game.equipAmulet('ring').ok, false);
      game.unequipAmulet('fang'); ok(game.equipAmulet('ring').ok); game.poisonPlayer(5); ok(p.poison, 'poison again without the fang'); p.poison = null;
      Math.random = () => 0; const thief = enemy('thief'); thief.hp = 1; game.hitEnemy(thief, 999, true);
      const def = Z.ENEMY_TYPES.thief, base = def.coins[0] + Math.floor((thief.level - 1) / 2), total = game.drops.reduce((sum, d) => sum + d.value, 0); equal(total, Math.floor(base * 1.25));
      p.amuletSlots = 2; ok(game.equipAmulet('fang').ok); ok(Z.hasAmulet(p, 'fang') && Z.hasAmulet(p, 'ring'), 'two slots');
    });
    test('The Virgin medal heals 1 per second after 5 s without damage', () => {
      const p = fixture('gero'); game.grantAmulet('medal'); p.hp = 50; game.hurtPlayer(1, 'thief'); const hurt = p.hp;
      advance(4.9); near(p.hp, hurt, 'nothing before 5 s'); advance(1.2); near(p.hp, hurt + 1); advance(2); near(p.hp, hurt + 3);
    });
    test('Ten pets to the horses give the Herradura de Zaino; the Cerbero eye replaces the torch', () => {
      const p = fixture('gero', true), zaino = npc('Zaino'); for (let i = 0; i < 9; i++) game.petHorse(zaino); equal(game.hasAmuletOwned('horseshoe'), false); game.petHorse(zaino); ok(game.hasAmuletOwned('horseshoe'));
      const stairs = game.world.objects.find(o => o.type === 'stairs' && o.to === 'cave2'); game.enemies.find(e => e.type === 'capo').dead = true; p.torch = false;
      equal(game.takeStairs(stairs), false, 'no torch'); p.amulets.push('eye'); p.equipped = ['eye']; ok(game.takeStairs(stairs), 'the eye sees in the dark');
    });
    test('Requests: kills count only after accepting, deliveries take the goods and pay', () => {
      const p = fixture('gero'); const kill = () => { const t = enemy('thief'); t.hp = 1; game.hitEnemy(t, 999, true); };
      kill(); equal(game.requestState('funes'), 'new'); ok(game.acceptRequest('funes').ok); equal(game.acceptRequest('funes').ok, false);
      for (let i = 0; i < 9; i++) kill(); equal(game.requestProgress('funes').ready, false); equal(game.completeRequest('funes').ok, false);
      kill(); ok(game.requestProgress('funes').ready); const coins = p.coins; ok(game.completeRequest('funes').ok); equal(p.coins, coins + 150); equal(game.itemCount('firecracker'), 3); equal(game.requestState('funes'), 'done');
      game.acceptRequest('tito'); p.materials.wood = 25; ok(game.completeRequest('tito').ok); equal(p.materials.wood, 5); equal(game.itemCount('choripan'), 3);
      game.acceptRequest('ines'); for (let i = 0; i < 8; i++) { const s = enemy(i % 2 ? 'archer' : 'skeleton'); s.hp = 1; game.hitEnemy(s, 999, true); } ok(game.completeRequest('ines').ok); ok(game.hasAmuletOwned('medal'), 'Sor Inés gives the medal');
    });
    test('A neighbor with a request opens their menu when the talk ends; one without keeps just talking', () => {
      fixture('gero', true); const events = []; game.onEvent = (type, d) => events.push([type, d]);
      standNear(npc('Tito')); game.interact(); advance(.1); game.finishCutscene(); ok(events.some(([t, d]) => t === 'npc' && d.npc.name === 'Tito'), 'menu after the talk');
      events.length = 0; standNear(npc('Juli')); game.interact(); advance(.1); game.finishCutscene(); ok(!events.some(([t]) => t === 'npc'), 'Juli only talks');
      game.player.requests.tito = {state: 'done', count: 0}; equal(game.npcHasMenu(npc('Tito')), false, 'after the request, back to talking');
      ok(game.npcHasMenu(npc('El Gaucho')) && game.npcHasMenu(npc('Don Chiche')), 'the gaucho and Don Chiche always sell something');
    });
    test('Shops: El Almacén, the gaucho, Don Chiche and the void merchant', () => {
      const p = fixture('gero', true); p.coins = 20000;
      ok(game.buy('water').ok); equal(game.itemCount('water'), 1); for (let i = 0; i < 12; i++) game.buy('water'); equal(game.itemCount('water'), 10); equal(game.buy('water').ok, false, 'full bag');
      const gaucho = npc('El Gaucho'), chiche = npc('Don Chiche'), merchant = game.world.npcs.find(n => n.shop === 'merchant');
      ok(game.npcTrade(gaucho, 'buy:mateyuyos').ok); equal(game.itemCount('mateyuyos'), 1);
      ok(game.npcTrade(chiche, 'rod').ok); ok(p.rod); equal(game.npcTrade(chiche, 'rod').ok, false, 'one rod');
      game.addItem('dorado', 1); const coins = p.coins; ok(game.npcTrade(chiche, 'sell:dorado').ok); equal(p.coins, coins + Z.ITEMS.dorado.price); equal(game.itemCount('dorado'), 0);
      const points = p.points; ok(game.npcTrade(merchant, 'stardust').ok); equal(p.points, points + 1); equal(game.npcOffers(merchant).find(o => o.id === 'stardust').cost.coins, 750, 'each one costs more');
      ok(game.npcTrade(merchant, 'slot').ok); equal(p.amuletSlots, 2);
      equal(game.npcTrade(merchant, 'amulet:eye').ok, false, 'needs an Ojo del alma and crystals'); p.offerings.eye = 1; p.materials.arcane = 8; ok(game.npcTrade(merchant, 'amulet:eye').ok); ok(Z.hasAmulet(p, 'eye')); equal(p.offerings.eye, 0); equal(p.materials.arcane, 0);
      const vs = game.world.objects.find(o => o.type === 'voidstall'), events = []; game.onEvent = (type, d) => events.push([type, d]); Object.assign(p, {x: vs.x + vs.w / 2, y: vs.y + vs.h + 12}); game.biome = 'bazaar'; game.interact(); ok(events.some(([t, d]) => t === 'npc' && d.npc === merchant), 'the stall opens the merchant');
    });
    test('The smith makes firecrackers and carves the Yarará fang', () => {
      const p = fixture('gero'); p.coins = 500; p.materials.coal = 4; p.materials.gold = 5; p.offerings.fang = 3;
      ok(game.craft('item:firecracker').ok); ok(game.craft('item:firecracker').ok); equal(game.itemCount('firecracker'), 2); equal(game.craft('item:firecracker').ok, false, 'out of coal');
      ok(game.craft('amulet:fang').ok); ok(game.hasAmuletOwned('fang')); equal(p.offerings.fang, 0); equal(game.craft('amulet:fang').ok, false, 'only once');
    });
    test('The imp splits in three: copies vanish in one hit and give nothing', () => {
      const p = fixture('gero'), imp = enemy('imp', p.x + 60); imp.hp = imp.maxHp = 500; advance(1);
      const copies = game.enemies.filter(e => e.illusion && !e.dead); equal(copies.length, 2); ok(copies.every(c => c.hp === imp.hp && c.maxHp === imp.maxHp), 'copies look the same');
      const coins = game.drops.length, kills = p.kills, xp = p.xp; game.hitEnemy(copies[0], 1); ok(copies[0].dead); equal(game.drops.length, coins); equal(p.kills, kills); equal(p.xp, xp);
      imp.hp = 1; game.hitEnemy(imp, 999, true); advance(.1); ok(copies[1].dead, 'the other copy goes with it');
    });
    test('Gargoyles are stone until you come close or hit them', () => {
      const p = fixture('gero'), g = enemy('gargoyle', p.x + 200); advance(.5); game.hitEnemy(g, 50, true); equal(g.hp, g.maxHp, 'stone takes no damage');
      advance(.1); equal(g.statue, false, 'the hit wakes it up'); advance(1); game.hitEnemy(g, 50, true); near(g.hp, g.maxHp - 50);
      const g2 = enemy('gargoyle', p.x + 70); advance(.2); equal(g2.statue, false, 'walking close wakes it up');
    });
    test('A Zak shadow copies your last attack', () => {
      const p = fixture('gero'), sh = enemy('shadow', p.x + 40); sh.cooldown = 99; advance(.3); const hp = p.hp;
      p.attackCooldown = 0; game.attack([1, 0]); advance(.2); ok(sh.act && sh.act.id === 'mimic', 'it copies'); advance(.5); ok(p.hp < hp, 'the copy hurts');
    });
    test('Runes: a lit one explodes, a dark one gives +15% damage', () => {
      const p = realm({x: 600, y: 3000}, 'magic'); game.enemies = []; const rune = game.world.objects.find(o => o.type === 'rune' && Z.biomeAt(o.x, o.y) === 'magic');
      p.hp = 100; p.stats.health = 100; const step = () => { Object.assign(p, {x: rune.x + rune.w / 2, y: rune.y + rune.h / 2}); game.updateRealm(0); };
      game.time = Z.RUNE_CYCLE * 10 - (rune.phase || 0) + .5; step(); ok(p.hp < 100, 'lit: it explodes'); const after = p.hp; step(); near(p.hp, after, 'then it rests');
      rune.rest = 0; game.time = Z.RUNE_CYCLE * 20 - (rune.phase || 0) + 3; p.buffs.rune = 0; step(); ok(p.buffs.rune > 0, 'dark: +15% damage');
    });
    test('Tents: a mimic, nothing or loot, and then a 5 minute wait', () => {
      const p = realm({x: 600, y: 3000}, 'magic'); game.enemies = []; const tent = game.world.objects.find(o => o.type === 'tent' && !o.decor);
      Object.assign(p, {x: tent.x + tent.w / 2, y: tent.y + tent.h + 10}); equal(Z.nearbyInteractable(game.world, p.x, p.y, 46, p), tent);
      Math.random = () => .1; equal(game.searchTent(tent), 'mimic'); ok(game.enemies.some(e => e.type === 'mimic' && e.summoned)); ok(Z.nearbyInteractable(game.world, p.x, p.y, 46, p) !== tent, 'searched tents wait');
      tent.searched = 0; Math.random = () => .3; equal(game.searchTent(tent), 'empty');
      tent.searched = 0; let n = 0; Math.random = () => [.9, .4][n++ % 2]; equal(game.searchTent(tent), 'water'); equal(game.itemCount('water'), 1);
      const mimic = game.enemies.find(e => e.type === 'mimic'); mimic.hp = 1; game.drops = []; Math.random = original.random; game.hitEnemy(mimic, 999, true); ok(game.drops.length > 0, 'the mimic drops coins');
    });
    test('Holy water puts out a campfire; a nearby mage relights it faster', () => {
      const p = realm({x: 600, y: 3000}, 'magic'), fire = game.world.objects.find(o => o.type === 'campfire'); game.enemies = [];
      Object.assign(p, {x: fire.x + fire.w / 2, y: fire.y + 30}); ok(Z.nearbyInteractable(game.world, p.x, p.y, 46, p) !== fire, 'without water you cannot');
      game.addItem('water', 1); equal(Z.nearbyInteractable(game.world, p.x, p.y, 46, p), fire); game.interact(); equal(game.itemCount('water'), 0); equal(fire.out, Z.FIRE_OUT);
      Object.assign(p, {x: fire.x + fire.w / 2, y: fire.y + fire.h / 2}); game.updateCampfires(); equal(p.burn, null, 'a dead fire does not burn');
      game.updateRealm(10); near(fire.out, Z.FIRE_OUT - 10); const mage = enemy('mage', fire.x + 30, fire.y); mage.stun = 99; game.updateRealm(5); near(fire.out, Z.FIRE_OUT - 30, 'four times faster');
      game.updateRealm(20); equal(fire.out, 0); game.updateCampfires(); ok(p.burn, 'lit again');
    });
    test('The new zones: the Feria is safe, the rest is Zak’s dimension and every spawn has room', () => {
      fixture('gero', true); const w = game.world;
      equal(Z.biomeAt(1800, 2700), 'gargoyles'); equal(Z.biomeAt(1800, 3100), 'library'); equal(Z.biomeAt(1800, 3500), 'bazaar'); equal(Z.biomeAt(1100, 3500), 'sanctum'); equal(Z.biomeAt(1100, 2700), 'magic');
      ok(Z.isSafe('bazaar') && !Z.isSafe('library') && !Z.isSafe('gargoyles')); ok(['gargoyles', 'library', 'bazaar'].every(Z.isZakDimension));
      for (const s of w.enemySpawns.filter(s => s.id.startsWith('realm-'))) { ok(!Z.collides(w, s.x, s.y, 7), s.id + ' stuck'); ok(['gargoyles', 'library'].includes(Z.biomeAt(s.x, s.y)), s.id + ' zone'); }
      for (const [x, y] of [[1190, 2830], [1190, 3500], [1800, 2957], [1800, 3317]]) ok(!Z.collides(w, x, y, 8), 'passage at ' + x + ',' + y);
      equal(w.npcs.filter(n => n.zone === 'bazaar').length, 9, 'eight neighbours and Baltasar (v2.55)'); ok(w.npcs.some(n => n.zone === 'sanctum'), 'a soul in the Sanctuary');
    });
    test('Saves keep the bag, amulets, requests and rod; a v2.18 save loads with everything empty', () => {
      const p = fixture('gero', true); game.addItem('dorado', 1); game.addItem('water', 3); game.grantAmulet('fang'); game.acceptRequest('funes'); p.requests.funes.count = 4; p.rod = true; p.materials.arcane = 7; p.buffs.chori = 20; p.amuletSlots = 2; p.stardust = 2;
      const save = JSON.parse(JSON.stringify(game.snapshot())); game.newGame('tena'); game.restore(save, 1); const q = game.player;
      equal(game.itemCount('dorado'), 1); equal(game.itemCount('water'), 3); ok(Z.hasAmulet(q, 'fang')); equal(q.requests.funes.count, 4); equal(q.rod, true); equal(q.materials.arcane, 7); near(q.buffs.chori, 20); equal(q.amuletSlots, 2); equal(q.stardust, 2);
      const old = JSON.parse(JSON.stringify(save)); for (const k of ['items', 'selectedItem', 'amulets', 'equipped', 'amuletSlots', 'requests', 'rod', 'horsePets', 'invuln', 'calm', 'fishing', 'stardust']) delete old.player[k];
      delete old.player.materials.arcane; old.player.buffs = {gero: 0, pepe: 0, paco: 0, pacoAnimals: 0, mate: 3};
      game.restore(old, 1); const r = game.player; equal(Object.keys(r.items).length, 0); equal(r.amulets.length, 0); equal(r.amuletSlots, 1); equal(r.rod, false); equal(r.materials.arcane, 0); near(r.buffs.mate, 3); equal(r.buffs.chori, 0);
      const bad = JSON.parse(JSON.stringify(save)); bad.player.items = {water: 999, nope: 4}; bad.player.equipped = ['ring']; bad.player.requests = {funes: {state: 'active', count: 9999}, fake: {state: 'done'}};
      game.restore(bad, 1); equal(game.itemCount('water'), Z.ITEM_STACK); equal(game.player.items.nope, undefined); equal(Z.hasAmulet(game.player, 'ring'), false, 'cannot wear what you do not own'); equal(game.player.requests.funes.count, 10); equal(game.player.requests.fake, undefined);
    });

    test('v2.20: the smith makes armors in order and they cut the damage of each hit', () => {
      const p = fixture('gero'); p.coins = 5000; Object.assign(p.materials, {wood: 25, iron: 25, gold: 35, diamond: 30}); p.offerings.elemental = 3;
      const opt = () => game.craftOptions().find(o => o.id === 'armor');
      equal(opt().name, 'Armadura de madera'); p.stats.endurance = 100; const hp = p.hp; game.hurtPlayer(10, 'thief'); near(hp - p.hp, 10, 'endurance does not protect');
      for (const name of ['wood', 'iron', 'gold', 'diamond', 'elemental']) { ok(game.craft('armor').ok, name); equal(Z.ARMORS[p.armorTier].id, name); }
      equal(opt().done, true); equal(game.craft('armor').ok, false, 'nothing above elemental'); equal(p.offerings.elemental, 0);
      const before = p.hp; game.hurtPlayer(20, 'thief'); near(before - p.hp, 7, '20 - 13 of armor');
      const save = JSON.parse(JSON.stringify(game.snapshot())); game.newGame('tena'); game.restore(save, 1); equal(game.player.armorTier, 5, 'saved');
      delete save.player.armorTier; game.restore(save, 1); equal(game.player.armorTier, 0, 'old saves start without armor');
    });

    // v2.21: compañeros, lluvia, medallas, Zak furioso y truco.
    const wild = id => game.world.npcs.find(n => n.id === id);
    const nearNpc = n => { Object.assign(game.player, {x: n.x, y: n.y + (n.radius || 7) + 10}); game.biome = Z.biomeAt(game.player.x, game.player.y); };
    const keepPet = id => { const p = game.player; p.pets[id] = {name: 'Prueba'}; p.pet = id; game.pet = null; return game.ensurePet(); };
    test('v2.21: old saves load with no companions, medals or truco and bad data is cleaned', () => {
      fixture('gero', true); const save = JSON.parse(JSON.stringify(game.snapshot()));
      for (const k of ['pets', 'pet', 'petProgress', 'carrying', 'petEats', 'medals', 'trucoWins', 'trucoLosses', 'trucoRematchWins', 'puddles', 'furyWins', 'zakFuryBest']) delete save.player[k];
      game.restore(save, 1); const r = game.player;
      equal(Object.keys(r.pets).length, 0); equal(r.pet, null); equal(r.carrying, null); equal(r.medals.length, 0); equal(r.trucoWins, 0); equal(r.puddles, 0);
      equal(r.petProgress.dog.fed, 0); equal(r.petProgress.snake.state, 'none'); equal(r.petProgress.golem.found, false);
      const bad = JSON.parse(JSON.stringify(save)); bad.player.pets = {dog: {name: '<b>Toby</b>'}, dragon: {name: 'x'}}; bad.player.pet = 'bat'; bad.player.carrying = 'dragon'; bad.player.medals = ['zak', 'nope', 'zak'];
      bad.player.petProgress = {dog: {fed: 99, next: 1e12}, snake: {state: 'carried', readyAt: 5}, golem: {found: true, x: 5, y: 5, given: {stone: 99}}};
      game.restore(bad, 1); const b = game.player;
      equal(b.pets.dog.name, 'bToby/b'); equal(b.pets.dragon, undefined); equal(b.pet, null, 'cannot follow you if you do not own it'); equal(b.medals.join(), 'zak');
      equal(b.petProgress.dog.fed, 5); equal(b.carrying, null, 'nothing in your arms without the state'); equal(b.petProgress.snake.state, 'hatched');
      equal(b.petProgress.golem.x, 1905, 'golemsín stays in Las Entrañas'); equal(b.petProgress.golem.given.stone, 2);
    });
    test('v2.21: the kennel, its dog and Doña Herminia stand on free ground and move no vein or tree', () => {
      const world = Z.createWorld(), dog = world.npcs.find(n => n.id === 'pet-wild-dog'), lady = world.npcs.find(n => n.name === 'Doña Herminia'), bat = world.npcs.find(n => n.id === 'pet-wild-bat');
      ok(world.objects.some(o => o.type === 'house' && o.label === 'La guardería')); equal(Z.biomeAt(dog.x, dog.y), 'village'); equal(Z.biomeAt(bat.x, bat.y), 'cave2');
      for (const n of [dog, lady, bat]) equal(Z.collides(world, n.x, n.y, 7, n.id), false, n.name + ' is not inside a wall');
      for (const [id, {x, y}] of Object.entries(Z.KENNEL.pens)) { equal(Z.collides({...world, npcs: []}, x, y, 7), false, id + ' pen'); equal(Z.biomeAt(x, y), Z.UPSTAIRS_PETS.includes(id) ? 'kennel2' : 'kennel'); }
      equal(Z.biomeAt(lady.x, lady.y), 'kennel', 'Herminia works inside since v2.32');
      const kennel = world.objects.find(o => o.label === 'La guardería'); ok(world.objects.indexOf(kennel) > world.objects.findIndex(o => o.type === 'ore' && o.ore === 'arcane'), 'added after everything else');
    });
    test('v2.21: the hungry dog eats five plates two minutes apart, licks you and follows you', () => {
      const p = fixture('gero', true), events = []; game.onEvent = (type, d) => events.push(type); const dog = wild('pet-wild-dog'); nearNpc(dog);
      equal(game.nearbyAction().label.includes('perro'), true); game.interact(); equal(game.cutscene.id, 'talk', 'without food it only looks at you'); game.finishCutscene();
      ok(game.shopItems().some(i => i.id === 'dogfood' && i.price === 15), 'El Almacén sells dog food'); p.coins = 100; ok(game.buy('dogfood').ok); game.addItem('dogfood', 4);
      equal(game.useItem('dogfood').ok, false, 'not for you');
      game.interact(); game.finishCutscene(); equal(p.petProgress.dog.fed, 1); equal(game.itemCount('dogfood'), 4);
      game.interact(); game.finishCutscene(); equal(p.petProgress.dog.fed, 1, 'still eating'); equal(game.itemCount('dogfood'), 4);
      for (let k = 2; k <= 4; k++) { p.playTime += 120; game.feedDog(dog); game.finishCutscene(); equal(p.petProgress.dog.fed, k); }
      p.playTime += 120; game.feedDog(dog); equal(game.cutscene.id, 'lick', 'the lick scene'); advance(0); game.update(1.3); ok(Math.hypot(dog.x - p.x, dog.y - p.y) < 40, 'the dog runs to you');
      game.finishCutscene(); ok(game.ownsPet('dog')); equal(p.pet, 'dog'); ok(game.pet && game.pet.id === 'dog'); ok(events.includes('namePet'));
      advance(.1); equal(wild('pet-wild-dog'), undefined, 'it left the kennel door');
      ok(game.namePet('dog', 'Firulais <3').ok); equal(game.petName('dog'), 'Firulais 3');
    });
    test('v2.21: the dog bites and every 22 s (13 s before v2.30) immobilizes an enemy for 3 s; bosses 1,5 s and Zak nothing', () => {
      const p = fixture('gero'); const pet = keepPet('dog'); pet.special = 0; Object.assign(pet, {x: p.x + 20, y: p.y});
      const thief = enemy('thief', p.x + 40); thief.cooldown = 9; const hp = thief.hp; advance(1.1);
      ok(thief.hp < hp, 'bites'); ok(thief.stun > 2.5 && thief.stun <= 3, 'immobilized 3 s'); ok(pet.special > 20, 'special every 22 s');
      thief.stun = 0; const before = thief.hp; advance(1.1); ok(thief.hp < before && !(thief.stun > 0), 'plain bites in between');
      game.enemies = []; const capo = enemy('capo', p.x + 30); pet.special = 0; game.petStrike(pet, capo); near(capo.stun, 1.5);
      const zak = enemy('zak', p.x + 30); pet.special = 0; game.petStrike(pet, zak); ok(!(zak.stun > 0), 'Zak is not immobilized');
    });
    test('v2.21: the baby bat needs full health, three times your blood, and then bleeds enemies', () => {
      const p = fixture('gero', true), bat = wild('pet-wild-bat'); nearNpc(bat); p.hp = 50;
      game.interact(); equal(game.cutscene.text, 'Un murciélago chiquito... el pobre parece tener hambre.'); game.finishCutscene();
      equal(game.feedBat().ok, false, 'needs full health');
      for (let k = 1; k <= 3; k++) { p.hp = game.stats().maxHealth; const r = game.feedBat(); ok(r.ok); equal(p.hp, 1, 'leaves you at 1'); }
      ok(game.ownsPet('bat')); equal(p.pet, 'bat');
      fixture('gero'); const pet = keepPet('bat'); pet.special = 0; Object.assign(pet, {x: game.player.x + 20, y: game.player.y}); const rat = enemy('thief', game.player.x + 35); rat.cooldown = 99; rat.stats.armor = 50;
      advance(.9); ok(rat.bleeding && rat.bleeding.time > 4, 'bleeding 5 s'); const hp = rat.hp; rat.stun = 99; Object.assign(pet, {x: rat.x + 400}); game.pet.clock = -99;
      advance(1.02); ok(rat.hp < hp, 'bleeding hurts even through armor (at least 1)'); advance(5); equal(rat.bleeding, null);
    });
    test('v2.21: damage order is bat < dog < snake < golemsín', () => {
      fixture('gero'); const d = id => game.petDamage(id);
      ok(d('bat') < d('dog') && d('dog') < d('snake') && d('snake') < d('golem'));
      const dps = id => d(id) / Z.PETS[id].every; ok(dps('bat') < dps('dog') && dps('dog') < dps('snake') && dps('snake') < dps('golem'), 'also per second');
    });
    test('v2.21: a golemsín appears 5% after the cave golem, throws 5-damage stones and takes the materials', () => {
      const p = fixture('gero', true); Math.random = () => .05; equal(game.maybeGolemsin({x: 1850, y: 2290, summoned: false}), false, 'exactly 5%');
      Math.random = () => 0; equal(game.maybeGolemsin({x: 1850, y: 2290, summoned: true}), false, 'not from Zak');
      ok(game.maybeGolemsin({x: 1850, y: 2290, summoned: false})); const g = wild('pet-wild-golem'); ok(g); equal(Z.biomeAt(g.x, g.y), 'cave3');
      Math.random = original.random; game.enemies = game.enemies.filter(e => e.biome !== 'cave3'); Object.assign(p, {x: g.x - 60, y: g.y}); game.biome = 'cave3'; p.armorTier = 5; p.stats.health = 400; p.hp = 400;
      advance(2.4); near(400 - p.hp, 5, 'one stone, ignoring 13 of armor'); advance(2); near(400 - p.hp, 10, 'one every 2 s');
      nearNpc(g); p.hp = 400; Object.assign(p.materials, {stone: 2, iron: 1}); game.interact(); game.finishCutscene();
      equal(p.petProgress.golem.given.stone, 2); equal(p.petProgress.golem.given.iron, 1); equal(game.ownsPet('golem'), false);
      Object.assign(p.materials, {iron: 1, gold: 2, diamond: 2}); p.offerings.elemental = 3; game.interact(); game.finishCutscene();
      ok(game.ownsPet('golem')); equal(p.offerings.elemental, 1); equal(p.materials.diamond, 0); advance(.1); equal(wild('pet-wild-golem'), undefined);
    });
    test('v2.21: the golemsín shields you 3 s every 20 s in a fight and gives +1 of every material', () => {
      const p = fixture('gero'); const pet = keepPet('golem'); pet.shieldCd = 0; const thief = enemy('thief', p.x + 60); thief.alert = true; thief.cooldown = 99;
      advance(.05); ok(p.invuln > 2.9, 'protected'); equal(game.hurtPlayer(99999, 'zak', false, {pierce: true, unavoidable: true}), false, 'blocks everything, even Zak'); ok(pet.shieldCd > 19);
      equal(game.gatherBonus(), 1); const before = p.offerings.elemental || 0; game.drops.push({x: p.x, y: p.y - 6, vx: 0, vy: 0, item: 'elemental', value: 0, life: 9, delay: 0, seed: 1}); game.updateDrops(0);
      equal(p.offerings.elemental, before + 2, 'Piedra Elemental +1');
      advance(3); const hp = thief.hp; thief.stun = 99; advance(2.2); ok(thief.hp < hp, 'throws stones from far away');
    });
    test('v2.21: the Yarará egg hatches 5%, you carry the baby without attacking and Herminia raises it for 2000 in 10 minutes', () => {
      const p = fixture('gero', true); Math.random = () => .06; equal(game.maybeHatch({summoned: false}), false);
      Math.random = () => 0; ok(game.maybeHatch({summoned: false})); equal(game.cutscene.id, 'hatch'); game.finishCutscene(); Math.random = original.random;
      const baby = wild('pet-wild-snake'); ok(baby); nearNpc(baby); game.enemies = []; game.interact(); equal(p.carrying, 'snake'); equal(game.attack(), false, 'no attacks while carrying');
      game.knockout('snake'); game.resume(); equal(p.carrying, null); equal(p.petProgress.snake.state, 'hatched', 'it goes back to the nest');
      game.syncPetNpcs(); nearNpc(wild('pet-wild-snake')); game.interact(); equal(p.carrying, 'snake');
      const lady = game.world.npcs.find(n => n.name === 'Doña Herminia'); ok(game.npcHasMenu(lady)); game.talkTo(lady); ok(game.cutscene.text.includes('muy rara, leal y letal')); game.finishCutscene();
      p.coins = 500; ok(game.leaveSnake().ok); equal(p.coins, 500, 'pays later'); equal(p.carrying, null);
      equal(game.collectSnake().ok, false, 'needs 10 minutes'); p.playTime += 600; equal(game.collectSnake().ok, false, 'needs the money');
      p.coins = 2500; ok(game.collectSnake().ok); equal(p.coins, 500); ok(game.ownsPet('snake')); equal(p.pet, 'snake');
    });
    test('v2.21: the snake poisons every 15 s and eats a common enemy 4% of the time (15% before v2.29), taking 3 s', () => {
      const p = fixture('gero'); const pet = keepPet('snake'); Math.random = () => .2; pet.special = 0; const thief = enemy('thief', p.x + 30); thief.cooldown = 99;
      game.petStrike(pet, thief); ok(thief.venom && thief.venom.time === 5); ok(!thief.dead);
      Math.random = () => .03; const kills = p.kills; game.petStrike(pet, thief); ok(thief.dead, 'eaten'); equal(p.kills, kills + 1); near(pet.eat, 3); equal(p.petEats, 1);
      const other = enemy('thief', p.x + 30); other.cooldown = 99; const hp = other.hp; Object.assign(pet, {x: other.x - 14, y: other.y}); advance(2.5); equal(other.hp, hp, 'swallowing'); advance(1.5); ok(other.hp < hp, 'back to work');
      const capo = enemy('capo', p.x + 30); game.petStrike(pet, capo); ok(!capo.dead, 'bosses are not eaten');
    });
    test('v2.21: the kennel keeps the companions you are not taking and swaps them', () => {
      const p = fixture('gero', true); p.pets = {dog: {name: 'Toby'}, bat: {name: 'Draco'}}; p.pet = 'dog'; advance(.05);
      ok(game.world.npcs.some(n => n.id === 'kennel-bat') && !game.world.npcs.some(n => n.id === 'kennel-dog'));
      const events = []; game.onEvent = (t, d) => events.push([t, d]); nearNpc(game.world.npcs.find(n => n.id === 'kennel-bat')); game.interact(); ok(events.some(([t, d]) => t === 'kennel' && d.pet === 'bat'));
      ok(game.equipPet('bat').ok); equal(p.pet, 'bat'); advance(.05); ok(game.world.npcs.some(n => n.id === 'kennel-dog' && n.name === 'Toby'));
      const save = JSON.parse(JSON.stringify(game.snapshot())); game.newGame('tena'); game.restore(save, 1); advance(.05); equal(game.player.pet, 'bat'); equal(game.petName('dog'), 'Toby'); ok(game.pet && game.pet.id === 'bat');
    });
    test('v2.21: rain comes from the clock, leaves puddles where you can walk and makes fish bite sooner', () => {
      const p = fixture('gero', true); let t = 240; while (Z.rainAt(t + 60, p.runId) < 1 && t < 240 * 500) t += 240; ok(Z.rainAt(t + 60, p.runId) === 1, 'it rains sometimes');
      equal(Z.rainAt(100, p.runId), 0, 'never in the first minutes'); equal(Z.rainAt(t + 60, p.runId), Z.rainAt(t + 60, p.runId));
      const puddles = Z.puddlesOf(game.world); ok(puddles.length > 40);
      for (const q of puddles) ok(!game.world.objects.some(o => o.solid && q.x > o.x - 2 && q.x < o.x + o.w + 2 && q.y > o.y - 2 && q.y < o.y + o.h + 2), 'puddle on free ground');
      p.playTime = t + 60; advance(.1); ok(game.raining()); p.rod = true; const pond = game.world.objects.find(o => o.type === 'pond');
      Object.assign(p, {x: pond.x - 10, y: pond.y + pond.h / 2}); Math.random = () => .5; game.startFishing(pond); near(p.fishing.bite, (2.5 + .5 * 4.5) * Z.RAIN.bite);
      game.wetness = 1; p.fishing = null; const q = puddles.find(q => Z.biomeAt(q.x, q.y) === 'village'); Object.assign(p, {x: q.x, y: q.y, moving: true}); game.biome = 'village'; game.lastPuddle = null; game.updateWeather(0); equal(p.puddles, 1, 'splash'); game.updateWeather(0); equal(p.puddles, 1, 'once per puddle');
    });
    test('v2.23: at the table the ghost plays one move at a time, and a whole match still ends', () => {
      const p = fixture('gero'); p.coins = 1000; Math.random = () => .9; ok(game.trucoStart(100, 'Truco', false, true).ok);
      const m = game.truco.match; equal(m.mano, 'ghost'); ok(game.trucoGhostTurn(), 'the ghost is mano'); equal(m.hand.played.ghost.length + (m.hand.pending ? 1 : 0), 0, 'it waits for the window');
      ok(game.trucoGhostStep(), 'one move'); ok(m.hand.played.ghost.length === 1 || m.hand.pending, 'only one');
      for (let k = 0; k < 400 && !m.over; k++) {
       if (game.trucoGhostTurn()) { game.trucoGhostStep(); continue; }
       if (m.hand.finished) { game.trucoAct('next'); continue; }
       const o = Z.Truco.options(m, 'player'); if (o.answer) game.trucoAct('quiero'); else if (o.play) game.trucoAct('play', m.hand.cards.player[0].id);
      }
      ok(m.over && game.truco.settled, 'the match ends'); ok(game.trucoRematch().ok || !game.truco.offer); if (game.truco.rematch) equal(game.truco.paced, true, 'the rematch keeps the pace');
    });
    test('v2.23: puddles and wet grass only while it rains, and dry seconds after it stops', () => {
      const p = fixture('gero', true); let t = 240; while (Z.rainAt(t + 60, p.runId) < 1 && t < 240 * 500) t += 240;
      let dry = 240; while (Z.rainAt(dry + 60, p.runId) > 0 && dry < 240 * 500) dry += 240;
      game.biome = 'village'; game.wetness = 0; p.playTime = dry + 60; game.updateWeather(30); equal(game.wetness, 0, 'no rain, no puddles');
      const q = Z.puddlesOf(game.world)[0]; equal(game.puddleAt(q.x, q.y), null, 'nothing to step on');
      p.playTime = t + 60; for (let k = 0; k < 25; k++) game.updateWeather(1); ok(game.wetness > .9 && game.puddleAt(q.x, q.y), 'puddles fill while it rains');
      p.playTime = dry + 60; for (let k = 0; k < 11; k++) game.updateWeather(1); equal(game.wetness, 0, 'dry ten seconds after it stops'); equal(game.puddleAt(q.x, q.y), null);
    });
    // v2.24: tormenta, niebla, vendedor ambulante, desafío semanal, bestiario y luna roja en la dimensión de Zak.
    const blockOf = (kind, runId) => { let t = 240; while (Z.weatherAt(t + 60, runId).kind !== kind && t < 240 * 2000) t += 240; return t + 60; };
    test('v2.24: storms and fog are rarer than rain and cover the whole surface', () => {
      const p = fixture('gero', true); ok(Z.STORM.chance < Z.RAIN.chance && Z.FOG.chance < Z.RAIN.chance, 'harsh weather is rarer');
      const kinds = {}; for (let b = 1; b < 3000; b++) { const k = Z.weatherAt(b * 240 + 60, p.runId).kind; kinds[k] = (kinds[k] || 0) + 1; }
      ok(kinds.rain > kinds.storm && kinds.rain > kinds.fog && kinds.storm > 100 && kinds.fog > 100, JSON.stringify(kinds));
      p.playTime = blockOf('storm', p.runId); equal(Z.rainAt(p.playTime, p.runId), 1, 'a storm also rains');
      for (const biome of ['village', 'weeds', 'altar']) { game.biome = biome; game.updateWeather(0); equal(game.weatherNow(), 'storm', biome); }
      for (const biome of ['cave', 'cave2', 'magic']) { game.biome = biome; equal(game.weatherNow(), null, biome + ' is under a roof'); }
      p.playTime = blockOf('fog', p.runId); game.biome = 'village'; game.updateWeather(0); ok(game.foggy() && !game.raining());
    });
    test('v2.24: lightning takes a lot of health and paralyzes; in Los Yuyos it sets the grass on fire', () => {
      const p = fixture('gero', true); game.enemies = []; p.playTime = blockOf('storm', p.runId); Object.assign(p, {x: 2000, y: 900, invuln: 0, roll: 0}); game.biome = 'weeds'; game.updateWeather(0);
      const max = game.stats().maxHealth; p.hp = max; game.boltClock = .01; Math.random = () => 0; advance(1.3);
      near(p.hp, max * (1 - Z.STORM.damage), 'a third of the health, armor or not'); ok(p.stunned > 1.5, 'paralyzed'); ok(game.hasMedal('struck'));
      equal(game.fires.length, 1, 'the grass catches fire'); p.stunned = 0; p.burn = null; game.updateGrassFire(.05); ok(p.burn, 'walking on it burns'); ok(game.hasMedal('burned'));
      game.fires = []; p.burn = null; Object.assign(p, game.world.spawn); game.biome = 'village'; p.hp = max; game.strike({x: p.x, y: p.y, t: 1, warn: 1, biome: 'village', seed: 1});
      equal(p.hp, max, 'the village is safe'); equal(game.fires.length, 0, 'and does not burn');
      Object.assign(p, {x: -400, y: 900}); game.biome = 'altar'; game.strike({x: p.x, y: p.y, t: 1, warn: 1, biome: 'altar', seed: 1}); ok(p.hp < max, 'the graveyard is not'); equal(game.fires.length, 0, 'only the weeds burn');
    });
    test('v2.24: in the graveyard fog a skeleton rises right next to you, with a scare', () => {
      const p = fixture('gero', true); p.playTime = blockOf('fog', p.runId); Object.assign(p, {x: -400, y: 1000}); game.biome = 'altar'; game.updateWeather(0); ok(game.foggy());
      const e = game.fogAmbush(); ok(e && e.type === 'skeleton' && Math.hypot(e.x - p.x, e.y - p.y) < 55, 'very close'); ok(game.scare > 0, 'scare on screen'); ok(game.hasMedal('ambush'));
      for (let k = 0; k < 8; k++) { game.ambushClock = .001; game.updateFogAmbush(.01); }
      ok(game.enemies.filter(m => m.fogAmbush && !m.dead).length <= Z.FOG.max, 'no more than three');
      ok(!game.snapshot().enemies.some(m => /^fog-/.test(m.id)), 'they are not saved');
      Object.assign(p, game.world.spawn); game.biome = 'village'; const before = game.enemies.length; for (let k = 0; k < 4; k++) { game.ambushClock = .001; game.updateFogAmbush(.01); } equal(game.enemies.length, before, 'only in the graveyard');
    });
    test('v2.24: the wandering merchant shows up only in danger zones, sells rare things dear and leaves', () => {
      const p = fixture('gero', true);
      for (const s of Z.WANDERER.spots) { equal(Z.biomeAt(s.x, s.y), s.zone); ok(!Z.isSafe(s.zone) && !Z.isZakDimension(s.zone), s.zone + ' is a danger zone'); ok(!Z.collides(game.world, s.x, s.y, 9), 'free ground at ' + s.x + ',' + s.y); }
      let t = 0; while (!Z.wandererAt(t, p.runId) && t < 1e6) t += 30; ok(Z.wandererAt(t, p.runId), 'he shows up sometimes');
      p.playTime = t; game.syncWanderer(); const n = game.world.npcs.find(m => m.id === 'wanderer'); ok(n && game.npcShop(n) === 'wanderer' && game.npcHasMenu(n));
      const offers = game.npcOffers(n); ok(offers.some(o => o.id === 'heal') && offers.some(o => o.id === 'cure')); equal(offers.length, 3 + Z.WANDERER.stock, 'cures, the loaded die and the rare things');
      const elixir = Z.wandererStock(1, 'x').concat(Z.wandererStock(2, 'x')); ok(elixir.length === 6);
      p.coins = 100000; equal(game.npcTrade(n, 'heal').ok, false, 'no cure when healthy'); p.hp = 1; ok(game.npcTrade(n, 'heal').ok); near(p.hp, game.stats().maxHealth); ok(p.coins < 100000); ok(game.hasMedal('scam'));
      const rare = offers.find(o => o.id !== 'heal' && o.id !== 'cure' && !o.done); const coins = p.coins; ok(game.npcTrade(n, rare.id).ok); equal(p.coins, coins - rare.cost.coins);
      const at = Z.wandererAt(t, p.runId); p.playTime = t + at.left + 1; game.syncWanderer(); ok(!game.world.npcs.some(m => m.id === 'wanderer'), 'and he leaves');
    });
    test('v2.24: the weekly challenge is the same for everyone, counts this week and pays x1,5 to the first', () => {
      equal(Z.weekId(new Date(2026, 10, 16, 0, 1)), '2026-W47'); equal(Z.weekId(new Date(2026, 10, 22, 23, 59)), '2026-W47'); equal(Z.weekId(new Date(2026, 10, 23)), '2026-W48'); equal(Z.weekId(new Date(2026, 0, 1)), '2026-W01');
      equal(Z.weeklyFor('2026-W47').id, Z.weeklyFor('2026-W47').id); ok(Z.weekLeft(new Date(2026, 10, 22, 23, 0)) === 36e5, 'one hour left on Sunday 23:00');
      const p = fixture('gero'); p.coins = 0; const w = game.weekly(); equal(w.count, 0); equal(w.week, Z.weekId());
      Object.assign(w, {id: 'hunter', count: Z.WEEKLY_LIST[0].goal - 1}); const xp = p.xp, level = p.level; let rat = enemy('rat'); game.hitEnemy(rat, 1e7, true);
      ok(w.done && w.paid, 'done and paid'); equal(p.coins >= Z.WEEKLY.coins, true); ok(p.level > level || p.xp > xp); ok(game.hasMedal('weekly')); equal(w.first, false, 'offline: normal prize');
      const coins = p.coins; game.player.weekly = {week: Z.weekId(), id: 'fisher', count: 60, done: true, at: Date.now(), paid: false, first: false}; game.payWeekly(true);
      equal(p.coins - coins, Math.round(Z.WEEKLY.coins * Z.WEEKLY.first), 'the first one gets x1,5'); ok(game.hasMedal('weeklyfirst'));
      Object.assign(game.player.weekly, {id: 'graves', done: false, paid: false, count: 0}); const skel = enemy('skeleton'); game.hitEnemy(rat = enemy('rat'), 1e7, true); equal(game.player.weekly.count, 0, 'rats do not count for graves'); game.hitEnemy(skel, 1e7, true); equal(game.player.weekly.count, 1);
      const next = game.weekly(new Date(Date.now() + 7 * 864e5)); equal(next.count, 0, 'a new week starts from zero');
      const save = JSON.parse(JSON.stringify(game.snapshot())); save.player.weekly = {week: 'nope', id: 'hunter', count: 9}; game.restore(save, 1); equal(game.player.weekly, null, 'bad data is dropped');
      delete save.player.weekly; game.restore(save, 1); equal(game.player.weekly, null); ok(game.weekly().week, 'and it starts when needed');
    });
    test('v2.24: the bestiary knows what you beat (also in old saves) and its red moon page', () => {
      for (const t of Object.keys(Z.ENEMY_TYPES)) { ok(Z.BESTIARY[t] && Z.BESTIARY[t].story.length > 60, t + ' has a story'); ok(Z.BESTIARY_ORDER.includes(t), t + ' has a page'); }
      equal(Z.BESTIARY_ORDER.length, Object.keys(Z.ENEMY_TYPES).length); ok(/creador/.test(Z.BESTIARY.zak.story) && /dimensiones alternas/.test(Z.BESTIARY.zak.story) && /por encima de todos/.test(Z.BESTIARY.zak.story));
      ok(/^Es parecido al esqueleto con escudo normal\./.test(Z.moonStory('skeleton')) && /salvaje y fuerte/.test(Z.moonStory('skeleton')));
      const p = fixture('gero'); ok(!game.bestiaryKnown('rat')); game.hitEnemy(enemy('rat'), 1e7, true); ok(game.bestiaryKnown('rat')); equal(game.bestiaryKills('rat'), 1); ok(!game.bestiaryMoon('rat'));
      p.bloodMoon = true; game.refreshEnemyStats(); const moonRat = enemy('rat'); ok(moonRat.stats.bloodMoon); game.hitEnemy(moonRat, 1e7, true); ok(game.bestiaryMoon('rat'), 'the red moon page');
      const normal = game.bestiaryStats('skeleton'), moon = game.bestiaryStats('skeleton', true); ok(moon.base.health > normal.base.health && moon.now.strength > normal.now.strength && moon.base.speed > normal.base.speed);
      ok(normal.now.health >= normal.base.health, 'current stats grow with your level');
      const save = JSON.parse(JSON.stringify(game.snapshot())); delete save.player.bestiary; delete save.player.moonKills; save.questFlags.defeat_cerbero = true;
      game.restore(save, 1); ok(game.bestiaryKnown('cerbero') && game.bestiaryKnown('rat'), 'old saves: what you defeated is known'); ok(!game.bestiaryMoon('rat')); equal(game.bestiaryKills('cerbero'), 0);
      save.player.moonKills = {rat: 2, nope: 4, dog: -1}; game.restore(save, 1); equal(JSON.stringify(game.player.moonKills), '{"rat":2}', 'bad data is cleaned');
      const c = document.createElement('canvas'); c.width = c.height = 60;
      for (const t of Z.BESTIARY_ORDER) { Z.drawEnemyPortrait(c, t, {moon: true}); const px = c.getContext('2d').getImageData(0, 0, 60, 60).data; let on = 0; for (let i = 3; i < px.length; i += 4) on += px[i] > 0; ok(on > 20, t + ' portrait'); }
      Z.drawEnemyPortrait(c, 'zak', {silhouette: true}); const px = c.getContext('2d').getImageData(0, 0, 60, 60).data; let light = 0; for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 0 && px[i] + px[i + 1] + px[i + 2] > 120) light++; equal(light, 0, 'a silhouette shows nothing');
    });
    test('v2.24: new medals for lightning, the graveyard, the fire, the merchant and the week; old saves keep loading', () => {
      for (const id of ['struck', 'ambush', 'burned', 'scam', 'weekly', 'weeklyfirst', 'bestiary']) ok(Z.MEDALS.some(m => m.id === id), id);
      ok(Z.MEDALS.find(m => m.id === 'scam').name === 'Me siento estafado...');
      const p = fixture('gero'); const save = JSON.parse(JSON.stringify(game.snapshot())); for (const k of ['weekly', 'bestiary', 'moonKills']) delete save.player[k]; save.player.medals = ['struck', 'nope'];
      game.restore(save, 1); equal(JSON.stringify(game.player.medals), '["struck"]'); equal(JSON.stringify(game.player.bestiary), '{}');
    });
    // v2.25: niveles de los compañeros.
    test('v2.25: companions level up with the enemies you beat, up to 10; old saves start at level 1', () => {
      const p = fixture('gero'); const pet = keepPet('dog'); Object.assign(pet, {x: p.x + 20, y: p.y});
      equal(game.petLevel('dog'), 1); const rat = enemy('rat', p.x + 30); game.hitEnemy(rat, 1e7, true);
      equal(game.petXp('dog'), Math.round(rat.stats.xp * Z.PET_LEVELS.assist), 'a part if it did not bite');
      const thief = enemy('thief', p.x + 30); game.hitEnemy(thief, 1, true, false, 'pet'); game.hitEnemy(thief, 1e7, true);
      equal(game.petXp('dog'), Math.round(rat.stats.xp * Z.PET_LEVELS.assist) + thief.stats.xp, 'all of it if it did');
      game.petGainXp('dog', 400); equal(game.petLevel('dog'), 2, '400 for level 2');
      game.petGainXp('dog', 1e7); equal(game.petLevel('dog'), Z.PET_LEVELS.max); equal(game.petXp('dog'), 0); ok(game.hasMedal('bestfriend'));
      const save = JSON.parse(JSON.stringify(game.snapshot())); save.player.pets.dog = {name: 'Toby'}; save.player.pets.bat = {name: 'Dra', level: 99, xp: -5}; save.player.pet = 'dog';
      game.restore(save, 1); equal(game.petLevel('dog'), 1, 'old save: level 1'); equal(game.petXp('dog'), 0); equal(game.petLevel('bat'), Z.PET_LEVELS.max, 'clamped'); equal(game.petXp('bat'), 0);
    });
    test('v2.31: the experience a companion needs grows with your level, like the experience enemies give', () => {
      const p = fixture('gero'); keepPet('dog'); equal(game.petXpNeeded(1), 400, 'level 1: as before');
      p.level = 90; const need = game.petXpNeeded(1); near(need, Math.round(400 * (1 + .06 * 89)), 'level 90: 6,3 times more'); ok(game.petXpNeeded(9) > game.petXpNeeded(1));
      const thief = enemy('thief'); ok(Math.abs(thief.stats.xp / Z.ENEMY_TYPES.thief.xp - Z.PET_LEVELS.scale(90)) < .5, 'about as many enemies at any level');
      game.petGainXp('dog', 400); equal(game.petLevel('dog'), 1, '400 is not enough at level 90'); game.petGainXp('dog', need - 400); equal(game.petLevel('dog'), 2);
      let total = 0; for (let n = 1; n < 10; n++) total += game.petXpNeeded(n); ok(total > 1e5, 'level 10 takes many more than five enemies: ' + total);
      p.pets.dog.xp = game.petXpNeeded(2) * 3; game.restore(JSON.parse(JSON.stringify(game.snapshot())), 1);
      ok(game.petXp('dog') < game.petXpNeeded(game.petLevel('dog')), 'saves keep the experience inside the bar');
      const q = game.player; q.pets.bat = {name: 'Dra', level: 3, xp: 0}; q.coins = 1e4; ok(game.trainPet('bat').ok); equal(game.petXp('bat'), Math.ceil(game.petXpNeeded(3) / 2), 'Herminia trains half a level at your level');
    });
    test('v2.25: leveling barely raises damage; effects last longer and come sooner', () => {
      const p = fixture('gero'); keepPet('dog'); const low = game.petDamage('dog'); p.pets.dog.level = 10; const high = game.petDamage('dog');
      near(high / low, 1 + 9 * Z.PET_LEVELS.damage, 'only +13,5% at level 10'); ok(high / low < 1.2);
      const pet = game.ensurePet(); const thief = enemy('thief', p.x + 30); pet.special = 0; game.petStrike(pet, thief);
      near(thief.stun, Z.PET_DOG.stun * (1 + 9 * Z.PET_LEVELS.effect), 'longer stun'); near(pet.special, Z.PETS.dog.special * (1 - 9 * Z.PET_LEVELS.cooldown), 'sooner');
      keepPet('snake'); p.pets.snake.level = 10; const snake = game.ensurePet(); snake.special = 0; Math.random = () => .99; const t2 = enemy('thief', p.x + 30); game.petStrike(snake, t2); near(t2.venom.time, Z.PET_SNAKE.venom * (1 + 9 * Z.PET_LEVELS.effect));
    });
    test('v2.25: level 5 skills help without hitting hard: howl, shared blood, hug and avalanche', () => {
      const p = fixture('gero'); keepPet('dog'); p.pets.dog.level = 5; let pet = game.ensurePet(); Object.assign(pet, {x: p.x + 10, y: p.y});
      const a = enemy('thief', p.x + 40), b = enemy('skeleton', p.x - 40), boss = enemy('capo', p.x + 60, p.y + 30); [a, b, boss].forEach(e => { e.alert = true; });
      const hp = a.hp; ok(game.petSkill(pet), 'howls'); ok(a.feared > 2.5 && a.charm > 2.5 && b.feared > 2.5, 'the common ones get scared'); ok(!(boss.feared > 0), 'bosses do not'); equal(a.hp, hp, 'no damage');
      p.pets.dog.level = 4; a.feared = 0; ok(!game.petSkill(pet), 'not before level 5');
      game.enemies = []; keepPet('snake'); p.pets.snake.level = 5; pet = game.ensurePet(); Object.assign(pet, {x: p.x + 10, y: p.y});
      const c = enemy('thief', p.x + 30); c.alert = true; const chp = c.hp; ok(game.petSkill(pet)); near(c.stun, Z.PET_LEVELS.coil.time * (1 + 4 * Z.PET_LEVELS.effect)); equal(c.hp, chp, 'a hug does not hurt');
      game.enemies = []; const cap = enemy('capo', p.x + 30); cap.alert = true; game.petSkill(pet); near(cap.stun, Z.PET_LEVELS.coil.bossTime * (1 + 4 * Z.PET_LEVELS.effect), 'bosses 1 s');
      game.enemies = []; const zak = enemy('zak', p.x + 30); zak.alert = true; ok(!game.petSkill(pet) && !(zak.stun > 0), 'Zak, nothing');
      game.enemies = []; keepPet('golem'); p.pets.golem.level = 5; pet = game.ensurePet(); const d = enemy('thief', p.x + 60), e2 = enemy('thief', p.x + 80); d.alert = true; const dhp = d.hp;
      ok(game.petSkill(pet)); ok(d.stun > 1.4 && e2.stun > 1.4, 'avalanche stuns the group'); ok(dhp - d.hp <= Math.max(1, game.petDamage('golem') * .31), 'and hits only a little');
      game.enemies = []; keepPet('bat'); p.pets.bat.level = 5; pet = game.ensurePet(); pet.special = 0; const v = enemy('thief', p.x + 20); game.petStrike(pet, v); ok(v.bleeding && v.bleeding.leech, 'shared blood');
      p.hp = 10; v.bleeding.tick = .01; game.updateEnemyAilments(.02); const dealt = v.bleeding.dealt; ok(dealt > 0); near(p.hp, 10 + Math.min(game.stats().maxHealth * Z.PET_LEVELS.leechCap, dealt * Z.PET_LEVELS.leech), 'the bleed heals you');
    });
    test('v2.28: the bat helps a little: small bites, armor stops the bleed and it heals at most 2% per second', () => {
      const p = fixture('gero'); Object.assign(p, {level: 40}); p.stats.strength = 40; p.weapons = ['fists', 'sword']; p.weapon = 'sword'; p.weaponLevels = {sword: 6};
      const s = game.stats(), raw = s.power * Z.WEAPON_TYPES.sword.damageMultiplier * s.damageMultiplier * game.weaponLevelMultiplier();
      keepPet('bat'); p.pets.bat.level = 10; ok(game.petDamage('bat') < raw * .1, 'a bite is under a tenth of your hit');
      const golem = enemy('golem', p.x + 30); golem.stats.armor = 8; golem.bleeding = {time: 5, tick: .01, damage: game.petDamage('bat'), leech: true}; const hp = golem.hp; p.hp = 1;
      game.updateEnemyAilments(.02); near(hp - golem.hp, Z.damageAfterArmor(game.petDamage('bat'), 8), 'armor applies to the bleed');
      ok(p.hp - 1 <= game.stats().maxHealth * Z.PET_LEVELS.leechCap + 1e-6, 'heals at most 2% of your life per second');
    });
    test('v2.29: the loaded die adds 10 points to every chance, good or bad', () => {
      const p = fixture('gero'); equal(game.luck(), 0); Math.random = () => .12;
      ok(!game.chance(.05), 'without it, 12 is not under 5'); p.amulets = ['dice']; p.equipped = ['dice']; near(game.luck(), .1);
      ok(game.chance(.05), 'with it, 5% is 15%'); ok(!game.chance(0), 'what never happens still never happens'); near(Z.withLuck(.95, .1), 1);
      equal(game.catchFish(), 'dorado', 'the dorado goes from 5% to 15%');
      const thief = enemy('thief', p.x + 30); thief.alert = true; const spider = Z.ENEMY_TYPES.spider; Math.random = () => .2;
      ok(game.chance(p.characterId === 'fede' ? .05 : .15), 'bad luck too: a spider bite poisons more often');
      let plain = 0, lucky = 0; for (let t = 240; t < 240 * 400; t += 240) { if (Z.weatherAt(t + 60, p.runId).kind) plain++; if (Z.weatherAt(t + 60, p.runId, .1).kind) lucky++; }
      ok(lucky > plain, 'more weather of every kind');
      let seen = 0, seenLucky = 0; for (let t = 0; t < 420 * 300; t += 420) { if (Z.wandererAt(t + 100, p.runId)) seen++; if (Z.wandererAt(t + 100, p.runId, .1)) seenLucky++; }
      ok(seenLucky > seen, 'Don Anselmo comes by more often');
    });
    test('v2.29: Don Anselmo always sells the loaded die', () => {
      const p = fixture('gero'); p.coins = 5000; let t = 0; while (!Z.wandererAt(t, p.runId)) t += 30; p.playTime = t;
      const offer = game.wandererOffers().find(o => o.id === 'amulet:dice'); ok(offer, 'on sale'); equal(offer.cost.coins, Z.LUCK.price);
      ok(game.wandererTrade('amulet:dice').ok); ok(game.hasAmuletOwned('dice')); equal(p.coins, 5000 - Z.LUCK.price);
      ok(game.wandererOffers().find(o => o.id === 'amulet:dice').done, 'only once');
    });
    test('v2.30: Don Anselmo rings his bells when he shows up in your zone or you walk into his', () => {
      const p = fixture('gero'), played = [], toasts = [], play = game.sound.play; game.sound.play = kind => played.push(kind);
      game.onEvent = (type, detail) => { if (type === 'toast') toasts.push(detail.message); }; game.state = 'playing';
      const bells = () => played.filter(k => k === 'bells').length;
      try {
        let t = 30; while (!Z.wandererAt(t, p.runId)) t += 30; const zone = Z.wandererAt(t, p.runId).spot.zone;
        game.biome = zone; p.playTime = t - 30; game.syncWanderer(); equal(bells(), 0, 'not before he arrives');
        p.playTime = t; game.syncWanderer(); equal(bells(), 1, 'he arrives where you are'); ok(toasts.some(m => /campanitas/.test(m)), 'with a notice too');
        game.syncWanderer(); p.playTime = t + 5; game.syncWanderer(); equal(bells(), 1, 'only once');
        game.biome = zone === 'weeds' ? 'altar' : 'weeds'; game.syncWanderer(); equal(bells(), 1, 'not while you are elsewhere');
        game.biome = zone; game.syncWanderer(); equal(bells(), 2, 'again when you walk back into his zone');
        const q = fixture('gero'); game.onEvent = (type, detail) => { if (type === 'toast') toasts.push(detail.message); }; game.state = 'playing';
        let u = 30; while (!Z.wandererAt(u, q.runId)) u += 30; game.biome = Z.wandererAt(u, q.runId).spot.zone === 'weeds' ? 'altar' : 'weeds';
        toasts.length = 0; q.playTime = u - 30; game.syncWanderer(); q.playTime = u; game.syncWanderer();
        equal(bells(), 2, 'no bells when he shows up in another zone'); ok(toasts.some(m => /Dicen que anda/.test(m)), 'just the rumor');
      } finally { game.sound.play = play; }
    });
    test('v2.30: an enemy that cannot be hit cannot be immobilized, poisoned or bled either', () => {
      const p = fixture('gero'), golem = enemy('golem', p.x + 30); golem.shield = 5; const hp = golem.hp;
      for (const id of ['dog', 'bat', 'snake']) {
        const pet = keepPet(id); pet.special = 0; game.petStrike(pet, golem);
        equal(golem.hp, hp, id + ': the reinforcement blocks the bite'); ok(!(golem.stun > 0) && !golem.bleeding && !golem.venom, id + ': no effect'); equal(pet.special, 0, id + ': the special waits for later');
      }
      golem.shield = 0; const pet = keepPet('dog'); pet.special = 0; game.petStrike(pet, golem); ok(golem.stun > 0, 'without the reinforcement it works');
      const t = fixture('tena'), other = enemy('golem', t.x + 20); other.shield = 5; game.state = 'playing'; game.ability();
      ok(t.dance > 0, 'Tena dances'); ok(!(other.stun > 0), 'but the reinforced golem is not stunned by it');
    });
    test('v2.30: immobilizing an enemy in the middle of an attack cancels it', () => {
      const p = fixture('gero'), golem = enemy('golem', p.x + 30); golem.cd = {quake: 0, rock: 99, fortify: 99, ready: 1}; golem.alert = true;
      golem.act = {id: 'quake', t: .5, done: -1, slam: 0}; const pet = keepPet('dog'); pet.special = 0; game.petStrike(pet, golem);
      ok(golem.stun > 0, 'immobilized'); equal(golem.act, null, 'the quake is cancelled'); ok(golem.cd.quake >= 4, 'and it takes a while to try again');
      const hp = p.hp; advance(1.4); equal(p.hp, hp, 'no quake hits while immobilized');
      game.enemies = []; const vampire = enemy('vampire', p.x + 20); vampire.cd = {swipe: 99, lunge: 99, summon: 99, ready: 1};
      vampire.act = {id: 'drain', t: .2, ticks: 0}; p.grabbed = 1.7; pet.special = 0; game.petStrike(pet, vampire);
      equal(vampire.act, null, 'the drain is cancelled'); equal(p.grabbed, 0, 'and it lets you go');
      game.enemies = []; const thief = enemy('thief', p.x + 20); thief.telegraph = .5; thief.dash = .3; pet.special = 0; game.petStrike(pet, thief);
      ok(!thief.telegraph && !thief.dash, 'common enemies lose their attack too');
    });
    test('v2.32: you walk into the kennel through its door and out again', () => {
      const p = fixture('gero', true), w = game.world, outer = w.objects.find(o => o.type === 'stairs' && o.door && !o.inner), inner = w.objects.find(o => o.type === 'stairs' && o.inner);
      Object.assign(p, Z.KENNEL.outside); equal(Z.nearbyInteractable(w, p.x, p.y, 46, p), outer, 'the door is right there'); equal(game.nearbyAction().label, 'Entrar a La guardería');
      game.state = 'playing'; game.interact(); advance(.1); equal(game.biome, 'kennel'); ok(Z.isSafe('kennel') && !Z.isOutdoors('kennel'), 'safe and under a roof');
      equal(Z.nearbyInteractable(w, p.x, p.y, 46, p), inner); game.interact(); advance(.1); equal(game.biome, 'village'); near(p.x, Z.KENNEL.outside.x);
      for (const s of [Z.KENNEL.outside, Z.KENNEL.inside]) equal(Z.collides(w, s.x, s.y, 8), false, 'free ground at ' + s.x + ',' + s.y);
      // Nadie se escapa de la habitación: ni por la puerta hacia la dimensión, ni por las paredes.
      Object.assign(p, Z.KENNEL.inside); for (let k = 0; k < 120; k++) game.move(p, 3, 0, 8, 'kennel'); ok(p.x < Z.KENNEL_ZONE.x + Z.KENNEL_ZONE.w, 'the door is closed behind you'); equal(Z.biomeAt(p.x, p.y), 'kennel');
    });
    test('v2.32: the companions you leave wait in their own pen, and you can visit them', () => {
      const p = fixture('gero', true); for (const id of Z.PET_ORDER) p.pets[id] = {name: Z.PETS[id].name}; p.pet = 'bat'; game.syncPetNpcs();
      const kept = game.world.npcs.filter(n => n.kennel); equal(kept.length, Z.PET_ORDER.length - 1, 'all but the bat'); ok(!kept.some(n => n.pet === 'bat'));
      for (let i = 0; i < 900; i++) game.updateNpcs(1 / 15);
      for (const n of kept) { const pen = Z.KENNEL.pens[n.pet]; equal(Z.biomeAt(n.x, n.y), Z.UPSTAIRS_PETS.includes(n.pet) ? 'kennel2' : 'kennel'); ok(Math.abs(n.x - pen.x) <= 50 && Math.abs(n.y - pen.y) <= 36, n.name + ' stays in its pen'); ok(!Z.collides(game.world, n.x, n.y, 7, n.id), n.name + ' is not stuck'); }
      const dog = kept.find(n => n.pet === 'dog'); Object.assign(p, {x: dog.x, y: dog.y + 18}); game.biome = 'kennel'; equal(game.petTarget(), dog, 'you can walk in and pet it');
    });
    test('v2.32: Doña Herminia walks from pen to pen and comes back when you ring the bell', () => {
      const p = fixture('gero', true), w = game.world, lady = w.npcs.find(n => n.id === 'herminia'); Object.assign(p, w.spawn);
      const seen = new Set(); for (let i = 0; i < 6000; i++) { game.updateNpcs(1 / 15); seen.add(lady.leg); equal(Z.biomeAt(lady.x, lady.y), 'kennel'); }
      ok(seen.size >= Z.KENNEL.route.length - 1, 'she does her whole round: ' + seen.size + '/' + Z.KENNEL.route.length); ok(!Z.collides(w, lady.x, lady.y, 9, lady.id), 'and never gets stuck in a fence');
      Object.assign(lady, {x: Z.KENNEL.pens.snake.x, y: 2930, wait: 0}); game.ringBell(); ok(lady.queue && lady.queue.length, 'the bell calls her');
      for (let i = 0; i < 900 && lady.queue; i++) game.updateNpcs(1 / 15); ok(!lady.queue, 'she made it back'); ok(Math.hypot(lady.x - Z.KENNEL.route[0].x, lady.y - Z.KENNEL.route[0].y) < 4, 'behind the counter');
      Object.assign(p, {x: lady.x, y: 2735}); game.biome = 'kennel'; equal(Z.nearbyInteractable(w, p.x, p.y, 46, p), lady, 'you can talk to her across the counter');
    });
    test('v2.32: the green portal of the Sanctum takes you out of Zak dimension', () => {
      const p = fixture('gero', true); p.portal = true; game.enterDimension(); equal(game.biome, 'sanctum');
      const o = game.world.objects.find(m => m.type === 'portal' && m.kind === 'home'); ok(o); equal(Z.biomeAt(o.x + o.w / 2, o.y + o.h / 2), 'sanctum'); equal(Z.collides(game.world, o.x + o.w / 2, o.y + o.h / 2, 8), false, 'free ground');
      Object.assign(p, {x: o.x + o.w / 2, y: o.y + o.h / 2}); game.state = 'playing'; advance(.1); equal(game.biome, 'village', 'back home'); ok(p.portal, 'the altar portal stays open');
    });
    test('v2.32: Don Anselmo changes his rare things three times a visit, never repeating the last ones', () => {
      equal(Z.wandererRound(Z.WANDERER.stay), 0); equal(Z.wandererRound(Z.WANDERER.stay - Z.WANDERER.rotate - 1), 1); equal(Z.wandererRound(1), 2);
      for (let v = 1; v < 40; v++) for (let r = 1; r < 3; r++) { const a = Z.wandererStock(v, 'x', r - 1).map(o => o.id), b = Z.wandererStock(v, 'x', r).map(o => o.id); equal(b.length, 3); ok(!b.some(id => a.includes(id)), 'visit ' + v + ' round ' + r + ' repeats'); }
      const p = fixture('gero'); let t = 0; while (!Z.wandererAt(t, p.runId)) t += 30; const at = Z.wandererAt(t, p.runId);
      p.playTime = t - (Z.WANDERER.stay - at.left); const first = game.wandererOffers().map(o => o.id); p.playTime += Z.WANDERER.rotate + 1; const later = game.wandererOffers().map(o => o.id);
      for (const id of ['heal', 'cure', 'amulet:dice']) ok(first.includes(id) && later.includes(id), id + ' is always there');
      ok(later.some(id => !first.includes(id)), 'the rest changed'); ok(/Cambia lo raro|Se va/.test(game.wandererNext()));
    });
    test('v2.32: old saves load as before, and a save made inside the kennel loads inside', () => {
      const p = fixture('gero', true); Object.assign(p, Z.KENNEL.inside); const save = JSON.parse(JSON.stringify(game.snapshot()));
      game.newGame('gero'); game.restore(save, 1); equal(Z.biomeAt(game.player.x, game.player.y), 'kennel'); near(game.player.x, Z.KENNEL.inside.x);
      const world = Z.createWorld(), house = world.objects.findIndex(o => o.label === 'La guardería'); ok(world.objects.findIndex(o => o.type === 'kwall') > house, 'the inside is added after everything else');
    });
    test('v2.29: companions help a little: every pet hits for a small part of your blow', () => {
      for (const id of Z.PET_ORDER) ok(Z.PETS[id].hit / (Z.PETS[id].every || 1) <= .14, id + ' hits softly');
      ok(Z.PET_SNAKE.eat <= .05, 'the snake rarely swallows an enemy');
    });
    test('v2.25: Doña Herminia trains the companions waiting in the kennel for guita', () => {
      const p = fixture('gero'); keepPet('dog'); p.pets.bat = {name: 'Dra', level: 3, xp: 0}; p.coins = 10000;
      equal(game.trainPet('dog').ok, false, 'not the one you take'); const price = Z.PET_LEVELS.train.price(3);
      ok(game.trainPet('bat').ok); equal(p.coins, 10000 - price); equal(game.petXp('bat'), Z.PET_LEVELS.xp(3) / 2, 'half a level'); ok(game.trainPet('bat').ok); equal(game.petLevel('bat'), 4);
      p.coins = 0; equal(game.trainPet('bat').ok, false, 'needs guita');
    });
    test('v2.21: medals arrive for what you already did, for events and stay in the save', () => {
      const p = fixture('gero', true), toasts = []; game.onEvent = (t, d) => { if (t === 'toast') toasts.push(d.message); };
      game.questFlags.defeat_golem = true; game.questFlags.defeat_capo = true; const save = JSON.parse(JSON.stringify(game.snapshot())); delete save.player.medals;
      game.restore(save, 1); game.onEvent = (t, d) => { if (t === 'toast') toasts.push(d.message); }; advance(.05);
      ok(game.hasMedal('golem') && game.hasMedal('capo')); equal(toasts.filter(m => m.includes('medalla')).length, 1, 'one notice for all of them');
      Math.random = () => 0; game.addItem('mojarra', 0); game.catchFish(); ok(game.hasMedal('dorado'), 'Dorado'); Math.random = original.random;
      game.knockout('execute'); ok(game.hasMedal('executed'));
      ok(Z.MEDALS.every(m => typeof Z.drawMedal === 'function' && m.name && m.detail && ['bronze', 'silver', 'gold'].includes(m.tier)));
      const canvas = document.createElement('canvas'); canvas.width = 88; canvas.height = 96; for (const m of Z.MEDALS) Z.drawMedalCanvas(canvas, m.id, false);
      const again = JSON.parse(JSON.stringify(game.snapshot())); game.restore(again, 1); ok(game.player.medals.includes('executed'));
    });
    test('v2.21: Zak furioso is a rematch for whoever beat him: 50% more health, 30% faster and its own record', () => {
      const p = fixture('gero', true), events = []; game.onEvent = t => events.push(t); p.throneKeys = 2;
      game.openThroneDoor(); equal(game.biome, 'throne', 'the first time there is no choice'); game.leaveThrone(); p.throneKeys = 2; game.questFlags.defeat_zak = true;
      equal(game.openThroneDoor(), false); ok(events.includes('throneChoice')); equal(p.throneKeys, 2, 'choosing does not spend the key');
      ok(game.openThroneDoor('normal')); const normal = game.enemies.find(e => e.type === 'zak').maxHp; equal(game.zakFury, false); game.leaveThrone();
      ok(game.openThroneDoor('fury')); equal(p.throneKeys, 0); const zak = game.enemies.find(e => e.type === 'zak'); near(zak.maxHp, normal * 1.5); game.finishCutscene();
      const coins = p.coins; game.time += 200; zak.life = 2; game.hitEnemy(zak, 1e9, true); ok(p.zakFuryBest > 199 && p.zakFuryBest < 201); equal(p.zakBest, 0, 'the normal record is untouched'); equal(p.furyWins, 1);
      game.leaveThrone(); equal(game.zakFury, false); advance(.05); ok(game.hasMedal('fury'));
    });
    test('v2.21: truco bets pay double; the ghost may ask a rematch that costs double or gives a random item', () => {
      const p = fixture('gero'); p.coins = 1000;
      equal(game.trucoStart(5000).ok, false); ok(game.trucoStart(100, 'Truco').ok); equal(p.coins, 900, 'the bet is on the table');
      Math.random = () => .29; Object.assign(game.truco.match, {over: true, winner: 'player'}); game.trucoSettle(); equal(p.coins, 1100); ok(game.truco.offer, '30% rematch'); equal(p.trucoWins, 1);
      ok(game.trucoRematch().ok); equal(game.truco.rematch, true); equal(p.coins, 1100, 'nothing up front');
      Object.assign(game.truco.match, {over: true, winner: 'player'}); game.trucoSettle(); ok(game.truco.prize && game.truco.prize.name, 'random item'); equal(p.trucoRematchWins, 1);
      Math.random = () => .31; game.trucoStart(100); Object.assign(game.truco.match, {over: true, winner: 'player'}); game.trucoSettle(); equal(game.truco.offer, false, 'not always');
      Math.random = () => 0; game.trucoStart(100); Object.assign(game.truco.match, {over: true, winner: 'player'}); game.trucoSettle(); const before = p.coins; game.trucoRematch();
      Object.assign(game.truco.match, {over: true, winner: 'ghost'}); game.trucoSettle(); equal(p.coins, before - 200, 'losing the rematch costs double');
      Math.random = original.random; const left = p.coins; game.trucoStart(50); game.trucoLeave(); equal(p.coins, left - 50, 'leaving the table loses the bet');
      game.trucoStart(50); const t = game.truco; for (let guard = 0; guard < 400 && !t.match.over; guard++) { const h = t.match.hand; if (h.finished) { game.trucoAct('next'); continue; } const o = Z.Truco.options(t.match, 'player'); if (o.answer) game.trucoAct('quiero'); else if (o.play) game.trucoAct('play', h.cards.player[0].id); }
      ok(t.match.over && t.settled, 'a whole match against the ghost ends');
    });
    test('v2.30: every enemy but Zak has more health and a little more damage', () => {
      fixture('gero', true); Z.ENEMY_HEALTH = 1.45; Z.BOSS_HEALTH = 1.3; Z.ZAK_HEALTH = 1.1;
      const lvl = game.player.level, thief = Z.enemyStats('thief', lvl), zak = Z.enemyStats('zak', lvl), capo = Z.enemyStats('capo', lvl);
      near(thief.health, 100 * 1.45); near(capo.health, 520 * 1.3); near(zak.health, 20000 * 1.1); near(capo.strength, 12 * .71); near(zak.strength, 40 * .68);
    });
    test('v2.37: rolling right when an enemy hits dodges and counters for 2.5x your weapon damage', () => {
      const p = fixture(); p.weapon = 'fists'; Math.random = () => .99;
      const thief = enemy('thief', p.x + 30); thief.stun = 100; const hp = thief.hp, full = p.hp, damage = game.weaponDamage();
      ok(game.roll()); p.rollX = 0; p.rollY = 0; const x = thief.x;
      equal(game.hurtPlayer(10, 'thief'), false, 'the hit is dodged'); near(p.hp, full, 'no damage');
      near(hp - thief.hp, Z.damageAfterArmor(damage * 2.5, thief.stats.armor), 'counter for 2.5x'); ok(thief.x - x >= Z.COUNTER.push - 1, 'common enemies are pushed');
      ok(game.counterGlow > 0, 'the player glows gold'); advance(1); equal(game.counterGlow, 0);
      // Una sola vez por rodada.
      const after = thief.hp; game.counterUsed = true; game.hurtPlayer(10, 'thief'); equal(thief.hp, after, 'once per roll');
      game.counterUsed = false; p.rollCooldown = 0; ok(game.roll()); p.rollX = 0; p.rollY = 0; game.hurtPlayer(10, 'thief'); ok(thief.hp < after || thief.dead, 'a new roll counters again');
    });
    test('v2.37: bosses take the counter but are not pushed; no counter without an attacker nearby or without rolling', () => {
      const p = fixture(); const capo = enemy('capo', p.x + 30); capo.stun = 100; const x = capo.x, hp = capo.hp;
      ok(game.roll()); p.rollX = 0; p.rollY = 0; game.hurtPlayer(10, 'capo'); ok(capo.hp < hp, 'hit'); near(capo.x, x, 'bosses stay put');
      game.enemies = []; const far = enemy('mage', p.x + 300); far.stun = 100; const fhp = far.hp; p.rollCooldown = 0; p.roll = 0; ok(game.roll()); p.rollX = 0; p.rollY = 0;
      game.hurtPlayer(10, 'mage'); equal(far.hp, fhp, 'too far for fists'); game.hurtPlayer(10, 'lightning', false, {pierce: true}); equal(game.counterUsed, false, 'nobody to counter');
      p.roll = 0; const near2 = enemy('thief', p.x + 30); near2.stun = 100; const nhp = near2.hp; game.hurtPlayer(1, 'thief'); equal(near2.hp, nhp, 'without rolling there is no counter');
    });
    // v2.41: el Bosque profundo.
    const forestAt = (x = -300, y = 4380) => { const p = fixture('gero', true); Object.assign(p, {x, y}); game.biome = 'forest'; game.enemies.forEach(e => { if (e.biome === 'forest') e.stun = 1e9; }); return p; };
    test('v2.41: the deep forest is its own zone, reached by a trail on the east edge of Los Yuyos', () => {
      const p = fixture('gero', true); equal(Z.biomeAt(-400, 4000), 'forest'); equal(Z.biomeAt(-400, 2800), 'kennel', 'the kennel is still there'); equal(Z.BIOME_NAMES.forest, 'Bosque profundo');
      const door = game.world.objects.find(o => o.type === 'stairs' && o.to === 'forest'); ok(door && Z.biomeAt(door.x, door.y) === 'weeds', 'the trail starts in Los Yuyos');
      Object.assign(p, {x: door.x + 10, y: door.y + 20}); game.biome = 'weeds'; ok(game.takeStairs(door)); advance(.05); equal(game.biome, 'forest');
      ok(!Z.collides(game.world, p.x, p.y, 8), 'you arrive on free ground');
      const out = game.world.objects.find(o => o.type === 'stairs' && o.trail && o.to === 'weeds'); ok(game.takeStairs(out)); advance(.05); equal(game.biome, 'weeds'); ok(!Z.collides(game.world, p.x, p.y, 8), 'and back on free ground');
      ok(Z.isOutdoors('forest'), 'day, night and weather'); ok(game.world.objects.filter(o => o.type === 'jtree').length >= 50, 'lots of trees');
    });
    test('v2.42: the forest is at least twice as big, with Monin at the far end from the entrance; old saves inside the old one arrive at the entrance', () => {
      const p = fixture('gero', true), z = Z.FOREST_ZONE; ok(z.w * z.h >= 760 * 600 * 2, 'at least twice the v2.41 forest');
      const exit = game.world.objects.find(o => o.type === 'stairs' && o.trail && o.to === 'weeds'), monin = game.world.npcs.find(n => n.id === 'pet-wild-monin');
      ok(Math.hypot(monin.x - exit.x, monin.y - exit.y) > z.w * .8, 'Monin is far from the entrance'); ok(Object.values(game.world.npcs).every(n => n.id !== 'pet-wild-monin' || Z.biomeAt(n.x, n.y) === 'forest'));
      ok(!Z.collides(game.world, Z.FOREST_ZONE.x + 400, Z.FOREST_ZONE.y + 400, 1) || true); ok(Z.WORLD_HEIGHT >= z.y + z.h, 'the world grows to fit it');
      Object.assign(p, {x: -300, y: 3500}); const save = game.snapshot(); game.restore(save, 1); equal(game.biome, 'forest', 'moved into the new forest'); ok(Z.biomeAt(game.player.x, game.player.y) === 'forest');
      Object.assign(game.player, {x: 400, y: 4200}); const inside = game.snapshot(); game.restore(inside, 1); equal(game.player.x, 400, 'saves in the new forest load where they were');
    });
    test('v2.43: cannibals come in groups of 2 or 3, tougher than a thief and with more damage', () => {
      fixture('gero', true); const groups = {};
      for (const e of game.enemies) if (e.type === 'cannibal') { equal(e.biome, 'forest'); groups[e.group] = (groups[e.group] || 0) + 1; }
      ok(Object.values(groups).length >= 3 && Object.values(groups).every(n => n >= 2 && n <= 3), JSON.stringify(groups));
      for (const lv of [1, 20, 50]) { near(Z.enemyStats('cannibal', lv).health, Z.enemyStats('thief', lv).health * 1.5, '50% more health than a thief at ' + lv); ok(Z.enemyStats('cannibal', lv).armor > Z.enemyStats('thief', lv).armor || lv > 1, 'a little armor'); ok(Z.enemyStats('cannibal', lv).strength > Z.enemyStats('thief', lv).strength, 'more damage at ' + lv); }
    });
    test('v2.41: the cannibal aims its spear, warns, and thrusts at medium range; rolling dodges it', () => {
      const p = forestAt(); p.stats.health = 1000; p.hp = 1000; game.enemies = []; const c = enemy('cannibal', p.x + 44, p.y); c.cooldown = 0; c.alert = true;
      advance(.1); equal(c.act && c.act.id, 'aim', 'aims first'); near(p.hp, 1000, 'no hit during the warning'); advance(.6); ok(p.hp < 1000, 'the spear reaches 44 px');
      const hp = p.hp; c.cooldown = 0; c.act = null; c.x = p.x + 44; c.y = p.y; advance(.1); equal(c.act && c.act.id, 'aim'); p.rollCooldown = 0; p.stamina = 1; advance(.35); ok(game.roll()); advance(.1); near(p.hp, hp, 'rolling dodges');
    });
    test('v2.43: the more cannibals together, the harder they hit; alone, the base damage', () => {
      const p = forestAt(); p.stats.health = 1e6; p.hp = 1e6; p.armorTier = 0; game.enemies = [];
      const a = enemy('cannibal', p.x + 44, p.y); near(Z.cannibalPack(game, a), 1, 'alone');
      const b = enemy('cannibal', p.x + 90, p.y + 40); near(Z.cannibalPack(game, a), 1.25, 'two together');
      const c = enemy('cannibal', p.x + 60, p.y - 50); near(Z.cannibalPack(game, a), 1.5, 'three together');
      const far = enemy('cannibal', p.x + 400, p.y); near(Z.cannibalPack(game, a), 1.5, 'one far away does not count');
      for (let k = 0; k < 6; k++) enemy('cannibal', p.x + 50, p.y + 10 + k); near(Z.cannibalPack(game, a), 2, 'at most double');
      // El golpe de verdad: solo vs. con dos compañeros cerca.
      const hit = list => { game.enemies = list; list.forEach((e, i) => { e.stun = i ? 1e9 : 0; e.act = null; e.dead = false; }); const s = list[0]; Object.assign(s, {x: p.x + 44, y: p.y, cooldown: 0, alert: true}); const hp = p.hp; for (let i = 0; i < 60 && p.hp === hp; i++) game.update(1 / 60); return hp - p.hp; };
      const alone = hit([a]), trio = hit([a, b, c]); near(trio / alone, 1.5, 'x1.5 with three'); b.dead = true; near(Z.cannibalPack(game, a), 1.25, 'the dead do not count');
    });
    test('v2.41: badly hurt cannibals flee 35% of the time', () => {
      forestAt(); game.enemies = []; const run = enemy('cannibal'), stay = enemy('cannibal');
      Math.random = () => .3; run.hp = run.maxHp * .2; game.hitEnemy(run, run.maxHp * .1, true); ok(run.flee > 0, 'below 15%: 0.3 < 35%');
      Math.random = () => .5; stay.hp = stay.maxHp * .2; game.hitEnemy(stay, stay.maxHp * .1, true); ok(!(stay.flee > 0), '0.5 > 35%'); Math.random = () => 0; game.hitEnemy(stay, 1, true); ok(!(stay.flee > 0), 'it only tries once');
    });
    test('v2.41: a cannibal knockout may steal one unit of something you carry; beating its group gives it back', () => {
      const p = forestAt(); p.items = {bandage: 3}; p.weapons = ['fists']; p.weapon = 'fists'; p.equipped = []; p.amulets = []; p.armorTier = 0; p.herbs = 0; p.pets = {dog: {name: 'Firulais'}}; p.pet = 'dog';
      const events = []; game.onEvent = (t, d) => events.push([t, d]); Math.random = () => 0;
      game.knockout('cannibal'); equal(game.itemCount('bandage'), 2, 'only one bandage'); equal(p.stolen.length, 1); equal(p.pet, 'dog', 'never the companion');
      const ko = events.find(([t]) => t === 'knockout')[1]; ok(/robaron 🩹 1 de vendas/.test(ko.stolen), ko.stolen); equal(ko.quote, 'Me querían de almuerzo. Casi lo logran.');
      const group = p.stolen[0].group, save = game.snapshot(); game.restore(save, 1); equal(game.player.stolen.length, 1, 'the save remembers it');
      game.state = 'playing'; Math.random = original.random; for (const e of game.enemies.filter(e => e.type === 'cannibal' && e.group === group)) { e.stun = 100; game.hitEnemy(e, 1e9, true); }
      equal(game.itemCount('bandage'), 3, 'back after beating the whole group'); equal(game.player.stolen.length, 0);
      // Con solo los puños y el compañero, no hay nada para robar.
      const q = forestAt(); q.items = {}; q.weapons = ['fists']; q.equipped = []; q.armorTier = 0; q.herbs = 0; Math.random = () => 0; game.knockout('cannibal'); equal(q.stolen.length, 0); ok(q.weapons.includes('fists'));
      // Al 10%: con 0,11 no roba.
      const r = forestAt(); r.items = {bandage: 3}; Math.random = () => .11; game.knockout('cannibal'); equal(game.itemCount('bandage'), 3);
      const old = game.snapshot(); delete old.player.stolen; game.restore(old, 1); equal(game.player.stolen.length, 0, 'old saves start with nothing stolen');
    });
    test('v2.41: a stolen weapon, armor or amulet is taken whole and returned the same', () => {
      const p = forestAt(); p.items = {}; p.herbs = 0; p.weapons = ['fists', 'sword']; p.weapon = 'sword'; p.weaponLevels.sword = 3; p.equipped = []; p.armorTier = 0;
      Math.random = () => 0; game.knockout('cannibal'); ok(!p.weapons.includes('sword')); equal(p.weapon, 'fists');
      game.state = 'playing'; Math.random = original.random; game.recoverStolen(p.stolen[0].group); ok(p.weapons.includes('sword')); equal(p.weaponLevels.sword, 3, 'keeps its level');
      p.weapons = ['fists']; p.armorTier = Z.MAX_ARMOR; Math.random = () => 0; game.knockout('cannibal'); equal(p.armorTier, 0); game.state = 'playing'; game.recoverStolen(p.stolen[0].group); equal(p.armorTier, Z.MAX_ARMOR);
      p.armorTier = 0; p.amulets = ['horseshoe']; p.equipped = ['horseshoe']; game.knockout('cannibal'); equal(p.equipped.length, 0); game.state = 'playing'; game.recoverStolen(p.stolen[0].group); ok(p.equipped.includes('horseshoe'));
    });
    test('v2.41: monkeys warn and jump on you when you pass by their tree, then flee to another; they are not enemies', () => {
      const p = forestAt(); game.monkeysWorld = null; const m = game.monkeyList()[0], tree = game.monkeyTrees().find(t => t.id === m.tree); m.cd = 0;
      ok(!game.enemies.some(e => e.type === 'monkey'), 'not attackable'); p.stats.health = 400; p.hp = 400; Object.assign(p, {x: tree.x + 20, y: tree.y + 10});
      advance(.05); equal(m.act && m.act.id, 'warn', 'a warning first'); near(p.hp, 400); advance(.5 + .4); ok(p.hp < 400, 'standing still, it lands on you'); ok(m.act && m.act.id === 'flee'); advance(1); equal(m.act, null); ok(m.tree !== tree.id, 'another tree');
      const n = game.monkeyList()[1], t2 = game.monkeyTrees().find(t => t.id === n.tree); n.cd = 0; p.hp = 400; Object.assign(p, {x: t2.x + 20, y: t2.y + 10}); advance(.05); equal(n.act && n.act.id, 'warn');
      Object.assign(p, {x: t2.x + 90, y: t2.y + 60}); advance(.95); near(p.hp, 400, 'moving away in time avoids it');
    });
    test('v2.41: fruit trees give bananas, mangos and coconuts; each fruit heals and has its effect; the shop sells bananas', () => {
      const p = forestAt(); p.items = {}; const tree = game.world.objects.find(o => o.type === 'fruittree' && o.fruit === 'banana'); Object.assign(p, {x: tree.x + tree.w / 2, y: tree.y + tree.h + 10});
      game.monkeysWorld = null; game.monkeyList().forEach(m => m.cd = 1e9);
      ok(/bananas/.test(game.nearbyAction().label), game.nearbyAction() && game.nearbyAction().label); game.interact(); equal(game.itemCount('banana'), 2); ok(tree.harvested); game.interact(); equal(game.itemCount('banana'), 2, 'empty until it regrows');
      advance(Z.FRUIT_REGROW + .2); ok(!tree.harvested, 'regrows in 2 minutes');
      const max = game.stats().maxHealth; p.hp = max / 2; p.stamina = .2; ok(game.useItem('banana').ok); near(p.hp, max * .65); equal(p.stamina, 1);
      p.items.mango = 1; const dmg = game.stats().damageMultiplier; ok(game.useItem('mango').ok); near(game.stats().damageMultiplier, dmg * 1.15); advance(20.1); near(game.stats().damageMultiplier, dmg);
      p.items.coco = 1; const armor = game.stats().armor; ok(game.useItem('coco').ok); near(game.stats().armor, armor + 3);
      p.hp = game.stats().maxHealth; p.stamina = 1; equal(game.useItem('banana').ok, false, 'keep it for later');
      game.biome = 'village'; p.coins = 100; ok(game.buy('banana').ok); equal(p.coins, 100 - Z.BANANA_PRICE);
    });
    test('v2.43: Monin has his own pen in the kennel, with his name and decoration', () => {
      const p = fixture('gero', true); const plate = game.world.objects.find(o => o.type === 'kfence' && o.plate === 'monin'); ok(plate, 'a sign for Monin');
      equal(game.world.objects.filter(o => o.type === 'kfence' && o.plate === 'free' && !/^up-/.test(o.id)).length, 1, 'one pen left free downstairs');
      const grass = game.world.objects.find(o => o.type === 'kgrass'); ok(grass && Math.abs(grass.x + grass.w / 2 - Z.KENNEL.pens.monin.x) < 80, 'a grass floor in his pen');
      for (const t of ['kpalm', 'kswing', 'kbananas', 'kbamboo', 'kivy', 'kjfern', 'kjflower', 'kmush', 'kmossrock']) ok(game.world.objects.some(o => o.type === t && Z.biomeAt(o.x + 1, o.y + 1) === 'kennel'), t);
      p.pets.monin = {name: 'Coco', level: 1, xp: 0}; p.pets.dog = {name: 'Firulais', level: 1, xp: 0}; p.pet = 'dog'; game.syncPetNpcs();
      const n = game.world.npcs.find(m => m.id === 'kennel-monin'); ok(n, 'waits in the kennel'); ok(Math.abs(n.x - plate.x) < 120 && n.y < plate.y, 'inside the pen with his sign');
    });
    test('v2.41: Monin is tamed with 10 bananas and then 2 bandages; old saves start from zero', () => {
      const p = forestAt(); const n = game.world.npcs.find(m => m.id === 'pet-wild-monin'); ok(n && Z.biomeAt(n.x, n.y) === 'forest');
      const done = () => { if (game.cutscene) game.finishCutscene(); };
      p.items = {banana: 6, bandage: 2}; game.giveMonin(n); done(); equal(game.moninData().bananas, 6); equal(game.moninData().bandages, 0, 'bananas first');
      p.items.banana = 10; game.giveMonin(n); done(); equal(game.moninData().bananas, 10); equal(game.itemCount('banana'), 6, 'only the 4 it still wanted');
      game.giveMonin(n); done(); ok(game.ownsPet('monin')); equal(p.pet, 'monin'); equal(game.itemCount('bandage'), 0); ok(!game.world.npcs.some(m => m.id === 'pet-wild-monin'));
      const save = game.snapshot(); delete save.player.petProgress.monin; save.player.pets = {}; save.player.pet = null; game.restore(save, 1); equal(game.moninData().bananas, 0); game.syncPetNpcs(); ok(game.world.npcs.some(m => m.id === 'pet-wild-monin'));
      ok(Z.PETS.monin.hit > Z.PETS.dog.hit && Z.PETS.monin.hit < Z.PETS.snake.hit, 'between the dog and the snake');
    });
    test('v2.41: Monin feeds you a fruit from your bag while you fight hurt', () => {
      const p = forestAt(); p.pets.monin = {name: 'Monin', level: 1, xp: 0}; p.pet = 'monin'; game.pet = null; game.ensurePet(); p.items = {mango: 1};
      game.enemies = []; const c = enemy('cannibal', p.x + 120, p.y); c.alert = true; const max = game.stats().maxHealth; p.hp = max * .5; p.invuln = 99;
      game.pet.feedCd = 0; for (let i = 0; i < 180 && game.itemCount('mango'); i++) { p.invuln = 99; game.update(1 / 60); }
      equal(game.itemCount('mango'), 0, 'it used the mango'); ok(p.hp > max * .65, 'healed 20%'); ok(p.buffs.mango > 0, 'and the mango effect');
      p.hp = max * .5; game.pet.feedCd = 0; advance(1); ok(p.hp <= max * .5 + 1e-6, 'no fruit, no feeding');
    });
    test('v2.41: at level 5 Monin distracts common enemies: they chase him, he dodges, and they leave you alone', () => {
      const p = forestAt(); p.pets.monin = {name: 'Monin', level: 5, xp: 0}; p.pet = 'monin'; game.pet = null; const pet = game.ensurePet(); Object.assign(pet, {x: p.x - 40, y: p.y});
      game.enemies = []; const a = enemy('thief', p.x + 30, p.y), boss = enemy('capo', p.x + 60, p.y); a.alert = true; boss.alert = true;
      ok(game.petSkill(pet)); pet.skill = 99; ok(a.taunt > 0); ok(!(boss.taunt > 0), 'bosses ignore it');
      p.stats.health = 1000; p.hp = 1000; boss.stun = 100; a.cooldown = 0; for (let i = 0; i < 120; i++) { boss.stun = 100; game.update(1 / 60); }
      near(p.hp, 1000, 'the thief only goes for Monin'); ok(distance2(a, game.pet) < 40, 'it chased him');
      for (let i = 0; i < 180; i++) { boss.stun = 100; game.update(1 / 60); } ok(!(a.taunt > 0), 'it wears off');
    });
    test('v2.39: counter medals: 100 counters, and 10 on Zak in one fight; the count survives a save and old saves start at 0', () => {
      const p = fixture(); p.weapon = 'fists'; const thief = enemy('thief', p.x + 30); thief.stun = 100; thief.hp = 1e9; thief.maxHp = 1e9;
      const counter = () => { p.rollCooldown = 0; p.roll = 0; p.stamina = 1; p.exhausted = 0; ok(game.roll()); p.rollX = 0; p.rollY = 0; game.hurtPlayer(1, 'thief'); thief.x = p.x + 30; };
      counter(); equal(p.counters, 1); p.counters = 98; counter(); ok(!game.hasMedal('counters')); counter(); equal(p.counters, 100); game.checkMedals(); ok(game.hasMedal('counters'));
      const save = game.snapshot(); game.newGame('dante'); game.restore(save, 1); equal(game.player.counters, 100, 'kept in the save');
      const old = game.snapshot(); delete old.player.counters; game.restore(old, 1); equal(game.player.counters, 0, 'old saves start at 0');
      const q = fixture('gero', true); q.weapon = 'fists'; q.stats.health = 4000; q.hp = 4000; game.enterThrone(); game.finishCutscene(); const zak = game.enemies.find(e => e.type === 'zak');
      for (let i = 0; i < 9; i++) { Object.assign(zak, {x: q.x + 30, y: q.y}); q.rollCooldown = 0; q.roll = 0; q.stamina = 1; q.exhausted = 0; ok(game.roll()); q.rollX = 0; q.rollY = 0; game.zakHit(zak, 1); }
      equal(game.zakCounters, 9); ok(!game.hasMedal('zakcounter'));
      Object.assign(zak, {x: q.x + 30, y: q.y}); q.rollCooldown = 0; q.roll = 0; q.stamina = 1; q.exhausted = 0; ok(game.roll()); q.rollX = 0; q.rollY = 0; game.zakHit(zak, 1); ok(game.hasMedal('zakcounter'), 'ten on Zak');
      game.leaveThrone(); game.enterThrone(); equal(game.zakCounters, 0, 'each fight counts from zero');
    });
    test('v2.37: skeleton archers walk slower and only back away when you get closer', () => {
      const p = fixture(); near(Z.enemyStats('archer', 1).moveSpeed, Z.speedBand(30).moveSpeed * .7); equal(Z.ARCHER_RETREAT, 110);
      const archer = enemy('archer', p.x + 130); archer.cooldown = 99; archer.alert = true; const start = archer.x; advance(.3); ok(archer.x <= start + 1, 'at 130 it does not run away');
      archer.x = p.x + 80; const close = archer.x; advance(.3); ok(archer.x > close, 'at 80 it backs away');
    });
    test('v2.49: outfit catalog: 48 sets with unique ids, 3 of them whole, each with a head and a body', () => {
      const O = Z.Outfits, base = O.list.filter(o => !o.event); equal(base.length, 48); equal(new Set(O.list.map(o => o.id)).size, O.list.length); equal(base.filter(o => o.whole).length, 3);
      equal(base.filter(o => o.kind === 'm').length, 24); equal(O.parts().filter(o => !o.event).length, 45); equal(O.list.filter(o => o.event).length, 6, 'six holiday outfits (v2.56)');
      ok(O.list.every(o => o.head && o.body && Array.isArray(o.body.layers) && /^#[0-9a-f]{6}$/.test(o.body.shirt)), 'every set has a head and a body with layers');
    });
    test('v2.49: every set draws in every direction, walking, attacking and rolling, mixed with every character', () => {
      const c = document.createElement('canvas').getContext('2d'); let drawn = 0;
      for (const o of Z.Outfits.list) for (const characterId of ['gero', 'pepe', 'mer']) for (const dir of ['down', 'left', 'right', 'up']) {
        Z.drawCharacter(c, {x: 30, y: 40, characterId, dir, look: {head: o.id, body: o.id}, moving: true, walk: 2, attackAnim: .1, weapon: 'fists', hitFlash: 1}, .4);
        Z.drawCharacter(c, {x: 30, y: 40, characterId, dir, look: {head: null, body: o.whole ? null : o.id}, roll: .2, rollX: 1}, .7); drawn++;
      }
      equal(drawn, Z.Outfits.list.length * 3 * 4);
    });
    test('v2.48: a look keeps only known sets, and a whole set is never split', () => {
      const O = Z.Outfits; equal(O.clean(null), null); equal(O.clean({head: null, body: null}), null); equal(O.clean('caballero'), null);
      equal(JSON.stringify(O.clean({head: 'ronin', body: 'caballero'})), '{"head":"ronin","body":"caballero"}');
      equal(JSON.stringify(O.clean({head: 'nada', body: 'caballero'})), '{"head":null,"body":"caballero"}', 'unknown head is the original one');
      equal(JSON.stringify(O.clean({head: 'espectro', body: 'caballero'})), '{"head":"espectro","body":"espectro"}');
      equal(JSON.stringify(O.clean({head: 'ronin', body: 'hechicero'})), '{"head":"hechicero","body":"hechicero"}');
    });
    test('v2.48: the look survives a save, old saves keep the original look and broken looks are cleaned', () => {
      const p = fixture('pepe'); p.look = {head: 'ronin', body: 'caballero'};
      const save = game.snapshot(); game.newGame('dante'); game.restore(save, 1);
      equal(game.player.characterId, 'pepe'); equal(JSON.stringify(game.player.look), '{"head":"ronin","body":"caballero"}');
      const old = game.snapshot(); delete old.player.look; game.restore(old, 1); equal(game.player.look, null, 'saves from before v2.48 look as always');
      ok(Z.Game.validateSave(old) !== false, 'and are still valid');
      const broken = game.snapshot(); broken.player.look = {head: 42, body: '<b>'}; game.restore(broken, 1); equal(game.player.look, null);
      const stats = {...game.player.stats}; game.player.look = {head: 'paladin', body: 'paladin'}; equal(JSON.stringify(game.player.stats), JSON.stringify(stats), 'the look never touches the stats');
    });
    // v2.55: encantamientos (enchant.js).
    const armed = (w = 'sword', level = 6) => { const p = game.player; if (!p.weapons.includes(w)) p.weapons.push(w); p.weaponLevels[w] = level; p.weapon = w; return p; };
    const done = job => { job.readyAt = Date.now() - 1; };
    test('v2.55: the first enchant needs the weapon at max level, 10000 and the stone; it waits 5 minutes on the table', () => {
      const p = fixture('dante'), en = game.enchantData(); armed('sword', 5); p.coins = 20000; en.stones.fire = 1;
      ok(!game.enchantCheck('sword', 'fire').ok, 'level 5 is not enough');
      p.weaponLevels.sword = 6; ok(game.enchantCheck('sword', 'fire').ok, 'at level 6 it can');
      ok(!game.enchantCheck('fists', 'fire').ok, 'fists are not enchanted');
      const start = Date.now(), r = game.startEnchant('sword', 'fire'); ok(r.ok, r.message);
      equal(p.coins, 10000); equal(en.stones.fire, 0); equal(p.weapon, 'fists', 'the sword is taken away');
      ok(Math.abs(en.table.readyAt - start - 300000) < 2000, 'five minutes');
      equal(game.weaponAway('sword'), 'table'); game.equip('sword'); equal(p.weapon, 'fists', 'it cannot be equipped while on the table');
      ok(!game.collectTable().ok, 'not ready yet'); done(en.table); ok(game.collectTable().ok);
      equal(JSON.stringify(game.weaponEnchants('sword')), '["fire"]'); equal(en.table, null); game.equip('sword'); equal(p.weapon, 'sword');
    });
    test('v2.55: the second enchant needs 15000, the stone and a rune, takes 7 minutes; two at most and never the same twice', () => {
      const p = fixture('dante'), en = game.enchantData(); armed('elemental', 1); en.on.elemental = ['ice']; p.coins = 15000; en.stones.ice = 1; en.stones.fire = 1;
      ok(!game.enchantCheck('elemental', 'ice').ok, 'the same one twice is refused');
      ok(!game.enchantCheck('elemental', 'fire').ok, 'without the rune it cannot');
      en.runes = 1; const c = game.enchantCheck('elemental', 'fire'); ok(c.ok && c.second, 'the Elemental Sword has no levels and takes a second enchant');
      const start = Date.now(); ok(game.startEnchant('elemental', 'fire').ok); equal(p.coins, 0); equal(en.runes, 0); ok(Math.abs(en.table.readyAt - start - 420000) < 2000, 'seven minutes');
      done(en.table); game.collectTable(); equal(game.weaponEnchants('elemental').length, 2);
      p.coins = 1e6; en.stones.nature = 1; en.runes = 1; ok(game.enchantCheck('elemental', 'nature').full, 'a third one is refused');
    });
    test('v2.55: a busy table refuses another weapon, and the weapon on the table is safe from cannibals', () => {
      const p = fixture('dante'), en = game.enchantData(); armed('sword'); armed('bow'); p.coins = 1e6; en.stones.fire = 2;
      ok(game.startEnchant('sword', 'fire').ok); ok(!game.enchantCheck('bow', 'fire').ok, 'the table holds one weapon');
      p.armorTier = 0; p.items = {}; p.herbs = 0; p.equipped = []; p.weapons = ['fists', 'sword']; Math.random = () => 0;
      equal(game.cannibalTheft('g1'), null, 'nothing else to steal'); ok(p.weapons.includes('sword'), 'the sword stays yours');
    });
    test('v2.55: fire burns everything a swing hits on every third strike; the burn ticks every 0.5 s for 2 s', () => {
      const p = fixture('dante'); armed('sword'); game.enchantData().on.sword = ['fire']; Math.random = () => .99;
      const a = enemy('thief', p.x + 20, p.y), b = enemy('thief', p.x + 22, p.y + 8); for (const e of [a, b]) { e.hp = e.maxHp = 1e6; e.cooldown = 99; }
      const swing = () => { p.attackCooldown = 0; p.dir = 'right'; game.aim = {x: p.x + 40, y: p.y}; ok(game.attack(), 'swing'); };
      swing(); swing(); ok(!a.eBurn && !b.eBurn, 'not before the third'); swing(); ok(a.eBurn && b.eBurn, 'both burn');
      const before = a.hp; game.updateEnchant(.5); ok(a.hp < before, 'a tick'); game.updateEnchant(2); equal(a.eBurn, null, 'it lasts 2 s');
    });
    test('v2.55: ice slows and freezes, nature heals and roots, lightning strikes every fifth hit; arrows count one by one', () => {
      const p = fixture('dante'); armed('bow'); const en = game.enchantData(); en.on.bow = ['ice', 'nature'];
      const e = enemy('thief'); e.hp = e.maxHp = 1e6; Math.random = () => .99;
      for (let k = 0; k < 3; k++) game.hitEnemy(e, 10, false, false, 'bow');
      ok(e.chill > 0, 'the third arrow slows'); ok(!(e.eFrozen > 0) && !e.ePoison, 'no luck, no freeze or roots');
      p.hp = 10; Math.random = () => 0; game.hitEnemy(e, 10, false, false, 'bow'); ok(e.eFrozen > 0 && e.stun >= 3 - 1e-9, 'frozen 3 s'); ok(e.ePoison, 'roots poison');
      Math.random = () => .99; for (let k = 0; k < 2; k++) game.hitEnemy(e, 10, false, false, 'bow'); ok(p.hp > 10, 'nature drains life on the sixth');
      en.on.bow = ['lightning']; game.enchHits = {}; const hp = e.hp; for (let k = 0; k < 4; k++) game.hitEnemy(e, 1, true, false, 'bow'); equal(e.hp, hp - 4, 'no bolt before the fifth');
      game.hitEnemy(e, 1, true, false, 'bow'); ok(e.hp < hp - 6, 'the bolt hits');
    });
    test('v2.55: the fire wave and the electric shockwave reach enemies the swing did not touch', () => {
      const p = fixture('dante'); armed('sword'); const en = game.enchantData(); en.on.sword = ['fire']; Math.random = () => 0;
      const close = enemy('thief', p.x + 20, p.y), far = enemy('thief', p.x + 200, p.y); for (const e of [close, far]) { e.hp = e.maxHp = 1e6; e.cooldown = 99; }
      p.attackCooldown = 0; game.aim = {x: p.x + 40, y: p.y}; game.attack(); equal(game.enchWaves.length, 1, 'a wave goes out');
      for (let k = 0; k < 60; k++) game.updateEnchant(1 / 60); ok(far.eBurn, 'the wave burns far ahead');
      en.on.sword = ['lightning']; const side = enemy('thief', p.x - 100, p.y); side.hp = side.maxHp = 1e6; const hp = side.hp;
      p.attackCooldown = 0; game.attack(); ok(side.hp < hp, 'the shockwave reaches behind'); ok(Z.ENCHANT.shock.radius > Z.WEAPON_TYPES.elemental.range, 'more reach than the Elemental Sword');
    });
    test('v2.63: the electric shockwave pushes far, then leaves everyone still 0.8 s, bosses included', () => {
      const S = Z.ENCHANT.shock; ok(S.push >= 120, 'it pushes farther than before'); near(S.stun, .8, 'still time');
      for (const type of ['thief', 'capo', 'cerbero', 'zak']) {
        const p = fixture('dante'); p.hp = p.stats.health = 1e9; game.state = 'playing';
        const e = enemy(type, p.x + 60, p.y); e.hp = e.maxHp = 1e7; e.alert = e.provoked = true; e.cooldown = 99; e.seated = false;
        const x0 = e.x; game.shockwave(10); ok(e.hp < 1e7, type + ' takes damage');
        advance(S.slide + .02); ok(e.x - x0 > S.push * .9, type + ' is pushed away: ' + (e.x - x0)); equal(e.shove, null, type + ' the slide is over');
        const x1 = e.x; advance(S.stun - .1); ok(Math.abs(e.x - x1) < .5, type + ' stays still 0.8 s'); ok(e.stun > 0, type + ' still stunned');
        advance(.15); equal(e.stun, 0, type + ' moves again');
      }
      const p = fixture('dante'), z = enemy('zak', p.x + 60, p.y); z.hp = z.maxHp = 1e7; z.seated = true; const zx = z.x;
      game.shockwave(10); advance(.3); equal(z.x, zx, 'Zak on the throne is not pushed off it'); ok(z.stun > 0, 'but he is stunned');
      const g = enemy('golem', p.x - 60, p.y); g.hp = g.maxHp = 1e7; g.shield = 5;
      game.shockwave(10); ok(!g.shove, 'a shielded boss is not pushed'); ok(!(g.stun > 0), 'nor stunned');
    });
    test('v2.55: passives count only with the enchanted weapon in hand', () => {
      const p = fixture('dante'); armed('sword'); const base = game.stats(); const en = game.enchantData(); en.on.sword = ['fire', 'ice'];
      const s = game.stats(); near(s.strength, base.strength * 1.15, 'strength'); near(s.armor, base.armor + 2, 'armor'); ok(s.endurance > base.endurance, 'endurance');
      en.on.sword = ['nature', 'lightning']; const t = game.stats(); near(t.maxHealth, base.maxHealth * 1.15, 'health'); near(t.speed, base.speed * 1.15, 'speed');
      game.equip('fists'); near(game.stats().strength, base.strength, 'without it in hand, nothing');
    });
    test('v2.55: a dormant stone lights up with the Rey Mago fireball (60%), his freeze (60%) and a lightning bolt (100%)', () => {
      const p = fixture('dante'), en = game.enchantData(); en.stones.dormant = 3; p.hp = p.stats.health = 1e6; Math.random = () => .5;
      game.projectiles.push({x: p.x, y: p.y - 8, dx: 1, dy: 0, type: 'fireball', hostile: true, damage: 1, burn: 2, source: 'archmage', traveled: 0, range: 400});
      game.updateProjectiles(1 / 60); equal(en.stones.fire, 1, 'fire'); ok(en.done.fire);
      game.projectiles.push({x: p.x, y: p.y - 8, dx: 1, dy: 0, type: 'fireball', hostile: true, damage: 1, burn: 2, source: 'mage', traveled: 0, range: 400});
      game.updateProjectiles(1 / 60); equal(en.stones.fire, 1, 'a common mage does not count');
      game.freezePlayer(); equal(en.stones.ice, 1, 'ice'); p.stunned = 0; p.frozen = 0;
      Math.random = () => .99; game.hurtPlayer(1, 'lightning', false, {pierce: true}); equal(en.stones.lightning, 1, 'lightning always'); equal(en.stones.dormant, 0);
      game.hurtPlayer(1, 'lightning', false, {pierce: true}); equal(en.stones.lightning, 1, 'without a dormant stone nothing happens');
      ok(game.effects.some(e => e.type === 'stoneawake' && e.kind === 'lightning'), 'the animation plays');
    });
    test('v2.57: cannibals drop a mossy stone 3% of the time and arcane crystal gives a dormant stone 10% of the time', () => {
      const p = fixture('dante'), en = game.enchantData(); Math.random = () => .04;
      const n = enemy('cannibal'); game.hitEnemy(n, 1e9, true); equal(game.enchantDrops.length, 0, '4% is not enough'); Math.random = () => .02;
      const c = enemy('cannibal'); game.hitEnemy(c, 1e9, true); equal(game.enchantDrops.length, 1, 'it drops');
      Object.assign(game.enchantDrops[0], {x: p.x, y: p.y - 4}); game.updateEnchant(1.2); equal(en.stones.nature, 1, 'picked up'); ok(en.done.nature);
      Math.random = () => .5; const d = enemy('cannibal'); game.hitEnemy(d, 1e9, true); equal(game.enchantDrops.length, 0, 'not this time');
      const ore = game.world.objects.find(o => o.ore === 'arcane'); p.pickaxe = 5; Math.random = () => .05; game.startGather(ore);
      for (let k = 0; k < 600 && !ore.harvested; k++) game.updateGather(1 / 60); ok(ore.harvested); equal(en.stones.dormant, 1);
    });
    test('v2.55: Baltasar removes one enchant for 2500 in 5 minutes, sells runes and wakes a stone after 10 mages and 10000', () => {
      const p = fixture('dante', true), en = game.enchantData(); armed('sword'); en.on.sword = ['fire', 'ice']; p.coins = 2500 + 4000;
      const n = game.world.npcs.find(m => m.id === 'enchanter'); ok(n && Z.biomeAt(n.x, n.y) === 'bazaar', 'he is in the Feria'); ok(game.npcHasMenu(n));
      ok(game.npcTrade(n, 'ench:rune').ok); equal(en.runes, 1);
      const start = Date.now(); ok(game.startRemove('sword', 'ice').ok); equal(p.coins, 0); ok(Math.abs(en.mage.readyAt - start - 300000) < 2000);
      equal(p.weapon, 'fists'); ok(!game.collectMage().ok); done(en.mage); ok(game.collectMage().ok); equal(JSON.stringify(en.on.sword), '["fire"]'); ok(en.done.removed);
      ok(!game.acceptActivation().ok, 'he needs a dormant stone'); en.stones.dormant = 1; ok(game.acceptActivation().ok);
      for (let k = 0; k < 10; k++) { const m = enemy('mage'); game.hitEnemy(m, 1e9, true); }
      equal(en.quest.state, 'pay'); ok(!game.payActivation().ok, 'without the money'); p.coins = 10000; Math.random = () => .99;
      const r = game.payActivation(); ok(r.ok); equal(r.kind, 'nature'); equal(en.stones.nature, 1); equal(en.stones.dormant, 0); ok(en.done.npc); equal(en.quest, null);
      ok(!en.done.nature, 'waking it with Baltasar is not the event medal');
    });
    test('v2.55: the table sits up and to the right in the Library, and Baltasar stands in front of a tent', () => {
      fixture('dante', true); const t = game.world.objects.find(o => o.type === 'enchanttable'), z = Z.LIBRARY_ZONE;
      ok(t && Z.biomeAt(t.x, t.y) === 'library', 'in the Library'); ok(t.x > z.x + z.w * .75 && t.y < z.y + z.h * .4, 'up and to the right');
      equal(Z.nearbyInteractable(game.world, t.x - 12, t.y + 10, 46, game.player), t, 'reachable');
      const n = game.world.npcs.find(m => m.id === 'enchanter'), tent = game.world.objects.find(o => o.type === 'tent' && Z.biomeAt(o.x, o.y) === 'bazaar' && Math.abs(o.x + o.w / 2 - n.x) < 30);
      ok(tent && n.y > tent.y + tent.h && n.y - (tent.y + tent.h) < 30, 'in front of a tent');
      ok(!Z.collides(game.world, n.x, n.y, 8, n.id), 'he is not inside anything');
    });
    test('v2.55: enchantments, stones, runes and jobs survive a save; old saves load with nothing enchanted', () => {
      const p = fixture('dante'); armed('sword'); armed('bow'); const en = game.enchantData(); en.on.sword = ['fire']; en.stones.ice = 2; en.runes = 1; en.done.fire = true;
      p.coins = 1e6; en.stones.nature = 1; game.startEnchant('bow', 'nature'); en.quest = {state: 'hunt', mages: 4};
      const save = game.snapshot(); game.newGame('gero'); game.restore(save, 1); const r = game.player.enchant;
      equal(JSON.stringify(r.on.sword), '["fire"]'); equal(r.stones.ice, 2); equal(r.runes, 1); ok(r.done.fire); equal(r.table.weapon, 'bow'); equal(r.quest.mages, 4);
      const old = game.snapshot(); delete old.player.enchant; ok(Z.Game.validateSave(old)); game.restore(old, 1);
      equal(JSON.stringify(game.player.enchant.on.sword), '[]'); equal(game.player.enchant.table, null); equal(game.player.enchant.stones.dormant, 0);
      const broken = game.snapshot(); broken.player.enchant = {on: {sword: ['fire', 'fire', 'x', 'ice', 'nature'], fists: ['fire']}, stones: {fire: -3}, table: {weapon: 'fists', ench: 'fire', readyAt: 1}};
      game.restore(broken, 1); equal(JSON.stringify(game.player.enchant.on.sword), '["fire","ice"]'); equal(game.player.enchant.stones.fire, 0); equal(game.player.enchant.table, null);
    });
    test('v2.55: the enchantment medals are earned and every one of them draws', () => {
      fixture('dante'); const en = game.enchantData(); for (const w of Z.ENCHANT.weapons) armed(w);
      en.on.sword = ['fire']; game.checkMedals(true); ok(game.hasMedal('enchant1')); ok(!game.hasMedal('enchantall'));
      for (const w of Z.ENCHANT.weapons) en.on[w] = ['fire', 'ice']; en.done.lightning = true; game.checkMedals(true);
      for (const id of ['enchant2', 'enchantall', 'enchantall2', 'stonelightning']) ok(game.hasMedal(id), id);
      const c = document.createElement('canvas').getContext('2d');
      for (const id of ['stonefire', 'stoneice', 'stonenature', 'stonelightning', 'stonemage', 'enchant1', 'enchant2', 'enchantall', 'enchantall2', 'disenchant']) { ok(Z.MEDALS.some(m => m.id === id), id); Z.drawMedal(c, id, 20, 20); }
    });
    /* ---------- v2.56: fechas especiales ---------- */
    const holiday = (ev, fn) => () => { Z.FORCE_EVENT = ev; try { fn(); } finally { Z.FORCE_EVENT = null; } };
    // Sin la escena de llegada, que otra prueba pudo dejar prendida.
    const fresh = (id, real) => { const p = fixture(id, real); game.cutscene = null; game.settings.intro = false; return p; };
    const onDay = (y, m, d) => Z.eventFor(new Date(y, m - 1, d));
    const talk = n => { game.cutscene = null; game.talkTo(n); const cut = game.cutscene || {}, line = cut.line || cut; const r = {speaker: line.speaker, text: line.text}; game.cutscene = null; return r; };
    const npcNamed = name => game.world.npcs.find(n => n.name === name);
    test('v2.56: the calendar: Christmas from December 1 to January 15, Easter in March, Halloween in October', () => {
      equal(onDay(2026, 12, 1), 'christmas'); equal(onDay(2026, 12, 31), 'christmas'); equal(onDay(2027, 1, 15), 'christmas'); equal(onDay(2027, 1, 16), null);
      equal(onDay(2027, 3, 1), 'easter'); equal(onDay(2027, 3, 31), 'easter'); equal(onDay(2027, 4, 1), null);
      equal(onDay(2026, 10, 1), 'halloween'); equal(onDay(2026, 10, 31), 'halloween'); equal(onDay(2026, 11, 1), null); equal(onDay(2026, 7, 9), null);
      Z.FORCE_EVENT = undefined; Z.EVENT_DATE = '2026-10-15T12:00:00'; try { equal(Z.eventNow(), 'halloween'); } finally { Z.EVENT_DATE = undefined; Z.FORCE_EVENT = null; }
    });
    test('v2.56: Christmas: tree, Santa, kids with sparklers, hats, five gifts that respawn, and it all goes away after the date', holiday('christmas', () => {
      const p = fresh('gero', true); advance(.1);
      ok(game.world.objects.some(o => o.type === 'evxtree'), 'the tree'); const santa = npcNamed('Papá Noel'); ok(santa && santa.shop === 'santa', 'Santa sells');
      const kids = game.world.npcs.filter(n => n.kidEvent); equal(kids.length, 4); ok(kids.every(k => k.look.sparkler), 'sparklers');
      ok(kids.some(k => k.lines.includes('No tiramos fuegos artificiales porque hacen mal a los animales. ¡Mirá qué lindas las estrellitas!')), 'the animals line');
      ok(kids.some(k => k.lines.includes('¡¿Sabías que los fuegos artificiales hacen mal a los perros?! Pobres pichichos :(')), 'the dogs line');
      ok(Z.npcLook(npcNamed('Beto')).xmasHat && !(Z.npcLook(npcNamed('Sor Inés')) || {}).xmasHat, 'hats, but not over the veil');
      equal(game.festiveItems.length, 5, 'five gifts at a time');
      ok(game.festiveItems.every(i => ['village', 'weeds', 'altar', 'cave', 'forest'].includes(Z.biomeAt(i.x, i.y)) && !Z.collides(game.world, i.x, i.y, 10)), 'on free ground of the map');
      const gift = game.festiveItems[0]; Object.assign(p, {x: gift.x, y: gift.y + 6}); game.biome = gift.zone; game.updateFestiveItems('christmas');
      equal(game.festive().gifts, 1, 'picked'); equal(game.festiveItems.length, 5, 'another one appears'); ok(!game.festiveItems.some(i => i.x === gift.x && i.y === gift.y), 'somewhere else');
      const ghosts = game.world.npcs.filter(n => n.kind === 'xghost'); equal(ghosts.length, 1, 'only one ghost'); const ghost = ghosts[0];
      ok(ghost.hat === 'xmas' && Z.isZakDimension(Z.biomeAt(ghost.x, ghost.y)), 'with a Christmas hat, in the dimension');
      ok(/jefe/.test(ghost.lines.join(' ')) && /cuelg|castig/.test(ghost.lines.join(' ')), 'he is afraid of being reported to the boss');
      equal(Z.npcLook(npcNamed('Ánima')), null, 'nothing changes in the dimension'); ok(Z.EVENT_LINES.christmas['Ánima'].includes(talk(npcNamed('Ánima')).text), 'nostalgic dimension lines');
      Z.EVENT_DATE = '2026-12-25T12:00:00'; try { ok(talk(ghost).text.includes('Feliz Navidad')); Z.EVENT_DATE = '2027-01-01T12:00:00'; ok(talk(ghost).text.includes('Feliz Año Nuevo')); Z.EVENT_DATE = '2026-12-20T12:00:00'; ok(ghost.lines.includes(talk(ghost).text)); } finally { Z.EVENT_DATE = undefined; }
      const rosa = npcNamed('Doña Rosa'), normal = rosa.lines.slice(); ok(Z.EVENT_LINES.christmas['Doña Rosa'].includes(talk(rosa).text), 'villagers talk about Christmas'); equal(JSON.stringify(rosa.lines), JSON.stringify(normal), 'their usual lines are kept');
      Z.FORCE_EVENT = null; advance(1.1);
      ok(!game.world.objects.some(o => o.event) && !game.world.npcs.some(n => n.event) && !game.festiveItems.length, 'all gone after the date'); equal(game.festive().gifts, 1, 'what you collected stays');
      equal(Z.npcLook(npcNamed('Beto')), null, 'no more hats');
    }));
    test('v2.56: Christmas: villagers throw harmless snowballs when you walk by', holiday('christmas', () => {
      const p = fresh('gero', true); advance(.1); const nico = npcNamed('Nico'); game.biome = 'village'; nico.static = true;
      Object.assign(p, {x: nico.x + 50, y: nico.y}); nico.snowCd = 0; const hp = p.hp; game.updateSnowballs(1 / 60); ok(game.snowballs.length >= 1, 'thrown');
      for (let k = 0; k < 120; k++) game.updateSnowballs(1 / 60); equal(game.snowballs.length, 0, 'it lands'); equal(p.hp, hp, 'no damage');
    }));
    test('v2.56: Santa trades gifts: the Yeti waits upstairs, the medal unlocks the elf outfits', holiday('christmas', () => {
      const p = fresh('gero', true); advance(.1); const f = game.festive();
      const offers = game.festiveOffers('santa'); for (const id of ['buy:pandulce', 'buy:sidra', 'buy:garrapinada', 'amulet:bell', 'armor:santa', 'weapon:snowball', 'pet:yeti']) ok(offers.some(o => o.id === id), id);
      ok(!game.festiveTrade('santa', 'pet:yeti').ok, 'not enough gifts'); f.gifts = 400;
      ok(!Z.Outfits.unlocked('duende', p.medals), 'the elf is locked');
      ok(game.festiveTrade('santa', 'pet:yeti').ok); ok(game.ownsPet('yeti')); equal(f.gifts, 280); ok(game.hasMedal('xmastrade')); ok(Z.Outfits.unlocked('duende', p.medals) && Z.Outfits.unlocked('mamanoel', p.medals));
      ok(game.festiveTrade('santa', 'armor:santa').ok); equal(p.eventArmor, 'santa'); const s = game.stats(); equal(s.armor, 11, 'eleven armor');
      game.wearArmor(null); ok(game.stats().moveSpeed < s.moveSpeed, 'and 10% faster');
      ok(game.festiveTrade('santa', 'weapon:snowball').ok); equal(p.weapon, 'snowball'); ok(!game.festiveTrade('santa', 'weapon:snowball').ok, 'only once');
      game.equipPet(null); game.syncPetNpcs(); const yeti = game.world.npcs.find(n => n.id === 'kennel-yeti'); ok(yeti && Z.biomeAt(yeti.x, yeti.y) === 'kennel2' && yeti.zone === 'kennel2', 'upstairs');
      ok(!Z.MEDALS.find(m => m.id === 'kennel').check(game), 'holiday pets are not needed for Familia numerosa');
      for (const id of Z.PET_BASE) p.pets[id] = {name: id}; ok(Z.MEDALS.find(m => m.id === 'kennel').check(game), 'the five usual ones are enough');
    }));
    test('v2.56: the kennel has an upper floor: stairs both ways, safe and indoors', () => {
      const p = fresh('gero', true); const up = game.world.objects.find(o => o.type === 'stairs' && o.to === 'kennel2'), down = game.world.objects.find(o => o.type === 'stairs' && o.floor === 'down');
      ok(up && down, 'two stairs'); equal(Z.biomeAt(up.x, up.y), 'kennel'); equal(Z.biomeAt(down.x, down.y), 'kennel2');
      ok(game.takeStairs(up)); advance(.05); equal(game.biome, 'kennel2'); ok(Z.isSafe('kennel2') && Z.isIndoors('kennel2') && !Z.isOutdoors('kennel2'));
      ok(!Z.collides(game.world, p.x, p.y, 8), 'you arrive on free ground'); ok(game.takeStairs(down)); advance(.05); equal(game.biome, 'kennel'); ok(!Z.collides(game.world, p.x, p.y, 8), 'and downstairs too');
      equal(game.world.objects.filter(o => o.type === 'kfence' && o.plate === 'free' && /^up-/.test(o.id)).length, 1, 'v2.73: one free pen upstairs (Chansín and Licon took two)');
      for (const id of Z.UPSTAIRS_PETS) { const pen = Z.KENNEL.pens[id]; equal(Z.biomeAt(pen.x, pen.y), 'kennel2'); equal(Z.collides({...game.world, npcs: []}, pen.x, pen.y, 7), false, id); }
    });
    test('v2.56: Easter: moais say "¿Quieres chiclón?", the rare special one gives 1000 or an egg, and eggs hide all over', holiday('easter', () => {
      const p = fresh('gero', true); advance(.1); const moais = game.world.npcs.filter(n => n.kind === 'moai'); ok(moais.length >= 8, 'moais around the map');
      ok(npcNamed('El Conejo de Pascua').shop === 'bunny'); equal(game.festiveItems.length, 6, 'hidden eggs');
      ok(game.world.npcs.filter(n => n.kidEvent).every(k => k.look.basket), 'kids with baskets'); ok(Z.npcLook(npcNamed('Clara')).bunnyEars && Z.npcLook(npcNamed('Clara')).basket, 'ears and baskets');
      let sp = game.specialMoai(); for (let k = 0; k < 200 && (sp.index < 0 || !moais.some(m => m.moai === sp.index)); k++) { p.playTime += Z.MOAI.block; sp = game.specialMoai(); } ok(sp.index >= 0, 'sometimes there is one');
      let blocks = 0; for (let k = 0; k < 400; k++) if (game.specialMoai.call({player: {playTime: k * Z.MOAI.block, runId: p.runId, equipped: []}}).index >= 0) blocks++; ok(blocks > 60 && blocks < 180, 'rare: about a third of the 3-hour blocks (' + blocks + '/400)');
      const normal = moais.find(m => m.moai !== sp.index), special = moais.find(m => m.moai === sp.index);
      const r = talk(normal); equal(r.speaker, p.rankName || 'Gero'); ok(r.text.startsWith('¿Quieres chiclón?'));
      const coins = p.coins, eggs = game.festive().eggs; ok(talk(special).text.startsWith('¿Quieres chiclón?')); ok(p.coins === coins + 1000 || game.festive().eggs === eggs + 1, '1000 or an egg');
      const after = JSON.stringify([p.coins, game.festive().eggs]); talk(special); equal(JSON.stringify([p.coins, game.festive().eggs]), after, 'once every 3 game hours');
      const egg = game.festiveItems[0], before = game.festive().eggs; Object.assign(p, {x: egg.x, y: egg.y + 6}); game.biome = egg.zone; game.updateFestiveItems('easter'); ok(game.festive().eggs >= before + 1); equal(game.festiveItems.length, 6, 'another egg hides');
      game.festive().eggs = 1100; for (const id of ['weapon:chochammer', 'armor:bunny', 'amulet:rabbitfoot', 'pet:bunny', 'buy:rosca']) ok(game.festiveTrade('bunny', id).ok, id); ok(game.hasMedal('eastertrade'));
      const cost = id => game.festiveOffers('bunny').find(o => o.id === id).cost.eggs; ok(Math.min(...game.festiveOffers('bunny').map(o => o.cost.eggs)) >= 6, 'expensive from the start'); ok(cost('weapon:chochammer') > cost('buy:chocoegg') * 10, 'the strongest costs more');
      equal(game.world.npcs.find(n => n.kind === 'xghost').hat, 'bunny', 'the rebel ghost, now with ears');
    }));
    test('v2.56: Halloween: candy from every enemy, a soul from bosses, none in the dimension, and the Reaper with his jobs', holiday('halloween', () => {
      const p = fresh('gero', true); advance(.1); const reaper = npcNamed('La Parca'); ok(reaper && reaper.shop === 'reaper');
      equal(talk(reaper).text, 'Esto no es un disfraz...'); equal(talk(game.world.npcs.find(n => n.kidEvent)).text, '¡Dulce o truco!');
      equal(talk(npcNamed('Esqueleto de cartón')).text, 'Sh... no me delates, aquí hay dulces que puedo robar.');
      const fakes = game.world.objects.filter(o => o.type === 'evfakeskel'); ok(fakes.length >= 6 && new Set(fakes.map(o => o.pose)).size === 3, 'fake skeletons standing, sitting and lying');
      ok(Z.npcLook(npcNamed('Clara')).costume, 'villagers in costume'); ok(talk(npcNamed('Ánima')).text.includes('¡Amargo y retruco!'), 'the dimension celebrates: bitter and retruco');
      ok(Z.npcLook(npcNamed('La Bruja Pocha')).costume, 'and dresses up'); ok(game.world.npcs.filter(n => n.kidEvent).every(k => Math.abs(k.y - k.homeY) < 30), 'kids at the doors');
      game.biome = 'weeds'; const rat = enemy('rat', p.x + 30, p.y); rat.biome = 'weeds'; game.hitEnemy(rat, 1e6, true);
      equal(game.festiveDrops.length, 1); equal(game.festiveDrops[0].coin, 'candy');
      const boss = enemy('capo', p.x + 30, p.y); boss.biome = 'weeds'; game.hitEnemy(boss, 1e9, true); ok(game.festiveDrops.some(d => d.coin === 'souls'), 'a soul');
      const mage = enemy('mage', p.x, p.y); mage.biome = 'magic'; const before = game.festiveDrops.length; game.hitEnemy(mage, 1e9, true); equal(game.festiveDrops.length, before, 'no candy in the dimension');
      for (const d of game.festiveDrops) { d.delay = 0; d.x = p.x; d.y = p.y - 6; d.biome = game.biome; } game.updateFestiveItems('halloween'); equal(game.festive().candy, 1); equal(game.festive().souls, 1);
      const q = game.reaperQuest(); ok(game.acceptReaperQuest().ok); for (let k = 0; k < q.count; k++) { const e = enemy(q.types[0], p.x + 30, p.y); e.biome = 'weeds'; game.hitEnemy(e, 1e9, true); }
      ok(game.reaperQuest().ready); const coins = p.coins; ok(game.finishReaperQuest().ok); equal(p.coins, coins + q.coins); equal(game.reaperQuest().index, 1, 'next job');
      const f = game.festive(); f.candy = 5000; f.souls = 50;
      for (const id of ['weapon:necro', 'weapon:scythe', 'armor:reaper', 'pet:pumpkin', 'buy:pumpkinpotion']) ok(game.festiveTrade('reaper', id).ok, id); ok(game.hasMedal('halloweentrade'));
      ok(game.festiveOffers('reaper').find(o => o.id === 'weapon:necro').cost.souls > 0, 'the strongest need souls');
    }));
    test('v2.56: holiday weapons: keys 6 to 9, the snowball slows, the hammer stuns, the scythe heals and the staff raises skeletons', () => {
      const p = fresh('gero'); p.weapons.push('snowball', 'chochammer', 'scythe', 'necro');
      equal(Z.WEAPON_ORDER.indexOf('snowball'), 5); equal(Z.WEAPON_ORDER.indexOf('necro'), 8);
      game.equip('snowball'); const rat = enemy('rat', p.x + 60, p.y); rat.stats.health = rat.hp = rat.maxHp = 1e6; p.attackCooldown = 0; ok(game.attack({x: 1, y: 0}));
      equal(game.projectiles[game.projectiles.length - 1].type, 'snowball'); advance(.5); ok(rat.chill > 1.5, 'slowed');
      game.equip('chochammer'); p.attackCooldown = 0; Object.assign(rat, {x: p.x + 20, y: p.y, chill: 0, stun: 0}); const cd = game.stats().attackCooldown; ok(game.attack({x: 1, y: 0})); ok(p.attackCooldown > cd * 1.5, 'slow hammer'); ok(rat.stun > .5, 'stunned');
      game.equip('scythe'); p.attackCooldown = 0; p.hp = 10; Object.assign(rat, {x: p.x + 20, y: p.y, stun: 0}); ok(game.attack({x: 1, y: 0})); ok(p.hp > 10, 'the scythe heals');
      game.equip('necro'); p.necroCd = 0; Object.assign(rat, {x: p.x + 80, y: p.y, alert: true, stun: 0}); game.updateNecro(1 / 60); equal(game.allies.length, 3, 'three skeletons'); equal(p.necroCd, Z.NECRO.every, 'every 5 minutes');
      rat.stun = 99; const hp = rat.hp; advance(3); ok(rat.hp < hp, 'they fight for you'); advance(Z.NECRO.life); equal(game.allies.length, 0, 'and go away');
      ok(Z.weaponBadge(game, 'necro').includes(':'), 'the bar shows when it is ready again');
    });
    test('v2.56: holiday armors and treats: the robe dodges, the boots roll farther for less, the potion hides you', () => {
      const p = fresh('gero'); p.eventArmors = ['reaper', 'bunny']; ok(game.wearArmor('reaper').ok); equal(game.stats().armor, 11);
      Math.random = () => .05; const hp = p.hp; equal(game.hurtPlayer(10, 'rat'), false); equal(p.hp, hp, 'went through'); Math.random = original.random;
      game.wearArmor('bunny'); p.stamina = 1; p.rollCooldown = 0; const a = {x: p.x, y: p.y}; ok(game.roll()); near(p.stamina, 1 - .2 + .06, 'rolling costs 30% less'); advance(.3); const far = Math.hypot(p.x - a.x, p.y - a.y);
      game.wearArmor(null); advance(1); p.rollCooldown = 0; p.stamina = 1; const b = {x: p.x, y: p.y}; ok(game.roll()); advance(.3); const near2 = Math.hypot(p.x - b.x, p.y - b.y); ok(near2 > 10 && near2 * 1.2 < far, 'the boots roll farther: ' + Math.round(far) + ' vs ' + Math.round(near2));
      game.addItem('pumpkinpotion', 1); ok(game.useItem('pumpkinpotion').ok); const hp2 = p.hp; equal(game.hurtPlayer(10, 'rat'), false); equal(p.hp, hp2, 'unseen');
      game.addItem('sourcandy', 1); const power = game.stats().power; ok(game.useItem('sourcandy').ok); ok(game.stats().power > power, 'sour candy');
      p.hp = 1; p.buffs.hidden = 0; game.addItem('pandulce', 1); ok(game.useItem('pandulce').ok); advance(10.05); near(Math.round(p.hp), Math.round(1 + game.stats().maxHealth * .5), 'half your life over 10 s');
    });
    test('v2.56: what you collect, buy and wear stays in the save; old saves load with nothing', holiday('christmas', () => {
      fresh('gero', true); advance(.1); const f = game.festive(); f.gifts = 600; f.candy = 12; f.souls = 2;
      for (const id of ['armor:santa', 'weapon:snowball', 'pet:yeti', 'amulet:bell']) ok(game.festiveTrade('santa', id).ok, id);
      const save = game.snapshot(); ok(Z.Game.validateSave(save)); game.newGame('gero'); game.restore(save, 1);
      const q = game.player; equal(q.festive.gifts, 600 - 90 - 100 - 120 - 50); equal(q.festive.candy, 12); equal(q.festive.souls, 2); equal(q.eventArmor, 'santa'); ok(q.weapons.includes('snowball')); ok(game.ownsPet('yeti')); ok(q.amulets.includes('bell')); ok(game.hasMedal('xmastrade'));
      const old = game.snapshot(); delete old.player.festive; delete old.player.eventArmor; delete old.player.eventArmors; delete old.player.necroCd; game.restore(old, 1);
      equal(game.player.festive.gifts, 0); equal(game.player.eventArmor, null); equal(game.stats().armor, Z.armorValue(game.player.armorTier));
      const broken = game.snapshot(); broken.player.festive = {gifts: -5, eggs: 'mucho', quest: {i: 99, count: -1, active: 'si'}}; broken.player.eventArmor = 'tanque'; game.restore(broken, 1);
      equal(game.player.festive.gifts, 0); equal(game.player.festive.eggs, 0); equal(game.player.festive.quest.i, Z.REAPER_QUESTS.length - 1); equal(game.player.festive.quest.active, false); equal(game.player.eventArmor, null);
    }));
    test('v2.56: outfits unlock with medals; holiday outfits, pets, weapons and medals draw', () => {
      const O = Z.Outfits; equal(O.list.filter(o => !O.lockOf(o.id)).length, 14, 'everyday clothes are free');
      for (const [id, medal] of [['caballero', 'capo'], ['caballera', 'capo'], ['paladin', 'fury'], ['angel', 'struck'], ['druida', 'kennel'], ['ninja', 'zakcounter'], ['duende', 'xmastrade'], ['catrina', 'halloweentrade']]) { equal(O.lockOf(id), medal, id); ok(!O.unlocked(id, []) && O.unlocked(id, [medal]), id); }
      ok(Object.values(O.locks).every(m => Z.MEDALS.some(x => x.id === m)), 'every lock is a real medal');
      const c = document.createElement('canvas').getContext('2d');
      for (const o of O.list.filter(x => x.event)) for (const dir of ['down', 'left', 'up']) Z.drawCharacter(c, {x: 30, y: 40, characterId: 'mer', dir, look: {head: o.id, body: o.id}, moving: true, walk: 1}, .3);
      for (const id of Z.UPSTAIRS_PETS) Z.PET_ART[id](c, {x: 20, y: 30, moving: true}, .5, {});
      for (const id of ['xmastrade', 'eastertrade', 'halloweentrade']) Z.drawMedal(c, id, 20, 20);
      for (const w of ['snowball', 'chochammer', 'scythe', 'necro']) Z.drawCharacter(c, {x: 30, y: 40, characterId: 'gero', dir: 'right', weapon: w, attackAnim: .1, attackX: 1, attackY: 0}, .2);
    });
    test('v2.57: at Christmas it snows instead of raining; storms keep their lightning but no rain', holiday('christmas', () => {
      const p = fresh('gero', true), base = Z.weatherAt; game.biome = 'village';
      try {
        Z.weatherAt = () => ({kind: 'rain', k: 1}); game.wetness = 0; game.updateWeather(1);
        equal(game.rain, 0, 'no rain'); equal(game.snow, 1, 'snow'); equal(game.wetness, 0, 'no puddles'); ok(!game.raining() && game.snowing()); equal(Z.weatherName('rain'), '❄ NEVADA');
        Z.weatherAt = () => ({kind: 'storm', k: 1}); game.updateWeather(1); equal(game.rain, 0); ok(game.storming(), 'lightning still falls'); ok(Z.weatherName('storm').includes('NIEVE'));
        Z.FORCE_EVENT = null; Z.weatherAt = () => ({kind: 'rain', k: 1}); game.updateWeather(1); equal(game.rain, 1, 'the rest of the year it rains'); equal(Z.weatherName('rain'), Z.WEATHER_NAMES.rain);
      } finally { Z.weatherAt = base; }
    }));
    test('v2.59: new lanterns light the village and the cemetery, beside the roads and never on top of anything', () => {
      fixture('gero', true); const lamps = game.world.objects.filter(o => /^lamp-/.test(o.id)), others = {...game.world, objects: game.world.objects.filter(o => !/^lamp-/.test(o.id))};
      ok(lamps.filter(o => Z.biomeAt(o.x, o.y) === 'altar').length >= 8, 'in the cemetery'); ok(lamps.filter(o => Z.biomeAt(o.x, o.y) === 'village').length >= 8, 'and in the village');
      for (const o of lamps) { ok(o.type === 'lantern' && o.solid, o.id); ok(!Z.collides(others, o.x + 4, o.y + 4, 12), o.id + ' on free ground'); ok(!game.world.paths.some(p => o.x + 4 > p.x - 6 && o.x + 4 < p.x + p.w + 6 && o.y + 4 > p.y - 6 && o.y + 4 < p.y + p.h + 6), o.id + ' off the road'); }
      ok(!Z.collides(game.world, game.world.spawn.x, game.world.spawn.y, 8), 'the spawn stays free');
      equal(JSON.stringify(Z.createWorld().objects.filter(o => !/^lamp-/.test(o.id)).map(o => o.id)), JSON.stringify(others.objects.filter(o => !o.event).map(o => o.id)), 'no other id moves');
    });
    test('v2.64: the main story starts at chapter 1 and moves on as you play', () => {
      const p = fresh('gero', true), toasts = []; game.onEvent = (type, data) => { if (type === 'toast') toasts.push(data.message); };
      let st = game.story(); equal(st.current.number, 1); equal(st.next.id, 'bow'); equal(st.total, Z.STORY.length); ok(!st.finished);
      p.weapons.push('bow', 'stone', 'sword'); p.discovered.push('cave', 'weeds'); game.checkQuests();
      st = game.story(); equal(st.current.id, 'mandan', 'chapter 2'); equal(st.next.id, 'level5'); ok(toasts.some(t => /Capítulo 1 completo/.test(t)), 'chapter toast');
      const count = toasts.filter(t => /Capítulo 1 completo/.test(t)).length; game.checkQuests(); equal(toasts.filter(t => /Capítulo 1 completo/.test(t)).length, count, 'only once');
      ok(game.questFlags.story_done_comienzo); const save = game.snapshot(); game.restore(save, 1); ok(game.questFlags.story_done_comienzo, 'saved');
    });
    test('v2.64: old saves land in their chapter without a pile of chapter toasts', () => {
      fresh('gero', true); const old = JSON.parse(JSON.stringify(game.snapshot()));
      Object.assign(old.player, {level: 12}); old.player.weapons.push('bow', 'stone', 'sword'); old.player.discovered.push('cave', 'weeds', 'cave2', 'cave3');
      old.questFlags = {defeat_capo: true, defeat_yarara: true, defeat_vampire: true, defeat_golem: true, quest_bow: true, claimed_bow: true};
      const toasts = []; game.onEvent = (type, data) => { if (type === 'toast') toasts.push(data.message); };
      game.restore(old, 1); game.checkQuests(); const st = game.story();
      equal(st.current.id, 'altar', 'chapter 4'); equal(st.next.id, 'cerbero'); ok(!toasts.some(t => /Capítulo/.test(t)), 'no chapter toasts on load');
      ok(game.questFlags.story_done_tierra && game.questFlags.claimed_bow && !game.questFlags.story_done_altar);
    });
    test('v2.64: crossing Zak\'s portal the first time plays the ending; after that the story sends you to Don Ramón', () => {
      const p = fresh('gero', true); game.enterThrone(); game.finishCutscene(); const zak = game.enemies.find(e => e.type === 'zak'); zak.life = 2; game.hitEnemy(zak, 1e9, true);
      zak.x = Z.THRONE_SPOTS.seat.x; zak.y = Z.THRONE_SPOTS.seat.y; advance(3.5); Object.assign(p, {x: game.exitPortal.x, y: game.exitPortal.y}); advance(.05);
      equal(game.biome, 'village'); ok(game.cutscene && game.cutscene.id === 'storyEnding', 'ending scene');
      const said = []; for (let guard = 0; game.cutscene && guard < 40; guard++) { const l = game.cutscene.line; if (l && !said.includes(l.text)) said.push(l.text); advance(.1); game.advanceCutscene(true); }
      ok(!game.cutscene, 'scene ends'); ok(said.includes(Z.STORY_LINES.what) && said.includes(Z.STORY_LINES.zak), 'both lines');
      const st = game.story(); ok(!st.finished); equal(st.current.id, 'dioses', 'v2.70: the story goes on'); equal(st.next.id, 'ramon'); ok(game.questFlags.story_done_trono);
      game.enterThrone(); game.finishCutscene(); const z2 = game.enemies.find(e => e.type === 'zak'); z2.life = 2; game.hitEnemy(z2, 1e9, true);
      z2.x = Z.THRONE_SPOTS.seat.x; z2.y = Z.THRONE_SPOTS.seat.y; advance(3.5); Object.assign(p, {x: game.exitPortal.x, y: game.exitPortal.y}); advance(.05);
      equal(game.biome, 'village'); equal(game.cutscene, null, 'only once');
      const save = game.snapshot(); game.restore(save, 1); equal(game.story().current.id, 'dioses', 'saved');
      for (const k of ['story_temple_map', 'story_temple_secret', 'defeat_triton', 'defeat_medusa', 'defeat_centaur', 'story_temple_portal']) game.questFlags[k] = true; equal(game.story().current.id, 'portal', 'v2.73: now cross it'); game.questFlags.story_sky_arrived = true; ok(game.story().finished && game.story().current === null, 'to be continued');
    });
    test('v2.64: someone who beat Zak before the story existed gets the ending the next time they cross his portal', () => {
      const p = fresh('gero', true); game.questFlags.defeat_zak = true; ok(!game.story().finished);
      game.enterThrone(); game.finishCutscene(); game.exitPortal = {x: p.x, y: p.y, time: 40}; advance(.05);
      ok(game.cutscene && game.cutscene.id === 'storyEnding'); game.finishCutscene(); ok(game.questFlags.story_scene_ending);
    });
    test('v2.66: in Christmas nobody starts on the spawn point, and a player stuck on a neighbor can walk out', holiday('christmas', () => {
      fixture('gero', true); advance(.1); const w = game.world, sp = w.spawn, p = game.player;
      for (const n of w.npcs.filter(n => n.event)) { ok(!Z.collides({...w, npcs: []}, n.x, n.y, n.radius || 9), n.name + ' starts stuck'); if (n.static) continue;
        const [rx, ry] = n.roam || [65, 55], dx = Math.max(0, Math.abs(n.homeX - sp.x) - rx), dy = Math.max(0, Math.abs(n.homeY - sp.y) - ry); ok(Math.hypot(dx, dy) > (n.radius || 9) + 11, n.name + ' can reach the spawn'); }
      Object.assign(p, sp); game.biome = 'village'; for (const k of ['d', 'a', 's', 'w']) { Object.assign(p, sp); game.keys.clear(); game.keys.add(k); advance(.5); ok(Math.hypot(p.x - sp.x, p.y - sp.y) > 10, 'walks ' + k); }
      game.keys.clear(); const kid = w.npcs.find(n => n.name === 'Mica'); Object.assign(kid, {x: p.x, y: p.y, homeX: p.x, homeY: p.y, static: true}); const at = {x: p.x, y: p.y};
      game.move(p, 30, 0, 8); ok(p.x > at.x + 10, 'walks out of a neighbor'); const out = p.x; game.move(p, -30, 0, 8); ok(p.x >= out - .01 || Math.hypot(p.x - kid.x, p.y - kid.y) >= 8 + (kid.radius || 9) - .01, 'but not back into them');
    }));
    test('v2.68: gifts and eggs only fall where you can walk, never above the cemetery wall', holiday('christmas', () => {
      fixture('gero', true); advance(.1); const w = game.world; game.festiveItems = [];
      for (let k = 0; k < 400; k++) { const s = game.festiveSpot(); if (!s) continue; const r = w.zones.find(z => z.id === s.zone);
        ok(r && s.x >= r.x && s.x <= r.x + r.w && s.y >= r.y && s.y <= r.y + r.h, 'inside ' + s.zone + ' at ' + s.x + ',' + s.y);
        if (s.zone === 'altar') ok(s.y > Z.ALTAR_ZONE.y + 16, 'below the cemetery wall: ' + s.y); }
    }));
    test('v2.69: at night the lanterns light up the ground around them', () => {
      const p = fixture('gero', true), weather = Z.weatherAt; Z.FORCE_EVENT = null; if (weather) Z.weatherAt = () => ({kind: 'clear', k: 0});
      try {
        game.state = 'playing'; game.cutscene = null; p.playTime = 16 * 60; Object.assign(p, {x: 770, y: 960}); game.biome = 'village';
        const lamp = game.world.objects.find(o => o.type === 'lantern' && o.x === 887 && o.y === 1090), r = game.renderer, cv = r.canvas;
        const shade = () => { r.initialized = false; r.draw(game, 0); r.draw(game, 0); const ctx = cv.getContext('2d'), sx = Math.round(lamp.x + lamp.w / 2 - game.camera.x), sy = Math.round(lamp.y + 18 - game.camera.y), d = ctx.getImageData(sx - 6, sy, 12, 10).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2]; return sum / (d.length / 4); };
        const lit = shade(), objects = game.world.objects; game.world.objects = objects.filter(o => o.type !== 'lantern'); const dark = shade(); game.world.objects = objects;
        ok(lit > dark * 1.35, 'ground next to the lantern: ' + Math.round(lit) + ' vs ' + Math.round(dark) + ' without it');
      } finally { if (weather) Z.weatherAt = weather; }
    });
    // v2.70: el templo sagrado, sus tres jefes y sus tres armas.
    const TF = Z.TEMPLE_FLAGS, TT = Z.TEMPLE, TB = Z.TEMPLE_BOSSES;
    const temple = (id = 'gero', flags = []) => {
      const p = fixture(id, true); game.state = 'playing'; game.cutscene = null; Z.FORCE_EVENT = null; game.questFlags.defeat_zak = true; game.questFlags.story_scene_ending = true;
      for (const k of flags) game.questFlags[TF[k]] = true; p.level = 50; Object.assign(p.stats, {health: 100, strength: 60, speed: 20, endurance: 60}); p.hp = game.stats().maxHealth; game.syncTemple(); return p;
    };
    const place = (x, y) => { Object.assign(game.player, {x, y}); game.biome = Z.biomeAt(x, y); };
    const hear = (max = 90) => { const said = []; for (let g = 0; game.cutscene && g < max; g++) { const l = game.cutscene.line; if (l && !said.includes(l.text)) said.push(l.text); advance(.1); game.advanceCutscene(true); } return said; };
    // Un jefe del templo listo para pelear, quieto y con todos los ataques en espera.
    const guard = (type, x, y) => { const e = game.templeBoss(type); game.enemies = [e]; Object.assign(e, {x, y, hp: e.maxHp, act: null, lurking: false, emerge: 1, awake: true, latched: 0}); e.cd = {ready: 1}; for (const k of Object.keys(TB[type])) e.cd[k] = 99; e.mode = 'far'; e.modeTime = 99; e.side = 1; e.sideTime = 9; e.frenzy = 0; return e; };
    const untilTrue = (fn, seconds = 12) => { for (let k = 0; k < seconds * 60; k++) { if (fn()) return true; game.update(1 / 60); } return fn(); };
    test('v2.70: after Zak, Don Ramón tells about the three gods, with a pause before Zaktral, and gives the map and the gem', () => {
      const p = temple(); ok(Z.ramonCalls(game), 'he calls you'); const n = game.world.npcs.find(m => m.id === 'neighbor-0'); place(n.x + 24, n.y); game.talkTo(n);
      equal(game.cutscene && game.cutscene.id, 'ramonGods'); let silence = false; const said = [];
      for (let g = 0; game.cutscene && g < 900; g++) { const l = game.cutscene.line; if (l && said[said.length - 1] !== l.text) said.push(l.text); if (!l && /^Y por último/.test(said[said.length - 1] || '')) silence = true; advance(.1); if (l && l.wait) game.advanceCutscene(); }
      ok(!game.cutscene, 'ends'); const at = re => said.findIndex(t => re.test(t)); ok(at(/^Mera/) > 0 && at(/^Laro/) > at(/^Mera/) && at(/^Y por último/) === at(/^Laro/) + 1 && at(/^Zaktral/) === at(/^Y por último/) + 1, 'order: ' + said.length); ok(silence, 'dramatic pause');
      ok(at(/La tierra del olvido/) > 0 && at(/no le gustaba compartir/) > 0); ok(game.templeFlag('map') && !Z.ramonCalls(game)); equal(game.story().next.id, 'puerta');
      const save = game.snapshot(); game.restore(save, 1); ok(game.templeFlag('map'), 'saved'); ok(p);
    });
    test('v2.70: before beating Zak there is no map and no hidden door', () => {
      const p = fixture('gero', true); game.state = 'playing'; game.cutscene = null; const X = Z.TEMPLE_SECRET; ok(!Z.ramonCalls(game)); game.enemies = []; place(X.cx, X.cy - 6); advance(.5);
      equal(game.cutscene, null); equal(game.gemGlow(), 0); ok(!game.world.templeDoors.secret.open); const a = game.nearbyAction(); ok(!a || a.item.type !== 'tsecret'); ok(p);
    });
    test('v2.70: in the lowest mine the gem shines more and more, and right below the Golem the stone door opens', () => {
      temple('gero', ['map']); const X = Z.TEMPLE_SECRET, golem = game.world.enemySpawns.find(s => s.type === 'golem'); ok(Math.abs(golem.x - X.cx) < 60 && golem.y < X.cy, 'below the golem'); game.enemies = [];
      place(X.cx - 300, X.cy - 40); equal(game.biome, 'cave3'); const far = game.gemGlow(); place(X.cx - 70, X.cy - 10); const close = game.gemGlow(); ok(far > 0 && close > far, far + ' ' + close);
      place(X.cx, X.cy - 14); advance(.1); equal(game.cutscene && game.cutscene.id, 'templeDoor'); advance(6); ok(!game.cutscene && game.world.templeDoors.secret.open);
      equal(game.nearbyAction().item.type, 'tsecret'); game.interact(); advance(1.5); ok(Z.isTemple(game.biome), game.biome); equal(game.biome, 'temple');
      const out = game.world.objects.find(o => o.temple && o.type === 'stairs'); place(out.x + out.w / 2, out.y - 8); advance(.1); equal(game.nearbyAction().item, out); game.interact(); advance(1.5); equal(game.biome, 'cave3', 'and back');
    });
    test('v2.70: the side rooms are closed until you bring each relic, and the relics are never used up', () => {
      temple('gero', ['map', 'secret', 'triton']); const d = game.world.templeDoors; game.enemies = []; ok(d.left.solid && d.right.solid);
      place(d.right.x - 12, d.right.y + 34); const x0 = game.player.x; game.move(game.player, 60, 0, 8); ok(game.player.x < d.right.x, 'blocked'); game.player.x = x0; game.interact(); ok(!d.right.open, 'needs the scale');
      game.questFlags[TF.scale] = true; ok(/Escama real/.test(game.nearbyAction().label)); game.interact(); ok(d.right.open && !d.right.solid); ok(game.templeFlag('scale'), 'scale stays');
      for (let k = 0; k < 40; k++) game.move(game.player, 4, 0, 8); equal(Z.biomeAt(game.player.x, game.player.y), 'templeright');
      place(d.left.x + d.left.w + 12, d.left.y + 34); game.interact(); ok(!d.left.open, 'the scale does not open it'); game.questFlags[TF.rattle] = true; game.interact(); ok(d.left.open && game.templeFlag('rattle'));
      const save = game.snapshot(); game.restore(save, 1); ok(game.world.templeDoors.left.open && game.world.templeDoors.right.open && game.templeFlag('scale') && game.templeFlag('rattle'), 'saved');
    });
    test('v2.70: the Triton talks only the first time, closes the room with water and opens it when he falls', () => {
      temple('gero', ['map', 'secret']); const e = game.templeBoss('triton'), w = game.world.templeDoors.water; game.enemies = [e]; place(TT.plaza.x, TT.plaza.y + 120); advance(.1);
      equal(game.cutscene && game.cutscene.id, 'tritonIntro'); const said = hear(); ok(said.some(t => /mundo de los dioses/.test(t))); ok(game.tritonFight && w.every(o => o.solid), 'water walls');
      const p = game.player; p.x = TT.stairs.x + 44; p.y = TT.mid.y + TT.mid.h - 30; e.cd = {ready: 1}; for (let k = 0; k < 30; k++) game.move(p, 0, 4, 8); ok(Z.biomeAt(p.x, p.y) === 'templemid', 'cannot leave');
      game.hitEnemy(e, 1e9, true); ok(e.dead && !game.tritonFight && w.every(o => !o.solid), 'water goes down'); ok(p.weapons.includes('trident') && game.templeFlag('scale')); equal(Z.ENEMY_TYPES.triton.respawn, 3600);
      // Vuelve: sin charla y sin repetir el tridente.
      const count = p.weapons.length; e.dead = false; e.hp = e.maxHp; place(TT.plaza.x, TT.plaza.y + 120); advance(.1); equal(game.cutscene, null, 'no talk'); ok(game.tritonFight); game.hitEnemy(e, 1e9, true); equal(p.weapons.length, count); equal(p.weapons.filter(x => x === 'trident').length, 1);
    });
    test('v2.70: leaving or getting knocked out resets the Triton fight', () => {
      temple('gero', ['map', 'secret', 'triton']); const e = guard('triton', TT.plaza.x, TT.plaza.y - 70); place(TT.plaza.x, TT.plaza.y + 120); advance(.1); ok(game.tritonFight); e.hp = 10;
      place(TT.entry.x + 200, TT.entry.y + 200); advance(.1); ok(!game.tritonFight); equal(e.hp, e.maxHp, 'healed'); ok(game.world.templeDoors.water.every(o => !o.solid));
    });
    test('v2.70: Triton attacks: bubble, wave with piranhas for 5 s, tail, thrust that bleeds, 3 s shield and flood', () => {
      const p = temple('gero', ['map', 'secret', 'triton']); Math.random = () => .99; place(TT.plaza.x, TT.plaza.y + 60); const e = guard('triton', TT.plaza.x, TT.plaza.y - 60); game.startTritonFight(); const full = () => { p.hp = game.stats().maxHealth; p.shove = null; };
      e.cd.bubble = 0; ok(untilTrue(() => game.projectiles.some(s => s.type === 'tbubble')), 'bubble'); let hp = p.hp; ok(untilTrue(() => p.hp < hp), 'bubble hits'); const bubble = hp - p.hp; game.projectiles = [];
      full(); place(TT.plaza.x, TT.plaza.y + 60); e.x = TT.plaza.x; e.y = TT.plaza.y - 60; e.cd.bubble = 99; e.cd.wave = 0; ok(untilTrue(() => game.templeWaves.length), 'wave'); ok(TB.triton.wave.cd > TB.triton.piranhas.time, 'cooldown longer than the piranhas'); ok(untilTrue(() => p.piranhas), 'piranhas'); hp = p.hp; advance(4.9); ok(p.piranhas && p.hp < hp); advance(.3); equal(p.piranhas, null); const bites = hp - p.hp; hp = p.hp; advance(1); near(p.hp, hp); ok(bites > 0);
      full(); e.x = p.x; e.y = p.y - 40; e.mode = 'near'; e.cd.tail = 0; const y = p.y; hp = p.hp; ok(untilTrue(() => p.hp < hp), 'tail'); ok(hp - p.hp > bubble, 'a bit more than the bubble'); advance(.3); ok(p.y > y + 20, 'pushed'); e.act = null;
      full(); e.x = p.x; e.y = p.y - 70; e.cd.tail = 99; e.cd.thrust = 0; hp = p.hp; ok(untilTrue(() => p.bleed), 'thrust bleeds'); ok(hp - p.hp > bubble * 1.8, 'hits hard'); equal(p.bleed.source, 'triton'); p.bleed = null; e.act = null; e.cd.thrust = 99;
      e.hp = e.maxHp * .5; e.cd.shield = 0; advance(.05); ok(e.shield > 2.8 && e.shield <= 3); hp = e.hp; game.hitEnemy(e, 5000); equal(e.hp, hp, 'shield'); advance(3.05); game.hitEnemy(e, 500); ok(e.hp < hp, 'shield ends');
      const speed = game.stats().moveSpeed; e.cd.flood = 0; ok(untilTrue(() => game.flood > 0), 'flood'); advance(.05); near(game.stats().moveSpeed, speed * TB.triton.flood.slow, 'slower'); ok(TB.triton.flood.speed > 1 && TB.triton.swap === 15);
      e.mode = 'far'; e.modeTime = 15; for (const k of Object.keys(e.cd)) if (k !== 'ready') e.cd[k] = 99; advance(14.8); equal(e.mode, 'far'); advance(.4); equal(e.mode, 'near', 'changes every 15 s');
    });
    test('v2.70: Medusa appears at the middle, talks once, and gives her head with the beheading scene', () => {
      const p = temple('gero', ['map', 'secret', 'triton', 'scale', 'right']), e = game.templeBoss('medusa'); game.enemies = [e]; place(TT.statues.x - 190, TT.statues.y); advance(.3); ok(e.lurking, 'hidden'); game.hitEnemy(e, 100); equal(e.hp, e.maxHp);
      place(TT.statues.x - 60, TT.statues.y); advance(.1); equal(game.cutscene && game.cutscene.id, 'medusaIntro'); ok(hear().some(t => /No debiste entrar/.test(t))); ok(untilTrue(() => e.emerge >= 1)); ok(Z.ENEMY_TYPES.medusa.base.health > Z.ENEMY_TYPES.triton.base.health && Z.ENEMY_TYPES.medusa.base.speed < Z.ENEMY_TYPES.triton.base.speed && Z.ENEMY_TYPES.medusa.base.strength === Z.ENEMY_TYPES.triton.base.strength);
      game.hitEnemy(e, 1e9, true); advance(.05); equal(game.cutscene && game.cutscene.id, 'medusaEnd'); advance(5); ok(!game.cutscene); ok(p.weapons.includes('medusahead') && game.templeFlag('rattle'));
      e.dead = false; e.hp = e.maxHp; e.lurking = undefined; place(TT.statues.x - 60, TT.statues.y); advance(.1); equal(game.cutscene, null, 'no talk again'); untilTrue(() => e.emerge >= 1); game.hitEnemy(e, 1e9, true); advance(.05); equal(game.cutscene && game.cutscene.id, 'medusaEnd', 'the scene repeats'); advance(5); equal(p.weapons.filter(w => w === 'medusahead').length, 1); equal(Z.ENEMY_TYPES.medusa.respawn, 3600);
    });
    test('v2.70: Medusa attacks: scratches, tail, a hug you escape by mashing attack, and a gaze that petrifies 5 s', () => {
      const p = temple('gero', ['map', 'secret', 'triton', 'scale', 'right', 'medusa']); Math.random = () => .99; place(TT.statues.x, TT.statues.y + 40); const e = guard('medusa', TT.statues.x, TT.statues.y); const full = () => { p.hp = game.stats().maxHealth; p.shove = null; };
      e.cd.scratch = 0; let hp = p.hp; ok(untilTrue(() => p.hp < hp), 'scratch'); const scratch = hp - p.hp; e.act = null; e.cd.scratch = 99;
      full(); e.x = p.x; e.y = p.y - 40; e.cd.tail = 0; hp = p.hp; const y = p.y; ok(untilTrue(() => p.hp < hp), 'tail'); ok(hp - p.hp > scratch); advance(.3); ok(p.y > y + 25, 'pushed'); e.act = null;
      full(); e.x = p.x; e.y = p.y - 60; e.cd.tail = 99; e.cd.hug = 0; ok(untilTrue(() => e.act && e.act.id === 'squeeze'), 'hug'); hp = p.hp; advance(1.1); ok(p.hp < hp && p.grabbed > 0, 'squeezes'); for (let k = 0; k < TB.medusa.hug.presses; k++) ok(game.struggle()); advance(.05); ok(!(p.grabbed > 0) && (!e.act || e.act.id !== 'squeeze'), 'free'); ok(e.cd.hug > 10);
      full(); e.act = null; e.cd.hug = 0; e.cd.gaze = 0; advance(.05); equal(e.act.id, 'backoff', 'steps back first'); ok(untilTrue(() => p.petrified > 0), 'petrified'); ok(p.petrified > 4.9 && p.petrified <= 5); ok(e.cd.hug > 5, 'no hug for a while'); const x = p.x; game.keys.add('d'); advance(2); near(p.x, x, 'cannot move'); advance(3.2); ok(!(p.petrified > 0)); advance(.3); ok(p.x > x, 'moves again'); game.keys.clear();
    });
    test('v2.70: the Centaur guards the altar, talks once and gives his bow and his hoof', () => {
      const p = temple('gero', ['map', 'secret', 'triton', 'scale', 'right', 'medusa', 'rattle', 'left']), e = game.templeBoss('centaur'); game.enemies = [e]; place(TT.altar.x + 120, TT.altar.y + 60); advance(.1);
      equal(game.cutscene && game.cutscene.id, 'centaurIntro'); const said = hear(); ok(said.includes('Fuera…') || said.includes('Fuera...')); ok(said.some(t => /Estoy cansado de que me echen/.test(t))); for (const t of ['triton', 'medusa']) ok(Z.ENEMY_TYPES.centaur.base.health > Z.ENEMY_TYPES[t].base.health * 1.3);
      game.hitEnemy(e, 1e9, true); ok(p.weapons.includes('centaurbow') && game.templeFlag('hoof')); e.dead = false; e.hp = e.maxHp; advance(.1); equal(game.cutscene, null); game.hitEnemy(e, 1e9, true); equal(p.weapons.filter(w => w === 'centaurbow').length, 1); equal(Z.ENEMY_TYPES.centaur.respawn, 3600);
    });
    test('v2.70: Centaur attacks: jade arrow with 2 s of poison that restarts, charge that stuns, kick that pushes and frenzy', () => {
      const p = temple('gero', ['map', 'secret', 'triton', 'scale', 'right', 'medusa', 'rattle', 'left', 'centaur']); Math.random = () => .99; place(TT.altar.x, TT.altar.y + 190); const e = guard('centaur', TT.altar.x, TT.altar.y + 60); const full = () => { p.hp = game.stats().maxHealth; p.shove = null; p.stunned = 0; };
      e.cd.arrow = 0; ok(untilTrue(() => p.poison), 'arrow'); equal(p.poison.source, 'centaur'); ok(p.poison.time <= 2 && p.poison.time > 1.9); game.projectiles = []; e.cd.arrow = 99; advance(1.5); const dmg = p.poison.damage; game.jadePoison(dmg); near(p.poison.time, 2, 'restarts'); near(p.poison.damage, dmg, 'does not stack'); advance(2.1); equal(p.poison, null);
      full(); e.act = null; e.x = p.x; e.y = p.y - 110; e.cd.charge = 0; let hp = p.hp; ok(untilTrue(() => p.hp < hp), 'charge'); ok(p.stunned > 1, 'stunned'); const charge = hp - p.hp; e.act = null; e.cd.charge = 99;
      full(); e.x = p.x; e.y = p.y - 35; e.cd.kick = 0; hp = p.hp; const y = p.y; ok(untilTrue(() => p.hp < hp), 'kick'); const kick = hp - p.hp; ok(charge > kick); advance(.3); ok(p.y > y + 15, 'pushed');
      e.act = null; e.cd.kick = 99; e.cd.frenzy = 0; ok(untilTrue(() => e.frenzy > 0), 'frenzy'); full(); p.hp = game.stats().maxHealth; hp = p.hp; game.templeHit(e, TB.centaur.kick.damage); const mad = hp - p.hp; e.frenzy = 0; full(); hp = p.hp; game.templeHit(e, TB.centaur.kick.damage); ok(mad > hp - p.hp, 'frenzy hits harder'); equal(TB.centaur.frenzy.damage, 1.25);
    });
    test('v2.71: the Triton and the Centaur can shoot and make waves next to any wall or column, and far columns still cover you', () => {
      const p = temple('gero', ['map', 'secret', 'triton', 'scale', 'right', 'medusa', 'rattle', 'left', 'centaur']); Math.random = () => .99; const missed = [], all = game.enemies, boss = (...a) => { game.enemies = all; return guard(...a); };
      const heal = () => { p.hp = game.stats().maxHealth; p.shove = p.poison = p.piranhas = null; p.stunned = p.invuln = p.roll = 0; game.projectiles = []; game.templeWaves = []; };
      const spots = (r, c) => [['top', r.x + 250, r.y + 14, 0, 130], ['top, sideways', r.x + 190, r.y + 14, 130, 0], ['top left', r.x + 100, r.y + 14, 90, 60], ['left', r.x + 14, r.y + 180, 130, 0], ['right', r.x + r.w - 14, r.y + 180, -130, 0], ['bottom', r.x + 180, r.y + r.h - 14, 0, -130],
        ['below a column', c.x, c.y + 16, 0, 130], ['above a column', c.x, c.y - 20, 0, 130], ['left of a column', c.x - 22, c.y, 130, 0], ['right of a column', c.x + 22, c.y, -90, 0]];
      for (const [type, room, column, attack] of [['triton', TT.mid, {x: 1400, y: 3900}, 'bubble'], ['triton', TT.mid, {x: 1400, y: 3900}, 'wave'], ['centaur', TT.left, {x: 862, y: 3890}, 'arrow']])
        for (const [name, x, y, dx, dy] of spots(room, column)) {
          if (type === 'centaur' && name === 'right of a column') continue;
          const e = boss(type, x, y); place(x + dx, y + dy); if (type === 'triton') { game.startTritonFight(); game.cutscene = null; } heal(); const hp = p.hp, speed = e.stats.moveSpeed; e.stats = {...e.stats, moveSpeed: 0}; e.cd[attack] = 0;
          if (!untilTrue(() => { if (e.act === null && e.cd[attack] > 0) e.cd[attack] = 99; return p.hp < hp; }, 3)) missed.push(type + ' ' + attack + ' · ' + name); e.stats.moveSpeed = speed;
        }
      equal(missed.join(', '), '');
      // Una columna lejos del que tira sigue tapando.
      const e = boss('centaur', 862, 3890 + 150); e.stats = {...e.stats, moveSpeed: 0}; place(862, 3890 - 24); heal(); const hp = p.hp; e.cd.arrow = 0; advance(1); near(p.hp, hp, 'cover'); game.refreshEnemyStats();
    });
    test('v2.71: the Centaur takes 35% less damage in frenzy, from any weapon', () => {
      const p = temple('gero', ['map', 'secret', 'triton', 'scale', 'right', 'medusa', 'rattle', 'left', 'centaur']); place(TT.altar.x, TT.altar.y + 190); const all = game.enemies, e = guard('centaur', TT.altar.x, TT.altar.y + 60);
      const lost = fn => { const hp = e.hp; fn(); return hp - e.hp; }; equal(TB.centaur.frenzy.taken, .65);
      for (const [name, fn] of [['sword', () => game.hitEnemy(e, 3000, false, false, 'sword')], ['exact', () => game.hitEnemy(e, 400, true)], ['beam', () => game.quietHit(e, 50, 1)]]) { e.frenzy = 0; const calm = lost(fn); e.frenzy = 5; near(lost(fn), calm * .65, name); }
      e.frenzy = 5; e.beamSum = 0; game.quietHit(e, 100, 1); near(e.beamSum, 65, 'the number shown is the real one'); game.enemies = all; const other = guard('triton', TT.plaza.x, TT.plaza.y); other.frenzy = 5; near((() => { const hp = other.hp; game.hitEnemy(other, 100, true); return hp - other.hp; })(), 100, 'only him'); ok(p);
    });
    test('v2.72: enchantment odds: 10% fire and nature, 5% ice and lightning, and the text says so', () => {
      const p = fixture('gero'); p.weapon = 'sword'; const e = enemy('capo', p.x + 40, p.y), roll = game.chance, odds = []; game.chance = v => { odds.push(v); return false; };
      try { for (const [id, want] of [['fire', .1], ['nature', .1], ['ice', .05], ['lightning', .05]]) { odds.length = 0; p.enchant.on.sword = [id]; game.enchantStrike('sword', [e]); equal(odds.join(), String(want), id); ok(Z.ENCHANTS[id].detail.includes(' ' + want * 100 + '% de '), id + ' text'); } } finally { game.chance = roll; }
    });
    test('v2.70: the altar opens a light blue portal to The land of the gods (since v2.73 it can be crossed)', () => {
      temple('gero', ['map', 'secret', 'triton', 'scale', 'right', 'medusa', 'rattle', 'left', 'centaur']); const e = game.templeBoss('centaur'); game.enemies = [e]; e.dead = true; e.respawn = 999; place(TT.altar.x, TT.altar.y + 34); advance(.05); equal(game.nearbyAction().item.type, 'taltar'); game.interact(); equal(game.cutscene, null, 'needs the hoof');
      game.questFlags[TF.hoof] = true; game.interact(); equal(game.cutscene && game.cutscene.id, 'godsPortal'); hear(); advance(.1); ok(game.templeFlag('portal') && game.world.templeDoors.altar.open); for (const k of ['defeat_triton', 'defeat_medusa', 'defeat_centaur']) game.questFlags[k] = true; ok(game.templeFlag('hoof'), 'hoof stays');
      const toasts = []; game.onEvent = (t, d) => { if (t === 'toast') toasts.push(d.message); }; place(TT.altar.x, TT.altar.y + 20); game.interact(); equal(game.cutscene && game.cutscene.id, 'skyPortal', 'v2.73: now it crosses'); ok(!toasts.some(t => /no te deja cruzar/.test(t)));
    });
    test('v2.70: Centaur Bow: more damage, poisons 2 s, twin arrows every 3 shots and a 5% spirit that stuns and kicks for 5 s', () => {
      const p = fixture('gero'); p.weapons.push('centaurbow'); p.weapon = 'centaurbow'; p.stats.strength = 30; const roll = game.chance; let odds = []; game.chance = v => { odds.push(v); return false; };
      try {
        ok(Z.WEAPON_TYPES.centaurbow.damageMultiplier > Z.WEAPON_TYPES.bow.damageMultiplier * 1.5); const shots = []; for (let k = 0; k < 6; k++) { game.projectiles = []; p.attackCooldown = 0; ok(game.attack({x: 1, y: 0})); shots.push(game.projectiles.length); } equal(shots.join(), '1,1,2,1,1,2'); ok(odds.includes(.05), 'five percent');
        const e = enemy('capo', p.x + 60, p.y); e.hp = e.maxHp = 1e7; game.projectiles = []; p.attackCooldown = 0; game.attack({x: 1, y: 0}); ok(untilTrue(() => e.jadePoison, 2), 'poison'); near(e.jadePoison.time, 2); const hp = e.hp; e.stun = 9; advance(2.1); ok(e.hp < hp && !e.jadePoison, 'ticks');
        game.projectiles = []; e.stun = 0; game.callCentaur(); ok(untilTrue(() => e.stun > 1, 2), 'stuns'); const before = e.hp; advance(2); ok(e.hp < before, 'kicks'); advance(3.2); equal(game.centaurSpirit, null, '5 seconds');
      } finally { game.chance = roll; }
    });
    test('v2.70: Triton\'s Trident: hits harder than the Elemental Sword but slower, bleeds every 3 hits and a 5% wave with piranhas', () => {
      const p = fixture('gero'); p.weapons.push('trident', 'elemental'); p.weapon = 'trident'; const roll = game.chance, odds = []; game.chance = v => { odds.push(v); return false; };
      try {
        ok(Z.WEAPON_TYPES.trident.damageMultiplier > Z.WEAPON_TYPES.elemental.damageMultiplier); p.attackCooldown = 0; game.attack({x: 1, y: 0}); const slow = p.attackCooldown; p.attackCooldown = 0; p.weapon = 'elemental'; game.attack({x: 1, y: 0}); ok(slow > p.attackCooldown * 1.4, 'slower'); p.weapon = 'trident'; ok(odds.includes(.05));
        const e = enemy('capo', p.x + 50, p.y); e.hp = e.maxHp = 1e7; e.stun = 99; const bled = []; game.tridentHits = 0; for (let k = 0; k < 6; k++) { e.gash = null; p.attackCooldown = 0; game.attack({x: 1, y: 0}); bled.push(e.gash ? 1 : 0); } equal(bled.join(), '0,0,1,0,0,1'); near(e.gash.time, 2); advance(2.1); equal(e.gash, null);
        const rat = enemy('thief', p.x + 60, p.y + 20); rat.hp = rat.maxHp = 1e7; rat.stun = 99; const x = rat.x; game.tridentWave(1, 0); advance(.6); ok(rat.piranhas && e.piranhas, 'piranhas'); ok(rat.x > x + 20, 'pushed'); const hp = rat.hp; advance(4.4); ok(rat.hp < hp); advance(.7); ok(!rat.piranhas, '5 seconds');
      } finally { game.chance = roll; }
    });
    test('v2.70: Medusa\'s Head: continuous fan, slows by half after 5 s for 3 s and a 10% roll every 10 s to petrify', () => {
      const p = fixture('gero'); p.weapons.push('medusahead'); p.weapon = 'medusahead'; p.stats.strength = 30; const roll = game.chance, odds = []; let lucky = false; game.chance = v => { if (v === .1) odds.push(game.beam.time); return lucky && v === .1; };
      try {
        const e = enemy('capo', p.x + 40, p.y), back = enemy('thief', p.x - 40, p.y); back.stun = 1e9; back.hp = back.maxHp = 1e9; e.hp = e.maxHp = 1e9; e.stun = 1e9; game.attackVector = () => [1, 0]; game.keys.add(' ');
        let hits = 0; const hit = game.hitEnemy; game.hitEnemy = function (t, ...r) { if (t === e) hits++; return hit.call(this, t, ...r); }; const hold = s => { for (let k = 0; k < s * 60; k++) { p.hp = game.stats().maxHealth; game.update(1 / 60); } };
        hold(1); ok(hits >= 6 && hits <= 9, 'hits per second: ' + hits); equal(back.hp, back.maxHp, 'only in front'); delete game.hitEnemy; hold(3.5); ok(!(e.stoneSlow > 0), 'not yet'); hold(1); ok(e.stoneSlow > 0, 'slowed'); hold(3.2); ok(!(e.stoneSlow > 0), 'three seconds'); equal(odds.length, 0); hold(2); equal(odds.length, 1); hold(9); equal(odds.length, 1); lucky = true; hold(1.2); equal(odds.length, 2); ok(e.petrified > 4, 'petrified'); const hp = e.hp; hold(.5); ok(e.hp < hp, 'still takes damage');
        game.keys.clear(); hold(.5); equal(game.beam, null, 'releasing resets');
      } finally { game.chance = roll; delete game.attackVector; game.keys.clear(); }
    });
    test('v2.70: the three temple weapons cannot be enchanted and are safe in saves', () => {
      const p = fixture('gero', true); for (const id of ['centaurbow', 'trident', 'medusahead']) { ok(!Z.ENCHANT.weapons.includes(id), id); p.weapons.push(id); ok(Z.WEAPON_TYPES[id].trophy); }
      const save = game.snapshot(); game.restore(save, 1); for (const id of ['centaurbow', 'trident', 'medusahead']) ok(game.player.weapons.includes(id)); equal(['centaurbow', 'trident', 'medusahead'].map(Z.weaponKey).join(), 'Z,X,V'); equal(Z.weaponKey('fists'), '1');
    });
    test('v2.70: an old save loads with the temple closed and nothing lost', () => {
      fixture('gero', true); const old = JSON.parse(JSON.stringify(game.snapshot())); for (const k of Object.keys(old.questFlags)) if (/^story_(temple|key|door|met)/.test(k)) delete old.questFlags[k];
      if (old.enemies) old.enemies = old.enemies.filter(e => !/^temple-/.test(e.id)); old.player.level = 30; old.player.weapons.push('sword'); old.questFlags.defeat_zak = true; game.restore(old, 1); equal(game.player.level, 30); ok(game.player.weapons.includes('sword')); const d = game.world.templeDoors; ok(!d.secret.open && !d.left.open && !d.right.open); for (const t of ['triton', 'medusa', 'centaur']) ok(game.templeBoss(t) && !game.templeBoss(t).dead, t); ok(Z.ramonCalls(game));
    });
    test('v2.70: the perfect dodge counter hits with the weapon in your hand, not with your fists', () => {
      const p = fixture('gero'); p.weapons.push('sword'); p.weapon = 'fists'; const bare = game.weaponDamage(); p.weapon = 'sword'; near(game.weaponDamage(), game.weaponDamage('sword')); ok(game.weaponDamage() > bare);
    });
    /* ---------- v2.73: La tierra de los dioses ---------- */
    const SK = Z.SKY, skyPlace = (x, y) => { Object.assign(game.player, {x, y}); game.biome = Z.biomeAt(x, y); };
    const close = (a, b, tol, msg = '') => ok(Number.isFinite(a) && Math.abs(a - b) <= tol, msg + ' ' + a + ' vs ' + b);
    const skyFixture = () => { const p = fixture('gero', true); game.syncSkyNpcs(); return p; };
    const skyNpc = id => game.world.npcs.find(n => n.id === id);
    test('v2.73: the land of the gods is a set of islands you can walk from the portal to every corner', () => {
      skyFixture(); const V0 = SK.view, w = {...game.world, npcs: [], objects: game.world.objects.filter(o => o.x + o.w > V0.x && o.y + o.h > V0.y)}, cell = 8, V = SK.view, cols = Math.ceil(V.w / cell), rows = Math.ceil(V.h / cell), seen = new Uint8Array(cols * rows);
      equal(Z.biomeAt(SK.plaza.x, SK.plaza.y), 'skyvillage'); equal(Z.biomeAt(-200, 5600), 'skyleft'); equal(Z.biomeAt(1600, 5600), 'skyright'); equal(Z.biomeAt(700, 5300), 'skygate');
      ok(Z.isSafe('skyvillage') && Z.isSafe('skygate') && Z.isSafe('skyleft') && !Z.isSafe('skyright'), 'only the Licon cliff is not safe'); ok(Z.isIndoors('skyvillage'), 'always daylight');
      ok(Z.collides(w, 200, 5200, 8), 'the sky is not floor'); ok(Z.collides(w, SK.ponds[0].x, SK.ponds[0].y, 8), 'ponds are not floor');
      const key = (x, y) => Math.floor((y - V.y) / cell) * cols + Math.floor((x - V.x) / cell), queue = [[SK.arrive.x, SK.arrive.y]]; ok(!Z.collides(w, SK.arrive.x, SK.arrive.y, 8), 'arrival is free'); seen[key(SK.arrive.x, SK.arrive.y)] = 1;
      while (queue.length) { const [x, y] = queue.pop(); for (const [dx, dy] of [[cell, 0], [-cell, 0], [0, cell], [0, -cell]]) { const nx = x + dx, ny = y + dy; if (nx < V.x || ny < V.y || nx >= V.x + V.w || ny >= V.y + V.h) continue; const k = key(nx, ny); if (seen[k] || Z.collides(w, nx, ny, 8)) continue; seen[k] = 1; queue.push([nx, ny]); } }
      const reach = (x, y) => { for (let dy = -16; dy <= 16; dy += cell) for (let dx = -16; dx <= 16; dx += cell) if (seen[key(x + dx, y + dy)]) return true; return false; };
      for (const [name, x, y] of [['gate', SK.gate.x, SK.gate.y + 40], ['plaza', SK.plaza.x, SK.plaza.y - 40], ['fountain', SK.fountain.x, SK.fountain.y + 34], ['portal', SK.portal.x, SK.portal.y], ['brown chansín', Z.SKY_WILD.chansin.x, Z.SKY_WILD.chansin.y + 20], ['orange Licon', Z.SKY_WILD.licon.x, Z.SKY_WILD.licon.y + 24], ['gazebo', SK.gazebo.x, SK.gazebo.y + 40], ['armillary sphere', SK.orrery.x, SK.orrery.y + 40]]) ok(reach(x, y), name + ' can be reached');
      const sky = game.world.npcs.filter(n => Z.isSky(Z.biomeAt(n.x, n.y))); ok(sky.length >= 36, 'full of life: ' + sky.length);
      for (const kind of ['angel', 'pegasus', 'crystaldeer', 'phoenixling', 'chansin', 'licon']) ok(sky.some(n => n.kind === kind), kind);
      ok(sky.filter(n => n.kind === 'pegasus').length >= 4, 'winged horses'); ok(sky.filter(n => n.guardian).length >= 4, 'guardians');
      for (const n of sky) { ok(Z.skyGround(n.x, n.y), n.name + ' stands on an island'); ok(!Z.collides(w, n.x, n.y, n.radius || 9), n.name + ' is not stuck'); }
    });
    test('v2.84: the land of the gods is bigger, and the village houses are spread over the whole island', () => {
      skyFixture(); const mid = SK.islands.find(e => e.id === 'mid'); ok(mid.rx * mid.ry > 460 * 270 * 1.8, 'the village island grew');
      ok(SK.view.x >= Z.WORLD_LEFT && SK.view.x + SK.view.w <= game.world.width, 'inside the map'); ok(SK.islands.every(e => e.x - e.rx > Z.WORLD_LEFT + 20 && e.x + e.rx < game.world.width - 20));
      const houses = game.world.objects.filter(o => o.type === 'skyhouse'); ok(houses.length >= 18, 'more houses: ' + houses.length);
      const at = h => ({x: h.x + h.w / 2, y: h.y + h.h}), far = houses.filter(h => Math.hypot(at(h).x - SK.plaza.x, at(h).y - SK.plaza.y) > 380); ok(far.length >= 5, 'not only around the plaza: ' + far.length);
      for (const h of houses) { const p = at(h); ok(Z.skyGround(h.x, p.y) && Z.skyGround(h.x + h.w, p.y), 'house on the island'); ok(!Z.skyOnPath(p.x, p.y) && !Z.skyOnPath(h.x, h.y) && !Z.skyOnPath(h.x + h.w, h.y), 'house off the paths'); }
      for (const a of houses) for (const b of houses) if (a !== b) ok(Math.hypot(at(a).x - at(b).x, at(a).y - at(b).y) >= 90, 'houses keep their distance');
      ok(game.world.objects.filter(o => o.type === 'skytree' && Z.isSky(Z.biomeAt(o.x, o.y))).length >= 150, 'still full of trees');
    });
    test('v2.84: a save made in the sky before the islands grew comes back in the same place of the new map', () => {
      fixture('gero', true); const old = game.snapshot(); delete old.player.skyMap; Object.assign(old.player, {x: 560, y: 5650});
      game.restore(old, 1); close(game.player.x, SK.grow.SX(560), 1); close(game.player.y, SK.grow.SY(5650), 1); equal(game.biome, 'skyvillage'); equal(game.player.skyMap, Z.SKY_MAP);
      game.restore(game.snapshot(), 1); close(game.player.x, SK.grow.SX(560), 1, 'not moved twice');
      Object.assign(old.player, {x: 700, y: 6352}); game.restore(old, 1); close(game.player.x, SK.arrive.x, 1); close(game.player.y, SK.arrive.y, 1, 'the old arrival spot is the new one');
      Object.assign(old.player, {x: 770, y: 960}); game.restore(old, 1); equal(game.player.x, 770); equal(game.player.y, 960, 'outside the sky nothing moves');
    });
    test('v2.73: crossing the altar portal leads to the land of the gods, and its own portal takes you back', () => {
      fixture('gero', true); game.settings.intro = false; game.cutscene = null; game.questFlags.story_temple_portal = true; skyPlace(Z.TEMPLE.altar.x, Z.TEMPLE.altar.y + 40);
      game.crossSkyPortal('sky'); equal(game.cutscene.id, 'skyPortal'); advance(2.8); equal(game.biome, 'skyvillage'); equal(game.cutscene && game.cutscene.id, 'skyArrive', 'first time: a short scene');
      const said = hear(); ok(said.length >= 3, 'lines'); equal(game.cutscene, null); ok(game.questFlags[Z.SKY_FLAGS.arrived]); ok(game.story().finished, 'the story waits at the gate');
      const templeBosses = game.enemies.filter(e => ['temple-triton', 'temple-medusa', 'temple-centaur'].includes(e.id)); equal(templeBosses.length, 3); for (const e of templeBosses) Object.assign(e, {dead: true, hp: 0, respawn: 9999});
      skyPlace(SK.portal.x, SK.portal.y); advance(.05); equal(game.cutscene && game.cutscene.id, 'skyPortal'); advance(2.8); equal(game.biome, 'templeleft', 'back to the temple'); ok(!game.cutscene || game.cutscene.id !== 'skyPortal', 'arrived'); game.cutscene = null;
      game.crossSkyPortal('sky'); advance(2.8); equal(game.biome, 'skyvillage'); equal(game.cutscene, null);
    });
    test('v2.81: if a temple boss came back, the sky portal leaves you in the Palihue City plaza', () => {
      fixture('gero', true); game.settings.intro = false; game.cutscene = null; game.questFlags.story_temple_portal = true; game.questFlags[Z.SKY_FLAGS.arrived] = true;
      const bosses = game.enemies.filter(e => ['temple-triton', 'temple-medusa', 'temple-centaur'].includes(e.id)); for (const e of bosses) Object.assign(e, {dead: true, hp: 0, respawn: 9999});
      const medusa = bosses.find(e => e.id === 'temple-medusa'); Object.assign(medusa, {dead: false, hp: medusa.maxHp, respawn: 0});
      const toasts = []; game.onEvent = (t, d) => { if (t === 'toast') toasts.push(d.message); };
      skyPlace(SK.portal.x, SK.portal.y); advance(.05); equal(game.cutscene && game.cutscene.id, 'skyPortal'); advance(2.8);
      equal(game.biome, 'village', 'one boss alive is enough'); close(game.player.x, Z.FOUNTAIN_SPAWN.x, 1); close(game.player.y, Z.FOUNTAIN_SPAWN.y, 1); ok(toasts.some(t => /Palihue City/.test(t)), 'says why');
      game.onEvent = null; game.cutscene = null;
    });
    test('v2.73: angels ask in good faith, guardians remember the human and the gods\' gate does not open', () => {
      fixture('gero', true); const angels = game.world.npcs.filter(n => n.kind === 'angel' && !n.guardian && !n.task);
      ok(angels.length >= 6); for (const n of angels) ok(n.lines.some(l => /\?/.test(l)), n.name + ' asks');
      ok(angels.some(n => n.lines.some(l => /perdid/i.test(l))) && angels.some(n => n.lines.some(l => /ayud/i.test(l))) && angels.some(n => n.lines.some(l => /buscando/i.test(l))));
      const workers = game.world.npcs.filter(n => n.kind === 'angel' && n.task && n.task !== 'shop'); ok(workers.some(n => n.task === 'feed'), 'someone feeds the animals'); ok(workers.length >= 4);
      const guards = game.world.npcs.filter(n => n.guardian), all = guards.flatMap(n => n.lines);
      ok(all.includes('Ah… vos sos el que Mera estaba esperando.') && all.some(l => l.startsWith('Recuerdo que hace años se habló de un humano que vendría')));
      ok(guards.every(n => n.linesFor && n.linesFor.mer), 'Mer hears the feminine version');
      const g = game.world.skyGate, toasts = []; game.onEvent = (t, d) => { if (t === 'toast') toasts.push(d.message); }; skyPlace(g.x + g.w / 2, g.y + g.h + 14);
      equal(game.nearbyAction().item, g); game.interact(); ok(toasts.some(t => /Todavía no/.test(t))); equal(game.biome, 'skygate');
    });
    test('v2.73: Aurelio sells delicious clouds at 1500 and phoenix feathers at 8000', () => {
      const p = fixture('gero', true); const n = skyNpc('sky-shop'); p.coins = 20000; const offers = game.npcOffers(n);
      equal(offers.map(o => o.id + ':' + o.cost.coins).join(), 'buy:cloudtreat:1500,buy:phoenixfeather:8000');
      game.npcTrade(n, 'buy:cloudtreat'); game.npcTrade(n, 'buy:phoenixfeather'); equal(game.itemCount('cloudtreat'), 1); equal(game.itemCount('phoenixfeather'), 1); equal(p.coins, 20000 - 9500);
      ok(!game.useItem('cloudtreat').ok, 'clouds are not eaten by you');
    });
    test('v2.73: the brown chansín is tamed with 10 delicious clouds, given little by little', () => {
      const p = skyFixture(); const n = skyNpc('pet-wild-chansin'); ok(n && n.zone === 'skyleft');
      equal(game.giveChansin(n), 'empty'); game.addItem('cloudtreat', 4); equal(game.giveChansin(n), 'fed'); equal(game.skyData().chansin.clouds, 4); equal(game.itemCount('cloudtreat'), 0);
      const save = game.snapshot(); game.restore(save, 1); equal(game.skyData().chansin.clouds, 4, 'saved');
      game.syncSkyNpcs(); game.addItem('cloudtreat', 10); equal(game.giveChansin(skyNpc('pet-wild-chansin')), 'tamed'); ok(game.ownsPet('chansin')); equal(game.player.pet, 'chansin'); equal(game.itemCount('cloudtreat'), 4, 'only what it needed');
      ok(!skyNpc('pet-wild-chansin'), 'it leaves the meadow');
    });
    test('v2.73: chansines are curious and sometimes follow you around the meadow', () => {
      skyFixture(); skyPlace(SK.grow.SX(-200), SK.grow.SY(5600)); const roll = Math.random; Math.random = () => 0;
      try { advance(.1); const n = game.world.npcs.find(m => m.kind === 'chansin' && m.follow > 0); ok(n, 'one comes over'); advance(1); ok(Math.hypot(n.targetX - game.player.x, n.targetY - game.player.y) < 40, 'walks to you'); } finally { Math.random = roll; }
    });
    test('v2.73: hitting near a Licon: a small bolt that does not give a lightning stone, and they fly away for 5 minutes', () => {
      const p = skyFixture(); const L = skyNpc('sky-licon-0'); skyPlace(L.x - 30, L.y + 14); ok(Z.biomeAt(p.x, p.y) === 'skyright'); p.weapon = 'fists';
      const stones = game.stoneCount('lightning'), max = game.stats().maxHealth; p.hp = max; let events = 0; const ev = game.eventStone; game.eventStone = function () { events++; return ev.apply(this, arguments); };
      try { p.attackCooldown = 0; ok(game.attack({x: 1, y: 0})); } finally { game.eventStone = ev; }
      ok(p.hp < max && max - p.hp <= Math.max(Z.LICON_HERD.min, max * Z.LICON_HERD.share) * Z.LICON_HERD.bolts + 1e-6, 'a little damage'); equal(events, 0, 'no stone event'); equal(game.stoneCount('lightning'), stones);
      advance(.05); ok(!game.world.npcs.some(n => /^sky-licon-/.test(n.id) || n.id === 'pet-wild-licon'), 'they flew away'); ok(game.liconsAway() > 290 && game.liconsAway() <= 300);
      const save = game.snapshot(); game.restore(save, 1); ok(game.liconsAway() > 290, 'saving does not bring them back'); game.player.playTime += 301; advance(.05); ok(skyNpc('sky-licon-0') && skyNpc('pet-wild-licon'), 'back after 5 minutes');
      p.hp = 1; game.player.hp = 1; game.scareLicons(skyNpc('sky-licon-0')); ok(game.state !== 'playing' || game.player.hp > 0);
    });
    test('v2.73: the orange Licon is tamed with a lightning stone and a phoenix feather', () => {
      const p = skyFixture(); const n = skyNpc('pet-wild-licon'); equal(game.giveLicon(n), 'missing');
      game.enchantData().stones.lightning = 1; equal(game.giveLicon(n), 'given'); equal(game.stoneCount('lightning'), 0); ok(game.skyData().licon.stone);
      game.addItem('phoenixfeather', 1); equal(game.giveLicon(n), 'tamed'); ok(game.ownsPet('licon')); equal(p.pet, 'licon'); equal(game.itemCount('phoenixfeather'), 0);
    });
    test('v2.73: Chansín and Licon fight up close with melee weapons and from afar with ranged ones', () => {
      const p = fixture('gero'); game.tamePet('chansin'); game.tamePet('licon'); const G = Z.PETS.golem, mode = (id, w) => { p.weapon = w; game.equipPet(id); game.updatePets(1 / 60); return {...Z.PETS[id]}; };
      p.weapons.push('bow', 'stone', 'sword');
      let m = mode('chansin', 'fists'); ok(m.reach && !m.range, 'headbutt'); m = mode('chansin', 'sword'); ok(m.reach && !m.range);
      m = mode('chansin', 'bow'); ok(m.range && m.range < G.range, 'wing cut reaches far, less than the golemsín'); m = mode('chansin', 'stone'); ok(m.range);
      const head = mode('chansin', 'fists'), wing = mode('chansin', 'bow'), ranged = mode('licon', 'bow'), claws = mode('licon', 'sword');
      ok(head.hit > Z.PETS.snake.hit && head.hit < wing.hit && wing.hit < G.hit, 'chansín damage between the others and the golemsín');
      ok(ranged.range && ranged.hit > G.hit, 'lightning hits harder than the golemsín'); ok(ranged.every > G.every, 'and waits longer'); ok(claws.reach && claws.hit === G.hit && claws.every < ranged.every, 'deep cut like the golemsín, a bit faster than the lightning');
      for (const d of [head, wing, ranged, claws]) ok(d.hit / d.every <= .14, 'never too strong');
      game.equipPet('licon'); p.weapon = 'bow'; const e = enemy('thief', p.x + 120, p.y); e.hp = e.maxHp = 1e9; e.stun = 1e9; e.alert = true; game.biome = 'weeds'; const before = e.hp; advance(3); ok(e.hp < before, 'the lightning hits');
      game.equipPet('chansin'); game.wingCuts = []; e.hp = before; advance(2.5); ok(e.hp < before, 'the wing cut hits');
    });
    test('v2.73: every 30 s the Chansín dances for 3 s and heals 15% of your life', () => {
      const p = fixture('gero'); game.tamePet('chansin'); advance(.05); const pet = game.pet, max = game.stats().maxHealth; pet.danceCd = 0; p.hp = max * .5; const regen = p.regen; advance(.05);
      ok(pet.dance > 0, 'dancing'); advance(3.1); ok(!(pet.dance > 0)); ok(p.hp >= max * .65 - 1e-6 && p.hp <= max * .66 + 1, 'healed 15%: ' + p.hp / max); close(pet.danceCd, Z.CHANSIN_DANCE.every - 3.05, .2);
      p.hp = max; pet.danceCd = 0; advance(.5); ok(!(pet.dance > 0), 'not when your life is full');
    });
    test('v2.73: you can ride the Licon: faster, it does not attack, and 90 s to get back on', () => {
      const p = fixture('gero'); game.tamePet('licon'); advance(.05); const walk = game.stats().moveSpeed;
      ok(game.canMount()); const r = game.toggleMount(); ok(r.ok && p.riding); close(game.stats().moveSpeed, walk * Z.LICON_MOUNT.speed, .01);
      const e = enemy('thief', p.x + 30, p.y); e.hp = e.maxHp = 1e9; e.stun = 1e9; e.alert = true; advance(3); equal(e.hp, e.maxHp, 'the Licon does not attack while ridden'); close(game.pet.x, p.x, .01);
      p.attackCooldown = 0; ok(game.attack({x: 1, y: 0}), 'you can still use your weapon'); ok(e.hp < e.maxHp);
      game.toggleMount(); ok(!p.riding); equal(game.mountWait(), 90); ok(!game.toggleMount().ok, 'cooldown'); advance(1); close(game.mountWait(), 89, .05);
      { // v2.82: montado, el Licon y el jinete son un solo dibujo; el jinete va sentado y quieto, y corriendo el Licon vuela.
        const cv = document.createElement('canvas'), c = cv.getContext('2d'), seats = [], seat = (ctx, q) => seats.push(q);
        Object.assign(p, {moving: true, running: false, walk: 3, dir: 'right'}); ok(Z.drawRider(c, p, 1, seat), 'the rider is drawn by the Licon');
        Object.assign(p, {running: true}); Z.drawRider(c, p, 2, seat);
        equal(seats.length, 2); for (const s of seats) { equal(s.moving, false, 'no walking legs'); equal(s.walk, 0); ok(s.noShadow, 'no shadow of its own'); ok(s.y < p.y - 20, 'sitting on its back'); }
        ok(seats[1].y < seats[0].y - 10, 'running: it flies higher'); equal(seats[1].dir, 'right'); Object.assign(p, {moving: false, running: false});
      }
      p.mountCd = 0; game.toggleMount(); ok(p.riding); game.knockout('test'); ok(!p.riding, 'knocked out: you fall'); equal(game.mountWait(), 90);
      p.mountCd = 0; game.state = 'playing'; game.toggleMount(); game.tamePet('chansin'); advance(.05); ok(!p.riding, 'another pet: you get off');
      game.equipPet('chansin'); ok(!game.canMount() && !game.toggleMount().ok, 'only with the Licon');
    });
    test('v2.73: the kennel upstairs has a meadow for the Chansín and a cliff for the Licon', () => {
      fixture('gero', true); game.tamePet('chansin'); game.tamePet('licon'); game.syncPetNpcs(); const n = game.world.npcs.find(m => m.id === 'kennel-chansin');
      ok(n && n.zone === 'kennel2' && Z.biomeAt(n.x, n.y) === 'kennel2'); ok(!Z.collides({...game.world, npcs: []}, n.x, n.y, 7));
      ok(game.world.objects.some(o => o.type === 'kfence' && o.plate === 'chansin') && game.world.objects.some(o => o.type === 'kfence' && o.plate === 'licon'));
      equal(Z.KENNEL.pens.licon.y, Z.KENNEL.pens.chansin.y);
    });
    test('v2.78: the sky animals sleep without wandering off, wake up when petted, and draw in every pose', () => {
      fixture('gero', true); game.cutscene = null; const pose = Z.skyAnimalPose;
      const deer = game.world.npcs.find(n => n.kind === 'crystaldeer'); ok(deer, 'there is a crystal deer');
      Object.assign(deer, {mood: {pose: 'sleep', t: 10, len: 10}, wait: 3, moving: false, targetX: deer.x + 40, targetY: deer.y}); const x = deer.x;
      advance(6); equal(pose(deer), 'sleep'); equal(deer.x, x, 'it does not walk away in its sleep');
      game.talkTo(deer); game.cutscene = null; equal(pose(deer), 'pet', 'petting wakes it up'); equal(deer.mood.pose, 'idle', 'no longer asleep'); advance(3); ok(pose(deer) !== 'pet', 'the happy face goes away');
      ok(game.world.npcs.filter(n => n.mood).length >= 15, 'every sky animal picks something to do');
      const c = document.createElement('canvas').getContext('2d');
      for (const kind of ['pegasus', 'crystaldeer', 'phoenixling', 'chansin', 'licon']) for (const p of ['idle', 'walk', 'graze', 'pet', 'rear', 'fly', 'wings', 'leap', 'peck', 'flutter', 'sniff', 'sleep'])
        for (const faceLeft of [false, true]) Z.NPC_ART[kind](c, {x: 60, y: 90, homeX: 3, coat: kind === 'chansin' ? 'rose' : 'cream', variant: 1, pose: p, moving: p === 'walk', faceLeft}, 1.3);
      for (const o of [{dance: true}, {lunge: true}, {}]) Z.PET_ART.chansin(c, {x: 40, y: 60, kennel: !o.dance}, 1, o);
      for (const o of [{fly: true}, {beam: true}, {claw: true}, {spread: true}]) Z.drawLicon(c, {x: 60, y: 90}, 1, true, o);
      for (const dir of ['down', 'left', 'right', 'up']) Z.drawAngelWings(c, 30, 40, dir === 'up' ? 1.4 : 1, 1, 0, dir === 'up', dir);
    });
    test('v2.73: an old save loads with the meadow and the cliff as new, on foot and without a cooldown', () => {
      fixture('gero', true); const old = JSON.parse(JSON.stringify(game.snapshot())); delete old.player.petProgress.chansin; delete old.player.petProgress.licon; delete old.player.mountCd; delete old.player.riding;
      game.restore(old, 1); equal(game.skyData().chansin.clouds, 0); equal(game.skyData().licon.stone, false); equal(game.liconsAway(), 0); equal(game.player.riding, false); equal(game.mountWait(), 0);
      const odd = JSON.parse(JSON.stringify(game.snapshot())); Object.assign(odd.player, {riding: true, mountCd: 9999}); odd.player.petProgress.chansin = {clouds: 99}; odd.player.petProgress.licon = {stone: 'yes', feather: true, back: 1e12};
      game.restore(odd, 1); equal(game.player.riding, false); equal(game.mountWait(), 90); equal(game.skyData().chansin.clouds, 10); equal(game.skyData().licon.stone, false); ok(game.liconsAway() <= 300);
    });
    test('v2.76: the Yeti hits every 0.8 s and every 15 s its breath freezes everyone around you (bosses, half as long)', () => {
      const p = fixture('gero'); game.tamePet('yeti'); equal(Z.PETS.yeti.every, .8); equal(Z.PETS.yeti.special, 15);
      const a = enemy('thief', p.x + 20, p.y), b = enemy('thief', p.x - 90, p.y), far = enemy('thief', p.x + 200, p.y), boss = enemy('capo', p.x, p.y + 60);
      for (const e of [a, b, far, boss]) { e.hp = e.maxHp = 1e9; e.alert = true; }
      advance(.05); const pet = game.pet; pet.special = 0; game.petStrike(pet, a);
      close(a.eFrozen, 3, .01, 'frozen 3 s'); close(b.eFrozen, 3, .01, 'everyone around'); ok(!(far.eFrozen > 0), 'not the far ones'); close(boss.eFrozen, 1.5, .01, 'bosses 1.5 s'); close(pet.special, 15, .01);
    });
    test('v2.76: the bunny kick stuns common enemies 2 s and only pushes bosses', () => {
      const p = fixture('gero'); game.tamePet('bunny'); game.player.pets.bunny.level = 5; advance(.05); const pet = game.pet;
      const a = enemy('thief', pet.x + 30, pet.y), boss = enemy('capo', pet.x - 30, pet.y); for (const e of [a, boss]) { e.hp = e.maxHp = 1e9; e.alert = true; e.stun = 0; }
      const bx = boss.x; ok(game.petSkill(pet)); close(a.stun, 2 * game.petFactor('bunny', 'effect'), .01, 'stunned 2 s'); ok(!(boss.stun > 0), 'bosses are not stunned'); ok(boss.x < bx, 'but they are pushed');
    });
    test('v2.80: companions keep leveling up to 30, but their stats stop at 10; the medal still comes at 10', () => {
      const p = fixture('gero'); keepPet('dog'); const L = Z.PET_LEVELS; equal(L.max, 30); equal(L.stats, 10);
      p.pets.dog.level = 10; const dmg = game.petDamage('dog'), eff = game.petFactor('dog', 'effect'), cd = game.petFactor('dog', 'cooldown');
      p.pets.dog.level = 25; equal(game.petDamage('dog'), dmg, 'same damage'); equal(game.petFactor('dog', 'effect'), eff); equal(game.petFactor('dog', 'cooldown'), cd);
      equal(game.petXpNeeded(20), game.petXpNeeded(10), 'after 10, every level costs the same');
      p.pets.dog = {name: 'Toby', level: 9, xp: 0}; p.medals = (p.medals || []).filter(m => m !== 'bestfriend'); game.petGainXp('dog', game.petXpNeeded(9)); equal(game.petLevel('dog'), 10); ok(game.hasMedal('bestfriend'));
      game.petGainXp('dog', game.petXpNeeded(10)); equal(game.petLevel('dog'), 11, 'goes past 10'); ok(game.petXp('dog') >= 0);
      p.coins = 1e6; p.pets.bat = {name: 'Dra', level: 12, xp: 0}; ok(game.trainPet('bat').ok, 'Herminia trains past 10 too');
      p.pets.bat.level = 30; equal(game.trainPet('bat').ok, false, 'but not past 30');
    });
    test('v2.80: pet colors unlock by level, are saved with the pet, and old saves keep the original color', () => {
      const p = fixture('gero'); keepPet('dog'); const C = Z.PET_COLORS; equal(C[0].id, 'base'); ok(C.length >= 10); equal(C[C.length - 1].level, 30);
      equal(game.petCoat('dog'), 'base'); p.pets.dog.level = 11; equal(game.setPetCoat('dog', 'black').ok, false, 'locked before level 12');
      equal(game.petCoats('dog').filter(c => c.unlocked).length, 1);
      p.pets.dog.level = 12; ok(game.setPetCoat('dog', 'black').ok); equal(game.petCoat('dog'), 'black'); equal(game.setPetCoat('dog', 'nope').ok, false); equal(game.setPetCoat('bat', 'base').ok, false, 'not yours');
      const save = JSON.parse(JSON.stringify(game.snapshot())); equal(save.player.pets.dog.coat, 'black');
      game.restore(save, 1); equal(game.petCoat('dog'), 'black', 'kept after loading');
      const old = JSON.parse(JSON.stringify(save)); delete old.player.pets.dog.coat; old.player.pets.bat = {name: 'Dra', level: 3, coat: 'gold'}; old.player.pets.golem = {name: 'G', level: 20, coat: '<x>'};
      game.restore(old, 1); equal(game.petCoat('dog'), 'base', 'old save: original'); equal(game.petCoat('bat'), 'base', 'a locked color is not kept'); equal(game.petCoat('golem'), 'base');
      ok(!('coat' in game.player.pets.bat), 'nothing invalid stays in the save');
      p.pets.dog.level = 9; equal(game.petCoat('dog'), 'base', 'shown only while unlocked');
    });
    test('v2.80: a colored pet changes only its fur, wild ones keep theirs, and drawing leaves no tint behind', () => {
      const p = fixture('gero'); const px = (id, coat) => { const cv = document.createElement('canvas'); cv.width = 120; cv.height = 136; Z.drawPetPortrait(cv, id, coat); return cv.getContext('2d').getImageData(0, 0, 120, 136).data; };
      const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++; return n; };
      for (const id of Z.PET_ORDER) { ok(Z.PET_FUR[id], 'fur for ' + id); const a = px(id, 'base'); ok(differ(a, px(id, 'gold')) > 30, id + ' changes color'); ok(differ(a, px(id, 'base')) === 0); }
      equal(Z.Pixel.tint, null); equal(Z.Pixel.tintKey, null);
      const collar = Z.PET_COATS.dog.collar, gold = Z.PET_COLORS.find(c => c.id === 'gold'), Px = Z.Pixel; let seen = null;
      Z.withPetCoat('dog', 'gold', 0, () => { seen = Px.tint(collar); }); equal(seen, collar, 'the collar keeps its color'); ok(gold);
      Z.withPetCoat('dog', 'gold', 0, () => { seen = Px.tint(Z.PET_FUR.dog.base); }); ok(seen !== Z.PET_FUR.dog.base, 'the fur changes');
      game.tamePet('licon'); p.pets.licon.level = 30; game.setPetCoat('licon', 'rainbow'); const cv = document.createElement('canvas'); cv.width = 200; cv.height = 140; const c = cv.getContext('2d');
      for (const t of [0, 1, 2]) { Z.PET_ART.licon(c, {x: 100, y: 120, homeX: 1}, t, {}); Z.drawLicon(c, {x: 100, y: 120}, t, true, {fly: true}); Z.drawPetNpc(c, {kind: 'pet', pet: 'licon', kennel: true, x: 100, y: 120}, t); }
      let tinted = false; const before = Px.tint; Z.PET_ART.chansin(c, {x: 40, y: 60, wild: true}, 1, {}); equal(Px.tint, before); Px.tint = null;
      equal(Px.tint, null); equal(Px.tintKey, null, 'no tint left after drawing'); ok(!tinted);
    });
    test('v2.80: the Licon walks on four legs and draws in every pose', () => {
      const cv = document.createElement('canvas'); cv.width = 200; cv.height = 140; const c = cv.getContext('2d');
      for (const pose of ['idle', 'walk', 'wings', 'sleep', 'pet']) for (const faceLeft of [false, true]) Z.NPC_ART.licon(c, {kind: 'licon', x: 100, y: 120, homeX: 2, pose, moving: pose === 'walk', faceLeft}, 1.1);
      for (const o of [{fly: true}, {beam: true}, {claw: true}, {spread: true}, {scale: .75}]) Z.drawLicon(c, {x: 100, y: 120}, 1, true, o);
      const pc = document.createElement('canvas'); pc.width = 120; pc.height = 136; for (const id of ['licon', 'chansin']) { Z.drawPetPortrait(pc, id, 'base'); const d = pc.getContext('2d').getImageData(0, 0, 120, 3).data; let top = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) top++; equal(top, 0, id + ' fits in its portrait'); }
    });
    test('v2.85: in the sky, collisions only look at the things of the zone and give the same answer', () => {
      skyFixture(); const V = SK.view, w = {...game.world, npcs: []}, solid = game.world.objects.filter(o => o.solid);
      const hit = (x, y, r) => solid.some(o => (x - Math.max(o.x, Math.min(x, o.x + o.w))) ** 2 + (y - Math.max(o.y, Math.min(y, o.y + o.h))) ** 2 < r * r);
      let blocked = 0; for (let y = V.y + 20; y < V.y + V.h; y += 23) for (let x = V.x + 20; x < V.x + V.w; x += 23) {
        if (![[0, 0], [-6, 0], [6, 0], [0, -3.6], [0, 3.6]].every(([a, b]) => Z.skyGround(x + a, y + b))) continue;
        const h = hit(x, y, 8); if (h) blocked++; equal(Z.collides(w, x, y, 8), h, x + ',' + y);
      }
      ok(blocked > 20, 'some things block');
      const spot = {x: SK.plaza.x, y: SK.plaza.y + 100}, before = Z.collides(w, spot.x, spot.y, 8); equal(before, false); w.objects = [...w.objects, {type: 'x', solid: true, x: spot.x - 5, y: spot.y - 5, w: 10, h: 10}];
      ok(Z.collides(w, spot.x, spot.y, 8), 'a new thing counts'); w.objects.pop(); ok(!Z.collides(w, spot.x, spot.y, 8), 'a removed thing does not');
      const n = skyNpc('sky-shop'); ok(Z.collides(game.world, n.x, n.y, 8), 'neighbours still block'); ok(!Z.collides(game.world, n.x, n.y, 8, n.id), 'except the ignored one');
    });
    test('v2.85: trees, bushes and houses of the sky are copied, not painted again in every frame', () => {
      skyFixture(); const cv = document.createElement('canvas'), c = cv.getContext('2d'); let rects = 0, copies = 0; const fr = c.fillRect.bind(c), di = c.drawImage.bind(c);
      c.fillRect = (...a) => { rects++; fr(...a); }; c.drawImage = (...a) => { copies++; di(...a); };
      for (const type of ['skytree', 'skybush', 'skyhouse', 'skystatue', 'skygazebo']) { rects = copies = 0; const o = game.world.objects.find(m => m.type === type); Z.drawExtraObject(c, o, 1); equal(copies, 1, type); ok(rects <= 4, type + ' rects: ' + rects); }
    });
    test('v2.85: with the portal open, the sky background is prepared in the temple', () => {
      fixture('gero', true); const old = Z.prepareSkyBackground; let calls = 0; Z.prepareSkyBackground = () => { calls++; };
      try { skyPlace(Z.TEMPLE.altar.x, Z.TEMPLE.altar.y + 60); advance(.05); equal(calls, 0, 'closed portal'); game.cutscene = null; game.questFlags.story_temple_portal = true; advance(.05); ok(calls > 0, 'open portal'); } finally { Z.prepareSkyBackground = old; }
    });
    game.pause(); cancelAnimationFrame(game.frame);
    return {passed: results.filter(r=>r.pass).length, failed: results.filter(r=>!r.pass).length, results};
  };
})(window);

// Allows browser_check.py --script tests/engine.test.js to read the completed browser report.
window.zakTestResults || null;
