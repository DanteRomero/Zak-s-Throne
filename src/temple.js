/* El templo sagrado (v2.70): lo que sigue de la historia después de vencer a Zak.
   Don Ramón cuenta la historia de los tres dioses y te da un mapa y una gema dorada; la gema brilla en Las Entrañas y
   abre una puerta de piedra escondida debajo del Gólem. Del otro lado está el templo: la entrada abajo, el Tritón en el
   medio, Medusa a la derecha y el Centauro a la izquierda, con el altar que abre el portal a La tierra de los dioses.
   Acá van el mapa, las charlas, las llaves y el altar. Los jefes están en temple-bosses.js, las armas en
   temple-weapons.js y los dibujos en temple-art.js.
   Lo que conseguís se guarda en questFlags con el prefijo `story_` (las partidas de antes lo aceptan sin cambios) y
   todo lo del mapa se agrega al final, con ids propios: no mueve nada de lo que recuerdan los guardados. */
(function () {
'use strict';
const Z = window.Zak, P = Z.Game.prototype;
const CPS = Z.CUTSCENE_CPS || 32;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- Las medidas ---------- */
// En el hueco de abajo a la derecha del mapa, aislado de todo. El fondo queda en 3180 × 4900 píxeles, por debajo del
// tope de los navegadores de celular.
const TEMPLE = Z.TEMPLE = {
 view: {x: 760, y: 3742, w: 1632, h: 1150},
 left: {x: 790, y: 3806, w: 496, h: 530}, mid: {x: 1326, y: 3806, w: 508, h: 530}, right: {x: 1874, y: 3806, w: 496, h: 530},
 stairs: {x: 1536, y: 4336, w: 88, h: 68}, entry: {x: 1370, y: 4404, w: 420, h: 440},
 doorLeft: {x: 1286, y: 4034, w: 40, h: 68}, doorRight: {x: 1834, y: 4034, w: 40, h: 68},
 plaza: {x: 1580, y: 4070}, statues: {x: 2122, y: 4066}, altar: {x: 1038, y: 4010},
 gate: {x: 1556, y: 4818, w: 48, h: 26}, inside: {x: 1580, y: 4796}
};
// La puerta escondida, justo debajo del Gólem, en la pared del fondo de Las Entrañas.
const SECRET = Z.TEMPLE_SECRET = {x: 1830, y: 2470, w: 40, h: 12, cx: 1850, cy: 2452};
const FLAGS = Z.TEMPLE_FLAGS = {
 map: 'story_temple_map', secret: 'story_temple_secret', scale: 'story_key_scale', rattle: 'story_key_rattle', hoof: 'story_key_hoof',
 right: 'story_door_right', left: 'story_door_left', portal: 'story_temple_portal',
 triton: 'story_met_triton', medusa: 'story_met_medusa', centaur: 'story_met_centaur'
};
// Cosas de la historia: no se venden, no se gastan y no te las pueden robar.
Z.TEMPLE_ITEMS = [
 {flag: FLAGS.map, icon: '🗺', name: 'Mapa de Don Ramón', detail: 'Marca una puerta en la mina más baja, justo debajo del Gólem.'},
 {flag: FLAGS.map, icon: '💎', name: 'Gema dorada', detail: 'Brilla cuando hay algo escondido cerca.'},
 {flag: FLAGS.scale, icon: '🐟', name: 'Escama real', detail: 'Se la sacaste al Tritón. Abre la puerta derecha del templo.'},
 {flag: FLAGS.rattle, icon: '🐍', name: 'Cascabel de Medusa', detail: 'Abre la puerta izquierda del templo.'},
 {flag: FLAGS.hoof, icon: '🐎', name: 'Pezuña de Centauro', detail: 'Despierta el altar de la última sala.'}
];

const within = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
const ROOMS = {temple: 'El templo sagrado', templemid: 'La sala de las aguas', templeright: 'La sala de las estatuas', templeleft: 'La sala del altar'};
Z.isTemple = biome => Object.hasOwn(ROOMS, biome || '');
const baseBiome = Z.biomeAt;
Z.biomeAt = function (x, y) {
 if (!within(TEMPLE.view, x, y)) return baseBiome(x, y);
 if (y >= 4370) return 'temple';
 return x < 1306 ? 'templeleft' : x >= 1854 ? 'templeright' : 'templemid';
};
Z.WORLD_HEIGHT = Math.max(Z.WORLD_HEIGHT, 4900);
Object.assign(Z.BIOME_NAMES, ROOMS);
Z.ENCLOSED_ZONES.temple = TEMPLE.view;
Object.keys(ROOMS).forEach(id => { Z.VIEW_ZONES[id] = 'temple'; });
// Siempre hay luz: ni noche, ni clima, ni antorcha.
const baseIndoors = Z.isIndoors;
Z.isIndoors = biome => Z.isTemple(biome) || (baseIndoors ? baseIndoors(biome) : false);

/* ---------- El mapa ---------- */
// Esquinas cortadas en escalones: lo que se ve como piedra también frena.
const STEP = 13, STEPS = 4;
function cutCorners(r, cut) {
 const out = [];
 for (let k = 0; k < STEPS; k++) {
  const w = cut - k * STEP; if (w <= 0) break;
  out.push({x: r.x, y: r.y + k * STEP, w, h: STEP}, {x: r.x + r.w - w, y: r.y + k * STEP, w, h: STEP},
   {x: r.x, y: r.y + r.h - (k + 1) * STEP, w, h: STEP}, {x: r.x + r.w - w, y: r.y + r.h - (k + 1) * STEP, w, h: STEP});
 }
 return out;
}
const CUTS = TEMPLE.cuts = [...['left', 'mid', 'right'].flatMap(k => cutCorners(TEMPLE[k], 52)), ...cutCorners(TEMPLE.entry, 52)];
// Agua cristalina: se puede caminar por encima, es bajita.
const WATER = TEMPLE.water = [
 [[1500, 3806], [1468, 3806], [1440, 3880], [1392, 3930], [1360, 4034], [1326, 4034], [1326, 3900], [1380, 3806]],
 [[1660, 3806], [1692, 3806], [1720, 3880], [1768, 3930], [1800, 4034], [1834, 4034], [1834, 3900], [1780, 3806]],
 [[1326, 4102], [1362, 4102], [1400, 4200], [1470, 4262], [1536, 4296], [1536, 4336], [1430, 4336], [1326, 4250]],
 [[1834, 4102], [1798, 4102], [1760, 4200], [1690, 4262], [1624, 4296], [1624, 4336], [1730, 4336], [1834, 4250]],
 [[842, 3806], [920, 3806], [900, 3880], [858, 3940], [850, 4010], [790, 4030], [790, 3858]],
 [[790, 4140], [840, 4160], [870, 4236], [960, 4276], [1010, 4336], [842, 4336], [790, 4290]],
 [[1200, 3806], [1270, 3806], [1286, 3850], [1286, 3960], [1250, 3940], [1226, 3880]],
 [[2240, 3806], [2326, 3806], [2370, 3858], [2370, 4040], [2320, 4010], [2300, 3910], [2250, 3870]],
 [[1874, 4150], [1916, 4180], [1940, 4250], [2000, 4290], [2020, 4336], [1926, 4336], [1874, 4290]],
 [[2370, 4120], [2330, 4160], [2310, 4240], [2240, 4290], [2230, 4336], [2318, 4336], [2370, 4284]],
 [[1422, 4404], [1496, 4404], [1500, 4480], [1532, 4560], [1532, 4600], [1480, 4580], [1420, 4520], [1370, 4500], [1370, 4456]],
 [[1738, 4404], [1664, 4404], [1660, 4480], [1628, 4560], [1628, 4600], [1680, 4580], [1740, 4520], [1790, 4500], [1790, 4456]],
 [[1440, 4660], [1488, 4660], [1500, 4740], [1496, 4844], [1422, 4844], [1410, 4760]],
 [[1720, 4660], [1672, 4660], [1660, 4740], [1664, 4844], [1738, 4844], [1750, 4760]]
];
Z.onTempleWater = (x, y) => WATER.some(poly => {
 let inside = false;
 for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, ay] = poly[i], [bx, by] = poly[j]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside; }
 return inside;
});
// Donde las puertas y el camino del medio tienen que quedar libres de agua se pinta piedra encima (temple-art.js).
const baseWorld = Z.createWorld;
Z.createWorld = function () {
 const world = baseWorld.apply(this, arguments), T = TEMPLE; let serial = 0;
 world.height = Math.max(world.height, Z.WORLD_HEIGHT);
 const object = (type, x, y, w, h, solid = true, extra = {}) => { const o = {id: 'temple-' + serial++, type, x, y, w, h, solid, ...extra}; world.objects.push(o); return o; };
 world.zones.push({id: 'temple', ...T.view, name: ROOMS.temple});
 // Paredes invisibles: la piedra la pinta el fondo.
 const wall = (x, y, w, h) => object('twall', x, y, w, h), B = 30;
 for (const k of ['left', 'mid', 'right']) wall(T[k].x - B, T[k].y - 64, T[k].w + B * 2, 64);
 for (const k of ['left', 'right']) wall(T[k].x - B, T[k].y + T[k].h, T[k].w + B * 2, B);
 wall(T.left.x - B, T.left.y, B, T.left.h); wall(T.right.x + T.right.w, T.right.y, B, T.right.h);
 for (const d of [T.doorLeft, T.doorRight]) { wall(d.x, T.mid.y, d.w, d.y - T.mid.y); wall(d.x, d.y + d.h, d.w, T.mid.y + T.mid.h - d.y - d.h); }
 wall(T.mid.x - 40, T.mid.y + T.mid.h, T.stairs.x - T.mid.x + 40, T.stairs.h); wall(T.stairs.x + T.stairs.w, T.mid.y + T.mid.h, T.mid.x + T.mid.w + 40 - T.stairs.x - T.stairs.w, T.stairs.h);
 wall(T.entry.x - B, T.entry.y, B, T.entry.h + B); wall(T.entry.x + T.entry.w, T.entry.y, B, T.entry.h + B); wall(T.entry.x, T.entry.y + T.entry.h, T.entry.w, B);
 for (const c of CUTS) wall(c.x, c.y, c.w, c.h);
 // Columnas con fuego, contra los bordes: el centro de cada sala queda libre para pelear.
 const column = (x, y, extra = {}) => object('tcolumn', x - 10, y - 8, 20, 12, true, extra);
 [[1400, 3900], [1760, 3900], [1400, 4260], [1760, 4260]].forEach(([x, y]) => column(x, y));
 [[862, 3890], [1214, 3890], [862, 4252], [1214, 4252]].forEach(([x, y]) => column(x, y));
 [[1946, 3890], [2298, 3890], [1946, 4252], [2298, 4252]].forEach(([x, y]) => column(x, y, {dim: true}));
 [[1516, 4470], [1644, 4470], [1516, 4640], [1644, 4640], [1516, 4800], [1644, 4800]].forEach(([x, y]) => column(x, y));
 // Cristales sueltos, para mirar.
 const crystal = (x, y, variant = 0) => object('tcrystal', x - 7, y - 6, 14, 8, true, {variant, low: true});
 [[1352, 4060, 0], [1372, 4300, 1], [1790, 4300, 0], [1350, 3966, 1], [1812, 3966, 0], [820, 4080, 0], [1260, 4020, 1], [822, 4216, 1], [1262, 4216, 0], [1072, 3826, 0], [2340, 4080, 1], [1900, 3966, 1], [1896, 4216, 0], [2346, 4216, 1], [1396, 4612, 0], [1764, 4612, 1], [1394, 4742, 1], [1766, 4742, 0]]
  .forEach(([x, y, v]) => crystal(x, y, v));
 // La sala de Medusa: todos los que entraron antes, convertidos en piedra.
 [[1934, 3990], [1990, 3944], [2060, 3880], [2184, 3880], [2256, 3944], [2316, 4064], [1934, 4130], [1996, 4206], [2068, 4262], [2176, 4262], [2250, 4206], [2122, 3846], [2122, 4304]]
  .forEach(([x, y], k) => object('tstatue', x - 8, y - 6, 16, 9, true, {variant: k}));
 // Las dos puertas con llave y las paredes de agua del Tritón.
 const doors = world.templeDoors = {
  left: object('tdoor', T.doorLeft.x + 6, T.doorLeft.y, 28, T.doorLeft.h, false, {side: 'left', label: 'Puerta con un cascabel tallado'}),
  right: object('tdoor', T.doorRight.x + 6, T.doorRight.y, 28, T.doorRight.h, false, {side: 'right', label: 'Puerta con una escama tallada'}),
  water: [object('twaterwall', T.mid.x, T.doorLeft.y - 2, 10, T.doorLeft.h + 4, false, {vertical: true}), object('twaterwall', T.mid.x + T.mid.w - 10, T.doorRight.y - 2, 10, T.doorRight.h + 4, false, {vertical: true}),
   object('twaterwall', T.stairs.x - 4, T.mid.y + T.mid.h - 6, T.stairs.w + 8, 10, false, {})]
 };
 doors.altar = object('taltar', T.altar.x - 26, T.altar.y - 18, 52, 36, false, {label: 'El altar circular'});
 object('stairs', T.gate.x, T.gate.y, T.gate.w, T.gate.h, false, {dir: 'out', door: true, temple: true, to: 'cave3', arrive: {x: SECRET.cx, y: SECRET.cy - 6}, label: 'Volver a Las Entrañas'});
 doors.secret = object('tsecret', SECRET.x, SECRET.y, SECRET.w, SECRET.h, false, {label: 'Entrar al templo sagrado'});
 // Los jefes: uno por sala.
 world.enemySpawns.push({id: 'temple-triton', type: 'triton', x: T.plaza.x, y: T.plaza.y - 70}, {id: 'temple-medusa', type: 'medusa', x: T.statues.x, y: T.statues.y}, {id: 'temple-centaur', type: 'centaur', x: T.altar.x, y: T.altar.y + 46});
 return world;
};

