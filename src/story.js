/* Historia principal: capítulos que guían al jugador desde que cae en Palihue City hasta el trono de Zak.
   El capítulo no se guarda: se calcula con lo que ya hiciste (questFlags y objetivos del diario), así las
   partidas viejas caen solas en su capítulo. Para alargar la historia, sumá capítulos al final de STORY:
   quien ya terminó los anteriores pasa solo al capítulo nuevo.
   Cada paso es el id de un objetivo del diario (game.quests()) o uno propio con {id, title, detail, done(game)}. */
(function () {
'use strict';
const Z = window.Zak, CPS = Z.CUTSCENE_CPS || 32;
const ENDING_FLAG = 'story_scene_ending';
const STORY = Z.STORY = [
 {id: 'comienzo', title: 'El comienzo',
  summary: 'Un anuncio en la compu, un portal violeta y caíste en Palihue City. Don Ramón dice que acá estás a salvo, pero vos querés volver a tu pieza. Primero, armate.',
  steps: ['bow', 'cave', 'stone', 'weeds', 'sword']},
 {id: 'mandan', title: 'Los que mandan',
  summary: 'En la aldea dicen que todo esto es de Zak, y que el que llega por el portal no vuelve. Para llegar a él hay que hacerse fuerte: el Capo y la Yarará son los primeros que te cierran el paso.',
  steps: ['level5', 'capo', 'yarara']},
 {id: 'tierra', title: 'Bajo tierra',
  summary: 'Cada jefe guarda una ofrenda, y dicen que con una de cada uno se abre el camino hasta Zak. Las que faltan están abajo de la Cueva del Eco.',
  steps: ['deep', 'vampire', 'deepest', 'golem']},
 {id: 'altar', title: 'El guardián del altar',
  summary: 'En el cementerio, al oeste de la aldea, está el altar del gobernante. Cerbero no deja que nadie se acerque.',
  steps: ['cerbero', 'altar']},
 {id: 'dimension', title: 'La dimensión de Zak',
  summary: 'Del otro lado del portal está la dimensión de Zak. La puerta del trono tiene llave, y la llave la tiene el Rey Mago.',
  steps: ['archmage']},
 {id: 'trono', title: 'El trono',
  summary: 'Zak te espera sentado en su trono. Si le ganás, quizás te devuelva a casa.',
  steps: ['zak', {id: 'home', title: 'De vuelta a casa', detail: 'Vencé a Zak y cruzá el portal que abre antes de que se cierre.', done: game => !!game.questFlags[ENDING_FLAG]}]},
 // v2.70: después de Zak. El mapa, las charlas y el templo están en temple.js.
 {id: 'dioses', title: 'Los tres dioses',
  summary: 'Zak no se murió ni te devolvió a casa. En la aldea hay alguien que lo enfrentó mucho antes que vos, y que pasó años averiguando quién es en realidad.',
  steps: [{id: 'ramon', title: 'Lo que sabe Don Ramón', detail: 'Hablá con Don Ramón en la plaza de la aldea. Dice que él también se enfrentó a Zak.', done: game => !!game.questFlags.story_temple_map},
   {id: 'puerta', title: 'La gema sabe', detail: 'Bajá a Las Entrañas con la gema dorada y buscá justo debajo del Gólem: cuanto más brilla, más cerca estás.', done: game => !!game.questFlags.story_temple_secret}]},
 {id: 'templo', title: 'El templo sagrado',
  summary: 'La puerta escondida da a un templo lleno de luz y de agua cristalina. Nadie llegó hasta acá en años, y los que lo cuidan no quieren visitas.',
  steps: [{id: 'triton', title: 'La sala de las aguas', detail: 'Subí por el templo y vencé al Tritón. Su Escama real abre la puerta de la derecha.', done: game => !!game.questFlags.defeat_triton},
   {id: 'medusa', title: 'La sala de las estatuas', detail: 'Cruzá la puerta derecha y vencé a Medusa. Su cascabel abre la puerta de la izquierda.', done: game => !!game.questFlags.defeat_medusa},
   {id: 'centaur', title: 'El guardián del altar circular', detail: 'Cruzá la puerta izquierda y vencé al Centauro que custodia el altar.', done: game => !!game.questFlags.defeat_centaur}]},
 {id: 'portal', title: 'La tierra de los dioses',
  summary: 'Las reliquias de los tres guardianes tiemblan cuando te acercás al altar circular. Don Ramón tenía razón: hay una forma de llegar al mundo de los dioses.',
  steps: [{id: 'abrir', title: 'El portal celeste', detail: 'Usá el altar circular, en la sala izquierda del templo, para abrir el portal a La tierra de los dioses.', done: game => !!game.questFlags.story_temple_portal}]}
];
// Lo que se ve cuando terminaste todos los capítulos que hay por ahora.
Z.STORY_END = {title: 'El portal celeste', text: 'El portal a La tierra de los dioses está abierto, pero todavía no te deja cruzar. Del otro lado esperan Mera y Laro, y la historia completa de Zaktral. Mientras tanto, los guardianes del templo vuelven cada hora.'};
const LINES = Z.STORY_LINES = {
 what: '¡¿Qué?! Pero esta no es mi dimensión… ¡No me llevó a mi casa!',
 laugh: 'JA, JA, JA…',
 zak: '¿Creíste que ibas a volver? Esta es tu nueva dimensión. ¡Disfrutala!'
};
const heroName = game => (Z.CHARACTERS.find(c => c.id === game.player.characterId) || Z.CHARACTERS[0]).name;
const read = text => text.length / CPS + .6;
const wait = s => { s.line.wait = true; };

// Final (por ahora): cruzás el portal de Zak, caés en la aldea y te das cuenta de que no volviste a casa.
const T = {what: .9}; T.laugh = T.what + read(LINES.what); T.zak = T.laugh + read(LINES.laugh); T.end = T.zak + read(LINES.zak) + .4;
Z.SCENES.storyEnding = {steps: [
 {at: 0, run(s) { const p = this.player; p.dir = 'down'; s.focus = {x: p.x, y: p.y - 14}; this.shake(3, .3); }},
 {at: T.what, skip: true, run(s) { this.say(s, heroName(this), LINES.what); wait(s); }},
 {at: T.laugh, skip: true, run(s) { this.say(s, 'Zak', LINES.laugh); Object.assign(s.line, {voice: 'zak', quiet: true}); wait(s); this.sound.play('laugh'); this.shake(2, 1.2); }},
 {at: T.zak, skip: true, run(s) { this.say(s, 'Zak', LINES.zak); s.line.voice = 'zak'; wait(s); this.sound.play('thunder'); this.shake(5, .6); s.flashAt = s.t; s.flashColor = '130,50,220'; }},
 {at: T.end, skip: true, run() { this.endCutscene(); this.updateStory(); this.emit('toast', {message: '✦ Esta es tu nueva dimensión… Don Ramón te está mirando desde la plaza. Parece que quiere contarte algo.'}); }}
], tick(s) {
 // Mientras habla, mira para los dos lados buscando su casa.
 const l = s.line; if (l && l.speaker !== 'Zak' && s.t < T.laugh) this.player.dir = Math.floor(s.t * 1.6) % 2 ? 'left' : 'right';
 else this.player.dir = 'down';
}};

const stepOf = (game, quests, step) => {
 if (typeof step !== 'string') return {id: step.id, title: step.title, detail: step.detail, done: !!step.done(game)};
 const q = quests.find(x => x.id === step); return {id: step, title: q.title, detail: q.detail, done: q.done};
};
Object.assign(Z.Game.prototype, {
 // Todos los capítulos con sus pasos, cuál es el actual y el próximo paso. Sin jugador, null.
 story() {
  if (!this.player) return null;
  const quests = this.quests(), chapters = STORY.map((c, i) => {
   const steps = c.steps.map(step => stepOf(this, quests, step));
   return {id: c.id, number: i + 1, title: c.title, summary: c.summary, steps, done: steps.every(x => x.done)};
  });
  // Si terminaste un capítulo, los anteriores también cuentan aunque te hayas salteado algún paso (por ejemplo, la espada).
  for (let i = chapters.length - 2; i >= 0; i--) if (chapters[i + 1].done) chapters[i].done = true;
  const current = chapters.find(c => !c.done) || null;
  return {chapters, current, finished: !current, next: current ? current.steps.find(x => !x.done) : null, total: chapters.length};
 },
 // Avisa una sola vez cuando terminás un capítulo. Con `silent` solo lo marca (para las partidas que se cargan).
 updateStory(silent = false) {
  const st = this.story(); if (!st) return;
  for (const c of st.chapters) {
   const flag = 'story_done_' + c.id; if (!c.done || this.questFlags[flag]) continue;
   this.questFlags[flag] = true; if (silent) continue;
   const next = st.chapters[c.number];
   // El último lo cierra la escena final, que ya lo cuenta.
   if (next) this.emit('toast', {message: '✦ Capítulo ' + c.number + ' completo: ' + c.title + '. Empieza el capítulo ' + next.number + ': ' + next.title + '.'});
  }
 },
 // Al cruzar el portal de Zak por primera vez (o la primera vez desde que existe la historia), la escena final.
 playStoryEnding() {
  if (!this.questFlags.defeat_zak || this.questFlags[ENDING_FLAG]) return false;
  // El estado cambia ya: si guardás a mitad de la escena, no se repite.
  this.questFlags[ENDING_FLAG] = true; this.startCutscene('storyEnding'); return true;
 }
});
const baseCheck = Z.Game.prototype.checkQuests, baseRestore = Z.Game.prototype.restore;
Z.Game.prototype.checkQuests = function () { baseCheck.call(this); if (!this.cutscene || this.cutscene.id !== 'storyEnding') this.updateStory(); };
Z.Game.prototype.restore = function (...args) { const result = baseRestore.apply(this, args); this.updateStory(true); return result; };

// Diario: la historia arriba de todo, con el capítulo actual y el paso que sigue.
const UI = Z.UI = Z.UI || {};
function showStory(game, back) {
 const {el, paragraph, openModal} = Z.UI, st = game.story(); if (!st) return;
 openModal('Historia', 'DIARIO DE VIAJE · LA HISTORIA', parent => {
  st.chapters.forEach(c => {
   const state = c.done ? 'done' : c === st.current ? 'current' : 'locked', box = el('div', 'story-chapter ' + state);
   box.append(el('h3', 'sheet-heading', 'Capítulo ' + c.number + ' · ' + (state === 'locked' ? '???' : c.title) + (c.done ? ' ✓' : '')));
   if (state !== 'locked') box.append(el('p', 'story-summary', c.summary));
   if (state === 'current') {
    const list = el('div', 'journal-list');
    c.steps.forEach(step => { const row = el('div', 'journal-task' + (step.done ? ' done' : '')), body = el('div');
     body.append(el('strong', '', step.title), el('small', '', step.detail)); row.append(el('b', 'journal-check', step.done ? '✓' : '◇'), body); list.append(row); });
    box.append(list);
   }
   parent.append(box);
  });
  if (st.finished) { const end = el('div', 'story-chapter end'); end.append(el('h3', 'sheet-heading', Z.STORY_END.title), el('p', 'story-summary', Z.STORY_END.text), el('p', 'story-more', 'Continuará…')); parent.append(end); }
  else paragraph(parent, 'Los objetivos que no son de la historia siguen en el diario, con su guita para reclamar.', 'hint');
 }, back);
}
UI.showStory = showStory;
UI.journalSections = [...(UI.journalSections || []), (parent, back, blocks) => {
 const game = window.zakGame, st = game && game.story && game.story(); if (!st || !blocks) return;
 const {el, button} = Z.UI, card = button('', () => showStory(game, back), 'journal-story');
 const label = st.finished ? 'CONTINUARÁ…' : 'CAPÍTULO ' + st.current.number + ' DE ' + st.total;
 card.append(el('span', 'journal-story-label', '📜 HISTORIA · ' + label), el('strong', '', st.finished ? Z.STORY_END.title : st.current.title),
  el('small', '', st.finished ? (Z.STORY_END.note || 'Todavía no se puede cruzar. Seguí explorando.') : 'Ahora: ' + st.next.title + ' — ' + st.next.detail));
 card.setAttribute('aria-label', 'Historia · ' + label); parent.insertBefore(card, blocks);
}];
})();
