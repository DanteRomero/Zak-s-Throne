/* La tierra de los dioses (v2.73): se llega cruzando el portal celeste del altar del templo.
   Islas que flotan entre las nubes: en el medio, la aldea de los ángeles con su plaza y su fuente de cristal; arriba,
   la puerta de los dioses (cerrada por ahora); a la izquierda, el prado de los chansines; a la derecha, el risco de los
   Licons. Hay ángeles que charlan, ángeles que trabajan, guardianes más grandotes y animales fantásticos: caballos
   alados, ciervos de cristal, fenicitos, chansines y Licons.
   Acá van el mapa, los vecinos, la tienda, el portal y la manada de los Licons. Las mascotas nuevas (Chansín y Licon)
   están en sky-pets.js y todos los dibujos en sky-art.js.
   El fondo de la zona se pinta en un lienzo propio (el del resto del mapa no crece): así no pasa el tope de los
   navegadores de celular. Todo lo del mapa se agrega al final, con ids propios: no mueve nada de lo que recuerdan los
   guardados. */
(function () {
'use strict';
const Z = window.Zak, P = Z.Game.prototype;
const CPS = Z.CUTSCENE_CPS || 32;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), finite = n => Number.isFinite(Number(n)) ? Number(n) : 0;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ---------- Las medidas ---------- */
// v2.84: la zona creció un 30 % (y la isla de la aldea, un poco más). Las medidas se siguen escribiendo como eran antes y
// pasan por SX y SY, que las agrandan y las corren a la derecha para aprovechar el ancho del mapa (de −780 a 2400).
// Las cosas (casas, árboles, vecinos) no cambian de tamaño: solo se separan. El castillo se corre entero (CASTLE).
const GROW = 1.3, SX = x => Math.round(810 + (x - 710) * GROW), SY = y => Math.round(4904 + (y - 4904) * GROW);
const CASTLE = {x: SX(700) - 700, y: 62};
const at = p => ({...p, x: SX(p.x), y: SY(p.y)});
// Debajo de todo el mapa, aislada. El fondo general sigue en 3180 × 4900; esta zona tiene su propio lienzo.
const VIEW = {x: -780, y: 4904, w: 3180, h: SY(6500) - 4904};
const BG_LIMIT = Z.BACKGROUND_LIMIT = 4900;
// Lo que se pisa: islas (elipses) y escaleras y puentes (rectángulos). Las lagunas no se pisan.
const ISLANDS = [
 {id: 'top', x: 700, y: 5250, rx: 300, ry: 140}, {id: 'mid', x: 700, y: 5650, rx: 460, ry: 270, more: [1.08, 1.05]},
 {id: 'low', x: 700, y: 6060, rx: 360, ry: 190}, {id: 'dock', x: 700, y: 6350, rx: 170, ry: 90},
 {id: 'left', x: -180, y: 5660, rx: 290, ry: 250}, {id: 'right', x: 1580, y: 5660, rx: 310, ry: 260}
].map(({more = [1, 1], ...e}) => ({...at(e), rx: Math.round(e.rx * GROW * more[0]), ry: Math.round(e.ry * GROW * more[1])}));
// Las escaleras se alargan y los puentes se estiran; el ancho del paso queda igual.
const stretch = r => r.kind === 'stairs' ? {...r, x: SX(r.x + r.w / 2) - r.w / 2, y: SY(r.y), h: Math.round(r.h * GROW)} : {...r, x: SX(r.x), y: SY(r.y + r.h / 2) - r.h / 2, w: Math.round(r.w * GROW)};
const STEPS = [{x: 662, y: 5366, w: 76, h: 40, kind: 'stairs'}, {x: 662, y: 6226, w: 76, h: 54, kind: 'stairs'},
 {x: 96, y: 5630, w: 170, h: 44, kind: 'bridge'}, {x: 1134, y: 5630, w: 160, h: 44, kind: 'bridge'}].map(stretch);
const PONDS = [{x: 430, y: 5990, rx: 78, ry: 34}, {x: 975, y: 5995, rx: 74, ry: 32}, {x: -300, y: 5770, rx: 70, ry: 34}, {x: 1730, y: 5780, rx: 58, ry: 26}]
 .map(p => ({...at(p), rx: Math.round(p.rx * GROW), ry: Math.round(p.ry * GROW)}));
const SKY = Z.SKY = {
 view: VIEW, islands: ISLANDS, steps: STEPS, ponds: PONDS, grow: {k: GROW, SX, SY, castle: CASTLE},
 gate: {x: 700 + CASTLE.x, y: 5122 + CASTLE.y}, plaza: at({x: 700, y: 5645}), fountain: at({x: 700, y: 6040}),
 arrive: at({x: 700, y: 6352}), portal: at({x: 700, y: 6412}), orrery: at({x: 1640, y: 5560}), gazebo: at({x: -230, y: 5530})
};
Z.SKY_FLAGS = {arrived: 'story_sky_arrived'};
const inView = (x, y) => x >= VIEW.x && x < VIEW.x + VIEW.w && y >= VIEW.y && y < VIEW.y + VIEW.h;
const inEllipse = (e, x, y, pad = 0) => ((x - e.x) / (e.rx + pad)) ** 2 + ((y - e.y) / (e.ry + pad)) ** 2 <= 1;
const inRect = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
// Piso firme: arriba de una isla o de un puente, y fuera de las lagunas.
const ground = Z.skyGround = (x, y) => (ISLANDS.some(e => inEllipse(e, x, y)) || STEPS.some(r => inRect(r, x, y))) && !PONDS.some(e => inEllipse(e, x, y));
SKY.pond = (x, y) => PONDS.some(e => inEllipse(e, x, y));
// Caminos de piedra: la calle de la escalera, la que cruza los puentes, la plaza y las rondas de las fuentes.
const across = r => ({...r, x: SX(r.x), y: SY(r.y + r.h / 2) - r.h / 2, w: Math.round(r.w * GROW)}), along = r => ({...r, x: SX(r.x + r.w / 2) - r.w / 2, y: SY(r.y), h: Math.round(r.h * GROW)});
const PATHS = SKY.paths = [{x: 676 + CASTLE.x, y: 5130 + CASTLE.y, w: 48, h: SY(6430) - 5130 - CASTLE.y}, across({x: -430, y: 5626, w: 2280, h: 48}), {x: 540 + CASTLE.x, y: 5140 + CASTLE.y, w: 320, h: 56},
 along({x: -250, y: 5530, w: 40, h: 110}), along({x: 1620, y: 5570, w: 40, h: 80})];
const DISCS = SKY.discs = [{x: 700, y: 5645, r: 112}, {x: 700, y: 6040, r: 84}, {x: 1640, y: 5560, r: 72}, {x: -230, y: 5530, r: 60}, {x: 700, y: 6350, r: 64}]
 .map(d => ({...at(d), r: Math.round(d.r * GROW)}));
Z.skyOnPath = (x, y) => PATHS.some(r => inRect(r, x, y)) || DISCS.some(d => Math.hypot(x - d.x, (y - d.y) / .8) < d.r);

const ROOMS = {skyvillage: 'La aldea del cielo', skygate: 'La puerta de los dioses', skyleft: 'El prado de los chansines', skyright: 'El risco de los Licons'};
Z.isSky = biome => Object.hasOwn(ROOMS, biome || '');
const baseBiome = Z.biomeAt;
Z.biomeAt = function (x, y) {
 if (!inView(x, y)) return baseBiome(x, y);
 if (x < SX(170)) return 'skyleft';
 if (x > SX(1230)) return 'skyright';
 return y < SY(5400) ? 'skygate' : 'skyvillage';
};
Z.WORLD_HEIGHT = Math.max(Z.WORLD_HEIGHT, VIEW.y + VIEW.h + 20);
Object.assign(Z.BIOME_NAMES, ROOMS);
Z.ENCLOSED_ZONES.sky = VIEW;
Object.keys(ROOMS).forEach(id => { Z.VIEW_ZONES[id] = 'sky'; });
// Los Licons pican: el risco no es zona segura. Lo demás, sí.
Object.assign(Z.SAFE_ZONES, {skyvillage: true, skygate: true, skyleft: true});
// Los ángeles no se disfrazan en las fechas: ni gorro de Papá Noel ni orejas de conejo (les taparían la aureola).
const baseNpcLook = Z.npcLook;
Z.npcLook = n => inView(n.x, n.y) ? null : baseNpcLook ? baseNpcLook(n) : null;
// Siempre es de día: sin noche, sin clima y sin antorcha.
const baseIndoors = Z.isIndoors;
Z.isIndoors = biome => Z.isSky(biome) || (baseIndoors ? baseIndoors(biome) : false);

// Lo que se pisa en la zona: el piso firme, con el ancho del que camina.
const baseCollides = Z.collides;
Z.collides = function (world, x, y, radius = 8, ignoreNpc = null) {
 if (Number.isFinite(x) && Number.isFinite(y) && inView(x, y)) {
  const r = radius * .75;
  if (!ground(x, y) || !ground(x - r, y) || !ground(x + r, y) || !ground(x, y - r * .6) || !ground(x, y + r * .6)) return true;
 }
 // Acá abajo solo se puede chocar con las cosas de esta zona: no hace falta revisar las del mapa entero.
 if (Number.isFinite(x) && Number.isFinite(y) && inView(x, y) && world.objects) return baseCollides.call(this, nearWorld(world), x, y, radius, ignoreNpc);
 return baseCollides.apply(this, arguments);
};
// Las cosas de la zona, separadas una sola vez por mapa (y de nuevo si se suma o se saca algo).
const NEAR = new WeakMap();
function nearWorld(world) {
 const list = world.objects; let e = NEAR.get(list);
 if (!e || e.count !== list.length) {
  const pad = 80, objects = list.filter(o => o.x + o.w > VIEW.x - pad && o.x < VIEW.x + VIEW.w + pad && o.y + o.h > VIEW.y - pad && o.y < VIEW.y + VIEW.h + pad);
  NEAR.set(list, e = {count: list.length, world: {objects}});
 }
 const w = e.world; w.left = world.left; w.width = world.width; w.height = world.height; w.npcs = world.npcs;
 return w;
}
// El fondo general no crece hasta acá abajo: la zona se pinta aparte (sky-art.js).
if (Z.Renderer) {
 const baseMake = Z.Renderer.prototype.makeBackground;
 Z.Renderer.prototype.makeBackground = function (world) {
  const h = world.height; world.height = Math.min(h, BG_LIMIT);
  try { return baseMake.call(this, world); } finally { world.height = h; }
 };
}

/* ---------- Las cosas que se venden ---------- */
const PRICES = Z.SKY_PRICES = {cloud: 1500, feather: 8000};
Z.ITEMS.cloudtreat = {name: 'Nube deliciosa', icon: '☁', pet: true, detail: 'Una nube dulce y esponjosa. A los chansines les encanta: dale 10 al chansín marrón del prado.'};
Z.ITEMS.phoenixfeather = {name: 'Pluma de fénix', icon: '🪶', pet: true, detail: 'Tibia y brillante. Junto con una piedra mágica relámpago, conquista al Licon naranja del risco.'};
Z.ITEM_ORDER.push('cloudtreat', 'phoenixfeather');

/* ---------- La gente y los bichos ---------- */
const ROBE = (top, shade, light) => ({top, topShade: shade, topLight: light, legs: top, legsShade: shade, skirt: true, shoe: '#e8d9a8'});
const SKIN = [{skin: '#f6d3b5', skinShade: '#d9a684'}, {skin: '#e9b98e', skinShade: '#c48e63'}, {skin: '#c98c5e', skinShade: '#a26a40'}, {skin: '#8f5f3e', skinShade: '#6e4529'}];
const look = (k, robe, hair, style, extra = {}) => ({...SKIN[k % SKIN.length], ...robe, hair, hairStyle: style, ...extra});
const WHITE = ROBE('#f4f1e6', '#cfc8b4', '#ffffff'), CREAM = ROBE('#f2e6c4', '#d1bf92', '#fff6da'), SKYBLUE = ROBE('#cfe6f6', '#9ec2dc', '#eef8ff'), LILAC = ROBE('#e2d6f6', '#b9a8dc', '#f4eeff'), GOLD = ROBE('#f2dc9a', '#cfb062', '#fff2c4');
// Lo que dicen los ángeles de la aldea: todos de buena fe. Más adelante (después de hablar con los dioses) van a pedir cosas.
const ANGELS = [
 {name: 'Celeste', x: 560, y: 5560, look: look(0, WHITE, '#f2d27a', 'long'), lines: [
  '¡Hola! ¿Y vos qué hacés por acá? No te asustes, eh: acá arriba nadie le hace mal a nadie.',
  '¿Estás perdido? Por tu cara, parece que sí. Si necesitás algo, preguntá nomás.',
  'Hace mucho que no subía nadie de abajo. ¿Cómo está todo allá?']},
 {name: 'Uriel', x: 860, y: 5580, look: look(2, SKYBLUE, '#2b211b', 'short'), lines: [
  'Buen día, viajero. ¿Qué andás buscando? Capaz te puedo dar una mano.',
  'Si estás cansado, sentate en la plaza. El agua de la fuente de cristal te saca el cansancio.',
  '¿Venís de muy lejos? Se te nota en los ojos.']},
 {name: 'Serafina', x: 470, y: 5700, look: look(1, LILAC, '#c2562c', 'curly'), lines: [
  '¡Ay, qué lindo! ¡Un humano! ¿Te perdiste? Vení, que no muerdo.',
  '¿Necesitás algo? Agua, comida, una nube para dormir la siesta… pedí lo que quieras.',
  'No tengas miedo de los guardianes: son grandotes, pero son buenísimos.']},
 {name: 'Gabriel', x: 930, y: 5720, look: look(3, WHITE, '#1d1a17', 'short', {beard: '#1d1a17'}), lines: [
  '¿Qué te trae por la tierra de los dioses? No es un lugar al que se llegue de casualidad.',
  'Si buscás a alguien, decime a quién. Acá nos conocemos todos.',
  '¿Te sentís bien? El aire de acá arriba marea un poco a los que no están acostumbrados.']},
 {name: 'Aurora', x: 620, y: 5780, look: look(0, GOLD, '#f4efe0', 'bun'), lines: [
  '¡Bienvenido! Bueno, no sé si «bienvenido» o «bienvenida»… perdoná, no estoy acostumbrada a las visitas.',
  '¿Estás buscando algo en especial? Si me decís, te ayudo a encontrarlo.',
  '¿Ya viste a los caballos alados? Abajo, en los jardines. Son un amor.']},
 {name: 'Rafael', x: 780, y: 5480, look: look(1, CREAM, '#6b4a2e', 'short'), lines: [
  '¿Te perdiste? Arriba de la escalera está la puerta de los dioses. No creo que te dejen pasar, igual.',
  '¿Necesitás ayuda con algo? Ando sin nada que hacer, como siempre.',
  'Qué raro verte acá. ¿Quién te mostró el camino?']},
 {name: 'Alba', x: 400, y: 5620, look: look(2, SKYBLUE, '#f2d27a', 'long'), lines: [
  '¡Hola, hola! ¿Qué hacés acá? ¿Viniste a pasear?',
  'Si te perdés, buscá la fuente de cristal: todos los caminos llegan a la plaza.',
  '¿Tenés hambre? En el puesto de Aurelio venden nubes deliciosas. Bueno… son para los chansines, pero nadie te va a decir nada.']},
 {name: 'Ismael', x: 1000, y: 5640, look: look(3, LILAC, '#bdb7aa', 'short', {mustache: '#bdb7aa'}), lines: [
  '¿Andás buscando algo? Decime qué, que capaz lo encontramos entre los dos.',
  'Estás muy lejos de tu casa, ¿no? Se nota. Acá estás a salvo.',
  'Los Licons del risco son mansos, pero no les levantes la mano: contestan con un rayo.']},
 // v2.84: vecinos nuevos, para la aldea más grande.
 {name: 'Ezequiel', x: 330, y: 5700, look: look(1, WHITE, '#c2562c', 'short'), lines: [
  '¿Viste mi casa? La del jardín con glicinas. La planté yo, hace como trescientos años.',
  '¿Te perdiste entre las casas? Es fácil: acá cada uno construyó donde le gustó la vista.',
  'Si buscás la plaza, seguí el ruido del agua. ¿La escuchás?']},
 {name: 'Lucía', x: 1000, y: 5480, look: look(3, GOLD, '#1d1a17', 'curly'), lines: [
  '¡Hola! ¿Sos nuevo por acá? Bueno… «nuevo» es poco: sos el primero en siglos.',
  '¿Necesitás algo? Tengo té de nube recién hecho. Es casi agua, pero calentita.',
  'La aldea creció mucho, ¿viste? Antes eran diez casitas alrededor de la fuente.']},
 {name: 'Damián', x: 760, y: 6130, look: look(2, LILAC, '#f4efe0', 'short'), lines: [
  '¿Venís de abajo? Contame algo de allá, que acá arriba nunca pasa nada.',
  '¿Te gustan los jardines? Los cuidamos entre todos. Cada flor tiene su ángel.',
  'Si estás cansado, el ángel de la fuente siempre tiene agua fresca. ¿Probaste?']}
];
// Los que trabajan: cada uno con lo suyo.
const WORKERS = [
 {name: 'Miguelina', x: 860, y: 6120, task: 'feed', roam: [18, 10], look: look(1, CREAM, '#7a4a2c', 'bun'), lines: [
  '*les tira avena de nube a los caballos alados* Todas las mañanas les traigo de comer. Son unos glotones.',
  '¿Te gustan? Céfiro es el más mimoso. Acercate despacito.',
  '¿Necesitás algo? Cuando termine con ellos te ayudo, si querés.']},
 {name: 'Tobías', x: 520, y: 5900, task: 'water', roam: [26, 8], look: look(0, SKYBLUE, '#f2d27a', 'short'), lines: [
  '*riega las flores con una regadera que nunca se vacía* Estas flores solo crecen con agua de nube.',
  '¿Te perdiste? Seguí el camino de piedra: lleva a la plaza.',
  'Cuidado con pisar los tulipanes de cristal, que se quejan.']},
 {name: 'Dalia', x: -120, y: 5600, task: 'brush', roam: [30, 20], zone: 'skyleft', look: look(2, LILAC, '#2b211b', 'curly'), lines: [
  '*cepilla a un chansín que ronronea* Les encanta que los peinen. Después se pasan el día llenos de plumas.',
  'Son curiosos: si te siguen, no te asustes, quieren saber quién sos.',
  'Al marroncito le encantan las nubes deliciosas. Si le das muchas, capaz se va con vos.']},
 {name: 'Elías', x: 1500, y: 5760, task: 'book', roam: [16, 10], zone: 'skyright', look: look(3, WHITE, '#d9d6cc', 'short', {beard: '#d9d6cc'}), lines: [
  '*anota algo en un libro enorme* Estudio a los Licons hace siglos. Son pacíficos, majestuosos… y muy orgullosos.',
  'Si les tirás un golpe, te tiran un rayo y se van volando. Tardan como cinco minutos en volver.',
  'El naranja es distinto a los demás. Dicen que se encariña con quien le trae una piedra mágica relámpago y una pluma de fénix.']},
 {name: 'Nerea', x: 560, y: 6090, task: 'harp', static: true, dir: 'right', look: look(0, GOLD, '#c2562c', 'long'), lines: [
  '*toca el arpa al lado de la fuente* ¿Te gusta? Es una canción muy vieja, de cuando los tres dioses vivían juntos.',
  '¿Qué te trae por acá? Sentate, si querés, que la música es gratis.',
  '¿Estás bien? Tenés cara de haber peleado mucho para llegar.']},
 {name: 'Sebastián', x: 620, y: 5470, task: 'sweep', roam: [40, 12], look: look(1, WHITE, '#3a2c22', 'short'), lines: [
  '*barre el camino de piedra* Las plumas de los caballos alados se meten por todos lados.',
  '¿Necesitás algo? Preguntame, que conozco cada rincón.',
  '¿Venís a ver a los dioses? Uf. Te deseo suerte.']}
];
// Los guardianes: más grandotes, con lanza y armadura dorada. También son buenos.
// Cada guardián con su cara y su pelo (los vecinos nunca se repiten).
const GUARD_HAIR = ['#3a2c22', '#f2d27a', '#6b4a2e', '#e9e4d6', '#1d1a17'], GUARD_ROBE = [ROBE('#e9e2cc', '#c4b78e', '#ffffff'), ROBE('#e6e8f2', '#bcc2d6', '#ffffff'), ROBE('#f2e8d0', '#cdbd92', '#fffaf0')];
const GUARD = (female, i) => ({...SKIN[(i + (female ? 1 : 2)) % SKIN.length], ...GUARD_ROBE[i % GUARD_ROBE.length], hair: GUARD_HAIR[i % GUARD_HAIR.length], hairStyle: female ? 'long' : 'short', armor: true});
const herLines = (male, female) => ({male, female});
const GUARDIANS = [
 {name: 'Guardián Azrael', x: 600, y: 5196, dir: 'down', female: false, ...herLines([
  'Ah… vos sos el que Mera estaba esperando.',
  'Esta puerta no se abre para cualquiera. Todavía no es tu momento.',
  'Detrás de esta puerta están los dioses. Cuando ellos quieran verte, vas a saberlo.'], [
  'Ah… vos sos la que Mera estaba esperando.',
  'Esta puerta no se abre para cualquiera. Todavía no es tu momento.',
  'Detrás de esta puerta están los dioses. Cuando ellos quieran verte, vas a saberlo.'])},
 {name: 'Guardiana Selene', x: 800, y: 5196, dir: 'down', female: true, ...herLines([
  'Recuerdo que hace años se habló de un humano que vendría.',
  'Nunca pensé que iba a verlo con mis propios ojos. Bienvenido.',
  'Mera sabe que estás acá. Mera sabe todo.'], [
  'Recuerdo que hace años se habló de un humano que vendría.',
  'Nunca pensé que iba a verla con mis propios ojos. Bienvenida.',
  'Mera sabe que estás acá. Mera sabe todo.'])},
 {name: 'Guardián Orión', x: 780, y: 6330, dir: 'left', female: false, ...herLines([
  'Cruzaste el portal celeste… Hacía siglos que nadie lo cruzaba.',
  'Ah… vos sos el que Mera estaba esperando. Pasá, pasá.',
  'El portal sigue abierto. Si querés volver al templo, pisalo y listo.'], [
  'Cruzaste el portal celeste… Hacía siglos que nadie lo cruzaba.',
  'Ah… vos sos la que Mera estaba esperando. Pasá, pasá.',
  'El portal sigue abierto. Si querés volver al templo, pisalo y listo.'])},
 {name: 'Guardiana Vega', x: 292, y: 5598, dir: 'down', female: true, ...herLines([
  'Recuerdo que hace años se habló de un humano que vendría. Y acá estás.',
  'Del otro lado del puente están los chansines. Son mansitos y muy curiosos.',
  'Hace mil años que cuido este puente. Sos lo más interesante que pasó por acá.'], [
  'Recuerdo que hace años se habló de una humana que vendría. Y acá estás.',
  'Del otro lado del puente están los chansines. Son mansitos y muy curiosos.',
  'Hace mil años que cuido este puente. Sos lo más interesante que pasó por acá.'])},
 {name: 'Guardián Cástor', x: 1108, y: 5598, dir: 'down', female: false, ...herLines([
  'Ah… vos sos el que Mera estaba esperando. Te imaginaba más alto.',
  'Del otro lado están los Licons. No les levantes la mano, que pican.',
  'Se habló durante siglos de un humano que vendría a terminar lo que otros empezaron.'], [
  'Ah… vos sos la que Mera estaba esperando. Te imaginaba más alta.',
  'Del otro lado están los Licons. No les levantes la mano, que pican.',
  'Se habló durante siglos de una humana que vendría a terminar lo que otros empezaron.'])}
];
const SHOP_ANGEL = {name: 'Aurelio', x: 452, y: 5500, static: true, dir: 'down', shop: 'sky', task: 'shop', look: look(2, GOLD, '#bdb7aa', 'short', {mustache: '#bdb7aa', apron: '#fff6da'}), lines: [
 '¡Pase, pase! Nubes deliciosas recién cosechadas y plumas de fénix, de las que se caen solas. Nada de arrancarlas, eh.',
 '¿Es la primera vez que subís? Se nota. Tranquilo, acá los precios son justos… bueno, más o menos.',
 'A los chansines les encantan las nubes deliciosas. Al marroncito, más que a ninguno.']};

// Animales: se los acaricia y nada más.
const ANIMALS = {
 pegasus: {verb: 'Acariciar a', radius: 11, tag: 46, speed: 30, roam: [90, 60], rest: [2, 6], voice: 'neigh', lines: [
  '*sacude las alas y te tira un poco de viento en la cara*', '*relincha bajito y te apoya el hocico en el hombro*', '*levanta vuelo, da una vuelta arriba tuyo y aterriza al lado*']},
 crystaldeer: {verb: 'Acariciar a', radius: 9, tag: 40, speed: 26, roam: [70, 50], rest: [3, 8], voice: 'ding', lines: [
  '*te mira con ojos de cristal y los cuernos se le ponen de colores*', '*se deja tocar los cuernos: suenan como campanitas*', '*da un saltito y desparrama brillitos por el pasto*']},
 phoenixling: {verb: 'Mimar a', radius: 5, tag: 22, speed: 34, roam: [60, 40], rest: [1, 4], voice: 'blip', lines: [
  '*pía y le salen chispitas del pico*', '*se te para en el hombro, tibiecito, y se vuelve a ir*', '*sacude las plumitas de fuego: no quema, hace cosquillas*']},
 chansin: {verb: 'Acariciar a', radius: 8, tag: 38, speed: 24, roam: [80, 60], rest: [1, 5], voice: 'pickup', lines: [
  '*te olfatea la mano y estornuda una pluma*', '*se tira panza arriba para que le rasques*', '*te sigue la mirada, curioso, y ladea la cabeza*']},
 licon: {verb: 'Acariciar a', radius: 13, tag: 52, speed: 18, roam: [70, 50], rest: [3, 9], voice: 'roar', lines: [
  '*te mira desde arriba, imponente, y resopla unas chispitas*', '*abre las alas enormes, se estira y las vuelve a cerrar*', '*baja la cabeza y se deja tocar la cresta: está tibia y hace cosquillas*']}
};
const HERD = [
 ['pegasus', 'Céfiro', 820, 6110, {coat: 'white'}], ['pegasus', 'Nimbo', 600, 6160, {coat: 'cream'}], ['pegasus', 'Estrella', 840, 5960, {coat: 'white'}],
 ['pegasus', 'Brisa', 420, 5840, {coat: 'silver'}], ['pegasus', 'Lucero', 1500, 5600, {coat: 'white', zone: 'skyright', roam: [60, 40]}], ['pegasus', 'Aura', -60, 5780, {coat: 'cream', zone: 'skyleft', roam: [60, 40]}],
 ['crystaldeer', 'Cuarzo', 300, 5560, {}], ['crystaldeer', 'Ópalo', 960, 5530, {}], ['crystaldeer', 'Jade', 760, 5980, {variant: 1}],
 ['phoenixling', 'Chispa', 700, 5320, {}], ['phoenixling', 'Brasa', 640, 5760, {}], ['phoenixling', 'Ascua', 900, 6150, {}], ['phoenixling', 'Pavesa', 1700, 5500, {zone: 'skyright'}],
 ['chansin', 'Copito', -260, 5620, {coat: 'cream'}], ['chansin', 'Algodón', -120, 5720, {coat: 'snow'}], ['chansin', 'Pompa', -330, 5680, {coat: 'rose'}],
 ['chansin', 'Nubecita', -60, 5560, {coat: 'snow'}], ['chansin', 'Malvavisco', -200, 5800, {coat: 'rose'}],
 // v2.84: más animales, para la zona más grande.
 ['pegasus', 'Nube', 980, 6100, {coat: 'silver'}], ['pegasus', 'Albor', 900, 5260, {coat: 'cream'}], ['crystaldeer', 'Amatista', -300, 5560, {zone: 'skyleft'}],
 ['crystaldeer', 'Topacio', 1390, 5650, {variant: 1, zone: 'skyright'}], ['phoenixling', 'Fulgor', 500, 5560, {}], ['phoenixling', 'Bengala', -200, 5500, {zone: 'skyleft'}],
 ['chansin', 'Merengue', -380, 5700, {coat: 'cream'}], ['chansin', 'Frutilla', 0, 5650, {coat: 'rose'}]
];
const LICONS = [['Trueno', 1460, 5640], ['Centella', 1700, 5680], ['Destello', 1600, 5810], ['Nimbus', 1760, 5560]];
const WILD = Z.SKY_WILD = {chansin: at({x: -120, y: 5490}), licon: at({x: 1560, y: 5520})};
// Todos se corren con la zona agrandada; los guardianes de la puerta, con el castillo.
for (const n of [...ANGELS, ...WORKERS, SHOP_ANGEL]) Object.assign(n, at(n));
for (const g of GUARDIANS) Object.assign(g, g.y < 5300 ? {x: g.x + CASTLE.x, y: g.y + CASTLE.y} : at(g));
for (const h of HERD) { h[2] = SX(h[2]); h[3] = SY(h[3]); }
for (const l of LICONS) { l[1] = SX(l[1]); l[2] = SY(l[2]); }

let GREENERY = null;
function plantGreenery(placedObjects, random) {
 const out = [], all = placedObjects.slice();
 const homes = [...ANGELS, ...WORKERS, ...GUARDIANS, SHOP_ANGEL, ...HERD.map(([, , x, y]) => ({x, y})), ...LICONS.map(([, x, y]) => ({x, y})), WILD.chansin, WILD.licon,
  SKY.gate, SKY.plaza, SKY.fountain, SKY.arrive, SKY.portal, SKY.orrery, SKY.gazebo];
 const firm = (x, y, m) => ground(x, y) && ground(x - m, y) && ground(x + m, y) && ground(x, y - m * .6) && ground(x, y + m * .6);
 const clearOf = (x, y, path, home, gap) => !PATHS.some(r => x > r.x - path && x < r.x + r.w + path && y > r.y - path && y < r.y + r.h + path)
  && !DISCS.some(d => Math.hypot(x - d.x, (y - d.y) / .8) < d.r + path) && !STEPS.some(r => x > r.x - 40 && x < r.x + r.w + 40 && y > r.y - 40 && y < r.y + r.h + 40)
  && !PONDS.some(e => inEllipse(e, x, y, 14)) && !homes.some(h => Math.hypot(h.x - x, h.y - y) < home)
  && !all.some(o => Math.abs(o.x + o.w / 2 - x) < (o.w / 2 + gap) && Math.abs(o.y + o.h - y) < 22 + gap * .4);
 const add = (type, x, y, w, h, solid, extra) => { out.push([type, x, y, w, h, solid, extra]); all.push({x, y, w, h}); };
 for (let i = 0, placed = 0; i < 8000 && placed < 150; i++) {
  const x = VIEW.x + 40 + random() * (VIEW.w - 80), y = VIEW.y + 120 + random() * (VIEW.h - 160);
  if (!firm(x, y, 30) || !clearOf(x, y, 34, 46, 30)) continue;
  add('skytree', x - 11, y - 8, 22, 14, true, {variant: (r => r < .55 ? 0 : r < .7 ? 3 : r < .85 ? 1 : 2)(random()), size: .9 + random() * .3}); placed++;
 }
 for (let i = 0, placed = 0; i < 8000 && placed < 280; i++) {
  const x = VIEW.x + 40 + random() * (VIEW.w - 80), y = VIEW.y + 120 + random() * (VIEW.h - 160);
  if (!firm(x, y, 18) || !clearOf(x, y, 14, 26, 14)) continue;
  add('skybush', x - 12, y - 6, 24, 8, false, {variant: Math.floor(random() * 6), size: .8 + random() * .4}); placed++;
 }
 return out;
}

// Las casas de la aldea: repartidas por toda la isla del medio, con lugar para un jardín entre una y otra. Lejos de los
// caminos, de la plaza, de las lagunas, de los vecinos y de lo que ya está puesto. Salen siempre en el mismo lugar.
let HOUSES = null;
const HOUSE_COUNT = 20;
function placeHouses(placed, random) {
 const mid = ISLANDS.find(e => e.id === 'mid'), out = [];
 const homes = [...ANGELS, ...WORKERS, ...GUARDIANS, SHOP_ANGEL, ...HERD.map(([, , x, y]) => ({x, y}))];
 const free = (x, y) => inEllipse({...mid, rx: mid.rx - 56, ry: mid.ry - 48}, x, y) && ground(x - 34, y) && ground(x + 34, y) && ground(x, y + 20) && ground(x, y - 30)
  && !PATHS.some(r => x > r.x - 52 && x < r.x + r.w + 52 && y > r.y - 34 && y < r.y + r.h + 46)
  && !DISCS.some(d => Math.hypot(x - d.x, (y - d.y) / .8) < d.r + 60) && !STEPS.some(r => x > r.x - 70 && x < r.x + r.w + 70 && y > r.y - 60 && y < r.y + r.h + 60)
  && !PONDS.some(e => inEllipse(e, x, y, 40)) && !homes.some(h => Math.hypot(h.x - x, h.y - y) < 64)
  && !placed.some(o => Math.abs(o.x + o.w / 2 - x) < o.w / 2 + 50 && Math.abs(o.y + o.h / 2 - y) < o.h / 2 + 40);
 for (let gap = 150; gap >= 100 && out.length < HOUSE_COUNT; gap -= 10) {
  for (let i = 0; i < 3000 && out.length < HOUSE_COUNT; i++) {
   const x = Math.round(mid.x - mid.rx + random() * mid.rx * 2), y = Math.round(mid.y - mid.ry + random() * mid.ry * 2);
   if (!free(x, y) || out.some(([hx, hy]) => Math.hypot(hx - x, (hy - y) * 1.3) < gap)) continue;
   out.push([x, y, Math.floor(random() * 3)]);
  }
 }
 return out;
}

const baseWorld = Z.createWorld;
Z.createWorld = function () {
 const world = baseWorld.apply(this, arguments); let serial = 0;
 world.height = Math.max(world.height, Z.WORLD_HEIGHT);
 const object = (type, x, y, w, h, solid = true, extra = {}) => { const o = {id: 'sky-' + serial++, type, x, y, w, h, solid, ...extra}; world.objects.push(o); return o; };
 world.zones.push({id: 'sky', ...VIEW, name: 'La tierra de los dioses'});
 // Arriba: el castillo de los dioses, con su puerta. Al costado de la escalera, dos estatuas de ángeles.
 const C = CASTLE, put = (type, x, y, w, h, solid, extra) => object(type, SX(x + w / 2) - w / 2, SY(y + h) - h, w, h, solid, extra);
 object('skycastle', 430 + C.x, 5040 + C.y, 540, 92, true);
 world.skyGate = object('skydoor', 674 + C.x, 5112 + C.y, 52, 22, false, {label: 'La puerta de los dioses'});
 for (const x of [560, 840]) object('skystatue', x - 14 + C.x, 5150 + C.y, 28, 16, true, {flip: x > 700});
 for (const x of [480, 920]) put('skybrazier', x - 7, 5220, 14, 10, true);
 // La plaza: la fuente de cristal violeta, faroles dorados y bancos.
 object('skycrystalfount', SKY.plaza.x - 54, SKY.plaza.y - 20, 108, 38, true);
 for (const [x, y] of [[600, 5560], [800, 5560], [600, 5730], [800, 5730], [700, 5420], [700, 5880], [380, 5650], [1020, 5650], [230, 5560], [1180, 5560]]) put('skylamp', x - 4, y - 4, 8, 8, true);
 // El puesto de Aurelio: nubes y plumas.
 put('skystall', 420, 5466, 64, 22, true, {label: 'El puesto del cielo'});
 // Jardines de abajo: la fuente con el cristal y los canteros.
 object('skyfountain', SKY.fountain.x - 50, SKY.fountain.y - 22, 100, 38, true);
 for (const x of [560, 840]) put('skyarch', x - 22, 6180, 44, 10, true);
 // Árboles: verdes y de flores rosas. Matas de flores y cristales sueltos, para mirar.
 const trees = [[300, 5460, 0], [1110, 5460, 1], [250, 5740, 1], [1150, 5760, 0], [420, 5320, 1], [980, 5320, 0], [470, 6100, 0], [930, 6120, 1], [370, 6020, 1], [1040, 6020, 0], [640, 6250, 0], [760, 6250, 1],
  [-380, 5560, 1], [-40, 5460, 0], [-420, 5760, 0], [20, 5830, 1], [-150, 5880, 0], [1330, 5560, 0], [1820, 5640, 1], [1400, 5820, 1], [1780, 5800, 0], [1660, 5880, 0]];
 for (const [x, y, v] of trees) put('skytree', x - 11, y - 8, 22, 14, true, {variant: v});
 const crystals = [[340, 5610, 0], [1060, 5600, 1], [520, 5250, 1], [880, 5250, 0], [650, 6140, 1], [760, 6000, 0], [-440, 5640, 1], [60, 5700, 0], [-260, 5450, 0], [1320, 5700, 1], [1860, 5700, 0], [1450, 5460, 1], [1700, 5900, 1]];
 for (const [x, y, v] of crystals) put('skycrystal', x - 7, y - 6, 14, 8, true, {variant: v});
 // Las casitas de techo azul: desparramadas por toda la isla de la aldea, cada una con su lugar (v2.84).
 if (!HOUSES) { let h = 5303; HOUSES = placeHouses(world.objects.filter(o => /^sky-/.test(o.id)), () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; }); }
 for (const [x, y, v] of HOUSES) object('skyhouse', x - 30, y - 18, 60, 30, true, {variant: v});
 let seed = 7741; const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
 // Mucha más vegetación: árboles y arbustos con flores, lejos de los caminos, los puentes y de donde está cada vecino.
 // Las posiciones se calculan una sola vez (siempre salen iguales) y se reusan en cada mundo nuevo.
 if (!GREENERY) { let g = 9127; GREENERY = plantGreenery(world.objects.filter(o => /^sky-/.test(o.id)), () => { g = (Math.imul(g, 1664525) + 1013904223) >>> 0; return g / 4294967296; }); }
 for (const [type, x, y, w, h, solid, extra] of GREENERY) object(type, x, y, w, h, solid, {...extra});
 for (let i = 0, placed = 0; i < 2500 && placed < 130; i++) {
  const x = VIEW.x + 40 + random() * (VIEW.w - 80), y = VIEW.y + 120 + random() * (VIEW.h - 160);
  if (!ground(x, y) || !ground(x + 10, y + 6) || Z.skyOnPath(x, y) || world.objects.some(o => Math.abs(o.x + o.w / 2 - x) < 34 && Math.abs(o.y + o.h / 2 - y) < 26)) continue;
  object('skyflowers', x - 8, y - 4, 16, 8, false, {variant: Math.floor(random() * 4)}); placed++;
 }
 // El prado de los chansines: la glorieta, el bebedero y el comedero. El risco de los Licons: la esfera armilar.
 object('skygazebo', SKY.gazebo.x - 34, SKY.gazebo.y - 12, 68, 28, true);
 put('skytrough', -50, 5700, 40, 12, true);
 object('skyorrery', SKY.orrery.x - 40, SKY.orrery.y - 16, 80, 34, true);
 put('skyperch', 1460, 5500, 36, 14, true); put('skyperch', 1800, 5760, 36, 14, true, {flip: true});
 // El portal celeste, abajo de todo: te devuelve al templo.
 world.skyPortal = object('skyportal', SKY.portal.x - 16, SKY.portal.y - 12, 32, 24, false);
 // Los vecinos.
 const add = n => world.npcs.push({sky: true, homeX: n.x, homeY: n.y, targetX: n.x, targetY: n.y, dir: 'down', walk: 0, moving: false, wait: 1 + world.npcs.length * .11, label: 'Hablar con ' + n.name, ...n});
 ANGELS.forEach((a, i) => add({id: 'sky-angel-' + i, kind: 'angel', zone: Z.biomeAt(a.x, a.y), roam: [70, 50], rest: [2, 7], speed: 16, ...a}));
 WORKERS.forEach((a, i) => add({id: 'sky-worker-' + i, kind: 'angel', zone: a.zone || Z.biomeAt(a.x, a.y), rest: [4, 10], speed: 12, ...a}));
 GUARDIANS.forEach((g, i) => add({id: 'sky-guard-' + i, kind: 'angel', guardian: true, static: true, radius: 12, tag: 54, name: g.name, x: g.x, y: g.y, dir: g.dir, look: GUARD(g.female, i), zone: Z.biomeAt(g.x, g.y),
  lines: g.male, linesFor: {mer: g.female}}));
 add({id: 'sky-shop', kind: 'angel', zone: 'skyvillage', label: 'Hablar con Aurelio, el del puesto', ...SHOP_ANGEL});
 HERD.forEach(([kind, name, x, y, extra], i) => { const S = ANIMALS[kind]; add({id: 'sky-animal-' + i, kind, species: kind, name, label: S.verb + ' ' + name, x, y, radius: S.radius, tag: S.tag, speed: S.speed, roam: S.roam, rest: S.rest, voice: S.voice, lines: S.lines, said: i, zone: Z.biomeAt(x, y), ...extra}); });
 return world;
};
// Los Licons (y los domesticables) dependen de la partida: se agregan y se sacan solos.
function liconNpc(name, x, y, i) { const S = ANIMALS.licon; return {id: 'sky-licon-' + i, kind: 'licon', species: 'licon', name, label: S.verb + ' ' + name, x, y, homeX: x, homeY: y, targetX: x, targetY: y, dir: 'down', walk: 0, moving: false, wait: 1 + i, radius: S.radius, tag: S.tag, speed: S.speed, roam: S.roam, rest: S.rest, voice: S.voice, lines: S.lines, said: i, zone: 'skyright', faceLeft: i % 2 === 1}; }