// Puertas, altar y la puerta escondida: se usan con E.
const baseNearby = Z.nearbyInteractable;
Z.nearbyInteractable = function (world, x, y, maxDistance = 46, player = null) {
 const found = baseNearby.apply(this, arguments), d = world.templeDoors;
 if (found || !d) return found;
 const list = y < 3000 ? (d.secret.open ? [d.secret] : []) : [...(d.left.open ? [] : [d.left]), ...(d.right.open ? [] : [d.right]), d.altar];
 let best = null, gap = Math.min(maxDistance, y < 3000 ? 44 : 24);
 for (const o of list) { const n = Math.hypot(x - clamp(x, o.x, o.x + o.w), y - clamp(y, o.y, o.y + o.h)); if (n < gap) { best = o; gap = n; } }
 return best;
};

/* ---------- Escenas ---------- */
const heroName = game => (Z.CHARACTERS.find(c => c.id === game.player.characterId) || Z.CHARACTERS[0]).name;
// Arma una charla: cada línea espera a que el jugador siga. `run` agrega algo en ese momento y `pause`, un silencio antes.
function talkSteps(lines, end, start = .6) {
 const steps = []; let at = start;
 for (const l of lines) {
  if (l.pause) { steps.push({at, run(s) { s.line = null; if (l.before) l.before.call(this, s); }}); at += l.pause; }
  const text = l.text;
  steps.push({at, skip: true, run(s) {
   const words = typeof text === 'function' ? text(this) : text;
   this.say(s, l.who === 'hero' ? heroName(this) : l.who, words); s.line.wait = true; if (l.voice) s.line.voice = l.voice;
   if (l.run) l.run.call(this, s);
  }});
  at += (typeof text === 'function' ? 60 : text.length) / CPS + .6;
 }
 steps.push({at, skip: true, run: end}); return steps;
}
const RAMON = 'Don Ramón';
Z.SCENES.ramonGods = {steps: talkSteps([
 {who: RAMON, text: 'Así que le ganaste… y volviste acá, como todos. Quedate un minuto. Hay algo que hace años que no le cuento a nadie.'},
 {who: RAMON, text: 'Yo también me enfrenté a Zak, hace muchísimo. Y me pasó lo mismo que a vos: solo serví para entretenerlo un rato.'},
 {who: RAMON, text: 'Pero no me quedé de brazos cruzados. Estuve años investigándolo, y creo que hay una forma de vencerlo.'},
 {who: RAMON, text: 'El problema es que ya pasaron demasiados años. Este cuerpo envejeció, y no puede hacerle frente a Zak.'},
 {who: 'hero', text: 'Me interesa saber lo que descubriste. Contame todo: lo que vos empezaste, lo termino yo.'},
 {who: RAMON, text: 'Je… Esperaba que dijeras eso. Mirá: en la dimensión de Zak encontré libros con la historia de este mundo.'},
 {who: RAMON, text: 'Dicen que acá rigen tres dioses, y que entre los tres representan el todo del mundo.'},
 {who: RAMON, text: 'Mera, la diosa de la vida. También la llaman diosa del amor, de la prosperidad, y de otras formas.', run(s) { s.god = {id: 'mera', at: s.t}; this.sound.play('rune'); }},
 {who: RAMON, text: 'Laro, el dios de la codicia, de la lujuria, de la gula, del deseo… entre otras formas.', run(s) { s.god = {id: 'laro', at: s.t}; this.sound.play('rune'); }},
 {who: RAMON, text: 'Y por último…', pause: 1.1, before(s) { s.god = null; s.dark = s.t; }, run(s) { s.line.quiet = false; }},
 {who: RAMON, text: 'Zaktral. El dios de la muerte, del caos, de la desesperanza, de la locura… y de otras cosas.', pause: 2.2, before() { this.sound.play('telegraph'); this.shake(2, 1.6); },
  run(s) { s.god = {id: 'zaktral', at: s.t}; this.sound.play('thunder'); this.shake(6, .6); s.flashAt = s.t; s.flashColor = '130,50,220'; }},
 {who: RAMON, text: 'Estos seres son inmortales. Y se dice que a este último lo desterraron de su tierra los otros dos.'},
 {who: RAMON, text: 'La razón no se conoce. Se cree que su poder era tan grande que, si seguía nutriéndose, iba a terminar con todo.'},
 {who: RAMON, text: 'Porque lo que sí se sabía es que no le gustaba compartir el reinado.'},
 {who: RAMON, text: 'Lo mandaron a una dimensión que se llama La tierra del olvido. Ahí no hay poder: son todos seres débiles, y te saca toda la vitalidad y la fuerza.'},
 {who: RAMON, text: 'Pero Zaktral era tan poderoso que no alcanzó. Le sacó bastante poder, y con lo que le quedó le bastó para crear su propia dimensión, de caos y tristeza.'},
 {who: RAMON, text: 'Ya recuperó casi todo su poder. Y sigue creciendo, muy lentamente.'},
 {who: RAMON, text: 'Creo que ya es obvio de quién estamos hablando…', pause: .9, before(s) { s.dark = null; }},
 {who: 'hero', text: 'Zak.'},
 {who: RAMON, text: 'Solo sé esto. Parece una historia mitológica o de ciencia ficción, pero a uno de esos dioses ya lo vimos…', run(s) { s.god = null; }},
 {who: RAMON, text: 'Estuve buscando la forma de poder ir a ese mundo de dioses, y creo tener algo.'},
 {who: RAMON, text: 'Tomá. Vas a tener que confiar en que mis teorías sean verdaderas.', run(s) { s.gift = s.t; this.questFlags[FLAGS.map] = true; this.sound.play('legend'); }},
 {who: RAMON, text: 'El mapa marca una puerta en la mina más baja. Cuando llegues ahí, fijate en la gema. Suerte: el resto creo que lo podés encontrar vos.'}
], function () {
 this.questFlags[FLAGS.map] = true; this.endCutscene(); this.checkQuests();
 this.emit('toast', {message: '🗺 Don Ramón te dio un mapa y 💎 una gema dorada. Están en la bolsa (B).'}); this.emit('progress');
}), tick(s) {
 // Hasta que cuenta de los dioses, el jugador y Don Ramón se miran.
 const n = this.world.npcs.find(m => m.id === 'neighbor-0'), p = this.player; if (!n) return;
 p.dir = this.dirOf(n.x - p.x, n.y - p.y); n.dir = this.dirOf(p.x - n.x, p.y - n.y); n.moving = false;
}};

