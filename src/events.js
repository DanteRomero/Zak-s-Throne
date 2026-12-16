/* Fechas especiales (v2.56): Navidad y Año Nuevo (del 1 de diciembre al 15 de enero), Pascuas (todo marzo) y
   Halloween (todo octubre). Qué evento hay sale de la fecha de la compu: no se guarda. Lo que juntás (regalos, huevos,
   dulces y almas) y lo que cambiás en las tiendas sí queda en la partida, aunque la fecha termine.
   Todo lo del mapa (arbolito, moáis, chicos, decoración…) se agrega y se saca solo, con ids propios: no mueve nada de
   lo que recuerdan las partidas guardadas. Los dibujos están en events-art.js y las ventanas, en ui-events.js. */
(function () {
'use strict';
const Z = window.Zak, P = Z.Game.prototype;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), finite = n => Number.isFinite(Number(n)) ? Number(n) : 0;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const isBoss = e => !!(Z.ENEMY_TYPES[e.type] && Z.ENEMY_TYPES[e.type].boss);

/* ---------- Calendario ---------- */
Z.EVENTS = {
 christmas: {name: 'Navidad y Año Nuevo', icon: '🎄', coin: 'gifts', shop: 'santa', keeper: 'Papá Noel'},
 easter: {name: 'Pascuas', icon: '🐣', coin: 'eggs', shop: 'bunny', keeper: 'El Conejo de Pascua'},
 halloween: {name: 'Halloween', icon: '🎃', coin: 'candy', shop: 'reaper', keeper: 'La Parca'}
};
// Lo que se junta en cada fecha. Las almas las sueltan los jefes en Halloween.
Z.FESTIVE_COINS = {
 gifts: {icon: '🎁', one: 'regalo', many: 'regalos'}, eggs: {icon: '🥚', one: 'huevo', many: 'huevos'},
 candy: {icon: '🍬', one: 'dulce', many: 'dulces'}, souls: {icon: '👻', one: 'alma', many: 'almas'}
};
Z.eventFor = date => {
 if (!(date instanceof Date) || isNaN(date)) return null;
 const m = date.getMonth(), d = date.getDate();
 if (m === 11 || (m === 0 && d <= 15)) return 'christmas';
 if (m === 2) return 'easter';
 if (m === 9) return 'halloween';
 return null;
};
// Las pruebas fijan el evento con Z.FORCE_EVENT (null: ninguno) o la fecha con Z.EVENT_DATE.
Z.eventDate = () => Z.EVENT_DATE ? new Date(Z.EVENT_DATE) : new Date();
Z.eventNow = () => Z.FORCE_EVENT !== undefined ? Z.FORCE_EVENT : Z.eventFor(Z.eventDate());
// En Navidad y Año Nuevo no llueve: nieva (weather.js).
Z.snowSeason = () => Z.eventNow() === 'christmas';

/* ---------- Consumibles, amuletos, armaduras, armas y mascotas ---------- */
const ITEMS = {
 pandulce: {name: 'Pan dulce', icon: '🍞', event: 'christmas', detail: 'Cura el 50% de tu vida de a poco, en 10 s.'},
 sidra: {name: 'Sidra', icon: '🍾', event: 'christmas', detail: 'Atacás un 20% más rápido durante 30 s.'},
 garrapinada: {name: 'Garrapiñada', icon: '🥜', event: 'christmas', detail: 'Energía al máximo y +10% de daño durante 30 s.'},
 chocoegg: {name: 'Huevo de chocolate', icon: '🍫', event: 'easter', detail: 'Cura el 30% de tu vida y te llena la energía.'},
 chocobunny: {name: 'Conejito de chocolate', icon: '🐰', event: 'easter', detail: '+25% de movimiento durante 30 s.'},
 rosca: {name: 'Rosca de Pascua', icon: '🥯', event: 'easter', detail: '+4 de armadura durante 45 s (se suma al vino de la abuela).'},
 candyapple: {name: 'Manzana acaramelada', icon: '🍎', event: 'halloween', detail: 'Cura el 35% de tu vida.'},
 sourcandy: {name: 'Caramelo ácido', icon: '🍭', event: 'halloween', detail: '+20% de fuerza durante 40 s (se suma al choripán).'},
 pumpkinpotion: {name: 'Poción de calabaza', icon: '🧪', event: 'halloween', detail: 'Durante 6 s los enemigos comunes no te ven ni te pueden pegar. Los jefes, sí.'}
};
Object.assign(Z.ITEMS, ITEMS); Z.ITEM_ORDER.push(...Object.keys(ITEMS));
Object.assign(Z.BUFF_LIMITS, {pandulce: 10, sidra: 30, garra: 30, bunnyrun: 30, rosca: 45, sour: 40, hidden: 6, hop: 6});
const baseBuffs = Z.emptyBuffs;
Z.emptyBuffs = () => ({...baseBuffs(), ...Object.fromEntries(Object.keys(Z.BUFF_LIMITS).map(k => [k, 0]))});

Object.assign(Z.AMULETS, {
 bell: {name: 'Cascabel de Rodolfo', icon: '🔔', event: 'christmas', detail: '+10% de movimiento. Su nariz roja alumbra un poco las cuevas oscuras.', how: 'Se lo cambiás a Papá Noel por regalos (diciembre y la primera mitad de enero).'},
 rabbitfoot: {name: 'Pata de conejo', icon: '🐾', event: 'easter', detail: '+5% de suerte, solo para lo bueno: el dorado al pescar, la viborita y el Golemsín, los moáis especiales y un 5% de que un regalo, huevo o dulce valga doble.', how: 'Se la cambiás al Conejo de Pascua por huevos (en marzo).'}
});
// Armaduras de las fechas: reemplazan la del Taller mientras las tenés puestas (se eligen en la bolsa).
Z.EVENT_ARMORS = {
 santa: {id: 'santa', name: 'Traje de Papá Noel', icon: '🎅', event: 'christmas', armor: 11, move: .1, colors: ['#b5383f', '#f4f1e6'], detail: '11 de armadura y +10% de movimiento.'},
 bunny: {id: 'bunny', name: 'Botas de conejo', icon: '🐇', event: 'easter', armor: 10, roll: true, colors: ['#f2ece0', '#f0a0b0'], detail: '10 de armadura. Rodás más lejos y la rodada gasta un 30% menos de energía.'},
 reaper: {id: 'reaper', name: 'Túnica de la Parca', icon: '💀', event: 'halloween', armor: 11, dodge: .1, colors: ['#1f1a24', '#6a6474'], detail: '11 de armadura y un 10% de que un golpe te atraviese sin hacerte nada.'}
};
Z.wornArmor = player => (player && Z.EVENT_ARMORS[player.eventArmor]) || null;
const ROLL_BONUS = .35, ROLL_SAVING = .3, ROLL_COST = .2;

const HAMMER = {slow: 1.6, stun: .8}, SCYTHE = {leech: .03}, SNOWBALL = {chill: 2.5};
const NECRO = Z.NECRO = {every: 300, count: 3, life: 30, hit: .35, speed: 95, reach: 18, rate: 1, radius: 240};
Object.assign(Z.WEAPON_TYPES, {
 snowball: {name: 'Lanzanieves', icon: '❄', event: 'Navidad', ranged: true, damageMultiplier: 1.1, range: 250, description: 'Tira bolas de nieve que frenan a la mitad 2,5 s a los enemigos que toca.'},
 chochammer: {name: 'Martillo de chocolate', icon: '🔨', event: 'Pascuas', damageMultiplier: 4, range: 52, slash: {r: 31, color: '#8a5a32', blade: '#d9a46a', dark: '#3a2414'}, description: 'Pesado y lento: pega fuerte en abanico y aturde 0,8 s a los enemigos comunes.'},
 scythe: {name: 'Guadaña de la Parca', icon: '☠', event: 'Halloween', damageMultiplier: 4, range: 70, slash: {r: 38, color: '#cfd6de', blade: '#f2f4f6', dark: '#2a2230'}, description: 'Abanico largo. Te devuelve en vida el 3% del daño que hace.'},
 necro: {name: 'Báculo de necromancia', icon: '💀', event: 'Halloween', ranged: true, damageMultiplier: 1.5, range: 300, description: 'Tira rayos de hueso a distancia. Cada 5 minutos, en plena pelea, levanta 3 esqueletos que pelean a tu lado 30 s.'}
});
Z.WEAPON_ORDER.push('snowball', 'chochammer', 'scythe', 'necro');

// Mascotas: se cambian en las tiendas. Esperan en la planta alta de La guardería.
Z.PET_BASE = Z.PET_ORDER.slice();
Object.assign(Z.PETS, {
 yeti: {species: 'Yeti', icon: '❄', event: 'christmas', hit: .11, every: .8, special: 15, reach: 22, speed: 150, name: 'Copito', detail: 'Pega rápido con sus manotas. Cada 15 s sopla aliento helado: congela a los enemigos de alrededor 3 s (a los jefes, 1,5 s).'},
 bunny: {species: 'Conejito', icon: '🐇', event: 'easter', hit: .1, every: .75, special: 20, reach: 18, speed: 190, name: 'Pompón', detail: 'Pega rapidísimo. Cada 20 s te contagia el salto: +15% de movimiento 4 s.'},
 pumpkin: {species: 'Calabacín', icon: '🎃', event: 'halloween', hit: .14, every: 1.2, special: 18, reach: 22, speed: 140, fly: true, name: 'Calabacín', detail: 'Una calabaza que flota y muerde. Cada 18 s prende fuego a un enemigo.'}
});
Z.PET_ORDER.push('yeti', 'bunny', 'pumpkin');
Object.assign(Z.PET_SKILLS, {
 yeti: {name: 'Ventisca', detail: 'Sopla una ventisca: todos los enemigos de alrededor quedan frenados a la mitad 3 s.'},
 bunny: {name: 'Patada de conejo', detail: 'Patea a los enemigos de alrededor y los empuja: a los comunes, además, los deja aturdidos 2 s. A los jefes solo los empuja.'},
 pumpkin: {name: 'Calabazas de fuego', detail: 'Prende fuego a todos los enemigos que pelean cerca tuyo.'}
});
Z.PET_HOW = Object.assign(Z.PET_HOW || {}, {
 yeti: 'Se lo cambiás a Papá Noel por regalos, en diciembre y la primera mitad de enero.',
 bunny: 'Se lo cambiás al Conejo de Pascua por huevos, en marzo.',
 pumpkin: 'Se lo cambiás a la Parca por dulces y almas, en octubre.'
});

/* ---------- La planta alta de La guardería ---------- */
// Seis corrales más, arriba: se sube por la escalera del corral libre de abajo.
const UP = Z.KENNEL_UP_ZONE = {x: -736, y: 3100, w: 672, h: 440};
const UP_DY = UP.y - Z.KENNEL_ZONE.y;
const UPSTAIRS_PETS = Z.UPSTAIRS_PETS = ['yeti', 'bunny', 'pumpkin'];
Object.assign(Z.KENNEL.pens, {yeti: {x: -650, y: 3216}, bunny: {x: -499, y: 3212}, pumpkin: {x: -349, y: 3216}});
const STAIRS = {down: {x: -616, y: 2932, w: 32, h: 24}, downArrive: {x: -600, y: 2980}, up: {x: -150, y: 3290, w: 32, h: 24}, upArrive: {x: -134, y: 3336}};
const baseBiome = Z.biomeAt;
Z.biomeAt = function (x, y) { if (x < 0 && y >= UP.y - 40 && y < UP.y + UP.h + 40) return 'kennel2'; return baseBiome(x, y); };
Z.ENCLOSED_ZONES.kennel2 = UP; Z.SAFE_ZONES.kennel2 = true; Z.BIOME_NAMES.kennel2 = 'La guardería · planta alta';
const baseIndoors = Z.isIndoors;
Z.isIndoors = biome => biome === 'kennel2' || (baseIndoors ? baseIndoors(biome) : false);
function buildUpstairs(world) {
 let n = 0;
 const object = (type, x, y, w, h, solid = true, extra = {}) => { const o = {id: 'up-' + n++, type, x, y, w, h, solid, ...extra}; world.objects.push(o); return o; };
 world.zones.push({id: 'kennel2', ...UP, name: 'La guardería · planta alta'});
 const top = UP.y, wall = 48, side = 12, left = UP.x, right = UP.x + UP.w, floorTop = top + wall, floorBottom = top + UP.h - side;
 const COLS = [[-724, -577], [-571, -427], [-421, -277]], FENCES = [-577, -427, -277], FRONT = [2774 + UP_DY, 2888 + UP_DY], GATE = 16;
 object('evwall', left, top, UP.w, wall, true, {face: 'top'});
 object('kwall', left, floorTop, side, floorBottom - floorTop, true, {face: 'side'});
 object('kwall', right - side, floorTop, side, floorBottom - floorTop, true, {face: 'side'});
 object('kwall', left, floorBottom, UP.w, side, true, {face: 'bottom'});
 // Abajo a la izquierda, desde la v2.73: los compañeros de La tierra de los dioses.
 const pens = [['yeti', 0, 0], ['bunny', 1, 0], ['pumpkin', 2, 0], ['chansin', 0, 1], ['licon', 1, 1], [null, 2, 1]];
 for (const [pet, col, row] of pens) {
  const [x0, x1] = COLS[col], box = row ? {x: x0 + (col ? 6 : 0), y: FRONT[1] + 6, w: x1 - x0 - (col ? 6 : 0), h: floorBottom - FRONT[1] - 6} : {x: x0 + (col ? 6 : 0), y: floorTop, w: x1 - x0 - (col ? 6 : 0), h: FRONT[0] - floorTop};
  object(pet === 'yeti' ? 'evsnowfloor' : pet === 'bunny' || pet === 'chansin' ? 'kgrass' : pet === 'pumpkin' ? 'evleaves' : pet === 'licon' ? 'kgravel' : 'kstraw', box.x, box.y, box.w, box.h, false, {variant: col + row * 3 + 6});
  const gx = Math.round((x0 + x1) / 2), y = row ? FRONT[1] : FRONT[0];
  object('kfence', x0, y, gx - GATE - x0, 6, true, {plate: pet || 'free', left: true});
  object('kfence', gx + GATE, y, x1 - gx - GATE, 6, true, {});
 }
 for (const [y0, y1] of [[floorTop, FRONT[0] + 6], [FRONT[1], floorBottom]]) for (const x of FENCES) object('kfence', x, y0, 6, y1 - y0, true, {vertical: true});
 object('krug', -700, 2820 + UP_DY, 410, 30, false, {variant: 0});
 // Yeti: un iglú, carámbanos y un muñeco de nieve. Conejito: zanahorias y una madriguera. Calabacín: calabazas y velas.
 object('evigloo', -716, floorTop + 6, 40, 26, true); object('evsnowman', -610, floorTop + 40, 14, 10, true);
 object('evcarrots', -540, floorTop + 60, 20, 10, false); object('evburrow', -470, floorTop + 18, 30, 16, false);
 object('evpumpkins', -400, floorTop + 20, 26, 14, true); object('evcandles', -316, floorTop + 66, 16, 8, false);
 // Chansín: nubecitas y flores del cielo. Licon: una percha de piedra y cristales.
 const lowTop = FRONT[1] + 6;
 object('skypuff', -706, lowTop + 8, 30, 16, true); object('skyflowers', -600, lowTop + 70, 8, 6, false, {variant: 1}); object('skyflowers', -690, lowTop + 80, 8, 6, false, {variant: 3});
 object('skyperch', -560, lowTop + 8, 30, 18, true); object('skycrystal', -450, lowTop + 70, 10, 8, true, {variant: 2});
 // La sala de arriba: la escalera para bajar, un sillón y plantas.
 object('stairs', STAIRS.up.x, STAIRS.up.y, STAIRS.up.w, STAIRS.up.h, false, {dir: 'climb', floor: 'down', to: 'kennel', arrive: STAIRS.downArrive, label: 'Bajar a La guardería'});
 object('kbench', -250, floorBottom - 24, 64, 14, true); object('kplant', -98, floorBottom - 26, 12, 10, true, {variant: 0}); object('kplant', -262, floorTop + 8, 12, 10, true, {variant: 1});
 // Abajo, en el corral libre: la escalera para subir.
 object('stairs', STAIRS.down.x, STAIRS.down.y, STAIRS.down.w, STAIRS.down.h, false, {dir: 'climb', floor: 'up', to: 'kennel2', arrive: STAIRS.upArrive, label: 'Subir a la planta alta de La guardería'});
}
const baseWorld = Z.createWorld;
Z.createWorld = function () { const world = baseWorld(); buildUpstairs(world); return world; };
// Los de la planta alta caminan en su corral de arriba.
const baseSync = P.syncPetNpcs;
P.syncPetNpcs = function () { baseSync.call(this); for (const n of this.world.npcs) if (n.kennel && UPSTAIRS_PETS.includes(n.pet)) n.zone = 'kennel2'; };

/* ---------- Estado de la partida ---------- */
const emptyFestive = () => ({gifts: 0, eggs: 0, candy: 0, souls: 0, traded: {}, quest: {i: 0, count: 0, active: false}, moai: -1});
const baseCreate = Z.createPlayer;
Z.createPlayer = function (id) { return Object.assign(baseCreate(id), {festive: emptyFestive(), eventArmor: null, necroCd: 0}); };
P.festive = function () { const p = this.player; if (!p.festive || typeof p.festive !== 'object') p.festive = emptyFestive(); return p.festive; };
const baseRestore = P.restoreInventory;
P.restoreInventory = function (p, source) {
 baseRestore.call(this, p, source);
 const f = emptyFestive(), s = source.festive && typeof source.festive === 'object' ? source.festive : {};
 for (const k of Object.keys(Z.FESTIVE_COINS)) f[k] = Math.floor(clamp(finite(s[k]), 0, 1e6));
 if (s.traded && typeof s.traded === 'object') for (const k of ['santa', 'bunny', 'reaper']) f.traded[k] = s.traded[k] === true;
 const q = s.quest || {}; f.quest = {i: Math.floor(clamp(finite(q.i), 0, QUESTS.length - 1)), count: Math.floor(clamp(finite(q.count), 0, 1e4)), active: q.active === true};
 f.moai = Math.floor(clamp(finite(s.moai === undefined ? -1 : s.moai), -1, 1e9));
 p.festive = f;
 p.eventArmor = Object.hasOwn(Z.EVENT_ARMORS, source.eventArmor) && (source.eventArmors || []).includes(source.eventArmor) ? source.eventArmor : null;
 p.eventArmors = Array.isArray(source.eventArmors) ? [...new Set(source.eventArmors.filter(a => Object.hasOwn(Z.EVENT_ARMORS, a)))] : [];
 if (p.eventArmor && !p.eventArmors.includes(p.eventArmor)) p.eventArmor = null;
 p.necroCd = clamp(finite(source.necroCd), 0, NECRO.every);
 this.festiveReset();
};
const baseNew = P.newGame;
P.newGame = function (id) { this.festiveReset(); return baseNew.call(this, id); };
P.festiveReset = function () { this.festiveItems = []; this.festiveDrops = []; this.snowballs = []; this.allies = []; this.eventWorld = null; this.eventId = undefined; this.eventGreeted = null; };

/* ---------- Estadísticas ---------- */
const baseStats = Z.getStats;
Z.getStats = function (player, context) {
 const s = baseStats(player, context), b = player.buffs || {}, armor = Z.wornArmor(player);
 if (armor) { s.armor += armor.armor - Z.armorValue(player.armorTier); if (armor.move) s.moveSpeed *= 1 + armor.move; }
 if (finite(b.rosca) > 0) s.armor += 4;
 if (Z.hasAmulet(player, 'bell')) s.moveSpeed *= 1.1;
 if (finite(b.bunnyrun) > 0) s.moveSpeed *= 1.25;
 if (finite(b.hop) > 0) s.moveSpeed *= 1.15;
 if (finite(b.sidra) > 0) s.attackCooldown /= 1.2;
 if (finite(b.garra) > 0) s.damageMultiplier *= 1.1;
 if (finite(b.sour) > 0) { s.strength *= 1.2; s.power = Z.strikePower(s.strength); }
 return s;
};

/* ---------- Consumibles ---------- */
const baseUse = P.useItem;
P.useItem = function (id) {
 if (!ITEMS[id]) return baseUse.call(this, id);
 const p = this.player, item = Z.ITEMS[id], stats = this.stats();
 if (this.state !== 'playing' && this.state !== 'paused' || this.cutscene) return {ok: false, message: 'Ahora no se puede.'};
 if (!this.itemCount(id)) return {ok: false, message: 'No tenés ' + item.name.toLowerCase() + '.'};
 const full = p.hp >= stats.maxHealth - 1e-6;
 if ((id === 'candyapple' || id === 'pandulce') && full) return {ok: false, message: 'Guardalo para después: ya tenés toda la vida.'};
 if (id === 'chocoegg' && full && p.stamina >= 1) return {ok: false, message: 'Guardalo para después: estás con toda la vida y la energía.'};
 this.useCharge(id);
 const B = Z.BUFF_LIMITS;
 if (id === 'pandulce') { p.buffs.pandulce = B.pandulce; p.panClock = 0; }
 else if (id === 'sidra') p.buffs.sidra = B.sidra;
 else if (id === 'garrapinada') { p.stamina = 1; p.exhausted = 0; p.restTime = 2; p.buffs.garra = B.garra; }
 else if (id === 'chocoegg') { this.heal(stats.maxHealth * .3); p.stamina = 1; p.exhausted = 0; p.restTime = 2; }
 else if (id === 'chocobunny') p.buffs.bunnyrun = B.bunnyrun;
 else if (id === 'rosca') p.buffs.rosca = B.rosca;
 else if (id === 'candyapple') this.heal(stats.maxHealth * .35);
 else if (id === 'sourcandy') p.buffs.sour = B.sour;
 else if (id === 'pumpkinpotion') { p.buffs.hidden = B.hidden; this.effect(p.x, p.y - 10, 'poof', .7, {seed: 4}); }
 this.sound.play('pickup'); this.effect(p.x, p.y - 10, 'leaf', .7, {seed: Math.random() * 99}); this.emit('tick');
 return {ok: true, message: item.icon + ' ' + item.name + ': ¡listo!'};
};
const baseItemBuffs = P.updateItemBuffs;
P.updateItemBuffs = function (dt) {
 baseItemBuffs.call(this, dt);
 const p = this.player;
 if (p.buffs.pandulce > 0) { p.panClock = (p.panClock || 0) + Math.min(dt, p.buffs.pandulce); if (p.panClock >= 1 - 1e-8) { p.panClock -= 1; this.heal(this.stats().maxHealth * .05); } }
};

/* ---------- Suerte: la pata de conejo solo ayuda en lo bueno ---------- */
const baseLuck = P.luck;
P.luck = function () { return baseLuck.call(this) + (this.goodLuck && Z.hasAmulet(this.player, 'rabbitfoot') ? .05 : 0); };
const lucky = name => { const base = P[name]; if (!base) return; P[name] = function (...args) { const before = this.goodLuck; this.goodLuck = true; try { return base.apply(this, args); } finally { this.goodLuck = before; } }; };
['catchFish', 'maybeHatch', 'maybeGolemsin'].forEach(lucky);

/* ---------- Armaduras de las fechas ---------- */
P.hasEventArmor = function (id) { return (this.player.eventArmors || []).includes(id); };
P.wearArmor = function (id) {
 const p = this.player;
 if (id === null) { if (!p.eventArmor) return {ok: false, message: 'No tenés puesta ninguna armadura especial.'}; p.eventArmor = null; this.sound.play('pickup'); return {ok: true, message: 'Te sacaste la armadura especial: volvés a la del Taller.'}; }
 if (!this.hasEventArmor(id)) return {ok: false, message: 'Esa armadura no es tuya.'};
 p.eventArmor = id; this.sound.play('pickup'); return {ok: true, message: Z.EVENT_ARMORS[id].name + ': puesta.'};
};
const baseRoll = P.roll;
P.roll = function () {
 const p = this.player, r = baseRoll.call(this);
 if (r && Z.wornArmor(p) && Z.wornArmor(p).roll && !(p.buffs.dorado > 0)) p.stamina = Math.min(1, p.stamina + ROLL_COST * ROLL_SAVING);
 return r;
};
const baseMovement = P.updateMovement;
P.updateMovement = function (dt, stats) {
 const p = this.player, rolling = p.roll > 0;
 baseMovement.call(this, dt, stats);
 if (rolling && Z.wornArmor(p) && Z.wornArmor(p).roll) { const speed = Math.max(230, stats.moveSpeed * 2.4) * ROLL_BONUS; this.move(p, p.rollX * speed * dt, p.rollY * speed * dt, 8); }
};
const baseHurt = P.hurtPlayer;
P.hurtPlayer = function (raw, source, poison = false, opts = {}) {
 const p = this.player, armor = Z.wornArmor(p);
 // La túnica de la Parca: un golpe de cada diez te atraviesa. Los males que ya tenés (veneno, quemadura) siguen.
 if (armor && armor.dodge && !poison && this.state === 'playing' && !(p.invuln > 0) && !(p.roll > 0) && Math.random() < armor.dodge) {
  this.effect(p.x, p.y - 30, 'miss', .8, {text: '¡Te atravesó!'}); this.sound.play('teleport'); return false;
 }
 // La poción de calabaza: los enemigos comunes no te pueden pegar. Los jefes y lo que no es un enemigo, sí.
 if (p.buffs && p.buffs.hidden > 0 && Z.ENEMY_TYPES[source] && !Z.ENEMY_TYPES[source].boss) return false;
 return baseHurt.call(this, raw, source, poison, opts);
};
const baseEnemies = P.updateEnemies;
P.updateEnemies = function (dt) {
 baseEnemies.call(this, dt);
 if (this.player.buffs && this.player.buffs.hidden > 0) for (const e of this.enemies) if (!e.dead && !isBoss(e)) { e.alert = false; e.provoked = false; e.latched = 0; }
};

/* ---------- Armas de las fechas ---------- */
const baseAttack = P.attack;
P.attack = function (direction = this.attackStick) {
 const p = this.player, def = Z.WEAPON_TYPES[p.weapon];
 if (!def || !def.ranged || p.carrying) { const r = baseAttack.call(this, direction); if (r && p.weapon === 'chochammer') p.attackCooldown *= HAMMER.slow; return r; }
 if (this.state !== 'playing' || this.cutscene || p.attackCooldown > 0 || p.roll > 0 || p.stunned > 0 || p.grabbed > 0) return false;
 const stats = this.stats(), [dx, dy] = this.attackVector(direction);
 p.dir = this.dirOf(dx, dy); p.attackX = dx; p.attackY = dy; p.gather = null; p.fishing = null; this.lastStrike = {time: this.time, weapon: p.weapon};
 p.attackCooldown = stats.attackCooldown; p.attackAnim = .24;
 const damage = stats.power * def.damageMultiplier * stats.damageMultiplier;
 this.projectiles.push({x: p.x + dx * 12, y: p.y - 7 + dy * 12, dx, dy, type: p.weapon === 'snowball' ? 'snowball' : 'necrobolt', damage, traveled: 0, range: def.range});
 this.sound.play(p.weapon === 'snowball' ? 'swing' : 'teleport');
 return true;
};
const baseHit = P.hitEnemy;
P.hitEnemy = function (e, raw, exact = false, crit = false, source = null) {
 const before = e ? e.hp : 0, wasDead = !e || e.dead, r = baseHit.call(this, e, raw, exact, crit, source);
 if (wasDead || this.state !== 'playing') return r;
 const dealt = Math.max(0, before - e.hp);
 if (!dealt) return r;
 if (source === 'snowball' && !e.dead) { e.chill = Math.max(e.chill || 0, SNOWBALL.chill); this.effect(e.x, e.y - 12, 'snowpuff', .5, {seed: Math.random() * 99}); }
 if (source === 'chochammer' && !e.dead && !isBoss(e) && !this.effectImmune(e)) { e.stun = Math.max(e.stun || 0, HAMMER.stun); e.act = null; }
 if (source === 'scythe') this.heal(dealt * SCYTHE.leech);
 return r;
};
// El báculo: cada 5 minutos, en plena pelea y con el báculo en la mano, levanta esqueletos que pelean con vos.
P.updateNecro = function (dt) {
 const p = this.player;
 if (p.weapons.includes('necro')) p.necroCd = Math.max(0, (p.necroCd || 0) - dt);
 const fighting = !Z.isSafe(this.biome) && this.enemies.some(e => !e.dead && e.alert && e.biome === this.biome && distance(e, p) < NECRO.radius);
 if (p.weapon === 'necro' && p.necroCd <= 0 && fighting) this.raiseSkeletons();
 const allies = this.allies || [];
 if (!allies.length) return;
 this.allies = allies.filter(a => {
  a.life -= dt; a.cd = Math.max(0, a.cd - dt);
  if (a.life <= 0 || a.biome !== this.biome || Z.isSafe(this.biome)) { this.effect(a.x, a.y - 8, 'poof', .5, {seed: a.x}); return false; }
  const near = this.enemies.filter(e => this.allyCanHit(e) && distance(e, p) < NECRO.radius).sort((x, y) => distance(x, a) - distance(y, a));
  const t = near[0], tx = t ? t.x + (a.x < t.x ? -14 : 14) : p.x + a.ox, ty = t ? t.y : p.y + a.oy, dx = tx - a.x, dy = ty - a.y, len = Math.hypot(dx, dy);
  a.moving = len > 3;
  if (a.moving) { const step = Math.min(len, NECRO.speed * (len > 160 ? 2 : 1) * dt), before = {x: a.x, y: a.y}; this.move(a, dx / len * step, dy / len * step, 7, this.biome); a.walk += dt * 9; a.dir = this.dirOf(dx, dy); if (distance(before, a) < .01 && len > 120) { a.x = tx; a.y = ty; } }
  if (t && a.cd <= 0 && distance(t, a) <= NECRO.reach + 6) { a.cd = NECRO.rate; a.strike = .2; this.hitEnemy(t, this.weaponDamage ? this.weaponDamage('necro') * NECRO.hit : 1, false, false, 'ally'); this.sound.play('swing'); }
  a.strike = Math.max(0, (a.strike || 0) - dt);
  return true;
 });
};
P.allyCanHit = function (e) { return !e.dead && !(e.latched > 0) && !e.air && e.biome === this.biome && !(e.type === 'gargoyle' && e.statue !== false) && !e.yielding; };
P.raiseSkeletons = function () {
 const p = this.player; p.necroCd = NECRO.every; this.allies = [];
 for (let k = 0; k < NECRO.count; k++) {
  const a = k * Math.PI * 2 / NECRO.count, spot = this.freeSpot(p.x + Math.cos(a) * 28, p.y + Math.sin(a) * 20, this.biome);
  this.allies.push({id: 'ally-' + k, x: spot.x, y: spot.y, ox: Math.cos(a) * 26, oy: Math.sin(a) * 18, biome: this.biome, life: NECRO.life, cd: .4 + k * .2, walk: 0, dir: 'down', moving: false});
  this.effect(spot.x, spot.y, 'graverise', .8, {seed: k * 7});
 }
 this.sound.play('crumble'); this.shake(3, .25); this.effect(p.x, p.y - 40, 'miss', 1.2, {text: '¡Levántense!'});
 this.emit('toast', {message: '💀 El báculo levantó ' + NECRO.count + ' esqueletos: pelean con vos ' + NECRO.life + ' s.'});
};
Z.weaponBadge = (game, id) => {
 const p = game.player; if (id !== 'necro' || !p || !p.weapons.includes('necro')) return '';
 const left = Math.ceil(p.necroCd || 0); return left > 0 ? Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') : '💀';
};

/* ---------- Mascotas de las fechas ---------- */
// Aliento helado del Yeti: congela en un radio medio alrededor tuyo.
const YETI_BREATH = Z.YETI_BREATH = {radius: 110, time: 3, boss: 1.5};
const basePetStrike = P.petStrike;
P.petStrike = function (pet, e) {
 if (!UPSTAIRS_PETS.includes(pet.id)) return basePetStrike.call(this, pet, e);
 const id = pet.id, dmg = this.petDamage(id), p = this.player;
 this.sound.play(id === 'pumpkin' ? 'bite' : 'swing');
 if (pet.special <= 0 && !this.effectImmune(e)) {
  pet.special = Z.PETS[id].special * this.petFactor(id, 'cooldown');
  const eff = this.petFactor(id, 'effect');
  // Aliento helado (v2.76): congela a todos los de alrededor tuyo, no solo al que muerde.
  if (id === 'yeti') {
   for (const m of this.enemies) if (this.petCanHit(m) && !this.effectImmune(m) && distance(m, p) <= YETI_BREATH.radius) {
    const t = (isBoss(m) ? YETI_BREATH.boss : YETI_BREATH.time) * eff; m.stun = Math.max(m.stun || 0, t); m.eFrozen = Math.max(m.eFrozen || 0, t); m.latched = 0; m.dash = 0; m.telegraph = 0;
    if (isBoss(m)) this.interruptEnemy(m); else m.act = null; this.effect(m.x, m.y - 12, 'snowpuff', .6, {seed: m.x});
   }
   this.effect(p.x, p.y, 'wave', .6, {radius: YETI_BREATH.radius}); this.effect(pet.x, pet.y - 30, 'miss', 1, {text: '¡Aliento helado!'}); this.sound.play('wave');
  }
  if (id === 'bunny') { p.buffs.hop = Math.min(Z.BUFF_LIMITS.hop, 4 * eff); this.effect(pet.x, pet.y - 26, 'miss', 1, {text: '¡A saltar!'}); }
  if (id === 'pumpkin' && this.igniteEnemy) { this.igniteEnemy(e, dmg * 3); this.effect(e.x, e.y - 30, 'miss', 1, {text: '¡Fuego fatuo!'}); }
 }
 this.hitEnemy(e, dmg, false, false, 'pet');
 return 'hit';
};
const basePetSkill = P.petSkill;
P.petSkill = function (pet) {
 if (!UPSTAIRS_PETS.includes(pet.id)) return basePetSkill.call(this, pet);
 const p = this.player, id = pet.id; if (this.petLevel(id) < Z.PET_LEVELS.skillAt || Z.isSafe(this.biome)) return false;
 const near = this.enemies.filter(e => this.petCanHit(e) && e.alert && distance(e, p) < 130 && !this.effectImmune(e)); if (!near.length) return false;
 const eff = this.petFactor(id, 'effect');
 if (id === 'yeti') { near.forEach(e => { e.chill = Math.max(e.chill || 0, 3 * eff); }); this.effect(p.x, p.y, 'wave', .6, {radius: 130}); this.effect(pet.x, pet.y - 26, 'miss', 1.1, {text: '¡Ventisca!'}); this.sound.play('wave'); return true; }
 if (id === 'bunny') {
  // A los comunes los aturde 2 s; a los jefes solo los empuja (v2.76).
  const list = near.filter(e => distance(e, pet) < 80); if (!list.length) return false;
  list.forEach(e => { const d = distance(e, pet) || 1; this.move(e, (e.x - pet.x) / d * 40, (e.y - pet.y) / d * 40, 7, e.biome); if (!isBoss(e)) { e.stun = Math.max(e.stun || 0, 2 * eff); this.interruptEnemy(e); } });
  this.effect(pet.x, pet.y - 26, 'miss', 1.1, {text: '¡Patada de conejo!'}); this.sound.play('block'); return true;
 }
 if (id === 'pumpkin' && this.igniteEnemy) { near.forEach(e => this.igniteEnemy(e, this.petDamage(id) * 3 * eff)); this.effect(pet.x, pet.y - 26, 'miss', 1.1, {text: '¡Calabazas de fuego!'}); this.sound.play('fire'); return true; }
 return false;
};

/* ---------- Tiendas ---------- */
// cost: lo que piden en lo que se junta en cada fecha (y almas, en Halloween). Desde v2.57, el doble que al principio.
const SHOPS = Z.EVENT_SHOPS = {
 santa: [
  {id: 'buy:pandulce', cost: {gifts: 6}}, {id: 'buy:sidra', cost: {gifts: 8}}, {id: 'buy:garrapinada', cost: {gifts: 6}},
  {id: 'amulet:bell', cost: {gifts: 50}}, {id: 'armor:santa', cost: {gifts: 90}}, {id: 'weapon:snowball', cost: {gifts: 100}}, {id: 'pet:yeti', cost: {gifts: 120}}
 ],
 bunny: [
  {id: 'buy:chocoegg', cost: {eggs: 12}}, {id: 'buy:chocobunny', cost: {eggs: 16}}, {id: 'buy:rosca', cost: {eggs: 20}},
  {id: 'amulet:rabbitfoot', cost: {eggs: 80}}, {id: 'armor:bunny', cost: {eggs: 120}}, {id: 'pet:bunny', cost: {eggs: 150}}, {id: 'weapon:chochammer', cost: {eggs: 180}}
 ],
 reaper: [
  {id: 'buy:candyapple', cost: {candy: 50}}, {id: 'buy:sourcandy', cost: {candy: 60}}, {id: 'buy:pumpkinpotion', cost: {candy: 80}},
  {id: 'armor:reaper', cost: {candy: 800, souls: 6}}, {id: 'pet:pumpkin', cost: {candy: 1000, souls: 8}}, {id: 'weapon:scythe', cost: {candy: 1200, souls: 10}}, {id: 'weapon:necro', cost: {candy: 1600, souls: 12}}
 ]
};
const SHOP_MEDAL = {santa: 'xmastrade', bunny: 'eastertrade', reaper: 'halloweentrade'};
P.festiveMissing = function (cost) {
 const f = this.festive(), out = [];
 for (const [k, n] of Object.entries(cost)) if (finite(f[k]) < n) out.push((n - finite(f[k])) + ' ' + (n - finite(f[k]) === 1 ? Z.FESTIVE_COINS[k].one : Z.FESTIVE_COINS[k].many));
 return out;
};
P.festiveOffers = function (shop) {
 return (SHOPS[shop] || []).map(o => {
  const [kind, id] = o.id.split(':'); let def, done = false, doneText = '', note = '';
  if (kind === 'buy') { def = Z.ITEMS[id]; done = this.itemCount(id) >= Z.ITEM_STACK; doneText = 'Bolsa llena'; note = 'En la bolsa: ' + this.itemCount(id) + '/' + Z.ITEM_STACK; }
  if (kind === 'amulet') { def = {...Z.AMULETS[id], detail: 'Amuleto: ' + Z.AMULETS[id].detail}; done = this.hasAmuletOwned(id); doneText = 'Ya lo tenés'; }
  if (kind === 'armor') { def = {...Z.EVENT_ARMORS[id], detail: 'Armadura: ' + Z.EVENT_ARMORS[id].detail + ' Se pone y se saca en la bolsa (B).'}; done = this.hasEventArmor(id); doneText = 'Ya la tenés'; }
  if (kind === 'weapon') { const w = Z.WEAPON_TYPES[id]; def = {name: w.name, icon: w.icon, detail: 'Arma (tecla ' + (Z.WEAPON_ORDER.indexOf(id) + 1) + '): ' + w.description}; done = this.player.weapons.includes(id); doneText = 'Ya la tenés'; }
  if (kind === 'pet') { const pt = Z.PETS[id]; def = {name: pt.species + ' (mascota)', icon: pt.icon, detail: 'Mascota: ' + pt.detail + ' Cuando no te acompaña, espera en la planta alta de La guardería.'}; done = this.ownsPet(id); doneText = 'Ya es tuyo'; }
  return {id: o.id, kind, icon: def.icon, name: def.name, detail: def.detail, cost: o.cost, done, doneText, note, missing: this.festiveMissing(o.cost)};
 });
};
P.festiveTrade = function (shop, offerId) {
 const p = this.player, f = this.festive(), offer = this.festiveOffers(shop).find(o => o.id === offerId);
 if (!offer) return {ok: false, message: 'Eso no lo tengo.'};
 if (offer.done) return {ok: false, message: offer.doneText + '.'};
 if (offer.missing.length) return {ok: false, message: 'Te falta: ' + offer.missing.join(', ') + '.'};
 for (const [k, n] of Object.entries(offer.cost)) f[k] -= n;
 const [kind, id] = offerId.split(':');
 this.sound.play('buy');
 if (kind === 'buy') this.addItem(id, 1);
 else if (kind === 'amulet') this.grantAmulet(id);
 else if (kind === 'armor') { p.eventArmors = [...new Set([...(p.eventArmors || []), id])]; p.eventArmor = id; }
 else if (kind === 'weapon') { if (!p.weapons.includes(id)) p.weapons.push(id); this.equip(id); }
 else if (kind === 'pet') this.tamePet(id);
 f.traded[shop] = true; if (this.awardMedal) this.awardMedal(SHOP_MEDAL[shop]);
 this.emit('progress');
 return {ok: true, message: offer.name + ': ¡es tuyo!' + (kind === 'armor' ? ' Ya la tenés puesta.' : kind === 'weapon' ? ' Ya la tenés en la mano.' : '')};
};

/* ---------- Encargos de la Parca ---------- */
const QUESTS = Z.REAPER_QUESTS = [
 {types: ['skeleton', 'archer'], count: 10, coins: 300, what: 'esqueletos del cementerio'},
 {types: ['thief'], count: 15, coins: 300, what: 'chorros de la Cueva del Eco'},
 {types: ['spider'], count: 10, coins: 400, what: 'arañas de la Cueva Profunda'},
 {types: ['cannibal'], count: 6, coins: 500, what: 'caníbales del Bosque profundo'},
 {types: ['shadow', 'gargoyle'], count: 8, coins: 700, what: 'sombras o gárgolas del Patio de las Gárgolas'}
];
// `count`: cuántos pide; `have`: cuántos llevás.
P.reaperQuest = function () { const q = this.festive().quest; return {...QUESTS[q.i], index: q.i, have: Math.min(q.count, QUESTS[q.i].count), active: q.active, ready: q.active && q.count >= QUESTS[q.i].count}; };
P.acceptReaperQuest = function () { const q = this.festive().quest; if (q.active) return {ok: false, message: 'Ya tenés un encargo.'}; q.active = true; q.count = 0; this.sound.play('pickup'); return {ok: true, message: '«Que no te tiemble la mano.» Encargo aceptado: ' + QUESTS[q.i].count + ' ' + QUESTS[q.i].what + '.'}; };
P.finishReaperQuest = function () {
 const q = this.festive().quest, def = QUESTS[q.i]; if (!q.active || q.count < def.count) return {ok: false, message: 'Todavía te faltan ' + (def.count - Math.min(q.count, def.count)) + '.'};
 this.player.coins += def.coins; q.active = false; q.count = 0; q.i = (q.i + 1) % QUESTS.length; this.sound.play('buy'); this.emit('progress');
 return {ok: true, message: '«Buen trabajo. Las almas ya están anotadas.» Cobraste ◉ ' + def.coins + '.'};
};

/* ---------- Lo que se junta: regalos, huevos, dulces y almas ---------- */
const SPOT_ZONES = ['village', 'weeds', 'altar', 'cave', 'forest'];
const MAX_GIFTS = 5, MAX_EGGS = 6, PICK = 14;
P.festiveSpot = function () {
 const w = this.world, p = this.player;
 for (let k = 0; k < 60; k++) {
  const x = (w.left || 0) + 40 + Math.random() * (w.width - (w.left || 0) - 80), y = 40 + Math.random() * (Math.max(Z.SURFACE_HEIGHT, 4460) - 80), zone = Z.biomeAt(x, y);
  if (!SPOT_ZONES.includes(zone) || Z.collides(w, x, y, 10) || Math.hypot(x - p.x, y - p.y) < 160) continue;
  // Tiene que caer adentro del recuadro de su zona: arriba del muro del cementerio el mapa dice «altar», pero ahí no se llega.
  const r = (w.zones || []).find(z => z.id === zone); if (!r || x < r.x + 24 || x > r.x + r.w - 24 || y < r.y + 24 || y > r.y + r.h - 24) continue;
  if ((this.festiveItems || []).some(i => Math.hypot(i.x - x, i.y - y) < 120)) continue;
  return {x: Math.round(x), y: Math.round(y), zone};
 }
 return null;
};
P.festiveGain = function (coin, n, x, y) {
 const f = this.festive(), C = Z.FESTIVE_COINS[coin], double = coin !== 'souls' && Z.hasAmulet(this.player, 'rabbitfoot') && Math.random() < .05;
 const got = n * (double ? 2 : 1); f[coin] = finite(f[coin]) + got;
 this.effect(x, y - 24, 'coin', .9, {text: C.icon + ' +' + got + (double ? ' ¡doble!' : '')});
 return got;
};
P.updateFestiveItems = function (ev) {
 const p = this.player, kind = ev === 'christmas' ? 'gift' : ev === 'easter' ? 'egg' : null;
 this.festiveItems = (this.festiveItems || []).filter(i => i.kind === kind);
 if (kind) {
  const want = kind === 'gift' ? MAX_GIFTS : MAX_EGGS;
  this.festiveItems = this.festiveItems.filter(i => {
   if (i.zone !== this.biome || Math.hypot(p.x - i.x, p.y - 6 - i.y) > PICK + 2) return true;
   this.festiveGain(kind === 'gift' ? 'gifts' : 'eggs', 1, i.x, i.y); this.sound.play('pickup');
   this.emit('toast', {message: kind === 'gift' ? '🎁 ¡Un regalo! Tenés ' + this.festive().gifts + '. Papá Noel, en la plaza, te los cambia por cosas.' : '🥚 ¡Encontraste un huevo de Pascua! Tenés ' + this.festive().eggs + '. El Conejo, en la plaza, te los cambia.'});
   return false;
  });
  // Cuando agarrás uno, aparece otro en otro lugar del mapa.
  while (this.festiveItems.length < want) { const s = this.festiveSpot(); if (!s) break; this.festiveItems.push({kind, ...s, seed: Math.random() * 9, color: Math.floor(Math.random() * 5)}); }
 }
 // Dulces y almas que sueltan los enemigos en Halloween.
 this.festiveDrops = (this.festiveDrops || []).filter(d => {
  d.life -= 1 / 60; d.delay = Math.max(0, d.delay - 1 / 60);
  if (d.delay > 0) { d.x += d.vx / 60; d.y += d.vy / 60; d.vx *= .9; d.vy *= .9; return d.life > 0; }
  if (d.biome === this.biome && Math.hypot(p.x - d.x, p.y - 6 - d.y) < PICK) { this.festiveGain(d.coin, 1, p.x, p.y - 6); this.sound.play(d.coin === 'souls' ? 'legend' : 'coin'); if (d.coin === 'souls') this.emit('toast', {message: '👻 ¡Un alma! La Parca, en la plaza, la quiere para lo más fuerte.'}); return false; }
  return d.life > 0;
 });
};
const baseKill = P.onKill;
P.onKill = function (e) {
 baseKill.call(this, e);
 const p = this.player;
 if (this.eventId === 'halloween' && !e.summoned && !e.illusion) {
  const boss = isBoss(e);
  // En la dimensión de Zak no hay dulces: solo los jefes sueltan su alma.
  if (boss || !Z.isZakDimension(e.biome)) this.festiveDrops.push({coin: boss ? 'souls' : 'candy', x: e.x, y: e.y - 4, vx: (Math.random() - .5) * 70, vy: -30, delay: .5, life: boss ? 180 : 60, biome: e.biome, seed: Math.random() * 9});
 }
 const q = this.festive().quest;
 if (q.active && QUESTS[q.i].types.includes(e.type)) { const before = q.count; q.count = Math.min(QUESTS[q.i].count, q.count + 1); if (q.count >= QUESTS[q.i].count && before < QUESTS[q.i].count) this.emit('toast', {message: '☠ Encargo listo. Volvé a hablar con la Parca, en la plaza.'}); }
};

/* ---------- Gente, chicos, moáis y decoración ---------- */
const PALE = {skin: '#ecc39a', skinShade: '#c99a72'}, LIGHT = {skin: '#d9a476', skinShade: '#b47c55'}, TAN = {skin: '#bf8861', skinShade: '#946547'}, BROWN = {skin: '#9c6a46', skinShade: '#7a4f33'};
const kid = (skin, top, topShade, legs, hair, hairStyle, extra = {}) => ({...skin, top, topShade, topLight: top, legs, legsShade: legs, shoe: '#3a2c26', hair, hairStyle, kid: true, shorts: !extra.skirt, ...extra});
const KIDS = [
 {name: 'Lucía', look: kid(PALE, '#d9708a', '#b5506a', '#3f597a', '#7a4a2c', 'long', {skirt: true})},
 {name: 'Tomi', look: kid(TAN, '#4f8a4a', '#386638', '#3a3026', '#2b211b', 'short')},
 {name: 'Mica', look: kid(LIGHT, '#f2c94c', '#c9a23a', '#6d8fb0', '#c2562c', 'curly', {skirt: true})},
 {name: 'Benja', look: kid(BROWN, '#3f6d9c', '#2f5070', '#2b2f3f', '#1f1a18', 'short')}
];
const KID_LINES = {
 christmas: [
  'No tiramos fuegos artificiales porque hacen mal a los animales. ¡Mirá qué lindas las estrellitas!',
  '¡¿Sabías que los fuegos artificiales hacen mal a los perros?! Pobres pichichos :(',
  'Mi abuela dice que los petardos asustan a los gatos y a los pájaros. Por eso yo prendo estrellitas.',
  '¡Cuidado que quema! Bueno, poquito. Es una estrellita, no explota.',
  'Le pedí a Papá Noel una bici. Y que Chicho no se asuste más con los cuetes del pueblo de al lado.'],
 easter: [
  '¡Shhh! Estoy buscando huevos. Si encontrás uno, ¿me decís dónde estaba? No, mentira, quedatelo.',
  'Encontré tres huevos y me comí dos. El tercero lo estoy cuidando. Más o menos.',
  'Dicen que el Conejo esconde huevos hasta en el cementerio. Yo ahí no voy ni loco.',
  '¿Viste los moáis? Mi hermano les habla. Dice que uno le contestó.'],
 halloween: ['¡Dulce o truco!']
};
const GHOST_LINES = {
 christmas: [
  '¡Shh! Que no te vea nadie hablando conmigo. Si alguien me reporta con el jefe, me cuelga del trono. O peor.',
  'El gorro me lo hice con un retazo de una cortina. Acá está prohibido festejar, pero yo me acuerdo de la Navidad.',
  'No le digas a Zak que tengo puesto esto. La última vez que alguien cantó un villancico lo mandaron a limpiar las gárgolas.'],
 easter: [
  '¡Shh! Que no me vea nadie. Si se enteran de que escondí un huevo de Pascua en la Feria, me castigan por mil años.',
  'Las orejas son de mentira, eh. Me las hice con papel. Acá no se festeja nada, pero yo me acuerdo de las Pascuas.',
  'Si me reportan al jefe me cuelga de cabeza. Igual valió la pena: hace siglos que no me sentía conejo.']
};
const MOAI_SPOTS = [[410, 870], [1400, 840], [1440, 1340], [1790, 880], [2150, 1250], [1880, 300], [-260, 1180], [-540, 700], [330, 1490], [1110, 1650]];
const SKELETON_DECOR = [[595, 960, 'sit'], [930, 1060, 'stand'], [470, 1200, 'lie'], [1080, 820, 'stand'], [660, 1300, 'sit'], [1000, 1360, 'lie'], [400, 760, 'stand'], [1300, 1100, 'sit']];
const SHOPKEEPER = {x: 705, y: 1090};
// Halloween: cada chico frente a la puerta de una casa.
const doorsOf = world => world.objects.filter(o => o.type === 'house' && o.x > 0 && o.y > 520 && o.y < 1800).map(o => ({x: Math.round(o.x + o.w / 2), y: Math.round(o.y + o.h + 14)}));

P.eventNpc = function (n) { return {homeX: n.x, homeY: n.y, targetX: n.x, targetY: n.y, dir: 'down', walk: 0, moving: false, wait: 1 + Math.random() * 2, label: 'Hablar con ' + n.name, ...n}; };
P.buildEventStuff = function (ev) {
 const w = this.world, npcs = [], objects = [], add = n => npcs.push(this.eventNpc({event: ev, ...n})), obj = (type, x, y, wd, h, solid, extra = {}) => objects.push({id: 'ev-' + ev + '-' + objects.length, event: ev, type, x, y, w: wd, h, solid, ...extra});
 const ok = (x, y, zone, r = 10) => { const s = this.freeSpot(x, y, zone); return Z.biomeAt(s.x, s.y) === zone ? s : null; };
 if (ev === 'christmas') {
  obj('evxtree', 694, 980, 24, 12, true);
  add({id: 'ev-santa', name: 'Papá Noel', shop: 'santa', static: true, radius: 11, tag: 44, look: {...PALE, top: '#c23a3f', topShade: '#962a30', topLight: '#e05a5a', legs: '#c23a3f', legsShade: '#962a30', shoe: '#1f1a18', hair: '#f4f1e6', hairStyle: 'short', beard: '#f4f1e6', mustache: '#f4f1e6', fat: 2, xmasHat: true, belly: true, stripe: '#f4f1e6'}, label: 'Hablar con Papá Noel', ...SHOPKEEPER, lines: ['¡Jo, jo, jo! Llegaste justo. Este año los renos se tomaron vacaciones y repartí todo a pie.', 'Hay regalos perdidos por todo el mapa: se me cayeron del trineo. Traémelos y te cambio cosas lindas.', '¿Te portaste bien este año? No me contestes, que ya sé. Igual te atiendo.']});
  // Lejos del punto de inicio de la plaza (770, 960): Mica arrancaba justo ahí y te dejaba trabado.
  const KID_SPOTS = [[620, 1010], [960, 1060], [700, 1200], [880, 900]];
  KIDS.forEach((k, i) => add({id: 'ev-kid-' + i, name: k.name, look: {...k.look, sparkler: true}, x: KID_SPOTS[i][0], y: KID_SPOTS[i][1], roam: [70, 50], rest: [.5, 2], speed: 38, lines: KID_LINES.christmas.slice(i % 2).concat(KID_LINES.christmas.slice(0, i % 2)), kidEvent: true}));
  for (const [x, y] of [[802, 700], [802, 860], [802, 1180], [802, 1380], [520, 994], [1200, 994], [1330, 994]]) obj('evcane', x, y, 6, 4, false);
  const g = ok(2330, 3640, 'bazaar'); if (g) add({id: 'ev-ghost', kind: 'xghost', name: 'Fantasmita rebelde', label: 'Hablar con el fantasmita', ...g, roam: [12, 8], rest: [3, 8], speed: 8, zone: 'bazaar', hat: 'xmas', lines: GHOST_LINES.christmas});
 }
 if (ev === 'easter') {
  add({id: 'ev-bunny', name: 'El Conejo de Pascua', shop: 'bunny', static: true, radius: 11, tag: 46, look: {skin: '#f2ece0', skinShade: '#d6cdbc', top: '#8ec6e6', topShade: '#6aa0c0', topLight: '#b0dcf2', legs: '#f2ece0', legsShade: '#d6cdbc', shoe: '#f2ece0', hair: '#f2ece0', hairStyle: 'short', bunnyEars: true, basket: true, fat: 1, tie: '#f0a0b0'}, label: 'Hablar con el Conejo de Pascua', ...SHOPKEEPER, lines: ['¡Felices Pascuas! Escondí huevos por todo el mapa. Todos. Hasta en lugares que ya no me acuerdo.', 'Lo mío no es barato, ¿eh? Cada huevo me cuesta un montón esconderlo.', '¿Viste los moáis? Me los traje de vacaciones. A algunos les gusta el chiclón.']});
  KIDS.forEach((k, i) => add({id: 'ev-kid-' + i, name: k.name, look: {...k.look, basket: true}, x: [520, 1100, 1300, 700][i], y: [900, 1250, 800, 1400][i], roam: [260, 220], rest: [1, 3], speed: 30, lines: KID_LINES.easter.slice(i).concat(KID_LINES.easter.slice(0, i)), kidEvent: true}));
  MOAI_SPOTS.forEach(([x, y], i) => { const zone = Z.biomeAt(x, y), s = ok(x, y, zone); if (s) add({id: 'ev-moai-' + i, kind: 'moai', name: 'Moái', label: 'Hablarle al moái', x: Math.round(s.x), y: Math.round(s.y), static: true, radius: 10, tag: 46, zone, moai: i, lines: ['*te mira fijo, con cara de piedra*']}); });
  for (const [x, y, c] of [[650, 1000, 0], [880, 1012, 1], [612, 1118, 2], [900, 900, 3]]) obj('evbigegg', x, y, 10, 6, false, {variant: c});
  const g = ok(2330, 3640, 'bazaar'); if (g) add({id: 'ev-ghost', kind: 'xghost', name: 'Fantasmita rebelde', label: 'Hablar con el fantasmita', ...g, roam: [12, 8], rest: [3, 8], speed: 8, zone: 'bazaar', hat: 'bunny', lines: GHOST_LINES.easter});
 }
 if (ev === 'halloween') {
  add({id: 'ev-reaper', name: 'La Parca', shop: 'reaper', static: true, radius: 11, tag: 50, look: {...PALE, top: '#221d28', topShade: '#141118', topLight: '#2e2836', legs: '#221d28', legsShade: '#141118', shoe: '#141118', hair: '#141118', hairStyle: 'none', costume: 'reaper'}, label: 'Hablar con la Parca', ...SHOPKEEPER, lines: ['Esto no es un disfraz...', 'Vine de vacaciones. Me dijeron que acá en octubre nadie se asusta de mí.', 'Traeme dulces y almas. Los dulces me los como; las almas... mejor no preguntes.', 'También tengo trabajo para vos, si no te impresiona un poco de trabajo sucio.']});
  const doors = doorsOf(w);
  KIDS.forEach((k, i) => { const d = doors[(i * 2) % doors.length] || {x: 700, y: 1000}; add({id: 'ev-kid-' + i, name: k.name, look: {...k.look, costume: ['ghost', 'witch', 'pumpkin', 'vampire'][i]}, x: d.x, y: d.y, roam: [6, 4], rest: [4, 10], speed: 24, door: (i * 2) % Math.max(1, doors.length), lines: KID_LINES.halloween, kidEvent: true, dir: 'up'}); });
  SKELETON_DECOR.forEach(([x, y, pose], i) => { const s = ok(x, y, 'village'); if (s) obj('evfakeskel', Math.round(s.x) - 6, Math.round(s.y) - 4, 12, 8, false, {pose, variant: i}); });
  const sk = ok(1180, 1180, 'village'); if (sk) add({id: 'ev-sneaky', kind: 'fakeskel', name: 'Esqueleto de cartón', label: 'Mirar el esqueleto', x: Math.round(sk.x), y: Math.round(sk.y), static: true, radius: 8, tag: 30, pose: 'sit', lines: ['Sh... no me delates, aquí hay dulces que puedo robar.', 'Sh... ¿no ves que estoy actuando? Soy decoración. Decoración que roba dulces.', 'Si me delatás, te sigo hasta tu casa. Bueno, rodando, porque no tengo piernas firmes.']});
  for (const o of w.objects) if (o.type === 'house' && o.x > 0 && o.y > 520 && o.y < 1800) { obj('evjack', o.x + o.w / 2 + 18, o.y + o.h + 4, 10, 8, false, {variant: Math.floor(o.x) % 3}); }
  for (const [x, y, zone] of [[640, 3440, 'sanctum'], [520, 3600, 'sanctum'], [1700, 3500, 'bazaar'], [2200, 3560, 'bazaar'], [1560, 3620, 'bazaar']]) { const s = ok(x, y, zone); if (s) obj('evjack', Math.round(s.x), Math.round(s.y), 10, 8, false, {variant: 1}); }
 }
 return {npcs, objects};
};
// Pone y saca lo de la fecha según el día. Se llama cada segundo y cada vez que cambia el mapa.
P.syncEvent = function () {
 const ev = Z.eventNow(), w = this.world;
 if (this.eventWorld === w && this.eventId === ev) return;
 w.npcs = w.npcs.filter(n => !n.event); w.objects = w.objects.filter(o => !o.event);
 this.eventWorld = w; this.eventId = ev; this.festiveItems = []; this.snowballs = [];
 if (ev) { const {npcs, objects} = this.buildEventStuff(ev); w.npcs.push(...npcs); w.objects.push(...objects); }
 this.renderer.initialized = false;
};
P.updateEvent = function (dt) {
 this.eventClock = (this.eventClock || 0) - dt;
 if (this.eventClock <= 0 || this.eventWorld !== this.world) { this.eventClock = 1; this.syncEvent(); }
 const ev = this.eventId, p = this.player;
 if (ev && this.eventGreeted !== ev && this.state === 'playing' && !this.cutscene) {
  this.eventGreeted = ev;
  const msg = {christmas: '🎄 ¡Llegó la Navidad a Palihue City! Hay regalos perdidos por todo el mapa y Papá Noel te espera en la plaza.', easter: '🐣 ¡Felices Pascuas! El Conejo escondió huevos por todo el mapa y te espera en la plaza. Y aparecieron moáis…', halloween: '🎃 ¡Halloween en Palihue City! Cada enemigo suelta un dulce y los jefes, un alma. La Parca te espera en la plaza.'}[ev];
  this.emit('toast', {message: msg});
 }
 this.updateFestiveItems(ev);
 this.updateNecro(dt);
 if (ev === 'christmas') this.updateSnowballs(dt);
 if (ev === 'halloween') this.updateTrickOrTreat(dt);
 // Pascuas: ¿hay moái especial en estas 3 horas del juego?
};
Z.UPDATERS = Z.UPDATERS || []; Z.UPDATERS.push(function (dt) { this.updateEvent(dt); });

// Navidad: algunos vecinos y los chicos te tiran bolas de nieve cuando pasás cerca. No hacen daño.
const THROWERS = ['Nico', 'Juli', 'Facu', 'Rulo', 'Lola', 'Lucía', 'Tomi', 'Mica', 'Benja'];
P.updateSnowballs = function (dt) {
 const p = this.player;
 if (this.biome === 'village' && !this.cutscene) for (const n of this.world.npcs) {
  if (!THROWERS.includes(n.name) || Z.biomeAt(n.x, n.y) !== 'village') continue;
  n.snowCd = (n.snowCd === undefined ? 2 + Math.random() * 6 : n.snowCd) - dt;
  const d = distance(n, p);
  if (n.snowCd <= 0 && d < 90 && d > 24) {
   n.snowCd = 7 + Math.random() * 8; n.dir = this.dirOf(p.x - n.x, p.y - n.y); n.faceLeft = p.x < n.x; n.wait = Math.max(n.wait || 0, 1.2); n.throwing = .3;
   this.snowballs.push({x: n.x, y: n.y - 16, tx: p.x, ty: p.y - 12, t: 0, total: Math.max(.35, d / 170), from: n.name});
   this.sound.play('swing');
  }
 }
 this.snowballs = this.snowballs.filter(b => {
  b.t += dt; if (b.t < b.total) return true;
  this.effect(b.tx, b.ty, 'snowpuff', .6, {seed: b.tx});
  if (Math.hypot(p.x - b.tx, p.y - 12 - b.ty) < 18) this.effect(p.x, p.y - 34, 'miss', .9, {text: '¡Plaf!'});
  return false;
 });
};
// Halloween: los chicos van de puerta en puerta pidiendo dulces.
P.updateTrickOrTreat = function (dt) {
 const doors = doorsOf(this.world); if (!doors.length) return;
 for (const n of this.world.npcs) {
  if (!n.kidEvent || n.event !== 'halloween') continue;
  n.doorClock = (n.doorClock === undefined ? 20 + Math.random() * 20 : n.doorClock) - dt;
  if (!n.moving && Math.hypot(n.targetX - n.x, n.targetY - n.y) < 8) n.dir = 'up';
  if (n.doorClock <= 0) { n.doorClock = 25 + Math.random() * 25; n.door = (n.door + 1 + Math.floor(Math.random() * 2)) % doors.length; const d = doors[n.door]; n.homeX = d.x; n.homeY = d.y; n.targetX = d.x; n.targetY = d.y; n.wait = 0; }
 }
};

// Pascuas: el moái especial cambia cada 3 horas del juego (3 minutos). Muy raro: un 30% de que haya uno en esa tanda.
const MOAI = Z.MOAI = {block: 180, chance: .3, coins: 1000};
const roll = (a, b, c = 0) => { let n = Math.imul(a + 7919, 374761393) ^ Math.imul(b + 104729, 668265263) ^ Math.imul(c + 31, 2246822519); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const seedOf = id => { let h = 2166136261; for (const ch of String(id || 'zak')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
P.specialMoai = function () {
 const p = this.player, block = Math.floor(finite(p.playTime) / MOAI.block), seed = seedOf(p.runId);
 if (roll(block, seed, 3) >= MOAI.chance + (Z.hasAmulet(p, 'rabbitfoot') ? .05 : 0)) return {block, index: -1};
 return {block, index: Math.floor(roll(block, seed, 4) * MOAI_SPOTS.length)};
};

/* ---------- Diálogos ---------- */
const LINES = Z.EVENT_LINES = {
 christmas: {
  'Don Ramón': ['En mis tiempos, el arbolito se armaba el 8 de diciembre y se desarmaba cuando se acordaba alguien. En marzo, más o menos.', '¿Sidra o ananá fizz? Yo soy de sidra. El ananá fizz es para los que no saben brindar.'],
  'Clara': ['Este año en la escuelita armamos el pesebre con material reciclado. El Niño Dios es un corcho, pero con mucho amor.', 'Nada de petardos, ¿eh? Los perros de la aldea la pasan muy mal. Las estrellitas sí, con cuidado.'],
  'Juli': ['¿Ya te llegó el amigo invisible? A mí me tocó Cacho. Le voy a regalar un pozo arreglado. Un dibujo, digo.', 'Che, ¿tenés señal? Quiero mandar el «¡Feliz Navidad!» a las doce en punto y siempre llega a las doce y cuarto.'],
  'Beto': ['¡Vamos que después de las fiestas hay que bajar el vitel toné! Diez vueltas a la plaza, campeón.', 'El pan dulce con frutas abrillantadas no se negocia. Sí, ya sé que nadie las come. Igual.'],
  'Lola': ['Para Año Nuevo todos quieren el pelo nuevo. Tengo turnos hasta el 31 a las once y media.', 'Ponete algo rosa para recibir el año, corazón. O amarillo. Pero algo, que así no podés.'],
  'Nico': ['¡Le pedí a Papá Noel una pelota nueva! La vieja se la comió Chicho.', '¡Guerra de bolas de nieve! Vos sos del otro equipo. ¡Tomá!'],
  'Doña Rosa': ['¡Nene! Pasá que hice vitel toné para un regimiento. Y lengua a la vinagreta. Y matambre.', 'El 24 a la noche no salgas sin abrigo, que refresca. Sí, ya sé que hace cuarenta grados.'],
  'Tito': ['Tengo pan dulce con chips, con frutas y sin nada. El sin nada es el que más se vende, no me preguntes por qué.', 'Garrapiñada recién hecha. Bueno, de ayer. Pero rica.'],
  'Rulo': ['Este mes reparto el triple: tarjetas, encomiendas y una carta para Papá Noel de cada chico del pueblo.', 'Le llevé las cartas de los chicos a Papá Noel. Me firmó el recibo con un «jo, jo, jo».'],
  'Cacho': ['¡Vecino! Este año el arbolito lo pagó la intendencia. Bueno, lo pagaron los vecinos. Pero lo inauguré yo.', 'Para el año que viene le prometo nieve todos los diciembres. Y la tengo. Mirá.'],
  'Mirta': ['¿Viste lo que le regaló Cacho a la del Molino? No, no, yo no digo nada. Un pan dulce. Del caro.', 'Dicen que Papá Noel cambia regalos por cosas buenísimas. Yo no dije nada, pero andá a la plaza.'],
  'Carmelo': ['En Navidad mi nonna hacía panettone. Yo hago pizza con forma de arbolito. Es lo mismo, casi.', '¡Mamma mia, qué calor! Y la gente pide vitel toné. Bueno, es Navidad.'],
  'Facu': ['Puse las luces del arbolito con una app. Ahora titilan cuando me llega un mail del laburo.', 'Extraño las fiestas en la ciudad. Bah, no. Acá por lo menos no hay petardos.'],
  'Sor Inés': ['Que la Navidad te encuentre en paz, hijo. Y con el estómago vacío, que Doña Rosa cocinó para cuarenta.', 'Armamos el pesebre en la capilla. Falta el burrito: se lo llevó Nico para jugar.'],
  'Cabo Funes': ['Operativo fiestas: decomisamos todos los petardos del pueblo. Están en la comisaría. Que no se moje la comisaría.', 'Si ve a alguien tirando cuetes, me avisa. Los animales se asustan y el patrullero también.'],
  'Don Chiche': ['Para Navidad saco un dorado y lo hago a la parrilla. Todos los años lo digo. Todos los años como vitel toné.', 'Con este calor, los pescados también festejan: no pica ni uno.'],
  'El Gaucho': ['La Nochebuena se pasa con un asadito y mirando las estrellas. Las de arriba, amigo, no las de los cuetes. *ruido de mate*', 'Malacara odia los cuetes. Por eso este año, estrellitas nomás. Y él tan tranquilo.'],
  'Doña Herminia': ['A los bichos les puse moñitos rojos. A Norma no le gustó: casi me come el dedo.', 'Arriba, en la planta alta, hay lugar para más compañeros. Dicen que hasta un yeti.'],
  'Don Anselmo': ['¡Ofertas navideñas! Todo igual de caro que siempre, pero con un moñito.', 'Feliz Navidad, amigo. Ahora pagá.'],
  'Baltasar, el hechicero': ['Hace siglos que no veo nieve. Acá solo cae ceniza violeta. Extraño cuando el Rey Mago nos dejaba armar un arbolito de cristal.', 'De chico, en Navidad, mi abuela me regalaba velas. Ahora las uso para encantar. No es lo mismo.'],
  'Ánima': ['¿Afuera es Navidad? Me acuerdo del olor a pan dulce de mi casa. Acá no hay olor a nada.', 'Antes de Zak, en esta dimensión cantábamos villancicos. Ahora, si cantás, te convierten en gárgola.'],
  'El Mercader del Vacío': ['Navidad... Hace mucho tiempo yo regalaba cosas. Gratis. Qué tiempos raros.', 'No vendo pan dulce. Lo extraño, pero no lo vendo.'],
  'La Bruja Pocha': ['En Nochebuena mi madre leía la borra del café con sidra. Siempre salía que el año que venía iba a ser mejor.', 'Extraño brindar a las doce. Acá nunca son las doce: siempre es de noche.'],
  'Merlín de Quilmes': ['En Quilmes armábamos el arbolito con mi señora. Ella ponía la estrella; yo, la magia. Se me escapó un hechizo y lo prendí fuego.', 'Navidad sin vitel toné no es Navidad. Acá el Rey Mago nunca entendió eso.'],
  'Tía Eulalia': ['Veo... veo una mesa larga, con turrón y garrapiñada. Es mi casa, hace muchos años. Ay, qué nostalgia.', 'Las cartas dicen que afuera hay Navidad. Las cartas me hacen llorar, nene.'],
  'Ramiro, el gnomo': ['Los gnomos festejamos Navidad en el jardín, al lado del arbolito. Acá no hay jardín. Ni arbolito. Ni nada.', 'Una vez me pusieron de adorno navideño en un pesebre. Fue el mejor día de mi vida.'],
  'Ernesto, alma en pena': ['Me morí un 24 esperando el colectivo para ir a lo de mi vieja. Todavía me acuerdo del olor a lechón.', 'Si ves a mi vieja, decile que el pan dulce me lo guardé. Bueno, no. Ya fue.'],
  'Truco': ['En Navidad jugábamos al truco hasta que salía el sol. Ahora jugamos igual, pero sin sol y sin sidra.', '¡Truco! ...Y feliz Navidad, aunque acá esté prohibido.'],
  'Retruco': ['Extraño los brindis. Acá no hay copas, solo cartas gastadas.', '¡Quiero retruco! Y un pedazo de turrón, si alguien trajo.']
 },
 easter: {
  'Don Ramón': ['En mis tiempos los huevos de Pascua eran de verdad: los pintábamos con mi hermana y después los comía el perro.', 'Los moáis esos los trajo el Conejo, dicen. A mí no me consultó nadie.'],
  'Clara': ['En la escuelita hicimos una búsqueda del tesoro. Los chicos encontraron todos los huevos. Y dos más que no eran de chocolate.', 'Los huevos escondidos brillan un poquito si los mirás de cerca. Buscá entre el pasto.'],
  'Juli': ['Encontré un huevo en Los Yuyos y casi me muerde una víbora. ¿Valió la pena? Sí.', '¿Le hablaste a un moái? Yo le pregunté si quería chiclón y juro que me guiñó un ojo.'],
  'Beto': ['¡Vamos que el chocolate se quema corriendo! Busquen huevos al trote, campeones.', 'La rosca de Pascua tiene crema pastelera. La crema pastelera tiene calorías. Las calorías tienen miedo de mí.'],
  'Lola': ['¿Orejas de conejo? Te las hago con el pelo, corazón. Dos trenzas paradas y listo.', 'En la peluquería escondí un huevo. Quien lo encuentre tiene un brushing gratis.'],
  'Nico': ['¡Encontré un huevo de chocolate! Me lo comí antes de mostrárselo a nadie. No sé de qué me hablás.', 'Dicen que algunos moáis te dan cosas. Yo les hablo a todos por las dudas.'],
  'Doña Rosa': ['Hice rosca de Pascua para todo el pueblo. Con crema y guindas. ¡Pasá, nene!', 'No comas tanto chocolate que después te duele la panza. Bueno, comé. Es Pascua.'],
  'Tito': ['Tengo huevos de chocolate de todos los tamaños. El grande sale caro. El chico también, pero menos.', 'Este mes el Conejo me compró todo el chocolate del almacén. Pagó con huevos. No le entendí.'],
  'Rulo': ['El Conejo me pidió que repartiera huevos. Le dije que yo reparto cartas. Me miró feo con esas orejas.', 'Hay un moái al lado de mi recorrido. Todos los días le digo «buen día». Nunca contesta.'],
  'Cacho': ['¡Vecino! Los moáis son una inversión cultural de la intendencia. No me pregunten de dónde salieron.', 'Para el año que viene, un moái en cada esquina. Lo prometo.'],
  'Mirta': ['¿Viste que a uno de los moáis le cambia la cara? No, no, yo no digo nada. Pero cada tanto uno brilla.', 'Dicen que si le ofrecés chiclón al moái justo, te da guita. Yo no dije nada.'],
  'Carmelo': ['En Pascuas mi nonna hacía colomba. Yo hago pizza con forma de huevo. Es casi lo mismo.', '¡Mamma mia, cuánto chocolate! Comé algo salado, flaco.'],
  'Facu': ['Armé una app para encontrar huevos de Pascua. No funciona: el wifi llega hasta el pozo nomás.', 'Le saqué una foto a un moái. Salió movida. Los moáis no se mueven. Raro.'],
  'Sor Inés': ['Felices Pascuas, hijo. Que la Resurrección te encuentre con fe. Y lejos de los esqueletos, que esos resucitan de más.', 'El Conejo dejó huevos hasta en el cementerio. Los esqueletos los cuidan. O se los quieren comer.'],
  'Cabo Funes': ['Recibimos una denuncia: alguien escondió huevos en la comisaría. Encontramos tres. Nos los comimos. Evidencia procesada.', '¿Moáis? Los tenemos vigilados. No hicieron nada todavía.'],
  'Don Chiche': ['Para Semana Santa, pescado. Lo dice la tradición. Lo que no dice es que piquen.', 'Encontré un huevo de chocolate flotando en la laguna. Lo devolví al agua, por las dudas.'],
  'El Gaucho': ['En el campo los huevos los ponían las gallinas, no los conejos. Pero bueno, cada uno con lo suyo. *ruido de mate*', 'Ese conejo es más ligero que Malacara. Y más vendedor.'],
  'Doña Herminia': ['Arriba, en la planta alta, preparé un corral con pasto y zanahorias. Por si alguien trae un conejito.', 'Norma se comió un huevo de chocolate. Ahora está toda pegoteada.'],
  'Don Anselmo': ['Vendo huevos de Pascua. De piedra, pero pintados. No se comen, se miran.', 'Felices Pascuas. Los precios no se enteraron.'],
  'Baltasar, el hechicero': ['En mi época, en Pascuas pintábamos huevos con magia. Los hacíamos cantar. Acá Zak prohibió los huevos que cantan.', 'Extraño el olor a rosca. Acá todo huele a ceniza y a pergamino viejo.'],
  'Ánima': ['¿Pascuas? Me acuerdo de buscar huevos en el patio de mi abuela. Siempre encontraba el más chiquito.', 'Antes de Zak, acá también había conejos. Se fueron todos. Hasta los de chocolate.'],
  'El Mercader del Vacío': ['Un huevo de Pascua... hace siglos que no veo uno. Te lo compraría, pero no me vendas recuerdos.', 'En el vacío no hay Pascuas. Hay vacío. Y alguna oferta.'],
  'La Bruja Pocha': ['Leía el futuro en las cáscaras de los huevos de Pascua. Siempre salía chocolate.', 'Extraño la rosca de mi madre. Tenía crema hasta en el agujero del medio.'],
  'Merlín de Quilmes': ['En Quilmes escondíamos huevos para los nietos. Un año los escondí tan bien que los encontramos en Navidad.', 'Acá el Rey Mago nunca dejó festejar. Decía que los conejos le daban alergia.'],
  'Tía Eulalia': ['Veo... veo un huevo enorme, de chocolate, envuelto en papel brillante. Es un recuerdo, nene. Me hace llorar.', 'Las cartas dicen que afuera es Pascua. Las cartas tienen más suerte que yo.'],
  'Ramiro, el gnomo': ['Los gnomos ayudábamos al Conejo a esconder huevos. Éramos los mejores. Acá no hay ni dónde esconderse.', 'Una vez me escondí adentro de un huevo gigante. Me encontraron en junio.'],
  'Ernesto, alma en pena': ['Me acuerdo de una Pascua con mi vieja. Rosca, mate y la radio. Nunca más tuve una así.', 'Si encontrás un huevo de más, no me lo des. No me entra nada: estoy hueco.'],
  'Truco': ['Antes apostábamos huevos de chocolate. Ahora apostamos almas. Prefiero el chocolate.', '¡Truco! Y felices Pascuas, aunque no se pueda decir.'],
  'Retruco': ['Extraño la rosca. Y el chocolate. Y tener estómago.', '¡Quiero retruco! Y un huevo, si sobra.']
 },
 halloween: {
  'Don Ramón': ['¿Disfrazado? No, nene, esta es mi cara. Bueno, me puse la capa de cuando era joven.', 'En mis tiempos el que se disfrazaba de fantasma usaba la sábana de la abuela. Y la abuela lo corría.'],
  'Clara': ['Me disfracé de bruja. Los chicos dicen que no se nota la diferencia. Les puse un uno.', 'Nada de asustar a los animales, ¿eh? Disfraces sí, petardos no.'],
  'Juli': ['¿Viste mi disfraz? Soy una vampira con wifi. Muerdo y mando audios.', 'Los esqueletos falsos están por todos lados. Uno me guiñó el ojo. Bah, no tiene ojos.'],
  'Beto': ['¡Halloween es cardio! Correr de los fantasmas es el mejor ejercicio.', 'Me disfracé de momia: son vendas de verdad, me lastimé la rodilla corriendo.'],
  'Lola': ['¿Te gusta mi peinado de Novia de Frankenstein? Tardé tres horas. Y un kilo de laca.', 'Te pinto la cara de calavera gratis, corazón. Bueno, no gratis.'],
  'Nico': ['¡Dulce o truco! ...Ah, sos vos. ¡Igual dame un dulce!', 'Me disfracé de calabaza. Pica un poco por dentro.'],
  'Doña Rosa': ['¡Nene! Tengo caramelos para todos los chicos. Y empanadas para los grandes. Y para los fantasmas, si pasan.', 'Abrigate, que los muertos andan sueltos y refresca.'],
  'Tito': ['Se me acabaron los caramelos. Los chicos dijeron «dulce o truco» y me hicieron truco: me vaciaron el almacén.', 'Vendo calabazas. Para tallar o para el puré. No juzgo.'],
  'Rulo': ['Este mes reparto cartas a los esqueletos del cementerio. No firman nunca.', '¿La Parca en la plaza? Yo le dejé la correspondencia en el buzón y salí corriendo.'],
  'Cacho': ['¡Vecino! La intendencia trajo a la Parca para el festejo. Dice que no es un disfraz. Pidió viáticos.', 'Me disfracé de intendente honesto. Nadie me reconoció.'],
  'Mirta': ['¿Viste a la Parca? Dicen que no es un disfraz. No, no, yo no digo nada. Pero no le di la mano.', 'Uno de los esqueletos de cartón se mueve. Yo no dije nada.'],
  'Carmelo': ['Hice pizza con forma de calabaza. Con aceitunas de ojos. Da miedo lo rica que está.', '¡Mamma mia, cuántos fantasmas! Comé algo, que estás pálido. Ah, es el disfraz.'],
  'Facu': ['Me disfracé de bug en producción. Nadie entiende, pero a mí me da terror.', 'Los chicos me pidieron dulces. Les di stickers de mi empresa. No les gustó.'],
  'Sor Inés': ['Halloween... bueno, hijo, mañana es Día de Todos los Santos. Que no se olviden de rezar entre caramelo y caramelo.', 'Los esqueletos del cementerio están más alborotados que nunca. Llevate agua bendita.'],
  'Cabo Funes': ['Operativo Halloween: si ve a alguien robando caramelos, me avisa. Si es un esqueleto, no me avise.', 'Me disfracé de policía. Ah, no, soy policía.'],
  'Don Chiche': ['Esta noche no pesco. Dicen que en la laguna aparece un pescado fantasma.', 'Me disfracé de pescador que pesca. El disfraz más difícil del mundo.'],
  'El Gaucho': ['La luz mala anda suelta en octubre, amigo. Si la ve, no la siga. *ruido de mate*', 'Malacara se disfrazó de caballo. Le queda pintado.'],
  'Doña Herminia': ['A los bichos les puse disfraces. El perro de calabaza, el murciélago... de murciélago.', 'Arriba, en la planta alta, armé un corral con calabazas. Por si alguien trae una que flote.'],
  'Don Anselmo': ['¡Dulce o truco! Dulce: me pagás. Truco: me pagás el doble.', 'Me disfracé de vendedor honesto. No funcionó.'],
  'Baltasar, el hechicero': ['¡Amargo y retruco! Así se dice acá: en la dimensión de Zak no hay dulces. Ni nada dulce.', 'Halloween sí se festeja acá. Es el único día del año en que asustar está bien visto.'],
  'Ánima': ['¡Amargo y retruco! Es lo único que se festeja acá. Me disfracé de alma viva.', 'Afuera regalan dulces. Acá regalan sustos. Yo regalo ambas cosas, pero sin dulces.'],
  'El Mercader del Vacío': ['¡Amargo y retruco! No tengo dulces. Tengo vacío, que es casi lo mismo pero sin azúcar.', 'Este mes vendo máscaras. No, mentira: es mi cara.'],
  'La Bruja Pocha': ['¡Amargo y retruco, querido! Hoy es mi día. Me disfracé de bruja de barrio. O sea, de mí.', 'Leo la borra del café: dice que vas a tener un susto. Probablemente yo.'],
  'Merlín de Quilmes': ['¡Amargo y retruco! En esta dimensión no hay dulces, pero hay disfraces. Yo soy un mago disfrazado de mago.', 'El Rey Mago prohibió todo menos Halloween. Dice que asustar es educativo.'],
  'Tía Eulalia': ['¡Amargo y retruco! Veo... veo un disfraz de calabaza. Y una panza llena de amargura. Típico de acá.', 'Las cartas dicen que esta noche hay sustos. Las cartas también tienen miedo.'],
  'Ramiro, el gnomo': ['¡Amargo y retruco! Me disfracé de enano. Es lo más terrorífico que se me ocurrió.', 'Acá en octubre se festeja de verdad. Los fantasmas somos locales.'],
  'Ernesto, alma en pena': ['¡Amargo y retruco! Este año no me tuve que disfrazar. Vine así.', 'Una vez di un susto tan grande que el colectivo arrancó. Sin mí. Otra vez.'],
  'Truco': ['¡Amargo y retruco! ...¿Retruco? ¡Eso es mío! Bueno, es Halloween: lo presto.', '¡Truco! Y amargo, que acá no hay dulces.'],
  'Retruco': ['¡Amargo y retruco! Por fin una fiesta que lleva mi nombre.', '¡Quiero retruco! Y amargo. Siempre amargo.']
 }
};
// Lo que dice cualquier vecino sin frase propia en esa fecha.
const GENERIC = {
 christmas: ['¡Feliz Navidad! Y que el año que viene sea mejor. O igual, pero con más pan dulce.', 'Ojo con los petardos, que los animales sufren. Estrellitas sí.'],
 easter: ['¡Felices Pascuas! ¿Encontraste algún huevo? Dicen que hay por todos lados.', '¿Viste los moáis? Nadie sabe de dónde salieron.'],
 halloween: ['¡Buuu! ¿Te asusté? No, ¿no?', 'Feliz Halloween. Ojo con la Parca de la plaza: dice que no es un disfraz.']
};
// En Navidad y Pascuas la dimensión de Zak no festeja: sus vecinos solo se acuerdan de cómo era.
const DIM_GENERIC = {
 christmas: ['Acá no se festeja la Navidad. Pero yo me acuerdo de cuando sí.'],
 easter: ['Acá no hay Pascuas. Pero me acuerdo de los huevos pintados, de cuando estaba vivo.'],
 halloween: ['¡Amargo y retruco!']
};
P.eventLines = function (n) {
 const ev = this.eventId; if (!ev || n.event || n.species || n.kind === 'pet' || !n.lines) return null;
 const own = LINES[ev] && LINES[ev][n.name]; if (own) return own;
 if (n.id && /^animal-/.test(n.id)) return null;
 const zone = Z.biomeAt(n.x, n.y);
 if (Z.isZakDimension(zone)) return DIM_GENERIC[ev];
 return zone === 'village' || zone === 'kennel' || zone === 'kennel2' ? GENERIC[ev] : null;
};
const baseTalk = P.talkTo;
P.talkTo = function (n) {
 const p = this.player;
 // Los moáis: el que habla sos vos. Y cada tanto uno es especial.
 if (n.kind === 'moai') {
  const sp = this.specialMoai(), f = this.festive(); p.dir = this.dirOf(n.x - p.x, n.y - p.y);
  let text = '¿Quieres chiclón?';
  if (sp.index === n.moai && f.moai !== sp.block) {
   f.moai = sp.block; this.sound.play('legend'); this.effect(n.x, n.y - 40, 'level', 1, {radius: 26});
   if (Math.random() < .5) { p.coins += MOAI.coins; text += ' *el moái abre la boca y escupe un montón de monedas* (◉ +' + MOAI.coins + ')'; }
   else { this.festiveGain('eggs', 1, n.x, n.y); text += ' *el moái te guiña un ojo y deja caer un huevo de Pascua* (🥚 +1)'; }
   this.emit('progress');
  } else text += ' *el moái no dice nada. Te mira con cara de piedra.*';
  this.startCutscene('talk', {speaker: p.rankName || Z.CHARACTERS.find(c => c.id === p.characterId).name, text, focus: {x: (p.x + n.x) / 2, y: (p.y + n.y) / 2}});
  return;
 }
 // El fantasmita rebelde: el 25 de diciembre y el 1 de enero te desea felices fiestas.
 if (n.kind === 'xghost') {
  const d = Z.eventDate(), m = d.getMonth(), day = d.getDate();
  const special = n.hat === 'xmas' && m === 11 && day === 25 ? '¡Shh! Feliz Navidad... pero bajito, que si me escuchan me cuelgan. ¡Feliz Navidad, de verdad!' : n.hat === 'xmas' && m === 0 && day === 1 ? '¡Shh! ¡Feliz Año Nuevo! Que este sea el año en que alguien le gane a Zak. No le digas que te dije.' : null;
  if (special) { this.startCutscene('talk', {speaker: n.name, text: special, focus: {x: (p.x + n.x) / 2, y: (p.y + n.y) / 2}}); return; }
 }
 const ev = this.eventLines(n);
 if (!ev) return baseTalk.call(this, n);
 const lines = n.lines, linesFor = n.linesFor, said = n.said;
 n.lines = ev; n.linesFor = null; n.said = n.eventSaid || 0;
 try { baseTalk.call(this, n); } finally { n.eventSaid = n.said; n.lines = lines; n.linesFor = linesFor; n.said = said; }
};
const baseHint = P.npcMenuHint;
P.npcMenuHint = function (n) {
 if (n.shop === 'santa') return 'cambia regalos por cosas';
 if (n.shop === 'bunny') return 'cambia huevos por cosas';
 if (n.shop === 'reaper') return this.reaperQuest().ready ? '¡encargo listo!' : 'cambia dulces y almas, y da encargos';
 return baseHint.call(this, n);
};

// Disfraces y gorros de los vecinos: no se guardan, solo se dibujan.
const COSTUMES = {
 'Don Ramón': 'vampire', 'Clara': 'witch', 'Juli': 'vampire', 'Beto': 'mummy', 'Lola': 'bride', 'Nico': 'pumpkin', 'Doña Rosa': 'witch', 'Tito': 'devil',
 'Rulo': 'ghost', 'Cacho': 'devil', 'Mirta': 'cat', 'Carmelo': 'skeleton', 'Facu': 'ghost', 'Cabo Funes': 'skeleton', 'Don Chiche': 'pirate', 'Doña Herminia': 'cat',
 'La Bruja Pocha': 'cat', 'Merlín de Quilmes': 'skeleton', 'Tía Eulalia': 'bride', 'Ramiro, el gnomo': 'pumpkin', 'Baltasar, el hechicero': 'devil'
};
Z.npcLook = function (n) {
 const ev = Z.eventNow(), L = n.look; if (!ev || !L) return null;
 const zone = Z.biomeAt(n.x, n.y), dim = Z.isZakDimension(zone);
 if (dim && ev !== 'halloween') return null;
 if (n.event) return L;
 if (ev === 'christmas' && L.hat !== 'veil') return {...L, hat: null, xmasHat: true};
 if (ev === 'easter') return {...L, bunnyEars: L.hat !== 'veil', basket: !L.rod && !L.laptop && !L.cane};
 if (ev === 'halloween' && COSTUMES[n.name]) return {...L, costume: COSTUMES[n.name], hat: ['witch', 'pirate', 'pumpkin', 'ghost'].includes(COSTUMES[n.name]) ? null : L.hat};
 return null;
};
})();
