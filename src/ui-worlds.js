/* Ventanas de los mundos compartidos (v2.65): el inicio con «Solo» y «Mundo compartido», la lista de mundos,
   crear y entrar con código, cada mundo con sus jugadores, y adentro del juego: jugadores, chat, regalos y ranking. */
(function () {
'use strict';
const Zak = window.Zak, game = window.zakGame, W = Zak.Worlds, UI = Zak.UI;
const {el, button, paragraph, openModal, hideModal, toast, confirmAction, iconed} = UI;
const $ = id => document.getElementById(id);
const character = id => Zak.CHARACTERS.find(c => c.id === id) || Zak.CHARACTERS[0];
const zoneName = z => Zak.BIOME_NAMES[z] || 'por ahí';
const fmt = n => Number(n || 0).toLocaleString('es-AR');
let pending = null, view = null, worldsSeen = null;

/* ---------- Inicio: Solo y Mundo compartido ---------- */
function modeView(solo) {
 $('mode-actions').classList.toggle('hidden', solo); $('solo-actions').classList.toggle('hidden', !solo);
 document.querySelector('#menu-screen .exit-link#exit-game').classList.toggle('hidden', solo);
 (solo ? $('new-game') : $('solo-button')).focus();
}
$('solo-button').addEventListener('click', () => modeView(true));
$('solo-back').addEventListener('click', () => modeView(false));
$('worlds-button').addEventListener('click', () => showWorlds());
function updateCount(list) { if (list) worldsSeen = list.length; const tag = $('worlds-count'); tag.textContent = worldsSeen === null ? '' : worldsSeen + ' / ' + W.LIMITS.worlds; tag.classList.toggle('hidden', !tag.textContent); }
UI.onMenu = () => { if (W.active()) W.stop(); pending = null; modeView(false); updateCount(); updateChat(); };
updateCount();

/* ---------- Lista de mundos ---------- */
const summaryText = s => s ? character(s.c).name + ', nivel ' + s.l : 'Sin personaje todavía';
function showWorlds(message = '') {
 view = 'worlds';
 openModal('Mundo compartido', 'JUGAR CON AMIGOS · CADA UNO CON LO SUYO', parent => {
  if (!W.available()) { paragraph(parent, 'Para jugar con amigos hay que conectar el juego a Supabase (ver docs/WORLDS.md).'); return; }
  if (!W.signedIn()) {
   paragraph(parent, 'Para jugar en un mundo compartido necesitás una cuenta: tu personaje de cada mundo se guarda en la nube y te sigue a cualquier dispositivo.');
   const actions = el('div', 'modal-actions'); actions.append(button('Entrar o crear una cuenta', () => UI.showCloud(), 'button primary')); parent.append(actions); return;
  }
  paragraph(parent, 'En un mundo compartido cada uno tiene su personaje y su progreso. Se ven en las zonas seguras: la aldea, la guardería, el Santuario y la Feria. Afuera, cada uno pelea con sus propios enemigos.', 'hint');
  if (message) paragraph(parent, message, 'hint shop-message');
  const list = el('div', 'world-list'); list.append(el('p', 'hint', 'Cargando tus mundos…')); parent.append(list);
  const actions = el('div', 'inline-actions world-actions'), create = button('＋ Crear un mundo', showCreate, 'button primary'), join = button('Entrar con un código', showJoin);
  actions.append(create, join); parent.append(actions);
  W.mine().then(worlds => {
   if (view !== 'worlds') return; updateCount(worlds); list.replaceChildren();
   if (!worlds.length) list.append(el('p', 'journal-empty', 'Todavía no estás en ningún mundo. Creá uno y pasale el código a tus amigos, o entrá con el código de otro.'));
   worlds.forEach(w => {
    const btn = button('', () => showWorld(w), 'save-slot world-slot'), content = el('span', 'slot-content');
    content.append(el('strong', '', w.name), el('small', '', 'Código ' + w.code + ' · ' + w.members.length + ' de ' + W.LIMITS.members + ' · ' + summaryText(w.mine) + (w.isOwner ? ' · ♛ lo creaste vos' : '')));
    btn.append(el('span', 'slot-index', '☍'), content, el('span', 'slot-arrow', '→')); list.append(btn);
   });
   create.disabled = join.disabled = worlds.length >= W.LIMITS.worlds;
   if (worlds.length >= W.LIMITS.worlds) paragraph(parent, 'Llegaste a los ' + W.LIMITS.worlds + ' mundos. Para sumar otro, salí de alguno.', 'hint');
  }).catch(error => { if (view !== 'worlds') return; list.replaceChildren(el('p', 'cloud-error', error.message)); });
 }, null);
}
function nickField(form, value) {
 const wrap = el('label', 'cloud-field'), input = el('input'); wrap.append(el('span', '', 'Tu apodo en el mundo')); input.maxLength = W.LIMITS.nick; input.value = value || Zak.Ranking.profile().name || ''; input.spellcheck = false; wrap.append(input); form.append(wrap); return input;
}
function checkNick(input) { const check = Zak.Ranking.checkName(input.value); if (!check.name) throw new Error('Escribí tu apodo.'); if (check.error) throw new Error(check.error); return check.name; }
function checkWorldName(value) { const name = String(value || '').replace(/\s+/g, ' ').trim().slice(0, W.LIMITS.name); if (!name) throw new Error('Ponele un nombre al mundo.'); if (Zak.Ranking.offensive(name)) throw new Error('Ese nombre no está permitido. Elegí otro.'); return name; }
function form(parent, fields, label, action) {
 const node = el('form', 'cloud-form'), error = el('p', 'cloud-error'), actions = el('div', 'modal-actions'), submit = button(label, () => {}, 'button primary'); submit.type = 'submit';
 const inputs = fields(node); actions.append(submit); node.append(actions, error); error.setAttribute('role', 'alert');
 node.addEventListener('submit', async event => {
  event.preventDefault(); error.textContent = ''; submit.disabled = true;
  try { await action(inputs); } catch (failure) { error.textContent = failure.message; submit.disabled = false; }
 });
 parent.append(node); return node;
}
function showCreate() {
 view = 'create';
 openModal('Crear un mundo', 'MUNDO COMPARTIDO', parent => {
  paragraph(parent, 'Te damos un código de 6 letras para pasarles a tus amigos. Entran hasta ' + W.LIMITS.members + ' y el mundo queda guardado: vuelven cuando quieran.');
  form(parent, node => {
   const wrap = el('label', 'cloud-field'), name = el('input'); wrap.append(el('span', '', 'Nombre del mundo')); name.maxLength = W.LIMITS.name; name.placeholder = 'Los de Palihue'; name.spellcheck = false; wrap.append(name); node.append(wrap);
   return {name, nick: nickField(node)};
  }, 'Crear el mundo', async ({name, nick}) => { const w = await W.create(checkWorldName(name.value), checkNick(nick)); toast('¡Mundo creado! Pasales el código ' + w.code + ' a tus amigos.'); showWorld(w); });
 }, () => showWorlds());
}
function showJoin() {
 view = 'join';
 openModal('Entrar con un código', 'MUNDO COMPARTIDO', parent => {
  paragraph(parent, 'Pedile el código al que creó el mundo. Vas a empezar con un personaje nuevo: no se trae nada de tus partidas de Solo.');
  form(parent, node => {
   const wrap = el('label', 'cloud-field'), code = el('input'); wrap.append(el('span', '', 'Código del mundo')); code.maxLength = 6; code.placeholder = 'ABC123'; code.autocapitalize = 'characters'; code.spellcheck = false; code.className = 'world-code-input'; wrap.append(code); node.append(wrap);
   return {code, nick: nickField(node)};
  }, 'Entrar al mundo', async ({code, nick}) => { const w = await W.join(code.value, checkNick(nick)); toast('Entraste a «' + w.name + '».'); showWorld(w); });
 }, () => showWorlds());
}

/* ---------- Un mundo ---------- */
function showWorld(w) {
 view = 'world';
 openModal(w.name, 'MUNDO COMPARTIDO · CÓDIGO ' + w.code, parent => {
  const code = el('div', 'world-code'); code.append(el('small', '', 'Código para invitar'), el('strong', '', w.code));
  const copy = button('Copiar', () => { (navigator.clipboard ? navigator.clipboard.writeText(w.code) : Promise.reject()).then(() => toast('Código copiado.'), () => toast('Anotalo: ' + w.code)); }, 'shop-buy'); code.append(copy); parent.append(code);
  parent.append(el('h3', 'sheet-heading', 'Jugadores · ' + w.members.length + ' de ' + W.LIMITS.members));
  const list = el('div', 'journal-list');
  w.members.forEach(m => {
   const row = el('div', 'journal-task world-member'), body = el('div'), mine = m.me;
   body.append(el('strong', '', m.nick + (m.user_id === w.owner ? ' ♛' : '') + (mine ? ' · vos' : '')), el('small', '', summaryText(m.summary) + (m.summary && m.summary.ch ? ' · capítulo ' + Math.min(m.summary.ch, Zak.STORY ? Zak.STORY.length : 6) : '')));
   row.append(el('b', 'journal-check', m.summary ? '◆' : '◇'), body);
   if (w.isOwner && !mine) row.append(button('Sacar', () => confirmAction('¿Sacar a ' + m.nick + '?', 'Sale del mundo, se borra su personaje de este mundo y no puede volver a entrar con el código.', async () => {
    try { await W.kick(w.id, m.user_id); toast(m.nick + ' ya no está en el mundo.'); } catch (error) { toast(error.message, true); }
    reopen(w);
   }, () => showWorld(w), 'Sacarlo'), 'shop-buy world-kick'));
   list.append(row);
  });
  parent.append(list);
  const actions = el('div', 'modal-actions');
  actions.append(button(w.mine ? 'Jugar con ' + summaryText(w.mine) : 'Crear tu personaje en este mundo', () => play(w), 'button primary'));
  const more = el('div', 'pause-grid');
  more.append(iconed(button('Ranking del mundo', () => showWorldRanking(w, () => showWorld(w))), '♛'), iconed(button('Tu apodo: ' + (w.nick || '—'), () => showNick(w)), '✎'));
  if (w.isOwner) more.append(iconed(button('Cambiar el nombre', () => showRename(w)), '✎'));
  more.append(iconed(button('Salir del mundo', () => confirmAction('¿Salir de «' + w.name + '»?', 'Se borra tu personaje de este mundo y su progreso. Para volver vas a necesitar el código y empezar de nuevo.' + (w.isOwner && w.members.length > 1 ? ' El mundo queda a cargo del que entró primero después de vos.' : w.members.length <= 1 ? ' Como sos el único, el mundo se borra.' : ''), async () => {
   try { await W.leave(w.id); toast('Saliste de «' + w.name + '».'); showWorlds(); } catch (error) { toast(error.message, true); showWorld(w); }
  }, () => showWorld(w), 'Salir del mundo'), 'button secondary leave'), '⌂'));
  if (w.isOwner) more.append(iconed(button('Borrar el mundo', () => confirmAction('¿Borrar «' + w.name + '» para todos?', 'Se borra el mundo entero: los personajes y el progreso de ' + (w.members.length === 1 ? 'tu personaje' : 'los ' + w.members.length + ' jugadores') + ', los regalos sin abrir y el ranking del mundo. El código deja de andar. No se puede deshacer. Tus partidas de Solo no se tocan.', async () => {
   try { await W.remove(w.id); toast('Borraste «' + w.name + '».'); showWorlds(); } catch (error) { toast(error.message, true); showWorld(w); }
  }, () => showWorld(w), 'Borrar el mundo'), 'button secondary leave world-delete'), '🗑'));
  actions.append(more); parent.append(actions);
 }, () => showWorlds());
}
async function reopen(w) { try { const fresh = (await W.mine()).find(x => x.id === w.id); if (fresh) showWorld(fresh); else showWorlds(); } catch (_) { showWorlds(); } }
function showNick(w) {
 openModal('Tu apodo en «' + w.name + '»', 'MUNDO COMPARTIDO', parent => {
  form(parent, node => ({nick: nickField(node, w.nick)}), 'Guardar el apodo', async ({nick}) => { await W.setNick(w.id, checkNick(nick)); toast('Listo.'); reopen(w); });
 }, () => showWorld(w));
}
function showRename(w) {
 openModal('Nombre del mundo', 'SOLO LO CAMBIA QUIEN LO CREÓ', parent => {
  form(parent, node => { const wrap = el('label', 'cloud-field'), name = el('input'); wrap.append(el('span', '', 'Nombre del mundo')); name.maxLength = W.LIMITS.name; name.value = w.name; wrap.append(name); node.append(wrap); return {name}; },
   'Guardar el nombre', async ({name}) => { await W.rename(w.id, checkWorldName(name.value)); toast('El mundo ahora se llama «' + checkWorldName(name.value) + '».'); reopen(w); });
 }, () => showWorld(w));
}
// Entrar a jugar: con personaje, se carga; sin personaje, se elige uno nuevo.
async function play(w) {
 let progress;
 try { progress = await W.progress(w); } catch (error) { toast(error.message, true); return; }
 if (!progress) {
  pending = w; UI.showCharacters();
  const head = document.querySelector('#character-screen .page-heading .eyebrow'); if (head) head.textContent = 'PERSONAJE NUEVO PARA «' + w.name.toUpperCase() + '»';
  return;
 }
 try {
  Zak.Game.migrateSave(progress.data); game.restore(progress.data, null); W.enter(game, w);
  UI.autoFullscreen(); hideModal(false); UI.showPlaying(); toast('Entraste a «' + w.name + '». Tu progreso se guarda solo.');
  if (progress.upload) W.save(); W.claim(); updateChat();
 } catch (error) { toast('No se pudo cargar tu personaje: ' + error.message, true); }
}
// Lo llama ui.js después de crear el personaje: si venía de un mundo, la partida es de ese mundo.
UI.takePendingWorld = () => { const w = pending; pending = null; const head = document.querySelector('#character-screen .page-heading .eyebrow'); if (head) head.textContent = 'TU HISTORIA, TU PERSONAJE'; return w; };
UI.startInWorld = w => { W.enter(game, w); W.save().then(ok => { if (!ok) toast('Tu personaje quedó en este dispositivo; se sube cuando vuelva la conexión.', true); }); updateChat(); };
document.querySelectorAll('[data-back="menu"]').forEach(node => node.addEventListener('click', () => { if (pending) { pending = null; const head = document.querySelector('#character-screen .page-heading .eyebrow'); if (head) head.textContent = 'TU HISTORIA, TU PERSONAJE'; } }));

/* ---------- Adentro del juego ---------- */
UI.worldPauseButtons = () => {
 const online = W.players().filter(p => p.online).length;
 return [
  iconed(button('Guardar ahora', async () => { const ok = await W.save(); toast(ok ? 'Progreso guardado en el mundo.' : 'Quedó guardado en este dispositivo; la nube no respondió (' + W.state.saveError + ').', !ok); UI.showPause(); }), '💾'),
  iconed(button('Jugadores · ' + online + ' conectado' + (online === 1 ? '' : 's'), () => showPlayers()), '☍'),
  iconed(button('Chat del mundo', () => showChat(UI.showPause)), '💬'),
  iconed(button('Ranking del mundo', () => showWorldRanking(W.world(), UI.showPause)), '♛')
 ];
};
UI.leaveWorld = () => confirmAction('¿Volver al inicio?', 'Tu progreso se guarda en el mundo antes de salir.', async () => {
 const ok = await W.save(); if (!ok) toast('No se pudo subir a la nube: quedó guardado en este dispositivo y se sube la próxima vez que entres.', true);
 UI.showMenu();
}, UI.showPause, 'Guardar y salir');
UI.pauseWorldLine = () => { const w = W.world(); return w ? 'Mundo «' + w.name + '»' + (W.state.connected ? '' : ' · sin conexión') : ''; };

function showPlayers() {
 view = 'players';
 openModal('Jugadores del mundo', 'MUNDO «' + (W.world() || {}).name + '»', parent => {
  const safe = Zak.isSafe(game.biome);
  paragraph(parent, 'Se ven en las zonas seguras. Para regalarle algo a alguien, tenés que estar en una zona segura.', 'hint');
  const list = el('div', 'journal-list');
  W.players().forEach(p => {
   const row = el('div', 'journal-task world-member' + (p.online ? '' : ' offline')), body = el('div');
   body.append(el('strong', '', p.nick + (p.owner ? ' ♛' : '') + (p.me ? ' · vos' : '')), el('small', '', (p.character ? character(p.character).name + ', nivel ' + p.level : 'Sin personaje todavía') + ' · ' + (p.online ? (Zak.isSafe(p.zone) ? '🏠 ' : '⚔ ') + zoneName(p.zone) : 'Desconectado')));
   row.append(el('b', 'journal-check', p.online ? '●' : '○'), body);
   if (!p.me && p.online && safe) row.append(button('🎁 Regalar', () => showGift(p), 'shop-buy'));
   list.append(row);
  });
  parent.append(list);
  if (!W.state.connected) paragraph(parent, 'Sin conexión con el mundo: reintentando…', 'cloud-error');
 }, UI.showPause);
}
function showGift(target) {
 view = 'gift';
 openModal('Regalo para ' + target.nick, 'MUNDO COMPARTIDO', parent => {
  const p = game.player, inputs = {coins: null, items: {}, materials: {}};
  paragraph(parent, 'Elegí qué le mandás. Le llega aunque esté peleando o desconectado: lo recibe la próxima vez que entra.', 'hint');
  const number = (label, max) => { const wrap = el('label', 'gift-row'), input = el('input'); input.type = 'number'; input.min = 0; input.max = max; input.value = 0; input.inputMode = 'numeric'; wrap.append(el('span', '', label), input, el('small', '', 'de ' + fmt(max))); return [wrap, input]; };
  const [coinRow, coins] = number('◉ Guita', Math.min(p.coins || 0, W.LIMITS.coins)); inputs.coins = coins; parent.append(coinRow);
  const owned = game.ownedItems(), mats = Object.keys(Zak.MATERIALS).filter(k => (p.materials[k] || 0) > 0);
  if (owned.length) { parent.append(el('h3', 'sheet-heading', 'De la bolsa')); owned.forEach(id => { const [row, input] = number(Zak.ITEMS[id].icon + ' ' + Zak.ITEMS[id].name, game.itemCount(id)); inputs.items[id] = input; parent.append(row); }); }
  if (mats.length) { parent.append(el('h3', 'sheet-heading', 'Materiales')); mats.forEach(id => { const [row, input] = number(Zak.MATERIALS[id].icon + ' ' + Zak.MATERIALS[id].name, p.materials[id]); inputs.materials[id] = input; parent.append(row); }); }
  const error = el('p', 'cloud-error'), actions = el('div', 'modal-actions'), send = button('Mandar el regalo', async () => {
   error.textContent = ''; send.disabled = true;
   const read = map => Object.fromEntries(Object.entries(map).map(([k, input]) => [k, Number(input.value) || 0]));
   try { await W.gift(target.user_id, {coins: Number(coins.value) || 0, items: read(inputs.items), materials: read(inputs.materials)}); toast('🎁 Le mandaste el regalo a ' + target.nick + '.'); showPlayers(); }
   catch (failure) { error.textContent = failure.message; send.disabled = false; }
  }, 'button primary');
  actions.append(send); parent.append(actions, error);
 }, showPlayers);
}

/* ---------- Chat ---------- */
let chatLog = null;
function chatLine(line) { const row = el('p', 'chat-line' + (line.mine ? ' mine' : '')); row.append(el('b', '', line.n + ': '), document.createTextNode(line.t)); return row; }
function showChat(back = null) {
 view = 'chat'; W.state.unread = 0; updateChat();
 openModal('Chat del mundo', 'MUNDO «' + (W.world() || {}).name + '» · LO LEEN TODOS LOS DEL MUNDO', parent => {
  chatLog = el('div', 'chat-log'); chatLog.setAttribute('aria-live', 'polite');
  W.state.chat.forEach(line => chatLog.append(chatLine(line)));
  if (!W.state.chat.length) chatLog.append(el('p', 'hint chat-empty', 'Todavía no hay mensajes. ¡Saludá!'));
  parent.append(chatLog);
  const emotes = el('div', 'chat-emotes');
  Object.entries(W.EMOTES).forEach(([id, e]) => emotes.append(button(e.icon + ' ' + e.label, () => { const r = W.emote(id); if (!r.ok && r.message) toast(r.message, true); else if (r.ok) hideModal(); }, 'shop-buy')));
  parent.append(emotes);
  const formNode = el('form', 'chat-form'), input = el('input'), sendButton = button('Mandar', () => {}, 'button primary'); sendButton.type = 'submit';
  input.maxLength = W.LIMITS.chat; input.placeholder = 'Escribí un mensaje…'; input.autocomplete = 'off'; input.id = 'chat-input';
  formNode.append(input, sendButton);
  formNode.addEventListener('submit', event => { event.preventDefault(); const r = W.say(input.value); if (r.ok) input.value = ''; else toast(r.message, true); input.focus(); });
  parent.append(formNode);
  paragraph(parent, 'Los gestos se ven arriba de tu personaje en las zonas seguras. Las malas palabras se tapan con ***.', 'hint');
  chatLog.scrollTop = chatLog.scrollHeight; if (!UI.isTouch()) setTimeout(() => input.focus(), 30);
 }, back);
}
function updateChat() {
 const btn = $('chat-button'), badge = $('chat-badge'); if (!btn) return;
 btn.classList.toggle('hidden', !W.active()); btn.classList.toggle('offline', W.active() && !W.state.connected);
 badge.textContent = W.state.unread > 9 ? '9+' : String(W.state.unread); badge.classList.toggle('hidden', !W.state.unread);
}
$('chat-button').addEventListener('click', () => showChat(null));
W.on(what => {
 if (what && what.chat) {
  const open = view === 'chat' && chatLog && chatLog.isConnected;
  if (open) { const empty = chatLog.querySelector('.chat-empty'); if (empty) empty.remove(); chatLog.append(chatLine(what.chat)); chatLog.scrollTop = chatLog.scrollHeight; W.state.unread = 0; }
  else if (!what.chat.mine) toast('💬 ' + what.chat.n + ': ' + what.chat.t);
 }
 if (what && what.gone) {
  UI.showMenu();
  toast(what.gone === 'deleted' ? 'El creador borró el mundo «' + what.name + '». Tus partidas de Solo siguen como estaban.' : 'Ya no sos parte del mundo «' + what.name + '».', true);
 }
 if (what === 'players' && !$('modal-overlay').classList.contains('hidden') && $('modal-title').textContent === 'Jugadores del mundo') showPlayers();
 updateChat();
});

/* ---------- Ranking del mundo ---------- */
const TABS = [['l', 'Nivel'], ['k', 'Enemigos'], ['b', 'Jefes'], ['z', 'Récord Zak'], ['m', 'Medallas']];
function showWorldRanking(w, back, sort = 'l') {
 if (!w) return; view = 'ranking';
 openModal('Ranking de «' + w.name + '»', 'SOLO LOS DE ESTE MUNDO', parent => {
  const tabs = el('div', 'rank-tabs');
  TABS.forEach(([id, label]) => { const tab = button(label, () => showWorldRanking(w, back, id), 'rank-tab' + (sort === id ? ' selected' : '')); tab.setAttribute('aria-pressed', String(sort === id)); tabs.append(tab); });
  const list = el('div', 'rank-list'); list.append(el('p', 'hint', 'Cargando…')); parent.append(tabs, list);
  if (W.active() && game.player) W.save();
  W.mine().then(worlds => {
   if (view !== 'ranking') return; const fresh = worlds.find(x => x.id === w.id) || w;
   let rows = fresh.members.filter(m => m.summary);
   rows = sort === 'z' ? rows.filter(m => m.summary.z > 0).sort((a, b) => a.summary.z - b.summary.z) : rows.sort((a, b) => b.summary[sort] - a.summary[sort] || b.summary.l - a.summary.l);
   list.replaceChildren();
   if (!rows.length) { list.append(el('p', 'hint', sort === 'z' ? 'En este mundo todavía nadie venció a Zak.' : 'Todavía nadie tiene personaje en este mundo.')); return; }
   const head = el('div', 'rank-row rank-head'); ['#', 'Jugador', 'Nvl.', sort === 'z' ? 'Tiempo' : sort === 'm' ? 'Medallas' : sort === 'b' ? 'Jefes' : 'Enemigos', 'Jefes'].forEach(t => head.append(el('span', '', t))); list.append(head);
   rows.forEach((m, i) => {
    const row = el('div', 'rank-row' + (m.me ? ' mine' : '') + (i < 3 ? ' top' : '')), who = el('span', 'rank-player');
    who.append(el('strong', '', m.nick), el('small', '', character(m.summary.c).name));
    const value = sort === 'z' ? Zak.formatTime(m.summary.z) : sort === 'm' ? '🏅 ' + m.summary.m : sort === 'b' ? m.summary.b : m.summary.k;
    row.append(el('span', 'rank-pos', i < 3 ? ['♛', '②', '③'][i] : i + 1), who, el('span', '', m.summary.l), el('span', '', value), el('span', '', m.summary.b)); list.append(row);
   });
   paragraph(parent, 'Se actualiza cada vez que alguien guarda (solo, cada minuto).', 'hint');
  }).catch(error => { if (view === 'ranking') list.replaceChildren(el('p', 'cloud-error', error.message)); });
 }, back);
}
UI.showWorlds = showWorlds;
})();