// La puerta escondida: la gema sube, la mina tiembla y la piedra se corre.
const DOOR_SCENE = Z.TEMPLE_DOOR_SCENE = {beam: 1.5, open: 2.6, end: 5.2};
Z.SCENES.templeDoor = {steps: [
 {at: 0, run(s) { this.questFlags[FLAGS.secret] = true; s.focus = {x: SECRET.cx, y: SECRET.cy - 20}; this.player.dir = 'down'; this.sound.play('rune'); this.shake(3, 1.4); }},
 {at: .7, run() { this.sound.play('crumble'); this.shake(4, 1.2); }},
 {at: DOOR_SCENE.beam, skip: true, run(s) { this.sound.play('legend'); s.flashAt = s.t; s.flashColor = '255,214,110'; }},
 {at: DOOR_SCENE.open, skip: true, run() { this.sound.play('slam'); this.shake(7, 1.6); for (let k = 0; k < 6; k++) this.effect(SECRET.x + k * 8, SECRET.y + 8, 'dust', .9); }},
 {at: 3.5, run() { this.sound.play('crumble'); for (let k = 0; k < 4; k++) this.effect(SECRET.x + 4 + k * 11, SECRET.y + 8, 'poof', .7, {seed: k * 5}); }},
 {at: DOOR_SCENE.end, skip: true, run() { this.endCutscene(); this.syncTemple(); this.checkQuests(); this.emit('toast', {message: 'Se abrió una puerta de piedra escondida. Entrá con E.'}); }}
]};

