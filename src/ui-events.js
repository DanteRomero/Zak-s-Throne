/* Ventanas de las fechas especiales (v2.56, events.js): las tiendas de Papá Noel, el Conejo de Pascua y la Parca,
   los encargos de la Parca y lo que juntaste, en la bolsa. */
(function () {
'use strict';
const Zak = window.Zak, game = window.zakGame, UI = Zak.UI, {el, button, paragraph, openModal, updateHud} = UI;
const C = Zak.FESTIVE_COINS;
const TITLES = {santa: ['Papá Noel', 'NAVIDAD Y AÑO NUEVO · PLAZA DE PALIHUE CITY'], bunny: ['El Conejo de Pascua', 'PASCUAS · PLAZA DE PALIHUE CITY'], reaper: ['La Parca', 'HALLOWEEN · PLAZA DE PALIHUE CITY']};
const COINS = {santa: ['gifts'], bunny: ['eggs'], reaper: ['candy', 'souls']};
const costText = cost => Object.entries(cost).map(([k, n]) => C[k].icon + ' ' + n).join(' + ');
const purse = (parent, coins) => {
 const f = game.festive(), box = el('p', 'shop-purse');
 box.append(el('span', '', 'Tenés'), el('strong', '', coins.map(k => C[k].icon + ' ' + f[k] + ' ' + (f[k] === 1 ? C[k].one : C[k].many)).join(' · ')));
 parent.append(box);
};

function showEventShop(n, message) {
 if (!game.player || !n) return;
 const shop = n.shop, [title, tag] = TITLES[shop];
 openModal(title, tag, parent => {
  purse(parent, COINS[shop]);
  if (message) paragraph(parent, message, 'hint shop-message');
  if (shop === 'reaper') {
   const q = game.reaperQuest(), box = el('div', 'request-box');
   box.append(el('strong', '', (q.ready ? '✓ ' : '◇ ') + 'Encargo de la Parca'));
   paragraph(box, q.ready ? '«Buen trabajo. Pasá a cobrar.»' : '«Tengo la agenda llena. Dame una mano con unos que se me escaparon.»')
   box.append(el('small', '', 'Derrotá ' + q.count + ' ' + q.what + (q.active ? ' · ' + q.have + '/' + q.count : '')), el('small', '', 'Recompensa: ◉ ' + q.coins));
   const actions = el('div', 'modal-actions');
   if (!q.active) actions.append(button('Aceptar el encargo', () => { const r = game.acceptReaperQuest(); showEventShop(n, r.message); updateHud(true); }, 'button primary'));
   else { const go = button(q.ready ? 'Cobrar el encargo' : 'Todavía no está', () => { const r = game.finishReaperQuest(); showEventShop(n, r.message); updateHud(true); }, 'button primary'); go.disabled = !q.ready; actions.append(go); }
   box.append(actions); parent.append(box);
  }
  parent.append(el('h3', 'smith-heading', shop === 'santa' ? 'Cambiá regalos' : shop === 'bunny' ? 'Cambiá huevos' : 'Cambiá dulces y almas'));
  for (const o of game.festiveOffers(shop)) {
   const row = el('div', 'shop-item' + (o.done ? ' sold-out' : '')), body = el('div');
   body.append(el('strong', '', o.icon + ' ' + o.name), el('small', '', o.detail));
   if (o.note) body.append(el('small', 'shop-note', o.note));
   if (o.missing.length && !o.done) body.append(el('small', 'shop-note', 'Te falta: ' + o.missing.join(', ')));
   const go = button(o.done ? o.doneText : costText(o.cost), () => { const r = game.festiveTrade(shop, o.id); showEventShop(n, r.message); updateHud(true); }, 'shop-buy');
   go.disabled = o.done || o.missing.length > 0; go.setAttribute('aria-label', 'Cambiar por ' + o.name);
   row.append(body, go); parent.append(row);
  }
  paragraph(parent, shop === 'santa' ? '🎁 Los regalos aparecen por todo el mapa: hay hasta cinco a la vez, y cuando agarrás uno sale otro en otro lado.' : shop === 'bunny' ? '🥚 Los huevos están escondidos por todo el mapa: de cerca se ven, de lejos apenas brillan. Y algunos moáis, muy de vez en cuando, regalan cosas.' : '🍬 Cada enemigo que cae suelta un dulce (en la dimensión de Zak no hay). Los jefes sueltan un alma 👻.', 'hint');
  paragraph(parent, 'Lo que juntás y lo que cambiás se queda en tu partida aunque termine la fecha.', 'hint');
 });
}

// La bolsa: lo que juntaste en las fechas y las armaduras especiales.
function bagSection(parent) {
 const p = game.player, f = game.festive(), owned = Object.values(Zak.EVENT_ARMORS).filter(a => game.hasEventArmor(a.id));
 const any = Object.keys(C).some(k => f[k] > 0) || owned.length;
 if (!any && !game.eventId) return;
 parent.append(el('h3', 'sheet-heading', 'Fechas especiales'));
 const tiles = el('div', 'bag-tiles');
 for (const [k, c] of Object.entries(C)) { const t = el('div', 'bag-tile' + (f[k] > 0 ? '' : ' off')); t.append(el('span', 'bag-tile-icon', c.icon), el('small', '', c.many[0].toUpperCase() + c.many.slice(1)), el('b', '', String(f[k]))); tiles.append(t); }
 parent.append(tiles);
 if (owned.length) {
  const grid = el('div', 'bag-grid');
  for (const a of owned) {
   const on = p.eventArmor === a.id, card = el('div', 'bag-item amulet' + (on ? ' chosen' : '')), head = el('div', 'bag-item-head');
   head.append(el('span', 'bag-item-icon', a.icon), el('strong', '', a.name)); if (on) head.append(el('span', 'bag-tag', 'PUESTA'));
   card.append(head, el('small', '', a.detail), el('small', 'shop-note', 'Mientras la tenés puesta reemplaza a la armadura del Taller.'));
   const acts = el('div', 'bag-actions'); acts.append(button(on ? 'Sacármela' : 'Ponérmela', () => { const r = game.wearArmor(on ? null : a.id); UI.showBag(r.message); updateHud(true); }, 'shop-buy'));
   card.append(acts); grid.append(card);
  }
  parent.append(grid);
 }
}
UI.bagSections = [...(UI.bagSections || []), bagSection];
UI.showEventShop = showEventShop;

const baseEvent = game.onEvent;
game.onEvent = (type, detail = {}) => {
 if (type === 'npc' && detail.npc && TITLES[detail.npc.shop]) return showEventShop(detail.npc);
 return baseEvent(type, detail);
};
})();