/* ---------- Escenas ---------- */
const heroName = game => (Z.CHARACTERS.find(c => c.id === game.player.characterId) || Z.CHARACTERS[0]).name;
// El portal celeste: te chupa girando, la pantalla se pone blanca y aparecés del otro lado.
const TRAVEL = Z.SKY_TRAVEL = {travel: 1.3, end: 2.6};
Z.SCENES.skyPortal = {steps: [
 {at: 0, run() { this.sound.play('telegraph'); }},
 {at: TRAVEL.travel, skip: true, run(s) {
  const up = s.to === 'sky', back = up ? null : this.skyReturn(), spot = up ? SKY.arrive : back.spot;
  this.travel(spot, up ? 'skyvillage' : back.biome); s.arrived = {...spot}; s.focus = {x: spot.x, y: spot.y - 14}; s.flashAt = s.t; s.flashColor = up ? '236,250,255' : '214,246,255';
  this.player.dir = up ? 'up' : 'down'; this.shake(5, .5); this.effect(spot.x, spot.y, 'wave', .8, {radius: 110}); this.sound.play('portal');
 }},
 {at: TRAVEL.end, skip: true, run(s) {
  this.endCutscene();
  if (s.to === 'sky' && !this.questFlags[Z.SKY_FLAGS.arrived]) { this.questFlags[Z.SKY_FLAGS.arrived] = true; this.startCutscene('skyArrive', {focus: {x: SKY.arrive.x, y: SKY.arrive.y - 20}}); this.checkQuests(); this.emit('progress'); return; }
  this.emit('toast', {message: s.to === 'sky' ? 'Volviste a La tierra de los dioses.' : this.biome === 'village' ? 'Los jefes del templo volvieron, así que el portal te dejó en la plaza de Palihue City.' : 'Volviste al templo sagrado. El portal celeste sigue abierto.'});
 }}
], tick(s) {
 const p = this.player, t = s.t, spin = t < TRAVEL.travel ? t * t * 9 : (TRAVEL.end - t) * (TRAVEL.end - t) * 6; p.dir = ['down', 'right', 'up', 'left'][Math.floor(Math.max(0, spin)) % 4];
 if (s.arrived) return; const k = Math.min(1, t / TRAVEL.travel), ease = k * k * (3 - 2 * k); p.x = s.from.x + (s.at.x - s.from.x) * ease; p.y = s.from.y + (s.at.y - s.from.y) * ease;
}, stage(c, s, W, H) { if (s.arrived) return; const f = (s.t - (TRAVEL.travel - .35)) / .35; if (f > 0) { c.fillStyle = 'rgba(240,252,255,' + Math.min(1, f) + ')'; c.fillRect(0, 0, W, H); } }};
// La primera vez: la cámara sube hasta la puerta de los dioses.
Z.SCENES.skyArrive = {steps: [
 {at: .4, skip: true, run(s) { this.say(s, heroName(this), '¿Dónde estoy…? Esto es… increíble.'); s.line.wait = true; }},
 {at: 1.4, skip: true, run(s) { s.pan = s.t; this.sound.play('legend'); }},
 {at: 3.6, skip: true, run(s) { this.say(s, '', 'La tierra de los dioses. Arriba de todo, detrás de la gran puerta, esperan los dioses.'); s.line.wait = true; }},
 {at: 4.8, skip: true, run(s) { this.say(s, heroName(this), 'Los ángeles parecen buena gente. Mejor pregunto un poco antes de hacer nada.'); s.line.wait = true; }},
 {at: 6, skip: true, run() { this.endCutscene(); this.emit('toast', {message: 'Llegaste a La tierra de los dioses. Hablá con los ángeles; la puerta de los dioses todavía está cerrada.'}); }}
], tick(s) {
 if (s.pan === undefined) return; const k = clamp((s.t - s.pan) / 2, 0, 1), e = k * k * (3 - 2 * k);
 s.focus = {x: SKY.arrive.x, y: SKY.arrive.y - 20 + (SKY.gate.y + 120 - SKY.arrive.y) * e};
 if (s.line && s.line.speaker === heroName(this)) s.focus = {x: SKY.arrive.x, y: SKY.arrive.y - 20};
}};

