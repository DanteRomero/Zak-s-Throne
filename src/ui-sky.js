/* Botón para montar al Licon (v2.73): aparece solo si salís con el Licon. En la computadora también anda la tecla M. */
(function () {
'use strict';
const Zak = window.Zak, game = window.zakGame, UI = Zak.UI, $ = id => document.getElementById(id);
if (!game || !UI) return;
function ride() { if (game.state !== 'playing') return; const r = game.toggleMount(); if (r.message) UI.toast(r.message, !r.ok); UI.updateHud(true); }
const hud = $('mount-button'), touch = $('touch-mount');
if (hud) hud.addEventListener('click', ride);
if (touch) touch.addEventListener('pointerdown', event => { event.preventDefault(); event.stopPropagation(); game.touchMode = true; ride(); });
function statusTags(list) {
 const p = game.player; if (!p) return;
 const can = !!(game.canMount && game.canMount()), wait = can ? game.mountWait() : 0, riding = !!p.riding;
 const label = riding ? 'Bajar' : wait > 0 ? Math.ceil(wait) + ' s' : 'Montar';
 for (const [b, text] of [[hud, $('mount-label')], [touch, $('touch-mount-label')]]) {
  if (!b) continue; b.classList.toggle('hidden', !can); b.classList.toggle('active', riding); b.disabled = !riding && wait > 0;
  if (text && text.textContent !== label) text.textContent = label;
 }
 if (riding) list.push('🐉 Montando a ' + game.petName('licon'));
 else if (can && wait > 0) list.push('🐉 ' + game.petName('licon') + ' descansa: ' + Math.ceil(wait) + ' s');
}
UI.statusTags = [...(UI.statusTags || []), statusTags];
})();
