/* Ventanas de los encantamientos (v2.55): la mesa mágica, Baltasar el hechicero, la bolsa y la barra de armas. */
(function () {
'use strict';
const Zak = window.Zak, game = window.zakGame, UI = Zak.UI, {el, button, paragraph, openModal, hideModal, updateHud} = UI;
const E = Zak.ENCHANT, ENCH = Zak.ENCHANTS, STONES = Zak.STONES;
const ICONS = {bow: '🏹', sword: '🗡', stone: '🪨', elemental: '✨'};
const tags = list => list.length ? list.map(k => ENCH[k].icon + ' ' + ENCH[k].name).join(' · ') : 'sin encantar';
const actions = (parent, ...buttons) => { const box = el('div', 'modal-actions'); box.append(...buttons); parent.append(box); return box; };
const purse = parent => { const p = el('p', 'shop-purse'); p.append(el('span', '', 'Tu guita'), el('strong', '', '◉ ' + game.player.coins)); parent.append(p); };
const stonesLine = (parent, en) => {
 const box = el('div', 'bag-tiles');
 [...Zak.ENCHANT_ORDER.map(k => [STONES[k].icon, STONES[k].name, en.stones[k]]), [STONES.dormant.icon, STONES.dormant.name, en.stones.dormant], [Zak.RUNE.icon, Zak.RUNE.name, en.runes]]
  .forEach(([icon, name, n]) => { const t = el('div', 'bag-tile' + (n > 0 ? '' : ' off')); t.append(el('span', 'bag-tile-icon', icon), el('small', '', name), el('b', '', String(n))); box.append(t); });
 parent.append(box);
};
// Cuenta regresiva en vivo mientras la ventana siga abierta; al terminar, la vuelve a dibujar.
let timer = 0;
function countdown(node, job, redraw) {
 clearInterval(timer);
 timer = setInterval(() => {
  if (!node.isConnected) { clearInterval(timer); return; }
  if (game.jobReady(job)) { clearInterval(timer); redraw(); return; }
  node.textContent = 'Falta ' + Zak.formatTime(game.jobLeft(job));
 }, 500);
}

/* ---------- La mesa mágica ---------- */
function showTable(message) {
 if (!game.player) return;
 const p = game.player, en = game.enchantData();
 openModal('La mesa mágica', 'BIBLIOTECA DEL REY MAGO · ENCANTAMIENTOS', parent => {
  purse(parent);
  if (message) paragraph(parent, message, 'hint shop-message');
  const job = en.table;
  if (job) {
   const box = el('div', 'request-box enchant-job');
   box.append(el('strong', '', ICONS[job.weapon] + ' ' + game.weaponName(job.weapon) + ' · ' + ENCH[job.ench].icon + ' ' + ENCH[job.ench].name));
   if (game.jobReady(job)) {
    paragraph(box, 'Las runas se apagaron y el arma brilla. Ya la podés retirar.');
    actions(box, button('Retirar el arma', () => { const r = game.collectTable(); showTable(r.message); updateHud(true); }, 'button primary'));
   } else {
    paragraph(box, 'El arma flota sobre la mesa mientras la piedra se le mete adentro. Mientras tanto no la podés usar.');
    const left = el('small', 'enchant-left', 'Falta ' + Zak.formatTime(game.jobLeft(job))); box.append(left); countdown(left, job, () => showTable());
   }
   parent.append(box);
  }
  parent.append(el('h3', 'smith-heading', 'Tus armas'));
  paragraph(parent, 'Primer encantamiento: el arma al nivel ' + Zak.MAX_WEAPON_LEVEL + ', ◉ ' + E.first.coins + ', la piedra del encantamiento y 5 minutos. Segundo: ◉ ' + E.second.coins + ', la piedra, una runa de combinación y 7 minutos. Hasta ' + E.max + ' por arma; solo armas, nunca armaduras.', 'hint');
  const owned = E.weapons.filter(w => p.weapons.includes(w));
  if (!owned.length) paragraph(parent, 'Todavía no tenés ninguna arma para encantar. Los puños no se encantan.', 'bag-empty');
  owned.forEach(w => {
   const on = game.weaponEnchants(w), away = game.weaponAway(w), card = el('div', 'bag-item enchant-weapon'), head = el('div', 'bag-item-head');
   head.append(el('span', 'bag-item-icon', ICONS[w]), el('strong', '', game.weaponName(w)), el('b', 'bag-count', w === 'elemental' ? 'forjada' : 'nvl ' + ((p.weaponLevels || {})[w] || 1)));
   card.append(head, el('small', '', tags(on) + (away ? ' · ' + (away === 'table' ? 'en la mesa' : 'con Baltasar') : '')));
   if (on.length < E.max && !away) {
    const acts = el('div', 'bag-actions enchant-choices'); let reasons = null;
    Zak.ENCHANT_ORDER.filter(k => !on.includes(k)).forEach(k => {
     const check = game.enchantCheck(w, k), go = button(ENCH[k].icon + ' ' + ENCH[k].name + ' · ◉ ' + check.cost.coins, () => {
      UI.confirmAction('Encantar ' + game.weaponName(w).toLowerCase(), 'Vas a dejar ' + game.weaponName(w).toLowerCase() + ' en la mesa con una ' + STONES[k].name.toLowerCase() + (check.second ? ', una runa de combinación' : '') + ' y ◉ ' + check.cost.coins + '. Tarda ' + Math.round(check.cost.time / 60) + ' minutos y mientras tanto no la podés usar. ' + ENCH[k].detail,
       () => { const r = game.startEnchant(w, k); showTable(r.message); updateHud(true); }, () => showTable(), 'Dejarla en la mesa');
     }, 'shop-buy');
     go.disabled = !check.ok; go.title = check.ok ? ENCH[k].detail : 'Te falta: ' + check.missing.join(', ');
     go.setAttribute('aria-label', 'Encantar ' + game.weaponName(w) + ' con ' + ENCH[k].name);
     acts.append(go); if (!check.ok && !reasons) reasons = check.missing;
    });
    card.append(acts);
    if (reasons) card.append(el('small', 'shop-note', 'Te falta: ' + reasons.join(', ') + '.'));
   } else if (on.length >= E.max) card.append(el('small', 'shop-note', 'Tiene los dos encantamientos. Baltasar, en la Feria de las Almas, te saca uno si querés cambiarlo.'));
   parent.append(card);
  });
  parent.append(el('h3', 'smith-heading', 'Piedras y runas'));
  stonesLine(parent, en);
  parent.append(el('h3', 'smith-heading', 'Qué hace cada encantamiento'));
  const list = el('div', 'traits sheet-traits');
  Zak.ENCHANT_ORDER.forEach(k => { const t = el('div', 'trait'); t.append(el('h3', '', ENCH[k].icon + ' ' + ENCH[k].name + ' · ' + ENCH[k].passive)); paragraph(t, ENCH[k].detail); list.append(t); });
  parent.append(list);
  paragraph(parent, 'Las pasivas cuentan mientras tengas el arma encantada en la mano. Si un arma pega a varios enemigos, el efecto les llega a todos los de ese golpe.', 'hint');
  actions(parent, button('Listo', () => hideModal(), 'button secondary'));
 });
}

/* ---------- Baltasar ---------- */
function enchanterSection(n, parent) {
 if (!n || n.id !== 'enchanter') return;
 const p = game.player, en = game.enchantData(), redraw = msg => { UI.showNpc(n, msg); updateHud(true); };
 // Sacar encantamientos.
 const job = en.mage, box = el('div', 'request-box');
 box.append(el('strong', '', '✦ Sacar encantamientos · ◉ ' + E.remove.coins + ' cada uno'));
 if (job) {
  box.append(el('small', '', ICONS[job.weapon] + ' ' + game.weaponName(job.weapon) + ': le está sacando ' + ENCH[job.ench].icon + ' ' + ENCH[job.ench].name.toLowerCase() + '.'));
  if (game.jobReady(job)) actions(box, button('Retirar el arma', () => redraw(game.collectMage().message), 'button primary'));
  else { const left = el('small', 'enchant-left', 'Falta ' + Zak.formatTime(game.jobLeft(job))); box.append(left); countdown(left, job, () => redraw()); }
 } else {
  const pairs = E.weapons.filter(w => p.weapons.includes(w)).flatMap(w => game.weaponEnchants(w).map(k => [w, k]));
  if (!pairs.length) box.append(el('small', '', 'No tenés armas encantadas. Cuando tengas, te saco el encantamiento que quieras (tardo 5 minutos y te quedás sin el arma mientras tanto).'));
  const acts = el('div', 'bag-actions enchant-choices');
  pairs.forEach(([w, k]) => {
   const check = game.removeCheck(w, k), go = button('Sacarle ' + ENCH[k].icon + ' ' + ENCH[k].name.toLowerCase() + ' a ' + game.weaponName(w).toLowerCase(), () => redraw(game.startRemove(w, k).message), 'shop-buy');
   go.disabled = !check.ok; go.title = check.ok ? '' : 'Te falta: ' + check.missing.join(', ');
   acts.append(go);
  });
  if (pairs.length) box.append(acts);
 }
 parent.append(box);
 // Despertar una piedra apagada.
 const q = en.quest, wake = el('div', 'request-box');
 wake.append(el('strong', '', '◇ Despertar una piedra mágica apagada'));
 paragraph(wake, '«No te garantizo cuál sale: fuego, hielo o naturaleza. La de rayo no la despierto: esa solo se prende con un rayo de verdad.»');
 wake.append(el('small', '', 'Piedras apagadas: ' + en.stones.dormant + (q ? ' · Magos: ' + q.mages + '/' + E.activate.mages : '')));
 if (!q) { const go = button('Aceptar el trato (bajar ' + E.activate.mages + ' magos y ◉ ' + E.activate.coins + ')', () => redraw(game.acceptActivation().message), 'button primary'); go.disabled = en.stones.dormant < 1; if (go.disabled) wake.append(el('small', 'shop-note', 'Primero conseguí una piedra apagada picando cristal arcano en el Patio de las Gárgolas.')); actions(wake, go); }
 else if (q.state === 'hunt') wake.append(el('small', 'shop-note', 'Bajá magos en el Pueblo Mágico: van ' + q.mages + ' de ' + E.activate.mages + '.'));
 else { const go = button('Pagar ◉ ' + E.activate.coins + ' y despertarla', () => { const r = game.payActivation(); redraw(r.message); }, 'button primary'); go.disabled = p.coins < E.activate.coins || en.stones.dormant < 1; actions(wake, go); }
 parent.append(wake);
}

/* ---------- Bolsa ---------- */
function bagSection(parent) {
 const p = game.player; if (!p) return; const en = game.enchantData();
 parent.append(el('h3', 'sheet-heading', 'Piedras mágicas y runas'));
 stonesLine(parent, en);
 const owned = E.weapons.filter(w => p.weapons.includes(w));
 if (owned.length) {
  parent.append(el('h3', 'sheet-heading', 'Encantamientos'));
  const grid = el('div', 'bag-tiles');
  owned.forEach(w => { const on = game.weaponEnchants(w), away = game.weaponAway(w), t = el('div', 'bag-tile' + (on.length ? '' : ' off')); t.append(el('span', 'bag-tile-icon', ICONS[w]), el('small', '', game.weaponName(w)), el('b', '', away ? (away === 'table' ? 'en la mesa' : 'con Baltasar') : on.length ? on.map(k => ENCH[k].icon).join(' ') : '—')); grid.append(t); });
  parent.append(grid);
 }
}
function statusTags(list) {
 const en = game.player && game.player.enchant; if (!en) return;
 const held = Zak.heldEnchants(game.player); if (held.length) list.push(held.map(k => ENCH[k].icon).join('') + ' ' + held.map(k => ENCH[k].passive).join(', '));
 for (const [key, where] of [['table', 'mesa mágica'], ['mage', 'Baltasar']]) { const job = en[key]; if (job) list.push('✦ ' + game.weaponName(job.weapon) + (game.jobReady(job) ? ' lista en la ' + where : ' en la ' + where + ' · ' + Zak.formatTime(game.jobLeft(job)))); }
}
// La barra de armas: el arma que está en la mesa o con Baltasar se ve apagada.
function markWeapons() {
 if (!game.player || !game.player.enchant) return;
 document.querySelectorAll('#weapon-bar .weapon-slot').forEach(slot => {
  const w = slot.dataset.weapon, away = game.player.weapons.includes(w) && game.weaponAway(w), on = game.weaponEnchants(w);
  slot.classList.toggle('away', !!away); if (away) { slot.classList.add('locked'); slot.disabled = true; }
  slot.classList.toggle('enchanted', !away && on.length > 0); slot.dataset.enchant = on.join(' ');
 });
}
UI.npcSections = [...(UI.npcSections || []), enchanterSection];
UI.bagSections = [...(UI.bagSections || []), bagSection];
UI.statusTags = [...(UI.statusTags || []), statusTags];
UI.showEnchantTable = showTable;
const baseEvent = game.onEvent;
game.onEvent = (type, detail = {}) => {
 if (type === 'enchantTable') return showTable();
 const r = baseEvent(type, detail);
 if (type === 'tick') markWeapons();
 return r;
};
})();