/* ---------- Lo que pasa en cada cuadro ---------- */
const LICON_HERD = Z.LICON_HERD = {away: 300, bolts: 2, share: .05, min: 5, reach: 26, scare: 200, flight: 2.6};
const CHANSIN_FOLLOW = Z.CHANSIN_FOLLOW = {near: 140, chance: .08, time: [5, 9], rest: 6};
const TEMPLE_BOSS_IDS = ['temple-triton', 'temple-medusa', 'temple-centaur'];
const emptySky = () => ({chansin: {clouds: 0}, licon: {stone: false, feather: false, back: 0}});
Object.assign(P, {
 skyData() {
  const prog = this.petData();
  if (!prog.chansin || typeof prog.chansin !== 'object') prog.chansin = emptySky().chansin;
  if (!prog.licon || typeof prog.licon !== 'object') prog.licon = emptySky().licon;
  return prog;
 },
 liconsAway() { return Math.max(0, finite(this.skyData().licon.back) - finite(this.player.playTime)); },
 // Los Licons y los domesticables siguen lo que dice la partida.
 syncSkyNpcs() {
  const npcs = this.world && this.world.npcs; if (!npcs || !this.player) return;
  const away = this.liconsAway() > 0, want = new Map();
  // Solo cuando algo cambió: se llama en cada cuadro.
  const key = [away, this.ownsPet('chansin'), this.ownsPet('licon'), npcs.length, !!this.liconsLanding].join();
  if (this.skySynced && this.skySynced.npcs === npcs && this.skySynced.key === key) return;
  if (!away) LICONS.forEach(([name, x, y], i) => want.set('sky-licon-' + i, liconNpc(name, x, y, i)));
  if (!this.ownsPet('chansin')) want.set('pet-wild-chansin', {id: 'pet-wild-chansin', kind: 'pet', pet: 'chansin', wild: true, name: 'Chansín marrón', x: WILD.chansin.x, y: WILD.chansin.y, roam: [90, 60], rest: [1, 5], speed: 24, radius: 8, tag: 38, zone: 'skyleft'});
  if (!this.ownsPet('licon') && !away) want.set('pet-wild-licon', {id: 'pet-wild-licon', kind: 'pet', pet: 'licon', wild: true, name: 'Licon naranja', x: WILD.licon.x, y: WILD.licon.y, roam: [50, 40], rest: [3, 9], speed: 18, radius: 13, tag: 52, zone: 'skyright'});
  for (let i = npcs.length - 1; i >= 0; i--) { const n = npcs[i]; if (/^sky-licon-|^pet-wild-(chansin|licon)$/.test(n.id) && !want.has(n.id)) npcs.splice(i, 1); }
  for (const [id, n] of want) if (!npcs.some(m => m.id === id)) npcs.push({sky: true, homeX: n.x, homeY: n.y, targetX: n.x, targetY: n.y, dir: 'down', walk: 0, moving: false, wait: 1, ...n, land: this.liconsLanding && /licon/.test(id) ? 1.2 : 0});
  this.liconsLanding = false;
  this.skySynced = {npcs, key: [away, this.ownsPet('chansin'), this.ownsPet('licon'), npcs.length, false].join()};
 },
 updateSky(dt) {
  if (!this.world || !this.player) return;
  if (this.skyWorld !== this.world) { this.skyWorld = this.world; this.liconFlights = []; this.skyBolts = []; }
  const wasAway = this.liconsWereAway, away = this.liconsAway() > 0; this.liconsWereAway = away;
  if (wasAway && !away) { this.liconsLanding = true; if (this.biome === 'skyright') this.emit('toast', {message: 'Los Licons vuelven volando al risco.'}); }
  this.syncSkyNpcs();
  this.liconFlights = (this.liconFlights || []).filter(f => (f.t += dt) < LICON_HERD.flight);
  this.skyBolts = (this.skyBolts || []).filter(b => (b.t += dt) < b.life);
  for (const n of this.world.npcs) if (n.land > 0) n.land = Math.max(0, n.land - dt);
  if (!Z.isSky(this.biome)) return;
  const p = this.player;
  // El portal de vuelta: pisarlo te lleva al templo.
  if (!this.cutscene && Math.hypot(p.x - SKY.portal.x, p.y - SKY.portal.y) < 16) { this.crossSkyPortal('temple'); return; }
  // Chansines curiosos: a veces se te acercan y te siguen un rato.
  for (const n of this.world.npcs) {
   if (n.kind !== 'chansin' && n.pet !== 'chansin') continue; if (n.kennel) continue;
   n.followCd = Math.max(0, (n.followCd || 0) - dt);
   if (n.follow > 0) {
    n.follow -= dt; const side = n.x < p.x ? -1 : 1; n.targetX = p.x + side * 26; n.targetY = p.y + 6; n.wait = 0;
    if (n.follow <= 0 || this.biome !== 'skyleft') { n.follow = 0; n.followCd = CHANSIN_FOLLOW.rest; n.targetX = n.homeX + (Math.random() - .5) * 60; n.targetY = n.homeY + (Math.random() - .5) * 40; }
    continue;
   }
   if (this.biome === 'skyleft' && !this.cutscene && n.followCd <= 0 && distance(n, p) < CHANSIN_FOLLOW.near && Math.random() < CHANSIN_FOLLOW.chance * dt) {
    const [a, b] = CHANSIN_FOLLOW.time; n.follow = a + Math.random() * (b - a); this.effect(n.x, n.y - (n.tag || 30), 'miss', .9, {text: '?'});
   }
  }
 },
 // Al bajar del cielo: si ya revivió alguno de los jefes del templo (Tritón, Medusa o Centauro), el portal no te deja
 // al lado de ellos sino en la plaza de Palihue City, delante de la fuente.
 skyReturn() {
  const boss = this.enemies.some(e => TEMPLE_BOSS_IDS.includes(e.id) && !e.dead);
  return boss ? {spot: {...Z.FOUNTAIN_SPAWN}, biome: 'village'} : {spot: {x: Z.TEMPLE.altar.x, y: Z.TEMPLE.altar.y + 64}, biome: 'templeleft'};
 },
 crossSkyPortal(to) {
  const p = this.player, at = to === 'sky' ? {x: Z.TEMPLE.altar.x, y: Z.TEMPLE.altar.y} : {x: SKY.portal.x, y: SKY.portal.y};
  this.sound.play('portal'); this.startCutscene('skyPortal', {to, from: {x: p.x, y: p.y}, at, focus: {x: at.x, y: at.y - 14}});
  return true;
 },
 // Un golpe cerca de los Licons: te tiran un rayo y se van volando. Vuelven a los 5 minutos.
 checkLiconStrike(dx, dy, weapon) {
  if (this.biome !== 'skyright' || this.liconsAway() > 0) return false;
  const p = this.player, ranged = Z.petRangedWeapon(p.weapon), reach = ranged ? (weapon.range || 200) : (weapon.range || 45) + LICON_HERD.reach;
  const herd = this.world.npcs.filter(n => n.kind === 'licon' || (n.pet === 'licon' && n.wild));
  const struck = herd.filter(n => {
   const ox = n.x - p.x, oy = n.y - 14 - p.y, along = ox * dx + oy * dy, side = Math.abs(ox * dy - oy * dx);
   return Math.hypot(ox, oy) < 30 || (along > -6 && along <= reach && side <= (ranged ? 26 : Math.max(30, reach * .7)));
  });
  if (!struck.length) return false;
  this.scareLicons(struck[0]);
  return true;
 },
 scareLicons(first) {
  const p = this.player, herd = this.world.npcs.filter(n => n.kind === 'licon' || (n.pet === 'licon' && n.wild));
  const shooters = [first, ...herd.filter(n => n !== first && distance(n, p) < LICON_HERD.scare).sort((a, b) => distance(a, p) - distance(b, p))].slice(0, LICON_HERD.bolts);
  this.sound.play('thunder'); this.shake(5, .4);
  for (const n of shooters) { this.skyBolts.push({x0: n.x + (n.faceLeft ? -10 : 10), y0: n.y - 34, x1: p.x, y1: p.y - 14, t: 0, life: .4, seed: Math.random() * 99}); if (this.state === 'playing') this.hurtPlayer(Math.max(LICON_HERD.min, this.stats().maxHealth * LICON_HERD.share), 'licon', false, {pierce: true}); }
  this.effect(p.x, p.y - 44, 'miss', 1.2, {text: '¡Rayo!'});
  for (const n of herd) this.liconFlights.push({x: n.x, y: n.y, t: 0, faceLeft: p.x < n.x, orange: n.pet === 'licon', dx: (n.x - p.x) / (distance(n, p) || 1)});
  this.skyData().licon.back = finite(p.playTime) + LICON_HERD.away; this.liconsWereAway = true; this.syncSkyNpcs();
  this.emit('toast', {message: '⚡ Los Licons te tiraron un rayo y se fueron volando. Vuelven en unos 5 minutos.', error: true});
  return true;
 },
 /* ---------- Domesticar ---------- */
 // El chansín marrón: 10 nubes deliciosas. Lo que tengas, se lo vas dando.
 giveChansin(n) {
  const c = this.skyData().chansin, need = Z.CHANSIN_TAME.clouds, say = text => this.petSay(n, text);
  const give = Math.min(this.itemCount('cloudtreat'), need - c.clouds);
  if (!give) { say(c.clouds ? '*te mira la mano vacía y hace pucherito* Quiere más nubes deliciosas (' + c.clouds + '/' + need + '). Las vende Aurelio, en la aldea del cielo.' : '*te olfatea con muchas ganas, buscando algo rico* Dicen que le encantan las nubes deliciosas del puesto de Aurelio, en la aldea.'); return 'empty'; }
  for (let k = 0; k < give; k++) this.useCharge('cloudtreat');
  c.clouds += give; this.sound.play('pickup'); this.effect(n.x, n.y - 26, 'heart', 1.3);
  if (c.clouds >= need) { this.tamePet('chansin'); say('*se come la última nube, da tres vueltas en el lugar y se te pega a las piernas* ¡El chansín ya es tu compañero!'); return 'tamed'; }
  say('*se come las nubes de un bocado y aletea de contento* (' + c.clouds + '/' + need + ')'); return 'fed';
 },
 // El Licon naranja: una piedra mágica relámpago y una pluma de fénix.
 giveLicon(n) {
  const l = this.skyData().licon, say = text => this.petSay(n, text), given = [];
  if (!l.stone && this.stoneCount('lightning') > 0) { this.enchantData().stones.lightning--; l.stone = true; given.push('la piedra mágica relámpago'); }
  if (!l.feather && this.itemCount('phoenixfeather') > 0) { this.useCharge('phoenixfeather'); l.feather = true; given.push('la pluma de fénix'); }
  if (l.stone && l.feather) { this.tamePet('licon'); this.sound.play('thunder'); this.effect(n.x, n.y - 40, 'heart', 1.5); say('*se traga la piedra, se pone la pluma en la cresta, ruge al cielo y baja la cabeza para que te subas* ¡El Licon ya es tu compañero!'); return 'tamed'; }
  const missing = [...(l.stone ? [] : ['una piedra mágica relámpago']), ...(l.feather ? [] : ['una pluma de fénix (la vende Aurelio, en la aldea)'])];
  if (given.length) { this.sound.play('pickup'); this.effect(n.x, n.y - 40, 'heart', 1.2); say('*acepta ' + given.join(' y ') + ' y te mira distinto* Todavía quiere ' + missing.join(' y ') + '.'); return 'given'; }
  say('*te mira desde arriba, orgulloso. Las alas le chisporrotean* Parece que quiere ' + missing.join(' y ') + '.'); return 'missing';
 }
});
Z.UPDATERS = Z.UPDATERS || []; Z.UPDATERS.push(function (dt) { this.updateSky(dt); });