// El Tritón te corta el paso y levanta las paredes de agua.
Z.SCENES.tritonIntro = {steps: talkSteps([
 {who: 'Tritón', text: '¡Alto! ¿Qué querés acá? ¿Y cómo entraste?'},
 {who: 'hero', text: 'Vine con intenciones de ir al mundo de los dioses.'},
 {who: 'Tritón', text: 'JA, JA… ¿Vos? ¿Al mundo de los dioses? Dale, no me hagas reír. Andate por donde viniste.'},
 {who: 'hero', text: 'No me pienso ir.'},
 {who: 'Tritón', text: 'Entonces acá termina tu vida.', run(s) { s.walls = s.t; this.sound.play('splash'); this.sound.play('wave'); this.shake(5, .8); }}
], function () { this.endCutscene(); this.startTritonFight(); }), tick(s) { const e = this.templeBoss('triton'); if (e) { s.focus = {x: (e.x + this.player.x) / 2, y: (e.y + this.player.y) / 2 - 14}; faceOff(this, e); } }};
Z.SCENES.medusaIntro = {steps: talkSteps([{who: 'Medusa', text: 'No debiste entrar…'}], function () { this.endCutscene(); }, 1.5), tick(s) {
 const e = this.templeBoss('medusa'); if (!e) return; e.emerge = Math.min(1, s.t / 1.1); s.focus = {x: e.x, y: e.y - 20}; faceOff(this, e);
}};
Z.SCENES.centaurIntro = {steps: talkSteps([
 {who: 'Centauro', text: 'Fuera…'},
 {who: 'hero', text: game => game.player.characterId === 'mer' ? 'Estoy cansada de que me echen.' : 'Estoy cansado de que me echen.'}
], function () { this.endCutscene(); }, .9), tick(s) { const e = this.templeBoss('centaur'); if (e) { s.focus = {x: (e.x + this.player.x) / 2, y: (e.y + this.player.y) / 2 - 14}; faceOff(this, e); } }};
function faceOff(game, e) { const p = game.player; p.dir = game.dirOf(e.x - p.x, e.y - p.y); e.dir = game.dirOf(p.x - e.x, p.y - e.y); if (Math.abs(p.x - e.x) > 4) e.faceLeft = p.x < e.x; e.moving = false; }

