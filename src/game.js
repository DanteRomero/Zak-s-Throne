/* Motor de simulación, combate, IA y persistencia de Zak's Throne. */
(function () {
'use strict';
const Z = window.Zak, clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const dirs = {down:[0,1],up:[0,-1],left:[-1,0],right:[1,0]};
const ATTACK_QUEUE_TIME = .35;
// Lluvia de cuchillos del Capo: aviso, duración y ritmo en segundos reales.
const KNIFE_WINDUP = .9, KNIFE_TIME = 5, KNIFE_RATE = 3, KNIFE_KO = 5, KNIFE_COOLDOWN = 18, KNIFE_FIRST = 7;
const names = Z.BIOME_NAMES = {village:'Palihue City',cave:'Cueva del Eco',weeds:'Los Yuyos',cave2:'Cueva Profunda',cave3:'Las Entrañas',altar:'Altar del gobernante',throne:'Trono de Zak',sanctum:'Santuario',magic:'Pueblo Mágico',bazaar:'Feria de las Almas',library:'Biblioteca del Rey Mago',gargoyles:'Patio de las Gárgolas',kennel:'La guardería'};
const isCave = biome => /^cave/.test(biome||'');
const ROLL_TIME=.3,ROLL_COOLDOWN=.55,ROLL_COST=.2,COMBO_CRIT=4,CRIT_MULTIPLIER=1.75,HERB_REGROW=90,TAIL_RADIUS=62;
// Guita por cada objetivo del diario: más difícil, más guita, sin romper la economía.
const QUEST_REWARDS={archmage:150,bow:5,cave:5,stone:5,weeds:5,sword:10,shop:10,smith:15,bestiary:20,level5:25,deep:30,capo:40,yarara:40,deepest:50,vampire:60,golem:80,cerbero:100,altar:60,elemental:100,zak:300};
// El arquero recién se aleja cuando estás a menos de esta distancia (antes, 150).
Z.ARCHER_RETREAT=110;
// Versión del balance de las partidas guardadas y la compensación por el rebalanceo de niveles.
const BALANCE=2,REBALANCE_GIFT=Z.REBALANCE_GIFT=10000;
// Las armas de los eventos (events.js) se suman al final: teclas 6 a 9.
const WEAPON_ORDER=Z.WEAPON_ORDER=['fists','bow','sword','stone','elemental'];
const isBoss = e => !!(Z.ENEMY_TYPES[e.type]&&Z.ENEMY_TYPES[e.type].boss);
class Sound {
 constructor(){this.enabled=false;this.ctx=null;this.ambientTime=0;this.lastCoin=0;}
 unlock(){if(!this.ctx){const Audio=window.AudioContext||window.webkitAudioContext;if(Audio)this.ctx=new Audio();}if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});}
 tone(freq,duration=.12,type='sine',volume=.06,delay=0,end){
  if(!this.enabled||!this.ctx)return;
  const t=this.ctx.currentTime+delay,o=this.ctx.createOscillator(),g=this.ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+duration);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+duration);
  o.connect(g);g.connect(this.ctx.destination);o.start(t);o.stop(t+duration+.02);
 }
 play(kind){
  if(kind==='hit')this.tone(180,.1,'triangle',.08,0,65);
  if(kind==='crit'){this.tone(520,.08,'square',.04,0,260);this.tone(160,.18,'triangle',.09,.03,50);}
  if(kind==='hurt')this.tone(110,.2,'sawtooth',.035,0,50);
  if(kind==='swing')this.tone(270,.08,'triangle',.035,0,90);
  if(kind==='bow')this.tone(360,.14,'triangle',.055,0,90);
  if(kind==='roll')this.tone(240,.16,'sine',.04,0,120);
  if(kind==='dodge')[660,880].forEach((n,i)=>this.tone(n,.08,'sine',.035,i*.05));
  if(kind==='coin'){const now=this.ctx?this.ctx.currentTime:0;if(now-this.lastCoin<.06)return;this.lastCoin=now;this.tone(988,.06,'square',.025);this.tone(1319,.12,'square',.025,.05);}
  if(kind==='buy')[523,784,1047].forEach((n,i)=>this.tone(n,.14,'square',.03,i*.06));
  if(kind==='alert')this.tone(440,.09,'triangle',.035,0,660);
  if(kind==='telegraph')this.tone(150,.5,'sawtooth',.04,0,300);
  if(kind==='spit')this.tone(300,.2,'sawtooth',.03,0,120);
  if(kind==='death')this.tone(220,.25,'triangle',.05,0,70);
  if(kind==='boss')[196,185,175,165].forEach((n,i)=>this.tone(n,.35,'sawtooth',.03,i*.18));
  if(kind==='pickup')[523,659,784].forEach((n,i)=>this.tone(n,.18,'sine',.06,i*.09));
  if(kind==='level')[392,523,659,784,1047].forEach((n,i)=>this.tone(n,.3,'triangle',.05,i*.1));
  if(kind==='ability')[220,330,440,660].forEach((n,i)=>this.tone(n,.35,'sine',.05,i*.08));
  if(kind==='wave')this.tone(90,.5,'triangle',.1,0,35);
  if(kind==='step')this.tone(95+Math.random()*35,.04,'triangle',.012);
  if(kind==='chop')this.tone(150+Math.random()*30,.07,'square',.03,0,90);
  if(kind==='mine'){this.tone(900+Math.random()*200,.05,'square',.02);this.tone(200,.08,'triangle',.04,0,120);}
  if(kind==='crumble')[180,140,100].forEach((n,i)=>this.tone(n,.12,'triangle',.05,i*.05,60));
  if(kind==='stairs')[392,330,262].forEach((n,i)=>this.tone(n,.15,'triangle',.04,i*.08));
  if(kind==='slam'){this.tone(70,.35,'triangle',.11,0,30);this.tone(140,.2,'square',.03,0,60);}
  if(kind==='bite')this.tone(240,.1,'sawtooth',.05,0,90);
  if(kind==='drain')[300,260,220,180].forEach((n,i)=>this.tone(n,.2,'sine',.04,i*.12));
  if(kind==='block')this.tone(820,.08,'square',.03,0,600);
  if(kind==='thunder'){this.tone(60,.6,'sawtooth',.06,0,30);this.tone(900,.08,'square',.025,0,200);}
  if(kind==='roar')[110,98,87].forEach((n,i)=>this.tone(n,.5,'sawtooth',.05,i*.15));
  if(kind==='portal')[262,330,392,523,659].forEach((n,i)=>this.tone(n,.4,'sine',.05,i*.08));
  if(kind==='fire')this.tone(220,.3,'sawtooth',.04,0,70);
  if(kind==='cast')[330,392,494].forEach((n,i)=>this.tone(n,.25,'triangle',.025,i*.12));
  if(kind==='teleport')this.tone(900,.25,'sine',.04,0,180);
  if(kind==='laser')this.tone(1200,.12,'square',.012,0,900);
  if(kind==='close')[659,523,392,262,196].forEach((n,i)=>this.tone(n,.35,'sine',.05,i*.1));
  // Voces de los diálogos: grave para Zak, clara para el narrador.
  if(kind==='voice')this.tone(110+Math.random()*30,.05,'sawtooth',.025);
  if(kind==='blip')this.tone(540+Math.random()*80,.03,'square',.012);
  // La intro (src/intro.js): la compu que se apaga de golpe y el clic del mouse.
  if(kind==='powerdown'){this.tone(880,.5,'square',.03,0,55);this.tone(60,.25,'sine',.05,.45);}
  if(kind==='click')this.tone(1400,.02,'square',.02);
  // La risa malévola de la voz misteriosa: «ja» graves que van bajando.
  if(kind==='laugh'){this.tone(70,1.6,'sine',.04,0,45);[150,142,136,128,120,110,100].forEach((n,i)=>this.tone(n,.13,'sawtooth',.05,.25+i*.19,n*.8));}
  // Los animales de la aldea, y el mate del gaucho.
  if(kind==='neigh')[880,1000,780,620].forEach((n,i)=>this.tone(n,.15,'sawtooth',.016,i*.1,n*.85));
  if(kind==='cluck')[430,560,400].forEach((n,i)=>this.tone(n,.07,'square',.018,i*.09));
  if(kind==='woof')[0,.17].forEach(d=>this.tone(170,.11,'square',.035,d,90));
  if(kind==='meow')this.tone(520,.32,'sine',.04,0,780);
  if(kind==='mate')[170,240,195,300,225,360,260].forEach((n,i)=>this.tone(n,.08,'triangle',.04,i*.07,n*1.25));
  // Pesca, petardos, runas y el Dorado.
  if(kind==='cast-line')this.tone(700,.25,'sine',.03,0,300);
  if(kind==='splash')[0,.06].forEach(d=>this.tone(320+Math.random()*80,.09,'triangle',.04,d,140));
  if(kind==='boom'){this.tone(80,.4,'sawtooth',.08,0,30);this.tone(400,.12,'square',.03,0,80);}
  if(kind==='rune')[880,1175,1568].forEach((n,i)=>this.tone(n,.2,'sine',.035,i*.05));
  if(kind==='ding')[1568,2093].forEach((n,i)=>{this.tone(n,.6,'sine',.04,i*.12);this.tone(n*2.76,.2,'sine',.01,i*.12);});
  if(kind==='door'){this.tone(180,.08,'square',.03);this.tone(140,.12,'triangle',.04,.07,110);[988,1319].forEach((n,i)=>this.tone(n,.25,'sine',.02,.05+i*.08));}
  if(kind==='legend')[392,494,587,784,988,1175].forEach((n,i)=>this.tone(n,.35,'triangle',.05,i*.09));
  // Las campanitas de Don Anselmo, el vendedor ambulante: dos tiras de campanitas con su armónico de campana.
  if(kind==='bells')[1319,1760,1568,2093,1760,2349].forEach((n,i)=>{const d=i*.09+(i>2?.14:0);this.tone(n,.55,'sine',.035,d);this.tone(n*2.76,.22,'sine',.008,d);});
 }
 update(dt,biome){if(!this.enabled)return;this.ambientTime-=dt;if(this.ambientTime<=0){this.ambientTime=3+Math.random()*3;if(biome==='altar'||Z.isZakDimension(biome))this.tone(biome==='altar'?58:46,2.8,'sawtooth',.012);else if(isCave(biome))this.tone(biome==='cave'?65:52,2.5,'sine',.018);else{const n=[262,330,392,440,523][Math.floor(Math.random()*5)];this.tone(n,1.8,'sine',.016);this.tone(n*1.5,1.5,'sine',.009,.7);}}}
}
class Game {
 constructor(canvas){
  this.canvas=canvas;this.renderer=new Z.Renderer(canvas);this.sound=new Sound();
  this.settings={sound:false,particles:true,shake:true,tutorial:true,intro:true,tips:true,notices:true,fullscreen:true,controls:'small',hud:'normal',view:'normal',menus:'normal',alerts:'all'};this.keys=new Set();this.camera={x:0,y:0};this.state='menu';this.time=0;
  this.onEvent=()=>{};this.aim=null;this.mouseHeld=false;this.stick={x:0,y:0};this.attackStick=null;this.runToggle=false;this.touchMode=false;this.effects=[];this.projectiles=[];this.drops=[];this.shakeTime=0;this.shakePower=0;this.hurtFlash=0;
  this.world=Z.createWorld();this.player=Z.createPlayer('paco');
  Object.assign(this.player,{x:770,y:950,dir:'down',walk:0,moving:false,attackAnim:0});
  this.biome='village';this.enemies=[];this.questFlags={};this.bolts=[];this.darkness=0;this.exitPortal=null;this.stepTime=0;this.last=0;this.accumulator=0;this.uiTimer=0;this.input();
  const loop=now=>{const dt=this.last?Math.min((now-this.last)/1000,.12):0;this.last=now;this.accumulator+=dt;
   while(this.accumulator>=1/60){this.update(1/60);this.accumulator-=1/60;}
   this.renderer.draw(this,dt);this.uiTimer+=dt;if(this.uiTimer>.09){this.uiTimer=0;this.emit('tick');}this.frame=requestAnimationFrame(loop);};
  this.frame=requestAnimationFrame(loop);
 }
 emit(type,detail={}){this.onEvent(type,detail);}
 context(){return{biome:this.biome,pursuers:this.enemies.filter(e=>!e.dead&&e.alert&&!e.charm&&!e.stun).length};}
 stats(){return Z.getStats(this.player,this.context());}
 input(){
  window.addEventListener('resize',()=>this.renderer.resize(this.state==='playing'||this.state==='paused'));
  window.addEventListener('keydown',event=>{
   if(event.target.matches('input,textarea,select'))return;
   const key=event.key.length===1?event.key.toLowerCase():event.key;
   if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key))event.preventDefault();
   // Ctrl rueda: mientras jugás, los atajos del navegador con Ctrl (buscar, recargar, favoritos…) quedan anulados.
   if(event.ctrlKey&&this.state==='playing')event.preventDefault();
   this.keys.add(key);this.sound.unlock();if(event.repeat)return;
   if(key==='Escape'){this.emit('escape');return;}if(this.state!=='playing')return;
   if(this.cutscene){if([' ','e','Enter'].includes(key))this.advanceCutscene();return;}
   if(key==='e')this.interact();if(key==='q')this.ability();if(key==='Control')this.roll();if(key==='r')this.useHerb();
   if(key==='f')this.useSelected();if(key==='g')this.cycleItem();if(key==='b')this.emit('bag');
   if(key==='c')this.emit('stats');if(key==='j')this.emit('journal');if(key==='l')this.emit('medals');if(key==='k')this.emit('bestiary');
   if(/^[1-9]$/.test(key)&&WEAPON_ORDER[+key-1])this.equip(WEAPON_ORDER[+key-1]);
  });
  window.addEventListener('keyup',e=>this.keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
  window.addEventListener('blur',()=>{this.clearInput();if(this.state==='playing')this.emit('pause');});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){this.clearInput();if(this.state==='playing')this.emit('pause');}});
  this.canvas.addEventListener('pointerdown',e=>{if(this.state!=='playing')return;this.sound.unlock();if(e.pointerType==='touch')this.touchMode=true;
   if(this.cutscene){this.advanceCutscene();return;}
   if(e.button===2){this.roll();return;}
   if(e.button!==0)return;this.mouseHeld=true;this.setAim(e);});
  this.canvas.addEventListener('pointermove',e=>{if(this.mouseHeld)this.setAim(e);});
  window.addEventListener('pointerup',()=>{this.mouseHeld=false;this.aim=null;});this.canvas.addEventListener('contextmenu',e=>e.preventDefault());
 }
 setAim(e){const r=this.canvas.getBoundingClientRect();this.aim={x:(e.clientX-r.left)/r.width*this.canvas.width+this.camera.x,y:(e.clientY-r.top)/r.height*this.canvas.height+this.camera.y};}
 newGame(id){
  this.world=Z.createWorld();this.player=Z.createPlayer(id);Object.assign(this.player,{...this.world.spawn,dir:'down',moving:false,walk:0,attackAnim:0,runId:(window.crypto&&crypto.randomUUID)?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2,12)});
  this.biome='village';this.time=0;this.zakFury=false;this.moonNotified=false;this.lastStrike=null;this.bombs=[];this.effects=[];this.projectiles=[];this.drops=[];this.queuedWaves=[];this.spirits=[];this.questFlags={};this.currentSlot=null;this.bolts=[];this.darkness=0;this.exitPortal=null;this.cutscene=null;this.cutsceneFade=0;
  this.enemies=this.world.enemySpawns.map(s=>this.makeEnemy(s));this.clearInput();this.aim=null;this.state='playing';this.renderer.resize(true);this.emit('start');
 }
 makeEnemy(s){const biome=Z.biomeAt(s.x,s.y),stats=this.enemyStatsFor(s.type,0,biome);return{...s,homeX:s.x,homeY:s.y,biome,stats,hp:stats.health,maxHp:stats.health,level:stats.level,dir:'down',walk:0,moving:false,dead:false,respawn:0,cooldown:.6,stun:0,charm:0,latched:0,latchRest:0,alert:false,provoked:false,hitFlash:0,special:2.5,telegraph:0,dash:0,aimX:0,aimY:1,life:0,act:null,cd:{},rain:null,rainCd:KNIFE_FIRST,shield:0,seated:false,yielding:null,pose:null,air:false,lift:0,lowFortified:false,backoff:0};}
 // La luna roja se tira una sola vez por noche y dura hasta que amanece. El reloj sigue corriendo en la dimensión de Zak, pero allá no se nota.
 updateDayCycle(){
  const p=this.player,clock=Z.dayClock(p.playTime),moon=Z.BLOOD_MOON;
  if(clock.phase==='night'){if(p.moonNight!==clock.night){p.moonNight=clock.night;this.setBloodMoon(this.chance(moon.chance));}}
  else if(p.bloodMoon){this.setBloodMoon(false);this.emit('toast',{message:Z.isZakDimension(this.biome)?'Afuera amaneció: la dimensión de Zak se calma.':'Amanece: se fue la luna roja.'});}
  // La luna roja llega también a la dimensión de Zak: allá no se ve, pero se nota.
  const visible=p.bloodMoon===true;
  if(visible&&!this.moonNotified){this.sound.play('telegraph');this.emit('toast',{message:Z.isZakDimension(this.biome)?'¡Luna roja afuera! La dimensión de Zak se vuelve más fuerte: sus enemigos y jefes también, pero dan el doble de experiencia y monedas.':'¡Luna roja! Hasta que amanezca, los enemigos son más fuertes, rápidos y resistentes, pero dan el doble de experiencia y monedas.',error:true});}
  this.moonNotified=visible;
 }
 setBloodMoon(on){if(this.player.bloodMoon===on)return;this.player.bloodMoon=on;this.refreshEnemyStats();}
 // Recalcula las estadísticas conservando la proporción de vida de cada enemigo.
 refreshEnemyStats(list=this.enemies){list.forEach(e=>{const stats=this.enemyStatsFor(e.type,e.life||0,e.biome),ratio=e.hp/e.maxHp;e.stats=stats;e.level=stats.level;e.maxHp=stats.health;if(!e.dead)e.hp=Math.max(1,ratio*stats.health);});}
 pause(){if(this.state==='playing'){this.state='paused';this.clearInput();}}
 resume(){if(this.state==='paused'){this.state='playing';this.clearInput();}}
 vibrate(ms){if(this.touchMode&&this.settings.shake&&navigator.vibrate)try{navigator.vibrate(ms);}catch(_){}}
 shake(power,time=.25){if(!this.settings.shake)return;this.shakePower=Math.max(this.shakePower*(this.shakeTime>0?1:0),power);this.shakeTime=Math.max(this.shakeTime,time);}
 update(dt){
  if(this.state==='menu'||this.state==='characters'){this.time+=dt;this.updateNpcs(dt);return;}if(this.state!=='playing')return;
  // Durante una escena el mundo se congela: solo avanzan la escena y los efectos.
  if(this.cutscene){this.time+=dt;this.updateCutscene(dt);this.effects.forEach(e=>e.life-=dt);this.effects=this.effects.filter(e=>e.life>0);return;}
  this.cutsceneFade=Math.max(0,(this.cutsceneFade||0)-dt);
  this.time+=dt;const p=this.player;p.playTime+=dt;this.updateDayCycle();const stats=this.stats();p.hp=Math.min(p.hp,stats.maxHealth);
  for(const k of ['attackCooldown','abilityCooldown','attackAnim','hitFlash','slow','dance','tobi','roll','rollCooldown','comboTime','stunned','frozen','grabbed','heavySlow','invuln'])p[k]=Math.max(0,(p[k]||0)-dt);
  this.darkness=Math.max(0,(this.darkness||0)-dt);
  // Al terminar de congelarte, el hielo se rompe.
  if(this.wasFrozen&&!(p.frozen>0)){this.effect(p.x,p.y-14,'iceshatter',.55,{seed:Math.random()*99});this.sound.play('block');}this.wasFrozen=p.frozen>0;
  if(p.comboTime<=0)p.combo=0;
  // Regeneración exacta: cinco pulsos en t=1,2,3,4,5, aun con delta fraccionado.
  if(p.buffs.gero>0){p.healClock=(p.healClock||0)+Math.min(dt,p.buffs.gero);if(p.healClock>=1-1e-8){p.healClock-=1;this.heal(5);}}
  this.updateItemBuffs(dt);
  for(const buff of Object.keys(Z.BUFF_LIMITS))if(buff!=='pacoAnimals')p.buffs[buff]=Math.max(0,(p.buffs[buff]||0)-dt);
  if(p.poison){p.poison.time-=dt;p.poison.tick-=dt;if(p.poison.tick<=1e-8){p.poison.tick+=1;this.hurtPlayer(p.poison.damage,p.poison.source||'snake',true);}if(p.poison&&p.poison.time<=.000001)p.poison=null;if(this.state!=='playing')return;}
  // Desangrado (mordida de Cerbero): 5 de vida por segundo, ignora la armadura.
  if(p.bleed){p.bleed.time-=dt;p.bleed.tick-=dt;if(p.bleed.tick<=1e-8){p.bleed.tick+=1;this.hurtPlayer(p.bleed.damage,p.bleed.source||'cerbero',true);}if(p.bleed&&p.bleed.time<=.000001)p.bleed=null;if(this.state!=='playing')return;}
  if(p.burn){p.burn.time-=dt;p.burn.tick-=dt;if(p.burn.tick<=1e-8){p.burn.tick+=1;this.hurtPlayer(p.burn.damage,'fire',true);}if(p.burn&&p.burn.time<=.000001)p.burn=null;if(this.state!=='playing')return;}
  this.updateMovement(dt,stats);this.updateCampfires();this.updateRealm(dt);this.updateGather(dt);this.updateFishing(dt);if(this.state!=='playing')return;if((this.keys.has(' ')||this.mouseHeld)&&p.roll<=0)this.attack();
  if(this.attackQueue){this.attackQueue.time-=dt;if(this.attackQueue.time<=0||this.attack(this.attackQueue))this.attackQueue=null;}
  this.updatePortals(dt);if(this.state!=='playing')return;
  if(this.queuedWaves&&this.queuedWaves.length)this.queuedWaves=this.queuedWaves.filter(w=>{w.delay-=dt;if(w.delay>0)return true;this.wave();return false;});
  this.updateNpcs(dt);this.updateEnemies(dt);if(this.state!=='playing')return;this.updateSpirits(dt);
  // Compañeros, clima, medallas y lo que sumen otros módulos.
  for(const extra of Z.UPDATERS||[]){extra.call(this,dt);if(this.state!=='playing')return;}this.updateBolts(dt);if(this.state!=='playing')return;this.updateProjectiles(dt);if(this.state!=='playing')return;this.updateDrops(dt);
  for(const item of this.world.pickups)if(item.type==='herb'&&item.collected&&item.regrow>0){item.regrow-=dt;if(item.regrow<=0)item.collected=false;}
  this.updateNodes(dt);
  this.effects.forEach(e=>e.life-=dt);this.effects=this.effects.filter(e=>e.life>0);this.sound.update(dt,this.biome);this.checkQuests();
 }
 movementInput(){
  let x=(this.keys.has('d')||this.keys.has('ArrowRight')?1:0)-(this.keys.has('a')||this.keys.has('ArrowLeft')?1:0);
  let y=(this.keys.has('s')||this.keys.has('ArrowDown')?1:0)-(this.keys.has('w')||this.keys.has('ArrowUp')?1:0);if(x&&y){x*=Math.SQRT1_2;y*=Math.SQRT1_2;}
  // El joystick táctil es analógico: inclinarlo poco camina más despacio.
  if(!x&&!y&&this.stick){const len=Math.hypot(this.stick.x,this.stick.y);if(len>.18){const scale=Math.min(1,(len-.18)/.55+.35)/len;x=this.stick.x*scale;y=this.stick.y*scale;}}
  return[x,y];
 }
 wantsToRun(){return this.keys.has('Shift')||this.runToggle;}
 clearInput(){this.keys.clear();this.mouseHeld=false;this.stick={x:0,y:0};this.attackStick=null;this.attackPreview=false;this.attackQueue=null;}
 // En pantallas táctiles el ataque apunta solo al enemigo más cercano a tiro.
 autoAim(range){
  const p=this.player;let best=null,bestDistance=range;
  for(const e of this.enemies){if(e.dead||e.latched>0||e.biome!==this.biome)continue;const d=distance(e,p);if(d<=bestDistance){best=e;bestDistance=d;}}
  return best?{x:best.x,y:best.y-6}:null;
 }
 cycleWeapon(){const owned=WEAPON_ORDER.filter(w=>this.player.weapons.includes(w));const next=owned[(owned.indexOf(this.player.weapon)+1)%owned.length];this.equip(next);return next;}
 updateMovement(dt,stats){
  const p=this.player;let[x,y]=this.movementInput();if(p.stunned>0||p.grabbed>0){x=0;y=0;}
  const before={x:p.x,y:p.y};let wantsRun=false;
  if(p.roll>0){const speed=Math.max(230,stats.moveSpeed*2.4);this.move(p,p.rollX*speed*dt,p.rollY*speed*dt,8);x=0;y=0;}
  else{wantsRun=this.wantsToRun()&&(x||y)&&p.exhausted<=0&&p.stamina>0;this.move(p,x*stats.moveSpeed*(wantsRun?1.25:1)*dt,y*stats.moveSpeed*(wantsRun?1.25:1)*dt,8);}
  p.moving=distance(before,p)>.01;p.running=!!wantsRun&&p.moving;if(x||y)p.dir=Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up');
  // Mientras apuntás con el analógico de ataque mirás hacia ahí, aunque camines para otro lado.
  if((this.attackStick||this.attackPreview)&&p.roll<=0){const[ax,ay]=this.attackVector();p.dir=this.dirOf(ax,ay);}
  if(p.moving){p.walk+=dt*(p.running?13:9);this.stepTime+=dt;if(this.stepTime>.36){this.stepTime=0;this.sound.play('step');if(p.running)this.effect(p.x,p.y,'dust',.4);}
   if(p.stoneAmmo===0){p.stoneWalkTime+=dt;if(p.stoneWalkTime>=2-1e-8){p.stoneAmmo=1;p.stoneWalkTime=0;this.emit('toast',{message:'Una piedra más para el camino.'});}}}
  if(p.exhausted>0){p.exhausted=Math.max(0,p.exhausted-dt);p.stamina=1-p.exhausted/10;if(p.exhausted<=0)p.stamina=1;}
  else if(p.running&&p.buffs.dorado>0){p.stamina=1;p.restTime=0;}
  else if(p.running){p.stamina=Math.max(0,p.stamina-dt/stats.runDuration);p.restTime=0;if(p.stamina<=.0001){p.stamina=0;p.exhausted=10;this.emit('toast',{message:'Te quedaste sin aire. Recuperación: 10 segundos.'});}}
  else if(p.roll<=0){p.restTime+=dt;if(p.restTime>=2)p.stamina=Math.min(1,p.stamina+dt/10);}
  const newBiome=Z.biomeAt(p.x,p.y);if(newBiome!==this.biome){const oldMax=this.stats().maxHealth;this.biome=newBiome;const newMax=this.stats().maxHealth;
   if(p.characterId==='paco')p.hp=clamp(p.hp*newMax/oldMax,0,newMax);if(!p.discovered.includes(newBiome))p.discovered.push(newBiome);
   this.emit('biome',{name:names[newBiome],safe:Z.isSafe(newBiome)});
   if(Z.isSafe(newBiome)){p.poison=null;p.slow=0;p.bleed=null;p.burn=null;p.heavySlow=0;p.stunned=0;p.frozen=0;p.grabbed=0;this.projectiles=this.projectiles.filter(s=>!s.hostile);this.enemies.forEach(e=>{if(e.latched>0){e.x=e.homeX;e.y=e.homeY;}e.latched=0;e.alert=false;e.telegraph=0;e.dash=0;});}}
 }
 dirOf(x,y){return Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up');}
 // Siempre rueda hacia donde te movés; quieto, hacia donde mirás.
 roll(){
  const p=this.player;if(this.state!=='playing'||this.cutscene||p.roll>0||p.rollCooldown>0||p.stunned>0||p.grabbed>0)return false;
  if(!(p.buffs.dorado>0)&&(p.exhausted>0||p.stamina<ROLL_COST)){if(!this.noRollNotice||this.time-this.noRollNotice>2){this.noRollNotice=this.time;this.emit('toast',{message:'No te queda aire para rodar.'});}return false;}
  let[x,y]=this.movementInput();
  if(!x&&!y)[x,y]=dirs[p.dir];
  p.rollX=x;p.rollY=y;p.roll=ROLL_TIME;p.rollCooldown=ROLL_TIME+ROLL_COOLDOWN;if(!(p.buffs.dorado>0))p.stamina=Math.max(0,p.stamina-ROLL_COST);p.restTime=0;p.fishing=null;
  p.dir=Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up');
  this.sound.play('roll');this.effect(p.x,p.y,'dust',.45);
  // Rodar sacude a las ratas prendidas.
  this.enemies.forEach(e=>{if(e.latched>0){e.latched=0;e.latchRest=1.6;e.cooldown=.6;e.x=p.x;e.y=p.y;this.move(e,-x*70,-y*70,7,e.biome);}});
  return true;
 }
 move(entity,dx,dy,radius=8,zone=null,ignoreNpc=null){
  // Si el jugador quedó encimado con un vecino, puede caminar para salir (solo alejándose de él).
  const stuck=entity===this.player&&ignoreNpc==null?(this.world.npcs||[]).find(n=>Math.hypot(n.x-entity.x,n.y-entity.y)<radius+(n.radius||9)):null;
  const free=(x,y)=>{if(!Z.collides(this.world,x,y,radius,ignoreNpc))return true;if(!stuck||Z.collides(this.world,x,y,radius,stuck.id))return false;return Math.hypot(x-stuck.x,y-stuck.y)>Math.hypot(entity.x-stuck.x,entity.y-stuck.y);};
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/6));for(let i=0;i<steps;i++){
   const nx=entity.x+dx/steps;if((!zone||Z.biomeAt(nx,entity.y)===zone)&&free(nx,entity.y))entity.x=nx;
   const ny=entity.y+dy/steps;if((!zone||Z.biomeAt(entity.x,ny)===zone)&&free(entity.x,ny))entity.y=ny;}
 }
 updateNpcs(dt){
  this.world.npcs.forEach(n=>{if(n.static){n.moving=false;return;}n.wait=(n.wait||0)-dt;
   // Los que tienen recorrido fijo (Doña Herminia) caminan solos (kennel.js).
   if(n.route&&this.walkRoute){this.walkRoute(n,dt);return;}
   const[roamX,roamY]=n.roam||[65,55],[restMin,restMax]=n.rest||[2,7],radius=n.radius||9,speed=n.speed||22;
   if(n.wait<=0&&Math.hypot(n.targetX-n.x,n.targetY-n.y)<7){n.wait=restMin+Math.random()*(restMax-restMin);n.targetX=n.homeX+(Math.random()*2-1)*roamX;n.targetY=n.homeY+(Math.random()*2-1)*roamY;}
   if(n.wait>0){n.moving=false;return;}const dx=n.targetX-n.x,dy=n.targetY-n.y,len=Math.hypot(dx,dy),before={x:n.x,y:n.y};
   // Nunca se acerca tanto como para encerrar al jugador: si se pisaran, este no podría moverse.
   if(len>3){const nx=n.x+dx/len*speed*dt,ny=n.y+dy/len*speed*dt;if(Math.hypot(nx-this.player.x,ny-this.player.y)>Math.max(20,radius+11))this.move(n,nx-n.x,ny-n.y,radius,n.zone||'village',n.id);n.dir=this.dirOf(dx,dy);if(Math.abs(dx)>1)n.faceLeft=dx<0;n.walk+=dt*speed*.23;}
   n.moving=distance(before,n)>.01;if(!n.moving&&len>7){n.targetX=n.x;n.targetY=n.y;n.wait=1;}
  });
 }
 // Cada vecino dice sus frases por turno: la primera vez, la primera. Con los animales, una mimada.
 talkTo(n){
  const p=this.player,pool=(n.linesFor&&n.linesFor[p.characterId])||n.lines,turn=n.said||0;n.said=turn+1;
  p.dir=this.dirOf(n.x-p.x,n.y-p.y);
  if(!n.static){n.dir=this.dirOf(p.x-n.x,p.y-n.y);n.faceLeft=p.x<n.x;n.moving=false;n.wait=Math.max(n.wait||0,2.5);}
  if(n.voice)this.sound.play(n.voice);if(n.species)this.effect(n.x,n.y-(n.tag||20)+2,'heart',1.3);
  if(n.species==='horse')this.petHorse(n);
  // Si tiene un pedido o algo para vender, al terminar la charla se abre su menú.
  this.startCutscene('talk',{speaker:n.name,text:pool[turn%pool.length],focus:{x:(p.x+n.x)/2,y:(p.y+n.y)/2},menu:this.npcHasMenu(n)?n:null});
 }
 // Cada golpe que conecta suma al combo; el cuarto seguido es crítico.
 landStrike(){const p=this.player;p.combo=(p.comboTime>0?p.combo:0)+1;p.comboTime=Math.max(1.6,this.stats().attackCooldown+.7);return p.combo%COMBO_CRIT===0;}
 // Hacia dónde saldría un ataque ahora: el analógico manda; si no se usa, el puntero, el enemigo más cercano o hacia donde mirás.
 attackVector(direction=this.attackStick){
  const p=this.player,weapon=Z.WEAPON_TYPES[p.weapon];if(direction)return[direction.x,direction.y];
  const aim=this.aim||(this.touchMode?this.autoAim(weapon.range+(p.weapon==='bow'||p.weapon==='stone'?0:30)):null),len=aim?distance(aim,p):0;
  return len>0?[(aim.x-p.x)/len,(aim.y-p.y)/len]:[...dirs[p.dir]];
 }
 // El enemigo que recibiría un tiro en este punto.
 projectileTarget(x,y){return this.enemies.find(e=>!e.dead&&!e.latched&&!e.air&&e.biome===this.biome&&Math.hypot(e.x-x,e.y-6-y)<(isBoss(e)?(e.type==='zak'||e.type==='golem'||e.type==='cerbero'?26:Z.isTempleBoss&&Z.isTempleBoss(e)?23:18):14));}
 // Recorrido de un tiro disparado ahora: termina donde lo haría el proyectil (obstáculo, primer enemigo o alcance del arma).
 attackPath(){
  const p=this.player,[dx,dy]=this.attackVector(),range=Z.WEAPON_TYPES[p.weapon].range,x0=p.x+dx*12,y0=p.y-7+dy*12;
  let traveled=0,x=x0,y=y0,target=null,blocked=false;
  while(traveled<range&&!target){
   const next=Math.min(range,traveled+5),nx=x0+dx*next,ny=y0+dy*next;
   if(Z.collides(this.world,nx,ny,2)){blocked=true;break;}
   traveled=next;x=nx;y=ny;target=this.projectileTarget(x,y)||null;
  }
  return{x0,y0,x1:x,y1:y,target,blocked};
 }
 // Al soltar el analógico: si el golpe anterior está por terminar, este queda en espera un instante en vez de perderse.
 releaseAttack(){
  const p=this.player,[x,y]=this.attackVector();if(this.attack())return true;
  if(this.state==='playing'&&(p.attackCooldown>0||p.roll>0))this.attackQueue={x,y,time:ATTACK_QUEUE_TIME};
  return false;
 }
 attack(direction=this.attackStick){
  const p=this.player;if(this.state!=='playing'||this.cutscene||p.attackCooldown>0||p.roll>0||p.stunned>0||p.grabbed>0)return false;const stats=this.stats(),weapon=Z.WEAPON_TYPES[p.weapon];
  if(p.weapon==='stone'&&!p.stoneAmmo){if(!this.noAmmoNotice||this.time-this.noAmmoNotice>3){this.noAmmoNotice=this.time;this.emit('toast',{message:'Caminá 2 segundos para recoger otra piedra.'});}return false;}
  const[dx,dy]=this.attackVector(direction);p.dir=this.dirOf(dx,dy);
  p.attackX=dx;p.attackY=dy;p.gather=null;p.fishing=null;this.lastStrike={time:this.time,weapon:p.weapon};p.attackCooldown=Math.max(stats.attackCooldown,p.weapon==='bow'?.7:0);p.attackAnim=.24;const damage=stats.power*weapon.damageMultiplier*stats.damageMultiplier*this.weaponLevelMultiplier();
  if(p.weapon==='bow'||p.weapon==='stone'){
   this.projectiles.push({x:p.x+dx*12,y:p.y-7+dy*12,dx,dy,type:p.weapon,damage,traveled:0,range:weapon.range});
   if(p.weapon==='stone'){p.stoneAmmo=0;p.stoneWalkTime=0;}this.sound.play('bow');
  }else{
   this.effect(p.x+dx*22,p.y-7+dy*22,'slash',.2,{dir:p.dir,radius:weapon.range,own:true});
   const targets=this.enemies.filter(e=>{if(e.dead||e.latched>0||e.biome!==this.biome)return false;const ex=e.x-p.x,ey=e.y-p.y,len=Math.hypot(ex,ey),pad=isBoss(e)?8:0,reach=weapon.range+pad,along=ex*dx+ey*dy;if(len<14)return true;
    // Área recta (puños) o abanico (espadas).
    return weapon.width?along>=0&&along<=reach&&Math.abs(ex*dy-ey*dx)<=weapon.width/2+pad:len<=reach&&along/len>.2;});
   const crit=targets.length>0&&this.landStrike();targets.forEach(e=>this.hitEnemy(e,damage*(crit?CRIT_MULTIPLIER:1),false,crit,p.weapon));this.sound.play('swing');
  }return true;
 }
 // Qué parte del daño recibe de verdad: 1 es todo. Cada jefe puede bajarla (el frenesí del Centauro).
 damageTaken(e){return 1;}
 hitEnemy(e,raw,exact=false,crit=false,source=null){
  if(e.dead||e.latched>0)return;const definition=Z.ENEMY_TYPES[e.type];
  // Las copias del duende se deshacen de un golpe y no dan nada.
  if(e.illusion){e.dead=true;e.hp=0;this.effect(e.x,e.y-12,'poof',.6,{seed:Math.random()*99});this.effect(e.x,e.y-28,'miss',.8,{text:'¡Era una copia!'});this.sound.play('teleport');return;}
  // Escudos, refuerzos y momentos invulnerables de los jefes.
  const immune=this.bossShield(e,source);if(immune){e.provoked=true;e.alert=true;this.effect(e.x,e.y-28,'miss',.7,{text:immune});this.sound.play('block');return;}
  if(definition.block&&!exact&&source!=='counter'&&this.chance(definition.block)){e.provoked=true;e.alert=true;this.effect(e.x,e.y-28,'miss',.7,{text:'¡Bloqueó!'});this.sound.play('block');return;}
  const damage=(exact?raw:Z.damageAfterArmor(raw,e.stats.armor))*this.damageTaken(e);e.hp-=damage;e.hitFlash=.16;e.provoked=true;e.alert=true;this.bossHitReact(e);
  this.effect(e.x,e.y-23,'hit',.8,{text:(crit?'¡':'')+this.number(damage)+(crit?'!':''),crit});this.effect(e.x,e.y-10,'spark',.35,{seed:Math.random()*99,crit});
  this.sound.play(crit?'crit':'hit');if(crit)this.shake(3,.2);
  if(definition.knockback&&!exact&&source!=='spirit'&&source!=='pet'){const dx=e.x-this.player.x,dy=e.y-this.player.y,len=Math.hypot(dx,dy)||1;this.move(e,dx/len*18,dy/len*18,7,e.biome);}
  // Gólem y Zak tienen varias vidas: al vaciar una, se levantan con la siguiente.
  if(e.hp<=0&&this.bossNextLife(e))return;
  if(e.hp<=0){const first=!this.questFlags['defeat_'+e.type];e.hp=0;e.dead=true;e.respawn=definition.respawn||35;e.alert=false;e.telegraph=0;e.dash=0;this.player.kills++;this.questFlags['defeat_'+e.type]=true;
   this.effect(e.x,e.y-8,'poof',.6,{seed:Math.random()*99});this.effect(e.x,e.y,'corpse',definition.boss?.8:.45,{seed:Math.random()*99,enemy:{...e,act:null,rain:null,dash:0,moving:false,telegraph:0,alert:false,hitFlash:0}});this.sound.play(definition.boss?'boss':'death');
   const levels=Z.grantXp(this.player,e.stats.xp,this.context());this.effect(e.x,e.y-38,'heal',1.1,{text:'+'+this.number(e.stats.xp*this.stats().xpMultiplier)+' EXP'});
   const[min,max]=definition.coins||[0,0];if(!e.summoned||definition.loot)this.dropCoins(e.x,e.y,(min+Math.floor(Math.random()*(max-min+1))+Math.floor((e.level-1)/2))*(e.stats.bloodMoon?Z.BLOOD_MOON.coins:1)*(Z.hasAmulet(this.player,'ring')?1.25:1));
   this.onKill(e);
   if(definition.drop&&!e.summoned)this.dropOffering(e.x,e.y,definition.drop);
   if(definition.key&&!e.summoned)this.dropOffering(e.x+14,e.y,'key');
   if(definition.boss&&!e.summoned){this.player.bossKills=(this.player.bossKills||0)+1;this.emit('progress');this.shake(6,.5);if(first){this.player.points+=1;this.emit('toast',{message:'¡Derrotaste a '+definition.name+'! Trofeo: +1 punto de mejora.'});}else this.emit('toast',{message:definition.name+' vuelve a caer.'});}
   if(this.player.characterId==='pepe'){this.heal(5);this.player.buffs.pepe=3;}if(levels)this.onLevel(levels);}
 }
 dropCoins(x,y,total){
  total=Math.max(0,Math.floor(total));const pieces=Math.min(6,Math.ceil(total/4));
  for(let i=0;i<pieces;i++){const value=Math.floor(total/pieces)+(i<total%pieces?1:0),angle=Math.random()*Math.PI*2,speed=40+Math.random()*50;
   this.drops.push({x,y:y-4,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed*.7,value,life:30,delay:.35,seed:i*1.7});}
 }
 dropOffering(x,y,item){this.drops.push({x,y:y-4,vx:(Math.random()-.5)*60,vy:-30,item,value:0,life:180,delay:.6,seed:Math.random()*9});}
 updateDrops(dt){
  const p=this.player;this.drops=this.drops.filter(d=>{d.life-=dt;d.delay=Math.max(0,d.delay-dt);
   if(d.delay>0){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vx*=.9;d.vy*=.9;return true;}
   const len=Math.hypot(p.x-d.x,p.y-6-d.y);
   if(len<14&&d.item==='key'){p.throneKeys=(p.throneKeys||0)+1;this.sound.play('pickup');this.effect(p.x,p.y-30,'coin',1.2,{text:'🗝 Llave del trono'});this.emit('toast',{message:'¡Conseguiste la Llave del trono! Abre la puerta al norte del Pueblo Mágico.'});return false;}
   if(len<14&&d.item){const o=Z.OFFERINGS[d.item];p.offerings[d.item]=(p.offerings[d.item]||0)+1+(d.item==='elemental'&&this.gatherBonus?this.gatherBonus():0);this.sound.play('pickup');this.effect(p.x,p.y-30,'coin',1.2,{text:o.icon+' '+o.name});this.emit('toast',{message:'¡Conseguiste '+o.name+'! Es una ofrenda para el altar; en El Almacén te la compran por ◉ '+o.price+'.'});return false;}
   if(len<14){p.coins=(p.coins||0)+d.value;this.sound.play('coin');this.effect(p.x,p.y-30,'coin',.7,{text:'+'+d.value+' ◉'});return false;}
   if(len<75){const pull=Math.min(len,(260-len*1.6)*dt);d.x+=(p.x-d.x)/len*pull;d.y+=(p.y-6-d.y)/len*pull;}
   return d.life>0;});
 }
 onLevel(){
  this.sound.play('level');this.effect(this.player.x,this.player.y,'level',1.4,{radius:50});this.emit('progress');this.emit('toast',{message:'¡Nivel '+this.player.level+'! Tenés '+this.player.points+' punto(s) para mejorar. Presioná C.'});
  this.refreshEnemyStats();
 }
 updateEnemies(dt){
  const p=this.player;for(const e of this.enemies){
   if(e.dead){if(e.summoned)continue;e.respawn-=dt;if(e.respawn<=0&&distance({x:e.homeX,y:e.homeY},p)>230)Object.assign(e,this.makeEnemy({id:e.id,type:e.type,x:e.homeX,y:e.homeY}));continue;}
   e.cooldown=Math.max(0,e.cooldown-dt*(isBoss(e)?Z.BOSS_TEMPO:1));e.hitFlash=Math.max(0,e.hitFlash-dt);e.latchRest=Math.max(0,e.latchRest-dt);e.stun=Math.max(0,e.stun-dt);e.charm=Math.max(0,e.charm-dt);e.moving=false;
   if(e.stun>0){e.alert=false;e.telegraph=0;e.dash=0;e.backoff=0;if(e.rain){e.rain=null;e.rainCd=KNIFE_COOLDOWN;}if(!isBoss(e))e.act=null;else if(e.act)this.interruptEnemy(e);continue;}const sameZone=e.biome===this.biome&&!Z.isSafe(this.biome);
   if(isBoss(e)){const bossDt=dt*Z.BOSS_TEMPO;if(e.type==='capo'||e.type==='yarara')this.updateBoss(e,bossDt,sameZone);else this.updateBigBoss(e,bossDt,sameZone);if(this.state!=='playing')break;continue;}
   if(Z.DIMENSION_AI[e.type]){this.updateDimensionEnemy(e,dt,sameZone);if(this.state!=='playing')break;continue;}
   if(e.latched>0){
    if(!sameZone){e.latched=0;e.x=e.homeX;e.y=e.homeY;continue;}e.latched=Math.max(0,e.latched-dt);e.x=p.x+5;e.y=p.y-8;
    if(e.latched>1e-8&&e.cooldown<=0)this.enemyAttack(e);if(this.state!=='playing')break;
    if(e.latched<=1e-8){e.latched=0;e.latchRest=1.6;e.cooldown=.6;const[dx,dy]=dirs[p.dir];e.x=p.x;e.y=p.y;this.move(e,-dx*85,-dy*85,7,e.biome);if(distance(e,p)<28){e.x=e.homeX;e.y=e.homeY;}}continue;
   }
   const len=distance(e,p),ratFlees=e.type==='rat'&&p.characterId==='tena',ratIgnores=(e.type==='rat'&&p.characterId==='gero'||e.type==='snake'&&p.characterId==='mer')&&!e.provoked;
   const fleeing=sameZone&&len<210&&(e.charm>0||ratFlees),wasAlert=e.alert;e.alert=sameZone&&!ratIgnores&&!fleeing&&(e.summoned||len<(e.type==='worm'?120:e.type==='archer'?260:195)||(e.alert&&len<320));
   if(e.alert&&!wasAlert)this.sound.play('alert');
   let tx,ty,velocity=e.stats.moveSpeed;
   if(fleeing){tx=e.x+(e.x-p.x);ty=e.y+(e.y-p.y);}else if(e.alert){tx=p.x;ty=p.y;
    if(e.type==='bat'&&len>18){const wobble=Math.sin(this.time*5+e.homeX)*38;tx+=-(p.y-e.y)/(len||1)*wobble;ty+=(p.x-e.x)/(len||1)*wobble;}
    if(e.type==='worm'&&!wasAlert)this.effect(e.x,e.y,'dust',.6);
    // El arquero mantiene la distancia: se aleja si te acercás y se acerca si te alejás.
    if(e.type==='archer'){const ux=(e.x-p.x)/(len||1),uy=(e.y-p.y)/(len||1);if(len<Z.ARCHER_RETREAT){tx=e.x+ux*60;ty=e.y+uy*60;}else if(len<230){tx=e.x-uy*40*Math.sin(this.time+e.homeX);ty=e.y+ux*40*Math.sin(this.time+e.homeX);velocity*=.5;}}}
   else if(e.type==='worm'){tx=e.x;ty=e.y;}else{tx=e.homeX+Math.sin(this.time*.2+e.homeX)*28;ty=e.homeY+Math.cos(this.time*.15+e.homeY)*22;velocity*=.28;}
   this.steer(e,tx,ty,velocity,dt,len);
   if(e.type==='archer'){if(e.alert&&len<290&&e.cooldown<=0&&!Z.isSafe(this.biome))this.shootArrow(e);if(this.state!=='playing')break;continue;}
   if(e.alert&&len<22&&e.cooldown<=0){if(e.type==='rat'){if(e.latchRest<=0&&p.roll<=0){e.latched=3;this.enemyAttack(e);this.emit('toast',{message:'¡Una rata se te prendió! Rodá (Ctrl) para sacártela.'});}}else this.enemyAttack(e);}
   if(this.state!=='playing')break;
  }
  if(this.enemies.some(e=>e.summoned&&e.dead))this.enemies=this.enemies.filter(e=>!(e.summoned&&e.dead));
 }
 steer(e,tx,ty,velocity,dt,len){
  const dx=tx-e.x,dy=ty-e.y,targetDistance=Math.hypot(dx,dy);
  if(targetDistance>3&&!(e.alert&&len<16)){const before={x:e.x,y:e.y};this.move(e,dx/targetDistance*velocity*dt,dy/targetDistance*velocity*dt,7,e.biome);
   if(distance(before,e)<.05&&e.alert)this.move(e,-dy/targetDistance*velocity*dt,dx/targetDistance*velocity*dt,7,e.biome);
   e.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');e.moving=distance(before,e)>.01;e.walk+=dt*9;}
 }
 // Los jefes anuncian su ataque especial: una línea para la embestida, un abanico para el veneno.
 updateBoss(e,dt,sameZone){
  const p=this.player,len=distance(e,p),wasAlert=e.alert;
  e.alert=sameZone&&(e.summoned||len<230||(e.alert&&len<400));
  // La lluvia de cuchillos tiene alcance infinito: dura mientras sigas en su zona, y él no se mueve.
  if(e.rain){if(sameZone){this.updateKnifeRain(e,dt/Z.BOSS_TEMPO);return;}e.rain=null;e.rainCd=KNIFE_COOLDOWN;}
  if(e.type==='capo'&&e.alert)e.rainCd=Math.max(0,e.rainCd-dt/Z.BOSS_TEMPO);
  if(!e.alert){e.telegraph=0;e.dash=0;e.backoff=0;}
  e.tailCd=Math.max(0,(e.tailCd||0)-dt);
  if(e.alert&&!wasAlert){this.sound.play('telegraph');if(!e.summoned)this.emit('boss',{name:Z.ENEMY_TYPES[e.type].name});}
  if(e.telegraph>0){e.telegraph-=dt;
   if(e.type==='capo'){const tl=Math.hypot(p.x-e.x,p.y-e.y)||1;if(e.telegraph>.45){e.aimX=(p.x-e.x)/tl;e.aimY=(p.y-e.y)/tl;}}
   if(e.telegraph<=0){e.telegraph=0;if(e.type==='capo'){e.dash=.5;e.dashHit=false;this.sound.play('swing');}else if(e.kind==='tail')this.tailSweep(e);else this.spit(e);}
   return;}
  if(e.dash>0){e.dash-=dt;const before={x:e.x,y:e.y};this.move(e,e.aimX*300*dt,e.aimY*300*dt,7,e.biome);e.moving=true;e.walk+=dt*16;
   if(this.time%.06<dt)this.effect(e.x,e.y,'dust',.35);
   if(!e.dashHit&&distance(e,p)<22){e.dashHit=true;if(this.hurtPlayer(e.stats.strength*1.6,e.type)){this.shake(5,.3);p.slow=Math.max(p.slow,1.5);}}
   if(distance(before,e)<1)e.dash=0;return;}
  if(e.backoff>0){e.backoff-=dt;const ox=(e.x-p.x)/(len||1),oy=(e.y-p.y)/(len||1);this.steer(e,e.x+ox*40,e.y+oy*40,e.stats.moveSpeed*1.5,dt,len);
   if(e.backoff<=0){e.backoff=0;e.kind='spit';e.telegraph=.7;e.aimX=(p.x-e.x)/(len||1);e.aimY=(p.y-e.y)/(len||1);this.sound.play('telegraph');}
   return;}
  e.special=Math.max(0,e.special-dt);
  let tx=e.homeX,ty=e.homeY,velocity=e.stats.moveSpeed*(e.type==='yarara'?.95:.8);
  if(e.alert){tx=p.x;ty=p.y;}else velocity*=.35;
  if(!e.alert&&Math.hypot(tx-e.x,ty-e.y)<4){e.moving=false;}else this.steer(e,tx,ty,velocity,dt,len);
  if(e.type==='yarara'&&e.alert){
   if(len<TAIL_RADIUS&&e.tailCd<=0){e.kind='tail';e.telegraph=.75;e.tailCd=3;this.sound.play('telegraph');return;}
   if(e.special<=0&&len<260){e.special=3.8;e.backoff=.4;return;}
  }else if(e.alert&&!e.summoned&&e.rainCd<=0){
   e.rain={t:0,wind:KNIFE_WINDUP,thrown:0,hits:0};e.moving=false;this.sound.play('telegraph');this.emit('toast',{message:'¡Lluvia de cuchillos! Atraviesan todo: rodá para esquivarlos.',error:true});return;
  }else if(e.alert&&e.special<=0&&len<260){
   e.kind='dash';e.telegraph=1;e.special=4.2;e.aimX=(p.x-e.x)/(len||1);e.aimY=(p.y-e.y)/(len||1);
   this.sound.play('telegraph');return;}
  if(e.alert&&len<26&&e.cooldown<=0)this.enemyAttack(e);
 }
 // Lluvia de cuchillos: cada cuchillo sale hacia donde estás en ese momento, atraviesa todo y solo se frena al salir de la zona.
 updateKnifeRain(e,dt){
  const p=this.player,r=e.rain;r.t+=dt;e.moving=false;e.alert=true;
  const aim=Math.atan2(p.y-8-(e.y-26),p.x-e.x),dx=Math.cos(aim),dy=Math.sin(aim);e.aimX=dx;e.aimY=dy;e.dir=this.dirOf(dx,dy);
  if(r.t<r.wind)return;
  const total=KNIFE_TIME*KNIFE_RATE,due=Math.min(total,Math.floor((r.t-r.wind)*KNIFE_RATE)+1);
  while(r.thrown<due){
   r.thrown++;this.sound.play('swing');
   this.projectiles.push({x:e.x+dx*14,y:e.y-26+dy*14,dx,dy,type:'knife',hostile:true,zone:e.biome,tally:r,damage:e.stats.strength*2,source:e.type,traveled:0,range:Infinity});
  }
  if(r.t>=r.wind+KNIFE_TIME){e.rain=null;e.rainCd=KNIFE_COOLDOWN;e.cooldown=.6;}
 }
 // Colazo: golpea todo el anillo alrededor de la Yarará y empuja hacia afuera. Se esquiva rodando o alejándose.
 tailSweep(e){
  const p=this.player;this.sound.play('swing');this.effect(e.x,e.y,'wave',.35,{radius:TAIL_RADIUS});this.shake(3,.2);
  const dx=p.x-e.x,dy=p.y-e.y;if(Math.hypot(dx,dy/.65)>TAIL_RADIUS+6)return;
  if(this.hurtPlayer(e.stats.strength*1.4,e.type)&&this.state==='playing'){const len=Math.hypot(dx,dy)||1;this.move(p,dx/len*38,dy/len*38,8);this.shake(5,.25);}
 }
 spit(e){
  const base=Math.atan2(this.player.y-6-(e.y-8),this.player.x-e.x);this.sound.play('spit');
  for(const offset of [-.32,0,.32]){const a=base+offset;
   this.projectiles.push({x:e.x+Math.cos(a)*10,y:e.y-8+Math.sin(a)*10,dx:Math.cos(a),dy:Math.sin(a),type:'venom',hostile:true,damage:e.stats.strength,poison:e.stats.poison,source:e.type,traveled:0,range:320});}
 }
 enemyAttack(e){
  if(Z.isSafe(this.biome)||e.stun>0||e.charm>0)return;e.cooldown=e.stats.attackCooldown;const p=this.player;let raw=e.stats.strength;
  if(e.type==='rat'&&e.latched>0){raw*=.6;e.cooldown=Math.max(.9,e.cooldown);}
  if(e.type==='dog'&&p.characterId==='pepe')raw*=1.1;if(!this.hurtPlayer(raw,e.type)||this.state!=='playing')return;
  if(e.type==='dog')p.slow=4;
  if(e.type==='snake'&&this.chance(p.characterId==='fede'?.15:.4))this.poisonPlayer(e.stats.poison);
  if(e.type==='spider'&&this.chance(p.characterId==='fede'?.05:.15))this.poisonPlayer(e.stats.poison);
 }
 poisonPlayer(damage){if(Z.hasAmulet(this.player,'fang')){if(!this.lastFang||this.time-this.lastFang>1){this.lastFang=this.time;this.effect(this.player.x,this.player.y-29,'miss',.7,{text:'Inmune al veneno'});}return;}this.player.poison={time:5,tick:1,damage};this.emit('toast',{message:'Envenenado: '+damage+' de vida por segundo durante 5 s.',error:true});}
 hurtPlayer(raw,source,poison=false,opts={}){
  if(this.state!=='playing'||Z.isSafe(this.biome))return false;const p=this.player;
  // El Dorado te deja unos segundos sin recibir daño de ningún tipo.
  if(p.invuln>0){if(!this.lastInvuln||this.time-this.lastInvuln>.4){this.lastInvuln=this.time;this.effect(p.x,p.y-29,'miss',.7,{text:'¡Inmune!'});}return false;}
  if(!poison&&!opts.unavoidable&&p.roll>0){if(!this.lastDodge||this.time-this.lastDodge>.25){this.lastDodge=this.time;this.effect(p.x,p.y-29,'miss',.7,{text:'¡Esquivado!'});this.sound.play('dodge');}return false;}
  const damage=poison||opts.pierce?raw:Z.damageAfterArmor(raw,this.stats().armor);if(!poison)p.gather=null;
  p.hp=Math.max(0,p.hp-damage);p.calm=0;p.fishing=null;p.hitFlash=.22;this.hurtFlash=poison?.12:.3;this.effect(p.x,p.y-29,'hit',.8,{text:'-'+this.number(damage),poison});this.sound.play('hurt');if(!poison){this.shake(2.5,.18);this.vibrate(35);}
  if(p.hp<=0)this.knockout(source);return true;
 }
 knockout(source){
  const p=this.player;p.deaths++;
  const quotes={thief:'Uhh... este gil me sacó guita',dog:'¿Por qué Firulais? :c',snake:'La próxima miro dónde piso...',rat:'Me ganaron las ratas. No se lo cuenten a nadie.',capo:'El Capo me dejó en patas y sin un mango.',bat:'Un murciélago me dejó viendo estrellas.',spider:'Odio las arañas. Las odio.',worm:'Me comió un gusano. Literal.',yarara:'La Yarará Madre me mandó a dormir la siesta.',
   skeleton:'Me ganó uno que ni carne tiene.',archer:'Un flechazo... y no de amor.',vampire:'El Chupasangre me dejó seco.',golem:'Me aplastó una montaña con patas.',cerbero:'Tres cabezas y ninguna con piedad.',mage:'Me hicieron un asado con magia.',armor:'Una armadura vacía me dio vuelta.',book:'Me liquidó la biblioteca. Literal.',imp:'Le pegué a la copia equivocada.',gargoyle:'Esa estatua no era una estatua.',shadow:'Me ganó mi propia sombra... bueno, la de Zak.',mimic:'Abrí la carpa equivocada.',rune:'Pisé la runa que no era.',archmage:'El Rey Mago me desapareció de un chasquido.',fire:'Me quemé por pasar de largo.',lightning:'Me cayó un rayo. ¿Habrá sido una señal?',golemsin:'Me ganó un gólem de bolsillo.',zak:'Zak ni se despeinó.',execute:'Eso por querer hacerle el poronga...'};
  const quote=quotes[source]||quotes.rat;
  // Los chorros se llevan la guita de verdad; el resto se pierde en el apuro. Si Zak te ejecuta, te deja sin nada.
  const execute=source==='execute',lost=execute?(p.coins||0):Math.floor((p.coins||0)*(source==='thief'||source==='capo'?.3:.1));p.coins=Math.max(0,(p.coins||0)-lost);
  if(execute){p.materials=Z.emptyMaterials();p.offerings=Z.emptyOfferings();}
  Object.assign(p,this.world.spawn,{hp:1,poison:null,slow:0,stamina:1,exhausted:0,restTime:0,attackCooldown:0,moving:false,roll:0,combo:0,comboTime:0,gather:null,bleed:null,burn:null,stunned:0,frozen:0,grabbed:0,heavySlow:0});p.buffs=Z.emptyBuffs();p.invuln=0;p.fishing=null;this.biome='village';p.hp=this.stats().maxHealth;
  this.enemies=this.enemies.filter(e=>!e.summoned);
  this.enemies.forEach(e=>{if(!e.dead){if(isBoss(e))Object.assign(e,this.makeEnemy({id:e.id,type:e.type,x:e.homeX,y:e.homeY}));e.x=e.homeX;e.y=e.homeY;}e.latched=0;e.alert=false;e.telegraph=0;e.dash=0;});
  this.queuedWaves=[];this.spirits=[];this.bombs=[];this.projectiles=[];this.bolts=[];this.darkness=0;this.exitPortal=null;this.cutscene=null;this.cutsceneFade=0;this.zakFury=false;this.state='paused';this.clearInput();this.emit('knockout',{source,quote,lost,execute});
 }
 heal(amount){const before=this.player.hp;this.player.hp=Math.min(this.stats().maxHealth,before+amount);if(this.player.hp>before)this.effect(this.player.x,this.player.y-30,'heal',.9,{text:'+'+this.number(this.player.hp-before)});}
 // ¿El tiro chocó? Los que salen de alto (`lift`) se miden en el piso, abajo de la bala, y pasan por encima de lo bajito (`low`) y de lo que
 // el que tira tiene pegado: si no, al lado de una pared nacían adentro de ella y desaparecían.
 shotBlocked(s){const l=s.lift;if(!l)return Z.collides(this.world,s.x,s.y,2);
  if(s.traveled<=l.clear)return false;const x=s.x,y=s.y+l.from+(l.to-l.from)*Math.min(1,(l.start+s.traveled)/l.length);
  return this.world.objects.some(o=>o.solid&&!o.low&&x>o.x-2&&x<o.x+o.w+2&&y>o.y-2&&y<o.y+o.h+2);}
 updateProjectiles(dt){
  const p=this.player;
  this.projectiles=this.projectiles.filter(s=>{if(this.state!=='playing')return false;if(s.type==='boomerang')return this.updateBoomerang(s,dt);
   const speed=s.speed?s.speed:s.type==='bow'||s.type==='arrow'?330:s.type==='venom'?185:s.type==='boulder'?215:s.type==='fireball'?200:s.type==='knife'?250:235,travel=speed*dt;s.x+=s.dx*travel;s.y+=s.dy*travel;s.traveled+=travel;
   if(s.zone?Z.biomeAt(s.x,s.y)!==s.zone:s.traveled>s.range||this.shotBlocked(s))return false;
   if(s.hostile){if(Math.hypot(p.x-s.x,p.y-8-s.y)<(s.type==='boulder'?16:s.type==='fireball'?13:11)){const hit=this.hurtPlayer(s.damage,s.source,false,s.pierce?{pierce:true}:{});
     if(hit&&this.state==='playing'&&s.tally&&++s.tally.hits>=KNIFE_KO){this.emit('toast',{message:'¡Cinco cuchillazos! El Capo te noqueó.',error:true});this.knockout(s.source);return false;}
     if(hit&&this.state==='playing'&&s.burn)this.burnPlayer(s.burn);
     if(hit&&this.state==='playing'&&s.jade)this.jadePoison(s.jade);
     if(hit&&this.state==='playing'&&s.type==='venom'&&this.chance(p.characterId==='fede'?.15:.5))this.poisonPlayer(s.poison);
     if(hit&&this.state==='playing'&&s.stun){p.stunned=s.stun;p.gather=null;this.shake(5,.3);this.emit('toast',{message:'¡Piedrazo! Quedaste aturdido '+s.stun+' segundos.',error:true});}
     return p.roll>0;}return true;}
   const enemy=this.projectileTarget(s.x,s.y);
   if(enemy){const crit=this.landStrike();this.hitEnemy(enemy,s.damage*(crit?CRIT_MULTIPLIER:1),false,crit,s.type);return false;}return true;});
 }
 shootArrow(e){
  const p=this.player,len=distance(e,p)||1,dx=(p.x-e.x)/len,dy=(p.y-6-(e.y-8))/len;e.cooldown=1.7;e.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
  this.projectiles.push({x:e.x+dx*10,y:e.y-8+dy*10,dx,dy,type:'arrow',hostile:true,damage:e.stats.strength,source:e.type,traveled:0,range:340});this.sound.play('bow');
 }
 ability(){
  if(this.state!=='playing'||this.cutscene)return;const p=this.player,c=Z.CHARACTERS.find(c=>c.id===p.characterId);
  if(c.abilityPassive){this.emit('toast',{message:c.ability+' es una habilidad pasiva: se activa sola.'});return;}
  if(p.stunned>0||p.grabbed>0)return;
  if(p.abilityCooldown>0){this.emit('toast',{message:c.ability+' estará lista en '+Math.ceil(p.abilityCooldown)+' s.'});return;}
  p.abilityCooldown=c.abilityCooldown;this.sound.play('ability');
  if(p.characterId==='gero'){p.buffs.gero=5;p.healClock=0;}
  if(p.characterId==='paco'){let count=0;this.enemies.forEach(e=>{if(!e.dead&&e.type!=='thief'&&!isBoss(e)&&distance(e,p)<=c.abilityRadius&&e.biome===this.biome){e.charm=10;e.latched=0;e.alert=false;count++;this.effect(e.x,e.y-25,'heart',1.4);}});p.buffs.paco=10;p.buffs.pacoAnimals=count;this.effect(p.x,p.y,'wave',.8,{radius:c.abilityRadius});this.emit('toast',{message:count+' animales encantados. +'+count*2+' de fuerza por 10 s.'});}
  if(p.characterId==='tena'){this.enemies.forEach(e=>{if(!e.dead&&distance(e,p)<=c.abilityRadius&&e.biome===this.biome&&!this.effectImmune(e)){e.stun=isBoss(e)?2.5:7;e.latched=0;e.alert=false;this.interruptEnemy(e);}});p.dance=7;this.effect(p.x,p.y,'wave',1,{radius:c.abilityRadius});}
  if(p.characterId==='dante'){this.wave();this.queuedWaves=[{delay:.55},{delay:1.1}];}
  if(p.characterId==='mer')this.summonSpirits(c.abilityDuration);this.emit('toast',{message:'✦ '+c.ability});
 }
 // Madre tierra: los espíritus salen escalonados para que los golpes no caigan todos juntos.
 summonSpirits(time){
  const p=this.player,S=Z.SPIRITS;this.spirits=[];
  for(let k=0;k<S.count;k++){const a=k*Math.PI*2/S.count;this.spirits.push({k,x:p.x+Math.cos(a)*20,y:p.y-12+Math.sin(a)*12,life:time,maxLife:time,clock:k*S.interval/S.count,target:null,strike:0,dir:1});}
  this.effect(p.x,p.y,'bloom',1.1,{seed:Math.random()*99});
 }
 // Daño de un golpe de espíritu: el de Mer con el arma que tiene en la mano, por 1,5.
 spiritDamage(){const p=this.player,stats=this.stats(),weapon=Z.WEAPON_TYPES[p.weapon]||Z.WEAPON_TYPES.fists;return stats.power*weapon.damageMultiplier*stats.damageMultiplier*this.weaponLevelMultiplier()*Z.SPIRITS.multiplier;}
 // Siguen a Mer y les pegan a los enemigos cercanos. Nadie los ve ni les puede pegar.
 updateSpirits(dt){
  if(!this.spirits||!this.spirits.length)return;const p=this.player,S=Z.SPIRITS;
  const near=this.enemies.filter(e=>!e.dead&&!(e.latched>0)&&!e.air&&e.biome===this.biome&&distance(e,p)<=S.range).sort((a,b)=>distance(a,p)-distance(b,p));
  for(const s of this.spirits){
   const step=Math.min(dt,s.life);s.life-=dt;s.strike=Math.max(0,s.strike-dt);
   // Cada espíritu toma un enemigo distinto mientras alcancen; si no, comparten.
   const target=near.length?near[s.k%near.length]:null;s.target=target?target.id:null;
   const orbit=this.time*2.4+s.k*Math.PI*2/S.count;
   const tx=target?target.x+Math.cos(orbit)*13:p.x+Math.cos(orbit)*22,ty=target?target.y-14+Math.sin(orbit)*6:p.y-14+Math.sin(orbit)*10;
   const dx=tx-s.x,dy=ty-s.y,len=Math.hypot(dx,dy),move=Math.min(len,(len>120?900:420)*dt);
   if(len>0){s.x+=dx/len*move;s.y+=dy/len*move;if(Math.abs(dx)>1)s.dir=dx>0?1:-1;}
   // Si todavía no llegó al enemigo, el golpe espera a que llegue.
   s.clock+=step;
   if(target&&s.clock>=S.interval-1e-8&&Math.hypot(target.x-s.x,target.y-14-s.y)<28){
    s.clock-=S.interval;s.strike=.18;
    this.effect(target.x,target.y-12,'leafslash',.3,{seed:Math.random()*99,dir:target.x>=s.x?1:-1});
    this.hitEnemy(target,this.spiritDamage(),false,false,'spirit');if(this.state!=='playing')return;
   }else s.clock=Math.min(s.clock,S.interval);
  }
  if(this.spirits.some(s=>s.life<=1e-8)){for(const s of this.spirits)if(s.life<=1e-8)this.effect(s.x,s.y,'leafpoof',.6,{seed:s.k*13+1});this.spirits=this.spirits.filter(s=>s.life>1e-8);}
 }
 wave(){const p=this.player;p.attackAnim=.45;p.tobi=.45;this.effect(p.x,p.y,'wave',.65,{radius:165});this.sound.play('wave');this.shake(3,.2);const damage=this.tobiDamage();this.enemies.forEach(e=>{if(!e.dead&&distance(e,p)<=165&&e.biome===this.biome)this.hitEnemy(e,damage,true,false,'ability');});}
 // Crece con Dante, como Madre tierra con Mer: el golpe normal con el arma en mano, por el múltiplo de Tobi.
 tobiDamage(){const p=this.player,stats=this.stats(),weapon=Z.WEAPON_TYPES[p.weapon]||Z.WEAPON_TYPES.fists;return stats.power*weapon.damageMultiplier*stats.damageMultiplier*this.weaponLevelMultiplier()*Z.TOBI.multiplier;}
 equip(weapon){if(this.player.weapons.includes(weapon)){this.player.weapon=weapon;this.emit('tick');}else this.emit('toast',{message:'Todavía no encontraste esa arma.'});}
 useHerb(){
  if(this.state!=='playing'||this.cutscene)return false;const p=this.player;
  if(!(p.herbs>0)){this.emit('toast',{message:'No tenés hierbas en la bolsa. Buscalas en el campo o compralas en El Almacén.'});return false;}
  if(p.hp>=this.stats().maxHealth&&!p.poison){this.emit('toast',{message:'Guardala para después: ya tenés toda la vida.'});return false;}
  p.herbs--;this.heal(this.herbHealing());p.poison=null;this.sound.play('pickup');this.effect(p.x,p.y-10,'leaf',.8,{seed:Math.random()*99});return true;
 }
 herbHealing(){return Math.max(25,Math.round(this.stats().maxHealth*.2));}
 interact(){
  if(this.state!=='playing'||this.cutscene)return;const p=this.player;
  if(p.fishing){this.reelIn();return;}
  const item=Z.nearbyInteractable(this.world,p.x,p.y,46,p);if(!item)return;
  if(item.lines){this.talkTo(item);return;}
  if(item.type==='pond'){this.startFishing(item);return;}
  if(item.type==='tent'){this.searchTent(item);return;}
  if(item.type==='campfire'){this.douseCampfire(item);return;}
  if(item.type==='forge'){this.emit('smith');return;}
  if(item.type==='door'){this.openThroneDoor();return;}
  if(item.type==='altar'){this.useAltar();return;}
  if(item.type==='stairs'){this.takeStairs(item);return;}
  if(item.type==='ore'||item.type==='tree'){this.startGather(item);return;}
  if(item.type==='well'){this.heal(this.stats().maxHealth);p.poison=null;p.burn=null;p.stamina=1;p.exhausted=0;this.sound.play('pickup');
   // La fuente del Santuario también llena botellas de agua bendita, hasta tener dos.
   if(item.dark&&this.itemCount('water')<2){const got=2-this.itemCount('water');this.addItem('water',got);this.emit('toast',{message:'Vida y energía renovadas. Llenaste '+got+' botella'+(got>1?'s':'')+' de agua bendita.'});return;}
   this.emit('toast',{message:'Agua fresca, vida y energía renovadas.'});return;}
  if(item.type==='sign'){this.emit('toast',{message:item.text||'Todos los caminos empiezan en Los Aromos.'});return;}
  if(item.type==='stall'){this.emit('shop');return;}
  if(item.type==='voidstall'){const m=this.world.npcs.find(n=>n.shop==='merchant');if(m)this.emit('npc',{npc:m});return;}
  if(item.type==='herb'){
   if(p.herbs<Z.HERB_BAG){item.collected=true;item.regrow=HERB_REGROW;p.herbs++;this.sound.play('pickup');this.emit('toast',{message:'Hierba a la bolsa ('+p.herbs+'/'+Z.HERB_BAG+'). Usala con R.'});return;}
   if(p.hp>=this.stats().maxHealth&&!p.poison){this.emit('toast',{message:'La bolsa está llena y tenés toda la vida.'});return;}
   item.collected=true;item.regrow=HERB_REGROW;this.heal(this.herbHealing());p.poison=null;this.sound.play('pickup');this.emit('toast',{message:'Bolsa llena: la comiste ahí mismo.'});return;}
  if(Z.WEAPON_TYPES[item.type]){item.collected=true;if(!p.weapons.includes(item.type))p.weapons.push(item.type);this.equip(item.type);this.sound.play('pickup');this.emit('toast',{message:'¡Conseguiste '+Z.WEAPON_TYPES[item.type].name.toLowerCase()+'! '+Z.WEAPON_TYPES[item.type].description});}
 }
 // Texto del aviso de interacción, con lo que falta para usar bajadas y vetas.
 nearbyAction(){
  const p=this.player;
  if(p.fishing)return{item:p.fishing,label:p.fishing.bit?'¡Pica! Apretá E para sacarlo':'Esperando que pique… (E levanta la línea)'};
  const item=Z.nearbyInteractable(this.world,p.x,p.y,46,p);if(!item)return null;
  if(item.type==='stairs'){const guard=this.stairsGuard(item);return{item,label:item.label+(guard?' · la custodia '+Z.ENEMY_TYPES[guard.type].name:item.dir==='down'&&!this.seesInDark()?' · necesitás antorcha':'')};}
  if(item.type==='pond')return{item,label:'Pescar'};
  if(item.type==='tent')return{item,label:'Revisar la carpa'};
  if(item.type==='campfire')return{item,label:'Apagar la fogata con agua bendita (💧 '+this.itemCount('water')+')'};
  if(item.lines&&this.npcHasMenu(item))return{item,label:item.label+' · '+this.npcMenuHint(item)};
  if(item.type==='door')return{item,label:p.throneKeys>0?'Abrir la puerta del trono (🗝 '+p.throneKeys+')':'Puerta del trono · necesitás la llave del Rey Mago'};
  if(item.type==='altar'){const placed=Object.values(p.altar||{}).filter(Boolean).length;return{item,label:this.cerberoGuards()?'Altar de ofrendas · lo custodia Cerbero':p.portal?'El portal ya está abierto':'Dejar ofrendas en el altar ('+placed+'/5)'};}
  if(item.type==='ore'||item.type==='tree'){const def=this.nodeDef(item),tool=Z.TOOLS[def.tool],have=p[def.tool]||0;
   if(have<def.tier)return{item,label:'Veta de '+def.name+' · necesitás '+tool.name.toLowerCase()+' de '+Z.TIER_NAMES[def.tier]+' o mejor'};
   if(p.gather&&p.gather.id===item.id)return{item,label:(def.tool==='axe'?'Talando… ':'Picando… ')+Math.round(p.gather.time/p.gather.total*100)+'%'};
   return{item,label:def.tool==='axe'?'Talar el árbol':'Picar '+def.name};}
  return{item,label:item.label||item.name||(item.type==='well'?'Recuperar vida en el pozo':'Recoger')};
 }
 nodeDef(node){return Z.NODES[node.type==='tree'?'tree':node.ore];}
 weaponLevelMultiplier(weapon=this.player.weapon){return Z.weaponLevelMultiplier((this.player.weaponLevels||{})[weapon]);}
 // Talar y picar llevan tiempo: moverse, atacar, rodar o recibir un golpe lo interrumpe.
 startGather(node){
  const p=this.player,def=this.nodeDef(node);if(!def||node.harvested)return false;
  const have=p[def.tool]||0,tool=Z.TOOLS[def.tool];
  if(have<def.tier){this.emit('toast',{message:'Para '+(def.tool==='axe'?'talar':'picar '+def.name)+' necesitás '+tool.name.toLowerCase()+' de '+Z.TIER_NAMES[def.tier]+' o mejor. Pedíselo al herrero de El Taller.',error:true});return false;}
  if(p.gather&&p.gather.id===node.id)return true;
  p.gather={id:node.id,x:node.x+node.w/2,y:node.y,time:0,total:def.time/Z.TOOL_SPEED[have],tick:0,tool:def.tool,mat:def.material};
  p.dir=Math.abs(p.gather.x-p.x)>Math.abs(node.y+node.h/2-p.y)?(p.gather.x>p.x?'right':'left'):(node.y+node.h/2>p.y?'down':'up');return true;
 }
 updateGather(dt){
  const p=this.player,g=p.gather;if(!g)return;const[x,y]=this.movementInput(),node=this.world.objects.find(o=>o.id===g.id);
  if(x||y||p.roll>0||!node||node.harvested){p.gather=null;return;}
  g.time+=dt;g.tick-=dt;if(g.tick<=0){g.tick=.45;this.sound.play(g.tool==='axe'?'chop':'mine');const hy=node.y+node.h/2,seed=Math.random()*99;this.effect(g.x,hy,'chips',.45,{seed,mat:g.mat||this.nodeDef(node).material});if(g.tool==='axe')this.effect(g.x,hy,'leaf',.35,{seed});}
  if(g.time<g.total)return;
  const def=this.nodeDef(node);node.harvested=true;node.regrow=def.regrow;if(node.type==='ore')node.solid=false;p.gather=null;
  const bonus=this.gatherBonus?this.gatherBonus():0;p.materials[def.material]=(p.materials[def.material]||0)+def.yield+bonus;this.questFlags.gathered=true;
  this.sound.play('crumble');this.shake(2,.15);this.effect(g.x,node.y+node.h/2,'poof',.6,{seed:Math.random()*99});
  this.effect(p.x,p.y-30,'coin',.9,{text:'+'+(def.yield+bonus)+' '+Z.MATERIALS[def.material].name});
 }
 updateNodes(dt){
  const p=this.player;for(const o of this.world.objects){if(!o.harvested)continue;o.regrow-=dt;if(o.regrow>0)continue;
   // Una veta no vuelve a crecer encima del jugador.
   if(o.type==='ore'&&p.x+8>o.x&&p.x-8<o.x+o.w&&p.y+8>o.y&&p.y-8<o.y+o.h){o.regrow=1;continue;}
   o.harvested=false;o.regrow=0;if(o.type==='ore')o.solid=true;}
 }
 takeStairs(stairs){
  const p=this.player;
  const guard=this.stairsGuard(stairs);
  if(guard){this.emit('toast',{message:Z.ENEMY_TYPES[guard.type].name+' custodia la bajada. Derrotalo para pasar.',error:true});return false;}
  if(stairs.dir==='down'&&!this.seesInDark()){this.emit('toast',{message:'Abajo no se ve nada. Necesitás una antorcha: el herrero la hace con 1 de madera y 3 de carbón.',error:true});return false;}
  Object.assign(p,{x:stairs.arrive.x,y:stairs.arrive.y,gather:null,roll:0,moving:false});
  this.projectiles=[];this.enemies.forEach(e=>{if(e.latched>0){e.x=e.homeX;e.y=e.homeY;}e.latched=0;e.alert=false;e.telegraph=0;e.dash=0;});
  this.renderer.initialized=false;this.clearInput();this.sound.play(stairs.door?'door':'stairs');return true;
 }
 // Las bajadas custodiadas no se abren mientras su jefe siga vivo. Subir siempre se puede.
 stairsGuard(stairs){return stairs.guard&&stairs.dir==='down'?this.enemies.find(e=>e.type===stairs.guard&&!e.dead&&!e.summoned)||null:null;}
 // El Taller: antorcha, picos, hachas y mejoras de armas. Todo se paga con materiales y guita.
 missingFor(cost){const p=this.player,missing=[];
  if(p.coins<cost.coins)missing.push((cost.coins-p.coins)+' de guita');
  for(const [k,n] of Object.entries(cost.materials))if((p.materials[k]||0)<n)missing.push((n-(p.materials[k]||0))+' de '+Z.MATERIALS[k].name.toLowerCase());
  for(const [k,n] of Object.entries(cost.offerings||{}))if((p.offerings[k]||0)<n)missing.push((n-(p.offerings[k]||0))+' '+Z.OFFERINGS[k].name);
  return missing;}
 craftOptions(){
  const p=this.player,list=[];
  list.push({id:'torch',group:'tools',icon:'🔥',name:'Antorcha',detail:'Ilumina las cuevas profundas. Sin ella no podés bajar.',cost:Z.TORCH_RECIPE,done:p.torch,doneText:'Ya la tenés'});
  for(const kind of ['pickaxe','axe']){const tool=Z.TOOLS[kind],next=(p[kind]||0)+1,done=next>5;
   const current=p[kind]?tool.name+' de '+Z.TIER_NAMES[p[kind]]:'Sin '+tool.name.toLowerCase();
   list.push({id:kind,group:'tools',icon:tool.icon,name:done?tool.name+' de diamante':tool.name+' de '+Z.TIER_NAMES[next],
    detail:(kind==='pickaxe'?'Pica más rápido y vetas más duras.':'Tala más rápido.')+' Ahora: '+current+'.',cost:done?null:tool.recipes[next],done,doneText:'Al máximo'});}
  for(const w of ['fists','bow','sword','stone']){if(!p.weapons.includes(w))continue;const level=p.weaponLevels[w]||1,next=level+1,done=next>Z.MAX_WEAPON_LEVEL;
   list.push({id:'weapon:'+w,group:'weapons',icon:{fists:'✊',bow:'➶',sword:'⚔',stone:'◆'}[w],name:Z.WEAPON_TYPES[w].name+(done?' nvl '+level:' nvl '+next),
    detail:done?'Daño ×'+this.number(Z.weaponLevelMultiplier(level))+'.':'Daño ×'+this.number(Z.weaponLevelMultiplier(level))+' → ×'+this.number(Z.weaponLevelMultiplier(next))+'.',cost:done?null:Z.WEAPON_UPGRADES[next],done,doneText:'Nivel máximo'});}
  const forged=p.weapons.includes('elemental');
  {const tier=Math.floor(p.armorTier||0),next=tier+1,done=next>Z.MAX_ARMOR,a=Z.ARMORS[done?tier:next];
   list.push({id:'armor',group:'armor',icon:a.icon,name:a.name,detail:(done?'La mejor armadura que hay.':'Armadura '+a.armor+' (resta '+a.armor+' de daño a cada golpe).')+' Ahora: '+(tier?Z.ARMORS[tier].name.toLowerCase()+' (armadura '+Z.ARMORS[tier].armor+')':'sin armadura')+'.',cost:done?null:a.recipe,done,doneText:'Al máximo'});}
  list.push(...this.smithItemOptions());
  list.push({id:'elemental',group:'weapons',icon:'✧',name:'Espada Elemental',detail:'Daño ×'+Z.WEAPON_TYPES.elemental.damageMultiplier+' (la espada común llega a ×'+this.number(Z.WEAPON_TYPES.sword.damageMultiplier*Z.weaponLevelMultiplier(Z.MAX_WEAPON_LEVEL))+' al máximo).',cost:forged?null:Z.ELEMENTAL_RECIPE,done:forged,doneText:'Ya la tenés'});
  return list.map(o=>({...o,missing:o.cost?this.missingFor(o.cost):[]}));
 }
 craft(id){
  const p=this.player,option=this.craftOptions().find(o=>o.id===id);if(!option)return{ok:false,message:'Eso no lo hago, pa.'};
  if(option.done)return{ok:false,message:option.doneText+'.'};
  if(option.missing.length)return{ok:false,message:'Te falta: '+option.missing.join(', ')+'.'};
  p.coins-=option.cost.coins;for(const [k,n] of Object.entries(option.cost.materials))p.materials[k]-=n;for(const [k,n] of Object.entries(option.cost.offerings||{}))p.offerings[k]-=n;
  if(option.group==='items'){this.craftItem(option);this.questFlags.crafted=true;this.sound.play('buy');return{ok:true,message:option.name+': ¡listo!'};}
  if(id==='elemental'){p.weapons.push('elemental');this.equip('elemental');this.questFlags.elemental=true;this.shake(4,.3);this.effect(p.x,p.y,'level',1.4,{radius:50,text:'¡ESPADA ELEMENTAL!'});}
  else if(id==='armor'){p.armorTier=Math.floor(p.armorTier||0)+1;this.effect(p.x,p.y,'level',1.2,{radius:40,text:Z.ARMORS[p.armorTier].name.toUpperCase()});}
  else if(id==='torch')p.torch=true;else if(id==='pickaxe'||id==='axe')p[id]=(p[id]||0)+1;else{const w=id.slice(7);p.weaponLevels[w]=(p.weaponLevels[w]||1)+1;}
  this.questFlags.crafted=true;this.sound.play('buy');return{ok:true,message:option.name+': ¡listo!'};
 }
 shopItems(){const p=this.player;return Z.SHOP_ITEMS.map(item=>{
  const price=item.price(p),soldOut=(item.id==='herb'&&p.herbs>=Z.HERB_BAG)||(item.id==='sharpen'&&p.sharpen>=5)||(item.item&&this.itemCount(item.id)>=Z.ITEM_STACK);
  const note=item.item?'En la bolsa: '+this.itemCount(item.id)+'/'+Z.ITEM_STACK:item.id==='herb'?'En la bolsa: '+p.herbs+'/'+Z.HERB_BAG:item.id==='sharpen'?'Nivel '+p.sharpen+'/5':item.id==='lesson'?'Clases tomadas: '+p.lessons:item.id==='mate'&&p.buffs.mate>0?'Activo: '+Math.ceil(p.buffs.mate)+' s':'';
  return{...item,price,soldOut,affordable:p.coins>=price,note};});}
 // El Almacén compra las ofrendas de los jefes.
 sellOptions(){const p=this.player;return Object.entries(Z.OFFERINGS).map(([id,o])=>({id,...o,count:p.offerings[id]||0}));}
 sell(id){const p=this.player,o=Z.OFFERINGS[id];if(!o)return{ok:false,message:'Eso no se compra acá.'};
  if(!(p.offerings[id]>0))return{ok:false,message:'No tenés '+o.name+'.'};
  p.offerings[id]--;p.coins+=o.price;this.sound.play('buy');return{ok:true,message:o.name+' vendido por ◉ '+o.price+'.'};}
 buy(id){
  const p=this.player,item=this.shopItems().find(i=>i.id===id);if(!item)return{ok:false,message:'Ese artículo no existe.'};
  if(item.soldOut)return{ok:false,message:item.id==='herb'||item.item?'La bolsa ya está llena.':'Ya no se puede mejorar más.'};
  if(p.coins<item.price)return{ok:false,message:'Te faltan '+(item.price-p.coins)+' monedas. Acá no se fía.'};
  p.coins-=item.price;this.questFlags.bought=true;this.sound.play('buy');
  if(id==='herb')p.herbs++;
  if(item.item)this.addItem(id,1);
  if(id==='mate'){p.stamina=1;p.exhausted=0;p.restTime=2;p.buffs.mate=30;}
  if(id==='sharpen')p.sharpen++;
  if(id==='lesson'){p.lessons++;p.points++;}
  return{ok:true,message:item.name+': ¡listo!'};
 }
 effect(x,y,type,life,extra={}){if(!this.settings.particles&&!extra.text&&type!=='wave'&&type!=='slash')return;this.effects.push({x,y,type,life,maxLife:life,...extra});}
 number(n){return Number.isInteger(n)?String(n):n.toFixed(1).replace('.0','');}
 bossTarget(){const p=this.player;let best=null,bestDistance=Infinity;for(const e of this.enemies){if(!isBoss(e)||e.dead||!e.alert||e.biome!==this.biome)continue;const d=distance(e,p)+(e.type==='zak'&&!e.seated?-200:0);if(d<bestDistance){best=e;bestDistance=d;}}return best;}
 quests(){const flags=this.questFlags;return[
  {id:'bow',title:'Un regalo para el camino',detail:'Recogé el arco junto a la plaza de la aldea.',done:this.player.weapons.includes('bow')},
  {id:'cave',title:'Donde no llega el sol',detail:'Seguí el camino al norte y entrá a la Cueva del Eco.',done:this.player.discovered.includes('cave')},
  {id:'stone',title:'Algo es algo',detail:'Encontrá las piedras cerca de la entrada de la cueva.',done:this.player.weapons.includes('stone')},
  {id:'weeds',title:'Más allá del último cerco',detail:'Tomá el camino al este para descubrir Los Yuyos.',done:this.player.discovered.includes('weeds')},
  {id:'sword',title:'El filo entre los pastos',detail:'Encontrá la espada en Los Yuyos.',done:this.player.weapons.includes('sword')},
  {id:'shop',title:'Acá no se fía',detail:'Juntá monedas de los enemigos y comprá algo en el puesto de El Almacén.',done:!!flags.bought},
  {id:'bestiary',title:'Anécdotas para el fogón',detail:'Derrotá al menos un chorro, perro, serpiente y rata.',done:['thief','dog','snake','rat'].every(t=>flags['defeat_'+t])},
  {id:'level5',title:'Ya no sos el mismo',detail:'Llegá al nivel 5 con tu personaje.',done:this.player.level>=5},
  {id:'capo',title:'El trono de la cueva',detail:'El Capo del Eco se sentó junto a la bajada del fondo noroeste de la cueva y no deja pasar a nadie. Derrotalo. Recomendado: nivel 5.',done:!!flags.defeat_capo},
  {id:'yarara',title:'La madre de todas las víboras',detail:'Recorré el camino de Los Yuyos hasta el rincón noreste y derrotá a la Yarará Madre. Recomendado: nivel 5.',done:!!flags.defeat_yarara},
  {id:'smith',title:'Acá todo con verdes',detail:'Visitá al herrero de El Taller, al sur de la aldea, y fabricá tu primera herramienta.',done:!!flags.crafted},
  {id:'deep',title:'Luz en la oscuridad',detail:'Con una antorcha y el Capo fuera del camino, tomá la bajada del fondo de la Cueva del Eco hacia la Cueva Profunda.',done:this.player.discovered.includes('cave2')},
  {id:'vampire',title:'Sangre en la oscuridad',detail:'Derrotá al Chupasangre, que custodia la bajada de la Cueva Profunda a Las Entrañas.',done:!!flags.defeat_vampire},
  {id:'deepest',title:'Las entrañas de la tierra',detail:'Con el Chupasangre vencido, bajá a Las Entrañas. Llevá armas mejoradas.',done:this.player.discovered.includes('cave3')},
  {id:'golem',title:'Cuatro vidas de piedra',detail:'Derrotá al Gólem Minero en Las Entrañas: piedra, hierro, oro y diamante.',done:!!flags.defeat_golem},
  {id:'elemental',title:'El filo de los elementos',detail:'Con 5 Piedras Elementales y muchos materiales, pedile al herrero la Espada Elemental.',done:!!flags.elemental||this.player.weapons.includes('elemental')},
  {id:'cerbero',title:'Tres cabezas, un guardián',detail:'Seguí la calle principal al oeste hasta el cementerio y derrotá a Cerbero, guardián del altar.',done:!!flags.defeat_cerbero},
  {id:'altar',title:'Cinco ofrendas',detail:'Dejá en el altar una ofrenda de cada jefe: Colmillo Tóxico, Anillo de la mafia, Garra Sangrienta, Piedra Elemental y Ojo del alma.',done:!!flags.altar},
  {id:'archmage',title:'El rey de los conjuros',detail:'Cruzá el portal violeta, subí al Pueblo Mágico y vencé al Rey Mago: tiene la llave de la puerta del trono.',done:!!flags.defeat_archmage},
  {id:'zak',title:'El Trono de Zak',detail:'Con la llave del Rey Mago abrí la puerta del trono y vencé a Zak, el gobernante. Una vez adentro no hay vuelta atrás.',done:!!flags.defeat_zak}
 ];}
 questsWithRewards(){return this.quests().map(q=>({...q,reward:QUEST_REWARDS[q.id]||0,claimed:!!this.questFlags['claimed_'+q.id]}));}
 unclaimedRewards(){return this.questsWithRewards().filter(q=>q.done&&!q.claimed&&q.reward>0);}
 // Las recompensas se reclaman a mano: así también cobran quienes completaron objetivos antes de esta versión.
 claimQuest(id){
  const q=this.questsWithRewards().find(q=>q.id===id);if(!q)return{ok:false,message:'Ese objetivo no existe.'};
  if(!q.done)return{ok:false,message:'Todavía no completaste: '+q.title+'.'};if(q.claimed)return{ok:false,message:'Esa recompensa ya la cobraste.'};
  this.questFlags['claimed_'+id]=true;this.player.coins=(this.player.coins||0)+q.reward;this.sound.play('buy');return{ok:true,message:'+'+q.reward+' de guita por «'+q.title+'».'};
 }
 checkQuests(){for(const q of this.quests())if(q.done&&!this.questFlags['quest_'+q.id]){this.questFlags['quest_'+q.id]=true;this.emit('toast',{message:'Diario actualizado: '+q.title+(QUEST_REWARDS[q.id]?' · Reclamá ◉ '+QUEST_REWARDS[q.id]+' en el diario (J).':'')});this.sound.play('pickup');}if(this.quests().every(q=>q.done)&&!this.questFlags.complete){this.questFlags.complete=true;this.emit('complete');}}
 snapshot(){return JSON.parse(JSON.stringify({version:1,balance:BALANCE,savedAt:new Date().toISOString(),player:this.player,time:this.time,queuedWaves:this.queuedWaves||[],questFlags:this.questFlags,collected:this.world.pickups.filter(p=>p.collected).map(p=>p.id),nodes:this.world.objects.filter(o=>o.harvested).map(o=>({id:o.id,regrow:o.regrow})),enemies:this.enemies.filter(e=>!e.summoned).map(e=>({id:e.id,hp:e.hp,life:e.life||0,dead:e.dead,respawn:e.respawn,x:e.x,y:e.y,provoked:e.provoked,cooldown:e.cooldown,stun:e.stun,charm:e.charm,latched:e.latched,latchRest:e.latchRest,alert:e.alert}))}));}
 static validateSave(data){
  if(!data||data.version!==1||!data.player||!Array.isArray(data.collected)||!Array.isArray(data.enemies))throw new Error('El archivo no es una partida válida de Zak’s Throne.');
  const p=data.player,isNumber=n=>typeof n==='number'&&Number.isFinite(n);if(!Z.CHARACTERS.some(c=>c.id===p.characterId))throw new Error('Personaje desconocido.');
  for(const k of ['level','xp','points','hp','x','y','stamina'])if(!isNumber(p[k]))throw new Error('La partida tiene datos incompletos.');
  if(!Number.isInteger(p.level)||p.level<1||!Number.isSafeInteger(p.level)||p.xp<0||p.xp>=Z.xpNeeded(p.level)||!Number.isInteger(p.points)||p.points<0||p.hp<=0||p.hp>Number.MAX_SAFE_INTEGER||p.x<Z.WORLD_LEFT+10||p.x>2390||p.y<10||p.y>Z.WORLD_HEIGHT-10)throw new Error('La partida contiene valores fuera de rango.');
  if(!p.stats)throw new Error('Faltan las estadísticas.');
  for(const k of Object.keys(Z.STAT_LABELS))if(!isNumber(p.stats[k])||p.stats[k]<0||p.stats[k]>Number.MAX_SAFE_INTEGER)throw new Error('Estadísticas inválidas.');
  if(p.stats.health<1)throw new Error('La vida máxima debe ser positiva.');
  if(!Array.isArray(p.weapons)||!p.weapons.includes('fists')||!p.weapons.every(w=>Object.hasOwn(Z.WEAPON_TYPES,w))||!p.weapons.includes(p.weapon))throw new Error('Inventario inválido.');
  for(const k of ['coins','herbs','sharpen','lessons','axe','pickaxe'])if(p[k]!==undefined&&(!isNumber(p[k])||p[k]<0))throw new Error('Inventario inválido.');
  if(p.materials!==undefined&&(!p.materials||typeof p.materials!=='object'||Object.values(p.materials).some(n=>!isNumber(n)||n<0)))throw new Error('Inventario inválido.');
  if(p.offerings!==undefined&&(!p.offerings||typeof p.offerings!=='object'||Object.values(p.offerings).some(n=>!isNumber(n)||n<0)))throw new Error('Inventario inválido.');
  if(p.weaponLevels!==undefined&&(!p.weaponLevels||typeof p.weaponLevels!=='object'||Object.values(p.weaponLevels).some(n=>!isNumber(n)||n<1||n>Z.MAX_WEAPON_LEVEL)))throw new Error('Inventario inválido.');
  if(data.nodes!==undefined&&(!Array.isArray(data.nodes)||data.nodes.length>1000))throw new Error('El archivo es demasiado grande.');
  if(data.enemies.length>300||data.collected.length>500)throw new Error('El archivo es demasiado grande.');return true;
 }
 // Partidas de antes del rebalanceo: el nivel baja a la mitad y se compensa con guita. Las estadísticas no se tocan.
 static migrateSave(data){
  if(!data||!data.player||data.balance>=BALANCE)return false;const p=data.player,level=Math.max(1,Math.ceil(p.level/2));
  p.level=level;p.xp=Math.min(Math.max(0,p.xp),Z.xpNeeded(level)-1);p.coins=Math.floor(Math.max(0,Number(p.coins)||0)+REBALANCE_GIFT);
  p.hp=Math.max(1,Math.min(p.hp,Z.getStats(p).maxHealth));data.balance=BALANCE;return true;
 }
 restore(data,slot=null){
  Game.validateSave(data);const source=data.player,p=Z.createPlayer(source.characterId);
  for(const k of ['level','xp','points','hp','x','y','stamina'])p[k]=source[k];for(const k of Object.keys(Z.STAT_LABELS))p.stats[k]=source.stats[k];
  for(const k of ['kills','deaths','playTime','abilityCooldown','attackCooldown','stoneWalkTime','restTime','slow','exhausted'])p[k]=typeof source[k]==='number'&&Number.isFinite(source[k])?clamp(source[k],0,1e9):0;
  // Luna roja: solo vale si el guardado es de esa misma noche. Las partidas viejas tiran al volver a jugar.
  p.moonNight=Number.isInteger(source.moonNight)?clamp(source.moonNight,-1,1e9):-1;{const night=Z.dayClock(p.playTime).night;p.bloodMoon=source.bloodMoon===true&&night>=0&&night===p.moonNight;}this.moonNotified=false;
  p.abilityCooldown=Math.min(p.abilityCooldown,Math.max(30,Z.CHARACTERS.find(c=>c.id===p.characterId).abilityCooldown||0));p.attackCooldown=Math.min(p.attackCooldown,3);p.slow=Math.min(p.slow,4);p.exhausted=Math.min(p.exhausted,10);p.stamina=clamp(p.stamina,0,1);p.stoneWalkTime=clamp(p.stoneWalkTime,0,2);
  p.coins=Math.floor(clamp(Number(source.coins)||0,0,1e7));p.herbs=Math.floor(clamp(Number(source.herbs)||0,0,Z.HERB_BAG));p.sharpen=Math.floor(clamp(Number(source.sharpen)||0,0,5));p.lessons=Math.floor(clamp(Number(source.lessons)||0,0,1e4));
  p.bossKills=Math.floor(clamp(Number(source.bossKills)||0,0,1e4));p.throneKeys=Math.floor(clamp(Number(source.throneKeys)||0,0,99));p.zakBest=clamp(Number(source.zakBest)||0,0,1e7);
  if(source.materials)for(const k of Object.keys(Z.MATERIALS))p.materials[k]=Math.floor(clamp(Number(source.materials[k])||0,0,1e6));
  if(source.offerings)for(const k of Object.keys(Z.OFFERINGS))p.offerings[k]=Math.floor(clamp(Number(source.offerings[k])||0,0,1e4));
  if(source.altar)for(const k of Z.ALTAR_OFFERINGS)p.altar[k]=source.altar[k]===true;p.portal=source.portal===true;
  for(const k of ['axe','pickaxe'])p[k]=Math.floor(clamp(Number(source[k])||0,0,5));p.armorTier=Math.floor(clamp(Number(source.armorTier)||0,0,Z.MAX_ARMOR));p.torch=source.torch===true;
  if(source.weaponLevels)for(const w of Object.keys(p.weaponLevels))p.weaponLevels[w]=Math.floor(clamp(Number(source.weaponLevels[w])||1,1,Z.MAX_WEAPON_LEVEL));if(typeof source.runId==='string'&&/^[\w-]{6,64}$/.test(source.runId))p.runId=source.runId;
  // Cada partida tiene su apodo en el ranking: empezar otra con otro nombre no le cambia el nombre a esta.
  // Apariencia (v2.48): las partidas de antes no la tienen y se ven como siempre.
  p.look=Z.Outfits?Z.Outfits.clean(source.look):null;
  if(typeof source.rankName==='string')p.rankName=source.rankName.replace(/[\u0000-\u001f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,16);
  p.weapon=source.weapon;p.weapons=[...new Set(source.weapons)];p.stoneAmmo=source.stoneAmmo===0?0:1;
  p.discovered=Array.isArray(source.discovered)?source.discovered.filter(z=>Object.hasOwn(names,z)):['village'];p.dir=Object.hasOwn(dirs,source.dir)?source.dir:'down';p.walk=0;p.moving=false;p.attackAnim=0;
  if(source.buffs)for(const [key,limit] of Object.entries(Z.BUFF_LIMITS))p.buffs[key]=clamp(Number(source.buffs[key])||0,0,limit);
  this.restoreInventory(p,source);
  p.healClock=clamp(Number(source.healClock)||0,0,1);
  if(source.poison&&Number.isFinite(source.poison.damage))p.poison={time:clamp(Number(source.poison.time)||0,0,5),tick:clamp(Number(source.poison.tick)||1,.01,1),damage:clamp(source.poison.damage,0,100)};
  this.player=p;this.world=Z.createWorld();this.biome=Z.biomeAt(p.x,p.y);if(Z.collides(this.world,p.x,p.y,8)){Object.assign(p,this.world.spawn);this.biome='village';}
  if(Z.isSafe(this.biome)){p.poison=null;p.slow=0;}this.zakFightStart=null;this.zakFury=false;this.time=Number.isFinite(data.time)?clamp(data.time,0,1e9):0;this.questFlags={};
  if(data.questFlags&&typeof data.questFlags==='object')for(const k of Object.keys(data.questFlags))if(/^((quest|claimed)_(bow|cave|stone|weeds|sword|shop|bestiary|level5|capo|yarara|smith|deep|deepest|vampire|golem|elemental|cerbero|altar|archmage|zak)|defeat_(thief|dog|snake|rat|bat|spider|worm|skeleton|archer|mage|armor|book|imp|gargoyle|shadow|mimic|cannibal|capo|yarara|vampire|golem|cerbero|archmage|zak|triton|medusa|centaur)|bought|crafted|gathered|elemental|altar|complete|story_[a-z0-9_]+)$/.test(k))this.questFlags[k]=data.questFlags[k]===true;
  if(!this.quests().every(q=>q.done))delete this.questFlags.complete;
  // Antes el portal se apagaba al cruzarlo: si ya lo abriste, queda prendido y te devuelve lo que dejaste de nuevo en el altar.
  if(this.questFlags.altar){p.portal=true;for(const k of Z.ALTAR_OFFERINGS)if(p.altar[k]){p.altar[k]=false;p.offerings[k]++;}}
  this.world.pickups.forEach(i=>{i.collected=data.collected.includes(i.id);if(i.collected&&i.type==='herb')i.regrow=HERB_REGROW;});
  for(const saved of data.nodes||[]){const o=saved&&this.world.objects.find(n=>n.id===saved.id&&(n.type==='ore'||n.type==='tree'));if(!o)continue;
   o.harvested=true;o.regrow=clamp(Number(saved.regrow)||0,0,this.nodeDef(o).regrow);if(o.type==='ore')o.solid=false;}this.enemies=this.world.enemySpawns.map(spawn=>{
   const e=this.makeEnemy(spawn),saved=data.enemies.find(i=>i&&i.id===e.id);if(saved){const lives=Z.ENEMY_TYPES[e.type].lives||1;if(e.type==='golem'&&Number.isInteger(saved.life)&&saved.life>0&&saved.life<lives){e.life=saved.life;e.stats=this.enemyStatsFor(e.type,e.life,e.biome);e.maxHp=e.stats.health;}if(Number.isFinite(saved.hp))e.hp=clamp(saved.hp,0,e.maxHp);e.dead=saved.dead===true||e.hp<=0;e.respawn=clamp(Number(saved.respawn)||0,0,Z.ENEMY_TYPES[e.type].respawn||35);e.provoked=saved.provoked===true;e.cooldown=clamp(Number(saved.cooldown)||0,0,3);e.stun=clamp(Number(saved.stun)||0,0,7);e.charm=clamp(Number(saved.charm)||0,0,10);e.latched=clamp(Number(saved.latched)||0,0,3);e.latchRest=clamp(Number(saved.latchRest)||0,0,1.6);e.alert=saved.alert===true;if(this.biome==='village'||e.dead)e.latched=0;
    if(Number.isFinite(saved.x)&&Number.isFinite(saved.y)&&Z.biomeAt(saved.x,saved.y)===e.biome&&!Z.collides(this.world,saved.x,saved.y,7)){e.x=saved.x;e.y=saved.y;}}
   return e;});
  this.lastStrike=null;this.bombs=[];this.effects=[];this.projectiles=[];this.drops=[];this.bolts=[];this.spirits=[];this.darkness=0;this.exitPortal=null;this.cutscene=null;this.cutsceneFade=0;this.queuedWaves=Array.isArray(data.queuedWaves)&&p.characterId==='dante'?data.queuedWaves.slice(0,2).filter(w=>w&&Number.isFinite(w.delay)).map(w=>({delay:clamp(w.delay,0,1.1)})):[];this.currentSlot=slot;this.clearInput();this.aim=null;this.state='playing';this.renderer.resize(true);this.emit('start',{loaded:true});
 }
}
Z.Game=Game;
})();