/* ---------- Ganchos sobre lo que ya existía ---------- */
// Al domesticar uno, el salvaje se va en el momento (como el mono del bosque).
const baseTame = P.tamePet;
P.tamePet = function () { const r = baseTame.apply(this, arguments); if (r && this.syncSkyNpcs) this.syncSkyNpcs(); return r; };
// Los vecinos y los bichos del cielo solo se mueven si estás en el cielo: así no gastan nada mientras tanto.
const baseNpcs = P.updateNpcs;
P.updateNpcs = function () {
 if (Z.isSky(this.biome) || !this.world) return baseNpcs.apply(this, arguments);
 const held = []; for (const n of this.world.npcs) if (n.sky && !n.static) { n.static = true; held.push(n); }
 try { return baseNpcs.apply(this, arguments); } finally { for (const n of held) n.static = false; }
};
const baseInteract = P.interact, baseNearby = P.nearbyAction, basePetInteract = P.petInteract, baseAttack = P.attack, baseUse = P.useItem;
const baseOffers = P.npcOffers, baseEmit = P.emit, baseRestore = P.restoreInventory, baseNew = P.newGame, baseRestoreGame = P.restore;
const nearGate = game => { const d = game.world && game.world.skyGate, p = game.player; return d && game.biome === 'skygate' && Math.hypot(p.x - (d.x + d.w / 2), p.y - (d.y + d.h)) < 36 ? d : null; };
P.interact = function () {
 if (this.state === 'playing' && !this.cutscene && !this.player.fishing && !(this.petTarget && this.petTarget()) && nearGate(this)) {
  this.sound.play('block'); this.emit('toast', {message: 'La puerta de los dioses no se mueve. Una voz muy suave, de muy lejos, te dice: «Todavía no».'}); return;
 }
 return baseInteract.apply(this, arguments);
};
P.nearbyAction = function () {
 const n = !this.player.fishing && this.petTarget && this.petTarget();
 if (n && n.wild && n.pet === 'chansin') return {item: n, label: 'Darle nubes deliciosas al chansín (☁ ' + this.itemCount('cloudtreat') + ' · ' + this.skyData().chansin.clouds + '/' + Z.CHANSIN_TAME.clouds + ')'};
 if (n && n.wild && n.pet === 'licon') { const l = this.skyData().licon; return {item: n, label: 'Ofrecerle algo al Licon naranja (' + (l.stone ? '✓' : '🟡') + ' piedra relámpago · ' + (l.feather ? '✓' : '🪶') + ' pluma de fénix)'}; }
 if (!n && nearGate(this)) return {item: this.world.skyGate, label: 'La puerta de los dioses · está cerrada'};
 return baseNearby.apply(this, arguments);
};
P.petInteract = function (n) {
 if (n.wild && n.pet === 'chansin') { this.player.dir = this.dirOf(n.x - this.player.x, n.y - this.player.y); n.follow = 0; n.wait = Math.max(n.wait || 0, 2.5); return this.giveChansin(n); }
 if (n.wild && n.pet === 'licon') { this.player.dir = this.dirOf(n.x - this.player.x, n.y - this.player.y); n.wait = Math.max(n.wait || 0, 3); return this.giveLicon(n); }
 return basePetInteract.apply(this, arguments);
};
P.attack = function (direction) {
 const sky = this.biome === 'skyright' && this.state === 'playing' && !this.cutscene, p = this.player;
 const weapon = Z.WEAPON_TYPES[p.weapon] || Z.WEAPON_TYPES.fists, [dx, dy] = sky ? this.attackVector(direction) : [0, 0];
 const r = baseAttack.apply(this, arguments);
 if (r && sky && this.state === 'playing') this.checkLiconStrike(dx, dy, weapon);
 return r;
};
P.useItem = function (id) {
 if (id === 'cloudtreat') return {ok: false, message: 'Las nubes deliciosas son para el chansín marrón del prado, en La tierra de los dioses. Acercate y apretá E.'};
 if (id === 'phoenixfeather') return {ok: false, message: 'La pluma de fénix es para el Licon naranja del risco, en La tierra de los dioses.'};
 return baseUse.apply(this, arguments);
};
// El puesto de Aurelio.
P.npcOffers = function (n) {
 if (this.npcShop(n) !== 'sky') return baseOffers.apply(this, arguments);
 const offer = (id, price) => { const item = Z.ITEMS[id]; return {id: 'buy:' + id, kind: 'buy', icon: item.icon, name: item.name, detail: item.detail, cost: {coins: price, materials: {}}, done: this.itemCount(id) >= Z.ITEM_STACK, doneText: 'Bolsa llena', note: 'En la bolsa: ' + this.itemCount(id) + '/' + Z.ITEM_STACK}; };
 return [offer('cloudtreat', PRICES.cloud), offer('phoenixfeather', PRICES.feather)].map(o => ({...o, missing: this.missingFor(o.cost)}));
};
const QUOTES = {licon: 'Le levanté la mano a un Licon. Error.'};
P.emit = function (type, detail = {}) {
 if (type === 'knockout' && QUOTES[detail.source]) detail.quote = QUOTES[detail.source];
 return baseEmit.call(this, type, detail);
};
// Guardados: las partidas de antes arrancan sin nubes dadas, sin nada para el Licon y con la manada en el risco.
P.restoreInventory = function (p, source) {
 baseRestore.apply(this, arguments);
 const sp = source.petProgress && typeof source.petProgress === 'object' ? source.petProgress : {}, c = sp.chansin || {}, l = sp.licon || {};
 p.petProgress = p.petProgress || {};
 p.petProgress.chansin = {clouds: Math.floor(clamp(finite(c.clouds), 0, Z.CHANSIN_TAME.clouds))};
 p.petProgress.licon = {stone: l.stone === true, feather: l.feather === true, back: clamp(finite(l.back), 0, finite(p.playTime) + LICON_HERD.away)};
 this.liconFlights = []; this.skyBolts = []; this.liconsWereAway = undefined;
};
P.newGame = function () { const r = baseNew.apply(this, arguments); this.liconFlights = []; this.skyBolts = []; this.liconsWereAway = undefined; this.skyData(); this.player.skyMap = SKY_MAP; return r; };
// v2.84: la zona se agrandó. Una partida guardada en el cielo con el mapa de antes pasa al lugar que le corresponde en el
// nuevo (si justo cae fuera del piso, al lado del portal). La marca skyMap dice con qué mapa se guardó.
const SKY_MAP = Z.SKY_MAP = 2;
Z.skyMoveSave = function (data) {
 const p = data && data.player;
 if (!p || p.skyMap >= SKY_MAP || !(Number(p.y) >= VIEW.y)) return data;
 let x = SX(Number(p.x)), y = SY(Number(p.y));
 if (!ground(x, y)) ({x, y} = SKY.arrive);
 return {...data, player: {...p, x, y, skyMap: SKY_MAP}};
};
// Si el fondo ya estaba hecho, el de la zona se vuelve a pintar con el mundo nuevo.
P.restore = function (data, ...rest) { const r = baseRestoreGame.call(this, Z.skyMoveSave(data), ...rest); this.skyWorld = null; if (this.player) this.player.skyMap = SKY_MAP; return r; };