// El altar: las tres reliquias y la gema suben, giran y abren el portal celeste.
const PORTAL_SCENE = Z.TEMPLE_PORTAL_SCENE = {rise: .4, spin: 2, burst: 3.6, open: 4.1, end: 6};
Z.SCENES.godsPortal = {steps: [
 {at: 0, run(s) { this.questFlags[FLAGS.portal] = true; s.focus = {x: TEMPLE.altar.x, y: TEMPLE.altar.y - 26}; this.sound.play('telegraph'); }},
 ...[.4, .7, 1, 1.3].map(at => ({at, run() { this.sound.play('pickup'); }})),
 {at: PORTAL_SCENE.spin, skip: true, run() { this.sound.play('roar'); this.shake(3, 1.6); }},
 {at: PORTAL_SCENE.burst, skip: true, run(s) { this.sound.play('slam'); this.sound.play('legend'); this.shake(10, .8); s.flashAt = s.t; s.flashColor = '214,246,255'; this.effect(TEMPLE.altar.x, TEMPLE.altar.y, 'wave', .9, {radius: 170}); }},
 {at: PORTAL_SCENE.open, run() { this.sound.play('portal'); }},
 {at: 4.9, skip: true, run(s) { this.say(s, '', 'El portal a La tierra de los dioses está abierto.'); s.line.wait = true; }},
 {at: 7.2, skip: true, run() { this.endCutscene(); this.syncTemple(); this.checkQuests(); }}
]};

/* ---------- Lo que pasa en cada cuadro ---------- */
const KEYS = {right: FLAGS.scale, left: FLAGS.rattle};
Object.assign(P, {
 templeFlag(id) { return !!this.questFlags[FLAGS[id]]; },
 templeBoss(type) { return (this.enemies || []).find(e => e.type === type && !e.summoned) || null; },
 // Las puertas, el altar y la entrada escondida siguen lo que dice la partida.
 syncTemple() {
  const d = this.world && this.world.templeDoors; if (!d) return;
  d.left.open = this.templeFlag('left'); d.right.open = this.templeFlag('right'); d.left.solid = !d.left.open; d.right.solid = !d.right.open;
  d.secret.open = this.templeFlag('secret'); d.altar.open = this.templeFlag('portal');
  d.left.hasKey = this.templeFlag('rattle'); d.right.hasKey = this.templeFlag('scale');
  const up = !!this.tritonFight; for (const w of d.water) w.solid = w.up = up;
 },
 startTritonFight() { const e = this.templeBoss('triton'); if (!e || e.dead) return; this.tritonFight = true; e.alert = true; this.syncTemple(); this.emit('boss', {name: Z.ENEMY_TYPES.triton.name}); },
 // Al terminar la pelea (le ganaste, te tumbó o te fuiste) el agua baja.
 endTritonFight(reset) {
  this.tritonFight = false; this.flood = 0; this.syncTemple();
  const e = this.templeBoss('triton'); if (reset && e && !e.dead) Object.assign(e, this.makeEnemy({id: e.id, type: e.type, x: e.homeX, y: e.homeY}));
 },
 useTempleDoor(o) {
  if (o.open) return false;
  if (!this.questFlags[KEYS[o.side]]) {
   this.sound.play('block'); this.emit('toast', {message: o.side === 'right' ? 'La puerta no se mueve. Tiene tallada una escama: falta algo con esa forma.' : 'La puerta no se mueve. Tiene tallado un cascabel: falta algo con esa forma.'}); return false;
  }
  if (this.tritonFight) { this.emit('toast', {message: 'La pared de agua no te deja llegar a la puerta.'}); return false; }
  this.questFlags[FLAGS[o.side]] = true; this.syncTemple(); this.sound.play('slam'); this.sound.play('door'); this.shake(5, .6); o.openedAt = this.time;
  for (let k = 0; k < 5; k++) this.effect(o.x + 14, o.y + 10 + k * 12, 'dust', .8);
  this.emit('toast', {message: o.side === 'right' ? '🐟 La Escama real encaja en la piedra: la puerta se abre. La escama vuelve a tu bolsa.' : '🐍 El Cascabel de Medusa suena solo: la puerta se abre. El cascabel vuelve a tu bolsa.'});
  this.emit('progress'); return true;
 },
 useGodsAltar() {
  if (this.templeFlag('portal')) { this.emit('toast', {message: 'El portal celeste a La tierra de los dioses está abierto, pero una fuerza no te deja cruzar. Todavía no.'}); this.sound.play('portal'); return false; }
  const guard = this.templeBoss('centaur');
  if (!this.templeFlag('hoof')) { this.emit('toast', {message: guard && !guard.dead ? 'El Centauro custodia el altar.' : 'El altar tiene un hueco con forma de pezuña. Falta algo.', error: true}); return false; }
  if (guard && !guard.dead && guard.alert) { this.emit('toast', {message: 'Con el Centauro encima no podés usar el altar.', error: true}); return false; }
  this.startCutscene('godsPortal'); return true;
 },
 // Cuánto brilla la gema: nada fuera de Las Entrañas, y cada vez más al acercarse a la puerta.
 gemGlow() {
  if (!this.player || this.biome !== 'cave3' || !this.templeFlag('map') || this.templeFlag('secret')) return 0;
  return clamp(1 - Math.hypot(this.player.x - SECRET.cx, this.player.y - SECRET.cy) / 620, .18, 1);
 },
 updateTemple(dt) {
  const p = this.player;
  if (this.templeWorld !== this.world) { this.templeWorld = this.world; this.tritonFight = false; this.flood = 0; this.gemNotice = false; this.templeWaves = []; this.pendingDecap = null; this.centaurSpirit = null; }
  // En Las Entrañas, con la gema: brilla, la mina tiembla y, al llegar, se abre la puerta.
  const glow = this.gemGlow();
  if (glow > 0) {
   if (!this.gemNotice) { this.gemNotice = true; this.sound.play('rune'); this.emit('toast', {message: '💎 La gema dorada empezó a brillar. Más brilla cuanto más cerca estás de algo.'}); }
   const near = Math.hypot(p.x - SECRET.cx, p.y - SECRET.cy);
   if (near < 150) { this.gemQuake = (this.gemQuake || 0) - dt; if (this.gemQuake <= 0) { this.gemQuake = .9; this.shake(near < 90 ? 3 : 1.5, .7); this.sound.play('crumble'); } }
   if (near < 46 && !(p.grabbed > 0) && !(p.stunned > 0)) { this.startCutscene('templeDoor'); return; }
  } else if (this.biome !== 'cave3') this.gemNotice = false;
  const triton = this.templeBoss('triton'), m = TEMPLE.mid;
  if (this.biome === 'templemid') {
   // Ya entró del todo: lejos de las puertas, para que el agua no lo encierre en el medio.
   const inside = p.x > m.x + 22 && p.x < m.x + m.w - 22 && p.y < m.y + m.h - 22;
   if (triton && !triton.dead && inside && !this.tritonFight) {
    if (!this.templeFlag('triton')) { this.questFlags[FLAGS.triton] = true; this.syncTemple(); this.startCutscene('tritonIntro'); return; }
    this.startTritonFight(); this.sound.play('splash');
   }
   if (this.tritonFight && (!triton || triton.dead)) this.endTritonFight(false);
  } else if (this.tritonFight) this.endTritonFight(true);
  this.syncTemple();
 }
});
Z.UPDATERS = Z.UPDATERS || []; Z.UPDATERS.push(function (dt) { this.updateTemple(dt); });