/* ---------- El templo: el portal ahora se cruza ---------- */
const baseAltar = P.useGodsAltar;
P.useGodsAltar = function () {
 if (this.templeFlag && this.templeFlag('portal')) return this.crossSkyPortal('sky');
 return baseAltar.apply(this, arguments);
};
const baseTempleNearby = P.nearbyAction;
P.nearbyAction = function () {
 const r = baseTempleNearby.apply(this, arguments);
 if (r && r.item && r.item.type === 'taltar' && this.templeFlag('portal')) r.label = 'Cruzar el portal a La tierra de los dioses';
 return r;
};
// Con el portal abierto, el fondo del cielo se va pintando de a poco mientras estás en el templo: así no se traba al cruzar.
Z.UPDATERS.push(function () {
 if (/^temple/.test(this.biome || '') && this.templeFlag && this.templeFlag('portal') && Z.prepareSkyBackground) Z.prepareSkyBackground();
});
// Pisar el portal abierto también te lleva.
Z.UPDATERS.push(function () {
 if (this.state !== 'playing' || this.cutscene || this.biome !== 'templeleft' || !this.templeFlag || !this.templeFlag('portal')) return;
 const p = this.player, A = Z.TEMPLE.altar;
 if (Math.hypot(p.x - A.x, p.y - A.y) < 14) this.crossSkyPortal('sky');
});

/* ---------- La bolsa: el diario ---------- */
if (Z.STORY) {
 const ch = Z.STORY.find(c => c.id === 'portal');
 if (ch && !ch.steps.some(s => s.id === 'cruzar')) ch.steps.push({id: 'cruzar', title: 'Del otro lado', detail: 'Cruzá el portal celeste del altar circular.', done: game => !!game.questFlags[Z.SKY_FLAGS.arrived]});
}
Z.STORY_END = {title: 'La puerta de los dioses', note: 'La puerta de los dioses sigue cerrada. Seguí explorando.', text: 'Cruzaste el portal celeste y llegaste a La tierra de los dioses. Los ángeles te reciben de buena fe, pero la puerta de los dioses sigue cerrada. Del otro lado esperan Mera y Laro, y la historia completa de Zaktral.'};
})();