const baseInteract = P.interact, baseAction = P.nearbyAction;
P.interact = function () {
 if (this.state === 'playing' && !this.cutscene && !this.player.fishing) {
  const item = Z.nearbyInteractable(this.world, this.player.x, this.player.y, 46, this.player);
  if (item && item.type === 'tdoor') { this.useTempleDoor(item); return; }
  if (item && item.type === 'taltar') { this.useGodsAltar(); return; }
  if (item && item.type === 'tsecret') { this.takeStairs({dir: 'in', door: true, arrive: TEMPLE.inside}); return; }
 }
 return baseInteract.apply(this, arguments);
};
P.nearbyAction = function () {
 const r = baseAction.apply(this, arguments), o = r && r.item; if (!o) return r;
 if (o.type === 'tdoor') r.label = this.questFlags[KEYS[o.side]] ? (o.side === 'right' ? 'Abrir la puerta con la Escama real 🐟' : 'Abrir la puerta con el Cascabel de Medusa 🐍') : o.label + ' · está cerrada';
 if (o.type === 'taltar') r.label = this.templeFlag('portal') ? 'Portal a La tierra de los dioses' : this.templeFlag('hoof') ? 'Abrir el portal a La tierra de los dioses' : 'El altar circular · falta algo';
 return r;
};

// Don Ramón: después de vencer a Zak tiene algo para contarte. Más adelante, te recuerda adónde ir.
const HINTS = [
 [g => !g.templeFlag('secret'), 'La mina más baja, justo debajo del Gólem. Llevá la gema: cuando brille fuerte, es ahí.'],
 [g => !g.questFlags.defeat_triton, '¿Un templo lleno de luz, abajo de todo? Entonces los libros no mentían. Andá con cuidado: alguien lo tiene que estar cuidando.'],
 [g => !g.questFlags.defeat_medusa, 'Una escama que abre puertas… Ojo con la que sigue: de una mujer que convierte a la gente en piedra se habla en todos los libros.'],
 [g => !g.questFlags.defeat_centaur, '¿Le cortaste la cabeza? Qué bárbaro. Queda la otra puerta, la de la izquierda.'],
 [g => !g.templeFlag('portal'), 'Si el altar es redondo, es el que buscaba. Dejá que las reliquias hagan lo suyo.'],
 [() => true, 'Así que el portal se abrió y es celeste… Ahora falta encontrar la forma de cruzarlo. Dejame volver a los libros.']
];
const baseTalk = P.talkTo;
P.talkTo = function (n) {
 if (n && n.id === 'neighbor-0' && this.questFlags.defeat_zak) {
  const p = this.player;
  if (!this.templeFlag('map')) { this.startCutscene('ramonGods', {focus: {x: (p.x + n.x) / 2, y: (p.y + n.y) / 2 - 10}}); return; }
  this.ramonTurn = (this.ramonTurn || 0) + 1;
  // Una vez sí y una no: también sigue contando lo suyo.
  if (this.ramonTurn % 2 === 1) {
   p.dir = this.dirOf(n.x - p.x, n.y - p.y); n.dir = this.dirOf(p.x - n.x, p.y - n.y); n.moving = false; n.wait = Math.max(n.wait || 0, 2.5);
   this.startCutscene('talk', {speaker: n.name, text: HINTS.find(([when]) => when(this))[1], focus: {x: (p.x + n.x) / 2, y: (p.y + n.y) / 2}, menu: this.npcHasMenu(n) ? n : null}); return;
  }
 }
 return baseTalk.apply(this, arguments);
};
// Un signo sobre Don Ramón mientras tenga algo importante para contar.
Z.ramonCalls = game => !!(game.questFlags && game.questFlags.defeat_zak && !game.templeFlag('map'));

// Al quedar noqueado o empezar otra partida, nada de la pelea sigue.
const baseKnockout = P.knockout, baseNew = P.newGame, baseRestore = P.restore;
const clear = game => { game.templeWaves = []; game.flood = 0; game.pendingDecap = null; game.centaurSpirit = null; game.beam = null; const p = game.player; if (p) { p.piranhas = null; p.petrified = 0; p.shove = null; } };
P.knockout = function () { const r = baseKnockout.apply(this, arguments); this.tritonFight = false; clear(this); this.syncTemple(); return r; };
P.newGame = function () { const r = baseNew.apply(this, arguments); this.tritonFight = false; this.ramonTurn = 0; clear(this); this.syncTemple(); return r; };
P.restore = function () { const r = baseRestore.apply(this, arguments); this.tritonFight = false; this.ramonTurn = 0; clear(this); this.syncTemple(); return r; };

/* ---------- La bolsa: las reliquias y el mapa ---------- */
const UI = Z.UI = Z.UI || {};
function showMap(game) {
 const {el, openModal, paragraph, showBag} = Z.UI;
 openModal('Mapa de Don Ramón', 'DIBUJADO A MANO', parent => {
  const canvas = el('canvas', 'temple-map'); canvas.width = 320; canvas.height = 220; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Mapa: de la Cueva del Eco a Las Entrañas, con una cruz justo debajo del Gólem');
  if (Z.drawTempleMap) Z.drawTempleMap(canvas, game); canvas.style.cssText = 'display:block;width:min(100%,640px);margin:0 auto;image-rendering:pixelated'; parent.append(canvas);
  paragraph(parent, game.templeFlag('secret') ? 'La cruz está donde encontraste la puerta de piedra.' : 'Abajo de todo, en la mina más baja, hay una cruz justo debajo del Gólem. Al costado dice: «La gema sabe».');
 }, () => showBag());
}
UI.showTempleMap = showMap;
UI.bagSections = [...(UI.bagSections || []), parent => {
 const game = window.zakGame, {el, button} = Z.UI; if (!game || !game.templeFlag || !Z.TEMPLE_ITEMS.some(i => game.questFlags[i.flag])) return;
 parent.append(el('h3', 'sheet-heading', 'Reliquias de los dioses')); const grid = el('div', 'bag-grid');
 Z.TEMPLE_ITEMS.forEach((item, k) => {
  const has = !!game.questFlags[item.flag], card = el('div', 'bag-item' + (has ? '' : ' locked')), head = el('div', 'bag-item-head');
  head.append(el('span', 'bag-item-icon', has ? item.icon : '❔'), el('strong', '', has ? item.name : '???')); card.append(head, el('small', '', has ? item.detail : 'Todavía no la encontraste.'));
  if (has && k === 0) { const acts = el('div', 'bag-actions'); acts.append(button('Ver el mapa', () => showMap(game), 'shop-buy')); card.append(acts); }
  grid.append(card);
 });
 parent.append(grid);
}];
// Los efectos que dejan los jefes del templo, arriba a la izquierda.
UI.statusTags = [...(UI.statusTags || []), tags => {
 const game = window.zakGame, p = game && game.player; if (!p) return;
 if (p.piranhas) tags.push('🐟 Pirañas ' + Math.ceil(p.piranhas.time) + ' s');
 if (p.petrified > 0) tags.push('🗿 Petrificado ' + Math.ceil(p.petrified) + ' s');
 if (game.flood > 0 && game.biome === 'templemid') tags.push('🌊 Inundación ' + Math.ceil(game.flood) + ' s');
}];
})();
